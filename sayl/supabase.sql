-- SAYL PWA - Supabase schema
-- Run this in Supabase SQL Editor (Project > SQL Editor > New query)
--
-- MIGRATION (run this if you already ran an older version of this file):
--   alter table public.profiles add column if not exists color text not null default '#1f6f78';
-- Then re-run this full script (safe: uses IF NOT EXISTS / CREATE OR REPLACE / DROP IF EXISTS).

create extension if not exists pgcrypto;

-- =========================
-- PROFILES (app users)
-- =========================
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  identifier text not null unique,
  display_name text not null,
  password_hash text not null,
  role text not null default 'user' check (role in ('super_admin', 'user')),
  title text not null default '',
  color text not null default '#1f6f78',
  avatar text not null default 'male-1',
  can_mention boolean not null default true,      -- can this user mention others
  mentionable boolean not null default true,       -- can others mention this user
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_identifier_idx on public.profiles (identifier);

-- =========================
-- POSTS (notes, events, messages)
-- =========================
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('note', 'event', 'message')),
  title text not null default '',
  body text not null default '',
  media_link text not null default '',
  event_date date,
  visibility text not null default 'public' check (visibility in ('public', 'direct')),
  recipient_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint direct_message_has_recipient check (
    (visibility = 'direct' and recipient_id is not null)
    or (visibility = 'public')
  )
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_author_idx on public.posts (author_id);
create index if not exists posts_recipient_idx on public.posts (recipient_id);
create index if not exists posts_type_idx on public.posts (type);

-- =========================
-- MENTIONS
-- =========================
create table if not exists public.mentions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  mentioned_user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, mentioned_user_id)
);

create index if not exists mentions_post_idx on public.mentions (post_id);
create index if not exists mentions_user_idx on public.mentions (mentioned_user_id);

-- =========================
-- COMMENTS & REACTIONS
-- =========================
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists post_comments_post_idx on public.post_comments (post_id, created_at);

create table if not exists public.post_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('super','good','normal','not_bad','bad')),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
create index if not exists post_reactions_post_idx on public.post_reactions (post_id);

-- =========================
-- CHAT (conversations, members, messages)
-- =========================
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('direct','group')),
  name text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists conv_members_user_idx on public.conversation_members (user_id);
create index if not exists conv_members_conv_idx on public.conversation_members (conversation_id);
create index if not exists chat_messages_conv_idx on public.chat_messages (conversation_id, created_at);

-- =========================
-- updated_at trigger
-- =========================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_posts_updated_at on public.posts;
create trigger trg_posts_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

-- =========================
-- AUTH / HELPER RPCs
-- =========================
-- Hash helper (sha256 hex)
create or replace function public.hash_password(raw text)
returns text language sql immutable as $$
  select encode(digest(raw, 'sha256'), 'hex');
$$;

-- Login: returns the profile (without password_hash) if credentials match
drop function if exists public.login_user(text, text);
create or replace function public.login_user(p_identifier text, p_password text)
returns table (
  id uuid,
  identifier text,
  display_name text,
  role text,
  title text,
  color text,
  avatar text,
  can_mention boolean,
  mentionable boolean,
  is_active boolean,
  created_at timestamptz
) language plpgsql security definer as $$
begin
  return query
  select p.id, p.identifier, p.display_name, p.role, p.title, p.color, p.avatar, p.can_mention, p.mentionable, p.is_active, p.created_at
  from public.profiles p
  where lower(p.identifier) = lower(p_identifier)
    and p.password_hash = public.hash_password(p_password)
    and p.is_active = true;
end;
$$;

-- Create user (admin action; enforced in app, but function keeps hashing consistent)
drop function if exists public.create_user(text, text, text, text, boolean, boolean);
drop function if exists public.create_user(text, text, text, text, boolean, boolean, text);
create or replace function public.create_user(
  p_identifier text,
  p_display_name text,
  p_password text,
  p_role text default 'user',
  p_can_mention boolean default true,
  p_mentionable boolean default true,
  p_color text default '#1f6f78',
  p_title text default ''
) returns public.profiles language plpgsql security definer as $$
declare
  new_profile public.profiles;
