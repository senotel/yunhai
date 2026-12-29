import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../js/navigator-mind.js';
globalThis.addEventListener ||= () => {};
const { COURSES, courseOf } = await import('../js/paths.js');
const bank = JSON.parse(readFileSync(new URL('../data/navigator.json', import.meta.url)));
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// a learner who really stands at v, guesses now and then, slips now and then, and may have judged themselves wrongly at the start
function take(v, r, off = 0) {
  let s = M.begin(Math.max(0, Math.min(7, v + off)));
  while (!M.enough(s)) { const lv = M.nextLevel(s), knows = r() < 1 / (1 + Math.exp(-2.6 * (v - lv + .5))); s = M.answer(s, lv, knows ? r() < .95 ? 'yes' : 'no' : r() < .5 ? 'skip' : r() < .25 ? 'yes' : 'no'); }
  return s;
}
test('a thousand made-up learners are placed close to where they really are', () => {
  const r = rng(7); let near = 0, sum = 0, q = 0; const K = 1000;
  for (let i = 0; i < K; i++) { const v = r() * 7, s = take(v, r, (r() - .5) * 3), e = Math.abs(M.mean(s) - v); sum += e; q += s.n; if (e < .75) near++; }
  console.log('placed within three quarters of a level:', near, 'of', K, '| off by', (sum / K).toFixed(2), 'levels | questions', (q / K).toFixed(1));
  assert.ok(near > 890, `${near}`); assert.ok(sum / K < .4); assert.ok(q / K < 26);
});
test('it narrows, and never asks forever', () => { const r = rng(3), s = take(3.4, r); assert.ok(s.n <= M.MOST); assert.ok(M.spread(s) < M.spread(M.begin())); });
test('a beginner is not dragged through it', () => { let s = M.begin(.6, .8); while (!M.enough(s)) s = M.answer(s, M.nextLevel(s), 'skip'); assert.ok(s.n <= 10); assert.equal(M.passed(M.mean(s)), 0); });
test('more time a day is never slower, and a date asks for the time that reaches it', () => {
  for (const c of COURSES) for (const from of [0, 1200, 3600]) { const g = M.goals(c, from).at(-1); if (!g) continue; let last = Infinity;
    for (const m of M.EFFORT) { const d = M.daysFor(c.id, from, g.words, m); assert.ok(d <= last); last = d; }
    const m = M.minutesFor(c.id, from, g.words, 900); if (m) assert.ok(M.daysFor(c.id, from, g.words, m) <= 900); }
});
test('what is offered as sooner really is', () => { for (const m of M.EFFORT) for (const o of M.sooner('summit', 500, 5400, m)) { assert.ok(o.days >= 7 && o.min > m || o.course === 'rush'); assert.equal(M.daysFor('summit', 500, 5400, m) - M.daysFor(o.course, 500, 5400, o.min), o.days); } });
test('the start lies inside the course', () => { for (const c of COURSES) for (let w = 0; w <= 11000; w += 250) { const s = M.startIn(c, w), g = c.stages[s.stage]; assert.ok(g); if (!g.live) assert.ok(g.units[s.unit]); } assert.equal(courseOf('summit').stages[M.startIn(courseOf('summit'), 2500).stage].name, 'HSK 5'); });
test('spans read well', () => { assert.equal(M.span(1), '1 day'); assert.equal(M.span(365), '1 year'); assert.equal(M.span(400), '1 year 1 month'); assert.equal(M.span(910), '2½ years'); assert.equal(M.span(1095), '3 years'); });
test('every question has one right answer and three different wrong ones', () => {
  for (const lv of [1, 2, 3, 4, 5, 6, 7]) { assert.ok(bank.w[lv].length >= 60); assert.ok(bank.g[lv].length + bank.s[lv].length >= 15);
    for (const x of bank.w[lv]) assert.equal(new Set(x.slice(2)).size, 4, x[0]); for (const x of bank.s[lv]) assert.equal(new Set(x.slice(2)).size, 4, x[0]);
    for (const x of bank.g[lv]) assert.equal(new Set([x[0].split('|')[x[3]], ...x.slice(4)]).size, 4, x[0]); }
});
test('the level test starts with no connection: its first questions are inside the app, and nothing in it waits for a file', async () => {
  const { FIRST } = await import('../js/navigator-first.js'); const { readFileSync: read } = await import('node:fs');
  for (let lv = 1; lv <= 7; lv++) { assert.ok(FIRST[lv].length >= 12, 'level ' + lv); for (const x of FIRST[lv]) { assert.equal(x.length, 6); assert.equal(new Set(x.slice(2)).size, 4); } }
  assert.doesNotMatch(read('js/navigator.js', 'utf8'), /await (loadBank|bank|asked)/); assert.ok(JSON.parse(read('data/files.json', 'utf8')).core['data/navigator.json']);
});
test('the very chapter to begin with: the first for a beginner, further on for those who know more, and never outside the stage', () => {
  const c = COURSES.find(x => x.id === 'summit'), list = Array.from({ length: 96 }, (_, i) => ({ id: 'u' + (i + 1), en: 'C' + (i + 1), stops: true }));
  assert.equal(M.chapterIn(c, 0, 40, [{ id: 'b1', en: 'Say hello', stops: [1] }, ...Array(39).fill({ en: 'x' })]).id, 'b1'); assert.equal(M.chapterIn(c, 2000, 96, list).id, 'u1');
  const mid = M.chapterIn(c, 2800, 96, list); assert.equal(mid.id, 'u49'); assert.ok(mid.live); assert.equal(M.chapterIn(c, 3599, 96, list).id, 'u96'); let was = 0;
  for (let w = 2000; w < 3600; w += 50) { const k = M.chapterIn(c, w, 96, list).k; assert.ok(k >= was); was = k; } const three = M.chapterIn(c, 700, 30); assert.ok(!three.live && three.n > 1 && three.n <= 30 && three.name);
});
test('what is offered to begin with is always a chapter that is written: their own, or the nearest one there is', () => {
  const c = courseOf('summit'), camp = Array.from({ length: 40 }, (_, i) => ({ id: 'b' + (i + 1), en: 'B' + (i + 1), ...(i < 2 ? { stops: [1] } : {}) })), five = Array.from({ length: 96 }, (_, i) => ({ id: 'u' + (i + 1), en: 'C' + (i + 1), stops: true })), at = w => M.madeIn(c, w, { 0: camp, 4: five });
  for (let w = 0; w <= 11000; w += 50) assert.ok(at(w).live && at(w).id && at(w).n >= 1, String(w));
  assert.equal(at(0).id, 'b1'); assert.equal(at(150).id, 'b2'); assert.equal(at(700).id, 'b2'); assert.equal(at(1500).id, 'u1'); assert.equal(at(2800).id, 'u49'); assert.equal(at(8000).id, 'u96');
});
test('there is always a goal, also past the last level of a course', () => { for (const c of COURSES) for (const w of [0, 3600, 10900, 11000, 25000]) assert.ok(M.goals(c, w).length, c.id + ' ' + w); assert.equal(M.goals(courseOf('summit'), 11000)[0].name, 'Beyond'); });
