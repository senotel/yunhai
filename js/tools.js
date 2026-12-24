// Tools: practice outside the lessons. Nothing here is locked: a learner who has never opened a lesson chooses a level and starts.
//   Listening  Speaking  Reading  Characters  Tones  Match  Patterns  Look up  Going to China
// Routes: #tools, #tools.listen, .speak, .read, .read.<chapter>, .write, .write.<character>, .tones, .match, .grammar, .find, .china, .china.<section>
// The level and topic live in js/tools-kit.js (localStorage key pomron.tools); the sentences are graded by tools/tools_index.py.
import { stop } from './audio.js';
import { icon } from './icons.js';
import { $, main, esc } from './core.js';
import { T, turn, scopeBar, setRedraw, index, counts, level, plural } from './tools-kit.js';
import { levelNote } from './tools-level.js';
import { listenPage, tonesPage } from './tools-ear.js';
import { speakPage } from './tools-say.js';
import { readPage, chinaPage } from './tools-read.js';
import { writePage, matchPage, grammarPage, findPage } from './tools-hand.js';

// each tool: route, the character that stands for it, name, what you do, how long
const TOOLS = [
  ['listen', '听', 'Listening', 'Hear it, then choose or build it', '2 min'],
  ['speak', '说', 'Speaking', 'Say it and see how clear it was', '2 min'],
  ['read', '读', 'Reading', '96 stories, tap any word', '3 min'],
  ['write', '写', 'Characters', 'Trace, then write from memory', '2 min'],
  ['tones', '调', 'Tones', 'Hear a word, pick its tones', '1 min'],
  ['match', '配', 'Match', 'Fifteen pairs against the clock', '1 min'],
  ['grammar', '句', 'Patterns', 'Build a sentence around a pattern', '2 min'],
  ['find', '查', 'Look up', 'Any word, with a sentence', '']
];
const PAGES = { listen: listenPage, speak: speakPage, read: readPage, write: writePage, tones: tonesPage, match: matchPage, grammar: grammarPage, find: findPage, china: chinaPage };
function home() {
  setRedraw(home); turn(); stop();
  const quick = ['listen', 'tones', 'match', 'speak', 'write'], q = TOOLS.find(t => t[0] === [...quick].sort((a, b) => (T.n[a] || 0) - (T.n[b] || 0))[0]);
  const total = Object.values(T.n).reduce((a, b) => a + b, 0);
  main.innerHTML = `<div class="page tools thomep"><h1 class="big">Tools</h1>
    ${scopeBar()}<p class="tlevel">${esc(levelNote(level(), counts()))}</p>
    <a class="tquick glass" href="#tools.${q[0]}"><span><small>Quick start · ${q[4]}</small><b>${q[2]}</b><i>${q[3]}</i></span><em>${icon('play')}</em></a>
    <div class="tgrid">${TOOLS.map(([r, g, name, what, min]) => `<a class="ttool glass" href="#tools.${r}"><b class="tg" lang="zh-CN" aria-hidden="true">${g}</b><span><b>${name}</b><small>${what}</small></span>${T.n[r] ? `<em class="num">${T.n[r]}×</em>` : min ? `<em>${min}</em>` : ''}</a>`).join('')}</div>
    <a class="tchina glass" href="#tools.china"><span><b>Going to China</b><small>Manners, apps, paying, trains and what to know first</small></span>${icon('right')}</a>
    <p class="fine tfoot">${total ? `${plural(total, 'session')} done here, ${T.xp} XP. ` : ''}Everything is open from the first day. Change the level any time: it is remembered.</p></div>`;
  index().then(() => { const p = $('.thomep .tlevel'); if (p) p.textContent = levelNote(level(), counts()); }, () => {});
}
export function toolsPage(rest = '') {
  const [a, ...b] = rest.split('.');
  (PAGES[a] || home)(b.join('.'));
}
