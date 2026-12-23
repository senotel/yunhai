// The Words tab and the Me tab.
import { state, sync, today, exportCode, importCode } from './store.js';
import { loadVoice } from './audio.js';
import { waitLabel } from './srs.js';
import { icon } from './icons.js';
import { openDisplay, displaySummary } from './display.js';
import { $, $$, D, main, esc, img, picture, sentence, pos, say, slow, starBtn, starred, seg, loadTheme, loadMore, nodeIds, done, openSheet, closeSheet, toast, xp, streak, medals } from './core.js';

/* ---------- words: search ---------- */
// Pinyin is matched without tones or spaces; ü may be typed as v or u.
const strip = s => s.toLowerCase().normalize('NFC').replace(/[üǖǘǚǜv]|u:/g, 'u').normalize('NFD').replace(/[^a-z]/g, '');
const han = /\p{Script=Han}/u;
let IX = null;
const index = () => IX ||= D.words.map(w => ({ w, f: strip(w.p), g: w.g.toLowerCase() }));
// Lower is better; 9 is no match. Whole word, then word start, then anywhere.
function rank(x, raw, q) {
  if (han.test(raw)) { const i = x.w.w.indexOf(raw); return i < 0 ? 9 : x.w.w === raw ? 0 : i ? 2 : 1; }
  let r = 9; const i = q ? x.f.indexOf(q) : -1, j = x.g.indexOf(raw);
  if (!i) r = x.f === q ? 0 : 1; else if (i > 0 && q.length > 1) r = 6;
  if (j >= 0) r = Math.min(r, x.g.split(/[;,] ?/).includes(raw) ? .5 : /[a-z]/.test(x.g[j - 1] || ' ') ? 5 : 3);
  return r;
}
const mk = (s, i, n) => i < 0 || !n ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + n)) + '</mark>' + esc(s.slice(i + n));
// The match is found in toneless letters, then marked in the real pinyin: count only the letters that survive strip().
function mkPin(p, f, q) {
  const at = q ? f.indexOf(q) : -1; if (at < 0 || (at && q.length < 2)) return esc(p);
  const cs = [...p.normalize('NFC')]; let n = 0, a = -1, b = -1;
  cs.forEach((c, i) => { const k = strip(c).length; if (k && n === at && a < 0) a = i; n += k; if (k && b < 0 && n === at + q.length) b = i + 1; });
  return a < 0 || b < 0 ? esc(p) : esc(cs.slice(0, a).join('')) + '<mark>' + esc(cs.slice(a, b).join('')) + '</mark>' + esc(cs.slice(b).join(''));
}
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
// Nothing matched: the nearest words by spelling, in pinyin or in English.
function near(raw, q) {
  if (han.test(raw) || raw.length < 3) return [];
  const max = raw.length > 5 ? 2 : 1;
  return index().map(x => [Math.min(q ? lev(q, x.f) : 9, q ? lev(q, x.f.slice(0, q.length)) + .5 : 9, ...x.g.split(/[^a-z]+/).filter(t => t.length > 2).map(t => lev(raw, t))), x]).filter(a => a[0] <= max).sort((a, b) => a[0] - b[0]).slice(0, 4).map(a => a[1]);
}
const row = (x, raw = '', q = '') => {
  const w = x.w, h = han.test(raw);
  return `<li><button class="go" data-k="${esc(w.k)}"><span class="wz"><span class="face" lang="zh-CN"><small>${h ? esc(w.p) : mkPin(w.p, x.f, q)}</small><b>${h ? mk(w.w, w.w.indexOf(raw), raw.length) : esc(w.w)}</b></span></span><span class="g">${h || !raw ? esc(w.g) : mk(w.g, x.g.indexOf(raw), raw.length)}</span></button>${starBtn(w.k)}</li>`;
};
const recent = () => { try { return JSON.parse(localStorage.getItem('pomron.recent') || '[]').filter(k => D.byKey[k]); } catch { return []; } };
const seen = k => { try { localStorage.setItem('pomron.recent', JSON.stringify([k, ...recent().filter(x => x !== k)].slice(0, 8))); } catch { /* storage may be blocked */ } };
const FILTERS = [['', 'All'], ['met', 'Met'], ['new', 'New'], ['star', 'Starred']], TRY = ['hunli', 'grandma', '客', 'to hope'];
const BLANK = { met: ['🌱', 'No words met yet', 'Words join this list as you meet them in lessons and cards.'], new: ['🎉', 'Every word met', 'There are no new words left. Cards will keep them fresh.'], star: ['⭐', 'No starred words yet', 'Tap the star beside any word to keep it here.'] };
const ui = { q: '', f: '' };
let hits = [];

