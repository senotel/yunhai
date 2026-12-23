import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lessonSteps, storySteps, placeable } from '../js/exercises.js';
const read = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const words = read('words.json'), byKey = Object.fromEntries(words.map(w => [w.k, w]));

test('1,600 distinct words, each taught in one lesson', () => {
  assert.equal(words.length, 1600);
  const taught = [];
  for (let n = 1; n <= 16; n++) for (const u of read(`theme${n}.json`).units) for (const l of u.lessons) taught.push(...l.words);
  assert.equal(new Set(taught).size, 1600);
  assert.equal(taught.length, 1600);
});
test('every lesson and pit stop yields valid steps', () => {
  for (let n = 1; n <= 16; n++) {
    const pool = words.filter(w => w.th === n);
    for (const u of read(`theme${n}.json`).units) {
      for (const l of u.lessons) {
        const ws = l.words.map(k => byKey[k]), q = lessonSteps(l, ws, pool, true);
        for (const s of q) {
          const w = byKey[s.k];
          if (s.type === 'meaning') { assert.equal(s.opts.length, 4); assert.ok(s.opts.includes(w.g)); }
          if (s.type === 'listen') { assert.equal(s.opts.length, 4); assert.ok(s.opts.includes(w.w)); }
          if (s.type === 'slot') assert.ok(placeable(w));
          if (s.type === 'cloze') assert.equal(new Set(s.opts).size, 3);
        }
        for (const w of ws) assert.equal(w.s.t[w.s.i], w.w);
        assert.equal(q.filter(s => s.type === 'word').length, ws.length);
        for (const x of l.qs) assert.ok(x.o[x.a]);
      }
      const us = u.lessons.flatMap(l => l.words).map(k => byKey[k]);
      assert.ok(storySteps(u, us, []).length >= 15);
    }
  }
});
