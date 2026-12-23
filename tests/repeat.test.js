// The repeat counter: a finished stop passed again counts once, and only from the next day on.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.addEventListener ||= () => {};
globalThis.self ||= globalThis;
const { state, stopDone, repeatCounts, merge } = await import('../js/store.js');

const day = (d, h = 10) => new Date(2026, 0, d, h).getTime();
test('a second pass on the same day does not count, the next day it does, and only once', () => {
  assert.equal(stopDone('t1u1.l1', 80, day(5)).counted, false);
  assert.equal(repeatCounts('t1u1.l1', day(5, 23)), false);
  assert.equal(stopDone('t1u1.l1', 100, day(5, 22)).counted, false);
  assert.equal(state.done['t1u1.l1'].g, undefined);
  assert.equal(repeatCounts('t1u1.l1', day(6, 0)), true);
  assert.equal(stopDone('t1u1.l1', 90, day(6, 8)).counted, true);
  assert.deepEqual([state.done['t1u1.l1'].g, state.done['t1u1.l1'].s, state.done['t1u1.l1'].gt], [1, 100, day(6, 8)]);
  assert.equal(stopDone('t1u1.l1', 100, day(9)).counted, false);
  assert.equal(state.done['t1u1.l1'].gt, day(6, 8));
});
test('a poor pass on a later day does not count', () => {
  stopDone('t1u1.p1', 90, day(5));
  assert.equal(stopDone('t1u1.p1', 40, day(7)).counted, false);
  assert.equal(stopDone('t1u1.p1', 70, day(8)).counted, true);
});
test('progress saved before the counter still loads and can become strong', () => {
  const into = { cards: {}, done: {}, stars: {}, days: {}, sets: {}, hints: {}, log: [], epoch: 0, opt: {} };
  merge(into, { cards: {}, done: { 't1u2.l1': { t: day(1), s: 95 } } });
  assert.deepEqual(into.done['t1u2.l1'], { t: day(1), s: 95 });
});
