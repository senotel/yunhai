// Settings (you, lessons, look; more: data and about) and the inbox with its reminder choices.
// Reading, voice speed, text size and sounds are the same rows a lesson opens (display.js): one place holds them.
import { show } from './tab-badge.js';
import { state, sync, setOption, save, exportCode, importCode, eraseAll } from './store.js';
import { streaks, dayKey, numKey, dayNum } from './streak.js';
import { icon } from './icons.js';
import { natBtn } from './natural-ui.js';
import { lessonRows, sizeRow, segRow, openRow, paintDisplay } from './display.js';
import { modeSheet, modeName } from './deck.js';
import { COUNTS, count } from './review.js';
import { paintFade } from './learn-memory.js';
import { top, ask, snack, hideSnack } from './ui.js';
import { ownCards } from './sets.js';
import { reportsPage } from './report.js';
import { $, $$, D, main, esc, seg, openSheet, closeSheet, toast, dueCards, nextId, nodeIds, done } from './core.js';

const SAVED = { account: ['Saved to your Claude account', 'Progress follows you to any device where you open Yunhai signed in.'], browser: null, none: ['Not saved', 'This browser is blocking storage. Progress lasts until the page closes.'] };
export const TONES = ['#2c4a7c', '#4f719f', '#a65570', '#3f7a70', '#6f60a6', '#b3264f'];
export const avatar = (cls = '') => { const n = (state.opt.name || '').trim(); return `<i class="avatar ${cls}" style="--tone:${TONES[+state.opt.tone || 0]}" aria-hidden="true">${n ? esc([...n][0].toUpperCase()) : icon('user')}</i>`; };
// Light, dark, or as the device says; and "reduce motion", which store.js also reports to scripts that ask the system.
export function applyPrefs() {
  const r = document.documentElement, t = state.opt.theme;
  if (t === 'light' || t === 'dark') r.dataset.theme = t; else delete r.dataset.theme;
  r.toggleAttribute('data-calm', !!state.opt.calm);
  self.Yunhai?.season(state.opt.fest !== false);
  const dark = t ? t === 'dark' : null;
  $$('meta[name=theme-color]').forEach(m => { m.dataset.media ||= m.media; m.media = dark === null ? m.dataset.media : ''; if (dark !== null) m.content = dark ? '#0b1331' : '#8fc0ee'; else m.content = /dark/.test(m.dataset.media) ? '#0b1331' : '#8fc0ee'; });
}

// day into night and back: the page crosses over once while the sky behind it turns (css/sky.css). Without motion it simply is the other one
let turned = 0;
function turnSky(change) {
  const r = document.documentElement, was = getComputedStyle(r).getPropertyValue('--night');
  if ('calm' in r.dataset || matchMedia('(prefers-reduced-motion:reduce)').matches) return change();
  clearTimeout(turned); r.setAttribute('data-turn', ''); const rest = () => { turned = setTimeout(() => r.removeAttribute('data-turn'), 1600); };
  const go = () => { change(); if (getComputedStyle(r).getPropertyValue('--night') === was) r.removeAttribute('data-turn'); };
  if (document.startViewTransition) { const t = document.startViewTransition(go); t.ready.catch(() => {}); t.finished.then(rest, rest); } else { go(); rest(); }
}

/* ---------- the app on its own address: installing, starting without a connection, staying up to date ----------
   None of this runs inside another page's frame (where service workers are not allowed) or on plain http. */
