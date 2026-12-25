// What lessons and the memory schedule tell each other, and what a lesson remembers about itself when you leave it.
// No imports from core.js: core.js reads `fades` from here.
import * as store from './store.js';
import { report, dueList, settled } from './srs.js';
import { facts, risk } from './forget.js';
const { state } = store;

/* ---------- one schedule for lessons and cards ---------- */
// Older words a stop should bring back, most urgent first. A chapter's own words are left to the chapter.
export const dueFor = (unitId, byKey, n = 8) => dueList(state.cards, Date.now(), { n, skip: k => !byKey[k] || byKey[k].u === unitId });
// This chapter's own words that a night has passed over and that are not safe yet, longest ago first
export const warmFor = (unitId, byKey) => Object.entries(state.cards).filter(([k, c]) => byKey[k]?.u === unitId && c.t && store.today(c.t) < store.today() && !settled(c)).sort((a, b) => a[1].t - b[1].t).map(([k]) => k);
// recalled on two separate days
export const known = k => settled(state.cards[k]);
// One first try at a word. made: it was built, typed, written or said (not picked from choices), with no hint.
// how: { sec, flags, pick } of that try. The form kept is that of the first miss, else of the last answer.
export function mark(tally, k, ok, made, form, how = {}) {
  if (k == null) return;
  const t = tally[k] ||= { miss: false, made: false, n: 0 };
  t.n++; const first = !ok && !t.miss; if (!ok) t.miss = true; else if (made) t.made = true;
  if (first || !t.miss) { t.form = form; t.sec = how.sec; } t.flags = (t.flags || 0) | (how.flags || 0); if (first && how.pick) t.pick = how.pick;
}
// a right answer when the word came back after a miss
export const regain = (tally, k) => { const t = k != null && tally[k]; if (t?.miss) t.after = Math.min(3, (t.after || 0) + 1); };
// how likely the word was to be missed just before it was asked, in percent, kept with the answer so that the guess can be checked
export const before = (k, now = Date.now()) => { const c = state.cards[k]; return c?.s > 0 ? Math.round(100 * risk(c, now, facts(state.log.filter(r => r[0] === k), null, state.looks[k]?.t))) : null; };
// When a stop ends: one report per word it tested. Words just taught get their card here even if nothing else was asked.
export function commit(tally, taught = [], secs = 0) {
  const now = Date.now(), out = [];
  for (const k of new Set([...taught, ...Object.keys(tally)])) {
    const res = tally[k] || { miss: false, made: false }, old = state.cards[k], p = before(k, now), r = report(old, res, now);
    state.cards[k] = r.card; out.push({ k, ...r, fresh: !old });
    store.logReview?.({ k, t: now, g: r.grade, gap: old ? Math.round((now - old.t) / 864e5 * 10) / 10 : 0, form: res.form || 'lesson', sec: res.sec ?? secs, risk: p, flags: (res.flags || 0) | (res.after || 0) << 6, pick: res.pick });
  }
  return out;
}

/* ---------- pinyin fades word by word ---------- */
// A word recalled on two separate days loses its pinyin in full sentences; a tap still shows it. state.opt.fade 'off' keeps it all.
export const fades = k => k != null && settled(state.cards[k]);
export function paintFade() { document.body.classList.toggle('py-all', state.opt.fade === 'off'); }
if (typeof document !== 'undefined') paintFade();

/* ---------- a good place to stop for today ---------- */
const REST = 'pomron.rest';
export const stopsToday = () => { const d = store.today(); return Object.entries(state.done).filter(([k, v]) => k.includes('.') && v?.t && store.today(v.t) === d).length; };
// Once a day, after the fourth stop: true the first time it is asked for that day.
export function restNow() {
  try { const d = store.today(); if (stopsToday() < 4 || localStorage.getItem(REST) === d) return false; localStorage.setItem(REST, d); return true; } catch { return false; }
}

/* ---------- leaving and coming back ---------- */
// Each stop keeps its own place: the steps (plain JSON), how far, the score and what was missed. Kept for the five stops
// touched last, for three weeks, and only while the chapter's content is the one the steps were made from.
const KEEP = 'pomron.resume4', AGE = 21 * 864e5;
const all = () => { try { return JSON.parse(localStorage.getItem(KEEP) || '{}') || {}; } catch { return {}; } };
const put = o => { try { localStorage.setItem(KEEP, JSON.stringify(o)); } catch { /* storage may be blocked or full */ } };
// a short fingerprint of the chapter and of the course shape
export function stamp(unit, version) {
  const s = JSON.stringify(unit); let h = 5381;
  for (let i = 0; i < s.length; i += 1 + (s.length >> 12)) h = (h * 33 ^ s.charCodeAt(i)) >>> 0;
  return `${version}.${s.length}.${h.toString(36)}`;
}
export function stash(id, sig, data) {
  const o = all(); o[id] = { ...data, sig, t: Date.now() };
  const ids = Object.keys(o).sort((a, b) => o[b].t - o[a].t); ids.slice(5).forEach(k => delete o[k]);
  put(o);
}
export function stashed(id, sig) {
  const o = all(), r = o[id];
  if (!r) return null;
  if ((sig && r.sig !== sig) || Date.now() - r.t > AGE || !Array.isArray(r.q) || !(r.i > 0) || r.i >= r.q.length) { if (sig) { delete o[id]; put(o); } return null; }
  return r;
}
export function unstash(id) { const o = all(); if (o[id]) { delete o[id]; put(o); } }
// the stop left most recently, and whether a given stop has a place saved (the path's labels)
export const lastLeft = () => { const o = all(), now = Date.now(); return Object.keys(o).filter(k => o[k].i > 0 && !k.startsWith('z-') && now - o[k].t < AGE).sort((a, b) => o[b].t - o[a].t)[0] || null; };
export const hasPlace = id => !!stashed(id);
