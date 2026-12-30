// Base Camp (HSK 1): the plan holds every word of the level once, nothing is asked before it is shown, and everything can be heard
import test from 'node:test'; import assert from 'node:assert/strict'; import fs, { readFileSync } from 'node:fs';
const txt = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), read = f => JSON.parse(txt(f)), D = read('data/camp.json'), made = D.chapters.filter(c => c.stops);
const say = s => s.t.join(''), han = s => s.replace(/[^\u4e00-\u9fff]/g, ''), steps = (c, t) => c.stops.flatMap(s => s.q.filter(q => q.type === t));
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
      if (q.type === 'wait') for (const x of [q.hear, ...q.o.flatMap(o => [o.s, o.r])]) if (x) need(x, at);
      if (q.type === 'pull') need({ t: [q.w.w] }, at);
      if (q.type === 'wheel') q.o.forEach(o => need(o.s, at));
      if (q.type === 'doors') need({ t: [q.a.w, q.b.w, ...q.items.map(x => han(x.z))] }, at);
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
  { const has = rows.has.bind(rows), get = rows.get.bind(rows), he = t => t.replaceAll('她', '他'); rows.has = t => has(he(t)); rows.get = t => get(he(t)); }
  for (const c of made) { for (const l of [...Object.values(c.lines), ...c.words.map(w => w.s), ...steps(c, 'wait').flatMap(q => [q.hear, ...q.o.flatMap(o => [o.s, o.r])]).filter(Boolean), ...steps(c, 'wheel').flatMap(q => q.o.map(o => o.s))]) if (!rows.has(say(l))) lack.push(say(l)); for (const s of c.stops) for (const q of s.q) { if (['tone', 'tune', 'flick'].includes(q.type) && !rows.has(q.s)) lack.push(q.s); if (q.type === 'pull') for (const z of [q.w.w, ...q.of.map(x => x.z)]) if (!rows.has(z)) lack.push(z); } for (const w of c.words) if (!has(w.w)) lack.push(w.w); }
  assert.deepEqual([...new Set(lack)], []);
});
test('chapters keep to the shape: ten stops of 8 to 13 steps, one story, a way in and a way out', () => {
  const names = new Set();
  for (const c of made) {
    const ss = c.stops.filter(s => s.n !== 'z0'); assert.deepEqual(ss.map(s => s.n), ss.map((_, i) => 'z' + (i + 1))); assert.equal(ss.length, 10); assert.ok(c.out.endsWith('.'));
    for (const s of ss) { const at = c.en + ' ' + s.t, T = s.q.map(q => q.type); assert.ok(!names.has(s.t), at); names.add(s.t); assert.ok(s.go && s.go.length <= 22 && s.job, at); assert.ok(T.length >= 8 && T.length <= 13, at); T.forEach((t, i) => assert.ok(!i || t !== T[i - 1], `${at}: ${t} twice`));
      assert.equal(T[0], 'arrive');
      const drawn = new Set(s.q.filter(q => q.type === 'write').map(q => q.c)).size; assert.ok(drawn <= (['Ink', 'Your name on the glass'].includes(s.t) ? 2 : 1), at); }
    // the parts: each has a name, and its last stop says what the learner can say now, with words of their own
    const at = c.parts.map(p => c.stops.findIndex(s => s.n === p[0])); assert.equal(at[0], 0); assert.ok(at.length >= 2 && at.length <= 4); assert.deepEqual(c.stops.map((s, i) => s.can ? i : -1).filter(i => i >= 0), [...at.slice(1).map(i => i - 1), c.stops.length - 1]); for (const s of c.stops) if (s.can) assert.ok(s.can.length > 1 && s.can.every(x => x.t && x.e));
  }
});
test('in a scene every wrong word has its own small consequence and one line why, never a verdict', () => {
  const e = new Set(); let twice = '';
  for (const c of made) for (const q of steps(c, 'wait')) { assert.ok(q.o.length === 3 && q.o[0].ok && q.o.slice(1).every(o => !o.ok && o.why), q.q); assert.ok(q.q.length < 70, q.q); assert.equal(new Set(q.o.map(o => say(o.s))).size, 3); for (const o of q.o) { if (e.has(o.e)) twice += o.e; e.add(o.e); assert.ok(o.e.length <= 90, o.e); assert.ok((o.why || '').length <= 85, o.why); } }
  assert.equal(twice, '');
});
test('a word is recognized twice before anyone says it aloud, and the tones come in order: 1 and 4, then 2, the low one last', () => {
  const seen = {}, bump = (t, by = 1) => { for (const w of made.flatMap(c => c.words)) if (t.includes(w.w)) seen[w.w] = (seen[w.w] || 0) + by; };
  for (const c of made) for (const s of c.stops) for (const q of s.q) {
    if (q.type === 'speak') assert.ok(seen[q.k.slice(2)] >= 2, `${s.t}: ${q.k}`);
    if (['listen', 'meaning', 'gist', 'spell', 'order'].includes(q.type)) bump(q.type === 'order' ? say(q.s) : q.k.slice(2)); if (q.type === 'pairs') q.ks.forEach(k => bump(k.slice(2))); if (q.type === 'wait') bump(say(q.o[0].s)); if (q.type === 'doors') bump(q.a.w + q.b.w);
  }
  const t = made[0].stops.flatMap(s => s.q.filter(q => ['flick', 'tune'].includes(q.type)).map(q => [+s.n.slice(1), Math.max(q.n, ...(q.of || []).map(x => x === 4 ? 1 : x)) , q])); for (const [z, , q] of t) { assert.ok(!q.of || q.of.includes(q.n)); if (z < 6) assert.ok(q.n !== 3 && !q.of?.includes(3), 'the low tone waits for Ink'); } const first = made[0].stops[3].q.filter(q => q.type === 'flick'); assert.deepEqual(first.slice(0, 2).map(q => q.of), [[1, 4], [1, 4]]);
});
test('no empty praise, no advice to stop', () => {
  const src = txt('content/camp.json'); assert.doesNotMatch(src, /keep going|great job|good job|well done|amazing|awesome|perfect|incredible|you can do it|take a break|come back tomorrow|enough for today/i); assert.doesNotMatch(src, /[^\S\n]--|\p{Extended_Pictographic}/u);
});
test('two doors: six cases, both doors used, the rule once', () => { for (const c of made) for (const q of steps(c, 'doors')) { assert.ok(q.items.length >= 6 && q.rule); for (const d of [0, 1]) assert.ok(q.items.filter(x => x.d === d).length > 1); assert.ok(q.items.every(x => x.why && x.z.includes('＿') && !x.z.includes(q.a.w) && !x.z.includes(q.b.w))); } });
test('old scenes, where a chapter still has them, have one right answer first', () => {
  for (const c of made) { for (const s of Object.values(c.scenes)) { assert.equal(s.o.length, 3); assert.ok(!s.o[0].why); assert.ok(s.o.slice(1).every(o => o.why)); } }
});
test('the course page says how many chapters there really are', () => { assert.equal(+txt('js/paths.js').match(/S\('Base Camp'.*chapters: (\d+)/)[1], D.chapters.length); });
test('one voice says everything in Base Camp, down to the parts of a word', () => {
  const rows = new Set(read('data/voice17.json').camp.map(r => r[0])), lack = [];
  { const has = rows.has.bind(rows); rows.has = t => has(t.replaceAll('她', '他')); }   // he and she sound the same: one recording
  for (const c of made) { for (const w of c.words) if (!rows.has(w.w)) lack.push(w.w); for (const v of Object.values(c.shows)) for (const [z, p] of v.i) { const t = v.as === 'tones' ? p : z.endsWith('好') && z !== '好' ? z + '！' : z; if (!rows.has(t)) lack.push(t); } }
  for (const c of made) for (const s of Object.values(c.slots || {})) for (const t of [s.qs, ...s.o.map(o => o[3]), ...(s.me ? [s.a.slice(0, s.a.findIndex(r => !r[0])).map(r => r[0]).join('')] : [])]) if (!rows.has(t)) lack.push(t);
  assert.deepEqual([...new Set(lack)], []);
});
test('every stop of the journey opens on a place of its own with a photograph, its depth and its small face, and so does every scene', async () => {
  const { PICS } = await import('../js/place.js'), ok = a => PICS[a] && ['', '.z', '-s'].every(k => fs.existsSync(new URL(`../art/place/${a}${k}.webp`, import.meta.url)));
  for (const c of made) { for (const s of c.stops.filter(s => s.n !== 'z0')) { const a = s.q.find(q => q.type === 'arrive'); assert.ok(a && s.q.indexOf(a) < 2, s.t); const x = c.places[a.n]; assert.ok(ok(x.art), x.art); assert.ok(x.go.length <= 22, x.go); } for (const s of steps(c, 'wait')) assert.ok(ok(s.art), s.art); }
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
test('Progress and the dictionary give the same number of words for every HSK level', async () => {
  const src = fs.readFileSync(new URL('../js/progress-tab.js', import.meta.url), 'utf8').match(/ENTRIES = \{([^}]*)\}/)[1], E = Object.fromEntries(src.split(',').map(x => x.split(':').map(y => y.trim().replace(/'/g, '')))), s = JSON.parse(fs.readFileSync(new URL('../data/dict/c0.json', import.meta.url))).starts;
  ['1', '2', '3', '4', '5', '6', '7-9'].forEach((k, i) => assert.equal(+E[k], s[i + 1] - s[i], k));
});
test('the red thread: each photo adds one person with 的, and every line of it is recorded', () => {
  const rows = new Set(read('data/voice17.json').camp.map(r => r[0])); let n = 0;
  for (const c of made) for (const q of steps(c, 'chain')) { n++; assert.ok(q.of.length > 2); q.of.forEach((x, i) => { assert.ok(rows.has(x.z) && rows.has('~' + x.z), x.z); if (i) assert.ok(x.z.startsWith(q.of[i - 1].z + '的'), x.z); assert.equal(x.t.join(''), x.z); }); }
  assert.ok(n);
});
test('a page of one’s own: whatever is picked, the captions are lines of the chapter, with their own English', async () => {
  const { captions } = await import('../js/captions.js'), c = made.find(c => steps(c, 'page').length), by = new Map(Object.values(c.lines).map(l => [l.t.join(''), l.e])); let n = 0;
  for (const w of ['他', '她']) for (const r of ['朋友', '同学', '老师', '学生']) for (const too of { 朋友: ['老师', '学生'], 同学: ['朋友', '老师'], 老师: ['朋友', '学生'], 学生: ['朋友', '老师'] }[r]) for (const cn of [true, false]) for (const [z, e] of captions({ w, r, too, cn })) { n++; assert.equal(by.get(z), e, z); }
  assert.equal(n, 96); assert.equal(captions({ src: 'x' }).length, 0);
});
