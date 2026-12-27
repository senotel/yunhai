import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { round } from '../js/further.js';
const d = JSON.parse(fs.readFileSync(new URL('../data/camp.json', import.meta.url))), units = d.chapters.map((c, i) => ({ ...c, id: 'b' + (i + 1) })).filter(c => c.stops), names = Object.keys(d.names), HAN = /\p{Script=Han}/u;
const mix = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.floor(Math.random() * i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
test('another round: only words already met, answers always there, never the same choice twice', () => {
  for (const u of units) for (let n = 1; n <= u.stops.length; n++) for (let z = 0; z < 12; z++) {
    const done = {}; for (const x of units) { if (x === u) { for (const s of x.stops.slice(0, n)) done[`${x.id}.${s.n}`] = 1; break; } for (const s of x.stops) done[`${x.id}.${s.n}`] = 1; }
    const q = round(u, units, { done, names, shuffle: mix }); if (!q) { assert.ok(u === units[0] && n < 4); continue; }
    assert.equal(q.length, 12); const W = Object.fromEntries(units.flatMap(x => x.words).map(w => [w.k, w])), met = new Set([...names, ...units.flatMap(x => x.stops.filter(s => done[`${x.id}.${s.n}`]).flatMap(s => s.q.filter(y => y.type === 'word').map(y => W[y.k].w)))]);
    for (const s of q) { if (s.s) for (const t of s.s.t) assert.ok(!HAN.test(t) || met.has(t), t); if (s.opts) assert.equal(new Set(s.opts).size, s.opts.length, JSON.stringify(s)); if (s.k) assert.ok(met.has(W[s.k].w)); if (s.type === 'order') for (const t of s.s.t) assert.ok(!HAN.test(t) || s.tiles.includes(t)); if (s.type === 'listen') { assert.equal(s.opts.length, 3); assert.equal(s.opts[0], W[s.k].w); } }
  }
});
