import { state, save, connect, sync, today, setOption, exportCode, importCode } from './store.js';
import { recall } from './srs.js';
import { stop } from './audio.js';
import { NODES, PIT, CHARS, hasGold, shuffle } from './exercises.js';
import { icon } from './icons.js';
import { glass } from './glass.js';
import { openNode, startDeck, leave, resumeId } from './player.js';
import { $, $$, D, main, esc, img, picture, line, sentence, token, starBtn, starred, loadCourse, loadTheme, nodeIds, pitIds, nodeOf, done, nextId, dueCards, openSheet, closeSheet, paintPinyin, hidePop } from './core.js';

const xp = () => Object.entries(state.done).filter(([k]) => k.includes('.')).reduce((a, [, d]) => a + 10 + (d.g ? 5 : 0), 0);
const medals = () => D.units.filter(u => nodeIds(u).every(done)).length;
function streak() { let n = 0, t = Date.now(); if (!state.days[today(t)]) t -= 864e5; while (state.days[today(t)]) { n++; t -= 864e5; } return n; }
const dueLabel = n => `${n} card${n === 1 ? '' : 's'} due`;

/* ---------- learn: the winding path ---------- */
const ring = (p, r) => { const c = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}"/><circle class="v" cx="50" cy="50" r="${r}" stroke-dasharray="${c * p} ${c}"/></svg>`; };
function path(units, now) {
  // each unit and its pit stop swing left and right down one continuous road
  const H = 140, PH = 108, W = 320, C = W / 2, stops = []; let y = 0;
  units.forEach(u => { stops.push({ u, y: y + H / 2, i: stops.length }); y += H; stops.push({ u, pit: 1, y: y + PH / 2, i: stops.length }); y += PH; });
  stops.forEach(s => { s.x = C + Math.sin(s.i * Math.PI / 3 + .5) * 84; });
  // the road stops short of each orb, so the glass stays clear
  const d = stops.map((s, i) => {
    if (!i) return '';
    const p = stops[i - 1], m = (p.y + s.y) / 2, gap = q => q.pit ? 45 : 62, pts = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, v = 1 - t, a = v * v * v, b = 3 * v * v * t, c = 3 * v * t * t, e = t * t * t, x = a * p.x + b * p.x + c * s.x + e * s.x, z = a * p.y + b * m + c * m + e * s.y;
      if (Math.hypot(x - p.x, z - p.y) > gap(p) && Math.hypot(x - s.x, z - s.y) > gap(s)) pts.push(`${x.toFixed(1)} ${z.toFixed(1)}`);
    }
    return pts.length ? 'M' + pts.join('L') : '';
  });
  const at = stops.findIndex(s => (s.pit ? pitIds : nodeIds)(s.u).some(id => !done(id)));
  return `<div class="path" style="height:${y}px"><svg class="road" viewBox="0 0 320 ${y}" aria-hidden="true"><path d="${d.join('')}"/><path class="gone" d="${d.slice(0, at < 0 ? d.length : at + 1).join('')}"/></svg>
    ${stops.map(s => {
      const ids = (s.pit ? pitIds : nodeIds)(s.u), n = ids.filter(done).length, all = n === ids.length, here = ids.includes(now), right = s.x > C;
      return `<button class="stop${s.pit ? ' pit' : ''}${all ? ' done' : ''}${here ? ' here' : ''}${right ? ' r' : ''}" style="top:${s.y}px;left:${s.x}px" data-u="${s.u.id}" data-pit="${s.pit || ''}">
        <span class="orb">${n && !all ? ring(n / ids.length, 47) : ''}${img(s.pit ? '📖' : s.u.icon)}${all ? `<i class="tick">${icon(s.pit ? 'check' : 'medal')}</i>` : ''}</span>
        <span class="lab"><b>${s.pit ? 'Pit stop' : esc(s.u.en)}</b><span ${s.pit ? '' : 'lang="zh-CN"'}>${s.pit ? esc(s.u.story) : esc(s.u.zh)}</span></span></button>${s.u.c && !s.pit ? `<a class="branch${right ? ' r' : ''}${done(s.u.id + '.c') ? ' got' : ''}" style="top:${s.y + 52}px;left:${s.x}px" href="#${s.u.id}.c" aria-label="Learn characters: ${esc(s.u.c)}"><span class="orb" lang="zh-CN">${esc(s.u.c[0])}</span></a>` : ''}`;
    }).join('')}</div>`;
}
function learn() {
  const now = nextId(), u = now && D.unit[now.split('.')[0]], due = dueCards().length, met = Object.keys(state.cards).filter(k => D.byKey[k]).length, st = streak();
  const node = now && nodeOf(now), ids = u && [...nodeIds(u), ...pitIds(u)];
  main.innerHTML = `<div class="learn"><aside class="side">
    ${u ? `<button class="now glass" data-u="${u.id}"><span class="np">${img(u.icon)}</span><span class="nt"><small>Unit ${u.i + 1} of 96</small><b>${esc(u.en)}</b><span lang="zh-CN">${esc(u.zh)}</span></span>
      <span class="bar"><i style="width:${100 * ids.filter(done).length / ids.length}%"></i></span></button>
      <a class="btn wide" href="#${resumeId()?.startsWith(now) ? resumeId() : now}">${resumeId() === now ? 'Resume' : met ? 'Continue' : 'Start'}: ${esc(node.t)}</a>` : '<div class="now glass"><b>You finished the course.</b></div>'}
    <div class="hud"><span aria-label="${st} day${st === 1 ? '' : 's'} in a row">${icon('flame')}${st}</span><span aria-label="${xp()} experience points">${icon('bolt')}${xp().toLocaleString()}</span><span aria-label="${met} of 1,600 words met">${icon('cards')}${met.toLocaleString()}</span></div>
    ${due ? `<a class="btn soft wide" href="#cards">${icon('cards')}${dueLabel(due)}</a>` : ''}</aside>
    <div class="road-wrap">${D.outline.map(t => `<section><header class="sec"><h2 lang="zh-CN">${esc(t.zh)}</h2><p>${esc(t.en)}</p></header>${path(t.units, now)}</section>`).join('')}</div></div>`;
  $('.learn').onclick = e => { const b = e.target.closest('[data-u]'); if (b) unitSheet(b.dataset.u, !!b.dataset.pit); };
  const here = $('.stop.here');
  if (here && met) { const y = here.getBoundingClientRect().top + scrollY - innerHeight * .5; if (y > innerHeight * .4) scrollTo(0, y); }
}
const COLOR = { lesson: 'a', practice: 'b', pictures: 'c', review: 'd', talk: 'e', dialogue: 'f', story: 'a', speaking: 'c', cards: 'd' };
async function unitSheet(id, pit) {
  const u = D.unit[id], now = nextId(), row = n => {
    const nid = u.id + '.' + n.n, d = state.done[nid], title = n.type === 'talk' ? u.talks[+n.n[1] - 1] : n.type === 'story' ? u.story : n.t;
    const sub = n.type === 'talk' ? 'Teacher Talk' : n.type === 'story' ? `The Old Teahouse, chapter ${u.i + 1}` : n.type === 'characters' ? [...u.c].join(' ') : '';
    return `<li><a href="#${nid}" class="${nid === now ? 'next' : ''}"><i class="sq c-${COLOR[n.type]}">${icon(n.type)}</i><span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${d ? `<em>${icon('check')}</em>` : icon('right')}</a>
      ${hasGold(n.type) && d ? `<a class="crown${d.g ? ' got' : ''}" href="#${nid}.gold" aria-label="${d.g ? 'Gold earned, play again' : 'Go for gold: pinyin only'}">${icon('crown')}</a>` : ''}</li>`;
  };
  const go = [...nodeIds(u), ...pitIds(u)].find(x => !done(x));
  openSheet(`<div class="hero-pic" id="up"></div><p class="ask">Unit ${u.i + 1}</p><h1>${esc(u.en)}</h1><p class="sub" lang="zh-CN">${esc(u.zh)}</p><p class="lead" id="ul"></p>
    ${go ? `<a class="btn wide" href="#${go}">${done(u.id + '.l1') ? 'Continue' : 'Start'}</a>` : ''}
    <ul class="nodes">${NODES.map(row).join('')}</ul>${u.c ? `<h3>Side branch</h3><ul class="nodes">${row(CHARS)}</ul>` : ''}<h3 id="pit">Pit stop</h3><ul class="nodes">${PIT.map(row).join('')}</ul>
    <details class="ws"><summary>${u.n} words in this unit</summary><ul>${D.words.filter(w => w.u === u.id).map(w => `<li><span class="wz">${token(w.w, w.p)}</span><span>${esc(w.g)}</span></li>`).join('')}</ul></details>`, 'unit');
  if (pit) $('#pit').scrollIntoView();
  try { const x = (await loadTheme(u.th)).units.find(x => x.id === id); if ($('#up')) { $('#up').innerHTML = picture(x.lead.pic); $('#ul').textContent = x.lead.en; } } catch { /* the list still works */ }
}

