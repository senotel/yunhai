// Cloud: the review first, then what looks things up (Flashcards, Dictionary, Pronunciation, Sentence Analyzer, Word Explorer), then practice.
// Routes: #cloud, #cloud.dictionary(.word), #cloud.explorer(.word), #cloud.analyzer(.text), #cloud.check
// What is remembered lives under pomron.cloud (js/cloud-store.js).
import { toolsPart } from './tools.js';
import { stop } from './audio.js';
import { icon } from './icons.js';
import { main } from './core.js';
import { loadLex } from './cloud-lex.js';
import { dictionaryPage } from './cloud-dict.js';
import { analyzerPage } from './cloud-analyzer.js';
import { explorerPage } from './cloud-explorer.js';
import { checkPage } from './cloud-check.js';
import { centerPage, centerHero } from './review-center.js';
import { open as online } from './cloud-server.js';
import { pronunciationPage } from './cloud-pron.js';

const SUB = { dictionary: dictionaryPage, analyzer: analyzerPage, explorer: explorerPage, pronunciation: pronunciationPage, check: checkPage, review: centerPage };   // the other tools
/* ---------- the hub ---------- */
const LOOK = [
  ['cards', 'cards', 'Flashcards'],
  ['cloud.dictionary', 'book', 'Dictionary'],
  ['cloud.pronunciation', 'speaking', 'Pronunciation'],
  ['cloud.analyzer', 'puzzle', 'Sentence Analyzer'],
  ['cloud.explorer', 'match', 'Word Explorer'],
  ['cloud.check', 'pencil', 'Writing Check']
];
function hub() {
  stop();
  main.innerHTML = `<div class="page cl chub"><h1 class="big">Cloud</h1>${centerHero()}
    <nav class="clook" aria-label="Tools">${LOOK.filter(t => t[0] !== 'cloud.check' || online()).map(([to, ic, name]) => `<a class="card ttool" href="#${to}">${icon(ic)}<span><b>${name}</b></span></a>`).join('')}</nav>${toolsPart()}</div>`;
  loadLex().catch(() => {});
}

export function cloudPage(rest = '') {
  const [a, ...b] = rest.split('.');
  if (SUB[a] && (a !== 'check' || online())) return SUB[a](b.join('.'));
  hub();
}
