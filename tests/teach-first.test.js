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
