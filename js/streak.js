// Streaks, worked out from the days on which anything was done. No page, no storage: only dates.
// A missed day does not end a run when the day before and the day after were both active and a rest day is free:
// the first one in a run always is, and another becomes free after six active days.
const DAY = 864e5;
export const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export const dayNum = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
export const numKey = n => new Date(n * DAY).toISOString().slice(0, 10);
export function streaks(days, now = Date.now()) {
  const keys = Object.keys(days || {}).filter(k => days[k] > 0 && /^\d{4}-\d\d-\d\d$/.test(k)).sort(), rest = {};
  let best = 0, cur = null;
  for (const k of keys) {
    const d = dayNum(k);
    if (cur && d - cur.last === 1) { cur.n++; cur.since++; }
    else if (cur && d - cur.last === 2 && cur.since >= cur.need) { rest[numKey(d - 1)] = 1; cur.n++; cur.since = 1; cur.need = 6; }
    else cur = { n: 1, since: 1, need: 1, from: k };
    cur.last = d; best = Math.max(best, cur.n);
  }
  // today not done yet is not a miss; a missed yesterday is a rest day when one is free
  const t = dayNum(dayKey(now)), gap = cur ? t - cur.last : 9, free = !!cur && cur.since >= cur.need, alive = !!cur && (gap <= 1 || (gap === 2 && free));
  if (alive && gap === 2) rest[numKey(t - 1)] = 1;
  return { n: alive ? cur.n : 0, best, rest, today: gap === 0, from: alive ? cur.from : null, free: alive && gap <= 1 && free, toFree: alive && gap <= 1 && !free ? cur.need - cur.since : 0, active: keys.length };
}
