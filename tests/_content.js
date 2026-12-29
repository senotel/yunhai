import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spot, press } from '../js/learn-diff.js';
import { stepsFor, again, alike, close, flat, tells, isPunct, asks, reads, sents, strangers, taughtBefore, picOf, NODES, WRITING, CHARS, EAR, TIER, SHOWN, WORDY } from '../js/exercises.js';
// The whole content suite. It is run in four parts by the *.test.js files beside it so that they run side by side:
// 0, 1, 2 = the stop-by-stop check of every third chapter (the slow one); 'rest' = every other test. Together: every check, once.
export default function suite(PART) {
const heavy = (name, fn) => { if (PART !== 'rest') test(name, fn); }, light = (name, fn) => { if (PART === 'rest') test(name, fn); };
const at = p => new URL('../' + p, import.meta.url), read = f => JSON.parse(fs.readFileSync(at('data/' + f)));
const words = read('words.json'), byKey = Object.fromEntries(words.map(w => [w.k, w])), byWord = {}, outline = read('outline.json');
words.forEach(w => { byWord[w.w] ||= w; });
const themes = Array.from({ length: 16 }, (_, i) => read(`theme${i + 1}.json`).units), units = themes.flat();
const ink = Array.from({ length: 16 }, (_, i) => new Set(Object.keys(read(`strokes${i + 1}.json`))));
const mores = Array.from({ length: 16 }, (_, i) => read(`more${i + 1}.json`)), trees = Object.assign({}, ...mores.map(m => m.c));
const okSentence = s => { assert.equal(s.t.length, s.p.length); s.t.forEach((t, i) => { if (/\p{Script=Han}/u.test(t)) assert.ok(s.p[i], `${t} has no pinyin`); }); assert.ok(s.e); };
// a fixed random source, so a failure can be run again
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const plain = s => s.t.join(''), need = s => s.t.filter(t => !isPunct(t)), sorted = a => [...a].sort(), uniq = (a, where) => assert.equal(new Set(a).size, a.length, where + ' repeats a choice');
const perm = (a, n, where) => assert.deepEqual(sorted(a), Array.from({ length: n }, (_, i) => i), where);
const holds = (tiles, want, where) => { const have = [...tiles]; for (const t of want) { const j = have.indexOf(t); assert.ok(j >= 0, `${where}: no tile for ${t}`); have.splice(j, 1); } return have; };
const stopsOf = u => [...NODES.filter(n => n.type !== 'cards').map(n => n.n), ...(u.chars.length ? [CHARS.n] : [])];
const RANGE = { l: [10, 29], p1: [8, 18], p2: [8, 20], p3: [8, 24], p4: [8, 21], r: [14, 27], x: [10, 10], d: [6, 10], s: [6, 10], k: [8, 14], c: [3, 21] };
const sort = w => w.pos.replace(/[（）()]/g, '').split('、')[0];
const twin = (a, b) => a !== b && (alike(a.g, b.g) || (sort(a) === sort(b) && [...a.w].some(c => b.w.includes(c))));
const EASYC = JSON.parse(fs.readFileSync(new URL('../data/above.json', import.meta.url))).easy;
const ctxOf = (i, rnd, more = {}) => { const th = Math.floor(i / 6); return { pool: words.filter(w => w.th === th + 1), strokes: ink[th], more: mores[th].s, easy: EASYC, rnd, ...more }; };

light('1,600 distinct words, each taught once, in 96 units', () => {
  assert.equal(words.length, 1600);
  assert.equal(units.length, 96);
  const taught = units.flatMap(u => u.lessons.flatMap(l => l.words));
  assert.deepEqual(taught, words.map(w => w.k), 'words.json is in teaching order');
  assert.equal(new Set(taught).size, 1600);
  for (const w of words) {
    assert.equal(w.s.t[w.s.i], w.w); assert.equal(w.x.length, w.xp.length); assert.ok(w.xp.every(Boolean));
    assert.equal(new Set([w.w, ...w.x]).size, 3, `${w.k}: three different choices`);
    assert.ok(!w.x.some(x => w.s.t.includes(x)), `${w.k}: a wrong choice is already in the sentence`);
  }
});
light('a unit is seventeen stops in the Main Course order', () => {
  assert.equal(NODES.map(n => n.n).join(' '), 'l1 p1 l2 p2 r1 t1 l3 p3 l4 p4 r2 t2 x1 d k s v');
  assert.equal(CHARS.n, 'c');
  for (const n of [...NODES, CHARS]) assert.ok(n.t && n.job && n.ic && n.t.split(' ').length <= 2, n.n);
  for (const u of units) { assert.equal(u.lessons.length, 4); assert.ok(u.lessons.every(l => l.words.length > 2 && l.words.length < 7), u.id); }
});

// One step, checked the way a learner meets it: it can be answered, in one way only, and nothing gives the answer away.
function checkStep(s, u, th, where, taught) {
  const w = byKey[s.k], gated = f => assert.ok(u[f][s.n].w.every(k => taught.has(k)), `${where} uses a word not taught yet`);
  assert.ok(s.type in TIER || SHOWN.has(s.type) || ['question', 'part', 'join', 'kin'].includes(s.type), `${where}: unknown step`);
  const sen = s.s || w?.s, wrongs = o => o.filter(t => t !== w?.w).map(t => byWord[t]).filter(v => v && w && twin(w, v));
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s, `${where} can't be saved`);
  if (['word', 'guess', 'meaning', 'listen', 'tones', 'cloze', 'type', 'spell', 'write', 'speak'].includes(s.type)) assert.ok(w, `${where}: no word`);
  if (['cloze', 'type'].includes(s.type)) { okSentence(sen); assert.equal(sen.t[sen.i], w.w, `${where}: the sentence has no place for ${w.w}`); }
  if (s.type === 'meaning' || s.type === 'guess') {
    assert.equal(s.opts.length, 4, where); uniq(s.opts, where); assert.ok(s.opts.includes(w.g), where);
    const wrong = s.opts.filter(o => o !== w.g);
    for (const o of wrong) assert.ok(!close(o, w.g), `${where}: “${o}” could also be right for ${w.w}`);
    assert.ok(!tells(w.g, wrong), `${where}: the length gives ${w.w} away: ${s.opts.join(' | ')}`);
  }
  if (s.type === 'listen') {
    assert.equal(s.opts.length, 4, where); uniq(s.opts, where); assert.ok(s.opts.includes(w.w), where);
    for (const o of s.opts) if (o !== w.w) assert.ok(!words.some(v => v.w === o && flat(v.p) === flat(w.p)), `${where}: ${o} sounds like ${w.w}`);
    assert.ok(s.opts.every(o => [...o].length === [...w.w].length), `${where}: the length gives ${w.w} away`);
    assert.equal(wrongs(s.opts).length, 0, `${where}: a twin of ${w.w} is a wrong answer`);
  }
  if (s.type === 'tones') {
    const bare = p => p.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '');
    assert.equal(s.opts.length, 3, where); uniq(s.opts, where); assert.ok(s.opts.includes(w.p.normalize('NFC')), where); assert.equal(new Set(s.opts.map(bare)).size, 1, `${where}: only the tones may differ`); assert.ok(!/[一不]/.test(w.w), where);
  }
  if (s.type === 'cloze') {
    assert.equal(s.opts.length, 3, where); uniq(s.opts, where); assert.ok(s.opts.includes(w.w), where);
    for (const o of s.opts) if (o !== w.w) { assert.ok(!sen.t.includes(o), `${where}: ${o} is already in the sentence`); assert.ok(byWord[o] || w.x.includes(o) || s.xp?.[o], `${where}: ${o} has no pinyin`); }
    assert.equal(wrongs(s.opts).length, 0, `${where}: a twin of ${w.w} is a wrong answer`);
  }
  if (s.type === 'pairs') {
    const ws = s.ks.map(k => byKey[k]);
    assert.ok(ws.length >= 3 && ws.length <= 5 && ws.every(Boolean), where); assert.deepEqual(sorted(s.right), sorted(s.ks), where);
    uniq(ws.map(v => v.w), where); uniq(ws.map(v => flat(v.p)), where + ' (sounds)');
    // further sets of the same exercise: the same words, another side showing; never by ear when sound is off
    for (const m of s.more || []) { assert.ok(['sm', 'wm', 'sw'].includes(m.mode), where); assert.deepEqual(sorted(m.ks), sorted(s.ks), where); assert.deepEqual(sorted(m.right), sorted(s.ks), where); }
    if (!s.tw) ws.forEach((a, i) => ws.slice(i + 1).forEach(b => assert.ok(!twin(a, b), `${where}: ${a.w} and ${b.w} are twins`)));
    ws.forEach((a, i) => ws.slice(i + 1).forEach(b => assert.ok(!alike(a.g, b.g), `${where}: ${a.w} and ${b.w} mean the same`)));
  }
  if (s.type === 'gist') {
    // read to the end: every choice is one of this lesson's own sentences, and no two say the same thing
    const of = byKey[s.of], os = s.opts.map(k => byKey[k]), les = u.lessons.find(l => l.words.includes(s.of));
    assert.ok(of && ['en', 'zh'].includes(s.dir) && s.opts.length >= 3 && s.opts.length <= 4 && s.opts.includes(s.of), where); uniq(s.opts, where);
    assert.ok(os.every(v => les.words.includes(v.k)), `${where}: a choice is not one of the lesson's sentences`);
    uniq(os.map(v => plain(v.s)), where); uniq(os.map(v => v.s.e), where); os.forEach(v => okSentence(v.s));
  }
  if (s.type === 'picword') {
    const at = picOf(u, w), cap = u.pics[s.pic[0]][s.pic[1]].s.t;
    assert.deepEqual(s.pic, at, where); assert.ok(cap.includes(w.w) && s.opts.length >= 3 && s.opts.length <= 4 && s.opts.includes(w.w), where); uniq(s.opts, where);
    for (const o of s.opts) if (o !== w.w) { assert.ok(!cap.includes(o), `${where}: ${o} is in the picture too`); assert.ok(byWord[o], where); assert.ok(!alike(byWord[o].g, w.g), `${where}: ${o} means the same`); }
    assert.equal(wrongs(s.opts).length, 0, `${where}: a twin of ${w.w} is a wrong answer`);
  }
  if (s.type === 'order') {
    okSentence(s.s);
    if (s.g != null) { const g = u.lessons[s.g].grammar; assert.ok(g.ex.includes(s.s) && g.ex.length > 1 && s.tiles.length === need(s.s).length, `${where}: the pattern is built from a model, with no spare tiles`); }
    const spare = holds(s.tiles, need(s.s), where), near = need(s.s).map(t => byWord[t]).filter(Boolean);
    assert.ok(need(s.s).length > 2 && s.tiles.length <= 24 && spare.length <= 4, `${where}: ${s.tiles.length} tiles`); uniq(spare, where);
    for (const t of spare) {
      assert.ok(!s.s.t.includes(t), `${where}: spare tile ${t} is in the sentence`);
      assert.ok(byWord[t] || w?.x.includes(t), `${where}: spare tile ${t} has no pinyin`);
      if (!w?.x.includes(t)) assert.ok(!near.some(v => alike(v.g, byWord[t].g)), `${where}: ${t} could stand in for a word of the sentence`);
    }
    if (s.mode === 'pic') assert.equal(u.pics[s.pic[0]][s.pic[1]].s, s.s, where);
  }
  if (s.type === 'chat') { if (!s.c) gated('chats'); assert.deepEqual(sorted(s.tiles), sorted(need((s.c || u.chats[s.n]).b)), where); assert.ok(s.tiles.length > 2, where); }
  if (s.type === 'reply') { gated('chats'); perm(s.opts, 3, where); const c = u.chats[s.n]; uniq([c.b, ...c.x].map(plain), where); }
  if (s.type === 'hear') { if (!s.c) gated('chats'); perm(s.opts, 3, where); const c = s.c || u.chats[s.n]; assert.ok(c.q, where); uniq(c.o, where); assert.equal(c.o.length, 3, where); }
  if (s.type === 'say') { gated('says'); perm(s.opts, 2, where); uniq(u.says[s.n].o.map(plain), where); }
  if (s.type === 'note') { gated('notes'); assert.equal(typeof u.notes[s.n].a, 'boolean', where); }
  if (s.type === 'type' || s.type === 'spell') {
    const others = holds(s.keys, [...w.w], where), twice = new Set(w.w).size < w.w.length ? 1 : 0;   // a word like 姥姥 needs one key twice, so one wrong key stands twice too and gives nothing away
    assert.equal(new Set(others).size, others.length - twice, where + ' repeats a choice');
    assert.ok(s.keys.length <= 8 && others.length >= 3 && !others.some(c => w.w.includes(c)), where);
    if (s.type === 'spell') assert.equal(words.filter(v => v.g === w.g).length, 1, `${where}: “${w.g}” has two answers`);
  }
  if (s.type === 'write') assert.ok(ink[th].has(s.c) && w.w.includes(s.c), where);
  if (s.type === 'speak') assert.ok([1, 2].includes(s.pass), where);
  if (s.type === 'caption') { perm(s.opts, u.pics[s.set].length, where); assert.ok(u.pics[s.set][s.n], where); uniq(u.pics[s.set].map(p => plain(p.s)), where); }
  if (s.type === 'question') { const x = s.from === 'talk' ? u.talks[s.n].q : s.from === 'story' ? u.story.qs[s.n] : u.dialogues[s.d].qs[s.n]; assert.ok(x.o[x.a], where); uniq(x.o, where); }
  if (s.type === 'grammar') assert.ok(u.lessons[s.n].grammar, where);
  if (s.type === 'talk') assert.ok(u.talks[s.n], where);
  if (s.type === 'dialogue') assert.ok(u.dialogues[s.n], where);
  if (['char', 'part', 'join', 'kin'].includes(s.type)) {
    const c = u.chars[s.n]; assert.ok(c, where);
    if (s.type === 'part') assert.deepEqual(sorted(s.opts), sorted([c.a, c.b]), where);
    if (s.type === 'join') { assert.equal(s.tiles.length, 4, where); uniq(s.tiles, where); assert.ok(s.tiles.includes(c.a) && s.tiles.includes(c.b), where); }
    if (s.type === 'kin') {
      assert.ok(s.opts.length >= 3 && s.opts.includes(s.a) && c.kin.some(x => x.c === s.a), where); uniq(s.opts, where);
      for (const o of s.opts) if (o !== s.a) assert.ok(o !== c.b && !(trees[o]?.b || []).some(x => x[0] === c.b), `${where}: ${o} also has ${c.b} in it`);
    }
  }
}

