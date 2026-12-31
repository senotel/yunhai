// Drawing a character to find it (js/draw-match.js): right strokes, a shaky hand, strokes that run together, another order
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { open, match } from '../js/draw-match.js';
const b = readFileSync(new URL('../data/hand.bin', import.meta.url)), T = open(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const of = c => { const i = T.ch.indexOf(c), o = T.at[i]; return Array.from({ length: T.cnt[i] }, (_, s) => Array.from({ length: 6 }, (_, k) => [300 * T.f[((o + s) * 6 + k) * 2] + 40, 260 * T.f[((o + s) * 6 + k) * 2 + 1] + 15])); };
let S = 5; const R = () => (S = S * 16807 % 2147483647) / 2147483647 - .5, shaky = st => st.map(s => { const x = 24 * R(), y = 24 * R(); return s.map(p => [p[0] + x + 6 * R(), p[1] + y + 6 * R()]); });
const WORDS = [...'我你他是人大天一二三口日月水火山茶喝想学中文国家爱朋友看望听说读写的了吃饭店'];
test('every drawn character comes first or close to it', () => { let first = 0; for (const c of WORDS) { const r = match(shaky(of(c)), 8, T); assert.ok(r.includes(c), c + ' gave ' + r.join('')); if (r[0] === c) first++; } assert.ok(first >= WORDS.length * .85, first + ' of ' + WORDS.length); });
test('in another order, and with two strokes drawn as one', () => { for (const c of '学国想茶') { const s = of(c); assert.ok(match([...s].reverse(), 8, T).includes(c), c); assert.ok(match([...s.slice(0, 2), [...s[2], ...s[3]], ...s.slice(4)], 8, T).includes(c), c); } });
test('nothing drawn, nothing found', () => { assert.deepEqual(match([], 8, T), []); });
