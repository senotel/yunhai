// Turns lesson content into a queue of plain-JSON steps, so a half-finished lesson can be saved and resumed.
export const shuffle = (a, rnd = Math.random) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const isPunct = t => /^[^\p{L}\p{N}]+$/u.test(t);
const sample = (a, n) => shuffle(a).slice(0, n);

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

const step = {
  meaning: (w, pool) => ({ type: 'meaning', k: w.k, opts: options(w, pool, 'g') }),
  listen: (w, pool) => ({ type: 'listen', k: w.k, opts: options(w, pool, 'w') }),
  cloze: w => ({ type: 'cloze', k: w.k, opts: shuffle([w.w, ...w.x]) }),
  slot: w => ({ type: 'slot', k: w.k }),
  build: (s, k) => ({ type: 'build', s, k, tiles: shuffle(s.t.map((_, i) => i).filter(i => !isPunct(s.t[i]))) })
};
const buildable = s => { const n = s.t.filter(t => !isPunct(t)).length; return n >= 4 && n <= 11; };

// a word standing alone between punctuation has no neighbour to be placed beside
export const placeable = ({ s }) => [s.t[s.i - 1], s.t[s.i + 1]].some(t => t && !isPunct(t));

export function lessonSteps(lesson, words, themePool, audio) {
  const pool = [...words, ...sample(themePool, 20)];
  const q = [];
  for (let i = 0; i < words.length; i += 4) {
    let chunk = words.slice(i, i + 4);
    if (words.length - i - 4 === 1) { chunk = words.slice(i, i + 5); i++; }
    chunk.forEach(w => q.push({ type: 'word', k: w.k }));
    shuffle(chunk).forEach((w, j) => q.push(audio && j % 2 ? step.listen(w, pool) : step.meaning(w, pool)));
    shuffle(chunk).forEach(w => q.push(step.cloze(w)));
  }
  q.push({ type: 'grammar' });
  lesson.grammar.ex.filter(buildable).slice(0, 1).forEach(s => q.push(step.build(s, null)));
  const long = shuffle(words.filter(w => buildable(w.s)));
  long.slice(0, 2).forEach(w => q.push(step.build(w.s, w.k)));
  shuffle(words.filter(w => placeable(w) && !long.slice(0, 2).includes(w))).slice(0, 2).forEach(w => q.push(step.slot(w)));
  q.push({ type: 'dialogue' });
  lesson.qs.forEach((x, n) => q.push({ type: 'question', from: 'dialogue', n }));
  return q;
}

export function storySteps(unit, unitWords, older) {
  const q = [{ type: 'story' }];
  unit.story.qs.forEach((x, n) => q.push({ type: 'question', from: 'story', n }));
  sample(unitWords.filter(w => w.s.t.length <= 14), 3).forEach(w => q.push({ type: 'speak', k: w.k }));
  const pool = [...older, ...unitWords];
  const back = older.length >= 5 ? older.slice(0, 10) : [...older, ...sample(unitWords, 10 - older.length)];
  back.forEach((w, i) => q.push(i % 2 ? step.cloze(w) : step.meaning(w, pool)));
  return q;
}
