// The AI server's own rules, with a stand-in for the model: what is shown, what is refused, and what is counted.
import test from 'node:test'; import assert from 'node:assert/strict';
import worker, { answer, apart, judge, parse, serve, PLAN } from '../server/worker.js';
import { sit } from '../server/exam.mjs';
const T = '我昨天去了看望姥姥。', GOOD = { better: '我昨天去看望了姥姥。', en: 'I visited my grandma yesterday.', changes: [{ from: '去了看望', to: '去看望了', why: 'The visit is what was completed.' }] };
const says = (...rs) => { let i = 0; const f = async () => ({ response: JSON.stringify(rs[Math.min(i++, rs.length - 1)]) }); f.n = () => i; return f; };
const book = () => { const m = {}; const t = async (k, n) => m[k] = (m[k] || 0) + n; t.m = m; return t; };

test('a good answer is shown; one whose reasons do not fit the text is refused', () => {
  assert.equal(judge('check', T, GOOD).better, GOOD.better);
  assert.equal(judge('check', T, { ...GOOD, changes: [{ from: '不在里面', to: '去看望了', why: 'x y' }] }), 'reason does not fit');
  assert.equal(judge('check', T, { ...GOOD, changes: [] }), 'no reason given');
  assert.equal(judge('check', T, { ...GOOD, better: '今天天气很好，我们出去玩吧。' }), 'rewritten');
  assert.equal(judge('check', T, { ...GOOD, better: T + ' ' }).same, true);
  assert.equal(judge('translate', 'Hi', { zh: 'Hello' }), 'not Chinese');
  assert.equal(judge('check', T, null), 'shape');
});
test('thinking and code fences around the answer do no harm', () => { assert.deepEqual(parse('<think>{hm}</think>```json\n{"a":1}\n```'), { a: 1 }); assert.equal(parse('no'), null); assert.equal(apart('你好', '你好！'), 0); });
test('a refused answer is asked for once more, then the learner is told there is no sure answer', async () => {
  const twice = says({ better: '' }, GOOD); assert.equal((await answer(twice, 'check', T)).ok, true); assert.equal(twice.n(), 2);
  assert.equal((await answer(says({ better: '' }), 'check', T)).reason, 'unsure');
});
test('free learners are counted in characters; an answer that never came costs nothing; paid has no daily limit', async () => {
  const take = book(), ask = (text, more = {}) => serve({ kind: 'check', text, id: 'a', ip: '1' }, { ai: says(GOOD), take, ...more });
  assert.equal((await ask(T)).left, 1000 - 10); assert.equal((await ask(T)).left, 1000 - 20);
  assert.equal((await ask('好'.repeat(301))).reason, 'long'); assert.equal((await ask('hello')).reason, 'language');
  assert.equal((await ask(T, { ai: async () => { throw new Error('over'); } })).reason, 'busy'); assert.equal((await ask(T)).left, 1000 - 30);
  for (let i = 0; i < 97; i++) await ask(T);
  const over = await ask(T); assert.equal(over.reason, 'limit'); assert.equal(over.left, 0);
  assert.equal(PLAN.paid.check.day, Infinity); assert.equal((await ask(T, { plan: 'paid' })).ok, true);
});
test('only the app may call it, and it never says it is paid', async () => {
  const req = (o, h) => new Request('https://x.dev/check', { method: 'POST', headers: { origin: 'https://senotel.github.io', ...h }, body: JSON.stringify(o) });
  assert.equal((await worker.fetch(req({ text: T }, { origin: 'https://evil.example' }), {})).status, 403);
  let n = 0; const env = { AI: { run: async () => ({ response: JSON.stringify(GOOD) }) }, DB: { prepare: () => ({ bind: (d, k, v) => ({ first: async () => ({ n: n += v }) }) }) } };
  const r = await (await worker.fetch(req({ text: T, id: 'a', plan: 'paid' }), env)).json(); assert.equal(r.ok, true); assert.ok(Number.isFinite(r.left));
});
test('the exam fails a model that changes everything and one that changes nothing', async () => {
  assert.equal((await sit(says({ better: '不', en: 'no', changes: [] }), 'x')).pass, false);
  const lazy = await sit(async (m, o) => ({ response: JSON.stringify({ better: o.messages[1].content, en: 'same', changes: [], zh: '好' }) }), 'x'); assert.equal(lazy.left, 1); assert.equal(lazy.fixed, 0); assert.equal(lazy.pass, false);
});
