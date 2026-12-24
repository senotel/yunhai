// The activity record: what was done on each day, kept on this device under pomron.activity, and the words the learner
// says they already know, under pomron.known. Nothing here imports the store, so the store can import this.
//   activity = { v: 1, epoch, dev: this device's short id, since: the first day recording ran,
//     days: { 'YYYY-MM-DD': { <dev>: { s: seconds of real study, nw: new words, w: [their keys, 40 at most],
//       rv: [again, hard, good, easy] card reviews, sk: { l|r|s|w: [right, wrong] } answers by skill, st: stops finished, tl: { tool: sessions } } } } }
// Every device only ever adds to its own counters, so two devices merge by taking the larger figure per device and adding the devices up:
// nothing is counted twice and nothing is lost, in whatever order the copies meet.
//   known = { v: 1, epoch, lv: { '1': t | -t }, w: { word: t | -t } }   a level ticked whole, single words; a negative time means taken back
// Days before `since` are worked out from what the saved state already holds (reviews, finished stops, steps) and are marked est: true.
// They never carry study time, skills or tools: those were not being measured, and nothing is invented.
export const AKEY = 'pomron.activity', KKEY = 'pomron.known', VERSION = 1;
const DAYKEY = /^\d{4}-\d\d-\d\d$/, SK = ['l', 'r', 's', 'w'];
export const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export const blankActivity = () => ({ v: VERSION, epoch: 0, dev: '', since: '', days: {} });
export const blankKnown = () => ({ v: VERSION, epoch: 0, lv: {}, w: {} });
const blankRec = () => ({ s: 0, nw: 0, w: [], rv: [0, 0, 0, 0], sk: {}, st: 0, tl: {} });
const num = x => (x > 0 && isFinite(x) ? +x : 0);

/* ---------- skills ---------- */
// Which skill a step of a lesson, or a tool, exercises. The four words themselves are accepted as they are.
const BY = { listening: 'l', reading: 'r', speaking: 's', writing: 'w',
  pairs: 'l', listen: 'l', hear: 'l', gist: 'l', chat: 'l', reply: 'l', tones: 'l', dialogue: 'l',
  speak: 's', say: 's', write: 'w', type: 'w', spell: 'w', order: 'w', grammar: 'w',
  meaning: 'r', cloze: 'r', picword: 'r', caption: 'r', note: 'r', read: 'r', match: 'r', story: 'r' };
export const skillOf = (type, stop = '') => BY[type] || (stop === 'listening' || stop === 'dialogue' ? 'l' : stop === 'speaking' ? 's' : stop === 'writing' ? 'w' : 'r');

/* ---------- merging ---------- */
function mergeRec(a, b) {
  if (!b || typeof b !== 'object') return a;
  a.s = Math.max(a.s, num(b.s)); a.nw = Math.max(a.nw, num(b.nw)); a.st = Math.max(a.st, num(b.st));
  if (Array.isArray(b.w) && b.w.length > a.w.length) a.w = b.w.filter(x => typeof x === 'string').slice(0, 40);
  if (Array.isArray(b.rv)) a.rv = a.rv.map((x, i) => Math.max(x, num(b.rv[i])));
  for (const k of SK) if (Array.isArray(b.sk?.[k])) a.sk[k] = [0, 1].map(i => Math.max(a.sk[k]?.[i] || 0, num(b.sk[k][i])));
  for (const [k, v] of Object.entries(b.tl || {})) a.tl[k] = Math.max(a.tl[k] || 0, num(v));
  return a;
}
export function mergeActivity(into, from) {
  if (!from || typeof from !== 'object' || from.v > VERSION) return into;   // a newer shape is left alone, never half read
  const fe = +from.epoch || 0;
  if (fe < (into.epoch || 0)) return into;
  if (fe > (into.epoch || 0)) { into.days = {}; into.since = ''; into.epoch = fe; }
  if (DAYKEY.test(from.since) && (!into.since || from.since < into.since)) into.since = from.since;
  for (const [day, devs] of Object.entries(from.days || {})) {
    if (!DAYKEY.test(day) || !devs || typeof devs !== 'object') continue;
    for (const [dev, rec] of Object.entries(devs)) if (/^[a-z0-9]{2,8}$/.test(dev)) mergeRec((into.days[day] ||= {})[dev] ||= blankRec(), rec);
  }
  return into;
}
export function mergeKnown(into, from) {
  if (!from || typeof from !== 'object' || from.v > VERSION) return into;
  const fe = +from.epoch || 0;
  if (fe < (into.epoch || 0)) return into;
  if (fe > (into.epoch || 0)) { into.lv = {}; into.w = {}; into.epoch = fe; }
  for (const f of ['lv', 'w']) for (const [k, t] of Object.entries(from[f] || {}))
    if (typeof t === 'number' && t && Math.abs(t) > Math.abs(into[f][k] || 0)) into[f][k] = t;
  return into;
}

