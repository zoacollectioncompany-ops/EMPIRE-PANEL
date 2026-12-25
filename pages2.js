'use strict';
/* EMPIRE PANEL */

const menuLabel = (k) => { const m = S.cfg.menu.find((x) => x.key === k); return m ? m.label : k; };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const bucketLabel = (k, view) => (view === 'week' ? fmtDay(k) : MONTHS[+k.slice(5, 7) - 1] + ' ' + k.slice(2, 4));
function monthsAgo(n) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function groupSum(rows, keyFn) { const m = new Map(); rows.forEach((r) => { const k = keyFn(r); m.set(k, (m.get(k) || 0) + num(r.amount)); }); return m; }

function RangeBar({ from, to, setFrom, setTo, children }) {
  const preset = (n) => { setFrom(n == null ? '' : monthsAgo(n)); setTo(n == null ? '' : today()); };
  return html`<div class="tb">
    <label class="inl">From<input type="date" value=${from} onInput=${(e) => setFrom(e.target.value)} /></label>
    <label class="inl">To<input type="date" value=${to} onInput=${(e) => setTo(e.target.value)} /></label>
    <div class="seg"><button onClick=${() => preset(0)}>This month</button><button onClick=${() => preset(2)}>3 mo</button><button onClick=${() => preset(5)}>6 mo</button><button onClick=${() => preset(11)}>12 mo</button><button onClick=${() => preset(null)}>All</button></div>
    <span class="grow"></span>${children}</div>`;
}
const inRange = (d, from, to) => (!from || (d && d >= from)) && (!to || (d && d <= to));

