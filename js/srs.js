// FSRS-5 scheduling with the published default weights, 90% target recall.
// Card: { s: stability in days, d: difficulty 1-10, t: last review (ms), due: ms, n: reviews, l: lapses }
const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192,
  1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
export const DAY = 864e5;
const FACTOR = 19 / 81;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const firstDifficulty = g => clamp(W[4] - Math.exp(W[5] * (g - 1)) + 1, 1, 10);

export const recall = (card, now) =>
  Math.pow(1 + FACTOR * Math.max(0, now - card.t) / DAY / card.s, -0.5);

// grade: 1 again, 2 hard, 3 good, 4 easy
export function review(card, grade, now = Date.now()) {
  let s, d;
  if (!card || !card.n) {
    s = W[grade - 1];
    d = firstDifficulty(grade);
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
    : grade === 2 && s < 2 ? DAY / 2
    : Math.max(1, Math.round(s)) * DAY;
  return { s: +s.toFixed(3), d: +d.toFixed(3), t: now, due: now + wait, n: (card?.n || 0) + 1, l: (card?.l || 0) + (grade === 1 ? 1 : 0) };
}

export function waitLabel(ms) {
  if (ms < 36e5) return Math.round(ms / 6e4) + ' min';
  if (ms < DAY) return Math.round(ms / 36e5) + ' h';
  const d = Math.round(ms / DAY);
  if (d < 31) return d + (d === 1 ? ' day' : ' days');
  if (d < 365) return Math.round(d / 30) + ' mo';
  return (d / 365).toFixed(1) + ' yr';
}
