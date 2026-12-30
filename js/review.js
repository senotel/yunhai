// Flashcards: what to review is chosen first, and one button starts it; how the cards ask, and how many, is behind the mark at the top. Any mix of the learner's own words (due, weakest, starred, new), chapters of the course
// and card sets of their own; the choice is kept for next time. Route: #cards (#allwords opens it on Chapters).
import { bdg } from './tab-badge.js';
import { state, setOption } from './store.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { chime } from './sfx.js';
import { shuffle } from './exercises.js';
import { recall } from './srs.js';
import { startDeck, MODES, sections } from './deck.js';
import { course as road, face } from './camp.js';
import { liveSets, keyOf, newSetBtn } from './sets.js';
import { $, $$, D, main, esc, seg, openSheet, closeSheet, starred, dueCards, token, starBtn } from './core.js';

export const COUNTS = [10, 20, 30, 50, 0];
let tab = 'you', unit = 1;
const met = () => Object.keys(state.cards).filter(k => D.byKey[k]);
// remembered (or gone over in a lesson) today: not asked again before tomorrow
const restful = k => { const c = state.cards[k], now = Date.now(); return !!c && c.due > now && c.t >= new Date().setHours(0, 0, 0, 0); };
// the words of one source that are still to be asked today; a chapter or a set that is all done can be chosen again whole
const left = id => { const all = wordsOf(id), rest = all.filter(k => !restful(k)); return rest.length || id[1] !== ':' ? rest : all; };
// the words of one source, in the order they are most useful
export function wordsOf(id) {
  const now = Date.now(), course = road().words;
  if (id === 'due') return dueCards();
  if (id === 'weak') { const due = new Set(dueCards()); return met().filter(k => !due.has(k)).sort((a, b) => recall(state.cards[a], now) - recall(state.cards[b], now)); }
  if (id === 'star') return Object.keys(state.stars).filter(k => starred(k) && D.byKey[k]);
  if (id === 'new') return course.filter(w => !state.cards[w.k]).map(w => w.k);
  if (id.startsWith('u:')) return course.filter(w => w.u === id.slice(2)).map(w => w.k);
  const s = state.sets[id.slice(2)]; return s && !s.gone ? (s.items || []).map(keyOf).filter(k => D.byKey[k]) : [];
}
const YOU = [['due', 'Due today', 'clock'], ['weak', 'Weakest', 'redo'], ['star', 'Starred', 'star'], ['new', 'New words', 'plus']];
// what is chosen, less anything that is empty by now
function chosen() {
  const on = new Set((Array.isArray(state.opt.src) ? state.opt.src : []).filter(id => left(id).length));
  if (wordsOf('due').length) return new Set(['due']);   // what is due is a set of its own: 11 due is 11 cards, never mixed with an earlier choice
  if (!on.size && !Array.isArray(state.opt.src)) on.add( met().length ? 'weak' : 'new');
  return on;
}
// Due words first, then words never met, then the ones closest to slipping. Words from chapters are mixed, so their order gives nothing away.
// Due words, starred words and the learner's own sets are always asked in full; the number chosen limits only the big sources.
const whole = id => id === 'due' || id === 'star' || id.startsWith('s:');
export function session(on, n) {
  const all = [...new Set([...on].flatMap(id => id[1] === ':' || id === 'star' ? shuffle(left(id)) : left(id)))], now = Date.now();
  const rank = k => { const c = state.cards[k]; return !c ? 1 : c.due <= now ? 0 : 2; }, at = new Map(all.map((k, i) => [k, i]));
  const out = all.sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? recall(state.cards[a], now) - recall(state.cards[b], now) : at.get(a) - at.get(b)));
  if (!n) return out; const must = new Set([...on].filter(whole).flatMap(left)); let room = Math.max(0, n - must.size);
  return out.filter(k => must.has(k) || room-- > 0);
}
export const count = () => { const n = +state.opt.count; return COUNTS.includes(n) ? n : 20; };

