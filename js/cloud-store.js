// What Cloud remembers on this device, under one key (pomron.cloud) and nowhere else: the translator's mode, history and saved
// lines; stars and "I know this word" for dictionary words that are not course words; recent look-ups.
// Course words keep their stars with the course (state.stars), so nothing a learner starred before is lost.
const KEY = 'pomron.cloud';
const BLANK = { v: 3, mode: 'casual', py: true, from: 'en', to: 'zh', hist: [], saved: [], stars: {}, known: {}, recent: [], seen: [] };
const mem = typeof localStorage === 'undefined' ? null : localStorage;
const read = () => { try { const o = JSON.parse(mem?.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
import { K, setKnown, keepKnown } from './activity.js';
export const C = { ...BLANK, ...read() };
if (mem?.getItem(KEY) && !(read().v >= 3)) { C.v = 3; C.mode = 'casual'; }   // the way people talk to each other is the first choice, for those who were here before too
for (const k of ['hist', 'saved', 'recent', 'seen']) if (!Array.isArray(C[k])) C[k] = [];
for (const k of ['stars', 'known']) if (!C[k] || typeof C[k] !== 'object') C[k] = {};
export const keep = () => { try { mem?.setItem(KEY, JSON.stringify(C)); } catch { /* storage may be blocked: it lasts until the page closes */ } };

/* ---------- translator ---------- */
const same = (a, b) => a.text.trim().toLowerCase() === b.text.trim().toLowerCase() && a.mode === b.mode && (a.sense || '') === (b.sense || '');
// newest first, one entry for the same words in the same mode, at most 60
export function remember(item, now = Date.now()) {
  const it = { text: item.text.trim(), mode: item.mode, zh: item.zh || '', t: now, ...(item.sense ? { sense: item.sense } : {}) };
  if (!it.text) return C.hist;
  C.hist = [it, ...C.hist.filter(x => !same(x, it))].slice(0, 60); keep(); return C.hist;
}
export const isSaved = it => C.saved.some(x => same(x, it));
export function toggleSaved(item, now = Date.now()) {
  const it = { text: item.text.trim(), mode: item.mode, zh: item.zh || '', t: now, ...(item.sense ? { sense: item.sense } : {}) }, on = !isSaved(it);
  C.saved = on ? [it, ...C.saved].slice(0, 200) : C.saved.filter(x => !same(x, it)); keep(); return on;
}
export const clearHistory = () => { C.hist = []; keep(); };

/* ---------- words outside the course ---------- */
// "I know this word" lives in the learner's own list of known words (js/activity.js), so Progress and the Dictionary always agree
for (const w in C.known) if (!K.w[w]) { setKnown(K, w, true, C.known[w]); keepKnown(); }
export const flag = (set, w) => set === 'known' ? (K.w[w] || 0) > 0 : !!C[set][w];
export function setFlag(set, w, on, now = Date.now()) { if (set === 'known') { setKnown(K, w, on, now); keepKnown(); } if (on) C[set][w] = now; else delete C[set][w]; keep(); return on; }
// the words a learner has marked as known here, newest first: the Progress tab may count them
export const knownWords = () => Object.entries(K.w).filter(([, t]) => t > 0).sort((a, b) => b[1] - a[1]).map(([w]) => w);
export function looked(w) { C.recent = [w, ...C.recent.filter(x => x !== w)].slice(0, 12); keep(); }
