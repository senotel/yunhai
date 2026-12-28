// Progress lives in this browser, and also in the artifact's private per-person store when hosted there.
// Everything merges by "latest wins" per card and per lesson, so two devices never erase each other.
import { extra, takeExtra, eraseExtra } from './activity.js';
const KEY = 'pomron.v1';
// sets: the learner's own card sets, { id: { name, t, items: [word key, or { id, f, p, m } for a card of their own], gone } }
// hints: the learner's own memory line for a stubborn word, { word key: { h, t } }
// looks: when a word already learned was last tapped in a sentence for its meaning, and on how many occasions, { word key: { t, n } }
// tags: how well the learner says a word is held, { word key: { v: 0 strong, 1 fading, 2 lost, t, p } } (js/tag-chip.js)
// dates: the learner's own calendar, { id: { id, kind: 'exam' | 'trip' | 'holiday' | 'own', name, d: 'YYYY-MM-DD', to, place, level, t, gone } }.
//   Dates are plain calendar days, never moments: an exam on 9 January is on 9 January in every time zone. They are plans, not progress, so an erase keeps them.
// day1: the first day this learner ever used the app, 'YYYY-MM-DD', written once and only ever moved earlier
// epoch: when progress was last erased; anything written before it is ignored, so an erase holds on every device
const blank = () => ({ cards: {}, done: {}, stars: {}, days: {}, sets: {}, hints: {}, looks: {}, tags: {}, gram: {}, dates: {}, day1: '', log: [], epoch: 0, opt: { show: 'new', sound: 'on', speed: 1, size: 'm', count: 20, mode: 'auto', m2: 1, t: 0 } });
export const state = blank();
// Every review, newest last, as [word, time, grade, days since the last review, form, seconds, predicted risk %, flags, the word picked by mistake]: what the memory figures are worked out from.
const LOG = 20000;
export function logReview({ k, t = Date.now(), g, gap = 0, form = '', sec = 0, risk, flags, pick }) { const r = [k, t, g, +(+gap).toFixed(1), form, +(+sec).toFixed(1)]; if (risk != null) r.push(risk, flags | 0); if (pick) r.push(pick); state.log.push(r); if (state.log.length > LOG) state.log.splice(0, state.log.length - LOG); }
// a word already learned was looked up in a sentence: a sign that it did not come to mind. Once in twelve hours, never for one just learned.
export function looked(k, now = Date.now()) { const c = state.cards[k], l = state.looks[k]; if (!(c?.s > 0) || now - c.t < 432e5 || (l && now - l.t < 432e5)) return; state.looks[k] = { t: now, n: (l?.n || 0) + 1 }; save(); }
let remote = null, timer = 0;
const DAYKEY = /^\d{4}-\d\d-\d\d$/;
const sent = {};
export const sync = { mode: 'browser' };

