import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stepsFor, again, alike, close, flat, tells, isPunct, NODES, CHARS, EAR, TIER } from '../js/exercises.js';
const at = p => new URL('../' + p, import.meta.url), read = f => JSON.parse(fs.readFileSync(at('data/' + f)));
const words = read('words.json'), byKey = Object.fromEntries(words.map(w => [w.k, w])), byWord = {}, outline = read('outline.json');
words.forEach(w => { byWord[w.w] ||= w; });
const themes = Array.from({ length: 16 }, (_, i) => read(`theme${i + 1}.json`).units), units = themes.flat();
const ink = Array.from({ length: 16 }, (_, i) => new Set(Object.keys(read(`strokes${i + 1}.json`))));
const trees = Object.assign({}, ...Array.from({ length: 16 }, (_, i) => read(`more${i + 1}.json`).c));
const okSentence = s => { assert.equal(s.t.length, s.p.length); s.t.forEach((t, i) => { if (/\p{Script=Han}/u.test(t)) assert.ok(s.p[i], `${t} has no pinyin`); }); assert.ok(s.e); };
// a fixed random source, so a failure can be run again
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const plain = s => s.t.join(''), need = s => s.t.filter(t => !isPunct(t)), sorted = a => [...a].sort(), uniq = (a, where) => assert.equal(new Set(a).size, a.length, where + ' repeats a choice');
const perm = (a, n, where) => assert.deepEqual(sorted(a), Array.from({ length: n }, (_, i) => i), where);
const holds = (tiles, want, where) => { const have = [...tiles]; for (const t of want) { const j = have.indexOf(t); assert.ok(j >= 0, `${where}: no tile for ${t}`); have.splice(j, 1); } return have; };
const stopsOf = u => [...NODES.filter(n => n.type !== 'cards').map(n => n.n), ...(u.chars.length ? [CHARS.n] : [])];
const RANGE = { l: [13, 21], p: [15, 20], r: [18, 24], x: [10, 12], d: [8, 8], s: [6, 6], k: [8, 12], c: [3, 21] };
const SHOWN = new Set(['lead', 'word', 'grammar', 'talk', 'dialogue', 'story', 'char']);

