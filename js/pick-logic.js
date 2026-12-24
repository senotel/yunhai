// The arithmetic of the pickers: months, weeks that start on Monday, and where a key press or a wheel lands. No page, no clock, no time zone:
// a day is 'YYYY-MM-DD', a month 'YYYY-MM', both compared as text.
import { dayNum, numKey } from './streak.js';
const pad = n => String(n).padStart(2, '0');
export const KEY = /^\d{4}-\d\d-\d\d$/;
export const ymOf = k => k.slice(0, 7);
export const shiftYm = (ym, d) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + d; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
export const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
export const lead = ym => { const [y, m] = ym.split('-').map(Number); return (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; };   // empty cells before the 1st, Monday first
// six weeks of seven, always: the month never changes height. null where the month has no day.
export function monthCells(ym) { const a = lead(ym), n = daysIn(ym); return Array.from({ length: 42 }, (_, i) => i >= a && i < a + n ? `${ym}-${pad(i - a + 1)}` : null); }
export const clampKey = (k, min, max) => k < min ? min : k > max ? max : k;
export const addDays = (k, n) => numKey(dayNum(k) + n);
// the same day in another month, or its last day when that month is shorter (31 January, a month on: 28 February)
export const addMonths = (k, d) => { const ym = shiftYm(ymOf(k), d); return `${ym}-${pad(Math.min(+k.slice(8), daysIn(ym)))}`; };
// where a key takes the day in focus; null when the key is not one of ours
export function moveKey(k, key, { min, max, shift = false } = {}) {
  const wd = (dayNum(k) + 3) % 7;   // 0 Monday … 6 Sunday (day 0, 1 January 1970, was a Thursday)
  const to = { ArrowLeft: () => addDays(k, -1), ArrowRight: () => addDays(k, 1), ArrowUp: () => addDays(k, -7), ArrowDown: () => addDays(k, 7), Home: () => addDays(k, -wd), End: () => addDays(k, 6 - wd),
    PageUp: () => addMonths(k, shift ? -12 : -1), PageDown: () => addMonths(k, shift ? 12 : 1) }[key];
  return to ? clampKey(to(), min, max) : null;
}
// a wheel's rows: which one a scroll position means, and the other way round
export const wheelIndex = (top, row, n) => Math.max(0, Math.min(n - 1, Math.round(top / row)));
export const yearsBetween = (min, max) => Array.from({ length: +max.slice(0, 4) - +min.slice(0, 4) + 1 }, (_, i) => +min.slice(0, 4) + i);
// a month chosen on the wheels is kept inside the range the picker allows
export const clampYm = (ym, min, max) => clampKey(ym, ymOf(min), ymOf(max));
