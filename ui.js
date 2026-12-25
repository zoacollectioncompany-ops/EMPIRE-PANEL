'use strict';
/* EMPIRE PANEL */

function Modal({ title, onClose, wide, children, foot }) {
  useEffect(() => { const h = (e) => { if (e.key === 'Escape' && !S.dialog && !S.crop) onClose(); }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, []);
  return html`<div class="ov" onMouseDown=${(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div class=${'modal' + (wide ? ' wide' : '')} role="dialog" aria-label=${title}>
      <div class="mh"><h3>${title}</h3><button class="x" aria-label="Close" onClick=${onClose}>×</button></div>
      <div class="mb">${children}</div>
      ${foot && html`<div class="mf">${foot}</div>`}
    </div></div>`;
}
function Overlays() {
  const d = S.dialog;
  return html`
    ${S.crop && html`<${CropDialog} ...${S.crop} />`}
    ${d && html`<div class="ov top"><div class="modal sm" role="alertdialog">
      <div class="mb"><p class="confirm">${d.msg}</p></div>
      <div class="mf"><button class="btn ghost" onClick=${() => d.res(false)}>Cancel</button><button class="btn danger" onClick=${() => d.res(true)}>${d.okLabel}</button></div>
    </div></div>`}
    <div class="toasts">${S.toasts.map((t) => html`<div key=${t.id} class=${'toast ' + t.type}><span>${t.msg}</span>
      ${t.action && html`<button onClick=${() => { S.toasts = S.toasts.filter((x) => x.id !== t.id); t.action(); }}>${t.label}</button>`}</div>`)}</div>`;
}
const PageHead = ({ title, sub, children }) => html`<header class="ph"><div><h1>${title}</h1>${sub && html`<p>${sub}</p>`}</div><div class="ph-act">${children}</div></header>`;
const Empty = ({ text }) => html`<div class="empty">${text}</div>`;
function CountUp({ n, fmt }) {
  const [v, setV] = useState(0), from = useRef(0);
  useEffect(() => {
    const a = from.current, b = num(n), t0 = performance.now(); let raf;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || a === b) { from.current = b; setV(b); return; }
    const tick = (t) => { const k = Math.min(1, (t - t0) / 400), e = 1 - Math.pow(1 - k, 3); setV(a + (b - a) * e); if (k < 1) raf = requestAnimationFrame(tick); else from.current = b; };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = b; };
  }, [n]);
  return fmt(Number.isInteger(num(n)) ? Math.round(v) : Math.round(v * 100) / 100);
}
const ICON = {
  home: 'M3 10.5 12 3l9 7.5M5 9.5V20h5v-6h4v6h5V9.5', models: 'M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM20 19v-1.5a3.5 3.5 0 0 0-2.5-3.3M15.5 3.2a3.5 3.5 0 0 1 0 6.6',
  finance: 'M12 8c4.4 0 8-1.1 8-2.5S16.400 3 12 3 4 4.100 4 5.500 7.600 8 12 8ZM4 5.500v6C4 12.900 7.600 14 12 14s8-1.100 8-2.500v-6M4 11.500v6C4 18.900 7.600 20 12 20s8-1.100 8-2.500v-6', modelcosts: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  proof: 'm12 3 2.7 5.6 6.100.8-4.500 4.300 1.100 6.100L12 16.900 6.600 19.800l1.100-6.100L3.200 9.400l6.100-.8L12 3Z', social: 'M4 10v4h3l6 4V6l-6 4H4ZM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11',
  templates: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8 9.500h8M8 12.500h5', recruiting: 'M14 19v-1.500a3.500 3.500 0 0 0-3.500-3.500h-4A3.500 3.500 0 0 0 3 17.500V19M8.500 10a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM19 8v6M22 11h-6',
  users: 'M12 3 5 6v5c0 4.500 3 8 7 10 4-2 7-5.500 7-10V6l-7-3ZM9.500 12l2 2 3.500-4', history: 'M12 21a9 9 0 1 0-9-9M3 12V7M3 12h5M12 7.500V12l3 2', settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.400 13.500a1.500 1.500 0 0 0 .300 1.700l.100.100a1.800 1.800 0 1 1-2.600 2.600l-.100-.100a1.500 1.500 0 0 0-2.500 1.100V19a1.800 1.800 0 1 1-3.600 0v-.100a1.500 1.500 0 0 0-2.600-1l-.100.100a1.800 1.800 0 1 1-2.500-2.600l.100-.100a1.500 1.500 0 0 0-1.100-2.500H5a1.800 1.800 0 1 1 0-3.600h.100a1.500 1.500 0 0 0 1-2.600l-.100-.100A1.800 1.800 0 1 1 8.600 3.900l.100.100a1.500 1.500 0 0 0 2.500-1.100V3a1.800 1.800 0 1 1 3.600 0v.100a1.500 1.500 0 0 0 2.600 1l.100-.100a1.800 1.800 0 1 1 2.500 2.600l-.100.100a1.500 1.500 0 0 0 1.100 2.500H21a1.800 1.800 0 1 1 0 3.600h-.100a1.500 1.500 0 0 0-1.500.700Z',
  custom: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', camera: 'M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', menu: 'M4 7h16M4 12h16M4 17h16', left: 'm14.500 6-6 6 6 6', right: 'm9.500 6 6 6-6 6', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  image: 'M4 5h16v14H4zM4 16l4.500-4.500 3.500 3.500 3-3 5 5M9 9.500a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z', out: 'M12 16V4M7 9l5-5 5 5M4 20h16', trend: 'M3 17 9 11l4 4 8-8M15 7h6v6',
};
const Icon = ({ n }) => html`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d=${(ICON[n] || ICON.custom)} /></svg>`;
const initials = (s) => String(s || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const Stat = ({ label, value, n, money, tone, hint, icon }) => html`<div class=${'stat ' + (tone || '')}>${icon && html`<span class="si"><${Icon} n=${icon} /></span>`}<div class="sb"><span class="sl">${label}</span><strong>${n != null ? html`<${CountUp} n=${n} fmt=${money ? fmtMoney : fmtNum} />` : value}</strong>${hint && html`<em>${hint}</em>`}</div></div>`;
const Badge = ({ text, tone }) => html`<span class=${'badge ' + (tone || '')}>${text}</span>`;
function statusTone(s) { const v = String(s || '').toLowerCase(); if (/suspend|inactive|lost|reject/.test(v)) return 'bad'; if (/restrict|await|quiet/.test(v)) return 'warn'; if (/active|in contact/.test(v)) return 'ok'; return ''; }

function useSortable(ref, onMove, enabled, opts) {
  const cb = useRef(onMove); cb.current = onMove;
  useEffect(() => {
    if (!enabled || !ref.current || !window.Sortable) return;
    const s = Sortable.create(ref.current, {
      animation: 200, easing: 'cubic-bezier(.22,.61,.36,1)', ghostClass: 'sghost', forceFallback: true, fallbackTolerance: 5, ...(opts || {}),
      onEnd(e) {
        const { item, from, to, oldIndex, newIndex } = e;
        // put the node back; the real order is rendered from state
        if (item.parentNode) item.parentNode.removeChild(item);
        from.insertBefore(item, from.children[oldIndex] || null);
        if (to !== from || oldIndex !== newIndex) cb.current(oldIndex, newIndex, to, item);
      },
    });
    return () => s.destroy();
  }, [enabled, ref.current]);
}

function Img({ path, thumb, cls, alt, onClick }) {
  const tp = thumb && path && !path.startsWith('static:') ? path + '__t.jpg' : null;
  const tFailed = tp && S.urls[tp] && !S.urls[tp].url;
  const url = useUrls([tp, !tp || tFailed ? path : null]);
  const src = path && path.startsWith('static:') ? path.slice(7) : (tp && url(tp)) || url(path);
  return src ? html`<img class=${cls || ''} src=${src} alt=${alt || ''} loading="lazy" onClick=${onClick} />` : html`<div class=${'img-ph ' + (cls || '')} onClick=${onClick}></div>`;
}

function TagsInput({ value, onChange, disabled }) {
  const [t, setT] = useState((value || []).join(', '));
  return html`<input type="text" value=${t} disabled=${disabled} placeholder="tag1, tag2" onInput=${(e) => setT(e.target.value)}
    onBlur=${() => onChange(t.split(',').map((x) => x.trim()).filter(Boolean))} />`;
}
function FilesField({ value, onChange, modelId, ro }) {
  const list = value || [];
  const add = async () => {
    if (!modelId) return toast('Select the model first.', { type: 'err' });
    const files = await pickFiles('', true); const out = list.slice();
    for (const f of files) { try { out.push({ path: await uploadTo(`models/${modelId}/docs`, f), name: f.name }); } catch (e) { fail(e); } }
    if (out.length !== list.length) onChange(out);
  };
  return html`<div class="files">
    ${list.map((d, i) => html`<div class="file"><a onClick=${() => openFile(d.path)}>${d.name || 'Document'}</a>
      ${!ro && html`<button class="x" title="Remove" onClick=${async () => { if (await confirmDlg('Remove this document?', 'Remove')) onChange(list.filter((_, j) => j !== i)); }}>×</button>`}</div>`)}
    ${!ro && html`<button class="btn ghost sm" onClick=${add}>+ Upload document</button>`}</div>`;
}
function ImageField({ value, onChange, folder, ro }) {
  const pick = async () => { const [f] = await pickFiles('image/*'); if (!f) return; try { onChange(await uploadTo(folder, f)); } catch (e) { fail(e); } };
  return html`<div class="imgf">${value && html`<${Img} path=${value} cls="imgf-prev" />`}
    ${!ro && html`<div class="row"><button class="btn ghost sm" onClick=${pick}>${value ? 'Replace' : '+ Upload image'}</button>
      ${value && html`<button class="btn ghost sm" onClick=${() => onChange(null)}>Remove</button>`}</div>`}</div>`;
}

function Field({ f, value, onChange, ro, modelId }) {
  const sel = (opts, labels, emptyLabel) => {
    const o = opts.slice(); if (value != null && value !== '' && !o.includes(value)) o.push(value);
    return html`<select value=${value == null ? '' : value} disabled=${ro} onChange=${(e) => onChange(e.target.value === '' ? null : e.target.value)}>
      ${(emptyLabel !== false) && html`<option value="">${emptyLabel || '—'}</option>`}
      ${o.map((x) => html`<option value=${x}>${labels ? labels(x) : x}</option>`)}</select>`;
  };
  let inp;
  switch (f.t) {
    case 'area': inp = html`<textarea rows="4" value=${value || ''} disabled=${ro} onInput=${(e) => onChange(e.target.value)}></textarea>`; break;
    case 'select': inp = sel(S.cfg.lists[f.list] || []); break;
    case 'stage': inp = sel(S.cfg.stages.map((s) => s.key), stageLabel, false); break;
    case 'acct': inp = sel(ACCT, acctLabel, false); break;
    case 'model': inp = sel(S.data.models.filter((m) => mdlLv(m.id) >= 1).map((m) => m.id), modelName, f.optional ? 'General (not tied to a model)' : 'Select model'); break;
    case 'number': case 'money': case 'percent':
      inp = html`<input type="number" step="any" inputmode="decimal" value=${value == null ? '' : value} disabled=${ro} onInput=${(e) => onChange(e.target.value === '' ? null : parseFloat(e.target.value))} />`; break;
    case 'date': inp = html`<input type="date" value=${value || ''} disabled=${ro} onInput=${(e) => onChange(e.target.value || null)} />`; break;
    case 'check': return html`<label class="chk"><input type="checkbox" checked=${!!value} disabled=${ro} onChange=${(e) => onChange(e.target.checked)} /><span>${f.l}${f.req ? ' *' : ''}</span></label>`;
    case 'tags': inp = html`<${TagsInput} value=${value} onChange=${onChange} disabled=${ro} />`; break;
    case 'files': inp = html`<${FilesField} value=${value} onChange=${onChange} modelId=${modelId} ro=${ro} />`; break;
    case 'image': inp = html`<${ImageField} value=${value} onChange=${onChange} folder=${f.folder} ro=${ro} />`; break;
    default: inp = html`<input type="text" value=${value || ''} disabled=${ro} onInput=${(e) => onChange(e.target.value)} />`;
  }
  return html`<label class=${'fld' + (f.t === 'area' || f.t === 'files' || f.t === 'image' ? ' full' : '')}><span>${f.l}${f.req ? ' *' : ''}</span>${inp}</label>`;
}

function defaultsFor(ent, fields) {
  const o = {};
  fields.forEach((f) => {
    let v;
    if (f.t === 'date' && f.req) v = today();
    else if (f.t === 'select' && /status/.test(f.k)) v = (S.cfg.lists[f.list] || [])[0];
    else if (f.t === 'stage') v = (S.cfg.stages[0] || {}).key;
    else if (f.t === 'acct') v = 'model';
    else if (f.t === 'check' && f.k === 'active') v = true;
    if (v !== undefined) setV(ent, o, f, v);
  });
  return o;
}
const noModel = (entKey, f, v) => entKey === 'social' && f.k === 'model_id' && acctOf(v) !== 'model';
function validate(entKey, ent, fields, v) {
  for (const f of fields) {
    if (noModel(entKey, f, v)) continue;
    const val = getV(ent, v, f);
    if (f.req && (val == null || val === '' || val === false)) return `"${f.l}" is required.`;
  }
  if (entKey === 'models') { const a = ageOf(v.birth_date); if (a == null || a < 18) return 'Based on the date of birth this person is under 18; the record cannot be saved.'; }
  return null;
}

function Avatar({ m, lg, preview }) {
  const cls = 'avatar' + (lg ? ' lg' : '');
  if (preview) return html`<img class=${cls} src=${preview} alt="" />`;
  return m.avatar_path ? html`<${Img} path=${m.avatar_path} cls=${cls} alt=${m.name || ''} />` : html`<div class=${cls + ' ava-0'}>${m.name ? initials(m.name) : html`<${Icon} n="models" />`}</div>`;
}
/* pick a photo, crop it to a square, resolve with a JPEG blob (null when cancelled) */
async function pickAvatar() {
  const [f] = await pickFiles('image/*'); if (!f) return null;
  let bmp; try { bmp = await createImageBitmap(f); } catch (_) { toast('This image format could not be read. Use a JPG, PNG or WebP photo.', { type: 'err' }); return null; }
  return new Promise((res) => { S.crop = { bmp, res: (b) => { S.crop = null; bmp.close(); bump(); res(b); } }; bump(); });
}
async function saveAvatar(id, blob) {
  const path = await uploadTo(`models/${id}/avatar`, new File([blob], 'photo.jpg', { type: 'image/jpeg' }));
  return patchRec('models', id, { avatar_path: path });
}
const changeAvatar = async (id) => { try { const b = await pickAvatar(); if (b) await saveAvatar(id, b); } catch (e) { fail(e); } };
const removeAvatar = async (id) => { if (await confirmDlg('Remove this profile photo?', 'Remove')) try { await patchRec('models', id, { avatar_path: null }); } catch (e) { fail(e); } };
function CropDialog({ bmp, res }) {
  const w = bmp.width, h = bmp.height, side = Math.min(w, h), cv = useRef(null), drag = useRef(null);
  const [p, setP] = useState({ z: 1, x: w / 2, y: h > w ? side / 2 + (h - w) * 0.2 : h / 2 });
  const fit = (q) => { const z = Math.min(4, Math.max(1, q.z)), a = side / z / 2; return { z, x: Math.min(w - a, Math.max(a, q.x)), y: Math.min(h - a, Math.max(a, q.y)) }; };
  const paint = (c, size) => { const s = side / p.z, g = c.getContext('2d'); c.width = c.height = size; g.imageSmoothingQuality = 'high'; g.fillStyle = '#0d121c'; g.fillRect(0, 0, size, size); g.drawImage(bmp, p.x - s / 2, p.y - s / 2, s, s, 0, 0, size, size); };
  useEffect(() => { paint(cv.current, 560); }, [p]);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') res(null); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const save = () => { const c = document.createElement('canvas'); paint(c, 640); c.toBlob((b) => res(b), 'image/jpeg', 0.88); };
  return html`<div class="ov top"><div class="modal sm" role="dialog" aria-label="Position photo">
    <div class="mh"><h3>Position photo</h3><button class="x" aria-label="Close" onClick=${() => res(null)}>×</button></div>
    <div class="mb crop"><div class="crop-w"
        onPointerDown=${(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY }; }}
        onPointerMove=${(e) => { const d = drag.current; if (!d) return; const k = side / p.z / e.currentTarget.clientWidth, dx = (e.clientX - d.x) * k, dy = (e.clientY - d.y) * k; drag.current = { x: e.clientX, y: e.clientY }; setP((q) => fit({ ...q, x: q.x - dx, y: q.y - dy })); }}
        onPointerUp=${() => { drag.current = null; }} onPointerCancel=${() => { drag.current = null; }}>
        <canvas ref=${cv}></canvas></div>
      <label class="crop-z"><span>Zoom</span><input type="range" min="1" max="4" step="0.01" value=${p.z} onInput=${(e) => { const z = parseFloat(e.target.value); setP((q) => fit({ ...q, z })); }} /></label>
      <p class="note c">Drag the photo to position the face inside the circle.</p></div>
    <div class="mf"><button class="btn ghost" onClick=${() => res(null)}>Cancel</button><button class="btn" onClick=${save}>Save photo</button></div>
  </div></div>`;
}
function RecordForm({ entKey, row, fixed, preset, onClose, title, onCreated, extra }) {
  const ent = entOf(entKey);
  const fields = fieldsOf(entKey).filter((f) => !(fixed && f.k in fixed));
  const isNew = !row;
  const [v, setVal] = useState(() => (row ? { ...row } : { ...defaultsFor(ent, fields), ...(preset || {}), ...(fixed || {}) }));
  const [st, setSt] = useState('');
  const pending = useRef({}), timer = useRef(null), latest = useRef(v);
  const [photo, setPhoto] = useState(null);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  const mId = entKey === 'models' ? (row && row.id) : v.model_id;
  const ro = !can(ent.sec, mId);

  const save = async () => {
    clearTimeout(timer.current); timer.current = null;
    const ch = pending.current; if (!Object.keys(ch).length) return;
    const err = validate(entKey, ent, fields, latest.current); if (err) return setSt(err);
    pending.current = {}; setSt('Saving…');
    try { await patchRec(entKey, row.id, ch, true); setSt('Saved ✓'); } catch (e) { setSt('Could not save'); fail(e); }
  };
  const change = (f, val) => {
    const next = setV(ent, { ...latest.current }, f, val);
    if (f.k === 'account_type' && val !== 'model') { next.model_id = null; if (!isNew) pending.current.model_id = null; }
    latest.current = next; setVal(next);
    if (!isNew) {
      const col = f.custom ? 'custom' : ent.json || f.k; pending.current[col] = next[col];
      setSt('…'); clearTimeout(timer.current); timer.current = setTimeout(save, 800);
    }
  };
  const close = async () => { if (timer.current) await save(); onClose(); };
  const add = async () => {
    const err = validate(entKey, ent, fields, v); if (err) return setSt(err);
    try { const r = await createRec(entKey, v); if (photo) await saveAvatar(r.id, photo.blob).catch(fail); onClose(); if (onCreated) onCreated(r); } catch (e) { fail(e); }
  };
  const del = async () => { clearTimeout(timer.current); timer.current = null; try { if (await removeRec(entKey, row.id)) onClose(); } catch (e) { fail(e); } };

  const live = (entKey === 'models' && row && S.data.models.find((x) => x.id === row.id)) || row || v;
  const pickPhoto = async () => { if (!isNew) return changeAvatar(row.id); const b = await pickAvatar(); if (b) setPhoto({ blob: b, url: URL.createObjectURL(b) }); };
  const foot = isNew
    ? html`<span class="st err">${st}</span><button class="btn ghost" onClick=${onClose}>Cancel</button><button class="btn" onClick=${add}>Add</button>`
    : html`${!ro && html`<button class="btn danger ghost" onClick=${del}>Delete</button>`}<span class=${'st' + (/required|under 18|Could not save/.test(st) ? ' err' : '')}>${st || (ro ? 'View only' : 'Changes are saved automatically')}</span><button class="btn" onClick=${close}>Close</button>`;
  return html`<${Modal} title=${title || (isNew ? 'New ' + ent.label.toLowerCase() : 'Edit ' + ent.label.toLowerCase())} onClose=${close} foot=${foot} wide=${!!extra}>
    ${extra && row && extra(row, 'top')}
    ${entKey === 'models' && html`<div class="ava-f"><${Avatar} m=${isNew ? v : live} lg preview=${photo && photo.url} /><div><strong>Profile photo</strong>
      ${!ro && html`<div class="row wrap"><button class="btn ghost sm" onClick=${pickPhoto}><${Icon} n="camera" />${(isNew ? photo : live.avatar_path) ? 'Change photo' : 'Add photo'}</button>
        ${(isNew ? photo : live.avatar_path) && html`<button class="btn danger ghost sm" onClick=${() => (isNew ? setPhoto(null) : removeAvatar(row.id))}>Remove</button>`}</div>`}</div></div>`}
    <div class="form">${fields.filter((f) => !noModel(entKey, f, v)).map((f) => html`<${Field} key=${f.k} f=${f} value=${getV(ent, v, f)} onChange=${(x) => change(f, x)} ro=${ro} modelId=${v.model_id} />`)}</div>
    ${entKey === 'models' && row && row.age_confirmed_at && html`<p class="note">18+ confirmed: ${fmtDT(row.age_confirmed_at)}</p>`}
    ${extra && row && extra(row, 'bottom')}
  <//>`;
}

function cmp(a, b) {
  if (a == null || a === '') return b == null || b === '' ? 0 : 1;
  if (b == null || b === '') return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), 'tr', { numeric: true });
}

