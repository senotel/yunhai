// The study plans (js/plan.js) and their phrases and customs (data/trip.json): what each day asks for, lived through day by day.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { shape, suggest, finalDays, dayGoals, doneIn, placeOf, mainland, festOf, tipsFor, phrasesFor, nearLevel, MOST } from '../js/plan.js';
import { dayNum, numKey } from '../js/streak.js';
import { review } from '../js/srs.js';
import { EXAMS } from '../js/exams.js';
const T = JSON.parse(fs.readFileSync(new URL('../data/trip.json', import.meta.url))), DAY = 864e5, day0 = '2026-12-24';

// a learner who does everything on the days it is asked for; skip: days not studied
function live({ kind, days, size, plan = {}, e = {}, skip = () => false }) {
  const pool = Array.from({ length: size }, (_, i) => 'w' + i), cards = {}, log = [], P = { t0: day0, pace: 'steady', from: 4, lv: 5, tips: [], todo: [], ...plan }, E = { kind, d: numKey(dayNum(day0) + days), ...e };
  for (let i = 0; i < days; i++) {
    const now = numKey(dayNum(day0) + i), start = new Date(now + 'T00:00').getTime(), at = start + 10 * 36e5;
    if (skip(i)) { log.push({ i, goals: [], fresh: 0 }); continue; }
    const due = Object.keys(cards).filter(k => cards[k].due <= start + DAY), tips = kind === 'exam' ? [] : tipsFor(T, E), todo = kind === 'trip' ? T.todo : [];
    const goals = dayGoals({ e: E, plan: P, now, pool, cards, due, tips, todo, dayStart: start });
    let fresh = 0;
    for (const g of goals) {
      for (const k of g.ks || []) { if (!cards[k]) fresh++; if (!(cards[k]?.t >= start)) cards[k] = review(cards[k], 3, at, () => .5); }
      if (g.tip) P.tips.push(g.tip);
      if (g.todo) P.todo.push(g.todo);
    }
    for (const g of goals.filter(g => g.id === 'new' || g.id === 'review')) assert.equal(doneIn(g, { cards, dayStart: start }), g.n);
    log.push({ i, goals, fresh });
  }
  return { cards, log, P, E, end: new Date(E.d + 'T00:00').getTime() };
}
test('three months to HSK 5 from level 4: a steady number of words, a check each week, and two weeks of nothing but review', () => {
  assert.equal(suggest('exam', 90, 1600), 'full');
  const s = shape({ kind: 'exam', days: 90, left: 1600, pace: 'full' }), r = live({ kind: 'exam', days: 90, size: 1600, plan: { pace: 'full' }, e: { exam: 'hsk5' } });
  assert.equal(Object.keys(r.cards).length, s.covers);
  assert.ok(s.covers === 1600 && s.minutes <= 60);
  for (const d of r.log) {
    assert.ok(d.fresh <= MOST);
    if (d.i >= 90 - finalDays(90)) assert.equal(d.fresh, 0, 'nothing new at the end');
    assert.ok(d.goals.length >= 2 && d.goals.length <= 5, `day ${d.i}: ${d.goals.map(g => g.id)}`);
  }
  assert.equal(r.log.filter(d => d.goals.some(g => g.id === 'check')).length, 10);
  // the point of the last stretch: every word learned was seen again within it
  const from = r.end - finalDays(90) * DAY;
  assert.deepEqual(Object.keys(r.cards).filter(k => r.cards[k].t < from), []);
});
test('days that are missed spread over the rest, never past what the pace allows', () => {
  const all = live({ kind: 'exam', days: 60, size: 300 }), gap = live({ kind: 'exam', days: 60, size: 300, skip: i => i > 5 && i < 16 });
  assert.equal(Object.keys(all.cards).length, 210, 'most of the words: seven in ten');
  assert.equal(Object.keys(gap.cards).length, 210);
  assert.ok(gap.log[16].fresh > gap.log[5].fresh);
  const near = shape({ kind: 'exam', days: 15, left: 1580, pace: suggest('exam') });   // two weeks to go: the plan still aims for all of them
  assert.ok(near.all && near.perDay > 100 && near.perDay <= MOST, `${near.perDay} a day`);
});
test('a trip is phrases, customs and preparation, not word counts', () => {
  const r = live({ kind: 'trip', days: 25, size: 300, e: { place: 'Beijing' } }), first = r.log[0].goals;
  assert.deepEqual(first.map(g => g.id.split('.')[0]), ['new', 'tip', 'do']);
  assert.equal(first[0].n, 14);
  assert.equal(T.tips.find(t => t.id === r.P.tips[0]).at, 'beijing');
  assert.equal(new Set(r.P.tips).size, 25);
  assert.equal(r.P.todo.length, T.todo.length, 'everything is ready before the day');
  assert.ok(r.log.slice(-finalDays(25)).every(d => !d.fresh));
  assert.ok(Object.values(r.cards).every(c => c.t >= r.end - finalDays(25) * DAY));
  assert.equal(live({ kind: 'trip', days: 6, size: 300, e: { place: 'Xian' } }).P.todo.length, T.todo.length, 'a week is enough to get ready');
  for (let d = 1; d < 12; d++) assert.ok(live({ kind: 'trip', days: d, size: 100 }).log.every(x => x.goals.length), `${d} days`);
  assert.deepEqual(dayGoals({ e: { kind: 'trip', d: day0 }, plan: { t0: day0, pace: 'steady' }, now: day0, pool: ['a'], cards: {} }), []);
});
test('places and festivals are recognised, and only the mainland gets the advice for the mainland', () => {
  assert.deepEqual(['Beijing', '北京', 'Xi’an', 'Shenzhen', 'Taipei', 'Penang', 'Mars'].map(placeOf), ['beijing', 'beijing', 'xian', 'guangdong', 'taiwan', 'malaysia', '']);
  assert.ok(mainland({ place: 'Harbin' }) && !mainland({ place: 'Hong Kong' }));
  assert.ok(!tipsFor(T, { place: 'Taipei' }).some(t => t.at === 'cn' || t.at === 'beijing'));
  assert.deepEqual([festOf(T, { name: 'Chinese New Year with Wei' }), festOf(T, { name: 'Family visit' }, ['Mid-Autumn Festival']), festOf(T, { name: 'Family visit' })], ['spring', 'moon', '']);
  assert.equal(phrasesFor(T, 'spring', 4)[0].f, '新年快乐！');
  assert.ok(phrasesFor(T, '', 0).length > phrasesFor(T, '', 4).length);
});
// syllables in a line of pinyin: one vowel group each, an i, u or ü before another vowel belonging to it
const plainP = p => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const syllables = p => plainP(p).split(/[^a-z]+/).filter(Boolean).reduce((n, w) => n + (w.replace(/(iao|uai|iou|uei|ai|ei|ao|ou|ia|ie|iu|ua|uo|ui|ue|[aeiou])/g, '1').match(/1/g) || []).length, 0);
test('every exam has a word level, and the pinyin of every phrase has as many syllables as characters', () => {
  for (const g of EXAMS) for (const x of g.items) assert.ok(nearLevel(x.v) >= 1 && nearLevel(x.v) <= 7, x.v);
  for (const p of [...T.phrases, ...T.guest, ...Object.values(T.fest).flatMap(f => f.phrases)]) {
    const n = [...p.f].filter(c => /\p{Script=Han}/u.test(c)).length, r = [...p.f].filter(c => c === '儿').length, s = syllables(p.p);
    assert.ok(s <= n && s >= n - r, `${p.f} ${p.p}: ${s} of ${n}`);
  }
  const ids = [...T.tips, ...Object.values(T.fest).flatMap(f => f.tips)].map(t => t.id);
  assert.equal(new Set(ids).size, ids.length);
});
