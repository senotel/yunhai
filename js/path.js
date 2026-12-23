// The Learn tab: one road per unit, one stop per step, and a small place beside the road made of things from that unit's pictures.
import { state } from './store.js';
import { NODES } from './exercises.js';
import { icon } from './icons.js';
import { resumeId } from './player.js';
import { sections } from './deck.js';
import { $, $$, D, main, esc, img, loadTheme, nodeOf, nodeIds, nodeTitle, done, nextId, xp, streak } from './core.js';

const STEP = 112, HEAD = 150, wideQ = matchMedia('(min-width:700px)');
let section = 0, last = null, lastXp = null, G, seen = {};
export const home = () => { section = 0; };
wideQ.addEventListener('change', () => { if ($('.learn')) learn(); });

/* ---------- scenery ----------
   content/scenery.json names four small scenes for every unit, in road order: the first thing is the anchor, the rest stand in front of it. */
// each thing: x of its middle, height of its foot above the ground line, width (all % of the group), turn, parallax travel in px
const LAY = { 3: [[50, 11, 60, 0, 5], [81, 1, 34, 6, 9], [20, 0, 29, -7, 12]], 2: [[43, 9, 62, -2, 6], [79, 0, 38, 7, 11]] }, UP = [78, 66, 30, 0, 3];
const SKY = /[\u2600\u2601\u{1F319}\u{1F315}\u{1F327}\u{1F329}\u{1FA90}\u{1F6F0}\u{1F6F8}\u{1F30D}\u{1F987}\u{1F98B}\u{1F41D}\u{1F985}]/u;
// where along a unit (in stops) the four scenes stand, and how wide: the road's widest swings, so the far side is free
const SLOTS = [[1.25, 204], [6.25, 124], [8.75, 168], [13.75, 124]];
function scenery(th, fresh) {
  th.units.forEach(x => $$(`.vg[data-u="${x.id}"]`).forEach((v, k) => {
    const g = x.scenery?.[k]; if (!g) return;
    const r = v.matches('.r'), lay = LAY[g.length] || LAY[3];
    v.innerHTML = g.slice(0, 3).map((e, j) => { const up = j && SKY.test(e), [px, b, w, t, d] = up ? UP : lay[j]; return `<span class="ob prop${up ? ' up' : ''}" style="left:${r ? 100 - px : px}%;bottom:${b}%;width:${w}%;margin-left:${-w / 2}%;--d:${d}px;--r:${r ? -t : t}deg;--j:${j}">${img(e)}</span>`; }).join('');
    v.classList.toggle('in', fresh);
  }));
}

