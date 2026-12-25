'use strict';
/* EMPIRE PANEL */

function Logo({ cls }) {
  const p = S.cfg.logo_path;
  return p ? html`<${Img} path=${p} cls=${'logo ' + (cls || '')} alt=${S.cfg.title} />` : html`<img class=${'logo ' + (cls || '')} src="logo.webp" alt=${S.cfg.title} />`;
}

function AuthScreen() {
  const ph = S.phase;
  const [f, setF] = useState({ name: '', email: '', pw: '', pw2: '' }), [err, setErr] = useState(''), [busyNow, setBusy] = useState(false);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const run = async (fn) => { setErr(''); setBusy(true); try { await fn(); } catch (e) { setErr(trErr(e)); } setBusy(false); };
  const login = () => run(async () => { await API.signIn(f.email.trim(), f.pw); await boot(await API.session()); });
  const setup = () => run(async () => {
    if (!f.name.trim()) throw new Error('Enter your full name.');
    if (f.pw.length < 8) throw new Error('Password must be at least 8 characters.');
    if (f.pw !== f.pw2) throw new Error('Passwords do not match.');
    const r = await API.fn({ action: 'bootstrap', email: f.email.trim(), password: f.pw, full_name: f.name.trim() });
    await API.signIn(f.email.trim(), f.pw);
    if (r && r.code === 'exists') await API.fn({ action: 'claim', full_name: f.name.trim() });
    await boot(await API.session());
  });
  const claim = () => run(async () => { await API.fn({ action: 'claim', full_name: f.name.trim() }); await boot(await API.session()); });
  const out = async () => { await API.signOut(); await boot(null); };
  const onKey = (fn) => (e) => { if (e.key === 'Enter') fn(); };
  let body;
  if (ph === 'loading') body = html`<p class="muted c">Loading…</p>`;
  else if (ph === 'denied') body = html`<p class="c">This account has no access to the panel or has been deactivated. Contact your administrator.</p><button class="btn wide" onClick=${out}>Sign out</button>`;
  else if (ph === 'claim') body = html`<p class="c">The panel has no administrator yet. You can make the account you signed in with the first administrator.</p>
    <label class="fld"><span>Full name</span><input type="text" value=${f.name} onInput=${up('name')} /></label>
    <button class="btn wide" disabled=${busyNow} onClick=${claim}>Continue as administrator</button><button class="btn ghost wide" onClick=${out}>Sign out</button>`;
  else if (ph === 'setup') body = html`<p class="c muted">First-time setup: create the administrator account.</p>
    <label class="fld"><span>Full name</span><input type="text" autocomplete="name" value=${f.name} onInput=${up('name')} /></label>
    <label class="fld"><span>Email</span><input type="email" autocomplete="username" value=${f.email} onInput=${up('email')} /></label>
    <label class="fld"><span>Password (at least 8 characters)</span><input type="password" autocomplete="new-password" value=${f.pw} onInput=${up('pw')} /></label>
    <label class="fld"><span>Repeat password</span><input type="password" autocomplete="new-password" value=${f.pw2} onInput=${up('pw2')} onKeyDown=${onKey(setup)} /></label>
    <button class="btn wide" disabled=${busyNow} onClick=${setup}>${busyNow ? 'Creating…' : 'Create administrator account'}</button>`;
  else body = html`
    <label class="fld"><span>Email</span><input type="email" autocomplete="username" value=${f.email} onInput=${up('email')} /></label>
    <label class="fld"><span>Password</span><input type="password" autocomplete="current-password" value=${f.pw} onInput=${up('pw')} onKeyDown=${onKey(login)} /></label>
    <button class="btn wide" disabled=${busyNow} onClick=${login}>${busyNow ? 'Signing in…' : 'Sign in'}</button>`;
  return html`<div class="auth"><div class="auth-card">
    <img class="logo big" src="logo.webp" alt=${S.cfg.title} />
    <h1>${S.cfg.title}</h1><div class="rule"></div><p class="auth-note">${S.cfg.texts.login_note}</p>
    ${body}${err && html`<p class="err c">${err}</p>`}
  </div></div>`;
}

