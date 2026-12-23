// The course shape and the exercises. Steps are plain JSON so a half-finished lesson can be saved and resumed.
export const shuffle = (a, rnd = Math.random) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const isPunct = t => /^[^\p{L}\p{N}]+$/u.test(t);

// Each unit is a stretch of road: lesson, practice, lesson, practice, then everything mixed, twice over.
export const NODES = [
  { n: 'l1', type: 'lesson', t: 'Lesson', of: '1/4' }, { n: 'p1', type: 'practice', t: 'Practice', of: '1/4' },
  { n: 'l2', type: 'lesson', t: 'Lesson', of: '2/4' }, { n: 'p2', type: 'practice', t: 'Practice', of: '2/4' },
  { n: 'r1', type: 'review', t: 'Comprehensive practice', of: '1/2' }, { n: 't1', type: 'talk', t: 'Teacher Talk', of: '1/2' },
  { n: 'l3', type: 'lesson', t: 'Lesson', of: '3/4' }, { n: 'p3', type: 'practice', t: 'Practice', of: '3/4' },
  { n: 'l4', type: 'lesson', t: 'Lesson', of: '4/4' }, { n: 'p4', type: 'practice', t: 'Practice', of: '4/4' },
  { n: 'r2', type: 'review', t: 'Comprehensive practice', of: '2/2' }, { n: 't2', type: 'talk', t: 'Teacher Talk', of: '2/2' },
  { n: 'x1', type: 'pictures', t: 'Picture practice' }, { n: 'd', type: 'dialogue', t: 'Dialogue' },
  { n: 'k', type: 'speaking', t: 'Speaking' }, { n: 's', type: 'story', t: 'Story' }, { n: 'v', type: 'cards', t: 'Flash cards' }
];
// A side branch from the third unit on: how characters are built. The road doesn't wait for it.
export const CHARS = { n: 'c', type: 'characters', t: 'Chinese characters' };
// steps that can't be done with the sound off
export const EAR = new Set(['listen', 'hear']);
// how hard a step is: 1 choose, 2 build, 3 type or write. A stop climbs from 1 to 3.
export const TIER = { pairs: 1, meaning: 1, listen: 1, cloze: 1, hear: 1, reply: 1, say: 1, note: 1, caption: 1, order: 2, chat: 2, type: 3, spell: 3, write: 3 };