/* ---------- flash cards ---------- */
function cards() {
  const due = dueCards(), known = Object.keys(state.cards).filter(k => D.byKey[k]), stars = Object.keys(state.stars).filter(k => starred(k) && D.byKey[k]), fresh = D.words.filter(w => !state.cards[w.k]);
  const days = [...Array(14)].map((_, i) => { const t = Date.now() - (13 - i) * 864e5; return [today(t), state.days[today(t)] || 0]; }), top = Math.max(10, ...days.map(x => x[1]));
  const weak = ks => ks.sort((a, b) => recall(state.cards[a], Date.now()) - recall(state.cards[b], Date.now()));
  const row = (d, i, c, t, s, n) => `<li><button data-d="${d}" ${n ? '' : 'disabled'}><i class="sq c-${c}">${icon(i)}</i><span><b>${t}</b><small>${s}</small></span><em class="n">${n}</em></button></li>`;
  main.innerHTML = `<div class="page"><h1 class="big">Flash cards</h1>
    <button class="duecard glass" data-d="due" ${due.length ? '' : 'disabled'}><b>${due.length}</b><span>${due.length ? 'cards due. Review now' : known.length ? 'cards due. You’re all caught up' : 'cards yet. Finish a lesson, or start below'}</span></button>
    <ul class="nodes">${row('new', 'bolt', 'a', 'New words', 'Learn ahead of your lessons', Math.min(+state.opt.fresh, fresh.length))}${row('weak', 'practice', 'b', 'Weakest words', 'The ones you’re closest to forgetting', Math.min(20, known.length))}${row('stars', 'star', 'c', 'Starred', 'Words you marked', stars.length)}</ul>
    <h3>Show first</h3><div class="seg" role="group" aria-label="Show first"><button data-dir="read">Chinese</button><button data-dir="recall">English</button></div>
    <h3>By topic</h3><ul class="nodes">${D.outline.map(t => { const ws = D.words.filter(w => w.th === t.n); return `<li><button data-t="${t.n}">${img(t.units[0].icon)}<span><b>${esc(t.en)}</b><small lang="zh-CN">${esc(t.zh)}</small></span><em class="n">${ws.filter(w => state.cards[w.k]).length}/${ws.length}</em></button></li>`; }).join('')}</ul>
    <h3>Last 14 days</h3><div class="days card" role="img" aria-label="${days.reduce((a, x) => a + x[1], 0)} reviews in 14 days">${days.map(([d, n]) => `<div title="${d}: ${n}"><i style="height:${n ? Math.max(6, 100 * n / top) : 2}%"></i><span>${+d.slice(8)}</span></div>`).join('')}</div></div>`;
  const seg = () => $$('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.dir === state.opt.dir)); seg();
  $('.page').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dir) { setOption('dir', b.dataset.dir); return seg(); }
    const inT = D.words.filter(w => w.th === +b.dataset.t).map(w => w.k);
    if (b.dataset.t) return startDeck([...weak(inT.filter(k => state.cards[k])), ...inT.filter(k => !state.cards[k])].slice(0, 20));
    const go = { due: () => due, new: () => fresh.slice(0, +state.opt.fresh).map(w => w.k), weak: () => weak(known).slice(0, 20), stars: () => shuffle(stars) }[b.dataset.d];
    if (go) startDeck(go());
  };
}