export function merge(into, from) {
  if (!from || typeof from !== 'object') return into;
  // the calendar and the first day are kept through an erase, so they merge before the epoch is looked at
  for (const [k, v] of Object.entries(from.dates || {}))
    if (v && v.t > 0 && DAYKEY.test(v.d) && (!into.dates[k] || into.dates[k].t < v.t)) into.dates[k] = v;
  if (DAYKEY.test(from.day1) && (!into.day1 || from.day1 < into.day1)) into.day1 = from.day1;
  const fe = +from.epoch || 0;
  if (fe < into.epoch) return into;
  if (fe > into.epoch) { for (const k of ['cards', 'done', 'stars', 'days', 'sets', 'hints', 'looks', 'tags', 'gram']) into[k] = {}; into.log = []; into.epoch = fe; }
  if (Array.isArray(from.log) && from.log.length) {
    const seen = new Set(into.log.map(r => r[0] + r[1])), add = from.log.filter(r => Array.isArray(r) && !seen.has(r[0] + r[1]));
    if (add.length) into.log = [...into.log, ...add].sort((a, b) => a[1] - b[1]).slice(-LOG);
  }
  for (const [k, v] of Object.entries(from.gram || {}))
    if (v && v.t > 0 && (!into.gram[k] || into.gram[k].t < v.t)) into.gram[k] = v;
  for (const [k, v] of Object.entries(from.sets || {}))
    if (v && v.t > 0 && (!into.sets[k] || into.sets[k].t < v.t)) into.sets[k] = v;
  for (const [k, v] of Object.entries(from.hints || {}))
    if (v && v.t > 0 && (!into.hints[k] || into.hints[k].t < v.t)) into.hints[k] = v;
  for (const [k, v] of Object.entries(from.looks || {}))
    if (v && v.t > 0 && (!into.looks[k] || into.looks[k].t < v.t)) into.looks[k] = v;
  for (const [k, v] of Object.entries(from.tags || {}))
    if (v && v.t > 0 && (!into.tags[k] || into.tags[k].t < v.t)) into.tags[k] = v;
  for (const [k, c] of Object.entries(from.cards || {}))
    if (c && c.t > 0 && c.s > 0 && (!into.cards[k] || into.cards[k].t < c.t)) into.cards[k] = c;
  for (const [k, v] of Object.entries(from.done || {}))
    if (v && (!into.done[k] || into.done[k].t < v.t)) into.done[k] = v;
  for (const [k, v] of Object.entries(from.stars || {}))
    if (v && (!into.stars[k] || into.stars[k].t < v.t)) into.stars[k] = v;
  for (const [k, v] of Object.entries(from.days || {})) into.days[k] = Math.max(into.days[k] || 0, v | 0);
  if (from.opt && (from.opt.t || 0) > (into.opt.t || 0)) Object.assign(into.opt, from.opt);
  return into;
}

