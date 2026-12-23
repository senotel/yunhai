import { connect } from './store.js';
import { stop } from './audio.js';
import { icon } from './icons.js';
import { glass } from './glass.js';
import { openNode, leave } from './player.js';
import { cardsPage, allWords } from './deck.js';
import { learn, home } from './path.js';
import { words, me } from './pages.js';
import { paintDisplay } from './display.js';
import { $, $$, D, main, loadCourse, nodeOf, dueCards, closeSheet, hidePop } from './core.js';

/* ---------- routing ---------- */
const PAGES = { learn, cards: cardsPage, allwords: allWords, words, me };
let page = '', scrolls = {};
function badge() { const n = dueCards().length, b = $('#due'); b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'learn', [uid, rest] = h.split('.');
  if (page) scrolls[page] = scrollY;
  closeSheet(); hidePop();
  if (D.unit[uid] && nodeOf(uid + '.' + rest)) { page = ''; leave(); openNode(uid + '.' + rest); return; }
  leave(); stop();
  page = PAGES[h] ? h : 'learn';
  $$('#tabs a').forEach(a => a.getAttribute('href') === '#' + (page === 'allwords' ? 'cards' : page) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const i = $$('#tabs a').findIndex(a => a.hasAttribute('aria-current'));
  $('#tabs').style.setProperty('--i', i);
  if (page === 'learn') home();
  scrollTo(0, 0); PAGES[page](); badge(); glass();
}
$$('#tabs a').forEach(a => a.insertAdjacentHTML('afterbegin', icon(a.dataset.i)));
$$('#tabs a').forEach(a => a.addEventListener('click', () => { if (a.hasAttribute('aria-current')) scrollTo({ top: 0, behavior: 'smooth' }); }));
paintDisplay();
loadCourse().then(() => { addEventListener('hashchange', route); route(); connect(() => { paintDisplay(); if (page && !document.body.classList.contains('playing')) { PAGES[page](); badge(); } }); })
  .catch(e => { console.error(e); main.innerHTML = '<div class="page"><h1>The course didn’t load</h1><p>Check your connection, then reload the page.</p></div>'; });
