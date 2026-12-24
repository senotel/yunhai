// Tools: practice outside the lessons. Nothing here is locked: a learner who has never opened a lesson chooses a level and starts.
//   Flashcards on top (js/deck.js does the reviewing), then Listening  Speaking  Reading  Characters  Tones  Match  Patterns  Going to China
// Their front page is the lower half of Cloud (toolsPart). Routes: #tools.listen, .speak, .read, .read.<chapter>, .write, .write.<character>, .tones, .match, .grammar, .china, .china.<section>
// The level and topic live in js/tools-kit.js (localStorage key pomron.tools); the sentences are graded by tools/tools_index.py.
import { state } from './store.js';
import { startDeck, neediest } from './deck.js';
import { $, D, main, esc, dueCards, starred } from './core.js';
import { T, turn, scopeBar, setRedraw, index, counts, level } from './tools-kit.js';
import { levelNote } from './tools-level.js';
import { listenPage, tonesPage } from './tools-ear.js';
import { speakPage } from './tools-say.js';
import { readPage, chinaPage } from './tools-read.js';
import { writePage, matchPage, grammarPage } from './tools-hand.js';

// each tool: route, the character that stands for it, name, what you do, how long
const TOOLS = [
  ['listen', '听', 'Listening', 'Hear it, then choose or build it', '2 min'],
  ['speak', '说', 'Speaking', 'Say it and see how clear it was', '2 min'],
  ['read', '读', 'Reading', '96 stories, tap any word', '3 min'],
  ['write', '写', 'Characters', 'Trace, then write from memory', '2 min'],
  ['tones', '调', 'Tones', 'Hear a word, pick its tones', '1 min'],
  ['match', '配', 'Match', 'Fifteen pairs against the clock', '1 min'],
  ['grammar', '句', 'Patterns', 'Build a sentence around a pattern', '2 min'],
  ['china', '行', 'Going to China', 'Manners, apps, paying, trains', '']
];
const PAGES = { listen: listenPage, speak: speakPage, read: readPage, write: writePage, tones: tonesPage, match: matchPage, grammar: grammarPage, china: chinaPage };
// Flashcards lead the page: the card that needs you most lies on top, and one tap starts the review.
// Everything the Cards page offers is one tap from here: all words, starred words, your sets, mode and count (#cards, #allwords).
function cardsHero() {
  const due = dueCards(), met = Object.keys(state.cards).filter(k => D.byKey[k]).length, n = Math.max(5, +state.opt.count || 20);
  const ks = met ? neediest(n) : D.words.filter(w => !w.own).slice(0, n).map(w => w.k), topw = D.byKey[ks[0]] || D.words[0];
  const stars = Object.keys(state.stars).filter(k => starred(k) && D.byKey[k]), sets = Object.values(state.sets || {}).filter(x => x && !x.gone).length, len = [...topw.w].length;
  const head = due.length ? `<b class="num">${due.length}</b><span>due today</span>` : met ? '<span>All caught up</span>' : `<b class="num">${D.words.filter(w => !w.own).length.toLocaleString('en')}</b><span>words to learn</span>`;
  const sayit = due.length ? 'The words you need the most, weakest first.' : met ? 'Nothing is due. A round now keeps your weakest words strong.' : 'Start with the first twenty. Turn a card, then keep it or see it again.';
  return { ks, stars, html: `<section class="tcards glass" aria-label="Flashcards">
      <button class="tcstack" aria-label="Review now"><i></i><i></i><span><b lang="zh-CN" class="n${Math.min(len, 5)}">${esc(topw.w)}</b></span></button>
      <div class="tcinfo"><small>Flashcards</small><p class="tcdue">${head}</p><p class="tcsay">${sayit}</p><button class="btn main tcgo">${due.length ? 'Review now' : met ? 'Review anyway' : 'Start'}</button></div>
      <nav class="tclinks" aria-label="More cards"><a href="#allwords"><b>All words</b><em class="num">${D.words.filter(w => !w.own).length.toLocaleString('en')}</em></a>${stars.length ? `<button class="tcstars"><b>Starred</b><em class="num">${stars.length}</em></button>` : '<a href="#cards"><b>Starred</b><em class="num">0</em></a>'}<a href="#cards"><b>Sets</b><em>${sets ? `<span class="num">${sets}</span>, ` : ''}${sets ? 'mode' : 'Mode, count'}</em></a></nav>
    </section>` };
}
// The tools stand under Cloud's own, on the same page (js/cloud.js hub). html, and what to do once it is on the page.
export function toolsPart() {
  turn(); const hero = cardsHero();
  const html = `<section class="tools tpart" id="tools"><h2 class="tsec2">Practice</h2>${hero.html}
    <div class="tlev">${scopeBar()}<p class="tlevel">${esc(levelNote(level(), counts()))}</p></div>
    <div class="tgrid">${TOOLS.map(([r, g, name, what, min]) => `<a class="ttool glass" href="#tools.${r}"><b class="tg" lang="zh-CN" aria-hidden="true">${g}</b><span><b>${name}</b><small>${what}</small></span>${T.n[r] ? `<em class="num">${T.n[r]}×</em>` : min ? `<em>${min}</em>` : ''}</a>`).join('')}</div></section>`;
  return { html, bind() {
    const box = $('.tpart'), go = () => startDeck(hero.ks); if (!box) return;
    setRedraw(() => { const old = $('.tpart'); if (!old) return; const p = toolsPart(); old.outerHTML = p.html; p.bind(); });
    $('.tcgo', box).onclick = go; $('.tcstack', box).onclick = go;
    if ($('.tcstars', box)) $('.tcstars', box).onclick = () => startDeck([...hero.stars].sort(() => Math.random() - .5));
    index().then(() => { const p = $('.tpart .tlevel'); if (p) p.textContent = levelNote(level(), counts()); }, () => {});
  } };
}
export function toolsPage(rest = '') {
  const [a, ...b] = rest.split('.');
  (PAGES[a] || listenPage)(b.join('.'));
}
