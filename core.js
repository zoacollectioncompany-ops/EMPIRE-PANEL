'use strict';
/* EMPIRE PANEL */
const { html, render, useState, useEffect, useRef, useMemo } = htmPreact;

const SB_URL = 'https://lygrgfjhtkrbkwdgnqjb.supabase.co';
const SB_KEY = 'sb_publishable_f9U_aqyHvXFOorNUBr-CoA_hIHvbCHa';
const BUCKET = 'empire';

const T = {
  models: 'emp_models', deals: 'emp_deals', incomes: 'emp_incomes', expenses: 'emp_expenses',
  social: 'emp_social_accounts', fans: 'emp_fans', fan_notes: 'emp_fan_notes', photos: 'emp_photos',
  candidates: 'emp_candidates', templates: 'emp_templates', proofs: 'emp_proofs', banners: 'emp_banners',
  custom: 'emp_custom_records',
};

function trErr(e) {
  const m = (e && (e.message || e.error_description || e.msg)) || String(e);
  if (/Invalid login credentials/i.test(m)) return 'Incorrect email or password.';
  if (/row-level security|permission denied|PGRST116|0 rows|multiple \(or no\) rows/i.test(m + ' ' + (e && e.code || ''))) return 'You don\'t have permission for this, or the record wasn\'t found.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Could not connect. Check your internet connection.';
  if (/already been registered|already registered/i.test(m)) return 'This email is already registered.';
  return m;
}

if (!window.API) {
  const sb = window.supabase.createClient(SB_URL, SB_KEY);
  const chk = (r) => { if (r.error) throw new Error(trErr(r.error)); return r.data; };
  window.API = {
    async session() { return chk(await sb.auth.getSession()).session; },
    onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s)); },
    async signIn(email, password) { chk(await sb.auth.signInWithPassword({ email, password })); },
    async signOut() { await sb.auth.signOut(); },
    async setPassword(password) { chk(await sb.auth.updateUser({ password })); },
    async setupNeeded() { return chk(await sb.rpc('emp_setup_needed')); },
    touchLogin() { sb.rpc('emp_touch_login').then(() => {}, () => {}); },
    async fn(body) {
      const { data, error } = await sb.functions.invoke('emp-users', { body });
      if (error) {
        let msg = error.message;
        try { const j = await error.context.json(); if (j && j.error) msg = j.error; } catch (_) { /* no body */ }
        throw new Error(trErr({ message: msg }));
      }
      if (data && data.error) throw new Error(data.error);
      return data;
    },
    async list(table, order = 'sort_order', asc = true, max = 20000) {
      const out = [];
      for (let from = 0; from < max; from += 1000) {
        const rows = chk(await sb.from(table).select('*').order(order, { ascending: asc }).range(from, Math.min(from + 999, max - 1)));
        out.push(...rows);
        if (rows.length < 1000) break;
      }
      return out;
    },
    async where(table, col, val, order = 'created_at') { return chk(await sb.from(table).select('*').eq(col, val).order(order, { ascending: true }).limit(1000)); },
    async get(table, id) { return chk(await sb.from(table).select('*').eq('id', id).maybeSingle()); },
    async insert(table, row) { return chk(await sb.from(table).insert(row).select().single()); },
    async insertMany(table, rows) { return rows.length ? chk(await sb.from(table).insert(rows).select()) : []; },
    async update(table, id, patch) { return chk(await sb.from(table).update(patch).eq('id', id).select().single()); },
    async remove(table, id) {
      const rows = chk(await sb.from(table).delete().eq('id', id).select('id'));
      if (!rows.length) throw new Error('You don\'t have permission for this, or the record wasn\'t found.');
    },
    async upload(path, file) { chk(await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false })); return path; },
    async urls(paths) {
      const out = {};
      if (!paths.length) return out;
      const data = chk(await sb.storage.from(BUCKET).createSignedUrls(paths, 3600));
      data.forEach((d, i) => { out[paths[i]] = d && d.signedUrl ? d.signedUrl : null; });
      return out;
    },
    async removeFiles(paths) { if (paths.length) await sb.storage.from(BUCKET).remove(paths); },
  };
}

