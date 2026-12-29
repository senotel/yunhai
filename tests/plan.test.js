// The course plan (content/plan.json) against the official list and against the stops the app saves progress under.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NODES, CHARS } from '../js/exercises.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const plan = JSON.parse(read('content/plan.json'));
const official = read('content/hsk2026.tsv').trim().split('\n').slice(1).map(l => l.split('\t')).filter(r => r[1] === '5')
  .map(([index, , , entry, word, pinyin]) => ({ index: +index, entry, word, pinyin }));
const app = JSON.parse(read('data/words.json'));
const byKey = Object.fromEntries(plan.words.map(w => [w.k, w]));
const chapters = Object.fromEntries(plan.chapters.map(c => [c.id, c]));

// the same test of "could be mistaken for each other" the plan was built with
const flat = p => p.normalize('NFD').replace(/[\u0300-\u036f\s’'·-]/g, '').toLowerCase();
const SMALL = new Set('to a an the of be in on at for and or with by as one sth sb so not is it up out from into that this very also usage sb sth somebody something'.split(' '));
const bits = g => new Set(g.toLowerCase().replace(/’/g, "'").replace(/\(.*?\)/g, '').split(/[^a-z']+/).filter(x => x.length > 1 && !SMALL.has(x)));
const alike = (a, b) => { const A = bits(a), B = bits(b); let n = 0; for (const t of A) if (B.has(t)) n++; return a === b || n > Math.min(A.size, B.size) / 2; };
const twin = (a, b) => [...a.w].some(c => b.w.includes(c)) || flat(a.pinyin) === flat(b.pinyin) || alike(a.sense, b.sense);

test('the plan teaches exactly the official 1,600 level 5 words, each once', () => {
  assert.equal(official.length, 1600);
  assert.equal(plan.words.length, 1600);
  assert.equal(new Set(plan.words.map(w => w.k)).size, 1600);
  assert.deepEqual(plan.words.map(w => w.official).sort((a, b) => a - b), official.map(r => r.index));
  for (const r of official) {
    const w = plan.words.find(w => w.official === r.index);
    assert.equal(w.w, r.word, `official ${r.index}`);
    assert.equal(w.pinyin.replace(/\s/g, ''), r.pinyin.replace(/\s/g, ''), r.word);
  }
});

test('word keys are the app\'s keys, so memory cards and saved progress carry over', () => {
  assert.deepEqual(plan.words.map(w => w.k).sort(), app.map(w => w.k).sort());
  for (const w of app) assert.equal(byKey[w.k].sense, w.g, w.k);
});

test('every word is new in one new-word stop of its chapter, and nowhere else', () => {
  const met = {};
  for (const c of plan.chapters) for (const s of c.stops) for (const k of s.words || []) {
    assert.ok(!met[k], `${k} is new twice`); met[k] = s.id;
    assert.equal(byKey[k].stop, s.id); assert.equal(byKey[k].chapter, c.id);
  }
  assert.equal(Object.keys(met).length, 1600);
});

test('16 units of 6 chapters, with the stop keys progress is saved under', () => {
  assert.equal(plan.units.length, 16); assert.equal(plan.chapters.length, 96);
  const keys = [...NODES.map(n => n.n), CHARS.n].sort();
  plan.units.forEach((u, i) => { assert.equal(u.chapters.length, 6); u.chapters.forEach((id, j) => assert.equal(id, `t${i + 1}u${j + 1}`)); });
  for (const c of plan.chapters) {
    assert.deepEqual(c.stops.map(s => s.key).sort(), keys, c.id);
    // the road keeps its order; the Characters branch sits beside it
    assert.deepEqual(c.stops.filter(s => s.key !== 'c').map(s => s.key), NODES.map(n => n.n), c.id);
    for (const s of c.stops) { assert.equal(s.id, `${c.id}.${s.key}`); assert.ok(plan.stop_types[s.type], s.type); }
  }
});

test('no two look-alike, sound-alike or mean-alike words are new in the same stop', () => {
  // the first lesson has four words (docs/lesson-plans.md), so 新人 is met where the couple walks in; the groom has his own scene before it, and the two are never set side by side as answers (tests/design.test.js)
  const apart = new Set(['t1u1.l3新郎新人']);
  for (const c of plan.chapters) for (const s of c.stops) if (s.words) {
    const ws = s.words.map(k => byKey[k]);
    ws.forEach((a, i) => ws.slice(i + 1).forEach(b => assert.ok(!twin(a, b) || apart.has(s.id + a.w + b.w), `${s.id}: ${a.w} and ${b.w}`)));
  }
});

test('sizes: 3 to 6 words a stop, 12 to 22 a chapter, 2 to 4.5 minutes a stop, under an hour a chapter', () => {
  for (const c of plan.chapters) {
    assert.ok(c.new_words >= 12 && c.new_words <= 22, c.id);
    assert.equal(c.new_words, c.stops.reduce((n, s) => n + (s.words?.length || 0), 0));
    assert.ok(c.minutes <= 60, c.id);
    for (const s of c.stops) {
      assert.ok(s.minutes >= 2 && s.minutes <= 4.5, s.id);
      if (s.words) { assert.ok(s.words.length >= 3 && s.words.length <= 6, s.id); assert.ok(s.words.includes(s.handwrite), s.id); }
    }
  }
  assert.equal(plan.units.reduce((n, u) => n + u.new_words, 0), 1600);
});

test('every chapter says what you will be able to do, under a name of its own', () => {
  assert.equal(new Set(plan.chapters.map(c => c.en)).size, 96);
  for (const c of plan.chapters) {
    for (const f of ['en', 'zh', 'goal', 'situation']) assert.ok(c[f]?.length > 2, `${c.id} ${f}`);
    assert.ok(c.story.hook.length > 10, c.id);
    assert.ok(c.grammar.length >= 1, c.id);
    assert.equal(c.photos.captions.length, 6, c.id);
    assert.ok(!/[!—]/.test(c.en + c.goal), c.id);
  }
});

test('every word comes back three times, each time later than it was taught', () => {
  const at = Object.fromEntries(plan.chapters.map((c, i) => [c.id, i]));
  for (const w of plan.words) {
    assert.equal(w.returns.length, 3, w.k);
    for (const r of w.returns) assert.ok(r === 'finale' || at[r] > at[w.chapter], w.k);
  }
  const back = id => Object.values(chapters[id].brings_back).flat();
  for (const w of plan.words) for (const r of w.returns) assert.ok((r === 'finale' ? plan.course.finale.brings_back : back(r)).includes(w.k), w.k);
});

test('sittings cover every stop once; the cast is 5 to 10 voices', () => {
  assert.deepEqual(plan.sittings.flatMap(s => s.stops).sort(), [...NODES.map(n => n.n), CHARS.n].sort());
  const voices = plan.cast.length + 1;
  assert.ok(voices >= 5 && voices <= 10, String(voices));
  assert.equal(new Set(plan.cast.map(p => p.zh)).size, plan.cast.length);
});

test('calendar: real dates, in order, festivals after today', () => {
  const day = d => { assert.match(d, /^\d{4}-\d\d-\d\d$/); const t = Date.parse(d + 'T00:00:00Z'); assert.ok(!Number.isNaN(t), d); return t; };
  const ex = plan.calendar.exam.sittings_2027.map(s => day(s.date));
  assert.deepEqual(ex, [...ex].sort((a, b) => a - b));
  assert.equal(plan.calendar.exam.sittings_2027[0].date, '2027-01-09');
  assert.equal(plan.calendar.exam.parts.reduce((n, p) => n + p.items, 0), plan.calendar.exam.total.items);
  for (const p of plan.calendar.exam.parts) if (p.split) assert.equal(p.split.reduce((a, b) => a + b), p.items);
  plan.calendar.festivals_2027.forEach(f => day(f.date));
  for (const h of plan.other_courses.holidays.list) {
    assert.ok(day(h.opens) < day(h.date), h.id);
    assert.ok(h.stops >= 4 && h.stops <= 6 && h.words.length >= 8, h.id);
    const f = plan.calendar.festivals_2027.find(f => f.date === h.date); assert.ok(f, h.id);
  }
  assert.equal(plan.other_courses.holidays.list[0].id, 'spring');
});
