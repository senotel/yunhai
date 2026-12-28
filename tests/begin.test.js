import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { GLYPH, MSG, MSG_EN } from '../js/begin-data.js';
const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
globalThis.document ??= { createElement: () => ({ style: {}, append() {} }), addEventListener() {}, documentElement: { classList: { add() {} } }, querySelector: () => null }; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const src = fs.readFileSync(new URL('../js/begin.js', import.meta.url), 'utf8');
const lit = n => new Function('return ' + src.match(new RegExp(`\\b${n} = (\\[.*?\\])(?=, [A-Z]+ =|;)`))[1])();
const WORDS = lit('WORDS'), ENDS = lit('ENDS'), PIECES = lit('PIECES'), TEA = '我想喝茶。';

test('every word and sentence of the introduction has a real recording, usual and slow', () => {
  const v = read('data/voice17.json'), has = new Set([...v.camp, ...v.nat].map(r => r[0]));
  for (const t of [TEA, '喝茶', ...WORDS, ...ENDS.map(e => e[2])]) { assert.ok(has.has(t), t); assert.ok(has.has('~' + t), '~' + t); }
  for (const f of ['camp', 'nat']) assert.equal(v[f].reduce((n, r) => n + r[1], 0), fs.statSync(new URL(`../voice/${f}.mp3`, import.meta.url)).size);
});
test('the four words are HSK 1, make the sentence, and are the only ones asked for', () => {
  const one = new Set(read('data/hsk.json')['1'].split(' ')); assert.equal(WORDS.join('') + '。', TEA); for (const w of WORDS) { assert.ok(one.has(w), w); assert.ok(GLYPH[w], w); }
  for (const [z, , line] of ENDS) assert.equal('我想' + z + '。', line); assert.equal(ENDS[0][2], TEA);
});
test('the pieces of 茶 are the whole character, each stroke once', () => {
  const at = PIECES.flatMap(([, [a, b]]) => Array.from({ length: b - a }, (_, i) => a + i)); assert.deepEqual(at, GLYPH['茶'].map((_, i) => i));
});
test('the message: every level is the one in the HSK 3.0 list, and what it shows is counted, not claimed', () => {
  const L = new Map(); Object.values(read('data/hsk.json')).forEach((w, i) => w.split(' ').forEach(x => L.has(x) || L.set(x, i + 1)));
  for (const [w, l] of MSG) assert.equal(l, /^[，。！？]$/.test(w) ? 0 : L.get(w), w);
  const w = MSG.filter(x => x[1]), at = n => Math.round(100 * w.filter(x => x[1] <= n).length / w.length); assert.equal(at(7), 100); for (let n = 2; n < 8; n++) assert.ok(at(n) >= at(n - 1)); assert.ok(at(1) > 50);
  for (const x of WORDS) assert.ok(MSG.some(m => m[0] === x), x); assert.ok(MSG_EN.length > 200);
});
test('the introduction is the first stop of Base Camp and nothing else is in it', () => { assert.deepEqual(read('data/camp.json').chapters[0].stops[0].q.map(s => s.type), ['begin']); });