/* ---------- words ---------- */
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f\s'’-]/g, '').toLowerCase();
function words() {
  main.innerHTML = `<div class="page"><h1 class="big">Words</h1><label class="search">${icon('words')}<input id="find" type="search" autocomplete="off" placeholder="Hanzi, pinyin or English" aria-label="Search words"></label>
    <div class="seg" role="group" aria-label="Filter">${[['', 'All'], ['met', 'Met'], ['new', 'New'], ['star', 'Starred']].map(([v, t]) => `<button data-f="${v}" aria-pressed="${!v}">${t}</button>`).join('')}</div><p class="tot" role="status"></p><ul class="nodes wl"></ul><button class="btn soft wide more" hidden>Show more</button></div>`;
  let lim = 60, f = '';
  const paint = () => {
    const raw = $('#find').value.trim().toLowerCase(), q = flat(raw);
    const hit = D.words.filter(w => (!f || (f === 'star' ? starred(w.k) : !!state.cards[w.k] === (f === 'met'))) && (!raw || w.w.includes(raw) || (q && flat(w.p).startsWith(q)) || w.g.toLowerCase().includes(raw)));
    $('.tot').textContent = `${hit.length.toLocaleString()} word${hit.length === 1 ? '' : 's'}`;
    $('.wl').innerHTML = hit.slice(0, lim).map(w => `<li><button data-k="${esc(w.k)}"><span class="wz">${token(w.w, w.p, 'face')}</span><span>${esc(w.g)}</span>${icon('right')}</button></li>`).join('') || '<li class="none">No words match. Try pinyin without tones.</li>';
    $('.more').hidden = hit.length <= lim;
  };
  $('#find').oninput = () => { lim = 60; paint(); };
  $('.page .seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.f; lim = 60; $$('.page .seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); };
  $('.more').onclick = () => { lim += 120; paint(); };
  $('.wl').onclick = e => {
    const w = D.byKey[e.target.closest('button')?.dataset.k]; if (!w) return; const u = D.unit[w.u];
    openSheet(`<div class="wordhead"><h2 lang="zh-CN">${esc(w.w)}</h2><button class="say" data-say="${esc(w.w)}" aria-label="Play audio">${icon('sound')}</button>${starBtn(w.k)}</div><p class="pin">${esc(w.p)}</p><p class="gl">${esc(w.g)}</p>${sentence(w.s, { slow: true })}<a class="btn soft wide" href="#learn" data-open="${u.id}">Unit ${u.i + 1}: ${esc(u.en)}</a>`)
      .querySelector('[data-open]').onclick = ev => { ev.preventDefault(); unitSheet(u.id); };
  };
  paint();
}