function FinancePage() {
  const [view, setView] = useState('month'), [from, setFrom] = useState(monthsAgo(5)), [to, setTo] = useState(today()), [model, setModel] = useState(''), [tab, setTab] = useState('incomes');
  const pick = (rows) => rows.filter((r) => inRange(r.date, from, to) && (!model || (model === '__none' ? !r.model_id : r.model_id === model)));
  const inc = pick(S.data.incomes), exp = pick(S.data.expenses), ti = sum(inc), te = sum(exp);
  const kf = view === 'week' ? (r) => weekKey(r.date) : (r) => monthKey(r.date);
  const gi = groupSum(inc, kf), ge = groupSum(exp, kf);
  const keys = [...new Set([...gi.keys(), ...ge.keys()])].sort();
  const byModel = [...groupSum(inc, (r) => r.model_id).entries()].sort((a, b) => b[1] - a[1]);
  const bySource = [...groupSum(inc, (r) => r.source || 'Unspecified').entries()].sort((a, b) => b[1] - a[1]);
  const sources = bySource.map((x) => x[0]);
  const cross = byModel.map(([mid, total]) => ({ mid, total, cells: sources.map((s) => sum(inc.filter((r) => r.model_id === mid && (r.source || 'Unspecified') === s))) }));
  const gold = S.cfg.colors.gold;
  const csvCross = () => downloadCSV('income-by-model-source', ['Model', ...sources, 'Total'], cross.map((c) => [modelName(c.mid), ...c.cells, c.total]));
  return html`<div class="page">
    <${PageHead} title=${menuLabel('finance')} sub="Income and expenses broken down by model and source">
      <div class="seg"><button class=${view === 'week' ? 'on' : ''} onClick=${() => setView('week')}>Weekly</button><button class=${view === 'month' ? 'on' : ''} onClick=${() => setView('month')}>Monthly</button></div>
    <//>
    <${RangeBar} from=${from} to=${to} setFrom=${setFrom} setTo=${setTo}>
      <select value=${model} onChange=${(e) => setModel(e.target.value)}><option value="">Model: all</option>${S.data.models.map((m) => html`<option value=${m.id}>${m.name}</option>`)}<option value="__none">General expenses</option></select>
    <//>
    <div class="stats"><${Stat} label="Total income" n=${ti} money hint=${inc.length + ' records'} /><${Stat} label="Total expenses" n=${te} money hint=${exp.length + ' records'} />
      <${Stat} label="Net profit" n=${ti - te} money tone=${ti - te < 0 ? 'neg' : 'gold'} hint=${ti ? 'Margin ' + fmtNum(((ti - te) / ti) * 100) + '%' : ''} /></div>
    <div class="grid2 wide-left">
      <section class="card"><h3>Income and expenses (${view === 'week' ? 'weekly' : 'monthly'})</h3>
        ${keys.length === 0 ? html`<${Empty} text="No records in the selected range." />` : html`<${ChartBox} type="line" data=${{ labels: keys.map((k) => bucketLabel(k, view)), datasets: [
          { label: 'Income', data: keys.map((k) => gi.get(k) || 0), borderColor: gold, backgroundColor: gold, tension: 0.3, borderWidth: 2 },
          { label: 'Expense', data: keys.map((k) => ge.get(k) || 0), borderColor: '#8d8676', backgroundColor: '#8d8676', tension: 0.3, borderWidth: 2, borderDash: [5, 4] }] }} />`}</section>
      <section class="card"><h3>Income by model</h3>
        ${byModel.length === 0 ? html`<${Empty} text="No income records." />` : html`<${ChartBox} type="doughnut" data=${{ labels: byModel.map(([id]) => modelName(id)), datasets: [{ data: byModel.map((x) => x[1]), backgroundColor: PALETTE, borderColor: S.cfg.colors.panel, borderWidth: 2 }] }} />`}</section>
    </div>
    <section class="card"><div class="tb"><h3>Which income came from which model and source</h3><span class="grow"></span><button class="btn ghost sm" onClick=${csvCross}>CSV</button></div>
      ${cross.length === 0 ? html`<${Empty} text="No income records." />` : html`<div class="tw"><table class="plain"><thead><tr><th>Model</th>${sources.map((s) => html`<th class="r">${s}</th>`)}<th class="r">Total</th></tr></thead>
        <tbody>${cross.map((c) => html`<tr><td data-l="Model"><a href=${'#/model/' + c.mid}>${modelName(c.mid)}</a></td>${c.cells.map((v, i) => html`<td class="r" data-l=${sources[i]}>${v ? fmtMoney(v) : '—'}</td>`)}<td class="r" data-l="Total"><strong>${fmtMoney(c.total)}</strong></td></tr>`)}</tbody>
        <tfoot><tr><td>Total</td>${bySource.map((s) => html`<td class="r">${fmtMoney(s[1])}</td>`)}<td class="r">${fmtMoney(ti)}</td></tr></tfoot></table></div>`}</section>
    <${Tabs} tabs=${[['incomes', 'Income'], ['expenses', 'Expenses']]} value=${tab} onChange=${setTab} />
    ${tab === 'incomes' ? html`<${DataTable} key="i" entKey="incomes" rows=${inc} csvName="income" />` : html`<${DataTable} key="e" entKey="expenses" rows=${exp} csvName="expenses" />`}
  </div>`;
}