const DEFAULT_CFG = {
  title: 'EMPIRE PANEL', brand: 'EMPIRE', subtitle: 'Agency', currency: '$', logo_path: '',
  colors: { bg: '#06080d', panel: '#0d121c', gold: '#c8a45a', text: '#f1ede4', muted: '#8f96a6' },
  banner: { interval: 3, fit: 'contain' },
  menu: [
    { key: 'home', label: 'Dashboard', on: true }, { key: 'models', label: 'Models', on: true },
    { key: 'finance', label: 'Finance', on: true }, { key: 'modelcosts', label: 'Model Costs', on: true },
    { key: 'proof', label: 'Social Proof', on: true }, { key: 'social', label: 'Social Media Status', on: true },
    { key: 'templates', label: 'Message Templates', on: true }, { key: 'recruiting', label: 'Recruiting', on: true },
    { key: 'users', label: 'Users', on: true }, { key: 'history', label: 'Change History', on: true },
    { key: 'settings', label: 'Settings', on: true },
  ],
  model_tabs: [
    { key: 'deals', label: 'Our Deals', on: true }, { key: 'incomes', label: 'Income', on: true },
    { key: 'expenses', label: 'Expenses', on: true }, { key: 'social', label: 'Social Media', on: true },
    { key: 'fans', label: 'Loyal Fans', on: true }, { key: 'photos', label: 'Photo Archive', on: true },
  ],
  lists: {
    expense_categories: ['Production', 'Advertising', 'Equipment', 'Other'],
    income_sources: ['Subscription', 'Tips', 'Custom content', 'Live stream', 'Sponsorship', 'Other'],
    platforms: ['Instagram', 'TikTok', 'X', 'YouTube', 'Telegram', 'Other'],
    account_statuses: ['active', 'restricted', 'suspended'],
    model_statuses: ['active', 'inactive'],
    contact_statuses: ['In contact', 'Awaiting reply', 'Quiet', 'Lost'],
    template_categories: ['Welcome', 'Follow-up', 'Recruiting', 'Reminder'],
    proof_types: ['Success story', 'Screenshot', 'Numbers', 'Testimonial'],
  },
  stages: [
    { key: 'contacted', label: 'Contacted' }, { key: 'replied', label: 'Replied' }, { key: 'meeting', label: 'Meeting' },
    { key: 'offer', label: 'Offer' }, { key: 'signed', label: 'Signed', final: true }, { key: 'rejected', label: 'Rejected', final: true },
  ],
  texts: {
    home_welcome: 'Welcome back', card_income: 'Income this month', card_expense: 'Expenses this month', card_net: 'Net profit',
    card_models: 'Active models', card_recruiting: 'Recruiting in progress', login_note: 'Authorised access only',
    acct_model: 'Model', acct_company: 'Company', acct_recruitment: 'Recruitment',
  },
  fields: {}, custom_fields: {}, custom_sections: [],
};
const LIST_LABELS = {
  expense_categories: 'Expense categories', income_sources: 'Income sources', platforms: 'Platforms',
  account_statuses: 'Account statuses', model_statuses: 'Model statuses', contact_statuses: 'Fan contact statuses',
  template_categories: 'Template categories', proof_types: 'Social proof types',
};
const TEXT_LABELS = {
  home_welcome: 'Home greeting', card_income: 'Card: income', card_expense: 'Card: expenses', card_net: 'Card: net profit',
  card_models: 'Card: active models', card_recruiting: 'Card: recruiting', login_note: 'Login screen note',
  acct_model: 'Account type: model', acct_company: 'Account type: company', acct_recruitment: 'Account type: recruitment',
};
const SECTION_KEYS = [
  ['home', 'Home and banner'], ['models', 'Model profiles'], ['deals', 'Deals'], ['finance', 'Finance (income and expenses)'],
  ['social', 'Social media accounts'], ['fans', 'Fan details'], ['photos', 'Photo archive'], ['proof', 'Social proof'],
  ['templates', 'Message templates'], ['recruiting', 'Recruiting'], ['custom', 'Custom sections'],
];
const MENU_SEC = { home: 'home', models: 'models', finance: 'finance', modelcosts: 'finance', proof: 'proof', social: 'social', templates: 'templates', recruiting: 'recruiting', users: 'users', history: 'history', settings: 'settings' };

