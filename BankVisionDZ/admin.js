/* Bank Vision DZ — Administration, settings, integration, backup & audit */
(function () {
  'use strict';
  const E = window.BVE;
  const A = window.App;
  const t = E.t, esc = E.esc, L = E.L, fmt = E.fmt, fmtC = E.fmtCompact, fmtDate = E.fmtDate;
  const S = () => E.state;
  const currentUser = () => E.currentUser();

  const ADMIN_TABS = [
    ['orgs', 'organizations'], ['branches', 'branchesTab'], ['users', 'usersTab'], ['roles', 'rolesTab'],
    ['settings', 'generalSettings'], ['integration', 'integrations'], ['backups', 'backups'],
    ['audit', 'auditLog'], ['health', 'health']
  ];

  A.views.admin = function () {
    const s = S();
    if (!E.can('admin', 'admin')) {
      return A.pageHead('admin', '', '') + `<div class="notice danger"><span class="notice-ico">${A.ico('alert-triangle', '', 17)}</span><div><b>${esc(t('noPermission'))}</b>${esc(t('simDisclaimer'))}</div></div>`;
    }
    const tabs = ADMIN_TABS.map(([v, k]) => ({ value: v, label: t(k) }));
    const tab = A.ui.adminTab || 'orgs';
    return A.pageHead('admin', `${esc(t('system'))} · ${esc(t('health'))}`, `<button class="btn btn-ghost btn-sm" data-action="export-audit">${A.ico('download', '', 15)} ${esc(t('auditLog'))}</button><button class="btn btn-danger btn-sm" data-action="reset-demo">${A.ico('rotate-ccw', '', 15)} ${esc(t('resetDemo'))}</button>`)
      + A.tabBar(tabs, tab, 'adminTab') + adminBody(tab);
  };

  function adminBody(tab) {
    if (tab === 'orgs') return orgsView();
    if (tab === 'branches') return branchesView();
    if (tab === 'users') return usersView();
    if (tab === 'roles') return rolesView();
    if (tab === 'settings') return settingsView();
    if (tab === 'integration') return integrationView();
    if (tab === 'backups') return backupsView();
    if (tab === 'audit') return auditView();
    return healthView();
  }

  /* ---------- organizations ---------- */
  function orgsView() {
    const s = S();
    return `<div class="flex-between mb-2"><h3 style="margin:0;color:var(--navy)">${esc(t('organizations'))}</h3><button class="btn btn-primary btn-sm" data-action="add-org">${A.ico('plus', '', 15)} ${esc(t('newOrganization'))}</button></div>
      <div class="grid g-3 mb-2">${s.orgs.map(o => `<div class="card"><div class="card-body"><div class="flex-between"><span class="pill teal">${esc(o.code)}</span>${A.pill(o.active ? t('active') : t('inactive'), o.active ? 'ok' : 'neutral')}</div><h3 style="margin:.6rem 0 .2rem;color:var(--navy)">${esc(L(o.name))}</h3><div class="text-sm muted">${s.branches.filter(b => b.orgId === o.id).length} ${esc(t('branchesTab'))} · ${s.users.filter(u => u.orgId === o.id).length} ${esc(t('users'))}</div><div class="flex mt-2"><button class="btn btn-ghost btn-sm" data-action="edit-org" data-id="${o.id}">${esc(t('edit'))}</button><button class="btn btn-danger btn-sm" data-action="delete-org" data-id="${o.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button></div></div></div>`).join('') || `<div class="card"><div class="card-body">${A.empty()}</div></div>`}</div>
      <div class="notice info"><span class="notice-ico">${A.ico('info', '', 17)}</span><div><b>${esc(t('organizations'))}</b>${esc(S().settings.lang === 'ar' ? 'كل مؤسسة تحتوي على فروعها ومستخدميها وبياناتها الخاصة، مع فصل تام بين البيانات.' : 'Each organization holds its own branches, users and data with complete separation.')}</div></div>`;
  }
  A.actions['add-org'] = () => openOrg();
  A.actions['edit-org'] = el => openOrg(el.dataset.id);
  A.actions['delete-org'] = el => {
    const o = S().orgs.find(x => x.id === el.dataset.id); if (!o) return;
    if (S().branches.some(b => b.orgId === o.id)) { A.toast(S().settings.lang === 'ar' ? 'لا يمكن حذف مؤسسة لديها فروع.' : 'Cannot delete an organization with branches.', 'danger'); return; }
    A.confirm(t('confirmDelete') + ' ' + L(o.name), () => { S().orgs = S().orgs.filter(x => x.id !== o.id); A.log('delete', 'org', 'Deleted organization ' + o.code); A.afterChange(t('successDelete')); });
  };
  function openOrg(id) {
    const o = id ? S().orgs.find(x => x.id === id) : null;
    A.modalForm({
      title: o ? t('edit') : t('newOrganization'),
      body: `<div class="form-grid">${A.inputField(t('name') + ' (EN)', 'nameEn', o ? o.name.en : '', 'text', true)}${A.inputField(t('name') + ' (AR)', 'nameAr', o ? o.name.ar : '', 'text', true)}${A.inputField(t('code'), 'code', o ? o.code : 'BANK', 'text', true)}<label class="check-item"><input type="checkbox" name="active" value="1" ${!o || o.active ? 'checked' : ''}> ${esc(t('active'))}</label></div>`,
      onSubmit: fd => {
        const obj = { name: { en: fd.get('nameEn'), ar: fd.get('nameAr') }, code: String(fd.get('code')).toUpperCase(), active: !!fd.get('active') };
        if (o) Object.assign(o, obj); else S().orgs.push({ ...obj, id: E.uid('o') });
        A.log(o ? 'update' : 'create', 'org', (o ? 'Updated ' : 'Created ') + obj.code);
        A.afterChange(t('successSave'));
      }
    });
  }

  /* ---------- branches ---------- */
  function branchesView() {
    const s = S();
    const rows = s.branches;
    return `<div class="flex-between mb-2"><h3 style="margin:0;color:var(--navy)">${esc(t('branchesTab'))}</h3><button class="btn btn-primary btn-sm" data-action="add-branch">${A.ico('plus', '', 15)} ${esc(t('newBranch'))}</button></div>
      <div class="card"><div class="card-body flush"><div class="table-wrap"><table><thead><tr><th>${esc(t('name'))}</th><th>${esc(t('code'))}</th><th>${esc(t('organizations'))}</th><th>${esc(t('region'))}</th><th>${esc(t('manager'))}</th><th>${esc(t('records'))}</th><th>${esc(t('status'))}</th><th>${esc(t('actions'))}</th></tr></thead><tbody>${rows.length ? rows.map(b => `<tr><td><b>${esc(L(b.name))}</b></td><td>${esc(b.code)}</td><td>${esc(A.org(b.orgId) ? L(A.org(b.orgId).name) : '—')}</td><td>${esc(b.region || '—')}</td><td>${esc(b.manager || '—')}</td><td>${s.records.filter(r => r.branchId === b.id).length}</td><td>${A.pill(b.active ? t('active') : t('inactive'), b.active ? 'ok' : 'neutral')}</td><td class="td-actions"><button class="btn btn-ghost btn-sm" data-action="edit-branch" data-id="${b.id}">${esc(t('edit'))}</button><button class="btn btn-danger btn-sm" data-action="delete-branch" data-id="${b.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button></td></tr>`).join('') : `<tr><td colspan="8">${A.empty()}</td></tr>`}</tbody></table></div></div></div>`;
  }
  A.actions['add-branch'] = () => openBranch();
  A.actions['edit-branch'] = el => openBranch(el.dataset.id);
  A.actions['delete-branch'] = el => {
    const b = S().branches.find(x => x.id === el.dataset.id); if (!b) return;
    if (S().records.some(r => r.branchId === b.id)) { A.toast(S().settings.lang === 'ar' ? 'لا يمكن حذف فرع لديه سجلات.' : 'Cannot delete a branch with records.', 'danger'); return; }
    A.confirm(t('confirmDelete') + ' ' + L(b.name), () => { S().branches = S().branches.filter(x => x.id !== b.id); A.log('delete', 'branch', 'Deleted branch ' + b.code); A.afterChange(t('successDelete')); });
  };
  function openBranch(id) {
    const b = id ? S().branches.find(x => x.id === id) : null;
    A.modalForm({
      title: b ? t('edit') : t('newBranch'),
      body: `<div class="form-grid">${A.inputField(t('name') + ' (EN)', 'nameEn', b ? b.name.en : '', 'text', true)}${A.inputField(t('name') + ' (AR)', 'nameAr', b ? b.name.ar : '', 'text', true)}${A.inputField(t('code'), 'code', b ? b.code : 'BR-06', 'text', true)}${A.selectField(t('organizations'), 'orgId', b ? b.orgId : S().orgs[0].id, S().orgs.map(o => ({ value: o.id, label: L(o.name) })))}${A.inputField(t('region'), 'region', b ? b.region : '', 'text')}${A.inputField(t('manager'), 'manager', b ? b.manager : '', 'text')}<label class="check-item full"><input type="checkbox" name="active" value="1" ${!b || b.active ? 'checked' : ''}> ${esc(t('active'))}</label></div>`,
      onSubmit: fd => {
        const obj = { name: { en: fd.get('nameEn'), ar: fd.get('nameAr') }, code: String(fd.get('code')).toUpperCase(), orgId: fd.get('orgId'), region: fd.get('region'), manager: fd.get('manager'), active: !!fd.get('active') };
        if (b) Object.assign(b, obj); else S().branches.push({ ...obj, id: E.uid('b') });
        A.log(b ? 'update' : 'create', 'branch', (b ? 'Updated ' : 'Created ') + obj.code);
        A.afterChange(t('successSave'));
      }
    });
  }

  /* ---------- users ---------- */
  function usersView() {
    const s = S();
    return `<div class="flex-between mb-2"><h3 style="margin:0;color:var(--navy)">${esc(t('usersTab'))}</h3><button class="btn btn-primary btn-sm" data-action="add-user">${A.ico('plus', '', 15)} ${esc(t('newUser'))}</button></div>
      <div class="card"><div class="card-body flush"><div class="table-wrap"><table><thead><tr><th>${esc(t('name'))}</th><th>${esc(t('usernameLbl'))}</th><th>${esc(t('role'))}</th><th>${esc(t('branch'))}</th><th>${esc(t('status'))}</th><th>${esc(t('actions'))}</th></tr></thead><tbody>${s.users.map(u => `<tr><td><div class="flex"><span class="avatar" style="background:${esc(u.color || '')}">${esc((L(u.name) || 'U').charAt(0))}</span><div><b>${esc(L(u.name))}</b><div class="text-xs muted">${esc(t('organizations'))}: ${esc(A.org(u.orgId) ? L(A.org(u.orgId).name) : '—')}</div></div></div></td><td><span class="mono">${esc(u.username)}</span></td><td>${esc(A.roleName(u.roleId))}</td><td>${esc(u.branchId ? A.branchName(u.branchId) : t('all'))}</td><td>${A.pill(u.active ? t('active') : t('inactive'), u.active ? 'ok' : 'neutral')}</td><td class="td-actions"><button class="btn btn-ghost btn-sm" data-action="edit-user" data-id="${u.id}">${esc(t('edit'))}</button><button class="btn btn-ghost btn-sm" data-action="toggle-user" data-id="${u.id}">${esc(u.active ? t('disable') : t('enable'))}</button><button class="btn btn-danger btn-sm" data-action="delete-user" data-id="${u.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button></td></tr>`).join('')}</tbody></table></div></div></div>`;
  }
  A.actions['add-user'] = () => openUser();
  A.actions['edit-user'] = el => openUser(el.dataset.id);
  A.actions['toggle-user'] = el => {
    const u = S().users.find(x => x.id === el.dataset.id); if (!u) return;
    if (u.id === currentUser().id) { A.toast(S().settings.lang === 'ar' ? 'لا يمكنك تعطيل حسابك.' : 'You cannot disable your own account.', 'danger'); return; }
    u.active = !u.active; A.log('update', 'user', (u.active ? 'Enabled ' : 'Disabled ') + u.username); A.afterChange(t('successSave'), u.active ? 'ok' : 'warn');
  };
  A.actions['delete-user'] = el => {
    const u = S().users.find(x => x.id === el.dataset.id); if (!u) return;
    if (u.id === currentUser().id) { A.toast(S().settings.lang === 'ar' ? 'لا يمكنك حذف حسابك.' : 'You cannot delete your own account.', 'danger'); return; }
    A.confirm(t('confirmDelete') + ' ' + L(u.name), () => { S().users = S().users.filter(x => x.id !== u.id); A.log('delete', 'user', 'Deleted user ' + u.username); A.afterChange(t('successDelete')); });
  };
  function openUser(id) {
    const u = id ? S().users.find(x => x.id === id) : null;
    A.modalForm({
      title: u ? t('edit') : t('newUser'),
      body: `<div class="form-grid">${A.inputField(t('name') + ' (EN)', 'nameEn', u ? u.name.en : '', 'text', true)}${A.inputField(t('name') + ' (AR)', 'nameAr', u ? u.name.ar : '', 'text', true)}${A.inputField(t('usernameLbl'), 'username', u ? u.username : '', 'text', true)}${A.inputField(t('password'), 'password', u ? u.password : 'demo123', 'text', true)}${A.selectField(t('role'), 'roleId', u ? u.roleId : S().roles[0].id, S().roles.map(r => ({ value: r.id, label: L(r.name) })))}${A.selectField(t('organizations'), 'orgId', u ? u.orgId : S().orgs[0].id, S().orgs.map(o => ({ value: o.id, label: L(o.name) })))}${A.selectField(t('branch'), 'branchId', u ? u.branchId || '' : '', [{ value: '', label: t('all') }, ...S().branches.map(b => ({ value: b.id, label: L(b.name) }))])}<label class="check-item"><input type="checkbox" name="active" value="1" ${!u || u.active ? 'checked' : ''}> ${esc(t('active'))}</label></div>`,
      onSubmit: fd => {
        if (S().users.some(x => x.username === fd.get('username') && (!u || x.id !== u.id))) { A.toast(S().settings.lang === 'ar' ? 'اسم المستخدم مستخدم مسبقاً' : 'Username already exists', 'danger'); return false; }
        const obj = { name: { en: fd.get('nameEn'), ar: fd.get('nameAr') }, username: fd.get('username'), password: fd.get('password'), roleId: fd.get('roleId'), orgId: fd.get('orgId'), branchId: fd.get('branchId') || null, active: !!fd.get('active') };
        if (u) Object.assign(u, obj); else S().users.push({ ...obj, id: E.uid('u'), color: '#164e63' });
        A.log(u ? 'update' : 'create', 'user', (u ? 'Updated ' : 'Created ') + obj.username);
        A.afterChange(t('successSave'));
      }
    });
  }

  /* ---------- roles ---------- */
  const MODULES = ['dashboard', 'data', 'operations', 'financial', 'operational', 'kpis', 'benchmark', 'bsc', 'goals', 'gaps', 'alerts', 'insights', 'reports', 'admin'];
  const PERMS = ['read', 'create', 'edit', 'delete', 'export', 'admin'];
  function rolesView() {
    const s = S();
    return `<div class="flex-between mb-2"><h3 style="margin:0;color:var(--navy)">${esc(t('rolesTab'))}</h3><button class="btn btn-primary btn-sm" data-action="add-role">${A.ico('plus', '', 15)} ${esc(t('newRole'))}</button></div>
      <div class="grid g-2">${s.roles.map(r => `<div class="card"><div class="card-body"><div class="flex-between"><div><b style="color:var(--navy)">${esc(L(r.name))}</b><div class="text-xs muted">${esc(r.scope === 'all' ? t('allOrgs') : r.scope === 'branch' ? t('branchScope') : t('orgScope'))} · ${s.users.filter(u => u.roleId === r.id).length} ${esc(t('users'))}</div></div>${r.id === 'r_admin' ? A.pill('built-in', 'teal') : ''}</div>
        <div class="mt-2"><div class="text-xs muted mb-1">${esc(t('permissions'))}</div>${PERMS.filter(p => r.perms[p]).map(p => `<span class="kpi-chip">${esc(t(p))}</span>`).join('')}</div>
        <div class="mt-1"><div class="text-xs muted mb-1">${esc(t('modules'))}</div>${r.modules.slice(0, 8).map(m => `<span class="pill neutral" style="margin:2px">${esc(t(m))}</span>`).join('')}${r.modules.length > 8 ? ` +${r.modules.length - 8}` : ''}</div>
        <div class="flex mt-2"><button class="btn btn-ghost btn-sm" data-action="edit-role" data-id="${r.id}">${esc(t('edit'))}</button>${r.id !== 'r_admin' ? `<button class="btn btn-danger btn-sm" data-action="delete-role" data-id="${r.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button>` : ''}</div></div></div>`).join('')}</div>`;
  }
  A.actions['add-role'] = () => openRole();
  A.actions['edit-role'] = el => openRole(el.dataset.id);
  A.actions['delete-role'] = el => {
    const r = S().roles.find(x => x.id === el.dataset.id); if (!r) return;
    if (r.id === 'r_admin') return;
    if (S().users.some(u => u.roleId === r.id)) { A.toast(S().settings.lang === 'ar' ? 'لا يمكن حذف دور مستخدم.' : 'Cannot delete a role that is assigned to users.', 'danger'); return; }
    A.confirm(t('confirmDelete') + ' ' + L(r.name), () => { S().roles = S().roles.filter(x => x.id !== r.id); A.log('delete', 'role', 'Deleted role'); A.afterChange(t('successDelete')); });
  };
  function openRole(id) {
    const r = id ? S().roles.find(x => x.id === id) : null;
    A.modalForm({
      title: r ? t('edit') : t('newRole'), size: 'lg',
      body: `<div class="form-grid">${A.inputField(t('name') + ' (EN)', 'nameEn', r ? r.name.en : '', 'text', true)}${A.inputField(t('name') + ' (AR)', 'nameAr', r ? r.name.ar : '', 'text', true)}${A.selectField(t('scope'), 'scope', r ? r.scope : 'org', [{ value: 'all', label: t('allOrgs') }, { value: 'org', label: t('orgScope') }, { value: 'branch', label: t('branchScope') }])}<div></div>
      <div class="full form-section">${esc(t('permissions'))}</div><div class="full check-list">${PERMS.map(p => `<label class="check-item"><input type="checkbox" name="perms" value="${p}" ${r && r.perms[p] ? 'checked' : ''}> ${esc(t(p))}</label>`).join('')}</div>
      <div class="full form-section">${esc(t('modules'))}</div><div class="full check-list">${MODULES.map(m => `<label class="check-item"><input type="checkbox" name="modules" value="${m}" ${r && r.modules.includes(m) ? 'checked' : ''}> ${esc(t(m))}</label>`).join('')}</div></div>`,
      onSubmit: fd => {
        const perms = {}; PERMS.forEach(p => perms[p] = fd.getAll('perms').includes(p) ? 1 : 0);
        const modules = fd.getAll('modules');
        const obj = { name: { en: fd.get('nameEn'), ar: fd.get('nameAr') }, scope: fd.get('scope'), perms, modules };
        if (r) Object.assign(r, obj); else S().roles.push({ ...obj, id: E.uid('r') });
        A.log(r ? 'update' : 'create', 'role', (r ? 'Updated ' : 'Created ') + obj.name.en);
        A.afterChange(t('successSave'));
      }
    });
  }

  /* ---------- settings ---------- */
  function settingsView() {
    const s = S();
    return `<div class="grid g-2">
      <div class="card"><div class="card-head"><div><h3>${esc(t('generalSettings'))}</h3><p>${esc(t('deployment'))} · ${esc(t('language'))}</p></div></div><div class="card-body">
        <form data-form="settings" class="form-grid">
          <label class="field"><span>${esc(t('language'))}</span><select name="lang"><option value="en" ${s.settings.lang === 'en' ? 'selected' : ''}>English</option><option value="ar" ${s.settings.lang === 'ar' ? 'selected' : ''}>العربية</option></select></label>
          <label class="field"><span>${esc(t('theme'))}</span><select name="theme"><option value="light" ${s.settings.theme === 'light' ? 'selected' : ''}>${esc(t('light'))}</option><option value="dark" ${s.settings.theme === 'dark' ? 'selected' : ''}>${esc(t('dark'))}</option></select></label>
          <label class="field"><span>${esc(t('deployment'))}</span><select name="deployment"><option value="onprem" ${s.settings.deployment === 'onprem' ? 'selected' : ''}>${esc(t('onPremise'))}</option><option value="cloud" ${s.settings.deployment === 'cloud' ? 'selected' : ''}>${esc(t('dedicatedCloud'))}</option></select></label>
          <label class="field"><span>${esc(t('backups'))} · ${esc(t('period'))}</span><select name="backupFreq"><option ${s.settings.backupFreq === 'Daily' ? 'selected' : ''}>Daily</option><option ${s.settings.backupFreq === 'Weekly' ? 'selected' : ''}>Weekly</option><option ${s.settings.backupFreq === 'Monthly' ? 'selected' : ''}>Monthly</option></select></label>
          <label class="field full"><span>${esc(t('branch'))} ${esc(t('code'))} / ${esc(t('simDisclaimer'))}</span><input name="note" value="${esc(s.settings.lang === 'ar' ? 'بيئة محاكاة داخل المتصفح — لا توجد قاعدة بيانات خارجية' : 'Browser-only simulation — no external database')}" readonly></label>
          <div class="full"><button type="submit" class="btn btn-primary btn-sm">${esc(t('save'))}</button></div>
        </form>
      </div></div>
      <div class="card"><div class="card-head"><div><h3>${esc(t('health'))}</h3><p>${esc(t('systemOnline'))}</p></div></div><div class="card-body">
        <div class="health-item"><span class="dot ok"></span><div>${esc(t('systemOnline'))}</div><div class="health-val">99.98%</div></div>
        <div class="health-item"><span class="dot ok"></span><div>localStorage</div><div class="health-val">${E.round(JSON.stringify(s).length / 1024, 1)} KB</div></div>
        <div class="health-item"><span class="dot ok"></span><div>${esc(t('lastBackup'))}</div><div class="health-val">${esc(fmtDate(s.settings.lastBackup))}</div></div>
        <div class="health-item"><span class="dot ok"></span><div>${esc(t('deployment'))}</div><div class="health-val">${esc(s.settings.deployment === 'cloud' ? 'Cloud' : 'On-prem')}</div></div>
        <button class="btn btn-ghost btn-sm mt-2" data-action="run-diagnostics">${esc(t('runDiagnostics'))}</button>
      </div></div>
    </div>
    <div class="card mt-2"><div class="card-head"><div><h3>${esc(t('backups'))}</h3><p>${esc(t('lastBackup'))}: ${esc(fmtDate(s.settings.lastBackup, true))}</p></div></div><div class="card-body flex flex-wrap"><button class="btn btn-primary btn-sm" data-action="create-backup">${A.ico('download', '', 15)} ${esc(t('createBackup'))}</button><button class="btn btn-ghost btn-sm" data-action="restore-backup">${A.ico('upload', '', 15)} ${esc(t('restoreBackup'))}</button><button class="btn btn-ghost btn-sm" data-action="export-backup">${esc(t('backupData'))}</button><span class="text-xs muted push">${esc(t('simDisclaimer'))}</span></div></div>`;
  }
  A.forms['settings'] = fd => {
    const s = S();
    s.settings.lang = fd.get('lang'); s.settings.theme = fd.get('theme'); s.settings.deployment = fd.get('deployment'); s.settings.backupFreq = fd.get('backupFreq');
    A.log('update', 'settings', 'General settings updated');
    A.applyStatic();
    A.afterChange(t('successSave'));
  };

  /* ---------- integration ---------- */
  function integrationView() {
    const s = S(), intg = s.settings.integration;
    return `<div class="grid g-2">
      <div class="card"><div class="card-head"><div><h3>${esc(t('integrations'))}</h3><p>${esc(t('apiKey'))} · ${esc(t('endpoint'))}</p></div>${A.pill(intg.enabled ? t('enabled') : t('disabled'), intg.enabled ? 'ok' : 'neutral')}</div><div class="card-body">
        <form data-form="integration" class="form-grid">
          <label class="field full"><span>${esc(t('endpoint'))}</span><input name="endpoint" value="${esc(intg.endpoint)}" type="url" required></label>
          <label class="field"><span>${esc(t('apiKey'))}</span><input name="key" value="${esc(intg.key)}"></label>
          <label class="check-item"><input type="checkbox" name="enabled" value="1" ${intg.enabled ? 'checked' : ''}> ${esc(t('enabled'))}</label>
          <div class="full flex"><button type="submit" class="btn btn-primary btn-sm">${esc(t('save'))}</button><button type="button" class="btn btn-ghost btn-sm" data-action="test-integration">${esc(t('testConnection'))}</button><button type="button" class="btn btn-teal btn-sm" data-action="sync-integration">${esc(t('syncNow'))}</button></div>
        </form>
        <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${esc(s.settings.lang === 'ar' ? 'التكامل محاكى بالكامل. يمكن ربط APIs حقيقية لاحقاً دون تغيير البنية.' : 'Integration is fully simulated. Real APIs can be connected later without changing the architecture.')}</div></div>
      </div></div>
      <div class="card"><div class="card-head"><div><h3>${esc(t('lastSync'))}</h3><p>${esc(intg.lastSync ? fmtDate(intg.lastSync, true) : '—')}</p></div></div><div class="card-body flush"><div class="table-wrap"><table><thead><tr><th>${esc(t('date'))}</th><th>${esc(t('type'))}</th><th>${esc(t('status'))}</th><th>${esc(t('notes'))}</th></tr></thead><tbody>${(intg.log || []).length ? intg.log.slice(0, 10).map(l => `<tr><td class="nowrap">${esc(fmtDate(l.at, true))}</td><td>${esc(l.type)}</td><td>${A.pill(l.status, l.status === 'success' ? 'ok' : 'danger')}</td><td>${esc(l.message)}</td></tr>`).join('') : `<tr><td colspan="4">${A.empty()}</td></tr>`}</tbody></table></div></div></div>
    </div>`;
  }
  A.forms['integration'] = fd => {
    const s = S();
    s.settings.integration.endpoint = fd.get('endpoint'); s.settings.integration.key = fd.get('key'); s.settings.integration.enabled = !!fd.get('enabled');
    A.log('update', 'integration', 'Integration settings updated');
    A.afterChange(t('successSave'));
  };
  A.actions['test-integration'] = () => {
    const s = S(), intg = s.settings.integration;
    A.toast((s.settings.lang === 'ar' ? 'جارٍ اختبار الاتصال...' : 'Testing connection...'), 'ok');
    setTimeout(() => {
      intg.log = intg.log || [];
      intg.log.unshift({ at: new Date().toISOString(), type: 'connection test', status: intg.endpoint ? 'success' : 'failed', message: intg.endpoint ? 'HTTP 200 · handshake accepted (simulated)' : 'Endpoint is empty' });
      E.save(); A.renderPage(); A.toast(t('connectionOk'), intg.endpoint ? 'ok' : 'danger');
    }, 700);
  };
  A.actions['sync-integration'] = () => {
    const s = S(), intg = s.settings.integration;
    if (!intg.enabled) { A.toast(s.settings.lang === 'ar' ? 'فعّل التكامل أولاً.' : 'Enable the integration first.', 'warn'); return; }
    A.toast((s.settings.lang === 'ar' ? 'جارٍ المزامنة...' : 'Synchronizing...'), 'ok');
    setTimeout(() => {
      intg.lastSync = new Date().toISOString();
      intg.log = intg.log || [];
      intg.log.unshift({ at: intg.lastSync, type: 'sync', status: 'success', message: 'Fetched 0 new records · ' + S().branches.length + ' branches checked (simulated)' });
      A.log('system', 'integration', 'Integration sync completed');
      E.save(); A.renderPage(); A.toast(t('syncComplete'), 'ok');
    }, 900);
  };

  /* ---------- backups ---------- */
  function backupsView() {
    const s = S();
    return `<div class="grid g-3 mb-2"><div class="stat-card t-teal"><div class="stat-label">${esc(t('lastBackup'))}</div><div class="stat-value" style="font-size:1.1rem">${esc(fmtDate(s.settings.lastBackup))}</div></div><div class="stat-card t-navy"><div class="stat-label">${esc(t('storageUsed'))}</div><div class="stat-value">${E.round(JSON.stringify(s).length / 1024, 1)} KB</div></div><div class="stat-card t-gold"><div class="stat-label">${esc(t('deployment'))}</div><div class="stat-value" style="font-size:1.1rem">${esc(s.settings.deployment === 'cloud' ? t('dedicatedCloud') : t('onPremise'))}</div></div></div>
      <div class="card"><div class="card-head"><div><h3>${esc(t('backups'))}</h3><p>${esc(t('backupData'))} · JSON</p></div></div><div class="card-body"><div class="flex flex-wrap"><button class="btn btn-primary btn-sm" data-action="create-backup">${A.ico('download', '', 15)} ${esc(t('createBackup'))}</button><button class="btn btn-ghost btn-sm" data-action="restore-backup">${A.ico('upload', '', 15)} ${esc(t('restoreBackup'))}</button></div>
        <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${esc(s.settings.lang === 'ar' ? 'تُنزَّل النسخة كملف JSON محلي، ويمكن استعادتها على نفس المتصفح أو متصفح آخر.' : 'The backup downloads as a local JSON file and can be restored in this or another browser.')}</div></div>
        ${(s.backupLog || []).length ? `<div class="table-wrap mt-2"><table><thead><tr><th>${esc(t('date'))}</th><th>${esc(t('users'))}</th><th>${esc(t('type'))}</th></tr></thead><tbody>${s.backupLog.slice(0, 8).map(b => `<tr><td>${esc(fmtDate(b.at, true))}</td><td>${esc(A.userName(b.by))}</td><td>${esc(b.type)}</td></tr>`).join('')}</tbody></table></div>` : ''}
      </div></div>`;
  }
  A.actions['create-backup'] = () => {
    const s = S();
    s.settings.lastBackup = new Date().toISOString();
    s.backupLog = s.backupLog || [];
    s.backupLog.unshift({ at: s.settings.lastBackup, by: (currentUser() || {}).id, type: 'manual' });
    A.log('system', 'backup', 'Manual backup created');
    const payload = { app: 'Bank Vision DZ', version: 2, exportedAt: new Date().toISOString(), state: s };
    E.download('bankvision-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(payload, null, 2), 'application/json');
    A.afterChange(t('backupCreated'));
  };
  A.actions['export-backup'] = () => A.actions['create-backup']();
  A.actions['restore-backup'] = () => { const i = document.getElementById('backupInput'); i.value = ''; i.click(); };
  A.actions['reset-demo'] = () => {
    A.confirm(t('resetConfirm'), () => {
      const user = currentUser();
      E.reset();
      E.setSession(null);
      A.toast(S().settings.lang === 'ar' ? 'تمت إعادة بيانات العرض.' : 'Demo data has been reset.', 'ok');
      setTimeout(() => location.reload(), 700);
    });
  };
  A.restoreBackupFile = async function (file) {
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const st = data.state || (data.version === 2 && data.orgs ? data : null);
      if (!st || !st.orgs || !st.users) throw new Error('invalid');
      A.confirm((S().settings.lang === 'ar' ? 'استعادة النسخة الاحتياطية؟ سيتم استبدال البيانات الحالية.' : 'Restore this backup? Current data will be replaced.'), () => {
        E.state = st; E.save();
        const u = E.currentUser();
        if (!u) { E.setSession(null); location.reload(); return; }
        S().settings.lastBackup = data.exportedAt || new Date().toISOString();
        A.log('system', 'restore', 'Backup restored');
        E.save();
        A.toast(t('restoreDone'), 'ok');
        A.startApp();
      });
    } catch (err) { A.toast(t('invalidBackup'), 'danger'); }
  };

  /* ---------- audit ---------- */
  function auditView() {
    const s = S();
    const q = (A.ui.auditQuery || '').toLowerCase();
    let rows = s.audit;
    if (q) rows = rows.filter(l => (A.userName(l.userId) + ' ' + l.action + ' ' + l.entity + ' ' + l.details).toLowerCase().includes(q));
    return `<div class="flex-between mb-2"><h3 style="margin:0;color:var(--navy)">${esc(t('auditLog'))}</h3><button class="btn btn-ghost btn-sm" data-action="export-audit">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button></div>
      <div class="filters-bar"><label class="field grow"><span>${esc(t('search'))}</span><input type="search" id="auditQuery" value="${esc(A.ui.auditQuery || '')}" placeholder="${esc(t('searchPh'))}"></label></div>
      <div class="card"><div class="card-body flush"><div class="table-wrap"><table><thead><tr><th>${esc(t('date'))}</th><th>${esc(t('users'))}</th><th>${esc(t('type'))}</th><th>${esc(t('modules'))}</th><th>${esc(t('notes'))}</th></tr></thead><tbody>${rows.length ? rows.slice(0, 200).map(l => `<tr><td class="nowrap">${esc(fmtDate(l.at, true))}</td><td><b>${esc(A.userName(l.userId))}</b></td><td>${A.pill(l.action, 'info')}</td><td>${esc(l.entity)}</td><td>${esc(l.details)}</td></tr>`).join('') : `<tr><td colspan="5">${A.empty()}</td></tr>`}</tbody></table></div></div><div class="card-foot text-xs muted">${rows.length} ${esc(t('records'))} · ${esc(t('simDisclaimer'))}</div></div>`;
  }
  A.actions['export-audit'] = () => {
    E.exportCSV('bankvision_audit', ['Date', 'User', 'Action', 'Entity', 'Details'], S().audit.map(l => [l.at, A.userName(l.userId), l.action, l.entity, l.details]));
    A.toast(t('exportCSV'));
  };

  /* ---------- health ---------- */
  function healthView() {
    const s = S();
    const size = JSON.stringify(s).length;
    const pending = s.records.filter(r => r.status === 'pending').length;
    const openAlerts = s.alerts.filter(a => a.status === 'open').length;
    return `<div class="grid g-4 mb-2">
        <div class="stat-card t-ok"><div class="stat-label">${esc(t('uptime'))}</div><div class="stat-value">99.98%</div><div class="text-xs muted">${esc(t('simDisclaimer'))}</div></div>
        <div class="stat-card t-teal"><div class="stat-label">${esc(t('storageUsed'))}</div><div class="stat-value">${E.round(size / 1024, 1)} KB</div><div class="text-xs muted">localStorage</div></div>
        <div class="stat-card t-gold"><div class="stat-label">${esc(t('pendingRecords'))}</div><div class="stat-value">${pending}</div><div class="text-xs muted">${esc(t('validation'))}</div></div>
        <div class="stat-card t-danger"><div class="stat-label">${esc(t('alerts'))}</div><div class="stat-value">${openAlerts}</div><div class="text-xs muted">${esc(t('open'))}</div></div>
      </div>
      <div class="grid g-2">
        <div class="card"><div class="card-head"><div><h3>${esc(t('health'))}</h3><p>${esc(t('systemOnline'))}</p></div><span class="pill ok">${esc(t('active'))}</span></div><div class="card-body">
          <div class="health-item"><span class="dot ok"></span><div>${esc(t('dashboard'))} · ${esc(t('kpis'))}</div><div class="health-val">OK</div></div>
          <div class="health-item"><span class="dot ok"></span><div>${esc(t('data'))} · ${esc(t('validation'))}</div><div class="health-val">${pending ? pending + ' pending' : 'OK'}</div></div>
          <div class="health-item"><span class="dot ${s.settings.integration.enabled ? 'ok' : 'warn'}"></span><div>${esc(t('integrations'))}</div><div class="health-val">${esc(s.settings.integration.enabled ? t('enabled') : t('disabled'))}</div></div>
          <div class="health-item"><span class="dot ok"></span><div>${esc(t('backups'))}</div><div class="health-val">${esc(fmtDate(s.settings.lastBackup))}</div></div>
          <div class="health-item"><span class="dot ok"></span><div>${esc(t('auditLog'))}</div><div class="health-val">${s.audit.length}</div></div>
          <button class="btn btn-primary btn-sm mt-2" data-action="run-diagnostics">${esc(t('runDiagnostics'))}</button>
        </div></div>
        <div class="card"><div class="card-head"><div><h3>${esc(t('organizations'))} · ${esc(t('branchesTab'))}</h3><p>${s.orgs.length} orgs · ${s.branches.length} branches</p></div></div><div class="card-body">
          ${s.orgs.map(o => `<div class="health-item"><span class="dot ok"></span><div><b>${esc(L(o.name))}</b><div class="text-xs muted">${s.branches.filter(b => b.orgId === o.id).length} ${esc(t('branchesTab'))} · ${s.users.filter(u => u.orgId === o.id).length} ${esc(t('users'))}</div></div><div class="health-val">${o.active ? esc(t('active')) : esc(t('inactive'))}</div></div>`).join('')}
          <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${esc(t('simDisclaimer'))}</div></div>
        </div></div>
      </div>`;
  }
  A.actions['run-diagnostics'] = () => {
    const s = S();
    const checks = [
      [s.settings.lang === 'ar' ? 'محرك المؤشرات' : 'KPI engine', E.evaluate('(revenue-costs)/revenue*100', { revenue: 100, costs: 60 }) === 40],
      [s.settings.lang === 'ar' ? 'تخزين البيانات' : 'Local persistence', typeof localStorage !== 'undefined'],
      [s.settings.lang === 'ar' ? 'السجلات المعتمدة' : 'Approved records', s.records.some(r => r.status === 'approved')],
      [s.settings.lang === 'ar' ? 'المستخدمون' : 'Users & roles', s.users.length > 0 && s.roles.length > 0],
      [s.settings.lang === 'ar' ? 'التكامل (محاكاة)' : 'Integration (simulated)', true],
      [s.settings.lang === 'ar' ? 'النسخ الاحتياطي' : 'Backup available', !!s.settings.lastBackup]
    ];
    A.showModal({
      title: t('runDiagnostics'), size: 'sm',
      body: `<div class="health-item"><span class="dot ok"></span><b>${esc(t('health'))}</b></div>${checks.map(c => `<div class="health-item"><span class="dot ${c[1] ? 'ok' : 'danger'}"></span><div>${esc(c[0])}</div><div class="health-val">${c[1] ? 'PASS' : 'FAIL'}</div></div>`).join('')}<div class="notice ok mt-2"><span class="notice-ico">${A.ico('check-circle', '', 17)}</span><div>${esc(t('diagnosticsDone'))}</div></div>`,
      footer: `<button class="btn btn-primary" data-action="close-modal">${esc(t('close'))}</button>`
    });
    A.log('system', 'diagnostics', 'System diagnostics completed');
  };

  /* form delegation */
  document.addEventListener('submit', e => {
    const name = e.target.dataset.form;
    if (name && A.forms[name]) { e.preventDefault(); A.forms[name](new FormData(e.target)); }
  });
})();
