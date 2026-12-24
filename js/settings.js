// Settings (profile, learning, display and sound, appearance, data, about) and the inbox with its reminder choices.
// Display, text size, voice speed and sound effects are the same panel a lesson opens (display.js): one place holds them.
import { state, sync, setOption, save, exportCode, importCode, eraseAll } from './store.js';
import { streaks, dayKey, numKey, dayNum } from './streak.js';
import { icon } from './icons.js';
import { displayPanel, paintDisplay } from './display.js';
import { modeSheet, modeName } from './deck.js';
import { paintFade } from './learn-memory.js';
import { top, ask, snack, hideSnack } from './ui.js';
import { goal } from './progress.js';
import { ownCards } from './sets.js';
import { $, $$, D, main, esc, seg, openSheet, closeSheet, toast, dueCards, nextId, nodeIds, done } from './core.js';

const SAVED = { account: ['Saved to your Claude account', 'Progress follows you to any device where you open Yunhai signed in.'], browser: ['Saved in this browser only', 'Clearing the browser’s data would erase it. Keep a backup.'], none: ['Not saved', 'This browser is blocking storage. Progress lasts until the page closes.'] };
export const TONES = ['#48484a', '#8e8e93', '#a8916d', '#6f8f7a', '#64809f', '#ba163f'];
export const avatar = (cls = '') => { const n = (state.opt.name || '').trim(); return `<i class="avatar ${cls}" style="--tone:${TONES[+state.opt.tone || 0]}" aria-hidden="true">${n ? esc([...n][0].toUpperCase()) : icon('user')}</i>`; };
// Light, dark, or as the device says; and "reduce motion", which store.js also reports to scripts that ask the system.
export function applyPrefs() {
  const r = document.documentElement, t = state.opt.theme;
  if (t === 'light' || t === 'dark') r.dataset.theme = t; else delete r.dataset.theme;
  r.toggleAttribute('data-calm', !!state.opt.calm);
  self.Yunhai?.season(state.opt.fest !== false);
  const dark = t ? t === 'dark' : null;
  $$('meta[name=theme-color]').forEach(m => { m.dataset.media ||= m.media; m.media = dark === null ? m.dataset.media : ''; if (dark !== null) m.content = dark ? '#0d0d0e' : '#ececed'; else m.content = /dark/.test(m.dataset.media) ? '#0d0d0e' : '#ececed'; });
}

/* ---------- the app on its own address: installing, starting without a connection, staying up to date ----------
   None of this runs inside another page's frame (where service workers are not allowed) or on plain http. */
let offer = null, fresh = false;
const alone = (() => { try { return self.top === self; } catch { return false; } })();
const busy = () => !!document.querySelector('.play,.deck,.dend,dialog[open]');   // a lesson, a deck, their summaries, or an open sheet
let going = false;
const renew = () => { if (fresh && !going && !busy()) { going = true; location.reload(); } };
if (alone && navigator.serviceWorker && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
  let last = 0;
  const ask = () => { if (Date.now() - last < 60000) return; last = Date.now(); navigator.serviceWorker.ready.then(r => { r.update().catch(() => {}); r.active?.postMessage('check'); }).catch(() => {}); };
  navigator.serviceWorker.register('sw.js').then(ask).catch(() => {});
  navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'fresh') { fresh = true; renew(); } });
  addEventListener('hashchange', () => setTimeout(renew, 400));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { ask(); renew(); } });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; const b = document.querySelector('.inst'); if (b) b.hidden = false; });
  addEventListener('appinstalled', () => { offer = null; const b = document.querySelector('.inst'); if (b) b.hidden = true; });
}

