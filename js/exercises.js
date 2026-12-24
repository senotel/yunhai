// The course shape and the exercises. Steps are plain JSON so a half-finished lesson can be saved and resumed.
export const shuffle = (a, rnd = Math.random) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const isPunct = t => /^[^\p{L}\p{N}]+$/u.test(t);

// A chapter is seventeen stops, and every stop has one job of its own (docs/retention-research.md, section 5).
// n is the key progress is saved under and has not changed since the first version, so finished stops stay finished.
// t: the name the learner reads; job: what the stop is for, shown on its bubble; ic: its icon; review: may repeat earlier exercises.
const NEW = { type: 'lesson', t: 'New words', job: 'Meet the words: shape, sound and meaning', ic: 'lesson' };
export const NODES = [
  { n: 'l1', ...NEW },
  { n: 'p1', type: 'listening', t: 'Listening', job: 'Know the new words by ear alone', ic: 'headphones' },
  { n: 'l2', ...NEW },
  { n: 'p2', type: 'building', t: 'Sentences', job: 'Build whole sentences with the words', ic: 'practice' },
  { n: 'r1', type: 'review', t: 'Pit stop', job: 'Mixed review of the first half', ic: 'review', review: true },
  { n: 't1', type: 'talk', t: 'Teacher talk', job: 'Tell apart words that get confused', ic: 'talk' },
  { n: 'l3', ...NEW },
  { n: 'p3', type: 'writing', t: 'Writing', job: 'Write the characters by hand', ic: 'pencil' },
  { n: 'l4', ...NEW },
  { n: 'p4', type: 'replies', t: 'Replies', job: 'Choose and build what to say back', ic: 'tip' },
  { n: 'r2', type: 'review', t: 'Pit stop', job: 'Mixed review of the second half', ic: 'review', review: true },
  { n: 't2', type: 'talk', t: 'Teacher talk', job: 'What goes with what, and when to say it', ic: 'talk' },
  { n: 'x1', type: 'pictures', t: 'Pictures', job: 'Say what you see, with no English', ic: 'pictures' },
  { n: 'd', type: 'dialogue', t: 'Dialogue', job: 'Follow two people talking', ic: 'dialogue' },
  { n: 'k', type: 'speaking', t: 'Speaking', job: 'Say it from memory, then once more', ic: 'speaking' },
  { n: 's', type: 'story', t: 'Story', job: 'Read a story on your own', ic: 'story' },
  { n: 'v', type: 'cards', t: 'Recall check', job: 'Hand the chapter to your long-term memory', ic: 'cards', review: true }
];
// A side branch from the third unit on: how characters are built. The road doesn't wait for it.
export const CHARS = { n: 'c', type: 'characters', t: 'Characters', job: 'See how the characters are built', ic: 'characters' };
// steps that can't be done with the sound off
export const EAR = new Set(['listen', 'hear']);
// how hard a step is: 1 choose, 2 build, 3 type, write or say. Only 2 and 3 show the word was produced, not picked.
// The Writing stop: how much handwriting. Change the numbers here and the stop follows (tests read them too).
// chars: how many characters are learned by hand; stages: what is done with each, in order (watch the strokes, trace over
// the outline, write while the outline fades, write from memory); words: how many whole words are then written into a sentence.
export const WRITING = { chars: 3, stages: ['watch', 'trace', 'fade', 'memory'], words: 2 };
export const TIER = { pairs: 1, gist: 1, picword: 1, meaning: 1, listen: 1, cloze: 1, hear: 1, reply: 1, say: 1, note: 1, caption: 1, payoff: 1, order: 2, chat: 2, type: 3, spell: 3, write: 3, speak: 3 };
// Steps that only show something: nothing is asked. guess asks, but before the word is taught, so it never counts.
export const SHOWN = new Set(['lead', 'hook', 'word', 'grammar', 'talk', 'dialogue', 'story', 'char', 'guess']);
const text = s => s.t.join('');
// steps that are about one word (the others are about a chat, a picture or a text, and only carry the word they exercise)
export const WORDY = new Set(['meaning', 'listen', 'cloze', 'type', 'spell', 'write', 'order', 'picword']);
// What a step asks, as "form:item" (several for matching pairs). No such pair may come twice in a chapter outside its review stops.
export function asks(s, unit, byKey) {
  const w = byKey[s.k], t = s.type;
  if (SHOWN.has(t) || s.due) return [];
  if (t === 'pairs') return s.ks.map(k => (s.see ? 'match-read:' : 'match-ear:') + k);
  if (t === 'cloze' || t === 'type' || t === 'speak') return [t + ':' + text(s.s || w.s)];
  if (t === 'order') return ['order:' + text(s.s)];
  if (t === 'gist') return [`gist-${s.dir}:` + text(byKey[s.of].s)];
  if (t === 'picword') return ['picword:' + s.k];
  if (t === 'chat') return ['order:' + text(unit.chats[s.n].b)];
  if (t === 'write') return ['write:' + (s.all ? s.k : s.c) + (s.stage ? ':' + s.stage : '')];
  if (t === 'caption') return [`caption:${s.set}.${s.n}`];
  if (t === 'question') return [`question:${s.from}.${s.d ?? ''}.${s.n}`];
  return [t + ':' + (['meaning', 'listen', 'spell'].includes(t) ? s.k : s.n)];
}

