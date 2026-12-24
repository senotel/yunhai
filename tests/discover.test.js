// Discover: the shelf's words exist, a made lesson turns into exercises whatever its flow, and a shared link comes back the same.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const J = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const words = J('data/words.json'), topics = J('data/topics.json');
const src = readFileSync(new URL('../js/made.js', import.meta.url), 'utf8');
const { stepsFor } = await import('../js/exercises.js');
const byKey = Object.fromEntries(words.map(w => [w.k, w])), byWord = Object.fromEntries(words.map(w => [w.w, w]));
const BL = [...src.matchAll(/^  \['(\w+)', '[^']+', '[^']+', '(\w+)', \d+\]/gm)].map(m => m[1]);
const rows = [...src.matchAll(/^  \['(\w+)', '[^']+', '[^']+', [BST], '([^']+)'\]/gm)];

test('every word on the shelf is a course word, and no course repeats one', () => {
  assert.ok(rows.length >= 12, 'only ' + rows.length + ' courses');
  for (const [, id, ws] of rows) { const l = ws.split(' '); assert.deepEqual(l.filter(w => !byWord[w]), [], id); assert.equal(new Set(l).size, l.length, id); }
});
test('the theme index knows every course word and matches its file', () => {
  assert.deepEqual(topics.k, words.map(w => w.k));
  assert.equal(readFileSync(new URL('../data/topics.bin', import.meta.url)).length, topics.dim * topics.n.reduce((a, b) => a + b));
});
test('every kind of teaching gives steps that can be answered, for small and large lessons', () => {
  assert.equal(BL.length, 11);
  const ink = new Set(words.flatMap(w => [...w.w]));
  for (const [i, [, , ws]] of rows.entries()) for (const n of [3, 5, 10]) {
    const ks = ws.split(' ').slice(0, n).map(w => byWord[w].k), homes = new Set(ks.map(k => byKey[k].u));
    const unit = { id: 'z-x', lessons: [{ words: ks }], pics: [[]], chats: [], says: [], notes: [], chars: [], talks: [], dialogues: [] };
    const pool = [...words.filter(w => homes.has(w.u) && !ks.includes(w.k)), ...words.slice(i * 40, i * 40 + 60)];
    for (const b of BL) {
      const q = stepsFor('z', unit, byKey, { flow: [b], pool, strokes: ink, due: [], known: () => false });
      if (b !== 'pic' && !(b === 'read' && n < 3)) assert.ok(q.length > 0, `${b} with ${n} words gives nothing`);
      for (const s of q) {
        const w = byKey[s.k];
        if (s.type === 'meaning') assert.ok(s.opts.includes(w.g) && s.opts.length > 2 && new Set(s.opts).size === s.opts.length, `${b} ${s.k}`);
        if (s.type === 'listen' || s.type === 'cloze') assert.ok(s.opts.includes(w.w) && s.opts.length > 2, `${b} ${s.k}`);
        if (s.type === 'gist') assert.ok(s.opts.includes(s.of) && s.opts.length > 2, b);
      }
    }
  }
});
