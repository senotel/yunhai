// Tools: practice outside the lessons. Nothing here is locked: a learner who has never opened a lesson chooses a level and starts.
//   Flashcards on top (js/review.js to choose, js/deck.js to review), then Listening  Speaking  Reading  Characters  Tones  Match  Patterns  Going to China
// Their front page is the lower half of Cloud (toolsPart). Routes: #tools.listen, .speak, .read, .read.<chapter>, .write, .write.<character>, .tones, .match, .grammar, .china, .china.<section>
// The level and topic live in js/tools-kit.js (localStorage key pomron.tools); the sentences are graded by tools/tools_index.py.
import { course as road } from './camp.js';
import { bdg } from './tab-badge.js';
import { neediest } from './deck.js';
import { $, D, main, esc, dueCards } from './core.js';
import { turn, scopeBar, setRedraw } from './tools-kit.js';
import { listenPage, tonesPage } from './tools-ear.js';
import { speakPage } from './tools-say.js';
import { readPage, chinaPage } from './tools-read.js';
import { writePage, matchPage, grammarPage } from './tools-hand.js';

// each tool: route, the character that stands for it, name
const TOOLS = [
  ['listen', '听', 'Listening'],
  ['speak', '说', 'Speaking'],
  ['read', '读', 'Reading'],
  ['write', '写', 'Characters'],
  ['tones', '调', 'Tones'],
  ['match', '配', 'Match'],
  ['grammar', '句', 'Patterns'],
  ['china', '行', 'Going to China']
];
const PAGES = { listen: listenPage, speak: speakPage, read: readPage, write: writePage, tones: tonesPage, match: matchPage, grammar: grammarPage, china: chinaPage };
// Flashcards lead Cloud (js/cloud.js hub): the card that needs you most lies on top. What to review is chosen on the next page (js/review.js).
export function cardsHero() {
  const due = dueCards(), topw = D.byKey[neediest(1)[0]] || road().words[0], n = Math.min([...topw.w].length, 5);
  return `<a class="tcards glass" href="#cards"><span class="tcstack" aria-hidden="true"><i></i><i></i><span><b lang="zh-CN" class="n${n}">${esc(topw.w)}</b></span></span>
      <span class="tcinfo"><b class="tct">Flashcards</b>${due.length ? `<span class="tcdue"><b class="num">${due.length}</b><span>due</span></span>` : ''}<span class="btn main tcgo">Review${bdg(due.length)}</span></span></a>`;
}
// The tools stand under Cloud's own, on the same page (js/cloud.js hub). html, and what to do once it is on the page.
export function toolsPart() {
  turn();
  const html = `<section class="tools tpart" id="tools"><h2 class="tsec2">Practice</h2><div class="tlev">${scopeBar()}</div>
    <div class="tgrid">${TOOLS.map(([r, g, name]) => `<a class="ttool glass" href="#tools.${r}"><b class="tg" lang="zh-CN" aria-hidden="true">${g}</b><span><b>${name}</b></span></a>`).join('')}</div></section>`;
  return { html, bind() {
    if (!$('.tpart')) return;
    setRedraw(() => { const old = $('.tpart'); if (!old) return; const top = $('.chub .tcards'); if (top) top.outerHTML = cardsHero(); const p = toolsPart(); old.outerHTML = p.html; p.bind(); });
  } };
}
export function toolsPage(rest = '') {
  const [a, ...b] = rest.split('.');
  (PAGES[a] || listenPage)(b.join('.'));
}