export function words() {
  main.innerHTML = `<div class="page words"><h1 class="big">Words</h1>
    <label class="search">${icon('search')}<input id="find" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Character, pinyin or English" aria-label="Search words" value="${esc(ui.q)}"><kbd aria-hidden="true">/</kbd><button class="clr" type="button" aria-label="Clear search" hidden>${icon('x')}</button></label>
    ${seg('Filter', 'filter', FILTERS, ui.f)}<div class="wres" aria-live="polite"></div><i class="tail" aria-hidden="true"></i></div>`;
  const find = $('#find'), res = $(".wres"), fine = matchMedia('(hover:hover) and (pointer:fine)').matches; let lim = 60, shown = [], raw = '', q = '';
  const more = () => { if (lim >= shown.length || !$('.wl', res)) return; $('.wl', res).insertAdjacentHTML('beforeend', shown.slice(lim, lim += 80).map(x => row(x, raw, q)).join('')); };
  const paint = dir => {
    raw = find.value.trim().toLowerCase(); q = strip(raw); ui.q = find.value; lim = 60;
    const f = ui.f, pass = x => !f || (f === 'star' ? starred(x.w.k) : !!state.cards[x.w.k] === (f === 'met'));
    const all = raw ? index().map(x => [rank(x, raw, q), x]).filter(a => a[0] < 9).sort((a, b) => a[0] - b[0]).map(a => a[1]) : index();
    shown = all.filter(pass); hits = shown.map(x => x.w.k); $('.clr').hidden = !raw;
    const n = shown.length.toLocaleString(), one = shown.length === 1;
    let html = '';
    if (!raw && !f) { const r = recent(); html += `<div class="starts"><span>${r.length ? 'Recent' : 'Try'}</span>${r.length ? r.map(k => `<button data-k="${esc(k)}" lang="zh-CN">${esc(D.byKey[k].w)}</button>`).join('') : TRY.map(t => `<button data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div>`; }
    if (shown.length) html += `<p class="tot num">${raw ? `${n} match${one ? '' : 'es'}` : `${n} ${{ met: 'met', new: 'to meet', star: 'starred' }[f] || (one ? 'word' : 'words')}`}</p><ul class="nodes wl">${shown.slice(0, lim).map(x => row(x, raw, q)).join('')}</ul>`;
    else if (!raw) { const [e, t, p] = BLANK[f]; html += `<div class="blank">${img(e)}<h2>${t}</h2><p>${p}</p>${f === 'met' ? '<a class="btn small" href="#learn">Go to lessons</a>' : ''}</div>`; }
    else {
      const close = all.length ? [] : near(raw, q);
      html += `<div class="blank"><h2>No ${f ? FILTERS.find(x => x[0] === f)[1].toLowerCase() + ' ' : ''}match for “${esc(find.value.trim())}”</h2><p>${all.length ? '' : 'Search by character, by pinyin without tones, or by an English meaning.'}</p>${all.length ? `<button class="btn small wider">Show ${all.length.toLocaleString()} in all words</button>` : ''}</div>`;
      if (close.length) { html += `<h3>Close matches</h3><ul class="nodes wl">${close.map(x => row(x)).join('')}</ul>`; hits = close.map(x => x.w.k); }
    }
    // a shorter list must not pull the page up under the finger that is on the filter
    $('.page').style.minHeight = scrollY ? scrollY + innerHeight + 'px' : '';
    res.innerHTML = html;
    if (dir) { res.classList.remove('f', 'b'); void res.offsetWidth; res.classList.add(dir); }
  };
  const pick = (f, dir) => { const i = FILTERS.findIndex(x => x[0] === f); dir ||= i > FILTERS.findIndex(x => x[0] === ui.f) ? 'f' : 'b'; if (f === ui.f) return; ui.f = f; paint(dir); };
  find.oninput = () => paint();
  $('.clr').onclick = () => { find.value = ''; paint(); find.focus(); };
  $('.page .seg').onclick = e => { const b = e.target.closest('button'); if (b) pick(b.dataset.v); };
  res.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    // on a phone a tap must not raise the keyboard: the field keeps focus only where there is a real one
    if (b.dataset.q) { find.value = b.dataset.q; paint(); if (fine) find.focus(); }
    else if (b.matches('.wider')) $('.page .seg button').click();
    else if (b.dataset.k) { if (!fine) find.blur(); openWord(b.dataset.k); }
  };
  // arrow keys walk the results; Enter in the field opens the best match
  $('.page').onkeydown = e => {
    const rows = $$('.wl .go', res), i = rows.indexOf(document.activeElement);
    if (e.target === find && e.key === 'Enter') { e.preventDefault(); rows[0]?.click(); }
    else if (e.target === find && e.key === 'Escape' && find.value) { find.value = ''; paint(); }
    else if (e.key === 'ArrowDown' && (e.target === find || i >= 0)) { e.preventDefault(); if (i === rows.length - 1) more(); ($$('.wl .go', res)[i + 1] || rows[i])?.focus(); }
    else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (rows[i - 1] || find).focus(); }
  };
  new IntersectionObserver(es => { if (es[0].isIntersecting) more(); }, { rootMargin: '600px' }).observe($('.tail'));
  paint();
  if (fine) find.focus({ preventScroll: true });
}
addEventListener('keydown', e => {
  const find = $('#find'), word = $('#sheet[open] .wnav');
  if (word && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest?.('input,textarea')) return void $(e.key === 'ArrowLeft' ? '.prev' : '.next', word)?.click();
  if (!find || $('dialog[open]') || e.target.closest?.('input,textarea')) return;
  if (e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); find.focus(); find.select(); }
});

/* ---------- words: one word, opened from its row ---------- */
const chr = (c, p, m, cls = '') => `<div class="chr ${cls}"><b lang="zh-CN">${esc(c)}</b><span><small>${esc(p)}</small>${esc(m)}</span></div>`;
const tree = (c, t) => t ? `<div class="ctree">${chr(c, t.p, t.m)}${t.b ? `<div class="parts">${t.b.map(x => chr(...x, 'sm')).join('')}</div>` : ''}</div>` : '';
function openWord(k, dir = '') {
  const w = D.byKey[k]; if (!w) return;
  const u = D.unit[w.u], c = state.cards[k], i = hits.indexOf(k), kb = document.activeElement?.closest?.('.wnav');
  const when = !c ? 'Not met yet' : c.due <= Date.now() ? 'Due for review' : 'Next review in ' + waitLabel(c.due - Date.now());
  const side = (d, o) => `<button class="${d < 0 ? 'prev' : 'next'}" ${o ? `data-k="${esc(o.k)}"` : 'disabled'} aria-label="${d < 0 ? 'Previous' : 'Next'} word${o ? ', ' + esc(o.w) : ''}">${d < 0 ? icon('left') : ''}<span lang="zh-CN">${esc(o?.w || '')}</span>${d > 0 ? icon('right') : ''}</button>`;
  const sh = openSheet(`<article class="word ${dir}" data-k="${esc(k)}">
    <header class="whead"><p class="pin">${esc(w.p)}</p><h2 lang="zh-CN">${esc(w.w)}</h2><div class="says">${say(w.w)}${slow(w.w)}${starBtn(w.k)}</div></header>
    <p class="gl">${esc(w.g)}</p><p class="fine">${[pos(w.pos), when].filter(Boolean).map(esc).join(' · ')}</p>
    <h3>In a sentence</h3><div class="wsents">${sentence(w.s, { slow: true })}</div><div class="wchars"></div>
    <p class="fine from">Unit ${u.i + 1} · ${esc(u.en)}</p></article>
    ${i >= 0 && hits.length > 1 ? `<nav class="wnav" aria-label="Other words">${side(-1, D.byKey[hits[i - 1]])}<span class="num">${(i + 1).toLocaleString()} of ${hits.length.toLocaleString()}</span>${side(1, D.byKey[hits[i + 1]])}</nav>` : ''}`, 'wordsheet');
  seen(k); loadVoice(w.th);
  const nav = $('.wnav', sh);
  if (nav) { nav.onclick = e => { const b = e.target.closest('[data-k]'); if (b) openWord(b.dataset.k, b.matches('.prev') ? 'b' : 'f'); }; if (kb) (dir === 'b' ? $('.prev:enabled', nav) || $('.next', nav) : $('.next:enabled', nav) || $('.prev', nav)).focus(); }
  // a second sentence, a picture and the characters arrive when their files do
  const here = () => $('.word', sh)?.dataset.k === k, late = (sel, html) => { if (here() && html) $(sel, sh).insertAdjacentHTML('beforeend', html); };
  loadMore(w.th).then(m => {
    late('.wsents', m.s[k] ? `<div class="late">${sentence(m.s[k], { slow: true })}</div>` : '');
    const cs = [...new Set(w.w)].map(ch => tree(ch, m.c[ch])).join(''); late('.wchars', cs ? `<div class="late"><h3>Characters</h3>${cs}</div>` : '');
  }).catch(() => {});
  loadTheme(w.th).then(t => {
    const p = t.units.find(x => x.id === w.u)?.pics.flat().find(p => p.s.t.includes(w.w));
    late('.wsents', p ? `<figure class="wpic late">${picture(p.pic, p.hint)}<figcaption>${sentence({ ...p.s, i: p.s.t.indexOf(w.w) }, { slow: true })}</figcaption></figure>` : '');
  }).catch(() => {});
}

/* ---------- me ---------- */
const MILE = [10, 25, 50, 100, 200, 400, 800, 1200, 1600], DAYS = 'SMTWTFS';
const SAVED = { account: 'Saved to your Claude account', browser: 'Saved in this browser only', none: 'Not saved: this browser is blocking storage' };
export function me() {
  const met = Object.keys(state.cards).filter(k => D.byKey[k]).length, total = D.words.length, st = streak(), got = medals(), pts = xp(), did = state.days[today()] || 0;
  const days = [...Array(14)].map((_, i) => { const t = Date.now() - (13 - i) * 864e5; return [state.days[today(t)] || 0, DAYS[new Date(t).getDay()], today(t)]; }), top = Math.max(10, ...days.map(x => x[0])), active = days.filter(x => x[0]).length;
  const fresh = !met && !pts, next = MILE.find(x => x > met);
  const note = fresh ? 'Your first lesson takes about five minutes.' : st && !did ? `One step today keeps your ${st}-day streak.` : next ? `${(next - met).toLocaleString()} more to reach ${next.toLocaleString()} words.` : 'You have met every word in the course.';
  const stat = (n, label, ic, cls = '') => `<div class="${cls}"><b class="num" data-n="${n}">${n.toLocaleString()}</b><span>${icon(ic)}${label}</span></div>`;
  // medals: every unit touched so far and a row or two ahead; the rest wait behind "Show all"
  const prog = D.units.map(u => { const ids = nodeIds(u); return [ids.filter(done).length, ids.length]; }), last = prog.findLastIndex(p => p[0]), open = Math.min(D.units.length, Math.max(10, Math.ceil((last + 2) / 5) * 5));
  main.innerHTML = `<div class="page me"><h1 class="big">Me</h1>
    <section class="card mhero" aria-label="Progress"><div class="stats">${stat(st, 'day streak', 'flame', did && st ? 'alive' : '')}${stat(met, `of ${total.toLocaleString()} words`, 'words')}${stat(pts, 'XP', 'bolt')}${stat(got, `of ${D.units.length} medals`, 'medal')}</div>
      <div class="bar" role="img" aria-label="${met} of ${total} words met"><i style="width:${met ? Math.max(1.5, 100 * met / total) : 0}%"></i></div><p class="note">${note}</p>${fresh ? '<a class="btn main wide" href="#learn">Start learning</a>' : ''}</section>
    <div class="hrow"><h3>Last 14 days</h3><span class="num dnum">${active ? `${active} active day${active === 1 ? '' : 's'}` : 'Nothing yet'}</span></div>
    <div class="days card" role="img" aria-label="${active} active days in the last 14, ${did} steps today">${days.map(([n, d], i) => `<div class="${n ? '' : 'off'}${i === 13 ? ' now' : ''}" style="--h:${n ? Math.max(.08, n / top) : 0};--k:${i}"><i></i><span>${d}</span></div>`).join('')}</div>
    <div class="hrow"><h3>Medals</h3><span class="num">${got} of ${D.units.length}</span></div>
    <div class="card mwrap"><div class="medals">${D.units.map((u, i) => { const [a, b] = prog[i]; return `<button class="${a === b ? 'on' : ''}" data-u="${i}" aria-label="${esc(u.en)}, ${a === b ? 'earned' : `${a} of ${b} steps`}" ${i < open ? '' : 'hidden'}>${img(u.icon)}${a && a < b ? `<i style="--p:${a / b}"></i>` : ''}</button>`; }).join('')}</div>
      <p class="mcap" role="status">Finish every step of a unit to earn its medal.</p>${open < D.units.length ? `<button class="btn soft small wide mall">Show all ${D.units.length}</button>` : ''}</div>
    <h3>Settings</h3><ul class="nodes"><li><button class="odisp"><i class="sq">${icon('eye')}</i><span><b>Display</b><small class="dsub">${displaySummary()}</small></span>${icon('right')}</button></li>
      <li><button class="obk"><i class="sq">${icon('lock')}</i><span><b>Backup</b><small>${SAVED[sync.mode]}</small></span>${icon('right')}</button></li></ul>
    <h3>About</h3><p class="fine">Pomron teaches the 1,600 new words of HSK 3.0 level 5 (November 2025 syllabus). Its lessons were written by AI and haven’t been checked by a teacher, and its voices are computer-made. Pomron is independent and isn’t connected with HelloChinese.</p>
    <details class="cred"><summary>Credits and licences</summary><p class="fine">Voices: Qwen3-TTS, Apache 2.0. Dictionary: CC-CEDICT, CC BY-SA 4.0. Pictures: Microsoft Fluent Emoji, MIT. Strokes and character parts: Make Me a Hanzi, Arphic and LGPL licences, drawn with Hanzi Writer, MIT. Icons: Phosphor, MIT. Type: Geist, OFL.</p></details></div>`;
  $('.medals').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.u, [a, n] = prog[i]; $$('.medals .pk').forEach(x => x.classList.remove("pk")); b.classList.add("pk"); $('.mcap').textContent = `Unit ${i + 1} · ${D.units[i].en} · ${a === n ? 'earned' : a ? `${a} of ${n} steps` : 'not started'}`; };
  if ($('.mall')) $('.mall').onclick = e => { $$('.medals [hidden]').forEach(b => b.hidden = false); e.target.remove(); };
  $('.odisp').onclick = () => { openDisplay(); $('#sheet').addEventListener('close', () => { const d = $('.dsub'); if (d) d.textContent = displaySummary(); }, { once: true }); };
  $('.obk').onclick = backup;
  // slide a finger or the pointer along the chart to read a day
  const dz = $('.days'), dn = $('.dnum'), rest = dn.textContent, cols = [...dz.children];
  dz.onpointerdown = dz.onpointermove = e => { let i = cols.findIndex(c => e.clientX < c.getBoundingClientRect().right); if (i < 0) i = 13; cols.forEach((c, j) => c.classList.toggle('at', j === i)); const [n, , d] = days[i]; dn.textContent = `${new Date(d + 'T12:00').toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' })} · ${n} step${n === 1 ? '' : 's'}`; };
  dz.onpointerleave = dz.onpointercancel = () => { cols.forEach(c => c.classList.remove('at')); dn.textContent = rest; };
  // the figures count up once, so the numbers feel earned
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const els = $$('.stats [data-n]').filter(e => +e.dataset.n > 1), t0 = performance.now();
  const tick = t => { const p = Math.min(1, (t - t0) / 650), k = 1 - (1 - p) ** 3; els.forEach(e => e.textContent = Math.round(+e.dataset.n * k).toLocaleString()); if (p < 1 && els[0]?.isConnected) requestAnimationFrame(tick); };
  if (els.length) requestAnimationFrame(tick);
}
function backup() {
  openSheet(`<h1 class="mid">Backup</h1><p class="lead2">${SAVED[sync.mode]}. A backup is a piece of text that holds all of your progress. Keep a copy somewhere safe, or paste it into Pomron in another browser.</p>
    <button class="btn main wide" id="bkc">Copy backup</button>
    <h3>Restore</h3><textarea id="bk" rows="4" placeholder="Paste a backup here" aria-label="Backup text" spellcheck="false"></textarea><p class="fine">Restoring adds to what is here. Nothing is erased.</p>
    <button class="btn wide" id="bkgo" disabled>Restore</button><p class="msg" role="status" id="bkm"></p>`, 'bksheet');
  const bk = $('#bk'), msg = $('#bkm');
  bk.oninput = () => { $('#bkgo').disabled = !bk.value.trim(); msg.textContent = ''; };
  $('#bkc').onclick = async () => { try { await navigator.clipboard.writeText(exportCode()); toast('Backup copied'); } catch { bk.value = exportCode(); bk.select(); msg.textContent = 'Copying is blocked here. Copy the text above and keep it somewhere safe.'; } };
  $('#bkgo').onclick = () => { try { importCode(bk.value); closeSheet(); me(); toast('Backup restored'); } catch { msg.textContent = 'That isn’t a Pomron backup. Copy the whole text and try again.'; } };
}
