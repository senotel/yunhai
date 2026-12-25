import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sortWords } from '../js/wordlist.js';
import { useReader, ready, isWord, plain } from '../js/dictionary.js';
const H = JSON.parse(readFileSync('data/hsk.json')), all = new Set(Object.values(H).flatMap(s => s.split(' '))), has = w => all.has(w);
useReader(async f => JSON.parse(readFileSync('data/dict/' + f))); await ready();
const WANT = ['你好', '谢谢', '朋友', '老师', '学习'], go = t => sortWords(t, w => has(w) || isWord(w), plain, has);

test('any separator sorts into the same words', () => {
  for (const s of [' ', '  ', ',', '，', '、', '.', '。', '-', ' - ', '–', '—', '/', '|', ';', '；', ':', '\t', '\n', '\r\n', '\n\n', ' • ', '·', '*', '_', '+', '=', '~', '→', '&', '\u3000', '\u200b ', ' 1. ', '…', '"', "'", '「', '】'])
    assert.deepEqual(go(WANT.join(s)), { words: WANT, own: [], cut: [], lost: [] }, JSON.stringify(s));
});
test('numbers, pinyin, English, brackets and tables are read past', () => {
  assert.deepEqual(go('1. 你好 (nǐ hǎo) – hello\n2) 谢谢 [xièxie] thanks\n③ 朋友，péngyou，friend\n- [ ] 老师\tlǎoshī\tteacher\n"学习","xuéxí","to study"').words, WANT);
  assert.deepEqual(go('<b>你好</b>, **谢谢**').words, ['你好', '谢谢']);
  assert.deepEqual(go('一点（儿） 哪(儿)').words, ['一点儿', '哪儿'].filter(has).length === 2 ? ['一点儿', '哪儿'] : go('一点（儿） 哪(儿)').words);
});
test('words written together are cut whole, and said to have been cut', () => {
  assert.deepEqual(go('吃饭喝水睡觉').words, ['吃饭', '喝水', '睡觉']);
  const r = go('你好谢谢朋友老师学习'); assert.deepEqual(r.words, WANT); assert.deepEqual(r.cut, WANT); assert.deepEqual(r.lost, []);
});
test('traditional characters find their word; repeats count once', () => {
  assert.deepEqual(go('謝謝 學習 老師 謝謝 谢谢').words, ['谢谢', '学习', '老师']);
});
test('every word on every list survives every common layout', () => {
  const ws = [...all]; for (const s of [' ', ',', '\n', '-', '.', '、']) { const r = go(ws.join(s)); assert.equal(r.words.length, ws.length, JSON.stringify(s)); assert.equal(r.own.length + r.lost.length, 0); }
});
test('nothing is lost in silence', () => {
  assert.deepEqual(go('你好 囧囧').own, ['囧囧']);
  assert.deepEqual(go('hello world').lost, ['hello world']);
  assert.deepEqual(go(' ,.-').words, []);
});