begin
  insert into public.profiles (identifier, display_name, password_hash, role, title, color, can_mention, mentionable)
  values (trim(p_identifier), trim(p_display_name), public.hash_password(p_password), p_role, coalesce(trim(p_title),''), coalesce(nullif(trim(p_color),''), '#1f6f78'), p_can_mention, p_mentionable)
  returning * into new_profile;
  return new_profile;
end;
$$;

-- Update user (admin). Pass null to keep password unchanged.
drop function if exists public.admin_update_user(uuid, text, text, text, text, boolean, boolean, boolean);
drop function if exists public.admin_update_user(uuid, text, text, text, text, boolean, boolean, boolean, text);
create or replace function public.admin_update_user(
  p_id uuid,
  p_identifier text,
  p_display_name text,
  p_password text default null,
  p_role text default 'user',
  p_can_mention boolean default true,
  p_mentionable boolean default true,
  p_is_active boolean default true,
  p_color text default '#1f6f78',
  p_title text default ''
) returns public.profiles language plpgsql security definer as $$
declare
  updated_profile public.profiles;
begin
  update public.profiles
  set identifier = trim(p_identifier),
      display_name = trim(p_display_name),
      password_hash = case when p_password is not null and length(trim(p_password)) > 0
                           then public.hash_password(p_password)
                           else password_hash end,
      role = p_role,
      title = coalesce(trim(p_title),''),
      color = coalesce(nullif(trim(p_color),''), '#1f6f78'),
      can_mention = p_can_mention,
      mentionable = p_mentionable,
      is_active = p_is_active
  where id = p_id
  returning * into updated_profile;
  return updated_profile;
end;
$$;

-- Change own password (user)
create or replace function public.change_own_password(
  p_id uuid,
  p_old_password text,
  p_new_password text
) returns boolean language plpgsql security definer as $$
declare
  affected int;
begin
  update public.profiles
  set password_hash = public.hash_password(p_new_password)
  where id = p_id
    and password_hash = public.hash_password(p_old_password)
    and is_active = true;
  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;

-- Delete user (admin)
create or replace function public.delete_user(p_id uuid)
returns void language plpgsql security definer as $$
begin
  delete from public.profiles where id = p_id;
end;
$$;

-- =========================
-- ROW LEVEL SECURITY
-- =========================
-- NOTE: This app uses custom (non-Supabase-Auth) login handled in the front-end.
-- Therefore we allow anon access for the app's tables. For a private/internal tool
-- this is pragmatic. If you later move to Supabase Auth, replace these with
-- auth.uid()-based policies.
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.mentions enable row level security;
alter table public.post_comments enable row level security;
alter table public.post_reactions enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.chat_messages enable row level security;

-- Profiles: readable by anyone (app needs to list users for mentions/recipients).
-- Writes go through RPCs (security definer) but we also allow direct reads.
drop policy if exists "profiles_read" on public.profiles;
create policy "profiles_read" on public.profiles for select using (true);

-- Allow inserts/updates/deletes via anon for simplicity (admin actions are gated in UI;
-- RPCs are provided for safe password handling). Tighten for production.
drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_insert" on public.profiles for insert with check (true);
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update using (true) with check (true);
drop policy if exists "profiles_delete" on public.profiles;
create policy "profiles_delete" on public.profiles for delete using (true);

-- Posts
drop policy if exists "posts_read" on public.posts;
create policy "posts_read" on public.posts for select using (true);
drop policy if exists "posts_insert" on public.posts;
create policy "posts_insert" on public.posts for insert with check (true);
drop policy if exists "posts_update" on public.posts;
create policy "posts_update" on public.posts for update using (true) with check (true);
drop policy if exists "posts_delete" on public.posts;
create policy "posts_delete" on public.posts for delete using (true);

