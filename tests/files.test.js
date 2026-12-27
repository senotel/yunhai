// The list the phone keeps the app by (data/files.json, tools/files.mjs): what is missing from it does not work without a connection.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { order } from '../js/offline-order.js';
const L = JSON.parse(readFileSync('data/files.json')), has = f => L.core[f] || L.packs[f];
test('every script, style, lesson, picture and sound is on the list', () => {
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
  const miss = ['js', 'css', 'data', 'art', 'voice', 'sfx'].flatMap(walk).filter(f => !/^data\/(dict\/|lang\/|files\.json)|\.md$|^js\/package/.test(f) && !has(f)); assert.deepEqual(miss, []);
});
test('nothing on the list is gone', () => { for (const f of [...Object.keys(L.core), ...Object.keys(L.packs)]) assert.ok(statSync(f).isFile(), f); });
test('ahead of time: small lists first, then the chapter the learner is in, then the next', () => {
  const units = JSON.parse(readFileSync('data/outline.json')).flatMap(t => t.units.map(u => ({ id: u.id, th: t.n })));
  const o = order(L.packs, { units, at: 6, far: 2 }), at = f => o.indexOf(f); assert.ok(at('data/grammar.json') < at('voice/t2u1.mp3')); assert.ok(at('voice/t2u1.mp3') >= 0 && at('voice/t2u1.mp3') < at('voice/t2u2.mp3')); assert.equal(at('voice/t9u1.mp3'), -1);
  const wifi = order(L.packs, { units, at: 0, far: 99 }); for (const u of units) assert.ok(wifi.includes(`voice/${u.id}.mp3`)); const camp = order(L.packs, { units, camp: true, far: 2 }); assert.ok(camp.includes('voice/camp.mp3') && !camp.includes('voice/t1u1.mp3'));
});
