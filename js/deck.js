// Flash cards: one card on a deck. Turn it, then throw it left (forgot) or right (remember); a forgotten card goes back in.
import { state, save, setOption, countReview } from './store.js';
import { review, recall, waitLabel } from './srs.js';
import { speak, stop, chime, warm } from './audio.js';
import { icon } from './icons.js';
import { shuffle } from './exercises.js';
import { $, $$, D, main, esc, pos, img, plain, say, starBtn, starred, token, line, literalBtn, loadMore, dueCards, openSheet, closeSheet, hidePop } from './core.js';
import { openDisplay } from './display.js';

let deck = null;
export const closeDeck = () => { deck = null; };
export const MODES = [['read', 'Flashcards'], ['recall', 'English to Chinese'], ['ear', 'Listening']];
const weakest = ks => { const now = Date.now(); return ks.sort((a, b) => recall(state.cards[a], now) - recall(state.cards[b], now)); };
const known = () => Object.keys(state.cards).filter(k => D.byKey[k]);
// What needs review most: due cards, then the ones closest to slipping, then words not met yet
export const neediest = n => { const due = dueCards(), rest = weakest(known().filter(k => !due.includes(k))); return [...new Set([...due, ...rest, ...D.words.filter(w => !state.cards[w.k]).map(w => w.k)])].slice(0, n); };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const SETTLE = (s => CSS.supports('transition-timing-function', s) ? s : 'cubic-bezier(.22,1,.36,1)')(getComputedStyle(document.documentElement).getPropertyValue('--settle').trim() || 'ease');

