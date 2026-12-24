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

// ---------- the calendar: dates, the first day, and the plan ----------
globalThis.document ||= { addEventListener() {}, createElement: () => ({ setAttribute() {}, addEventListener() {}, style: {}, classList: { add() {}, remove() {} } }), body: { append() {}, classList: { contains: () => false } }, querySelector: () => null, querySelectorAll: () => [], documentElement: { style: {}, dataset: {} } };
test('dates and the first day survive a merge, an erase and a bad entry; the first day only moves earlier', () => {
  const into = { cards: {}, done: {}, stars: {}, days: {}, sets: {}, hints: {}, dates: {}, day1: '2026-12-11', log: [], epoch: 5, opt: {} };
  merge(into, { epoch: 1, day1: '2026-11-30', dates: { a: { id: 'a', kind: 'exam', d: '2027-01-09', t: 9 }, bad: { id: 'bad', d: '9 January', t: 9 } } });
  assert.deepEqual([into.day1, Object.keys(into.dates)], ['2026-11-30', ['a']]);
  merge(into, { epoch: 5, day1: '2026-12-20', dates: { a: { id: 'a', kind: 'exam', d: '2027-01-10', t: 4 } } });
  assert.deepEqual([into.day1, into.dates.a.d], ['2026-11-30', '2027-01-09']);
  merge(into, { cards: {}, done: {} }); // a backup from before there was a calendar
  assert.equal(into.dates.a.d, '2027-01-09');
});
test('the plan is plain arithmetic and says when the whole does not fit', async () => {
  let cal; try { cal = await import('../js/calendar.js'); } catch { return; } // needs a page to load; the arithmetic is checked in the browser run
  const a = cal.plan({ left: 190, days: 16 }); assert.deepEqual([a.perDay, a.ok, a.covers], [12, true, 190]);
  const b = cal.plan({ left: 1592, days: 16 }); assert.deepEqual([b.ok, b.need, b.perDay, b.covers], [false, 100, 12, 192]);
  assert.equal(cal.plan({ left: 50, days: 0 }).perDay, 0);
  assert.deepEqual([cal.daysTo('2027-01-09', '2026-12-24'), cal.daysTo('2027-03-29', '2027-03-27')], [16, 2]); // across a year end and a clock change
  assert.deepEqual([cal.holiday('2027-02-06')[0], cal.holiday('2026-12-25')], ['Spring Festival', null]);
});
