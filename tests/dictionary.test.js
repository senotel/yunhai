// The dictionary: every HSK word is there at its level, search finds what people type, and every sentence contains its word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { LEVELS, credits, ready, quick, kinds, core, search, entry, browse, segment, levelOf, useReader } from '../js/dictionary.js';
const ROOT = new URL('../', import.meta.url), DIR = new URL('data/dict/', ROOT);
const text = f => readFileSync(new URL(f, DIR), 'utf8');
useReader(async f => JSON.parse(text(f)));
await ready();
const top = async (q, o) => (await search(q, o)).hits[0]?.w;
const words = async (q, o) => (await search(q, o)).hits.map(h => h.w);

test('levels carry a count and add up to a whole dictionary', () => {
  assert.deepEqual(LEVELS.map(l => l.name), ['HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6', 'HSK 7 to 9', 'Beyond HSK']);
  assert.ok(LEVELS.every(l => l.count > 0));
  assert.ok(LEVELS.reduce((n, l) => n + l.count, 0) > 170000);
});
test('a word that is both pinyin and English shows both at the top', async () => {
  for (const [q, w] of [['he', '喝'], ['he', '他'], ['like', '喜欢'], ['man', '慢'], ['man', '男人'], ['fan', '饭'], ['fan', '扇子'], ['gun', '枪']]) { assert.ok((await words(q)).slice(0, 8).includes(w), `${q}: ${w}`); }
  assert.equal(await top('like'), '喜欢'); assert.equal(await top('women'), '女人'); assert.ok((await words('women')).slice(0, 6).includes('我们')); assert.ok((await words('keep someone company')).includes('陪伴'));
});
test('every HSK word typed in characters is the first result', async () => {
  const ws = [...new Set(readFileSync(new URL('content/hsk2026.tsv', ROOT), 'utf8').trim().split('\n').map(l => l.split('\t')).filter(r => /^\d/.test(r[0])).map(r => r[3].replace(/\d/g, '')))].filter(w => /^\p{Script=Han}+$/u.test(w)), miss = [];
  for (const w of ws) if (await top(w) !== w) miss.push(w);
  assert.deepEqual(miss, []);
});
test('every word of the official HSK list is in the dictionary at its level', async () => {
  const rows = readFileSync(new URL('content/hsk2026.tsv', ROOT), 'utf8').trim().split('\n').map(l => l.split('\t')).filter(r => /^\d/.test(r[0]));
  assert.ok(rows.length > 10900, 'rows ' + rows.length);
  const low = new Map();
  for (const r of rows) { const n = Math.min(7, parseInt(r[1])), w = r[3].replace(/\d/g, ''); if (!(low.get(w) <= n)) low.set(w, n); }   // 本1, 本2: the list numbers its homographs
  const miss = [];
  for (const [w, n] of low) if (await levelOf(w) !== n) miss.push(w + ' ' + n + '/' + await levelOf(w));
  assert.deepEqual(miss, []);
});
test('characters, simplified or traditional', async () => {
  assert.equal(await top('学习'), '学习'); assert.equal(await top('學習'), '学习');
  assert.equal((await search('学习')).kind, 'zh');
  assert.ok((await words('学')).includes('学生'));
});
test('pinyin with marks, numbers, spaces or nothing', async () => {
  for (const q of ['nihao', 'ni hao', 'ni3hao3', 'ni3 hao3', 'nǐ hǎo', 'nǐhǎo', 'NiHao']) assert.equal(await top(q), '你好', q);
  assert.equal(await top('lǜsè'), '绿色'); assert.equal(await top('lvse'), '绿色');
  assert.ok(!(await words('mai3')).slice(0, 1).includes('卖')); assert.equal(await top('mài'), '卖');
});
test('English, in British or American spelling', async () => {
  assert.equal(await top('colour'), await top('color'));
  assert.ok((await words('hospital')).slice(0, 3).includes('医院'));
  assert.ok((await words('happy')).slice(0, 6).includes('高兴'));
});
test('a typing mistake gets near matches, nonsense and an empty field get nothing', async () => {
  assert.ok((await search('nihoa')).near.some(h => h.w === '你好'));
  const none = await search(''); assert.deepEqual([none.kind, none.hits.length, none.near.length], ['', 0, 0]);
  assert.equal((await search('   ')).hits.length, 0);
  for (const q of ['<b>', '%', '(', '\\', '😀', 'a'.repeat(300)]) assert.ok(Array.isArray((await search(q)).hits), q);
});
test('level and limit are kept, and more says how many are left', async () => {
  const r = await search('to eat', { level: [1, 2], limit: 5 });
  assert.ok(r.hits.length && r.hits.length <= 5 && r.hits.every(h => h.level <= 2));
  const a = await search('shi', { limit: 3 }); assert.equal(a.hits.length, 3); assert.ok(a.more > 0);
});
test('readings of the same characters stay apart', async () => {
  const x = await entry('行', 'xíng'), h = await entry('行', 'háng');
  assert.equal(x.p, 'xíng'); assert.equal(h.p, 'háng'); assert.ok(x.others.some(o => o.p === 'háng'));
  assert.equal((await entry('學習')).w, '学习'); assert.equal(await entry('没有这个词呀呀'), null);
});
test('browse goes through a level without gaps', async () => {
  for (const l of LEVELS) {
    const a = await browse(l.n, 0, 20), b = await browse(l.n, 10, 20);
    assert.equal(a.total, l.count); assert.deepEqual(a.hits.slice(10), b.hits.slice(0, 10)); assert.ok(a.hits.every(h => h.level === l.n));
  }
  assert.equal((await browse(1, 999999, 5)).hits.length, 0);
});
test('a sentence is cut into words and nothing is lost', async () => {
  const s = '我昨天在图书馆学习汉语。', r = await segment(s);
  assert.equal(r.map(x => x.w).join(''), s); assert.ok(r.some(x => x.w === '图书馆'));
});
test('entries of HSK 1 to 4: meanings, sentences in the app\'s own shape, and the word in each', async () => {
  let n = 0;
  for (const l of [1, 2, 3, 4, 5]) for (const h of (await browse(l, 0, 5000)).hits) {
    const e = await entry(h.w, h.p), id = h.w + ' ' + h.p;
    assert.ok(e && e.p === h.p, id); assert.ok(e.senses.length, id + ' has no meaning');
    assert.equal(new Set(e.senses.map(s => s.g + s.kind)).size, e.senses.length, id + ' repeats a meaning');
    for (const s of e.senses) {
      assert.ok(s.g.trim(), id); assert.ok(s.x.length <= 2, id);
      for (const x of s.x) {
        n++; assert.equal(x.t.length, x.p.length, id); assert.ok(x.e.trim(), id);
        assert.ok(['course', 'tatoeba', 'wiktionary', 'own'].includes(x.src), id);
        if (x.i >= 0) assert.equal(x.t[x.i], h.w, id + ': ' + x.t.join(''));
        x.t.forEach((w, i) => assert.equal(/[\u3400-\u9fff]/.test(w), !!x.p[i], id + ': ' + x.t.join(' ')));
      }
    }
  }
  assert.ok(n > 4000, 'sentences ' + n);
});
test('our own sentences and meanings are used, and hold no template or empty text', async () => {
  const own = JSON.parse(readFileSync(new URL('content/dict-own.json', ROOT), 'utf8')), seen = new Set();
  for (const [k, by] of Object.entries(own)) {
    const [w, ...p] = k.split(' '), e = await entry(w, p.join(' ')); assert.ok(e, k);
    for (const [g, xs] of Object.entries(by)) for (const [zh, en] of xs) {
      assert.ok(zh.includes(w), k + ': ' + zh); assert.match(zh, /[。！？”]$/, zh); assert.match(en, /[.!?”’]$/, en); assert.ok(!en.includes('\u2014'), en);
      assert.ok(!seen.has(k + zh), zh); seen.add(k + zh);
    }
  }
  assert.ok(seen.size > 900);
});
test('the first load stays small, and the shards too', () => {
  const kb = f => gzipSync(text(f)).length / 1024;
  assert.ok(kb('c0.json') < 170, 'c0: ' + kb('c0.json')); assert.ok(kb('index.json') < 1300, 'index: ' + kb('index.json'));
  let all = 0; for (const f of readdirSync(DIR, { recursive: true })) { const s = statSync(new URL(f, DIR)); if (s.isFile()) { all += s.size; assert.ok(s.size < 3e6, f); } }
  assert.ok(all < 40e6, 'all ' + all);
});
test('the sources are credited', () => {
  for (const s of ['CC-CEDICT', 'Wiktionary', 'Tatoeba', 'CC BY-SA 4.0', 'Leipzig']) assert.ok(credits.join(' ').includes(s), s);
});
test('the commonest words answer at once, and agree with the whole dictionary', async () => {
  for (const [q, w] of [['friend', '朋友'], ['pengyou', '朋友'], ['péngyou', '朋友'], ['學習', '学习'], ['学', '学'], ['to eat', '吃']]) { assert.equal(quick(q)[0].w, w, q); assert.equal((await search(q)).hits[0].w, w, q); }
  let same = 0, n = 0; for (const q of ['happy', 'economy', 'shi', 'xuexi', 'water', 'to run', 'mai', 'tian', 'book', '天', 'doctor', 'cheap']) { n++; same += quick(q).slice(0, 8).some(h => h.id === null) ? 0 : +((await search(q)).hits[0].id === quick(q)[0].id); }
  assert.ok(same >= n - 3, same + ' of ' + n);
});
test('the version in the address is the one of the data', () => {
  const h = createHash('sha1'); for (const f of readdirSync(DIR, { recursive: true }).map(String).filter(f => f.endsWith('.json')).sort((a, b) => a < b ? -1 : 1)) { h.update(f); h.update(readFileSync(new URL(f, DIR))); }
  assert.ok(readFileSync(new URL('js/dictionary.js', ROOT), 'utf8').includes(`VERSION = '${h.digest('hex').slice(0, 8)}'`), 'run tools/dict_fast.py');
});

test('three parts: characters, pinyin and English keep to themselves, and the likelier one is guessed', async () => {
  await core(true); const top = (q, k) => quick(q, 5, k).map(h => h.w);
  assert.equal(top('women', 'pinyin')[0], '我们'); assert.ok(!top('women', 'en').includes('我们'));
  for (const [q, k] of [['water', 'en'], ['happy', 'en'], ['learn chinese', 'en'], ['nihao', 'pinyin'], ['women', 'en'], ['he', 'en'], ['hen', 'pinyin'], ['hǎo', 'pinyin'], ['hao3', 'pinyin'], ['shi', 'pinyin']]) assert.equal(kinds(q).guess, k, q);
  assert.equal(kinds('can').pinyin, 2); assert.equal(kinds('can').en, 2);
  const p = await search('can', { kind: 'pinyin' }), e = await search('can', { kind: 'en' });
  assert.ok(p.hits.every(h => /^c[aāáǎà]n/i.test(h.p) || /c[aāáǎà]n/i.test(h.p))); assert.ok(e.hits.slice(0, 5).some(h => h.w === '能')); assert.ok(!(await search('water', { kind: 'pinyin' })).hits.length);
});
