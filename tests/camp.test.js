// Base Camp (HSK 1): the plan holds every word of the level once, nothing is asked before it is shown, and everything can be heard
import test from 'node:test'; import assert from 'node:assert/strict'; import fs, { readFileSync } from 'node:fs';
const txt = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), read = f => JSON.parse(txt(f)), D = read('data/camp.json'), made = D.chapters.filter(c => c.stops);
const say = s => s.t.join(''), han = s => s.replace(/[^\u4e00-\u9fff]/g, '');
test('the 300 words of HSK 1 are each in one chapter', () => {
  const level = txt('content/hsk2026.tsv').trim().split('\n').slice(1).map(l => l.split('\t')).filter(r => r[1] === '1').map(r => r[4]), own = read('content/camp.json').chapters.flatMap(c => c.words);
  assert.equal(new Set(own).size, own.length); assert.deepEqual(level.filter(w => !own.includes(w)), []); assert.ok(own.length >= 300);
});
test('no word is asked before it is taught, on its own or in a sentence', () => {
  for (const c of made) {
    const own = new Set(c.words.map(w => w.w)), before = made.slice(0, made.indexOf(c)).flatMap(x => x.words), bad = [], word = new Map([...before, ...c.words].map(w => [w.k, w]));
    const known = new Set([...before.map(w => w.w), ...(before.length ? ['林月', '林森'] : [])]);   // the two people of the course: every character of their names is in the introduction
    const need = (s, at) => { for (const w of s.t.filter(han)) if (![...w].every(x => [...known].join('').includes(x))) bad.push(at + ' ' + w); };
    for (const s of c.stops) for (const q of s.q) {
      const at = s.n + ' ' + q.type;
      if (q.type === 'word') { known.add(word.get(q.k).w); if (!q.bare) need(word.get(q.k).s, at); continue; }
      for (const k of [q.k, ...(q.ks || [])]) if (k) need({ t: [word.get(k).w] }, at);
      if (q.s?.t) need(q.s, at);
      if (q.type === 'scene') { c.scenes[q.n].o.forEach(o => need(o, at)); if (c.scenes[q.n].a) need(c.scenes[q.n].a, at); }
      if (q.type === 'slot' || q.type === 'name') need({ t: [...(q.type === 'slot' ? c.slots[q.n].q : []), ...c.slots[q.n].a].map(r => r[0]) }, at);
      if (q.type === 'do') need({ t: [c.acts[q.n].c] }, at);
    }
    assert.deepEqual(bad, [], c.en); assert.ok([...own].every(w => known.has(w)));
    const seen = new Set(); for (const s of c.stops) for (const q of s.q) for (const k of [q.k, ...(q.ks || [])]) if (k && q.type !== 'word') seen.add(k.slice(2)); assert.deepEqual([...own].filter(w => !seen.has(w)), [], 'each new word is asked for');
    assert.deepEqual(before.map(w => w.w).filter(w => !JSON.stringify(c.stops).includes(w)), [], 'every word of the chapters before comes back');
  }
});
test('every sentence, word and tone has its recording, usual and slow', () => {
  const packs = Array.from({ length: 18 }, (_, i) => Object.values(read(`data/voice${i}.json`))), has = t => packs.some(p => p.some(rows => rows.some(r => r[0] === t)));
  const rows = new Map(packs[17].flat().map(r => [r[0], r])), lack = [];
  for (const c of made) { for (const l of [...Object.values(c.lines), ...c.words.map(w => w.s), ...Object.values(c.scenes).flatMap(s => s.o)]) if (!rows.has(say(l))) lack.push(say(l)); for (const s of c.stops) for (const q of s.q) if (['tone', 'tune'].includes(q.type) && !rows.has(q.s)) lack.push(q.s); for (const w of c.words) if (!has(w.w)) lack.push(w.w); }
  assert.deepEqual([...new Set(lack)], []);
});
test('chapters keep to the shape, and a scene has one right answer first', () => {
  for (const c of made) { assert.equal(c.stops.filter(s => s.n !== 'z0').length, 10); for (const s of Object.values(c.scenes)) { assert.equal(s.o.length, 3); assert.ok(!s.o[0].why); assert.ok(s.o.slice(1).every(o => o.why)); } }
});
test('the course page says how many chapters there really are', () => { assert.equal(+txt('js/paths.js').match(/S\('Base Camp'.*chapters: (\d+)/)[1], D.chapters.length); });
test('one voice says everything in Base Camp, down to the parts of a word', () => {
  const rows = new Set(read('data/voice17.json').camp.map(r => r[0])), lack = [];
  for (const c of made) { for (const w of c.words) if (!rows.has(w.w)) lack.push(w.w); for (const v of Object.values(c.shows)) for (const [z, p] of v.i) { const t = v.as === 'tones' ? p : z.endsWith('好') && z !== '好' ? z + '！' : z; if (!rows.has(t)) lack.push(t); } }
  for (const c of made) for (const s of Object.values(c.slots || {})) for (const t of [s.qs, ...s.o.map(o => o[3]), ...(s.me ? [s.a.slice(0, s.a.findIndex(r => !r[0])).map(r => r[0]).join('')] : [])]) if (!rows.has(t)) lack.push(t);
  assert.deepEqual([...new Set(lack)], []);
});
test('every stop of the journey opens on a place of its own with a photograph, its depth and its small face, and so does every scene', async () => {
  const { PICS } = await import('../js/place.js'), ok = a => PICS[a] && ['', '.z', '-s'].every(k => fs.existsSync(new URL(`../art/place/${a}${k}.webp`, import.meta.url)));
  for (const c of made) { for (const s of c.stops.filter(s => s.n !== 'z0')) { const a = s.q.find(q => q.type === 'arrive'); assert.ok(a && s.q.indexOf(a) < 2, s.t); const x = c.places[a.n]; assert.ok(ok(x.art), x.art); assert.ok(x.go.length <= 22, x.go); } for (const s of Object.values(c.scenes)) assert.ok(ok(s.art), s.art); }
});
test('every word can be written with the keys that are there, a doubled character too', () => {
  for (const c of made) for (const s of c.stops) for (const q of s.q) if (q.type === 'spell') { const left = [...q.keys]; for (const ch of q.k.slice(2)) { const i = left.indexOf(ch); assert.ok(i >= 0, q.k); left.splice(i, 1); } }
});
test('the plan of HSK 1: every chapter is there under its name, and its line uses only words already met', () => {
  const md = fs.readFileSync(new URL('../docs/hsk1-plan.md', import.meta.url), 'utf8'), met = new Set();
  read('content/camp.json').chapters.forEach((c, i) => {
    c.words.forEach(w => met.add(w)); const row = md.split('\n').find(l => l.startsWith(`| ${i + 1} |`))?.split('|').map(x => x.trim()); assert.equal(row?.[2], c.en); assert.ok(row[3] && row[4]);
    for (const t of row[5].replace(/\*.*?\*/g, '').split(' ')) assert.ok(!/[\u4e00-\u9fff]/.test(t) || met.has(t), `${i + 1}: ${t}`);
  });
});
test('the introduction: nothing in it was not shown first, everything has its recording and its picture, and nothing is marked', () => {
  const c = D.chapters[0], s = c.stops[0], W = c.wonders, rows = new Set(read('data/voice17.json').camp.map(r => r[0])), seen = new Set(); assert.equal(s.n, 'z0'); 
  for (const q of s.q) {
    const x = W[q.n]; if (['film', 'show', 'arrive'].includes(q.type)) continue; assert.ok(x, q.n);
    if (q.type === 'turn') { seen.add(x.c); assert.ok(rows.has(x.c)); assert.ok(fs.statSync(new URL(`../art/turn/${q.n}.webp`, import.meta.url)).size < 9e5); }
    if (q.type === 'two') { for (const [z] of x.of) assert.ok(seen.has(z), z); assert.deepEqual([...x.c], x.of.map(o => o[0])); assert.ok(rows.has(x.c)); seen.add(x.c); }
    if (q.type === 'fuse') { assert.ok(seen.has(x.at[0])); for (const a of x.add) { assert.ok(seen.has(a[0])); assert.ok(rows.has(a[2])); seen.add(a[2]); } }
    if (q.type === 'same') for (const i of x.i) assert.ok(rows.has(i[0] + x.v[0]));
    if (q.type === 'whole') { x.t.forEach(t => seen.add(t[0])); assert.equal(x.t.map(t => t[0]).join('') + '。', x.s); assert.equal(x.at.length, x.t.map(t => t[0]).join('').length); }
    if (q.type === 'sky') { assert.equal(x.i.length, 9); for (const i of x.i) assert.ok(seen.has(i[0]), i[0]); }
  }
});
test('the introduction ends with a sentence: heard, opened, put together, changed, understood', async () => {
  const c = D.chapters[0], q = c.stops[0].q, W = c.wonders, x = W.want, tea = W.tea, rows = read('data/voice17.json').camp, has = new Set(rows.map(r => r[0])), bare = s => s.replace(/[^\u4e00-\u9fff]/g, ''); const { rightOrder, ORDERS } = await import('../js/orders.js'), { kind } = await import('../js/vary.js');
  assert.deepEqual(q.slice(-5).map(s => s.type), ['whole', 'snap', 'show', 'swap', 'after']); q.forEach((s, i) => assert.ok(!i || kind(s) !== kind(q[i - 1]), s.type));
  const level = new Map(txt('content/hsk2026.tsv').trim().split('\n').slice(1).map(l => l.split('\t')).map(r => [r[4], r[1]])), cha = c.shows.cha.i, words = [...x.t.map(t => t[0]), cha[0][0], cha[1][0]]; for (const w of words) assert.equal(level.get(w), '1', w);
  // every piece, every sentence, and each order that counts as right, usual and slow; the slow ones stand after all the others
  const said = [...words, cha[2][0], ...tea.of.map(o => o[2]), x.s, ...(ORDERS.get(bare(x.s)) || []).map(o => o + '。')]; for (const t of said) { assert.ok(has.has(t), t); assert.ok(has.has('~' + t), '~' + t); }
  const at = rows.findIndex(r => r[0][0] === '~'); assert.ok(rows.slice(at).every(r => r[0][0] === '~')); assert.equal(rows.reduce((n, r) => n + r[1], 0), fs.statSync(new URL('../voice/camp.mp3', import.meta.url)).size);
  // the pieces are the sentence's own; every order a Chinese speaker would use is right, any other is not
  assert.deepEqual(q.find(s => s.type === 'snap').tiles, x.t.map(t => t[0])); const eq = (a, b) => a === b; assert.equal(rightOrder('我想学中文', bare(x.s), eq), 'same'); assert.equal(rightOrder('中文我想学', bare(x.s), eq), 'other'); for (const no of ['想我学中文', '我学想中文', '我想中文学', '学中文我想']) assert.equal(rightOrder(no, bare(x.s), eq), '', no);
  // the pattern: what stays is the same in both lines, and what is put in was taught before
  for (const [z, , line] of tea.of) assert.equal(tea.stay[0] + z + '。', line); assert.equal(tea.of[1][0], cha[2][0]); assert.equal(tea.of.length, tea.n); assert.ok(x.at.every((t, i) => !i || t > x.at[i - 1])); assert.ok(x.now && x.got && x.miss && x.miss !== x.now); assert.equal(q.find(s => s.type === 'after').opts[0] + '.', x.e);
});
test('Progress and the dictionary give the same number of words for every HSK level', async () => {
  const src = fs.readFileSync(new URL('../js/progress-tab.js', import.meta.url), 'utf8').match(/ENTRIES = \{([^}]*)\}/)[1], E = Object.fromEntries(src.split(',').map(x => x.split(':').map(y => y.trim().replace(/'/g, '')))), s = JSON.parse(fs.readFileSync(new URL('../data/dict/c0.json', import.meta.url))).starts;
  ['1', '2', '3', '4', '5', '6', '7-9'].forEach((k, i) => assert.equal(+E[k], s[i + 1] - s[i], k));
});