test('1,600 distinct words, each taught once, in 96 units', () => {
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
test('a unit is seventeen stops in the Main Course order', () => {
  assert.equal(NODES.map(n => n.n).join(' '), 'l1 p1 l2 p2 r1 t1 l3 p3 l4 p4 r2 t2 x1 d k s v');
  assert.equal(CHARS.n, 'c');
  for (const u of units) { assert.equal(u.lessons.length, 4); assert.ok(u.lessons.every(l => l.words.length > 2 && l.words.length < 7), u.id); }
});

// One step, checked the way a learner meets it: it can be answered, in one way only, and nothing gives the answer away.
function checkStep(s, u, th, where, taught) {
  const w = byKey[s.k], gated = f => assert.ok(u[f][s.n].w.every(k => taught.has(k)), `${where} uses a word not taught yet`);
  assert.ok(s.type in TIER || SHOWN.has(s.type) || ['question', 'speak', 'part', 'join', 'kin'].includes(s.type), `${where}: unknown step`);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s, `${where} can't be saved`);
  if (['word', 'meaning', 'listen', 'cloze', 'type', 'spell', 'write', 'speak'].includes(s.type)) assert.ok(w, `${where}: no word`);
  if (s.type === 'meaning') {
    assert.equal(s.opts.length, 4, where); uniq(s.opts, where); assert.ok(s.opts.includes(w.g), where);
    const wrong = s.opts.filter(o => o !== w.g);
    for (const o of wrong) assert.ok(!close(o, w.g), `${where}: “${o}” could also be right for ${w.w}`);
    assert.ok(!tells(w.g, wrong), `${where}: the length gives ${w.w} away: ${s.opts.join(' | ')}`);
  }
  if (s.type === 'listen') {
    assert.equal(s.opts.length, 4, where); uniq(s.opts, where); assert.ok(s.opts.includes(w.w), where);
    for (const o of s.opts) if (o !== w.w) assert.ok(!words.some(v => v.w === o && flat(v.p) === flat(w.p)), `${where}: ${o} sounds like ${w.w}`);
    assert.ok(s.opts.every(o => [...o].length === [...w.w].length), `${where}: the length gives ${w.w} away`);
  }
  if (s.type === 'cloze') { assert.equal(s.opts.length, 3, where); uniq(s.opts, where); assert.ok(s.opts.includes(w.w), where); }
  if (s.type === 'pairs') {
    const ws = s.ks.map(k => byKey[k]);
    assert.ok(ws.length >= 3 && ws.length <= 5 && ws.every(Boolean), where); assert.deepEqual(sorted(s.right), sorted(s.ks), where);
    uniq(ws.map(v => v.w), where); uniq(ws.map(v => flat(v.p)), where + ' (sounds)');
    ws.forEach((a, i) => ws.slice(i + 1).forEach(b => assert.ok(!alike(a.g, b.g), `${where}: ${a.w} and ${b.w} mean the same`)));
  }
  if (s.type === 'order') {
    okSentence(s.s);
    const spare = holds(s.tiles, need(s.s), where), near = need(s.s).map(t => byWord[t]).filter(Boolean);
    assert.ok(need(s.s).length > 2 && s.tiles.length <= 24 && spare.length <= 4, `${where}: ${s.tiles.length} tiles`); uniq(spare, where);
    for (const t of spare) {
      assert.ok(!s.s.t.includes(t), `${where}: spare tile ${t} is in the sentence`);
      assert.ok(byWord[t] || w?.x.includes(t), `${where}: spare tile ${t} has no pinyin`);
      if (!w?.x.includes(t)) assert.ok(!near.some(v => alike(v.g, byWord[t].g)), `${where}: ${t} could stand in for a word of the sentence`);
    }
    if (s.mode === 'pic') assert.equal(u.pics[s.pic[0]][s.pic[1]].s, s.s, where);
  }
  if (s.type === 'chat') { gated('chats'); assert.deepEqual(sorted(s.tiles), sorted(need(u.chats[s.n].b)), where); assert.ok(s.tiles.length > 2, where); }
  if (s.type === 'reply') { gated('chats'); perm(s.opts, 3, where); const c = u.chats[s.n]; uniq([c.b, ...c.x].map(plain), where); }
  if (s.type === 'hear') { gated('chats'); perm(s.opts, 3, where); const c = u.chats[s.n]; assert.ok(c.q, where); uniq(c.o, where); assert.equal(c.o.length, 3, where); }
  if (s.type === 'say') { gated('says'); perm(s.opts, 2, where); uniq(u.says[s.n].o.map(plain), where); }
  if (s.type === 'note') { gated('notes'); assert.equal(typeof u.notes[s.n].a, 'boolean', where); }
  if (s.type === 'type' || s.type === 'spell') {
    const others = holds(s.keys, [...w.w], where); uniq(others, where);
    assert.ok(s.keys.length <= 8 && others.length >= 3 && !others.some(c => w.w.includes(c)), where);
    if (s.type === 'spell') assert.equal(words.filter(v => v.g === w.g).length, 1, `${where}: “${w.g}” has two answers`);
  }
  if (s.type === 'write') assert.ok(ink[th].has(s.c) && w.w.includes(s.c), where);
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

// One stop, read from the first step to the last.
function checkStop(q, id, u, audio) {
  const where = `${u.id}.${id}${audio ? '' : ' (sound off)'}`, kind = id[0], n = +id.slice(1), types = q.map(s => s.type).join(' ');
  const range = kind === 't' ? (n === 1 ? [2, 3] : [4, 6]) : RANGE[kind];
  assert.ok(q.length >= range[0] && q.length <= range[1], `${where} has ${q.length} steps: ${types}`);
  if (!audio) assert.ok(!q.some(s => EAR.has(s.type)), `${where} needs sound`);
  q.forEach((s, i) => {
    const p = q[i - 1]; if (!p) return;
    assert.notEqual(s.type, p.type, `${where}: two ${s.type} steps in a row (${i}): ${types}`);
    // the same word twice running only where a word is shown and then asked for
    if (s.k != null && s.k === p.k) assert.ok(p.type === 'word' || s.type === 'speak', `${where}: ${s.k} twice running (${p.type}, ${s.type})`);
  });
  // choosing comes before building, building before typing
  if ('lprx'.includes(kind)) {
    const mean = t => { const at = q.map((s, i) => TIER[s.type] === t ? i : -1).filter(i => i >= 0); return at.reduce((a, b) => a + b, 0) / at.length; };
    assert.ok(mean(1) < mean(2) && mean(2) < mean(3), `${where} doesn't get harder: ${types}`);
    assert.equal(TIER[q.find(s => TIER[s.type]).type], 1, `${where} opens with ${types}`);
    assert.ok(TIER[q.at(-1).type] > 1, `${where} ends on ${q.at(-1).type}`);
  }
  const touched = k => q.filter(s => s.k === k && !SHOWN.has(s.type)), les = i => u.lessons[i].words;
  if (kind === 'l') {
    const ks = les(n - 1), g = u.lessons[n - 1].grammar;
    assert.equal(q[0].type === 'lead', n === 1, where); assert.equal(q.some(s => s.type === 'grammar'), !!g, where);
    for (const k of ks) {
      const first = q.findIndex(s => s.k === k || s.ks?.includes(k));
      assert.equal(q[first].type, 'word', `${where}: ${k} is asked before it is shown`);
      assert.ok(['meaning', 'listen'].includes(q[first + 1].type) && q[first + 1].k === k, `${where}: ${k} isn't recognised right after it is shown`);
      assert.ok(touched(k).length >= 2 && touched(k).some(s => s.type !== 'meaning' && s.type !== 'listen'), `${where}: ${k} is never used`);
    }
    // interleaved: the second word is shown before the first comes back in a sentence
    assert.ok(q.findIndex(s => s.type === 'cloze' && s.k === ks[0]) > q.findIndex(s => s.type === 'word' && s.k === ks[1]), `${where}: words are drilled one at a time`);
    assert.ok(q.filter(s => s.k != null).every(s => ks.includes(s.k)), `${where} asks for another lesson's word`);
    assert.ok(q.some(s => s.type === 'pairs') && q.some(s => s.type === 'order') && q.some(s => s.type === 'type'), `${where}: ${types}`);
  }
  if (kind === 'p') {
    const ks = les(n - 1), outside = q.filter(s => (s.k != null && !ks.includes(s.k)) || s.ks?.some(k => !ks.includes(k)));
    for (const k of ks) assert.ok(touched(k).length, `${where}: ${k} is only in the pairs`);
    if (n > 1 || u !== units[0]) assert.ok(outside.length >= 2, `${where} mixes in no earlier words`);
    assert.ok(new Set(q.map(s => s.type)).size >= 7, `${where}: ${types}`);
  }
  if (kind === 'r') {
    for (const k of [...les(n * 2 - 2), ...les(n * 2 - 1)]) assert.ok(q.some(s => s.k === k || s.ks?.includes(k)), `${where}: ${k} is left out`);
    assert.ok(new Set(q.map(s => s.type)).size >= (audio ? 10 : 8), `${where}: ${types}`);
  }
  if (kind === 't') assert.match(types, /^talk question( order)?( talk question( order)?)?$/, where);
  if (kind === 'd') assert.match(types, /^(dialogue question (order|cloze) question ?){2}$/, where);
  if (kind === 's') assert.match(types, /^story question (pairs|cloze) question (order|type) question$/, where);
  if (kind === 'k') assert.ok(q.filter(s => s.type === 'speak').length >= 4, where);
  if (kind === 'c') u.chars.forEach((c, i) => { const mine = q.filter(s => s.n === i && s.type !== 'write').map(s => s.type); assert.deepEqual(mine.slice(0, 3), ['char', 'part', 'join'], `${where}: ${c.c}`); });
}

test('every stop of every unit teaches in order and every step can be answered', () => {
  // SEEDS=40 npm test runs the whole course forty times over
  for (let seed = 0; seed < (+process.env.SEEDS || 3); seed++) units.forEach((u, i) => {
    const rnd = seeded(20260501 + seed * 7919 + i);
    const th = Math.floor(i / 6), pool = words.filter(w => w.th === th + 1);
    for (const audio of [true, false]) for (const id of stopsOf(u)) {
      const q = stepsFor(id, u, byKey, { pool, audio, strokes: ink[th], rnd }), kind = id[0], n = +id.slice(1);
      const taught = new Set(u.lessons.slice(0, kind === 'l' || kind === 'p' ? n : kind === 'r' ? n * 2 : 4).flatMap(l => l.words));
      q.forEach((s, j) => checkStep(s, u, th, `${u.id}.${id} #${j + 1} ${s.type}`, taught));
      checkStop(q, id, u, audio);
    }
  });
});
test('a missed step comes back the same, with its choices moved', () => {
  const u = units[7], q = stepsFor('p2', u, byKey, { pool: words.filter(w => w.th === 2), audio: true, strokes: ink[1], rnd: seeded(7) });
  for (const s of q) {
    const b = again(s, seeded(3)); assert.equal(b.again, 1); assert.equal(again(b).again, 2);
    for (const f of ['opts', 'tiles', 'keys', 'right']) if (s[f]) assert.deepEqual(sorted(b[f]), sorted(s[f]));
    const { again: _, opts, tiles, keys, right, ...rest } = b, { opts: o, tiles: t, keys: k, right: r, ...was } = s; assert.deepEqual(rest, was);
  }
});
test('no kin question can be spoiled by another character with the same sound part', () => {
  for (const u of units) for (const c of u.chars) {
    const own = new Set([c.c, ...u.chars.filter(x => x.b === c.b).flatMap(x => [x.c, ...x.kin.map(y => y.c)])]);
    for (const o of u.chars.filter(x => x.b !== c.b).flatMap(x => [x.c, ...x.kin.map(y => y.c)])) if (!own.has(o)) assert.ok(o !== c.b && !(trees[o]?.b || []).some(x => x[0] === c.b), `${u.id} ${c.c}: ${o} also has ${c.b}`);
  }
});
test('every sentence has pinyin and English, every question an answer', () => {
  for (const u of units) {
    [...u.pics.flat().map(p => p.s), ...u.talks.flatMap(t => t.ex.map(x => x.s)), ...u.dialogues.flatMap(d => d.l.map(x => x.s)), ...u.story.p, ...u.lessons.flatMap(l => l.grammar?.ex || []),
      ...u.chats.flatMap(c => [c.a, c.b]), ...u.says.flatMap(c => [c.t, ...c.o]), ...u.notes.flatMap(c => [c.s, c.q])].forEach(okSentence);
    for (const q of [...u.talks.map(t => t.q), ...u.dialogues.flatMap(d => d.qs), ...u.story.qs]) { assert.ok(q.o[q.a]); assert.equal(new Set(q.o).size, q.o.length); }
    for (const f of ['chats', 'says', 'notes']) for (const h of [0, 1]) assert.ok(u[f].filter(x => x.h === h).length >= 2, `${u.id} ${f}`);
    for (const x of [...u.chats, ...u.says, ...u.notes]) assert.ok(x.w.every(k => byKey[k]?.u === u.id), u.id);
  }
});
test('every picture is in its pack', () => {
  const pack = n => JSON.parse(fs.readFileSync(at(`art/${n}.json`))), core = pack('core'), code = e => [...e].map(c => c.codePointAt(0).toString(16).padStart(4, '0')).join('-');
  for (const e of [...outline.flatMap(t => t.units.map(u => u.icon)), '📖', '🏆', '🥇', '🎉', '💪', '⭐']) assert.ok(core[code(e)], e);
  themes.forEach((us, i) => {
    const p = { ...core, ...pack(i + 1) };
    for (const u of us) for (const e of [...[u.lead.pic, u.story.pic, ...u.pics.flat().map(x => x.pic)].flatMap(x => x.o.split(';').map(y => y.trim().split(' ')[0])), ...u.dialogues.flatMap(d => Object.values(d.face))]) assert.ok(p[code(e)], `${u.id} ${e}`);
  });
});

test('voice files match their index', () => {
  let clips = 0;
  for (let n = 0; n <= 16; n++) for (const [pack, rows] of Object.entries(JSON.parse(fs.readFileSync(`data/voice${n}.json`, 'utf8')))) {
    assert.equal(fs.statSync(`voice/${pack}.mp3`).size, rows.reduce((a, r) => a + r[1], 0), pack);
    clips += rows.length;
  }
  assert.ok(clips > 1500);
});
