import test from 'node:test';
import assert from 'node:assert/strict';
import { review, recall, DAY, waitLabel } from '../js/srs.js';
import { lessonSteps, options, isPunct } from '../js/exercises.js';
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.addEventListener ||= () => {};
const { merge } = await import('../js/store.js');

test('new card intervals rise with the grade', () => {
  const due = [1, 2, 3, 4].map(g => review(null, g, 0).due);
  assert.deepEqual([...due].sort((a, b) => a - b), due);
  assert.equal(due[2], 3 * DAY);
});
test('recall is 90% when the interval equals stability', () => {
  assert.ok(Math.abs(recall({ s: 10, t: 0 }, 10 * DAY) - 0.9) < 1e-9);
});
test('good reviews lengthen the interval, forgetting shortens it', () => {
  let c = review(null, 3, 0);
  for (let i = 0; i < 5; i++) { const n = review(c, 3, c.due); assert.ok(n.s > c.s); c = n; }
  const f = review(c, 1, c.due);
  assert.ok(f.s < c.s && f.l === 1 && f.due - f.t < DAY);
});
test('wait labels', () => { assert.equal(waitLabel(5 * 6e4), '5 min'); assert.equal(waitLabel(DAY), '1 day'); });
test('merge keeps the latest review and rejects junk', () => {
  const a = { cards: { x: { t: 5, s: 1 } }, done: {}, stars: {}, days: { d: 2 }, opt: { t: 0 } };
  merge(a, { cards: { x: { t: 4, s: 9 }, y: { t: 1, s: 2 }, z: null }, days: { d: 1 } });
  assert.equal(a.cards.x.s, 1); assert.ok(a.cards.y); assert.ok(!('z' in a.cards)); assert.equal(a.days.d, 2);
});
test('options hold one right answer and no homophones', () => {
  const w = { k: 'a', w: '甲', p: 'jiǎ', g: 'one' };
  const pool = [w, { k: 'b', w: '假', p: 'jiǎ', g: 'fake' }, { k: 'c', w: '乙', p: 'yǐ', g: 'two' }];
  const o = options(w, pool, 'w');
  assert.deepEqual(new Set(o), new Set(['甲', '乙']));
});
test('punctuation', () => { assert.ok(isPunct('，')); assert.ok(isPunct('……')); assert.ok(!isPunct('好')); });