function mergeCfg(saved) {
  const d = JSON.parse(JSON.stringify(DEFAULT_CFG)), s = saved || {};
  const c = { ...d, ...s };
  c.colors = { ...d.colors, ...(s.colors || {}) };
  c.banner = { ...d.banner, ...(s.banner || {}) };
  c.lists = { ...d.lists, ...(s.lists || {}) };
  c.texts = { ...d.texts, ...(s.texts || {}) };
  const fill = (def, cur) => { const out = (cur || []).slice(); def.forEach((m) => { if (!out.some((x) => x.key === m.key)) out.push(m); }); return out; };
  c.menu = fill(d.menu, s.menu); c.model_tabs = fill(d.model_tabs, s.model_tabs);
  return c;
}

const ENT = {
  models: { sec: 'models', label: 'Model', fields: [
    { k: 'name', l: 'Name / stage name', t: 'text', req: 1 }, { k: 'status', l: 'Status', t: 'select', list: 'model_statuses' },
    { k: 'birth_date', l: 'Date of birth', t: 'date', req: 1 },
    { k: 'age_confirmed', l: 'I have verified and confirm that this person is over 18', t: 'check', req: 1, noCol: 1 },
    { k: 'notes', l: 'Notes', t: 'area', noCol: 1 }] },
  deals: { sec: 'deals', label: 'Deal', byModel: 1, fields: [
    { k: 'model_id', l: 'Model', t: 'model', req: 1 }, { k: 'title', l: 'Title', t: 'text' },
    { k: 'commission_rate', l: 'Commission rate (%)', t: 'percent' }, { k: 'start_date', l: 'Start date', t: 'date' },
    { k: 'end_date', l: 'End date', t: 'date' }, { k: 'notes', l: 'Contract notes', t: 'area' }, { k: 'docs', l: 'Documents', t: 'files' }] },
  incomes: { sec: 'finance', label: 'Income', byModel: 1, newFirst: 1, dateKey: 'date', fields: [
    { k: 'model_id', l: 'Model', t: 'model', req: 1 }, { k: 'date', l: 'Date', t: 'date', req: 1 },
    { k: 'source', l: 'Source', t: 'select', list: 'income_sources' }, { k: 'amount', l: 'Amount', t: 'money', req: 1 }, { k: 'note', l: 'Note', t: 'text' }] },
  expenses: { sec: 'finance', label: 'Expense', byModel: 1, newFirst: 1, dateKey: 'date', fields: [
    { k: 'model_id', l: 'Model', t: 'model', optional: 1 }, { k: 'date', l: 'Date', t: 'date', req: 1 },
    { k: 'category', l: 'Category', t: 'select', list: 'expense_categories' }, { k: 'amount', l: 'Amount', t: 'money', req: 1 }, { k: 'note', l: 'Note', t: 'text' }] },
  social: { sec: 'social', label: 'Account', byModel: 1, fields: [
    { k: 'account_type', l: 'Account type', t: 'acct', req: 1 },
    { k: 'model_id', l: 'Model', t: 'model', req: 1 }, { k: 'platform', l: 'Platform', t: 'select', list: 'platforms' },
    { k: 'username', l: 'Username', t: 'text', req: 1 }, { k: 'url', l: 'Link', t: 'text', noCol: 1 },
    { k: 'followers', l: 'Followers', t: 'number' }, { k: 'status', l: 'Account status', t: 'select', list: 'account_statuses' }, { k: 'notes', l: 'Notes', t: 'area' }] },
  fans: { sec: 'fans', label: 'Fan', byModel: 1, fields: [
    { k: 'model_id', l: 'Model', t: 'model', req: 1 }, { k: 'nickname', l: 'Nickname', t: 'text', req: 1 },
    { k: 'platform', l: 'Platform', t: 'select', list: 'platforms' }, { k: 'total_spend', l: 'Total spend', t: 'money' },
    { k: 'interests', l: 'Interests', t: 'text' }, { k: 'last_contact', l: 'Last contact', t: 'date' },
    { k: 'contact_status', l: 'Contact status', t: 'select', list: 'contact_statuses' }, { k: 'details', l: 'Details', t: 'area', noCol: 1 }] },
  fan_notes: { sec: 'fans', label: 'Note', byModel: 1, newFirst: 1, fields: [
    { k: 'date', l: 'Date', t: 'date', req: 1 }, { k: 'note', l: 'Note', t: 'area', req: 1 }] },
  photos: { sec: 'photos', label: 'Photo', byModel: 1, fields: [
    { k: 'folder', l: 'Folder', t: 'text' }, { k: 'tags', l: 'Tags (comma-separated)', t: 'tags' }, { k: 'caption', l: 'Description', t: 'text' }] },
  candidates: { sec: 'recruiting', label: 'Candidate', fields: [
    { k: 'name', l: 'Candidate', t: 'text', req: 1 }, { k: 'platform', l: 'Platform', t: 'select', list: 'platforms' },
    { k: 'username', l: 'Username', t: 'text' }, { k: 'first_contact', l: 'First contact', t: 'date' },
    { k: 'stage', l: 'Stage', t: 'stage', req: 1 }, { k: 'follow_up', l: 'Follow-up date', t: 'date' }, { k: 'notes', l: 'Notes', t: 'area' }] },
  templates: { sec: 'templates', label: 'Template', fields: [
    { k: 'category', l: 'Category', t: 'select', list: 'template_categories' }, { k: 'title', l: 'Title', t: 'text', req: 1 }, { k: 'body', l: 'Message', t: 'area', req: 1 }] },
  proofs: { sec: 'proof', label: 'Social proof', fields: [
    { k: 'type', l: 'Type', t: 'select', list: 'proof_types' }, { k: 'title', l: 'Title', t: 'text', req: 1 },
    { k: 'metric', l: 'Numbers', t: 'text' }, { k: 'person', l: 'Person / source', t: 'text' },
    { k: 'description', l: 'Description', t: 'area' }, { k: 'image_path', l: 'Image', t: 'image', folder: 'proof' }] },
  banners: { sec: 'home', label: 'Banner', fields: [{ k: 'title', l: 'Title', t: 'text' }, { k: 'active', l: 'Live', t: 'check' }] },
};
const ENT_LABELS = { models: 'Models', deals: 'Deals', incomes: 'Income', expenses: 'Expenses', social: 'Social media accounts', fans: 'Fans', candidates: 'Recruiting candidates', templates: 'Message templates', proofs: 'Social proof' };
const FIELD_TYPES = { text: 'Text', area: 'Long text', number: 'Number', money: 'Money', date: 'Date', check: 'Checkbox' };

