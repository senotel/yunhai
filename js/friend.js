// A message from a friend, on Progress. It is the message of the introduction (js/begin-data.js): every word the learner knows is clear, the
// rest is still in mist. Nothing is claimed: a word is clear once it was recalled in a lesson or on a card, or the learner said they know it
// (js/activity.js), or it lies below the level they chose to begin at; and the four words built in the introduction are the learner's own. The count is over every word of the message, again
// each time it comes, as a reader meets them.
import { D, esc } from './core.js';
import { icon } from './icons.js';
import { state } from './store.js';
import { K, isKnown } from './activity.js';
import { allWords, onCamp, plan } from './camp.js';
import { MSG } from './begin-data.js';
const BUILT = ['我', '想', '喝', '茶'], lvl = n => n === 7 ? '7-9' : String(n);
// mine: the words recalled at least once; k: what was ticked by hand; intro: whether the first sentence was built
//   under: the level the learner chose to begin at (HSK 5: everything below it is what they came with)
export const clearSet = (mine, k, intro, under = 1) => new Set(MSG.filter(([w, l]) => l && (l < under || mine.has(w) || isKnown(k, w, lvl(l)) || (intro && BUILT.includes(w)))).map(x => x[0]));
export const count = set => { const w = MSG.filter(x => x[1]); return { n: w.filter(x => set.has(x[0])).length, of: w.length }; };
// the word that would clear next: the first one the learner's road teaches; what no written chapter teaches comes by its level
//   road: [[chapter's name, its words]] in order
export function nextWord(set, road) {
  const left = MSG.filter(x => x[1] && !set.has(x[0])); for (const [en, ws] of road) { const w = ws.find(x => left.some(l => l[0] === x)); if (w) return { w, at: en }; }
  const x = left.reduce((a, b) => !a || b[1] < a[1] ? b : a, null); return x && { w: x[0], at: 'HSK ' + (x[1] === 7 ? '7–9' : x[1]) };
}
const gloss = w => { const g = D.byWord[w]?.g || D.dict[w] || ''; return g.replace(/\s*\([^)]*\)/g, '').split(';')[0].split(',').slice(0, 2).join(',').trim() || g; };
const road = () => { const five = D.units.map(u => [u.en, D.words.filter(w => w.u === u.id).map(w => w.w)]), one = (plan()?.chapters || []).map(c => [c.en, c.w || []]); return onCamp() ? [...one, ...five] : five; };
const nextLine = set => { const x = nextWord(set, road()); return x ? `Next to clear: <span lang="zh-CN">${esc(x.w)}</span> in ${esc(x.at)}` : 'Every word is clear to you'; };
export function friendCard() {
  if (!D.words.length) return ''; const mine = new Set(allWords().filter(w => (state.cards[w.k]?.g || 0) >= 1).map(w => w.w)), set = clearSet(mine, K, !!state.done['b1.z0'], onCamp() ? 1 : 5), c = count(set); let i = 0;
  // a mark stays with the word before it, so no line begins with one
  const cells = MSG.map(([w, l], n) => { if (!l) return ''; const p = MSG[n + 1]?.[1] === 0 ? `<i>${esc(MSG[n + 1][0])}</i>` : ''; return `<span class="fmb" style="--i:${i++}">${set.has(w) ? `<button data-say="${esc(w)}" data-w="${esc(w)}">${esc(w)}</button>` : `<b>${esc(w)}</b>`}${p}</span>`; }).join('');
  return `<section class="fmg shut" aria-label="A message from a friend, ${c.n} of ${c.of} words clear"><div class="fmh"><h2>A message from a friend</h2><p class="num"><b>${c.n}</b> of ${c.of}</p></div><div class="fmt" lang="zh-CN">${cells}</div><button class="fmo" aria-expanded="false" aria-label="Read the whole message">${icon('down')}</button><p class="fml" data-l="${esc(nextLine(set))}">${nextLine(set)}</p></section>`;
}
// a clear word says itself (js/core.js, data-say); its meaning takes the quiet line meanwhile
if (typeof document !== 'undefined') document.addEventListener('click', e => { const o = e.target.closest?.('.fmo'); if (o) { const g = o.closest('.fmg'), t = g.querySelector('.fmt'); t.style.setProperty('--tall', t.scrollHeight + 'px'); o.setAttribute('aria-expanded', !g.classList.toggle('shut')); return; } const b = e.target.closest?.('.fmt [data-w]'); if (!b) return; const l = b.closest('.fmg').querySelector('.fml'); l.innerHTML = `<span lang="zh-CN">${esc(b.dataset.w)}</span> ${esc(gloss(b.dataset.w))}`; clearTimeout(l.t); l.t = setTimeout(() => { l.innerHTML = l.dataset.l; }, 3200); });