function ModelCostsPage() {
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  const inc = S.data.incomes.filter((r) => inRange(r.date, from, to)), exp = S.data.expenses.filter((r) => inRange(r.date, from, to));
  const cats = [...new Set([...S.cfg.lists.expense_categories, ...exp.map((r) => r.category).filter(Boolean)])];
  const ids = S.data.models.map((m) => m.id).concat(exp.some((r) => !r.model_id) ? [null] : []);
  const rows = ids.map((id) => {
    const e = exp.filter((r) => (r.model_id || null) === id), i = sum(inc.filter((r) => r.model_id === id)), te = sum(e);
    return { id, name: modelName(id), inc: i, cats: cats.map((c) => sum(e.filter((r) => r.category === c))), exp: te, net: i - te };
  }).sort((a, b) => b.net - a.net);
  const tot = { inc: sum(rows, 'inc'), exp: sum(rows, 'exp') };
  const csv = () => downloadCSV('model-comparison', ['Model', 'Total income', ...cats, 'Total expenses', 'Net profit', 'Margin %'], rows.map((r) => [r.name, r.inc, ...r.cats, r.exp, r.net, r.inc ? Math.round((r.net / r.inc) * 1000) / 10 : '']));
  const gold = S.cfg.colors.gold;
  return html`<div class="page">
    <${PageHead} title=${menuLabel('modelcosts')} sub="Income, expenses and net profit compared per model" />
    <${RangeBar} from=${from} to=${to} setFrom=${setFrom} setTo=${setTo}><button class="btn ghost sm" onClick=${csv}>CSV</button><//>
    <div class="stats"><${Stat} label="Total income" n=${tot.inc} money /><${Stat} label="Total expenses" n=${tot.exp} money /><${Stat} label="Net profit" n=${tot.inc - tot.exp} money tone=${tot.inc - tot.exp < 0 ? 'neg' : 'gold'} /></div>
    <section class="card"><h3>Model comparison</h3>
      ${rows.length === 0 ? html`<${Empty} text="No models yet." />` : html`<div class="tw"><table class="plain"><thead><tr><th>Model</th><th class="r">Income</th>${cats.map((c) => html`<th class="r">${c}</th>`)}<th class="r">Total expenses</th><th class="r">Net profit</th><th class="r">Margin</th></tr></thead>
        <tbody>${rows.map((r) => html`<tr><td data-l="Model">${r.id ? html`<a href=${`#/model/${r.id}/expenses`}>${r.name}</a>` : r.name}</td><td class="r" data-l="Income">${fmtMoney(r.inc)}</td>
          ${r.cats.map((v, i) => html`<td class="r" data-l=${cats[i]}>${v ? fmtMoney(v) : '—'}</td>`)}<td class="r" data-l="Total expenses">${fmtMoney(r.exp)}</td>
          <td class=${'r ' + (r.net < 0 ? 'neg' : 'pos')} data-l="Net profit"><strong>${fmtMoney(r.net)}</strong></td><td class="r" data-l="Margin">${r.inc ? fmtNum((r.net / r.inc) * 100) + '%' : '—'}</td></tr>`)}</tbody>
        <tfoot><tr><td>Total</td><td class="r">${fmtMoney(tot.inc)}</td>${cats.map((c, i) => html`<td class="r">${fmtMoney(rows.reduce((a, r) => a + r.cats[i], 0))}</td>`)}<td class="r">${fmtMoney(tot.exp)}</td><td class="r">${fmtMoney(tot.inc - tot.exp)}</td><td></td></tr></tfoot></table></div>`}</section>
    ${rows.length > 0 && html`<section class="card"><h3>Income, expenses and net profit</h3><${ChartBox} type="bar" data=${{ labels: rows.map((r) => r.name), datasets: [
      { label: 'Income', data: rows.map((r) => r.inc), backgroundColor: gold }, { label: 'Expense', data: rows.map((r) => r.exp), backgroundColor: '#6e6658' }, { label: 'Net profit', data: rows.map((r) => r.net), backgroundColor: '#f0dfae' }] }} /></section>`}
    <${DataTable} entKey="expenses" rows=${exp} title="Expense records" csvName="model-expenses" />
  </div>`;
}

