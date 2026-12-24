// Every word a learner can tap says what it means in that sentence (content/senses.json, tools/senses.py, js/core.js senseOf()).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TRAPS } from './_traps.js';
const root = new URL('..', import.meta.url).pathname, read = f => JSON.parse(readFileSync(root + f, 'utf8'));
const src = read('content/senses.json'), dict = read('data/dict.json'), words = read('data/words.json');
const han = /\p{Script=Han}/u, flat = p => (p || '').replace(/ /g, '');
const sents = new Map();
const walk = o => { if (Array.isArray(o)) return o.forEach(walk); if (!o || typeof o !== 'object') return; if (Array.isArray(o.t) && Array.isArray(o.p)) { const k = o.t.join(' '); if (!sents.has(k)) sents.set(k, o); } else Object.values(o).forEach(walk); };
readdirSync(root + 'data').filter(f => /^(theme|more)\d+\.json$/.test(f)).forEach(f => walk(read('data/' + f))); words.forEach(w => walk(w.s));
const course = new Map(words.map(w => [w.w, w])), list = t => { const d = dict[t]; return d == null ? (course.has(t) ? [['', course.get(t).g]] : []) : typeof d === 'string' ? [['', d]] : d.map(x => typeof x === 'string' ? ['', x] : x); };
const usual = (t, p) => 1 + Math.max(0, list(t).findIndex(([r]) => !r || r === flat(p)));
const at = (s, i) => s.m?.[i] || usual(s.t[i], s.p[i]), means = (s, i) => list(s.t[i])[at(s, i) - 1]?.[1];

test('every word of every sentence has a meaning, and one that exists', () => {
  for (const [k, s] of sents) s.t.forEach((t, i) => { if (han.test(t)) assert.ok(means(s, i), `${t} in “${k}” has no meaning: add it to content/senses.json`); });
});

test('every word with several meanings has been decided by a reader, never guessed', () => {
  const open = [];
  for (const [k, s] of sents) {
    const said = (src.in[k] || '').split(' ').filter(Boolean).map(x => [x.replace(/\d+$/, ''), +x.match(/\d+$/)[0]]), need = s.t.map((t, i) => [t, i]).filter(([t]) => Array.isArray(src.words[t]) && src.words[t].length > 1);
    if (said.length !== need.length || said.some(([t, n], j) => t !== need[j][0] || !src.words[t][n - 1] || n !== at(s, need[j][1]))) open.push(k);
  }
  assert.deepEqual(open.slice(0, 5), [], `${open.length} sentences to read: run python3 tools/senses.py, check each line, add it to content/senses.json and build again`);
});

test('the reading above a word is the reading of its meaning', () => {
  for (const [k, s] of sents) s.t.forEach((t, i) => { const r = list(t)[at(s, i) - 1]?.[0]; if (r) assert.equal(flat(s.p[i]), r, `${t} in “${k}”`); });
});

test('no dictionary jargon and nothing crude reaches a learner', () => {
  const bad = /archaic|variant|\bslang\b|vulgar|\bInternet\b|\bcoll\.|\bCL:|\babbr\b|old for|bound form|loanword|dialect|euphemis|\bsb\b|\bsth\b|classifier|boob|urinat|penis|\bcunt|fuck|\bfart|\bshit/;
  for (const t in dict) for (const [, g] of list(t)) { assert.ok(g && !bad.test(g), `${t}: ${g}`); assert.ok(g.length < 90, `${t}: too long to read in a glance: ${g}`); }
  for (const t in dict) for (const [, g] of list(t)) assert.ok(!/surname/.test(g) || src.words[t].length > 1 || /姓|贵|免贵|王|李|张|刘|林|周|赵/.test(t), `${t}: ${g}`);
});

test('a taught word means in its own sentence what its card says', () => {
  const key = g => new Set(g.toLowerCase().match(/[a-z]{3,}/g) || []), odd = new Set(['糟糕', '呀', '搞', '认', '为']); // read by hand: the same meaning in other words
  for (const w of words) { const g = means(w.s, w.s.i), a = key(w.g); assert.equal(w.s.t[w.s.i], w.w); if (!odd.has(w.w)) assert.ok(g === w.g || [...key(g)].some(x => a.has(x)), `${w.w}: the card says “${w.g}”, its sentence “${g}”`); }
});

// Hand-made traps: [part of a real sentence, word, what must be in its meaning, what must not]
test(`${TRAPS.length} traps`, () => {
  const all = [...sents.values()].map(s => [s.t.join(' '), s]);
  for (const [part, word, want] of TRAPS) {
    let n = 0;
    for (const [k, s] of all) for (let j = (' ' + k + ' ').indexOf(' ' + part + ' '); j >= 0; j = (' ' + k + ' ').indexOf(' ' + part + ' ', j + 1)) {
      const from = k.slice(0, j).split(' ').filter(Boolean).length, i = from + part.split(' ').indexOf(word); n++;
      assert.match(means(s, i) || '', want, `${word} in “${k}”`);
    }
    assert.ok(n, `no sentence has “${part}” any more: pick another`);
  }
});

// The characters on the back of a card: content/chars.json, tree() in tools/build.py
test('a character is explained as it sounds and means in that word', () => {
  const bare = p => p.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), flatten = p => p.toLowerCase().replace(/[ '’-]/g, '');
  const more = Object.fromEntries(readdirSync(root + 'data').filter(f => /^more\d+\.json$/.test(f)).map(f => [+f.match(/\d+/)[0], read('data/' + f).c]));
  for (const w of words) {
    const says = [...w.w].map(c => { const t = more[w.th][w.k + c] || more[w.th][c]; assert.ok(t?.m && t.p, `${w.w}: ${c} has no meaning`); for (const x of t.b || []) assert.ok(x[1] && x[2] || x[2], `${c}: ${x[0]}`); return t.p; });
    // syllable by syllable; a light syllable, 一, 不 and the r of 儿 may sound another way in the word
    const words1 = flatten(w.p), fit = (i, r) => i === says.length ? !r : [says[i], bare(says[i]), ...('一不'.includes(w.w[i]) ? ['yí', 'yì', 'bú'] : []), ...(w.w[i] === '儿' ? ['r'] : [])].some(s => r.startsWith(s) && fit(i + 1, r.slice(s.length)));
    assert.ok(fit(0, words1), `${w.w} ${w.p}: its characters say ${says.join(' ')}`);
  }
  const m = (k, c) => { const w = words.find(x => x.k === k); return (more[w.th][k + c] || more[w.th][c]).m; };
  for (const [k, c, want, not] of [['亲切', '切', /close/, /cut/], ['适当', '当', /right|suitable/, /act/], ['相册', '相', /photo/, /each/], ['成长', '长', /grow/, /long/], ['宿舍', '舍', /building/, /give up/], ['重复', '重', /again/, /heavy/], ['角色', '角', /role/, /corner/], ['好奇', '好', /like/, /good/], ['处a', '处', /get along/, /place/]]) { assert.match(m(k, c), want, k); assert.doesNotMatch(m(k, c), not, k); }
});

test('a meaning is a word or a phrase, never a single letter', () => {
  const d = read('data/dict.json');
  assert.deepEqual(Object.keys(d).filter(k => [d[k]].flat(2).some(g => g !== null && String(g).trim().length < 2 )), []);
});
