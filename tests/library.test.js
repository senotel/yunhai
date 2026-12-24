// The sentence library: every course word has a choice of sentences, each with the word in it, a reading for every word and an English line.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const J = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), words = J('data/words.json');
test('every course word has at least five sentences, whole and different from each other', () => {
  const libs = Object.fromEntries(Array.from({ length: 16 }, (_, i) => [i + 1, J(`data/lib/${i + 1}.json`)])), bad = [];
  for (const w of words) {
    const L = libs[w.th], rows = L.w[w.k] || [], seen = new Set();
    if (rows.length < 5) bad.push(`${w.w}: only ${rows.length}`);
    for (const [n, g] of rows) {
      const [t, p, e, src] = L.s[n], z = t.join('');
      if (!t.includes(w.w)) bad.push(`${w.w}: not in ${z}`);
      if (t.length !== p.length || t.some((x, i) => /[\u3400-\u9fff]/.test(x) !== !!p[i])) bad.push(`${w.w}: reading of ${z}`);
      if (!/[a-z]/i.test(e) || /[\u3400-\u9fff]/.test(e) && src === 3) bad.push(`${w.w}: English of ${z}`);
      if (seen.has(z)) bad.push(`${w.w}: twice ${z}`); seen.add(z);
      if (![0, 1, 2].includes(g)) bad.push(`${w.w}: grade ${g}`);
    }
  }
  assert.deepEqual(bad.slice(0, 12), []);
});