function entOf(key) {
  if (ENT[key]) return { key, table: T[key], ...ENT[key] };
  const cs = (S.cfg.custom_sections || []).find((s) => 'cs:' + s.id === key);
  if (cs) return { key, table: T.custom, sec: 'custom', label: 'Record', json: 'data', sectionId: cs.id, fields: (cs.fields || []).map((f) => ({ k: f.key, l: f.label, t: f.type || 'text' })) };
  return null;
}
function fieldsOf(key) {
  const e = entOf(key), ov = (S.cfg.fields || {})[key] || {};
  const base = e.fields.map((f) => ({ ...f, l: (ov[f.k] && ov[f.k].label) || f.l, hidden: !f.req && !!(ov[f.k] && ov[f.k].hidden) }));
  const extra = e.json ? [] : ((S.cfg.custom_fields || {})[key] || []).map((f) => ({ k: f.key, l: f.label, t: f.type || 'text', custom: 1 }));
  return base.concat(extra).filter((f) => !f.hidden);
}
const getV = (ent, row, f) => (f.custom ? (row.custom || {})[f.k] : ent.json ? (row[ent.json] || {})[f.k] : row[f.k]);
function setV(ent, obj, f, v) {
  if (f.custom) obj.custom = { ...(obj.custom || {}), [f.k]: v };
  else if (ent.json) obj[ent.json] = { ...(obj[ent.json] || {}), [f.k]: v };
  else obj[f.k] = v;
  return obj;
}