let offer = null, fresh = false, used = false;
const alone = (() => { try { return self.top === self; } catch { return false; } })();
const busy = () => !!document.querySelector('.play,.deck,.dend,dialog[open]');   // a lesson, a deck, their summaries, or an open sheet
let going = false;
// A new version is put in when nobody is looking: before the first touch, when the app goes to the background, or on arriving at Learn.
// The page comes back as it was (js/app.js reads yh.keep), so it never moves under a finger and never loses its place.
const renew = () => { if (!fresh || going || busy() || !(document.hidden || !used || !location.hash)) return; going = true; try { sessionStorage.setItem('yh.keep', '1'); } catch { /* storage may be blocked */ } location.reload(); };
addEventListener('pointerdown', () => { used = true; }, { capture: true, passive: true });
if (alone && navigator.serviceWorker && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
  let last = 0;
  const ask = () => { if (Date.now() - last < 60000) return; last = Date.now(); navigator.serviceWorker.ready.then(r => { r.update().catch(() => {}); r.active?.postMessage('check'); }).catch(() => {}); };
  navigator.serviceWorker.register('sw.js').then(ask).catch(() => {});
  navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'fresh') { fresh = true; renew(); } });
  addEventListener('hashchange', () => { ask(); setTimeout(renew, 400); }); setInterval(() => { if (!document.hidden) ask(); }, 180000);
  addEventListener('yh:nav', () => setTimeout(renew, 400));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); renew(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; const b = document.querySelector('.inst'); if (b) b.hidden = false; });
  addEventListener('appinstalled', () => { offer = null; const b = document.querySelector('.inst'); if (b) b.hidden = true; });
}

