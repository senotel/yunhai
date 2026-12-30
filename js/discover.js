// Discover: find a chapter, a lesson or a course by word or theme; design your own; keep the ones you like.
// Routes: #discover, #discover.liked, #discover.item.<id>, #discover.make.<step>, #get.<code> (a shared link), #play.<id>.<n>
// Search and the choice of words run on the phone (js/find.js); what a lesson is made of is in js/made.js.
import { $, $$, D, main, esc, thumb, photo, loadTheme, say, openSheet, closeSheet, toast, nodeIds, done } from './core.js';
import { icon } from './icons.js';
import { go, goBack } from './back.js';
import { top, ask, snack } from './ui.js';
import { stop, read1 } from './audio.js';
import { chime, sfx } from './sfx.js';
import { glass } from './glass.js';
import { openWord } from './pages.js';
import { openMade } from './player.js';
import { span } from './film-time.js';
import { filmWord, filmStrip, foldRow, opens } from './film-word.js';
import { ready, exact, chapters, themeWords, fits, plainly } from './find.js';
import { course as road } from './camp.js';
import { BLOCKS, BLOCK, TEMPLATES, split, minutes, wordsOf, lessonDone, cover, mine, likes, isLiked, like, store, remove, noteSearch, newId, draft, saveDraft, dropDraft, find, link, open, shelf } from './made.js';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const size = it => it.kind === 'course' ? plural(wordsOf(it).length, 'word') : `${plural(wordsOf(it).length, 'word')} · ${minutes(wordsOf(it).length, it.flow)} min`;
const heart = it => `<button class="dheart" data-like="${it.id}" aria-pressed="${isLiked(it.id)}" aria-label="Like ${esc(it.name)}">${icon('heart')}</button>`;
const card = (it, bare) => `<li class="zcard"><a href="#discover.item.${it.id}">${thumb(cover(it))}<span><b>${esc(it.name)}</b><small>${size(it)}</small>${it.by && it.by !== 'Yunhai' && !it.film ? `<em>${esc(it.by)}</em>` : ''}</span>${bare ? icon('right') : ''}</a>${bare ? '' : heart(it)}</li>`;
const list = its => `<ul class="zlist card">${its.map(x => card(x)).join('')}</ul>`, shelfList = its => `<ul class="zlist card">${its.map(x => card(x, true)).join('')}</ul>`;
const unitRow = (u, ws = []) => `<li class="zcard"><a href="#learn.${u.id}" data-unit="${u.id}">${thumb(u.pic)}<span><b>${esc(u.en)}</b><small>Chapter ${u.i + 1}${ws.length ? ` · <i lang="zh-CN">${ws.slice(0, 3).map(w => esc(w.w)).join(' ')}</i>` : ''}</small></span>${icon('right')}</a></li>`;
const wordRow = w => `<li class="dword"><button data-word="${esc(w.k)}"><b lang="zh-CN">${esc(w.w)}</b><span><small>${esc(w.p)}</small>${esc(w.g)}</span></button>${say(read1(w.w, w.p))}</li>`;
const SHARE = '<svg class="ic" viewBox="0 0 256 256" aria-hidden="true"><path d="M224,112v96a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V112A16,16,0,0,1,48,96H80a8,8,0,0,1,0,16H48v96H208V112H176a8,8,0,0,1,0-16h32A16,16,0,0,1,224,112ZM93.66,69.66,120,43.31V136a8,8,0,0,0,16,0V43.31l26.34,26.35a8,8,0,0,0,11.32-11.32l-40-40a8,8,0,0,0-11.32,0l-40,40A8,8,0,0,0,93.66,69.66Z"/></svg>';
main.addEventListener('click', e => {
  const h = e.target.closest('[data-like]'); if (!h) return; const it = find(h.dataset.like); if (!it) return;
  e.preventDefault(); const on = like(it); $$(`[data-like="${it.id}"]`).forEach(b => b.setAttribute('aria-pressed', on)); chime('tap');
  if (on) h.querySelector('.ic').animate?.([{ transform: 'scale(.6)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3,1.4,.5,1)' });
});

/* ---------- the front page ---------- */
let q = '', turn = 0;
const IDEAS = ['Weddings', 'Technology', 'Food', 'Travel', 'Feelings', 'Work'];
// a design nobody began: opened and left with nothing chosen, or another one opened for changing and left as it was
const same = d => { const it = d.of && find(d.of); return !!it && d.name === (d.id ? it.name : '') && (!d.id || d.about === (it.about || '')) && d.words.join() === wordsOf(it).map(w => w.k).join() && d.flow.join() === it.flow.join() && JSON.stringify(d.say || {}) === JSON.stringify(it.say || {}); };
const empty = d => !d || !(d.kind || d.theme?.trim() || d.words?.length) || same(d);
// a finished one: Back from its page leads to where the making began, not into the steps
export const born = (id, from = 'discover') => { go(from, { back: true }); if (from !== 'discover.item.' + id) go('discover.item.' + id); };
// the course to go on with: one that was begun, else the first not finished
const first = its => { const open = its.filter(x => x.kind === 'course' && x.lessons.some((_, i) => !lessonDone(x, i))); return open.find(x => x.lessons.some((_, i) => lessonDone(x, i))) || open[0]; };
const lead = it => { const at = it.lessons.findIndex((_, i) => !lessonDone(it, i)); return `<section class="dlead"><a href="#discover.item.${it.id}">${photo(cover(it))}<h2>${esc(it.name)}</h2><p>${at ? `Lesson ${at + 1} of ${it.lessons.length}` : `${plural(it.lessons.length, 'lesson')} · ${size(it)}`}</p></a><a class="btn main wide" href="#play.${it.id}.${at}">${at ? 'Continue' : 'Start'}</a></section>`; };
let allCourses = false;   // the whole shelf is open; it stays open for this visit
function home() {
  stop(); if (draft() && empty(draft())) dropDraft(); const d = draft(), own = mine(), top1 = first([...own, ...shelf()]), rest = its => its.filter(x => x !== top1), u = top1 && D.units.find(x => x.pic === cover(top1)); if (u) loadTheme(u.th).catch(() => {});
  main.innerHTML = `<div class="page disc"><header class="ztop"><h1 class="big">Discover</h1><a class="round glass" href="#discover.liked" aria-label="Liked">${icon('heart')}</a></header>
    <label class="search">${icon('search')}<input id="dq" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="A word or a theme" aria-label="Search courses" value="${esc(q)}"><button class="clr ib" type="button" aria-label="Clear search"${q ? '' : ' hidden'}>${icon('x')}</button></label>
    <div class="dideas chips" role="group" aria-label="Ideas">${IDEAS.map(x => `<button data-idea="${x}">${x}</button>`).join('')}</div>
    <div class="zres" aria-live="polite"></div>
    <div class="dhome">${top1 ? lead(top1) : ''}${rest(own).length ? `<h3>Yours</h3>${list(rest(own))}` : ''}<div class="hrow"><h3>Courses</h3>${allCourses ? '' : '<button class="more dall">Show all</button>'}</div>${shelfList(allCourses ? rest(shelf()) : rest(shelf()).slice(0, 3))}
    <h3>Make your own</h3><ul class="nodes dmake"><li><a href="#discover.make.${d ? d.step || 1 : 1}"><i class="sq">${icon('pencil')}</i><span><b>${d ? 'Carry on designing' : 'Design a lesson'}</b></span>${icon('right')}</a></li><li><a href="#discover.film"><i class="sq">${icon('film')}</i><span><b>Learn a movie or series</b></span>${icon('right')}</a></li></ul></div></div>`;
  const inp = $('#dq'); let t = 0;
  let note = 0; inp.oninput = () => { q = inp.value; clearTimeout(t); t = setTimeout(results, 30); clearTimeout(note); note = setTimeout(() => noteSearch(q), 1500); };
  // the ideas wait inside the search: they come when it is opened, and go when it is left empty
  inp.onfocus = () => $('.disc').classList.add('dseek'); inp.onblur = () => setTimeout(() => { if (!q.trim()) $('.disc')?.classList.remove('dseek'); }, 250); if (q.trim()) $('.disc').classList.add('dseek');
  inp.onkeydown = e => { if (e.key === 'Enter') { inp.blur(); results(); } };
  $('.dideas').onclick = e => { const b = e.target.closest('[data-idea]'); if (!b) return; q = q === b.dataset.idea ? '' : b.dataset.idea; inp.value = q; if (q) noteSearch(q); chime('tap'); results(); };
  $('.disc').addEventListener('click', e => { const w = e.target.closest('[data-word]'), u = e.target.closest('[data-unit]'), m = e.target.closest('[data-makeof]'); if (w) openWord(w.dataset.word); if (u) { e.preventDefault(); toUnit(u.dataset.unit); } if (m) startWith(m.dataset.makeof); });
  $('.dall')?.addEventListener('click', e => { allCourses = true; e.currentTarget.parentNode.nextElementSibling.outerHTML = shelfList(rest(shelf())); $('.dall').remove(); });
  $('.disc .clr').onclick = () => { q = inp.value = ''; results(); inp.focus(); };
  if (q.trim()) results(); ready().catch(() => {});
}
// a chapter opens at the first stop not finished yet
const toUnit = id => { const u = D.unit[id]; import('./core.js').then(c => { const ids = c.nodeIds(u); go(ids.find(x => !c.done(x)) || ids[0]); }); };
async function results() {
  const box = $('.zres'), home = $('.dhome'), mark = ++turn, t = q.trim(); if (!box) return;
  $$('[data-idea]').forEach(b => b.setAttribute('aria-pressed', b.dataset.idea.toLowerCase() === t.toLowerCase())); $('.disc .clr').hidden = !q; $('.disc').classList.toggle('dfull', !!t);
  if (!t) { box.innerHTML = ''; home.hidden = false; return; }
  const now = plainly(t); if (now && (now.units.length || now.ws.length)) { home.hidden = true; box.innerHTML = `${now.units.length ? `<h3>Chapters</h3><ul class="zlist card">${now.units.map(u => unitRow(u, now.hits(u))).join('')}</ul>` : ''}${now.ws.length ? `<h3>Words</h3><ul class="zlist card">${now.ws.map(wordRow).join('')}</ul>` : ''}`; }
  let r, made; try { [r, made] = await Promise.all([chapters(t, 4), fits(t, [...mine(), ...likes().filter(x => x.by !== 'Yunhai' && x.by), ...shelf()])]); } catch { box.innerHTML = '<p class="none">Search did not load. Check your connection.</p>'; home.hidden = true; return; }
  if (mark !== turn || !box.isConnected) return;
  const ws = exact(t).slice(0, 3), th = await themeWords(t, 8), near = th.words.slice(0, Math.min(8, th.good)).filter(w => !ws.includes(w)).slice(0, 6 - ws.length); if (mark !== turn) return;
  const seen = new Set(), its = made.filter(x => !seen.has(x.id) && seen.add(x.id)).slice(0, 4);
  home.hidden = true;
  const make1 = `<button class="btn wide dmk" data-makeof="${esc(t)}">${icon('plus')}Make one about “${esc(t)}”</button>`;
  // nothing matches: say so and offer the one thing that answers the search, not chapters that have nothing to do with it
  if (!r.sure && !ws.length) { box.innerHTML = `<p class="dnone"><b>Nothing called “${esc(t)}” yet.</b></p>${make1}${its.length ? `<h3>Lessons and courses</h3>${list(its)}` : ''}`; return; }
  // the closest words are called that, and a chapter with none of them stays away
  box.innerHTML = `${r.sure && r.units.length ? `<h3>Chapters</h3><ul class="zlist card">${r.units.slice(0, 3).map(u => unitRow(u, r.hits(u))).join('')}</ul>` : ''}
    <h3>${ws.length ? 'Words' : `Closest to “${esc(t)}”`}</h3><ul class="zlist card">${[...ws, ...near].map(wordRow).join('')}</ul>
    ${its.length ? `<h3>Lessons and courses</h3>${list(its)}` : ''}${make1}`;
}
function liked() {
  const ls = likes();
  main.innerHTML = `<div class="page disc">${top('Liked', { back: '#discover' })}${ls.length ? list(ls) : `<div class="dempty">${icon('heart')}<h2>Nothing liked yet</h2><p>Tap a heart to keep it here.</p><a class="btn main" href="#discover">Find one</a></div>`}</div>`;
}

/* ---------- one lesson or course ---------- */
function item(id, it = find(id)) {
  stop(); if (!it) { main.innerHTML = `<div class="page disc">${top('', { back: '#discover' })}<div class="dempty"><h2>This one is gone</h2><p>It may have been deleted on this device.</p><a class="btn main" href="#discover">Back to Discover</a></div></div>`; return; }
  const ws = wordsOf(it), own = mine().some(x => x.id === it.id), at = Math.max(0, it.lessons.findIndex((_, i) => !lessonDone(it, i))), begun = it.lessons.some((_, i) => lessonDone(it, i)), pic = cover(it), u = D.units.find(x => x.pic === pic);
  // a course lists its lessons and folds its words; one lesson is its words. The fold is the last row, so what it opens moves nothing above it
  const fold = it.kind === 'course', change = own ? it.film ? '' : `<li><button class="ded"><i class="sq">${icon('pencil')}</i><span><b>Change</b></span>${icon('right')}</button></li>` : `<li><button class="dcopy"><i class="sq">${icon('pencil')}</i><span><b>Make my own version</b></span>${icon('right')}</button></li>`, words = `<ul class="zlist card">${ws.map(wordRow).join('')}</ul>`;
  main.innerHTML = `<div class="page disc ditem">${top('', { back: '#discover', cls: 'bare', right: it.film ? '' : `<button class="ib dshare" aria-label="Share">${SHARE}</button>${heart(it)}` })}<div class="dcover">${photo(pic)}</div><h1>${esc(it.name)}</h1><p class="dby">${esc(it.by || 'You')} · ${size(it)}</p>${it.about ? `<p class="dabout">${esc(it.about)}</p>` : ''}
    <a class="btn main wide dgo" href="#play.${it.id}.${at}">${icon('play')}${begun && fold ? `Lesson ${at + 1}` : 'Start'}</a>${it.film ? filmStrip(it) : ''}
    ${fold ? `<h3>Lessons</h3><ul class="nodes">${it.lessons.map((l, i) => `<li><a href="#play.${it.id}.${i}"><i class="sq num">${i + 1}</i><span><b lang="zh-CN">${l.words.slice(0, 4).map(k => esc(D.byKey[k]?.w || '')).join(' ')}</b><small>${plural(l.words.length, 'word')} · ${it.film ? span(it.film, l) : minutes(l.words.length, it.flow) + ' min'}</small></span>${lessonDone(it, i) ? `<em>${icon('yes')}</em>` : icon('right')}</a></li>`).join('')}</ul>` : `<h3>Words</h3>${words}`}
    ${fold || change ? `<ul class="nodes dacts">${change}${fold ? foldRow('words', 'cards', 'Words', ws.length) : ''}</ul>` : ''}${fold ? `<div class="dwords" hidden>${words}</div>` : ''}
    ${own ? `<button class="btn wide del ddel">${icon('trash')}Delete</button>` : ''}</div>`;
  if (u) loadTheme(u.th).catch(() => {});
  $('.ditem').addEventListener('click', e => { const w = e.target.closest('[data-word]'); if (w) it.film ? filmWord(it, w.dataset.word) : openWord(w.dataset.word, '', ws); });
  opens($('.dfold'), $('.dwords')); $('.dshare')?.addEventListener('click', () => share(it));
  const edit = own => { saveDraft({ of: it.id, step: 3, kind: it.kind, from: 'words', theme: '', words: ws.map(w => w.k), n: ws.length, say: { ...it.say }, flow: [...it.flow], tpl: '', name: own ? it.name : '', about: own ? it.about : '', ...(own ? { id: it.id, t: it.t } : {}) }); go('discover.make.3'); };
  $('.ded')?.addEventListener('click', () => edit(true)); $('.dcopy')?.addEventListener('click', () => edit(false));
  $('.ddel')?.addEventListener('click', async () => { if (!await ask({ title: `Delete “${it.name}”?`, text: 'What you learned from it stays.', yes: 'Delete', danger: true })) return; const undo = remove(it.id); go('discover', { back: true }); snack('Deleted', () => { undo(); go('discover'); }); });
}
async function share(it) {
  const url = link(it);
  if (navigator.share) { try { await navigator.share({ title: it.name, text: `${it.name}: learn ${wordsOf(it).length} Chinese words`, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { openSheet(`<h1 class="mid">Share</h1><p>Copy this link.</p><textarea class="dlink" readonly rows="5">${esc(url)}</textarea>`); $('.dlink')?.select(); }
}

/* ---------- designing one, step by step ---------- */
// Every tap is kept in the draft, so going back, leaving or closing the app loses nothing.
const blank = () => ({ step: 1, kind: '', from: 'theme', theme: '', words: [], out: [], n: 0, flow: [...TEMPLATES[0][3]], tpl: 'balanced', name: '', about: '' });
let W = null;
const keep = () => saveDraft(W);
const startWith = theme => { W = { ...blank(), kind: '', theme }; keep(); go('discover.make.1'); };
const RANGE = { lesson: [3, 10, 6], course: [8, 40, 15] }, STEPS = 4;
function frame(n, title, sub, body, label, ok = true) {
  main.innerHTML = `<div class="page disc dwiz"><header class="tbar"><button class="ib dprev" aria-label="Back">${icon('left')}</button><div class="dprog" role="img" aria-label="Step ${n} of ${STEPS}">${Array.from({ length: STEPS }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div><button class="ib dquit" aria-label="Close">${icon('x')}</button></header>
    <h1>${title}</h1>${sub ? `<p class="zsub">${sub}</p>` : ''}${body}</div><footer class="zfoot"${label ? '' : ' hidden'}><button class="btn main wide dnext"${ok ? '' : ' disabled'}>${label || 'Next'}</button></footer>`;
  $('.dprev').onclick = () => n === 3 && W.of ? goBack('discover.item.' + W.of) : n > 1 ? go('discover.make.' + (n - 1), { back: true }) : go('discover', { back: true });   // home() clears a design nobody began
  $('.dquit').onclick = () => { if (empty(W)) { dropDraft(); W = null; return go('discover', { back: true }); } go('discover', { back: true }); snack('Your design is saved', () => { dropDraft(); W = null; go('discover'); }, 'Discard'); };
  $('.dnext').onclick = () => go('discover.make.' + (n + 1));
  W.step = n; keep(); glass();
}
const able = on => { $('.dnext').disabled = !on; };

// one choice, one press: the answer itself goes on
function step1() {
  const opt = (v, ic, name, what) => `<li><button data-v="${v}"><i class="sq">${icon(ic)}</i><span><b>${name}</b><small>${what}</small></span>${icon('right')}</button></li>`;
  frame(1, 'What are you making?', '', `<ul class="nodes dopts">${opt('lesson', 'lesson', 'A lesson', '3 to 10 words')}${opt('course', 'list', 'A course', '8 to 40 words, 5 in each lesson')}</ul>`, '');
  $('.dopts').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; if (v !== W.kind) { W.kind = v; const [lo, hi, mid] = RANGE[v]; W.n = W.from === 'words' && W.words.length ? Math.max(lo, Math.min(hi, W.words.length)) : mid; if (W.from === 'theme') W.words = []; else W.words = W.words.slice(0, hi); } keep(); chime('tap'); go('discover.make.2'); };
}
const THEMES = ['Weddings', 'Technology', 'Food', 'Travel', 'Work', 'Money', 'Health', 'Feelings', 'Weather', 'Home', 'Movies', 'University', 'Sport', 'Animals', 'Law', 'News'];
// the themes nearest to each of the course's sixteen parts: those of the chapter the learner is in stand first
const NEAR = { 1: ['Weddings', 'Feelings'], 2: ['Home', 'Money'], 3: ['Food'], 4: ['Feelings', 'Weddings'], 5: ['Health', 'Sport'], 6: ['Travel', 'Weather'], 7: ['Money', 'Work'], 8: ['Work', 'Money'], 9: ['Work', 'Technology'], 10: ['University', 'News'], 11: ['Technology', 'News'], 12: ['Movies', 'Sport'], 13: ['Weather', 'Animals'], 14: ['Law', 'News'], 15: ['Travel', 'Food'], 16: ['News', 'Law'] };
let allThemes = false;
const themes = () => { const us = road().units, u = us.find(x => !nodeIds(x).every(done)) || us[0], order = [...new Set([...(NEAR[u?.th] || []), ...THEMES])], few = order.slice(0, 6); return allThemes ? order : W.theme && THEMES.includes(W.theme) && !few.includes(W.theme) ? [W.theme, ...few.slice(0, 5)] : few; };
function step2() {
  const pills = () => themes().map(x => `<button data-t="${x}" aria-pressed="${W.from === 'theme' && W.theme === x}">${x}</button>`).join('') + (allThemes ? '' : '<button data-moreth>More</button>');
  frame(2, 'What should it teach?', '', `<label class="search">${icon('search')}<input id="dt" enterkeyhint="done" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="60" placeholder="Type a theme" aria-label="Theme" value="${esc(W.from === 'theme' ? W.theme : '')}"></label>
    <div class="chips dthemes" role="group" aria-label="Themes">${pills()}</div>
    <ul class="nodes dmine"><li><button><i class="sq">${icon('pencil')}</i><span><b>I’ll choose the words</b></span>${icon('right')}</button></li></ul>`, W.from === 'theme' && W.theme.trim() ? 'Next' : '');
  const inp = $('#dt'), on = () => { keep(); chime('tap'); go('discover.make.3'); };
  // Next is only for a theme that was typed
  const theme = t => { if (t !== W.theme || W.from !== 'theme') { W.words = []; W.out = []; } W.theme = t; W.from = 'theme'; };
  inp.oninput = () => { theme(inp.value); $$('[data-t]').forEach(b => b.setAttribute('aria-pressed', W.theme === b.dataset.t)); $('.zfoot').hidden = !inp.value.trim(); keep(); }; inp.onkeydown = e => { if (e.key === 'Enter' && inp.value.trim()) { inp.blur(); $('.dnext').click(); } };
  $('.dthemes').onclick = e => { if (e.target.closest('[data-moreth]')) { allThemes = true; $('.dthemes').innerHTML = pills(); return; } const b = e.target.closest('[data-t]'); if (b) { theme(b.dataset.t); on(); } };
  $('.dmine button').onclick = () => { if (W.from !== 'words') { W.from = 'words'; W.words = []; W.out = []; } on(); };
}
async function step3() {
  const [lo, hi, mid] = RANGE[W.kind]; W.n ||= mid; const auto = W.from === 'theme';
  // the learner's own words: the field is the page, and stands first. Picked words: the list does
  const field = `<label class="search dadd">${icon('plus')}<input id="da" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Add a word" aria-label="Add a word: English, pinyin or Chinese"></label><ul class="zlist card dfound" hidden></ul>`;
  frame(3, auto ? 'The words' : 'Your words', auto ? 'Tap a word to choose its sentence.' : 'In English, pinyin or Chinese.', `${auto ? '' : field}<div class="dcount"><span><b class="num">0</b> <i>words</i></span><div class="dstep"><button class="ib" data-by="-1" aria-label="Fewer words">${icon('minus')}</button><button class="ib" data-by="1" aria-label="More words">${icon('plus')}</button></div></div>
    <ul class="zlist card dpick"></ul>${auto ? field : ''}`, 'Next', false);
  const box = $('.dpick'); let rank = [], sure = true, good = 0;
  if (auto) { box.innerHTML = '<li class="none">Picking words…</li>'; try { ({ words: rank, sure, good } = await themeWords(W.theme, 90)); } catch { box.innerHTML = '<li class="none">The word finder did not load. Check your connection, or go back and choose the words yourself.</li>'; return; } if (!box.isConnected) return; W.weak = !sure; if (!sure) $('.zsub').textContent = rank.length ? `The closest words to “${W.theme.trim()}”.` : `No words for “${W.theme.trim()}” yet. Add your own.`; if (!rank.length) $('.dcount').before($('.dadd'), $('.dfound')); }
  // words are chosen for the learner only while they fit the theme (good); more, further away, come when they are asked for
  const spare = far => (far ? rank : rank.slice(0, good)).find(w => !W.words.includes(w.k) && !W.out.includes(w.k));
  const row = k => { const w = D.byKey[k]; return `<li class="dword" data-k="${esc(k)}"><button data-word="${esc(k)}"><b lang="zh-CN">${esc(w.w)}</b><span><small>${esc(w.p)}</small>${esc(w.g)}</span></button><button class="ib drm" aria-label="Remove ${esc(w.w)}">${icon('x')}</button></li>`; };
  const count = () => { $('.dcount b').textContent = W.words.length; $('.dcount i').textContent = W.words.length === 1 ? 'word' : 'words'; $('[data-by="-1"]').disabled = W.words.length <= (auto ? lo : 1); $('[data-by="1"]').disabled = W.words.length >= hi || !auto || !spare(true); $('#da').disabled = W.words.length >= hi; $('.dcount').hidden = !rank.length && !W.words.length; $('.dstep').hidden = !rank.length; able(W.words.length >= lo); $('.dnext').textContent = W.words.length >= lo ? 'Next' : `Add ${lo - W.words.length} more`; keep(); };
  if (auto) { while (W.words.length < W.n && spare()) W.words.push(spare().k); while (sure && W.words.length < lo && spare(true)) W.words.push(spare(true).k); }
  const paint = () => { box.innerHTML = W.words.map(row).join(''); box.hidden = !W.words.length; count(); }; paint();
  const add = (k, end = true) => { if (W.words.includes(k) || W.words.length >= hi) return; W.words[end ? 'push' : 'unshift'](k); box.hidden = false; box.insertAdjacentHTML(end ? 'beforeend' : 'afterbegin', row(k)); (end ? box.lastElementChild : box.firstElementChild).classList.add('zfresh'); W.n = W.words.length; count(); };
  // a word that goes is replaced where it stood by the next best one, so the list keeps its length and nothing else moves
  box.onclick = e => { const x = e.target.closest('.drm'), li = e.target.closest('[data-k]'); if (!li) return; if (!x) { const k = li.dataset.k; W.say ||= {}; return openWord(k, '', null, { now: W.say[k] || '', set: z => { W.say[k] = z; keep(); } }); } const k = li.dataset.k, i = W.words.indexOf(k); W.out.push(k); const s = auto && (spare() || (sure && W.words.length <= lo && spare(true))); chime('tap'); if (s) { W.words[i] = s.k; li.outerHTML = row(s.k); box.children[i].classList.add('zfresh'); } else { W.words.splice(i, 1); li.remove(); box.hidden = !W.words.length; } W.n = W.words.length; count(); };
  $('.dstep').onclick = e => { const b = e.target.closest('[data-by]'); if (!b) return; chime('tap'); if (b.dataset.by === '1') { const s = spare(true); if (s) add(s.k); } else { W.words.pop(); box.lastElementChild.remove(); W.n = W.words.length; count(); } };
  const inp = $('#da'), found = $('.dfound');
  const look = async () => { const t = inp.value.trim(); if (!t) { found.hidden = true; return; } let all = exact(t), close = !all.length; if (close) try { const r = await themeWords(t, 6); all = r.words.slice(0, r.good); } catch { all = []; } if (inp.value.trim() !== t) return; const ws = all.filter(w => !W.words.includes(w.k)).slice(0, 6); found.hidden = false; found.innerHTML = ws.length ? (close ? `<li class="none">Closest to “${esc(t)}”</li>` : '') + ws.map(w => `<li class="dword"><button data-add="${esc(w.k)}"><b lang="zh-CN">${esc(w.w)}</b><span><small>${esc(w.p)}</small>${esc(w.g)}</span>${icon('plus')}</button></li>`).join('') : `<li class="none">${all.length ? 'Already in your list.' : `No word for “${esc(t)}” yet.`}</li>`; };
  inp.oninput = look; found.onclick = e => { const b = e.target.closest('[data-add]'); if (!b) return; add(b.dataset.add); W.out = W.out.filter(k => k !== b.dataset.add); chime('tap'); inp.value = ''; found.hidden = true; inp.focus({ preventScroll: true }); };
}
function step4() {
  frame(4, 'How should it teach?', '', `<ul class="nodes dtpl" role="radiogroup" aria-label="Ways to teach">${TEMPLATES.map(([id, name, what]) => `<li><button role="radio" aria-checked="${W.tpl === id}" data-v="${id}"><span><b>${name}</b><small>${what}</small></span><i class="dot"></i></button></li>`).join('')}</ul>
    <ul class="nodes dacts">${foldRow('steps', 'list', 'Change the steps', '', !W.tpl)}</ul><div id="dsteps"${W.tpl ? ' hidden' : ''}><ol class="dorder card"></ol><h3>Add a step</h3><div class="chips zmore">${BLOCKS.map(([id, name, , ic]) => `<button data-b="${id}">${icon(ic)}${name}</button>`).join('')}</div></div>`, 'Create');
  opens($('.dfold'), $('#dsteps'));
  const ol = $('.dorder'), per = W.kind === 'lesson' ? W.words.length : 5;
  const row = (b, i) => `<li data-i="${i}"><i class="sq">${icon(BLOCK[b][3])}</i><span><b>${BLOCK[b][1]}</b></span><button class="ib" data-up aria-label="Move ${BLOCK[b][1]} up"${i ? '' : ' disabled'}>${icon('up')}</button><button class="ib" data-rm aria-label="Remove ${BLOCK[b][1]}">${icon('x')}</button></li>`;
  const paint = () => { ol.innerHTML = W.flow.map(row).join('') || '<li class="none">Add at least one step.</li>'; const t = TEMPLATES.find(x => x[3].join() === W.flow.join()); W.tpl = t?.[0] || ''; $$('.dtpl [data-v]').forEach(b => b.setAttribute('aria-checked', b.dataset.v === W.tpl)); $$('.zmore [data-b]').forEach(b => { b.disabled = W.flow.length >= 10 || W.flow.at(-1) === b.dataset.b; }); $('.dnext').textContent = W.flow.length ? `Create · ${minutes(per, W.flow)} min${W.kind === 'course' ? ' a lesson' : ''}` : 'Create'; able(W.flow.length > 0); keep(); };
  $('.dtpl').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; W.flow = [...TEMPLATES.find(x => x[0] === b.dataset.v)[3]]; chime('tap'); paint(); };
  ol.onclick = e => { const li = e.target.closest('[data-i]'); if (!li) return; const i = +li.dataset.i; if (e.target.closest('[data-rm]')) W.flow.splice(i, 1); else if (e.target.closest('[data-up]') && i) { [W.flow[i - 1], W.flow[i]] = [W.flow[i], W.flow[i - 1]]; } else return; chime('tap'); paint(); };
  $('.zmore').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; W.flow.push(b.dataset.b); chime('tap'); paint(); ol.lastElementChild.classList.add('zfresh'); };
  $('.dnext').onclick = () => { W.made = 0; keep(); go('discover.make.5'); };
  paint();
}
const guessName = () => W.from === 'theme' && W.theme && !W.weak ? W.theme.trim().replace(/^./, c => c.toUpperCase()).slice(0, 60) : W.words.slice(0, 3).map(k => D.byKey[k].w).join('、');
function step5() {
  const cards = W.words.slice(0, 9).map((k, i) => `<b lang="zh-CN" style="--i:${i}">${esc(D.byKey[k].w)}</b>`).join('');
  main.innerHTML = `<div class="page disc dwiz dname"><header class="tbar"><button class="ib dprev" aria-label="Back">${icon('left')}</button><span></span><span></span></header>
    <div class="dborn${W.made ? ' still' : ''}" aria-hidden="true">${cards}</div><h1>${W.id ? 'Save your changes' : `Your ${W.kind} is ready`}</h1><p class="zsub">${plural(W.words.length, 'word')}${W.kind === 'course' ? `, ${plural(split(W.words, 'course').length, 'lesson')}` : ''}</p>
    <label class="dfield"><span>Name</span><input id="dn" maxlength="60" autocomplete="off" value="${esc(W.name || guessName())}"></label>
    <button class="btn small dmored"${W.about ? ' hidden' : ''}>${icon('plus')}Description</button><label class="dfield ddesc"${W.about ? '' : ' hidden'}><span>Description</span><textarea id="dd" rows="2" maxlength="200">${esc(W.about)}</textarea></label></div>
    <footer class="zfoot"><button class="btn main wide dsave">Save</button></footer>`;
  W.step = 5; if (!W.made) { sfx('done'); W.made = 1; } keep(); glass();
  $('.dprev').onclick = () => go('discover.make.4', { back: true });
  $('.dmored').onclick = e => { e.currentTarget.hidden = true; $('.ddesc').hidden = false; $('#dd').focus(); };
  $('#dn').oninput = e => { W.name = e.target.value; able2(); keep(); }; $('#dd').oninput = e => { W.about = e.target.value; keep(); };
  const able2 = () => { $('.dsave').disabled = !$('#dn').value.trim(); };
  const done = () => { const it = { id: W.id || newId(), kind: W.kind, name: $('#dn').value.trim(), about: $('#dd').value.trim(), flow: W.flow, lessons: split(W.words, W.kind), say: Object.fromEntries(Object.entries(W.say || {}).filter(([k, z]) => z && W.words.includes(k))), ...(W.t ? { t: W.t } : {}) }; const of = W.of && find(W.of) ? 'discover.item.' + W.of : 'discover'; store(it); dropDraft(); W = null; born(it.id, of); };
  $('.dsave').onclick = done;
}
function make(n) {
  stop(); W = draft() || blank(); W.out ||= [];   // a lesson opened for changing begins with nothing taken out
  if (n > 1 && !W.kind) n = 1; if (n > 2 && W.from === 'theme' && !W.theme.trim() && !W.words.length) n = 2; if (n > 3 && W.words.length < 1) n = 3;
  W.words = W.words.filter(k => D.byKey[k]);
  [step1, step2, step3, step4, step5][Math.min(5, Math.max(1, n)) - 1]();
}

export function discoverPage(rest = '') {
  const [a, b] = rest.split('.'); document.body.classList.toggle('making', a === 'make');
  if (a === 'liked') return liked(); if (a === 'item') return item(b); if (a === 'make') return make(+b || 1); if (a === 'film') return import('./film-page.js').then(m => m.filmPage()); home();
}
export function getPage(code) { document.body.classList.remove('making'); const it = open(code); if (it) item(it.id, it); else item('', null); }
export function playPage(rest) { const [id, n] = rest.split('.'), it = find(id); if (it?.lessons[+n]) openMade(it, +n); else item(id); }
addEventListener('yh:nav', () => document.body.classList.remove('making'));
