// The short stories of HSK 1 (data/stories.json): only words of the level, each line said by its own person, and first in Reading for a beginner.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
const txt = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), read = f => JSON.parse(txt(f)), D = read('data/stories.json'), S = D.stories, P = /[^\p{L}\p{N}＿]/gu;
const names = Object.keys(D.names), level = new Set([...read('data/hsk.json')['1'].split(' '), ...names, '林']);
const fits = t => { t = t.replace(P, ' '); const ok = s => !s || Array.from({ length: Math.min(4, s.length) }, (_, i) => i + 1).some(n => (level.has(s.slice(0, n)) || s[0] === '＿') && ok(s.slice(n))); return t.split(' ').every(ok); };
test('eight stories in order, each line whole', () => {
  assert.deepEqual(S.map(s => s.id), ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8']);
  for (const s of S) { assert.ok(s.en && s.zh); for (const l of s.p) { assert.equal(l.t.length, l.p.length, l.e); l.t.forEach((t, i) => assert.equal(!t.replace(P, ''), !l.p[i], l.e)); assert.ok(l.e); assert.ok(!l.who || D.names[l.who], l.who); } }
});
test('every word is HSK 1 or a name, and can be tapped for its meaning', () => {
  const dict = read('data/dict.json');
  for (const s of S) {
    for (const l of s.p) l.t.forEach((t, i) => { if (!l.p[i]) return; assert.ok(level.has(t), `${s.id} ${t}`); assert.ok(dict[t] || D.names[t], t); if (/^\p{Lu}/u.test(l.p[i]) && t !== '林') assert.equal(D.names[t]?.[0], l.p[i]); });
    for (const l of s.p) for (const [i, n] of Object.entries(l.m || {})) assert.ok(Array.isArray(dict[l.t[i]]) && n > 1 && n <= dict[l.t[i]].length, `${s.id} ${l.t[i]}`);
    for (const x of [s.zh, ...s.qs.flatMap(q => [q.q, ...q.o])]) assert.ok(fits(x), `${s.id} ${x}`);
  }
});
test('every question has one right answer, three choices and a reason', () => { for (const s of S) for (const q of s.qs) { assert.equal(new Set(q.o).size, 3); assert.ok(q.o[q.a]); assert.ok(q.why); } });
test('every line has a recording by the person who says it, and it is on the list kept for no connection', () => {
  const V = read('data/voice19.json'), L = read('data/files.json'), { WOMEN, MEN } = Object.fromEntries([...txt('tools/cast.py').matchAll(/(WOMEN|MEN) = \(([^)]*)\)/g)].map(m => [m[1], m[2]]));
  assert.ok(WOMEN.includes(D.voices['林月']) && MEN.includes(D.voices['高兴']) && MEN.includes(D.voices['林森'])); assert.equal(new Set(Object.values(D.voices)).size, 4);
  for (const s of S) {
    const rows = new Map(V[s.id]); for (const l of s.p) assert.ok(rows.get(l.t.join('') + '|' + (l.who || '')) > 1500, `${s.id} ${l.t.join('')}`);
    assert.equal(statSync(new URL(`../voice/${s.id}.mp3`, import.meta.url)).size, V[s.id].reduce((a, r) => a + r[1], 0)); assert.ok(L.packs[`voice/${s.id}.mp3`]);
  }
  assert.ok(L.core['data/stories.json'] && L.packs['data/voice19.json']);
});
