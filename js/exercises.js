// The course shape and the exercises. Steps are plain JSON so a half-finished lesson can be saved and resumed.
export const shuffle = (a, rnd = Math.random) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const isPunct = t => /^[^\p{L}\p{N}]+$/u.test(t);
const sample = (a, n) => shuffle(a).slice(0, n);

// A unit: 2 lessons, 3 practices (the third with pictures), 2 lessons, 3 practices, 2 reviews, 3 teacher talks, a dialogue.
// Its pit stop: a story chapter, speaking, and a flash card review.
export const NODES = [
  { n: 'l1', type: 'lesson', t: 'Lesson 1' }, { n: 'l2', type: 'lesson', t: 'Lesson 2' },
  { n: 'p1', type: 'practice', t: 'Practice 1' }, { n: 'p2', type: 'practice', t: 'Practice 2' }, { n: 'x1', type: 'pictures', t: 'Picture practice' },
  { n: 'l3', type: 'lesson', t: 'Lesson 3' }, { n: 'l4', type: 'lesson', t: 'Lesson 4' },
  { n: 'p3', type: 'practice', t: 'Practice 3' }, { n: 'p4', type: 'practice', t: 'Practice 4' }, { n: 'x2', type: 'pictures', t: 'Picture practice' },
  { n: 'r1', type: 'review', t: 'Unit review: words' }, { n: 'r2', type: 'review', t: 'Unit review: sentences' },
  { n: 't1', type: 'talk', t: 'Teacher Talk' }, { n: 't2', type: 'talk', t: 'Teacher Talk' }, { n: 't3', type: 'talk', t: 'Teacher Talk' },
  { n: 'd', type: 'dialogue', t: 'Dialogue' }
];
export const PIT = [
  { n: 's', type: 'story', t: 'Story' }, { n: 'k', type: 'speaking', t: 'Speaking' }, { n: 'v', type: 'cards', t: 'Flash card review' }
];
// A side branch from the third unit on: how characters are built. The path doesn't wait for it.
export const CHARS = { n: 'c', type: 'characters', t: 'Learn characters' };
export const hasGold = type => ['practice', 'pictures', 'review'].includes(type);

export function options(word, pool, field, n = 3) {
  const used = new Set([word[field]]), out = [];
  for (const w of shuffle(pool)) {
    if (out.length === n) break;
    // same reading or same characters would make a second right answer
    if (w.k === word.k || used.has(w[field]) || w.w === word.w || w.p === word.p) continue;
    used.add(w[field]); out.push(w[field]);
  }
  return shuffle([word[field], ...out]);
}
// a word standing alone between punctuation has no neighbour to be placed beside
export const placeable = ({ s }) => [s.t[s.i - 1], s.t[s.i + 1]].some(t => t && !isPunct(t));

// Same sentence, less help each time: `blanks` words are left to fill, the rest stay in place.
export function build(s, k, blanks, { mode = 'en', extra = [], pic = null, hint = '' } = {}) {
  const real = s.t.map((_, i) => i).filter(i => !isPunct(s.t[i]));
  let open = real;
  if (blanks < real.length) {
    const at = Math.max(0, real.indexOf(s.i ?? real[real.length >> 1]));
    const from = Math.min(Math.max(0, at - (blanks >> 1)), real.length - blanks);
    open = real.slice(from, from + blanks);
  }
  const spare = extra.filter(x => !s.t.includes(x));
  return { type: 'build', s, k, mode, pic, hint, fixed: real.filter(i => !open.includes(i)), tiles: shuffle([...open.map(i => s.t[i]), ...spare]) };
}
const make = {
  word: w => ({ type: 'word', k: w.k }),
  meaning: (w, pool) => ({ type: 'meaning', k: w.k, opts: options(w, pool, 'g') }),
  listen: (w, pool) => ({ type: 'listen', k: w.k, opts: options(w, pool, 'w') }),
  cloze: w => ({ type: 'cloze', k: w.k, opts: shuffle([w.w, ...w.x]) }),
  slot: w => ({ type: 'slot', k: w.k }),
  match: ws => ({ type: 'match', ks: ws.map(w => w.k) })
};
const writeStep = (w, strokes) => { const c = [...w.w].find(x => strokes.has(x)); return c ? { type: 'write', k: w.k, c } : null; };
// distinct glosses and characters, or the pairs would be ambiguous
const pairs = ws => ws.filter((w, i) => !ws.slice(0, i).some(v => v.g === w.g || v.w === w.w)).slice(0, 5);

