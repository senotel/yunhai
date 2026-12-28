// Which words are slipping, worked out from what the learner really did (state.log). No page and no saved state here: tested in node
// (tests/forget.test.js). Where each number comes from is in docs/forgetting.md. In short: what was missed last time says far more than
// how long ago it was; right answers after the miss, and having built the word oneself, count for it; speed says a little,
// and only against this learner's own usual time for the same kind of question. Looking up a word already learned counts too.
// Log row: [key, time, grade, days since the last, form, seconds, predicted risk %, flags, the word picked by mistake]
import { recall } from './srs.js';
const DAY = 864e5, HALF = DAY / 2, cl = (x, a, b) => Math.min(b, Math.max(a, x));
const W = { base: -2.2, keep: .5, miss: .8, fails: .2, never: .45, after: .5, slow: .1, help: .2, mixed: .2, look: .4 };
export const FLAG = { hint: 1, look: 2, replayed: 4, changed: 8, gaveUp: 16 }, SLIP = .2;
const shown = r => r[4] === 'lesson';                                                              // shown, never asked
export const built = r => (r[2] === 3 && r[4] !== 'card') || (/^(type|check)$/.test(r[4]) && r[2] > 1);   // made by the learner, not picked or rated by themselves
// what the formula needs, from the rows of one word, oldest first. A sitting ends after 12 hours without the word.
// seconds for one character when the word is written out, for the whole question otherwise
const WRITTEN = /^(type|check|spell|write)$/, per = r => r[5] / (WRITTEN.test(r[4]) ? Math.max(1, (String(r[0]).match(/\p{Script=Han}/gu) || []).length) : 1);
// look: when the word was last tapped for its meaning; it counts until the word is asked again
export function facts(rows, pace = null, look = 0) {
  const sit = []; for (const r of rows) if (!shown(r)) { const s = sit.at(-1); s && r[1] - s.at(-1)[1] < HALF ? s.push(r) : sit.push([r]); }
  if (!sit.length) return null;
  const last = sit.at(-1), bad = s => s.some(r => r[2] === 1), M = bad(last), at = last.findLastIndex(r => r[2] === 1), picks = rows.filter(r => r[8]).map(r => r[8]), t = last[0], p = pace?.[t[4]];
  const z = !M && p?.n >= 20 && t[5] > 0 && t[5] < 60 ? cl((Math.log(per(t)) - p.m) / Math.max(p.sd, .35), -1.5, 2) : 0;
  return { M: +M, F: Math.min(3, sit.filter(bad).length), N: +!rows.some(built), A: M ? Math.min(3, Math.max(last.length - 1 - at, (last.at(-1)[7] | 0) >> 6)) : 0, z, H: +!!((t[7] | 0) & 3), C: +(new Set(picks).size < picks.length), U: +(look > last.at(-1)[1]) };
}
export function risk(card, now, f = null, shift = 0) {
  const q = cl(1 - recall(card, now), .005, .95); let x = W.base + W.keep * (Math.log(q / (1 - q)) - W.base);
  if (f) x += W.miss * f.M + W.fails * f.F + W.never * f.N - W.after * Math.log(1 + f.A) + W.slow * f.z + W.help * f.H + W.mixed * f.C + W.look * (f.U || 0);
  return 1 / (1 + Math.exp(-(x + shift)));
}
// this learner against the default: misses seen against misses predicted, over the last 200 answers after a night
export function learnerShift(log) {
  const r = log.filter(x => x[6] != null && x[3] >= .5 && !shown(x)).slice(-200); if (r.length < 20) return 0;
  return cl(Math.log((r.filter(x => x[2] === 1).length + 5) / (r.reduce((a, x) => a + x[6] / 100, 0) + 5)), -1, 1);
}
// how long this learner takes with each kind of question, right answers only
export function paceOf(log) {
  const by = {}; for (const r of log.slice(-1500)) if (r[2] > 1 && !shown(r) && r[5] > .3 && r[5] < 60) (by[r[4]] ||= []).push(Math.log(per(r)));
  return Object.fromEntries(Object.entries(by).map(([k, v]) => { const m = v.reduce((a, x) => a + x, 0) / v.length; return [k, { n: v.length, m, sd: Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / v.length) }]; }));
}
// far slower than this learner usually is with this kind of question: right, but with effort. Twenty answers are needed to say it.
export const laboured = (pace, k, form, sec) => { const p = pace?.[form]; return p?.n >= 20 ? sec > 8 && Math.log(per([k, 0, 0, 0, form, sec])) > p.m + Math.max(Math.log(2.5), 2 * p.sd) : sec > 25; };
export const rowsBy = log => { const by = {}; for (const r of log) (by[r[0]] ||= []).push(r); return by; };
// every word with its risk, highest first. slipped: it really was missed in the last 30 days; only those are ever named to the learner
export function slipping(cards, log, now = Date.now(), has = () => true, looks = {}) {
  const by = rowsBy(log), pace = paceOf(log), sh = learnerShift(log);
  return Object.entries(cards).filter(([k, c]) => c?.s > 0 && has(k)).map(([k, c]) => { const rows = by[k] || [], f = facts(rows, pace, looks[k]?.t), p = risk(c, now, f, sh); return { k, p, f, slipped: p >= SLIP && rows.some(r => r[2] === 1 && r[1] > now - 30 * DAY) }; }).sort((a, b) => b.p - a.p);
}
// the last answers held: the word needs no second lesson, one answer from memory is enough
export const holds = (card, rows, now = Date.now()) => { const f = facts(rows || []); return !!f && !f.M && recall(card, now) >= .67; };