const S = { phase: 'loading', session: null, profile: null, cfg: mergeCfg(null), data: {}, profiles: [], urls: {}, undo: [], toasts: [], dialog: null, route: parseHash(), saving: 0 };
Object.keys(T).forEach((k) => { S.data[k] = []; });
const subs = new Set();
const bump = () => subs.forEach((f) => f());
function useStore() { const [, f] = useState(0); useEffect(() => { const s = () => f((x) => x + 1); subs.add(s); s(); return () => subs.delete(s); }, []); }

function parseHash() { const p = (location.hash || '#/home').replace(/^#\/?/, '').split('/').map(decodeURIComponent); return { page: p[0] || 'home', a: p[1], b: p[2] }; }
const go = (h) => { location.hash = h; };
window.addEventListener('hashchange', () => { S.route = parseHash(); bump(); window.scrollTo(0, 0); });

const LV = { none: 0, view: 1, edit: 2 };
const lvOf = (t) => (t in LV ? LV[t] : 2);
function secLv(k) {
  const p = S.profile; if (!p || !p.active) return 0;
  if (p.role === 'admin') return 2;
  if (k === 'users' || k === 'settings' || k === 'history') return 0;
  return Math.min(p.role === 'viewer' ? 1 : 2, lvOf(((p.perms || {}).sections || {})[k] || 'edit'));
}
function mdlLv(id) {
  const p = S.profile; if (!p || !p.active) return 0;
  if (p.role === 'admin') return 2;
  const m = (p.perms || {}).models || {};
  return Math.min(p.role === 'viewer' ? 1 : 2, lvOf((id && (m.ids || {})[id]) || m.default || 'edit'));
}
const can = (sec, modelId, need = 2) => (sec === 'social' && modelId === null ? secLv(sec) : Math.min(secLv(sec), mdlLv(modelId))) >= need;
const isAdmin = () => !!S.profile && S.profile.role === 'admin';

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now() + Math.random().toString(16).slice(2));
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDay = (s) => { if (!s) return ''; const p = String(s).slice(0, 10).split('-'); return +p[2] + ' ' + MON[+p[1] - 1]; };
const fmtDate = (s) => (s ? fmtDay(s) + ' ' + String(s).slice(0, 4) : '');
const fmtDT = (s) => (s ? new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const num = (v) => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const fmtNum = (n) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(num(n));
const fmtMoney = (n) => (num(n) < 0 ? '−' : '') + S.cfg.currency + new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Math.abs(num(n)));
const sum = (rows, k = 'amount') => rows.reduce((a, r) => a + num(r[k]), 0);
const modelName = (id) => { const m = S.data.models.find((x) => x.id === id); return m ? m.name : id ? '—' : 'General'; };
const ACCT = ['model', 'company', 'recruitment'];
const acctOf = (a) => a.account_type || 'model';
const acctLabel = (k) => S.cfg.texts['acct_' + k] || k;
const acctOwner = (a) => (acctOf(a) === 'model' ? modelName(a.model_id) : acctLabel(acctOf(a)));
const stageLabel = (k) => { const s = S.cfg.stages.find((x) => x.key === k); return s ? s.label : k; };
const monthKey = (d) => String(d).slice(0, 7);
function weekKey(d) { const x = new Date(d + 'T00:00:00Z'); const wd = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - wd); return x.toISOString().slice(0, 10); }
const ageOf = (b) => { if (!b) return null; const d = new Date(b), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
const slugify = (s) => String(s).toLowerCase().replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field';
const safeName = (n) => String(n).replace(/[^\w.\-]+/g, '_').slice(-80);

function showVal(f, v) {
  if (v == null || v === '') return '';
  switch (f.t) {
    case 'money': return fmtMoney(v);
    case 'percent': return fmtNum(v) + '%';
    case 'number': return fmtNum(v);
    case 'date': return fmtDate(v);
    case 'check': return v ? 'Yes' : 'No';
    case 'model': return modelName(v);
    case 'stage': return stageLabel(v);
    case 'acct': return acctLabel(v);
    case 'tags': return (v || []).join(', ');
    case 'files': return (v || []).length ? (v || []).length + ' belge' : '';
    case 'image': return v ? 'Yes' : '';
    default: return String(v);
  }
}
function downloadCSV(name, headers, rows) {
  const esc = (v) => { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const text = '\ufeff' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = name + '-' + today() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function toast(msg, opt = {}) {
  const t = { id: uid(), msg, type: opt.type || 'ok', action: opt.action, label: opt.label };
  S.toasts.push(t); bump();
  setTimeout(() => { S.toasts = S.toasts.filter((x) => x.id !== t.id); bump(); }, opt.action ? 9000 : 4500);
}
const fail = (e) => { console.error(e); toast(trErr(e), { type: 'err' }); };
function confirmDlg(msg, okLabel = 'Delete') { return new Promise((res) => { S.dialog = { msg, okLabel, res: (v) => { S.dialog = null; bump(); res(v); } }; bump(); }); }
function pushUndo(label, fn, finalize, silent) {
  const u = { label, fn, finalize };
  S.undo.push(u);
  while (S.undo.length > 25) { const old = S.undo.shift(); if (old.finalize) old.finalize(); }
  if (finalize) setTimeout(() => { const i = S.undo.indexOf(u); if (i >= 0) { S.undo.splice(i, 1); finalize(); } }, 120000);
  if (!silent) toast(label, { action: undoLast, label: 'Undo' });
}
async function undoLast() {
  const u = S.undo.pop(); if (!u) return toast('Nothing to undo.');
  try { await u.fn(); toast('Undone: ' + u.label); } catch (e) { fail(e); }
  bump();
}
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); undoLast(); }
});

