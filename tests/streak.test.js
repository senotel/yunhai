import test from 'node:test';
import assert from 'node:assert/strict';
import { streaks, dayKey, dayNum, numKey } from '../js/streak.js';
const now = new Date(2026, 11, 23, 15).getTime(), back = i => dayKey(now - i * 864e5), on = (...is) => Object.fromEntries(is.map(i => [back(i), 3]));
test('day keys and day numbers agree', () => { assert.equal(numKey(dayNum('2026-03-01') - 1), '2026-02-28'); assert.equal(dayKey(now), '2026-12-23'); });
test('no days, one day, and a day not yet done', () => {
  assert.deepEqual([streaks({}, now).n, streaks({}, now).best], [0, 0]);
  const one = streaks(on(0), now); assert.deepEqual([one.n, one.best, one.today], [1, 1, true]);
  const y = streaks(on(1, 2, 3), now); assert.deepEqual([y.n, y.today], [3, false]);
});
test('one missed day is a rest day; two in a row end the run', () => {
  const a = streaks(on(0, 2, 3), now); assert.equal(a.n, 3); assert.ok(a.rest[back(1)]);
  const b = streaks(on(2, 3, 4), now); assert.equal(b.n, 3); assert.ok(b.rest[back(1)]);
  const c = streaks(on(3, 4, 5), now); assert.deepEqual([c.n, c.best], [0, 3]);
});
test('a second rest day needs six active days first', () => {
  assert.equal(streaks(on(0, 2, 4, 5), now).n, 1);
  const far = streaks(on(0, 2, 3, 4, 5, 6, 7, 9, 10), now); assert.equal(far.n, 9); assert.equal(Object.keys(far.rest).length, 2);
});
test('four hundred days', () => { const d = {}; for (let i = 0; i < 400; i++) d[back(i)] = 1; const s = streaks(d, now); assert.deepEqual([s.n, s.best, s.active], [400, 400, 400]); });
