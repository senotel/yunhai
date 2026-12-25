import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLex } from '../js/cloud-lex.js';
import { read, cues, join, study, cover, build, title, clock } from '../js/film.js';
const lex = parseLex(readFileSync(new URL('../data/cloud-lex.txt', import.meta.url), 'utf8')), knows = (w, lv) => lv < 5;
const SRT = '1\r\n00:00:01,000 --> 00:00:03,000\r\n<i>你知道这个秘密吗？</i>\r\nDo you know this secret?\r\n\r\n2\r\n00:00:04,000 --> 00:00:06,500\r\n李明：他昨天逃跑了 没人知道\r\nHe ran away yesterday.\r\n\r\n3\r\n00:01:00,000 --> 00:01:02,000\r\n2024\r\n\r\n4\r\n00:01:04,000 --> 00:01:06,000\r\n字幕组 www.example.com\r\n';
test('subtitles: srt with two languages, tags, a speaker and credits', () => {
  const c = cues(SRT); assert.equal(c.length, 2); assert.equal(c[0].zh, '你知道这个秘密吗？'); assert.equal(c[0].en, 'Do you know this secret?'); assert.equal(c[1].zh, '他昨天逃跑了，没人知道'); assert.equal(c[1].to, 6.5);
});
test('subtitles: ass and vtt', () => {
  const a = cues('[Events]\nDialogue: 0,0:00:01.00,0:00:02.00,Default,,0,0,0,,{\\an8}你好，朋友\\NHello, friend\nDialogue: 0,0:01:01.00,0:01:02.00,CN,,0,0,0,,再见\nDialogue: 0,0:01:01.00,0:01:02.00,EN,,0,0,0,,Goodbye');
  assert.deepEqual(a.map(x => [x.zh, x.en, x.at]), [['你好，朋友', 'Hello, friend', 1], ['再见', 'Goodbye', 61]]);
  assert.equal(cues('WEBVTT\n\n00:05.000 --> 00:07.000 align:start\n你来了')[0].at, 5);
});
test('subtitles: a script with no times', () => { const c = cues('你好\nHello\n再见'); assert.deepEqual(c.map(x => [x.zh, x.en]), [['你好', 'Hello'], ['再见', '']]); });
test('subtitles: older encodings', () => {
  assert.equal(read(Uint8Array.from([0xc4, 0xe3, 0xba, 0xc3, 0xa3, 0xac, 0xce, 0xd2, 0xca, 0xc7])), '你好，我是');
  assert.equal(read(Uint8Array.from([0xa7, 0x41, 0xa6, 0x6e, 0xa7, 0xda, 0xac, 0x4f])), '你好我是'); assert.equal(read(Uint8Array.from([0xff, 0xfe, 0x60, 0x4f])), '你');
});
test('subtitles: the English file is matched by name and time', () => {
  const eps = join([{ name: 'Show.S01E02.en.srt', text: '1\n00:00:01,100 --> 00:00:03,000\nTwo' }, { name: 'Show.S01E01.en.srt', text: '1\n00:00:01,100 --> 00:00:03,000\nOne' }, { name: 'Show.S01E01.zh.srt', text: '1\n00:00:01,000 --> 00:00:03,000\n第一' }, { name: 'Show.S01E02.zh.srt', text: '1\n00:00:01,000 --> 00:00:03,000\n第二' }]);
  assert.deepEqual(eps.map(e => e.cues[0].en), ['One', 'Two']); assert.equal(title('My.Show.S01E01.zh.srt'), 'My Show'); assert.equal(clock(3725), '1:02:05');
});
test('the course: new words only, in the order of the film, each with its own line', () => {
  const st = study(join([{ name: 'a.srt', text: SRT }]), lex, knows), ws = st.words.map(w => w.w); assert.ok(ws.includes('秘密') && ws.includes('逃跑')); assert.ok(!ws.includes('知道'));
  const [now, then] = cover(st, st.words); assert.ok(now < then && then <= 100);
  const b = build(st, st.words); assert.equal(b.lessons[0].words[0], '秘密');
  for (const w of b.words) for (const l of w.lines) { assert.equal(l.t[l.i], w.w); assert.equal(l.t.length, l.p.length); }
});