// One stop, read from the first step to the last: it is whole in itself and does its one job.
let p3typed = 0;
function checkStop(q, id, u, audio) {
  const where = `${u.id}.${id}${audio ? '' : ' (sound off)'}`, kind = id[0], n = +id.slice(1), types = q.map(s => s.type).join(' ');
  const range = kind === 't' ? [5, 9] : RANGE[id] || RANGE[kind], G = u.lessons.map(l => l.words), has = (k, ...ts) => q.some(s => s.k === k && !s.due && ts.includes(s.type));
  assert.ok(q.length >= (id === 'p1' && !audio ? 3 : range[0]) && q.length <= range[1], `${where} has ${q.length} steps: ${types}`);
  q.forEach((s, i) => { const p = q[i - 1]; if (p && s.k != null && s.k === p.k && !s.stage) assert.ok(!WORDY.has(p.type) || !WORDY.has(s.type), `${where}: ${s.k} twice running (${p.type}, ${s.type})`); });
  assert.ok(!SHOWN.has(q.at(-1).type), `${where} ends on ${q.at(-1).type}`);
  // review places hold older words only, and never more than the plan gives the stop
  const dues = q.filter(s => s.due);
  for (const s of dues) assert.ok(byKey[s.k] && byKey[s.k].u !== u.id, `${where}: ${s.k} is not an older word`);
  assert.ok(dues.length <= (kind === 'r' ? 6 : 2), `${where}: ${dues.length} review places`);
  if (u !== units[0] && id !== 'l1' && id !== 'p3' && 'lprds'.includes(kind) && (audio || id !== 'p1')) /* the Writing stop is the pad only */ assert.ok(dues.length >= (kind === 'r' ? 4 : 1), `${where} brings no older word back`);
  // an older word takes one place, or two when it is read in a new sentence and then built into it
  const twice = dues.filter((s, i) => dues.findIndex(x => x.k === s.k) !== i);
  for (const s of twice) { const f = dues.find(x => x.k === s.k); assert.ok(f.type === 'cloze' && (s.type === 'meaning' || (s.type === 'order' && plain(f.s || byKey[f.k].s) === plain(s.s))) && q.indexOf(f) < q.indexOf(s), `${where}: ${s.k} takes two review places`); }
  assert.ok(twice.length <= 1, where);
  if (kind === 'l') {
    const ks = G[n - 1], g = u.lessons[n - 1].grammar;
    assert.equal(q[0].type, u.open?.[n - 1] ? 'hook' : n === 1 ? 'lead' : 'word', where); assert.equal(q.some(s => s.type === 'grammar'), !!g, where);
    assert.ok(!q.some(s => s.type === 'guess'), `${where}: a word is asked about before it is shown`);
    for (const k of ks) {
      const first = q.findIndex(s => (s.k === k || s.ks?.includes(k)) && s.type !== 'guess');
      assert.equal(q[first].type, 'word', `${where}: ${k} is asked before it is shown`);
      // the first check comes after another word has been met (the last word has none after it), and soon
      const ck = q.findIndex(s => s.type === 'meaning' && s.k === k && !s.due); assert.ok(ck > first && ck <= first + 4 && (k === ks.at(-1) || q.slice(first + 1, ck).some(s => s.type === 'word')), `${where}: ${k} is first checked ${ck - first} steps after it is shown`);
      assert.ok(has(k, 'cloze') || q.some(s => s.type === 'gist' && s.of === k), `${where}: ${k} is never used in a sentence`);
    }
    // interleaved: the second word is shown before the first comes back in a sentence
    assert.ok(q.findIndex(s => (s.type === 'cloze' && s.k === ks[0]) || (s.type === 'gist' && s.of === ks[0])) > q.findIndex(s => s.type === 'word' && s.k === ks[1]), `${where}: words are drilled one at a time`);
    // whole sentences are read closely, once in each direction where the lesson has the words for it; the built one is read first
    const gs = q.filter(s => s.type === 'gist'), built = q.find(s => s.type === 'order' && s.k);
    if (built && gs.some(s => s.of === built.k)) assert.ok(q.indexOf(gs.find(s => s.of === built.k)) < q.indexOf(built), `${where}: the sentence is built before it is read`);
    // a translation choice only uses sentences of words already shown
    for (const s of gs) { const shown = new Set(q.slice(0, q.indexOf(s)).filter(x => x.type === 'word').map(x => x.k)); assert.ok(s.opts.every(k => shown.has(k)), `${where}: a choice uses a word not shown yet`); }
    assert.ok(gs.length <= 2 && new Set(gs.map(s => s.dir)).size === gs.length && (ks.length < 4 || gs.length >= 1), `${where}: ${gs.length} sentences read closely`);
    assert.ok(q.filter(s => s.type === 'picword').length <= 1, where);
    for (const s of q.filter(s => s.type === 'picword')) assert.ok(q.indexOf(s) > q.findIndex(x => x.type === 'word' && x.k === s.k) + 3, `${where}: the picture comes back too soon`);
    if (g) { const m = q.findIndex(s => s.type === 'grammar'), o = q.findIndex(s => s.g === n - 1); assert.ok(o < 0 || o > m, `${where}: the pattern is built before it is shown`); }
    assert.ok(q.filter(s => s.k != null && !s.due).every(s => ks.includes(s.k)), `${where} asks for another lesson's word`);
    assert.equal(q.filter(s => s.type === 'order' && s.k).length, 1, `${where}: one sentence is built`);
    // nothing is typed or spoken in the stop where a word is first met
    assert.ok(!q.some(s => ['type', 'speak', 'chat'].includes(s.type) && !s.due), `${where}: ${types}`);
    // two of its words at most are recalled from their meaning, well after they were shown
    const sp = q.filter(s => s.type === 'spell'); assert.ok(sp.length <= 2, where); for (const s of sp) assert.ok(q.indexOf(s) - q.findIndex(x => x.type === 'word' && x.k === s.k) > 4, `${where}: ${s.k} is recalled too soon`);
  }
  const only = (...ts) => assert.ok(q.every(s => s.due || s.hand || ts.includes(s.type)), `${where}: ${types}`);
  if (id === 'p1') { only('pairs', 'listen', 'hear', 'type'); for (const k of G[0]) assert.ok((!audio || has(k, 'listen') || q.some(s => s.type === 'pairs' && s.ks.includes(k))) && has(k, 'type'), `${where}: ${k} is not heard and typed`); }
  if (id === 'p2') { only('order', 'chat', 'reply', 'meaning', 'spell'); for (const k of [...G[0], ...G[1]]) assert.ok(q.some(s => ['order', 'spell'].includes(s.type) && s.k === k) || stepsFor('l' + (G[0].includes(k) ? 1 : 2), u, byKey, ctxOf(units.indexOf(u), seeded(1))).some(s => s.type === 'order' && s.k === k), `${where}: ${k} is never built`); }
  if (id === 'p3') {
    // real handwriting: each chosen character goes through every stage in order, then whole words into a sentence
    const typed = q.filter(s => s.type !== 'write'); q = q.filter(s => s.type === 'write');
    const each = q.filter(s => !s.all), whole = q.filter(s => s.all), n = each.length / WRITING.stages.length;
    assert.ok(n <= WRITING.chars && Number.isInteger(n), `${where}: ${n} characters by hand`);
    // typing only stands in where there is too little stroke data, and that is rare
    if (n >= 2) assert.ok(typed.length <= 2 && typed.every(s => s.type === 'spell' && G[2].includes(s.k)), where); else { p3typed++; assert.ok(typed.every(s => ['spell', 'type'].includes(s.type)), where); }
    if (!n) return;
    for (let i = 0; i < n; i++) { const mine = each.slice(i * WRITING.stages.length, (i + 1) * WRITING.stages.length); assert.deepEqual(mine.map(s => s.stage), WRITING.stages, where); assert.equal(new Set(mine.map(s => s.c)).size, 1, where); assert.ok(G.slice(0, 3).flat().includes(mine[0].k), where); }
    assert.equal(new Set(each.map(s => s.c)).size, n, `${where}: a character twice`);
    assert.ok(whole.length >= (u.lessons.some(l => l.hand) ? 0 : 1) && whole.length <= WRITING.words && whole.every(s => s.stage === 'word' && each.some(e => e.k === s.k)) && (!whole.length || q.indexOf(whole[0]) === each.length), `${where}: the words come last`);
  }
  if (id === 'p4') { only('reply', 'hear', 'say', 'chat', 'cloze', 'meaning', 'type', 'spell'); assert.ok(q.filter(s => s.type === 'reply').length >= 2 && q.filter(s => s.type === 'chat').length >= 2, `${where}: ${types}`); }
  if (kind === 'r') {
    const [a, b] = [G[n * 2 - 2], G[n * 2 - 1]];
    for (const k of [...a, ...b]) assert.ok(q.some(s => s.k === k && s.type !== 'pairs'), `${where}: ${k} is left out`);
    for (const k of b) assert.ok(n === 1 ? has(k, 'listen', 'type', 'meaning', 'cloze') : has(k, 'spell', 'type'), `${where}: ${k}`);
    if (n === 2) for (const k of a) assert.ok(has(k, 'order', 'cloze'), `${where}: ${k}`);
    assert.ok(new Set(q.map(s => s.type)).size >= (audio ? 8 : 7), `${where}: ${types}`);
    // three short matching rounds, spread out: two by ear, then one by eye; never more than a quarter of the stop
    const rounds = q.filter(s => s.type === 'pairs'), at = rounds.map(s => q.indexOf(s));
    assert.ok(rounds.length >= 2 && rounds.length <= 3 && at[0] === 0 && at.every((x, i) => !i || x > at[i - 1] + 2), `${where}: matching rounds at ${at}`);
    assert.ok(!rounds[0].see && rounds.slice(0, -1).every(r => !r.see) && (rounds.length < 3 || rounds[2].see) && rounds[0].ks.length <= 4, `${where}: rounds by ear come first`);
    uniq(rounds.filter(r => !r.see).flatMap(s => s.ks), where + ' (matching by ear)');
    assert.ok(rounds.length * 4 <= q.length, `${where}: ${rounds.length} matching rounds in ${q.length} steps`);
  }
  if (kind === 't') assert.match(types, n === 1 ? /^talk question( order)?( say| note)+$/ : /^(talk question( order)?( note)? ?){2}$/, where);
  if (kind === 'x') assert.match(types, /^(caption order ){4}order order$/, where);
  if (kind === 'd') assert.match(types, /^dialogue question( order)? question( cloze| meaning){0,2} dialogue question( order)? question$/, where);
  if (kind === 's') assert.match(types, /^story question( cloze)?( meaning| cloze)? spell question( order)?( meaning| cloze)? spell question$/, where);
  if (kind === 'k') { const p1 = q.filter(s => s.pass === 1), p2 = q.filter(s => s.pass === 2); only('speak', 'picword'); assert.ok(p1.length >= 4 && q.indexOf(p2[0]) > q.indexOf(p1.at(-1)) && q.length - p1.length * 2 <= 2, where); assert.deepEqual(sorted(p1.map(s => s.k)), sorted(p2.map(s => s.k)), where); }
  if (kind === 'c') u.chars.forEach((c, i) => { const mine = q.filter(s => s.n === i && s.type !== 'write').map(s => s.type); assert.deepEqual(mine.slice(0, 3), ['char', 'part', 'join'], `${where}: ${c.c}`); });
}
const taughtAt = (u, id) => { const kind = id[0], n = +id.slice(1); return new Set(u.lessons.slice(0, kind === 'l' || kind === 'p' ? n : kind === 'r' || kind === 't' ? n * 2 : 4).flatMap(l => l.words)); };
const SEEDS = +process.env.SEEDS || 3;

