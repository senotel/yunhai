// Base Camp (HSK 1): the plan holds every word of the level once, nothing is asked before it is shown, and everything can be heard
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const txt = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), read = f => JSON.parse(txt(f)), D = read('data/camp.json'), made = D.chapters.filter(c => c.stops);
const say = s => s.t.join(''), han = s => s.replace(/[^\u4e00-\u9fff]/g, '');
test('the 300 words of HSK 1 are each in one chapter', () => {
  const level = txt('content/hsk2026.tsv').trim().split('\n').slice(1).map(l => l.split('\t')).filter(r => r[1] === '1').map(r => r[4]), own = read('content/camp.json').chapters.flatMap(c => c.words);
  assert.equal(new Set(own).size, own.length); assert.deepEqual(level.filter(w => !own.includes(w)), []); assert.ok(own.length >= 300);
});
test('no word is asked before it is taught, on its own or in a sentence', () => {
  for (const c of made) {
    const known = new Set(), bad = [], word = new Map(c.words.map(w => [w.k, w]));
    const need = (s, at) => { for (const w of s.t.filter(han)) if (![...w].every(x => [...known].join('').includes(x))) bad.push(at + ' ' + w); };
    for (const s of c.stops) for (const q of s.q) {
      const at = s.n + ' ' + q.type;
      if (q.type === 'word') { known.add(word.get(q.k).w); if (!q.bare) need(word.get(q.k).s, at); continue; }
      for (const k of [q.k, ...(q.ks || [])]) if (k) need({ t: [word.get(k).w] }, at);
      if (q.s?.t) need(q.s, at);
      if (q.type === 'scene') c.scenes[q.n].o.forEach(o => need(o, at));
    }
    assert.deepEqual(bad, [], c.en); assert.equal(known.size, c.words.length);
  }
});
test('every sentence, word and tone has its recording, usual and slow', () => {
  const packs = Array.from({ length: 18 }, (_, i) => Object.values(read(`data/voice${i}.json`))), has = t => packs.some(p => p.some(rows => rows.some(r => r[0] === t)));
  const rows = new Map(packs[17].flat().map(r => [r[0], r])), lack = [];
  for (const c of made) { for (const l of [...Object.values(c.lines), ...c.words.map(w => w.s), ...Object.values(c.scenes).flatMap(s => s.o)]) if (!rows.has(say(l))) lack.push(say(l)); for (const s of c.stops) for (const q of s.q) if (q.type === 'tone' && !rows.has(q.s)) lack.push(q.s); for (const w of c.words) if (!has(w.w)) lack.push(w.w); }
  assert.deepEqual([...new Set(lack)], []);
});
test('chapters keep to the shape, and a scene has one right answer first', () => {
  for (const c of made) { assert.equal(c.stops.length, 10); for (const s of Object.values(c.scenes)) { assert.equal(s.o.length, 3); assert.ok(!s.o[0].why); assert.ok(s.o.slice(1).every(o => o.why)); } }
});
test('the course page says how many chapters there really are', () => { assert.equal(+txt('js/paths.js').match(/S\('Base Camp'.*chapters: (\d+)/)[1], D.chapters.length); });