/* ---------- today ---------- */
// up to eight words: first those that were really missed and are slipping, then the likeliest to go next. Words met or answered in the
// last twelve hours come last, so that from the first lesson on there is something every single day.
export function dayOf({ cards, log, now = Date.now(), has, looks, most = 8, least = 6 }) {
  const all = slipping(cards, log, now, has, looks), bad = all.filter(x => x.slipped), next = all.filter(x => !x.slipped && now - cards[x.k].t > HALF);
  const want = Math.max(0, least - bad.length), late = all.filter(x => !x.slipped && !next.includes(x));
  const ks = [...bad.slice(0, most), ...[...next, ...late].slice(0, want)].map(x => x.k);
  return { ks, slipped: bad.slice(0, most).map(x => x.k) };
}

/* ---------- a lesson made for the words that are due ---------- */
// The very words given, the likeliest to be lost first, in lessons of at most `size`. care says what a word needs: the shakiest ones of each
// lesson (at most `most`) are taught again and practiced in the way they were last missed (form), beside the word they were mixed up with
// (pick). A word whose last answers held is asked for once, from memory.
export function planFor(ks, { cards, log, looks = {}, now = Date.now(), size = 24, most = 8 }) {
  const set = new Set(ks), by = rowsBy(log), all = slipping(Object.fromEntries(ks.map(k => [k, cards[k] || { s: .01, t: 0 }])), log, now, k => set.has(k), looks), n = Math.max(1, Math.ceil(all.length / size)), out = Array.from({ length: n }, () => []);
  all.forEach((x, i) => out[i % n].push(x));   // dealt out in turn, so that every lesson has its share of the hard ones
  return out.map(xs => {
    const care = {}; let c = 0;
    for (const { k } of xs) { const rows = by[k] || []; if (c >= most || holds(cards[k] || { s: .01, t: 0 }, rows, now)) continue; c++; const m = rows.findLast(r => r[2] === 1 && !shown(r)), p = rows.findLast(r => r[8]); care[k] = { form: m?.[4] || '', ...(p && p[8] !== k ? { pick: p[8] } : {}) }; }
    return { words: xs.map(x => x.k), care };
  });
}
