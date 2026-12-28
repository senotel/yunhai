// Review Center (#cloud.review): the words most likely to be forgotten, chosen one by one or all at once, and then a way to practice them:
// a full review lesson, the flashcards, or one activity and nothing else. A word is here because its tag says so (js/tag-chip.js), because it
// is due, or because it is the likeliest to slip next (js/forget.js). The lessons are made from the words chosen, for this learner (js/made.js).
import { state, today } from './store.js';
import { $, $$, D, main, esc } from './core.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { chime } from './sfx.js';
import { startDeck } from './deck.js';
import { slipping, planFor } from './forget.js';
import { store } from './made.js';
import { tagOf } from './tag-chip.js';
import { dictApi } from './cloud-dict.js';

export const WAYS = [
  ['listen', 'Listening', 'headphones', ['listen', 'tones']], ['read', 'Reading', 'book', ['read', 'fill']],
  ['write', 'Writing', 'pencil', ['write']], ['pair', 'Pairs', 'match', ['match']],
  ['speak', 'Speaking', 'speaking', ['speak']], ['type', 'Typing', 'keys', ['type']],
  ['build', 'Sentences', 'practice', ['build']], ['mean', 'Meanings', 'target', ['check']]
];
const FIRST = 10, SHOW = 14, SIZE = 10;   // chosen to begin with; shown before "more"; words in one lesson
const here = k => !!D.byKey[k]?.g;
// Relearn first, then Fading and what is due, then the likeliest to go next, so that the page is never empty once a word was learned
export function atRisk(now = Date.now()) {
  const why = x => { const v = tagOf(x.k); return v === 2 ? 3 : v === 1 ? 2 : state.cards[x.k].due <= now ? 1 : 0; };
  const rows = slipping(state.cards, state.log, now, here, state.looks).map(x => ({ k: x.k, v: tagOf(x.k), r: why(x), p: x.p })).sort((a, b) => b.r - a.r || b.p - a.p);
  const hot = rows.filter(x => x.r);
  return [...hot, ...rows.filter(x => !x.r).slice(0, Math.max(0, 8 - hot.length))];
}
let picked = null, open = false;
// the card on Cloud: three of the words themselves, in the colors of their tags
export function centerHero() {
  const ws = atRisk(), n = ws.filter(x => x.r).length, few = [...ws].sort((a, b) => D.byKey[a.k].w.length - D.byKey[b.k].w.length).slice(0, 3);
  const seen = few.length ? few.map(x => [D.byKey[x.k].w, x.v]) : [['记', 0], ['得', 1], ['住', 2]];
  return `<a class="rcard" href="#cloud.review"><span class="rcw" aria-hidden="true">${seen.map(([w, v]) => `<i><b lang="zh-CN">${esc([...w].slice(0, 3).join(''))}</b><u class="tgd" data-v="${v}"></u></i>`).join('')}</span><span class="rct"><b>Review Center</b><small>${n ? `<b class="num">${n}</b> likely to slip` : 'Keep what you learned'}</small></span><span class="rcgo">${icon('right')}</span></a>`;
}
// A word added from the dictionary has no sentence of its own: the dictionary lends it one, and a chapter with the same character its strokes
async function ready(ks) {
  const lent = {};
  await Promise.all(ks.map(async k => {
    const w = D.byKey[k]; if (w.s) return;
    let s = null;
    try { const e = await (await dictApi()).entry(w.w); s = e?.senses.flatMap(x => x.x || []).find(x => x.t.length <= 14) || null; } catch { /* the word alone, then */ }
    if (s) { const i = s.i >= 0 ? s.i : s.t.indexOf(w.w); s = i < 0 ? null : { ...s, i }; }
    lent[k] = { s: s || { t: [w.w], p: [w.p], e: '', i: 0 }, th: D.words.find(x => !x.own && [...w.w].some(c => x.w.includes(c)))?.th || 0 };
  }));
  return lent;
}
const hash = s => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);
async function begin(ks, way) {
  const W = WAYS.find(x => x[0] === way), done = Object.keys(state.done).filter(k => k.startsWith('z-rc')).length;   // a lesson left half way goes on; a finished one is made anew
  const id = 'rc' + hash([...ks].sort().join() + today() + way + done), lent = await ready(ks), n = Math.ceil(ks.length / SIZE);
  const cut = Array.from({ length: n }, (_, i) => ({ words: ks.filter((_, j) => j % n === i) }));
  store({ id, auto: 'cloud.review', kind: 'lesson', name: W ? W[1] : 'Review lesson', flow: W ? W[3] : ['keep'], only: !!W, lent, lessons: W ? cut : planFor(ks, { cards: state.cards, log: state.log, looks: state.looks, size: 16 }) });
  location.hash = `play.${id}.0`;
}
export function centerPage() {
  const rows = atRisk(), ids = rows.map(x => x.k), bar = top('Review Center', { back: '#cloud' });
  if (!rows.length) { main.innerHTML = `<div class="page subp cl rcp">${bar}<div class="blank">${icon('learn')}<h2>Your words will gather here</h2><p>Learn a few, or tag any word in the dictionary.</p><a class="btn main small" href="#learn">Go to Learn</a></div></div>`; return; }
  const kept = picked ? ids.filter(k => picked.has(k)) : [];
  picked = new Set(kept.length ? kept : ids.slice(0, FIRST));
  main.innerHTML = `<div class="page subp cl rcp">${bar}
    <div class="rch"><h2>Your words</h2><button class="btn small rcall"></button></div><div class="rcs" role="group" aria-label="Words to practice"></div>
    <button class="btn main wide rcl"></button><button class="btn wide rcf">${icon('cards')}Flashcards</button>
    <h2 class="rco">One activity</h2><div class="rcg">${WAYS.map(([id, t, ic]) => `<button class="rcx glass" data-w="${id}"><i class="sq">${icon(ic)}</i><b>${t}</b></button>`).join('')}</div></div>`;
  const box = $('.rcs');
  const show = () => {
    box.innerHTML = (open ? rows : rows.slice(0, SHOW)).map(({ k, v }) => `<button class="rcc" role="checkbox" aria-checked="${picked.has(k)}" data-k="${esc(k)}"><i class="tgd" data-v="${v}"></i><span lang="zh-CN">${esc(D.byKey[k].w)}</span></button>`).join('')
      + (rows.length > SHOW ? `<button class="btn small rcm">${open ? 'Fewer' : `${rows.length - SHOW} more`}</button>` : '');
  };
  const paint = () => {
    const n = picked.size; $$('.rcc', box).forEach(b => b.setAttribute('aria-checked', picked.has(b.dataset.k)));
    $('.rcall').textContent = n === ids.length ? 'Clear' : 'Select all'; $('.rcl').textContent = n ? `Review ${n} word${n === 1 ? '' : 's'}` : 'Pick a word';
    $$('.rcl,.rcf,.rcx').forEach(b => { b.disabled = !n; });
  };
  box.onclick = e => {
    const c = e.target.closest('.rcc');
    if (c) { const k = c.dataset.k; picked = new Set(picked.has(k) ? [...picked].filter(x => x !== k) : [...picked, k]); chime('tap'); paint(); }
    else if (e.target.closest('.rcm')) { open = !open; show(); }
  };
  const chosen = () => ids.filter(k => picked.has(k));
  $('.rcall').onclick = () => { picked = new Set(picked.size === ids.length ? [] : ids); chime('tap'); paint(); };
  $('.rcl').onclick = () => begin(chosen(), '');
  $('.rcf').onclick = () => startDeck(chosen());
  $('.rcg').onclick = e => { const b = e.target.closest('[data-w]'); if (b && !b.disabled) begin(chosen(), b.dataset.w); };
  show(); paint();
}