heavy(`every stop of every chapter does its own job and every step can be answered (chapters ${PART + 1}, ${PART + 4}, ${PART + 7} and so on)`, () => {
  // SEEDS=40 npm test runs the whole course forty times over
  for (let seed = 0; seed < SEEDS; seed++) units.forEach((u, i) => {
    if (i % 3 !== PART) return;
    const rnd = seeded(20260501 + seed * 7919 + i), th = Math.floor(i / 6);
    for (const audio of [true, false]) for (const id of stopsOf(u)) {
      const q = stepsFor(id, u, byKey, ctxOf(i, rnd, { audio })), taught = taughtAt(u, id);
      q.forEach((s, j) => checkStep(s, u, th, `${u.id}.${id} #${j + 1} ${s.type}`, taught));
      // a chapter written step by step has a shape of its own (tests/design.test.js); each of its steps is held to the same rules above
      if (!u.design?.q[id]) checkStop(u.before?.[id] ? q.slice(u.before[id].length) : q, id, u, audio);
    }
  });
});
light('no exercise comes twice in a chapter, except in its review stops', () => {
  // "exercise" = a form on an item: build this sentence, choose this word's meaning, hear this chat. asks() names them.
  for (let seed = 0; seed < SEEDS; seed++) units.forEach((u, i) => {
    const rnd = seeded(77 + seed * 104729 + i), seen = new Map();
    for (const n of [...NODES.filter(n => n.type !== 'cards'), ...(u.chars.length ? [CHARS] : [])]) {
      const q = stepsFor(n.n, u, byKey, ctxOf(i, rnd)), mine = new Set();
      for (const s of q) for (const a of asks(s, u, byKey)) {
        // (the story writes the chapter's two weakest words from memory once more: recall after a pause, as in the review stops)
        if (!n.review && !(s.type === 'write' && s.all) && !(n.n === 's' && s.type === 'spell')) assert.ok(!seen.has(a), `${u.id}.${n.n} repeats “${a}” from ${seen.get(a)}`);
        if (s.type !== 'speak') assert.ok(!mine.has(a) || n.review, `${u.id}.${n.n} asks “${a}” twice`);
        mine.add(a);
      }
      for (const a of mine) if (!seen.has(a)) seen.set(a, n.n);
    }
  });
  assert.deepEqual(NODES.filter(n => n.review).map(n => n.n), ['r1', 'r2', 'v']);
});
light('every word is met, then recalled across the chapter as the plan says', () => {
  units.forEach((u, i) => {
    const rnd = seeded(31 + i), stops = Object.fromEntries(NODES.filter(n => n.type !== 'cards').map(n => [n.n, stepsFor(n.n, u, byKey, ctxOf(i, rnd))]));
    u.lessons.forEach((l, g) => l.words.forEach(k => {
      const where = `${u.id} ${k}`, inStop = id => stops[id].filter(s => !s.due && !SHOWN.has(s.type) && (s.k === k || s.ks?.includes(k)));
      const at = Object.keys(stops).filter(id => inStop(id).length), made = at.flatMap(inStop).filter(s => TIER[s.type] > 1);
      assert.equal(at[0], 'l' + (g + 1), `${where} is asked before its lesson`);
      assert.ok(at.length >= (g < 3 ? 3 : 2), `${where} is recalled in only ${at.join(' ')}`);
      assert.ok(at.includes(g < 2 ? 'r1' : 'r2'), `${where} misses its pit stop`);
      assert.ok(made.length, `${where} is only ever chosen, never built or typed`);
      if (!u.design) assert.ok(at.flatMap(inStop).some(s => ['listen', 'hear'].includes(s.type) || (s.type === 'pairs' && !s.see)) || g > 1, `${where} is never recalled by ear`);
      // the word turns up in exercises of at least three kinds
      assert.ok(new Set(at.flatMap(inStop).map(s => s.type)).size >= 3, `${where}: ${at.flatMap(inStop).map(s => s.type).join(' ')}`);
    }));
  });
});
light('a word is practised in two sentences, and recalled from its meaning', () => {
  let two = 0, had = 0; units.forEach((u, i) => {
    const rnd = seeded(41 + i), use = {}, bare = new Set(), often = {}, mine = u.lessons.flatMap(l => l.words);
    for (const n of NODES.filter(n => n.type !== 'cards')) for (const s of stepsFor(n.n, u, byKey, ctxOf(i, rnd))) {
      if (s.due || SHOWN.has(s.type)) continue; if (s.type === 'spell') bare.add(s.k);
      for (const x of sents(s, u, byKey)) for (const k of mine) if (x.t.includes(byKey[k].w)) (use[k] ||= new Set()).add(plain(x));
      if (['cloze', 'type', 'order', 'speak'].includes(s.type) && s.pass !== 2) { const t = plain(s.s || byKey[s.k].s); often[t] = (often[t] || 0) + 1; }
    }
    const ws = u.lessons.flatMap(l => l.words), more = mores[Math.floor(i / 6)].s;
    for (const k of ws) if (more[k]) { had++; if (use[k]?.size > 1) two++; }
    assert.ok(bare.size >= Math.min(6, ws.length / 3), `${u.id}: only ${bare.size} words are recalled from their meaning`);
    for (const [t, c] of Object.entries(often)) assert.ok(c <= 5, `${u.id}: “${t}” is worked on ${c} times`);
  });
  assert.ok(two / had > .95, `${two} of ${had} words are practised in both of their sentences`);
});
light('a night later, the words of the chapter come first', () => {
  const u = units[0], ks = u.lessons[0].words, q = stepsFor('l2', u, byKey, ctxOf(0, seeded(3), { warm: [...ks, 'x'] }));
  assert.deepEqual(q.slice(0, 4).map(s => s.warm ? s.k : s.type), ['mist', ...ks.slice(0, 3)]); assert.ok(q.slice(1, 4).every(s => ['spell', 'type'].includes(s.type)));
  const plainQ = stepsFor('l2', u, byKey, ctxOf(0, seeded(3))); assert.equal(q.length, plainQ.length + 3);
  for (const id of ['r1', 't1', 'v']) assert.ok(!stepsFor(id, u, byKey, ctxOf(0, seeded(3), { warm: ks })).some(s => s.warm), id);
});
light('review places are filled from the memory schedule, and twins wait until both are known', () => {
  const i = 20, u = units[i], older = words.slice(0, 200).filter((_, j) => j % 23 === 0).map(w => w.k);
  for (const id of ['l2', 'p1', 'p2', 'p3', 'p4', 'r1', 'r2', 'd', 's']) {
    const q = stepsFor(id, u, byKey, ctxOf(i, seeded(5), { due: older })), got = [...new Set(q.filter(s => s.due).map(s => s.k))];
    assert.deepEqual(sorted(got), sorted(older.slice(0, got.length)), `${u.id}.${id}`); assert.ok(got.length >= (id === 'p3' ? 0 : id === 'p2' ? 1 : 2), id);
    assert.equal(stepsFor(id, u, byKey, ctxOf(i, seeded(5), { due: [] })).filter(s => s.due).length, 0, id);
  }
  // a word that lists its twin as a wrong answer: the twin is held back until both have been recalled on two days
  let held = 0;
  units.forEach((u0, j) => { for (const id of ['l1', 'l2', 'l3', 'l4']) {
    const cl = known => stepsFor(id, u0, byKey, ctxOf(j, seeded(2), { known })).filter(s => s.type === 'cloze' && !s.due);
    const off = cl(() => false), on = cl(() => true);
    off.forEach((s, x) => { const w = byKey[s.k], tw = w.x.filter(t => byWord[t] && twin(w, byWord[t]) && !(s.s || w.s).t.includes(t) && words.indexOf(byWord[t]) < words.indexOf(w)); if (!tw.length || on[x]?.k !== s.k) return;
      held++; assert.ok(!tw.some(t => s.opts.includes(t)), `${u0.id}.${id}: ${w.w} is set against its twin too early`); assert.ok(tw.some(t => on[x].opts.includes(t)), `${u0.id}.${id}: ${w.w} never meets its twin`); });
  } });
  assert.ok(held > 3, `only ${held} held-back twins checked`);
});
light('every sentence is read or heard before it is asked for as a build', () => {
  // Read or heard: on a word page, in a gap-fill, among translation choices, on a grammar or teacher card, in a chat,
  // a caption, a dialogue or the story. An older word's own sentence was read when that word was met.
  const old = new Map(words.map(w => [plain(w.s), w.u]));
  // (a chapter written step by step lets its words travel: from the third stop on they are built into lines not seen before, docs/lesson-plans.md)
  for (const audio of [true, false]) units.forEach((u, i) => {
    if (u.design) return; const rnd = seeded(555 + i), seen = new Set();
    for (const n of [...NODES.filter(n => n.type !== 'cards'), ...(u.chars.length ? [CHARS] : [])]) for (const s of stepsFor(n.n, u, byKey, ctxOf(i, rnd, { audio }))) {
      if (s.type === 'order' || s.type === 'chat') {
        const t = plain(s.type === 'chat' ? u.chats[s.n].b : s.s);
        assert.ok(seen.has(t) || (s.due && old.has(t) && old.get(t) !== u.id), `${u.id}.${n.n}${audio ? '' : ' (sound off)'}: “${t}” is built before it has been read or heard`);
      }
      for (const t of reads(s, u, byKey)) seen.add(t);
    }
  });
});

