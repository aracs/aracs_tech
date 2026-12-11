/* Bank Vision DZ — Analysis, strategy, intelligence & reporting views */
(function () {
  'use strict';
  const E = window.BVE;
  const A = window.App;
  const t = E.t, esc = E.esc, L = E.L, fmt = E.fmt, fmtC = E.fmtCompact, fmtDate = E.fmtDate;
  const S = () => E.state;

  /* ================= shared ================= */
  function kpiCard(k, c, selected, actionKey) {
    const statusCls = c.achievement >= 95 ? 'ok' : c.achievement >= 80 ? 'warn' : 'danger';
    return `<div class="stat-card ${selected ? 't-teal' : ''}" style="cursor:pointer;${selected ? 'box-shadow:0 0 0 2px #0b7a75 inset' : ''}" data-action="select-kpi" data-target="${actionKey}" data-kpi="${k.id}">
      <div class="stat-top"><div class="stat-label">${esc(L(k.name))}</div><div class="stat-icon">${A.ico(k.category === 'financial' ? 'wallet' : 'activity', '', 17)}</div></div>
      <div class="stat-value">${esc(fmt(c.value, k.unit))}</div>
      <div class="stat-meta"><span>${esc(t('target'))}: ${esc(fmt(k.target, k.unit))}</span>${E.deltaHtml(c.trend, '', k.direction !== 'down')}</div>
      <div class="mt-1">${A.progress(c.achievement, statusCls)}</div>
      <div class="progress-label mt-1"><span>${esc(t('achievement'))}</span><b>${E.round(c.achievement, 1)}%</b></div>
    </div>`;
  }
  function branchKpiTable(k, period) {
    const ids = A.scopeIds();
    const rows = ids.map(id => {
      const c = E.computeKpi(k, { branchIds: [id], period });
      return { id, c };
    }).sort((a, b) => b.c.achievement - a.c.achievement);
    return `<div class="table-wrap"><table><thead><tr><th>${esc(t('rank'))}</th><th>${esc(t('branch'))}</th><th>${esc(t('actual'))}</th><th>${esc(t('target'))}</th><th>${esc(t('deviation'))}</th><th>${esc(t('achievement'))}</th><th>${esc(t('trend'))}</th><th>${esc(t('status'))}</th></tr></thead><tbody>
      ${rows.map((x, i) => `<tr><td><b>#${i + 1}</b></td><td>${esc(A.branchName(x.id))}</td><td><b>${esc(fmt(x.c.value, k.unit))}</b></td><td>${esc(fmt(k.target, k.unit))}</td><td class="${x.c.deviation >= 0 ? '' : 'danger-text'}">${esc(fmt(x.c.deviation, k.unit))}</td><td>${E.round(x.c.achievement, 1)}%</td><td>${E.deltaHtml(x.c.trend, '', k.direction !== 'down')}</td><td>${A.statusPill(x.c.status === 'good' ? 'good' : x.c.status)}</td></tr>`).join('')}
    </tbody></table></div>`;
  }
  function analysisPage(category, key, title, subtitle) {
    const s = S();
    const period = s.settings.period;
    const kpis = s.kpis.filter(k => k.active && k.category === category);
    let selected = A.ui[key];
    if (!kpis.some(k => k.id === selected)) selected = kpis[0] && kpis[0].id;
    const k = kpis.find(x => x.id === selected);
    if (!k) return A.pageHead(title, subtitle, '') + A.empty();
    const c = E.computeKpi(k, { branchIds: A.scopeIds(), period });
    const series = E.kpiSeries(k, { branchIds: A.scopeIds(), period }, 8);
    const labels = series.map(p => E.periodLabel(p.period));
    const trend = E.lineChart([{ name: L(k.name), data: series.map(p => p.value), color: '#0d9488' }], labels, { fmt: v => fmt(v, k.unit) });
    const branchRows = A.scopeIds().map(id => ({ branch: A.branch(id), data: E.aggregate(A.periodRecords(period, [id])) }));
    const extra = category === 'financial'
      ? A.card(t('revenueCostTrend'), t('currentVsPrevious'), (() => {
          const grouped = E.groupRecords(S().records.filter(r => r.status === 'approved' && A.scopeIds().includes(r.branchId) && (!period || period === 'all' || r.period <= period)).slice(-A.scopeIds().length * 8), s.settings.granularity).slice(-8);
          return E.lineChart([{ name: t('revenue'), data: grouped.map(g => g.data.revenue), color: '#0d9488' }, { name: t('costs'), data: grouped.map(g => g.data.costs), color: '#b45309' }], grouped.map(g => E.periodLabel(g.period)), { fmt: v => fmtC(v) });
        })())
      : A.card(t('operational'), t('currentVsPrevious'), (() => {
          const grouped = E.groupRecords(S().records.filter(r => r.status === 'approved' && A.scopeIds().includes(r.branchId) && (!period || period === 'all' || r.period <= period)).slice(-A.scopeIds().length * 8), s.settings.granularity).slice(-8);
          return E.lineChart([{ name: t('requests'), data: grouped.map(g => g.data.requests), color: '#1d4ed8' }, { name: t('late'), data: grouped.map(g => g.data.lateRequests), color: '#be123c' }], grouped.map(g => E.periodLabel(g.period)), { fmt: v => fmtC(v) });
        })());
    return A.pageHead(title, subtitle + ' · ' + esc(E.periodLabel(period)), `<button class="btn btn-ghost btn-sm" data-action="export-analysis" data-cat="${category}">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button>${A.can('create', 'kpis') ? `<button class="btn btn-primary btn-sm" data-action="add-kpi">${A.ico('plus', '', 15)} ${esc(t('newKpi'))}</button>` : ''}`) +
      `<div class="grid g-4 mb-2">${kpis.map(x => kpiCard(x, E.computeKpi(x, { branchIds: A.scopeIds(), period }), x.id === selected, key)).join('')}</div>
      <div class="grid g-3 mb-2"><div class="span-2">${A.card(L(k.name) + ' — ' + t('trend'), `${esc(t('actual'))} ${esc(fmt(c.value, k.unit))} · ${esc(t('target'))} ${esc(fmt(k.target, k.unit))}`, trend)}</div>
        ${A.card(t('kpiDetails'), '', `<dl class="kv-list"><dt>${esc(t('definition'))}</dt><dd>${esc(L(k.definition))}</dd><dt>${esc(t('formula'))}</dt><dd><span class="mono">${esc(k.formula)}</span></dd><dt>${esc(t('source'))}</dt><dd>${esc(L(k.source))}</dd><dt>${esc(t('method'))}</dt><dd>${esc(k.direction === 'down' ? 'target / actual × 100' : 'actual / target × 100')}</dd><dt>${esc(t('status'))}</dt><dd>${A.statusPill(c.status)}</dd></dl><div class="mt-2 flex"><button class="btn btn-ghost btn-sm" data-action="view-kpi" data-id="${k.id}">${esc(t('view'))}</button>${A.can('edit','kpis') ? `<button class="btn btn-ghost btn-sm" data-action="edit-kpi" data-id="${k.id}">${esc(t('edit'))}</button>` : ''}</div>`)}
      </div>
      <div class="grid g-2 mb-2">${A.card(t('branch') + ' — ' + L(k.name), t('achievement') + ' ' + E.round(c.achievement, 1) + '%', branchKpiTable(k, period))}${extra}</div>
      ${A.card(t('calculationTrace'), t('method'), `<div class="trace-step">${esc(E.formulaTrace(k.formula, c.vars))}</div><div class="text-xs muted">${esc(t('source'))}: ${esc(L(k.source))} · ${esc(E.periodLabel(period))}</div>`)}`;
  }
  A.views.financial = () => analysisPage('financial', 'finKpi', 'financial', t('financial'));
  A.views.operational = () => analysisPage('operational', 'opKpi', 'operational', t('operational'));

  /* ================= KPI ENGINE ================= */
  A.views.kpis = function () {
    const s = S(), period = s.settings.period;
    const ids = A.scopeIds();
    const all = s.kpis.filter(k => k.orgId === s.settings.orgId);
    const computed = all.map(k => ({ k, c: E.computeKpi(k, { branchIds: ids, period }) }));
    const good = computed.filter(x => x.c.status === 'good').length;
    const warn = computed.filter(x => x.c.status === 'warning').length;
    const crit = computed.filter(x => x.c.status === 'critical').length;
    return A.pageHead('kpis', `${esc(t('kpiLibrary'))} · ${esc(E.periodLabel(period))}`, `${A.can('create','kpis') ? `<button class="btn btn-primary btn-sm" data-action="add-kpi">${A.ico('plus', '', 15)} ${esc(t('newKpi'))}</button>` : ''}<button class="btn btn-ghost btn-sm" data-action="export-kpis">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button>`)
      + `<div class="grid g-4 mb-2">
        <div class="stat-card t-navy"><div class="stat-label">${esc(t('kpiLibrary'))}</div><div class="stat-value">${all.length}</div></div>
        <div class="stat-card t-ok"><div class="stat-label">${esc(t('good'))}</div><div class="stat-value">${good}</div></div>
        <div class="stat-card t-gold"><div class="stat-label">${esc(t('warning'))}</div><div class="stat-value">${warn}</div></div>
        <div class="stat-card t-danger"><div class="stat-label">${esc(t('critical'))}</div><div class="stat-value">${crit}</div></div>
      </div>
      <div class="notice info"><span class="notice-ico">${A.ico('info', '', 17)}</span><div><b>${esc(t('calculationTrace'))}</b>${esc(t('simDisclaimer'))} — ${esc(s.settings.lang === 'ar' ? 'يحسب المحرك القيم تلقائياً من السجلات المعتمدة فقط.' : 'The engine recalculates values automatically from approved records only.')}</div></div>
      <div class="card"><div class="card-body flush"><div class="table-wrap"><table>
        <thead><tr><th>${esc(t('name'))}</th><th>${esc(t('category'))}</th><th>${esc(t('actual'))}</th><th>${esc(t('target'))}</th><th>${esc(t('achievement'))}</th><th>${esc(t('trend'))}</th><th>${esc(t('status'))}</th><th>${esc(t('actions'))}</th></tr></thead>
        <tbody>${computed.length ? computed.map(({ k, c }) => {
          const hist = E.kpiSeries(k, { branchIds: ids, period }, 6).map(x => x.value);
          return `<tr><td><b>${esc(L(k.name))}</b><div class="text-xs muted">${esc(k.code)} · ${esc(k.direction === 'down' ? t('lowerBetter') : t('higherBetter'))}${k.active ? '' : ' · ' + esc(t('inactive'))}</div></td>
            <td>${esc(t(k.category))}</td><td><b>${esc(fmt(c.value, k.unit))}</b></td><td>${esc(fmt(k.target, k.unit))}</td>
            <td style="min-width:120px">${A.progress(c.achievement, c.achievement >= 95 ? 'ok' : c.achievement >= 80 ? 'warn' : 'danger')}<div class="progress-label"><span>${E.round(c.achievement,1)}%</span><span>${esc(fmt(c.deviation, k.unit))}</span></div></td>
            <td>${E.sparkline(hist, c.trend >= 0 ? '#0d9488' : '#be123c')}</td><td>${A.statusPill(c.status === 'good' ? 'good' : c.status)}</td>
            <td class="td-actions"><button class="btn btn-ghost btn-sm" data-action="view-kpi" data-id="${k.id}">${esc(t('view'))}</button>${A.can('edit','kpis') ? `<button class="btn btn-ghost btn-sm" data-action="edit-kpi" data-id="${k.id}">${esc(t('edit'))}</button>` : ''}${A.can('delete','kpis') ? `<button class="btn btn-danger btn-sm" data-action="delete-kpi" data-id="${k.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button>` : ''}</td></tr>`;
        }).join('') : `<tr><td colspan="8">${A.empty()}</td></tr>`}</tbody></table></div></div></div>`;
  };
  A.openKpiModal = function (id, defaults) {
    const s = S(); const k = id ? s.kpis.find(x => x.id === id) : null; const d = defaults || {};
    const fieldList = 'revenue, costs, loans, deposits, assets, liquidAssets, customers, transactions, staff, requests, lateRequests, processingMinutes, satisfaction, npl, prevRevenue, prevCosts, prevLoans, prevDeposits, prevCustomers, prevTransactions, yoyRevenue, yoyCosts';
    A.modalForm({
      title: k ? t('edit') + ' — ' + L(k.name) : t('newKpi'), size: 'lg',
      body: `<div class="form-grid">
        ${A.inputField(t('name') + ' (EN)', 'nameEn', k ? k.name.en : d.nameEn || '', 'text', true)}
        ${A.inputField(t('name') + ' (AR)', 'nameAr', k ? k.name.ar : d.nameAr || '', 'text', true)}
        ${A.inputField(t('code'), 'code', k ? k.code : d.code || 'KPI_' + Math.floor(Math.random() * 900 + 100), 'text', true)}
        ${A.selectField(t('category'), 'category', k ? k.category : d.category || 'financial', [{ value: 'financial', label: t('financial') }, { value: 'operational', label: t('operational') }], true)}
        ${A.selectField(t('unit'), 'unit', k ? k.unit : d.unit || '%', [{ value: '%', label: '%' }, { value: 'currency', label: t('currency') || 'Currency' }, { value: 'number', label: t('number') || 'Number' }, { value: 'minutes', label: t('minutes') || 'Minutes' }], true)}
        ${A.inputField(t('target'), 'target', k ? k.target : d.target ?? '', 'number', true)}
        ${A.selectField(t('direction'), 'direction', k ? k.direction : d.direction || 'up', [{ value: 'up', label: t('higherBetter') }, { value: 'down', label: t('lowerBetter') }], true)}
        ${A.inputField(t('warningLimit'), 'warn', k ? k.warn : d.warn ?? '', 'number')}
        ${A.inputField(t('criticalLimit'), 'crit', k ? k.crit : d.crit ?? '', 'number')}
        ${A.inputField(t('formula'), 'formula', k ? k.formula : d.formula || '(revenue-costs)/revenue*100', 'text', true, 'class="mono"')}
        <div class="full"><div class="text-xs muted mb-1">${esc(t('availableFields'))}:</div><div class="code-box">${esc(fieldList)}</div></div>
        <div class="full">${A.textArea(t('definition') + ' (EN)', 'defEn', k ? k.definition.en : d.defEn || '')}</div>
        <div class="full">${A.textArea(t('definition') + ' (AR)', 'defAr', k ? k.definition.ar : d.defAr || '')}</div>
        ${A.inputField(t('source') + ' (EN)', 'sourceEn', k ? k.source.en : d.sourceEn || 'Approved banking records', 'text')}
        ${A.inputField(t('source') + ' (AR)', 'sourceAr', k ? k.source.ar : d.sourceAr || 'السجلات البنكية المعتمدة', 'text')}
        <label class="check-item full"><input type="checkbox" name="active" value="1" ${!k || k.active ? 'checked' : ''}> ${esc(t('active'))}</label>
      </div>
      <div class="notice info mt-2"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${esc(s.settings.lang === 'ar' ? 'سيُحتسب المؤشر تلقائياً من السجلات المعتمدة. استخدم أسماء الحقول أعلاه في المعادلة.' : 'The KPI will be calculated automatically from approved records. Use the field names above in the formula.')}</div></div>`,
      onSubmit: fd => {
        const formula = String(fd.get('formula') || '').trim();
        const test = E.evaluate(formula, Object.fromEntries(fieldList.split(', ').map(f => [f, 1])));
        if (!Number.isFinite(test)) { A.toast(S().settings.lang === 'ar' ? 'معادلة غير صالحة — تحقق من الصيغة.' : 'Invalid formula — check the expression.', 'danger'); return false; }
        const obj = {
          code: String(fd.get('code')).toUpperCase().replace(/\s+/g, '_'), name: { en: fd.get('nameEn'), ar: fd.get('nameAr') },
          category: fd.get('category'), unit: fd.get('unit'), formula, target: Number(fd.get('target')) || 0,
          direction: fd.get('direction'), warn: Number(fd.get('warn')) || 0, crit: Number(fd.get('crit')) || 0,
          definition: { en: fd.get('defEn'), ar: fd.get('defAr') }, source: { en: fd.get('sourceEn'), ar: fd.get('sourceAr') },
          active: !!fd.get('active'), orgId: s.settings.orgId
        };
        if (s.kpis.some(x => x.code === obj.code && x.id !== (k && k.id))) { A.toast(S().settings.lang === 'ar' ? 'رمز المؤشر مستخدم مسبقاً' : 'KPI code already exists', 'danger'); return false; }
        if (k) Object.assign(k, obj);
        else s.kpis.push({ ...obj, id: E.uid('k') });
        A.log(k ? 'update' : 'create', 'kpi', (k ? 'Updated ' : 'Created ') + obj.code);
        A.afterChange(t('successSave'));
      }
    });
  };
  A.viewKpi = function (id) {
    const s = S(), k = s.kpis.find(x => x.id === id); if (!k) return;
    const c = E.computeKpi(k, { branchIds: A.scopeIds(), period: s.settings.period });
    const series = E.kpiSeries(k, { branchIds: A.scopeIds(), period: s.settings.period }, 8);
    A.showModal({
      title: L(k.name) + ' · ' + k.code, size: 'lg',
      body: `<div class="flex flex-wrap mb-2">${A.statusPill(c.status === 'good' ? 'good' : c.status)}<span class="pill neutral">${esc(t(k.category))}</span><span class="pill teal">${esc(k.unit)}</span></div>
        <div class="grid g-3 mb-2"><div class="mini-stat"><b>${esc(fmt(c.value, k.unit))}</b>${esc(t('actual'))}</div><div class="mini-stat"><b>${esc(fmt(k.target, k.unit))}</b>${esc(t('target'))}</div><div class="mini-stat"><b>${E.round(c.achievement, 1)}%</b>${esc(t('achievement'))}</div></div>
        ${E.lineChart([{ name: L(k.name), data: series.map(x => x.value), color: '#0d9488' }], series.map(x => E.periodLabel(x.period)), { fmt: v => fmt(v, k.unit) })}
        <dl class="kv-list mt-2"><dt>${esc(t('definition'))}</dt><dd>${esc(L(k.definition))}</dd><dt>${esc(t('formula'))}</dt><dd><span class="mono">${esc(k.formula)}</span></dd><dt>${esc(t('source'))}</dt><dd>${esc(L(k.source))}</dd><dt>${esc(t('warningLimit'))}</dt><dd>${esc(fmt(k.warn, k.unit))}</dd><dt>${esc(t('criticalLimit'))}</dt><dd>${esc(fmt(k.crit, k.unit))}</dd><dt>${esc(t('direction'))}</dt><dd>${esc(k.direction === 'down' ? t('lowerBetter') : t('higherBetter'))}</dd></dl>
        <h4 class="mt-2">${esc(t('calculationTrace'))}</h4><div class="trace-step">${esc(E.formulaTrace(k.formula, c.vars))}</div>
        <div class="table-wrap mt-2"><table><thead><tr><th>${esc(t('period'))}</th><th>${esc(t('actual'))}</th><th>${esc(t('target'))}</th><th>${esc(t('achievement'))}</th></tr></thead><tbody>${series.map(x => {
          const ach = k.direction === 'down' ? k.target / Math.max(x.value, .0001) * 100 : x.value / k.target * 100;
          return `<tr><td>${esc(E.periodLabel(x.period))}</td><td>${esc(fmt(x.value, k.unit))}</td><td>${esc(fmt(k.target, k.unit))}</td><td>${E.round(ach, 1)}%</td></tr>`;
        }).join('')}</tbody></table></div>`,
      footer: `<button type="button" class="btn btn-ghost" data-action="close-modal">${esc(t('close'))}</button>${A.can('edit','kpis') ? `<button class="btn btn-primary" data-action="edit-kpi" data-id="${k.id}">${esc(t('edit'))}</button>` : ''}`
    });
  };
  A.actions['add-kpi'] = () => A.openKpiModal();
  A.actions['edit-kpi'] = el => { A.closeModal(); A.openKpiModal(el.dataset.id); };
  A.actions['view-kpi'] = el => A.viewKpi(el.dataset.id);
  A.actions['delete-kpi'] = el => {
    const k = S().kpis.find(x => x.id === el.dataset.id); if (!k) return;
    A.confirm(t('confirmDelete') + ' ' + L(k.name), () => {
      S().kpis = S().kpis.filter(x => x.id !== k.id);
      A.log('delete', 'kpi', 'Deleted ' + k.code);
      A.afterChange(t('successDelete'));
    });
  };
  A.actions['select-kpi'] = el => { A.ui[el.dataset.target] = el.dataset.kpi; A.renderPage(); };
  A.actions['export-kpis'] = () => {
    const period = S().settings.period;
    E.exportCSV('bankvision_kpis', ['Code', 'Name', 'Category', 'Actual', 'Target', 'Achievement %', 'Status'], S().kpis.filter(k => k.orgId === S().settings.orgId).map(k => { const c = E.computeKpi(k, { branchIds: A.scopeIds(), period }); return [k.code, L(k.name), k.category, E.round(c.value, 2), k.target, E.round(c.achievement, 1), c.status]; }));
    A.toast(t('exportCSV'));
  };
  A.actions['export-analysis'] = el => {
    const cat = el.dataset.cat, period = S().settings.period;
    const rows = S().kpis.filter(k => k.category === cat && k.orgId === S().settings.orgId).map(k => { const c = E.computeKpi(k, { branchIds: A.scopeIds(), period }); return [k.code, L(k.name), E.round(c.value, 2), k.target, E.round(c.achievement, 1), c.status]; });
    E.exportCSV('bankvision_' + cat + '_analysis', ['Code', 'Name', 'Actual', 'Target', 'Achievement %', 'Status'], rows);
    A.toast(t('exportCSV'));
  };

  /* ================= BENCHMARKING ================= */
  A.views.benchmark = function () {
    const s = S(), period = s.settings.period, ids = A.scopeIds();
    const kpis = s.kpis.filter(k => k.active && k.orgId === s.settings.orgId);
    let k = kpis.find(x => x.id === A.ui.benchKpi) || kpis[0];
    if (!k) return A.pageHead('benchmark', '', '') + A.empty();
    A.ui.benchKpi = k.id;
    const rows = ids.map(id => {
      const c = E.computeKpi(k, { branchIds: [id], period });
      const prev = E.computeKpi(k, { branchIds: [id], period: E.prevPeriod(period) });
      return { id, c, prev };
    }).sort((a, b) => b.c.achievement - a.c.achievement);
    const best = rows[0], worst = rows[rows.length - 1];
    const periodRows = kpis.map(x => {
      const cur = E.computeKpi(x, { branchIds: ids, period });
      const prev = E.computeKpi(x, { branchIds: ids, period: E.prevPeriod(period) });
      const yoy = E.computeKpi(x, { branchIds: ids, period: E.yoyPeriod(period) });
      return { x, cur, prev, yoy };
    });
    const matrix = `<div class="table-wrap"><table><thead><tr><th>${esc(t('kpis'))}</th>${ids.map(id => `<th>${esc(A.branchName(id))}</th>`).join('')}</tr></thead><tbody>${kpis.map(x => `<tr><td><b>${esc(L(x.name))}</b><div class="text-xs muted">${esc(t('target'))}: ${esc(fmt(x.target, x.unit))}</div></td>${ids.map(id => {
      const c = E.computeKpi(x, { branchIds: [id], period });
      const cls = c.achievement >= 100 ? 'pill ok' : c.achievement >= 85 ? 'pill warn' : 'pill danger';
      return `<td><span class="${cls}">${E.round(c.achievement, 0)}%</span></td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;
    return A.pageHead('benchmark', `${esc(t('byBranch'))} · ${esc(E.periodLabel(period))}`, `<button class="btn btn-primary btn-sm" data-action="create-benchmark-report">${A.ico('file-text', '', 15)} ${esc(t('createBenchmarkReport'))}</button><button class="btn btn-ghost btn-sm" data-action="export-benchmark">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button>`)
      + `<div class="filters-bar"><label class="field grow"><span>${esc(t('kpis'))}</span><select id="benchKpiSelect">${kpis.map(x => `<option value="${x.id}" ${x.id === k.id ? 'selected' : ''}>${esc(L(x.name))} (${esc(x.code)})</option>`).join('')}</select></label>
        <div class="field"><span>${esc(t('best'))}</span><div class="flex" style="padding:.4rem 0"><b>${esc(best ? A.branchName(best.id) : '—')}</b><span class="pill ok">${best ? E.round(best.c.achievement, 1) + '%' : ''}</span></div></div>
        <div class="field"><span>${esc(t('gap'))}</span><div class="flex" style="padding:.4rem 0"><b>${esc(worst ? A.branchName(worst.id) : '—')}</b><span class="pill danger">${worst ? E.round(worst.c.achievement, 1) + '%' : ''}</span></div></div>
      </div>
      <div class="grid g-3 mb-2">
        <div class="span-2">${A.card(t('rankingTable'), `${esc(L(k.name))} · ${esc(t('target'))} ${esc(fmt(k.target, k.unit))}`, `<div class="table-wrap"><table><thead><tr><th>${esc(t('rank'))}</th><th>${esc(t('branch'))}</th><th>${esc(t('actual'))}</th><th>${esc(t('achievement'))}</th><th>${esc(t('gap'))}</th><th>${esc(t('previous'))}</th><th>${esc(t('trend'))}</th></tr></thead><tbody>${rows.map((x, i) => {
          const gap = k.direction === 'down' ? Math.max(0, x.c.value - k.target) : Math.max(0, k.target - x.c.value);
          return `<tr><td><b>#${i + 1}</b></td><td>${esc(A.branchName(x.id))}${i === 0 ? ` <span class="pill ok" title="${esc(t('best'))}">${A.ico('star', '', 12)}</span>` : ''}</td><td><b>${esc(fmt(x.c.value, k.unit))}</b></td><td style="min-width:110px">${A.progress(x.c.achievement, x.c.achievement >= 95 ? 'ok' : x.c.achievement >= 80 ? 'warn' : 'danger')}<span class="text-xs">${E.round(x.c.achievement,1)}%</span></td><td>${esc(fmt(gap, k.unit))}</td><td>${esc(fmt(x.prev.value, k.unit))}</td><td>${E.deltaHtml(x.c.trend, '', k.direction !== 'down')}</td></tr>`;
        }).join('')}</tbody></table></div>`)}</div>
        ${A.card(t('byBranch'), L(k.name), E.hBars(rows.map(x => ({ name: A.branchName(x.id), value: x.c.value, color: x.id === best.id ? '#0d9488' : '#64748b' })), v => fmt(v, k.unit)))}
      </div>
      <div class="grid g-2 mb-2">
        ${A.card(t('periodComparison'), t('currentVsPrevious'), `<div class="table-wrap"><table><thead><tr><th>${esc(t('kpis'))}</th><th>${esc(t('currentPeriod'))}</th><th>${esc(t('previous'))}</th><th>${esc(t('lastYear'))}</th><th>${esc(t('achievement'))}</th></tr></thead><tbody>${periodRows.map(r => `<tr><td>${esc(L(r.x.name))}</td><td><b>${esc(fmt(r.cur.value, r.x.unit))}</b></td><td>${esc(fmt(r.prev.value, r.x.unit))}</td><td>${esc(fmt(r.yoy.value, r.x.unit))}</td><td>${E.round(r.cur.achievement, 1)}%</td></tr>`).join('')}</tbody></table></div>`)}
        ${A.card(t('gapMatrix'), t('achievement') + ' %', matrix)}
      </div>`;
  };
  A.actions['create-benchmark-report'] = () => {
    const cfg = { title: t('benchmark') + ' — ' + E.periodLabel(S().settings.period), period: S().settings.period, branch: 'all', sections: ['summary', 'branch'], charts: true, notes: 'Benchmark generated from ranking view' };
    A.generateReport(cfg); A.toast(t('generated'));
  };
  A.actions['export-benchmark'] = () => {
    const s = S(), period = s.settings.period, ids = A.scopeIds();
    const k = s.kpis.find(x => x.id === A.ui.benchKpi);
    if (!k) return;
    const rows = ids.map(id => { const c = E.computeKpi(k, { branchIds: [id], period }); return [A.branchName(id), E.round(c.value, 2), k.target, E.round(c.achievement, 1), c.status]; });
    E.exportCSV('bankvision_benchmark', ['Branch', 'Actual', 'Target', 'Achievement %', 'Status'], rows);
    A.toast(t('exportCSV'));
  };

  /* ================= BALANCED SCORECARD ================= */
  const PERSPECTIVES = [
    { key: 'financial', label: 'financialPerspective', cls: 'financial' },
    { key: 'customer', label: 'customerPerspective', cls: 'customer' },
    { key: 'internal', label: 'internalPerspective', cls: 'internal' },
    { key: 'learning', label: 'learningPerspective', cls: 'learning' }
  ];
  A.views.bsc = function () {
    const s = S(), period = s.settings.period, ids = A.scopeIds();
    const objectives = s.bsc.filter(o => s.kpis.some(k => k.orgId === s.settings.orgId));
    const scoreOf = o => {
      const values = o.kpiIds.map(id => { const k = A.kpi(id); if (!k) return null; return E.computeKpi(k, { branchIds: ids, period }).achievement; }).filter(v => v !== null);
      return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
    };
    const overall = objectives.length ? objectives.reduce((sum, o) => sum + scoreOf(o), 0) / objectives.length : 0;
    return A.pageHead('bsc', `${esc(t('objectives'))} · ${esc(E.periodLabel(period))}`, `${A.can('create','bsc') ? `<button class="btn btn-primary btn-sm" data-action="add-bsc">${A.ico('plus', '', 15)} ${esc(t('addObjective'))}</button>` : ''}<button class="btn btn-ghost btn-sm" data-action="export-bsc">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button>`)
      + `<div class="grid g-4 mb-2"><div class="stat-card t-navy"><div class="stat-label">${esc(t('overall'))} ${esc(t('score'))}</div><div class="stat-value">${E.round(overall, 1)}%</div><div class="mt-1">${A.progress(overall, overall >= 95 ? 'ok' : overall >= 80 ? 'warn' : 'danger')}</div></div>${PERSPECTIVES.map(p => { const list = objectives.filter(o => o.perspective === p.key); const sc = list.length ? list.reduce((a, o) => a + scoreOf(o), 0) / list.length : 0; return `<div class="stat-card t-teal"><div class="stat-label">${esc(t(p.label))}</div><div class="stat-value">${E.round(sc, 1)}%</div><div class="text-xs muted">${list.length} ${esc(t('objectives'))}</div></div>`; }).join('')}</div>
      <div class="grid g-4">${PERSPECTIVES.map(p => {
        const list = objectives.filter(o => o.perspective === p.key);
        return `<div class="bsc-col"><div class="bsc-head ${p.cls}"><b>${esc(t(p.label))}</b><span>${list.length}</span></div>
          ${list.length ? list.map(o => {
            const score = scoreOf(o);
            return `<div class="bsc-card"><h4>${esc(L(o.objective))}</h4><div class="kpi-link">${o.kpiIds.map(id => `<span class="kpi-chip">${esc(A.kpiName(id))}</span>`).join('')}</div>
              ${A.progress(score, score >= 95 ? 'ok' : score >= 80 ? 'warn' : 'danger')}
              <div class="progress-label mt-1"><span>${esc(t('achievement'))}</span><b>${E.round(score, 1)}%</b></div>
              <div class="text-xs muted mt-1">${esc(t('owner'))}: ${esc(A.userName(o.owner))} ${A.statusPill(o.status || 'ontrack')}</div>
              ${o.corrective ? `<div class="text-xs mt-1 corrective-line">${A.ico('corner-down-right', '', 13)} ${esc(o.corrective)}</div>` : ''}
              <div class="bsc-foot"><span class="text-xs muted">${esc(t('target'))}: ${esc(o.target)}</span><span class="flex"><button class="btn btn-ghost btn-sm" data-action="edit-bsc" data-id="${o.id}">${esc(t('edit'))}</button><button class="btn btn-danger btn-sm" data-action="delete-bsc" data-id="${o.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button></span></div>
            </div>`;
          }).join('') : `<div class="empty" style="padding:1.5rem">${esc(t('noData'))}</div>`}
        </div>`;
      }).join('')}</div>`;
  };
  A.openBscModal = function (id) {
    const o = id ? S().bsc.find(x => x.id === id) : null;
    const kpis = S().kpis.filter(k => k.orgId === S().settings.orgId);
    A.modalForm({
      title: o ? t('edit') : t('addObjective'),
      body: `<div class="form-grid">
        ${A.selectField(t('perspective'), 'perspective', o ? o.perspective : 'financial', PERSPECTIVES.map(p => ({ value: p.key, label: t(p.label) })), true)}
        ${A.selectField(t('status'), 'status', o ? o.status : 'ontrack', [{ value: 'ontrack', label: t('ontrack') }, { value: 'atrisk', label: t('atrisk') }, { value: 'late', label: t('late') }, { value: 'achieved', label: t('achieved') }])}
        ${A.inputField(t('objective') + ' (EN)', 'objEn', o ? o.objective.en : '', 'text', true)}
        ${A.inputField(t('objective') + ' (AR)', 'objAr', o ? o.objective.ar : '', 'text', true)}
        ${A.inputField(t('target'), 'target', o ? o.target : 100, 'number')}
        ${A.selectField(t('owner'), 'owner', o ? o.owner : S().users[0].id, S().users.map(u => ({ value: u.id, label: L(u.name) })))}
        ${A.inputField(t('correctiveAction'), 'corrective', o ? o.corrective : '', 'text')}
        <div class="full form-section">${esc(t('linkedKpis'))}</div>
        <div class="full check-list">${kpis.map(k => `<label class="check-item"><input type="checkbox" name="kpiIds" value="${k.id}" ${o && o.kpiIds.includes(k.id) ? 'checked' : ''}> ${esc(L(k.name))}</label>`).join('')}</div>
      </div>`,
      onSubmit: fd => {
        const obj = { perspective: fd.get('perspective'), status: fd.get('status'), objective: { en: fd.get('objEn'), ar: fd.get('objAr') }, target: Number(fd.get('target')) || 0, owner: fd.get('owner'), corrective: fd.get('corrective'), kpiIds: fd.getAll('kpiIds') };
        if (!obj.kpiIds.length) { A.toast(t('selectKpi'), 'danger'); return false; }
        if (o) Object.assign(o, obj); else S().bsc.push({ ...obj, id: E.uid('bsc') });
        A.log(o ? 'update' : 'create', 'bsc', (o ? 'Updated ' : 'Created ') + obj.objective.en);
        A.afterChange(t('successSave'));
      }
    });
  };
  A.actions['add-bsc'] = () => A.openBscModal();
  A.actions['edit-bsc'] = el => A.openBscModal(el.dataset.id);
  A.actions['delete-bsc'] = el => A.confirm(t('confirmDelete'), () => { S().bsc = S().bsc.filter(x => x.id !== el.dataset.id); A.log('delete', 'bsc', 'Deleted objective'); A.afterChange(t('successDelete')); });
  A.actions['export-bsc'] = () => {
    const rows = S().bsc.map(o => [t(PERSPECTIVES.find(p => p.key === o.perspective).label), L(o.objective), o.kpiIds.map(A.kpiName).join(' | '), o.target, A.userName(o.owner), o.status, o.corrective]);
    E.exportCSV('bankvision_bsc', ['Perspective', 'Objective', 'Linked KPIs', 'Target', 'Owner', 'Status', 'Corrective'], rows);
    A.toast(t('exportCSV'));
  };

  /* ================= GOALS ================= */
  A.goalProgress = function (g) {
    const k = A.kpi(g.kpiId); if (!k) return { pct: 0, c: null, k: null };
    const c = E.computeKpi(k, { branchIds: g.branchId ? [g.branchId] : A.scopeIds(), period: S().settings.period });
    const pct = k.direction === 'down' ? (g.target / Math.max(c.value, .0001)) * 100 : (c.value / Math.max(g.target, .0001)) * 100;
    return { pct: E.clamp(pct, 0, 200), c, k };
  };
  A.views.goals = function () {
    const s = S(), ids = A.scopeIds();
    let goals = s.goals.filter(g => g.orgId === s.settings.orgId && (g.branchId ? ids.includes(g.branchId) : true));
    if (A.ui.goalFilter !== 'all') goals = goals.filter(g => g.status === A.ui.goalFilter);
    const counts = { inprogress: 0, late: 0, achieved: 0, atrisk: 0 };
    s.goals.forEach(g => { if (counts[g.status] !== undefined) counts[g.status]++; });
    return A.pageHead('goals', `${esc(t('goals'))} · ${esc(t('goals'))} ${s.goals.length}`, `${A.can('create','goals') ? `<button class="btn btn-primary btn-sm" data-action="add-goal">${A.ico('plus', '', 15)} ${esc(t('newGoal'))}</button>` : ''}<button class="btn btn-ghost btn-sm" data-action="export-goals">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button>`)
      + `<div class="grid g-4 mb-2"><div class="stat-card t-navy"><div class="stat-label">${esc(t('inprogress'))}</div><div class="stat-value">${counts.inprogress}</div></div><div class="stat-card t-danger"><div class="stat-label">${esc(t('late'))}</div><div class="stat-value">${counts.late}</div></div><div class="stat-card t-ok"><div class="stat-label">${esc(t('achieved'))}</div><div class="stat-value">${counts.achieved}</div></div><div class="stat-card t-gold"><div class="stat-label">${esc(t('atrisk'))}</div><div class="stat-value">${counts.atrisk}</div></div></div>
      <div class="filters-bar"><label class="field"><span>${esc(t('status'))}</span><select id="goalFilter">${['all','inprogress','late','achieved','atrisk'].map(v => `<option value="${v}" ${A.ui.goalFilter === v ? 'selected' : ''}>${v === 'all' ? t('all') : t(v)}</option>`).join('')}</select></label></div>
      <div class="grid g-2">${goals.length ? goals.map(g => {
        const { pct, c, k } = A.goalProgress(g);
        return `<div class="goal-card"><div class="flex-between"><h4>${esc(L(g.title))}</h4>${A.statusPill(g.status)}</div>
          <div class="goal-meta"><span>${esc(t('owner'))}: ${esc(A.userName(g.owner))}</span><span>${esc(t('duePeriod'))}: ${esc(E.periodLabel(g.period))}</span><span>${esc(g.branchId ? A.branchName(g.branchId) : t('all'))}</span>${k ? `<span>${esc(t('actual'))}: ${esc(fmt(c.value, k.unit))} / ${esc(fmt(g.target, k.unit))}</span>` : ''}</div>
          ${A.progress(pct, pct >= 95 ? 'ok' : pct >= 75 ? 'warn' : 'danger')}
          <div class="progress-label"><span>${esc(t('progress'))}</span><b>${E.round(pct, 1)}%</b></div>
          ${g.corrective && g.corrective.length ? `<div class="action-list mt-1">${g.corrective.map(a => `<div class="action-item"><span class="dot ok"></span><div>${esc(a.text)}<div class="text-xs muted">${esc(A.userName(a.by))} · ${esc(E.fmtDate(a.at))}</div></div></div>`).join('')}</div>` : ''}
          <div class="card-actions"><button class="btn btn-ghost btn-sm" data-action="goal-action" data-id="${g.id}">${A.ico('plus', '', 14)} ${esc(t('addAction'))}</button>${g.status !== 'achieved' ? `<button class="btn btn-teal btn-sm" data-action="mark-goal" data-id="${g.id}">${A.ico('check', '', 14)} ${esc(t('markAchieved'))}</button>` : ''}<button class="btn btn-ghost btn-sm" data-action="edit-goal" data-id="${g.id}">${esc(t('edit'))}</button><button class="btn btn-danger btn-sm" data-action="delete-goal" data-id="${g.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button></div>
        </div>`;
      }).join('') : `<div class="card"><div class="card-body">${A.empty()}</div></div>`}</div>`;
  };
  A.openGoalModal = function (id, defaults) {
    const g = id ? S().goals.find(x => x.id === id) : null; const d = defaults || {};
    const kpis = S().kpis.filter(k => k.orgId === S().settings.orgId);
    A.modalForm({
      title: g ? t('edit') + ' — ' + t('goals') : t('newGoal'), size: 'lg',
      body: `<div class="form-grid">
        ${A.inputField(t('goalTitle') + ' (EN)', 'titleEn', g ? g.title.en : d.titleEn || '', 'text', true)}
        ${A.inputField(t('goalTitle') + ' (AR)', 'titleAr', g ? g.title.ar : d.titleAr || '', 'text', true)}
        ${A.selectField(t('kpis'), 'kpiId', g ? g.kpiId : d.kpiId || (kpis[0] || {}).id, kpis.map(k => ({ value: k.id, label: L(k.name) })), true)}
        ${A.inputField(t('target'), 'target', g ? g.target : d.target ?? '', 'number', true)}
        ${A.inputField(t('duePeriod'), 'period', g ? g.period : d.period || S().settings.period, 'month', true)}
        ${A.selectField(t('branch'), 'branchId', g ? g.branchId || '' : d.branchId || '', [{ value: '', label: t('all') }, ...A.scopeBranches().map(b => ({ value: b.id, label: L(b.name) }))])}
        ${A.selectField(t('owner'), 'owner', g ? g.owner : S().users[0].id, S().users.map(u => ({ value: u.id, label: L(u.name) })))}
        ${A.selectField(t('status'), 'status', g ? g.status : 'inprogress', [{ value: 'inprogress', label: t('inprogress') }, { value: 'atrisk', label: t('atrisk') }, { value: 'late', label: t('late') }, { value: 'achieved', label: t('achieved') }])}
      </div>`,
      onSubmit: fd => {
        const obj = { title: { en: fd.get('titleEn'), ar: fd.get('titleAr') }, kpiId: fd.get('kpiId'), target: Number(fd.get('target')) || 0, period: fd.get('period'), branchId: fd.get('branchId') || null, owner: fd.get('owner'), status: fd.get('status'), orgId: S().settings.orgId };
        if (g) Object.assign(g, obj); else S().goals.unshift({ ...obj, id: E.uid('g'), corrective: [], createdAt: new Date().toISOString() });
        A.log(g ? 'update' : 'create', 'goal', (g ? 'Updated ' : 'Created ') + obj.title.en);
        A.afterChange(t('successSave'));
      }
    });
  };
  A.actions['add-goal'] = () => A.openGoalModal();
  A.actions['edit-goal'] = el => A.openGoalModal(el.dataset.id);
  A.actions['delete-goal'] = el => A.confirm(t('confirmDelete'), () => { S().goals = S().goals.filter(x => x.id !== el.dataset.id); A.log('delete', 'goal', 'Deleted goal'); A.afterChange(t('successDelete')); });
  A.actions['mark-goal'] = el => { const g = S().goals.find(x => x.id === el.dataset.id); if (!g) return; g.status = 'achieved'; A.log('update', 'goal', 'Marked achieved: ' + g.title.en); A.afterChange(t('achieved')); };
  A.actions['goal-action'] = el => {
    const g = S().goals.find(x => x.id === el.dataset.id); if (!g) return;
    A.modalForm({
      title: t('addAction'), body: A.textArea(t('correctiveNote'), 'note', '', true), submitText: t('add'),
      onSubmit: fd => { g.corrective = g.corrective || []; g.corrective.push({ text: fd.get('note'), by: E.currentUser().id, at: new Date().toISOString() }); A.log('update', 'goal', 'Corrective action added to ' + g.title.en); A.afterChange(t('successSave')); }
    });
  };
  A.actions['export-goals'] = () => {
    E.exportCSV('bankvision_goals', ['Title', 'KPI', 'Target', 'Period', 'Branch', 'Owner', 'Status', 'Progress %'], S().goals.map(g => { const p = A.goalProgress(g).pct; return [L(g.title), A.kpiName(g.kpiId), g.target, g.period, g.branchId ? A.branchName(g.branchId) : t('all'), A.userName(g.owner), g.status, E.round(p, 1)]; }));
    A.toast(t('exportCSV'));
  };

  /* ================= GAP ANALYSIS ================= */
  A.views.gaps = function () {
    const s = S(), period = s.settings.period, ids = A.scopeIds();
    const kpis = s.kpis.filter(k => k.active && k.orgId === s.settings.orgId);
    const rows = kpis.map(k => {
      const c = E.computeKpi(k, { branchIds: ids, period });
      const prev = E.computeKpi(k, { branchIds: ids, period: E.prevPeriod(period) });
      const gap = k.direction === 'down' ? Math.max(0, c.value - k.target) : Math.max(0, k.target - c.value);
      const prevGap = k.direction === 'down' ? Math.max(0, prev.value - k.target) : Math.max(0, k.target - prev.value);
      return { k, c, gap, gapPct: k.target ? gap / Math.abs(k.target) * 100 : 0, prevGap };
    }).sort((a, b) => b.gapPct - a.gapPct);
    const top = rows.filter(r => r.gapPct > 0.01).slice(0, 6);
    const matrix = `<div class="table-wrap"><table><thead><tr><th>${esc(t('kpis'))}</th>${ids.map(id => `<th>${esc(A.branchName(id))}</th>`).join('')}</tr></thead><tbody>${kpis.map(k => `<tr><td><b>${esc(L(k.name))}</b></td>${ids.map(id => { const c = E.computeKpi(k, { branchIds: [id], period }); return `<td><span class="pill ${c.achievement >= 100 ? 'ok' : c.achievement >= 85 ? 'warn' : 'danger'}">${E.round(c.achievement, 0)}%</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
    return A.pageHead('gaps', `${esc(t('gapOverview'))} · ${esc(E.periodLabel(period))}`, `<button class="btn btn-ghost btn-sm" data-action="export-gaps">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button>`)
      + `<div class="grid g-3 mb-2"><div class="span-2">${A.card(t('topGaps'), t('deviation'), top.length ? E.hBars(top.map(r => ({ name: L(r.k.name), value: r.gapPct, color: '#be123c' })), v => E.round(v, 1) + '%') : `<div class="notice ok"><span class="notice-ico">${A.ico('check-circle', '', 17)}</span><div>${esc(t('noData'))}</div></div>`)}</div>
      ${A.card(t('gapOverview'), '', `<div class="mini-stat mb-2"><b>${rows.filter(r => r.gapPct > 0.01).length}</b>${esc(t('kpis'))} ${esc(t('below'))} ${esc(t('target'))}</div><div class="mini-stat mb-2"><b>${E.round(rows.reduce((a, r) => a + r.gapPct, 0) / (rows.length || 1), 1)}%</b>${esc(t('gap'))} ${esc(t('average') || 'average')}</div><div class="notice info"><span class="notice-ico">${A.ico('info', '', 17)}</span><div>${esc(s.settings.lang === 'ar' ? 'تُقاس الفجوة مقابل القيمة المستهدفة للمؤشرات المعتمدة.' : 'Gap is measured against the target of approved KPI values.')}</div></div>`)}
      </div>
      <div class="card mb-2"><div class="card-head"><div><h3>${esc(t('gapTrend'))}</h3><p>${esc(t('currentVsPrevious'))}</p></div></div><div class="card-body flush"><div class="table-wrap"><table><thead><tr><th>${esc(t('kpis'))}</th><th>${esc(t('actual'))}</th><th>${esc(t('target'))}</th><th>${esc(t('gap'))}</th><th>${esc(t('gap'))} %</th><th>${esc(t('previous'))}</th><th>${esc(t('trend'))}</th><th>${esc(t('status'))}</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(L(r.k.name))}</b></td><td>${esc(fmt(r.c.value, r.k.unit))}</td><td>${esc(fmt(r.k.target, r.k.unit))}</td><td class="danger-text">${esc(fmt(r.gap, r.k.unit))}</td><td><b>${E.round(r.gapPct, 1)}%</b></td><td>${esc(fmt(r.prevGap, r.k.unit))}</td><td>${r.gap < r.prevGap ? `<span class="delta up">${A.ico('arrow-down-right', 'delta-ico', 12)}${E.round(r.prevGap ? (r.prevGap - r.gap) / r.prevGap * 100 : 0, 1)}%</span>` : `<span class="delta ${r.gap > r.prevGap ? 'down' : 'flat'}">${A.ico(r.gap > r.prevGap ? 'arrow-up-right' : 'minus', 'delta-ico', 12)}${E.round(r.prevGap ? (r.gap - r.prevGap) / r.prevGap * 100 : 0, 1)}%</span>`}</td><td>${A.statusPill(r.c.status === 'good' ? 'good' : r.c.status)}</td><td><button class="btn btn-ghost btn-sm" data-action="goal-from-gap" data-kpi="${r.k.id}">${esc(t('createGoal'))}</button></td></tr>`).join('')}</tbody></table></div></div></div>
      ${A.card(t('gapMatrix'), t('achievement') + ' %', matrix)}`;
  };
  A.actions['goal-from-gap'] = el => {
    const k = A.kpi(el.dataset.kpi); if (!k) return;
    A.openGoalModal(null, { titleEn: 'Close gap on ' + L(k.name), titleAr: 'إغلاق فجوة ' + L(k.name), kpiId: k.id, target: k.target, period: S().settings.period });
  };
  A.actions['export-gaps'] = () => {
    const s = S(), period = s.settings.period, ids = A.scopeIds();
    E.exportCSV('bankvision_gaps', ['KPI', 'Actual', 'Target', 'Gap', 'Gap %', 'Previous gap', 'Status'], s.kpis.filter(k => k.active).map(k => {
      const c = E.computeKpi(k, { branchIds: ids, period });
      const prev = E.computeKpi(k, { branchIds: ids, period: E.prevPeriod(period) });
      const gap = k.direction === 'down' ? Math.max(0, c.value - k.target) : Math.max(0, k.target - c.value);
      const pg = k.direction === 'down' ? Math.max(0, prev.value - k.target) : Math.max(0, k.target - prev.value);
      return [L(k.name), E.round(c.value, 2), k.target, E.round(gap, 2), E.round(k.target ? gap / Math.abs(k.target) * 100 : 0, 1), E.round(pg, 2), c.status];
    }));
    A.toast(t('exportCSV'));
  };

  /* ================= ALERTS ================= */
  A.views.alerts = function () {
    const s = S(), ids = A.scopeIds();
    const tabs = [{ value: 'list', label: t('alerts') }, { value: 'rules', label: t('alertRules') }];
    let list = s.alerts.filter(a => !a.branchId || ids.includes(a.branchId));
    if (A.ui.alertSeverity !== 'all') list = list.filter(a => a.severity === A.ui.alertSeverity);
    if (A.ui.alertStatus !== 'all') list = list.filter(a => a.status === A.ui.alertStatus);
    list = list.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const rules = s.alertRules.filter(r => true);
    return A.pageHead('alerts', `${list.length} ${esc(t('alerts'))} · ${s.alerts.filter(a => a.status === 'open').length} ${esc(t('open'))}`, `<button class="btn btn-primary btn-sm" data-action="add-alert-rule">${A.ico('plus', '', 15)} ${esc(t('createRule'))}</button><button class="btn btn-ghost btn-sm" data-action="export-alerts">${A.ico('download', '', 15)} ${esc(t('exportCSV'))}</button>`)
      + A.tabBar(tabs, A.ui.alertsTab, 'alertsTab')
      + (A.ui.alertsTab === 'list'
        ? `<div class="filters-bar"><label class="field"><span>${esc(t('status'))}</span><select id="alertStatusFilter">${['all','open','acknowledged','resolved'].map(v => `<option value="${v}" ${A.ui.alertStatus === v ? 'selected' : ''}>${v === 'all' ? t('all') : t(v)}</option>`).join('')}</select></label>
          <label class="field"><span>${esc(t('high'))} / ${esc(t('low'))}</span><select id="alertSeverityFilter">${['all','high','medium','low'].map(v => `<option value="${v}" ${A.ui.alertSeverity === v ? 'selected' : ''}>${v === 'all' ? t('all') : t(v)}</option>`).join('')}</select></label></div>
          <div class="card"><div class="card-body">${list.length ? list.map(a => `<div class="alert-row"><div class="alert-ico ${esc(a.severity)}">${A.ico(a.severity === 'high' ? 'alert-triangle' : a.severity === 'medium' ? 'alert-circle' : 'info', '', 17)}</div><div class="alert-body"><div class="flex-between"><b>${esc(L(a.title))}</b>${A.statusPill(a.status)}</div><p>${esc(L(a.message))}</p><div class="alert-meta"><span>${esc(a.branchId ? A.branchName(a.branchId) : t('all'))}</span><span>${esc(E.periodLabel(a.period))}</span><span>${esc(fmtDate(a.createdAt, true))}</span><span>${esc(t('recipients'))}: ${esc((a.recipients || []).map(A.userName).join(', ') || '—')}</span></div><div class="flex mt-1">${a.status === 'open' ? `<button class="btn btn-ghost btn-sm" data-action="ack-alert" data-id="${a.id}">${A.ico('check', '', 14)} ${esc(t('acknowledge'))}</button>` : ''}${a.status !== 'resolved' ? `<button class="btn btn-teal btn-sm" data-action="resolve-alert" data-id="${a.id}">${esc(t('resolve'))}</button>` : ''}<button class="btn btn-danger btn-sm" data-action="delete-alert" data-id="${a.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button></div></div></div>`).join('') : A.empty()}</div></div>`
        : `<div class="card"><div class="card-head"><div><h3>${esc(t('alertRules'))}</h3><p>${esc(t('createRule'))} — ${rules.length}</p></div></div><div class="card-body flush"><div class="table-wrap"><table><thead><tr><th>${esc(t('kpis'))}</th><th>${esc(t('condition'))}</th><th>${esc(t('threshold') || 'Threshold')}</th><th>${esc(t('recipients'))}</th><th>${esc(t('status'))}</th><th>${esc(t('actions'))}</th></tr></thead><tbody>${rules.length ? rules.map(r => `<tr><td><b>${esc(A.kpiName(r.kpiId))}</b></td><td>${esc(r.condition === 'below' ? t('below') : t('above'))}</td><td>${esc(fmt(r.threshold, (A.kpi(r.kpiId) || {}).unit))}</td><td>${esc(r.recipients.map(A.userName).join(', '))}</td><td>${A.pill(r.active ? t('active') : t('inactive'), r.active ? 'ok' : 'neutral')}</td><td class="td-actions"><button class="btn btn-ghost btn-sm" data-action="edit-alert-rule" data-id="${r.id}">${esc(t('edit'))}</button><button class="btn btn-danger btn-sm" data-action="delete-alert-rule" data-id="${r.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button></td></tr>`).join('') : `<tr><td colspan="6">${A.empty(t('noRules'))}</td></tr>`}</tbody></table></div></div></div>`);
  };
  A.openAlertRuleModal = function (id) {
    const r = id ? S().alertRules.find(x => x.id === id) : null;
    const kpis = S().kpis.filter(k => k.orgId === S().settings.orgId);
    A.modalForm({
      title: r ? t('edit') : t('createRule'),
      body: `<div class="form-grid">
        ${A.selectField(t('kpis'), 'kpiId', r ? r.kpiId : (kpis[0] || {}).id, kpis.map(k => ({ value: k.id, label: L(k.name) })), true)}
        ${A.selectField(t('condition'), 'condition', r ? r.condition : 'below', [{ value: 'below', label: t('below') }, { value: 'above', label: t('above') }])}
        ${A.inputField(t('threshold') || 'Threshold', 'threshold', r ? r.threshold : 0, 'number', true)}
        <div class="full form-section">${esc(t('recipients'))}</div>
        <div class="full check-list">${S().users.filter(u => u.active).map(u => `<label class="check-item"><input type="checkbox" name="recipients" value="${u.id}" ${r && r.recipients.includes(u.id) ? 'checked' : ''}> ${esc(L(u.name))} <span class="text-xs muted">(${esc(A.roleName(u.roleId))})</span></label>`).join('')}</div>
        <label class="check-item full"><input type="checkbox" name="active" value="1" ${!r || r.active ? 'checked' : ''}> ${esc(t('active'))}</label>
      </div>`,
      onSubmit: fd => {
        const recipients = fd.getAll('recipients');
        if (!recipients.length) { A.toast(t('required'), 'danger'); return false; }
        const obj = { kpiId: fd.get('kpiId'), condition: fd.get('condition'), threshold: Number(fd.get('threshold')), recipients, active: !!fd.get('active') };
        if (r) Object.assign(r, obj); else S().alertRules.push({ ...obj, id: E.uid('ar') });
        A.log(r ? 'update' : 'create', 'alert-rule', (r ? 'Updated ' : 'Created ') + obj.kpiId);
        A.afterChange(t('successSave'));
      }
    });
  };
  A.actions['add-alert-rule'] = () => A.openAlertRuleModal();
  A.actions['edit-alert-rule'] = el => A.openAlertRuleModal(el.dataset.id);
  A.actions['delete-alert-rule'] = el => A.confirm(t('confirmDelete'), () => { S().alertRules = S().alertRules.filter(x => x.id !== el.dataset.id); A.log('delete', 'alert-rule', 'Deleted rule'); A.afterChange(t('successDelete')); });
  A.actions['ack-alert'] = el => { const a = S().alerts.find(x => x.id === el.dataset.id); if (!a) return; a.status = 'acknowledged'; a.acknowledgedAt = new Date().toISOString(); A.log('update', 'alert', 'Acknowledged alert'); A.afterChange(t('successSave')); };
  A.actions['resolve-alert'] = el => { const a = S().alerts.find(x => x.id === el.dataset.id); if (!a) return; a.status = 'resolved'; a.resolvedAt = new Date().toISOString(); A.log('update', 'alert', 'Resolved alert'); A.afterChange(t('successSave')); };
  A.actions['delete-alert'] = el => A.confirm(t('confirmDelete'), () => { S().alerts = S().alerts.filter(x => x.id !== el.dataset.id); A.log('delete', 'alert', 'Deleted alert'); A.afterChange(t('successDelete')); });
  A.actions['export-alerts'] = () => {
    E.exportCSV('bankvision_alerts', ['Severity', 'Title', 'Message', 'Branch', 'Period', 'Status', 'Created'], S().alerts.map(a => [a.severity, L(a.title), L(a.message), a.branchId ? A.branchName(a.branchId) : t('all'), a.period, a.status, a.createdAt]));
    A.toast(t('exportCSV'));
  };

  /* ================= INSIGHTS ================= */
  const INSIGHT_KINDS = [
    { key: 'recommendation', label: 'recommendations', icon: 'check-circle' },
    { key: 'trend', label: 'trendAnalysis', icon: 'trending-up' },
    { key: 'anomaly', label: 'anomalyDetection', icon: 'alert-triangle' },
    { key: 'correlation', label: 'correlations', icon: 'compare' },
    { key: 'forecast', label: 'forecast', icon: 'clock' }
  ];
  A.views.insights = function () {
    if (!A.ui.insightsRun) { A.ui.insights = E.computeInsights(); A.ui.insightsRun = true; }
    const list = A.ui.insights || [];
    const grouped = INSIGHT_KINDS.map(k => ({ ...k, items: list.filter(i => i.kind === k.key) })).filter(g => g.items.length);
    return A.pageHead('insights', `${esc(t('trendAnalysis'))} · ${esc(E.periodLabel(S().settings.period))}`, `<button class="btn btn-primary btn-sm" data-action="run-insights">${A.ico('sparkles', '', 15)} ${esc(t('runAgain'))}</button><button class="btn btn-ghost btn-sm" data-action="export-insights">${A.ico('download', '', 15)} ${esc(t('exportInsights'))}</button>`)
      + `<div class="notice warn"><span class="notice-ico">${A.ico('alert-triangle', '', 17)}</span><div><b>${esc(t('intelligence'))}</b>${esc(t('insightIntro'))}</div></div>
      <div class="grid g-4 mb-2"><div class="stat-card t-teal"><div class="stat-label">${esc(t('recommendations'))}</div><div class="stat-value">${list.filter(i => i.kind === 'recommendation').length}</div></div><div class="stat-card t-gold"><div class="stat-label">${esc(t('trendAnalysis'))}</div><div class="stat-value">${list.filter(i => i.kind === 'trend').length}</div></div><div class="stat-card t-danger"><div class="stat-label">${esc(t('anomalyDetection'))}</div><div class="stat-value">${list.filter(i => i.kind === 'anomaly').length}</div></div><div class="stat-card t-navy"><div class="stat-label">${esc(t('forecast'))}</div><div class="stat-value">${list.filter(i => i.kind === 'forecast').length}</div></div></div>
      ${grouped.length ? grouped.map(g => `<div class="card mb-2"><div class="card-head"><div><h3>${esc(t(g.label))}</h3><p>${g.items.length} ${esc(t('insightsSummary'))}</p></div><span class="pill info">${esc(t(g.label))}</span></div><div class="card-body"><div class="grid g-2">${g.items.slice(0, 8).map(i => `<div class="insight-card"><div class="flex-between"><h4>${esc(i.title)}</h4><span class="confidence">${esc(t('confidence'))}: ${esc(t(i.confidence))}</span></div><p class="text-sm" style="margin:.3rem 0;color:#3d5463">${esc(i.body)}</p><div class="insight-basis"><b>${esc(t('basis'))}:</b> ${esc(i.basis)}<br><b>${esc(t('limits'))}:</b> ${esc(t('simDisclaimer'))}</div><div class="card-actions"><button class="btn btn-ghost btn-sm" data-action="goal-from-insight" data-kpi="${esc(i.kpiId || '')}">${esc(t('createGoalFromInsight'))}</button><button class="btn btn-ghost btn-sm" data-action="dismiss-insight" data-id="${esc(i.id)}">${esc(t('dismiss'))}</button></div></div>`).join('')}</div></div></div>`).join('') : `<div class="card"><div class="card-body">${A.empty()}</div></div>`}`;
  };
  A.actions['run-insights'] = () => { A.ui.insights = E.computeInsights(); A.ui.insightsRun = true; A.renderPage(); A.toast(t('diagnosticsDone')); };
  A.actions['dismiss-insight'] = el => { A.ui.insights = (A.ui.insights || []).filter(i => i.id !== el.dataset.id); A.renderPage(); };
  A.actions['goal-from-insight'] = el => {
    const k = A.kpi(el.dataset.kpi);
    A.openGoalModal(null, { titleEn: k ? 'Improve ' + L(k.name) : 'New improvement goal', titleAr: k ? 'تحسين ' + L(k.name) : 'هدف تحسين جديد', kpiId: k ? k.id : undefined, target: k ? k.target : 100, period: S().settings.period });
  };
  A.actions['export-insights'] = () => {
    E.exportCSV('bankvision_insights', ['Kind', 'Title', 'Body', 'Basis', 'Confidence'], (A.ui.insights || []).map(i => [i.kind, i.title, i.body, i.basis, i.confidence]));
    A.toast(t('exportCSV'));
  };

  /* ================= REPORTS ================= */
  A.reportConfigFromUI = function () {
    const s = S();
    const title = (document.getElementById('reportTitle') || {}).value || t('reports') + ' — ' + E.periodLabel(s.settings.period);
    const period = (document.getElementById('reportPeriod') || {}).value || s.settings.period;
    const branch = (document.getElementById('reportBranch') || {}).value || 'all';
    const sections = [...document.querySelectorAll('.report-section:checked')].map(x => x.value);
    const charts = !!(document.getElementById('reportCharts') || {}).checked;
    return { title, period, branch, sections: sections.length ? sections : ['summary'], charts, notes: '' };
  };
  A.buildReportHTML = function (cfg) {
    const s = S();
    const ids = cfg.branch === 'all' ? A.scopeIds() : [cfg.branch];
    const recs = A.periodRecords(cfg.period, ids);
    const agg = E.aggregate(recs);
    const prev = E.aggregate(A.periodRecords(E.prevPeriod(cfg.period), ids));
    const profit = agg.revenue - agg.costs;
    const margin = agg.revenue ? profit / agg.revenue * 100 : 0;
    const branchLabel = cfg.branch === 'all' ? t('allBranches') : A.branchName(cfg.branch);
    const out = [];
    out.push(`<div class="report-meta" style="color:#617382;font-size:12px;margin-bottom:14px">${esc(t('period'))}: ${esc(E.periodLabel(cfg.period))} · ${esc(t('branch'))}: ${esc(branchLabel)} · ${esc(fmtDate(new Date().toISOString(), true))}</div>`);
    if (cfg.sections.includes('summary')) {
      const ch = A.periodDelta(agg.revenue, prev.revenue);
      const trendText = ch > 1 ? (s.settings.lang === 'ar' ? 'تحسن' : 'improvement') : ch < -1 ? (s.settings.lang === 'ar' ? 'تراجع' : 'decline') : (s.settings.lang === 'ar' ? 'استقرار' : 'stability');
      out.push(`<h2>${esc(t('summarySection'))}</h2><div style="display:flex;gap:10px;flex-wrap:wrap;margin:10px 0">
        <div style="border:1px solid #dbe5eb;border-radius:8px;padding:10px;flex:1;min-width:130px"><div style="font-size:11px;color:#617382">${esc(t('revenue'))}</div><b style="font-size:18px">${esc(fmtC(agg.revenue))}</b></div>
        <div style="border:1px solid #dbe5eb;border-radius:8px;padding:10px;flex:1;min-width:130px"><div style="font-size:11px;color:#617382">${esc(t('costs'))}</div><b style="font-size:18px">${esc(fmtC(agg.costs))}</b></div>
        <div style="border:1px solid #dbe5eb;border-radius:8px;padding:10px;flex:1;min-width:130px"><div style="font-size:11px;color:#617382">${esc(t('profit'))}</div><b style="font-size:18px">${esc(fmtC(profit))}</b></div>
        <div style="border:1px solid #dbe5eb;border-radius:8px;padding:10px;flex:1;min-width:130px"><div style="font-size:11px;color:#617382">${esc(t('margin'))}</div><b style="font-size:18px">${esc(fmt(margin, '%'))}</b></div>
      </div><p style="line-height:1.6">${esc(s.settings.lang === 'ar' ? `يغطي التقرير ${ids.length} فرعاً و${recs.length} سجلاً معتمداً. سجلت الإيرادات ${trendText} بنسبة ${E.round(Math.abs(ch), 1)}% مقارنة بالفترة السابقة، مع هامش ربح ${E.round(margin, 1)}%.` : `The report covers ${ids.length} branch(es) and ${recs.length} approved record(s). Revenue shows a ${trendText} of ${E.round(Math.abs(ch), 1)}% versus the previous period, with a ${E.round(margin, 1)}% net margin.`)}</p>`);
    }
    const kpiTable = cat => {
      const rows = s.kpis.filter(k => k.category === cat && k.active).map(k => {
        const c = E.computeKpi(k, { branchIds: ids, period: cfg.period });
        return [L(k.name), fmt(c.value, k.unit), fmt(k.target, k.unit), E.round(c.achievement, 1) + '%', t(c.status === 'good' ? 'good' : c.status)];
      });
      return E.htmlTable([t('kpis'), t('actual'), t('target'), t('achievement'), t('status')], rows);
    };
    if (cfg.sections.includes('financial')) out.push(`<h2>${esc(t('financialSection'))}</h2>${kpiTable('financial')}`);
    if (cfg.sections.includes('operational')) out.push(`<h2>${esc(t('operationalSection'))}</h2>${kpiTable('operational')}`);
    if (cfg.sections.includes('branch')) {
      const rows = ids.map(id => {
        const d = E.aggregate(A.periodRecords(cfg.period, [id]));
        return [A.branchName(id), fmtC(d.revenue), fmtC(d.costs), fmtC(d.revenue - d.costs), fmtC(d.deposits), fmtC(d.loans), d.customers];
      });
      out.push(`<h2>${esc(t('branchSection'))}</h2>${E.htmlTable([t('branch'), t('revenue'), t('costs'), t('profit'), t('deposits'), t('loans'), t('customers')], rows)}`);
    }
    if (cfg.sections.includes('bsc')) {
      const rows = s.bsc.map(o => [t(PERSPECTIVES.find(p => p.key === o.perspective).label), L(o.objective), o.kpiIds.map(A.kpiName).join(', '), o.target, o.status, o.corrective || '—']);
      out.push(`<h2>${esc(t('bscSection'))}</h2>${E.htmlTable([t('perspective'), t('objective'), t('linkedKpis'), t('target'), t('status'), t('correctiveAction')], rows)}`);
    }
    if (cfg.sections.includes('gap')) {
      const rows = s.kpis.filter(k => k.active).map(k => {
        const c = E.computeKpi(k, { branchIds: ids, period: cfg.period });
        const gap = k.direction === 'down' ? Math.max(0, c.value - k.target) : Math.max(0, k.target - c.value);
        return [L(k.name), fmt(c.value, k.unit), fmt(k.target, k.unit), fmt(gap, k.unit), E.round(k.target ? gap / Math.abs(k.target) * 100 : 0, 1) + '%'];
      });
      out.push(`<h2>${esc(t('gapSection'))}</h2>${E.htmlTable([t('kpis'), t('actual'), t('target'), t('gap'), t('gap') + ' %'], rows)}`);
    }
    if (cfg.sections.includes('alert')) {
      const rows = s.alerts.filter(a => !a.branchId || ids.includes(a.branchId)).slice(0, 20).map(a => [a.severity, L(a.title), L(a.message), a.branchId ? A.branchName(a.branchId) : t('all'), a.status, fmtDate(a.createdAt)]);
      out.push(`<h2>${esc(t('alertSection'))}</h2>${E.htmlTable([t('high'), t('alerts'), t('definition'), t('branch'), t('status'), t('date')], rows)}`);
    }
    if (cfg.charts) {
      const grouped = E.groupRecords(s.records.filter(r => r.status === 'approved' && ids.includes(r.branchId) && r.period <= cfg.period).slice(-ids.length * 8), s.settings.granularity).slice(-8);
      out.push(`<h2>${esc(t('revenueCostTrend'))}</h2><div class="report-chart">${E.lineChart([{ name: t('revenue'), data: grouped.map(g => g.data.revenue), color: '#0d9488' }, { name: t('costs'), data: grouped.map(g => g.data.costs), color: '#b45309' }], grouped.map(g => E.periodLabel(g.period)), { fmt: v => fmtC(v) })}</div>`);
    }
    out.push(`<p style="color:#8a99a5;font-size:11px;margin-top:24px">${esc(t('simDisclaimer'))} · Bank Vision DZ</p>`);
    return out.join('');
  };
  A.generateReport = function (cfg) {
    const s = S();
    const report = { id: E.uid('rep'), title: cfg.title, config: cfg, createdBy: E.currentUser() ? E.currentUser().id : 'system', createdAt: new Date().toISOString() };
    s.reportHistory = s.reportHistory || [];
    s.reportHistory.unshift(report);
    A.log('create', 'report', 'Generated report: ' + cfg.title);
    E.save();
    return report;
  };
  A.views.reports = function () {
    const s = S();
    s.reportTemplates = s.reportTemplates || [];
    const templates = s.reportTemplates;
    const sectionDefs = [['summary', 'summarySection'], ['financial', 'financialSection'], ['operational', 'operationalSection'], ['branch', 'branchSection'], ['bsc', 'bscSection'], ['gap', 'gapSection'], ['alert', 'alertSection']];
    const selected = A.ui.reportSections || sectionDefs.map(x => x[0]);
    return A.pageHead('reports', `${esc(t('reportBuilder'))} · ${esc(t('reportHistory'))}`, `<button class="btn btn-primary btn-sm" data-action="preview-report">${A.ico('file-text', '', 15)} ${esc(t('preview'))}</button><button class="btn btn-teal btn-sm" data-action="generate-report">${A.ico('check', '', 15)} ${esc(t('generateSave'))}</button>`)
      + `<div class="grid g-3 mb-2"><div class="span-2 card"><div class="card-head"><div><h3>${esc(t('reportBuilder'))}</h3><p>${esc(t('sections'))}</p></div><span class="pill teal">${esc(E.periodLabel(s.settings.period))}</span></div><div class="card-body" id="reportBuilder">
        <div class="form-grid">
          <label class="field full"><span>${esc(t('reportTitle'))}</span><input id="reportTitle" value="${esc(A.ui.reportTitle || t('reports') + ' — ' + E.periodLabel(s.settings.period))}"></label>
          <label class="field"><span>${esc(t('reportPeriod'))}</span><select id="reportPeriod">${E.allPeriods().map(p => `<option value="${p}" ${p === s.settings.period ? 'selected' : ''}>${esc(E.periodLabel(p))}</option>`).join('')}<option value="all">${esc(t('all'))}</option></select></label>
          <label class="field"><span>${esc(t('reportBranch'))}</span><select id="reportBranch"><option value="all">${esc(t('allBranches'))}</option>${A.scopeBranches().map(b => `<option value="${b.id}">${esc(L(b.name))}</option>`).join('')}</select></label>
          <label class="field full"><span>${esc(t('templates'))}</span><select id="reportTemplate"><option value="">${esc(t('noTemplate'))}</option>${templates.map(x => `<option value="${x.id}" ${A.ui.reportTemplate === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
          <div class="full"><div class="form-section">${esc(t('sections'))}</div><div class="check-list">${sectionDefs.map(([v, label]) => `<label class="check-item"><input class="report-section" type="checkbox" value="${v}" ${selected.includes(v) ? 'checked' : ''}> ${esc(t(label))}</label>`).join('')}</div></div>
          <label class="check-item full"><input type="checkbox" id="reportCharts" checked> ${esc(t('includeCharts'))}</label>
        </div>
      </div><div class="card-foot flex"><button class="btn btn-ghost btn-sm" data-action="save-template">${A.ico('save', '', 14)} ${esc(t('saveTemplate'))}</button><button class="btn btn-ghost btn-sm" data-action="export-report-pdf">${A.ico('download', '', 14)} PDF</button><button class="btn btn-ghost btn-sm" data-action="export-report-excel">${A.ico('download', '', 14)} Excel</button></div></div>
      <div class="card"><div class="card-head"><div><h3>${esc(t('templates'))}</h3><p>${templates.length} ${esc(t('templates'))}</p></div></div><div class="card-body">${templates.length ? templates.map(x => `<div class="action-item"><div><b>${esc(x.name)}</b><div class="text-xs muted">${esc(fmtDate(x.createdAt))} · ${esc(x.config.sections.length)} ${esc(t('sections'))}</div></div><button class="btn btn-danger btn-sm push" data-action="delete-template" data-id="${x.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button><button class="btn btn-ghost btn-sm" data-action="use-template" data-id="${x.id}">${esc(t('view'))}</button></div>`).join('') : A.empty()}</div></div>
      </div>
      <div class="card"><div class="card-head"><div><h3>${esc(t('reportHistory'))}</h3><p>${(s.reportHistory || []).length} ${esc(t('reports'))}</p></div></div><div class="card-body flush"><div class="table-wrap"><table><thead><tr><th>${esc(t('reportTitle'))}</th><th>${esc(t('reportPeriod'))}</th><th>${esc(t('reportBranch'))}</th><th>${esc(t('createdBy'))}</th><th>${esc(t('createdAt'))}</th><th>${esc(t('actions'))}</th></tr></thead><tbody>${(s.reportHistory || []).length ? s.reportHistory.map(r => `<tr><td><b>${esc(r.title)}</b></td><td>${esc(E.periodLabel(r.config.period))}</td><td>${esc(r.config.branch === 'all' ? t('allBranches') : A.branchName(r.config.branch))}</td><td>${esc(A.userName(r.createdBy))}</td><td class="nowrap">${esc(fmtDate(r.createdAt, true))}</td><td class="td-actions"><button class="btn btn-ghost btn-sm" data-action="open-report" data-id="${r.id}">${esc(t('openReport'))}</button><button class="btn btn-ghost btn-sm" data-action="report-pdf" data-id="${r.id}">PDF</button><button class="btn btn-danger btn-sm" data-action="delete-report" data-id="${r.id}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${A.ico('trash', '', 14)}</button></td></tr>`).join('') : `<tr><td colspan="6">${A.empty()}</td></tr>`}</tbody></table></div></div></div>`;
  };
  A.actions['preview-report'] = () => {
    const cfg = A.reportConfigFromUI();
    A.showModal({ title: t('preview') + ' — ' + cfg.title, size: 'lg', body: `<div class="report-preview">${A.buildReportHTML(cfg)}</div>`, footer: `<button class="btn btn-ghost" data-action="close-modal">${esc(t('close'))}</button><button class="btn btn-primary" data-action="generate-report">${esc(t('generateSave'))}</button>` });
  };
  A.actions['generate-report'] = () => {
    const cfg = A.reportConfigFromUI();
    if (!cfg.sections.length) { A.toast(t('required'), 'danger'); return; }
    A.generateReport(cfg);
    A.ui.reportSections = cfg.sections;
    A.ui.reportTitle = cfg.title;
    A.closeModal();
    A.afterChange(t('generated'));
    A.ui.page = 'reports'; A.renderPage();
  };
  A.actions['save-template'] = () => {
    const cfg = A.reportConfigFromUI();
    A.modalForm({
      title: t('saveTemplate'), body: A.inputField(t('templateName'), 'name', cfg.title, 'text', true), submitText: t('save'),
      onSubmit: fd => {
        S().reportTemplates = S().reportTemplates || [];
        S().reportTemplates.unshift({ id: E.uid('tpl'), name: fd.get('name'), config: cfg, createdAt: new Date().toISOString() });
        A.log('create', 'report-template', 'Saved template ' + fd.get('name'));
        A.afterChange(t('successSave'));
      }
    });
  };
  A.actions['use-template'] = el => {
    const tpl = (S().reportTemplates || []).find(x => x.id === el.dataset.id); if (!tpl) return;
    A.ui.reportSections = tpl.config.sections; A.ui.reportTitle = tpl.config.title; A.ui.reportTemplate = tpl.id;
    A.renderPage();
    A.toast(t('successSave'));
  };
  A.actions['delete-template'] = el => A.confirm(t('confirmDelete'), () => { S().reportTemplates = (S().reportTemplates || []).filter(x => x.id !== el.dataset.id); A.log('delete', 'report-template', 'Deleted template'); A.afterChange(t('successDelete')); });
  A.actions['export-report-pdf'] = () => { const cfg = A.reportConfigFromUI(); E.exportPDF(cfg.title, A.buildReportHTML(cfg)); };
  A.actions['export-report-excel'] = () => {
    const cfg = A.reportConfigFromUI();
    const ids = cfg.branch === 'all' ? A.scopeIds() : [cfg.branch];
    const rows = S().kpis.filter(k => k.active).map(k => {
      const c = E.computeKpi(k, { branchIds: ids, period: cfg.period });
      return [cfg.title, t(k.category), L(k.name), E.round(c.value, 2), k.target, E.round(c.achievement, 1), c.status];
    });
    E.exportExcel('bankvision_report', ['Report', 'Category', 'KPI', 'Actual', 'Target', 'Achievement %', 'Status'], rows);
    A.toast(t('exportExcel'));
  };
  A.actions['open-report'] = el => {
    const r = (S().reportHistory || []).find(x => x.id === el.dataset.id); if (!r) return;
    A.showModal({ title: r.title, size: 'lg', body: `<div class="report-preview">${A.buildReportHTML(r.config)}</div>`, footer: `<button class="btn btn-ghost" data-action="close-modal">${esc(t('close'))}</button><button class="btn btn-primary" id="printSavedReport">${esc(t('exportPdf'))}</button>` });
    document.getElementById('printSavedReport').addEventListener('click', () => E.exportPDF(r.title, A.buildReportHTML(r.config)));
  };
  A.actions['report-pdf'] = el => { const r = (S().reportHistory || []).find(x => x.id === el.dataset.id); if (r) E.exportPDF(r.title, A.buildReportHTML(r.config)); };
  A.actions['delete-report'] = el => A.confirm(t('confirmDelete'), () => { S().reportHistory = (S().reportHistory || []).filter(x => x.id !== el.dataset.id); A.log('delete', 'report', 'Deleted report'); A.afterChange(t('successDelete')); });

  /* ================= change filters ================= */
  document.addEventListener('change', e => {
    const id = e.target.id;
    if (id === 'benchKpiSelect') { A.ui.benchKpi = e.target.value; A.renderPage(); }
    if (id === 'goalFilter') { A.ui.goalFilter = e.target.value; A.renderPage(); }
    if (id === 'alertStatusFilter') { A.ui.alertStatus = e.target.value; A.renderPage(); }
    if (id === 'alertSeverityFilter') { A.ui.alertSeverity = e.target.value; A.renderPage(); }
    if (id === 'reportTemplate') {
      const tpl = (E.state.reportTemplates || []).find(x => x.id === e.target.value);
      A.ui.reportTemplate = e.target.value;
      if (tpl) {
        A.ui.reportSections = tpl.config.sections; A.ui.reportTitle = tpl.config.title;
        A.renderPage();
      }
    }
  });
})();
