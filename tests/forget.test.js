// Which words are slipping (js/forget.js): the worked cases of docs/forgetting.md, and what the week and the month choose.
import test from 'node:test'; import assert from 'node:assert/strict';
import { facts, risk, learnerShift, weekOf, monthOfWords, holds, SLIP } from '../js/forget.js';
const DAY = 864e5, now = 1.77e12, ago = d => now - d * DAY, R = (d, g, form, sec = 4, fl = 0, pick) => ['w', ago(d), g, 1, form, sec, 10, fl, pick];
const near = (x, y, m) => assert.ok(Math.abs(x - y) < .001, `${m}: ${x.toFixed(3)} against ${y}`), at = (card, rows, pace, sh) => risk(card, now, rows ? facts(rows, pace) : null, sh);
test('the worked cases', () => {
  const picked = [R(9, 2, 'meaning'), R(4, 2, 'listen')], missed = [R(8, 2, 'meaning'), R(1, 1, 'cloze')];
  near(at({ s: 10, t: ago(10) }), .1, 'due today, nothing known');
  near(at({ s: 20, t: ago(5) }, [R(25, 3, 'type'), R(12, 3, 'order'), R(5, 3, 'type')]), .054, 'strong');
  near(at({ s: 4, t: ago(4) }, picked), .148, 'only ever picked');
  near(at({ s: 1.5, t: ago(1) }, missed), .28, 'missed yesterday');
  near(at({ s: 1.5, t: ago(1) }, [missed[0], R(1, 1, 'cloze', 4, 3 << 6)]), .163, 'then right three times');
  near(at({ s: 2, t: ago(3) }, [R(20, 1, 'listen', 5, 0, 'x'), R(12, 1, 'type', 9, 0, 'x'), R(3, 1, 'meaning', 8, 2)]), .56, 'missed again and again');
  near(at({ s: 20, t: ago(5) }, [R(25, 3, 'type'), R(12, 3, 'order'), R(5, 3, 'type', 20)], { type: { n: 40, m: Math.log(5), sd: .5 } }), .065, 'slow');
  near(at({ s: .7, t: ago(3) }, [R(3, 2, 'lesson')]), .177, 'shown, never asked');
  near(learnerShift(Array.from({ length: 40 }, (_, i) => ['k' + i, i, i < 12 ? 1 : 3, 2, 'type', 4, 15])), .435, 'this learner');
});
const cards = {}, log = []; for (let i = 0; i < 40; i++) { const k = 'k' + String(i).padStart(2, '0'); cards[k] = { s: 1.5, t: ago(5), n: 2 }; log.push([k, ago(9), 2, 1, 'meaning', 3], [k, ago(5), i < 20 ? 1 : 3, 4, 'type', 3]); }
test('a week names only words that were really missed, and never more than two lessons of them', () => {
  const w = weekOf({ cards, log, from: ago(7), to: ago(0), now, has: () => true });
  assert.equal(w.of, 40); assert.equal(w.right, 20); assert.equal(w.sets.length, 2); assert.ok(w.sets.every(s => s.length === 8));
  assert.ok(w.slipped.every(k => +k.slice(1) < 20)); assert.equal(new Set(w.sets.flat()).size, 16);
  assert.deepEqual(weekOf({ cards: {}, log: [], from: 0, to: now, now, has: () => true }).sets, []);
});
test('the month course meets every word on three days', () => {
  const ls = monthOfWords({ cards, log, from: ago(30), to: now, now, has: () => true }), n = {}; for (const l of ls) for (const k of l) n[k] = (n[k] || 0) + 1;
  assert.equal(ls.length, 7); assert.equal(Object.keys(n).length, 20); assert.ok(Object.values(n).every(x => x >= 3)); assert.ok(ls.every(l => new Set(l).size === l.length));
  assert.deepEqual(monthOfWords({ cards, log: log.slice(0, 4), from: ago(30), to: now, now, has: () => true }), []);
});
test('a word holds when its last sitting had no miss', () => { assert.ok(holds({ s: 5, t: ago(1) }, [R(1, 3, 'type')], now)); assert.ok(!holds({ s: 5, t: ago(1) }, [R(1, 1, 'type')], now)); assert.ok(SLIP > .1); });
