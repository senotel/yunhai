// The steps a finger does (js/touch.js): the parts that need no screen, their place in the lists, and their real lines (tools/touch.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : any, apply: () => any, construct: () => any, set: () => true });   // a page that says yes to everything
globalThis.document ??= any; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.addEventListener ??= () => {};
globalThis.self ??= globalThis; for (const k of ['Audio', 'MutationObserver', 'ResizeObserver', 'IntersectionObserver', 'location', 'history', 'innerWidth', 'innerHeight']) globalThis[k] ??= any; globalThis.fetch = () => new Promise(() => {});
const { ago, payLine, toneOf, drop, TOUCH, touch } = await import('../js/touch.js'), { TIER, SHOWN, EAR } = await import('../js/exercises.js'), { DEMO } = await import('../tools/touch.js');
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('every step is known to the lists that plan a lesson, and has its code', () => {
  const K = touch({}); for (const t of TOUCH) { assert.equal(typeof K[t], 'function', t); assert.ok(t in TIER || SHOWN.has(t), t); } assert.ok(EAR.has('flick')); assert.match(read('js/player.js'), /touch\(\{ run/); assert.match(read('index.html'), /css\/touch\.css/);
});
test('how long ago is never rounded up', () => {
  assert.equal(ago(400), '1 second ago'); assert.equal(ago(89e3), '89 seconds ago'); assert.equal(ago(119e3), '1 minute ago'); assert.equal(ago(372e3), '6 minutes ago'); assert.equal(ago(100 * 6e4), '1 hour ago'); assert.equal(ago(49 * 36e5), '2 days ago');
});
test('the true line names what was sound, or says nothing', () => {
  assert.equal(payLine({ at: 0 + 1, fog: ['你好'] }, 372001), '6 minutes ago, 你好 was only sound.'); assert.equal(payLine({ at: 1, fog: ['看望', '您'] }, 120001), '2 minutes ago, 看望 and 您 were only sound.'); assert.equal(payLine({ at: 1, fog: ['a', 'b', 'c'] }, 120001), '2 minutes ago, this was only sound.');
  assert.equal(payLine({ at: 1, fog: [] }, 9e5), ''); assert.equal(payLine(undefined, 9e5), ''); assert.equal(payLine({ fog: ['你'] }, 9e5), '');
});
test('a flick is read as the tone it draws', () => {
  const to = (x, y) => [[0, 0], [x / 2, y / 2], [x, y]]; assert.equal(toneOf(to(160, 4), [1, 4]), 1); assert.equal(toneOf(to(140, 120), [1, 4]), 4); assert.equal(toneOf(to(140, -100), [2, 4]), 2); assert.equal(toneOf(to(150, 0), [1, 2]), 1); assert.equal(toneOf(to(8, 6), [1, 4]), 0);
  assert.equal(toneOf([[0, 0], [30, 60], [60, 90], [120, 92], [170, 88]], [2, 3]), 3); assert.equal(toneOf([[0, 0], [30, 60], [60, 90], [120, 92], [170, 88]], [3, 4]), 3); assert.equal(toneOf(to(90, 130), [3, 4]), 4);
});
test('the drop is one shape until it breaks, then two', () => {
  const n = p => p.split('M').length - 1; assert.equal(n(drop([1, 2], 80, 0)), 1); assert.equal(n(drop([1, 2], 80, 20)), 1); assert.equal(n(drop([1, 2], 80, 70)), 2); for (const d of [0, 5, 20, 40, 70, 120]) assert.ok(!/NaN|Infinity/.test(drop([2, 1], 60, d, 3)), String(d));
});
test('the lines on the page for builders keep the contract', () => {
  assert.equal(new Set(DEMO.map(d => d.q[0].type)).size, TOUCH.size);
  const sen = s => { assert.equal(s.t.length, s.p.length, s.t.join('')); s.t.forEach((t, i) => assert.equal(!s.p[i], /^[，。！？、]$/.test(t), s.t.join('') + ' ' + t)); };
  for (const { q: [s], n } of DEMO) {
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s); assert.ok(TOUCH.has(s.type), n); for (const x of [s.s?.t && s.s, s.hear, s.type === 'hinge' && s.a, ...(s.type === 'mist' ? [] : s.o || []).flatMap(o => [o.s, o.r, o.b]), ...(s.x || []).map(x => x.s)].filter(Boolean)) sen(x);
    if (s.type === 'wait') { assert.equal(s.o.filter(o => o.ok).length, 1); assert.ok(s.o.every(o => o.e && (o.ok || o.why))); } if (s.type === 'wheel') { assert.equal(s.a.filter(x => x === null).length, 1); for (const o of s.o) assert.ok(o.s.t.join('').includes(s.a.map(x => x ?? o.z).join('')), o.z); }
    if (s.type === 'flick') assert.ok(s.of.includes(s.n)); if (s.type === 'socket') { assert.ok(s.x.some(x => x.ok) && s.x.every(x => x.why)); for (const x of s.x) assert.equal(x.s.t[s.i], x.w); } if (s.type === 'doors') assert.ok([0, 1].every(d => s.items.some(i => i.d === d)) && s.items.every(i => i.why)); if (s.type === 'pull') assert.equal(s.of.map(x => x.z).join(''), s.w.w);
  }
});
