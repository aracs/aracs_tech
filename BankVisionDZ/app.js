/* Bank Vision DZ — Application shell, auth, dashboard, data & operations */
(function () {
  'use strict';
  const E = window.BVE;
  const A = window.App = window.App || {};
  A.actions = A.actions || {};
  A.forms = A.forms || {};
  A.views = A.views || {};

  let S = E.state;
  const t = E.t, esc = E.esc, L = E.L, fmt = E.fmt, fmtC = E.fmtCompact, fmtDate = E.fmtDate;
  A.ui = {
    page: 'dashboard', dataTab: 'records', dataQuery: '', dataStatus: 'all', dataStatusFilter: 'all',
    opsTab: 'customers', opsQuery: '', opsBranch: 'all',
    kpiSelected: 'k_net_margin', finKpi: 'k_net_margin', opKpi: 'k_avg_processing',
    benchKpi: 'k_net_margin', benchView: 'branch', goalFilter: 'all', alertsTab: 'list',
    alertSeverity: 'all', alertStatus: 'open', adminTab: 'orgs', auditQuery: '',
    reportSections: ['summary','financial','operational','branch','bsc','gap','alert'],
    reportTemplate: '', reportTitle: '', insights: null, insightsRun: false, importResult: null,
    versionRecord: null
  };

  /* ================= helpers ================= */
  A.t = t; A.esc = esc; A.L = L; A.fmt = fmt; A.fmtC = fmtC; A.ui = A.ui;
  A.ico = (name, cls, size) => (window.BVI ? window.BVI.icon(name, cls, size) : '');
  A.sync = () => { S = E.state; };
  A.branch = id => S.branches.find(b => b.id === id);
  A.branchName = id => { const b = A.branch(id); return b ? L(b.name) : '—'; };
  A.org = id => S.orgs.find(o => o.id === id);
  A.user = id => S.users.find(u => u.id === id);
  A.userName = id => { const u = A.user(id); return u ? L(u.name) : '—'; };
  A.role = id => S.roles.find(r => r.id === id);
  A.roleName = id => { const r = A.role(id); return r ? L(r.name) : '—'; };
  A.kpi = id => S.kpis.find(k => k.id === id);
  A.kpiName = id => { const k = A.kpi(id); return k ? L(k.name) : '—'; };
  A.can = E.can;
  A.currentUser = E.currentUser;
  A.currentRole = E.currentRole;
  A.scopeIds = function () {
    const allowed = new Set(E.allowedBranchIds());
    let ids = S.branches.filter(b => allowed.has(b.id) && b.orgId === S.settings.orgId).map(b => b.id);
    if (S.settings.branchId && S.settings.branchId !== 'all') ids = ids.filter(id => id === S.settings.branchId);
    return ids;
  };
  A.scopePeriod = () => S.settings.period;
  A.scopeBranches = () => S.branches.filter(b => A.scopeIds().includes(b.id));
  A.scopeRecords = (status = 'approved') => {
    const ids = A.scopeIds(), p = S.settings.period;
    return S.records.filter(r => (!status || r.status === status) && ids.includes(r.branchId) && (!p || p === 'all' || r.period === p));
  };
  A.periodRecords = (period, branchIds, status = 'approved') => {
    const ids = branchIds || A.scopeIds();
    return S.records.filter(r => (!status || r.status === status) && ids.includes(r.branchId) && (!period || period === 'all' || r.period === period));
  };
  A.periodDelta = (curr, prev) => (prev ? (curr - prev) / Math.abs(prev) * 100 : 0);
  A.pill = (label, cls) => `<span class="pill ${esc(cls || 'neutral')}">${esc(label)}</span>`;
  A.statusPill = status => {
    const map = { good: ['ok', 'good'], excellent: ['ok', 'excellent'], achieved: ['ok', 'achieved'], active: ['ok', 'active'], approved: ['ok', 'approved'], resolved: ['ok', 'resolved'], processed: ['ok', 'processed'], completed: ['ok', 'completed'], ontrack: ['ok', 'ontrack'], onTrack: ['ok', 'ontrack'], improving: ['ok', 'improving'], stable: ['neutral', 'stable'],
      warning: ['warn', 'warning'], warn: ['warn', 'warning'], pending: ['warn', 'pending'], atrisk: ['warn', 'at risk'], inprogress: ['info', 'in progress'], late: ['warn', 'late'], medium: ['warn', 'medium'], open: ['info', 'open'], acknowledged: ['info', 'acknowledged'], underreview: ['warn', 'under review'],
      critical: ['danger', 'critical'], rejected: ['danger', 'rejected'], inactive: ['danger', 'inactive'], failed: ['danger', 'failed'], high: ['danger', 'high'], declining: ['danger', 'declining'], 'not started': ['neutral', 'not started'] };
    const key = String(status).toLowerCase().replace(/\s+/g, '');
    const found = map[key] || ['neutral', status];
    return A.pill(t(found[1]) === found[1] ? found[1] : t(found[1]), found[0]);
  };
  A.kpiStatusLabel = st => ({ good: t('good'), warning: t('warning'), critical: t('critical'), neutral: t('noData') }[st] || st);
  A.progress = (pct, cls) => `<div class="progress ${esc(cls || '')}"><span style="width:${E.clamp(Number(pct) || 0, 0, 100)}%"></span></div>`;
  A.empty = (text) => `<div class="empty"><div class="empty-icon">${A.ico('inbox', '', 30)}</div>${esc(text || t('noData'))}</div>`;
  A.pageHead = (titleKey, sub, actions) => `<div class="page-head"><div><h1>${esc(typeof titleKey === 'string' && E.DICT[titleKey] ? t(titleKey) : titleKey)}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="page-actions">${actions || ''}</div></div>`;
  A.card = (title, sub, body, actions, cls) => `<section class="card ${cls || ''}"><div class="card-head"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${actions ? `<div class="flex">${actions}</div>` : ''}</div><div class="card-body">${body}</div></section>`;
  A.inputField = (label, name, value = '', type = 'text', required = false, attrs = '') => `<label class="field"><span>${esc(label)}${required ? ' *' : ''}</span><input type="${type}" name="${esc(name)}" value="${esc(value)}" ${required ? 'required' : ''} ${attrs}></label>`;
  A.selectField = (label, name, value, options, required = false) => `<label class="field"><span>${esc(label)}${required ? ' *' : ''}</span><select name="${esc(name)}" ${required ? 'required' : ''}>${options.map(o => { const v = typeof o === 'object' ? o.value : o; const lb = typeof o === 'object' ? o.label : o; return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(lb)}</option>`; }).join('')}</select></label>`;
  A.textArea = (label, name, value = '', required = false) => `<label class="field full"><span>${esc(label)}${required ? ' *' : ''}</span><textarea name="${esc(name)}" ${required ? 'required' : ''}>${esc(value)}</textarea></label>`;
  A.tabBar = (items, current, key) => `<div class="tabs">${items.map(i => `<button type="button" class="tab ${i.value === current ? 'active' : ''}" data-action="set-tab" data-key="${key}" data-value="${esc(i.value)}">${esc(i.label)}</button>`).join('')}</div>`;

  A.toast = function (msg, type = 'ok') {
    const root = document.getElementById('toastRoot');
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 320); }, 3400);
  };
  A.log = E.log;
  A.commit = function (msg, type = 'ok') {
    E.save(); S = E.state;
    A.renderNav(); A.renderTopbar(); A.renderPage();
    if (msg) A.toast(msg, type);
  };
  A.refresh = function () { S = E.state; A.renderShell(); };

  /* ================= modal ================= */
  A.showModal = function (opts) {
    const o = opts || {};
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-overlay" data-action="overlay" data-modal="1">
      <div class="modal ${o.size || ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title || '')}">
        <div class="modal-head"><h3>${esc(o.title || '')}</h3><button type="button" class="modal-close" data-action="close-modal" aria-label="Close">${A.ico('x', '', 16)}</button></div>
        <div class="modal-body">${o.body || ''}</div>
        ${o.footer ? `<div class="modal-foot">${o.footer}</div>` : ''}
      </div></div>`;
    document.body.style.overflow = 'hidden';
  };
  A.closeModal = function () {
    document.getElementById('modalRoot').innerHTML = '';
    document.body.style.overflow = '';
  };
  A.modalForm = function (opts) {
    const o = opts || {};
    A.showModal({
      title: o.title, size: o.size,
      body: `<form id="modalForm" autocomplete="off">${o.body || ''}</form>`,
      footer: `<button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('cancel'))}</button><button type="submit" form="modalForm" class="btn ${o.danger ? 'btn-danger' : 'btn-primary'}">${esc(o.submitText || t('save'))}</button>`
    });
    const form = document.getElementById('modalForm');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(form);
      const result = o.onSubmit ? o.onSubmit(fd, form) : null;
      if (result === false) return;
      A.closeModal();
    });
    if (o.onMount) o.onMount(form);
  };
  A.confirm = function (message, onYes, opts) {
    const o = opts || {};
    A.showModal({
      title: o.title || t('confirm'), size: 'sm',
      body: `<p style="margin:0;line-height:1.6">${esc(message)}</p>`,
      footer: `<button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('cancel'))}</button><button type="button" class="btn ${o.danger === false ? 'btn-primary' : 'btn-danger'}" id="confirmYes">${esc(o.yes || t('confirm'))}</button>`
    });
    document.getElementById('confirmYes').addEventListener('click', () => { A.closeModal(); onYes(); });
  };

  /* ================= i18n & theme ================= */
  A.applyStatic = function () {
    const lang = S.settings.lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    document.body.classList.toggle('theme-dark', S.settings.theme === 'dark');
    document.body.classList.toggle('pref-reduce-motion', !!S.settings.reduceMotion);
    document.body.classList.toggle('pref-compact', !!S.settings.compact);
    A.syncThemeChrome();
    const ll = document.getElementById('loginLang');
    if (ll) {
      const llLabel = document.getElementById('loginLangLabel') || ll;
      llLabel.textContent = lang === 'ar' ? 'English' : 'العربية';
      ll.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
      ll.setAttribute('title', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    }
    const lbBtn = document.getElementById('langBtn'); if (lbBtn) lbBtn.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    A.renderSignupOptions();
  };
  A.syncThemeChrome = function () {
    const btn = document.getElementById('themeBtn'); if (!btn) return;
    const dark = S.settings.theme === 'dark';
    btn.innerHTML = A.ico(dark ? 'sun' : 'moon', '', 18);
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    btn.setAttribute('title', S.settings.lang === 'ar' ? 'المظهر' : 'Theme');
  };
  A.toggleLang = function () {
    S.settings.lang = S.settings.lang === 'ar' ? 'en' : 'ar';
    E.save(); E.t; A.applyStatic();
    if (E.currentUser()) { A.renderNav(); A.renderTopbar(); A.renderPage(); }
    A.renderDemoAccounts();
    const err = document.getElementById('loginError'); if (err) err.textContent = '';
  };

  /* ================= auth ================= */
  A.renderDemoAccounts = function () {
    const wrap = document.getElementById('demoAccounts'); if (!wrap) return;
    wrap.innerHTML = S.users.slice(0, 6).map(u => {
      const initial = (u.username || '?').charAt(0).toUpperCase();
      return `<button type="button" class="demo-acct" data-action="fill-login" data-user="${esc(u.username)}" data-pass="${esc(u.password)}" title="${esc(L(u.name))} · ${esc(u.username)} / ${esc(u.password)}">
        <span class="demo-avatar">${esc(initial)}</span>
        <span class="demo-info">
          <b>${esc(L(u.name))}</b>
          <span class="demo-role">${esc(A.roleName(u.roleId))}</span>
          <span class="demo-cred">${esc(u.username)} · ${esc(u.password)}</span>
        </span>
      </button>`;
    }).join('');
  };

  /* self-service account creation from the login screen */
  A.renderSignupOptions = function () {
    const roleSel = document.getElementById('suRole');
    const brSel = document.getElementById('suBranch');
    if (!roleSel || !brSel) return;
    const roles = (S.roles || []).filter(r => r.id !== 'r_admin');
    const prevRole = roleSel.value;
    roleSel.innerHTML = roles.map(r => `<option value="${esc(r.id)}">${esc(L(r.name))}</option>`).join('');
    roleSel.value = roles.some(r => r.id === prevRole) ? prevRole : ((roles.find(r => r.id === 'r_analyst') || roles[0] || {}).id || '');
    const prevBranch = brSel.value;
    brSel.innerHTML = `<option value="">${esc(t('loginAllBranches'))}</option>` + (S.branches || []).map(b => `<option value="${esc(b.id)}">${esc(L(b.name))}</option>`).join('');
    if (prevBranch && (S.branches || []).some(b => b.id === prevBranch)) brSel.value = prevBranch;
  };
  A.resetSignupForm = function () {
    ['suName', 'suUser', 'suEmail', 'suPass', 'suPass2'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    const roleSel = document.getElementById('suRole'); if (roleSel) roleSel.value = 'r_analyst';
    const brSel = document.getElementById('suBranch'); if (brSel) brSel.value = '';
    const suPass = document.getElementById('suPass'); if (suPass) suPass.type = 'password';
    const suEye = document.getElementById('suEye'); if (suEye) suEye.innerHTML = A.ico('eye', '', 17);
    const err = document.getElementById('signupError'); if (err) { err.classList.add('hidden'); err.textContent = ''; }
  };
  A.setLoginMode = function (mode) {    A.loginMode = mode === 'signup' ? 'signup' : 'login';
    const signup = A.loginMode === 'signup';
    const lp = document.getElementById('loginPanel');
    const sp = document.getElementById('signupPanel');
    const panel = document.querySelector('.login-form-panel');
    if (lp) lp.classList.toggle('hidden', signup);
    if (sp) sp.classList.toggle('hidden', !signup);
    if (panel) panel.classList.toggle('signup-mode', signup);
    ['loginError', 'signupError'].forEach(id => { const el = document.getElementById(id); if (el) { el.classList.add('hidden'); el.textContent = ''; } });
    if (signup) A.renderSignupOptions();
    const focus = document.getElementById(signup ? 'suName' : 'loginUser');
    if (focus) setTimeout(() => { try { focus.focus(); } catch (e) {} }, 40);
  };
  A.createAccount = function () {
    const val = id => { const el = document.getElementById(id); return el ? el.value : ''; };
    const name = val('suName').trim();
    const username = val('suUser').trim();
    const email = val('suEmail').trim();
    const pass = val('suPass');
    const pass2 = val('suPass2');
    const roleId = val('suRole');
    const branchId = val('suBranch');
    const errEl = document.getElementById('signupError');
    const fail = key => { errEl.textContent = t(key); errEl.classList.remove('hidden'); return false; };
    if (name.length < 2) return fail('suErrName');
    if (!/^[A-Za-z0-9._-]{3,20}$/.test(username)) return fail('suErrUser');
    if (S.users.some(u => String(u.username).toLowerCase() === username.toLowerCase())) return fail('suErrUserTaken');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('suErrEmail');
    if (pass.length < 6) return fail('suErrPass');
    if (pass !== pass2) return fail('suErrPassMatch');
    const role = S.roles.find(r => r.id === roleId);
    if (!role || role.id === 'r_admin') return fail('suErrRole');
    if (role.scope === 'branch' && !branchId) return fail('suErrBranch');
    const now = new Date().toISOString();
    const colors = ['#0f766e', '#164e63', '#4c1d95', '#9a3412', '#1e3a8a', '#3f6212'];
    const user = {
      id: E.uid('u'), username, password: pass,
      name: { en: name, ar: name }, roleId, orgId: S.settings.orgId || (S.orgs[0] && S.orgs[0].id) || 'o_bvdz',
      branchId: branchId || null, active: true, color: colors[S.users.length % colors.length],
      jobTitle: { en: A.roleName(roleId), ar: A.roleName(roleId) },
      email: email || (username + '@bankvision.dz'), phone: '',
      createdAt: now, createdBy: 'self-service', lastLoginAt: null, loginCount: 0,
      onboarding: { welcome: false, welcomeShown: false, firstSignIn: false, passwordChanged: true, mustChange: false, welcomeEmail: false },
      security: { twoFactor: false, lastPasswordChange: now, sessions: [] }
    };
    S.users.push(user);
    E.log('create', 'user', 'Self-registered account ' + username, user.id);
    E.save();
    if (errEl) { errEl.classList.add('hidden'); errEl.textContent = ''; }
    A.renderDemoAccounts();
    A.setLoginMode('login');
    A.resetSignupForm();
    A.login(username, pass);
    A.toast(t('suSuccess'), 'ok');
    return true;
  };

  A.trackLogin = function (user) {    if (!user) return;
    const now = new Date().toISOString();
    const ua = navigator.userAgent || '';
    const browser = /Edg\//.test(ua) ? 'Microsoft Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    const mobile = /Mobi|Android|iPhone|iPad/i.test(ua);
    user.lastLoginAt = now;
    user.loginCount = (user.loginCount || 0) + 1;
    user.onboarding = Object.assign({ welcome: true, welcomeShown: true, firstSignIn: false, passwordChanged: true }, user.onboarding || {});
    user.onboarding.firstSignIn = true;
    user.security = Object.assign({ twoFactor: false, lastPasswordChange: user.createdAt || now, sessions: [] }, user.security || {});
    const sec = user.security;
    sec.sessions = (Array.isArray(sec.sessions) ? sec.sessions : []).map(s => ({ ...s, current: false }));
    sec.sessions.unshift({
      id: E.uid('sess'), device: mobile ? 'Mobile' : 'Desktop', browser,
      ip: '192.168.1.' + (20 + Math.floor(Math.random() * 200)),
      location: 'Algiers, DZ (simulated)', at: now, current: true
    });
    if (sec.sessions.length > 6) sec.sessions.length = 6;
  };
  A.login = function (username, password) {
    const user = S.users.find(u => u.username.toLowerCase() === String(username).trim().toLowerCase());
    const errEl = document.getElementById('loginError');
    if (!user || user.password !== password) { errEl.textContent = S.settings.lang === 'ar' ? 'اسم المستخدم أو كلمة المرور غير صحيحة.' : 'Incorrect username or password.'; errEl.classList.remove('hidden'); return; }
    if (!user.active) { errEl.textContent = S.settings.lang === 'ar' ? 'هذا الحساب معطل.' : 'This account is disabled.'; errEl.classList.remove('hidden'); return; }
    E.setSession(user.id);
    E.log('login', 'user', 'Signed in as ' + user.username, user.id);
    A.trackLogin(user);
    E.save();
    errEl.classList.add('hidden');
    A.startApp();
  };
  A.logout = function () {
    E.setSession(null);
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('userDropdown').classList.add('hidden');
    A.closeModal();
    A.toast(S.settings.lang === 'ar' ? 'تم تسجيل الخروج بأمان' : 'Signed out securely', 'ok');
    document.getElementById('loginUser').value = '';
    document.getElementById('loginPass').value = '';
    A.resetSignupForm();
    A.setLoginMode('login');
  };
  A.startApp = function () {
    S = E.state;
    const user = E.currentUser();
    if (!user) return;
    const role = E.currentRole();
    if (role.scope === 'branch' && user.branchId) { S.settings.branchId = user.branchId; S.settings.orgId = user.orgId; }
    else { S.settings.orgId = user.orgId || S.settings.orgId; S.settings.branchId = 'all'; }
    E.save();
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');
    A.applyStatic();
    A.renderNav();
    A.renderTopbar();
    A.refreshAlerts();
    const landing = S.settings.landing && role.modules.includes(S.settings.landing) ? S.settings.landing : 'dashboard';
    A.navigate(landing);
    document.getElementById('saveStamp').textContent = (S.settings.lang === 'ar' ? 'محفوظ محلياً · ' : 'Saved locally · ') + fmtDate(S.savedAt, true);
    if (A.maybeWelcome) A.maybeWelcome();
  };

  /* ================= shell ================= */
  const SIDEBAR_KEY = 'bankvision_dz_sidebar_v1';
  A.sidebarCollapsed = function () { try { return localStorage.getItem(SIDEBAR_KEY) === '1'; } catch (e) { return false; } };
  A.setSidebarCollapsed = function (collapsed) {
    document.body.classList.toggle('sidebar-collapsed', !!collapsed);
    try { localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0'); } catch (e) { /* ignore */ }
    const btn = document.getElementById('collapseBtn');
    if (btn) {
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      const label = S.settings.lang === 'ar' ? (collapsed ? 'توسيع القائمة' : 'طي القائمة') : (collapsed ? 'Expand sidebar' : 'Collapse sidebar');
      btn.setAttribute('title', label); btn.setAttribute('aria-label', label);
    }
  };
  A.toggleSidebar = function () { A.setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed')); };

  const NAV_GROUPS = [
    { key: 'overview', items: [['dashboard', 'dashboard', 'dashboard']] },
    { key: 'data', items: [['data', 'database', 'data'], ['operations', 'briefcase', 'operations']] },
    { key: 'analysis', items: [['financial', 'wallet', 'financial'], ['operational', 'activity', 'operational'], ['kpis', 'target', 'kpis'], ['benchmark', 'compare', 'benchmark'], ['bsc', 'grid', 'bsc']] },
    { key: 'strategy', items: [['goals', 'flag', 'goals'], ['gaps', 'trending-down', 'gaps'], ['alerts', 'bell', 'alerts']] },
    { key: 'intelligence', items: [['insights', 'sparkles', 'insights'], ['reports', 'file-text', 'reports']] },
    { key: 'system', items: [['admin', 'settings', 'admin']] }
  ];
  A.renderNav = function () {
    const role = E.currentRole(); if (!role) return;
    const nav = document.getElementById('mainNav');
    const openAlerts = S.alerts.filter(a => a.status === 'open').length;
    nav.innerHTML = NAV_GROUPS.map(g => {
      const items = g.items.filter(([page]) => role.modules.includes(page) || role.perms.admin);
      if (!items.length) return '';
      return `<div class="nav-section"><span>${esc(t(g.key))}</span></div>` + items.map(([page, icon, key]) =>
        `<button type="button" class="nav-item ${A.ui.page === page ? 'active' : ''}" data-action="nav" data-page="${page}" title="${esc(t(key))}">
          <span class="nav-ico">${A.ico(icon, '', 18)}</span><span class="nav-label">${esc(t(key))}</span>
          ${page === 'alerts' && openAlerts ? `<span class="nav-badge">${openAlerts}</span>` : ''}
        </button>`).join('');
    }).join('');
  };
  A.renderTopbar = function () {
    const user = E.currentUser(); if (!user) return;
    const role = E.currentRole();
    document.getElementById('userName').textContent = L(user.name);
    document.getElementById('userRole').textContent = role ? L(role.name) : '';
    document.getElementById('userAvatar').textContent = (L(user.name) || 'U').trim().charAt(0).toUpperCase();
    document.getElementById('userAvatar').style.background = user.color || '';
    const orgSel = document.getElementById('globalOrg');
    const orgs = S.orgs.filter(o => role.scope === 'all' || o.id === user.orgId);
    orgSel.innerHTML = orgs.map(o => `<option value="${esc(o.id)}" ${o.id === S.settings.orgId ? 'selected' : ''}>${esc(L(o.name))}</option>`).join('');
    orgSel.disabled = orgs.length < 2;
    const branches = A.scopeBranches();
    const bs = document.getElementById('globalBranch');
    const canAll = role.scope !== 'branch';
    bs.innerHTML = `${canAll ? `<option value="all" ${S.settings.branchId === 'all' ? 'selected' : ''}>${esc(t('all'))} · ${esc(t('branch'))}</option>` : ''}` +
      branches.map(b => `<option value="${esc(b.id)}" ${b.id === S.settings.branchId ? 'selected' : ''}>${esc(L(b.name))}</option>`).join('');
    bs.disabled = !canAll;
    const periods = E.allPeriods();
    const ps = document.getElementById('globalPeriod');
    ps.innerHTML = periods.map(p => `<option value="${esc(p)}" ${p === S.settings.period ? 'selected' : ''}>${esc(E.periodLabel(p))}</option>`).join('') + `<option value="all" ${S.settings.period === 'all' ? 'selected' : ''}>${esc(t('all'))}</option>`;
    const bell = document.getElementById('bellCount');
    const open = S.alerts.filter(a => a.status === 'open' && A.scopeIds().includes(a.branchId || '')).length;
    if (open) { bell.textContent = open; bell.classList.remove('hidden'); } else bell.classList.add('hidden');
    document.getElementById('crumbPage').textContent = A.pageTitle(A.ui.page);
    document.getElementById('topTitle').textContent = A.pageTitle(A.ui.page);
    document.getElementById('saveStamp').textContent = (S.settings.lang === 'ar' ? 'محفوظ محلياً · ' : 'Saved locally · ') + fmtDate(S.savedAt, true);
  };
  A.pageTitle = function (page) {
    const map = { dashboard: 'dashboard', data: 'data', operations: 'operations', financial: 'financial', operational: 'operational', kpis: 'kpis', benchmark: 'benchmark', bsc: 'bsc', goals: 'goals', gaps: 'gaps', alerts: 'alerts', insights: 'insights', reports: 'reports', admin: 'admin' };
    return t(map[page] || 'dashboard');
  };
  A.navigate = function (page) {
    if (!page) return;
    A.ui.page = page;
    A.renderNav();
    A.renderTopbar();
    A.renderPage();
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('scrim').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  A.renderPage = function () {
    const role = E.currentRole();
    const fn = A.views[A.ui.page];
    const root = document.getElementById('pageContent');
    if (!role || !fn) { root.innerHTML = `<div class="notice danger">${esc(t('comingSoon'))}</div>`; return; }
    if (!role.modules.includes(A.ui.page) && !role.perms.admin) { A.ui.page = role.modules[0] || 'dashboard'; }
    root.innerHTML = fn();
    root.classList.remove('page-anim');
    void root.offsetWidth;
    root.classList.add('page-anim');
  };
  A.renderShell = function () {
    S = E.state;
    if (!E.currentUser()) return;
    A.applyStatic();
    A.renderNav(); A.renderTopbar(); A.renderPage();
  };
  A.setTab = function (key, value) {
    A.ui[key] = value;
    if (key === 'page') A.navigate(value); else A.renderPage();
  };
  A.afterChange = function (msg, type) {
    A.refreshAlerts(true);
    E.save(); S = E.state;
    A.renderNav(); A.renderTopbar(); A.renderPage();
    if (msg) A.toast(msg, type);
  };

  /* ================= alert evaluation ================= */
  A.refreshAlerts = function (silent) {
    const ids = A.scopeIds();
    let created = 0;
    S.alertRules.filter(r => r.active).forEach(rule => {
      const k = A.kpi(rule.kpiId); if (!k) return;
      const c = E.computeKpi(k, { branchIds: ids, period: S.settings.period });
      if (!Number.isFinite(c.value)) return;
      const hit = rule.condition === 'below' ? c.value < rule.threshold : c.value > rule.threshold;
      if (!hit) return;
      const period = S.settings.period, branchId = S.settings.branchId === 'all' ? null : S.settings.branchId;
      const exists = S.alerts.some(a => a.ruleId === rule.id && a.period === period && (a.branchId || null) === branchId && a.status !== 'resolved');
      if (exists) return;
      S.alerts.unshift({
        id: E.uid('al'), ruleId: rule.id, type: 'kpi', severity: c.status === 'critical' ? 'high' : 'medium',
        title: { en: 'KPI threshold breached', ar: 'تجاوز حد مؤشر الأداء' },
        message: { en: `${L(k.name)} is ${fmt(c.value, k.unit)} (${rule.condition} ${fmt(rule.threshold, k.unit)}).`, ar: `${L(k.name)} عند ${fmt(c.value, k.unit)} (${rule.condition} ${fmt(rule.threshold, k.unit)}).` },
        kpiId: k.id, branchId, period, status: 'open', recipients: rule.recipients.slice(), createdAt: new Date().toISOString()
      });
      created++;
    });
    // pending data alert
    const pendingBad = S.records.filter(r => r.status === 'pending' && ids.includes(r.branchId) && r.issues.length);
    if (pendingBad.length) {
      const key = 'data-' + pendingBad.length;
      if (!S.alerts.some(a => a.ruleId === key && a.status === 'open')) {
        S.alerts.unshift({ id: E.uid('al'), ruleId: key, type: 'data', severity: 'medium', title: { en: 'Data quality issues detected', ar: 'تم اكتشاف مشاكل في جودة البيانات' }, message: { en: `${pendingBad.length} pending record(s) contain validation issues and are excluded from KPIs.`, ar: `${pendingBad.length} سجل بانتظار الاعتماد يحتوي على ملاحظات تحقق ومعزول عن المؤشرات.` }, kpiId: null, branchId: null, period: S.settings.period, status: 'open', recipients: ['u_data'], createdAt: new Date().toISOString() }); created++;
      }
    }
    // late goals
    S.goals.filter(g => g.status === 'late' && (g.branchId ? ids.includes(g.branchId) : true)).forEach(g => {
      const key = 'goal-' + g.id;
      if (S.alerts.some(a => a.ruleId === key)) return;
      S.alerts.unshift({ id: E.uid('al'), ruleId: key, type: 'goal', severity: 'high', title: { en: 'Goal is late', ar: 'هدف متأخر' }, message: { en: L(g.title) + ' requires a corrective action.', ar: L(g.title) + ' يتطلب إجراءً تصحيحياً.' }, kpiId: g.kpiId, branchId: g.branchId, period: g.period, status: 'open', recipients: [g.owner], createdAt: new Date().toISOString() });
      created++;
    });
    if (created) E.save();
    if (created && !silent) A.toast(S.settings.lang === 'ar' ? `تم إنشاء ${created} تنبيه جديد` : `${created} new alert(s) generated`, 'warn');
  };

  /* ================= global search ================= */
  A.renderSearch = function (q) {
    const box = document.getElementById('searchResults');
    q = q.trim().toLowerCase();
    if (!q) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    const role = E.currentRole();
    const pages = NAV_GROUPS.flatMap(g => g.items).filter(([p]) => role.modules.includes(p) || role.perms.admin).map(([p, , k]) => ({ type: t('workspace'), label: t(k), page: p })).filter(x => x.label.toLowerCase().includes(q));
    const kpis = S.kpis.filter(k => L(k.name).toLowerCase().includes(q) || k.code.toLowerCase().includes(q)).slice(0, 5).map(k => ({ type: t('kpis'), label: L(k.name), page: 'kpis', extra: k.id }));
    const branches = S.branches.filter(b => L(b.name).toLowerCase().includes(q)).slice(0, 4).map(b => ({ type: t('branch'), label: L(b.name), page: 'benchmark', extra: b.id }));
    const goals = S.goals.filter(g => L(g.title).toLowerCase().includes(q)).slice(0, 4).map(g => ({ type: t('goals'), label: L(g.title), page: 'goals', extra: g.id }));
    const all = [...pages, ...kpis, ...branches, ...goals].slice(0, 10);
    box.innerHTML = all.length ? all.map(r => `<button type="button" class="search-res" data-action="search-goto" data-page="${esc(r.page)}" data-extra="${esc(r.extra || '')}"><b>${esc(r.label)}</b><span>${esc(r.type)}</span></button>`).join('') : `<div class="empty" style="padding:1rem">${esc(t('noData'))}</div>`;
    box.classList.remove('hidden');
  };

  /* ================= pages ================= */
  A.views.dashboard = function () {
    const ids = A.scopeIds(), p = S.settings.period;
    const recs = A.periodRecords(p, ids);
    const agg = E.aggregate(recs);
    const prev = E.aggregate(A.periodRecords(E.prevPeriod(p), ids));
    const yoy = E.aggregate(A.periodRecords(E.yoyPeriod(p), ids));
    const profit = agg.revenue - agg.costs, prevProfit = prev.revenue - prev.costs;
    const margin = agg.revenue ? profit / agg.revenue * 100 : 0, prevMargin = prev.revenue ? prevProfit / prev.revenue * 100 : 0;
    const branchRows = E.aggregateByBranch(recs).filter(r => ids.includes(r.branch.id));
    const openAlerts = S.alerts.filter(a => a.status === 'open' && (a.branchId ? ids.includes(a.branchId) : true)).slice(0, 4);
    const activity = S.audit.slice(0, 5);
    const trendRecs = S.records.filter(r => r.status === 'approved' && ids.includes(r.branchId) && (!p || p === 'all' || r.period <= p));
    const grouped = E.groupRecords(trendRecs.slice(-ids.length * 12), S.settings.granularity).slice(-12);
    const labels = grouped.map(g => E.periodLabel(g.period));
    const revSeries = grouped.map(g => g.data.revenue), costSeries = grouped.map(g => g.data.costs);
    const stat = (label, value, delta, cls, icon, sub) => `<div class="stat-card ${cls}">
      <div class="stat-top"><div class="stat-label">${esc(label)}</div><div class="stat-icon">${icon}</div></div>
      <div class="stat-value">${esc(value)}</div>
      <div class="stat-meta">${delta !== undefined ? E.deltaHtml(delta, '', cls !== 't-danger') : ''}<span>${esc(sub || '')}</span></div></div>`;
    const kpiIds = ['k_net_margin', 'k_loan_deposit', 'k_request_rate', 'k_service_quality'].filter(id => A.kpi(id));
    const kpiCards = kpiIds.map(id => {
      const k = A.kpi(id); const c = E.computeKpi(k, { branchIds: ids, period: p });
      return `<div class="card"><div class="card-body">
        <div class="flex-between"><span class="mini-stat"><b>${esc(L(k.name))}</b>${esc(t(k.category))}</span>${A.statusPill(c.status === 'good' ? 'good' : c.status)}</div>
        <div class="stat-value" style="font-size:1.5rem;margin:.55rem 0 .35rem">${esc(fmt(c.value, k.unit))}</div>
        ${A.progress(c.achievement, c.achievement >= 95 ? 'ok' : c.achievement >= 80 ? 'warn' : 'danger')}
        <div class="progress-label mt-1"><span>${esc(t('achievement'))}</span><b>${E.round(c.achievement, 1)}%</b></div>
        <div class="flex-between mt-1"><span class="text-xs muted">${esc(t('target'))}: ${esc(fmt(k.target, k.unit))}</span>${E.deltaHtml(c.trend, '', k.direction !== 'down')}</div>
      </div></div>`;
    }).join('');
    const quick = `<button class="btn btn-primary btn-sm" data-action="add-record">${A.ico('plus', '', 15)} ${esc(t('addData'))}</button>
      <button class="btn btn-ghost btn-sm" data-action="open-import">${A.ico('upload', '', 15)} ${esc(t('importData'))}</button>
      <button class="btn btn-ghost btn-sm" data-action="nav" data-page="reports">${A.ico('file-text', '', 15)} ${esc(t('newReport'))}</button>
      <button class="btn btn-ghost btn-sm" data-action="nav" data-page="insights">${A.ico('sparkles', '', 15)} ${esc(t('runAnalysis'))}</button>`;
    const now = new Date();
    const hour = now.getHours();
    const greeting = t(hour < 12 ? 'goodMorning' : hour < 18 ? 'goodAfternoon' : 'goodEvening');
    const me = E.currentUser();
    const firstName = me ? (L(me.name) || '').trim().split(/\s+/)[0] : '';
    const dashIntro = `<section class="dash-intro">
      <div class="dash-intro-main">
        <span class="eyebrow"><span class="pulse-dot"></span>${esc(t('pulseTitle'))}</span>
        <h2>${esc(greeting)}${firstName ? ', ' + esc(firstName) : ''}</h2>
        <p>${esc(t('pulseSub'))}</p>
      </div>
      <div class="dash-intro-side">
        <div class="dash-spark">
          <span class="dash-spark-label">${esc(t('revenue'))}</span>
          <b>${fmtC(agg.revenue)}</b>
          ${E.sparkline(revSeries, 'rgba(110,231,216,.95)')}
        </div>
        <div class="dash-intro-meta">
          <div><span>${esc(t('period'))}</span><b>${esc(E.periodLabel(p))}</b></div>
          <div><span>${esc(t('branch'))}</span><b>${esc(S.settings.branchId === 'all' ? t('all') : A.branchName(S.settings.branchId))}</b></div>
        </div>
      </div>
    </section>`;
    const trendCard = A.card(t('revenueCostTrend'), `${E.periodLabel(p)} · ${S.settings.granularity}`, E.lineChart([{ name: t('revenue'), data: revSeries, color: '#0d9488' }, { name: t('costs'), data: costSeries, color: '#b45309' }], labels, { fmt: v => fmtC(v) }),
      `<select class="select" id="granularitySel" style="padding:.4rem .6rem;font-size:.8rem"><option value="monthly" ${S.settings.granularity === 'monthly' ? 'selected' : ''}>${esc(t('monthly'))}</option><option value="quarterly" ${S.settings.granularity === 'quarterly' ? 'selected' : ''}>${esc(t('quarterly'))}</option><option value="yearly" ${S.settings.granularity === 'yearly' ? 'selected' : ''}>${esc(t('yearly'))}</option></select>`);
    const leaderboard = E.hBars(branchRows.map(r => ({ name: L(r.branch.name), value: r.data.revenue, color: '#0d9488' })).sort((a, b) => b.value - a.value), v => fmtC(v));
    const alertList = openAlerts.length ? openAlerts.map(a => `<div class="alert-row"><div class="alert-ico ${a.severity}">${A.ico(a.severity === 'high' ? 'alert-triangle' : a.severity === 'medium' ? 'alert-circle' : 'info', '', 17)}</div><div class="alert-body"><b>${esc(L(a.title))}</b><p>${esc(L(a.message))}</p><div class="alert-meta"><span>${esc(a.branchId ? A.branchName(a.branchId) : t('all'))}</span><span>${esc(fmtDate(a.createdAt))}</span></div></div></div>`).join('') : `<div class="notice ok"><span class="notice-ico">${A.ico('check-circle', '', 17)}</span><div>${esc(t('noData'))}</div></div>`;
    const activityList = activity.length ? activity.map(l => `<div class="action-item"><span class="dot ok"></span><div><b>${esc(A.userName(l.userId))}</b> · ${esc(l.action)}<div class="text-xs muted">${esc(l.details)}</div></div><div class="push text-xs muted">${esc(fmtDate(l.at, true))}</div></div>`).join('') : A.empty();
    const share = E.donut(branchRows.map(r => ({ name: L(r.branch.name), value: r.data.revenue })), t('revenue'), fmtC(agg.revenue));

    return A.pageHead('dashboard', `${esc(E.periodLabel(p))} · ${esc(agg.count || recs.length)} ${esc(t('records'))} · ${esc(S.settings.branchId === 'all' ? t('all') : A.branchName(S.settings.branchId))}`, quick) +
      dashIntro +
      `<div class="grid g-4 mb-2">
        ${stat(t('revenue'), fmtC(agg.revenue), A.periodDelta(agg.revenue, prev.revenue), 't-teal', A.ico('arrow-up-right', '', 17), t('previous') + ': ' + fmtC(prev.revenue))}
        ${stat(t('costs'), fmtC(agg.costs), A.periodDelta(agg.costs, prev.costs), 't-gold', A.ico('arrow-down-right', '', 17), t('previous') + ': ' + fmtC(prev.costs))}
        ${stat(t('profit'), fmtC(profit), A.periodDelta(profit, prevProfit), 't-navy', A.ico('banknote', '', 17), t('previous') + ': ' + fmtC(prevProfit))}
        ${stat(t('margin'), fmt(margin, '%'), A.periodDelta(margin, prevMargin), 't-ok', A.ico('percent', '', 17), t('lastYear') + ': ' + fmt(yoy.revenue ? (yoy.revenue - yoy.costs) / yoy.revenue * 100 : 0, '%'))}
        ${stat(t('loans'), fmtC(agg.loans), A.periodDelta(agg.loans, prev.loans), 't-info', A.ico('credit-card', '', 17), '')}
        ${stat(t('deposits'), fmtC(agg.deposits), A.periodDelta(agg.deposits, prev.deposits), 't-teal', A.ico('database', '', 17), '')}
        ${stat(t('customers'), fmtC(agg.customers), A.periodDelta(agg.customers, prev.customers), 't-gold', A.ico('users', '', 17), '')}
        ${stat(t('transactions'), fmtC(agg.transactions), A.periodDelta(agg.transactions, prev.transactions), 't-navy', A.ico('activity', '', 17), '')}
      </div>
      <div class="grid g-3 mb-2">
        <div class="span-2">${trendCard}</div>
        ${A.card(t('branchShare'), t('currentVsPrevious'), share)}
      </div>
      <div class="grid g-3 mb-2">
        <div class="span-2">${A.card(t('kpiHighlights'), `${esc(t('actual'))} / ${esc(t('target'))} · ${esc(E.periodLabel(p))}`, `<div class="grid g-2">${kpiCards}</div><div class="mt-2"><button class="btn btn-ghost btn-sm" data-action="nav" data-page="kpis">${esc(t('viewAll'))} ${A.ico('arrow-right', '', 14)}</button></div>`)}</div>
        ${A.card(t('recentAlerts'), `${openAlerts.length} ${t('open')}`, alertList, `<button class="link-btn" data-action="nav" data-page="alerts">${esc(t('viewAll'))}</button>`)}
      </div>
      <div class="grid g-2">
        ${A.card(t('branchLeaderboard'), t('revenue'), leaderboard, `<button class="link-btn" data-action="nav" data-page="benchmark">${esc(t('viewAll'))}</button>`)}
        ${A.card(t('recentActivity'), '', activityList, `<button class="link-btn" data-action="nav" data-page="admin">${esc(t('auditLog'))}</button>`)}
      </div>`;
  };

  /* ================= DATA ================= */
  A.views.data = function () {
    const tabs = [
      { value: 'records', label: t('records') }, { value: 'quality', label: t('validation') }, { value: 'imports', label: t('imports') }
    ];
    const tab = A.ui.dataTab;
    return A.pageHead('data', t('data') + ' · ' + esc(E.periodLabel(S.settings.period)), `<button class="btn btn-primary btn-sm" data-action="add-record">${A.ico('plus', '', 15)} ${esc(t('addRecord'))}</button><button class="btn btn-ghost btn-sm" data-action="open-import">${A.ico('upload', '', 15)} ${esc(t('importData'))}</button><button class="btn btn-ghost btn-sm" data-action="export-records">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button>`)
      + A.tabBar(tabs, tab, 'dataTab')
      + (tab === 'records' ? A.dataRecords() : tab === 'quality' ? A.dataQuality() : A.dataImports());
  };
  A.dataRecords = function () {
    const ids = A.scopeIds();
    const q = A.ui.dataQuery.toLowerCase();
    let rows = S.records.filter(r => ids.includes(r.branchId) && (S.settings.period === 'all' || r.period === S.settings.period) && (A.ui.dataStatusFilter === 'all' || r.status === A.ui.dataStatusFilter));
    if (q) rows = rows.filter(r => (A.branchName(r.branchId) + ' ' + r.period + ' ' + r.status).toLowerCase().includes(q));
    rows.sort((a, b) => b.period.localeCompare(a.period));
    const canEdit = A.can('edit', 'data'); const canDelete = A.can('delete', 'data');
    const body = `<div class="filters-bar">
      <label class="field grow"><span>${esc(t('search'))}</span><input type="search" id="dataQuery" value="${esc(A.ui.dataQuery)}" placeholder="${esc(t('searchPh'))}"></label>
      <label class="field"><span>${esc(t('status'))}</span><select id="dataStatusFilter">${['all','approved','pending','rejected'].map(v => `<option value="${v}" ${A.ui.dataStatusFilter === v ? 'selected' : ''}>${esc(v === 'all' ? t('all') : t(v))}</option>`).join('')}</select></label>
      <div class="field"><span>&nbsp;</span><div class="flex"><button class="btn btn-ghost btn-sm" data-action="approve-all-valid">${A.ico('check', '', 14)} ${esc(t('approveAll'))}</button></div></div>
    </div>
    <div class="card"><div class="card-body flush"><div class="table-wrap"><table>
      <thead><tr><th>${esc(t('period'))}</th><th>${esc(t('branch'))}</th><th>${esc(t('revenue'))}</th><th>${esc(t('costs'))}</th><th>${esc(t('profit'))}</th><th>${esc(t('status'))}</th><th>${esc(t('source'))}</th><th>${esc(t('updated'))}</th><th>${esc(t('actions'))}</th></tr></thead>
      <tbody>${rows.length ? rows.map(r => {
        const profit = r.revenue - r.costs;
        const actions = `<button class="btn btn-ghost btn-sm" data-action="view-record" data-id="${r.id}">${esc(t('view'))}</button>` +
          (r.status === 'pending' && A.can('edit', 'data') ? `<button class="btn btn-teal btn-sm" data-action="approve-record" data-id="${r.id}" title="${esc(t('approve'))}" aria-label="${esc(t('approve'))}">${A.ico('check', '', 14)}</button><button class="btn btn-danger btn-sm" data-action="reject-record" data-id="${r.id}" title="${esc(t('reject'))}" aria-label="${esc(t('reject'))}">${A.ico('x', '', 14)}</button>` : '') +
          (canEdit ? `<button class="btn btn-ghost btn-sm" data-action="edit-record" data-id="${r.id}">${esc(t('edit'))}</button>` : '') +
          (canDelete ? `<button class="btn btn-danger btn-sm" data-action="delete-record" data-id="${r.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button>` : '');
        return `<tr><td class="nowrap"><b>${esc(E.periodLabel(r.period))}</b></td><td>${esc(A.branchName(r.branchId))}</td><td>${esc(fmtC(r.revenue))}</td><td>${esc(fmtC(r.costs))}</td><td class="${profit >= 0 ? '' : 'danger-text'}">${esc(fmtC(profit))}</td><td>${A.statusPill(r.status)}${r.issues && r.issues.length ? ` <span class="pill warn" title="${esc(r.issues.map(E.issueLabel).join(' · '))}">${r.issues.length} !</span>` : ''}</td><td>${esc(t(r.source))}</td><td class="text-xs muted nowrap">${esc(fmtDate(r.updatedAt))}</td><td class="td-actions">${actions}</td></tr>`;
      }).join('') : `<tr><td colspan="9">${A.empty()}</td></tr>`}</tbody>
    </table></div></div><div class="card-foot text-xs muted">${rows.length} ${esc(t('records'))} · ${esc(t('simDisclaimer'))}</div></div>`;
    return body;
  };
  A.dataQuality = function () {
    const ids = A.scopeIds();
    const all = S.records.filter(r => ids.includes(r.branchId));
    const pending = all.filter(r => r.status === 'pending');
    const withIssues = pending.filter(r => r.issues && r.issues.length);
    const valid = pending.length - withIssues.length;
    const dup = withIssues.filter(r => r.issues.some(i => i.startsWith('duplicate'))).length;
    const pct = all.length ? (all.filter(r => !r.issues || !r.issues.length).length / all.length * 100) : 100;
    const stat = (label, val, cls) => `<div class="stat-card ${cls}"><div class="stat-label">${esc(label)}</div><div class="stat-value">${esc(val)}</div></div>`;
    const rows = (withIssues.length ? withIssues : pending).map(r => `<tr><td>${esc(E.periodLabel(r.period))}</td><td>${esc(A.branchName(r.branchId))}</td><td>${esc(fmtC(r.revenue))}</td><td>${r.issues.length ? r.issues.map(i => `<span class="pill danger" style="margin:1px">${esc(E.issueLabel(i))}</span>`).join(' ') : '<span class="pill ok">valid</span>'}</td><td class="td-actions"><button class="btn btn-ghost btn-sm" data-action="view-record" data-id="${r.id}">${esc(t('view'))}</button>${A.can('edit','data') ? `<button class="btn btn-teal btn-sm" data-action="approve-record" data-id="${r.id}">${esc(t('approve'))}</button><button class="btn btn-danger btn-sm" data-action="reject-record" data-id="${r.id}">${esc(t('reject'))}</button>` : ''}</td></tr>`).join('');
    return `<div class="notice info"><span class="notice-ico">${A.ico('info', '', 17)}</span><div><b>${esc(t('validation'))}</b>${esc(t('simDisclaimer'))} — ${S.settings.lang === 'ar' ? 'السجلات غير المعتمدة لا تدخل في حساب المؤشرات.' : 'Records that are not approved are excluded from KPI calculations.'}</div></div>
      <div class="grid g-4 mb-2">${stat(t('pendingApproval'), pending.length, 't-gold')}${stat(t('valid'), valid, 't-ok')}${stat(t('invalid'), withIssues.length, 't-danger')}${stat(t('duplicates'), dup, 't-navy')}</div>
      ${A.card(t('validation'), `${esc(t('completeness'))} ${E.round(pct, 1)}% · ${all.length} ${esc(t('records'))}`, `<div class="progress mb-2"><span style="width:${pct}%"></span></div><div class="table-wrap"><table><thead><tr><th>${esc(t('period'))}</th><th>${esc(t('branch'))}</th><th>${esc(t('revenue'))}</th><th>${esc(t('issues'))}</th><th>${esc(t('actions'))}</th></tr></thead><tbody>${rows || `<tr><td colspan="5">${A.empty()}</td></tr>`}</tbody></table></div><div class="mt-2 flex"><button class="btn btn-teal btn-sm" data-action="approve-all-valid">${A.ico('check', '', 14)} ${esc(t('approveAll'))}</button><button class="btn btn-danger btn-sm" data-action="reject-all-invalid">${A.ico('x', '', 14)} ${esc(t('rejectAll'))}</button></div>`)}`;
  };
  A.dataImports = function () {
    return `<div class="grid g-2">
      <div class="card"><div class="card-head"><div><h3>${esc(t('fileImport'))}</h3><p>${esc(t('supportedFormats'))}</p></div></div><div class="card-body">
        <div class="dropzone" id="dropzone" data-action="open-import"><div class="dz-icon">${A.ico('upload-cloud', '', 34)}</div><p>${esc(t('dropHere'))}</p><small>CSV · TXT · XLSX</small></div>
        <div class="flex flex-wrap mt-2"><button class="btn btn-ghost btn-sm" data-action="download-template">${A.ico('download', '', 15)} ${esc(t('downloadTemplate'))}</button><button class="btn btn-primary btn-sm" data-action="open-import">${esc(t('importData'))}</button></div>
        ${A.ui.importResult ? `<div class="notice ok mt-2"><span class="notice-ico">${A.ico('check-circle', '', 17)}</span><div><b>${esc(t('importResult'))}</b>${esc(A.ui.importResult)}</div></div>` : ''}
      </div></div>
      <div class="card"><div class="card-head"><div><h3>${esc(t('imports'))}</h3><p>${S.imports.length} ${esc(t('imports'))}</p></div></div><div class="card-body flush"><div class="table-wrap"><table><thead><tr><th>${esc(t('date'))}</th><th>File</th><th>${esc(t('rowsFound'))}</th><th>${esc(t('valid'))}</th><th>${esc(t('invalid'))}</th><th>${esc(t('createdBy'))}</th></tr></thead><tbody>${S.imports.length ? S.imports.slice(0, 8).map(i => `<tr><td class="nowrap">${esc(fmtDate(i.at, true))}</td><td>${esc(i.fileName)}</td><td>${i.rows}</td><td class="danger-text">${i.valid}</td><td>${i.invalid}</td><td>${esc(A.userName(i.userId))}</td></tr>`).join('') : `<tr><td colspan="6">${A.empty()}</td></tr>`}</tbody></table></div></div></div>
    </div>`;
  };

  /* record modal */
  A.recordFormBody = function (r) {
    const rec = r || {};
    const branchOpts = A.scopeBranches().map(b => ({ value: b.id, label: L(b.name) }));
    return `<div class="form-grid">
      ${A.selectField(t('branch'), 'branchId', rec.branchId || (A.scopeBranches()[0] || {}).id, branchOpts, true)}
      ${A.inputField(t('period'), 'period', rec.period || S.settings.period, 'month', true)}
      <div class="form-section full">${esc(t('financial'))}</div>
      ${A.inputField(t('revenue'), 'revenue', rec.revenue ?? '', 'number', true)}
      ${A.inputField(t('costs'), 'costs', rec.costs ?? '', 'number', true)}
      ${A.inputField(t('loans'), 'loans', rec.loans ?? '', 'number')}
      ${A.inputField(t('deposits'), 'deposits', rec.deposits ?? '', 'number')}
      ${A.inputField(t('assets'), 'assets', rec.assets ?? '', 'number')}
      ${A.inputField(t('liquidAssets'), 'liquidAssets', rec.liquidAssets ?? '', 'number')}
      ${A.inputField(t('npl'), 'npl', rec.npl ?? '', 'number')}
      <div class="form-section full">${esc(t('operations'))}</div>
      ${A.inputField(t('customers'), 'customers', rec.customers ?? '', 'number')}
      ${A.inputField(t('transactions'), 'transactions', rec.transactions ?? '', 'number')}
      ${A.inputField(t('staff'), 'staff', rec.staff ?? '', 'number')}
      ${A.inputField(t('requests'), 'requests', rec.requests ?? '', 'number')}
      ${A.inputField(t('lateRequests'), 'lateRequests', rec.lateRequests ?? '', 'number')}
      ${A.inputField(t('processing'), 'processingMinutes', rec.processingMinutes ?? '', 'number')}
      ${A.inputField(t('satisfaction') + ' (0–100)', 'satisfaction', rec.satisfaction ?? '', 'number')}
      ${A.inputField(t('branch') + ' ' + t('code'), 'code', rec.code ?? '', 'text')}
    </div>`;
  };
  A.openRecordModal = function (id) {
    const rec = id ? S.records.find(r => r.id === id) : null;
    const isEdit = !!rec;
    A.modalForm({
      title: isEdit ? t('edit') + ' — ' + t('records') : t('addRecord'), size: 'lg', submitText: isEdit ? t('save') : t('add'),
      body: A.recordFormBody(rec),
      onSubmit: fd => {
        const obj = { branchId: fd.get('branchId'), period: fd.get('period') };
        E.NUMERIC_FIELDS.forEach(f => { obj[f] = fd.get(f) === '' ? 0 : Number(fd.get(f)); });
        if (!obj.branchId || !obj.period || fd.get('revenue') === '' || fd.get('costs') === '') { A.toast(t('required'), 'danger'); return false; }
        const issues = E.validateRecord({ ...obj, id: rec ? rec.id : 'new' }, S.records);
        if (isEdit) {
          (S.recordVersions = S.recordVersions || []).unshift({ id: E.uid('ver'), recordId: rec.id, at: new Date().toISOString(), by: E.currentUser().id, before: JSON.parse(JSON.stringify(rec)) });
          Object.assign(rec, obj, { issues, status: issues.length ? 'pending' : (A.can('edit', 'data') ? 'approved' : 'pending'), updatedAt: new Date().toISOString(), source: 'manual' });
          A.log('update', 'record', `Record ${obj.period} · ${A.branchName(obj.branchId)} updated`);
          A.afterChange(t('recordUpdated'));
        } else {
          const newRec = { ...obj, id: E.uid('rec'), orgId: S.settings.orgId, type: 'financial', status: issues.length ? 'pending' : 'approved', source: 'manual', createdBy: E.currentUser().id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), issues };
          S.records.push(newRec);
          A.log('create', 'record', `Record ${obj.period} · ${A.branchName(obj.branchId)} added`);
          A.afterChange(issues.length ? (S.settings.lang === 'ar' ? 'أضيف السجل مع ملاحظات جودة (بانتظار الاعتماد)' : 'Record added with data quality issues (pending approval)') : t('recordUpdated'), issues.length ? 'warn' : 'ok');
        }
      }
    });
  };
  A.approveRecord = function (id) {
    const r = S.records.find(x => x.id === id); if (!r) return;
    if (!A.can('edit', 'data')) { A.toast(t('required'), 'danger'); return; }
    r.status = 'approved'; r.issues = []; r.updatedAt = new Date().toISOString();
    A.log('approve', 'record', `Approved ${r.period} · ${A.branchName(r.branchId)}`);
    A.afterChange(t('approve'));
  };
  A.rejectRecord = function (id) {
    const r = S.records.find(x => x.id === id); if (!r) return;
    if (!A.can('edit', 'data')) { A.toast(t('required'), 'danger'); return; }
    A.confirm(t('confirmDelete'), () => {
      r.status = 'rejected'; r.updatedAt = new Date().toISOString();
      A.log('reject', 'record', `Rejected ${r.period} · ${A.branchName(r.branchId)}`);
      A.afterChange(t('reject'), 'warn');
    });
  };
  A.deleteRecord = function (id) {
    const r = S.records.find(x => x.id === id); if (!r) return;
    A.confirm(t('confirmDelete'), () => {
      S.records = S.records.filter(x => x.id !== id);
      A.log('delete', 'record', `Deleted ${r.period} · ${A.branchName(r.branchId)}`);
      A.afterChange(t('successDelete'));
    });
  };
  A.viewRecord = function (id) {
    const r = S.records.find(x => x.id === id); if (!r) return;
    const versions = (S.recordVersions || []).filter(v => v.recordId === id);
    A.showModal({
      title: t('records') + ' — ' + E.periodLabel(r.period), size: 'lg',
      body: `<div class="flex flex-wrap mb-2">${A.statusPill(r.status)} <span class="pill neutral">${esc(t(r.source))}</span> <span class="pill info">${esc(A.branchName(r.branchId))}</span></div>
        <dl class="kv-list">
          <dt>${esc(t('revenue'))}</dt><dd>${esc(fmtC(r.revenue))}</dd><dt>${esc(t('costs'))}</dt><dd>${esc(fmtC(r.costs))}</dd>
          <dt>${esc(t('profit'))}</dt><dd>${esc(fmtC(r.revenue - r.costs))}</dd><dt>${esc(t('loans'))}</dt><dd>${esc(fmtC(r.loans))}</dd>
          <dt>${esc(t('deposits'))}</dt><dd>${esc(fmtC(r.deposits))}</dd><dt>${esc(t('customers'))}</dt><dd>${esc(fmtC(r.customers))}</dd>
          <dt>${esc(t('transactions'))}</dt><dd>${esc(fmtC(r.transactions))}</dd><dt>${esc(t('staff'))}</dt><dd>${esc(r.staff)}</dd>
          <dt>${esc(t('requests'))}</dt><dd>${esc(r.requests)} (+${esc(r.lateRequests)} ${esc(t('late'))})</dd><dt>${esc(t('satisfaction'))}</dt><dd>${esc(fmt(r.satisfaction))}/100</dd>
          <dt>${esc(t('createdBy'))}</dt><dd>${esc(A.userName(r.createdBy))} · ${esc(fmtDate(r.createdAt, true))}</dd>
          <dt>${esc(t('updated'))}</dt><dd>${esc(fmtDate(r.updatedAt, true))}</dd>
        </dl>
        ${r.issues && r.issues.length ? `<div class="notice danger mt-2"><span class="notice-ico">${A.ico('alert-triangle', '', 17)}</span><div><b>${esc(t('issues'))}</b>${r.issues.map(i => `<span class="pill danger" style="margin:2px">${esc(E.issueLabel(i))}</span>`).join(' ')}</div></div>` : `<div class="notice ok mt-2"><span class="notice-ico">${A.ico('check-circle', '', 17)}</span><div>${esc(t('valid'))}</div></div>`}
        ${versions.length ? `<h4 class="mt-2">${esc(t('history'))}</h4>${versions.slice(0, 5).map(v => `<div class="action-item"><div><b>${esc(fmtDate(v.at, true))}</b><div class="text-xs muted">${esc(A.userName(v.by))} · ${esc(fmtC(v.before.revenue))} ${esc(t('revenue'))}</div></div><button class="btn btn-ghost btn-sm push" data-action="restore-version" data-id="${v.id}">${esc(t('restoreData'))}</button></div>`).join('')}` : ''}`,
      footer: `<button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('close'))}</button>${r.status === 'pending' && A.can('edit','data') ? `<button class="btn btn-teal" data-action="approve-record" data-id="${r.id}">${esc(t('approve'))}</button>` : ''}${A.can('edit','data') ? `<button class="btn btn-primary" data-action="edit-record" data-id="${r.id}">${esc(t('edit'))}</button>` : ''}`
    });
  };

  /* import flow */
  A.openImport = function () {
    const input = document.getElementById('importInput');
    input.value = '';
    input.click();
  };
  A.handleImportFile = async function (file) {
    if (!file) return;
    try {
      A.toast((S.settings.lang === 'ar' ? 'جارٍ تحليل الملف...' : 'Parsing file...'), 'ok');
      const recs = await E.readImportFile(file);
      if (!recs.length) { A.toast(S.settings.lang === 'ar' ? 'لم يتم العثور على صفوف قابلة للاستيراد.' : 'No importable rows found.', 'danger'); return; }
      A.showModal({
        title: t('importResult') + ' — ' + file.name, size: 'lg',
        body: `<div class="grid g-3 mb-2"><div class="stat-card t-teal"><div class="stat-label">${esc(t('rowsFound'))}</div><div class="stat-value">${recs.length}</div></div><div class="stat-card t-ok"><div class="stat-label">${esc(t('validRows'))}</div><div class="stat-value">${recs.filter(r => !r.issues.length).length}</div></div><div class="stat-card t-danger"><div class="stat-label">${esc(t('invalidRows'))}</div><div class="stat-value">${recs.filter(r => r.issues.length).length}</div></div></div>
          <div class="table-wrap" style="max-height:320px"><table><thead><tr><th>#</th><th>${esc(t('period'))}</th><th>${esc(t('branch'))}</th><th>${esc(t('revenue'))}</th><th>${esc(t('issues'))}</th></tr></thead><tbody>${recs.slice(0, 50).map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.period || '—')}</td><td>${esc(r.branchId ? A.branchName(r.branchId) : '—')}</td><td>${esc(r.revenue !== undefined ? fmtC(r.revenue) : '—')}</td><td>${r.issues.length ? r.issues.map(x => `<span class="pill danger" style="margin:1px">${esc(E.issueLabel(x))}</span>`).join(' ') : '<span class="pill ok">valid</span>'}</td></tr>`).join('')}</tbody></table></div>
          <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${S.settings.lang === 'ar' ? 'ستُضاف الصفوف الصالحة كسجلات بانتظار الاعتماد. الصفوف غير الصالحة ستبقى للمراجعة اليدوية.' : 'Valid rows will be added as pending records for approval. Invalid rows remain available for manual correction.'}</div></div>`,
        footer: `<button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('cancel'))}</button><button type="button" class="btn btn-primary" id="confirmImport">${esc(t('importData'))} (${recs.length})</button>`
      });
      document.getElementById('confirmImport').addEventListener('click', () => {
        const now = new Date().toISOString();
        recs.forEach(r => { r.orgId = S.settings.orgId; r.createdBy = E.currentUser().id; r.createdAt = now; });
        S.records.push(...recs);
        S.imports.unshift({ id: E.uid('imp'), at: now, fileName: file.name, rows: recs.length, valid: recs.filter(r => !r.issues.length).length, invalid: recs.filter(r => r.issues.length).length, userId: E.currentUser().id });
        A.ui.importResult = `${recs.length} ${t('rowsFound')} · ${recs.filter(r => !r.issues.length).length} valid · ${recs.filter(r => r.issues.length).length} invalid`;
        A.log('import', 'records', `Imported ${recs.length} rows from ${file.name}`);
        A.closeModal();
        A.ui.dataTab = 'quality';
        A.afterChange((S.settings.lang === 'ar' ? 'تم استيراد الملف' : 'File imported'));
        A.navigate('data');
      });
    } catch (err) {
      const msg = err.message === 'OLD_XLS_UNSUPPORTED' ? 'Legacy .xls is not supported in-browser. Please save the file as .xlsx or CSV.' : err.message === 'XLSX_DECOMPRESS_UNSUPPORTED' ? 'This browser cannot decompress XLSX. Please use CSV.' : (S.settings.lang === 'ar' ? 'تعذر قراءة الملف. تأكد من التنسيق.' : 'Could not read this file. Check the format.');
      A.toast(msg, 'danger');
    }
  };
  A.templateCSV = function () {
    const headers = ['branch','period','revenue','costs','loans','deposits','assets','liquidAssets','customers','transactions','staff','requests','lateRequests','processingMinutes','satisfaction','npl'];
    const rows = A.scopeBranches().slice(0, 2).map((b, i) => [L(b.name), '2026-08', 2100000 + i * 100000, 1300000, 52000000, 80000000, 99000000, 19000000, 44000, 11000, 42, 810, 60, 14500, 86, 2200000]);
    E.download('bankvision_import_template.csv', E.toCSV(headers, rows), 'text/csv;charset=utf-8');
  };

  /* ================= OPERATIONS ================= */
  const OP_CONFIG = {
    customers: {
      label: 'customersTab', icon: 'users',
      fields: [
        { k: 'name', label: 'name', type: 'text', required: true },
        { k: 'code', label: 'code', type: 'text' },
        { k: 'segment', label: 'segment', type: 'select', options: ['Corporate', 'SME', 'Retail'] },
        { k: 'branchId', label: 'branch', type: 'branch' },
        { k: 'opened', label: 'opened', type: 'date' },
        { k: 'status', label: 'status', type: 'select', options: ['active', 'inactive'] }
      ],
      cols: ['name', 'code', 'segment', 'branchId', 'opened', 'status']
    },
    loans: {
      label: 'loansTab', icon: 'credit-card',
      fields: [
        { k: 'type', label: 'type', type: 'select', options: ['Term loan', 'Trade finance', 'SME facility'] },
        { k: 'customerId', label: 'customersTab', type: 'customer' },
        { k: 'branchId', label: 'branch', type: 'branch' },
        { k: 'amount', label: 'amount', type: 'number' },
        { k: 'duration', label: 'duration', type: 'number' },
        { k: 'rate', label: 'rate', type: 'number' },
        { k: 'date', label: 'date', type: 'date' },
        { k: 'status', label: 'status', type: 'select', options: ['active', 'under review', 'closed'] }
      ],
      cols: ['type', 'customerId', 'branchId', 'amount', 'duration', 'rate', 'status']
    },
    deposits: {
      label: 'depositsTab', icon: 'database',
      fields: [
        { k: 'instrument', label: 'instrument', type: 'select', options: ['Time deposit', 'Savings', 'Certificate of deposit'] },
        { k: 'customerId', label: 'customersTab', type: 'customer' },
        { k: 'branchId', label: 'branch', type: 'branch' },
        { k: 'amount', label: 'amount', type: 'number' },
        { k: 'rate', label: 'rate', type: 'number' },
        { k: 'date', label: 'date', type: 'date' },
        { k: 'status', label: 'status', type: 'select', options: ['active', 'closed'] }
      ],
      cols: ['instrument', 'customerId', 'branchId', 'amount', 'rate', 'status']
    },
    transactions: {
      label: 'transactionsTab', icon: 'activity',
      fields: [
        { k: 'type', label: 'type', type: 'select', options: ['Transfer', 'Deposit', 'Withdrawal', 'Payment'] },
        { k: 'channel', label: 'channel', type: 'select', options: ['Branch', 'Mobile', 'ATM', 'Online'] },
        { k: 'branchId', label: 'branch', type: 'branch' },
        { k: 'amount', label: 'amount', type: 'number' },
        { k: 'date', label: 'date', type: 'date' },
        { k: 'status', label: 'status', type: 'select', options: ['processed', 'pending'] }
      ],
      cols: ['type', 'channel', 'branchId', 'amount', 'date', 'status']
    },
    requests: {
      label: 'requestsTab', icon: 'inbox',
      fields: [
        { k: 'type', label: 'type', type: 'select', options: ['Account opening', 'Credit file', 'Card request', 'Statement'] },
        { k: 'customerId', label: 'customersTab', type: 'customer' },
        { k: 'branchId', label: 'branch', type: 'branch' },
        { k: 'opened', label: 'opened', type: 'date' },
        { k: 'processed', label: 'processed', type: 'select', options: ['yes', 'no'] },
        { k: 'minutes', label: 'processing', type: 'number' },
        { k: 'status', label: 'status', type: 'select', options: ['completed', 'pending'] }
      ],
      cols: ['type', 'customerId', 'branchId', 'opened', 'processed', 'minutes', 'status']
    }
  };
  A.OP_CONFIG = OP_CONFIG;
  A.views.operations = function () {
    const tabs = Object.keys(OP_CONFIG).map(k => ({ value: k, label: t(OP_CONFIG[k].label) }));
    const cur = A.ui.opsTab;
    const cfg = OP_CONFIG[cur];
    const ids = A.scopeIds();
    const q = A.ui.opsQuery.toLowerCase();
    let list = (S.operations[cur] || []).filter(x => ids.includes(x.branchId) || !x.branchId).filter(x => !q || JSON.stringify(x).toLowerCase().includes(q));
    if (A.ui.opsBranch !== 'all') list = list.filter(x => x.branchId === A.ui.opsBranch);
    const totalAmount = list.reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const colLabel = k => k === 'branchId' ? t('branch') : k === 'customerId' ? t('customers') : k === 'opened' ? t('opened') : k === 'processingMinutes' ? t('processing') : t(k);
    const fmtCell = (k, v) => {
      if (k === 'branchId') return esc(A.branchName(v));
      if (k === 'customerId') { const c = (S.operations.customers || []).find(x => x.id === v); return esc(c ? c.name : v || '—'); }
      if (k === 'amount') return esc(fmtC(v));
      if (k === 'status') return A.statusPill(v);
      if (k === 'processed') return A.pill(v === 'yes' ? t('processed') : t('pending'), v === 'yes' ? 'ok' : 'warn');
      if (k === 'rate') return esc(v) + '%';
      if (k === 'date' || k === 'opened') return esc(v || '—');
      return esc(v ?? '—');
    };
    return A.pageHead('operations', `${esc(t(cur))} · ${list.length} ${esc(t('records'))}`, `<button class="btn btn-primary btn-sm" data-action="add-op" data-type="${cur}">${A.ico('plus', '', 15)} ${esc(t('add'))} ${esc(t(cur))}</button><button class="btn btn-ghost btn-sm" data-action="export-ops" data-type="${cur}">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button>`)
      + A.tabBar(tabs, cur, 'opsTab')
      + `<div class="grid g-3 mb-2">
        <div class="stat-card t-teal"><div class="stat-label">${esc(t('total'))} ${esc(t(cur))}</div><div class="stat-value">${list.length}</div></div>
        <div class="stat-card t-navy"><div class="stat-label">${esc(t('active'))}</div><div class="stat-value">${list.filter(x => !x.status || x.status === 'active' || x.status === 'completed' || x.status === 'processed').length}</div></div>
        <div class="stat-card t-gold"><div class="stat-label">${esc(t('amount'))}</div><div class="stat-value">${esc(fmtC(totalAmount))}</div></div>
      </div>
      <div class="filters-bar"><label class="field grow"><span>${esc(t('search'))}</span><input type="search" id="opsQuery" value="${esc(A.ui.opsQuery)}" placeholder="${esc(t('searchPh'))}"></label>
        <label class="field"><span>${esc(t('branch'))}</span><select id="opsBranch"><option value="all">${esc(t('all'))}</option>${A.scopeBranches().map(b => `<option value="${b.id}" ${A.ui.opsBranch === b.id ? 'selected' : ''}>${esc(L(b.name))}</option>`).join('')}</select></label>
      </div>
      <div class="card"><div class="card-body flush"><div class="table-wrap"><table><thead><tr>${cfg.cols.map(c => `<th>${esc(colLabel(c))}</th>`).join('')}<th>${esc(t('actions'))}</th></tr></thead>
      <tbody>${list.length ? list.slice(0, 80).map(x => `<tr>${cfg.cols.map(c => `<td>${fmtCell(c, x[c])}</td>`).join('')}<td class="td-actions"><button class="btn btn-ghost btn-sm" data-action="edit-op" data-type="${cur}" data-id="${x.id}">${esc(t('edit'))}</button><button class="btn btn-danger btn-sm" data-action="delete-op" data-type="${cur}" data-id="${x.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button></td></tr>`).join('') : `<tr><td colspan="${cfg.cols.length + 1}">${A.empty()}</td></tr>`}</tbody></table></div></div><div class="card-foot text-xs muted">${esc(t('simDisclaimer'))} · ${list.length} ${esc(t('records'))}</div></div>`;
  };
  A.openOpModal = function (type, id) {
    const cfg = OP_CONFIG[type]; if (!cfg) return;
    const list = S.operations[type] || [];
    const item = id ? list.find(x => x.id === id) : null;
    const fields = cfg.fields.map(f => {
      if (f.type === 'branch') return A.selectField(t('branch'), f.k, item ? item[f.k] : (A.scopeBranches()[0] || {}).id, A.scopeBranches().map(b => ({ value: b.id, label: L(b.name) })));
      if (f.type === 'customer') return A.selectField(t(f.label), f.k, item ? item[f.k] : '', [{ value: '', label: '—' }, ...(S.operations.customers || []).map(c => ({ value: c.id, label: c.name }))]);
      if (f.type === 'select') return A.selectField(t(f.label), f.k, item ? item[f.k] : f.options[0], f.options.map(o => ({ value: o, label: o })));
      return A.inputField(t(f.label), f.k, item ? item[f.k] : '', f.type, !!f.required);
    }).join('');
    A.modalForm({
      title: (item ? t('edit') : t('add')) + ' — ' + t(cfg.label), body: `<div class="form-grid">${fields}</div>`,
      onSubmit: fd => {
        const obj = {}; cfg.fields.forEach(f => { obj[f.k] = fd.get(f.k); if (f.type === 'number') obj[f.k] = Number(fd.get(f.k)) || 0; });
        if (item) Object.assign(item, obj);
        else { obj.id = E.uid(type.charAt(0)); list.push(obj); }
        S.operations[type] = list;
        A.log(item ? 'update' : 'create', type, `${type} · ${obj.name || obj.type || obj.id}`);
        A.afterChange(t('successSave'));
      }
    });
  };
  A.deleteOp = function (type, id) {
    const list = S.operations[type] || []; const item = list.find(x => x.id === id); if (!item) return;
    A.confirm(t('confirmDelete'), () => {
      S.operations[type] = list.filter(x => x.id !== id);
      A.log('delete', type, `${type} · ${item.name || item.type || id}`);
      A.afterChange(t('successDelete'));
    });
  };

  /* ================= actions ================= */
  A.actions['nav'] = el => A.navigate(el.dataset.page);
  A.actions['set-tab'] = el => A.setTab(el.dataset.key, el.dataset.value);
  A.actions['close-modal'] = () => A.closeModal();
  A.actions['overlay'] = (el, e) => { if (e.target === el) A.closeModal(); };
  A.actions['fill-login'] = el => {
    document.getElementById('loginUser').value = el.dataset.user;
    document.getElementById('loginPass').value = el.dataset.pass;
    document.getElementById('loginError').classList.add('hidden');
  };
  A.actions['show-signup'] = () => A.setLoginMode('signup');
  A.actions['show-login'] = () => A.setLoginMode('login');
  A.actions['logout'] = () => A.logout();
  A.actions['toggle-lang'] = () => A.toggleLang();
  A.actions['open-import'] = () => A.openImport();
  A.actions['download-template'] = () => A.templateCSV();
  A.actions['add-record'] = () => A.openRecordModal();
  A.actions['edit-record'] = el => { A.closeModal(); A.openRecordModal(el.dataset.id); };
  A.actions['delete-record'] = el => A.deleteRecord(el.dataset.id);
  A.actions['view-record'] = el => A.viewRecord(el.dataset.id);
  A.actions['approve-record'] = el => { A.closeModal(); A.approveRecord(el.dataset.id); };
  A.actions['reject-record'] = el => { A.closeModal(); A.rejectRecord(el.dataset.id); };
  A.actions['approve-all-valid'] = () => {
    const ids = A.scopeIds(); let n = 0;
    S.records.forEach(r => { if (ids.includes(r.branchId) && r.status === 'pending' && (!r.issues || !r.issues.length)) { r.status = 'approved'; r.issues = []; r.updatedAt = new Date().toISOString(); n++; } });
    if (!n) { A.toast(t('noData'), 'warn'); return; }
    A.log('approve', 'records', `Approved ${n} records in bulk`);
    A.afterChange(n + ' ' + t('approved'));
  };
  A.actions['reject-all-invalid'] = () => {
    const ids = A.scopeIds(); let n = 0;
    S.records.forEach(r => { if (ids.includes(r.branchId) && r.status === 'pending' && r.issues && r.issues.length) { r.status = 'rejected'; r.updatedAt = new Date().toISOString(); n++; } });
    if (!n) { A.toast(t('noData'), 'warn'); return; }
    A.log('reject', 'records', `Rejected ${n} invalid records in bulk`);
    A.afterChange(n + ' ' + t('rejected'), 'warn');
  };
  A.actions['export-records'] = () => {
    const rows = E.toCSV(['period', 'branch', 'revenue', 'costs', 'loans', 'deposits', 'customers', 'transactions', 'status'], S.records.filter(r => A.scopeIds().includes(r.branchId)).map(r => [r.period, A.branchName(r.branchId), r.revenue, r.costs, r.loans, r.deposits, r.customers, r.transactions, r.status]));
    E.download('bankvision_records.csv', rows, 'text/csv;charset=utf-8');
    A.toast(t('exportCSV'));
  };
  A.actions['add-op'] = el => A.openOpModal(el.dataset.type);
  A.actions['edit-op'] = el => { A.closeModal(); A.openOpModal(el.dataset.type, el.dataset.id); };
  A.actions['delete-op'] = el => A.deleteOp(el.dataset.type, el.dataset.id);
  A.actions['export-ops'] = el => {
    const type = el.dataset.type, cfg = OP_CONFIG[type];
    E.exportCSV('bankvision_' + type, cfg.cols.map(c => c === 'branchId' ? 'branch' : c), (S.operations[type] || []).map(x => cfg.cols.map(c => c === 'branchId' ? A.branchName(x[c]) : x[c])));
    A.toast(t('exportCSV'));
  };
  A.actions['search-goto'] = el => {
    const extra = el.dataset.extra;
    if (el.dataset.page === 'kpis' && extra) A.ui.kpiSelected = extra;
    if (el.dataset.page === 'benchmark' && extra) A.ui.benchKpi = A.ui.benchKpi;
    document.getElementById('searchResults').classList.add('hidden');
    document.getElementById('globalSearch').value = '';
    A.navigate(el.dataset.page);
  };
  A.actions['profile'] = () => A.showProfile();
  A.actions['settings'] = () => A.showSettings();
  A.actions['usr-goto'] = el => {
    const role = E.currentRole(); const page = el.dataset.page;
    if (!role || !page || (!role.modules.includes(page) && !role.perms.admin)) return;
    A.closeModal(); A.navigate(page);
  };
  A.actions['usr-admin'] = () => {
    const role = E.currentRole();
    if (!role || !role.perms.admin) return;
    A.ui.adminTab = 'settings'; A.closeModal(); A.navigate('admin');
  };
  A.actions['restore-version'] = el => {
    const v = (S.recordVersions || []).find(x => x.id === el.dataset.id); if (!v) return;
    A.confirm(S.settings.lang === 'ar' ? 'استعادة هذه النسخة من السجل؟' : 'Restore this previous record version?', () => {
      const rec = S.records.find(r => r.id === v.recordId);
      if (rec) Object.assign(rec, v.before, { updatedAt: new Date().toISOString(), id: rec.id, status: 'pending', issues: E.validateRecord(v.before, S.records) });
      A.log('restore', 'record', `Restored version of ${v.recordId}`);
      A.closeModal(); A.afterChange(t('successSave'));
    });
  };

  /* global selects */
  A.bindChrome = function () {
    document.getElementById('globalPeriod').addEventListener('change', e => { S.settings.period = e.target.value; E.save(); A.refreshAlerts(true); A.renderTopbar(); A.renderPage(); });
    document.getElementById('globalBranch').addEventListener('change', e => { S.settings.branchId = e.target.value; E.save(); A.refreshAlerts(true); A.renderTopbar(); A.renderPage(); });
    document.getElementById('globalOrg').addEventListener('change', e => { S.settings.orgId = e.target.value; S.settings.branchId = 'all'; E.save(); A.refreshAlerts(true); A.renderTopbar(); A.renderPage(); });
    document.getElementById('granularitySel');
    document.getElementById('menuBtn').addEventListener('click', () => { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('scrim').classList.toggle('hidden'); });
    document.getElementById('scrim').addEventListener('click', () => { document.getElementById('sidebar').classList.remove('open'); document.getElementById('scrim').classList.add('hidden'); });
    const collapseBtn = document.getElementById('collapseBtn');
    if (collapseBtn) collapseBtn.addEventListener('click', () => A.toggleSidebar());
    const themeBtn = document.getElementById('themeBtn');
    if (themeBtn) themeBtn.addEventListener('click', () => {
      S.settings.theme = S.settings.theme === 'dark' ? 'light' : 'dark';
      E.save();
      A.applyStatic();
      A.syncThemeChrome();
      A.toast(S.settings.lang === 'ar' ? (S.settings.theme === 'dark' ? 'تم تفعيل الوضع الداكن' : 'تم تفعيل الوضع الفاتح') : (S.settings.theme === 'dark' ? 'Dark theme enabled' : 'Light theme enabled'), 'ok');
    });
    document.getElementById('langBtn').addEventListener('click', () => A.toggleLang());
    document.getElementById('bellBtn').addEventListener('click', () => A.navigate('alerts'));
    document.getElementById('loginLang').addEventListener('click', () => A.toggleLang());
    document.getElementById('userChip').addEventListener('click', e => { e.stopPropagation(); document.getElementById('userDropdown').classList.toggle('hidden'); });
    document.getElementById('userDropdown').addEventListener('click', e => { if (!e.target.closest('[data-action]')) return; document.getElementById('userDropdown').classList.add('hidden'); });
    document.getElementById('globalSearch').addEventListener('input', e => A.renderSearch(e.target.value));
    document.getElementById('globalSearch').addEventListener('focus', e => { if (e.target.value) A.renderSearch(e.target.value); });
    document.getElementById('backupInput').addEventListener('change', e => A.restoreBackupFile(e.target.files[0]));
    document.getElementById('importInput').addEventListener('change', e => A.handleImportFile(e.target.files[0]));
    document.getElementById('loginForm').addEventListener('submit', e => { e.preventDefault(); A.login(document.getElementById('loginUser').value, document.getElementById('loginPass').value); });
    document.getElementById('togglePass').addEventListener('click', e => { const p = document.getElementById('loginPass'); p.type = p.type === 'password' ? 'text' : 'password'; e.currentTarget.innerHTML = (window.BVI ? window.BVI.icon(p.type === 'password' ? 'eye' : 'eye-off', '', 17) : ''); });
    document.getElementById('fillAdmin').addEventListener('click', () => { document.getElementById('loginUser').value = 'admin'; document.getElementById('loginPass').value = 'admin123'; });
    const signupForm = document.getElementById('signupForm');
    if (signupForm) signupForm.addEventListener('submit', e => { e.preventDefault(); A.createAccount(); });
    const suEye = document.getElementById('suEye');
    if (suEye) suEye.addEventListener('click', e => { const p = document.getElementById('suPass'); if (!p) return; p.type = p.type === 'password' ? 'text' : 'password'; e.currentTarget.innerHTML = A.ico(p.type === 'password' ? 'eye' : 'eye-off', '', 17); });
    const suRole = document.getElementById('suRole');
    if (suRole) suRole.addEventListener('change', () => {
      const role = S.roles.find(r => r.id === suRole.value);
      const brSel = document.getElementById('suBranch');
      if (role && role.scope === 'branch' && brSel && !brSel.value) brSel.value = (S.branches[0] || {}).id || '';
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('.user-menu-wrap')) document.getElementById('userDropdown').classList.add('hidden');
      if (!e.target.closest('.search-box')) document.getElementById('searchResults').classList.add('hidden');
    });
    document.addEventListener('change', e => {
      if (e.target.id === 'granularitySel') { S.settings.granularity = e.target.value; E.save(); A.renderPage(); }
      if (e.target.id === 'dataQuery') { A.ui.dataQuery = e.target.value; A.renderPage(); const i = document.getElementById('dataQuery'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
      if (e.target.id === 'dataStatusFilter') { A.ui.dataStatusFilter = e.target.value; A.renderPage(); }
      if (e.target.id === 'opsQuery') { A.ui.opsQuery = e.target.value; A.renderPage(); const i = document.getElementById('opsQuery'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
      if (e.target.id === 'opsBranch') { A.ui.opsBranch = e.target.value; A.renderPage(); }
      if (e.target.id === 'auditQuery') { A.ui.auditQuery = e.target.value; A.renderPage(); const i = document.getElementById('auditQuery'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    });
    document.addEventListener('dragover', e => { if (e.target.closest('.dropzone')) { e.preventDefault(); e.target.closest('.dropzone').classList.add('drag'); } });
    document.addEventListener('dragleave', e => { if (e.target.closest('.dropzone')) e.target.closest('.dropzone').classList.remove('drag'); });
    document.addEventListener('drop', e => {
      const dz = e.target.closest('.dropzone');
      if (dz) { e.preventDefault(); dz.classList.remove('drag'); const f = e.dataTransfer.files[0]; if (f) A.handleImportFile(f); }
    });
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const fn = A.actions[el.dataset.action];
      if (fn) { fn(el, e); }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (document.querySelector('#modalRoot .modal')) A.closeModal();
        const dd = document.getElementById('userDropdown'); if (dd) dd.classList.add('hidden');
        const sr = document.getElementById('searchResults'); if (sr) sr.classList.add('hidden');
        const sb = document.getElementById('sidebar'); if (sb && sb.classList.contains('open')) { sb.classList.remove('open'); document.getElementById('scrim').classList.add('hidden'); }
      }
    });
  };

  /* personal settings — available to every role, scoped to its capabilities */
  A.showSettings = function () {
    const user = E.currentUser(); const role = E.currentRole();
    if (!user || !role) return;
    const lang = S.settings.lang;
    const dark = S.settings.theme === 'dark';
    const scopeLabel = role.scope === 'all' ? t('allOrgs') : role.scope === 'branch' ? t('branchScope') : t('orgScope');
    const modIcon = {
      dashboard: 'dashboard', data: 'database', operations: 'briefcase', financial: 'wallet',
      operational: 'activity', kpis: 'target', benchmark: 'compare', bsc: 'grid', goals: 'flag',
      gaps: 'trending-down', alerts: 'bell', insights: 'sparkles', reports: 'file-text', admin: 'settings'
    };
    const modules = role.modules.slice();
    const landing = modules.includes(S.settings.landing) ? S.settings.landing : 'dashboard';
    const permKeys = ['read', 'create', 'edit', 'delete', 'export', 'admin'];
    const permLabels = { read: t('read'), create: t('create'), edit: t('edit'), delete: t('delete'), export: t('export'), admin: t('admin') };
    const moduleChips = modules.map(m => `<button type="button" class="cap-chip" data-action="usr-goto" data-page="${esc(m)}" title="${esc(t('openModule'))}">${A.ico(modIcon[m] || 'grid', '', 14)}<span>${esc(t(m))}</span></button>`).join('');
    const permChips = permKeys.filter(p => role.perms && role.perms[p]).map(p => `<span class="perm-chip">${A.ico('check', '', 12)} ${esc(permLabels[p])}</span>`).join('');
    const adminCta = role.perms && role.perms.admin ? `<div class="settings-admin-cta">
        <span class="settings-admin-ico">${A.ico('shield', '', 20)}</span>
        <div class="settings-admin-copy"><b>${esc(t('adminArea'))}</b><span>${esc(t('adminAreaHint'))}</span></div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="usr-admin">${A.ico('settings', '', 15)} ${esc(t('openAdmin'))}</button>
      </div>` : '';
    const body = `<div class="settings-form">
      <div class="settings-hero">
        <span class="avatar" style="background:${esc(user.color || '')}">${esc((L(user.name) || 'U').trim().charAt(0).toUpperCase())}</span>
        <div class="settings-hero-main">
          <b>${esc(L(user.name))}</b>
          <small>${esc(user.username)} · ${esc(L(role.name))}</small>
          <div class="settings-hero-meta"><span class="pill teal">${esc(scopeLabel)}</span><span class="pill neutral">${esc(user.email || user.username + '@bankvision.dz')}</span></div>
        </div>
      </div>
      <div class="settings-grid">
        <section class="settings-card">
          <div class="settings-card-head"><h4>${A.ico('palette', '', 16)} ${esc(t('appearance'))}</h4><p>${esc(t('appearanceHint'))}</p></div>
          <div class="settings-row">
            <div class="settings-row-text"><b>${esc(t('theme'))}</b><span>${esc(t('themeHint'))}</span></div>
            <div class="seg" role="group" aria-label="${esc(t('theme'))}">
              <label><input type="radio" name="theme" value="light" ${dark ? '' : 'checked'}><span>${A.ico('sun', '', 14)} ${esc(t('light'))}</span></label>
              <label><input type="radio" name="theme" value="dark" ${dark ? 'checked' : ''}><span>${A.ico('moon', '', 14)} ${esc(t('dark'))}</span></label>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-row-text"><b>${esc(t('language'))}</b><span>${esc(t('languageHint'))}</span></div>
            <div class="seg" role="group" aria-label="${esc(t('language'))}">
              <label><input type="radio" name="lang" value="en" ${lang === 'en' ? 'checked' : ''}><span>English</span></label>
              <label><input type="radio" name="lang" value="ar" ${lang === 'ar' ? 'checked' : ''}><span>العربية</span></label>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-row-text"><b>${esc(t('reduceMotion'))}</b><span>${esc(t('reduceMotionHint'))}</span></div>
            <label class="switch" aria-label="${esc(t('reduceMotion'))}"><input type="checkbox" name="reduceMotion" value="1" ${S.settings.reduceMotion ? 'checked' : ''}><span class="switch-track"></span></label>
          </div>
        </section>
        <section class="settings-card">
          <div class="settings-card-head"><h4>${A.ico('sliders', '', 16)} ${esc(t('workspacePrefs'))}</h4><p>${esc(t('workspaceHint'))}</p></div>
          <div class="settings-row">
            <div class="settings-row-text"><b>${esc(t('landingPage'))}</b><span>${esc(t('landingHint'))}</span></div>
            <label class="settings-select"><select name="landing">${modules.map(m => `<option value="${esc(m)}" ${m === landing ? 'selected' : ''}>${esc(t(m))}</option>`).join('')}</select></label>
          </div>
          <div class="settings-row">
            <div class="settings-row-text"><b>${esc(t('compactMode'))}</b><span>${esc(t('compactHint'))}</span></div>
            <label class="switch" aria-label="${esc(t('compactMode'))}"><input type="checkbox" name="compact" value="1" ${S.settings.compact ? 'checked' : ''}><span class="switch-track"></span></label>
          </div>
          <div class="settings-row">
            <div class="settings-row-text"><b>${esc(t('scope'))}</b><span>${esc(t('yourAccessHint'))}</span></div>
            <span class="pill teal">${esc(scopeLabel)}</span>
          </div>
        </section>
      </div>
      <section class="settings-card">
        <div class="settings-card-head"><h4>${A.ico('shield', '', 16)} ${esc(t('yourAccess'))}</h4><p>${esc(t('yourAccessHint'))}</p></div>
        <div class="settings-access-label">${esc(t('modules'))}</div>
        <div class="cap-chips">${moduleChips}</div>
        <div class="settings-access-label">${esc(t('permissions'))}</div>
        <div class="perm-chips">${permChips}</div>
        <p class="settings-note">${esc(t('accessManaged'))}</p>
      </section>
      ${adminCta}
    </div>`;
    A.modalForm({
      title: t('mySettings'), size: 'lg', body,
      submitText: t('save'),
      onSubmit: fd => {
        S.settings.theme = fd.get('theme') === 'dark' ? 'dark' : 'light';
        S.settings.lang = fd.get('lang') === 'ar' ? 'ar' : 'en';
        S.settings.reduceMotion = !!fd.get('reduceMotion');
        S.settings.compact = !!fd.get('compact');
        const nextLanding = fd.get('landing');
        if (nextLanding && (role.modules.includes(nextLanding) || role.perms.admin)) S.settings.landing = nextLanding;
        A.log('update', 'settings', 'Personal settings updated');
        A.applyStatic();
        A.afterChange(t('preferencesSaved'));
      }
    });
  };

  /* profile */
  A.showProfile = function () {
    const u = E.currentUser(); if (!u) return;
    const r = E.currentRole();
    A.modalForm({
      title: t('profileTitle'),
      body: `<div class="flex mb-2"><span class="avatar" style="width:48px;height:48px;font-size:1.2rem;background:${esc(u.color || '')}">${esc((L(u.name) || 'U').charAt(0))}</span><div><b>${esc(L(u.name))}</b><div class="text-sm muted">${esc(u.username)} · ${esc(r ? L(r.name) : '')}</div></div></div>
        <div class="form-grid">
          ${A.inputField(t('name') + ' (EN)', 'nameEn', u.name.en, 'text', true)}
          ${A.inputField(t('name') + ' (AR)', 'nameAr', u.name.ar, 'text', true)}
          ${A.inputField(t('username'), 'username', u.username, 'text', true)}
          ${A.inputField(t('password'), 'password', u.password, 'text', true)}
          ${A.selectField(t('branch'), 'branchId', u.branchId || '', [{ value: '', label: t('all') }, ...S.branches.map(b => ({ value: b.id, label: L(b.name) }))])}
        </div>
        <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div><b>${esc(t('permissions'))}</b>${esc(Object.keys(r.perms).filter(k => r.perms[k]).join(' · '))}</div></div>`,
      onSubmit: fd => {
        u.name = { en: fd.get('nameEn'), ar: fd.get('nameAr') }; u.username = fd.get('username'); u.password = fd.get('password'); u.branchId = fd.get('branchId') || null;
        A.log('update', 'user', 'Profile updated');
        A.afterChange(t('successSave'));
      }
    });
  };

  /* boot */
  A.boot = function () {
    S = E.state;
    A.applyStatic();
    A.setSidebarCollapsed(A.sidebarCollapsed());
    A.syncThemeChrome();
    A.renderDemoAccounts();
    A.bindChrome();
    if (E.getSession() && E.currentUser()) A.startApp();
    else { document.getElementById('loginScreen').classList.remove('hidden'); document.getElementById('appShell').classList.add('hidden'); }
  };

  document.addEventListener('DOMContentLoaded', () => A.boot());
})();