light('no exercise depends on a word the learner has not been taught, unless the word is explained', () => {
  // Explained: the player underlines the word and prints its meaning under the sentence (strangers() names those words).
  // So: every such word has a meaning to print; it is never a wrong choice or a spare tile; and it is never what is asked.
  const above = read('above.json'), hard = new Set(above.hard), old = new Set(above.old), dict = read('dict.json'), at = new Map(words.map((w, i) => [w.k, i]));
  let n = 0, most = 0;
  units.forEach((u, i) => { for (const node of NODES.filter(n => n.type !== 'cards')) {
    const limit = taughtBefore(node.n, u, byKey), met = new Set(), q = stepsFor(node.n, u, byKey, ctxOf(i, seeded(3 + i), { hard })), where = `${u.id}.${node.n}`, told = new Set();
    for (const s of q) {
      if (s.type === 'word') met.add(s.k);
      const far = t => { const v = byWord[t]; return v ? at.get(v.k) >= limit && !met.has(v.k) && !old.has(t) && t.length > 1 : hard.has(t); };
      // what is asked for is a taught word
      if (s.k != null && !['word'].includes(s.type)) assert.ok(at.get(s.k) < limit || met.has(s.k), `${where} ${s.type}: ${s.k} is asked before it is taught`);
      if (s.type === 'pairs') for (const k of s.ks) assert.ok(at.get(k) < limit || met.has(k), `${where}: ${k} is matched before it is taught`);
      // nothing unknown among the wrong choices or spare tiles
      const wrong = s.type === 'cloze' || s.type === 'listen' || s.type === 'picword' ? s.opts.filter(o => o !== byKey[s.k].w) : s.type === 'order' ? holds(s.tiles, need(s.s), where) : [];
      // (in the first chapters, before forty words have been taught, the chapter's own later words may fill in)
      for (const t of wrong) assert.ok(!far(t) || (limit < 40 && byWord[t]?.u === u.id), `${where} ${s.type}: ${t} is offered and has not been taught`);
      for (const t of strangers(s, u, byKey, { limit, hard, old, met })) {
        assert.ok(far(t), where); assert.ok(byWord[t]?.g || dict[t], `${where}: ${t} can't be explained`);
        if (!told.has(t)) { told.add(t); n++; }
      }
      for (const x of sents(s, u, byKey)) assert.equal(x.t.length, x.p.length, where);
    }
    most = Math.max(most, told.size);
  } });
  assert.ok(n > 500 && most <= 12, `${n} explained words, ${most} at most in a stop`);
});

