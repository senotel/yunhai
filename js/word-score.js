// How well each word was said. The judge (js/speech-judge.js) gives every syllable a value from 0 to 1, for its sound and its tone;
// a word is the mean of its syllables, the line is the judge's own score. Nothing here is shown when nothing was checked.
const HAN = /[\u3400-\u9fff]/;
export const valOf = c => c.val ?? (c.ok ? 1 : c.sound ? .55 : 0);
export function wordScores(T, chars) {
  let n = 0; const out = [];
  for (const w of T) { const k = [...w].filter(c => HAN.test(c)).length; if (!k) continue; const cs = chars.slice(n, n += k); if (cs.length < k || cs.some(c => c.ok == null)) return []; out.push({ w, cs, score: Math.round(100 * cs.reduce((a, c) => a + valOf(c), 0) / k) }); }
  return n === chars.length ? out : [];
}
export const band = s => s >= 85 ? 'good' : s >= 60 ? 'near' : 'poor';
// the score of the line, large, and under it every word with its own
export function scoreCard(T, r) {
  if (r.score == null) return ''; const ws = wordScores(T, r.chars), weak = ws.length ? Math.min(...ws.map(x => x.score)) : 100;
  return `<div class="wsc" role="group" aria-label="Score ${r.score} of 100"><p class="wsn num ${band(r.score)}"><b>${r.score}</b><small>of 100</small></p>${ws.length > 1 ? `<ul>${ws.map(x => `<li class="${band(x.score)}${x.score === weak && weak < 85 ? ' weak' : ''}"><b lang="zh-CN">${x.w}</b><i style="--p:${x.score / 100}"></i><em class="num">${x.score}</em></li>`).join('')}</ul>` : ''}</div>`;
}
