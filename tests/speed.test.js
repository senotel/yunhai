// The voice speed: every mark is a real step, 1.0 is one of them, and an older setting lands on the nearest.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.addEventListener ||= () => {};
const { N, LOW, HIGH, stepOf, valueOf, speedText } = await import('../js/speed.js');
test('speed steps', () => {
  assert.equal(valueOf(0), LOW); assert.equal(valueOf(N), HIGH); assert.equal(valueOf(stepOf(1)), 1); assert.equal(stepOf(undefined), stepOf(1));
  for (let i = 0; i <= N; i++) assert.equal(stepOf(valueOf(i)), i);
  assert.equal(valueOf(stepOf(5)), HIGH); assert.equal(speedText(1), '1.0×'); assert.equal(speedText(.75), '0.75×');
});
test('the pace of the first levels changes something you can see', async () => {
  globalThis.localStorage ||= { getItem: () => null, setItem() {} };
  const { COURSES, paceOf } = await import('../js/paths.js'), c = COURSES.find(x => x.id === 'summit'), a = paceOf(c, false), b = paceOf(c, true);
  assert.ok(a.chapters > 2 * b.chapters && a.months > b.months && a.each < b.each);
  for (const x of COURSES) assert.match(x.time, /year|month/);
});
