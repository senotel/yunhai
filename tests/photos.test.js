// One photograph stands for one word. None is shared by two words, none is missing, and a stop opens with a photograph that exists.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { picOf, openPic } from '../js/exercises.js';
const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
test('one photograph, one word', () => {
  for (let n = 1; n <= 16; n++) { const art = read(`art/${n}.json`); for (const u of read(`data/theme${n}.json`).units) {
    const of = {}, say = (p, w) => { assert.ok(art[p], `${u.id}: photograph ${p} is missing`); assert.ok(!of[p] || of[p] === w, `${u.id}: one photograph for ${of[p]} and ${w}`); of[p] = w; };
    for (const p of u.pics.flat()) { assert.equal(typeof p.w, 'string'); if (p.w) { assert.ok(p.s.t.includes(p.w), `${u.id} ${p.w}`); say(p.pic.p, p.w); } }
    for (const [k, x] of Object.entries(u.words || {})) { say(x.pic.p, k); assert.equal(picOf(u, { w: k }), null, `${k} has two photographs`); }
    for (const o of u.open || []) assert.ok(openPic(u, o)?.p, `${u.id}: ${o.q}`);
  } }
});