function DataTable({ entKey, rows, fixed, hide, onOpen, noAdd, title, addLabel, csvName, compact, extra }) {
  const ent = entOf(entKey);
  const all = fieldsOf(entKey);
  const cols = all.filter((f) => !f.noCol && !(hide || []).includes(f.k) && !(fixed && f.k in fixed) && f.t !== 'files' && f.t !== 'image');
  const fcols = cols.filter((f) => f.t === 'select' || f.t === 'stage' || f.t === 'model');
  const [q, setQ] = useState(''), [flt, setFlt] = useState({}), [from, setFrom] = useState(''), [to, setTo] = useState('');
  const [sort, setSort] = useState(null), [edit, setEdit] = useState(null);
  const body = useRef(null);
  const ql = q.trim().toLocaleLowerCase('tr');
  let list = rows.filter((r) => {
    for (const f of fcols) { const w = flt[f.k]; if (w && String(getV(ent, r, f) == null ? '__none' : getV(ent, r, f)) !== w) return false; }
    if (ent.dateKey) { const d = r[ent.dateKey]; if (from && (!d || d < from)) return false; if (to && (!d || d > to)) return false; }
    if (ql && !cols.map((f) => showVal(f, getV(ent, r, f))).join(' ').toLocaleLowerCase('tr').includes(ql)) return false;
    return true;
  });
  const filtered = !!ql || !!from || !!to || Object.values(flt).some(Boolean);
  if (sort) { const f = cols.find((c) => c.k === sort.k); if (f) list = list.slice().sort((a, b) => cmp(f.t === 'model' ? modelName(getV(ent, a, f)) : getV(ent, a, f), f.t === 'model' ? modelName(getV(ent, b, f)) : getV(ent, b, f)) * sort.dir); }
  else list = list.slice().sort((a, b) => num(a.sort_order) - num(b.sort_order));
  const canEdit = ent.byModel ? (fixed && fixed.model_id ? can(ent.sec, fixed.model_id) : secLv(ent.sec) >= 2) : secLv(ent.sec) >= 2;
  const dragOK = canEdit && !filtered && !sort && list.length > 1;
  useSortable(body, (o, n) => moveRec(entKey, list, o, n), dragOK, { handle: '.drag' });
  const moneyCols = cols.filter((f) => f.t === 'money');
  const opts = (f) => (f.t === 'model' ? S.data.models.map((m) => [m.id, m.name]).concat(f.optional ? [['__none', 'General']] : []) : f.t === 'stage' ? S.cfg.stages.map((s) => [s.key, s.label]) : (S.cfg.lists[f.list] || []).map((x) => [x, x]));
  const exportCsv = () => downloadCSV(csvName || entKey, cols.map((f) => f.l), list.map((r) => cols.map((f) => { const v = getV(ent, r, f); return f.t === 'money' || f.t === 'number' || f.t === 'percent' ? (v == null ? '' : String(v)) : showVal(f, v); })));
  const editing = edit && edit !== 'new' ? rows.find((r) => r.id === edit) : null;
  const clickSort = (k) => setSort((s) => (!s || s.k !== k ? { k, dir: 1 } : s.dir === 1 ? { k, dir: -1 } : null));

  return html`<section class=${'dt' + (compact ? ' compact' : '')}>
    <div class="tb">
      ${title && html`<h3>${title}</h3>`}
      <input class="search" type="search" placeholder="Search…" value=${q} onInput=${(e) => setQ(e.target.value)} />
      ${fcols.map((f) => html`<select value=${flt[f.k] || ''} onChange=${(e) => setFlt({ ...flt, [f.k]: e.target.value })} aria-label=${f.l}>
        <option value="">${f.l}: all</option>${opts(f).map(([v, l]) => html`<option value=${v}>${l}</option>`)}</select>`)}
      ${ent.dateKey && html`<input type="date" value=${from} onInput=${(e) => setFrom(e.target.value)} aria-label="From" /><input type="date" value=${to} onInput=${(e) => setTo(e.target.value)} aria-label="To" />`}
      <span class="grow"></span>
      <button class="btn ghost sm" onClick=${exportCsv}>CSV</button>
      ${canEdit && !noAdd && html`<button class="btn sm" onClick=${() => setEdit('new')}>+ ${addLabel || 'Add ' + ent.label.toLowerCase()}</button>`}
    </div>
    ${list.length === 0 ? html`<${Empty} text=${filtered ? 'No records match the filters.' : 'No records yet.'} />` : html`<div class="tw"><table>
      <thead><tr>${canEdit && html`<th class="dc"></th>`}${cols.map((f) => html`<th class=${f.t === 'money' || f.t === 'number' || f.t === 'percent' ? 'r' : ''} onClick=${() => clickSort(f.k)}>${f.l}${sort && sort.k === f.k ? (sort.dir === 1 ? ' ▲' : ' ▼') : ''}</th>`)}${canEdit && html`<th></th>`}</tr></thead>
      <tbody ref=${body}>${list.map((r) => html`<tr key=${r.id} onClick=${(e) => { if (e.target.closest('.noclk')) return; onOpen ? onOpen(r) : setEdit(r.id); }}>
        ${canEdit && html`<td class="dc noclk"><span class=${'drag' + (dragOK ? '' : ' off')} title=${dragOK ? 'Drag to reorder' : 'Clear search, filters and column sorting to reorder'}>⋮⋮</span></td>`}
        ${cols.map((f) => { const v = getV(ent, r, f); return html`<td data-l=${f.l} class=${f.t === 'money' || f.t === 'number' || f.t === 'percent' ? 'r' : ''}>${f.t === 'select' && /status/.test(f.k) && v ? html`<${Badge} text=${v} tone=${statusTone(v)} />` : f.t === 'stage' ? html`<${Badge} text=${stageLabel(v)} />` : html`<span class="cell">${showVal(f, v)}</span>`}</td>`; })}
        ${canEdit && html`<td class="ac noclk"><button class="x" title="Delete" onClick=${() => removeRec(entKey, r.id).catch(fail)}>×</button></td>`}
      </tr>`)}</tbody>
      ${moneyCols.length > 0 && html`<tfoot><tr>${canEdit && html`<td></td>`}${cols.map((f, i) => html`<td class=${f.t === 'money' ? 'r' : ''}>${f.t === 'money' ? fmtMoney(list.reduce((a, r) => a + num(getV(ent, r, f)), 0)) : i === 0 ? list.length + ' records' : ''}</td>`)}${canEdit && html`<td></td>`}</tr></tfoot>`}
    </table></div>`}
    ${edit === 'new' && html`<${RecordForm} entKey=${entKey} fixed=${fixed} onClose=${() => setEdit(null)} />`}
    ${editing && html`<${RecordForm} key=${editing.id} entKey=${entKey} row=${editing} fixed=${fixed} extra=${extra} onClose=${() => setEdit(null)} />`}
  </section>`;
}