const META = ['created_at', 'updated_at', 'age_confirmed_at', 'age_confirmed_by', 'prev_followers', 'followers_updated_at'];
const stripMeta = (r) => { const o = { ...r }; META.forEach((k) => delete o[k]); return o; };
const busy = async (p) => { S.saving++; bump(); try { return await p; } finally { S.saving--; bump(); } };
function storeKey(ent) { return ent.json ? 'custom' : ent.key; }

async function createRec(key, row, silent) {
  const ent = entOf(key), sk = storeKey(ent);
  const body = { ...row };
  if (ent.sectionId) body.section_id = ent.sectionId;
  if (ent.newFirst && body.sort_order == null) body.sort_order = -Date.now() / 1000;
  const r = await busy(API.insert(ent.table, body));
  S.data[sk].push(r);
  pushUndo(ent.label + ' added', async () => { await API.remove(ent.table, r.id); S.data[sk] = S.data[sk].filter((x) => x.id !== r.id); }, null, silent);
  bump(); return r;
}
async function patchRec(key, id, changes, silent) {
  const ent = entOf(key), sk = storeKey(ent);
  const old = S.data[sk].find((x) => x.id === id); if (!old) return null;
  const before = {}; Object.keys(changes).forEach((k) => { before[k] = old[k]; });
  const r = await busy(API.update(ent.table, id, changes));
  S.data[sk] = S.data[sk].map((x) => (x.id === id ? r : x));
  pushUndo(ent.label + ' updated', async () => { const b = await API.update(ent.table, id, before); S.data[sk] = S.data[sk].map((x) => (x.id === id ? b : x)); }, null, silent);
  bump(); return r;
}
const CHILDREN = { models: ['deals', 'incomes', 'expenses', 'social', 'fans', 'fan_notes', 'photos'], fans: ['fan_notes'] };
function filesOf(key, row) {
  if (key === 'photos') return [row.path, row.path + '__t.jpg'];
  if (key === 'deals') return (row.docs || []).map((d) => d.path);
  if (key === 'proofs') return row.image_path ? [row.image_path] : [];
  if (key === 'banners') return [row.path];
  if (key === 'models') return row.avatar_path ? [row.avatar_path] : [];
  return [];
}
async function removeRec(key, id, opt = {}) {
  const ent = entOf(key), sk = storeKey(ent);
  const old = S.data[sk].find((x) => x.id === id); if (!old) return false;
  if (!opt.noConfirm) {
    const extra = key === 'models' ? ' The model\'s deals, income, expenses, accounts, fans and photos will be deleted too.' : key === 'fans' ? ' The fan\'s notes will be deleted too.' : '';
    if (!(await confirmDlg(`Delete this record?${extra}`))) return false;
  }
  const kids = {}; let files = filesOf(key, old);
  (CHILDREN[key] || []).forEach((ck) => {
    const fk = key === 'models' ? 'model_id' : 'fan_id';
    kids[ck] = S.data[ck].filter((x) => x[fk] === id);
    kids[ck].forEach((r) => { files = files.concat(filesOf(ck, r)); });
  });
  await busy(API.remove(ent.table, id));
  S.data[sk] = S.data[sk].filter((x) => x.id !== id);
  Object.keys(kids).forEach((ck) => { const ids = new Set(kids[ck].map((r) => r.id)); S.data[ck] = S.data[ck].filter((x) => !ids.has(x.id)); });
  pushUndo(ent.label + ' deleted', async () => {
    const r = await API.insert(ent.table, stripMeta(old)); S.data[sk].push(r);
    for (const ck of (CHILDREN[key] || [])) {
      if (ck === 'fan_notes' && key === 'models') continue;
      const rows = await API.insertMany(T[ck], kids[ck].map(stripMeta)); S.data[ck].push(...rows);
    }
    if (key === 'models' && kids.fan_notes.length) { const rows = await API.insertMany(T.fan_notes, kids.fan_notes.map(stripMeta)); S.data.fan_notes.push(...rows); }
    files = [];
  }, () => { if (files.length) API.removeFiles(files.filter(Boolean)).catch(() => {}); });
  bump(); return true;
}
function sortBetween(list, newIndex, movedId) {
  const others = list.filter((x) => x.id !== movedId);
  const prev = others[newIndex - 1], next = others[newIndex];
  if (prev && next) return (num(prev.sort_order) + num(next.sort_order)) / 2;
  if (prev) return num(prev.sort_order) + 1;
  if (next) return num(next.sort_order) - 1;
  return Date.now() / 1000;
}
async function moveRec(key, list, oldIndex, newIndex) {
  if (oldIndex === newIndex || !list[oldIndex]) return;
  const row = list[oldIndex];
  try { await patchRec(key, row.id, { sort_order: sortBetween(list, newIndex, row.id) }, true); } catch (e) { fail(e); }
}

