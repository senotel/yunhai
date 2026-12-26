import test from 'node:test';
import assert from 'node:assert/strict';
import { wordScores, scoreCard, band } from '../js/word-score.js';
const c = (c, val, ok = val > .8) => ({ c, val, ok, sound: val > .4 });
test('every word gets the mean of its own syllables, punctuation none', () => {
  const T = ['我', '去', '看望', '姥姥', '。'], w = wordScores(T, [c('我', 1), c('去', .5), c('看', .9), c('望', .7), c('姥', 0), c('姥', .2)]);
  assert.deepEqual(w.map(x => [x.w, x.score]), [['我', 100], ['去', 50], ['看望', 80], ['姥姥', 10]]);
});
test('nothing is made up: unchecked or misaligned speech has no word scores', () => { assert.deepEqual(wordScores(['你好'], [c('你', 1)]), []); assert.deepEqual(wordScores(['你好'], [{ c: '你', ok: null }, { c: '好', ok: null }]), []); assert.equal(scoreCard(['你好'], { score: null, chars: [] }), ''); });
test('the bands', () => { assert.equal(band(85), 'good'); assert.equal(band(70), 'near'); assert.equal(band(40), 'poor'); });
