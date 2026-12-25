// Nothing is asked for before it was taught, and what is lost is taught again before it is asked for.
import test from 'node:test'; import assert from 'node:assert/strict';
import { teachFirst } from '../js/exercises.js';
const q = [{ type: 'hook' }, { type: 'spell', k: 'a' }, { type: 'meaning', k: 'b' }, { type: 'word', k: 'c' }, { type: 'meaning', k: 'c' }, { type: 'spell', k: 'b' }, { type: 'spell', k: 'a' }];
test('a word that needs it has its card before the first step that asks for it, once', () => {
  const out = teachFirst(q, () => true);
  assert.equal(out[0].type, 'hook');
  for (const k of 'abc') { const at = out.findIndex(s => s.k === k); assert.equal(out[at].type, 'word', k); assert.equal(out.filter(s => s.k === k && s.type === 'word').length, 1); }
  assert.deepEqual(out.filter(s => !s.back), q, 'nothing else moves');
});
test('a word that is safe is asked for straight away', () => assert.deepEqual(teachFirst(q, () => false), q));
test('a word only ever picked from choices has its card before it is spelt; one that was written before does not', () => {
  const out = teachFirst(q, () => false, k => k === 'a'), at = out.findIndex(s => s.k === 'a');
  assert.equal(out[at].type, 'word'); assert.equal(out.filter(s => s.back).length, 1, 'b was written before');
});
test('a lesson carried on: a card already seen counts, one never seen is added', () => {
  const rest = [{ type: 'spell', k: 'a' }, { type: 'spell', k: 'b' }], out = teachFirst(rest, () => true, () => true, [{ type: 'word', k: 'a' }]);
  assert.deepEqual(out.filter(s => s.type === 'word').map(s => s.k), ['b']); assert.ok(out.findIndex(s => s.type === 'word') < out.findIndex(s => s.type === 'spell' && s.k === 'b'));
});
