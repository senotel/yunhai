import { connect } from './store.js';
import { settled } from './settle.js';   // before the press: a tap that comes too soon never reaches it
import './press.js';
import { stop } from './audio.js';
import { icon } from './icons.js';
import { glass } from './glass.js';
import { openFirst, openNode, leave, backOut, midway } from './player.js';
import { start, here, go } from './back.js';
import { toolsPage } from './tools.js';
import { deckBack } from './deck.js';
import { reviewPage } from './review.js';
import { planPage } from './plan-page.js';
import { learn as summit, home } from './path.js';
import { FIRST } from './first-lesson.js';
import { coursesPage, skeleton } from './courses.js';
import { current, made } from './paths.js';
import { needed, inCamp, load as camp } from './camp.js';
import { weekPage, monthPage } from './week.js';
import { me } from './pages.js';
import { streakPage, xpPage } from './progress.js';
import { settings, inbox, applyPrefs, unread } from './settings.js';
import { setPage, ownCards } from './sets.js';
import { filmWords } from './made.js';
import './tag.js';
import { tabAt } from './tabs.js';
import { show } from './tab-badge.js';
import { paintDisplay } from './display.js';
import { start as loading } from './load.js';
import { $, $$, D, main, loadCourse, nodeOf, dueCards, closeSheet, hidePop } from './core.js';
import { turn, side } from './motion.js';
import './touch-light.js';
import { start as offline } from './offline.js';
import * as DICT from './dictionary.js';
DICT.core().then(() => setTimeout(() => (self.requestIdleCallback || setTimeout)(() => DICT.mender().catch(() => {})), 1500)).catch(() => {});   // the common words come over with the course: a first search never waits

/* ---------- routing ---------- */
// Cloud and Progress are fetched just after the start, so that Learn opens at once; when one is asked for sooner, it is drawn as it lands.
const later = (load, name) => { let m = null; const get = () => load().then(x => m = x).catch(() => null); (self.requestIdleCallback || (f => setTimeout(f, 1200)))(get);
  const draw = rest => { if (m) return m[name](rest); const k = key; main.innerHTML = SKEL; get().then(() => { if (key !== k) return; if (m) { m[name](rest); glass(); } else main.innerHTML = '<div class="page"><h1>This page didn’t load</h1><p>Check your connection, then try again.</p></div>'; }); }; draw.soon = () => m ? null : get(); return draw; };
