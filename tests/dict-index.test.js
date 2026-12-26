// The dictionary's list by English word: every number in it must be a real entry, in order, and both spellings must find the same.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const read = f => JSON.parse(readFileSync(new URL('../data/dict/' + f, import.meta.url), 'utf8')), n = read('index.json').n;
const open = s => s.split(';').map(p => { let a = 0; return p ? p.split(',').map(x => a += parseInt(x, 36)) : []; });
test('every word list points at real entries', () => {
  const bad = []; for (const h of read('en/list.json')) for (const [k, v] of Object.entries(read(`en/${h}.json`))) for (const g of open(v)) if (g.some((x, i) => x >= n || x < 0 || (i && x <= g[i - 1]))) bad.push(k);
  assert.deepEqual(bad, []);
});
test('either spelling finds the same words', () => {
  for (const [a, b] of [['color', 'colour'], ['mom', 'mum'], ['travel', 'travell'], ['neighbor', 'neighbour'], ['theater', 'theatr']]) assert.equal(read(`en/${a.slice(0, 2)}.json`)[a], read(`en/${b.slice(0, 2)}.json`)[b], a);
});
test('everyday words are there at once, and slips are mended to American spellings too', () => {
  const ix = read('index.json'), first = new Set(ix.words.split('\n').slice(0, ix.cut[0])), w = new Set(read('fix.json').w.split(' '));
  assert.deepEqual([...'一二三四五六日'].map(d => '星期' + d).filter(d => !first.has(d)), []); assert.deepEqual(['criticize', 'realize', 'recognize', 'color', 'travel', 'clean'].filter(x => !w.has(x)), []); assert.equal(read('fix.json').z.length, w.size);
});