// ctx: { pool: theme words, audio, strokes: Set of characters with stroke data, gold }
export function stepsFor(node, unit, byKey, ctx) {
  const get = ks => ks.map(k => byKey[k]), all = get(unit.lessons.flatMap(l => l.words));
  const pool = [...all, ...sample(ctx.pool, 20)], n = +node.slice(1), q = [], ear = ctx.audio;
  const half = second => get(unit.lessons.slice(second ? 2 : 0, second ? 4 : 2).flatMap(l => l.words));
  const spare = (w, m = 2) => ctx.gold ? [...w.x, ...sample(pool, 1).map(v => v.w)].slice(0, m + 1) : w.x.slice(0, m);
  const push = (...x) => q.push(...x.filter(Boolean));

  if (node[0] === 'l') {
    const les = unit.lessons[n - 1], ws = get(les.words);
    if (n === 1) push({ type: 'lead' });
    for (let i = 0; i < ws.length; i += 2) {
      const two = ws.slice(i, i + 2);
      push(...two.map(make.word));
      shuffle(two).forEach((w, j) => push(ear && (i / 2 + j) % 2 ? make.listen(w, pool) : make.meaning(w, pool)));
    }
    if (les.grammar) { push({ type: 'grammar', n: n - 1 }); const s = les.grammar.ex[0]; push(build(s, null, 4)); }
    shuffle(ws).forEach(w => push(make.cloze(w)));
    push(...shuffle(ws.map(w => writeStep(w, ctx.strokes)).filter(Boolean)).slice(0, 1));
    return q;
  }
  if (node[0] === 'p') {
    const ws = shuffle(half(n > 2)), first = n % 2 === 1;
    if (first) {
      push(make.match(pairs(ws)));
      ws.forEach((w, i) => push(i % 3 === 2 && placeable(w) ? make.slot(w) : build(w.s, w.k, 3, { extra: spare(w, 1) })));
      ws.slice(0, 3).forEach(w => push(ear ? make.listen(w, pool) : make.meaning(w, pool)));
      push(writeStep(ws[0], ctx.strokes));
    } else {
      ws.forEach((w, i) => push(build(w.s, w.k, 7, { mode: ear && i % 2 ? 'ear' : 'en', extra: ctx.gold ? spare(w, 1) : [] })));
      ws.slice(0, 3).forEach(w => push(make.cloze(w)));
      push(writeStep(ws[1], ctx.strokes), make.match(pairs(ws.slice().reverse())));
    }
    return q;
  }
  if (node[0] === 'x') {
    const set = unit.pics[n - 1];
    set.forEach((p, i) => push(build(p.s, null, 99, { mode: 'pic', pic: [n - 1, i], hint: p.hint, extra: ctx.gold ? sample(all, 2).map(w => w.w) : [] })));
    shuffle(set.map((_, i) => i)).forEach(i => push({ type: 'caption', set: n - 1, n: i, opts: shuffle([0, 1, 2]) }));
    return q;
  }
  if (node[0] === 'r') {
    const ws = shuffle(all);
    if (n === 1) {
      push(make.match(pairs(ws.slice(0, 6))));
      ws.slice(0, 8).forEach((w, i) => push(ear && i % 2 ? make.listen(w, pool) : make.meaning(w, pool)));
      push(writeStep(ws[8] || ws[0], ctx.strokes), make.match(pairs(ws.slice(6, 13))), writeStep(ws[9] || ws[1], ctx.strokes));
    } else {
      ws.slice(0, 5).forEach(w => push(make.cloze(w)));
      ws.slice(5, 11).forEach((w, i) => push(build(w.s, w.k, 8, { mode: ear && i % 2 ? 'ear' : 'en', extra: ctx.gold ? spare(w, 1) : [] })));
      ws.slice(11).filter(placeable).slice(0, 3).forEach(w => push(make.slot(w)));
    }
    return q;
  }
  if (node[0] === 't') return [{ type: 'talk', n: n - 1 }, { type: 'question', from: 'talk', n: n - 1 }];
  if (node === 'c') {
    const cs = unit.chars, bits = [...new Set(cs.flatMap(c => [c.a, c.b]))];
    cs.forEach((c, i) => push({ type: 'char', n: i }, { type: 'part', n: i, opts: shuffle([c.a, c.b]) }));
    shuffle(cs.map((_, i) => i)).forEach(i => {
      const c = cs[i];
      push({ type: 'join', n: i, tiles: shuffle([c.a, c.b, ...sample(bits.filter(x => x !== c.a && x !== c.b), 2)]) });
      if (c.kin.length) push({ type: 'kin', n: i, a: c.kin[0].c, opts: shuffle([c.kin[0].c, ...sample(cs.filter(x => x.b !== c.b).map(x => x.c), 3)]) });
      push({ type: 'write', k: c.k, c: c.c });
    });
    return q;
  }
  if (node === 'd') return unit.dialogues.flatMap((d, i) => [{ type: 'dialogue', n: i }, ...d.qs.map((_, j) => ({ type: 'question', from: 'dialogue', d: i, n: j }))]);
  if (node === 's') return [{ type: 'story' }, ...unit.story.qs.map((_, j) => ({ type: 'question', from: 'story', n: j }))];
  if (node === 'k') return shuffle(all.filter(w => w.s.t.length <= 16)).slice(0, 6).map(w => ({ type: 'speak', k: w.k }));
  return q;
}