let cfgTimer = null, cfgBefore = null;
function setCfg(mut, label) {
  if (!cfgBefore) cfgBefore = JSON.stringify(S.cfg);
  const next = JSON.parse(JSON.stringify(S.cfg)); mut(next); S.cfg = next; applyTheme(); bump();
  clearTimeout(cfgTimer);
  cfgTimer = setTimeout(async () => {
    const before = JSON.parse(cfgBefore); cfgBefore = null;
    try {
      await busy(API.update('emp_config', 1, { data: S.cfg })); cacheCfg();
      pushUndo(label || 'Settings updated', async () => { await API.update('emp_config', 1, { data: before }); S.cfg = mergeCfg(before); applyTheme(); cacheCfg(); }, null, true);
    } catch (e) { fail(e); }
  }, 700);
}
function applyTheme() {
  const c = S.cfg.colors, st = document.documentElement.style;
  st.setProperty('--bg', c.bg); st.setProperty('--panel', c.panel); st.setProperty('--gold', c.gold); st.setProperty('--text', c.text); st.setProperty('--muted', c.muted);
  document.title = S.cfg.title;
}
function cacheCfg() { try { localStorage.setItem('emp_theme', JSON.stringify({ title: S.cfg.title, brand: S.cfg.brand, subtitle: S.cfg.subtitle, colors: S.cfg.colors, texts: { login_note: S.cfg.texts.login_note } })); } catch (_) { /* storage off */ } }
try { const c = JSON.parse(localStorage.getItem('emp_theme') || 'null'); if (c) { S.cfg = mergeCfg(c); } } catch (_) { /* ignore */ }
applyTheme();