/* ---------- me ---------- */
function me() {
  const m = medals(), where = { account: 'Progress is saved to your Claude account.', browser: 'Progress is saved in this browser.', none: 'This browser is blocking storage, so progress will be lost when you close the page.' }[sync.mode];
  const seg = (k, opts) => `<div class="seg" role="group" data-o="${k}">${opts.map(([v, t]) => `<button data-v="${v}" aria-pressed="${(state.opt[k] === "tap" ? "on" : String(state.opt[k])) === v}">${t}</button>`).join('')}</div>`;
  main.innerHTML = `<div class="page"><h1 class="big">Me</h1>
    <div class="stats card"><div><b>${xp().toLocaleString()}</b><span>XP</span></div><div><b>${streak()}</b><span>days in a row</span></div><div><b>${Object.keys(state.cards).length.toLocaleString()}</b><span>words met</span></div><div><b>${m}</b><span>medals</span></div></div>
    <h3>Medals</h3><div class="medals card">${D.units.map(u => { const on = nodeIds(u).every(done); return `<span class="${on ? 'on' : ''}" title="${esc(u.en)}">${img(u.icon)}</span>`; }).join('')}</div>
    <h3>Pinyin</h3>${seg('pinyin', [['on', 'Above characters'], ['off', 'Hidden, tap to see']])}
    <h3>Voice speed</h3>${seg('rate', [['0.7', 'Slow'], ['0.9', 'Normal'], ['1.1', 'Fast']])}
    <h3>Sounds</h3>${seg('sound', [['on', 'On'], ['off', 'Off']])}
    <h3>New flash cards at a time</h3>${seg('fresh', [['10', '10'], ['15', '15'], ['20', '20'], ['30', '30']])}
    <h3>Progress</h3><p>${where}</p><div class="acts"><button class="btn soft copy">Copy backup</button><button class="btn soft paste">Restore backup</button></div><p class="msg" role="status"></p>
    <h3>About</h3><p class="fine">Pomron teaches the 1,600 new words of HSK 3.0 level 5 (November 2025 syllabus). Its lessons were written by AI and haven’t been checked by a teacher. Pomron is independent and isn’t connected with HelloChinese. Dictionary: CC-CEDICT, CC BY-SA 4.0. Pictures: Microsoft Fluent Emoji, MIT. Strokes and character parts: Make Me a Hanzi, Arphic and LGPL licences, drawn with Hanzi Writer, MIT. Icons: Phosphor, MIT. Type: Geist, OFL.</p></div>`;
  $('.page').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const g = b.closest('[data-o]');
    if (g) { setOption(g.dataset.o, b.dataset.v); $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === b)); paintPinyin(); }
    if (b.matches('.copy')) { try { await navigator.clipboard.writeText(exportCode()); $('.msg').textContent = 'Backup copied. Paste it somewhere safe.'; } catch { box(exportCode(), 'Copy this backup and keep it somewhere safe.'); } }
    if (b.matches('.paste')) box('', 'Paste a backup, then restore it.', true);
  };
}
function box(text, label, restore) {
  openSheet(`<h1>Backup</h1><label>${label}<textarea id="bk" rows="8">${esc(text)}</textarea></label>${restore ? '<button class="btn wide" id="bkgo">Restore</button>' : ''}<p class="msg" role="status" id="bkm"></p>`);
  if (restore) $('#bkgo').onclick = () => { try { importCode($('#bk').value); closeSheet(); me(); $('.msg').textContent = 'Backup restored.'; } catch { $('#bkm').textContent = 'That isn’t a Pomron backup. Copy the whole text and try again.'; } };
}