function ProofPage() {
  const [q, setQ] = useState(''), [type, setType] = useState(''), [edit, setEdit] = useState(null);
  const ref = useRef(null), ok = secLv('proof') >= 2, ql = q.trim().toLocaleLowerCase('tr');
  const all = S.data.proofs.slice().sort((a, b) => num(a.sort_order) - num(b.sort_order));
  const list = all.filter((p) => (!type || p.type === type) && (!ql || [p.title, p.metric, p.person, p.description].join(' ').toLocaleLowerCase('tr').includes(ql)));
  const dragOK = ok && !ql && !type && list.length > 1;
  useSortable(ref, (o, n) => moveRec('proofs', list, o, n), dragOK, { handle: '.drag' });
  const cur = edit && edit !== 'new' ? all.find((p) => p.id === edit) : null;
  const csv = () => downloadCSV('social-proof', ['Type', 'Title', 'Figure', 'Person', 'Description'], list.map((p) => [p.type, p.title, p.metric, p.person, p.description]));
  return html`<div class="page">
    <${PageHead} title=${menuLabel('proof')} sub="Success stories, screenshots, numbers and testimonials"><button class="btn ghost sm" onClick=${csv}>CSV</button>${ok && html`<button class="btn" onClick=${() => setEdit('new')}>+ Add proof</button>`}<//>
    <div class="tb"><input class="search" type="search" placeholder="Search…" value=${q} onInput=${(e) => setQ(e.target.value)} />
      <select value=${type} onChange=${(e) => setType(e.target.value)}><option value="">Type: all</option>${S.cfg.lists.proof_types.map((t) => html`<option>${t}</option>`)}</select></div>
    ${list.length === 0 && html`<${Empty} text=${all.length ? 'No records match the filters.' : 'No social proof added yet.'} />`}
    <div class="pgrid" ref=${ref}>${list.map((p) => html`<article class="pcard" key=${p.id} onClick=${(e) => { if (!e.target.closest('.drag')) setEdit(p.id); }}>
      ${dragOK && html`<span class="drag">⋮⋮</span>`}
      ${p.image_path && html`<${Img} path=${p.image_path} cls="pimg" />`}
      <div class="pc-b">${p.type && html`<${Badge} text=${p.type} tone="gold" />`}${p.metric && html`<div class="metric">${p.metric}</div>`}<h3>${p.title}</h3>
        ${p.description && html`<p>${p.description}</p>`}${p.person && html`<cite>— ${p.person}</cite>`}</div>
    </article>`)}</div>
    ${edit === 'new' && html`<${RecordForm} entKey="proofs" onClose=${() => setEdit(null)} />`}
    ${cur && html`<${RecordForm} key=${cur.id} entKey="proofs" row=${cur} onClose=${() => setEdit(null)} />`}
  </div>`;
}