const PALETTE = ['#c9a24b', '#f0dfae', '#8a6a25', '#e8e2d4', '#b08a5a', '#6e6658', '#dcc07a', '#4f4020', '#a39a88', '#f7efd8'];
function ChartBox({ type, data, options, height }) {
  const ref = useRef(null), key = JSON.stringify(data);
  useEffect(() => {
    if (!window.Chart || !ref.current) return;
    const muted = S.cfg.colors.muted, grid = 'rgba(255,255,255,.06)';
    const scales = type === 'doughnut' ? {} : { x: { ticks: { color: muted }, grid: { color: grid } }, y: { ticks: { color: muted, callback: (v) => fmtNum(v) }, grid: { color: grid }, beginAtZero: true } };
    const ch = new Chart(ref.current, { type, data, options: { responsive: true, maintainAspectRatio: false, animation: { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400, easing: 'easeOutCubic' }, plugins: { legend: { labels: { color: S.cfg.colors.text, boxWidth: 12, font: { size: 12, family: 'Manrope' } }, position: type === 'doughnut' ? 'right' : 'top' } }, scales, ...(options || {}) } });
    return () => ch.destroy();
  }, [key, type, S.cfg.colors.gold]);
  return html`<div class="chart" style=${'height:' + (height || 280) + 'px'}><canvas ref=${ref}></canvas></div>`;
}

