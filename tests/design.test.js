// A chapter written step by step (content/design, tools/design.mjs): the rules of docs/special-lessons.md, checked on every stop as it is really dealt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { nodesOf, stepsFor, asks, EAR, isPunct } from '../js/exercises.js';
import { vary, kind } from '../js/vary.js';
const R = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url))), words = R('data/words.json'), list = Object.values(words), byKey = Object.fromEntries(list.map(w => [w.k, w])), outline = R('data/outline.json');
const themes = Array.from({ length: 16 }, (_, i) => R(`data/theme${i + 1}.json`)), units = themes.flatMap(t => t.units), grammar = R('data/grammar.json').points, text = s => s.t.join('');
const src = readdirSync(new URL('../content/design', import.meta.url)).filter(f => f.endsWith('.json')).map(f => R('content/design/' + f));
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const strokes = th => new Set(Object.keys(R(`data/strokes${th}.json`)));

for (const d of src) {
  const i = units.findIndex(u => u.id === d.id), unit = units[i], ou = outline.flatMap(t => t.units).find(u => u.id === d.id), nodes = nodesOf(ou), th = themes.findIndex(t => t.units.includes(unit)) + 1, ctx = seed => ({ pool: list.filter(w => w.th === th), audio: true, strokes: strokes(th), rnd: rnd(seed), due: [], more: R(`data/more${th}.json`).s });
  const deal = (n, seed = 7) => stepsFor(n, unit, byKey, ctx(seed)), lineOf = s => /^(cloze|type|spell|order|speak|meaning|listen|write)$/.test(s.type) && s.s ? text(s.s) : null;
  test(`${d.id}: every stop but the recall check is written, named and counted`, () => {
    for (const n of nodes) { assert.ok(ou.names[n.n], n.n); if (n.n !== 'v') assert.equal(deal(n.n).length, unit.design.q[n.n].length, n.n + ' loses a step'); if (n.n !== 'v') assert.equal(n.len, unit.design.q[n.n].length); }
    for (const [n] of ou.parts) assert.ok(nodes.some(x => x.n === n)); for (const n of Object.keys(ou.can)) assert.ok(nodes.some(x => x.n === n)); assert.equal(new Set(Object.values(ou.names)).size, Object.keys(ou.names).length);
  });
  test(`${d.id}: few kinds a stop, never one twice in a row, a signature that returns, at most one surprise`, () => {
    for (const n of nodes) for (const seed of [3, 11, 42]) {
      if (n.n === 'v') continue; const q = deal(n.n, seed), kinds = new Set(q.filter(s => !['word', 'gram', 'pull', 'story', 'dialogue'].includes(s.type)).map(s => s.type)), most = /^r/.test(n.n) ? 5 : 4;
      assert.ok(kinds.size <= most, `${n.n}: ${[...kinds]}`); q.forEach((s, i) => i && assert.notEqual(kind(s), kind(q[i - 1]), `${n.n} step ${i}: ${s.type} twice`));
      q.forEach((s, i) => i && s.k && s.k === q[i - 1].k && assert.fail(`${n.n} step ${i}: ${s.k} twice running`)); assert.ok(q.filter(s => s.type === 'pull').length <= 1, n.n);
      const times = Math.max(...[...kinds].map(k => q.filter(s => s.type === k).length)); if (q.length > 6) assert.ok(times >= 3, n.n + ' has no gesture that returns');
      assert.deepEqual(vary(q, { byKey, pool: list.slice(0, 60), rnd: rnd(seed) }).map(s => s.type), q.map(s => s.type), n.n + ' is dealt as it was written');
    }
  });
  test(`${d.id}: taught before it is asked, and nothing asked twice`, () => {
    const met = new Set(list.filter(w => units.findIndex(u => u.id === w.u) < i).map(w => w.k)), before = {};
    for (const n of nodes) { if (n.n === 'v') continue; for (const s of deal(n.n)) { if (s.type === 'word') met.add(s.k); else if (s.k && s.m !== 'open') assert.ok(met.has(s.k), `${n.n} asks for ${s.k} too early`); if (/^r|^k$/.test(n.n)) continue; for (const a of asks(s, unit, byKey)) { if (/^(wait|mist|socket|doors|gq):/.test(a)) continue; assert.ok(!before[a], `${a} in ${n.n} and ${before[a]}`); before[a] = n.n; } } }
    for (const l of unit.lessons) for (const k of l.words) assert.ok(met.has(k), k);
  });
  // The first two stops of a word keep to its story. From the third on it is recalled in a line it has not been recalled in before (at Pictures a photograph keeps its own caption)
  test(`${d.id}: from its third stop on a word travels`, () => {
    const at = {}, had = {}, told = new Set([...unit.dialogues.flatMap(x => x.l.map(l => text(l.s))), ...unit.story.p.map(text)]);
    for (const n of nodes) { if (n.n === 'v' || n.n === 'x1') continue; const here = {}; for (const s of deal(n.n)) { const l = lineOf(s); if (!s.k || !l || s.type === 'write' || s.pass === 2) continue; const c = (at[s.k] ||= new Set()); c.add(n.n); if (c.size > 2 && !/^(meaning|listen)$/.test(s.type)) { assert.ok(!(had[s.k]?.[l] && had[s.k][l] !== n.n), `${n.n}: ${s.k} again in ${l} (${had[s.k]?.[l]})`); } (here[s.k] ||= []).push(l); } for (const [k, ls] of Object.entries(here)) for (const l of ls) (had[k] ||= {})[l] ||= n.n; }
  });
  test(`${d.id}: the new steps carry all they need, and a wrong choice says why`, () => {
    for (const [n, q] of Object.entries(unit.design.q)) for (const s of q) {
      const ok = x => { assert.ok(x?.t?.length === x?.p?.length && x.e, `${n} ${s.type}: a line without pinyin or English`); x.t.forEach((t, i) => assert.equal(!x.p[i], isPunct(t), `${n}: ${t} in ${text(x)}`)); }, why = w => assert.ok(w && !/[\u4e00-\u9fff]{8}/.test(w) && w.length < 110, `${n} ${s.type}: ${w}`);
      if (s.type === 'mist') { ok(s.s); assert.ok(s.h); if (s.m === 'pay') { assert.equal(s.o.length, 3); assert.equal(new Set(s.o).size, 3); assert.ok(q.some(x => x.m === 'open' && text(x.s) === text(s.s)), `${n}: paid without having been open`); } }
      if (s.type === 'wait') { assert.ok(s.o.some(x => x.ok) && s.o.some(x => !x.ok) && s.o.length < 4); if (s.hear) ok(s.hear); for (const x of s.o) { ok(x.s); if (x.r) ok(x.r); assert.ok(x.e, 'the scene answers'); if (!x.ok) why(x.why); } }
      if (s.type === 'pull') assert.equal(s.of.map(x => x.z).join(''), s.w.w);
      if (s.type === 'wheel') { assert.ok(s.o.length > 2); for (const o of s.o) { ok(o.s); assert.equal(s.a.map(x => x ?? o.z).join(''), text(o.s).replace(/[。！？]$/, '')); } }
      if (s.type === 'doors') { assert.ok(s.rule); assert.ok(s.items.length >= 4); for (const x of s.items) why(x.why); for (const d of [0, 1]) assert.ok(s.items.filter(x => x.d === d).length > 1); }
      if (s.type === 'socket') { ok(s.s); assert.ok(s.i >= 0); assert.ok(s.x.some(x => x.ok) && s.x.some(x => !x.ok)); for (const x of s.x) { ok(x.s); assert.ok(text(x.s).includes(x.w)); why(x.why); } }
      if (s.type === 'hinge') { ok(s.a); assert.ok(s.o.length >= 3); for (const x of s.o) { ok(x.b); why(x.why); } assert.equal(new Set(s.o.map(x => text(x.b))).size > 1, true); }
      if (s.type === 'gq') assert.ok(s.q === 'fix' ? s.bad : s.a >= 0, text(s.s)); if (s.type === 'cloze' || s.type === 'type') assert.equal(s.s.t[s.s.i], byKey[s.k].w);
      if (s.type === 'cloze' && s.opts) { assert.ok(s.opts.includes(byKey[s.k].w) && s.opts.length === 3); }
    }
  });
  test(`${d.id}: a rule is told after its cases, a structure after it was turned`, () => {
    for (const p of grammar.filter(p => p.u === d.id)) { const q = unit.design.q[p.n], g = q.findIndex(s => s.type === 'gram'); assert.ok(g > 0, p.n); assert.equal(q[g].gid, p.id); assert.ok(q.filter(s => s.gid === p.id).length > 3, p.n + ' has too little of its own point'); assert.ok(q.slice(g).some(s => s.gid && s.gid !== p.id) || p === grammar.find(x => x.id === 'de-result'), p.n + ' mixes in no older point'); }
  });
  test(`${d.id}: two new words of one lesson that share a character are never offered together`, () => {
    for (const l of nodes.filter(n => /^l\d/.test(n.n))) { const ws = unit.lessons[l.n[1] - 1].words.map(k => byKey[k]); for (const a of ws) for (const b of ws) if (a !== b && [...a.w].some(c => b.w.includes(c))) for (const s of deal(l.n)) { const all = s.opts || s.ks || []; assert.ok(![[a.w, b.w], [a.g, b.g], [a.k, b.k]].some(([x, y]) => all.includes(x) && all.includes(y)), `${l.n} ${s.type}: ${a.w} and ${b.w}`); } }
  });
  test(`${d.id}: ends on a line nobody has understood yet, and the next chapter answers it`, () => {
    const last = unit.design.q.s.at(-1); assert.equal(last.type + last.m, 'mistopen'); const nx = units[i + 1], first = stepsFor('l1', nx, byKey, ctx(5))[0]; assert.equal(first.type + first.m, 'mistpay'); assert.equal(first.o.length, 3);
  });
  test(`${d.id}: without sound no stop is left empty`, () => { for (const n of nodes) if (n.n !== 'v') assert.ok(deal(n.n).filter(s => !EAR.has(s.type)).length > 4, n.n); });
}
