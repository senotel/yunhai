// Chapters 2 to 96 of Summit HSK 5 (content/summit, tools/design.mjs): every stop, as it is really dealt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stepsFor, asks, isPunct } from '../js/exercises.js';
import { kind } from '../js/vary.js';
const R = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url))), list = Object.values(R('data/words.json')), byKey = Object.fromEntries(list.map(w => [w.k, w]));
const outline = R('data/outline.json').flatMap(t => t.units), points = new Set(R('data/grammar.json').points.map(p => p.id)), rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647, say = s => s.t.join('');
const bad = { lost: [], twice: [], early: [], line: [], point: [] }, met = new Set(list.filter(w => w.u === 't1u1').map(w => w.k)); let stops = 0, steps = 0;
for (let th = 1; th <= 16; th++) {
  const theme = R(`data/theme${th}.json`), pool = list.filter(w => w.th === th), drawn = new Set(Object.keys(R(`data/strokes${th}.json`)));
  for (const unit of theme.units) {
    if (unit.id === 't1u1') continue; const u = outline.find(x => x.id === unit.id), plan = unit.design = R(`data/summit/${unit.id}.json`);
    for (const n of u.nodes) {
      if (n.n === 'v') continue; const id = unit.id + '.' + n.n, q = stepsFor(n.n, unit, byKey, { pool, audio: true, strokes: drawn, rnd: rnd(7) }); stops++; steps += q.length;
      if (q.length !== plan.q[n.n].length) bad.lost.push(`${id} ${q.length} of ${plan.q[n.n].length}: ${plan.q[n.n].map(s => s.type).filter((t, i) => t !== q[i]?.type)[0]}`);
      q.forEach((s, i) => {
        if (i && !['word', 'gram'].includes(s.type) && kind(s) === kind(q[i - 1])) bad.twice.push(`${id} ${i}: ${q[i - 1].type} ${s.type}`);
        if (s.type === 'word') met.add(s.k); else if (s.k && !met.has(s.k)) bad.early.push(`${id} ${i}: ${s.type} ${s.k}`);
        if (s.gid && !points.has(s.gid)) bad.point.push(`${id} ${s.gid}`);
        const look = x => { if (Array.isArray(x)) x.forEach(look); else if (x && typeof x === 'object' && !x.w?.k) { if (Array.isArray(x.t) && x.p) { if (x.t.length !== x.p.length || !x.e || x.t.some((t, j) => !x.p[j] !== isPunct(t))) bad.line.push(`${id} ${s.type}: ${say(x)}`); } else Object.entries(x).forEach(([k, v]) => k !== 'w' && look(v)); } }; look(s);
      });
    }
  }
}
test('there are 95 chapters with their stops', () => { assert.ok(stops > 500 && steps > 6000, stops + ' ' + steps); assert.equal(list.filter(w => !met.has(w.k)).length, 0, list.filter(w => !met.has(w.k)).slice(0, 9).map(w => w.k + w.u).join(' ')); });
for (const [k, why] of Object.entries({ lost: 'no step is lost', twice: 'never the same activity twice in a row', early: 'taught before it is asked', line: 'every line has its pinyin and its English', point: 'every grammar point has its card' })) test(why, () => assert.equal(bad[k].length, 0, bad[k].length + '\n' + bad[k].slice(0, 25).join('\n')));
