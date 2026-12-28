// Tools: nothing is locked, the levels are honest, and the small pieces of logic do what they say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LEVELS, MIN_MINE, offered, pickLevel, levelNote, fromRow, levelMap, hardest, draw, toneKey, toneChoices, heardIn, verdict, xpFor, clock, lookUp } from '../js/tools-level.js';
const J = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const ix = J('data/tools.json'), s3 = J('data/tools3.json'), s4 = J('data/tools4.json'), words = J('data/words.json'), outline = J('data/outline.json');
const seq = () => { let i = 0; return () => (i = (i * 9301 + 49297) % 233280) / 233280; };

test('no tool waits for a finished lesson', () => {
  for (const f of readdirSync(new URL('../js/', import.meta.url)).filter(f => /^tools.*\.js$/.test(f))) {
    const src = readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /Go to lessons|finish a (lesson|chapter)|Meet a few words/i, f);
    assert.doesNotMatch(src, /\bdone\(\s*u\.id/, f + ' asks whether a stop is finished');
    assert.doesNotMatch(src, /localStorage\.(set|remove)Item\((?!KEY)/, f + ' writes storage outside pomron.tools');
  }
  assert.match(readFileSync(new URL('../js/tools-kit.js', import.meta.url), 'utf8'), /const KEY = 'pomron\.tools'/);
});
test('someone on HSK 1 is given HSK 1 first, and never HSK 4 or 5', () => {
  const at = n => ix.w.filter(w => w[2] === n).length, low = offered({ 1: at(1), 2: at(2), 3: ix.n[3], 4: ix.n[4], 5: words.length, mine: 0 }, 30, true);
  assert.deepEqual(low, ['1', '2', '3']); assert.equal(pickLevel('', low), '1'); assert.equal(pickLevel('5', low), '1');
});
test('a new learner is offered HSK 3, 4 and 5, and "My words" only once there are some', () => {
  const fresh = offered({ 3: ix.n[3], 4: ix.n[4], 5: words.length, mine: 0 });
  assert.deepEqual(fresh, ['3', '4', '5']);
  assert.equal(pickLevel('', fresh), '4'); assert.equal(pickLevel('me', fresh), '4'); assert.equal(pickLevel('3', fresh), '3');
  assert.deepEqual(offered({ 1: 90, 2: 90, 3: 500, 4: 500, 5: 1600, mine: MIN_MINE }), ['3', '4', '5', 'me']);
  assert.deepEqual(offered({ 3: 4, 4: 500, 5: 1600, mine: 0 }), ['4', '5'], 'a level with too little is hidden');
  for (const [v] of LEVELS) assert.match(levelNote(v, { 1: 1, 2: 1, 3: 1, 4: 2, 5: 3, me: 4 }), /sentences\.$/);
});
test('graded sentences are what their label says', () => {
  const map = levelMap(ix.lv);
  assert.ok(s3.length >= 300 && s4.length >= 300, 'enough at each level');
  assert.equal(ix.n[3], s3.length); assert.equal(ix.n[4], s4.length);
  for (const [rows, top, low] of [[s3, 3, 0], [s4, 4, 4]]) for (const r of rows) {
    const x = fromRow(r), h = hardest(x.s, map);
    assert.equal(x.s.t.length, x.s.p.length, r[2]); assert.ok(x.s.e, r[2]);
    assert.ok(h <= top && h >= low, `${r[2]} is HSK ${h}`);
    assert.ok(x.th >= 1 && x.th <= 16);
    assert.doesNotMatch(r[2], /[：:]$/, 'a scene-setting line is not a sentence to practise');
  }
  const course = new Set(words.map(w => w.w));
  for (const r of s3) for (const t of r[2].split('|')) assert.ok(!course.has(t) || map[t] <= 3, `${t} is a course word in an HSK 3 sentence`);
  for (let n = 1; n <= 16; n++) assert.ok(s3.some(r => r[0] === n) && s4.some(r => r[0] === n), 'every topic has some: ' + n);
});
test('every story, character and pattern in the index is real', () => {
  const units = outline.flatMap(t => t.units.map(u => u.id));
  assert.equal(units.length, 96); assert.deepEqual(Object.keys(ix.st).sort(), [...units].sort());
  for (const [a, b, c, n] of Object.values(ix.st)) assert.ok(a <= b && b <= c && c <= 100 && n > 50);
  assert.ok(Object.keys(ix.ch).length > 1000);
  for (const [c, [n, l, p, w]] of Object.entries(ix.ch)) { assert.ok(n >= 1 && n <= 16 && l >= 1 && l <= 7 && p, c); assert.ok(w.includes(c), c); }
  assert.ok(J('data/strokes1.json')[Object.keys(ix.ch).find(c => ix.ch[c][0] === 1)]);
  for (const [u, p, n] of ix.g) assert.ok(u >= 1 && u <= 96 && p && n);
  for (const [w, p, l] of ix.w) assert.ok(w && p && l >= 1 && l <= 4);
});
test('a session never repeats what was just asked while there is more', () => {
  const pool = [...'abcdefghij'], seen = new Set('abcde');
  const got = draw(pool, 5, seen, x => x, seq()); assert.equal(got.length, 5); assert.ok(got.every(x => !seen.has(x)));
  assert.equal(draw(pool, 8, seen, x => x, seq()).length, 8); assert.equal(draw(['a'], 5).length, 1);
});
test('tone patterns: four different choices, the right one among them, same length', () => {
  assert.equal(toneKey(['ˇ', 'ˊ']), '32'); assert.equal(toneKey(['ˉ', '·']), '10');
  for (const key of ['32', '4', '10', '14', '321']) { const o = toneChoices(key, seq()); assert.equal(new Set(o).size, 4, key); assert.ok(o.includes(key)); assert.ok(o.every(k => k.length === key.length)); if (key === '10') assert.ok(o.every(k => k[1] === '0'), 'a neutral syllable stays neutral'); }
});
test('scores, clocks and what was heard', () => {
  assert.deepEqual([...heardIn([...'我去北京'], [...'我北京'])], [0, 2, 3]);
  assert.equal(verdict(8, 8), 'Every one.'); assert.ok(verdict(0, 8)); assert.equal(verdict(0, 0), '');
  assert.equal(xpFor(8, 8), 10); assert.equal(xpFor(0, 8), 5); assert.equal(xpFor(0, 0), 0);
  assert.equal(clock(9340), '9.3 s'); assert.equal(clock(75000), '1:15');
});
test('look-up finds by character, by pinyin without tones and by English', () => {
  const es = [{ w: '拥抱', p: 'yōngbào', g: 'to hug, to embrace' }, { w: '抱', p: 'bào', g: 'to hold in one\'s arms, to hug' }, { w: '报纸', p: 'bàozhǐ', g: 'newspaper' }, { w: '音乐', p: 'yīnyuè', g: 'music' }];
  assert.equal(lookUp('抱', es)[0].w, '抱'); assert.deepEqual(lookUp('抱', es).map(e => e.w), ['抱', '拥抱']);
  assert.equal(lookUp('yinyue', es)[0].w, '音乐'); assert.equal(lookUp('bao', es)[0].w, '抱');
  assert.deepEqual(lookUp('hug', es).map(e => e.w).sort(), ['抱', '拥抱'].sort()); assert.deepEqual(lookUp('  ', es), []); assert.deepEqual(lookUp('zzz', es), []);
  assert.doesNotThrow(() => lookUp('a(b', es));
});
