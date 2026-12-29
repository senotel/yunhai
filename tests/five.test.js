// The five small features: js/still.js, then.js, out.js, friend.js, minute.js (what they decide; what they draw is looked at)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url))), text = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
// a page that takes everything and does nothing
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? [][Symbol.iterator].bind([]) : k === 'then' ? undefined : k === 'length' ? 0 : k in t && k !== 'name' ? t[k] : any(), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() });
globalThis.self ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
for (const k of ['document', 'Audio', 'Image', 'MutationObserver', 'ResizeObserver', 'IntersectionObserver', 'matchMedia', 'addEventListener', 'location', 'history', 'screen', 'visualViewport', 'getComputedStyle', 'requestAnimationFrame', 'scrollTo']) globalThis[k] ??= any();
globalThis.fetch = async f => ({ ok: true, json: async () => read(String(f).split('?')[0]) });
const { MSG } = await import('../js/begin-data.js'), { clearSet, count, nextWord } = await import('../js/friend.js'), { choose, rival, awayDays, lastSeen } = await import('../js/minute.js'), { due, nowName, kept, WAIT } = await import('../js/then.js'), { OUT, missionOf, toAsk } = await import('../js/out.js'), { LINES } = await import('../js/still.js');
const camp = read('data/camp.json'), plain = s => s.t.join(''), T = new Date('2026-05-10T10:00').getTime(), DAY = 864e5;