/* ---------- settings ---------- */
const sw = (key, on, title, sub = '') => `<li><button data-sw="${key}" role="switch" aria-checked="${on}"><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span><i class="switch"></i></button></li>`;
const CREDITS = [['Voices', 'Single words read by Yue Tan and single syllables by Chen Wang, from Audio-CMN (Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez, 2015), CC BY-SA 4.0, trimmed and leveled. Sentences by Qwen3-TTS and Kokoro-82M v1.1-zh, Apache 2.0.'], ['Photographs', 'Photographers on Pexels, under the Pexels license.'], ['Opening film', 'Filmmakers on Pexels, under the Pexels license. Voices from HI-MIA, Apache 2.0. Instruments by Versilian Studios and sounds from Freesound, CC0.'], ['Sound effects', 'Kenney Interface Sounds, CC0.'], ['Icons', 'Phosphor, MIT.'], ['Characters', 'Strokes and parts from Make Me a Hanzi (Arphic and LGPL licenses), drawn with Hanzi Writer, MIT.'], ['Dictionary', 'CC-CEDICT and Wiktionary, CC BY-SA 4.0, adapted. Other languages from PanLex, CC0. Example sentences from Tatoeba, CC BY 2.0, and Wiktionary, CC BY-SA 4.0.'], ['Word list', 'HSK 3.0 level 5, from harukicoder/hsk30, MIT.'], ['Review timing', 'FSRS-5, with its published weights.'], ['Type', 'Geist, OFL.']];
export function settings(sub) {
  if (sub === 'more') return more(); if (sub === 'cards') return cards();
  if (sub === 'licenses') return licenses(); if (sub === 'reports') return reportsPage();
  const o = state.opt, name = (o.name || '').trim();
  // three groups: who you are, how lessons are, how the app looks. What is set once waits inside its row
  main.innerHTML = `<div class="page subp set">${top('Settings')}
    <div class="cols"><div class="col">
    <ul class="nodes prof">${openRow(`${avatar()}<span><b class="pfn">${esc(name) || 'Your name'}</b></span>`, `<input id="pname" type="text" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Name" aria-label="Name" value="${esc(o.name || '')}">
      <div class="tones" role="radiogroup" aria-label="Color">${TONES.map((c, i) => `<button role="radio" aria-checked="${(+o.tone || 0) === i}" data-tone="${i}" style="--tone:${c}" aria-label="Color ${i + 1}"></button>`).join('')}</div>`)}</ul>
    ${SAVED[sync.mode] ? `<p class="pf-sync"><b>${SAVED[sync.mode][0]}.</b> ${SAVED[sync.mode][1]}</p>` : ''}
    ${natBtn()}
    <h3>Lessons</h3>
    <ul class="nodes" data-panel>${lessonRows()}
      <li><a href="#settings.cards"><span><b>Flashcards</b></span>${icon('right')}</a></li>
      ${sw('fade', o.fade !== 'off', 'Hide pinyin on words you know', '')}</ul>
    </div><div class="col"><h3>Look</h3>
    <ul class="nodes" data-panel>${segRow('Theme', seg('Theme', 'theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], o.theme || 'auto'))}${sizeRow()}
      ${sw('calm', !!o.calm, 'Reduce motion', '')}${/^(Spring|Summer|Autumn|Winter)?$/.test(self.Yunhai?.name() || '') ? '' : sw('fest', o.fest !== false, 'Festival look', self.Yunhai.name())}</ul>
    <ul class="nodes below"><li><a href="#settings.more"><span><b>More</b></span>${icon('right')}</a></li>
      <li class="inst"${offer ? '' : ' hidden'}><button class="doinst"><span><b>Install Yunhai</b></span>${icon('plus')}</button></li></ul></div></div></div>`;
  const face = () => $('.prof .avatar'), named = v => { face().innerHTML = v ? esc([...v][0].toUpperCase()) : icon('user'); $('.pfn').textContent = v || 'Your name'; };
  let nameT; $('#pname').oninput = e => { clearTimeout(nameT); const v = e.target.value.trim(); named(v); nameT = setTimeout(() => setOption('name', v), 300); };
  $('#pname').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  $('#pname').onblur = e => { clearTimeout(nameT); if ((state.opt.name || '') !== e.target.value.trim()) setOption('name', e.target.value.trim()); };
  $('.tones').onclick = e => { const b = e.target.closest('[data-tone]'); if (!b) return; setOption('tone', +b.dataset.tone); $$('[data-tone]').forEach(x => x.setAttribute('aria-checked', x === b)); face().style.setProperty('--tone', TONES[+b.dataset.tone]); };
  wire($('.set'));
  $('.doinst').onclick = async () => { if (!offer) return; offer.prompt(); try { await offer.userChoice; } catch { /* dismissed */ } offer = null; $('.inst').hidden = true; };
}
// the switches and choices of a settings page
function wire(page) {
  page.addEventListener('click', e => {
    const n = e.target.closest('[data-o=cnt] [data-v]'), s = e.target.closest('[data-sw]'), th = e.target.closest('[data-o=theme] button');
    if (n) setOption('count', +n.dataset.v);
    if (s) { const k = s.dataset.sw, on = s.getAttribute('aria-checked') !== 'true'; s.setAttribute('aria-checked', on); setOption(k, k === 'quiet' ? !on : k === 'fade' ? (on ? 'on' : 'off') : on); if (k === 'fade') paintFade(); applyPrefs(); }
    if (th) { turnSky(() => { setOption('theme', th.dataset.v === 'auto' ? '' : th.dataset.v); applyPrefs(); }); }
  });
}
function cards() {
  main.innerHTML = `<div class="page subp set">${top('Flashcards', { back: '#settings' })}
    <ul class="nodes"><li><button class="smode"><span><b>Card mode</b></span><em class="n">${modeName()}</em>${icon('right')}</button></li>
      ${sw('quiet', state.opt.quiet !== true, 'Say each card aloud', '')}</ul>
    <h3>Cards in a review</h3>${seg('Cards in a review', 'cnt', COUNTS.map(n => [n, n || 'All']), count())}</div>`;
  wire($('.set')); $('.smode').onclick = () => modeSheet(() => { $('.smode em').textContent = modeName(); });
}
/* deeper pages: a copy of one's progress, and the licenses the open material asks to be named under */
function more() {
  main.innerHTML = `<div class="page subp set">${top('More', { back: '#settings' })}
    <ul class="nodes"><li><button class="dexp"><i class="sq">${icon('lock')}</i><span><b>Copy a backup</b></span></button></li>
      <li><button class="dimp"><i class="sq">${icon('redo')}</i><span><b>Restore a backup</b><small>Nothing is erased</small></span>${icon('right')}</button></li>
      <li><button class="dera"><i class="sq">${icon('trash')}</i><span><b class="danger">Erase all progress</b><small>Lessons, cards, streak and your sets. Settings stay.</small></span></button></li></ul>
    <ul class="nodes"><li><a href="#settings.reports"><span><b>Your reports</b></span>${icon('right')}</a></li><li><a href="#settings.licenses"><span><b>Licenses</b></span>${icon('right')}</a></li></ul>
    <div class="about"><i class="ymk"></i><span><b>Yunhai <span lang="zh-Hans">云海</span></b><small><img src="img/senotel.svg" alt="">by Senotel</small></span></div></div>`;
  $('.dexp').onclick = async () => { const code = exportCode(); try { await navigator.clipboard.writeText(code); toast('Backup copied'); } catch { backupSheet(code); } };
  $('.dimp').onclick = () => backupSheet();
  $('.dera').onclick = async () => {
    if (!await ask({ title: 'Erase all progress?', text: 'Lessons, cards, streak, starred words and sets are erased on every device with this account.', yes: 'Erase', danger: true })) return;
    const keep = exportCode(); eraseAll(); ownCards(); more();
    snack('Progress erased', () => { importCode(keep); ownCards(); more(); toast('Progress restored'); });
  };
}
function licenses() {
  main.innerHTML = `<div class="page subp set">${top('Licenses', { back: '#settings.more' })}<ul class="nodes creds">${CREDITS.map(([a, b]) => `<li><div><span><b>${a}</b>${b ? `<small>${b}</small>` : ''}</span></div></li>`).join('')}</ul></div>`;
}
// Shown when copying is blocked (the text is selected to copy by hand), and for pasting a backup in.
function backupSheet(code = '') {
  openSheet(`<h1 class="mid">${code ? 'Backup' : 'Restore a backup'}</h1><p class="lead2">${code ? 'Copying is blocked here. Select all of this text, copy it and keep it somewhere safe.' : 'It is added to what is here. Nothing is erased.'}</p>
    <textarea id="bk" rows="5" placeholder="Paste a backup here" aria-label="Backup text" spellcheck="false" ${code ? 'readonly' : ''}>${esc(code)}</textarea>
    ${code ? '' : '<button class="btn main wide" id="bkgo" disabled>Restore</button>'}<p class="msg" role="status" id="bkm"></p>`, 'bksheet');
  const bk = $('#bk'), msg = $('#bkm');
  if (code) return void bk.select();
  bk.oninput = () => { $('#bkgo').disabled = !bk.value.trim(); msg.textContent = ''; };
  $('#bkgo').onclick = () => { try { importCode(bk.value); hideSnack(); ownCards(); applyPrefs(); paintDisplay(); closeSheet(); more(); toast('Backup restored'); } catch { msg.textContent = 'That isn’t a Yunhai backup. Copy the whole text and try again.'; } };
}

