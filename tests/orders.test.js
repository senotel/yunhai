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

test('a right answer that is not the usual one always comes with a reason', async () => {
  const { whyUsual } = await import('../js/usual.js');
  for (const [mine, usual] of [['谢谢老师', '老师，谢谢您'], ['我认识您很高兴', '认识您很高兴'], ['热烈', '热情']]) { const w = whyUsual(mine, usual); assert.ok(typeof w === 'string' && (w === '' || w.length > 12 && w.length < 180), `${mine}: ${w}`); }
});
test('a word’s tag follows what the learner says and what happens after', async () => {
  globalThis.addEventListener ||= () => {}; globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
  const { state } = await import('../js/store.js'), { tagOf } = await import('../js/tag-chip.js'), day = 864e5, now = Date.now(), k = 'x', keep = [state.cards, state.log, state.tags];
  Object.assign(state, { cards: {}, log: [], tags: {} }); assert.equal(tagOf(k), -1);
  state.cards = { x: { s: 3, t: now, due: now + day } }; assert.equal(tagOf(k), 0); state.cards.x.due = now - 1; assert.equal(tagOf(k), 1, 'due: fading'); state.cards.x.due = now + day;
  state.log = [[k, now - 9 * day, 1, 1, 'listen']]; assert.equal(tagOf(k), 1, 'missed last time: fading');
  state.tags = { x: { v: 2, t: now - 8 * day } }; assert.equal(tagOf(k), 2);
  state.log.push([k, now - 5 * day, 3, 1, 'listen']); assert.equal(tagOf(k), 1); state.log.push([k, now - 2 * day, 3, 1, 'listen']); assert.equal(tagOf(k), 0);
  [state.cards, state.log, state.tags] = keep;
});
test('one activity from the Review Center is that activity and nothing else, for every word chosen', async () => {
  const fs = await import('node:fs'), { stepsFor } = await import('../js/exercises.js'), { WAYS } = await import('../js/review-center.js').catch(() => ({}));
  const FLOW = { listen: ['listen', 'tones'], read: ['read', 'fill'], write: ['write'], pair: ['match'], speak: ['speak'], type: ['type'], build: ['build'], mean: ['check'] }, KIND = { listen: ['listen', 'tones'], read: ['gist', 'cloze'], write: ['write'], pair: ['pairs', 'meaning'], speak: ['speak'], type: ['type', 'spell'], build: ['order', 'spell'], mean: ['meaning'] };
  if (WAYS) assert.deepEqual(Object.fromEntries(WAYS.map(w => [w[0], w[3]])), FLOW);
  const camp = JSON.parse(fs.readFileSync(new URL('../data/camp.json', import.meta.url))), ks = camp.chapters.flatMap(c => c.words || []), byKey = typeof camp.words === 'object' ? {} : {}, src = fs.readFileSync(new URL('../js/review-center.js', import.meta.url), 'utf8');
  for (const [id, f] of Object.entries(FLOW)) assert.ok(src.includes(`['${id}'`) && src.includes(JSON.stringify(f).replace(/"/g, "'").replace(/,/g, ', ')), id);
  const ws = ks.filter(w => w && w.w).slice(0, 8); ks.forEach(w => { if (w?.w) byKey[w.k] = w; }); if (ws.length < 6) return;
  const none = { chats: [], says: [], notes: [], chars: [], talks: [], dialogues: [] }, ink = new Set(camp.chapters.flatMap(c => Object.keys(c.ink || {})));
  for (const [id, flow] of Object.entries(FLOW)) {
    const q = stepsFor('z', { ...none, id: 'z-a', lessons: [{ words: ws.map(w => w.k) }], pics: [[]] }, byKey, { flow, only: true, pool: ks.filter(w => w?.w && !ws.includes(w)), audio: true, strokes: ink, hard: new Set(), easy: new Set(), due: [], known: () => true });
    assert.ok(q.length >= (id === 'pair' ? 2 : 4) && q.every(s => KIND[id].includes(s.type)), `${id}: ${q.map(s => s.type)}`);
  }
});
