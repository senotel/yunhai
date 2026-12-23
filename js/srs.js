// FSRS-5 scheduling with the published default weights, 90% target recall.
// Card: { s: stability in days, d: difficulty 1-10, t: last review (ms), due: ms, n: reviews, l: lapses }
// The same schedule serves the flash cards and every stop of the course: report() is how a lesson speaks to it.
const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192,
  1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
export const DAY = 864e5;
const FACTOR = 19 / 81;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const firstDifficulty = g => clamp(W[4] - Math.exp(W[5] * (g - 1)) + 1, 1, 10);

export const recall = (card, now) =>
  Math.pow(1 + FACTOR * Math.max(0, now - card.t) / DAY / card.s, -0.5);

// The day a moment falls on, as a whole number in local time: "recalled on two separate days" is counted with it.
export const dayNo = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
// A few percent either way on gaps of three days or more, so reviews made together don't all fall due together.
const fuzzed = (days, rnd) => days < 3 ? days : Math.max(2, Math.round(days * (1 + (rnd() - .5) * .1)));
// A new word starts with a strength of one day (not FSRS's three) and normal difficulty: the first review is after a night's sleep.
const START = [0.4, 0.7, 1, 3];

// grade: 1 again, 2 hard, 3 good, 4 easy
// Card also carries g: days with a successful recall, gd: the last such day, r: when a lesson last reported on it.
export function review(card, grade, now = Date.now(), rnd = Math.random) {
  let s, d;
  if (!card || !card.n) {
    s = START[grade - 1];
    d = firstDifficulty(grade < 3 ? 2 : 3);
  } else {
    const r = recall(card, now);
    const moved = card.d - W[6] * (grade - 3) * (10 - card.d) / 9;
    d = clamp(W[7] * firstDifficulty(4) + (1 - W[7]) * moved, 1, 10);
    if (now - card.t < DAY / 2) {
      s = card.s * Math.exp(W[17] * (grade - 3 + W[18]));
    } else if (grade === 1) {
      s = Math.min(card.s, W[11] * Math.pow(card.d, -W[12]) * (Math.pow(card.s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
    } else {
      s = card.s * (1 + Math.exp(W[8]) * (11 - card.d) * Math.pow(card.s, -W[9]) *
        (Math.exp(W[10] * (1 - r)) - 1) * (grade === 2 ? W[15] : grade === 4 ? W[16] : 1));
    }
  }
  s = clamp(s, 0.01, 36500);
  // "Again" comes back in the same sitting; "hard" on a new card later the same day.
  const wait = grade === 1 ? 5 * 6e4
    : grade === 2 && s < 1 ? DAY / 2
    : fuzzed(Math.max(1, Math.round(s)), rnd) * DAY;
  const day = dayNo(now), ok = grade > 1, newDay = ok && card?.gd !== day;
  const out = { s: +s.toFixed(3), d: +d.toFixed(3), t: now, due: now + wait, n: (card?.n || 0) + 1, l: (card?.l || 0) + (grade === 1 ? 1 : 0), g: (card?.g || 0) + (newDay ? 1 : 0) };
  if (ok || card?.gd != null) out.gd = ok ? day : card.gd;
  if (card?.r) out.r = card.r;
  return out;
}

/* ---------- one schedule for lessons and cards ---------- */
// What a stop found out about one word. miss: any first try went wrong. made: at least one first try was building, typing,
// writing or speaking, with no hint. Choosing from options alone can be guessed, so it counts as "hard".
export const gradeOf = ({ miss, made }) => miss ? 1 : made ? 3 : 2;
// One report per word per stop, sent when the stop ends. Returns { card, grade, counted }.
// A success within 12 hours of the last review is noted and leaves the schedule alone; a miss always counts.
// A missed word is due again after half a day (the stop itself already brought it back at once), never after five minutes.
export function report(card, res, now = Date.now(), rnd = Math.random) {
  const grade = gradeOf(res);
  if (card?.n && grade > 1 && now - card.t < DAY / 2) return { card: { ...card, r: now }, grade, counted: false };
  const next = review(card, grade, now, rnd);
  if (grade === 1) next.due = now + DAY / 2;
  next.r = now;
  return { card: next, grade, counted: true };
}
// Which words a lesson should bring back: overdue first (longest overdue for its strength), then the ones closest to slipping.
// skip(k) turns a word down; a word a lesson already reported on today is not offered again.
export function dueList(cards, now = Date.now(), { n = 8, skip = () => false } = {}) {
  const today = dayNo(now), rows = Object.entries(cards).filter(([k, c]) => c && c.s > 0 && !(c.r && dayNo(c.r) === today) && !skip(k));
  const over = rows.filter(([, c]) => c.due <= now).sort((a, b) => (now - b[1].due) / b[1].s - (now - a[1].due) / a[1].s);
  const rest = rows.filter(([, c]) => c.due > now).sort((a, b) => recall(a[1], now) - recall(b[1], now));
  return [...over, ...rest].slice(0, n).map(([k]) => k);
}
// Recalled on two separate days: the word's pinyin can fade, and it may stand next to its twin as a wrong answer.
export const settled = card => (card?.g || 0) >= 2;
// How a flash card should ask, by how firmly the word is held: 0 see it, 1 hear it, 2 produce it.
export const stage = card => !card || card.s < 7 ? 0 : card.s <= 21 ? 1 : 2;

export function waitLabel(ms) {
  if (ms < 36e5) return Math.round(ms / 6e4) + ' min';
  if (ms < DAY) return Math.round(ms / 36e5) + ' h';
  const d = Math.round(ms / DAY);
  if (d < 31) return d + (d === 1 ? ' day' : ' days');
  if (d < 365) return Math.round(d / 30) + ' mo';
  return (d / 365).toFixed(1) + ' yr';
}