// The picture a word is met with: the chapter photograph whose caption has the word in it
export const picOf = (unit, w) => { for (let a = 0; a < unit.pics.length; a++) { const i = unit.pics[a].findIndex(x => x.s.t.includes(w.w)); if (i >= 0) return [a, i]; } return null; };
// The whole sentences a step puts in front of the learner, to read or to hear, by the time it is answered.
// A sentence is only asked for as a build once it has been in one of these (tests/_content.js).
export const reads = (s, unit, byKey) => sents(s, unit, byKey, true).map(text);
// Every sentence a step shows or asks about. whole: only those it gives to read or hear in full by the time it is answered.
export function sents(s, unit, byKey, whole = false) {
  const w = byKey[s.k], t = s.type, c = unit.chats[s.n];
  return t === 'word' ? [(p => p ? unit.pics[p[0]][p[1]].s : w.s)(picOf(unit, w))]
    : t === 'cloze' || t === 'type' || t === 'speak' ? [s.s || w.s]
    : t === 'payoff' ? [unit.open[s.n].s]
    : t === 'gist' ? s.opts.map(k => byKey[k].s)
    : t === 'grammar' ? unit.lessons[s.n].grammar.ex
    : t === 'talk' ? unit.talks[s.n].ex.map(x => x.s)
    : t === 'dialogue' ? unit.dialogues[s.n].l.map(l => l.s)
    : t === 'story' ? unit.story.p
    : t === 'reply' ? [c.a, c.b, ...(whole ? [] : c.x)]
    : t === 'hear' ? [c.a, c.b]
    : t === 'chat' ? (whole ? [c.b] : [c.a, c.b])
    : t === 'caption' ? unit.pics[s.set].map(x => x.s)
    : t === 'order' ? [s.s]
    : whole ? []
    : t === 'say' ? [unit.says[s.n].t, ...unit.says[s.n].o]
    : t === 'note' ? [unit.notes[s.n].s, unit.notes[s.n].q]
    : t === 'picword' ? [unit.pics[s.pic[0]][s.pic[1]].s]
    : ['meaning', 'listen', 'spell', 'write'].includes(t) && w && !(s.stage && s.stage !== 'word') ? [w.s] : [];
}
// How many of the course's words have been taught when a stop opens (a New words stop teaches its own as it goes)
export function taughtBefore(node, unit, byKey) {
  const { at } = course(byKey), kind = node[0], n = +node.slice(1) || 0, upto = kind === 'l' ? n - 1 : kind === 'p' ? n : kind === 'r' || kind === 't' ? n * 2 : 4;
  return (at[unit.id]?.[0] ?? 0) + unit.lessons.slice(0, upto).reduce((a, l) => a + l.words.length, 0);
}
// The words in a step's sentences that the learner has not been taught: a course word that comes later (or, in its own
// lesson, has not been shown yet), or a word above HSK 4 (hard). The player underlines these and gives their meaning.
// A course word of one character is left out: in a sentence it is usually the everyday sense (白 white, 结 in 结了婚),
// and the course's own meaning for it would be the wrong one.
export function strangers(s, unit, byKey, { limit, hard = new Set(), old = new Set(), met = new Set(), one = false }) {
  const { byWord, idx } = course(byKey), out = new Set();
  for (const x of sents(s, unit, byKey)) for (const t of x.t) { const v = byWord[t]; if (v ? idx[v.k] >= limit && !met.has(v.k) && (one || !old.has(t) && t.length > 1) : hard.has(t)) out.add(t); }   // one: the caller knows each word's sense in its sentence and sorts these out itself
  return [...out];
}