-- Mentions
drop policy if exists "mentions_read" on public.mentions;
create policy "mentions_read" on public.mentions for select using (true);
drop policy if exists "mentions_insert" on public.mentions;
create policy "mentions_insert" on public.mentions for insert with check (true);
drop policy if exists "mentions_update" on public.mentions;
create policy "mentions_update" on public.mentions for update using (true) with check (true);
drop policy if exists "mentions_delete" on public.mentions;
create policy "mentions_delete" on public.mentions for delete using (true);

-- Post comments
drop policy if exists "post_comments_read" on public.post_comments;
create policy "post_comments_read" on public.post_comments for select using (true);
drop policy if exists "post_comments_insert" on public.post_comments;
create policy "post_comments_insert" on public.post_comments for insert with check (true);
drop policy if exists "post_comments_update" on public.post_comments;
create policy "post_comments_update" on public.post_comments for update using (true) with check (true);
drop policy if exists "post_comments_delete" on public.post_comments;
create policy "post_comments_delete" on public.post_comments for delete using (true);

-- Post reactions
drop policy if exists "post_reactions_read" on public.post_reactions;
create policy "post_reactions_read" on public.post_reactions for select using (true);
drop policy if exists "post_reactions_insert" on public.post_reactions;
create policy "post_reactions_insert" on public.post_reactions for insert with check (true);
drop policy if exists "post_reactions_update" on public.post_reactions;
create policy "post_reactions_update" on public.post_reactions for update using (true) with check (true);
drop policy if exists "post_reactions_delete" on public.post_reactions;
create policy "post_reactions_delete" on public.post_reactions for delete using (true);

-- Conversations
drop policy if exists "conversations_read" on public.conversations;
create policy "conversations_read" on public.conversations for select using (true);
drop policy if exists "conversations_insert" on public.conversations;
create policy "conversations_insert" on public.conversations for insert with check (true);
drop policy if exists "conversations_update" on public.conversations;
create policy "conversations_update" on public.conversations for update using (true) with check (true);
drop policy if exists "conversations_delete" on public.conversations;
create policy "conversations_delete" on public.conversations for delete using (true);

-- Conversation members
drop policy if exists "conversation_members_read" on public.conversation_members;
create policy "conversation_members_read" on public.conversation_members for select using (true);
drop policy if exists "conversation_members_insert" on public.conversation_members;
create policy "conversation_members_insert" on public.conversation_members for insert with check (true);
drop policy if exists "conversation_members_update" on public.conversation_members;
create policy "conversation_members_update" on public.conversation_members for update using (true) with check (true);
drop policy if exists "conversation_members_delete" on public.conversation_members;
create policy "conversation_members_delete" on public.conversation_members for delete using (true);

-- Chat messages
drop policy if exists "chat_messages_read" on public.chat_messages;
create policy "chat_messages_read" on public.chat_messages for select using (true);
drop policy if exists "chat_messages_insert" on public.chat_messages;
create policy "chat_messages_insert" on public.chat_messages for insert with check (true);
drop policy if exists "chat_messages_update" on public.chat_messages;
create policy "chat_messages_update" on public.chat_messages for update using (true) with check (true);
drop policy if exists "chat_messages_delete" on public.chat_messages;
create policy "chat_messages_delete" on public.chat_messages for delete using (true);

-- =========================
-- GRANTS (required for anon key access)
-- =========================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.posts to anon, authenticated;
grant select, insert, update, delete on public.mentions to anon, authenticated;
grant select, insert, update, delete on public.post_comments to anon, authenticated;
grant select, insert, update, delete on public.post_reactions to anon, authenticated;
grant select, insert, update, delete on public.conversations to anon, authenticated;
grant select, insert, update, delete on public.conversation_members to anon, authenticated;
grant select, insert, update, delete on public.chat_messages to anon, authenticated;

grant execute on function public.hash_password(text) to anon, authenticated;
grant execute on function public.login_user(text, text) to anon, authenticated;
grant execute on function public.create_user(text, text, text, text, boolean, boolean, text, text) to anon, authenticated;
grant execute on function public.admin_update_user(uuid, text, text, text, text, boolean, boolean, boolean, text, text) to anon, authenticated;
grant execute on function public.change_own_password(uuid, text, text) to anon, authenticated;
grant execute on function public.delete_user(uuid) to anon, authenticated;

