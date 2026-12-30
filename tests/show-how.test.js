// Taught before it is asked: every movement is shown once by the thing itself (js/show-how.js), and the writing pad draws a character's strokes first
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { HOW, path, seen, learned } from '../js/show-how.js';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), src = Object.fromEntries(['player', 'touch', 'meet', 'album', 'wall', 'camp'].map(f => [f, read(`js/${f}.js`)])), all = Object.values(src).join('\n');
const PLAIN = new Set(['begin', 'arrive', 'show', 'word', 'write', 'name', 'from', 'wall', 'page', 'gram', 'pairs', 'spell', 'type', 'story', 'dialogue', 'meaning', 'listen', 'gist', 'cloze', 'gq', 'caption', 'picword', 'question', 'hear']);   // read, or pressed like any button; write has its strokes
test('every step of both courses is a plain press or has its showing', () => {
  const camp = JSON.parse(read('data/camp.json')).chapters.filter(c => c.stops), q = [...camp.flatMap(c => c.stops.flatMap(s => s.q)), ...Object.values(JSON.parse(read('data/theme1.json')).units[0].design.q).flat()];
  for (const t of new Set(q.map(s => s.type))) assert.ok(PLAIN.has(t) || HOW[t], t);
  for (const k of new Set(Object.values(HOW))) assert.ok(k === 'tune' ? all.includes("seen('tune')") : all.includes(`showHow('${k}'`), k);
});
test('the showing starts and ends where the thing stands, and is over in two seconds', () => {
  assert.equal(path(0), 0); assert.equal(path(.65), 1); assert.equal(path(1), 0); for (let t = 0; t < 1; t += .01) assert.ok(path(t) >= 0 && path(t) <= 1);
  const s = read('js/show-how.js'); assert.ok(+s.match(/ms = (\d+)/)[1] <= 2000 && +s.match(/turns > 1 \? (\d+)/)[1] <= 1000); for (const m of all.matchAll(/turns: (\d)/g)) assert.ok(+m[1] <= 2);
});
test('once for each learner', () => { const m = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } } }); assert.ok(!seen('pull')); learned('pull'); learned('pull'); learned('flick'); assert.ok(seen('pull') && seen('flick') && !seen('wait')); assert.equal(m['yunhai.shown'], 'pull flick'); });
test('a character is drawn before it is first written, in every stage', () => { assert.match(src.player, /if \(sg === 'trace' \|\| !shown\(\)\.has\(cs\[at\]\)\)[^\n]*demo\(\)/); });
test('HSK 1: no line is asked for aloud before it was heard, and no step asks for typing on a phone keyboard', () => {
  const D = JSON.parse(read('data/camp.json')), W = {}, heard = new Set(), p = s => s.t.join('').replace(/[，。！？]/g, ''), hear = s => s && heard.add(typeof s === 'string' ? s.replace(/[，。！？]/g, '') : p(s)), bad = [];
  for (const c of D.chapters.filter(c => c.stops)) { for (const w of c.words) W[w.k] = w; for (const s of c.stops) for (const q of s.q) {
    const w = W[q.k]; if (q.type === 'speak' && !heard.has(p(q.s))) bad.push(`${s.t}: ${p(q.s)}`); if (w && ['word', 'listen', 'meaning', 'gist', 'spell'].includes(q.type)) { hear(w.w); hear(w.s); }
    if (q.type === 'order') hear(q.s); if (q.type === 'wait') { hear(q.hear); q.o.forEach(o => { hear(o.s); hear(o.r); }); } if (q.type === 'wheel') q.o.forEach(o => hear(o.s)); if (q.type === 'slot') { hear(c.slots[q.n].qs); c.slots[q.n].o.forEach(o => hear(o[3])); } if (q.type === 'chain') q.of.forEach(o => hear(o.z)); if (q.type === 'add') { hear(q.a); hear(q.b); }
  } }
  assert.deepEqual(bad, []); assert.match(src.player, /run\.u\.camp \? '' : `<button class="round kb"/);
});
