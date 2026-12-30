// Tools: practice outside the lessons. Nothing here is locked: a learner who has never opened a lesson chooses a level and starts.
//   Listening  Speaking  Reading  Characters  Tones  Match  Patterns  Going to China
// Cloud shows the first four (toolsPart); all of them are on #tools.all; the level is chosen inside each. Routes: #tools.all, #tools.listen, .speak, .read, .read.<chapter>, .write, .write.<character>, .tones, .match, .grammar, .china, .china.<section>
// The level and topic live in js/tools-kit.js (localStorage key pomron.tools); the sentences are graded by tools/tools_index.py.
import { icon } from './icons.js';
import { turn, page, setRedraw } from './tools-kit.js';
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
const grid = list => `<div class="tgrid">${list.map(([r, g, name]) => `<a class="ttool glass" href="#tools.${r}"><b class="tg" lang="zh-CN" aria-hidden="true">${g}</b><span><b>${name}</b></span></a>`).join('')}</div>`;
// What stands on Cloud: the four skills, and the way to the rest
export function toolsPart() {
  turn();
  return `<section class="tools tpart" id="tools"><a class="tsec2" href="#tools.all"><h2>Practice</h2>${icon('right')}</a>${grid(TOOLS.slice(0, 4))}</section>`;
}
function allPage() { setRedraw(allPage); page('tallp', 'All practice', grid(TOOLS), { scope: false }); }
export function toolsPage(rest = '') {
  const [a, ...b] = rest.split('.'); if (a === 'all') return allPage();
  (PAGES[a] || listenPage)(b.join('.'));
}
