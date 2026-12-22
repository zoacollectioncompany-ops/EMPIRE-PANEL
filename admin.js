'use strict';
/* EMPIRE PANEL */

const ROLE_LABEL = { admin: 'Administrator', editor: 'Editor', viewer: 'View only' };
const LV_OPTS = [['none', 'None'], ['view', 'View'], ['edit', 'Edit']];

function UserForm({ user, onClose, onSaved }) {
  const isNew = !user;
  const [v, setV2] = useState(() => (user ? { full_name: user.full_name, email: user.email, password: '', role: user.role, active: user.active, perms: JSON.parse(JSON.stringify(user.perms || {})) } : { full_name: '', email: '', password: '', role: 'editor', active: true, perms: {} }));
  const [err, setErr] = useState(''), [busyNow, setBusy] = useState(false);
  const set = (k, x) => setV2({ ...v, [k]: x });
  const setSec = (k, x) => setV2({ ...v, perms: { ...v.perms, sections: { ...(v.perms.sections || {}), [k]: x } } });
  const mp = v.perms.models || {};
  const setMdl = (id, x) => { const ids = { ...(mp.ids || {}) }; if (x) ids[id] = x; else delete ids[id]; setV2({ ...v, perms: { ...v.perms, models: { ...mp, ids } } }); };
  const self = user && user.id === S.profile.id;
  const save = async () => {
    setErr('');
    if (!v.full_name.trim()) return setErr('Enter your full name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email.trim())) return setErr('Enter a valid email.');
    if (v.password && v.password.length < 8) return setErr('Password must be at least 8 characters.');
    setBusy(true);
    try {
      if (isNew) {
        const r = await API.fn({ action: 'create', email: v.email.trim(), password: v.password, full_name: v.full_name.trim(), role: v.role, active: v.active, perms: v.perms });
        toast(r && r.linked ? 'User added. This email was already registered; they sign in with their existing password.' : 'User added');
      } else {
        const p = await API.update('emp_profiles', user.id, { full_name: v.full_name.trim(), role: v.role, active: v.active, perms: v.perms });
        if (v.email.trim() !== user.email || v.password) await API.fn({ action: 'set_auth', id: user.id, email: v.email.trim() !== user.email ? v.email.trim() : undefined, password: v.password || undefined });
        if (self) S.profile = { ...p, email: v.email.trim() };
        toast('User updated');
      }
      await onSaved(); onClose();
    } catch (e) { setErr(trErr(e)); }
    setBusy(false);
  };
  const del = async () => {
    if (!(await confirmDlg(`${user.full_name || user.email} — delete this user? This cannot be undone.`))) return;
    try { await API.fn({ action: 'delete', id: user.id }); toast('User deleted'); await onSaved(); onClose(); } catch (e) { setErr(trErr(e)); }
  };
  const lvSel = (val, on, withDefault) => html`<select value=${val || ''} onChange=${(e) => on(e.target.value)}>${withDefault && html`<option value="">Default</option>`}${LV_OPTS.map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>`;
  return html`<${Modal} title=${isNew ? 'New user' : 'Edit user'} wide onClose=${onClose}
    foot=${html`${!isNew && !self && html`<button class="btn danger ghost" onClick=${del}>Delete</button>`}<span class="st err">${err}</span><button class="btn ghost" onClick=${onClose}>Cancel</button><button class="btn" disabled=${busyNow} onClick=${save}>${busyNow ? 'Saving…' : 'Save'}</button>`}>
    <div class="form">
      <label class="fld"><span>Full name *</span><input type="text" value=${v.full_name} onInput=${(e) => set('full_name', e.target.value)} /></label>
      <label class="fld"><span>Email *</span><input type="email" autocomplete="off" value=${v.email} onInput=${(e) => set('email', e.target.value)} /></label>
      <label class="fld"><span>${isNew ? 'Password * (at least 8 characters)' : 'New password (fill in to change)'}</span><input type="password" autocomplete="new-password" value=${v.password} onInput=${(e) => set('password', e.target.value)} /></label>
      <label class="fld"><span>Role</span><select value=${v.role} disabled=${self} onChange=${(e) => set('role', e.target.value)}>${Object.entries(ROLE_LABEL).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select></label>
      <label class="chk"><input type="checkbox" checked=${v.active} disabled=${self} onChange=${(e) => set('active', e.target.checked)} /><span>Account active (inactive accounts cannot sign in)</span></label>
    </div>
    ${v.role === 'admin' ? html`<p class="note">Administrators can view and edit every section and manage users and settings.</p>` : html`
      <h4>Section permissions</h4>
      ${v.role === 'viewer' && html`<p class="note">The view-only role cannot edit anything; sections set to "Edit" are still view-only.</p>`}
      <div class="perm">${SECTION_KEYS.map(([k, l]) => html`<label><span>${l}</span>${lvSel((v.perms.sections || {})[k] || 'edit', (x) => setSec(k, x))}</label>`)}</div>
      <h4>Model permissions</h4>
      <div class="perm"><label><span><strong>Default (all models, including new ones)</strong></span>${lvSel(mp.default || 'edit', (x) => setV2({ ...v, perms: { ...v.perms, models: { ...mp, default: x } } }))}</label>
        ${S.data.models.map((m) => html`<label><span>${m.name}</span>${lvSel((mp.ids || {})[m.id] || '', (x) => setMdl(m.id, x), true)}</label>`)}</div>
      <p class="note">To see a record a user needs both the section and the model permission. Example: to hide fan details, set "Fan details" to None.</p>`}
  <//>`;
}
function UsersPage() {
  const [q, setQ] = useState(''), [role, setRole] = useState(''), [act, setAct] = useState(''), [edit, setEdit] = useState(null);
  const ql = q.trim().toLocaleLowerCase('tr');
  const reload = async () => { S.profiles = await API.list('emp_profiles', 'created_at'); bump(); };
  const list = S.profiles.filter((u) => (!role || u.role === role) && (!act || String(u.active) === act) && (!ql || (u.full_name + ' ' + u.email).toLocaleLowerCase('tr').includes(ql)));
  const cur = edit && edit !== 'new' ? S.profiles.find((u) => u.id === edit) : null;
  return html`<div class="page">
    <${PageHead} title=${menuLabel('users')} sub=${S.profiles.length + ' users'}>
      <button class="btn ghost sm" onClick=${() => downloadCSV('users', ['Full name', 'Email', 'Role', 'Status', 'Last sign-in'], list.map((u) => [u.full_name, u.email, ROLE_LABEL[u.role], u.active ? 'Active' : 'Inactive', u.last_login ? fmtDT(u.last_login) : '']))}>CSV</button>
      <button class="btn" onClick=${() => setEdit('new')}>+ Add user</button><//>
    <div class="tb"><input class="search" type="search" placeholder="Search name or email…" value=${q} onInput=${(e) => setQ(e.target.value)} />
      <select value=${role} onChange=${(e) => setRole(e.target.value)}><option value="">Role: all</option>${Object.entries(ROLE_LABEL).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>
      <select value=${act} onChange=${(e) => setAct(e.target.value)}><option value="">Status: all</option><option value="true">Active</option><option value="false">Inactive</option></select></div>
    ${list.length === 0 ? html`<${Empty} text="No users match the filters." />` : html`<div class="tw"><table><thead><tr><th>Full name</th><th>Email</th><th>Role</th><th>Status</th><th>Last sign-in</th></tr></thead>
      <tbody>${list.map((u) => html`<tr key=${u.id} onClick=${() => setEdit(u.id)}><td data-l="Full name">${u.full_name || '—'}${u.id === S.profile.id ? ' (you)' : ''}</td><td data-l="Email">${u.email}</td>
        <td data-l="Role"><${Badge} text=${ROLE_LABEL[u.role]} tone=${u.role === 'admin' ? 'gold' : ''} /></td><td data-l="Status"><${Badge} text=${u.active ? 'Active' : 'Inactive'} tone=${u.active ? 'ok' : 'bad'} /></td><td data-l="Last sign-in">${fmtDT(u.last_login)}</td></tr>`)}</tbody></table></div>`}
    ${edit === 'new' && html`<${UserForm} onClose=${() => setEdit(null)} onSaved=${reload} />`}
    ${cur && html`<${UserForm} key=${cur.id} user=${cur} onClose=${() => setEdit(null)} onSaved=${reload} />`}
  </div>`;
}

function FieldDefs({ list, onChange }) {
  const [nl, setNl] = useState(''), [nt, setNt] = useState('text');
  const add = () => { const l = nl.trim(); if (!l) return; let k = 'c_' + slugify(l), i = 2; while (list.some((f) => f.key === k)) k = 'c_' + slugify(l) + '_' + i++; onChange(list.concat({ key: k, label: l, type: nt })); setNl(''); };
  return html`<div class="led">
    <${SortList} items=${list} onChange=${onChange} render=${(f, i) => html`
      <input type="text" value=${f.label} onChange=${(e) => { const t = e.target.value.trim(); if (t) onChange(list.map((x, j) => (j === i ? { ...x, label: t } : x))); }} />
      <select value=${f.type} onChange=${(e) => onChange(list.map((x, j) => (j === i ? { ...x, type: e.target.value } : x)))}>${Object.entries(FIELD_TYPES).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>
      <button class="x" title="Delete" onClick=${async () => { if (await confirmDlg(`"${f.label}" field — delete it? Its values will be hidden in existing records.`)) onChange(list.filter((_, j) => j !== i)); }}>×</button>`} />
    <div class="row"><input type="text" placeholder="New field name" value=${nl} onInput=${(e) => setNl(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') add(); }} />
      <select value=${nt} onChange=${(e) => setNt(e.target.value)}>${Object.entries(FIELD_TYPES).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select><button class="btn sm" onClick=${add}>Add field</button></div></div>`;
}
function ToggleList({ items, onChange, lockKey }) {
  return html`<${SortList} items=${items} onChange=${onChange} render=${(m, i) => html`
    <input type="text" value=${m.label} onChange=${(e) => { const t = e.target.value.trim(); if (t) onChange(items.map((x, j) => (j === i ? { ...x, label: t } : x)), m.key, t); }} />
    <label class="chk"><input type="checkbox" checked=${m.on !== false} disabled=${m.key === lockKey} onChange=${(e) => onChange(items.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} /><span>On</span></label>`} />`;
}
function SettingsPage() {
  const [tab, setTab] = useState('genel'), [ent, setEnt] = useState('models'), [ns, setNs] = useState(''), [nst, setNst] = useState('');
  const c = S.cfg;
  const txt = (val, on, ph) => html`<input type="text" value=${val || ''} placeholder=${ph || ''} onInput=${(e) => on(e.target.value)} />`;
  const setLogo = async () => { const [f] = await pickFiles('image/*'); if (!f) return; try { const p = await uploadTo('branding', f); setCfg((x) => { x.logo_path = p; }, 'Logo updated'); } catch (e) { fail(e); } };
  const addStage = () => { const l = nst.trim(); if (!l) return; let k = slugify(l), i = 2; while (c.stages.some((s) => s.key === k)) k = slugify(l) + '_' + i++; setCfg((x) => { x.stages.push({ key: k, label: l }); }); setNst(''); };
  const addSection = () => { const l = ns.trim(); if (!l) return; const id = uid().slice(0, 8); setCfg((x) => { x.custom_sections.push({ id, label: l, fields: [{ key: 'c_baslik', label: 'Title', type: 'text' }] }); x.menu.splice(Math.max(0, x.menu.length - 3), 0, { key: 'cs:' + id, label: l, on: true }); }, 'Section added'); setNs(''); };
  const backup = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ at: new Date().toISOString(), config: S.cfg, data: S.data }, null, 2)], { type: 'application/json' })); a.download = 'empire-panel-backup-' + today() + '.json'; a.click(); };
  const ov = (c.fields || {})[ent] || {};
  const setOv = (k, patch) => setCfg((x) => { x.fields = x.fields || {}; x.fields[ent] = x.fields[ent] || {}; x.fields[ent][k] = { ...(x.fields[ent][k] || {}), ...patch }; });
  const TABS = [['genel', 'General'], ['menu', 'Menu and sections'], ['tabs', 'Model tabs'], ['lists', 'Lists'], ['stages', 'Recruiting stages'], ['fields', 'Fields'], ['sections', 'Custom sections'], ['banner', 'Banner']];
  let body;
  if (tab === 'genel') body = html`
    <section class="card"><h3>Identity</h3><div class="form">
      <label class="fld"><span>Panel title</span>${txt(c.title, (v) => setCfg((x) => { x.title = v; }))}</label>
      <label class="fld"><span>Sidebar name</span>${txt(c.brand, (v) => setCfg((x) => { x.brand = v; }))}</label>
      <label class="fld"><span>Subtitle</span>${txt(c.subtitle, (v) => setCfg((x) => { x.subtitle = v; }))}</label>
      <label class="fld"><span>Currency symbol</span>${txt(c.currency, (v) => setCfg((x) => { x.currency = v; }))}</label>
      <div class="fld"><span>Logo</span><div class="row"><${Logo} cls="sm" /><button class="btn ghost sm" onClick=${setLogo}>Change logo</button>${c.logo_path && html`<button class="btn ghost sm" onClick=${() => setCfg((x) => { x.logo_path = ''; })}>Reset to default</button>`}</div></div>
    </div></section>
    <section class="card"><h3>Colors</h3><div class="colors">${[['bg', 'Background'], ['panel', 'Panels and cards'], ['gold', 'Gold accent'], ['text', 'Text'], ['muted', 'Secondary text']].map(([k, l]) => html`<label><input type="color" value=${c.colors[k]} onInput=${(e) => setCfg((x) => { x.colors[k] = e.target.value; })} /><span>${l}<small>${c.colors[k]}</small></span></label>`)}</div>
      <button class="btn ghost sm" onClick=${() => setCfg((x) => { x.colors = { ...DEFAULT_CFG.colors }; }, 'Colors reset')}>Reset to default colors</button></section>
    <section class="card"><h3>Texts</h3><div class="form">${Object.entries(TEXT_LABELS).map(([k, l]) => html`<label class="fld"><span>${l}</span>${txt(c.texts[k], (v) => setCfg((x) => { x.texts[k] = v; }))}</label>`)}</div></section>
    <section class="card"><h3>Backup</h3><p class="note">Downloads a copy of all records and settings as a JSON file (photo and document files are not included).</p><button class="btn ghost sm" onClick=${backup}>Download backup</button></section>`;
  else if (tab === 'menu') body = html`<section class="card"><h3>Menu and sections</h3><p class="note">Drag to reorder, rename, or switch off sections you don't use. A section that is off is hidden from the menu; its data is kept.</p>
    <${ToggleList} items=${c.menu} lockKey="settings" onChange=${(a, key, label) => setCfg((x) => { x.menu = a; if (key && key.startsWith('cs:')) { const s = x.custom_sections.find((q) => 'cs:' + q.id === key); if (s) s.label = label; } })} /></section>`;
  else if (tab === 'tabs') body = html`<section class="card"><h3>Model page tabs</h3><${ToggleList} items=${c.model_tabs} onChange=${(a) => setCfg((x) => { x.model_tabs = a; })} /></section>`;
  else if (tab === 'lists') body = html`<div class="grid2">${Object.entries(LIST_LABELS).map(([k, l]) => html`<section class="card" key=${k}><h3>${l}</h3><${ListEditor} items=${c.lists[k] || []} onChange=${(a) => setCfg((x) => { x.lists[k] = a; })} /></section>`)}</div>`;
  else if (tab === 'stages') body = html`<section class="card"><h3>Recruiting stages</h3><p class="note">Stages marked "Outcome" are not counted as in progress (e.g. Signed, Rejected).</p>
    <${SortList} items=${c.stages} onChange=${(a) => setCfg((x) => { x.stages = a; })} render=${(s, i) => html`
      <input type="text" value=${s.label} onChange=${(e) => { const t = e.target.value.trim(); if (t) setCfg((x) => { x.stages[i].label = t; }); }} />
      <label class="chk"><input type="checkbox" checked=${!!s.final} onChange=${(e) => setCfg((x) => { x.stages[i].final = e.target.checked; })} /><span>Outcome</span></label>
      <button class="x" title="Delete" onClick=${async () => { const n = S.data.candidates.filter((q) => q.stage === s.key).length; if (await confirmDlg(`"${s.label}" stage — delete it?${n ? ` The ${n} candidates in this stage will appear in the "Stage removed" column.` : ''}`)) setCfg((x) => { x.stages = x.stages.filter((q) => q.key !== s.key); }); }}>×</button>`} />
    <div class="row"><input type="text" placeholder="New stage" value=${nst} onInput=${(e) => setNst(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') addStage(); }} /><button class="btn sm" onClick=${addStage}>Add stage</button></div></section>`;
  else if (tab === 'fields') body = html`<section class="card"><div class="tb"><h3>Table fields</h3><select value=${ent} onChange=${(e) => setEnt(e.target.value)}>${Object.entries(ENT_LABELS).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select></div>
    <h4>Built-in fields</h4><div class="led">${ENT[ent].fields.map((f) => html`<div class="sitem" key=${ent + f.k}>
      <input type="text" value=${(ov[f.k] && ov[f.k].label) || f.l} onChange=${(e) => setOv(f.k, { label: e.target.value.trim() })} />
      <label class="chk"><input type="checkbox" checked=${!(ov[f.k] && ov[f.k].hidden)} disabled=${!!f.req} onChange=${(e) => setOv(f.k, { hidden: !e.target.checked })} /><span>${f.req ? 'Required' : 'Show'}</span></label></div>`)}</div>
    <h4>Custom fields</h4><${FieldDefs} key=${ent} list=${(c.custom_fields || {})[ent] || []} onChange=${(a) => setCfg((x) => { x.custom_fields = x.custom_fields || {}; x.custom_fields[ent] = a; })} /></section>`;
  else if (tab === 'sections') body = html`
    <section class="card"><h3>New section</h3><p class="note">Creates a table with the fields you choose and its own page in the menu.</p>
      <div class="row"><input type="text" placeholder="Section name" value=${ns} onInput=${(e) => setNs(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') addSection(); }} /><button class="btn sm" onClick=${addSection}>Add section</button></div></section>
    ${(c.custom_sections || []).map((s, i) => html`<section class="card" key=${s.id}><div class="tb">
      <input type="text" class="h" value=${s.label} onChange=${(e) => { const t = e.target.value.trim(); if (t) setCfg((x) => { x.custom_sections[i].label = t; const m = x.menu.find((q) => q.key === 'cs:' + s.id); if (m) m.label = t; }); }} />
      <span class="grow"></span><a class="btn ghost sm" href=${'#/c/' + s.id}>Open section</a>
      <button class="btn danger ghost sm" onClick=${async () => { const n = S.data.custom.filter((r) => r.section_id === s.id).length; if (await confirmDlg(`"${s.label}" section — delete it?${n ? ` Its ${n} records will be hidden.` : ''}`)) setCfg((x) => { x.custom_sections = x.custom_sections.filter((q) => q.id !== s.id); x.menu = x.menu.filter((q) => q.key !== 'cs:' + s.id); }, 'Section deleted'); }}>Delete section</button></div>
      <${FieldDefs} list=${s.fields || []} onChange=${(a) => setCfg((x) => { x.custom_sections[i].fields = a; })} /></section>`)}`;
  else body = html`<section class="card"><h3>Banner images</h3><${BannerManager} /></section>`;
  return html`<div class="page"><${PageHead} title=${menuLabel('settings')} sub="Changes are saved automatically" /><${Tabs} tabs=${TABS} value=${tab} onChange=${setTab} />${body}</div>`;
}