/* ---------- telling answers apart ---------- */
const twins = {};   // word pairs already compared: the same few thousand come up at every stop
const SMALL = new Set('to a an the of be in on at for and or with by as one sth sb so not is it up out from into that this very also usage sb sth somebody something'.split(' '));
const bitsOf = {}, bits = g => bitsOf[g] ||= new Set(g.toLowerCase().replace(/\(.*?\)/g, '').split(/[^a-z']+/).filter(x => x.length > 1 && !SMALL.has(x)));
const shared = (a, b) => { let n = 0; for (const t of bits(a)) if (bits(b).has(t)) n++; return n; };
// Two glosses a learner could fairly take for each other: more than half of the shorter one's words are in the other
export const alike = (a, b) => a === b || shared(a, b) > Math.min(bits(a).size, bits(b).size) / 2;
// Stricter, for choosing a meaning from a list: no wrong choice shares a word with the right one
export const close = (a, b) => a === b || shared(a, b) > 0;
// pinyin without tones: two words that differ only in tone aren't offered against each other by ear
const flatOf = {};
export const flat = p => flatOf[p] ??= p.normalize('NFD').replace(/[\u0300-\u036f\s’'·-]/g, '').toLowerCase();
const sortOf = {}, sort = w => sortOf[w.pos] ??= w.pos.replace(/[（）()]/g, '').split('、')[0];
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
    const words = Object.values(byKey), at = {}, byWord = {}, seen = {}, twins = new Set(), said = {}, born = {}, idx = {}, uses = {};
    words.forEach((w, i) => { idx[w.k] = i; for (const c of w.w) { born[c] ??= i; uses[c] = (uses[c] || 0) + 1; } (at[w.u] ||= [i, i])[1] = i + 1; byWord[w.w] ||= w; (said[w.w] ||= new Set()).add(flat(w.p)); if (seen[w.g]) twins.add(w.g); seen[w.g] = 1; });
    memo.set(byKey, c = { words, at, byWord, twins, said, born, idx, uses });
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

// Spread the items of b evenly through a, keeping both in order
const weave = (a, b) => { const out = [...a], gap = (a.length + 1) / (b.length + 1); b.forEach((x, i) => out.splice(Math.round(gap * (i + 1)) + i, 0, x)); return out; };

// settle() may find no place for a step when one kind dominates: then the order as given stands
const arrange = (q, prev) => { const out = settle(q, prev), all = q.filter(Boolean); return out.length === all.length ? out : all; };

// ctx: { pool: theme words, audio, strokes: Set of characters with stroke data, rnd,
//        more: { key: a second sentence for the word }, due: keys of older words the memory schedule wants back,
//        known: key => the word has been recalled on two separate days }
export function stepsFor(node, unit, byKey, ctx = {}) {
  // the same word never comes twice running, unless it has just been shown or is being said again
  // ctx.owed: words of this chapter that moved into a New words stop the learner had already finished, so they were
  // never shown. The next stop opened shows them first (a New word card marked late, then its meaning), before its own steps.
  ctx = { ...ctx };
  const q0 = plan(node, unit, byKey, ctx), own = new Set(q0.filter(s => s.type === 'word').map(s => s.k));
  const late = node === 'c' || node === 'v' || node === 'z' ? [] : [...new Set(ctx.owed || [])].filter(k => byKey[k]?.u === unit.id && !own.has(k)).flatMap(k => [{ type: 'word', k, late: 1 }, { ...ctx.mk(byKey[k]), late: 1 }]);
  const q = late.length ? [...q0.filter(s => s.type === 'lead'), ...late, ...q0.filter(s => s.type !== 'lead')] : q0, twice = (a, b) => a && b && a.k != null && a.k === b.k && WORDY.has(a.type) && WORDY.has(b.type) && !a.stage && !b.stage;   // (stages of writing one character belong together)
  const lo = q.findLastIndex(s => s.type === 'word') + 2;   // a lesson's run of meeting words stays as it is
  const bad = i => twice(q[i - 1], q[i]) || twice(q[i], q[i + 1]), end = q.length - 1, last = q[end]?.type;
  for (let i = Math.max(1, lo); i <= end; i++) if (twice(q[i - 1], q[i])) {
    // trade places with a step that is asked (not shown), where both then sit well
    for (let j = lo; j <= end; j++) {
      if (j === i || SHOWN.has(q[j].type) || SHOWN.has(q[j - 1]?.type)) continue;
      [q[i], q[j]] = [q[j], q[i]];
      if (!bad(i) && !bad(j) && q[end].type === last) break;
      [q[i], q[j]] = [q[j], q[i]];
    }
  }
  // an older word is read in its new sentence before it is built into it
  q.forEach((s, i) => { if (s.due && s.type === 'order') { const j = q.findIndex((x, j) => j > i && x.due && x.type === 'cloze' && x.k === s.k); if (j > 0) [q[i], q[j]] = [q[j], q[i]]; } });
  return q;
}
function plan(node, unit, byKey, ctx) {
  const rnd = ctx.rnd || Math.random, ear = ctx.audio !== false, ink = ctx.strokes || new Set(), mix = a => shuffle(a, rnd);
  const { words, at, byWord, twins, said, born, idx } = course(byKey), get = ks => ks.map(k => byKey[k]), kind = node[0], n = +node.slice(1) || 0;
  const les = unit.lessons, groups = les.map(l => get(l.words)), all = groups.flat(), alt = w => ctx.more?.[w.k], isKnown = ctx.known || (() => false);
  // what has been taught when this stop opens, and what came before the chapter
  const upto = kind === 'l' || kind === 'p' ? n : kind === 'r' || kind === 't' ? n * 2 : 4, mine = groups.slice(0, upto).flat(), known = new Set(mine.map(w => w.k));
  const before = words.slice(0, at[unit.id]?.[0] ?? 0);
  let cand = [...mine, ...before.slice(-200), ...(kind === 'z' ? ctx.pool || [] : [])], unseen = [];   // unseen: this lesson's words that haven't been shown yet
  // at the very start of the course too few words have been taught to choose among: then the chapter's own words fill in
  const thin = cand.length < 40, wide = thin ? [...new Set([...cand, ...all, ...(ctx.pool || [])])] : cand; if (thin) cand = [...new Set([...cand, ...all])];   // wide: for meanings in English, where an untaught word does no harm
  // Near-twins (a shared character in the same part of speech, or meanings that overlap) are never each other's wrong
  // answer until both have been recalled on two separate days.
  const twin = (a, b) => a !== b && ((twins[a.k] ||= {})[b.k] ??= alike(a.g, b.g) || (sort(a) === sort(b) && [...a.w].some(c => b.w.includes(c))));
  const early = (w, v) => !!v && twin(w, v) && !(isKnown(w.k) && isKnown(v.k));
  // a wrong choice the learner can't know (a word taught later, or one above the level) teaches nothing and can't be explained
  const hard = ctx.hard || new Set(), far = t => { const v = byWord[t]; return v ? !known.has(v.k) && idx[v.k] >= (at[unit.id]?.[0] ?? 0) && !(thin && v.u === unit.id) && kind !== 'z' || unseen.includes(v) : hard.has(t); };
  const safeX = w => w.x.filter(x => !early(w, byWord[x]) && !far(x));
  // Older words to bring back: the ones the schedule says are due. Without a schedule (tests, a first run), recent chapters.
  const dues = ctx.due ? ctx.due.map(k => byKey[k]).filter(w => w && w.u !== unit.id) : weave(mix(before.slice(-18)), mix(before.slice(-120, -18)).slice(0, 4));

  /* ----- one step of each kind ----- */
  const glosses = (w, tight) => take(wide.filter(v => v.w !== w.w && !close(v.g, w.g) && !unseen.includes(v) && !early(w, v)), 3,
    v => (sort(v) === sort(w) ? 0 : tight ? 1 : 3) + Math.abs(v.g.length - w.g.length) / (w.g.length + 8) * (tight ? 14 : 4) + (v.u === w.u ? 0 : .8) + rnd() * 1.5,
    (v, got) => got.every(x => !alike(x.g, v.g))).map(v => v.g);
  const meaning = w => { let o = glosses(w); if (tells(w.g, o)) o = glosses(w, true); return { type: 'meaning', k: w.k, opts: mix([w.g, ...o]) }; };
  ctx.mk = meaning;
  const len = w => [...w.w].length;
  const listen = w => {
    const c = cand.filter(v => v.w !== w.w && !said[v.w].has(flat(w.p)) && len(v) === len(w) && !unseen.includes(v) && !early(w, v));
    if (!ear || c.length < 3) return meaning(w);
    const o = take(c, 3, v => ([...v.w].some(x => w.w.includes(x)) ? -1.5 : 0) + (v.u === w.u ? 0 : .8) + rnd() * 1.5, (v, got) => got.every(x => x.w !== v.w && flat(x.p) !== flat(v.p)));
    return o.length < 3 ? meaning(w) : { type: 'listen', k: w.k, opts: mix([w.w, ...o.map(v => v.w)]) };
  };
  // s: the sentence, when it is not the word's own. A wrong choice that is a twin gives way to a word of another kind.
  const other = (w, s) => s && s !== w.s ? { s } : {};
  const cloze = (w, s = w.s) => {
    const x = safeX(w).filter(t => !s.t.includes(t));
    const fill = x.length > 1 ? [] : take(cand.filter(v => v !== w && sort(v) !== sort(w) && !s.t.includes(v.w) && !x.includes(v.w) && !unseen.includes(v) && !early(w, v) && !early(w, byWord[v.w])), 2 - x.length, v => Math.abs(len(v) - len(w)) + rnd()).map(v => v.w);
    return { type: 'cloze', k: w.k, opts: mix([w.w, ...x, ...fill].slice(0, 3)), ...other(w, s) };
  };
  // Read a whole sentence closely. The other choices are the lesson's own sentences, those sharing the most words with it,
  // so it has to be read to the end. dir en: Chinese, choose the English; zh: English, choose the Chinese.
  const gist = (w, dir, ws) => {
    if (ws.length < 3) return null;
    const mineT = new Set(w.s.t.filter(t => !isPunct(t)));
    const o = take(ws.filter(v => v !== w), 3, v => -v.s.t.filter(t => mineT.has(t)).length + rnd() * .5, (v, got) => [w, ...got].every(x => text(x.s) !== text(v.s) && x.s.e !== v.s.e));
    return o.length < 2 ? null : { type: 'gist', of: w.k, dir, opts: mix([w.k, ...o.map(v => v.k)]) };
  };
  // The photograph the word was met with, now alone: which word is it? No English anywhere.
  const picword = (w, ws) => {
    const at = picOf(unit, w); if (!at) return null;
    // a wrong choice is never part of a word of the caption or the other way round (抱 / 拥抱), nor a word the picture
    // lists as also fitting it (pics[a][i].no)
    const pc = unit.pics[at[0]][at[1]], cap = pc.s.t, o = take([...ws, ...mine].filter(v => v !== w && !cap.some(t => t.includes(v.w) || v.w.includes(t)) && !(pc.no || []).includes(v.w) && !early(w, v) && !alike(v.g, w.g)), 3, v => (ws.includes(v) ? 0 : 2) + Math.abs(len(v) - len(w)) + rnd(), (v, got) => got.every(x => x.w !== v.w));
    return o.length < 2 ? null : { type: 'picword', k: w.k, pic: at, opts: mix([w.w, ...o.map(v => v.w)]) };
  };
  // Put the words in order. A few tiles don't belong: never one that could stand in for a word of the sentence.
  const ADDS = new Set(['很', '也', '都', '又', '就', '还', '才', '再', '最', '太', '真', '更', '不', '没', '非常', '已经', '一直', '常常', '经常']);
  const order = (s, k, m, x = [], more = {}) => {
    const need = s.t.filter(t => !isPunct(t)), near = need.map(t => byWord[t]).filter(Boolean);
    if (need.length < 3 || need.length > 22) return null;
    // A spare tile must never make a second right answer: not a word of the same kind as one in the sentence (老婆 beside 老板,
    // 骂 beside 怪), and not a small word that can simply be added (很, 也, 都). With no safe spare there is none.
    const kinds = new Set(near.map(sort)), fits = v => kinds.has(sort(v)) || ADDS.has(v.w);
    const spare = mix(cand).filter(v => !fits(v) && !need.some(n => n.includes(v.w) || v.w.includes(n)) && !near.some(o => alike(o.g, v.g) || early(o, v))).slice(0, 8).map(v => v.w);
    // a word that means the same as one in the sentence is never a spare tile: it would be a second right answer
    const inside = t => need.some(n => n !== t && (n.includes(t) || t.includes(n)));   // 抱 / 拥抱: either would be right
    x = x.filter(t => { const v = byWord[t]; return !inside(t) && !ADDS.has(t) && (!v || (!fits(v) && !near.some(o => o !== v && alike(o.g, v.g)))); });
    return { type: 'order', s, k, tiles: mix([...need, ...[...new Set([...x, ...spare])].filter(t => !need.includes(t)).slice(0, Math.max(0, Math.min(m, 24 - need.length)))]), ...more };
  };
  const build = (w, m, s = w.s) => order(s, w.k, m, mix(safeX(w)).slice(0, m > 2 ? 2 : 1)) || (s !== w.s ? build(w, m) : null);
  // A keypad holding the word's characters among those of the words it gets confused with
  const keys = (w, size = 8) => {
    const out = [...w.w];
    for (const c of [...safeX(w), ...mix(all.filter(v => !alike(v.g, w.g) && !early(w, v))).map(v => v.w), ...mix(cand).filter(v => !early(w, v)).map(v => v.w)].join('')) { if (out.length >= size) break; if (!out.includes(c)) out.push(c); }
    return mix(out);
  };
  const type = (w, s = w.s) => ({ type: 'type', k: w.k, keys: keys(w), ...other(w, s) });
  const spell = w => twins.has(w.g) ? null : { type: 'spell', k: w.k, keys: keys(w) };
  // Handwriting is for characters that are new with this word, and not the ones the Characters branch teaches
  const mineToWrite = w => [...w.w].filter(c => ink.has(c) && born[c] === idx[w.k] && !unit.chars.some(x => x.c === c));
  const write = (w, c = mineToWrite(w)[0]) => c ? { type: 'write', k: w.k, c } : null;
  // distinct glosses, characters and sounds, and no twins, or the pairs would be ambiguous. see: read the word, don't hear it
  const pairs = (ws, size, see) => {
    const ok = []; for (const w of ws) if (w && ok.length < size && !ok.some(v => alike(v.g, w.g) || v.w === w.w || flat(v.p) === flat(w.p) || early(v, w))) ok.push(w);
    return ok.length > 2 ? { type: 'pairs', ks: mix(ok).map(w => w.k), right: mix(ok.map(w => w.k)), ...(see ? { see: 1 } : {}) } : null;
  };
  // Matching is one exercise of several sets on one page: the same words come back with another side showing.
  // mode: sm = hear it, pick the meaning; wm = read the word, pick the meaning; sw = hear it, pick the written word.
  const sets = (p, ...modes) => p && modes.length ? { ...p, more: modes.map(mode => ({ mode, ks: mix(p.ks), right: mix(p.ks) })) } : p;
  // chats, situations and notes of one half of the chapter that only need words taught so far
  const ready = (f, half) => unit[f].map((x, i) => ({ x, i })).filter(({ x }) => x.h === half && x.w.every(k => known.has(k))).map(({ i }) => i);
  const about = x => x.w.length ? { k: x.w[0] } : {};
  const three = (t, f, i) => i == null ? null : { type: t, n: i, ...about(unit[f][i]), opts: mix([0, 1, 2]) };
  const chat = i => i == null ? null : { type: 'chat', n: i, ...about(unit.chats[i]), tiles: mix(unit.chats[i].b.t.filter(t => !isPunct(t))) };
  const reply = i => three('reply', 'chats', i), hear = i => three('hear', 'chats', i);
  const say = i => i == null ? null : { type: 'say', n: i, ...about(unit.says[i]), opts: mix([0, 1]) };
  const note = i => i == null ? null : { type: 'note', n: i, ...about(unit.notes[i]) };
  const ask = (from, i, d) => ({ type: 'question', from, n: i, ...(d == null ? {} : { d }) });
  // a review place: an older word, in the form that suits the stop
  const DUE = { meaning, listen, cloze: w => cloze(w, alt(w)), order: w => build(w, 2, alt(w)) || meaning(w), type: w => type(w, alt(w)), spell: w => spell(w) || type(w) };
  // An older word is built into the new sentence its gap-fill has just shown (the same word takes both places); with no
  // gap-fill before it, into its own sentence, which was read when the word was met.
  const due = (...forms) => { let i = 0, read = null; return forms.map(f => {
    if (f === 'order' && read) { const w = read; read = null; return { ...(order(alt(w) || w.s, w.k, 2, mix(safeX(w)).slice(0, 1)) || meaning(w)), due: 1 }; }
    const w = dues[i++]; if (!w) return null; read = f === 'cloze' ? w : null;
    return { ...(f === 'order' ? build(w, 2) || meaning(w) : DUE[f](w)), due: 1 };
  }).filter(Boolean); };
  // each lesson builds one sentence, the shortest (not the last word's: that one has only just been met); the rest are built at the Sentences stop
  // (not the word the lesson sets to be written by hand either: lessons[i].hand)
  const easy = ws => ws.slice(0, -1).filter(w => size(w.s) > 2 && w.k !== les[groups.indexOf(ws)]?.hand).sort((a, b) => size(a.s) - size(b.s) || idx[a.k] - idx[b.k])[0];
  // each lesson writes one new character by hand, in a word other than the one it builds a sentence with
  const written = ws => ws.find(w => w !== easy(ws) && mineToWrite(w).length);
  // a sentence another stop already builds must not be built here too
  const own = new Set([...all.map(w => text(w.s)), ...unit.chats.map(c => text(c.b)), ...unit.pics.flat().map(p => text(p.s))]);
  const spareLine = (ss, used = []) => mix(ss.filter(s => size(s) > 3 && size(s) < 15 && !own.has(text(s)) && !used.includes(text(s))));
  // Typing at the Writing stop: from the meaning, or into the word's second sentence. A word with neither (its meaning is
  // shared, its second sentence missing or shared) types into its own sentence there, so no earlier stop may use that.
  const altOk = w => { const s = alt(w); return !!s && s.t[s.i] === w.w && !own.has(text(s)) && all.find(v => alt(v) && text(alt(v)) === text(s)) === w; };
  const keeps = w => twins.has(w.g) && !altOk(w);
  const wordIn = s => { const t = s.t.find(t => byWord[t]?.u === unit.id); return t ? byWord[t].k : null; };

  // The chats the Sentences stop builds: those heard at Listening, and two more whose reply is chosen first
  const talked = () => { const all = ready('chats', 0), first = new Set(groups[0].map(w => w.k)), heard = ear ? all.filter(i => unit.chats[i].w.every(k => first.has(k))).slice(0, 2) : []; return { heard, cs: all.filter(i => heard.includes(i) || all.filter(j => !heard.includes(j)).indexOf(i) < 2) }; };

  if (kind === 'l') {
    // Meet a word and recognise it at once, meet the next, then come back to the one before in a sentence.
    const ws = groups[n - 1], m = ws.length, hk = unit.open?.[n - 1], q = [...(n === 1 ? [{ type: 'lead' }] : []), ...(hk ? [{ type: 'hook', n: n - 1 }] : [])], g = les[n - 1].grammar, d2 = n > 1 ? due('meaning', 'cloze') : [];
    // Two of the words are read in whole sentences in place of a gap-fill: the one whose sentence is built at the end
    // (Chinese to English), and one more (English to Chinese). One word with a photograph comes back as the photograph alone.
    // Its choices are sentences of words already shown, so the first of these comes after the third word.
    // lessons[i].hand (optional): the word this stop ends on, written whole by hand from memory
    const hw = byKey[les[n - 1].hand], hc = hw && [...hw.w].find(c => ink.has(c)), hand = hc ? { type: 'write', k: hw.k, c: hc, all: 1, stage: 'word' } : null;
    const e = easy(ws), wr = hand ? hw : written(ws), gx = g && spareLine(g.ex)[0], z = ws.slice(1, -1).find(w => w !== e);
    const pw = ws.slice(0, -1).filter(w => w !== e && w !== z && w !== wr).map(w => picword(w, ws)).find(Boolean);
    ws.forEach((w, i) => {
      unseen = ws.slice(i + 1);
      q.push({ type: 'word', k: w.k }, meaning(w));
      const b = ws[i - 1], met = ws.slice(0, i + 1); if (b) q.push(b === e && gist(b, 'en', met) || b === z && gist(b, 'zh', met) || cloze(b));
    });
    unseen = [];
    const eRead = e && !q.some(s => s.type === 'gist' && s.of === e.k) && gist(e, 'en', ws);
    // the pattern is built with its model in view and no spare tiles: copying a shape comes before free building
    const tail = arrange([sets(pairs(ws, 5, true), ...(ear ? ['sm'] : [])), cloze(ws[m - 1]), d2[0], g && { type: 'grammar', n: n - 1 }, gx && order(gx, null, 0, [], { g: n - 1 }), !(hk && m > 5) && pw, d2[1], eRead, e && build(e, 2)], q.at(-1));
    // the line the stop opened with comes back last: now it can be read (unit.open, written with the chapter)
    return [...q, ...tail, hand || wr && write(wr), hk && { type: 'payoff', n: n - 1, opts: mix([0, 1, 2]) }].filter(Boolean);
  }
  // Typing is spread among the listening, never in a row: a word is typed once it has been picked out by ear at least two steps before
  const weaveTyped = (hears, types) => {
    const out = [], left = [...types], met = {};
    hears.forEach(h => { out.push(h); if (h.k) met[h.k] ??= out.length; const i = left.findIndex(t => met[t.k] && out.length - met[t.k] >= 2); if (i >= 0) out.push(left.splice(i, 1)[0]); });
    return [...out, ...left];
  };
  if (node === 'p1') {
    // Listening: the first group by ear alone. Hear and choose, hear a line and answer, then type what was heard.
    const A = groups[0], c = ready('chats', 0).slice(0, 2);
    return [sets(pairs(mix(A), 5), ...(ear ? ['sw'] : ['wm'])), ...weaveTyped(weave(mix(A).map(listen).filter(s => s.type === 'listen'), ear ? [...c.map(hear), ...due('listen', 'listen')] : []), mix(A).filter(w => !keeps(w)).map(w => type(w)))].filter(Boolean);
  }
  if (node === 'p2') {
    // Sentences: every word of the first two groups in a whole sentence, shortest first, and the chats built tile by tile.
    const done = [easy(groups[0]), easy(groups[1])], ws = mine.filter(w => !done.includes(w)).sort((a, b) => size(a.s) - size(b.s));
    // a chat is built only once it has been heard (at Listening) or its reply has been chosen here
    const { cs, heard } = talked(), q = weave(ws.map(w => build(w, 3)).filter(Boolean), cs.flatMap(i => heard.includes(i) ? [chat(i)] : [reply(i), chat(i)]));
    const far = q.flatMap((s, j) => s.type === 'chat' && q[j - 1]?.type === 'reply' && q[j - 1].n === s.n && q[j + 1] ? [q[j + 1], s] : [s]);   // a step between choosing a reply and building it
    return weave([...new Set(far)], due('cloze', 'order'));
  }
  // The characters the Writing stop takes by hand, most useful first: the ones the chapter breaks into parts, then new
  // characters before long-known ones (人, 外: not worth four turns on the pad), then the ones in the most course words.
  const byHand = () => {
    const use = c => course(byKey).uses[c] || 0, seen = new Set(), pick = [], easyc = ctx.easy || '';
    for (const w of groups.slice(0, 3).flat()) for (const c of w.w) if (ink.has(c) && !seen.has(c)) { seen.add(c); pick.push({ c, w, part: unit.chars.some(x => x.c === c) }); }
    return pick.sort((a, b) => b.part - a.part || easyc.includes(a.c) - easyc.includes(b.c) || use(b.c) - use(a.c)).slice(0, WRITING.chars);
  };
  if (node === 'p3') {
    // Writing: every word of the first three groups typed once, from its meaning or into a new sentence; new characters by hand.
    // Writing: by hand on the pad. The most useful characters of the words so far: first the ones the chapter breaks into
    // parts, then new characters before long-known ones, then the ones that turn up in the most words of the course. Each goes through every stage in turn, then
    // the words they belong to are written whole, from memory, into a sentence. Typing is practised at the pit stops.
    const cs = byHand(), ws3 = [...new Set(cs.map(x => x.w))].filter(w => !les.some(l => l.hand === w.k)).slice(0, WRITING.words);   // (a word its lesson already had written whole is not written whole again)
    // where the stroke data covers fewer than two characters, the words are typed instead (the step says so: Type the word)
    const typed = cs.length < 2 ? mix(mine).slice(0, 8).map(w => spell(w) || type(w)) : [];
    return [...typed, ...cs.flatMap(x => WRITING.stages.map(stage => ({ type: 'write', k: x.w.k, c: x.c, stage }))), ...ws3.map(w => ({ type: 'write', k: w.k, c: [...w.w].find(c => ink.has(c)), all: 1, stage: 'word' }))];
  }
  if (node === 'p4') {
    // Replies: choose what to say back, then build it. The chats of the second half, first by choice, then tile by tile.
    const c = ready('chats', 1), s = ready('says', 1), d = due('cloze', 'meaning');
    // the words of the third group that the Writing stop did not take by hand come back here once, typed into their sentence:
    // with their lesson and the pit stop that makes three sure recalls in the chapter
    const hand = new Set(byHand().map(x => x.w)), g3 = groups[2].filter(w => !hand.has(w)).map(w => type(w)).filter(Boolean);   // typed: a form no other stop asks of them
    return weave([reply(c[0]), hear(c[2]), reply(c[1]), say(s[0]), hear(c[3]), d[0], say(s[1]), reply(c[2]), chat(c[0]), reply(c[3]), chat(c[1]), d[1], chat(c[2]), say(s[2]), chat(c[3])].filter(Boolean), g3);
  }
  if (kind === 'r') {
    // Pit stop: everything mixed. Only exercises an earlier stop has done, or ones no later stop will do.
    const [a, b] = [groups[n * 2 - 2], groups[n * 2 - 1]].map(mix), c = ready('chats', n - 1), q = [];
    if (n === 1) {
      // the second group has not been heard or typed yet; the first group comes back in the forms it knows
      b.forEach((w, i) => q.push(i % 2 && !keeps(w) ? type(w) : listen(w)));
      a.forEach((w, i) => q.push([cloze, w => build(w, 3), meaning][i % 3](w)));
      q.push(hear(c[2] ?? c[0]), reply(c[0]), reply(c[1]), chat(talked().cs.at(-1)));
    } else {
      // the last group is typed for the first time here; the third is built into its sentences
      b.forEach((w, i) => q.push((i % 2 ? null : spell(w)) || type(w)));
      a.forEach(w => q.push(build(w, 3) || cloze(w)));
      [a[0], b[0], a[1]].filter(Boolean).forEach(w => q.push(listen(w)));
      // a word of the second group that the Sentences stop could not build (its sentence was built in its lesson, or
      // is too short or long for tiles) is typed here: its third sure recall
      for (const w of groups[1]) if (w === easy(groups[1]) || size(w.s) < 3 || size(w.s) > 22) q.push(type(w));
      q.push(reply(c[0]), say(ready('says', 1)[0]), note(ready('notes', 0)[0]));
    }
    const wr = written(groups[n * 2 - 2]) || written(groups[n * 2 - 1]);
    const body = [...q, ...due('listen', 'cloze', 'order', 'type')].filter(Boolean).sort((x, y) => TIER[x.type] - TIER[y.type]);
    // Three short matching rounds spread through the stop: two by ear (an older word that is due leads each), then one by
    // eye. The round by eye sets near-twins against each other, but only pairs the learner has recalled on two separate days.
    const half = [...b, ...a], r1 = pairs([dues[3], ...half], 4), in1 = new Set(r1?.ks), r2 = pairs([dues[4], ...half.filter(w => !in1.has(w.k))], 5), in2 = new Set(r2?.ks);
    const olds = [...mine, ...before.slice(-200)], tw = [];
    for (const w of mix(mine)) { if (tw.length > 3) break; if (tw.includes(w) || !isKnown(w.k)) continue; const v = olds.find(v => v !== w && !tw.includes(v) && isKnown(v.k) && twin(w, v) && !alike(w.g, v.g) && v.w !== w.w && flat(v.p) !== flat(w.p)); if (v) tw.push(w, v); }
    const r3 = tw.length ? { ...pairs(tw, 4, true), tw: 1 } : pairs(mix(half).sort((x, y) => (in1.has(x.k) || in2.has(x.k)) - (in1.has(y.k) || in2.has(y.k))), 4, true);
    const rest = arrange(body), out = [r1, ...rest].filter(Boolean), hand = wr && write(wr);
    [r2, r3].forEach((r, i) => { if (r?.ks) out.splice(Math.min(out.length, 1 + Math.ceil(rest.length * (i + 1) / 3) + i), 0, r); });
    if (hand) out.splice(out.at(-1).k === hand.k ? -1 : out.length, 0, hand);
    return out;
  }
  if (kind === 'x') {
    // Pictures: meaning with no English. Pick the caption, then describe each picture yourself.
    const turn = unit.pics.map(set => mix(set.map((_, i) => i)));
    const pic = (a, j) => { const i = turn[a][j], p = unit.pics[a][i]; return order(p.s, wordIn(p.s), 2, [], { mode: 'pic', pic: [a, i], hint: p.hint }); };
    const caption = (a, j) => ({ type: 'caption', set: a, n: turn[a][j], opts: mix(unit.pics[a].map((_, i) => i)) });
    // a picture is described only after its caption has been among the choices of its set
    return [caption(0, 0), pic(0, 2), caption(1, 0), pic(1, 2), caption(0, 1), pic(1, 0), caption(1, 1), pic(0, 0), pic(1, 1), pic(0, 1)].filter(Boolean);
  }
  // Teacher talk: the note, a check, an example to build, then situations (first talk) or short readings (second)
  if (kind === 't') {
    const more = n === 1 ? weave(ready('says', 0).map(say), ready('notes', 0).map(note)) : ready('notes', 1).map(note), used = [];
    return (n === 1 ? [0] : [1, 2]).flatMap((i, j, a) => {
      const ex = spareLine(unit.talks[i].ex.filter(x => x.ok).map(x => x.s), used)[0]; if (ex) used.push(text(ex));
      return [{ type: 'talk', n: i }, ask('talk', i), ex && order(ex, null, 2), ...(a.length > 1 ? more.slice(j, j + 1) : more)].filter(Boolean);
    });
  }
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
  if (node === 'd') {
    // Dialogue: follow it, answer, rebuild one line, answer again. Two older words come back between the two conversations.
    const used = [], d2 = due('cloze', 'meaning');
    return unit.dialogues.flatMap((d, i) => {
      const ls = spareLine(d.l.map(l => l.s), used), l = ls.find(s => wordIn(s)) || ls[0]; if (l) used.push(text(l));
      // (a role-play, dialogues[i].me, has the learner pick and build its lines as it goes: no line is rebuilt afterwards)
      return [{ type: 'dialogue', n: i }, ask('dialogue', 0, i), l && !d.me && order(l, wordIn(l), 2), ...d.qs.slice(1).map((_, j) => ask('dialogue', j + 1, i)), ...(i ? [] : d2)].filter(Boolean);
    });
  }
  if (node === 's') {
    // Story: read it, answer, fill a new sentence with a word from the story, rebuild one line. Two older words in between.
    const inIt = new Set(unit.story.p.flatMap(p => p.t)), told = mix(all.filter(w => inIt.has(w.w) && alt(w))), p = spareLine(unit.story.p)[0], qs = unit.story.qs, d2 = due('meaning', 'cloze');
    const mid = [[told[0] && cloze(told[0], alt(told[0])), d2[0]], [p && order(p, wordIn(p), 2), d2[1]]];
    return [{ type: 'story' }, ...qs.flatMap((_, j) => [ask('story', j), ...(mid[j] || [])])].filter(Boolean);
  }
  // A lesson someone designed in Discover (js/made.js): the kinds of teaching they chose, in their order (ctx.flow)
  if (node === 'z') {
    const ws = groups[0], some = (f, n = ws.length) => mix(ws).slice(0, n).map(f).filter(Boolean), chunks = a => { const o = []; for (let i = 0; i < a.length; i += 5) o.push(a.slice(i, i + 5)); if (o.length > 1 && o.at(-1).length < 3) o.at(-2).push(...o.pop()); return o; };
    const BLOCK = {
      words: () => ws.flatMap((w, i) => { unseen = ws.slice(i + 1); const r = [{ type: 'word', k: w.k }, meaning(w), !ctx.flow.includes('fill') && ws[i - 1] && cloze(ws[i - 1])]; unseen = []; return r; }),
      pairs: () => { const r = chunks(mix(ws)).map(g => sets(pairs(g, 5, true), ...(ear ? ['sm'] : []))).filter(Boolean); return r.length ? r : some(meaning); },   // (words too alike to be told apart are asked one by one)
      listen: () => some(listen), fill: () => some(w => cloze(w)), read: () => some((w, i) => gist(w, i % 2 ? 'zh' : 'en', ws)),
      build: () => [...ws].sort((a, b) => size(a.s) - size(b.s)).map(w => build(w, 2)), type: () => some(w => type(w)), check: () => some(meaning),
      write: () => some(w => { const c = [...w.w].find(c => ink.has(c)); return c && { type: 'write', k: w.k, c }; }, 5),
      speak: () => [...ws].filter(w => w.s.t.length <= 18).sort((a, b) => size(a.s) - size(b.s)).slice(0, 5).map(w => ({ type: 'speak', k: w.k, pass: 1 })), pic: () => some(w => picword(w, ws))
    };
    return (ctx.flow || []).flatMap(b => BLOCK[b]?.() || []).filter(Boolean);
  }
  // Speaking: see the meaning, say it from memory, then hear the model. Short sentences first; then all of them once more.
  if (node === 'k') {
    const ws = mix(all.filter(w => w.s.t.length <= 16)).slice(0, 6).sort((a, b) => size(a.s) - size(b.s));
    return [...ws.map(w => ({ type: 'speak', k: w.k, pass: 1 })), ...mix(ws).map(w => ({ type: 'speak', k: w.k, pass: 2 }))];
  }
  return [];
}