/* ---------- routing ---------- */
const PAGES = { learn, cards, words, me };
let page = '', scrolls = {};
function badge() { const n = dueCards().length, b = $('#due'); b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'learn', [uid, rest] = h.split('.');
  if (page) scrolls[page] = scrollY;
  closeSheet(); hidePop();
  if (D.unit[uid] && nodeOf(uid + '.' + rest)) { page = ''; openNode(h); return; }
  leave(); stop();
  page = PAGES[h] ? h : 'learn';
  $$('#tabs a').forEach(a => a.getAttribute('href') === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const i = $$('#tabs a').findIndex(a => a.hasAttribute('aria-current'));
  $('#tabs').style.setProperty('--i', i);
  scrollTo(0, 0); PAGES[page](); badge(); paintPinyin(); glass();
}
$$('#tabs a').forEach(a => a.insertAdjacentHTML('afterbegin', icon(a.dataset.i)));
$$('#tabs a').forEach(a => a.addEventListener('click', () => { if (a.hasAttribute('aria-current')) scrollTo({ top: 0, behavior: 'smooth' }); }));
paintPinyin();
loadCourse().then(() => { addEventListener('hashchange', route); route(); connect(() => { if (page) { PAGES[page](); badge(); } }); })
  .catch(e => { console.error(e); main.innerHTML = '<div class="page"><h1>The course didn’t load</h1><p>Check your connection, then reload the page.</p></div>'; });