/* ---------- telling answers apart ---------- */
const SMALL = new Set('to a an the of be in on at for and or with by as one sth sb so not is it up out from into that this very also usage sb sth somebody something'.split(' '));
const bitsOf = {}, bits = g => bitsOf[g] ||= new Set(g.toLowerCase().replace(/\(.*?\)/g, '').split(/[^a-z']+/).filter(x => x.length > 1 && !SMALL.has(x)));
const shared = (a, b) => { let n = 0; for (const t of bits(a)) if (bits(b).has(t)) n++; return n; };
// Two glosses a learner could fairly take for each other: more than half of the shorter one's words are in the other
export const alike = (a, b) => a === b || shared(a, b) > Math.min(bits(a).size, bits(b).size) / 2;
// Stricter, for choosing a meaning from a list: no wrong choice shares a word with the right one
export const close = (a, b) => a === b || shared(a, b) > 0;
// pinyin without tones: two words that differ only in tone aren't offered against each other by ear
export const flat = p => p.normalize('NFD').replace(/[\u0300-\u036f\s’'·-]/g, '').toLowerCase();
const sort = w => w.pos.replace(/[（）()]/g, '').split('、')[0];
// an answer much longer or shorter than every other choice gives itself away
export const tells = (a, others) => { const l = others.map(x => x.length); return a.length > Math.max(...l) * 1.5 + 4 || a.length < Math.min(...l) / 1.5 - 4; };
// The cheapest n of `from`; `fits` can turn one down in view of those already taken
function take(from, n, cost, fits = () => true) {
  const got = [];
  for (const [, v] of from.map(v => [cost(v), v]).sort((a, b) => a[0] - b[0])) { if (got.length === n) break; if (fits(v, got)) got.push(v); }
  return got;
}
// Kept for the flash cards and tests: one right answer among others that can't be mistaken for it
export function options(word, pool, field, n = 3, rnd = Math.random) {
  const out = take(pool.filter(w => w.k !== word.k && w.w !== word.w && w.p !== word.p && w[field] !== word[field]), n, rnd, (v, got) => got.every(x => x[field] !== v[field]));
  return shuffle([word[field], ...out.map(w => w[field])], rnd);
}

/* ---------- the course in teaching order ---------- */
const memo = new WeakMap();
function course(byKey) {
  let c = memo.get(byKey);
  if (!c) {
    const words = Object.values(byKey), at = {}, byWord = {}, seen = {}, twins = new Set(), said = {};
    words.forEach((w, i) => { (at[w.u] ||= [i, i])[1] = i + 1; byWord[w.w] ||= w; (said[w.w] ||= new Set()).add(flat(w.p)); if (seen[w.g]) twins.add(w.g); seen[w.g] = 1; });
    memo.set(byKey, c = { words, at, byWord, twins, said });
  }
  return c;
}
const SPARE = ['氵', '扌', '口', '木', '亻', '讠', '忄', '日', '土', '女', '纟', '艹'];
const size = s => s.t.filter(t => !isPunct(t)).length;
const clash = (a, b, strict = true) => !!a && !!b && (a.type === b.type || (strict && a.k != null && a.k === b.k));
// No two steps of one kind in a row, and no word twice running. A step that clashes waits for the next place it fits.
export function settle(q, prev) {
  const out = [], rest = q.filter(Boolean);
  const tuck = (s, strict) => { for (let p = out.length - 1; p > 0; p--) if (!clash(out[p - 1], s, strict) && !clash(s, out[p], strict)) return out.splice(p, 0, s); };
  while (rest.length) {
    const last = out.at(-1) || prev, i = rest.findIndex(s => !clash(last, s));
    if (i >= 0) { out.push(rest.splice(i, 1)[0]); continue; }
    const s = rest.shift();
    if (!tuck(s, true)) { if (!clash(last, s, false)) out.push(s); else tuck(s, false); }
  }
  return out;
}
// A missed step comes back with its choices in new places, so it is the answer that gets remembered and not the spot.
export function again(st, rnd = Math.random) {
  const s = { ...st, again: (st.again || 0) + 1 };
  for (const f of ['opts', 'tiles', 'keys', 'right']) if (Array.isArray(s[f])) s[f] = shuffle(s[f], rnd);
  return s;
}

// ctx: { pool: theme words, audio, strokes: Set of characters with stroke data, rnd }
export function stepsFor(node, unit, byKey, ctx = {}) {
  const rnd = ctx.rnd || Math.random, ear = ctx.audio !== false, ink = ctx.strokes || new Set(), mix = a => shuffle(a, rnd);
  const { words, at, byWord, twins, said } = course(byKey), get = ks => ks.map(k => byKey[k]), kind = node[0], n = +node.slice(1) || 0;
  const les = unit.lessons, all = get(les.flatMap(l => l.words));
  // what has been taught when this stop opens, what this stop is about, and what came before the unit
  const upto = kind === 'l' || kind === 'p' ? n : kind === 'r' || kind === 't' ? n * 2 : 4, mine = get(les.slice(0, upto).flatMap(l => l.words)), known = new Set(mine.map(w => w.k));
  const focus = mix(kind === 'l' || kind === 'p' ? get(les[n - 1].words) : kind === 'r' ? get(les.slice(n * 2 - 2, n * 2).flatMap(l => l.words)) : all);
  const before = words.slice(0, at[unit.id]?.[0] ?? 0), old = mine.filter(w => !focus.includes(w));
  let cand = [...mine, ...before.slice(-200)], unseen = [];   // unseen: this lesson's words that haven't been shown yet
  if (cand.length < 40) cand = [...new Set([...cand, ...all, ...(ctx.pool || [])])];
  // words to meet again: earlier lessons of this unit, the last unit, and further back, in turn
  const lanes = [mix(old), mix(before.slice(-18)), mix(before.slice(-120, -18))], back = [];
  for (let i = 0; i < 8; i++) for (const l of lanes) if (l[i]) back.push(l[i]);
  for (const w of mix(old)) if (back.length < 8 && !back.includes(w)) back.push(w);
  // the word of this stop that has had the least work so far, and not yet in this form
  const uses = {}, did = new Set();
  const pick = form => {
    const w = [...focus].sort((a, b) => did.has(form + a.k) - did.has(form + b.k) || (uses[a.k] || 0) - (uses[b.k] || 0))[0];
    did.add(form + w.k); uses[w.k] = (uses[w.k] || 0) + 1; return w;
  };

  /* ----- one step of each kind ----- */
  const glosses = (w, tight) => take(cand.filter(v => v.w !== w.w && !close(v.g, w.g) && !unseen.includes(v)), 3,
    v => (sort(v) === sort(w) ? 0 : tight ? 1 : 3) + Math.abs(v.g.length - w.g.length) / (w.g.length + 8) * (tight ? 14 : 4) + (v.u === w.u ? 0 : .8) + rnd() * 1.5,
    (v, got) => got.every(x => !alike(x.g, v.g))).map(v => v.g);
  const meaning = w => { let o = glosses(w); if (tells(w.g, o)) o = glosses(w, true); return { type: 'meaning', k: w.k, opts: mix([w.g, ...o]) }; };
  const len = w => [...w.w].length;
  const listen = w => {
    const c = cand.filter(v => v.w !== w.w && !said[v.w].has(flat(w.p)) && len(v) === len(w) && !unseen.includes(v));
    if (!ear || c.length < 3) return meaning(w);
    const o = take(c, 3, v => ([...v.w].some(x => w.w.includes(x)) ? -1.5 : 0) + (v.u === w.u ? 0 : .8) + rnd() * 1.5, (v, got) => got.every(x => x.w !== v.w && flat(x.p) !== flat(v.p)));
    return o.length < 3 ? meaning(w) : { type: 'listen', k: w.k, opts: mix([w.w, ...o.map(v => v.w)]) };
  };
  const cloze = w => ({ type: 'cloze', k: w.k, opts: mix([...new Set([w.w, ...w.x])]) });
  // Put the words in order. A few tiles don't belong: never one that could stand in for a word of the sentence.
  const order = (s, k, m, x = [], more = {}) => {
    const need = s.t.filter(t => !isPunct(t)), near = need.map(t => byWord[t]).filter(Boolean);
    const spare = mix(cand).filter(v => !near.some(o => alike(o.g, v.g))).slice(0, 8).map(v => v.w);
    return { type: 'order', s, k, tiles: mix([...need, ...[...new Set([...x, ...spare])].filter(t => !need.includes(t)).slice(0, m)]), ...more };
  };
  const build = (w, m, s = w.s) => order(s, w.k, m, mix(w.x).slice(0, m > 2 ? 2 : 1));
  // the word again where it turns up in the unit's conversations, as long as nothing in the line is still untaught
  const lines = unit.dialogues.flatMap(d => d.l.map(l => l.s)).filter(s => size(s) > 4 && size(s) < 13 && s.t.every(t => byWord[t]?.u !== unit.id || known.has(byWord[t].k)));
  const fresh = (w, m) => build(w, m, mix(lines.filter(s => s.t.includes(w.w)))[0]);
  // A keypad holding the word's characters among those of the words it gets confused with
  const keys = (w, size = 8) => {
    const out = [...w.w];
    for (const c of [...w.x, ...mix(all.filter(v => !alike(v.g, w.g))).map(v => v.w), ...mix(cand).map(v => v.w)].join('')) { if (out.length >= size) break; if (!out.includes(c)) out.push(c); }
    return mix(out);
  };
  const type = w => ({ type: 'type', k: w.k, keys: keys(w) });
  const spell = w => twins.has(w.g) ? type(w) : { type: 'spell', k: w.k, keys: keys(w) };
  const write = ws => { for (const w of ws) { const c = [...w.w].find(x => ink.has(x)); if (c) return { type: 'write', k: w.k, c }; } return null; };
  // distinct glosses, characters and sounds, or the pairs would be ambiguous
  const pairs = (ws, size) => {
    const ok = []; for (const w of ws) if (w && ok.length < size && !ok.some(v => alike(v.g, w.g) || v.w === w.w || flat(v.p) === flat(w.p))) ok.push(w);
    return ok.length > 2 ? { type: 'pairs', ks: mix(ok).map(w => w.k), right: mix(ok.map(w => w.k)) } : null;
  };
  // chats, situations and notes that only need words taught so far; those about this stop's words first
  const half = kind === 'r' ? n - 1 : n > 2 ? 1 : 0;
  const ready = f => mix(unit[f].map((x, i) => ({ x, i })).filter(({ x }) => x.h === half && x.w.every(k => known.has(k))))
    .sort((a, b) => b.x.w.some(k => focus.some(w => w.k === k)) - a.x.w.some(k => focus.some(w => w.k === k))).map(({ i }) => i);
  const about = x => x.w.length ? { k: x.w[0] } : {};
  const three = (t, f, i) => i == null ? null : { type: t, n: i, ...about(unit[f][i]), opts: mix([0, 1, 2]) };
  const chat = i => i == null ? null : { type: 'chat', n: i, ...about(unit.chats[i]), tiles: mix(unit.chats[i].b.t.filter(t => !isPunct(t))) };
  const reply = i => three('reply', 'chats', i), hear = i => ear ? three('hear', 'chats', i) : reply(i);
  const say = i => i == null ? null : { type: 'say', n: i, ...about(unit.says[i]), opts: mix([0, 1]) };
  const note = i => i == null ? null : { type: 'note', n: i, ...about(unit.notes[i]) };
  const ask = (from, i, d) => ({ type: 'question', from, n: i, ...(d == null ? {} : { d }) });

  if (kind === 'l') {
    // meet a word, recognise it, meet the next, then come back to the first in a sentence
    const ws = get(les[n - 1].words), m = ws.length, q = n === 1 ? [{ type: 'lead' }] : [], g = les[n - 1].grammar;
    ws.forEach((w, i) => { unseen = ws.slice(i + 1); q.push({ type: 'word', k: w.k }, i % 2 ? listen(w) : meaning(w)); if (i && i < (m < 4 ? m : m - 1)) q.push(cloze(ws[i - 1])); });
    const [easy, hard] = [ws[m - 1], ws[m - 2]].sort((a, b) => size(a.s) - size(b.s));
    const tail = settle([g && { type: 'grammar', n: n - 1 }, g && order(g.ex[Math.floor(rnd() * g.ex.length)], null, 2), pairs([...ws, ...back], 5),
      build(easy, 2), type(hard), m < 4 && build(ws[0], 2), m < 5 && spell(ws[m < 4 ? 1 : 0])], q.at(-1));
    return [...q, ...tail, write(ws.filter(w => w.k !== tail.at(-1).k))].filter(Boolean);
  }
  if (kind === 'p') {
    const [c0, c1] = ready('chats'), [s0] = ready('says'), [t0] = ready('notes');
    const q = settle([pairs(focus, 5), cloze(pick('cloze')), hear(c0) || listen(pick('listen')), meaning(back[0] || pick('meaning')), say(s0) || note(t0) || cloze(pick('cloze')), reply(c1) || listen(pick('listen')),
      build(pick('build'), 3), chat(c0) || build(pick('build'), 3), pairs([...mix(focus).slice(0, 2), ...back.slice(2), ...focus], 5), build(pick('build'), 3),
      (s0 != null && note(t0)) || cloze(back[2] || pick('cloze')), chat(c1) || listen(back[3] || pick('listen')), type(pick('type')), build(back[1] || pick('build'), 3), spell(pick('spell')), fresh(pick('build'), 4), type(pick('type'))]);
    return [...q, write([...focus].reverse().filter(w => w.k !== q.at(-1).k))].filter(Boolean);
  }
  if (kind === 'r') {
    const c = ready('chats'), s = ready('says'), t = ready('notes'), big = focus.length > 8, last = c[3] == null ? null : unit.chats[c[3]];
    const q = [hear(c[0]), cloze(pick('cloze')), reply(c[1]), say(s[0]), listen(back[0] || pick('listen')), note(t[0]), big && meaning(pick('meaning')),
      build(pick('build'), 4), chat(c[0]), pairs([...back.slice(1), ...focus], 5), fresh(pick('build'), 4), hear(c[2]), chat(c[1]), say(s[1]), type(pick('type')), note(t[1]),
      last && order(last.b, last.w[0] ?? null, 3), big && cloze(pick('cloze')), spell(pick('spell')), chat(c[2]), type(pick('type')), fresh(pick('build'), 4), spell(pick('spell'))];
    // open with the words that will get the least work below
    return settle([pairs([...focus].sort((a, b) => (uses[a.k] || 0) - (uses[b.k] || 0)), 4), ...q]);
  }
  if (kind === 'x') {
    const turn = unit.pics.map(set => mix(set.map((_, i) => i)));
    const pic = (a, j) => { const i = turn[a][j], p = unit.pics[a][i]; return order(p.s, null, 2, [], { mode: 'pic', pic: [a, i], hint: p.hint }); };
    const caption = a => ({ type: 'caption', set: a, n: turn[a][0], opts: mix(unit.pics[a].map((_, i) => i)) });
    return settle([caption(0), pic(0, 1), caption(1), pic(1, 1), pairs(focus, 5), pic(0, 2), cloze(pick('cloze')), pic(1, 2), type(pick('type')), pic(0, 0), spell(pick('spell')), pic(1, 0)]);
  }
  // after each note from the teacher: check it, then use it
  if (kind === 't') return (n === 1 ? [0] : [1, 2]).flatMap(i => {
    const ex = mix(unit.talks[i].ex.filter(x => x.ok && size(x.s) > 3 && size(x.s) < 12))[0];
    return [{ type: 'talk', n: i }, ask('talk', i), ex && order(ex.s, null, 2)].filter(Boolean);
  });
  if (node === 'c') {
    const cs = unit.chars, bit = [...new Set([...cs.flatMap(c => [c.a, c.b]), ...SPARE])], q = [], end = [];
    cs.forEach((c, i) => {
      const join = j => ({ type: 'join', n: j, tiles: mix([cs[j].a, cs[j].b, ...mix(bit.filter(x => x !== cs[j].a && x !== cs[j].b)).slice(0, 2)]) });
      q.push({ type: 'char', n: i }, { type: 'part', n: i, opts: mix([c.a, c.b]) }); if (i) q.push(join(i - 1)); if (i === cs.length - 1) end.push(join(i));
    });
    [...mix(cs.slice(0, -1).map((_, i) => i)), cs.length - 1].forEach((i, j) => {
      const c = cs[i], kin = c.kin[0], no = new Set([c.c, c.b, ...cs.filter(x => x.b === c.b).flatMap(x => [x.c, ...x.kin.map(y => y.c)])]);
      const o = kin && [...new Set([...mix(cs.filter(x => x.b !== c.b).map(x => x.c)), ...mix(cs.filter(x => x.b !== c.b).flatMap(x => x.kin.map(y => y.c)))])].filter(x => !no.has(x)).slice(0, 3);
      if (kin && o.length > 1) end.splice(j ? end.length : 0, 0, { type: 'kin', n: i, a: kin.c, opts: mix([kin.c, ...o]) });
      if (ink.has(c.c)) end.push({ type: 'write', k: c.k, c: c.c });
    });
    return [...q, ...settle(end, q.at(-1))];
  }
  if (node === 'd') return unit.dialogues.flatMap((d, i) => {
    // between the two questions, rebuild a line of the conversation
    const ls = d.l.map(l => l.s).filter(s => size(s) > 4 && size(s) < 12), l = mix(ls.filter(s => s.t.some(t => byWord[t]?.u === unit.id)))[0] || mix(ls)[0];
    return [{ type: 'dialogue', n: i }, ask('dialogue', 0, i), l ? order(l, null, 2) : cloze(pick('cloze')), ...d.qs.slice(1).map((_, j) => ask('dialogue', j + 1, i))];
  });
  if (node === 's') {
    const inIt = new Set(unit.story.p.flatMap(p => p.t)), told = mix(all.filter(w => inIt.has(w.w))), p = mix(unit.story.p.filter(x => size(x) > 4 && size(x) < 13))[0];
    const mid = [pairs([...told, ...focus], 5) || cloze(pick('cloze')), p ? order(p, null, 2) : type(told[0] || pick('type'))], qs = unit.story.qs;
    return [{ type: 'story' }, ...qs.flatMap((_, j) => [ask('story', j), j < qs.length - 1 && mid[j % 2]]).filter(Boolean)];
  }
  // hear a word, then say it in a sentence: short sentences first
  if (node === 'k') return focus.filter(w => w.s.t.length <= 16).slice(0, 6).sort((a, b) => size(a.s) - size(b.s)).flatMap(w => [listen(w), { type: 'speak', k: w.k }]);
  return [];
}