function accWarnings(a) {
  const w = [];
  if (statusTone(a.status) !== 'ok') w.push([a.status || 'No status', statusTone(a.status) || 'warn']);
  if (a.prev_followers && a.followers < a.prev_followers * 0.95) w.push(['Follower drop', 'bad']);
  const upd = a.followers_updated_at || a.created_at;
  if (upd && Date.now() - new Date(upd) > 14 * 864e5) w.push(['Needs update', 'warn']);
  return w;
}
function SocialPage() {
  const [q, setQ] = useState(''), [flt, setFlt] = useState({ model: '', platform: '', status: '' }), [onlyW, setOnlyW] = useState(false), [edit, setEdit] = useState(null), [type, setType] = useState('');
  const ql = q.trim().toLocaleLowerCase('tr'), ok = secLv('social') >= 2, showType = !type, showModel = !type || type === 'model';
  const all = S.data.social.slice().sort((a, b) => ACCT.indexOf(acctOf(a)) - ACCT.indexOf(acctOf(b)) || acctOwner(a).localeCompare(acctOwner(b), 'tr') || num(a.sort_order) - num(b.sort_order));
  const list = all.filter((a) => (!type || acctOf(a) === type) && (!showModel || !flt.model || a.model_id === flt.model) && (!flt.platform || a.platform === flt.platform) && (!flt.status || a.status === flt.status) && (!onlyW || accWarnings(a).length) && (!ql || [acctOwner(a), acctLabel(acctOf(a)), a.platform, a.username, a.notes].join(' ').toLocaleLowerCase('tr').includes(ql)));
  const delta = (a) => (a.prev_followers == null ? null : a.followers - a.prev_followers);
  const cur = edit && edit !== 'new' ? all.find((a) => a.id === edit) : null;
  const csv = () => downloadCSV('social-media-status', ['Account type', 'Model', 'Platform', 'Username', 'Followers', 'Previous', 'Change', 'Status', 'Alerts', 'Notes'], list.map((a) => [acctLabel(acctOf(a)), acctOf(a) === 'model' ? modelName(a.model_id) : '', a.platform, a.username, a.followers, a.prev_followers, delta(a), a.status, accWarnings(a).map((w) => w[0]).join(', '), a.notes]));
  const up = (k) => (e) => setFlt({ ...flt, [k]: e.target.value });
  return html`<div class="page">
    <${PageHead} title=${menuLabel('social')} sub=${`${all.length} accounts · ${all.filter((a) => accWarnings(a).length).length} with alerts`}><button class="btn ghost sm" onClick=${csv}>CSV</button>${ok && html`<button class="btn" onClick=${() => setEdit('new')}>+ Add account</button>`}<//>
    <${Tabs} value=${type} onChange=${setType} tabs=${[['', `All (${all.length})`]].concat(ACCT.map((k) => [k, `${acctLabel(k)} accounts (${all.filter((a) => acctOf(a) === k).length})`]))} />
    <div class="tb"><input class="search" type="search" placeholder="Search…" value=${q} onInput=${(e) => setQ(e.target.value)} />
      ${showModel && html`<select value=${flt.model} onChange=${up('model')}><option value="">Model: all</option>${S.data.models.map((m) => html`<option value=${m.id}>${m.name}</option>`)}</select>`}
      <select value=${flt.platform} onChange=${up('platform')}><option value="">Platform: all</option>${S.cfg.lists.platforms.map((p) => html`<option>${p}</option>`)}</select>
      <select value=${flt.status} onChange=${up('status')}><option value="">Status: all</option>${S.cfg.lists.account_statuses.map((p) => html`<option>${p}</option>`)}</select>
      <label class="chk"><input type="checkbox" checked=${onlyW} onChange=${(e) => setOnlyW(e.target.checked)} /><span>Alerts only</span></label></div>
    ${list.length === 0 ? html`<${Empty} text=${all.some((a) => !type || acctOf(a) === type) ? 'No accounts match the filters.' : 'No accounts added yet.'} />` : html`<div class="tw"><table><thead><tr>${showType && html`<th>Type</th>`}${showModel && html`<th>Model</th>`}<th>Platform</th><th>Username</th><th class="r">Followers</th><th class="r">Change</th><th>Status</th><th>Alerts</th></tr></thead>
      <tbody>${list.map((a) => { const d = delta(a); return html`<tr key=${a.id} onClick=${() => setEdit(a.id)}>
        ${showType && html`<td data-l="Type"><${Badge} text=${acctLabel(acctOf(a))} tone=${acctOf(a) === 'model' ? '' : 'gold'} /></td>`}${showModel && html`<td data-l="Model">${acctOf(a) === 'model' ? modelName(a.model_id) : '—'}</td>`}<td data-l="Platform">${a.platform || '—'}</td><td data-l="Username">${a.username}</td>
        <td class="r" data-l="Followers">${fmtNum(a.followers)}</td>
        <td class=${'r ' + (d > 0 ? 'pos' : d < 0 ? 'neg' : '')} data-l="Change">${d == null ? '—' : (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '') + fmtNum(Math.abs(d)) + (a.prev_followers ? ` (${fmtNum((Math.abs(d) / a.prev_followers) * 100)}%)` : '')}</td>
        <td data-l="Status"><${Badge} text=${a.status || '—'} tone=${statusTone(a.status)} /></td>
        <td data-l="Alerts"><div class="row wrap">${accWarnings(a).map(([t, tone]) => html`<${Badge} text=${'⚠ ' + t} tone=${tone} />`)}</div></td></tr>`; })}</tbody></table></div>`}
    ${edit === 'new' && html`<${RecordForm} entKey="social" preset=${type ? { account_type: type, ...(type === 'model' ? {} : { model_id: null }) } : null} onClose=${() => setEdit(null)} />`}
    ${cur && html`<${RecordForm} key=${cur.id} entKey="social" row=${cur} onClose=${() => setEdit(null)} extra=${(row, pos) => (pos === 'bottom' ? html`<${FollowerHistory} acc=${row} />` : null)} />`}
  </div>`;
}
function FollowerHistory({ acc }) {
  const [logs, setLogs] = useState(null);
  useEffect(() => { API.where('emp_follower_logs', 'account_id', acc.id, 'at').then(setLogs).catch(() => setLogs([])); }, [acc.id, acc.followers]);
  if (!logs || logs.length < 2) return html`<p class="note">Each time you update the follower count the change is recorded automatically; the history chart appears after the second update.</p>`;
  return html`<div><h4>Follower history</h4><${ChartBox} type="line" height=${180} options=${{ plugins: { legend: { display: false } } }} data=${{ labels: logs.map((l) => fmtDay(l.at)), datasets: [{ data: logs.map((l) => l.followers), borderColor: S.cfg.colors.gold, tension: 0.3, borderWidth: 2 }] }} /></div>`;
}

