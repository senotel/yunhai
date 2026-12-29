// What Navigator thinks with: which question comes next, how sure it is, and how long the way is. No page, no clock, no storage
// (tests/navigator.test.js runs a thousand made-up learners through it). js/navigator.js draws it.
//
// The level is one number: 0 knows nothing, 4 has HSK 4 behind them, 4.5 is half way through HSK 5, 7 has HSK 7 to 9.
// Every answer moves a curve of what is likely (Bayes, a grid). The next question is taken from the level where the answer would
// tell the most, so nobody sits through what is far too easy or far too hard. "I don't know" is an honest answer and counts as one.
export const TOP = 7, STEP = .05, N = Math.round(TOP / STEP) + 1;
export const WORDS = [0, 300, 500, 1000, 2000, 3600, 5400, 11000];          // words known at the end of each level (HSK 3.0)
const at = i => i * STEP, sig = x => 1 / (1 + Math.exp(-x));
const known = (v, lv) => sig(2.6 * (v - lv + .5));                           // the chance that a word of level lv is known
// how someone answers: [knows it, does not]
const LIKE = { yes: [.95, .12], no: [.04, .34], skip: [.01, .54] };
export function begin(guess = 2.5, wide = 1.4) {
  const p = Array.from({ length: N }, (_, i) => Math.exp(-(((at(i) - guess) / wide) ** 2) / 2)); return { p: even(p), n: 0, seen: [] };
}
function even(p) { const s = p.reduce((a, x) => a + x, 0); return p.map(x => x / s); }
export const mean = s => s.p.reduce((a, x, i) => a + x * at(i), 0);
export const spread = s => { const m = mean(s); return Math.sqrt(s.p.reduce((a, x, i) => a + x * (at(i) - m) ** 2, 0)); };
export function answer(s, lv, how) {
  const [k, u] = LIKE[how]; return { p: even(s.p.map((x, i) => { const c = known(at(i), lv); return x * (c * k + (1 - c) * u); })), n: s.n + 1, seen: [...s.seen, [lv, how]] };
}
// the level whose question is expected to leave the least doubt
export function nextLevel(s) {
  let best = 1, least = Infinity;
  for (let lv = 1; lv <= TOP; lv++) {
    let e = 0; for (const how of ['yes', 'no', 'skip']) { const [k, u] = LIKE[how], w = s.p.reduce((a, x, i) => { const c = known(at(i), lv); return a + x * (c * k + (1 - c) * u); }, 0); e += w * spread(answer(s, lv, how)) ** 2; }
    if (e < least - 1e-9) { least = e; best = lv; }
  }
  return best;
}
export const LEAST = 14, MOST = 28;
export const enough = s => s.n >= MOST || s.n >= LEAST && spread(s) < .34 || s.n >= 8 && mean(s) < .4;
export const KINDS = ['word', 'hear', 'gap', 'word', 'line', 'hear'];      // in turn: read a word, hear a word, fill a gap, read a line

/* ---------- what it means ---------- */
export const wordsAt = v => { const i = Math.min(TOP - 1, Math.floor(v)), f = v - i; return Math.round((WORDS[i] + (WORDS[i + 1] - WORDS[i]) * f) / 50) * 50; };
export const passed = v => Math.min(TOP, Math.floor(v + .2));               // the levels behind them
export const levelText = n => n < 1 ? 'Zero' : n >= 7 ? 'HSK 7–9' : 'HSK ' + n;

