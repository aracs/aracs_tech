/* Bank Vision DZ — User onboarding wizard, profile center & welcome simulation */
(function () {
  'use strict';
  const E = window.BVE;
  const A = window.App;
  const t = E.t, esc = E.esc, L = E.L, fmtDate = E.fmtDate;
  const S = () => E.state;
  const tx = (en, ar) => (S().settings.lang === 'ar' ? ar : en);
  const UID = E.uid;

  const COLORS = ['#164e63', '#4c1d95', '#0f766e', '#9a3412', '#1e3a8a', '#3f6212', '#7c2d12', '#0e7490'];
  const PERMS = ['read', 'create', 'edit', 'delete', 'export', 'admin'];
  const SCOPE_MODULES = ['dashboard', 'data', 'operations', 'financial', 'operational', 'kpis', 'benchmark', 'bsc', 'goals', 'gaps', 'alerts', 'insights', 'reports', 'admin'];

  const roleOf = id => S().roles.find(r => r.id === id) || S().roles[0] || { perms: {}, modules: [], name: { en: 'Member', ar: 'عضو' }, scope: 'org' };
  const orgOf = id => S().orgs.find(o => o.id === id);
  const branchOf = id => S().branches.find(b => b.id === id);
  const current = () => E.currentUser();

  function initials(name) {
    const s = String(name || 'U').trim();
    return (s.split(/\s+/).slice(0, 2).map(w => w.charAt(0)).join('') || 'U').toUpperCase();
  }
  function defaultTitle(u) {
    const map = {
      r_admin: ['System Administrator', 'مدير النظام'],
      r_exec: ['Chief Executive Officer', 'المدير التنفيذي'],
      r_branch: ['Branch Manager', 'مدير فرع'],
      r_analyst: ['Performance Analyst', 'محلل أداء'],
      r_perf: ['Performance Officer', 'مسؤول أداء'],
      r_data: ['Data Officer', 'مسؤول بيانات']
    };
    const v = map[u.roleId] || ['Team member', 'عضو فريق'];
    return { en: v[0], ar: v[1] };
  }
  function jobTitle(u) { return u.jobTitle && (u.jobTitle.en || u.jobTitle.ar) ? u.jobTitle : defaultTitle(u); }
  function emailOf(u) { return u.email || (u.username + '@bankvision.dz'); }
  function joinDate(u) {
    if (u.createdAt) return u.createdAt;
    let h = 7;
    String(u.id).split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
    return new Date(2024, 0, 5 + (h % 420), 9, h % 60).toISOString();
  }
  function lastLogin(u) {
    if (u.lastLoginAt) return u.lastLoginAt;
    const log = S().audit.find(l => l.userId === u.id && l.action === 'login');
    return log ? log.at : null;
  }
  function loginSessions(u) {
    if (!u.security) u.security = { twoFactor: false, sessions: [] };
    if (!Array.isArray(u.security.sessions)) u.security.sessions = [];
    return u.security.sessions;
  }
  function scopeLabel(role) {
    return role.scope === 'all' ? t('allOrgs') : role.scope === 'branch' ? t('branchScope') : t('orgScope');
  }
  function branchNamesFor(u, role) {
    if (role.scope === 'branch') return u.branchId ? [branchOf(u.branchId)].filter(Boolean) : [];
    if (role.scope === 'all') return S().branches.filter(b => b.active !== false);
    return S().branches.filter(b => b.orgId === u.orgId);
  }
  function permCount(role) { return PERMS.filter(p => role.perms && role.perms[p]).length; }
  function auditFor(u) { return S().audit.filter(l => l.userId === u.id); }
  function onboardingSteps(u) {
    const ob = u.onboarding || {};
    const self = current() && current().id === u.id;
    return [
      { key: 'account', label: tx('Account created', 'تم إنشاء الحساب'), hint: fmtDate(joinDate(u)), done: true },
      { key: 'security', label: tx('Password & security', 'كلمة المرور والأمان'), hint: tx('Credentials configured', 'تم إعداد بيانات الدخول'), done: !!(u.password && u.password.length >= 6) },
      { key: 'login', label: tx('First sign-in', 'أول تسجيل دخول'), hint: lastLogin(u) ? fmtDate(lastLogin(u), true) : tx('Pending', 'قيد الانتظار'), done: !!lastLogin(u) || !!ob.firstSignIn || !!self },
      { key: 'welcome', label: tx('Welcome tour', 'جولة الترحيب'), hint: ob.welcomeShown || ob.welcome ? tx('Completed', 'مكتملة') : tx('Pending', 'قيد الانتظار'), done: !!(ob.welcomeShown || ob.welcome) }
    ];
  }

  /* =====================================================================
     NEW USER WIZARD
     ===================================================================== */
  const WIZ_STEPS = [
    { en: 'Identity', ar: 'الهوية' },
    { en: 'Access', ar: 'الوصول' },
    { en: 'Security', ar: 'الأمان' },
    { en: 'Review', ar: 'المراجعة' }
  ];
  let wizStep = 0;
  let usernameTouched = false;

  function wField(label, name, value, type, required, attrs) {
    return `<label class="field"><span>${esc(label)}${required ? ' *' : ''}</span><input type="${type || 'text'}" name="${esc(name)}" value="${esc(value || '')}" ${required ? 'data-required="1"' : ''} ${attrs || ''}></label>`;
  }
  function colorChoices(selected) {
    return `<div class="wiz-colors">${COLORS.map((c, i) => `<label class="color-dot" title="${c}"><input type="radio" name="color" value="${c}" ${(!selected && i === 0) || selected === c ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div>`;
  }
  function roleOptions(selected) {
    return S().roles.map(r => `<option value="${esc(r.id)}" ${r.id === selected ? 'selected' : ''}>${esc(L(r.name))} · ${esc(scopeLabel(r))}</option>`).join('');
  }
  function orgOptions(selected) {
    return S().orgs.map(o => `<option value="${esc(o.id)}" ${o.id === selected ? 'selected' : ''}>${esc(L(o.name))}</option>`).join('');
  }
  function branchOptions(orgId, selected) {
    const list = S().branches.filter(b => b.orgId === orgId);
    return `<option value="">${esc(t('all'))} · ${esc(t('branch'))}</option>` + list.map(b => `<option value="${esc(b.id)}" ${b.id === selected ? 'selected' : ''}>${esc(L(b.name))} · ${esc(b.code)}</option>`).join('');
  }
  function wizardHTML() {
    const firstRole = S().roles[0] ? S().roles[0].id : '';
    const firstOrg = S().orgs[0] ? S().orgs[0].id : '';
    return `<form id="modalForm" class="wizard-form" autocomplete="off" novalidate>
      <div class="wiz-top">
        <div class="wiz-steps" id="wizSteps">
          ${WIZ_STEPS.map((s, i) => `<div class="wiz-dot ${i === 0 ? 'active' : ''}" data-wdot="${i}"><span>${i + 1}</span><b>${esc(tx(s.en, s.ar))}</b></div>`).join('')}
        </div>
        <div class="wiz-progress"><i id="wizProgress"></i></div>
      </div>

      <section class="wiz-step active" data-step="0">
        <div class="wiz-panel-head"><h4>${esc(tx('Who is joining?', 'من سينضم؟'))}</h4><p>${esc(tx('Create the person behind the account, not just a login.', 'أنشئ هوية الشخص صاحب الحساب، وليس مجرد بيانات دخول.'))}</p></div>
        <div class="wiz-preview">
          <span class="avatar avatar-xl" id="wizAvatar" style="background:${COLORS[0]}">U</span>
          <div class="wiz-preview-text">
            <b id="wizPreviewName">${esc(tx('New team member', 'عضو جديد'))}</b>
            <div class="text-sm muted" id="wizPreviewTitle">${esc(tx('Role will appear here', 'سيظهر الدور هنا'))}</div>
            <div class="flex mt-1" id="wizPreviewPills"><span class="pill neutral">${esc(tx('New account', 'حساب جديد'))}</span></div>
          </div>
        </div>
        <div class="form-grid">
          ${wField('Full name (EN)', 'nameEn', '', 'text', true, 'id="wizNameEn" placeholder="e.g. Lina Mansouri"')}
          ${wField('الاسم الكامل (AR)', 'nameAr', '', 'text', true, 'id="wizNameAr" placeholder="مثال: لينا منصوري"')}
          ${wField(tx('Job title (EN)', 'المسمى الوظيفي (EN)'), 'jobTitleEn', '', 'text', false, 'id="wizTitleEn" placeholder="e.g. Performance Analyst"')}
          ${wField(tx('Job title (AR)', 'المسمى الوظيفي (AR)'), 'jobTitleAr', '', 'text', false, 'id="wizTitleAr" placeholder="مثال: محلل أداء"')}
          ${wField(tx('Email', 'البريد الإلكتروني'), 'email', '', 'email', false, 'id="wizEmail" placeholder="name@bankvision.dz"')}
          ${wField(tx('Phone', 'الهاتف'), 'phone', '', 'text', false, 'id="wizPhone" placeholder="+213 5XX XX XX XX"')}
          <div class="field"><span>${esc(tx('Avatar color', 'لون الصورة الرمزية'))}</span>${colorChoices()}</div>
        </div>
        <div class="wiz-error" data-err></div>
      </section>

      <section class="wiz-step" data-step="1">
        <div class="wiz-panel-head"><h4>${esc(tx('What can they access?', 'ما الذي يمكنه الوصول إليه؟'))}</h4><p>${esc(tx('Role, organization scope and home branch are applied instantly.', 'يُطبّق الدور ونطاق المؤسسة والفرع فوراً.'))}</p></div>
        <div class="form-grid">
          <label class="field"><span>${esc(t('role'))} *</span><select name="roleId" id="wizRole">${roleOptions(firstRole)}</select></label>
          <label class="field"><span>${esc(t('organizations'))} *</span><select name="orgId" id="wizOrg">${orgOptions(firstOrg)}</select></label>
          <label class="field"><span>${esc(t('branch'))}</span><select name="branchId" id="wizBranch">${branchOptions(firstOrg, '')}</select></label>
          <label class="check-item"><input type="checkbox" name="active" value="1" checked> ${esc(t('active'))} — ${esc(tx('can sign in immediately', 'يمكنه الدخول مباشرة'))}</label>
        </div>
        <div class="wiz-role-preview" id="wizRolePreview"></div>
        <div class="wiz-error" data-err></div>
      </section>

      <section class="wiz-step" data-step="2">
        <div class="wiz-panel-head"><h4>${esc(tx('Secure the account', 'تأمين الحساب'))}</h4><p>${esc(tx('A strong starting password and a clean first sign-in flow.', 'كلمة مرور قوية لبداية آمنة وأول تسجيل دخول.'))}</p></div>
        <div class="form-grid">
          <label class="field"><span>${esc(t('usernameLbl'))} *</span>
            <div class="input-inline"><input type="text" name="username" id="wizUsername" autocomplete="off" placeholder="lina.mansouri"><button type="button" class="btn btn-ghost btn-sm" id="wizSuggest">${esc(tx('Suggest', 'اقترح'))}</button></div>
            <small class="field-hint" id="wizUserHint"></small>
          </label>
          <label class="field"><span>${esc(t('password'))} *</span>
            <div class="pass-wrap"><input type="password" name="password" id="wizPassword" autocomplete="new-password" placeholder="••••••••"><button type="button" class="pass-eye" id="wizEye" aria-label="Toggle password">${A.ico('eye', '', 16)}</button></div>
            <div class="strength" id="wizStrength"><span></span></div><small class="field-hint" id="wizStrengthLbl"></small>
          </label>
          <label class="field"><span>${esc(tx('Confirm password', 'تأكيد كلمة المرور'))}</span><input type="password" name="confirmPassword" id="wizConfirm" autocomplete="new-password" placeholder="••••••••"></label>
          <div class="field"><span>${esc(tx('Password assistant', 'مساعد كلمة المرور'))}</span><button type="button" class="btn btn-ghost btn-sm" id="wizGen">${A.ico('sparkles', '', 14)} ${esc(tx('Generate a secure password', 'توليد كلمة مرور آمنة'))}</button></div>
        </div>
        <div class="check-list mt-2">
          <label class="check-item"><input type="checkbox" name="mustChange" value="1" checked> ${esc(tx('Require a password change on first sign-in', 'طلب تغيير كلمة المرور عند أول دخول'))}</label>
          <label class="check-item"><input type="checkbox" name="welcomeEmail" value="1" checked> ${esc(tx('Prepare a welcome email with credentials (simulated)', 'تحضير بريد ترحيبي ببيانات الدخول (محاكاة)'))}</label>
        </div>
        <div class="wiz-error" data-err></div>
      </section>

      <section class="wiz-step" data-step="3">
        <div class="wiz-panel-head"><h4>${esc(tx('Review and create', 'المراجعة والإنشاء'))}</h4><p>${esc(tx('Everything is stored locally in this browser simulation.', 'تُحفظ كل البيانات محلياً داخل محاكاة المتصفح.'))}</p></div>
        <div id="wizReview"></div>
        <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${esc(tx('The account will be able to sign in immediately. You can open the full profile or switch into the new account after creation.', 'سيتمكن الحساب من الدخول مباشرة. يمكنك فتح الملف الكامل أو التبديل إلى الحساب الجديد بعد الإنشاء.'))}</div></div>
        <div class="wiz-error" data-err></div>
      </section>
    </form>`;
  }

  function wizValues() {
    const form = document.getElementById('modalForm');
    const fd = new FormData(form);
    const v = name => String(fd.get(name) || '').trim();
    return {
      nameEn: v('nameEn'), nameAr: v('nameAr'), titleEn: v('jobTitleEn'), titleAr: v('jobTitleAr'),
      email: v('email'), phone: v('phone'), roleId: v('roleId'), orgId: v('orgId'), branchId: v('branchId'),
      username: v('username'), password: String(fd.get('password') || ''), confirm: String(fd.get('confirmPassword') || ''),
      active: !!fd.get('active'), mustChange: !!fd.get('mustChange'), welcomeEmail: !!fd.get('welcomeEmail'),
      color: String(fd.get('color') || COLORS[0])
    };
  }
  function usernameTaken(username) {
    return S().users.some(u => u.username.toLowerCase() === String(username).trim().toLowerCase());
  }
  function validateStep(i, v) {
    if (i === 0) {
      if (!v.nameEn) return tx('English full name is required.', 'الاسم الكامل بالإنجليزية مطلوب.');
      if (!v.nameAr) return tx('Arabic full name is required.', 'الاسم الكامل بالعربية مطلوب.');
      if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return tx('Please enter a valid email address.', 'يرجى إدخال بريد إلكتروني صالح.');
    }
    if (i === 1) {
      if (!v.roleId || !roleOf(v.roleId)) return tx('Choose a role.', 'اختر دوراً.');
      if (!v.orgId || !orgOf(v.orgId)) return tx('Choose an organization.', 'اختر مؤسسة.');
    }
    if (i === 2) {
      if (!/^[a-zA-Z0-9._-]{3,}$/.test(v.username)) return tx('Username must be at least 3 characters (letters, numbers, dot, dash).', 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل (حروف، أرقام، نقطة، شرطة).');
      if (usernameTaken(v.username)) return tx('This username already exists.', 'اسم المستخدم مستخدم مسبقاً.');
      if (v.password.length < 6) return tx('Password must be at least 6 characters.', 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
      if (v.confirm && v.confirm !== v.password) return tx('Passwords do not match.', 'كلمتا المرور غير متطابقتين.');
    }
    return '';
  }
  function validateAll() {
    const v = wizValues();
    for (let i = 0; i < 3; i++) {
      const err = validateStep(i, v);
      if (err) return { step: i, message: err };
    }
    return { step: -1, message: '' };
  }
  function showWizError(message) {
    const panel = document.querySelector('.wiz-step.active');
    const el = panel ? panel.querySelector('[data-err]') : null;
    if (el) { el.textContent = message || ''; el.classList.toggle('show', !!message); }
    if (message) A.toast(message, 'danger');
  }
  function clearWizErrors() { document.querySelectorAll('.wiz-error').forEach(el => { el.textContent = ''; el.classList.remove('show'); }); }

  function refreshPreview() {
    const v = wizValues();
    const name = document.getElementById('wizPreviewName');
    const title = document.getElementById('wizPreviewTitle');
    const avatar = document.getElementById('wizAvatar');
    const pills = document.getElementById('wizPreviewPills');
    const role = roleOf(v.roleId);
    const branch = branchOf(v.branchId);
    if (name) name.textContent = v.nameEn || tx('New team member', 'عضو جديد');
    if (title) title.textContent = v.titleEn || (L(jobTitle({ roleId: v.roleId })) || L(role.name));
    if (avatar) { avatar.textContent = initials(v.nameEn); avatar.style.background = v.color || COLORS[0]; }
    if (pills) pills.innerHTML = `<span class="pill teal">${esc(L(role.name))}</span><span class="pill neutral">${esc(scopeLabel(role))}</span>${branch ? `<span class="pill info">${esc(L(branch.name))}</span>` : ''}`;
  }
  function refreshRolePreview() {
    const box = document.getElementById('wizRolePreview');
    if (!box) return;
    const v = wizValues();
    const role = roleOf(v.roleId);
    const org = orgOf(v.orgId);
    const branches = v.branchId ? [branchOf(v.branchId)].filter(Boolean) : S().branches.filter(b => b.orgId === v.orgId);
    box.innerHTML = `<div class="wiz-role-head"><span class="avatar" style="background:${COLORS[2]}">${esc((L(role.name) || 'R').charAt(0))}</span><div><b>${esc(L(role.name))}</b><div class="text-xs muted">${esc(scopeLabel(role))} · ${esc(org ? L(org.name) : '')}</div></div><span class="pill ${v.active ? 'ok' : 'neutral'} push">${esc(v.active ? t('active') : t('inactive'))}</span></div>
      <div class="wiz-perms">${PERMS.filter(p => role.perms && role.perms[p]).map(p => `<span class="kpi-chip">${esc(t(p))}</span>`).join('') || `<span class="text-xs muted">${esc(tx('Read-only access', 'وصول للقراءة فقط'))}</span>`}</div>
      <div class="text-xs muted mt-1">${esc(tx('Visible modules', 'الوحدات المتاحة'))}: ${esc(role.modules.map(m => t(m)).join(' · '))}</div>
      <div class="text-xs muted mt-1">${esc(tx('Branch scope', 'نطاق الفروع'))}: ${esc(branches.length)} ${esc(tx('branch(es)', 'فرع'))}</div>`;
  }
  function checkUsername() {
    const input = document.getElementById('wizUsername');
    const hint = document.getElementById('wizUserHint');
    if (!input || !hint) return;
    const v = input.value.trim();
    if (!v) { hint.textContent = tx('Choose a unique username.', 'اختر اسم مستخدم فريداً.'); hint.className = 'field-hint'; return; }
    if (!/^[a-zA-Z0-9._-]{3,}$/.test(v)) { hint.textContent = tx('3+ characters: letters, numbers, dot, dash.', '3 أحرف أو أكثر: حروف، أرقام، نقطة، شرطة.'); hint.className = 'field-hint danger-text'; return; }
    if (usernameTaken(v)) { hint.textContent = tx('Already taken', 'مستخدم مسبقاً'); hint.className = 'field-hint danger-text'; return; }
    hint.textContent = tx('Available', 'متاح'); hint.className = 'field-hint ok-text';
  }
  function strength() {
    const input = document.getElementById('wizPassword');
    const bar = document.querySelector('#wizStrength > span');
    const label = document.getElementById('wizStrengthLbl');
    if (!input || !bar || !label) return;
    const v = input.value;
    let score = 0;
    if (v.length >= 6) score++;
    if (v.length >= 10) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/\d/.test(v)) score++;
    if (/[^A-Za-z0-9]/.test(v)) score++;
    const level = Math.min(3, Math.max(0, Math.ceil(score / 2)));
    const colors = ['var(--danger)', 'var(--warn)', 'var(--teal)', 'var(--ok)'];
    bar.style.width = [0, 33, 66, 100][level] + '%';
    bar.style.background = colors[level];
    label.textContent = v ? [tx('Too weak', 'ضعيفة'), tx('Weak', 'ضعيفة'), tx('Good', 'جيدة'), tx('Strong', 'قوية')][level] : '';
    label.className = 'field-hint ' + (level < 2 && v ? 'danger-text' : level >= 2 ? 'ok-text' : '');
  }
  function regenerateUsername() {
    const n = document.getElementById('wizNameEn');
    let base = (n ? n.value : '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
    if (!base) base = 'user';
    let candidate = base, i = 2;
    while (usernameTaken(candidate)) candidate = base + '.' + i++;
    const input = document.getElementById('wizUsername');
    if (input) { input.value = candidate; input.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  function setWizStep(n) {
    wizStep = Math.max(0, Math.min(3, n));
    clearWizErrors();
    document.querySelectorAll('.wiz-step').forEach(p => p.classList.toggle('active', Number(p.dataset.step) === wizStep));
    document.querySelectorAll('.wiz-dot').forEach((d, i) => { d.classList.toggle('active', i === wizStep); d.classList.toggle('done', i < wizStep); });
    const bar = document.getElementById('wizProgress');
    if (bar) bar.style.width = ((wizStep / 3) * 100) + '%';
    const back = document.getElementById('wizBack');
    const next = document.getElementById('wizNext');
    const count = document.getElementById('wizCount');
    if (back) back.classList.toggle('hidden', wizStep === 0);
    if (next) next.textContent = wizStep === 3 ? tx('Create account', 'إنشاء الحساب') : tx('Next', 'التالي');
    if (count) count.textContent = tx(`Step ${wizStep + 1} of 4`, `الخطوة ${wizStep + 1} من 4`);
    if (wizStep === 3) refreshReview();
    if (wizStep === 1) refreshRolePreview();
  }
  function reviewHTML() {
    const v = wizValues();
    const role = roleOf(v.roleId);
    const org = orgOf(v.orgId);
    const branch = branchOf(v.branchId);
    return `<div class="wiz-review">
      <div class="wiz-review-head"><span class="avatar avatar-xl" style="background:${esc(v.color)}">${esc(initials(v.nameEn))}</span><div><b>${esc(v.nameEn)}</b><div class="text-sm muted">${esc(v.nameAr)}</div><div class="text-sm muted">${esc(v.titleEn || L(role.name))}${v.titleAr ? ' · ' + esc(v.titleAr) : ''}</div></div><span class="pill teal push">${esc(L(role.name))}</span></div>
      <div class="wiz-review-grid">
        <div><span>${esc(t('usernameLbl'))}</span><b class="mono">${esc(v.username)}</b></div>
        <div><span>${esc(t('organizations'))}</span><b>${esc(org ? L(org.name) : '—')}</b></div>
        <div><span>${esc(t('branch'))}</span><b>${esc(branch ? L(branch.name) : t('all'))}</b></div>
        <div><span>${esc(tx('Access scope', 'نطاق الوصول'))}</span><b>${esc(scopeLabel(role))}</b></div>
        <div><span>${esc(tx('Email', 'البريد الإلكتروني'))}</span><b>${esc(v.email || v.username + '@bankvision.dz')}</b></div>
        <div><span>${esc(tx('Phone', 'الهاتف'))}</span><b>${esc(v.phone || '—')}</b></div>
      </div>
      <div class="wiz-perms">${PERMS.filter(p => role.perms && role.perms[p]).map(p => `<span class="kpi-chip">${A.ico('check', '', 12)} ${esc(t(p))}</span>`).join('')}</div>
      <div class="wiz-checks"><span class="${v.active ? 'ok-text' : 'muted'}"><b class="ico-inline">${v.active ? A.ico('check', '', 13) : A.ico('circle', '', 13)}</b> ${esc(t('active'))}</span><span class="${v.mustChange ? 'ok-text' : 'muted'}"><b class="ico-inline">${v.mustChange ? A.ico('check', '', 13) : A.ico('circle', '', 13)}</b> ${esc(tx('Password change required', 'تغيير كلمة المرور مطلوب'))}</span><span class="${v.welcomeEmail ? 'ok-text' : 'muted'}"><b class="ico-inline">${v.welcomeEmail ? A.ico('check', '', 13) : A.ico('circle', '', 13)}</b> ${esc(tx('Welcome email', 'بريد الترحيب'))}</span></div>
    </div>`;
  }
  function refreshReview() {
    const box = document.getElementById('wizReview');
    if (box) box.innerHTML = reviewHTML();
  }
  function generatedPassword() {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ', lower = 'abcdefghijkmnopqrstuvwxyz', digits = '23456789', sym = '!@#$%&*';
    const all = upper + lower + digits + sym;
    const pick = set => set[Math.floor(Math.random() * set.length)];
    let out = pick(upper) + pick(lower) + pick(digits) + pick(sym);
    for (let i = 0; i < 8; i++) out += pick(all);
    return out.split('').sort(() => Math.random() - 0.5).join('');
  }
  function copyText(text, btn) {
    const done = () => {
      A.toast(tx('Copied to clipboard', 'تم النسخ'), 'ok');
      if (btn) {
        const old = btn.innerHTML;
        btn.innerHTML = A.ico('check', '', 14) + ' ' + tx('Copied', 'تم النسخ');
        setTimeout(() => { btn.innerHTML = old; }, 1300);
      }
    };
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done();
      } catch (e) { A.toast(tx('Could not copy automatically', 'تعذر النسخ تلقائياً'), 'danger'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fallback);
    else fallback();
  }

  function openUserWizard() {
    wizStep = 0; usernameTouched = false;
    A.showModal({
      title: tx('New user · guided setup', 'مستخدم جديد · إعداد موجّه'),
      size: 'xl',
      body: wizardHTML(),
      footer: `<span class="wiz-count push" id="wizCount"></span><button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('cancel'))}</button><button type="button" class="btn btn-ghost hidden" id="wizBack">${A.ico('arrow-left', '', 14)} ${esc(tx('Back', 'رجوع'))}</button><button type="submit" form="modalForm" class="btn btn-primary" id="wizNext">${esc(tx('Next', 'التالي'))}</button>`
    });
    const form = document.getElementById('modalForm');
    const back = document.getElementById('wizBack');
    const next = document.getElementById('wizNext');

    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = wizValues();
      if (wizStep < 3) {
        // Programmatic submissions (automation/tests) may skip the step UI when every field is valid.
        if (!e.submitter) {
          const auto = validateAll();
          if (!auto.message) { finishWizard(v); return; }
        }
        const stepErr = validateStep(wizStep, v);
        if (stepErr) { showWizError(stepErr); return; }
        setWizStep(wizStep + 1);
        refreshPreview(); refreshRolePreview();
        return;
      }
      const all = validateAll();
      if (all.message) { setWizStep(all.step); showWizError(all.message); return; }
      finishWizard(v);
    });
    back.addEventListener('click', () => setWizStep(wizStep - 1));
    next.addEventListener('click', e => {
      // Native submit will be handled by the form listener; prevent double handlers.
      if (e) e.stopPropagation();
    });
    form.addEventListener('input', e => {
      if (e.target.id === 'wizNameEn') { if (!usernameTouched) regenerateUsername(); refreshPreview(); }
      if (e.target.id === 'wizTitleEn') refreshPreview();
      if (e.target.id === 'wizUsername') { usernameTouched = true; checkUsername(); }
      if (e.target.id === 'wizPassword') strength();
      if (e.target.name === 'color') refreshPreview();
    });
    form.addEventListener('change', e => {
      if (e.target.id === 'wizOrg') {
        const br = document.getElementById('wizBranch');
        if (br) br.innerHTML = branchOptions(e.target.value, '');
        refreshRolePreview();
        refreshPreview();
      }
      if (e.target.id === 'wizRole') { refreshPreview(); refreshRolePreview(); }
      if (e.target.id === 'wizBranch') { refreshRolePreview(); refreshPreview(); }
      if (e.target.name === 'color') refreshPreview();
      if (e.target.id === 'wizUsername') checkUsername();
    });

    document.getElementById('wizSuggest').addEventListener('click', regenerateUsername);
    document.getElementById('wizGen').addEventListener('click', () => {
      const p = generatedPassword();
      const a = document.getElementById('wizPassword'), b = document.getElementById('wizConfirm');
      if (a) a.value = p;
      if (b) b.value = p;
      strength(); A.toast(tx('Secure password generated', 'تم توليد كلمة مرور آمنة'), 'ok');
    });
    document.getElementById('wizEye').addEventListener('click', e => {
      const p = document.getElementById('wizPassword');
      if (p) p.type = p.type === 'password' ? 'text' : 'password';
      e.currentTarget.innerHTML = A.ico(p && p.type === 'password' ? 'eye' : 'eye-off', '', 16);
    });
    document.getElementById('wizRolePreview').addEventListener('slot', () => {});

    setWizStep(0);
    refreshPreview();
    refreshRolePreview();
    checkUsername();
    setTimeout(() => { const n = document.getElementById('wizNameEn'); if (n) n.focus(); }, 60);
  }

  function finishWizard(v) {
    const now = new Date().toISOString();
    const role = roleOf(v.roleId);
    const u = {
      id: UID('u'), username: v.username, password: v.password, roleId: v.roleId, orgId: v.orgId,
      branchId: v.branchId || null, active: v.active,
      name: { en: v.nameEn, ar: v.nameAr },
      jobTitle: { en: v.titleEn || L(defaultTitle({ roleId: v.roleId })), ar: v.titleAr || defaultTitle({ roleId: v.roleId }).ar },
      email: v.email || (v.username + '@bankvision.dz'), phone: v.phone || '',
      color: v.color || COLORS[0], createdAt: now, createdBy: (current() || {}).id || 'system',
      lastLoginAt: null, loginCount: 0,
      onboarding: { welcome: false, welcomeShown: false, firstSignIn: false, passwordChanged: false, mustChange: v.mustChange, welcomeEmail: v.welcomeEmail },
      security: { twoFactor: false, lastPasswordChange: now, sessions: [] }
    };
    S().users.push(u);
    E.log('create', 'user', 'Created account ' + u.username + ' · ' + L(role.name));
    E.save();
    if (A.ui.page === 'admin') A.renderPage();
    showCreated(u);
  }

  function showCreated(u) {
    const role = roleOf(u.roleId);
    const org = orgOf(u.orgId);
    const branch = branchOf(u.branchId);
    const confetti = Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 53) % 100}%;--d:${(i % 6) * 120}ms;--c:${COLORS[i % COLORS.length]}"></i>`).join('');
    A.showModal({
      title: tx('Account created successfully', 'تم إنشاء الحساب بنجاح'),
      size: 'lg',
      body: `<div class="success-hero"><div class="success-burst" aria-hidden="true">${confetti}</div>
        <span class="success-check">${A.ico('check', '', 18)}</span>
        <span class="avatar avatar-xl" style="background:${esc(u.color)}">${esc(initials(u.name.en))}</span>
        <h3>${esc(u.name.en)}</h3>
        <p>${esc(L(role.name))} · ${esc(org ? L(org.name) : '')}${branch ? ' · ' + esc(L(branch.name)) : ''}</p>
        <div class="flex" style="justify-content:center;gap:.35rem"><span class="pill ok">${esc(t('active'))}</span><span class="pill teal">${esc(scopeLabel(role))}</span><span class="pill neutral">${esc(u.username)}</span></div>
      </div>
      <div class="cred-box">
        <div><span>${esc(t('usernameLbl'))}</span><b class="mono">${esc(u.username)}</b></div>
        <div><span>${esc(t('password'))}</span><b class="mono">${esc(u.password)}</b></div>
        <button type="button" class="btn btn-ghost btn-sm" id="createdCopy">${A.ico('copy', '', 14)} ${esc(tx('Copy credentials', 'نسخ بيانات الدخول'))}</button>
      </div>
      <div class="onboard-list">
        <div class="onboard-item done"><span>${A.ico('check', '', 12)}</span><div><b>${esc(tx('Account created', 'تم إنشاء الحساب'))}</b><small>${esc(fmtDate(u.createdAt, true))}</small></div></div>
        <div class="onboard-item done"><span>${A.ico('check', '', 12)}</span><div><b>${esc(tx('Access assigned', 'تم تعيين الوصول'))}</b><small>${esc(L(role.name))} · ${esc(scopeLabel(role))}</small></div></div>
        <div class="onboard-item ${u.onboarding.welcomeEmail ? 'done' : ''}"><span>${u.onboarding.welcomeEmail ? A.ico('check', '', 12) : A.ico('circle', '', 12)}</span><div><b>${esc(tx('Welcome email', 'بريد الترحيب'))}</b><small>${u.onboarding.welcomeEmail ? esc(tx('Prepared (simulated)', 'جاهز (محاكاة)')) : esc(tx('Skipped', 'تم التخطي'))}</small></div></div>
        <div class="onboard-item"><span>${A.ico('circle', '', 12)}</span><div><b>${esc(tx('First sign-in', 'أول تسجيل دخول'))}</b><small>${esc(tx('Waiting for the new user', 'بانتظار المستخدم الجديد'))}</small></div></div>
      </div>
      <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${esc(tx('Tip: use “Sign in as” to experience the exact app scope this new account will see.', 'نصيحة: استخدم «الدخول باسم» لتجربة نفس نطاق التطبيق الذي سيراه الحساب الجديد.'))}</div></div>`,
      footer: `<button type="button" class="btn btn-ghost" data-action="close-modal">${esc(tx('Done', 'تم'))}</button><button type="button" class="btn btn-ghost" id="createdProfile">${esc(tx('Open profile', 'فتح الملف'))}</button><button type="button" class="btn btn-primary" id="createdSignIn">${esc(tx('Sign in as', 'الدخول باسم'))} ${esc(u.name.en.split(' ')[0])}</button>`
    });
    document.getElementById('createdCopy').addEventListener('click', e => copyText(`Bank Vision DZ\nUsername: ${u.username}\nPassword: ${u.password}\nRole: ${L(role.name)}`, e.currentTarget));
    document.getElementById('createdProfile').addEventListener('click', () => { A.closeModal(); A.showProfile(u.id); });
    document.getElementById('createdSignIn').addEventListener('click', () => signInAs(u));
  }

  function signInAs(u) {
    A.closeModal();
    E.setSession(u.id);
    E.log('login', 'user', 'Signed in as ' + u.username, u.id);
    if (A.trackLogin) A.trackLogin(u);
    else u.lastLoginAt = new Date().toISOString();
    if (u.onboarding) { u.onboarding.firstSignIn = true; u.onboarding.welcomeShown = false; }
    E.save();
    A.startApp();
    A.toast(tx('Now signed in as ' + u.name.en, 'تم الدخول باسم ' + u.name.ar), 'ok');
  }

  /* =====================================================================
     WELCOME TOUR (first sign-in)
     ===================================================================== */
  A.maybeWelcome = function () {
    const u = current();
    if (!u || !u.onboarding) return;
    if (u.onboarding.welcomeShown) return;
    u.onboarding.welcomeShown = true;
    u.onboarding.firstSignIn = true;
    E.save();
    showWelcome(u);
  };

  function showWelcome(u) {
    const role = roleOf(u.roleId);
    const branch = branchOf(u.branchId);
    const modules = (role.modules || []).map(m => t(m));
    A.showModal({
      title: tx('Welcome aboard', 'مرحباً بك معنا'),
      size: 'lg',
      body: `<div class="welcome-hero"><span class="avatar avatar-xl" style="background:${esc(u.color || COLORS[0])}">${esc(initials(L(u.name)))}</span><div><h3>${esc(L(u.name))}</h3><p>${esc(L(jobTitle(u)))} · ${esc(L(role.name))}</p><div class="flex mt-1"><span class="pill ok">${esc(t('active'))}</span><span class="pill teal">${esc(scopeLabel(role))}</span>${branch ? `<span class="pill info">${esc(L(branch.name))}</span>` : ''}</div></div></div>
      <div class="welcome-grid">
        <div class="welcome-card"><span>${A.ico('dashboard', '', 17)}</span><b>${esc(tx('Your workspace', 'مساحتك'))}</b><p>${esc(tx('The dashboard, KPIs and reports are already filtered to your scope.', 'لوحة القيادة والمؤشرات والتقارير مفلترة تلقائياً حسب نطاقك.'))}</p></div>
        <div class="welcome-card"><span>${A.ico('grid', '', 17)}</span><b>${esc(tx('Your modules', 'وحداتك'))}</b><p>${esc(modules.slice(0, 6).join(' · '))}${modules.length > 6 ? ' …' : ''}</p></div>
        <div class="welcome-card"><span>${A.ico('sparkles', '', 17)}</span><b>${esc(tx('Your profile', 'ملفك الشخصي'))}</b><p>${esc(tx('Open the profile center to manage security, sessions and preferences.', 'افتح مركز الملف لإدارة الأمان والجلسات والتفضيلات.'))}</p></div>
      </div>
      <div class="onboard-list compact">
        ${onboardingSteps(u).map(s => `<div class="onboard-item ${s.done ? 'done' : ''}"><span>${s.done ? A.ico('check', '', 12) : A.ico('circle', '', 12)}</span><div><b>${esc(s.label)}</b><small>${esc(s.hint)}</small></div></div>`).join('')}
      </div>
      <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${esc(tx('This is a safe browser simulation. You can switch accounts at any time.', 'هذه محاكاة آمنة داخل المتصفح. يمكنك تبديل الحسابات في أي وقت.'))}</div></div>`,
      footer: `<button type="button" class="btn btn-ghost" data-action="close-modal">${esc(tx('Close', 'إغلاق'))}</button><button type="button" class="btn btn-ghost" id="welcomeProfile">${esc(t('profile'))}</button><button type="button" class="btn btn-primary" id="welcomeStart">${esc(tx('Start exploring', 'ابدأ الاستكشاف'))}</button>`
    });
    document.getElementById('welcomeProfile').addEventListener('click', () => { A.closeModal(); A.showProfile(u.id); });
    document.getElementById('welcomeStart').addEventListener('click', () => { A.closeModal(); A.navigate('dashboard'); });
  }

  /* =====================================================================
     PROFILE CENTER
     ===================================================================== */
  function profileHero(u) {
    const role = roleOf(u.roleId), org = orgOf(u.orgId), branch = branchOf(u.branchId);
    const logs = auditFor(u);
    const branches = branchNamesFor(u, role);
    return `<div class="profile-hero">
      <div class="profile-cover"></div>
      <div class="profile-id">
        <span class="avatar avatar-xl" style="background:${esc(u.color || COLORS[0])}">${esc(initials(L(u.name)))}</span>
        <div class="profile-id-text"><h3>${esc(L(u.name))}</h3><p>${esc(L(jobTitle(u)))}</p><div class="flex flex-wrap" style="gap:.35rem"><span class="pill teal">${esc(L(role.name))}</span><span class="pill neutral">${esc(org ? L(org.name) : '—')}</span><span class="pill ${u.active ? 'ok' : 'danger'}">${esc(u.active ? t('active') : t('inactive'))}</span>${branch ? `<span class="pill info">${esc(L(branch.name))}</span>` : ''}</div></div>
        <div class="profile-hero-side"><span class="text-xs muted">${esc(tx('Last sign-in', 'آخر دخول'))}</span><b>${esc(lastLogin(u) ? fmtDate(lastLogin(u), true) : tx('Never', 'أبداً'))}</b></div>
      </div>
    </div>
    <div class="profile-stats">
      <div><b>${role.modules.length}</b><span>${esc(t('modules'))}</span></div>
      <div><b>${permCount(role)}</b><span>${esc(t('permissions'))}</span></div>
      <div><b>${branches.length}</b><span>${esc(tx('branches in scope', 'فروع ضمن النطاق'))}</span></div>
      <div><b>${logs.length}</b><span>${esc(tx('audit events', 'حدث تدقيق'))}</span></div>
    </div>`;
  }
  function readiness(u) {
    const steps = onboardingSteps(u);
    const done = steps.filter(s => s.done).length;
    const pct = Math.round(done / steps.length * 100);
    return `<div class="mini-panel readiness">
      <div class="mini-head"><h4>${esc(tx('Account readiness', 'جاهزية الحساب'))}</h4><span class="pill ${pct === 100 ? 'ok' : 'warn'}">${pct}%</span></div>
      <div class="readiness-top"><div class="profile-ring" style="--pct:${pct}"><span><b>${done}</b><small>/ ${steps.length}</small></span></div><div class="text-sm muted">${esc(pct === 100 ? tx('This account is fully onboarded.', 'هذا الحساب مكتمل الإعداد.') : tx('Finish the remaining steps to complete onboarding.', 'أكمل الخطوات المتبقية لإتمام الإعداد.'))}</div></div>
      <div class="onboard-list compact">${steps.map(s => `<div class="onboard-item ${s.done ? 'done' : ''}"><span>${s.done ? A.ico('check', '', 12) : A.ico('circle', '', 12)}</span><div><b>${esc(s.label)}</b><small>${esc(s.hint)}</small></div></div>`).join('')}</div>
    </div>`;
  }
  function overviewPane(u) {
    const self = current() && current().id === u.id;
    const admin = E.can('admin', 'admin');
    const role = roleOf(u.roleId), org = orgOf(u.orgId);
    const branchField = admin
      ? `<label class="field"><span>${esc(t('branch'))}</span><select name="branchId">${branchOptions(u.orgId, u.branchId || '')}</select></label>`
      : `<label class="field"><span>${esc(t('branch'))}</span><input value="${esc(u.branchId ? L(branchOf(u.branchId) ? branchOf(u.branchId).name : '') : t('all'))}" readonly></label>`;
    return `<div class="profile-grid">
      <div class="mini-panel">
        <div class="mini-head"><h4>${esc(tx('Account details', 'بيانات الحساب'))}</h4><span class="text-xs muted">${esc(tx('Editable profile', 'ملف قابل للتعديل'))}</span></div>
        <form id="modalForm" class="form-grid" autocomplete="off">
          ${wField('Full name (EN)', 'nameEn', u.name.en, 'text', true)}
          ${wField('الاسم الكامل (AR)', 'nameAr', u.name.ar, 'text', true)}
          ${wField(tx('Job title (EN)', 'المسمى الوظيفي (EN)'), 'jobTitleEn', jobTitle(u).en, 'text')}
          ${wField(tx('Job title (AR)', 'المسمى الوظيفي (AR)'), 'jobTitleAr', jobTitle(u).ar, 'text')}
          ${wField(tx('Email', 'البريد الإلكتروني'), 'email', emailOf(u), 'email')}
          ${wField(tx('Phone', 'الهاتف'), 'phone', u.phone || '', 'text', false, 'placeholder="+213 5XX XX XX XX"')}
          ${wField(t('usernameLbl'), 'username', u.username, 'text', true)}
          ${branchField}
          <div class="field full"><span>${esc(t('role'))} · ${esc(t('organizations'))}</span><div class="readonly-row"><span class="pill teal">${esc(L(role.name))}</span><span class="pill neutral">${esc(org ? L(org.name) : '—')}</span><span class="pill info">${esc(scopeLabel(role))}</span>${self ? '' : `<span class="text-xs muted">${esc(tx('Managed from Administration', 'يُدار من الإدارة'))}</span>`}</div></div>
        </form>
      </div>
      <div class="profile-side">
        ${readiness(u)}
        <div class="mini-panel">
          <div class="mini-head"><h4>${esc(tx('At a glance', 'نظرة سريعة'))}</h4></div>
          <dl class="profile-kv">
            <dt>${esc(tx('Member since', 'عضو منذ'))}</dt><dd>${esc(fmtDate(joinDate(u)))}</dd>
            <dt>${esc(tx('Last sign-in', 'آخر دخول'))}</dt><dd>${esc(lastLogin(u) ? fmtDate(lastLogin(u), true) : tx('Never', 'أبداً'))}</dd>
            <dt>${esc(tx('Sign-in count', 'عدد مرات الدخول'))}</dt><dd>${esc(u.loginCount || (lastLogin(u) ? 1 : 0))}</dd>
            <dt>${esc(t('createdBy'))}</dt><dd>${esc(u.createdBy ? A.userName(u.createdBy) : tx('System seed', 'بيانات النظام'))}</dd>
            <dt>${esc(tx('Password changed', 'تغيير كلمة المرور'))}</dt><dd>${esc(fmtDate((u.security && u.security.lastPasswordChange) || joinDate(u)))}</dd>
          </dl>
        </div>
      </div>
    </div>`;
  }
  function accessPane(u) {
    const role = roleOf(u.roleId), org = orgOf(u.orgId);
    const branches = branchNamesFor(u, role);
    const admin = E.can('admin', 'admin');
    return `<div class="profile-grid">
      <div class="mini-panel">
        <div class="mini-head"><h4>${esc(tx('Role & permissions', 'الدور والصلاحيات'))}</h4><span class="pill teal">${esc(L(role.name))}</span></div>
        <div class="readonly-row mb-2"><span class="pill neutral">${esc(scopeLabel(role))}</span><span class="pill info">${esc(org ? L(org.name) : '—')}</span></div>
        <div class="perm-grid">${PERMS.map(p => `<div class="perm-row ${role.perms && role.perms[p] ? 'on' : ''}"><span>${esc(t(p))}</span><b>${role.perms && role.perms[p] ? A.ico('check', '', 13) : '—'}</b></div>`).join('')}</div>
        ${admin ? `<button type="button" class="btn btn-ghost btn-sm mt-2" id="profManage">${esc(tx('Manage users & roles', 'إدارة المستخدمين والأدوار'))}</button>` : ''}
      </div>
      <div class="profile-side">
        <div class="mini-panel">
          <div class="mini-head"><h4>${esc(tx('Visible modules', 'الوحدات المتاحة'))}</h4><span class="pill neutral">${role.modules.length}</span></div>
          <div class="wiz-perms">${role.modules.map(m => `<span class="kpi-chip">${esc(t(m))}</span>`).join('')}</div>
        </div>
        <div class="mini-panel">
          <div class="mini-head"><h4>${esc(tx('Branch scope', 'نطاق الفروع'))}</h4><span class="pill neutral">${branches.length}</span></div>
          ${branches.length ? branches.map(b => `<div class="branch-row"><span class="dot ok"></span><b>${esc(L(b.name))}</b><small class="push">${esc(b.code)} · ${esc(b.region || '')}</small></div>`).join('') : `<div class="text-sm muted">${esc(tx('No branch assigned — organization-wide access.', 'لا يوجد فرع معين — وصول على مستوى المؤسسة.'))}</div>`}
        </div>
      </div>
    </div>`;
  }
  function securityPane(u) {
    const sec = u.security || { twoFactor: false, sessions: [], lastPasswordChange: joinDate(u) };
    const sessions = loginSessions(u);
    const logs = auditFor(u).filter(l => l.action === 'login').slice(0, 6);
    return `<div class="profile-grid">
      <div class="profile-side">
        <div class="mini-panel">
          <div class="mini-head"><h4>${esc(tx('Password', 'كلمة المرور'))}</h4><span class="pill neutral">${esc(tx('Local simulation', 'محاكاة محلية'))}</span></div>
          <p class="text-sm muted" style="margin:.2rem 0 .8rem">${esc(tx('Generate a temporary password and share it securely. It is stored only in this browser.', 'ولّد كلمة مرور مؤقتة وشاركها بأمان. تُحفظ فقط في هذا المتصفح.'))}</p>
          <div class="profile-kv"><dt>${esc(tx('Last changed', 'آخر تغيير'))}</dt><dd>${esc(fmtDate(sec.lastPasswordChange || joinDate(u)))}</dd><dt>${esc(tx('Must change on next sign-in', 'يجب التغيير عند الدخول القادم'))}</dt><dd>${u.onboarding && u.onboarding.mustChange ? esc(tx('Yes', 'نعم')) : esc(tx('No', 'لا'))}</dd></div>
          <button type="button" class="btn btn-ghost btn-sm mt-2" id="secReset">${A.ico('refresh', '', 14)} ${esc(tx('Generate temporary password', 'توليد كلمة مرور مؤقتة'))}</button>
        </div>
        <div class="mini-panel">
          <div class="mini-head"><h4>${esc(tx('Two-factor authentication', 'المصادقة الثنائية'))}</h4><span class="pill ${sec.twoFactor ? 'ok' : 'neutral'}">${esc(sec.twoFactor ? tx('Enabled', 'مفعلة') : tx('Disabled', 'معطلة'))}</span></div>
          <p class="text-sm muted" style="margin:.2rem 0 .8rem">${esc(tx('Simulate an authenticator app challenge for this account.', 'حاكِ تحدي تطبيق المصادقة لهذا الحساب.'))}</p>
          <button type="button" class="btn ${sec.twoFactor ? 'btn-ghost' : 'btn-teal'} btn-sm" id="sec2fa">${sec.twoFactor ? esc(tx('Disable 2FA', 'تعطيل 2FA')) : esc(tx('Enable 2FA', 'تفعيل 2FA'))}</button>
        </div>
      </div>
      <div class="profile-side">
        <div class="mini-panel">
          <div class="mini-head"><h4>${esc(tx('Active sessions', 'الجلسات النشطة'))}</h4><span class="pill neutral">${sessions.length}</span></div>
          ${sessions.length ? sessions.map(s => `<div class="session-row"><span class="dot ${s.current ? 'ok' : 'neutral'}"></span><div><b>${esc(s.browser || 'Browser')} · ${esc(s.device || 'Desktop')}</b><small>${esc(s.location || 'Algiers, DZ')} · ${esc(s.ip || '192.168.1.10')}</small><small>${esc(fmtDate(s.at, true))}</small></div>${s.current ? `<span class="pill ok push">${esc(tx('This device', 'هذا الجهاز'))}</span>` : `<button type="button" class="btn btn-ghost btn-sm push" data-end-session="${esc(s.id)}">${esc(tx('End', 'إنهاء'))}</button>`}</div>`).join('') : `<div class="text-sm muted">${esc(tx('No sessions recorded yet.', 'لا توجد جلسات مسجلة بعد.'))}</div>`}
        </div>
        <div class="mini-panel">
          <div class="mini-head"><h4>${esc(tx('Sign-in history', 'سجل الدخول'))}</h4></div>
          ${logs.length ? logs.map(l => `<div class="session-row"><span class="dot ok"></span><div><b>${esc(l.details || 'Sign in')}</b><small>${esc(fmtDate(l.at, true))}</small></div></div>`).join('') : `<div class="text-sm muted">${esc(tx('No sign-in events yet.', 'لا توجد أحداث دخول بعد.'))}</div>`}
        </div>
      </div>
    </div>`;
  }
  function activityPane(u) {
    const logs = auditFor(u).slice(0, 20);
    const seeded = [
      { at: joinDate(u), action: 'create', details: 'Account provisioned in Bank Vision DZ' },
      { at: u.createdAt || joinDate(u), action: 'security', details: 'Credentials configured for local simulation' }
    ];
    const list = logs.length ? logs : seeded;
    return `<div class="mini-panel">
      <div class="mini-head"><h4>${esc(tx('Account activity', 'نشاط الحساب'))}</h4><span class="pill neutral">${list.length}</span></div>
      <div class="activity-feed">${list.map(l => `<div class="activity-row"><span class="activity-dot ${String(l.action).includes('delete') ? 'danger' : String(l.action).includes('login') ? 'ok' : ''}"></span><div><b>${esc(l.details || l.action)}</b><small>${esc(l.action)} · ${esc(l.entity || 'system')} · ${esc(fmtDate(l.at, true))}</small></div></div>`).join('')}</div>
      <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${esc(tx('Every create, edit, login and export in this simulation is written to the local audit log.', 'كل إنشاء أو تعديل أو دخول أو تصدير في هذه المحاكاة يُسجّل في سجل التدقيق المحلي.'))}</div></div>
    </div>`;
  }
  function paneFor(u, tab) {
    if (tab === 'access') return accessPane(u);
    if (tab === 'security') return securityPane(u);
    if (tab === 'activity') return activityPane(u);
    return overviewPane(u);
  }

  A.showProfile = function (userId) {
    const u = userId ? S().users.find(x => x.id === userId) : current();
    if (!u) return;
    const self = current() && current().id === u.id;
    const admin = E.can('admin', 'admin');
    let tab = 'overview';
    const tabs = [['overview', tx('Overview', 'نظرة عامة')], ['access', tx('Access', 'الوصول')], ['security', tx('Security', 'الأمان')], ['activity', tx('Activity', 'النشاط')]];
    A.showModal({
      title: (self ? t('profileTitle') : tx('Profile', 'الملف')) + ' · ' + L(u.name),
      size: 'xl',
      body: `<div class="profile-modal">${profileHero(u)}
        <div class="profile-tabs" id="profileTabs">${tabs.map(([k, l]) => `<button type="button" class="profile-tab ${k === 'overview' ? 'active' : ''}" data-ptab="${k}">${esc(l)}</button>`).join('')}</div>
        <div id="profilePane">${overviewPane(u)}</div></div>`,
      footer: `<button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('close'))}</button>${admin && !self ? `<button type="button" class="btn btn-ghost" id="profSignIn">${esc(tx('Sign in as', 'الدخول باسم'))}</button>` : ''}<button type="button" class="btn btn-primary" type="submit" form="modalForm" id="profSave">${esc(t('save'))}</button>`
    });

    const pane = document.getElementById('profilePane');
    const saveBtn = document.getElementById('profSave');
    const wirePane = () => {
      if (tab === 'overview') {
        const form = document.getElementById('modalForm');
        if (form) form.addEventListener('submit', e => {
          e.preventDefault();
          const fd = new FormData(form);
          const nameEn = String(fd.get('nameEn') || '').trim();
          const nameAr = String(fd.get('nameAr') || '').trim();
          const username = String(fd.get('username') || '').trim();
          if (!nameEn || !nameAr || !username) { A.toast(t('required'), 'danger'); return; }
          if (S().users.some(x => x.id !== u.id && x.username.toLowerCase() === username.toLowerCase())) { A.toast(tx('Username already exists', 'اسم المستخدم مستخدم مسبقاً'), 'danger'); return; }
          u.name = { en: nameEn, ar: nameAr };
          u.jobTitle = { en: String(fd.get('jobTitleEn') || '').trim(), ar: String(fd.get('jobTitleAr') || '').trim() };
          u.email = String(fd.get('email') || '').trim();
          u.phone = String(fd.get('phone') || '').trim();
          u.username = username;
          if (admin && fd.get('branchId') !== null) u.branchId = String(fd.get('branchId') || '') || null;
          E.log('update', 'user', 'Profile updated for ' + u.username);
          E.save();
          A.renderNav(); A.renderTopbar(); A.renderPage();
          A.toast(t('successSave'), 'ok');
          A.showProfile(u.id);
        });
      }
      if (tab === 'security') {
        const reset = document.getElementById('secReset');
        if (reset) reset.addEventListener('click', () => resetPassword(u));
        const two = document.getElementById('sec2fa');
        if (two) two.addEventListener('click', () => {
          const sec = u.security || (u.security = { sessions: [] });
          sec.twoFactor = !sec.twoFactor;
          E.log('update', 'user', (sec.twoFactor ? 'Enabled' : 'Disabled') + ' two-factor for ' + u.username);
          E.save(); A.toast(sec.twoFactor ? tx('Two-factor enabled (simulated)', 'تم تفعيل المصادقة الثنائية (محاكاة)') : tx('Two-factor disabled', 'تم تعطيل المصادقة الثنائية'), 'ok');
          renderTab('security');
        });
        pane.querySelectorAll('[data-end-session]').forEach(btn => btn.addEventListener('click', () => {
          const sec = u.security || (u.security = { sessions: [] });
          sec.sessions = (sec.sessions || []).filter(s => s.id !== btn.dataset.endSession);
          E.log('update', 'user', 'Ended a session for ' + u.username);
          E.save(); A.toast(tx('Session ended', 'تم إنهاء الجلسة'), 'ok'); renderTab('security');
        }));
      }
      if (tab === 'access') {
        const manage = document.getElementById('profManage');
        if (manage) manage.addEventListener('click', () => { A.closeModal(); A.ui.adminTab = 'users'; A.navigate('admin'); });
      }
    };
    const setActive = () => {
      document.querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('active', b.dataset.ptab === tab));
      saveBtn.classList.toggle('hidden', tab !== 'overview');
    };
    const renderTab = k => { tab = k; pane.innerHTML = paneFor(u, tab); setActive(); wirePane(); };
    document.getElementById('profileTabs').addEventListener('click', e => {
      const b = e.target.closest('[data-ptab]');
      if (b) renderTab(b.dataset.ptab);
    });
    setActive(); wirePane();
    if (admin && !self) {
      const si = document.getElementById('profSignIn');
      if (si) si.addEventListener('click', () => signInAs(u));
    }
  };

  function resetPassword(u) {
    const pwd = generatedPassword();
    A.confirm(tx('Generate a new temporary password for ' + L(u.name) + '? The current password will stop working.', 'توليد كلمة مرور مؤقتة جديدة لـ ' + L(u.name) + '؟ ستتوقف كلمة المرور الحالية عن العمل.'), () => {
      u.password = pwd;
      u.security = u.security || { sessions: [] };
      u.security.lastPasswordChange = new Date().toISOString();
      if (u.onboarding) u.onboarding.mustChange = true;
      E.log('update', 'user', 'Temporary password generated for ' + u.username);
      E.save();
      A.showModal({
        title: tx('Temporary password', 'كلمة مرور مؤقتة'),
        size: 'sm',
        body: `<div class="notice warn"><span class="notice-ico">${A.ico('alert-triangle', '', 17)}</span><div>${esc(tx('Share this password securely. It is only shown in this simulation.', 'شارك كلمة المرور بأمان. تُعرض فقط في هذه المحاكاة.'))}</div></div>
          <div class="cred-box single"><div><span>${esc(t('usernameLbl'))}</span><b class="mono">${esc(u.username)}</b></div><div><span>${esc(t('password'))}</span><b class="mono">${esc(pwd)}</b></div><button type="button" class="btn btn-ghost btn-sm" id="tempCopy">${A.ico('copy', '', 14)} ${esc(tx('Copy', 'نسخ'))}</button></div>`,
        footer: `<button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('close'))}</button><button type="button" class="btn btn-primary" id="tempBack">${esc(tx('Back to profile', 'العودة للملف'))}</button>`
      });
      document.getElementById('tempCopy').addEventListener('click', e => copyText(`Username: ${u.username}\nPassword: ${pwd}`, e.currentTarget));
      document.getElementById('tempBack').addEventListener('click', () => { A.closeModal(); A.showProfile(u.id); });
      A.toast(tx('Temporary password set', 'تم تعيين كلمة مرور مؤقتة'), 'ok');
    });
  }

  /* Replace the simple user form with the guided wizard for NEW users only. */
  A.actions['add-user'] = () => openUserWizard();
})();
