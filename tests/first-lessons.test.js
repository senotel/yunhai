import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.self ||= globalThis; globalThis.MutationObserver ||= class { observe() {} disconnect() {} }; globalThis.Audio ||= class { addEventListener() {} setAttribute() {} pause() {} play() { return Promise.resolve(); } };
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === Symbol.iterator ? [][Symbol.iterator] : any, apply: () => any, construct: () => any, set: () => true });   // a page where nothing is there and nothing fails
globalThis.document ||= any; globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
globalThis.addEventListener ||= () => {}; globalThis.localStorage ||= { getItem: () => null, setItem() {} };
const { FIRST, L } = await import('../js/first-lesson.js'), { COURSES } = await import('../js/paths.js'), { DOORS, LEVELS, LIFE, WHY, WHEN, goalLine } = await import('../js/ahead.js'), { NODES } = await import('../js/exercises.js'), { PARTS, STEPS_OF } = await import('../js/minutes.js');
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url))), text = s => s.t.join('');

test('every course has a first lesson of its own, short, no two built alike, and nothing twice running', () => {
  for (const c of COURSES) if (c.id !== 'summit') assert.ok(FIRST[c.id], c.id); const shapes = [];
  for (const [id, f] of Object.entries(FIRST)) { const q = f.q(x => [...x]); assert.ok(q.length >= 6 && q.length <= 9, id); assert.equal(q[0].type, 'open1'); if (id !== 'rush') { shapes.push(q.map(s => s.type).join()); q.forEach((s, i) => { if (s.type !== 'meet1') assert.notEqual(s.type, q[i - 1]?.type, id); }); } }
  assert.ok(new Set(shapes).size >= 3);
});
test('a line is met before it is asked for, and the right answer is among the choices', () => {
  for (const [id, f] of Object.entries(FIRST)) { const met = new Set(); for (const s of f.q(x => [...x])) { if (s.type === 'meet1') { met.add(s.n); assert.ok(s.key.every(k => L[s.n].t.includes(k)), id + s.n); } if (s.type === 'reply1') { assert.ok(met.has(s.n), id); assert.ok(s.opts.includes(L[s.n])); } if (s.type === 'order') assert.ok(text(s.s).replace(/[，？。！]/g, '').split('').every(ch => s.tiles.join('').includes(ch))); if (s.type === 'tact') assert.ok(s.opts.includes(s.ok)); } }
});
test('its lines have pinyin for every character and a recording, normal and slow', () => {
  const have = new Set(); for (let n = 0; n < 20; n++) for (const rows of Object.values(J(`data/voice${n}.json`))) for (const r of rows) if (r[1]) have.add(r[0]);
  for (const s of Object.values(L)) { s.t.forEach((t, i) => { const n = [...t.replace(/[^\p{Script=Han}]/gu, '')].length; assert.equal(n ? (s.p[i].match(/[aāáǎàeēéěèiīíǐìoōóǒòuūúǔùü]+/gi) || []).length : 0, n, t); }); for (const k of ['', '~']) assert.ok(have.has(k + text(s)), k + text(s)); }
});
test('where it leads promises nothing, and a goal reads as a sentence', () => {
  assert.equal(LEVELS.length, LIFE.length); for (const d of DOORS) assert.doesNotMatch(d.t + d.e, /guarantee|you (will|can) (get|enter)|get you in/i);
  for (const w of WHY) for (const t of WHEN) assert.match(goalLine(w[0], t[0]), /^One lesson (in the|at) .+, .+\.$/); assert.equal(goalLine('', 'am'), '');
});
test('a chapter’s parts start at stops that exist, in order; every kind of stop has a length', () => {
  const camp = J('data/camp.json').chapters; for (const [id, ps] of Object.entries(PARTS)) { const ns = !/^b/.test(id) ? NODES : camp[id.slice(1) - 1].stops, at = ps.map(([n]) => ns.findIndex(x => x.n === n)); assert.equal(at[0], 0); at.forEach((i, k) => assert.ok(!k || i > at[k - 1], id)); }
  for (const n of NODES) assert.ok(STEPS_OF[n.type], n.type);
});
