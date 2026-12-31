// The pinyin above a sentence says what is heard: one spelling per word, 一 and 不 as spoken, light 过, the right reading of 脏, 教, 切…
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { parseLex } from '../js/cloud-lex.js';
import { segment } from '../js/cloud-analyze.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('the finishing step has nothing left to change in the published data', t => {
  const r = spawnSync('python3', [new URL('../tools/spoken.py', import.meta.url).pathname, 'check'], { encoding: 'utf8' });
  if (r.error) return t.skip('no python here');
  assert.match(r.stdout, /^0 readings changed/, r.stdout.slice(0, 600));
});
test('readings that were once wrong stay right', () => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].flatMap(n => ['data/theme', 'data/more', 'data/lib/'].map(d => JSON.parse(read(`${d}${n}.json`)))), seen = {};
  const walk = n => { if (Array.isArray(n)) { if (Array.isArray(n[0]) && Array.isArray(n[1]) && n[0].length === n[1].length) note(n[0], n[1]); n.forEach(walk); } else if (n && typeof n === 'object') { if (Array.isArray(n.t) && Array.isArray(n.p)) note(n.t, n.p); Object.values(n).forEach(walk); } };
  const note = (t, p) => t.forEach((w, i) => { if (typeof w === 'string' && typeof p[i] === 'string' && p[i]) (seen[w] ||= new Set()).add(p[i].toLowerCase()); });
  all.forEach(walk);
  assert.deepEqual([...seen['谁']], ['shéi']); assert.deepEqual([...seen['脏']], ['zāng']); assert.deepEqual([...seen['熊猫']], ['xióngmāo']);
  assert.ok(!seen['都'].has('dū')); assert.ok(!seen['不会'].has('bùhuì')); assert.ok(!seen['一下'].has('yīxià'));
});
test('a line the learner types is read the same way', () => {
  const lex = parseLex(read('data/cloud-lex.txt')), p = s => segment(s, lex).map(t => t.p).filter(Boolean).join(' ');
  for (const [s, want] of [['不对', 'búduì'], ['他不去', 'tā bú qù'], ['我不吃', 'wǒ bù chī'], ['一张票', 'yì zhāng piào'], ['一次', 'yí cì'], ['一个', 'yíge'], ['九月一号', 'jiǔyuè yīhào'], ['看一看', 'kàn yi kàn']])
    assert.equal(p(s).replace(/ /g, '').replace('yígè', 'yíge'), want.replace(/ /g, ''), s);
});

test('every sentence an HSK 5 lesson, word page, picture or story can say has a recording', () => {
  const said = new Set(), want = new Map(), han = z => z.replace(/[^\u3400-\u9fff]/g, ''), key = z => z.replace(/ /g, '').replace(/[。]$/, '');
  for (let n = 0; n < 20; n++) for (const rows of Object.values(JSON.parse(read(`data/voice${n}.json`)))) for (const r of rows) said.add(key(r[0]));
  const walk = (x, from) => {
    if (Array.isArray(x)) return x.forEach(y => walk(y, from));
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x.t) && x.t.every(y => typeof y === 'string')) { const z = x.t.join('').replace(/ /g, ''); if (han(z).length > 3 && !/^…|_/.test(z)) want.set(key(z), from); }
    Object.values(x).forEach(y => walk(y, from));
  };
  for (const f of readdirSync(new URL('../data/summit', import.meta.url))) walk(JSON.parse(read('data/summit/' + f)), f);
  for (let n = 1; n < 17; n++) { walk(JSON.parse(read(`data/more${n}.json`)), 'more' + n); for (const u of JSON.parse(read(`data/theme${n}.json`)).units) { walk(u.pics, u.id); walk(u.story?.p, u.id); } }
  walk(JSON.parse(read('data/words.json')), 'words');
  assert.deepEqual([...want].filter(([z]) => !said.has(z)).map(x => x.join(' ')), []);
});

test('a character read in two ways has a recording of each reading', () => {
  const two = new Set(JSON.parse(read('data/voice0.json')).two.map(r => r[0]));
  for (const k of ['长|zhǎng', '长|cháng', '还|huán', '还|hái', '得|děi', '得|dé', '教|jiào', '倒|dǎo', '倒|dào', '种|zhòng', '行|háng', '只|zhī', '重|chóng', '脏|zāng']) assert.ok(two.has(k), k);
});

test('no recording is empty, and every pack is as long as its index says', () => {
  for (let n = 0; n < 18; n++) for (const [pack, rows] of Object.entries(JSON.parse(read(`data/voice${n}.json`)))) {
    assert.deepEqual(rows.filter(r => r[1] < 500).map(r => r[0]), [], pack);
    assert.equal(statSync(new URL(`../voice/${pack}.mp3`, import.meta.url)).size, rows.reduce((a, r) => a + r[1], 0), pack);
  }
});