export function unitDeck(u, id, onDone) {
  const mine = D.words.filter(w => w.u === u.id).map(w => w.k), due = dueCards().filter(k => !mine.includes(k));
  startDeck([...new Set([...mine, ...due])].slice(0, Math.max(mine.length, 20)), { onDone });
}
export function startDeck(ks, { onDone = null } = {}) {
  if (!ks.length) return;
  document.body.classList.add('playing'); hidePop();
  deck = { q: [...ks], i: 0, n: 0, total: ks.length, forgot: new Set(), seen: new Set(), onDone };
  main.innerHTML = `<div class="deck"><header class="dtop"><button class="ib quit" aria-label="Leave">${icon('x')}</button><div class="dbar" role="progressbar" aria-label="Cards done" aria-valuemin="0"><i></i></div><b class="count num"></b><button class="ib disp" aria-label="Display"><span lang="zh-CN">文</span><i>A</i></button></header>
    <div class="table"><i class="under u2"></i><i class="under u1"></i></div>
    <footer class="dfoot"><button class="btn main show">Show answer<kbd>space</kbd></button><div class="fr glass"><button data-g="1">${icon('x')}<span>Forgot</span><kbd>←</kbd></button><button data-g="3">${icon('check')}<span>Remember</span><kbd>→</kbd></button></div></footer></div>`;
  $('.quit').onclick = quit; $('.disp').onclick = openDisplay; $('.show').onclick = turn;
  $('.fr').onclick = e => { const g = +e.target.closest('button')?.dataset.g; if (g) grade(g); };
  scrollTo(0, 0); card(true);
}
const exit = () => { closeSheet(); if (location.hash === '#cards' || location.hash === '#allwords') dispatchEvent(new Event('hashchange')); else location.hash = deck?.onDone ? 'learn' : 'cards'; };
function quit() {
  if (!deck.n) return exit();
  const left = deck.q.length - deck.i;
  openSheet(`<div class="ask2"><div class="prize sm">${img('🥺')}</div><h1>Leaving already?</h1><p>${left} card${left === 1 ? '' : 's'} to go. The ones you’ve done are saved.</p><button class="btn wide main stay">Keep going</button><button class="btn soft wide out2">Quit</button></div>`, 'dialog');
  $('.stay').onclick = closeSheet; $('.out2').onclick = exit;
}
// What the face of the card asks. With no q the word itself is the question and stays where it is when the card turns.
const FRONT = {
  read: () => ({ ask: 'What does this word mean?', talk: true }),
  recall: w => ({ ask: 'How do you say this in Chinese?', q: `<h2 class="eng">${esc(w.g)}</h2><p class="fpos">${esc(pos(w.pos))}</p>` }),
  ear: w => ({ ask: 'What word do you hear?', q: say(w.w, 'Play audio', 'ear'), talk: true })
};
function card(first) {
  stop(); hidePop();
  const root = $('.deck'), n = deck.q.length, bar = $('.dbar');
  bar.style.setProperty('--p', deck.i / n); bar.setAttribute('aria-valuemax', n); bar.setAttribute('aria-valuenow', deck.i);
  root.classList.remove('open'); root.dataset.left = Math.max(0, Math.min(n - deck.i - 1, 2));
  if (deck.i >= n) return void setTimeout(() => deck && done(), calm() ? 0 : 300); // let the last card leave first
  const w = D.byKey[deck.q[deck.i]], mode = FRONT[state.opt.mode] ? state.opt.mode : 'read', f = FRONT[mode](w); warm('w' + w.th, w.u);
  $('.count').textContent = `${deck.i + 1}/${n}`;
  const el = document.createElement('article'); el.className = 'fc ' + (first ? 'deal' : 'rise'); el.dataset.mode = mode; el.setAttribute('aria-label', `Card ${deck.i + 1} of ${n}`);
  el.innerHTML = `<div class="scroll"><div class="fhero">${f.q ? `<div class="q">${f.q}</div>` : ''}<div class="a"><p class="fpin">${esc(w.p)}</p><h2 class="fz n${Math.min([...w.w].length, 6)}" lang="zh-CN">${esc(w.w)}</h2><div class="acts3">${say(w.w)}${starBtn(w.k)}</div></div></div></div>
    <p class="fq">${f.ask}</p><i class="stamp yes">${icon('check')}Remember</i><i class="stamp no">${icon('x')}Forgot</i>`;
  el.w = w; el.more = loadMore(w.th).catch(() => ({ s: {}, c: {} }));
  el.addEventListener('animationend', e => { if (e.target === el) el.classList.remove('deal', 'rise'); });
  el.addEventListener('click', e => { if (!el.classList.contains('open') && !e.target.closest('button')) turn(); });
  swipe(el); $('.table').append(el);
  if (f.talk) el.more.then(() => { if (deck && el.isConnected && !el.matches('.gone,.open')) speak(w.w); });
}
// A character and what it is built from, as an outline: clear at any width, however long the meanings are
const leaf = (c, p, m, cls = '') => `<li class="${cls}"><b lang="zh-CN">${esc(c)}</b><span><i>${esc(p)}</i>${esc(m)}</span></li>`;
const treeOf = (c, t) => t ? `<ul class="tree">${leaf(c, t.p, t.m, 'root')}${(t.b || []).map(x => leaf(...x)).join('')}</ul>` : '';
async function turn() {
  const el = $('.fc:not(.gone):not(.open)'); if (!deck || !el || el.busy) return; el.busy = true;
  const w = el.w, more = await el.more; if (!deck || !el.isConnected) return; stop();
  const ss = [w.s, more.s[w.k]].filter(Boolean), chars = [...new Set(w.w)].map(c => treeOf(c, more.c[c])).filter(Boolean);
  $('.scroll', el).insertAdjacentHTML('beforeend', `<div class="bk"><p class="fpos">${esc(pos(w.pos))}</p><p class="fgl${w.g.length > 56 ? ' long' : ''}">${esc(w.g)}</p>
    ${ss.length ? `<h3>Sentences</h3>${ss.map(s => `<div class="bs"><div>${line(s).replace('class="zh"', 'class="zh full"')}<p class="en">${esc(s.e)}</p>${literalBtn(s)}</div>${say(plain(s))}</div>`).join('')}` : ''}
    ${chars.length ? `<h3>Characters</h3><div class="trees">${chars.join('')}</div>` : ''}</div>`);
  el.classList.remove('deal', 'rise'); el.classList.add('open'); $('.deck').classList.add('open');
  if (el.dataset.mode !== 'read') speak(w.w);
}
function grade(g, x = 0, v = 0) {
  const el = $('.fc.open:not(.gone)'); if (!deck || !el) return; const w = el.w;
  // a card forgotten earlier in this sitting is only relearned, not graded up
  state.cards[w.k] = review(state.cards[w.k], g); deck.n++; deck.seen.add(w.k);
  if (g === 1) { deck.forgot.add(w.k); deck.q.push(w.k); }
  chime(g === 1 ? 'tap' : 'yes'); countReview(); save(); deck.i++; fly(el, g, x, v); card();
}
// The card leaves the way it was sent, at the speed it was thrown. A forgotten one comes round and slides back under the deck.
function fly(el, g, x, v) {
  const dir = g === 1 ? -1 : 1, far = dir * (innerWidth / 2 + el.offsetWidth / 2 + 40), from = el.style.transform || 'translate3d(0,0,0) rotate(0deg)';
  el.classList.remove('drag'); el.classList.add('gone'); el.inert = true; el.style.setProperty('--k', dir);
  if (calm()) return void (el.animate({ opacity: [1, 0] }, { duration: 160, fill: 'forwards' }).onfinish = () => el.remove());
  const ms = v ? Math.max(180, Math.min(420, Math.abs(far - x) / Math.max(Math.abs(v), 1.2))) : 400;
  el.animate([{ transform: from }, { transform: `translate3d(${far}px,-24px,0) rotate(${dir * 14}deg)` }], { duration: ms, easing: v ? 'cubic-bezier(.2,.6,.5,1)' : 'cubic-bezier(.55,0,.8,.45)', fill: 'forwards' }).onfinish = () => {
    if (g !== 1 || !el.isConnected) return el.remove();
    el.classList.add('tuck');
    el.animate([{ transform: `translate3d(${far * .62}px,6px,0) rotate(${dir * 7}deg) scale(.9)`, opacity: 1 }, { transform: 'translate3d(0,-22px,0) rotate(0deg) scale(.9)', opacity: 1, offset: .8 }, { transform: 'translate3d(0,-22px,0) rotate(0deg) scale(.9)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).onfinish = () => el.remove();
  };
}
// Drag sideways: the card follows the finger and leans, a stamp and the bar below say what letting go will do
function swipe(el) {
  let d = null; const root = $('.deck'), kill = c => { c.stopPropagation(); c.preventDefault(); };
  const paint = x => { const k = Math.max(-1, Math.min(1, x / 96)); el.style.transform = x ? `translate3d(${x}px,${-Math.abs(x) * .05}px,0) rotate(${x / 22}deg)` : ''; el.style.setProperty('--k', k); root.style.setProperty('--k', k); if (Math.abs(k) === 1 && !el.armed) navigator.vibrate?.(6); el.armed = Math.abs(k) === 1; };
  el.addEventListener('pointerdown', e => { if (el.matches('.open:not(.gone)') && e.isPrimary && !e.button) d = { x: e.clientX, y: e.clientY, px: e.clientX, pt: e.timeStamp, v: 0, on: false }; });
  el.addEventListener('pointermove', e => {
    if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return void (d = null);
      if (Math.abs(dx) < 10) return;
      d.on = true; d.x = e.clientX; el.setPointerCapture(e.pointerId); el.classList.add('drag'); hidePop();
    }
    const dt = e.timeStamp - d.pt; if (dt > 0) { d.v = .7 * (e.clientX - d.px) / dt + .3 * d.v; d.px = e.clientX; d.pt = e.timeStamp; }
    paint(e.clientX - d.x);
  });
  const end = e => {
    if (!d) return; const { on, v } = d, x = e.clientX - d.x, idle = e.timeStamp - d.pt > 90; d = null; if (!on) return;
    el.classList.remove('drag'); root.style.setProperty('--k', 0);
    addEventListener('click', kill, true); setTimeout(() => removeEventListener('click', kill, true), 60);
    const flick = !idle && Math.abs(v) > .5 && x * v > 0 && Math.abs(x) > 24;
    if (e.type === 'pointerup' && (Math.abs(x) > 96 || flick)) return grade(x < 0 ? 1 : 3, x, idle ? 0 : v);
    const from = el.style.transform; paint(0); if (!calm() && from) el.animate([{ transform: from }, { transform: 'translate3d(0,0,0) rotate(0deg)' }], { duration: 560, easing: SETTLE });
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
function done() {
  const d = deck; if (d.onDone) { deck = null; return d.onDone(); }
  const now = Date.now(), lost = d.forgot.size, kept = d.total - lost; chime('done');
  const rows = [...d.seen].map(k => D.byKey[k]).sort((a, b) => d.forgot.has(b.k) - d.forgot.has(a.k) || state.cards[a.k].due - state.cards[b.k].due);
  main.innerHTML = `<div class="dend"><div class="dprize">${img(lost ? '💪' : '⭐')}</div><h1>${lost ? 'Review done' : 'You remembered them all'}</h1>
    <p class="sub">${lost ? `${lost} slipped at first and went round again. ${lost === 1 ? 'It comes' : 'They come'} back soonest.` : 'Every card is now further away than before.'}</p>
    <div class="tally"><div><b class="num">${kept}</b><span>Remembered</span></div><div><b class="num">${lost}</b><span>Forgot at first</span></div></div>
    <h3>When they come back</h3><ul class="recap card when">${rows.map(w => `<li${d.forgot.has(w.k) ? ' class="lost"' : ''}><span class="wz">${token(w.w, w.p)}</span><span>${esc(w.g)}</span><em class="num">${waitLabel(Math.max(6e4, state.cards[w.k].due - now))}</em></li>`).join('')}</ul></div>
    <footer class="dfoot dendf"><button class="btn bk1">Back</button><button class="btn main more1">Review more</button></footer>`;
  $('.bk1').onclick = exit; $('.more1').onclick = () => startDeck(neediest(+state.opt.count || 20)); deck = null; scrollTo(0, 0);
}
addEventListener('keydown', e => {
  if (!deck || $('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button,a') && $('.fc:not(.gone):not(.open)')) { e.preventDefault(); turn(); }
  if (e.key === 'ArrowLeft' || e.key === '1') grade(1);
  if (e.key === 'ArrowRight' || e.key === '2') grade(3);
});

/* ---------- the Cards tab ---------- */
const modeName = () => MODES.find(([v]) => v === state.opt.mode)?.[1] || 'Flashcards';
function bindMode(root) {
  $('.mode', root).onclick = () => {
    openSheet(`<h1 class="mid">Mode</h1><ul class="nodes pick">${MODES.map(([v, t]) => `<li><button data-m="${v}" aria-pressed="${(state.opt.mode || 'read') === v}"><span><b>${t}</b></span><i class="dot"></i></button></li>`).join('')}</ul>`)
      .querySelector('.pick').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; setOption('mode', b.dataset.m); $('.mode em', root).textContent = modeName(); closeSheet(); };
  };
}
export function cardsPage() {
  const due = dueCards(), stars = Object.keys(state.stars).filter(k => starred(k) && D.byKey[k]), met = known().length, n = () => +state.opt.count || 20, top = neediest(3).map(k => D.byKey[k].w);
  main.innerHTML = `<div class="page setup"><header class="pt"><h1 class="big">Cards</h1></header>
    <div class="fan" aria-hidden="true"><i class="m3"></i><i class="m2"></i><i class="m1"><b lang="zh-CN" class="n${[...top[0]].length}">${esc(top[0])}</b></i></div>
    <div class="dueh">${due.length ? `<b class="num">${due.length}</b><span>${due.length === 1 ? 'word' : 'words'} due today</span>` : `<span>${met ? 'All caught up' : 'Your first words are waiting'}</span>`}</div>
    <p class="say1">${due.length ? 'Review the words you need the most' : met ? 'Nothing is due. Start anyway to strengthen your weakest words.' : 'Start to meet them here, or begin with a lesson.'}</p>
    <ul class="nodes"><li><button class="mode"><span><b>Mode</b></span><em class="n">${modeName()}</em>${icon('right')}</button></li>
      <li><div><span><b>Count</b></span><div class="step3"><button data-c="-5" aria-label="Fewer cards">${icon('minus')}</button><output class="num" aria-live="polite">${n()}</output><button data-c="5" aria-label="More cards">${icon('plus')}</button></div></div></li></ul>
    <button class="btn main wide begin">Start</button>
    <ul class="nodes"><li><a href="#allwords"><i class="sq">${icon('list')}</i><span><b>All words</b><small>Pick units to review</small></span><em class="n">${D.words.length.toLocaleString('en')}</em>${icon('right')}</a></li>
      <li><button class="stars" ${stars.length ? '' : 'disabled'}><i class="sq">${icon('star')}</i><span><b>Starred</b>${stars.length ? '' : '<small>Star a word to keep it here</small>'}</span><em class="n">${stars.length}</em>${icon('right')}</button></li></ul></div>`;
  bindMode(main);
  const paint = () => { $('.step3 output').textContent = n(); $('[data-c="-5"]').disabled = n() <= 5; $('[data-c="5"]').disabled = n() >= 50; }; paint();
  $('.step3').onclick = e => { const b = e.target.closest('button'); if (!b) return; setOption('count', Math.max(5, Math.min(50, n() + +b.dataset.c))); paint(); };
  $('.begin').onclick = () => startDeck(neediest(n())); $('.stars').onclick = () => startDeck(shuffle(stars));
}
const pickState = { th: 1, on: new Set() };
export function allWords() {
  const t = D.outline.find(x => x.n === pickState.th), of = id => D.words.filter(w => w.u === id), count = () => D.words.filter(w => pickState.on.has(w.u)).length;
  main.innerHTML = `<div class="page picker"><header class="pt mid2"><a class="ib" href="#cards" aria-label="Back">${icon('left')}</a><h1>Words</h1><a class="ib" href="#words" aria-label="Search">${icon('search')}</a></header>
    <div class="srow"><button class="drop sect"><span>${esc(t.en)}</span>${icon('down')}</button><button class="btn soft small all"></button></div>
    <ul class="units">${t.units.map(u => { const ws = of(u.id), got = ws.filter(w => state.cards[w.k]).length; return `<li><div class="ur"><button class="un">${img(u.icon)}<span><b>${esc(u.en)}</b><small>${ws.length} words${got ? `, ${got} met` : ''}</small></span></button><button class="ex" aria-expanded="false" aria-label="Show words">${icon('down')}</button><button class="ck" role="checkbox" aria-checked="${pickState.on.has(u.id)}" data-u="${u.id}" aria-label="${esc(u.en)}"><i>${icon('check')}</i></button></div><div class="fold"><ul class="recap">${ws.map(w => `<li><span class="wz">${token(w.w, w.p)}</span><span>${esc(w.g)}</span>${starBtn(w.k)}</li>`).join('')}</ul></div></li>`; }).join('')}</ul>
    <footer class="pf glass"><button class="drop mode" aria-label="Mode"><em>${modeName()}</em>${icon('down')}</button><button class="btn main begin"></button></footer></div>`;
  const every = () => t.units.every(u => pickState.on.has(u.id));
  const paint = () => { const n = count(), b = $('.begin'); b.textContent = n ? `Review ${n}` : 'Pick units'; b.disabled = !n; $('.all').textContent = every() ? 'Clear' : 'Select all'; $$('.ck').forEach(c => c.setAttribute('aria-checked', pickState.on.has(c.dataset.u))); }; paint(); bindMode(main);
  $('.all').onclick = () => { const on = !every(); t.units.forEach(u => on ? pickState.on.add(u.id) : pickState.on.delete(u.id)); chime('tap'); paint(); };
  $('.units').onclick = e => {
    const li = e.target.closest('.units>li'); if (!li || e.target.closest('.fold')) return;
    if (e.target.closest('.ex')) { const o = li.classList.toggle('open'); $('.ex', li).setAttribute('aria-expanded', o); return; }
    const id = $('.ck', li).dataset.u; pickState.on.has(id) ? pickState.on.delete(id) : pickState.on.add(id); chime('tap'); paint();
  };
  $('.begin').onclick = () => startDeck(shuffle(D.words.filter(w => pickState.on.has(w.u)).map(w => w.k)));
  $('.sect').onclick = () => sections(n => { pickState.th = n; allWords(); });
}
// The course sections, for the path and for the card picker
export function sections(pick, { here = 0, right } = {}) {
  const sh = openSheet(`<h1 class="mid">Sections</h1><ul class="nodes">${D.outline.map(t => { const ws = D.words.filter(w => w.th === t.n); return `<li${t.n === here ? ' class="next"' : ''}><button data-t="${t.n}"${t.n === here ? ' aria-current="true"' : ''}>${img(t.icon)}<span><b>${esc(t.en)}</b><small class="num">${t.units.length} units, ${ws.length} words</small></span>${right ? right(t) : `<em class="n">${ws.filter(w => state.cards[w.k]).length}/${ws.length}</em>`}</button></li>`; }).join('')}</ul>`);
  sh.querySelector('.nodes').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { closeSheet(); pick(+b.dataset.t); } };
  sh.querySelector('.next')?.scrollIntoView({ block: 'center' });
}