light('a word that moved into a finished stop is shown first at the next stop opened; a set word is written by hand', () => {
  const u = units[3], [a, b] = u.lessons[0].words;
  for (const id of ['l2', 'p1', 'p2', 'r1', 'd', 's']) {
    const plain = stepsFor(id, u, byKey, ctxOf(3, seeded(2))), q = stepsFor(id, u, byKey, ctxOf(3, seeded(2), { owed: [a, b] })), at = q[0].type === 'lead' ? 1 : 0;
    assert.deepEqual(q.slice(at, at + 4).map(s => `${s.type}:${s.k}:${s.late}`), [`word:${a}:1`, `meaning:${a}:1`, `word:${b}:1`, `meaning:${b}:1`], id);
    assert.equal(q.length, plain.length + 4, id); assert.ok(!plain.some(s => s.late), id);
  }
  // the stop that teaches the word itself, and the two that need nothing, are left alone
  for (const id of ['l1', 'c', 'v']) assert.ok(!stepsFor(id, u, byKey, ctxOf(3, seeded(2), { owed: [a] })).some(s => s.late), id);
  const hand = u.lessons[1].words[0], u2 = { ...u, lessons: u.lessons.map((l, i) => i === 1 ? { ...l, hand } : l) }, q = stepsFor('l2', u2, byKey, ctxOf(3, seeded(2))), last = q.at(-1);
  assert.deepEqual([last.type, last.k, last.all, last.stage], ['write', hand, 1, 'word']); assert.ok(byKey[hand].w.includes(last.c));
  assert.ok(!q.some(s => s.type === 'order' && s.k === hand) && !q.some(s => s.type === 'picword' && s.k === hand), 'the set word is also built or shown as a picture');
});

