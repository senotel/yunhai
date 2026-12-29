// Which words are slipping (js/forget.js): the worked cases of docs/forgetting.md, and what the week and the month choose.
import test from 'node:test'; import assert from 'node:assert/strict';
import { facts, risk, learnerShift, dayOf, holds, laboured, paceOf, planFor, SLIP } from '../js/forget.js'; import { interests, sizeFor } from '../js/interest.js';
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
  const own = dayOf({ cards, log, now, has: () => true, least: 0 }); assert.deepEqual(own.ks, own.slipped); assert.deepEqual(dayOf({ cards: good, log, now, has: () => true, least: 0 }).ks, [], 'nothing is called slipping when nothing is');
  assert.deepEqual(dayOf({ cards: {}, log: [], now, has: () => true }).ks, []);
  assert.deepEqual(dayOf({ cards: { a: { s: 1, t: now - 36e5, n: 1 } }, log: [['a', now - 36e5, 2, 0, 'meaning', 3]], now, has: () => true }).ks, ['a'], 'met an hour ago: still something to come back to');
});
test('the Replay course follows what the learner did: a trip first, then what they finished, liked and searched for, then the road', () => {
  const l = interests({ dates: [{ kind: 'trip', place: 'Chengdu' }], liked: [{ name: 'Food' }], done: [{ name: 'Weddings' }], searched: ['food', 'music'], next: ['Greet family'], days: 3 });
  assert.deepEqual(l.map(x => x.name), ['Ready for Chengdu', 'More: Weddings', 'More: Food', 'Music', 'Greet family']);
  assert.equal(interests({ next: ['A'], days: 65 })[0].why, '2 months in: a step ahead'); assert.ok(sizeFor(20) < sizeFor(900));
});
test('a word holds when its last sitting had no miss', () => { assert.ok(holds({ s: 5, t: ago(1) }, [R(1, 3, 'type')], now)); assert.ok(!holds({ s: 5, t: ago(1) }, [R(1, 1, 'type')], now)); assert.ok(SLIP > .1); });
test('a word looked up since it was last asked is likelier to be gone, until it is asked again', () => {
  const rows = [R(9, 3, 'type'), R(4, 3, 'type')], c = { s: 8, t: ago(4) }, p = look => risk(c, now, facts(rows, null, look));
  assert.ok(p(ago(1)) > p(0) * 1.3); assert.equal(p(ago(5)), p(0));
  const cs = { a: { s: 5, t: ago(4) }, b: { s: 5, t: ago(4) } }, l = ['a', 'b'].map(k => [k, ago(4), 3, 1, 'type', 3]);
  assert.equal(dayOf({ cards: cs, log: l, looks: { b: { t: ago(1), n: 1 } }, now, has: () => true }).ks[0], 'b'); assert.equal(dayOf({ cards: cs, log: l, looks: { b: { t: ago(1), n: 1 } }, now, has: () => true }).slipped.length, 0, 'never called forgotten without a miss');
});
test('slow is measured against the learner, by kind of question, and written words by their length', () => {
  const l = Array.from({ length: 30 }, (_, i) => ['姥姥', i, 3, 1, 'type', 5 + i % 3]), p = paceOf(l);
  assert.ok(Math.abs(Math.exp(p.type.m) - 3) < .1, 'seconds for one character'); assert.ok(!laboured(p, '姥姥', 'type', 9)); assert.ok(laboured(p, '姥姥', 'type', 24)); assert.ok(!laboured(p, '亲戚朋友', 'type', 14));
  assert.ok(!laboured(p, '姥姥', 'card', 12), 'nothing known yet'); assert.ok(laboured(p, '姥姥', 'card', 40));
});
test('the Memory lesson holds every word that is due, the likeliest to be lost first, and knows how each was missed', () => {
  const ks = Object.keys(cards), l = planFor(ks, { cards, log, now, size: 100 }); assert.equal(l.length, 1); assert.deepEqual([...l[0].words].sort(), [...ks].sort());
  assert.ok(l[0].words.slice(0, 20).every(k => +k.slice(1) < 20)); assert.equal(Object.keys(l[0].care).length, 8); assert.ok(Object.entries(l[0].care).every(([k, c]) => +k.slice(1) < 20 && c.form === 'type'));
  const p = planFor(ks, { cards, log, now }); assert.equal(p.length, 2); assert.equal(p.flatMap(x => x.words).length, 40); assert.ok(p.every(x => x.words.length <= 24 && Object.keys(x.care).length === 8));
  assert.equal(planFor(['a'], { cards: { a: { s: 1, t: ago(2), n: 1 } }, log: [['a', ago(2), 1, 0, 'listen', 3, 10, 0, 'b']], now })[0].care.a.pick, 'b');
});