function pickFiles(accept, multiple) {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept || ''; i.multiple = !!multiple;
    i.onchange = () => res(Array.from(i.files || [])); i.click();
  });
}
async function makeThumb(file, size = 520) {
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, size / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8));
  } catch (_) { return null; }
}
async function uploadTo(folder, file) {
  const ext = (file.name.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase();
  return busy(API.upload(`${folder}/${uid()}${ext}`, file));
}
function useUrls(paths) {
  const [, f] = useState(0);
  const list = paths.filter(Boolean), key = list.join('|');
  useEffect(() => {
    const miss = list.filter((p) => !(S.urls[p] && S.urls[p].exp > Date.now()));
    if (!miss.length) return;
    let live = true;
    API.urls(miss).then((m) => { miss.forEach((p) => { S.urls[p] = { url: m[p] || null, exp: Date.now() + 50 * 60000 }; }); if (live) f((x) => x + 1); }).catch(() => {});
    return () => { live = false; };
  }, [key]);
  return (p) => (p && S.urls[p] ? S.urls[p].url : null);
}
async function openFile(path) { try { const m = await API.urls([path]); if (m[path]) window.open(m[path], '_blank', 'noopener'); else toast('Could not open the file.', { type: 'err' }); } catch (e) { fail(e); } }

async function loadAll() {
  const keys = Object.keys(T);
  const res = await Promise.all(keys.map((k) => API.list(T[k]).catch((e) => { console.warn(k, e); return []; })));
  keys.forEach((k, i) => { S.data[k] = res[i]; });
  if (isAdmin()) S.profiles = await API.list('emp_profiles', 'created_at');
}
async function boot(session) {
  S.session = session;
  if (!session) {
    S.profile = null;
    try { S.phase = (await API.setupNeeded()) ? 'setup' : 'login'; } catch (e) { S.phase = 'login'; }
    return bump();
  }
  try {
    const p = await API.get('emp_profiles', session.user.id);
    if (!p) {
      if (await API.setupNeeded()) { S.phase = 'claim'; return bump(); }
      S.phase = 'denied'; return bump();
    }
    if (!p.active) { S.phase = 'denied'; return bump(); }
    S.profile = p; S.phase = 'booting'; bump();
    const c = await API.get('emp_config', 1);
    S.cfg = mergeCfg(c && c.data); applyTheme(); cacheCfg();
    await loadAll();
    S.phase = 'app'; API.touchLogin();
  } catch (e) { fail(e); S.phase = 'login'; }
  bump();
}