light('a spare tile never means the same as a word of the sentence', () => {
  let n = 0;
  units.forEach((u, i) => { for (const node of NODES.filter(n => n.type !== 'cards')) for (const s of stepsFor(node.n, u, byKey, ctxOf(i, seeded(11 + i)))) {
    if (s.type !== 'order') continue; const want = need(s.s), near = want.map(t => byWord[t]).filter(Boolean);
    for (const t of holds(s.tiles, want, u.id)) { const v = byWord[t]; n++; assert.ok(!want.some(w => w !== t && (w.includes(t) || t.includes(w))), `${u.id}.${node.n}: the spare tile ${t} is part of a word of the sentence, or holds one`); if (v) assert.ok(!near.some(o => o !== v && alike(o.g, v.g)), `${u.id}.${node.n}: ${t} is a spare tile and means the same as a word of “${s.s.t.join("")}”`); }
  } });
  assert.ok(n > 300, `${n} spare tiles checked`);
});

light('of two repeated characters, the one typed wrong is the one marked', () => {
  assert.deepEqual(spot([...'马妈'], [...'妈妈']), { off: [0], fix: [0] });
  assert.deepEqual(spot([...'妈马'], [...'妈妈']), { off: [1], fix: [1] });
  assert.deepEqual(spot([...'妈'], [...'妈妈']).fix, [1]);
});

