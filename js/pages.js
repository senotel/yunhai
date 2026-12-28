// The Words tab and the Me tab.
import { course as road, face } from './camp.js';
import { bdg, cause } from './tab-badge.js';
import { ahead } from './calendar.js';
import { planCard } from './plan-page.js';
import { state, today } from './store.js';
import { loadVoice, read1 } from './audio.js';
import { waitLabel } from './srs.js';
import { icon } from './icons.js';
import { streaks } from './streak.js';
import { calendar } from './progress.js';
import { avatar, news, markRead } from './settings.js';
import { addToSetBtn } from './sets.js';
import { tagChip } from './tag-chip.js';
import { memoryBlock, bindMemory } from './memory.js';
import { libOf, plain, $, $$, D, main, esc, photo, thumb, sentence, pos, say, slow, starBtn, starred, seg, loadTheme, loadMore, nodeIds, done, openSheet, xp } from './core.js';
import { navCard } from './navigator.js';

/* ---------- words: search ---------- */
// Pinyin is matched without tones or spaces; ü may be typed as v or u.
const strip = s => s.toLowerCase().normalize('NFC').replace(/[üǖǘǚǜv]|u:/g, 'u').normalize('NFD').replace(/[^a-z]/g, '');
const han = /\p{Script=Han}/u;
let IX = null;
const index = () => IX ||= D.words.map(w => ({ w, f: strip(w.p), g: w.g.toLowerCase() }));
// the same search, for other pages: the best matches first
// everyday words for the ones the glosses use
const ALIAS = { grandma: 'grandmother', granny: 'grandmother', gran: 'grandmother', nan: 'grandmother', grandpa: 'grandfather', grandad: 'grandfather', granddad: 'grandfather', mum: 'mother', mom: 'mother', mummy: 'mother', dad: 'father', daddy: 'father', kid: 'child', kids: 'children', tv: 'television', phone: 'telephone', bike: 'bicycle', fridge: 'refrigerator' };
const best = (x, raw, q) => { const a = ALIAS[raw]; return a ? Math.min(rank(x, raw, q), rank(x, a, strip(a)) + .2) : rank(x, raw, q); };
export const findWords = text => { const raw = text.trim().toLowerCase(), q = strip(raw); return raw ? index().map(x => [best(x, raw, q), x]).filter(a => a[0] < 9).sort((a, b) => a[0] - b[0]).map(a => a[1].w) : []; };
// Lower is better; 9 is no match. Whole word, then word start, then anywhere.
function rank(x, raw, q) {
  if (han.test(raw)) { const i = x.w.w.indexOf(raw); return i < 0 ? 9 : x.w.w === raw ? 0 : i ? 2 : 1; }
  let r = 9; const i = q ? x.f.indexOf(q) : -1, j = x.g.indexOf(raw);
  if (!i) r = x.f === q ? 0 : 1; else if (i > 0 && q.length > 1) r = 6;
  if (j >= 0) r = Math.min(r, x.g.split(/[;,] ?/).includes(raw) ? .5 : /[a-z]/.test(x.g[j - 1] || ' ') ? 7 : 3); // inside an English word ranks below any pinyin match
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
const BLANK = { met: ['learn', 'No words met yet', 'Meet a word in a lesson and it lands here.'], new: ['yes', 'Every word met', 'Cards will keep them fresh.'], star: ['star', 'No starred words yet', 'Tap a star to keep a word here.'] };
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
    const all = raw ? index().map(x => [best(x, raw, q), x]).filter(a => a[0] < 9).sort((a, b) => a[0] - b[0]).map(a => a[1]) : index();
    shown = all.filter(pass); hits = shown.map(x => x.w.k); $('.clr').hidden = !raw;
    const n = shown.length.toLocaleString(), one = shown.length === 1;
    let html = '';
    if (!raw && !f) { const r = recent(); html += `<div class="starts"><span>${r.length ? 'Recent' : 'Try'}</span>${r.length ? r.map(k => `<button data-k="${esc(k)}" lang="zh-CN">${esc(D.byKey[k].w)}</button>`).join('') : TRY.map(t => `<button data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div>`; }
    if (shown.length) html += `<p class="tot num">${raw ? `${n} match${one ? '' : 'es'}` : `${n} ${{ met: 'met', new: 'to meet', star: 'starred' }[f] || (one ? 'word' : 'words')}`}</p><ul class="nodes wl">${shown.slice(0, lim).map(x => row(x, raw, q)).join('')}</ul>`;
    else if (!raw) { const [e, t, p] = BLANK[f]; html += `<div class="blank">${icon(e)}<h2>${t}</h2><p>${p}</p>${f === 'met' ? '<a class="btn main small" href="#learn">Go to lessons</a>' : ''}</div>`; }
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
// pick: { now: text, set(text) } when a lesson is being designed and one of these can be chosen for it
export function openWord(k, dir = '', list, pick) {
  const w = D.byKey[k]; if (!w) return; if (list) hits = list;
  const u = D.unit[w.u], c = state.cards[k], i = hits.indexOf(k), kb = document.activeElement?.closest?.('.wnav');
  const when = !c ? 'Not met yet' : c.due <= Date.now() ? 'Due for review' : 'Next review in ' + waitLabel(c.due - Date.now());
  const side = (d, o) => `<button class="${d < 0 ? 'prev' : 'next'}" ${o ? `data-k="${esc(o.k)}"` : 'disabled'} aria-label="${d < 0 ? 'Previous' : 'Next'} word${o ? ', ' + esc(o.w) : ''}">${d < 0 ? icon('left') : ''}<span lang="zh-CN">${esc(o?.w || '')}</span>${d > 0 ? icon('right') : ''}</button>`;
  const sh = openSheet(`<article class="word ${dir}" data-k="${esc(k)}">
    <header class="whead"><p class="pin">${esc(w.p)}</p><h2 lang="zh-CN">${esc(w.w)}</h2><div class="says">${say(read1(w.w, w.p))}${slow(read1(w.w, w.p))}${starBtn(w.k)}</div></header>
    <p class="gl">${esc(w.g)}</p><p class="fine">${[pos(w.pos), when].filter(Boolean).map(esc).join(' · ')}</p><div class="wtag">${tagChip({ k, w: w.w })}</div>${addToSetBtn(k)}
    <h3>In a sentence</h3><div class="wsents">${sentence(w.s, { slow: true })}</div><div class="wlib"></div><div class="wchars"></div>
    <p class="fine from">Chapter ${u.i + 1} · ${esc(u.en)}</p></article>
    ${i >= 0 && hits.length > 1 ? `<nav class="wnav" aria-label="Other words">${side(-1, D.byKey[hits[i - 1]])}<span class="num">${(i + 1).toLocaleString()} of ${hits.length.toLocaleString()}</span>${side(1, D.byKey[hits[i + 1]])}</nav>` : ''}`, 'wordsheet');
  seen(k); loadVoice(w.th);
  const nav = $('.wnav', sh);
  if (nav) { nav.onclick = e => { const b = e.target.closest('[data-k]'); if (b) openWord(b.dataset.k, b.matches('.prev') ? 'b' : 'f'); }; if (kb) (dir === 'b' ? $('.prev:enabled', nav) || $('.next', nav) : $('.next:enabled', nav) || $('.prev', nav)).focus(); }
  // a second sentence, a picture and the characters arrive when their files do
  const here = () => $('.word', sh)?.dataset.k === k, late = (sel, html) => { if (here() && html) $(sel, sh).insertAdjacentHTML('beforeend', html); };
  libOf(w).then(ls => { if (here()) wordLib($('.wlib', sh), w, ls, pick); }).catch(() => {});
  loadMore(w.th).then(m => {
    late('.wsents', m.s[k] ? `<div class="late">${sentence(m.s[k], { slow: true })}</div>` : '');
    const cs = [...new Set(w.w)].map(ch => tree(ch, m.c[k + ch] || m.c[ch])).join(''); late('.wchars', cs ? `<div class="late"><h3>Characters</h3>${cs}</div>` : '');
  }).catch(() => {});
  loadTheme(w.th).then(t => {
    const u = t.units.find(x => x.id === w.u), p = u && (u.pics.flat().find(p => p.w === w.w) || u.words?.[w.k]);
    late('.wsents', p ? `<figure class="wpic late">${photo(p.pic, p.hint)}${p.s ? `<figcaption>${sentence({ ...p.s, i: p.s.t.indexOf(w.w) }, { slow: true })}</figcaption>` : ''}</figure>` : '');
  }).catch(() => {});
}

// Every other sentence we have for the word, in three grades. Three are open; the rest wait behind one button, and nothing above them moves.
function wordLib(box, w, all, pick) {
  const own = plain(w.s), ls = pick ? all : all.filter(s => plain(s) !== own), G = [['0', 'Easy'], ['1', 'Medium'], ['2', 'Hard']].filter(([g]) => ls.some(s => s.g === +g)); if (!ls.length) return;
  let g = +G[0][0], open = false;
  const row = s => `<div class="wl1">${sentence(s, { slow: true })}${pick ? `<button class="btn soft wuse" data-use="${esc(plain(s))}" aria-pressed="${pick.now === plain(s)}">${icon('check')}<span>Use this one</span></button>` : ''}</div>`;
  const draw = () => { const xs = ls.filter(s => s.g === g), cut = open || pick ? xs.length : 3; $('.wlist', box).innerHTML = xs.slice(0, cut).map(row).join('') + (xs.length > cut ? `<button class="btn soft wmore">Show ${xs.length - cut} more</button>` : ''); };
  box.innerHTML = `<div class="late"><h3>${pick ? 'Choose its sentence' : `${ls.length} more sentence${ls.length === 1 ? '' : 's'}`}</h3>${G.length > 1 ? seg('Difficulty', 'wg', G, String(g)) : ''}<div class="wsents wlist"></div></div>`; draw();
  box.onclick = e => {
    const b = e.target.closest('.seg [data-v]'), u = e.target.closest('[data-use]');
    if (b) { g = +b.dataset.v; open = false; const sg = b.closest('.seg'); sg.style.setProperty('--i', G.findIndex(x => +x[0] === g)); $$('button', sg).forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }
    else if (e.target.closest('.wmore')) { open = true; draw(); }
    else if (u) { pick.now = pick.now === u.dataset.use ? '' : u.dataset.use; pick.set(pick.now); $$('[data-use]', box).forEach(x => x.setAttribute('aria-pressed', x.dataset.use === pick.now)); }
  };
}

/* ---------- me ---------- */

// A chapter's medal: its photograph set in a struck ring. Earned is gold and in colour; until then the ring fills as stops are finished.
const coin = (u, a, n) => `<span class="coin${a === n ? ' on' : ''}" style="--p:${a / n}">${face(u)}</span>`;
const coinXL = (u, a, n) => `<div class="coin xl${a === n ? ' on' : ''}" style="--p:${a / n}">${face(u)}<svg viewBox="0 0 200 200" aria-hidden="true"><path id="mring" fill="none" d="M100 100m-85.5 0a85.5 85.5 0 1 1 171 0a85.5 85.5 0 1 1-171 0"/><text><textPath href="#mring" textLength="530" lengthAdjust="spacing">YUNHAI · HSK 3.0 LEVEL ${u.camp ? 1 : 5} · CHAPTER ${u.i + 1} OF ${u.camp ? 40 : 96} · ${esc((u.camp ? D.camp : D).outline.find(o => o.n === u.th).en.toUpperCase())} ·</textPath></text></svg></div>`;
let medalsOpen = false;
export function me() {
  const R = road(), met = R.words.filter(w => state.cards[w.k]).length, total = R.size, S = streaks(state.days), pts = xp(), did = state.days[today()] || 0, name = (state.opt.name || '').trim(), waits = news(), tops = waits.slice(0, 2), rest = waits.length - tops.length;
  const prog = R.units.map(u => { const ids = nodeIds(u); return [ids.filter(done).length, ids.length]; }), got = prog.filter(([a, n]) => a === n).length, last = prog.findLastIndex(p => p[0]), cur = R.units[Math.max(0, last)];
  const fresh = !met && !pts;
  const stat = (n, label, ic, href, cls = '') => `<a class="${cls}" href="${href}"><b class="num" data-n="${n}">${n.toLocaleString()}</b><span>${icon(ic)}${label}</span>${icon('right')}</a>`;
  // medals: one row for each unit, six chapters across; units not reached yet wait behind "Show all"
  const shown = Math.min(R.outline.length, Math.max(2, cur.th + 1));
  main.innerHTML = `<div class="page me"><header class="mtop"><a class="round bell" href="#inbox" aria-label="Notifications${rest ? `, ${rest} new` : ''}">${icon('bell')}${bdg(rest)}</a><a class="round" href="#settings" aria-label="Settings">${icon('gear')}</a></header>
    <div class="cols"><div class="col">
    <div class="mwho">${avatar('big')}<h1>${name ? esc(name) : 'Me'}</h1><p>Chapter ${cur.i + 1} of ${R.chapters}</p></div>
    ${tops.map(n => cause({ id: n.id, ic: n.ic, small: n.s, t: n.t, go: n.href === '#learn' ? 'Start' : 'See', href: n.href })).join('')}
    <section class="card mhero" aria-label="Progress"><div class="stats">${stat(S.n, 'day streak', 'flame', '#streak', did && S.n ? 'alive' : '')}${stat(pts, 'XP', 'bolt', '#xp', pts ? 'gilt2' : '')}${stat(met, `of ${total.toLocaleString()} words`, 'words', '#words')}${stat(got, `of ${R.chapters} medals`, 'medal', '#me-medals')}</div>
      <div class="bar" role="img" aria-label="${met} of ${total} words met"><i style="width:${met ? Math.max(1.5, 100 * met / total) : 0}%"></i></div>${fresh ? '<a class="btn main wide" href="#learn">Start learning</a>' : ''}</section>
    ${navCard()}<div class="plan-slot">${planCard(false)}</div>
    ${fresh ? '' : memoryBlock()}</div><div class="col">
    <div class="hrow"><h3>Consistency</h3><a class="more" href="#streak">Streak${icon('right')}</a></div>
    <section class="card cal" aria-label="Calendar"></section>
    <div class="ahead-slot">${ahead()}</div>
    <div class="hrow" id="medals"><h3>Medals</h3><span class="num">${got} of ${R.chapters}</span></div>
    <section class="card mwrap${medalsOpen ? ' all' : ''}">${R.outline.map((o, j) => { const cs = o.units, n = cs.filter(c => prog[c.i][0] === prog[c.i][1]).length;
      return `<div class="mrow${j < shown ? '' : ' far'}"><p><b>Unit ${o.n}</b><span>${esc(o.en)}</span><em class="num">${n ? `${n} of ${o.chs || cs.length}` : ''}</em></p><div class="medals">${cs.map(c => { const [a, b] = prog[c.i]; return `<button data-u="${c.i}" aria-label="Chapter ${c.i + 1}, ${esc(c.en)}, ${a === b ? 'medal earned' : `${a} of ${b} stops`}">${coin(c, a, b)}<small class="num">${c.i + 1}</small></button>`; }).join('')}</div></div>`; }).join('')}
      ${shown < R.outline.length ? `<button class="btn soft small wide mall" aria-expanded="${medalsOpen}"><span class="t1">Show all ${R.chapters}</span><span class="t2">Show less</span></button><div class="mless"><button class="glass">${icon('up')}Show less</button></div>` : ''}</section></div></div></div>`;
  calendar($('.cal')); bindMemory();
  // a date added or changed in the calendar shows at once in the plan and in the list of what is ahead
  $('.cal').addEventListener('dates', () => { $('.plan-slot').innerHTML = planCard(false); $('.ahead-slot').innerHTML = ahead(); });
  $('.ahead-slot').onclick = e => { const b = e.target.closest('[data-date]'); if (b) $('.cal').openDate(b.dataset.date); };
  const wrap = $('.mwrap'), hd = $('#medals');
  $('.stats [href="#me-medals"]').onclick = e => { e.preventDefault(); hd.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };
  // tapping the card clears its number; a medal is further down this very page
  $$('.whyc').forEach(a => { a.onclick = e => { markRead(a.dataset.why); if (a.getAttribute('href') !== '#me') return; e.preventDefault(); me(); $('.stats [href="#me-medals"]').click(); }; });
  // Show less is always within reach while the long list is open, and closing never throws you somewhere else:
  // if the top of the medals has scrolled away, the page comes back to it.
  const toggle = open => { medalsOpen = open; wrap.classList.toggle('all', open); $('.mall').setAttribute('aria-expanded', open); if (!open && hd.getBoundingClientRect().top < 0) scrollTo(0, scrollY + hd.getBoundingClientRect().top - 84); };
  wrap.onclick = e => {
    if (e.target.closest('.mall')) return toggle(!medalsOpen);
    if (e.target.closest('.mless')) return toggle(false);
    const b = e.target.closest('[data-u]'); if (!b) return;
    const u = R.units[+b.dataset.u], [a, n] = prog[u.i], o = R.outline.find(x => x.n === u.th), when = a === n ? Math.max(...nodeIds(u).map(id => state.done[id]?.t || 0)) : 0;
    openSheet(`<div class="msheet">${coinXL(u, a, n)}<p class="mk">Chapter ${u.i + 1}</p><h1>${esc(u.en)}</h1><p class="mz" lang="zh-CN">${esc(u.zh)}</p>
      <p class="ms">${a === n ? `Earned${when ? ' on ' + new Date(when).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}` : a ? `${a} of ${n} stops finished` : 'Not started'}</p>
      ${a === n ? '' : `<div class="bar"><i style="width:${100 * a / n}%"></i></div>`}<p class="fine">Unit ${o.n} · ${esc(o.en)}${a === n ? '' : '. Finish every stop of the chapter to earn it.'}</p></div>`, 'medalsheet');
  };
  // the figures count up once, so the numbers feel earned
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const els = $$('.stats [data-n]').filter(e => +e.dataset.n > 1), t0 = performance.now();
  const tick = t => { const p = Math.min(1, (t - t0) / 650), k = 1 - (1 - p) ** 3; els.forEach(e => e.textContent = Math.round(+e.dataset.n * k).toLocaleString()); if (p < 1 && els[0]?.isConnected) requestAnimationFrame(tick); };
  if (els.length) requestAnimationFrame(tick);
}