async function copyText(t) {
  try { await navigator.clipboard.writeText(t); } catch (_) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }
  toast('Copied to clipboard');
}
function TemplatesPage() {
  const [cat, setCat] = useState(''), [q, setQ] = useState(''), [edit, setEdit] = useState(null);
  const ref = useRef(null), ok = secLv('templates') >= 2, ql = q.trim().toLocaleLowerCase('tr');
  const all = S.data.templates.slice().sort((a, b) => num(a.sort_order) - num(b.sort_order));
  const cats = [...new Set([...S.cfg.lists.template_categories, ...all.map((t) => t.category).filter(Boolean)])];
  const list = all.filter((t) => (!cat || t.category === cat) && (!ql || (t.title + ' ' + t.body).toLocaleLowerCase('tr').includes(ql)));
  const dragOK = ok && !ql && list.length > 1;
  useSortable(ref, (o, n) => moveRec('templates', list, o, n), dragOK, { handle: '.drag' });
  const cur = edit && edit !== 'new' ? all.find((t) => t.id === edit) : null;
  return html`<div class="page">
    <${PageHead} title=${menuLabel('templates')} sub="Copy with one click, edit, or add your own">
      <button class="btn ghost sm" onClick=${() => downloadCSV('templates', ['Category', 'Title', 'Message'], list.map((t) => [t.category, t.title, t.body]))}>CSV</button>
      ${ok && html`<button class="btn" onClick=${() => setEdit('new')}>+ Add template</button>`}<//>
    <div class="tb"><input class="search" type="search" placeholder="Search templates…" value=${q} onInput=${(e) => setQ(e.target.value)} /></div>
    <div class="chips"><button class=${!cat ? 'on' : ''} onClick=${() => setCat('')}>All (${all.length})</button>${cats.map((c) => html`<button class=${cat === c ? 'on' : ''} onClick=${() => setCat(c)}>${c} (${all.filter((t) => t.category === c).length})</button>`)}</div>
    ${list.length === 0 && html`<${Empty} text=${all.length ? 'No templates match your search.' : 'No templates added yet.'} />`}
    <div class="tgrid" ref=${ref}>${list.map((t) => html`<article class="tcard" key=${t.id}>
      <header>${dragOK && html`<span class="drag">⋮⋮</span>`}<div><strong>${t.title}</strong>${t.category && html`<${Badge} text=${t.category} tone="gold" />`}</div></header>
      <p>${t.body}</p>
      <footer><button class="btn sm" onClick=${() => copyText(t.body)}>Copy</button>${ok && html`<button class="btn ghost sm" onClick=${() => setEdit(t.id)}>Edit</button>`}</footer>
    </article>`)}</div>
    ${edit === 'new' && html`<${RecordForm} entKey="templates" fixed=${undefined} onClose=${() => setEdit(null)} />`}
    ${cur && html`<${RecordForm} key=${cur.id} entKey="templates" row=${cur} onClose=${() => setEdit(null)} />`}
  </div>`;
}