light('pit stops set near-twins against each other only when both are known', () => {
  let twinRounds = 0;
  units.forEach((u, i) => { for (const id of ['r1', 'r2']) {
    const none = stepsFor(id, u, byKey, ctxOf(i, seeded(9 + i))), all = stepsFor(id, u, byKey, ctxOf(i, seeded(9 + i), { known: () => true }));
    assert.ok(!none.some(s => s.tw), `${u.id}.${id}: twins matched before they are known`);
    for (const s of all.filter(s => s.tw)) {
      twinRounds++; assert.ok(s.see, `${u.id}.${id}: twins are matched by eye`); const ws = s.ks.map(k => byKey[k]);
      assert.ok(ws.some((a, j) => ws.some((b, k) => j < k && twin(a, b))), `${u.id}.${id}: no twins in the twin round`);
      ws.forEach((a, j) => ws.slice(j + 1).forEach(b => assert.ok(!alike(a.g, b.g) && a.w !== b.w && flat(a.p) !== flat(b.p), `${u.id}.${id}: ${a.w} and ${b.w} can't be told apart`)));
    }
  } });
  assert.ok(twinRounds > 96, `only ${twinRounds} twin rounds in the course`);
});

light('a missed step comes back the same, with its choices moved', () => {
  const u = units[7], q = ['p1', 'p3', 'r2'].flatMap(id => stepsFor(id, u, byKey, ctxOf(7, seeded(7))));
  for (const s of q) {
    const b = again(s, seeded(3)); assert.equal(b.again, 1); assert.equal(again(b).again, 2);
    for (const f of ['opts', 'tiles', 'keys', 'right']) if (s[f]) assert.deepEqual(sorted(b[f]), sorted(s[f]));
    const { again: _, opts, tiles, keys, right, ...rest } = b, { opts: o, tiles: t, keys: k, right: r, ...was } = s; assert.deepEqual(rest, was);
  }
});
light('no kin question can be spoiled by another character with the same sound part', () => {
  for (const u of units) for (const c of u.chars) {
    const own = new Set([c.c, ...u.chars.filter(x => x.b === c.b).flatMap(x => [x.c, ...x.kin.map(y => y.c)])]);
    for (const o of u.chars.filter(x => x.b !== c.b).flatMap(x => [x.c, ...x.kin.map(y => y.c)])) if (!own.has(o)) assert.ok(o !== c.b && !(trees[o]?.b || []).some(x => x[0] === c.b), `${u.id} ${c.c}: ${o} also has ${c.b}`);
  }
});
light('every sentence has pinyin and English, every question an answer', () => {
  for (const u of units) {
    [...u.pics.flat().map(p => p.s), ...u.talks.flatMap(t => t.ex.map(x => x.s)), ...u.dialogues.flatMap(d => d.l.map(x => x.s)), ...u.story.p, ...u.lessons.flatMap(l => l.grammar?.ex || []),
      ...u.chats.flatMap(c => [c.a, c.b]), ...u.says.flatMap(c => [c.t, ...c.o]), ...u.notes.flatMap(c => [c.s, c.q])].forEach(okSentence);
    for (const q of [...u.talks.map(t => t.q), ...u.dialogues.flatMap(d => d.qs), ...u.story.qs]) { assert.ok(q.o[q.a]); assert.equal(new Set(q.o).size, q.o.length); }
    for (const f of ['chats', 'says', 'notes']) for (const h of [0, 1]) assert.ok(u[f].filter(x => x.h === h).length >= 2, `${u.id} ${f}`);
    for (const x of [...u.chats, ...u.says, ...u.notes]) assert.ok(x.w.every(k => byKey[k]?.u === u.id), u.id);
  }
});
light('every photograph is in its pack, and nothing is an emoji', () => {
  const pack = n => JSON.parse(fs.readFileSync(at(`art/${n}.json`))), core = pack('core'), webp = b => assert.match(b, /^UklGR/);
  for (const t of outline) { assert.ok(core[t.pic], `section ${t.n}`); assert.ok(!('icon' in t)); for (const u of t.units) { assert.ok(core[u.pic], u.id); assert.ok(!('icon' in u) && !('scenery' in u), u.id); } }
  Object.values(core).forEach(webp);
  themes.forEach((us, i) => {
    const p = pack(i + 1); Object.values(p).forEach(webp);
    for (const u of us) {
      assert.ok(p[outline[i].units.find(x => x.id === u.id).pic], `${u.id} has its cover`);   // the cover on Learn matches the title, the lead its opening line
      for (const x of [u.lead.pic, u.story.pic, ...u.pics.flat().map(x => x.pic)]) { assert.ok(p[x.p], `${u.id} ${x.p}`); assert.match(x.c, /^#[0-9a-f]{6}$/, `${u.id} ${x.p}`); }
      for (const x of u.pics.flat()) assert.ok(x.hint, `${u.id} picture without alt text`);
      for (const d of u.dialogues) assert.ok(!('face' in d), u.id);
      for (const c of u.chats) assert.ok(!('f' in c), u.id);
    }
  });
  // the app itself: no emoji or pictographs anywhere in what ships
  const pict = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}\u{FE0F}]/u;
  for (const d of ['js', 'css']) for (const f of fs.readdirSync(at(d + '/'))) if (f !== 'hanzi-writer.js') assert.ok(!pict.test(fs.readFileSync(at(`${d}/${f}`), 'utf8')), `${d}/${f}`);
  assert.ok(!pict.test(fs.readFileSync(at('index.html'), 'utf8')));
  assert.ok(!pict.test(JSON.stringify([outline, themes])), 'course data');
});