/* Generic draggable list */
function SortList({ items, onChange, render, cls }) {
  const ref = useRef(null);
  useSortable(ref, (o, n) => { const a = items.slice(); const [m] = a.splice(o, 1); a.splice(n, 0, m); onChange(a); }, true, { handle: '.drag' });
  return html`<div class=${'slist ' + (cls || '')} ref=${ref}>${items.map((it, i) => html`<div class="sitem" key=${it && it.key ? it.key : i}><span class="drag">⋮⋮</span>${render(it, i)}</div>`)}</div>`;
}
function ListEditor({ items, onChange, placeholder }) {
  const [nv, setNv] = useState('');
  const add = () => { const t = nv.trim(); if (!t || items.includes(t)) return; onChange(items.concat(t)); setNv(''); };
  return html`<div class="led">
    <${SortList} items=${items} onChange=${onChange} render=${(it, i) => html`
      <input type="text" value=${it} onChange=${(e) => { const t = e.target.value.trim(); if (t) onChange(items.map((x, j) => (j === i ? t : x))); }} />
      <button class="x" title="Delete" onClick=${async () => { if (await confirmDlg(`"${it}" — delete it? Existing records keep their values.`)) onChange(items.filter((_, j) => j !== i)); }}>×</button>`} />
    <div class="row"><input type="text" placeholder=${placeholder || 'New value'} value=${nv} onInput=${(e) => setNv(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') add(); }} /><button class="btn sm" onClick=${add}>Add</button></div>
  </div>`;
}
const Tabs = ({ tabs, value, onChange }) => html`<div class="tabs" role="tablist">${tabs.map(([k, l]) => html`<button role="tab" class=${value === k ? 'on' : ''} onClick=${() => onChange(k)}>${l}</button>`)}</div>`;