/* ---------- the road ---------- */
const curve = (a, b) => { const m = (a.y + b.y) / 2; return `M${a.x} ${a.y}C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`; };
const lane = (cls, d, attr = '') => d ? `<g class="${cls}"><path class="w" d="${d}"${attr}/><path d="${d}"${attr}/></g>` : '';
const count = u => nodeIds(u).filter(done).length;
function road(t, now, from) {
  const { W, A, S } = G, C = W / 2, stops = [], heads = [], spots = [], cu = now ? D.unit[now.split('.')[0]].i : 1e9; let y = 0;
  t.units.forEach((u, k) => {
    heads.push({ u, y: y + HEAD / 2 }); y += HEAD;
    const sx = i => Math.sin(i * Math.PI / 2.5 + (k % 2 ? Math.PI : 0));
    SLOTS.forEach(([i, w]) => spots.push({ u, w: Math.round(w * S), y: y + (i + .5) * STEP, r: sx(i) < 0 }));
    NODES.forEach((n, i) => { stops.push({ u, n, i, id: u.id + '.' + n.n, x: Math.round(C + sx(i) * A), y: y + STEP / 2 }); y += STEP; });
  });
  const pairs = stops.slice(1).map((s, i) => [stops[i], s]).filter(p => p[0].u === p[1].u), at = id => stops.find(s => s.id === id), here = at(now), was = from && at(from);
  const isNew = p => was && p[0] === was && p[1] === here, walked = p => done(p[0].id) && (done(p[1].id) || p[1].id === now);
  const side = s => s.x > C ? -1 : 1, twigs = stops.filter(s => s.u.c && s.n.n === 'l3');
  return `<div class="path" style="width:${W}px;height:${y + 20}px">
    ${spots.map(s => `<div class="vg ${s.r ? 'r' : 'l'}${s.u.i > cu ? ' far' : ''}" style="top:${s.y}px;--w:${s.w}px" data-u="${s.u.id}"></div>`).join('')}
    <svg class="road" viewBox="0 0 ${W} ${y + 20}" aria-hidden="true">${lane('rd-a', pairs.map(p => curve(...p)).join('') + twigs.map(s => `M${s.x} ${s.y}h${side(s) * 78}`).join(''))}${lane('rd-g', pairs.filter(p => walked(p) && !isNew(p)).map(p => curve(...p)).join(''))}${lane('rd-g rd-n', pairs.filter(isNew).map(p => curve(...p)).join(''), ' pathLength="1"')}</svg>
    ${heads.map(h => { const n = count(h.u), all = n === NODES.length; return `<h2 class="uh${h.u.i > cu ? ' far' : ''}" style="top:${h.y}px" data-u="${h.u.id}"><small class="num${all ? ' gilt' : ''}">${all ? icon('medal') : ''}Unit ${h.u.i + 1} · ${all ? 'Complete' : `${n} of ${NODES.length}`}</small>${esc(h.u.en)}</h2>`; }).join('')}
    ${here ? `<i class="ymark" style="top:${here.y}px;left:${here.x}px"></i>` : ''}
    ${stops.map(r => `<button class="stop${done(r.id) ? ' done' : ''}${r.id === now ? was ? ' soon' : ' here' : ''}" style="top:${r.y}px;left:${r.x}px" data-id="${r.id}" aria-label="${esc(nodeTitle(r.u, r.n))}${r.n.of ? ' ' + r.n.of.replace('/', ' of ') : ''}${done(r.id) ? ', done' : r.id === now ? ', your next stop' : ''}"><i class="sw"></i><span class="sc">${icon(r.n.type)}</span></button>`).join('')}
    ${twigs.map(r => `<button class="stop twig${done(r.u.id + '.c') ? ' done' : ''}" style="top:${r.y}px;left:${r.x + side(r) * 78}px" data-id="${r.u.id}.c" aria-label="Chinese characters: ${esc(r.u.c)}${done(r.u.id + '.c') ? ', done' : ''}"><i class="sw"></i><span class="sc" lang="zh-CN">${esc(r.u.c[0])}</span></button>`).join('')}
    <div class="bubble-host"></div></div>`;
}
// what waits after the last stop of a section
function finish(t, nx) {
  const all = t.units.every(u => count(u) === NODES.length), stops = t.units.length * NODES.length;
  if (!nx) return all ? `<div class="fin won">${img('🏆')}<h2>Course complete</h2><p class="sub">All ${D.outline.length} sections and ${D.words.length.toLocaleString()} words. Keep them fresh with your cards.</p><a class="btn main" href="#cards">Review cards</a></div>`
    : `<div class="fin"><p class="sub">This is the last section. The course ends here.</p></div>`;
  return all ? `<div class="fin won">${img('🏆')}<h2>Section ${t.n} complete</h2><p class="sub num">All ${stops} stops finished. Next is ${esc(nx.en)}.</p><button class="btn main nextsec">Start section ${nx.n}</button></div>`
    : `<div class="fin">${img(nx.icon)}<small>Next, section ${nx.n}</small><h2>${esc(nx.en)}</h2><p class="sub num">${nx.units.length} units, ${D.words.filter(w => w.th === nx.n).length} words</p><button class="btn nextsec">Look ahead</button></div>`;
}
const ring = (n, of, label) => `<span class="rn num"><svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5"/>${n ? `<circle class="v" cx="18" cy="18" r="15.5" pathLength="100" stroke-dasharray="${Math.round(n / of * 100)} 100"/>` : ''}</svg>${label}</span>`;
// wide screens: the next step and the section's units stay in view beside the road
function aside(t, now, u) {
  const n = now && nodeOf(now), first = !Object.keys(state.done).length;
  return `<aside class="side"><div class="card upnext">${now ? `<h3>${first ? 'Start here' : 'Up next'}</h3><h2>${esc(n.type === 'talk' || n.type === 'story' ? nodeTitle(u, n) : n.t)}${n.of && n.type !== 'talk' ? ` ${n.of.replace('/', ' of ')}` : ''}</h2><p class="sub">Unit ${u.i + 1}, ${esc(u.en)}</p><a class="btn main wide" href="#${now}">${resumeId() === now ? 'Resume' : first ? 'Start' : 'Continue'}</a>`
    : `<h3>All done</h3><h2>Course complete</h2><p class="sub">Every stop is finished. Your cards keep the words fresh.</p><a class="btn main wide" href="#cards">Review cards</a>`}</div>
    <h3>Section ${t.n} of ${D.outline.length}</h3><ul class="nodes ulist">${t.units.map(v => { const c = count(v), all = c === NODES.length; return `<li${v === u ? ' class="next"' : ''}><button data-u="${v.id}">${ring(c, NODES.length, v.i + 1)}<span><b>${esc(v.en)}</b><small class="num">${all ? 'Complete' : `${c} of ${NODES.length} stops`}</small></span>${all ? `<em class="gilt">${icon('medal')}</em>` : ''}</button></li>`; }).join('')}</ul></aside>`;
}
export function learn() {
  G = wideQ.matches ? { W: 440, A: 112, S: 1.42 } : { W: 320, A: 78, S: 1 };
  const now = nextId(), u = now && D.unit[now.split('.')[0]], st = streak(), pts = xp(); section ||= u ? u.th : D.outline.at(-1).n;
  const t = D.outline.find(x => x.n === section), nx = D.outline[D.outline.indexOf(t) + 1];
  // coming back with a stop newly finished: the road and the marker move on once
  const from = last && last !== now && done(last) && u?.th === section && D.unit[last.split('.')[0]].th === section && !matchMedia('(prefers-reduced-motion:reduce)').matches ? last : null, up = lastXp !== null && pts > lastXp;
  last = now; lastXp = pts;
  main.innerHTML = `<div class="learn"><header class="hud"><button class="badge glass" aria-label="Section ${t.n}, ${esc(t.en)}. Change section"><b class="num">${t.n}</b><span>${esc(t.en)}</span>${icon('down')}</button><span class="sp"></span>
    <span class="chip glass c-fl${st ? '' : ' cold'}" role="img" aria-label="${st} day${st === 1 ? '' : 's'} in a row">${icon('flame')}${st}</span><span class="chip glass c-xp${up ? ' up' : ''}" role="img" aria-label="${pts} experience points">${icon('bolt')}${pts.toLocaleString()}</span></header>
    ${road(t, now, from)}${finish(t, nx)}${aside(t, now, u)}
    ${u ? `<button class="round tohere off" aria-label="Go to your place">${icon('down')}</button>` : ''}</div>`;
  const go = n => { section = n; learn(); scrollTo(0, 0); };
  $('.badge').onclick = () => sections(go, { here: u ? u.th : 0, right: s => { const n = s.units.filter(v => count(v) === NODES.length).length; return n === s.units.length ? `<em class="gilt">${icon('medal')}</em>` : `<em class="n">${n}/${s.units.length}</em>`; } });
  if ($('.nextsec')) $('.nextsec').onclick = () => go(nx.n);
  $('.ulist').onclick = e => { const b = e.target.closest('[data-u]'); if (b) $(`.uh[data-u="${b.dataset.u}"]`).scrollIntoView({ behavior: 'smooth' }); };
  const path = $('.path');
  path.onclick = e => { const b = e.target.closest('[data-id]'); if (b) bubble(b); else if (!e.target.closest('.bub1')) shut(); };
  path.onkeydown = e => { const b = e.key === 'Escape' && $('.bub1:not(.bye)'); if (b) { shut(); $(`.stop[data-id="${b.dataset.for}"]`)?.focus(); } };
  const here = $('.stop.here,.stop.soon'), mid = () => here.getBoundingClientRect().top + scrollY - innerHeight * .5, jump = $('.tohere');
  if (here) scrollTo(0, Math.max(0, mid()));
  if (from && here) {
    // the ring rolls along the stretch of road that was just walked
    const p = $('.rd-n path'), n = p.getTotalLength(), end = p.getPointAtLength(n);
    $('.ymark').animate(Array.from({ length: 25 }, (_, i) => { const q = p.getPointAtLength(n * i / 24); return { translate: `${q.x - end.x}px ${q.y - end.y}px` }; }), { duration: 700, delay: 750, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'backwards' });
    setTimeout(() => { if (here.isConnected) here.className = 'stop here land'; }, 1300);
  }
  if (jump) {
    jump.onclick = () => { if (here) scrollTo({ top: mid(), behavior: 'smooth' }); else go(u.th); };
    const look = () => { if (!jump.isConnected) return removeEventListener('scroll', look); const d = here ? here.getBoundingClientRect().top : 9e3; jump.classList.toggle('off', here ? d > -40 && d < innerHeight - 60 : false); jump.classList.toggle('up', here ? d < 0 : u.th < section); };
    addEventListener('scroll', look, { passive: true }); look();
  }
  loadTheme(t.n).then(th => { if (path.isConnected) scenery(th, !seen[t.n]); seen[t.n] = 1; }).catch(() => {});
}
const shut = () => { const b = $('.bub1:not(.bye)'); if (b) { b.classList.add('bye'); setTimeout(() => b.remove(), 160); } $$('.stop.sel').forEach(x => x.classList.remove('sel')); };
function bubble(el) {
  const id = el.dataset.id, was = $('.bub1:not(.bye)'), again = was?.dataset.for === id; shut(); if (again) return;
  const u = D.unit[id.split('.')[0]], n = nodeOf(id), x = parseFloat(el.style.left), d = state.done[id], b = document.createElement('div'), bx = Math.max(-6, Math.min(G.W - 326, x - 166));
  const of = n.of ? ' ' + n.of.replace('/', ' of ') : '', title = n.type === 'talk' || n.type === 'story' ? esc(nodeTitle(u, n)) : n.type === 'characters' ? `<span lang="zh-CN">${esc([...u.c].join(' '))}</span>` : n.type === 'lesson' || n.type === 'practice' ? esc(u.en) : esc(n.t);
  const kind = n.type === 'review' ? 'Practice' + of : n.of || n.type === 'story' || n.type === 'characters' ? n.t + of : 'Unit ' + (u.i + 1);
  b.className = 'bub1'; b.dataset.for = id; b.style.top = parseFloat(el.style.top) + (el.matches('.twig') ? 40 : 62) + 'px'; b.style.left = bx + 'px'; b.style.setProperty('--x', x - bx + 'px');
  b.innerHTML = `<small>${icon(n.type)}${esc(kind)}</small><b>${title}</b><span class="num">${d ? `Done, best ${d.s ?? 100}%` : el.matches('.here,.soon') ? 'Your next stop' : 'Not started'}</span><a class="btn" href="#${id}">${resumeId() === id ? 'Resume' : d ? 'Practise again' : 'Start'}</a>`;
  $('.bubble-host').replaceChildren(b); el.classList.add('sel');
  const r = b.getBoundingClientRect(), low = r.bottom - (innerHeight - 104); if (low > 0) scrollBy({ top: low, behavior: 'smooth' });
  $('a', b).focus({ preventScroll: true });
}
