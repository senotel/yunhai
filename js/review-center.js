// Review Center (#cloud.review): the words most likely to be forgotten, chosen one by one or all at once, and then a way to practice them:
// a full review lesson, the flashcards, or one activity and nothing else. A word is here because its tag says so (js/tag-chip.js), because it
// is due, or because it is the likeliest to slip next (js/forget.js). The lessons are made from the words chosen, for this learner (js/made.js).
import { state, today } from './store.js';
import { $, $$, D, main, esc, dueCards, openSheet, closeSheet } from './core.js';
import { course as road } from './camp.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { minute, canMinute } from './minute.js';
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
// What a review holds before anything is changed: everything that is due, or the likeliest to slip when nothing is
const ready1 = rows => { const due = new Set(dueCards()), ks = rows.map(x => x.k), d = ks.filter(k => due.has(k)); return d.length ? d : ks.slice(0, FIRST); };
const words = n => `${n} word${n === 1 ? '' : 's'}`;
// The first thing on Cloud: three of the words themselves and the one button. It says how many words there are, the same number that stands on
// the tab, and it starts the review of exactly those. The cards and the title are the door to the page where they are chosen one by one.
export function centerHero() {
  picked = null; const rows = atRisk(), n = ready1(rows).length, due = dueCards().length;
  const few = [...rows.slice(0, 13)].sort((a, b) => D.byKey[a.k].w.length - D.byKey[b.k].w.length).slice(0, 3).map(x => D.byKey[x.k].w), show = [...few, ...road().words.slice(0, 3).map(w => w.w)].slice(0, 3);
  return `<section class="rctop glass"><a class="rcdoor" href="#cloud.review"><span class="rcw" aria-hidden="true">${show.map(w => { const t = [...w].slice(0, 4); return `<i><b lang="zh-CN" class="n${t.length}">${esc(t.join(''))}</b></i>`; }).join('')}</span><h2>Review Center${icon('right')}</h2></a>${n && due ? '' : `<p>${n ? 'Nothing is due now. These may slip next.' : 'The words you learn come back here.'}</p>`}
    <button class="btn main wide rhgo" data-rv="${n}">${n ? `Review ${words(n)}` : 'Start a lesson'}</button></section>`;
}
main.addEventListener('click', e => { const b = e.target.closest('.rhgo'); if (b) +b.dataset.rv ? begin(ready1(atRisk()), '', 'cloud') : location.hash = 'learn'; });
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
let busy = false;   // the dictionary may take a moment: a second tap starts nothing twice
async function begin(ks, way, from = 'cloud.review') {
  if (busy || !ks.length) return; busy = true; try { await make(ks, way, from); } finally { busy = false; }
}
async function make(ks, way, from) {
  const W = WAYS.find(x => x[0] === way), done = Object.keys(state.done).filter(k => k.startsWith('z-rc')).length;   // a lesson left half way goes on; a finished one is made anew
  const id = 'rc' + hash([...ks].sort().join() + today() + way + done), lent = await ready(ks), n = Math.ceil(ks.length / SIZE);
  const cut = Array.from({ length: n }, (_, i) => ({ words: ks.filter((_, j) => j % n === i) }));
  store({ id, auto: from, kind: 'lesson', name: W ? W[1] : 'Review lesson', flow: W ? W[3] : ['keep'], only: !!W, lent, lessons: W ? cut : planFor(ks, { cards: state.cards, log: state.log, looks: state.looks, size: 16 }) });
  location.hash = `play.${id}.0`;
}
export function centerPage() {
  const rows = atRisk(), ids = rows.map(x => x.k), bar = top('Review Center', { back: '#cloud' });
  if (!rows.length) { main.innerHTML = `<div class="page subp cl rcp">${bar}<div class="blank">${icon('learn')}<h2>Your words will gather here</h2><p>Learn a few, or tag any word in the dictionary.</p><a class="btn main small" href="#learn">Go to Learn</a></div></div>`; return; }
  const kept = picked ? ids.filter(k => picked.has(k)) : [];
  picked = new Set(kept.length ? kept : ready1(rows));
  const row = (id, ic, t, more = '') => `<li><button class="rcy" data-y="${id}"><i class="sq">${icon(ic)}</i><span><b>${t}</b>${more}</span>${icon('right')}</button></li>`;
  main.innerHTML = `<div class="page subp cl rcp">${bar}<div class="rcbox"></div>
    <button class="btn main wide rcl"></button>
    <ul class="nodes rcys">${row('cards', 'cards', 'Flashcards')}${canMinute() ? row('minute', 'clock', 'One minute', '<small>4 words, chosen for you</small>') : ''}${row('one', 'target', 'One activity')}</ul></div>`;
  const box = $('.rcbox');
  // the words stand under what they are: to relearn, fading, or the next to fade. The first line carries the one button for all of them
  const show = () => {
    const few = open ? rows : rows.slice(0, SHOW), kinds = [[2, 'Relearn'], [1, 'Fading'], [0, 'Next to fade']].map(([v, t]) => [t, few.filter(x => Math.max(0, x.v) === v)]).filter(x => x[1].length);
    box.innerHTML = kinds.map(([t, xs], i) => `<div class="rch"><h2>${t}</h2>${i ? '' : '<button class="btn small rcall"></button>'}</div><div class="rcs" role="group" aria-label="${t}">${xs.map(({ k }) => `<button class="rcc" role="checkbox" aria-checked="${picked.has(k)}" data-k="${esc(k)}"><span lang="zh-CN">${esc(D.byKey[k].w)}</span></button>`).join('')}</div>`).join('')
      + (rows.length > SHOW ? `<button class="btn small rcm">${open ? 'Fewer' : `${rows.length - SHOW} more`}</button>` : ''); paint();
  };
  const paint = () => {
    const n = picked.size; $$('.rcc', box).forEach(b => b.setAttribute('aria-checked', picked.has(b.dataset.k)));
    $('.rcall').textContent = n === ids.length ? 'Clear all' : `Select all ${ids.length}`; $('.rcl').textContent = n ? `Review ${words(n)}` : 'Choose words';
    $$('.rcl,.rcy:not([data-y=minute])').forEach(b => { b.disabled = !n; });
  };
  box.onclick = e => {
    const c = e.target.closest('.rcc');
    if (c) { const k = c.dataset.k; picked = new Set(picked.has(k) ? [...picked].filter(x => x !== k) : [...picked, k]); chime('tap'); paint(); }
    else if (e.target.closest('.rcm')) { open = !open; show(); }
    else if (e.target.closest('.rcall')) { picked = new Set(picked.size === ids.length ? [] : ids); chime('tap'); paint(); }
  };
  const chosen = () => ids.filter(k => picked.has(k));
  $('.rcl').onclick = () => begin(chosen(), '');
  $('.rcys').onclick = e => {
    const y = e.target.closest('.rcy:not(:disabled)')?.dataset.y; if (!y) return;
    if (y === 'cards') return startDeck(chosen());
    if (y === 'minute') { addEventListener('yh:minute', () => $('.rcp') && centerPage(), { once: true }); return minute(); }
    openSheet(`<h1 class="mid">${words(picked.size)}</h1><div class="rcg">${WAYS.map(([id, t, ic]) => `<button class="rcx" data-w="${id}"><i class="sq">${icon(ic)}</i><b>${t}</b></button>`).join('')}</div>`).querySelector('.rcg').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { closeSheet(); begin(chosen(), b.dataset.w); } };
  };
  show();
}
