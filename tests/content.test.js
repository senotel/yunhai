import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stepsFor, placeable, isPunct, NODES, PIT } from '../js/exercises.js';
const at = p => new URL('../' + p, import.meta.url), read = f => JSON.parse(fs.readFileSync(at('data/' + f)));
const words = read('words.json'), byKey = Object.fromEntries(words.map(w => [w.k, w])), outline = read('outline.json');
const themes = Array.from({ length: 16 }, (_, i) => read(`theme${i + 1}.json`).units), units = themes.flat();
const ink = Array.from({ length: 16 }, (_, i) => new Set(Object.keys(read(`strokes${i + 1}.json`))));
const okSentence = s => { assert.equal(s.t.length, s.p.length); s.t.forEach((t, i) => { if (/\p{Script=Han}/u.test(t)) assert.ok(s.p[i], `${t} has no pinyin`); }); assert.ok(s.e); };

test('1,600 distinct words, each taught once, in 96 units', () => {
  assert.equal(words.length, 1600);
  assert.equal(units.length, 96);
  const taught = units.flatMap(u => u.lessons.flatMap(l => l.words));
  assert.equal(taught.length, 1600);
  assert.equal(new Set(taught).size, 1600);
  for (const w of words) { assert.equal(w.s.t[w.s.i], w.w); assert.equal(w.x.length, w.xp.length); assert.ok(w.xp.every(Boolean)); }
});
test('units follow the Main Course 2.0 order', () => {
  assert.equal(NODES.map(n => n.type).join(' '), 'lesson lesson practice practice pictures lesson lesson practice practice pictures review review talk talk talk dialogue');
  assert.equal(PIT.map(n => n.type).join(' '), 'story speaking cards');
});
test('every step of every unit is answerable, normal and gold', () => {
  units.forEach((u, i) => {
    const th = Math.floor(i / 6), pool = words.filter(w => w.th === th + 1);
    for (const gold of [false, true]) for (const n of [...NODES.map(n => n.n), 's', 'k', ...(u.chars.length ? ['c'] : [])]) {
      const q = stepsFor(n, u, byKey, { pool, audio: true, strokes: ink[th], gold });
      assert.ok(q.length, `${u.id}.${n} is empty`);
      for (const s of q) {
        const w = byKey[s.k], where = `${u.id}.${n} ${s.type}`;
        if (s.type === 'meaning') { assert.equal(new Set(s.opts).size, 4, where); assert.ok(s.opts.includes(w.g), where); }
        if (s.type === 'listen') { assert.equal(new Set(s.opts).size, 4, where); assert.ok(s.opts.includes(w.w), where); }
        if (s.type === 'cloze') assert.equal(new Set(s.opts).size, 3, where);
        if (s.type === 'slot') assert.ok(placeable(w), where);
        if (s.type === 'match') { const ws = s.ks.map(k => byKey[k]); assert.ok(ws.length >= 3, where); assert.equal(new Set(ws.map(w => w.g)).size, ws.length, where); }
        if (s.type === 'write') assert.ok(ink[th].has(s.c), where);
        if (s.type === 'build') { const need = s.s.t.filter((t, i) => !isPunct(t) && !s.fixed.includes(i)), have = [...s.tiles]; assert.ok(need.length, where); for (const t of need) { const j = have.indexOf(t); assert.ok(j >= 0, where); have.splice(j, 1); } }
        if (s.type === 'join') { const c = u.chars[s.n]; assert.ok(s.tiles.includes(c.a) && s.tiles.includes(c.b), where); }
        if (s.type === 'kin') assert.equal(new Set(s.opts).size, s.opts.length, where);
      }
    }
  });
});
test('every sentence has pinyin and English, every question an answer', () => {
  for (const u of units) {
    [...u.pics.flat().map(p => p.s), ...u.talks.flatMap(t => t.ex.map(x => x.s)), ...u.dialogues.flatMap(d => d.l.map(x => x.s)), ...u.story.p, ...u.lessons.flatMap(l => l.grammar?.ex || [])].forEach(okSentence);
    for (const q of [...u.talks.map(t => t.q), ...u.dialogues.flatMap(d => d.qs), ...u.story.qs]) { assert.ok(q.o[q.a]); assert.equal(new Set(q.o).size, q.o.length); }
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