function KanbanCol({ stage, cards, ok, onOpen }) {
  const ref = useRef(null);
  useSortable(ref, (o, n, toEl, item) => {
    const st = toEl.dataset.stage, id = item.dataset.id;
    const target = S.data.candidates.filter((c) => c.stage === st).sort((a, b) => num(a.sort_order) - num(b.sort_order));
    patchRec('candidates', id, { stage: st, sort_order: sortBetween(target, n, id) }, st === stage.key).catch(fail);
  }, ok, { group: 'kanban' });
  return html`<div class=${'kcol' + (stage.final ? ' final' : '')}><h4>${stage.label}<span>${cards.length}</span></h4>
    <div class="klist" ref=${ref} data-stage=${stage.key}>${cards.map((c) => html`<div class="kcard" key=${c.id} data-id=${c.id} onClick=${() => onOpen(c.id)}>
      <strong>${c.name}</strong><small>${[c.platform, c.username].filter(Boolean).join(' · ')}</small>
      ${c.notes && html`<p>${c.notes}</p>`}
      ${c.follow_up && html`<${Badge} text=${'Follow-up: ' + fmtDate(c.follow_up)} tone=${!stage.final && c.follow_up < today() ? 'bad' : ''} />`}</div>`)}</div></div>`;
}
function RecruitingPage() {
  const [view, setView] = useState(() => { try { return localStorage.getItem('emp_rview') || 'kanban'; } catch (_) { return 'kanban'; } });
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [edit, setEdit] = useState(null);
  const ok = secLv('recruiting') >= 2, ql = q.trim().toLocaleLowerCase('tr');
  const sv = (v) => { setView(v); try { localStorage.setItem('emp_rview', v); } catch (_) { /* ignore */ } };
  const all = S.data.candidates.slice().sort((a, b) => num(a.sort_order) - num(b.sort_order));
  const list = all.filter((c) => !ql || [c.name, c.platform, c.username, c.notes].join(' ').toLocaleLowerCase('tr').includes(ql));
  const stages = S.cfg.stages.filter((s) => !st || s.key === st);
  const known = new Set(S.cfg.stages.map((s) => s.key)), orphans = list.filter((c) => !known.has(c.stage));
  const cur = edit && edit !== 'new' ? all.find((c) => c.id === edit) : null;
  return html`<div class="page">
    <${PageHead} title=${menuLabel('recruiting')} sub=${all.length + ' candidates'}>
      <div class="seg"><button class=${view === 'kanban' ? 'on' : ''} onClick=${() => sv('kanban')}>Kanban</button><button class=${view === 'list' ? 'on' : ''} onClick=${() => sv('list')}>List</button></div>
      ${ok && view === 'kanban' && html`<button class="btn" onClick=${() => setEdit('new')}>+ Add candidate</button>`}<//>
    ${view === 'list' ? html`<${DataTable} entKey="candidates" rows=${all} csvName="recruiting" />` : html`
      <div class="tb"><input class="search" type="search" placeholder="Search candidates…" value=${q} onInput=${(e) => setQ(e.target.value)} />
        <select value=${st} onChange=${(e) => setSt(e.target.value)}><option value="">Stage: all</option>${S.cfg.stages.map((s) => html`<option value=${s.key}>${s.label}</option>`)}</select>
        <span class="grow"></span><button class="btn ghost sm" onClick=${() => downloadCSV('recruiting', ['Candidate', 'Platform', 'Username', 'First contact', 'Stage', 'Follow-up', 'Notes'], list.map((c) => [c.name, c.platform, c.username, fmtDate(c.first_contact), stageLabel(c.stage), fmtDate(c.follow_up), c.notes]))}>CSV</button></div>
      <div class="kanban">${stages.map((s) => html`<${KanbanCol} key=${s.key} stage=${s} ok=${ok && !ql} cards=${list.filter((c) => c.stage === s.key)} onOpen=${setEdit} />`)}
        ${orphans.length > 0 && !st && html`<${KanbanCol} key="__o" stage=${{ key: '__o', label: 'Stage removed' }} ok=${false} cards=${orphans} onOpen=${setEdit} />`}</div>`}
    ${edit === 'new' && html`<${RecordForm} entKey="candidates" onClose=${() => setEdit(null)} />`}
    ${cur && html`<${RecordForm} key=${cur.id} entKey="candidates" row=${cur} onClose=${() => setEdit(null)} />`}
  </div>`;
}

function CustomPage({ id }) {
  const cs = (S.cfg.custom_sections || []).find((s) => s.id === id);
  if (!cs) return html`<div class="page"><${Empty} text="Section not found." /></div>`;
  return html`<div class="page"><${PageHead} title=${cs.label} sub=${cs.note || ''} />
    ${(cs.fields || []).length === 0 ? html`<${Empty} text="This section has no fields yet. Add fields under Settings › Custom sections." />` : html`<${DataTable} key=${id} entKey=${'cs:' + id} rows=${S.data.custom.filter((r) => r.section_id === id)} csvName=${slugify(cs.label)} />`}</div>`;
}