/* ---------- the way ---------- */
// Hours of study by which so many words, with the grammar, listening and characters that go with them, are usually reached.
// Set between published estimates for each level and the 2,200 class hours given for English speakers (docs/navigator.md).
const HOURS = [[0, 0], [300, 90], [500, 170], [1000, 340], [2000, 650], [3600, 1100], [5400, 1700], [11000, 3000], [20000, 4800], [30000, 6500]];
export function hoursAt(w) { for (let i = 1; i < HOURS.length; i++) if (w <= HOURS[i][0]) { const [a, x] = HOURS[i - 1], [b, y] = HOURS[i]; return x + (y - x) * (w - a) / (b - a); } return HOURS.at(-1)[1]; }
const PART = { way: .5 };                                                   // travel: speaking and signs only, no writing
export const EFFORT = [10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360];      // minutes a day
export const hoursLeft = (course, from, to) => Math.max(0, hoursAt(to) - hoursAt(from)) * (PART[course] || 1);
const PER_DAY = 60;                                                         // never more new words a day than this, however long the day
export const daysFor = (course, from, to, min) => Math.max(1, Math.ceil(hoursLeft(course, from, to) * 60 / min), Math.ceil((to - from) / PER_DAY));
export const minutesFor = (course, from, to, days) => { const m = Math.ceil(hoursLeft(course, from, to) * 60 / Math.max(1, days) / 5) * 5; return m <= EFFORT.at(-1) && (to - from) / Math.max(1, days) <= PER_DAY ? Math.max(5, m) : null; };
export const INTENSIVE = { summit: 'rush', winds: 'gale' }, CALM = { rush: 'summit', gale: 'winds' }, HARD = 90;   // an intensive course asks for this much a day
export const NEEDS = { winds: 1000, gale: 1000 };                           // words a course expects at its start
// which course fits why they learn
export const fits = (why, min = 0) => ({ exam: min >= 120 ? 'rush' : 'summit', work: min >= 120 ? 'gale' : 'winds', travel: 'way', people: 'horizon', shows: 'horizon' })[why] || 'summit';
// where in a course: the first stage they have not finished, and the unit of it
export function startIn(course, words) {
  const s = course.stages, i = Math.max(0, s.findIndex(x => x.words > words)), a = i ? s[i - 1].words : 0, f = Math.min(.999, Math.max(0, (words - a) / (s[i].words - a)));
  return { stage: i, unit: s[i].live ? 0 : Math.floor(f * s[i].units.length) };
}
// the very chapter to begin with. list: the chapters of that stage where they are known, [{ id, en, stops }]; elsewhere the unit's name stands in
export function chapterIn(course, words, count, list) {
  const st = startIn(course, words), i = st.stage, a = i ? course.stages[i - 1].words : 0, S = course.stages[i], n = list?.length || count, f = Math.min(.999, Math.max(0, (words - a) / (S.words - a)));
  const k = Math.floor(f * n), c = list?.[k]; return { stage: i, k, n: k + 1, of: n, id: c?.id || '', live: !!S.live && !!c?.stops, name: c?.en || S.units[Math.min(S.units.length - 1, Math.floor(f * S.units.length))] || '' };
}
// The chapter that is really here: the very one they need, or else the written one nearest to it in words known. lists: stage -> its chapters
export function madeIn(course, words, lists) {
  const own = chapterIn(course, words, 1, lists[startIn(course, words).stage]); if (own.live) return own;
  let best = null; for (const [i, list] of Object.entries(lists)) { const S = course.stages[i], a = +i ? course.stages[i - 1].words : 0;
    list.forEach((c, k) => { const d = Math.abs(a + (k + .5) / list.length * (S.words - a) - words); if (c.stops && (!best || d < best.d)) best = { d, stage: +i, k, n: k + 1, of: list.length, id: c.id, live: true, name: c.en || S.units[0] || '' }; }); }
  return best;
}
// past the last level of a course, what lies beyond it is the goal that is left
export const goals = (course, words) => { const all = course.stages.map((s, i) => ({ i, name: s.name, can: s.can, words: s.words, extra: s.extra })), up = all.filter(g => g.words > words * 1.02 && !g.extra); return up.length ? up : all.slice(-1); };
// ways to be there sooner: more time a day, the intensive course, or exactly what a date asks for
export function sooner(course, from, to, min) {
  const now = daysFor(course, from, to, min), out = [], more = EFFORT.filter(m => m > min);
  const hard = INTENSIVE[course];
  for (const m of [more[0], more[2]]) if (m) { const d = now - daysFor(course, from, to, m); if (d >= 7 && !(hard && m >= 180)) out.push({ min: m, course, days: d }); }
  if (hard) { const m = Math.max(HARD, more[0] || min), d = now - daysFor(hard, from, to, m), t = Math.max(m, 120); const e = now - daysFor(hard, from, to, t); if (Math.max(d, e) >= 7) out.push({ min: t, course: hard, days: e }); }
  return out.slice(0, 3);
}
export function span(days) {
  if (days < 14) return `${days} day${days === 1 ? '' : 's'}`; if (days < 60) return `${Math.round(days / 7)} weeks`;
  const m = Math.round(days / 30.4); if (m < 24) return m % 12 || m < 12 ? m < 12 ? `${m} months` : `1 year ${m % 12} month${m % 12 === 1 ? '' : 's'}` : '1 year';
  const y = Math.round(days / 365 * 2) / 2; return `${String(y).replace('.5', '½')} years`;
}
export const timeText = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + m % 60 : ''}`;