const TBL_LABEL = { emp_models: 'Model', emp_deals: 'Deal', emp_incomes: 'Income', emp_expenses: 'Expense', emp_social_accounts: 'Social account', emp_fans: 'Fan', emp_fan_notes: 'Fan note', emp_photos: 'Photo', emp_candidates: 'Candidate', emp_templates: 'Template', emp_proofs: 'Social proof', emp_banners: 'Banner', emp_custom_records: 'Custom section record', emp_config: 'Settings', emp_profiles: 'User' };
const ACT_LABEL = { INSERT: 'Added', UPDATE: 'Updated', DELETE: 'Deleted' };
const SKIP_KEYS = ['id', 'created_at', 'updated_at', 'sort_order', 'custom', 'perms', 'data', 'docs', 'path', 'last_login', 'age_confirmed_at', 'age_confirmed_by', 'followers_updated_at', 'auth_owned'];
function auditSummary(a) {
  const short = (v) => { const s = v == null || v === '' ? '—' : typeof v === 'object' ? '…' : String(v); return s.length > 40 ? s.slice(0, 40) + '…' : s; };
  if (a.tbl === 'emp_config') return 'Panel settings changed';
  const o = a.old || {}, n = a.new || {}, base = n.name || n.title || n.nickname || n.full_name || n.username || o.name || o.title || o.nickname || o.full_name || o.username || (n.model_id || o.model_id ? modelName(n.model_id || o.model_id) : '');
  if (a.action !== 'UPDATE') return base || (n.amount != null ? fmtMoney(n.amount) : o.amount != null ? fmtMoney(o.amount) : '');
  const ch = Object.keys(n).filter((k) => !SKIP_KEYS.includes(k) && JSON.stringify(o[k]) !== JSON.stringify(n[k])).slice(0, 3).map((k) => `${k}: ${short(o[k])} → ${short(n[k])}`);
  return (base ? base + ' · ' : '') + (ch.join(', ') || 'detail fields');
}
function HistoryPage() {
  const [rows, setRows] = useState(null), [q, setQ] = useState(''), [tbl, setTbl] = useState(''), [act, setAct] = useState('');
  const load = () => API.list('emp_audit', 'at', false, 500).then(setRows).catch((e) => { fail(e); setRows([]); });
  useEffect(() => { load(); }, []);
  const revert = async (a) => {
    if (!(await confirmDlg('Undo this change? The record returns to how it was before the change.', 'Undo'))) return;
    try {
      if (a.action === 'UPDATE') { const o = stripMeta(a.old); delete o.id; delete o.last_login; delete o.auth_owned; delete o.email; await API.update(a.tbl, a.tbl === 'emp_config' ? 1 : a.row_id, a.tbl === 'emp_config' ? { data: o.data } : o); }
      else if (a.action === 'DELETE') await API.insert(a.tbl, stripMeta(a.old));
      else await API.remove(a.tbl, a.row_id);
      await API.update('emp_audit', a.id, { undone: true });
      const cfg = await API.get('emp_config', 1); S.cfg = mergeCfg(cfg && cfg.data); applyTheme(); cacheCfg();
      await loadAll(); await load(); toast('Change undone'); bump();
    } catch (e) { fail(e); }
  };
  const ql = q.trim().toLocaleLowerCase('tr');
  const list = (rows || []).filter((a) => (!tbl || a.tbl === tbl) && (!act || a.action === act) && (!ql || ((a.user_name || '') + ' ' + auditSummary(a)).toLocaleLowerCase('tr').includes(ql)));
  return html`<div class="page">
    <${PageHead} title=${menuLabel('history')} sub="Last 500 changes; each can be undone with one click"><button class="btn ghost sm" onClick=${load}>Refresh</button>
      <button class="btn ghost sm" onClick=${() => downloadCSV('change-history', ['Time', 'User', 'Type', 'Action', 'Summary'], list.map((a) => [fmtDT(a.at), a.user_name, TBL_LABEL[a.tbl] || a.tbl, ACT_LABEL[a.action], auditSummary(a)]))}>CSV</button><//>
    <div class="tb"><input class="search" type="search" placeholder="Search…" value=${q} onInput=${(e) => setQ(e.target.value)} />
      <select value=${tbl} onChange=${(e) => setTbl(e.target.value)}><option value="">Type: all</option>${Object.entries(TBL_LABEL).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>
      <select value=${act} onChange=${(e) => setAct(e.target.value)}><option value="">Action: all</option>${Object.entries(ACT_LABEL).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select></div>
    ${rows == null ? html`<${Empty} text="Loading…" />` : list.length === 0 ? html`<${Empty} text="No records." />` : html`<div class="tw"><table><thead><tr><th>Time</th><th>User</th><th>Type</th><th>Action</th><th>Summary</th><th></th></tr></thead>
      <tbody>${list.map((a) => html`<tr key=${a.id} class="static"><td data-l="Time">${fmtDT(a.at)}</td><td data-l="User">${a.user_name || 'System'}</td><td data-l="Type">${TBL_LABEL[a.tbl] || a.tbl}</td>
        <td data-l="Action"><${Badge} text=${ACT_LABEL[a.action]} tone=${a.action === 'DELETE' ? 'bad' : a.action === 'INSERT' ? 'ok' : ''} /></td><td data-l="Summary"><span class="cell wide">${auditSummary(a)}</span></td>
        <td class="ac">${a.undone ? html`<${Badge} text="Undone" />` : (a.tbl === 'emp_profiles' && a.action !== 'UPDATE') ? '' : html`<button class="btn ghost sm" onClick=${() => revert(a)}>Undo</button>`}</td></tr>`)}</tbody></table></div>`}
  </div>`;
}

