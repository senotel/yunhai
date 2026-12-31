// Grammar stops: every question can be answered in one way, every answer says why, and a point comes back in new sentences later
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { NODES, nodesOf, isPunct } from '../js/exercises.js';
globalThis.addEventListener ||= () => {};
const { fill, G, stopSteps, back, mixIn, learned } = await import('../js/grammar.js'), { state } = await import('../js/store.js');
const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url))), outline = read('data/outline.json').flatMap(t => t.units), text = s => s.t.join('');
const words = read('data/words.json'), at = new Map(words.map((w, i) => [w.w, i])), theme = read('data/theme1.json').units; fill(read('data/grammar.json'));
// the points of Chapter 1 have stops of their own; those of the later chapters are taught inside the lessons (tests/summit.test.js)
const OWN = G.list.filter(p => outline.find(u => u.id === p.u).g);

test('each point has its stop on the road, after a stop that is there', () => {
  for (const p of OWN) {
    const u = outline.find(u => u.id === p.u), g = u.g.find(g => g.n === p.n), road = nodesOf(u).map(n => n.n);
    assert.deepEqual([g.t, g.en, g.at], [p.t, p.en, p.at]); assert.equal(road.indexOf(p.n), road.indexOf(p.at) + 1 + u.g.filter(x => x.at === p.at).findIndex(x => x.n === p.n)); assert.equal(road.length, NODES.length + u.g.length);
  }
});
test('a stop shows, then asks in several ways, and never the same kind twice running', () => {
  for (const p of OWN) {
    const q = stopSteps(p), kinds = q.map(s => s.q || s.type);
    assert.equal(kinds[0], 'gram'); assert.ok(q.length >= 7 && q.length <= 11, p.id); assert.ok(new Set(kinds).size >= 5, p.id); assert.ok(p.more.length >= 4, p.id);
    kinds.forEach((k, i) => i && k !== 'job' && assert.notEqual(k, kinds[i - 1], `${p.id} ${i}`));
    assert.deepEqual(JSON.parse(JSON.stringify(q)), q); assert.ok(p.x.length >= 3, 'the explanation: when, order, what it is mixed up with');
  }
});
test('every question has one right answer, a reason and its translations', () => {
  for (const p of OWN) {
    const all = [...p.steps, ...p.more], lines = all.map(x => text(x.s)); assert.equal(new Set(lines).size, lines.length, `${p.id}: a sentence is asked about twice`);
    for (const x of all) {
      const w = `${p.id}: ${text(x.s)}`; assert.ok(x.s.e, w); assert.ok(!/[\u4e00-\u9fff]/.test(x.s.e), w); assert.ok(x.s.p.every((y, i) => y || isPunct(x.s.t[i])), w);
      if (x.q === 'build') { assert.ok(x.s.t.filter(t => !isPunct(t)).length >= 4, w); continue; }
      assert.ok(x.why?.length > 15, w);
      if (x.q === 'fill') { assert.equal(x.o.filter(o => o === x.s.t[x.s.i]).length, 1, w); assert.equal(new Set(x.o).size, 3, w); assert.equal(x.oe.length, 3, w); assert.ok(x.op.every(Boolean), w); assert.equal(x.op[x.o.indexOf(x.s.t[x.s.i])], x.s.p[x.s.i], w + ': the right word is read as in its sentence'); }
      if (x.q === 'mean') { assert.ok(x.ask && x.o[x.a] && new Set(x.o).size === 3, w); }
      if (x.q === 'job') assert.ok(p.d && [0, 1].includes(x.a), w);
      if (x.q === 'fix') { assert.notEqual(text(x.bad), text(x.s), w); }
    }
    if (p.kind === 'use') { const a = p.steps.filter(x => x.q === 'job').map(x => x.a); assert.ok(a.includes(0) && a.includes(1), 'both uses are asked for'); assert.ok(p.d.rule && p.d.old && p.d.new); }
  }
});
test('a stop only uses course words already taught', () => {
  for (const p of OWN) {
    const u = theme.find(u => u.id === p.u), k = { p1: 1, p2: 2, p3: 3 }[p.at] || 4, known = new Set(theme.slice(0, theme.indexOf(u)).flatMap(v => v.lessons.flatMap(l => l.words)).concat(u.lessons.slice(0, k).flatMap(l => l.words)));
    for (const x of p.steps) for (const t of x.s.t) if (t.length > 1 && at.has(t) && !['共同', '双方', '不得了'].includes(t)) assert.ok(known.has(words[at.get(t)].k), `${p.id}: ${t} in ${text(x.s)}`);
  }
});
test('a point comes back later, each time in another sentence, sooner when it was missed', () => {
  state.gram = {}; const p = G.list[0], t0 = 1e12, day = 864e5; assert.deepEqual(back('r1', t0), []);
  learned(stopSteps(p), t0); assert.equal(state.gram[p.id].n, 1);
  const a = back('r1', t0 + 1e6); assert.equal(a.length, 1); assert.deepEqual(back('d', t0 + 9 * day), [], 'no place in a dialogue'); assert.deepEqual(back('g2', t0), []);
  learned(a, t0 + day); assert.equal(state.gram[p.id].n, 2); assert.deepEqual(back('l3', t0 + day + 1e6), [], 'not due yet');
  const b = back('l3', t0 + 3 * day); assert.equal(b.length, 1); assert.notEqual(text(b[0].s), text(a[0].s));
  learned([{ ...b[0], miss: 1 }], t0 + 3 * day); assert.equal(state.gram[p.id].n, 1); state.gram = {};
});
test('what comes back is spread out, never first, last or beside its own kind', () => {
  const q = ['word', 'meaning', 'word', 'cloze', 'order', 'pairs', 'listen', 'type', 'order', 'spell', 'write'].map((type, i) => ({ type, k: 'k' + i })), add = [0, 1, 2].map(i => ({ type: i % 2 ? 'gq' : 'order', gid: 'x' + i })), out = mixIn(q, add);
  assert.equal(out.length, 14); assert.deepEqual(out.filter(s => !s.gid), q); assert.ok(!out[0].gid && !out.at(-1).gid);
  out.forEach((s, i) => { if (s.gid) { assert.notEqual(out[i - 1].type, s.type); assert.notEqual(out[i + 1].type, s.type); assert.notEqual(out[i - 1].type, 'word'); } });
});
