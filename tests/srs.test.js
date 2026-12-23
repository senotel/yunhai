import test from 'node:test';
import assert from 'node:assert/strict';
import { review, report, recall, dueList, settled, stage, gradeOf, dayNo, DAY, waitLabel } from '../js/srs.js';
import { options, isPunct } from '../js/exercises.js';
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.addEventListener ||= () => {};
globalThis.self ||= globalThis;
const mid = () => .5, H = 36e5;
const { merge } = await import('../js/store.js');

test('new card intervals rise with the grade', () => {
  const due = [1, 2, 3, 4].map(g => review(null, g, 0).due);
  assert.deepEqual([...due].sort((a, b) => a - b), due);
  assert.equal(due[2], DAY, 'a new word is first reviewed after one night, not three');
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
test('a word that is always right comes back on about day 1, 5, 19, 62 and 185', () => {
  let c = report(null, { made: true }, 0, mid).card; const days = [];
  for (let i = 0; i < 5; i++) { days.push(Math.round(c.due / DAY)); c = report(c, { made: true }, c.due, mid).card; }
  assert.deepEqual(days, [1, 5, 19, 62, 185]);
  assert.equal(c.l, 0); assert.equal(c.n, 6);
});
test('what a stop found out becomes one grade', () => {
  assert.equal(gradeOf({ miss: true, made: true }), 1, 'any first-try miss is "forgot"');
  assert.equal(gradeOf({ made: true }), 3, 'all right and built, typed, written or said is "good"');
  assert.equal(gradeOf({}), 2, 'all right but only chosen is "hard"');
  const [bad, hard, good] = [{ miss: true }, {}, { made: true }].map(r => report(null, r, 0, mid).card);
  assert.ok(bad.s < hard.s && hard.s < good.s); assert.equal(good.s, 1);
  assert.equal(bad.l, 1); assert.equal(bad.due, DAY / 2, 'a missed word is among the next day\'s due words, not five minutes on');
  assert.ok(good.d < bad.d, 'normal difficulty for a word that went well');
});
test('a second success within twelve hours changes nothing; a miss always counts', () => {
  const first = report(null, { made: true }, 0, mid).card, again = report(first, { made: true }, 3 * H, mid);
  assert.equal(again.counted, false); assert.deepEqual({ ...again.card, r: 0 }, { ...first, r: 0 }); assert.equal(again.card.r, 3 * H);
  const miss = report(first, { miss: true }, 3 * H, mid);
  assert.ok(miss.counted && miss.card.l === 1 && miss.card.s < first.s && miss.card.due === 3 * H + DAY / 2);
  const later = report(first, {}, 13 * H, mid); assert.ok(later.counted && later.card.n === 2);
});
test('a miss in a practice shortens the gap; lessons and cards move the same card', () => {
  let c = report(null, { made: true }, 0, mid).card; c = report(c, { made: true }, c.due, mid).card; c = review(c, 3, c.due, mid);
  const s = c.s, f = report(c, { miss: true }, c.due, mid).card;
  assert.ok(f.s < s / 2 && f.l === 1); assert.ok(report(f, { made: true }, f.due, mid).card.s > f.s);
});
test('gaps of three days or more vary by a few percent, shorter ones never', () => {
  const c = { s: 40, d: 5, t: 0, due: 40 * DAY, n: 3, l: 0 }, gaps = [0, .25, .5, .75, .999].map(r => (review(c, 3, 40 * DAY, () => r).due - 40 * DAY) / DAY);
  assert.ok(new Set(gaps).size > 2, gaps.join()); const m = gaps[2];
  for (const g of gaps) assert.ok(Math.abs(g - m) / m <= .06 && Number.isInteger(g), gaps.join());
  assert.equal(new Set([0, .5, .999].map(r => review(null, 3, 0, () => r).due)).size, 1);
});
test('days with a successful recall are counted once each', () => {
  const at = (d, h) => new Date(2026, 0, d, h).getTime();
  let c = review(null, 3, at(1, 9), mid); assert.equal(c.g, 1); assert.ok(!settled(c));
  c = review(c, 3, at(1, 21), mid); assert.equal(c.g, 1, 'twice on one day is one day');
  c = review(c, 1, at(2, 9), mid); assert.equal(c.g, 1, 'a miss is not a recall');
  c = review(c, 2, at(2, 10), mid); assert.equal(c.g, 2); assert.ok(settled(c));
  assert.equal(dayNo(at(2, 23)) - dayNo(at(1, 1)), 1);
  assert.deepEqual([null, { s: 3 }, { s: 7 }, { s: 21 }, { s: 22 }].map(stage), [0, 0, 1, 1, 2]);
});
test('the due list: overdue first, then the weakest, never a word already covered today', () => {
  const now = new Date(2026, 5, 10, 12).getTime(), card = (s, ago, r) => ({ s, d: 5, t: now - ago * DAY, due: now - ago * DAY + s * DAY, n: 2, l: 0, ...(r ? { r } : {}) });
  const cards = { late: card(2, 10), lateish: card(10, 12), soon: card(10, 9), fresh: card(30, 1), done: card(2, 10, now - H), old: card(2, 10, now - 2 * DAY), gone: card(1, 9) };
  assert.deepEqual(dueList(cards, now, { n: 9, skip: k => k === 'gone' }), ['late', 'old', 'lateish', 'soon', 'fresh']);
  assert.deepEqual(dueList(cards, now, { n: 2 }).length, 2);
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