// a page still on its way: its place is held, never a black screen
const SKEL = '<div class="page skel" aria-hidden="true"><i></i><i></i><i></i></div>';
const cloud = later(() => import('./cloud.js'), 'cloudPage'), progress = later(() => import('./progress-tab.js'), 'progressTab'), disc = () => import('./discover.js'), discover = later(disc, 'discoverPage'), getShared = later(disc, 'getPage'), nav = later(() => import('./navigator.js').then(m => navi = m), 'navigatorPage');
const learn = () => made(current()) ? inCamp() && !D.camp ? camp().then(() => { if (page === 'learn') route(); }, () => summit()) : summit() : skeleton();
const PAGES = { learn, courses: coursesPage, cards: () => reviewPage(), allwords: () => reviewPage('chapters'), words: () => cloud('dictionary'), me, plan: planPage, week: weekPage, month: monthPage, streak: streakPage, xp: xpPage, settings, inbox, set: setPage, tools: rest => rest ? toolsPage(rest) : go('cloud'), cloud, progress, discover, get: getShared, navigator: nav };
// pages that belong to a tab; the streak and XP pages keep whichever tab they were opened from
const TAB = { learn: 'learn', courses: 'learn', cards: 'cloud', allwords: 'cloud', set: 'cloud', words: 'cloud', tools: 'cloud', cloud: 'cloud', discover: 'discover', get: 'discover', progress: 'progress', week: 'progress', month: 'progress', navigator: 'learn', plan: 'me', me: 'me', settings: 'me', inbox: 'me' };
let navi = null; let page = '', key = '', tab = 'learn', scrolls = {};
function badge() {
  const n = dueCards().length, m = unread(); show('cloud', n); show('me', m);
}
function route({ back = false } = {}) {
  const h = here() || 'learn', [uid, ...more] = h.split('.'), rest = more.join('.');
  if (key && !$('.deck,.dend')) { scrolls[key] = scrollY; typed[key] = $$('input[type=search],input[type=text],textarea', main).map(x => x.value); }
  closeSheet(); hidePop(); settled();
  if (D.unit[uid] && (nodeOf(uid + '.' + rest) || rest === 'more' && D.unit[uid].camp)) { page = key = ''; leave(); turn(() => { if (here() === h) openNode(uid + '.' + rest); return false; }, { deep: 1 }); return; }
  if (uid === 'first' && FIRST[rest]) { page = key = ''; leave(); openFirst(rest); return; }
  if (uid === 'play' && rest) { page = key = ''; leave(); tab = 'discover'; main.innerHTML = ''; disc().then(m => { if (here() === h) m.playPage(rest); }).catch(() => go('discover')); return; }   // a lesson from Discover
  leave(); stop(); const first = !page && !key && !began, from = key, up = back || UP[from.split('.')[0]] === h || from.startsWith(h + '.'); began = true;
  page = PAGES[uid] ? uid : 'learn'; key = PAGES[uid] ? h : 'learn'; tab = TAB[page] || tab;
  $$('#tabs a').forEach(a => a.dataset.i === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  tabAt($$('#tabs a').findIndex(a => a.hasAttribute('aria-current')));
  const mine = key, tabs = side(), root = !h.includes('.') && $(`#tabs a[data-i="${h}"]`); document.documentElement.dataset.at = root ? h : 'in';   // a tab's own page is beside the others; anything else is deeper
  const swap = () => key === mine && turn(() => {
    if (key !== mine) return false; if (page === 'learn') home();
    scrollTo(0, 0); PAGES[page](rest); badge(); glass();
    if (back) asLeft(key);   // going back returns to where you were on that page
  }, first ? {} : { tabs, deep: tabs || !from ? 0 : up ? -1 : root ? 0 : 1 });
  const soon = !first && PAGES[page].soon?.(); if (!soon) return void swap();   // the page being left stays until the next one is here, for as long as that takes no more than a moment
  let went = false; const once = () => { if (!went) { went = true; swap(); } }; soon.then(once); setTimeout(once, 350);
}
let began = false;
// A page returned to looks the way it was left: what was typed is typed again, and the place on it is found again as soon as the page is
// long enough (a list may take a moment to be drawn). A touch means the learner has moved on, and it stops.
const typed = {};
function asLeft(k) {
  const y = scrolls[k] || 0, t = typed[k] || [], t0 = performance.now(); let own = false, filled = !t.some(Boolean); const mine = () => { own = true; };
  addEventListener('pointerdown', mine, { once: true, capture: true }); addEventListener('wheel', mine, { once: true, passive: true });
  const step = () => {
    if (own || key !== k) return;
    if (!filled) { const xs = $$('input[type=search],input[type=text],textarea', main); if (xs.length) { filled = true; xs.forEach((x, i) => { if (t[i] && x.value !== t[i]) { x.value = t[i]; x.dispatchEvent(new Event('input', { bubbles: true })); } }); } }
    if (Math.abs(scrollY - y) > 1) scrollTo(0, y);
    if ((!filled || Math.abs(scrollY - y) > 1 || performance.now() - t0 < 250) && performance.now() - t0 < 2500) requestAnimationFrame(step);
  }; step();
}
export const redraw = () => { if (page && !document.body.classList.contains('playing')) { const y = scrollY; PAGES[page](key.split('.').slice(1).join('.')); badge(); scrollTo(0, y); } };
// What Back does, from the top layer down (js/back.js calls this): 'stay', '=page' for the page a deck lies on, or the page above this one, used only when the learner came straight here
const UP = { settings: 'me', inbox: 'me', allwords: 'cloud', set: 'cards', plan: 'me', cards: 'cloud', words: 'cloud', get: 'discover' };
function onBack() {
  if (!$('#pop').hidden) { hidePop(); return 'stay'; }
  if ($('.unf')) { $('.unf').close(); return 'stay'; }
  if ($('#pick')?.open) { $('#pick').close(); return 'stay'; }
  if ($('#sheet').open) { closeSheet(); return 'stay'; }
  const langs = $('.lgp:not(.bye)'); if (langs) { langs.shut(); return 'stay'; }   // the list of languages (js/lang-pick.js)
  if ($('.dpad')) { $('.dpad').shut(); return 'stay'; }
  const film = $('.yr .yr-x, .opn .op-x'); if (film) { film.click(); return 'stay'; }
  if (document.body.classList.contains('playing')) return deckBack() || backOut();
  if (page === 'navigator') return navi?.navBack() ? 'stay' : 'learn';
  const at = /^discover\.make\.(\d)$/.exec(key); if (at) return +at[1] > 1 ? 'discover.make.' + (at[1] - 1) : 'discover';   // designing: one step back, nothing lost
  if (page === 'courses' && key !== page) return key.split('.').slice(0, -1).join('.');
  if (page === 'discover' && key !== page) return 'discover';
  if (page === 'tools') return key.split('.').length > 2 ? key.split('.').slice(0, -1).join('.') : 'cloud';
  if (key.startsWith('cloud.analyzer.')) return 'cloud.check';   // a checked sentence taken apart
  if ((page === 'cloud' || page === 'progress') && key !== page) return key.split('.').slice(0, -1).join('.');   // cloud.explorer.<word>, cloud.explorer, cloud
  if (page === 'settings' && key !== 'settings') return ['settings.licenses', 'settings.reports'].includes(key) ? 'settings.more' : 'settings';
  return UP[page] || (page === 'streak' || page === 'xp' ? (tab === 'learn' ? 'learn' : tab) : 'learn');
}
// a finished lesson, or one not begun, is not a page to come back to; one that is under way is
const passing = h => { const [u, ...n] = h.split('.'); return (u === 'play' || !!(D.unit[u] && nodeOf(u + '.' + n.join('.')))) && !midway(); };
const layered = () => !!$('.unf,.dpad') || $('#sheet').open || $('#pick')?.open || !$('#pop').hidden || document.body.classList.contains('playing');
try { history.scrollRestoration = 'manual'; } catch { /* not supported */ }
$$('#tabs a').forEach(a => a.insertAdjacentHTML('afterbegin', icon(a.dataset.i)));
applyPrefs(); paintDisplay();
const bar = loading(); bar.to(.62);   // the program is here; next the course, then the first page
loadCourse().then(() => { bar.to(.8); return needed() ? camp().catch(() => {}) : 0; }).then(() => {
  bar.to(.92);
  // Landing on the app is always landing on Learn: a launch, a reload, or coming back after a while. Only a shared link keeps its place
  // (and the test scripts, which open one page after another).
  let keep = false; try { keep = !!sessionStorage.getItem('yh.keep'); sessionStorage.removeItem('yh.keep'); } catch { /* storage may be blocked */ }   // a new version was put in: same page
  if (location.hash && !keep && !location.hash.startsWith('#get.') && !navigator.webdriver) history.replaceState(null, '', location.pathname + location.search);
  let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away > 18e5 && !document.body.classList.contains('playing') && page !== 'learn') { closeSheet(); location.hash = 'learn'; } });
  // one after the other, so that nothing fights for the connection: what the other searches read, the whole dictionary, what checks speech, the rare words
  const idle = self.requestIdleCallback || setTimeout, light = navigator.connection?.saveData;
  const speech = () => import('./speech.js').then(m => m.ahead()), rest = [async () => offline(), () => DICT.keep(), () => import('./cloud-lex.js').then(m => m.loadLex()), () => import('./find.js').then(m => m.ready()), () => DICT.core(true), () => import('./cloud-explorer.js').then(m => m.load()), camp, DICT.ready,
    async () => { const [l, { C }] = await Promise.all([import('./langs.js'), import('./cloud-store.js')]); return l.ahead([C.mean, ...(C.langs || [])]); }];   // the learner's own languages
  setTimeout(async () => { for (const f of light ? [] : rest) try { await f(); } catch { /* the page that needs it asks again */ } idle(async () => { try { await speech(); if (!light) await DICT.ahead(); } catch { /* next time */ } }); }, 0);
  ownCards(); filmWords(); start(location.hash, route, onBack, layered, passing); route(); requestAnimationFrame(() => bar.done());
  connect(() => { applyPrefs(); paintDisplay(); ownCards(); redraw(); });
}).catch(e => { console.error(e); bar.done(); main.innerHTML = '<div class="page"><h1>The course didn’t load</h1><p>Check your connection, then reload the page.</p></div>'; });
