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
