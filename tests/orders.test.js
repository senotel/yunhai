// Another right order of a sentence: the same characters as the one taught, never a duplicate, and really accepted when it is built.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ORDERS, SWAPS, rightOrder } from '../js/orders.js';
const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const eq = (a, b) => a === b, sorted = s => [...s].sort().join(''), bare = s => s.replace(/[^\u3400-\u9fff]/g, '');

test('every other order uses exactly the words of the sentence taught', () => {
  assert.ok(ORDERS.size > 70);
  for (const [a, b] of ORDERS) {
    assert.ok(b.length, a); assert.equal(new Set([a, ...b]).size, b.length + 1, 'twice: ' + a);
    for (const x of b) assert.equal(sorted(x), sorted(a), `${a} / ${x}`);
  }
});
test('every sentence in the list is one a learner of the first chapters really builds', () => {
  const have = new Set(), walk = x => { if (typeof x === 'string') { if (/[\u3400-\u9fff]/.test(x)) have.add(bare(x)); } else if (x && typeof x === 'object') { if (Array.isArray(x.t)) have.add(bare(x.t.join(''))); Object.values(x).forEach(walk); } };
  walk(read('content/camp.json')); walk(read('content/theme1.json').units[0]); walk(read('content/grammar.json')); walk(read('data/theme1.json').units[0]);
  const extra = new Set(['你好老师', '我叫林月我是老师']);
  for (const a of ORDERS.keys()) assert.ok(have.has(a) || extra.has(a), 'nowhere in the course: ' + a);
});
test('a right order is right, a wrong one is wrong', () => {
  assert.equal(rightOrder('老师再见', '老师再见', eq), 'same');
  assert.equal(rightOrder('再见老师', '老师再见', eq), 'other');
  assert.equal(rightOrder('很高兴认识你', '认识你很高兴', eq), 'other');
  assert.equal(rightOrder('高兴很认识你', '认识你很高兴', eq), '');
  for (const x of ['老师您好', '您好老师']) assert.equal(rightOrder(x, '老师好', eq), 'other');
  assert.equal(rightOrder('谢谢', '谢谢你', eq), 'other'); assert.equal(rightOrder('再见', '老师再见', eq), ''); assert.equal(rightOrder('我是林月', '我叫林月', eq), 'other'); assert.ok(SWAPS.size > 9);
  assert.equal(rightOrder('好老师', '老师好', eq), '');
  assert.equal(rightOrder('由老师这个问题来回答', '这个问题由老师来回答', eq), '');
  assert.equal(rightOrder('我要去医院看望外公', '我要去医院看望姥爷', eq, true), 'other');
  assert.equal(rightOrder('我要去医院看望外公', '我要去医院看望姥爷', eq), '');
});