function PasswordModal({ onClose }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [err, setErr] = useState('');
  const save = async () => { if (a.length < 8) return setErr('Password must be at least 8 characters.'); if (a !== b) return setErr('Passwords do not match.'); try { await API.setPassword(a); toast('Your password has been updated'); onClose(); } catch (e) { setErr(trErr(e)); } };
  return html`<${Modal} title="Change password" onClose=${onClose} foot=${html`<span class="st err">${err}</span><button class="btn ghost" onClick=${onClose}>Cancel</button><button class="btn" onClick=${save}>Save</button>`}>
    <div class="form"><label class="fld full"><span>New password</span><input type="password" autocomplete="new-password" value=${a} onInput=${(e) => setA(e.target.value)} /></label>
    <label class="fld full"><span>Repeat new password</span><input type="password" autocomplete="new-password" value=${b} onInput=${(e) => setB(e.target.value)} /></label></div><//>`;
}
function Skeleton() {
  return html`<div class="shell skel" aria-busy="true" aria-label="Loading"><aside class="side"><div class="brand"><${Logo} /><span>${S.cfg.brand}</span></div><nav>${[1, 2, 3, 4, 5, 6, 7].map(() => html`<i class="sk line"></i>`)}</nav></aside>
    <main><div class="page"><i class="sk banner-sk"></i><div class="stats">${[1, 2, 3, 4].map(() => html`<i class="sk card-sk"></i>`)}</div><div class="grid2"><i class="sk tall"></i><i class="sk tall"></i></div></div></main></div>`;
}
function navItems() {
  return S.cfg.menu.filter((m) => m.on !== false).filter((m) => (m.key.startsWith('cs:') ? secLv('custom') >= 1 && S.cfg.custom_sections.some((s) => 'cs:' + s.id === m.key) : secLv(MENU_SEC[m.key]) >= 1 || m.key === 'home'));
}
const hrefOf = (k) => (k.startsWith('cs:') ? '#/c/' + k.slice(3) : '#/' + k);
function App() {
  useStore();
  const [open, setOpen] = useState(false), [pw, setPw] = useState(false);
  if (S.phase === 'booting') return html`<${Skeleton} /><${Overlays} />`;
  if (S.phase !== 'app') return html`<${AuthScreen} /><${Overlays} />`;
  const r = S.route, items = navItems();
  const curKey = r.page === 'model' ? 'models' : r.page === 'c' ? 'cs:' + r.a : r.page;
  const allowed = items.some((m) => m.key === curKey);
  let page;
  if (!allowed) page = html`<div class="page"><${Empty} text="This section is switched off, or you don't have permission to view it." /></div>`;
  else if (r.page === 'home') page = html`<${HomePage} />`;
  else if (r.page === 'models') page = html`<${ModelsPage} />`;
  else if (r.page === 'model') page = html`<${ModelPage} key=${r.a} id=${r.a} tab=${r.b} />`;
  else if (r.page === 'finance') page = html`<${FinancePage} />`;
  else if (r.page === 'modelcosts') page = html`<${ModelCostsPage} />`;
  else if (r.page === 'proof') page = html`<${ProofPage} />`;
  else if (r.page === 'social') page = html`<${SocialPage} />`;
  else if (r.page === 'templates') page = html`<${TemplatesPage} />`;
  else if (r.page === 'recruiting') page = html`<${RecruitingPage} />`;
  else if (r.page === 'users') page = html`<${UsersPage} />`;
  else if (r.page === 'settings') page = html`<${SettingsPage} />`;
  else if (r.page === 'history') page = html`<${HistoryPage} />`;
  else if (r.page === 'c') page = html`<${CustomPage} key=${r.a} id=${r.a} />`;
  page = html`<div class="pt" key=${r.page + '/' + (r.a || '')}>${page}</div>`;
  const label = (items.find((m) => m.key === curKey) || {}).label;
  document.title = (label ? label + ' · ' : '') + S.cfg.title;
  const models = S.data.models.filter((m) => mdlLv(m.id) >= 1).sort((a, b) => num(a.sort_order) - num(b.sort_order));
  const out = async () => { await API.signOut(); S.undo = []; await boot(null); };
  return html`<div class=${'shell' + (open ? ' nav-open' : '')}>
    <aside class="side" onClick=${(e) => { if (e.target.closest('a')) setOpen(false); }}>
      <a class="brand" href="#/home"><${Logo} /><span>${S.cfg.brand}</span></a>
      <nav>${items.map((m) => html`<a key=${m.key} href=${hrefOf(m.key)} class=${curKey === m.key ? 'on' : ''}><${Icon} n=${m.key.startsWith('cs:') ? 'custom' : m.key} />${m.label}</a>
        ${m.key === 'models' && models.length > 0 && html`<div class="subnav">${models.slice(0, 15).map((x) => html`<a key=${x.id} href=${'#/model/' + x.id} class=${r.page === 'model' && r.a === x.id ? 'on' : ''}>${x.name}</a>`)}</div>`}`)}</nav>
      <div class="me"><div class="me-h"><i class="ini">${initials(S.profile.full_name || S.profile.email)}</i><div><strong>${S.profile.full_name || S.profile.email}</strong><small>${ROLE_LABEL[S.profile.role]}</small></div></div>
        <div class="row"><button class="btn ghost sm" onClick=${() => setPw(true)}><${Icon} n="lock" />Password</button><button class="btn ghost sm" onClick=${out}><${Icon} n="logout" />Sign out</button></div></div>
    </aside>
    <div class="scrim" onClick=${() => setOpen(false)}></div>
    <main>
      <div class="top"><button class="burger" aria-label="Menu" onClick=${() => setOpen(!open)}><${Icon} n="menu" /></button><${Logo} cls="top-logo" /><span class="top-title"><b>${S.cfg.texts.home_welcome}${S.profile.full_name ? html`, <i>${S.profile.full_name.split(' ')[0]}</i>` : ''}</b><small>${label || S.cfg.title}</small></span><span class="grow"></span>
        <span class="save">${S.saving > 0 ? 'Saving…' : ''}</span>
        ${S.undo.length > 0 && html`<button class="btn ghost sm" title="Undo last action (Ctrl+Z)" onClick=${undoLast}>↶ Undo</button>`}</div>
      ${page}
    </main>
    ${pw && html`<${PasswordModal} onClose=${() => setPw(false)} />`}
    <${Overlays} />
  </div>`;
}

render(html`<${App} />`, document.getElementById('app'));
API.onAuth((ev) => { if (ev === 'SIGNED_OUT' && S.phase === 'app') setTimeout(() => boot(null), 0); });
API.session().then(boot).catch(() => boot(null));
