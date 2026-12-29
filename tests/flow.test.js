// What stands between the lessons of a chapter: the line a stop is there for, what can be said at a part's end, and only true words about the learner.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.self ||= globalThis; globalThis.MutationObserver ||= class { observe() {} disconnect() {} }; globalThis.Audio ||= class { addEventListener() {} setAttribute() {} pause() {} play() { return Promise.resolve(); } };
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === Symbol.iterator ? [][Symbol.iterator] : any, apply: () => any, construct: () => any, set: () => true });   // a page where nothing is there and nothing fails
globalThis.document ||= any; globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
globalThis.addEventListener ||= () => {}; globalThis.localStorage ||= { getItem: () => null, setItem() {} };
const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
const { lineFor, canOf, gainOf, noteOf, tookAll, long, when } = await import('../js/flow.js'), { PARTS } = await import('../js/minutes.js'), { NODES } = await import('../js/exercises.js');
const camp = read('data/camp.json'), theme = read('data/theme1.json'), S = (...t) => ({ t }), DAY = 864e5, NOW = new Date(2026, 5, 10, 15).getTime();

test('every stop of the first chapters has a line, with one of its own words in the mist', () => {
  for (const u of camp.chapters.filter(c => c.stops)) for (const n of u.stops.filter(n => n.q.some(s => s.s?.t))) {
    const l = lineFor(u, n); assert.ok(l, `${u.id} ${n.n}`); assert.ok(l.s.t.includes(l.s.t[l.hide]) && /\p{Script=Han}/u.test(l.s.t[l.hide]), `${u.id} ${n.n}: a word is hidden, not a mark`);
  }
  const u = theme.units[0], o = u.open[0].s, l = lineFor({}, NODES.find(n => n.n === 'l1'), { unit: u }); assert.equal(l.s, o);
  assert.equal(lineFor({}, { n: 'c', type: 'cards' }, { unit: u }), null);
});
test('the end of a part lists real lines: the written ones first, else those the learner built there, each once', () => {
  const b1 = camp.chapters[0], at = PARTS.b1.map(p => b1.stops.findIndex(s => s.n === p[0])), all = b1.stops.flatMap(n => n.q.map(s => s.s)).filter(Boolean);
  at.forEach((a, i) => { const c = canOf(b1, b1.stops.slice(a, at[i + 1])); assert.ok(c.length && c.length <= 5, PARTS.b1[i][1]); assert.equal(new Set(c.map(x => x.s.t.join(''))).size, c.length); for (const x of c) assert.ok(x.s.t.length && (x.en || x.s.e || all.includes(x.s))); });
  const x = { s: S('你好', '！'), en: 'Greet anyone' }, y = { s: S('再见', '！'), en: 'Say goodbye' };
  assert.deepEqual(canOf({}, [{ n: 'z1', can: [x] }, { n: 'z2', can: [y, x] }]), [x, y]); assert.deepEqual(canOf({ can: { l2: [y] } }, [{ n: 'l1' }, { n: 'l2' }]), [y]);
  assert.deepEqual(canOf({ can: [y] }, [{ n: 'z1', can: [x] }], { whole: true }), [y]);
});
test('one change against the learner’s own past, and only a true one', () => {
  const r = (k, d, g, form = 'type', sec = 5, fl = 0) => [k, NOW - d * DAY, g, 0, form, sec, 0, fl], since = NOW - DAY / 2;
  assert.equal(gainOf([], since), null); assert.equal(gainOf([r('a', 0, 3)], since), null, 'nothing before it');
  assert.equal(gainOf([r('a', 2, 1), r('a', 0, 3)], since).kind, 'back'); assert.equal(gainOf([r('a', 2, 1), r('a', 1, 3)], since), null, 'not in this part');
  assert.equal(gainOf([r('a', 2, 1), r('a', 0, 1)], since), null, 'missed again'); assert.equal(gainOf([r('a', 2, 1, 'lesson'), r('a', 0, 3)], since), null, 'a lesson asks nothing');
  assert.deepEqual(gainOf([r('a', 3, 3, 'type', 8), r('a', 0, 3, 'type', 3)], since), { kind: 'fast', k: 'a', a: 8, b: 3 }); assert.equal(gainOf([r('a', 3, 3, 'type', 8), r('a', 0, 3, 'type', 6)], since), null);
  assert.equal(gainOf([r('a', 3, 3, 'type', 8), r('a', 0, 3, 'choice', 2)], since), null, 'two kinds of question are not compared'); assert.equal(gainOf([r('a', 2, 1), r('a', 0, 3)], since, () => false), null);
});
test('a right answer is quiet unless something true and unexpected happened', () => {
  const row = (d, g, form, sec = 5) => ['a', NOW - d * DAY, g, 0, form, sec, 0, 0], q = o => noteOf({ rows: [], form: 'type', sec: 3, ...o }, NOW)?.[1] || '';
  assert.equal(q({}), ''); assert.equal(q({ rows: [row(2, 3, 'type', 5)] }), '');
  assert.match(q({ rows: [row(1, 1, 'choice')] }), /missed this yesterday/); assert.equal(q({ rows: [row(1, 1, 'choice')], flags: 1 }), '', 'not after a hint');
  assert.match(q({ rows: [row(1, 2, 'choice')] }), /From memory/); assert.equal(q({ rows: [row(1, 2, 'choice')], told: ['mind'] }), '');
  assert.match(q({ rows: [row(5, 3, 'type', 9)], sec: 3 }), /3\.0 s.*9\.0/); assert.match(q({ again: true }), /Missed before/); assert.match(q({ also: true }), /Another right way/);
});
test('the time is the sum of what was measured, or nothing', () => {
  const o = { a: [6e4, 100], b: [12e4, 50] }; assert.deepEqual(tookAll(['a', 'b'], 0, o), { ms: 18e4, from: 50 }); assert.equal(tookAll(['a', 'c'], 0, o), null); assert.equal(tookAll(['a', 'b'], 70, o), null, 'erased since');
  assert.equal(long(18e4), '3 minutes'); assert.equal(long(6e4), '1 minute'); assert.equal(long(2e4), 'less than a minute'); assert.equal(when(NOW - DAY, NOW), 'yesterday'); assert.equal(when(NOW - 60e3, NOW), 'earlier');
});
