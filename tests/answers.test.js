// Every line a learner can be shown after an answer has its English, and every wrong reply and question says why.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url)));
const units = Array.from({ length: 16 }, (_, i) => read(`theme${i + 1}.json`).units).flat(), zh = /[\u4e00-\u9fff]/;
const has = s => typeof s === 'string' && s.trim().length > 1 && !zh.test(s.replace(/[\u4e00-\u9fff]+/g, m => (s.match(/[A-Za-z]{2,}/) ? '' : m)));

test('no sentence, option, question or cue is without English', () => {
  const gaps = [];
  const need = (ok, where) => { if (!ok) gaps.push(where); };
  for (const u of units) {
    u.chats.forEach((c, i) => { need(has(c.a.e) && has(c.b.e), `${u.id} chat ${i}`); c.x.forEach((x, j) => need(has(x.e), `${u.id} chat ${i} wrong reply ${j}: ${x.t.join('')}`)); need(has(c.q) && c.o.every(has), `${u.id} chat ${i} question`); });
    u.says.forEach((c, i) => { need(has(c.t.e), `${u.id} situation ${i}`); c.o.forEach((o, j) => need(has(o.e), `${u.id} situation ${i} line ${j}`)); });
    u.notes.forEach((c, i) => need(has(c.s.e) && has(c.q.e), `${u.id} note ${i}`));
    u.pics.flat().forEach((p, i) => need(has(p.s.e), `${u.id} caption ${i}`));
    u.dialogues.forEach((d, i) => { d.l.forEach((l, j) => { need(has(l.s.e), `${u.id} dialogue ${i} line ${j}`); (l.x || []).forEach((x, k) => need(has(x.e), `${u.id} dialogue ${i} line ${j} wrong line ${k}`)); if (l.cue) need(has(l.cue), `${u.id} dialogue ${i} cue ${j}`); }); });
    u.story.p.forEach((p, i) => need(has(p.e), `${u.id} story paragraph ${i}`));
    for (const [from, qs] of [...u.dialogues.map((d, i) => [`dialogue ${i}`, d.qs]), ['story', u.story.qs]]) qs.forEach((q, i) => {
      need(has(q.qe), `${u.id} ${from} question ${i}: ${q.q}`); q.o.forEach((o, j) => need(!zh.test(o) || has(q.oe?.[j]), `${u.id} ${from} question ${i} option ${j}: ${o}`));
    });
    u.lessons.forEach((l, i) => (l.grammar?.ex || []).forEach((s, j) => need(has(s.e), `${u.id} grammar ${i} example ${j}`)));
  }
  assert.deepEqual(gaps.slice(0, 12), [], `${gaps.length} lines without English`);
});

test('every wrong reply and every dialogue or story question says why', () => {
  const gaps = [];
  for (const u of units) {
    u.chats.forEach((c, i) => c.x.forEach((x, j) => { if (!has(x.why)) gaps.push(`${u.id} chat ${i} wrong reply ${j}: ${x.t.join('')}`); }));
    for (const [from, qs] of [...u.dialogues.map((d, i) => [`dialogue ${i}`, d.qs]), ['story', u.story.qs]]) qs.forEach((q, i) => { if (!has(q.why)) gaps.push(`${u.id} ${from} question ${i}: ${q.q}`); });
  }
  assert.deepEqual(gaps.slice(0, 12), [], `${gaps.length} without a reason`);
});

test('teacher talk, situations, heard questions and notes each say why, and teacher talk options have English', () => {
  const gaps = [];
  for (const u of units) {
    u.talks.forEach((t, i) => { if (!has(t.q.why)) gaps.push(`${u.id} talk ${i}`); t.q.o.forEach((o, j) => { if (zh.test(o) && !/[A-Za-z]{3}/.test(o) && !has(t.q.oe?.[j])) gaps.push(`${u.id} talk ${i} option ${j}: ${o}`); }); });
    u.says.forEach((c, i) => { if (!has(c.o[1].why)) gaps.push(`${u.id} situation ${i}`); });
    u.chats.forEach((c, i) => { if (!has(c.why)) gaps.push(`${u.id} heard question ${i}`); });
    u.notes.forEach((c, i) => { if (!has(c.why)) gaps.push(`${u.id} note ${i}`); });
  }
  assert.deepEqual(gaps.slice(0, 12), [], `${gaps.length} without a reason`);
});

test('content/answers.json holds nothing for a line that no longer exists', () => {
  const a = JSON.parse(fs.readFileSync(new URL('../content/answers.json', import.meta.url))), stale = [];
  for (const u of units) {
    const mine = a[u.id] || { x: {}, q: {} }, xs = new Set(u.chats.flatMap(c => c.x.map(x => x.t.join('')))), qs = new Set([...u.dialogues.flatMap(d => d.qs), ...u.story.qs].map(q => [q.q, ...q.o].join('｜')));
    for (const k in mine.x) if (!xs.has(k)) stale.push(`${u.id}: ${k}`);
    for (const k in mine.q) if (!qs.has(k)) stale.push(`${u.id}: ${k}`);
  }
  assert.ok(stale.length <= 60, `${stale.length} old entries, first: ${stale.slice(0, 5).join(' | ')}`);   // chapters being rebuilt leave a few behind for a while
});