/* ---------- reading the record ---------- */
// one day, all devices added up
export function dayTotal(A, day) {
  const out = blankRec(); let any = false;
  for (const r of Object.values(A.days?.[day] || {})) {
    any = true; out.s += num(r.s); out.nw += num(r.nw); out.st += num(r.st); out.w = [...new Set([...out.w, ...(r.w || [])])];
    out.rv = out.rv.map((x, i) => x + num(r.rv?.[i]));
    for (const k of SK) if (r.sk?.[k]) out.sk[k] = [0, 1].map(i => (out.sk[k]?.[i] || 0) + num(r.sk[k][i]));
    for (const [k, v] of Object.entries(r.tl || {})) out.tl[k] = (out.tl[k] || 0) + num(v);
  }
  return any ? out : null;
}
// What the saved state says about each day: reviews and how they went (the review log), a word's first review, stops by the day
// they were last finished. Used only for days before recording began.
export function derived(state) {
  const out = {}, at = k => out[k] ||= { ...blankRec(), est: true }, first = new Set();
  for (const r of state?.log || []) {
    if (!Array.isArray(r) || !(r[1] > 1e12)) continue;
    const d = at(dayKey(r[1])), g = Math.min(4, Math.max(1, r[2] | 0));
    d.rv[g - 1]++;
    if (!first.has(r[0])) { first.add(r[0]); if (!(r[3] >= 1)) { d.nw++; if (d.w.length < 40) d.w.push(r[0]); } }
  }
  for (const [id, d] of Object.entries(state?.done || {})) if (id.includes('.') && !id.startsWith('rv.') && d?.t > 1e12) at(dayKey(d.t)).st++;
  return out;
}
// Every day there is anything to say about, oldest first: { day, s, nw, w, rv, sk, st, tl, steps, est }.
export function days(A, state) {
  const old = derived(state), keys = new Set([...Object.keys(A.days || {}), ...Object.keys(old), ...Object.keys(state?.days || {}).filter(k => DAYKEY.test(k) && state.days[k] > 0)]);
  return [...keys].sort().map(day => {
    const live = dayTotal(A, day), est = !live || !A.since || day < A.since;
    return { day, ...(est ? old[day] || blankRec() : live), steps: state?.days?.[day] | 0, est };
  });
}
export const sum = (rows, f) => rows.reduce((a, r) => a + (f(r) || 0), 0);
export const skill = (rows, k) => { const r = sum(rows, d => d.sk?.[k]?.[0]), w = sum(rows, d => d.sk?.[k]?.[1]); return { right: r, n: r + w, pct: r + w ? Math.round(100 * r / (r + w)) : null }; };
export const minutes = sec => Math.round(sec / 60);
export const span = sec => { const m = Math.round(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };

/* ---------- known words ---------- */
// level: Map word -> level key ('1' … '6', '7-9'). A word is known when ticked itself, or its level is ticked and it was not taken back.
export const isKnown = (K, word, level) => { const t = K.w[word]; return t ? t > 0 : (K.lv[level?.get?.(word) ?? level] || 0) > 0; };
export function setKnown(K, word, on, now = Date.now()) { K.w[word] = on ? now : -now; return K; }
// ticking a level whole forgets the single words in it, so the tick means what it says
export function setLevel(K, lv, on, words = [], now = Date.now()) { K.lv[lv] = on ? now : -now; for (const w of words) delete K.w[w]; return K; }

/* ---------- this device ---------- */
const hasLS = typeof localStorage !== 'undefined';
const read = (k, blank, merge) => { const o = blank(); try { if (hasLS) merge(o, JSON.parse(localStorage.getItem(k) || 'null')); } catch { /* storage may be blocked */ } return o; };
export const A = read(AKEY, blankActivity, (o, f) => { mergeActivity(o, f); if (f?.dev) o.dev = f.dev; });
export const K = read(KKEY, blankKnown, mergeKnown);
if (!/^[a-z0-9]{4}$/.test(A.dev)) A.dev = Math.random().toString(36).slice(2, 6).padEnd(4, '0');
let dirty = false, wrote = 0;
export function keepActivity(force = false) {
  if (!dirty && !force) return; dirty = false; wrote = Date.now();
  try { if (hasLS) localStorage.setItem(AKEY, JSON.stringify(A)); } catch { /* the record lasts until the page closes */ }
}
export function keepKnown() { try { if (hasLS) localStorage.setItem(KKEY, JSON.stringify(K)); } catch { /* as above */ } globalThis.dispatchEvent?.(new Event('yh:known')); }
const mine = (now = Date.now()) => { const d = dayKey(now); if (!A.since) A.since = d; dirty = true; return (A.days[d] ||= {})[A.dev] ||= blankRec(); };
const soon = () => { if (Date.now() - wrote > 4000) keepActivity(); };

/* ---------- what the app tells us ---------- */
// One answer in a lesson or a tool. type: the step's type, a tool's name, or a skill word. Never throws.
export function noteAnswer(type, ok, stop = '') { try { const r = mine(), k = skillOf(type, stop); (r.sk[k] ||= [0, 0])[ok ? 0 : 1]++; touch(); soon(); } catch { /* the record is never worth an error */ } }
export function noteTool(name, n = 1) { try { const r = mine(); r.tl[name] = (r.tl[name] || 0) + n; soon(); } catch { /* as above */ } }

/* ---------- what we see for ourselves ---------- */
// Study time counts only while the page is visible and was touched in the last 60 seconds.
const IDLE = 60e3, TICK = 5000;
let lastTouch = 0, lastTick = 0, seen = null, S = null;
const touch = () => { lastTouch = Date.now(); };
export const active = (now, touched, hidden) => !hidden && now - touched < IDLE;
// The saved state is read, never written. Only things that happened since the last look (two minutes at most) are counted,
// so progress arriving from another device is not counted here a second time: that device kept its own record.
export function look(state, now = Date.now(), tools = null) {
  if (!state) return;
  const from = Math.max(seen?.t || 0, now - 12e4), cards = Object.keys(state.cards || {}).length, log = state.log?.length || 0;
  if (!seen) { seen = { t: now, cards, log, tools: tools || {} }; return; }
  if (cards > seen.cards) for (const [k, c] of Object.entries(state.cards)) if (c?.n === 1 && c.t > from) { const r = mine(now); if (!r.w.includes(k)) { r.nw++; if (r.w.length < 40) r.w.push(k); } }
  if (log !== seen.log) for (let i = log - 1; i >= 0 && state.log[i][1] > from; i--) mine(now).rv[Math.min(4, Math.max(1, state.log[i][2] | 0)) - 1]++;
  for (const [id, d] of Object.entries(state.done || {})) if (d?.t > from && d.t <= now && id.includes('.') && !id.startsWith('rv.')) mine(now).st++;
  if (tools) { for (const [k, v] of Object.entries(tools)) if (v > (seen.tools[k] || 0)) { const r = mine(now); r.tl[k] = (r.tl[k] || 0) + v - (seen.tools[k] || 0); } seen.tools = tools; }
  seen.t = now; seen.cards = cards; seen.log = log;
}
const toolCounts = () => { try { return JSON.parse(localStorage.getItem('pomron.tools') || '{}').n || {}; } catch { return {}; } };
function tick() {
  const now = Date.now(), dt = Math.min(now - lastTick, TICK * 1.5); lastTick = now;
  if (active(now, lastTouch, document.hidden)) mine(now).s += Math.round(dt / 100) / 10;
  look(S, now, toolCounts()); soon();
}
// Called once by the app with the saved state. Safe to call again.
export function startActivity(state) {
  if (S || typeof document === 'undefined') { S = state || S; return; }
  S = state; lastTick = Date.now(); look(S, lastTick, toolCounts());
  for (const e of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(e, touch, { passive: true, capture: true });
  setInterval(tick, TICK);
  const flush = () => { if (document.hidden) { tick(); keepActivity(); } else { lastTick = Date.now(); } };
  document.addEventListener('visibilitychange', flush); addEventListener('pagehide', () => keepActivity());
}

/* ---------- for the store: backup, restore, sync, erase ---------- */
export const extra = () => ({ activity: A, known: K });
// byHand: a backup restored by hand is wanted even when it was made before an erase (as the store's importCode does)
export function takeExtra(data, byHand = false) {
  if (!data || typeof data !== 'object') return;
  const at = (x, e) => byHand && x && typeof x === 'object' ? { ...x, epoch: e } : x;
  mergeActivity(A, at(data.activity, A.epoch)); mergeKnown(K, at(data.known, K.epoch));
  keepActivity(true); keepKnown();
}
export function eraseExtra(epoch = Date.now()) { mergeActivity(A, { v: VERSION, epoch, days: {} }); mergeKnown(K, { v: VERSION, epoch }); seen = null; keepActivity(true); keepKnown(); }
