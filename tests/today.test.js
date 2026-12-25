// Today's actions: three at most, short, doable, and different by course and by what is coming up
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { actions, COURSE, DO } from '../js/today.js';
test('three short actions, never one that cannot be done', () => { for (const course of Object.keys(COURSE)) for (const live of [true, false]) for (const due of [0, 1, 500]) for (let day = 0; day < 7; day++) {
  const a = actions({ course, live, due, day }); assert.equal(a.length, 3); assert.equal(new Set(a.map(x => x.ic)).size, 3); for (const x of a) assert.ok(x.t.split(' ').length <= 3 && x.n >= 1, x.t);
  assert.equal(a.some(x => x.id === 'cards'), due > 0); assert.equal(a.some(x => x.id === 'stop'), live); } });
test('the course changes what is asked', () => { const t = c => actions({ course: c, due: 200 }).map(x => x.t).join(); assert.notEqual(t('summit'), t('rush')); assert.notEqual(t('summit'), t('way')); });
test('an exam or a trip comes first, and is not asked twice', () => { const a = actions({ due: 40, plan: [{ i: 0, t: '12 new words', ic: 'plus', n: 12, at: 3 }, { i: 1, t: 'Review 40 cards', ic: 'cards', n: 40, at: 0 }, { i: 2, t: 'x', ic: 'book', n: 1, at: 0 }] }); assert.deepEqual(a.map(x => x.ic), ['plus', 'cards', 'learn']); });
test('what is done counts', () => { const a = actions({ course: 'summit', due: 2, reviewed: 8, stops: 4, tools: { listen: 2 }, day: 0 }); assert.deepEqual(a.map(x => [x.at, x.n]), [[1, 1], [8, 10], [1, 1]]); });
