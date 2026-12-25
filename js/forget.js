// Which words are slipping, worked out from what the learner really did (state.log). No page and no saved state here: tested in node
// (tests/forget.test.js). Where each number comes from is in docs/forgetting.md. In short: what was missed last time says far more than
// how long ago it was; right answers after the miss, and having built the word oneself, count for it; speed says almost nothing.
// Log row: [key, time, grade, days since the last, form, seconds, predicted risk %, flags, the word picked by mistake]
import { recall } from './srs.js';
const DAY = 864e5, HALF = DAY / 2, cl = (x, a, b) => Math.min(b, Math.max(a, x));
const W = { base: -2.2, keep: .5, miss: .8, fails: .2, never: .45, after: .5, slow: .1, help: .2, mixed: .2 };
export const FLAG = { hint: 1, look: 2, gaveUp: 16 }, SLIP = .2;
const shown = r => r[4] === 'lesson';                                                              // shown, never asked
export const built = r => (r[2] === 3 && r[4] !== 'card') || (/^(type|check)$/.test(r[4]) && r[2] > 1);   // made by the learner, not picked or rated by themselves
// what the formula needs, from the rows of one word, oldest first. A sitting ends after 12 hours without the word.
export function facts(rows, pace = null) {
  const sit = []; for (const r of rows) if (!shown(r)) { const s = sit.at(-1); s && r[1] - s.at(-1)[1] < HALF ? s.push(r) : sit.push([r]); }
  if (!sit.length) return null;
  const last = sit.at(-1), bad = s => s.some(r => r[2] === 1), M = bad(last), at = last.findLastIndex(r => r[2] === 1), picks = rows.filter(r => r[8]).map(r => r[8]), t = last[0], p = pace?.[t[4]];
  const z = !M && p?.n >= 20 && t[5] > 0 && t[5] < 60 ? cl((Math.log(t[5]) - p.m) / Math.max(p.sd, .35), -1.5, 2) : 0;
  return { M: +M, F: Math.min(3, sit.filter(bad).length), N: +!rows.some(built), A: M ? Math.min(3, Math.max(last.length - 1 - at, (last.at(-1)[7] | 0) >> 6)) : 0, z, H: +!!((t[7] | 0) & 3), C: +(new Set(picks).size < picks.length) };
}
export function risk(card, now, f = null, shift = 0) {
  const q = cl(1 - recall(card, now), .005, .95); let x = W.base + W.keep * (Math.log(q / (1 - q)) - W.base);
  if (f) x += W.miss * f.M + W.fails * f.F + W.never * f.N - W.after * Math.log(1 + f.A) + W.slow * f.z + W.help * f.H + W.mixed * f.C;
  return 1 / (1 + Math.exp(-(x + shift)));
}
// this learner against the default: misses seen against misses predicted, over the last 200 answers after a night
export function learnerShift(log) {
  const r = log.filter(x => x[6] != null && x[3] >= .5 && !shown(x)).slice(-200); if (r.length < 20) return 0;
  return cl(Math.log((r.filter(x => x[2] === 1).length + 5) / (r.reduce((a, x) => a + x[6] / 100, 0) + 5)), -1, 1);
}
// how long this learner takes with each kind of question, right answers only
export function paceOf(log) {
  const by = {}; for (const r of log.slice(-1500)) if (r[2] > 1 && !shown(r) && r[5] > .3 && r[5] < 60) (by[r[4]] ||= []).push(Math.log(r[5]));
  return Object.fromEntries(Object.entries(by).map(([k, v]) => { const m = v.reduce((a, x) => a + x, 0) / v.length; return [k, { n: v.length, m, sd: Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / v.length) }]; }));
}
export const rowsBy = log => { const by = {}; for (const r of log) (by[r[0]] ||= []).push(r); return by; };
// every word with its risk, highest first. slipped: it really was missed in the last 30 days; only those are ever named to the learner
export function slipping(cards, log, now = Date.now(), has = () => true) {
  const by = rowsBy(log), pace = paceOf(log), sh = learnerShift(log);
  return Object.entries(cards).filter(([k, c]) => c?.s > 0 && has(k)).map(([k, c]) => { const rows = by[k] || [], f = facts(rows, pace), p = risk(c, now, f, sh); return { k, p, f, slipped: p >= SLIP && rows.some(r => r[2] === 1 && r[1] > now - 30 * DAY) }; }).sort((a, b) => b.p - a.p);
}
// the last answers held: the word needs no second lesson, one answer from memory is enough
export const holds = (card, rows, now = Date.now()) => { const f = facts(rows || []); return !!f && !f.M && recall(card, now) >= .67; };

/* ---------- a week and a month ---------- */
const EACH = 8;   // words in one lesson: each one missed is shown again and answered three times, about eight minutes in all
export function weekOf({ cards, log, from, to, now = Date.now(), has }) {
  const tries = log.filter(r => r[1] >= from && r[1] < to && r[3] >= 1 && !shown(r)), all = slipping(cards, log, now, has), bad = all.filter(x => x.slipped), next = all.filter(x => !x.slipped && x.p >= SLIP && x.f);
  const ks = (bad.length < 4 ? [...bad, ...next.slice(0, 4 - bad.length)] : bad.slice(0, 2 * EACH)).map(x => x.k), half = ks.length > 10 ? Math.ceil(ks.length / 2) : ks.length;
  return { right: tries.filter(r => r[2] > 1).length, of: tries.length, slipped: bad.map(x => x.k).filter(k => ks.includes(k)), sets: ks.length ? [ks.slice(0, half), ks.slice(half)].filter(s => s.length) : [] };
}
// the words of a month that were missed on two days or are still slipping, in groups; each group is met on three days
export function monthOfWords({ cards, log, from, to, now = Date.now(), has }) {
  const by = rowsBy(log.filter(r => r[1] >= from && r[1] < to)), ks = slipping(cards, log, now, has).filter(x => { const rows = by[x.k] || [], f = facts(rows); if (!f) return false; const lastMiss = rows.findLastIndex(r => r[2] === 1); return lastMiss >= 0 && (x.slipped || f.F > 1) && new Set(rows.slice(lastMiss + 1).filter(r => r[2] > 1).map(r => Math.floor(r[1] / DAY))).size < 2; }).slice(0, 3 * EACH).map(x => x.k);
  if (ks.length < 4) return [];
  const n = Math.max(1, Math.round(ks.length / EACH)), g = Array.from({ length: n }, (_, i) => ks.filter((_, j) => j % n === i)), [A, B, C] = g;
  return n === 1 ? [A, A, A] : n === 2 ? [A, [...B, ...A], [...A, ...B], B, ks] : [A, [...B, ...A], [...C, ...B], [...A, ...C], B, C, ks];
}