/* ---------- settings ---------- */
const sw = (key, on, title, sub = '') => `<li><button data-sw="${key}" role="switch" aria-checked="${on}"><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span><i class="switch"></i></button></li>`;
const stepper = (key, v, less, more) => `<div class="step3" data-step="${key}"><button data-c="-5" aria-label="${less}">${icon('minus')}</button><output class="num" aria-live="polite">${v}</output><button data-c="5" aria-label="${more}">${icon('plus')}</button></div>`;
const LIMIT = { goal: [5, 100], count: [5, 50] };
const CREDITS = [['Voices', 'Single words read by Yue Tan, from Audio-CMN (Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez, 2015), CC BY-SA 4.0, trimmed and levelled. Sentences by Qwen3-TTS and Kokoro-82M v1.1-zh, Apache 2.0.'], ['Photographs', 'Photographers on Pexels, under the Pexels licence.'], ['Sound effects', 'Kenney Interface Sounds, CC0.'], ['Icons', 'Phosphor, MIT.'], ['Characters', 'Strokes and parts from Make Me a Hanzi (Arphic and LGPL licences), drawn with Hanzi Writer, MIT.'], ['Dictionary', 'CC-CEDICT and Wiktionary, CC BY-SA 4.0, adapted. Example sentences from Tatoeba, CC BY 2.0, and Wiktionary, CC BY-SA 4.0.'], ['Word list', 'HSK 3.0 level 5, from harukicoder/hsk30, MIT.'], ['Review timing', 'FSRS-5, with its published weights.'], ['Type', 'Geist, OFL.']];
export function settings(sub) {
  if (sub === 'more') return more();
  if (sub === 'licences') return licences();
  const o = state.opt;
  main.innerHTML = `<div class="page subp set">${top('Settings')}
    <div class="cols"><div class="col">
    <section class="card prof"><div class="pf-top">${avatar('big')}<label><span>Name</span><input id="pname" type="text" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Your name" value="${esc(o.name || '')}"></label></div>
      <div class="tones" role="radiogroup" aria-label="Colour">${TONES.map((c, i) => `<button role="radio" aria-checked="${(+o.tone || 0) === i}" data-tone="${i}" style="--tone:${c}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>
      <p class="pf-sync"><b>${SAVED[sync.mode][0]}.</b> ${SAVED[sync.mode][1]}</p></section>
    <h3>Learning</h3>
    <ul class="nodes"><li><div><span><b>Daily goal</b><small>Steps a day. Shades your calendar.</small></span>${stepper('goal', goal(), 'Lower goal', 'Higher goal')}</div></li>
      <li><div><span><b>Cards in a review</b></span>${stepper('count', +o.count || 20, 'Fewer cards', 'More cards')}</div></li>
      <li><button class="smode"><span><b>Card mode</b></span><em class="n">${modeName()}</em>${icon('right')}</button></li>
      ${sw('quiet', o.quiet !== true, 'Say each card aloud', 'The word is spoken when its card appears.')}
      ${sw('fade', o.fade !== 'off', 'Hide pinyin on words you know', 'In sentences, once you have recalled a word on two days. Tap the word to see it.')}</ul>
    <h3 class="grp">Display and sound</h3>${displayPanel()}
    </div><div class="col"><h3>Appearance</h3>${seg('Appearance', 'theme', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']], o.theme || 'auto')}
    <ul class="nodes below">${sw('calm', !!o.calm, 'Reduce motion', 'Things appear in place instead of gliding and springing.')}${sw('fest', o.fest !== false, 'Seasonal look', self.Yunhai?.name() ? `Now: ${self.Yunhai.name()}. A few accents and the light change with festivals and seasons.` : 'A few accents and the light change with festivals and seasons.')}</ul>
    <ul class="nodes inst"${offer ? '' : ' hidden'}><li><button class="doinst"><i class="ymk"></i><span><b>Install Yunhai</b><small>Puts it on your home screen with its own icon. It opens without a connection.</small></span></button></li></ul>
    <ul class="nodes"><li><a href="#settings.more"><i class="sq">${icon('info')}</i><span><b>More</b></span>${icon('right')}</a></li></ul>
    <div class="about"><i class="ymk"></i><span><b>Yunhai <span lang="zh-Hans">云海</span></b><small><img src="img/senotel.svg" alt="">by Senotel</small></span></div></div></div></div>`;
  const page = $('.set');
  let nameT; $('#pname').oninput = e => { clearTimeout(nameT); const v = e.target.value; $('.prof .avatar').innerHTML = v.trim() ? esc([...v.trim()][0].toUpperCase()) : icon('user'); nameT = setTimeout(() => setOption('name', v.trim()), 300); };
  $('#pname').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  $('#pname').onblur = e => { clearTimeout(nameT); if ((state.opt.name || '') !== e.target.value.trim()) setOption('name', e.target.value.trim()); };
  $('.tones').onclick = e => { const b = e.target.closest('[data-tone]'); if (!b) return; setOption('tone', +b.dataset.tone); $$('[data-tone]').forEach(x => x.setAttribute('aria-checked', x === b)); $('.prof .avatar').style.setProperty('--tone', TONES[+b.dataset.tone]); };
  page.addEventListener('click', e => {
    const st = e.target.closest('[data-step] button'), s = e.target.closest('[data-sw]'), th = e.target.closest('[data-o=theme] button');
    if (st) { const k = st.parentNode.dataset.step, [lo, hi] = LIMIT[k], v = Math.max(lo, Math.min(hi, (k === 'goal' ? goal() : +state.opt.count || 20) + +st.dataset.c)); setOption(k, v); steps(); }
    if (s) { const k = s.dataset.sw, on = s.getAttribute('aria-checked') !== 'true'; s.setAttribute('aria-checked', on); setOption(k, k === 'quiet' ? !on : k === 'fade' ? (on ? 'on' : 'off') : on); if (k === 'fade') paintFade(); applyPrefs(); }
    if (th) { setOption('theme', th.dataset.v === 'auto' ? '' : th.dataset.v); applyPrefs(); }
  });
  const steps = () => $$('[data-step]').forEach(el => { const k = el.dataset.step, v = k === 'goal' ? goal() : +state.opt.count || 20; $('output', el).textContent = v; $('[data-c="-5"]', el).disabled = v <= LIMIT[k][0]; $('[data-c="5"]', el).disabled = v >= LIMIT[k][1]; }); steps();
  $('.smode').onclick = () => {
    modeSheet(() => { $('.smode em').textContent = modeName(); });
  };
  $('.doinst').onclick = async () => { if (!offer) return; offer.prompt(); try { await offer.userChoice; } catch { /* dismissed */ } offer = null; $('.inst').hidden = true; };
}
/* deeper pages: a copy of one's progress, and the licences the open material asks to be named under */
function more() {
  main.innerHTML = `<div class="page subp set">${top('More', { back: '#settings' })}
    <ul class="nodes"><li><button class="dexp"><i class="sq">${icon('lock')}</i><span><b>Copy a backup</b><small>All progress as a piece of text to keep somewhere safe.</small></span></button></li>
      <li><button class="dimp"><i class="sq">${icon('redo')}</i><span><b>Restore a backup</b><small>Adds to what is here. Nothing is erased.</small></span>${icon('right')}</button></li>
      <li><button class="dera"><i class="sq">${icon('trash')}</i><span><b class="danger">Erase all progress</b><small>Lessons, cards, streak and your sets. Settings stay.</small></span></button></li></ul>
    <ul class="nodes"><li><a href="#settings.licences"><span><b>Licences</b></span>${icon('right')}</a></li></ul></div>`;
  $('.dexp').onclick = async () => { const code = exportCode(); try { await navigator.clipboard.writeText(code); toast('Backup copied'); } catch { backupSheet(code); } };
  $('.dimp').onclick = () => backupSheet();
  $('.dera').onclick = async () => {
    if (!await ask({ title: 'Erase all progress?', text: 'Finished stops, card memory, your streak, starred words and your own sets will be removed, here and wherever this account is signed in.', yes: 'Erase', danger: true })) return;
    const keep = exportCode(); eraseAll(); ownCards(); more();
    snack('Progress erased', () => { importCode(keep); ownCards(); more(); toast('Progress restored'); });
  };
}
function licences() {
  main.innerHTML = `<div class="page subp set">${top('Licences', { back: '#settings.more' })}<ul class="nodes creds">${CREDITS.map(([a, b]) => `<li><div><span><b>${a}</b><small>${b}</small></span></div></li>`).join('')}</ul></div>`;
}
// Shown when copying is blocked (the text is selected to copy by hand), and for pasting a backup in.
function backupSheet(code = '') {
  openSheet(`<h1 class="mid">${code ? 'Backup' : 'Restore a backup'}</h1><p class="lead2">${code ? 'Copying is blocked here. Select all of this text, copy it and keep it somewhere safe.' : 'Paste the backup text. It is added to what is here, so two devices never erase each other.'}</p>
    <textarea id="bk" rows="5" placeholder="Paste a backup here" aria-label="Backup text" spellcheck="false" ${code ? 'readonly' : ''}>${esc(code)}</textarea>
    ${code ? '' : '<button class="btn main wide" id="bkgo" disabled>Restore</button>'}<p class="msg" role="status" id="bkm"></p>`, 'bksheet');
  const bk = $('#bk'), msg = $('#bkm');
  if (code) return void bk.select();
  bk.oninput = () => { $('#bkgo').disabled = !bk.value.trim(); msg.textContent = ''; };
  $('#bkgo').onclick = () => { try { importCode(bk.value); hideSnack(); ownCards(); applyPrefs(); paintDisplay(); closeSheet(); settings(); toast('Backup restored'); } catch { msg.textContent = 'That isn’t a Yunhai backup. Copy the whole text and try again.'; } };
}

/* ---------- inbox ----------
   Notices are worked out from what is true now: nothing is queued and nothing is sent. A web page in this frame cannot notify a phone. */
const want = k => state.opt[k] !== false, hourFrom = () => Math.max(6, Math.min(23, +state.opt.ntFrom || 18));
export function notices() {
  const out = [], now = dayKey(), S = streaks(state.days), due = dueCards().length, did = state.days[now] || 0, yest = numKey(dayNum(now) - 1);
  if (want('ntStreak')) {
    if (S.n && !S.today && new Date().getHours() >= hourFrom()) out.push({ id: 'streak:' + now, ic: 'flame', t: `Your ${S.n}-day streak is waiting`, s: 'One finished stop or one card before midnight keeps it.', href: '#learn', when: 'Today' });
    if (S.rest[yest] && S.n) out.push({ id: 'rest:' + yest, ic: 'heart', t: 'Yesterday was a rest day', s: `Your streak carried on at ${S.n} day${S.n === 1 ? '' : 's'}.`, href: '#streak', when: 'Today' });
    if (did >= goal()) out.push({ id: 'goal:' + now, ic: 'target', t: 'Daily goal reached', s: `${did} steps today.`, href: '#streak', when: 'Today' });
  }
  if (want('ntDue') && due) out.push({ id: 'due:' + now, ic: 'cards', t: `${due} word${due === 1 ? ' is' : 's are'} due for review`, s: 'Reviewing on the day keeps them from slipping.', href: '#cards', when: 'Today' });
  if (want('ntCourse')) {
    const nx = nextId(), u = nx && D.unit[nx.split('.')[0]];
    if (u && nx.endsWith('.l1') && u.i > 0) out.push({ id: 'ready:' + u.id, ic: 'learn', t: `Chapter ${u.i + 1} is ready`, s: u.en, href: '#learn', when: '' });
    const week = Date.now() - 14 * 864e5;
    D.units.map(c => [c, nodeIds(c)]).filter(([, ids]) => ids.every(done)).map(([c, ids]) => [c, Math.max(...ids.map(id => state.done[id].t || 0))]).filter(([, t]) => t > week).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .forEach(([c, t]) => out.push({ id: 'medal:' + c.id, ic: 'medal', t: `Medal earned: Chapter ${c.i + 1}`, s: c.en, href: '#me', when: dayKey(t) === now ? 'Today' : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }));
  }
  return out;
}
const readIds = () => state.opt.read || [];
export const unread = () => { if (!D.units.length) return 0; const r = readIds(); return notices().filter(n => !r.includes(n.id)).length; };
export function inbox() {
  const ns = notices(), r = readIds(), o = state.opt;
  main.innerHTML = `<div class="page subp inbox">${top('Notifications')}
    ${ns.length ? `<ul class="nodes notes">${ns.map(n => `<li class="${r.includes(n.id) ? '' : 'new'}"><a href="${n.href}"><i class="sq">${icon(n.ic)}</i><span><b>${esc(n.t)}</b><small>${esc(n.s)}</small></span><em class="n">${n.when}</em></a></li>`).join('')}</ul>`
      : `<div class="blank">${icon('bell')}<h2>Nothing new</h2><p>Words due, your streak, new chapters and medals show up here.</p></div>`}
    <h3>Remind me about</h3>
    <ul class="nodes">${sw('ntDue', want('ntDue'), 'Words due', 'When cards are ready to review.')}${sw('ntStreak', want('ntStreak'), 'Streak and daily goal', 'If nothing is done yet by the time below.')}
      <li class="nt-from"><div><span><b>Streak reminder from</b></span><div class="step3" data-step="ntFrom"><button data-c="-1" aria-label="Earlier">${icon('minus')}</button><output class="num" aria-live="polite"></output><button data-c="1" aria-label="Later">${icon('plus')}</button></div></div></li>
      ${sw('ntCourse', want('ntCourse'), 'Chapters and medals', 'A new chapter is ready, or a medal is earned.')}</ul>
    <p class="fine note2">Reminders appear here and as a dot on the Me tab while Yunhai is open. It runs inside a web page, so it can’t send notifications to your phone.</p></div>`;
  const paint = () => { const h = hourFrom(), el = $('[data-step=ntFrom]'); $('output', el).textContent = String(h).padStart(2, '0') + ':00'; $('[data-c="-1"]', el).disabled = h <= 6; $('[data-c="1"]', el).disabled = h >= 23; $('.nt-from').classList.toggle('dim', !want('ntStreak')); }; paint();
  $('.inbox').onclick = e => {
    const s = e.target.closest('[data-sw]'), st = e.target.closest('[data-step] button');
    if (s) { const on = s.getAttribute('aria-checked') !== 'true'; s.setAttribute('aria-checked', on); setOption(s.dataset.sw, on); paint(); mark(); }
    if (st) { setOption('ntFrom', hourFrom() + +st.dataset.c); paint(); mark(); }
  };
  // what has been seen stops being new: the dot on the tab clears, the rows keep their mark until the page is left
  const mark = () => { const ids = notices().map(n => n.id); if (ids.some(id => !readIds().includes(id)) || readIds().some(id => !ids.includes(id))) { state.opt.read = ids; state.opt.t = Date.now(); save(); } $('#tabs a[data-i=me]').toggleAttribute('data-new', unread() > 0); };
  mark();
}