light('voice files match their index', () => {
  let clips = 0;
  for (let n = 0; n <= 16; n++) for (const [pack, rows] of Object.entries(JSON.parse(fs.readFileSync(`data/voice${n}.json`, 'utf8')))) {
    assert.equal(fs.statSync(`voice/${pack}.mp3`).size, rows.reduce((a, r) => a + r[1], 0), pack);
    clips += rows.length;
  }
  assert.ok(clips > 1500);
});
light('the keypad: a right answer can always be typed, however the keys are tapped', () => {
  // the same key tapped twice for a doubled character
  let got = []; const keys = ['太', '大', '太', '夫'];
  press(got, keys, 0); press(got, keys, 0); assert.equal(got.map(i => keys[i]).join(''), '太太');
  press(got, keys, 0); assert.equal(got.length, 1, 'with both used, a tap takes one back');
  got = []; press(got, keys, 1); press(got, keys, 1); assert.deepEqual(got, [], 'a single character still toggles');
  got = [0, 1, 2]; assert.equal(press(got, ['a', 'b', 'c', 'd'], 3, 3), false);
  // every typed and spelled step: the word's characters are all on the keys, as often as the word needs them
  units.forEach((u, ui) => { for (const n of ['l1', 'l2', 'l3', 'l4', 'p1', 'p2', 'p3', 'p4', 'r1', 'r2', 'x1']) for (const s of stepsFor(n, u, byKey, ctxOf(ui, seeded(7 + ui)))) {
    if (!['type', 'spell'].includes(s.type)) continue; const w = byKey[s.k], g = [];
    for (const c of w.w) { const i = s.keys.indexOf(c); assert.ok(i >= 0, `${u.id} ${n}: no key for ${c} of ${w.w}`); press(g, s.keys, i); }
    assert.equal(g.map(i => s.keys[i]).join(''), w.w, `${u.id} ${n}: ${w.w} cannot be typed by tapping its characters in order`);
    if (s.type === 'type') { const sen = s.s || w.s; assert.equal(sen.t[sen.i], w.w, `${u.id} ${n}: the blank is not ${w.w}`); }
  } });
});
}