function Gallery3({ items, pos, src, go }) {
  const ref = useRef(null), [box, setBox] = useState(null), [ratio, setRatio] = useState({});
  useEffect(() => {
    const el = ref.current, m = () => setBox({ w: el.clientWidth, h: el.clientHeight }); m();
    const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect();
  }, []);
  // repeat short lists so both sides are always filled
  const n = items.length, reps = n > 1 ? Math.ceil(7 / n) : 1, N = n * reps, small = box && box.w < 640;
  const SC = [1, small ? 0.86 : 0.83, 0.68, 0.56], OP = [1, 0.55, 0.28, 0], gap = small ? 12 : 16;
  const size = (b) => { const r = ratio[b.id] || 0.75; let h = box.h, w = h * r; const max = box.w * (small ? 0.76 : 0.56); if (w > max) { w = max; h = w / r; } return { w, h }; };
  const slots = [];
  if (box) {
    for (let k = 0; k < N; k++) {
      let d = (((k - pos) % N) + N) % N; if (d > N / 2) d -= N;
      if (Math.abs(d) > 3) continue;
      const b = items[k % n]; slots.push({ b, d, key: b.id + ':' + Math.floor(k / n) + ':' + (pos + d - k) / N, ...size(b) });
    }
    [1, -1].forEach((dir) => {
      let edge = 0;
      slots.filter((q) => q.d * dir >= 0).sort((a, b) => Math.abs(a.d) - Math.abs(b.d)).forEach((q) => {
        const half = (q.w * SC[Math.abs(q.d)]) / 2;
        q.x = q.d === 0 ? 0 : dir * (edge + gap + half); edge = q.d === 0 ? half : edge + gap + half * 2;
      });
    });
  }
  return html`<div class="g3" ref=${ref}>${slots.map((q) => { const u = src(q.b), a = Math.abs(q.d); return html`<div key=${q.key} class=${'g3-i' + (q.d === 0 ? ' on' : '')} aria-hidden=${q.d !== 0} onClick=${q.d && a < 3 ? () => go(q.d) : null}
      style=${`width:${q.w}px;height:${q.h}px;margin:${-q.h / 2}px 0 0 ${-q.w / 2}px;transform:translate3d(${q.x}px,0,0) scale(${SC[a]});opacity:${OP[a]};z-index:${3 - a}`}>
      ${u && html`<img src=${u} alt=${q.d === 0 ? q.b.title || '' : ''} draggable=${false} onLoad=${(e) => { const r = e.target.naturalWidth / e.target.naturalHeight; if (r && ratio[q.b.id] !== r) setRatio((o) => ({ ...o, [q.b.id]: r })); }} />`}
      ${q.b.title && html`<div class="g3-cap">${q.b.title}</div>`}</div>`; })}</div>`;
}
function Banner() {
  const items = S.data.banners.filter((b) => b.active).sort((a, b) => num(a.sort_order) - num(b.sort_order));
  const [pos, setPos] = useState(0), [pause, setPause] = useState(false), [manage, setManage] = useState(false);
  const url = useUrls(items.map((b) => (b.path.startsWith('static:') ? null : b.path)));
  const src = (b) => (b.path.startsWith('static:') ? b.path.slice(7) : url(b.path));
  const n = items.length, idx = n ? ((pos % n) + n) % n : 0, sec = Math.max(2, num(S.cfg.banner.interval) || 3), fill = S.cfg.banner.fit === 'cover';
  useEffect(() => { if (pause || manage || n < 2) return; const t = setInterval(() => setPos((x) => x + 1), sec * 1000); return () => clearInterval(t); }, [pause, manage, n, sec, pos]);
  const stepBy = (d) => setPos((x) => x + d);
  const jump = (k) => { let d = k - idx; if (d > n / 2) d -= n; if (d < -n / 2) d += n; stepBy(d); };
  const touch = useRef(0);
  return html`<div class="banner" onPointerEnter=${(e) => { if (e.pointerType === 'mouse') setPause(true); }} onPointerLeave=${() => setPause(false)}
      onTouchStart=${(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd=${(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (!manage && n > 1 && Math.abs(dx) > 40) stepBy(dx < 0 ? 1 : -1); }}>
    ${n === 0 && html`<div class="banner-empty"><${Logo} /><p>No banner images yet.</p></div>`}
    ${items.map((b, k) => { const s = src(b); return html`<div key=${b.id} class=${'slide' + (k === idx ? ' on' : '')} aria-hidden=${k !== idx}>
      ${s && Math.min((k - idx + n) % n, (idx - k + n) % n) < 2 && html`<div class="slide-bg" style=${`background-image:url("${s}")`}></div>`}${s && fill && html`<img src=${s} alt=${b.title || ''} style="object-fit:cover" />`}
      ${fill && b.title && html`<div class="slide-cap">${b.title}</div>`}</div>`; })}
    ${n > 0 && !fill && html`<${Gallery3} items=${items} pos=${pos} src=${src} go=${stepBy} />`}
    ${n > 1 && html`<button class="nav prev" aria-label="Previous" onClick=${() => stepBy(-1)}><${Icon} n="left" /></button><button class="nav next" aria-label="Next" onClick=${() => stepBy(1)}><${Icon} n="right" /></button>
      <div class=${'dots' + (n > 12 ? ' many' : '')}>${items.map((b, k) => html`<button key=${b.id} class=${k === idx ? 'on' : ''} aria-label=${'Image ' + (k + 1)} onClick=${() => jump(k)}></button>`)}</div>`}
    ${secLv('home') >= 2 && html`<button class="btn ghost sm banner-manage" onClick=${() => setManage(true)}><${Icon} n="image" />Manage banner</button>`}
    ${manage && html`<${Modal} title="Banner management" wide onClose=${() => setManage(false)}><${BannerManager} /><//>`}
  </div>`;
}
function BannerManager() {
  const list = S.data.banners.slice().sort((a, b) => num(a.sort_order) - num(b.sort_order));
  const ref = useRef(null);
  useSortable(ref, (o, n) => moveRec('banners', list, o, n), true, { handle: '.drag' });
  const add = async () => {
    const files = await pickFiles('image/*', true);
    for (const f of files) { try { const path = await uploadTo('banners', f); await createRec('banners', { path, title: '', active: true }, true); } catch (e) { fail(e); } }
    if (files.length) toast(files.length + ' images added');
  };
  return html`<div class="bm">
    <div class="row wrap">
      <button class="btn sm" onClick=${add}>+ Upload image</button><span class="grow"></span>
      ${isAdmin() && html`<label class="inl">Slide duration (s)<input type="number" min="2" max="60" value=${S.cfg.banner.interval} onInput=${(e) => setCfg((c) => { c.banner.interval = Math.max(2, parseFloat(e.target.value) || 5); })} /></label>
        <label class="inl">Fit<select value=${S.cfg.banner.fit} onChange=${(e) => setCfg((c) => { c.banner.fit = e.target.value; })}><option value="contain">Side-by-side gallery (no cropping)</option><option value="cover">Single photo, fill the area</option></select></label>`}
    </div>
    <p class="note">Drag to change the order. Images that are switched off are not shown in the rotation.</p>
    ${list.length === 0 && html`<${Empty} text="No banner images yet." />`}
    <div class="bm-list" ref=${ref}>${list.map((b) => html`<div class="bm-item" key=${b.id}>
      <span class="drag">⋮⋮</span><${Img} path=${b.path} cls="bm-thumb" />
      <input type="text" placeholder="Title (optional)" value=${b.title || ''} onChange=${(e) => patchRec('banners', b.id, { title: e.target.value }, true).catch(fail)} />
      <label class="chk"><input type="checkbox" checked=${b.active} onChange=${(e) => patchRec('banners', b.id, { active: e.target.checked }, true).catch(fail)} /><span>Live</span></label>
      <button class="x" title="Delete" onClick=${() => removeRec('banners', b.id).catch(fail)}>×</button>
    </div>`)}</div></div>`;
}

function HomePage() {
  const m = monthKey(today()), fin = secLv('finance') >= 1, t = S.cfg.texts;
  const inc = sum(S.data.incomes.filter((r) => monthKey(r.date) === m)), exp = sum(S.data.expenses.filter((r) => monthKey(r.date) === m));
  const act = S.cfg.lists.model_statuses[0], finals = new Set(S.cfg.stages.filter((s) => s.final).map((s) => s.key));
  const open = S.data.candidates.filter((c) => !finals.has(c.stage));
  const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const follow = open.filter((c) => c.follow_up && c.follow_up <= soon).sort((a, b) => cmp(a.follow_up, b.follow_up)).slice(0, 6);
  const alerts = S.data.social.filter((a) => statusTone(a.status) !== 'ok').slice(0, 6);
  return html`<div class="page">
    <${Banner} />
    <${PageHead} title=${menuLabel('home')} sub=${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
    <div class="stats">
      ${fin && html`<${Stat} icon="finance" label=${t.card_income} n=${inc} money /><${Stat} icon="out" label=${t.card_expense} n=${exp} money /><${Stat} icon="modelcosts" label=${t.card_net} n=${inc - exp} money tone=${inc - exp < 0 ? 'neg' : 'gold'} />`}
      ${secLv('models') >= 1 && html`<${Stat} icon="models" label=${t.card_models} n=${S.data.models.filter((x) => x.status === act).length} hint=${S.data.models.length + ' registered models'} />`}
      ${secLv('recruiting') >= 1 && html`<${Stat} icon="recruiting" label=${t.card_recruiting} n=${open.length} hint=${S.data.candidates.length + ' candidates'} />`}
    </div>
    <div class="grid2">
      ${secLv('recruiting') >= 1 && html`<section class="card"><h3>Upcoming follow-ups</h3>
        ${follow.length === 0 ? html`<${Empty} text="No follow-ups in the next 7 days." />` : follow.map((c) => html`<a class="li" href="#/recruiting"><span class="lb"><i class="ini">${initials(c.name)}</i><span>${c.name}<small>${stageLabel(c.stage)}</small></span></span><${Badge} text=${fmtDate(c.follow_up)} tone=${c.follow_up < today() ? 'bad' : 'warn'} /></a>`)}</section>`}
      ${secLv('social') >= 1 && html`<section class="card"><h3>Account alerts</h3>
        ${alerts.length === 0 ? html`<${Empty} text="No restricted or suspended accounts." />` : alerts.map((a) => html`<a class="li" href="#/social"><span class="lb"><i class="ini">${initials(acctOwner(a))}</i><span>${acctOwner(a)}<small>${a.platform || ''} · ${a.username || ''}</small></span></span><${Badge} text=${a.status} tone=${statusTone(a.status)} /></a>`)}</section>`}
    </div>
  </div>`;
}

function ModelsPage() {
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [add, setAdd] = useState(false);
  const ref = useRef(null), ql = q.trim().toLocaleLowerCase('tr'), m = monthKey(today());
  const all = S.data.models.filter((x) => mdlLv(x.id) >= 1).sort((a, b) => num(a.sort_order) - num(b.sort_order));
  const list = all.filter((x) => (!st || x.status === st) && (!ql || (x.name + ' ' + (x.notes || '')).toLocaleLowerCase('tr').includes(ql)));
  const dragOK = secLv('models') >= 2 && !ql && !st && list.length > 1;
  useSortable(ref, (o, n) => moveRec('models', list, o, n), dragOK, { handle: '.drag' });
  const csv = () => downloadCSV('models', ['Name', 'Status', 'Date of birth', '18+ confirmed', 'Total income', 'Total expenses'], list.map((x) => [x.name, x.status, fmtDate(x.birth_date), x.age_confirmed ? 'Yes' : 'No', sum(S.data.incomes.filter((r) => r.model_id === x.id)), sum(S.data.expenses.filter((r) => r.model_id === x.id))]));
  return html`<div class="page">
    <${PageHead} title=${menuLabel('models')} sub=${all.length + (all.length === 1 ? ' model' : ' models')}>
      <button class="btn ghost sm" onClick=${csv}>CSV</button>
      ${secLv('models') >= 2 && mdlLv(null) >= 2 && html`<button class="btn" onClick=${() => setAdd(true)}>+ New model</button>`}
    <//>
    <div class="tb"><input class="search" type="search" placeholder="Search models…" value=${q} onInput=${(e) => setQ(e.target.value)} />
      <select value=${st} onChange=${(e) => setSt(e.target.value)}><option value="">Status: all</option>${S.cfg.lists.model_statuses.map((s) => html`<option>${s}</option>`)}</select></div>
    ${list.length === 0 && html`<${Empty} text=${all.length ? 'No models match your search.' : 'No models added yet.'} />`}
    <div class="mgrid" ref=${ref}>${list.map((x) => html`<a class="mcard" key=${x.id} href=${'#/model/' + x.id}>
      ${dragOK && html`<span class="drag" onClick=${(e) => e.preventDefault()}>⋮⋮</span>`}
      <div class="ava-w"><${Avatar} m=${x} />${can('models', x.id) && html`<button class="cam" title="Change profile photo" aria-label="Change profile photo" onClick=${(e) => { e.preventDefault(); e.stopPropagation(); changeAvatar(x.id); }}><${Icon} n="camera" /></button>`}</div>
      <div class="mc-b"><strong>${x.name}</strong><div class="row"><${Badge} text=${x.status} tone=${statusTone(x.status)} /><${Badge} text="18+ verified" tone="gold" /></div>
        ${secLv('finance') >= 1 && html`<small>This month: ${fmtMoney(sum(S.data.incomes.filter((r) => r.model_id === x.id && monthKey(r.date) === m)))}</small>`}</div>
    </a>`)}</div>
    ${add && html`<${RecordForm} entKey="models" onClose=${() => setAdd(false)} onCreated=${(r) => go('#/model/' + r.id)} />`}
  </div>`;
}

const TAB_SEC = { deals: 'deals', incomes: 'finance', expenses: 'finance', social: 'social', fans: 'fans', photos: 'photos' };
function ModelPage({ id, tab }) {
  const x = S.data.models.find((r) => r.id === id);
  const [edit, setEdit] = useState(false);
  if (!x) return html`<div class="page"><${Empty} text="Model not found, or you don't have permission to view it." /><a class="btn ghost" href="#/models">Back to models</a></div>`;
  const tabs = S.cfg.model_tabs.filter((t) => t.on !== false && can(TAB_SEC[t.key], id, 1));
  const cur = tabs.find((t) => t.key === tab) ? tab : (tabs[0] || {}).key;
  const by = (k) => S.data[k].filter((r) => r.model_id === id), fx = { model_id: id };
  const inc = sum(by('incomes')), exp = sum(by('expenses')), deal = by('deals').sort((a, b) => cmp(b.start_date, a.start_date))[0];
  const canM = can('models', id);
  let body = null;
  if (cur === 'deals') body = html`<${DataTable} entKey="deals" rows=${by('deals')} fixed=${fx} />`;
  else if (cur === 'incomes') body = html`<${DataTable} entKey="incomes" rows=${by('incomes')} fixed=${fx} csvName=${'income-' + slugify(x.name)} />`;
  else if (cur === 'expenses') body = html`<${DataTable} entKey="expenses" rows=${by('expenses')} fixed=${fx} csvName=${'expenses-' + slugify(x.name)} />`;
  else if (cur === 'social') body = html`<${DataTable} entKey="social" rows=${by('social')} fixed=${{ ...fx, account_type: 'model' }} />`;
  else if (cur === 'fans') body = html`<${DataTable} entKey="fans" rows=${by('fans')} fixed=${fx} extra=${(row, pos) => (pos === 'bottom' ? html`<${FanNotes} fan=${row} />` : null)} />`;
  else if (cur === 'photos') body = html`<${Gallery} modelId=${id} />`;
  return html`<div class="page">
    <a class="back" href="#/models">‹ ${menuLabel('models')}</a>
    <div class="mhead">
      <div class="ava-w lg"><${Avatar} m=${x} lg />${canM && html`<button class="cam" title="Change profile photo" aria-label="Change profile photo" onClick=${(e) => { e.preventDefault(); e.stopPropagation(); changeAvatar(id); }}><${Icon} n="camera" /></button>`}</div>
      <div class="mh-b"><h1>${x.name}</h1>
        <div class="row wrap"><${Badge} text=${x.status} tone=${statusTone(x.status)} /><${Badge} text=${'18+ verified · age ' + (ageOf(x.birth_date) || '') + ''} tone="gold" />
          ${deal && deal.commission_rate != null && html`<${Badge} text=${'Commission ' + fmtNum(deal.commission_rate) + '%'} />`}</div>
        ${x.notes && html`<p class="muted">${x.notes}</p>`}</div>
      ${canM && html`<div class="row wrap"><button class="btn ghost sm" onClick=${() => changeAvatar(id)}><${Icon} n="camera" />${x.avatar_path ? 'Change photo' : 'Add photo'}</button><button class="btn ghost sm" onClick=${() => setEdit(true)}>Edit profile</button></div>`}
    </div>
    ${can('finance', id, 1) && html`<div class="stats"><${Stat} label="Total income" n=${inc} money /><${Stat} label="Total expenses" n=${exp} money /><${Stat} label="Net profit" n=${inc - exp} money tone=${inc - exp < 0 ? 'neg' : 'gold'} /></div>`}
    <${Tabs} tabs=${tabs.map((t) => [t.key, t.label])} value=${cur} onChange=${(k) => go(`#/model/${id}/${k}`)} />
    ${body || html`<${Empty} text="There is no section you can view for this model." />`}
    ${edit && html`<${RecordForm} entKey="models" row=${x} onClose=${() => { setEdit(false); if (!S.data.models.some((r) => r.id === id)) go('#/models'); }} />`}
  </div>`;
}

function FanNotes({ fan }) {
  const notes = S.data.fan_notes.filter((n) => n.fan_id === fan.id).sort((a, b) => cmp(b.date, a.date) || cmp(b.created_at, a.created_at));
  const [d, setD] = useState(today()), [t, setT] = useState('');
  const ok = can('fans', fan.model_id);
  const add = async () => {
    if (!t.trim()) return;
    try { await createRec('fan_notes', { fan_id: fan.id, model_id: fan.model_id, date: d, note: t.trim() }, true); if (!fan.last_contact || fan.last_contact < d) await patchRec('fans', fan.id, { last_contact: d }, true); setT(''); } catch (e) { fail(e); }
  };
  return html`<div class="fnotes"><h4>Contact notes</h4>
    ${ok && html`<div class="fn-add"><input type="date" value=${d} onInput=${(e) => setD(e.target.value)} /><textarea rows="2" placeholder="Conversation, status or reminder note…" value=${t} onInput=${(e) => setT(e.target.value)}></textarea><button class="btn sm" onClick=${add}>Add note</button></div>`}
    ${notes.length === 0 && html`<${Empty} text="No notes yet." />`}
    ${notes.map((n) => html`<div class="fn" key=${n.id}><time>${fmtDate(n.date)}</time><p>${n.note}</p>${ok && html`<button class="x" title="Delete" onClick=${() => removeRec('fan_notes', n.id).catch(fail)}>×</button>`}</div>`)}
  </div>`;
}

function Gallery({ modelId }) {
  const all = S.data.photos.filter((p) => p.model_id === modelId).sort((a, b) => num(a.sort_order) - num(b.sort_order));
  const [folder, setFolder] = useState(''), [tag, setTag] = useState(''), [q, setQ] = useState(''), [up, setUp] = useState(null), [open, setOpen] = useState(null);
  const ref = useRef(null), ok = can('photos', modelId), ql = q.trim().toLocaleLowerCase('tr');
  const folders = [...new Set(all.map((p) => p.folder || 'General'))].sort((a, b) => a.localeCompare(b, 'tr'));
  const tags = [...new Set(all.flatMap((p) => p.tags || []))].sort((a, b) => a.localeCompare(b, 'tr'));
  const list = all.filter((p) => (!folder || (p.folder || 'General') === folder) && (!tag || (p.tags || []).includes(tag)) && (!ql || ((p.name || '') + ' ' + (p.caption || '') + ' ' + (p.tags || []).join(' ')).toLocaleLowerCase('tr').includes(ql)));
  const dragOK = ok && !folder && !tag && !ql && list.length > 1;
  useSortable(ref, (o, n) => moveRec('photos', list, o, n), dragOK, {});
  const start = async () => { const files = await pickFiles('image/*', true); if (files.length) setUp({ files, folder: folder || 'General', tags: [], busy: false, done: 0 }); };
  const doUpload = async () => {
    setUp((u) => ({ ...u, busy: true })); let done = 0;
    for (const f of up.files) {
      try {
        const path = await uploadTo(`models/${modelId}/photos`, f); const tb = await makeThumb(f); if (tb) await API.upload(path + '__t.jpg', tb);
        await createRec('photos', { model_id: modelId, folder: up.folder.trim() || 'General', tags: up.tags, path, name: f.name }, true);
        done++; setUp((u) => ({ ...u, done }));
      } catch (e) { fail(e); }
    }
    setUp(null); if (done) toast(done + ' photos uploaded');
  };
  const opened = open && all.find((p) => p.id === open);
  return html`<section class="gal">
    <div class="tb">
      <input class="search" type="search" placeholder="Search photos…" value=${q} onInput=${(e) => setQ(e.target.value)} />
      <select value=${tag} onChange=${(e) => setTag(e.target.value)}><option value="">Tag: all</option>${tags.map((t) => html`<option>${t}</option>`)}</select>
      <span class="grow"></span>${ok && html`<button class="btn sm" onClick=${start}>+ Upload photos</button>`}
    </div>
    <div class="chips"><button class=${!folder ? 'on' : ''} onClick=${() => setFolder('')}>All folders (${all.length})</button>
      ${folders.map((f) => html`<button class=${folder === f ? 'on' : ''} onClick=${() => setFolder(f)}>${f} (${all.filter((p) => (p.folder || 'General') === f).length})</button>`)}</div>
    ${list.length === 0 && html`<${Empty} text=${all.length ? 'No photos match the filters.' : 'No photos in the archive yet.'} />`}
    <div class="ggrid" ref=${ref}>${list.map((p) => html`<figure key=${p.id} onClick=${() => setOpen(p.id)}><${Img} path=${p.path} thumb />
      ${(p.tags || []).length > 0 && html`<figcaption>${p.tags.join(' · ')}</figcaption>`}</figure>`)}</div>
    ${up && html`<${Modal} title=${up.files.length + ' photos to upload'} onClose=${() => { if (!up.busy) setUp(null); }}
        foot=${html`<span class="st">${up.busy ? `Uploading… ${up.done}/${up.files.length}` : ''}</span><button class="btn ghost" disabled=${up.busy} onClick=${() => setUp(null)}>Cancel</button><button class="btn" disabled=${up.busy} onClick=${doUpload}>Upload</button>`}>
      <div class="form"><label class="fld"><span>Folder</span><input type="text" list="gal-folders" value=${up.folder} onInput=${(e) => setUp({ ...up, folder: e.target.value })} /><datalist id="gal-folders">${folders.map((f) => html`<option value=${f} />`)}</datalist></label>
      <label class="fld"><span>Tags (comma-separated)</span><${TagsInput} value=${up.tags} onChange=${(t) => setUp((u) => ({ ...u, tags: t }))} /></label></div><//>`}
    ${opened && html`<${RecordForm} key=${opened.id} entKey="photos" row=${opened} title=${opened.name || 'Photo'} onClose=${() => setOpen(null)}
      extra=${(row, pos) => (pos === 'top' ? html`<div class="lightbox"><${Img} path=${row.path} /><button class="btn ghost sm" onClick=${() => openFile(row.path)}>Open full size</button></div>` : null)} />`}
  </section>`;
}
