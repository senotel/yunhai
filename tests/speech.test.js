import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { split, target, spoken, readings, compare, figures, apart, write, match, SYLLABLES } from '../js/speech-text.js';
import { fbank, pitch, fit, free } from '../js/speech-dsp.js';
import { verdict, ID, V, finalIds, cutBase, syllables } from '../js/speech-judge.js';

const R = readings(fs.readFileSync(new URL('../speech/readings.txt', import.meta.url), 'utf8'));
const say = (t, p) => target(t, p).map(x => x.say);

test('pinyin is cut into as many syllables as there are characters', () => {
  assert.deepEqual(split("Xī'ān", 2).map(s => s.base + s.tone), ['xi1', 'an1']);
  assert.deepEqual(split('xiān', 1).map(s => s.base + s.tone), ['xian1']);
  assert.deepEqual(split("fāng'àn", 2).map(s => s.base + s.tone), ['fang1', 'an4']);
  assert.deepEqual(split('wánr', 2).map(s => s.base), ['wan', 'r']);
  assert.deepEqual(split("nǚ'ér", 2).map(s => s.base + s.tone), ['nv3', 'er2']);
  assert.equal(split('hǎ', 2), null);
  assert.equal(write('nv', 3), 'nǚ'); assert.equal(write('gui', 4), 'guì'); assert.equal(write('liu', 2), 'liú');
});
test('every line and word of the course can be checked', () => {
  let n = 0; const bad = [];
  const see = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x.t) && Array.isArray(x.p) && x.t.length === x.p.length && x.e) { n++; if (/[\u4e00-\u9fff]/.test(x.t.join('')) && !/[A-Za-z0-9]/.test(x.t.join('')) && !target(x.t, x.p)) bad.push(x.t.join('')); } Object.values(x).forEach(see); };
  for (const f of fs.readdirSync(new URL('../data/', import.meta.url))) if (/^(theme|more|words).*json$/.test(f)) see(JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url))));
  assert.ok(n > 5000); assert.deepEqual(bad, []);
});
test('tones are the ones people really say', () => {
  assert.deepEqual(say('你好', 'nǐ hǎo'), [[2], [3]]);
  assert.equal(say('不是', 'bù shì')[0][0], 2); assert.equal(say('不好', 'bù hǎo')[0][0], 4);
  assert.equal(say('一个', 'yī gè')[0][0], 2); assert.equal(say('一天', 'yī tiān')[0][0], 4);
  assert.ok(say('第一天', 'dì yī tiān')[1].includes(1));
  assert.deepEqual(say(['你', '，', '好'], ['nǐ', '', 'hǎo']), [[3], [3]], 'a pause keeps the tones apart');
});
test('a right pronunciation written with other characters is right', () => {
  const w = target('商量', 'shāngliang');
  assert.ok(compare(w, ['伤凉'], R).out.every(o => o.off === 0));
  assert.ok(compare(w, ['苹果'], R).out.every(o => o.off > .5));
  assert.ok(compare(target('七十八岁', 'qīshíbā suì'), ['78岁'], R).out.every(o => o.off === 0));
  assert.ok(figures('2008').includes('二零零八') && figures('2008').includes('二千零八'));
  assert.equal(apart('zhang', 'zhang'), 0); assert.ok(apart('zhang', 'zang') < apart('zhang', 'mi'));
});
test('one missing syllable does not spoil the ones after it', () => {
  const m = match(['wo', 'men', 'qu', 'kan'], [['wo'], ['qu'], ['kan']]);
  assert.deepEqual(m.out.map(o => o.off === 0), [true, false, true, true]);
});

// A made-up net: each sound is heard for two steps, with silence between; the rest of the chance is spread evenly.
function heard(said, p = .97) {
  const ids = said.flatMap(s => { const [i, f] = cutBase(s.slice(0, -1)); return [...(i ? [ID.get(i)] : []), finalIds(f)[s.at(-1) - 1]]; }), T = ids.length * 4 + 4, logp = new Float32Array(T * V).fill(Math.log((1 - p) / (V - 1)));
  for (let t = 0; t < T; t++) { const k = t >= 2 && (t - 2) % 4 < 2 ? ids[(t - 2) >> 2] || 0 : 0; logp[t * V + k] = Math.log(p); }
  return { logp, T, f0: new Float32Array(0) };
}
const judge = (said, t, p) => verdict(heard(said), target(t, p), match);
test('what the learner is told', () => {
  const ok = judge(['zhan4', 'xian4'], '占线', 'zhànxiàn');
  assert.equal(ok.heard, '占线'); assert.ok(ok.score >= 95); assert.ok(ok.chars.every(c => c.ok && c.tone.ok));
  const tone = judge(['zhan1', 'xian4'], '占线', 'zhànxiàn');
  assert.deepEqual(tone.chars[0].tone, { said: 1, want: 4, ok: false }); assert.equal(tone.chars[0].sound, true); assert.equal(tone.chars[1].ok, true); assert.ok(tone.score < ok.score - 15);
  const sound = judge(['wei1', 'xian4'], '占线', 'zhànxiàn');
  assert.equal(sound.chars[0].sound, false); assert.equal(sound.chars[0].tone, null); assert.equal(sound.heard, 'wēi xiàn'); assert.ok(sound.score < 60);
  assert.ok(judge(['ping2', 'guo3'], '占线', 'zhànxiàn').score < 20);
  assert.ok(judge(['ni3', 'hao3'], '你好', 'nǐ hǎo').chars[0].ok && judge(['ni2', 'hao3'], '你好', 'nǐ hǎo').chars[0].ok, 'both spellings of the sandhi pass');
  assert.equal(verdict(heard([]), target('你好', 'nǐ hǎo'), match), null, 'silence has no score');
});
test('the pitch of a steady hum is found', () => {
  const x = Float32Array.from({ length: 16000 }, (_, i) => .3 * Math.sin(2 * Math.PI * 220 * i / 16000) + .1 * Math.sin(2 * Math.PI * 440 * i / 16000)), v = [...pitch(x).f0].slice(20, 80);
  assert.ok(v.every(s => Math.abs(s - 24) < .3)); assert.ok([...pitch(new Float32Array(16000)).f0].every(s => s === 0));
  assert.equal(fbank(x).length, 100 * 80);
});
test('the model files are the ones the page expects', () => {
  const own = fs.readFileSync(new URL('../js/speech-own.js', import.meta.url), 'utf8');
  for (const [, f, n] of own.matchAll(/\['([\w.]+)', (\d+)\]/g)) assert.equal(fs.statSync(new URL('../speech/' + f, import.meta.url)).size, +n, f);
});
test('a recording is always listened to the end, and a second tap means finished', () => {
  const src = f => fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
  // the last stretch of a recording is only heard when this runs; it once stood behind // and short words were never judged
  assert.match(src('speech-worker.js'), /^\s*await run\(true\);/m);
  for (const f of ['cloud-pron.js', 'tools-say.js', 'player.js']) assert.match(src(f), /done: fin\.signal|fin\.abort\(\)/, f + ': the second tap finishes instead of throwing the recording away');
});
