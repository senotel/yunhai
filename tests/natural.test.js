import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.addEventListener ||= () => {}; globalThis.localStorage ||= { getItem: () => null, setItem() {} };
const { PAIRS, TRAILS, trailSteps, noteFor, trailsOf } = await import('../js/natural.js'), { state } = await import('../js/store.js');
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url))), han = s => s.replace(/[^\p{Script=Han}]/gu, ''), text = s => s.t.join('');
const all = Object.entries(TRAILS).flatMap(([u, l]) => l.map(t => [u, t]));

test('every line has pinyin for every character and an English meaning; the reason is short and never calls anything wrong', () => {
  for (const [k, p] of Object.entries(PAIRS)) {
    for (const s of [p.x, p.n]) { s.t.forEach((t, i) => { const c = [...han(t)].length; assert.equal(c ? (s.p[i].match(/[aāáǎàeēéěèiīíǐìoōóǒòuūúǔùüǖǘǚǜ]+/gi) || []).length : 0, c && t.endsWith('儿') ? c - 1 : c, `${k}: ${t} ${s.p[i]}`); }); assert.ok(s.e, k); }
    assert.ok(p.key.every(t => p.n.t.includes(t)), k); assert.ok(p.why.length < 170, k + ' is long'); assert.doesNotMatch(p.why, /wrong|incorrect|nobody|never say/i); assert.equal(new Set([p.n.e, ...p.not]).size, 3, k);
  }
});
test('Side Trails leave from a stop that is there, never do one thing twice running, and one choice fits', () => {
  const camp = J('data/camp.json');
  for (const [u, t] of all) {
    if (u[0] === 'b') assert.ok(camp.chapters[u.slice(1) - 1].stops.some(s => s.n === t.at), u + t.at);
    for (const quiet of [false, true]) { const q = trailSteps(t, x => [...x], quiet); assert.ok(q.length >= 5 && q.length <= 8); q.forEach((s, i) => { assert.notEqual(s.type, q[i - 1]?.type, `${u}.${t.n}`); if (s.type === 'moment') { assert.equal(new Set(s.opts.map(text)).size, 3); assert.ok(s.opts.some(o => text(o) === text(PAIRS[s.n].n))); } if (quiet) assert.notEqual(s.type, 'overhear'); }); }
  }
});
test('every line of a Side Trail has a recording, at normal speed and slow', () => {
  const have = new Set(); for (let n = 0; n < 20; n++) for (const rows of Object.values(J(`data/voice${n}.json`))) for (const r of rows) if (r[1] && r[2] !== -1) have.add(r[0]);
  for (const p of Object.values(PAIRS)) for (const s of [p.x, p.n]) for (const k of ['', '~']) assert.ok(have.has(k + text(s)), k + text(s));
});
test('the everyday line comes only with the switch on', () => {
  state.opt.nat = undefined; assert.equal(noteFor('再见！'), null); assert.equal(trailsOf({ id: 'b1' }).length, 0);
  state.opt.nat = true; assert.equal(noteFor('再见！'), PAIRS.bye); assert.equal(noteFor('老师'), null); assert.equal(trailsOf({ id: 'b1' }).length, 2); state.opt.nat = undefined;
});