/* ---------- inbox ----------
   Notices are worked out from what is true now: nothing is queued and nothing is sent. A web page in this frame cannot notify a phone. */
const want = k => state.opt[k] !== false, hourFrom = () => Math.max(6, Math.min(23, +state.opt.ntFrom || 18));
export function notices() {
  const out = [], now = dayKey(), S = streaks(state.days), due = dueCards().length, yest = numKey(dayNum(now) - 1);
  if (want('ntStreak')) {
    if (S.n && !S.today && new Date().getHours() >= hourFrom()) out.push({ id: 'streak:' + now, ic: 'flame', t: `Your ${S.n}-day streak is waiting`, s: 'One finished stop or one card before midnight keeps it.', href: '#learn', when: 'Today' });
    if (S.rest[yest] && S.n) out.push({ id: 'rest:' + yest, ic: 'heart', t: 'Yesterday was a rest day', s: `Your streak carried on at ${S.n} day${S.n === 1 ? '' : 's'}.`, href: '#streak', when: 'Today' });
  }
  if (want('ntDue') && due) out.push({ id: 'due:' + now, ic: 'cards', t: `${due} word${due === 1 ? ' is' : 's are'} due for review`, s: '', href: '#cards', when: 'Today' });
  if (want('ntCourse')) {
    const nx = nextId(), u = nx && D.unit[nx.split('.')[0]];
    if (u && nx.endsWith('.l1') && u.i > 0) out.push({ id: 'ready:' + u.id, ic: 'learn', t: `Chapter ${u.i + 1} is ready`, s: u.en, href: '#learn', when: '' });
    const week = Date.now() - 14 * 864e5;
    D.units.map(c => [c, nodeIds(c)]).filter(([, ids]) => ids.every(done)).map(([c, ids]) => [c, Math.max(...ids.map(id => state.done[id].t || 0))]).filter(([, t]) => t > week).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .forEach(([c, t]) => out.push({ id: 'medal:' + c.id, ic: 'medal', t: `Chapter ${c.i + 1} medal`, s: c.en, href: '#me', when: dayKey(t) === now ? 'Today' : new Date(t).toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) }));
  }
  return out;
}
const readIds = () => state.opt.read || [];
// words due are counted on Cloud, where they are reviewed: one cause, one mark
export const news = () => { if (!D.units.length) return []; const r = readIds(); return notices().filter(n => !r.includes(n.id) && !n.id.startsWith('due:')); };
export const unread = () => news().length;
export const markRead = id => { if (readIds().includes(id)) return; state.opt.read = [...readIds(), id]; state.opt.t = Date.now(); save(); show('me', unread()); };
export function inbox() {
  const ns = notices(), r = readIds(), o = state.opt;
  main.innerHTML = `<div class="page subp inbox">${top('Notifications')}
    ${ns.length ? `<ul class="nodes notes">${ns.map(n => `<li class="${r.includes(n.id) || n.id.startsWith('due:') ? '' : 'new'}"><a href="${n.href}"><i class="sq">${icon(n.ic)}</i><span><b>${esc(n.t)}</b>${n.s ? `<small>${esc(n.s)}</small>` : ''}</span><em class="n">${n.when}</em></a></li>`).join('')}</ul>`
      : `<div class="blank">${icon('bell')}<h2>Nothing new</h2></div>`}
    <h3>Remind me about</h3>
    <ul class="nodes">${sw('ntDue', want('ntDue'), 'Words due', '')}${sw('ntStreak', want('ntStreak'), 'Streak', '')}
      <li class="nt-from"><div><span><b>Streak reminder</b></span><div class="step3" data-step="ntFrom"><button data-c="-1" aria-label="Earlier">${icon('minus')}</button><output class="num" aria-live="polite"></output><button data-c="1" aria-label="Later">${icon('plus')}</button></div></div></li>
      ${sw('ntCourse', want('ntCourse'), 'Chapters and medals', '')}</ul>
    </div>`;
  const paint = () => { const h = hourFrom(), el = $('[data-step=ntFrom]'); $('output', el).textContent = `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`; $('[data-c="-1"]', el).disabled = h <= 6; $('[data-c="1"]', el).disabled = h >= 23; $('.nt-from').classList.toggle('dim', !want('ntStreak')); }; paint();
  $('.inbox').onclick = e => {
    const s = e.target.closest('[data-sw]'), st = e.target.closest('[data-step] button');
    if (s) { const on = s.getAttribute('aria-checked') !== 'true'; s.setAttribute('aria-checked', on); setOption(s.dataset.sw, on); paint(); mark(); }
    if (st) { setOption('ntFrom', hourFrom() + +st.dataset.c); paint(); mark(); }
  };
  // what has been seen stops being new: the dot on the tab clears, the rows keep their mark until the page is left
  const mark = () => { const ids = notices().map(n => n.id); if (ids.some(id => !readIds().includes(id)) || readIds().some(id => !ids.includes(id))) { state.opt.read = ids; state.opt.t = Date.now(); save(); } show('me', unread()); };
  mark();
}