export function reviewPage(route) {
  if (route === 'chapters') tab = 'chap';
  const on = chosen(), box = id => `<button class="ck" role="checkbox" aria-checked="${on.has(id)}" data-id="${esc(id)}" aria-label="Choose"><i>${icon('check')}</i></button>`;
  main.innerHTML = `<div class="page subp picker rvp">${top('Flashcards', { back: '#cloud', right: `<button class="ib rset" aria-haspopup="dialog" aria-label="How the cards ask">${icon('gear')}</button>` })}${seg('What to review', 'rvt', [['you', 'For you'], ['chap', 'Chapters'], ['sets', 'Your sets']], tab)}<div class="rvb"></div>
    <footer class="pf one"><button class="btn main begin"></button></footer></div>`;
  const body = $('.rvb'), all = road().outline, outline = () => all.find(x => x.n === unit) || all[0];
  const row = (id, pic, name, n, more = '') => `<li data-id="${esc(id)}"><div class="ur"><button class="un">${pic}<span><b>${esc(name)}</b>${id[1] === ':' ? `<small class="num">${n} ${n === 1 ? 'word' : 'words'}</small>` : ''}</span>${id === 'due' ? bdg(n) : id[1] === ':' ? '' : `<em class="num">${n.toLocaleString('en')}</em>`}</button>${more}${box(id)}</div></li>`;
  const draw = () => {
    if (tab === 'you') body.innerHTML = `<ul class="units">${YOU.map(([id, t, ic]) => [id, t, ic, left(id).length]).filter(x => x[3]).map(([id, t, ic, n]) => row(id, `<i class="sq">${icon(ic)}</i>`, t, n)).join('')}</ul>`;
    else if (tab === 'chap') body.innerHTML = `<div class="srow">${all.length > 1 ? `<button class="drop sect"><span>${esc(outline().en)}</span>${icon('down')}</button>` : `<b class="sect1">${esc(outline().en)}</b>`}<button class="btn soft small all"></button></div>
      <ul class="units">${outline().units.map(u => row('u:' + u.id, face(u), u.en, left('u:' + u.id).length, `<button class="ex" aria-expanded="false" aria-label="Show words">${icon('down')}</button>`).replace('</li>', '<div class="fold"><div></div></div></li>')).join('')}</ul>`;
    else { const ss = liveSets(); body.innerHTML = `${ss.length ? `<ul class="units">${ss.map(s => { const ks = wordsOf('s:' + s.id); return row('s:' + s.id, `<i class="sq zhsq" lang="zh-CN">${esc([...(D.byKey[ks[0]]?.w || s.name)][0] || '')}</i>`, s.name, left('s:' + s.id).length, `<a class="ex" href="#set.${s.id}" aria-label="Open ${esc(s.name)}">${icon('right')}</a>`); }).join('')}</ul>` : ''}${newSetBtn(ss.length)}`; }
    paint();
  };
  const every = () => outline().units.every(u => on.has('u:' + u.id));
  const paint = () => {
    const ks = session(on, count()), n = ks.length, b = $('.begin'), word = n && ks.every(k => !state.cards[k]) ? 'Learn' : 'Review'; b.textContent = n ? `${word} ${n}` : 'Choose words';   // a word never met is learned, not reviewed
    b.disabled = !n;
    // a tab that holds something chosen carries a dot, so that the number on the button is never a riddle
    const held = { you: YOU.some(([id]) => on.has(id)), chap: [...on].some(id => id.startsWith('u:')), sets: [...on].some(id => id.startsWith('s:')) }; $$('[data-o=rvt] button').forEach(x => x.classList.toggle('held', held[x.dataset.v]));
    if ($('.all')) $('.all').textContent = every() ? 'Clear' : 'Select all';
    $$('.ck').forEach(c => c.setAttribute('aria-checked', on.has(c.dataset.id)));
  };
  const keep = () => { chime('tap'); setOption('src', [...on]); paint(); };
  const play = () => startDeck(session(on, count()));
  $('.page .seg').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== tab) { tab = b.dataset.v; draw(); } };
  body.onclick = e => {
    if (e.target.closest('.all')) { const go = !every(); outline().units.forEach(u => on[go ? 'add' : 'delete']('u:' + u.id)); return keep(); }
    if (e.target.closest('.sect')) return sections(n => { unit = n; draw(); });
    const li = e.target.closest('.units>li'); if (!li || e.target.closest('.fold,a')) return;
    if (e.target.closest('.ex')) {
      const f = $('.fold>div', li); if (!f.firstChild) f.innerHTML = `<ul class="recap">${wordsOf(li.dataset.id).map(k => D.byKey[k]).map(w => `<li><span class="wz">${token(w.w, w.p)}</span><span>${esc(w.g)}</span>${starBtn(w.k)}</li>`).join('')}</ul>`;
      const o = li.classList.toggle('open'); $('.ex', li).setAttribute('aria-expanded', o); return;
    }
    const id = li.dataset.id; if (!wordsOf(id).length) return void (id.startsWith('s:') && (location.hash = 'set.' + id.slice(2))); on.has(id) ? on.delete(id) : on.add(id); keep();
  };
  $('.begin').onclick = play;
  $('.rset').onclick = () => {
    const now = MODES.some(m => m[0] === state.opt.mode) ? state.opt.mode : 'auto', all = [...on].every(whole);   // what is due or starred is always asked in full: then there is no number to choose
    const sh = openSheet(`<h1 class="mid">Cards</h1>${all ? '' : `<div class="rnum">${seg('Number of cards', 'rnum', COUNTS.map(n => [n, n || 'All']), count())}</div>`}<ul class="nodes pick">${MODES.map(([v, t, d]) => `<li><button data-m="${v}" aria-pressed="${v === now}"><span><b>${t}</b><small>${d}</small></span><i class="dot"></i></button></li>`).join('')}</ul><div class="shfoot"><button class="btn main wide rok">Done</button></div>`);
    sh.querySelector('.inner').onclick = e => {
      const m = e.target.closest('[data-m]'), n = e.target.closest('[data-o=rnum] [data-v]');
      if (n) { setOption('count', +n.dataset.v); paint(); }
      if (m) { setOption('mode', m.dataset.m); $$('[data-m]', sh).forEach(x => x.setAttribute('aria-pressed', x === m)); }
      if (e.target.closest('.rok')) closeSheet();
    };
  };
  draw();
}