test('the message: only known words are clear, and the count is what is seen', () => {
  const none = { lv: {}, w: {} }; assert.equal(count(clearSet(new Set(), none, false)).n, 0); const four = clearSet(new Set(), none, true); assert.deepEqual([...four].sort(), ['我', '想', '喝', '茶'].sort());
  const words = MSG.filter(x => x[1]); assert.equal(count(four).n, words.filter(x => four.has(x[0])).length); assert.equal(count(four).of, words.length);
  assert.deepEqual([...clearSet(new Set(), none, false, 5)].sort(), [...new Set(MSG.filter(x => x[1] && x[1] < 5).map(x => x[0]))].sort());
  assert.ok(clearSet(new Set(['中国']), none, false).has('中国')); assert.equal(count(new Set(words.map(x => x[0]))).n, words.length);
});
test('the next word to clear is the first the road teaches; else the easiest; else none', () => {
  assert.deepEqual(nextWord(new Set(['你好']), [['Say hello', ['你好', '谢谢']], ['Say your name', ['名字', '我']], ['Later', ['中国']]]), { w: '我', at: 'Say your name' });
  const one = MSG.filter(x => x[1] === 1).map(x => x[0]); assert.equal(nextWord(new Set(one), []).at, 'HSK 2'); assert.equal(nextWord(new Set(MSG.map(x => x[0])), []), null);
});
const ws = camp.chapters.slice(0, 2).flatMap(c => c.words), cards = (list, t = T - DAY) => Object.fromEntries(list.map(w => [w.k, { s: 3, d: 5, t, g: 1, n: 1 }]));
const day = t => new Date(t).toISOString().slice(0, 10);
test('one minute: nothing is offered before enough was met', () => { assert.equal(choose(ws, {}, T, day), null); assert.equal(choose(ws, cards(ws.slice(0, 2)), T, day), null); });
test('one minute: every start of HSK 1 with enough words gives four steps that can be answered in one way only', () => {
  let made = 0; for (let n = 4; n <= ws.length; n++) {
    const P = choose(ws, cards(ws.slice(0, n)), T, day); if (!P) continue; made++; const met = new Set(ws.slice(0, n).map(w => w.k));
    for (const s of Object.values(P)) for (const w of [s.w, ...s.o]) assert.ok(met.has(w.k), w.k);
    for (const s of ['gap', 'ear']) { const all = [P[s].w, ...P[s].o]; assert.equal(all.length, 3); all.forEach((a, i) => all.slice(i + 1).forEach(b => assert.ok(!rival(a, b), a.w + ' ' + b.w))); }
    assert.ok(P.gap.w.s.t.includes(P.gap.w.w)); const es = [P.fog.w, ...P.fog.o].map(w => w.s.e); assert.equal(new Set(es).size, 3);
    assert.equal(new Set([P.fog, P.gap, P.say].map(x => plain(x.w.s))).size, 3, 'three different lines');
  } assert.ok(made > 8, `${made}`);
});
test('one minute: older and more faded words come before those met today', () => {
  const c = { ...cards(ws), ...Object.fromEntries(ws.slice(0, 6).map(w => [w.k, { s: 3, d: 5, t: T - 36e5, g: 1 }])) }, P = choose(ws, c, T, day), today = new Set(ws.slice(0, 6).map(w => w.k)); for (const s of [P.fog, P.gap, P.say]) assert.ok(!today.has(s.w.k), s.w.k);
  assert.ok(rival({ w: '你', g: 'you' }, { w: '您', g: 'you (polite)' })); assert.ok(rival({ w: '谢', g: 'x' }, { w: '谢谢', g: 'thank you' }));
});
test('back after days away: counted in days, from the last thing really done', () => {
  assert.equal(awayDays(0, T), 0); assert.equal(awayDays(T - 36e5, T), 0); assert.equal(awayDays(T - 3 * DAY, T), 3);
  const x = lastSeen({ done: { 'b1.z1': { t: T - 5 * DAY }, 'b1.z2': { t: T - 4 * DAY }, 'out-b1': { t: T, s: 1 } }, log: [], days: {} }); assert.equal(x.ids[0], 'b1.z2'); assert.equal(x.t, T - 4 * DAY); assert.equal(lastSeen({}).t, 0);
});
test('then and now: on Progress once there are two, or thirty days on; a date when it is no longer today', () => {
  assert.equal(due(null, T), false); assert.equal(due({ a: T - DAY }, T), false); assert.equal(due({ a: T - WAIT }, T), true); assert.equal(due({ a: T - DAY, b: T }, T), true);
  assert.equal(nowName({ a: 1, b: T }, T), 'Today'); assert.equal(nowName({ a: 1 }, T), 'Today'); assert.equal(nowName({ a: 1, b: T - 3 * DAY }, T), 'May 7');
  assert.equal(kept('b1', { u: { b1: { a: 5 } } }, 10), null, 'an erase holds'); assert.ok(kept('b1', { u: { b1: { a: 15 } } }, 10));
});
test('then and now stays on the phone: nothing in it can send a recording', () => { assert.doesNotMatch(text('js/then.js'), /fetch|XMLHttp|sendBeacon|supabase|state\.\w+\s*=/); });
test('out there: asked about once, and only at a later opening', () => {
  assert.equal(toAsk({ 'out-b1': { s: 1, t: T } }, T - 1000, T + 5000), null); assert.equal(toAsk({ 'out-b1': { s: 1, t: T } }, T + 1000, T + 5000), 'b1'); assert.equal(toAsk({ 'out-b1': { s: 1, t: T } }, 0, T + DAY), 'b1');
  for (const s of [2, 3]) assert.equal(toAsk({ 'out-b1': { s, t: T } }, T + 1000, T + DAY), null); for (const o of Object.values(OUT)) assert.ok(o.t.length < 80 && /[.?]$/.test(o.t));
  assert.equal(missionOf({ id: 'zz' }), null); assert.equal(missionOf({ id: 'b1', out: 'Wave.' }).t, 'Wave.');
});
test('the lines in mist are lines of the chapter, and every one has a recording', () => {
  const v = read('data/voice17.json'), has = new Set(Object.values(v).flat().map(r => r[0]));
  for (const [i, c] of camp.chapters.slice(0, 2).entries()) for (const [n, l] of Object.entries(LINES['b' + (i + 1)])) { assert.ok(c.stops.some(x => x.n === n), n); assert.ok(Object.values(c.lines).some(s => plain(s) === l), `${n} ${l}`); assert.ok(has.has(l), l); }
  const o = read('data/theme1.json').units[0].open; assert.ok(o.length && o.every(x => x.s.t && x.s.e));
});