try { merge(state, JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { /* storage may be blocked */ }

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { sync.mode = remote ? sync.mode : 'none'; }
  clearTimeout(timer);
  if (remote) timer = setTimeout(push, 1500);
}

// Cards ask by how well each word is held unless the learner has chosen a mode since that became the default
if (!state.opt.m2) { state.opt.mode = 'auto'; state.opt.m2 = 1; }
// pinyin on new words only became the way everyone starts: whoever still had the old starting point moves over, once
if (!state.opt.sn) { if (state.opt.show === 'both') state.opt.show = 'new'; state.opt.sn = 1; }
// settings saved by the first version
if (state.opt.pinyin) { if (state.opt.pinyin === 'off') state.opt.show = 'zh'; ['pinyin', 'rate', 'dir', 'fresh'].forEach(k => delete state.opt[k]); }

// One document per theme keeps each well under the size cap.
function docs() {
  const e = state.epoch, out = { meta: { epoch: e, days: state.days, opt: state.opt, stars: state.stars, done: state.done }, sets: { epoch: e, sets: state.sets, hints: state.hints, looks: state.looks, tags: state.tags, gram: state.gram, dates: state.dates, day1: state.day1 } };
  out.extra = extra();
  for (let i = 0; i < state.log.length || (e && i < LOG); i += 2500) out['log' + i / 2500] = { epoch: e, log: state.log.slice(i, i + 2500) };
  // after an erase every document is written again, the empty ones too
  if (e) for (let i = 0; i < 16; i++) out['cards' + i] = { epoch: e, cards: {} };
  for (const [k, c] of Object.entries(state.cards)) {
    const id = 'cards' + (k.charCodeAt(0) % 16);
    (out[id] ||= { epoch: e, cards: {} }).cards[k] = c;
  }
  return out;
}

let pushing = false;
async function push() {
  if (pushing) { timer = setTimeout(push, 1000); return; }
  pushing = true;
  try {
    for (const [id, body] of Object.entries(docs())) {
      const json = JSON.stringify(body);
      if (sent[id] === json) continue;
      await remote.doc(id).set({ json });
      sent[id] = json;
    }
    sync.mode = 'account';
  } catch { sync.mode = 'browser'; }
  pushing = false;
}

export async function connect(onChange) {
  try {
    if (!self.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const col = db.collection('data/users/' + id);
    const snap = await col.get();
    for (const d of snap.docs) { try { const x = JSON.parse(d.data().json); merge(state, x); takeExtra(x); } catch { /* skip a bad document */ } }
    remote = col;
    sync.mode = 'account';
    save();
    onChange();
  } catch { /* stay on browser storage */ }
}
addEventListener('visibilitychange', () => { if (document.hidden && remote) { clearTimeout(timer); push(); } });

export const today = (t = Date.now()) => {
  const d = new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
// A stop is finished. done[id] = { t: when last finished, s: best score, g: 1 and gt: when, once it was passed again on a later day }.
// The second pass only counts from the next day on: the same day adds little to memory. A counted pass makes the stop "strong".
export function stopDone(id, score, now = Date.now()) {
  const old = state.done[id], counted = !!old && !old.g && score >= 60 && today(old.t) !== today(now);
  state.done[id] = { ...old, t: now, s: Math.max(score, old?.s || 0), ...(counted ? { g: 1, gt: now } : {}) };
  return { counted };
}
// whether passing this finished stop again today would count
export const repeatCounts = (id, now = Date.now()) => { const d = state.done[id]; return !!d && !d.g && today(d.t) !== today(now); };
// The first day: the earliest dated thing in what is saved (a day with steps, a finished stop, a review). Found once, then kept.
export function firstDay() {
  const ts = [...Object.values(state.done).map(d => d?.t), ...Object.values(state.cards).map(c => c?.t), state.log[0]?.[1]].filter(t => t > 1e12);
  const c = [state.day1, ...Object.keys(state.days).filter(k => state.days[k] > 0 && DAYKEY.test(k)), ts.length ? today(Math.min(...ts)) : ''].filter(Boolean).sort()[0] || '';
  if (c && c !== state.day1) { state.day1 = c; save(); }
  return state.day1;
}
export function countReview() { state.days[today()] = (state.days[today()] || 0) + 1; if (!state.day1) state.day1 = today(); }
export function setOption(k, v) { state.opt[k] = v; state.opt.t = Date.now(); save(); }

// lessons and courses made in Discover live in a place of their own (js/made.js); a backup carries them too
const MADE = 'yunhai.made', made = () => { try { return JSON.parse(localStorage.getItem(MADE)) || {}; } catch { return {}; } };
export const exportCode = () => JSON.stringify({ ...state, ...extra(), made: made() });
export function importCode(text) {
  const data = JSON.parse(text);
  if (!data || typeof data.cards !== 'object' || typeof data.done !== 'object') throw new Error('not a Yunhai backup');
  // a backup made before an erase is still wanted when it is restored by hand
  merge(state, { ...data, epoch: state.epoch }); takeExtra(data, true);
  if (data.made && typeof data.made === 'object') { const m = made(); for (const k of ['items', 'liked', 'film']) m[k] = { ...data.made[k], ...m[k] }; try { localStorage.setItem(MADE, JSON.stringify(m)); dispatchEvent(new Event('yh:made')); } catch { /* storage may be blocked */ } }
  save();
}
// Erase progress here and, through the epoch, everywhere this account is signed in. Settings stay.
export function eraseAll() {
  for (const k of ['cards', 'done', 'stars', 'days', 'sets', 'hints', 'looks', 'tags']) state[k] = {};
  state.log = [];
  state.epoch = Date.now();
  eraseExtra(state.epoch);
  try { ['pomron.recent', 'yunhai.week', 'yunhai.month', 'yunhai.asked'].forEach(k => localStorage.removeItem(k)); } catch { /* storage may be blocked */ }
  save();
}

// "Reduce motion" in Settings counts exactly like the system setting, for style sheets (data-calm) and for scripts that ask.
const mm = globalThis.matchMedia?.bind(globalThis);
if (mm) globalThis.matchMedia = q => { const m = mm(q); return /prefers-reduced-motion/.test(q) && state.opt.calm ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : m; };