-- =========================
-- REALTIME
-- =========================
-- Enable realtime for posts and mentions (so feeds update live).
-- In Supabase Dashboard you can also toggle this under Database > Replication.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'posts'
  ) then
    alter publication supabase_realtime add table public.posts;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mentions'
  ) then
    alter publication supabase_realtime add table public.mentions;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_members'
  ) then
    alter publication supabase_realtime add table public.conversation_members;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'post_comments'
  ) then
    alter publication supabase_realtime add table public.post_comments;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'post_reactions'
  ) then
    alter publication supabase_realtime add table public.post_reactions;
  end if;
end $$;

-- =========================
-- SEED DEFAULT SUPER ADMIN
-- =========================
-- Default login: identifier = admin  / password = admin123
-- IMPORTANT: change this password immediately after first login.
insert into public.profiles (identifier, display_name, password_hash, role, title, color, can_mention, mentionable)
values ('admin', 'Super Admin', public.hash_password('admin123'), 'super_admin', 'Administrator', '#1f6f78', true, true)
on conflict (identifier) do nothing;

-- =========================
-- DONE
-- =========================
-- After running:
-- 1. In Supabase Dashboard > Project Settings > API, copy:
--    - Project URL
--    - anon public key
-- 2. Paste them into sayl.html (CONFIG section at the top of the script).
-- 3. Log in with admin / admin123 and change the password.

-- =========================
-- MIGRATION (run on existing DB)
-- =========================
-- If you already ran an older version of this SQL, run this block:
--
-- create table if not exists public.post_comments (
--   id uuid primary key default gen_random_uuid(),
--   post_id uuid not null references public.posts(id) on delete cascade,
--   author_id uuid not null references public.profiles(id) on delete cascade,
--   body text not null,
--   created_at timestamptz not null default now()
-- );
-- create index if not exists post_comments_post_idx on public.post_comments (post_id, created_at);
--
-- create table if not exists public.post_reactions (
--   id uuid primary key default gen_random_uuid(),
--   post_id uuid not null references public.posts(id) on delete cascade,
--   user_id uuid not null references public.profiles(id) on delete cascade,
--   reaction text not null check (reaction in ('super','good','normal','not_bad','bad')),
--   created_at timestamptz not null default now(),
--   unique (post_id, user_id)
-- );
-- create index if not exists post_reactions_post_idx on public.post_reactions (post_id);
--
-- alter table public.post_comments enable row level security;
-- alter table public.post_reactions enable row level security;
-- drop policy if exists "post_comments_read" on public.post_comments;
-- create policy "post_comments_read" on public.post_comments for select using (true);
-- drop policy if exists "post_comments_insert" on public.post_comments;
-- create policy "post_comments_insert" on public.post_comments for insert with check (true);
-- drop policy if exists "post_comments_update" on public.post_comments;
-- create policy "post_comments_update" on public.post_comments for update using (true) with check (true);
-- drop policy if exists "post_comments_delete" on public.post_comments;
-- create policy "post_comments_delete" on public.post_comments for delete using (true);
-- drop policy if exists "post_reactions_read" on public.post_reactions;
-- create policy "post_reactions_read" on public.post_reactions for select using (true);
-- drop policy if exists "post_reactions_insert" on public.post_reactions;
-- create policy "post_reactions_insert" on public.post_reactions for insert with check (true);
-- drop policy if exists "post_reactions_update" on public.post_reactions;
-- create policy "post_reactions_update" on public.post_reactions for update using (true) with check (true);
-- drop policy if exists "post_reactions_delete" on public.post_reactions;
-- create policy "post_reactions_delete" on public.post_reactions for delete using (true);
-- grant select, insert, update, delete on public.post_comments to anon, authenticated;
-- grant select, insert, update, delete on public.post_reactions to anon, authenticated;
-- do  begin
--   if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='post_comments') then
--     alter publication supabase_realtime add table public.post_comments;
--   end if;
--   if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='post_reactions') then
--     alter publication supabase_realtime add table public.post_reactions;
--   end if;
-- end ;
