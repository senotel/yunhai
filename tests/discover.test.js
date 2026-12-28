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

test('the Memory lesson: its own words only, a lost word taught before it is asked, every word made from memory, never one word twice running', () => {
  const units = Array.from({ length: 200 }, (_, i) => { const n = [1, 3, 8, 24][i % 4], ks = words.slice(i * 8, i * 8 + n).map(w => w.k); return { words: ks, pool: words.slice(0, 1600).filter(w => !ks.includes(w.k)).slice(0, 80), unit: { id: 'z-' + i, lessons: [{ words: ks }], pics: [[]], chats: [], says: [], notes: [], chars: [], talks: [], dialogues: [] } }; });
  const forms = ['tones', 'listen', 'cloze', 'meaning', 'write', 'card', '']; let slow = 0;
  for (const u of units) { const ws = u.words, care = Object.fromEntries(ws.filter((_, i) => i % 3 === 0).map((k, i) => [k, { form: forms[i % 7], pick: ws[(i + 1) % ws.length] }])), q = stepsFor('z', u.unit, byKey, { flow: ['keep'], care, pool: u.pool, strokes: new Set(), due: [], known: () => false });
    assert.ok(q.every(s => ws.includes(s.k)), 'only the words that are due');
    for (const k of ws) { const mine = q.filter(s => s.k === k); assert.ok(mine.some(s => s.type === 'spell' || s.type === 'type'), k); assert.equal(mine[0].type === 'word', !!care[k], k); if (care[k]) assert.ok(mine.length >= 4, k); }
    for (const s of q) if (s.opts) assert.equal(new Set(s.opts).size, s.opts.length);
    if (ws.length > 7) for (let i = 1; i < q.length; i++) if (q[i].k === q[i - 1].k && q[i - 1].type !== 'word') slow++; }
  assert.equal(slow, 0, 'one word twice running');
});
