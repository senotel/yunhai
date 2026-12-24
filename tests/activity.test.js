import test from 'node:test';
import assert from 'node:assert/strict';
import { blankActivity, blankKnown, mergeActivity, mergeKnown, dayTotal, derived, days, skill, skillOf, isKnown, setKnown, setLevel, active, look, A, noteAnswer, dayKey, span, sum } from '../js/activity.js';
import { monthOf, replayStats, sampleStats, replayWaiting, lastMonth } from '../js/replay-data.js';

const rec = o => ({ s: 0, nw: 0, w: [], rv: [0, 0, 0, 0], sk: {}, st: 0, tl: {}, ...o });
test('two devices add up, and merging twice counts nothing twice', () => {
  const a = { ...blankActivity(), since: '2026-12-02', days: { '2026-12-02': { aaaa: rec({ s: 600, nw: 5, rv: [1, 0, 7, 2], sk: { l: [8, 2] }, st: 2, tl: { listen: 1 } }) } } };
  const b = { ...blankActivity(), since: '2026-12-01', days: { '2026-12-02': { bbbb: rec({ s: 300, nw: 2, rv: [0, 1, 3, 0], sk: { l: [4, 0], r: [5, 5] }, st: 1, tl: { listen: 2, read: 1 } }) } } };
  const m = blankActivity(); mergeActivity(m, a); mergeActivity(m, b); mergeActivity(m, a); mergeActivity(m, JSON.parse(JSON.stringify(m)));
  const t = dayTotal(m, '2026-12-02');
  assert.deepEqual([t.s, t.nw, t.st, t.rv, t.sk.l, t.sk.r, t.tl], [900, 7, 3, [1, 1, 10, 2], [12, 2], [5, 5], { listen: 3, read: 1 }]);
  assert.equal(m.since, '2026-12-01');
});
test('a device only grows: an older copy of the same device never takes figures back', () => {
  const m = blankActivity(); mergeActivity(m, { v: 1, days: { '2026-12-02': { aaaa: rec({ s: 600, st: 3 }) } } }); mergeActivity(m, { v: 1, days: { '2026-12-02': { aaaa: rec({ s: 200, st: 1, nw: 4 }) } } });
  assert.deepEqual([dayTotal(m, '2026-12-02').s, dayTotal(m, '2026-12-02').st, dayTotal(m, '2026-12-02').nw], [600, 3, 4]);
});
test('rubbish, a newer version and bad keys are left out', () => {
  const m = blankActivity();
  for (const bad of [null, 5, 'x', { v: 2, days: { '2026-12-02': { aaaa: rec({ s: 9 }) } } }, { v: 1, days: { nope: { aaaa: rec({ s: 9 }) }, '2026-12-02': { 'A B': rec({ s: 9 }), aaaa: { s: -4, rv: 'x', sk: { l: 'q' } } } } }]) mergeActivity(m, bad);
  assert.deepEqual(Object.keys(m.days), ['2026-12-02']); assert.equal(dayTotal(m, '2026-12-02').s, 0);
});
test('an erase holds: older copies are ignored, a newer epoch clears', () => {
  const m = blankActivity(); mergeActivity(m, { v: 1, days: { '2026-12-02': { aaaa: rec({ s: 60 }) } } });
  mergeActivity(m, { v: 1, epoch: 50, days: {} }); assert.deepEqual(m.days, {});
  mergeActivity(m, { v: 1, epoch: 10, days: { '2026-12-02': { aaaa: rec({ s: 60 }) } } }); assert.deepEqual(m.days, {});
});
test('past days come from the saved state and are marked; nothing is invented', () => {
  const t = new Date(2026, 10, 14, 10).getTime(), state = { log: [['好', t, 3, 0, 'card', 4], ['好', t + 864e5, 1, 1, 'card', 4], ['是', t + 864e5, 4, 0, 'card', 2]], done: { 't1u1.l1': { t }, 'rv.2026-11-14': { t } }, days: { '2026-11-14': 3, '2026-11-20': 1 } };
  const d = derived(state); assert.deepEqual([d['2026-11-14'].rv, d['2026-11-14'].nw, d['2026-11-14'].st, d['2026-11-14'].s, d['2026-11-15'].rv, d['2026-11-15'].w], [[0, 0, 1, 0], 1, 1, 0, [1, 0, 0, 1], ['是']]);
  const act = { ...blankActivity(), since: '2026-11-20', days: { '2026-11-20': { aaaa: rec({ s: 120, sk: { r: [3, 1] } }) } } }, rows = days(act, state);
  assert.deepEqual(rows.map(r => [r.day, r.est, r.s, r.steps]), [['2026-11-14', true, 0, 3], ['2026-11-15', true, 0, 0], ['2026-11-20', false, 120, 1]]);
  assert.deepEqual(skill(rows, 'r'), { right: 3, n: 4, pct: 75 }); assert.equal(skill(rows, 'l').pct, null);
});
test('skills', () => { assert.deepEqual(['listen', 'pairs', 'speak', 'write', 'meaning', 'reading', 'zzz'].map(t => skillOf(t)), ['l', 'l', 's', 'w', 'r', 'r', 'r']); assert.equal(skillOf('zzz', 'listening'), 'l'); });
test('study time needs a visible page touched in the last minute', () => { assert.equal(active(100000, 50000, false), true); assert.equal(active(100000, 30000, false), false); assert.equal(active(100000, 99000, true), false); assert.equal(span(125 * 60), '2 h 5 min'); });
test('looking at the state counts only what happened since the last look', () => {
  const now = Date.now(), state = { cards: { 老: { n: 3, t: now - 9e6 } }, log: [], done: {} };
  look(state, now - 5000, {}); const day = dayKey(now), before = dayTotal(A, day) || rec({});
  state.cards.新 = { n: 1, t: now - 1000 }; state.cards.远 = { n: 1, t: now - 9e6 };            // one met just now, one that arrived from another device
  state.log.push(['新', now - 900, 3, 0, 'card', 3], ['新', now - 800, 1, 0, 'card', 3]); state.done['t1u1.l1'] = { t: now - 500 }; state.done['t1u1.l2'] = { t: now - 9e6 };
  look(state, now, { listen: 2 }); look(state, now + 5000, { listen: 2 }); noteAnswer('listen', true); noteAnswer('listening', false); noteAnswer('speak', true);
  const t = dayTotal(A, day);
  assert.deepEqual([t.nw - before.nw, t.rv[2] - before.rv[2], t.rv[0] - before.rv[0], t.st - before.st, t.tl.listen, t.sk.l, t.sk.s], [1, 1, 1, 1, 2, [1, 1], [1, 0]]);
});
test('known words: single words, whole levels, taking back, latest wins', () => {
  const lv = new Map([['爱', '1'], ['八', '1'], ['安慰', '5']]), K = blankKnown();
  setKnown(K, '安慰', true, 10); setLevel(K, '1', true, ['爱', '八'], 20); setKnown(K, '八', false, 30);
  assert.deepEqual(['爱', '八', '安慰', '无'].map(w => isKnown(K, w, lv)), [true, false, true, false]);
  const other = blankKnown(); setKnown(other, '八', true, 40); setLevel(other, '1', false, [], 5); mergeKnown(K, other);
  assert.deepEqual(['爱', '八'].map(w => isKnown(K, w, lv)), [true, true]);
  mergeKnown(K, { v: 1, epoch: 99 }); assert.equal(isKnown(K, '爱', lv), false);
});
test('the Replay is about the month before, and waits from the 1st to the 7th', () => {
  assert.equal(lastMonth(new Date(2026, 11, 24)), '2026-11'); assert.equal(lastMonth(new Date(2027, 0, 3)), '2026-12');
  assert.deepEqual(monthOf('2028-02'), { ym: '2028-02', len: 29, name: 'February', year: 2028, first: '2028-02-01', last: '2028-02-29' });
  const seen = {}; assert.equal(replayWaiting(new Date(2027, 0, 3), { seen, always: false }), true); assert.equal(replayWaiting(new Date(2027, 0, 8), { seen, always: false }), false);
  assert.equal(replayWaiting(new Date(2027, 0, 3), { seen: { '2026-12': 1 }, always: false }), false); assert.equal(replayWaiting(new Date(2026, 11, 24), { seen, always: true }), true);
});
test('a month of real numbers, and a thin month falls back to the sample, marked', () => {
  const rows = [], dk = i => `2026-11-${String(i).padStart(2, '0')}`;
  for (let i = 1; i <= 30; i++) if (i % 5) rows.push({ day: dk(i), s: 900, nw: i === 14 ? 30 : 6, w: ['安慰'], rv: [1, 0, 8, 1], sk: { l: [9, 1], r: [7, 3] }, st: 2, tl: {}, steps: i === 14 ? 60 : 12, est: i < 10 });
  const st = replayStats({ rows, ym: '2026-11', cards: { 安慰: { l: 4, n: 9, gd: 1, t: new Date(2026, 10, 20).getTime() } }, words: [{ k: '安慰', w: '安慰', p: 'ānwèi', g: 'to comfort' }], log: rows.map((r, i) => ['安慰', new Date(r.day + 'T10:00').getTime(), i % 6 ? 3 : 1, 2, 'card', 3]), hsk: { before: [5, 31], after: [5, 44] } });
  assert.equal(st.sample, false); assert.equal(st.words, sum(rows, r => r.nw)); assert.equal(st.days, 24); assert.equal(st.best.day, '2026-11-14'); assert.equal(st.avg, Math.round(st.words / 24));
  assert.deepEqual([st.listen, st.read, st.streak, st.hard.w, st.minutes], [90, 70, 4, '安慰', 360]); assert.equal(st.kept, 83);
  const thin = replayStats({ rows: rows.slice(0, 2), ym: '2026-11', cards: {}, words: [], log: [] }); assert.equal(thin.sample, true); assert.equal(thin.ym, '2026-11'); assert.equal(sampleStats('2026-11').words > 100, true);
});
