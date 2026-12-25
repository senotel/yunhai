// Which words are slipping (js/forget.js): the worked cases of docs/forgetting.md, and what the week and the month choose.
import test from 'node:test'; import assert from 'node:assert/strict';
import { facts, risk, learnerShift, dayOf, holds, SLIP } from '../js/forget.js'; import { interests, sizeFor } from '../js/interest.js';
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
test('a day has words that were really missed first, never more than eight, and always some once words are known', () => {
  const d = dayOf({ cards, log, now, has: () => true }); assert.equal(d.ks.length, 8); assert.ok(d.ks.every(k => +k.slice(1) < 20));
  const good = Object.fromEntries(Object.entries(cards).slice(20)), g = dayOf({ cards: good, log, now, has: () => true }); assert.equal(g.ks.length, 6); assert.equal(g.slipped.length, 0);
  assert.deepEqual(dayOf({ cards: {}, log: [], now, has: () => true }).ks, []);
  assert.deepEqual(dayOf({ cards: { a: { s: 1, t: now - 36e5, n: 1 } }, log: [['a', now - 36e5, 2, 0, 'meaning', 3]], now, has: () => true }).ks, ['a'], 'met an hour ago: still something to come back to');
});
test('the Replay course follows what the learner did: a trip first, then what they finished, liked and searched for, then the road', () => {
  const l = interests({ dates: [{ kind: 'trip', place: 'Chengdu' }], liked: [{ name: 'Food' }], done: [{ name: 'Weddings' }], searched: ['food', 'music'], next: ['Greet family'], days: 3 });
  assert.deepEqual(l.map(x => x.name), ['Ready for Chengdu', 'More: Weddings', 'More: Food', 'Music', 'Greet family']);
  assert.equal(interests({ next: ['A'], days: 65 })[0].why, '2 months in: a step ahead'); assert.ok(sizeFor(20) < sizeFor(900));
});
test('a word holds when its last sitting had no miss', () => { assert.ok(holds({ s: 5, t: ago(1) }, [R(1, 3, 'type')], now)); assert.ok(!holds({ s: 5, t: ago(1) }, [R(1, 1, 'type')], now)); assert.ok(SLIP > .1); });
