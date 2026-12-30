// The Learn tab: one long road through all sixteen units, one stop per step. Every unit's place and height are there from the start; its
// chapters are drawn as they come near, so choosing a unit moves you down (or up) to it and nothing above is ever cut away. Each unit opens with its photograph, hung like a print above the road; nothing else stands beside it.
import { state, repeatCounts, setOption } from './store.js';
import { nodesOf } from './exercises.js';
import { icon } from './icons.js';
import { hasPlace, misty } from './player.js';
import { stashed } from './learn-memory.js';
import { sfx } from './sfx.js';
import { planCard } from './plan-page.js';
import { dueBtn, reviewWays } from './week.js';
import { $, $$, D, main, esc, photo, medal, loadTheme, nodeOf, nodeIds, nodeTitle, done, nextOn, xp, streak } from './core.js';
import { inCamp, ledge, placeAt, drawRoad } from './camp.js';
import { FACE } from './depth.js';
import { leftOf, actOf, partsOf, partNow } from './minutes.js';
import { lineFor } from './flow.js';
import { TRAILS, trailsOf, natural } from './natural.js';
import { PICS } from './place.js';
import { welcome } from './minute.js';
import { learnLine } from './still.js';
import { askOut } from './out.js';
// a story lesson carries the face it opens with (art/open/<photo>-s.webp), a Base Camp stop the place it goes to; every other stop keeps its sign
const thumb = src => `<img class="stpic" src="${src}-s.webp" alt="" width="160" height="160" decoding="async">`;
const faceOf = r => { const at = r.u.places && r.n.ic !== 'play' && r.n.q?.find(q => q.type === 'arrive'), art = at && r.u.places[at.n]?.art; return FACE[r.id] ? thumb('art/open/' + FACE[r.id]) : PICS[art] ? thumb('art/place/' + art) : ''; };

// a short screen is told once, when the app opens: a browser bar that comes and goes never moves the road
const SHORT = innerHeight < 780; if (SHORT) document.documentElement.dataset.short = '';
const STEP = 62, wideQ = matchMedia('(min-width:700px)');
let section = 0, last = null, lastXp = null, G, TH = {}, seen = null;
// The ring round a coin says how much of the stop is done: part way while a place is saved, full once finished,
// gold once it was passed again on a later day. p0 is where a ring that is about to fill starts from.
const share = id => { if (done(id)) return 1; const r = stashed(id); return r ? Math.max(.06, Math.min(.94, r.i / r.q.length)) : 0; };
// One character in the middle of a coin. Every phone has its own Chinese font, so the ink itself is measured and put in the middle.
let inkOf = null;
const glyph = c => {
  inkOf ||= Object.assign(document.createElement('canvas').getContext('2d'), { font: '500 100px ' + getComputedStyle(document.documentElement).getPropertyValue('--zh') });
  const m = inkOf.measureText(c), x = 50 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y = 50 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  return `<svg class="ic gly" viewBox="0 0 100 100"><text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${esc(c)}</text></svg>`;
};
const ring = (p, tip) => p || tip ? `<svg class="rg" viewBox="0 0 100 100" aria-hidden="true"><circle class="tk" cx="50" cy="50" r="46"/><circle class="fl" cx="50" cy="50" r="46" pathLength="1" style="stroke-dashoffset:${(1 - p).toFixed(3)}"/>${tip ? '<circle class="tp" cx="50" cy="50" r="46" pathLength="1"/>' : ''}</svg>` : '';
const reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let want = 0, camp = false, nextNow = '';
const roadNow = () => camp ? D.camp : D;   // the road on the page: level 5, or Base Camp
const HK = t => (t.camp ? 'b' : '') + G.W + '.' + t.n;
export const toUnit = n => { want = n; };   // the course page: open Learn at this unit
export const home = () => { if (camp !== (inCamp() && !!D.camp)) { seen = last = null; } section = want; want = 0; };
wideQ.addEventListener('change', () => { if ($('.learn')) learn(); });

/* ---------- the road ---------- */
const curve = (a, b) => { const mid = Math.abs(a.x - G.W / 2) < 2, m = (a.y + b.y) / 2, h = (b.x - a.x) * .5; return mid ? `M${a.x} ${a.y}C${a.x + h} ${a.y + 12} ${b.x} ${m} ${b.x} ${b.y}` : `M${a.x} ${a.y}C${a.x} ${m} ${b.x - h} ${b.y - 12} ${b.x} ${b.y}`; };
const lane = (cls, d, attr = '') => d ? `<g class="${cls}"><path class="w" d="${d}"${attr}/><path d="${d}"${attr}/></g>` : '';
const count = u => nodeIds(u).filter(done).length;
// on the very first visit the picture fills the room above Begin, so that the road starts below the button and not half behind it
let first = 0;   // how tall that picture is; 0: an ordinary visit
const headOf = u => { const { W } = G; return (first && !u.i ? Math.max(0, first - W / 2) : 0) + Math.min(W / 2, SHORT ? 128 : W) + 178 + (parted(u) ? 44 : 0) + 30 * (Math.ceil(u.en.length * 12.6 / W) - 1); };
// the chapter you are in shows its parts: a bar for each, the name of the one you are on, and how long is left of it
const parted = u => !!nextNow && nextNow === u.id && partNow(u);
const partsLine = u => { const p = parted(u); return p ? `<div class="uparts" role="img" aria-label="Part ${p.i + 1} of ${p.all.length}"><span>${p.all.map((x, i) => `<i style="--v:${(x.done / x.of.length).toFixed(2)};flex:${x.of.length}"${i === p.i ? ' class="cur"' : ''}></i>`).join('')}</span></div><p class="partn"><b>${esc(p.name)}</b> · about ${Math.max(1, Math.round(p.left))} min</p>` : ''; };
// What of a chapter lies open. The chapter you are in shows the part you are in; the parts behind it, and those of a finished chapter, are folded
// to a line that opens again, the parts ahead are doors with a name. A chapter further on lies there whole, as it always did.
const unfolded = new Set(), FOLD = 58, DOOR = 58;
function lay(u) {
  const ns = nodesOf(u), now = parted(u), ps = now ? now.all : count(u) === ns.length ? partsOf(u) : [], stops = [], rows = []; let y = 26;
  const put = (of, k) => { of.forEach((n, i) => stops.push({ n, i: stops.length, j: i, k, y: y + i * STEP + STEP / 2 })); y += of.length * STEP; };
  if (!ps.length) { put(ns, 0); return { stops, rows, h: y + 32 }; }
  y = 12; ps.forEach((p, k) => {
    if (now && k === now.i) { y += 14; put(p.of, k); y += 24; }
    else if (p.done === p.of.length) { const id = u.id + '/' + k, on = unfolded.has(id); rows.push({ p, id, on, y }); y += FOLD; if (on) { y += 18; put(p.of, k); y += 30; } }
    else { rows.push({ p, door: 1, y }); y += DOOR; }
  });
  return { stops, rows, h: y + 24 };
}
const rowOf = r => r.door ? `<p class="pdoor" style="top:${r.y}px"><i aria-hidden="true"></i><span class="yf-hid">Still ahead: </span><b>${esc(r.p.name)}</b></p>` : `<button class="pfold" style="top:${r.y}px" data-fold="${r.id}" aria-expanded="${r.on}">${icon('check')}<b>${esc(r.p.name)}</b>${icon('down')}</button>`;
const tall = t => t.units.reduce((y, u) => y + headOf(u) + lay(u).h, 20);
function road(t, now, from, fx) {
  const { W, A } = G, C = W / 2, stops = [], heads = [], rows = [], cu = now ? D.unit[now.split('.')[0]].i : 1e9; let y = 0;
  t.units.forEach((u, k) => {
    heads.push({ u, y }); y += headOf(u); const L = lay(u);
    const sx = i => [0, 1, 0, -1][i % 4] * (k % 2 ? -1 : 1);
    L.stops.forEach(s => stops.push({ ...s, u, part: s.k, id: u.id + '.' + s.n.n, x: Math.round(C + sx(s.j) * A), y: y + s.y }));
    L.rows.forEach(r => rows.push({ ...r, y: y + r.y })); y += L.h;
  });
  const pairs = stops.slice(1).map((s, i) => [stops[i], s]).filter(p => p[0].u === p[1].u && p[0].part === p[1].part), at = id => stops.find(s => s.id === id), here = at(now), was = from && at(from);
  const isNew = p => was && p[0] === was && p[1] === here, walked = p => done(p[0].id) && (done(p[1].id) || p[1].id === now);
  // the side stop for characters goes where the most room is, within reach of its own stop, and never onto the name of a part
  const spots = stops.flatMap(s => [...(s.u.c && s.n.n === 'l3' ? [{ ...s, tid: s.u.id + '.c' }] : []), ...trailsOf(s.u).filter(t => t.at === s.n.n).map(t => ({ ...s, tid: s.u.id + '.' + t.n, tr: t }))]), put = [];
  const twigs = spots.map(s => { let best = null; for (let a = 0; a < 24; a++) { const x = s.x + 82 * Math.cos(a * Math.PI / 12), y = s.y + 82 * Math.sin(a * Math.PI / 12); if (x < 24 || x > W - 24) continue; const free = Math.min(...rows.map(r => Math.max(Math.abs(r.y + 22 - y), Math.abs(x - C) - 104) + 16), ...heads.map(h => h.y > s.y ? Math.abs(h.y - y) + 30 : 999), ...put.map(o => Math.hypot(o.tx - x, o.ty - y) + 14), ...stops.filter(o => o.id !== s.id && Math.abs(o.i - s.i) < 5).map(o => Math.hypot(o.x - x, o.y - y))); if (!best || free > best.free) best = { free, tx: Math.round(x), ty: Math.round(y) }; } put.push(best); return { ...s, ...best }; });
  // fx: the stop whose ring is about to fill. It keeps its old look until the ring closes.
  const cls = id => { const d = state.done[id]; return fx?.id === id ? (fx.gold ? ' done strong' : '') + ' fresh' : d ? ' done' + (d.g ? ' strong' : '') : ''; }, rg = id => fx?.id === id ? ring(fx.gold ? 1 : fx.p0, true) : ring(share(id));
  return `<svg class="road" viewBox="0 0 ${W} ${y + 20}" aria-hidden="true">${lane('rd-a', pairs.map(p => curve(...p)).join('') + twigs.map(s => `M${s.x} ${s.y}L${s.tx} ${s.ty}`).join(''))}${lane('rd-g', pairs.filter(p => walked(p) && !isNew(p)).map(p => curve(...p)).join(''))}${lane('rd-g rd-n', pairs.filter(isNew).map(p => curve(...p)).join(''), ' pathLength="1"')}</svg>
    ${heads.map(h => { const n = count(h.u), all = n === nodesOf(h.u).length; return `<div class="uh${h.u.i > cu ? ' far' : ''}" style="top:${h.y}px" data-u="${h.u.id}">${h.u.camp ? placeAt(h.u) : photo(h.u.pic, '', 'two')}<h2><small class="num${all ? ' gilt' : ''}">${all ? icon('medal') : ''}Chapter ${h.u.i + 1}${all ? ' · Complete' : ` · ${h.u.n} new words`}</small>${esc(h.u.en)}<span lang="zh-CN">${esc(h.u.zh)}</span></h2>${partsLine(h.u)}</div>`; }).join('')}
    ${rows.map(rowOf).join('')}
    ${here ? `<i class="ymark" style="top:${here.y}px;left:${here.x}px"></i>` : ''}
    ${stops.map(r => `<button class="stop${cls(r.id)}${r.id === now ? was ? ' soon' : ' here' : ''}" style="top:${r.y}px;left:${r.x}px" data-id="${r.id}" aria-label="${esc(nodeTitle(r.u, r.n))}${done(r.id) ? ', done' : r.id === now ? ', your next stop' : ''}"><i class="sw"></i><span class="sc">${faceOf(r) || icon(r.n.ic || r.n.type)}</span>${rg(r.id)}</button>`).join('')}
    ${twigs.map(r => `<button class="stop twig${r.tr ? ' trail' : ''}${cls(r.tid)}" style="top:${r.ty}px;left:${r.tx}px" data-id="${r.tid}" aria-label="${r.tr ? 'Side Trail: ' + esc(r.tr.job) : 'Chinese characters: ' + esc(r.u.c)}${done(r.tid) ? ', done' : ''}"><i class="sw"></i><span class="sc" lang="zh-CN">${r.tr ? icon('dialogue') : glyph(r.u.c[0])}</span>${rg(r.tid)}</button>`).join('')}
    <div class="bubble-host"></div>`;
}
// under a finished unit: its six medals (16 units, six chapters in each; in the code a unit is a theme, a chapter a unit)
function finish(t, nx) {
  const all = t.units.every(u => count(u) === nodesOf(u).length);
  if (!all) return '';
  return `<div class="fin won">${row(t)}<h2>${nx ? `Unit ${t.n} complete` : t.camp ? 'Chapters complete' : 'Course complete'}</h2>${nx ? '' : '<a class="btn main" href="#cards">Review</a>'}</div>`;
}
const row = t => `<div class="won6">${t.units.map(u => medal(u)).join('')}</div>`;
// wide screens: the next step and the section's units stay in view beside the road
function aside(t, now, u) {
  const n = now && nodeOf(now), first = !Object.keys(state.done).length;
  return `<aside class="side">${planCard()}<div class="card upnext">${now ? `${photo(u.pic, '', 'two')}<h3>${first ? 'Start here' : 'Up next'}</h3><h2>${esc(nodeTitle(u, n))}</h2><p class="sub">Chapter ${u.i + 1}, ${esc(u.en)}</p><div class="nxl-l"></div>${goBtn(u, n, 'wide')}`
    : `<h3>All done</h3><h2>Course complete</h2><p class="sub">Every stop is finished. Your cards keep the words fresh.</p><a class="btn main wide" href="#cards">Review cards</a>`}</div>
    <div class="uside">${units(t, u)}</div></aside>`;
}
// the one main button of the page: what you do in the next stop, and how long it takes you
const goBtn = (u, n, cls) => { const id = u.id + '.' + n.n; return `<a class="btn main ${cls}" href="#${id}">${hasPlace(id) ? 'Carry on' : esc(actOf(u, n))}<em class="yf-min num">${leftOf(u, n)} min</em></a>`; };
// above it the line the next stop is there for, one word still in the mist. The texts of an HSK 5 chapter arrive a moment later; the room is kept
const nextLine = (u, n) => { const put = unit => { const l = lineFor(u, n, { unit, byKey: D.byKey }); $$('.nxl-l').forEach(x => { x.innerHTML = misty(l); }); $('.nxl')?.classList.toggle('nxl-0', !l && (!!unit || u.camp)); }; put(null); if (!u.camp) loadTheme(u.th).then(t => { if ($('.nxl')?.dataset.id === u.id + '.' + n.n) put(t.units.find(x => x.id === u.id)); }).catch(() => {}); };
const units = (t, u) => `<h3>Unit ${t.n} · ${esc(t.en)}</h3><ul class="nodes ulist">${t.units.map(v => { const c = count(v), all = c === nodesOf(v).length; return `<li${v === u ? ' class="next"' : ''}><button data-u="${v.id}">${medal(v, 's')}<span><b>${esc(v.en)}</b><small class="num">Chapter ${v.i + 1}${all ? ' · complete' : c ? ' · started' : ''}</small></span></button></li>`; }).join('')}</ul>`;
export function learn() {
  { const W = wideQ.matches ? 440 : Math.min(330, innerWidth - 36); G = { W, A: Math.min(136, Math.round(W / 2 - 50)) }; }   // three across: left, middle, right, middle
  camp = inCamp() && !!D.camp; const R = roadNow(), now = nextOn(R.units), u = now && D.unit[now.split('.')[0]], _ = nextNow = u?.id || '', st = streak(), pts = xp(); section ||= u ? u.th : R.outline.at(-1).n;
  // t: the unit on screen. mine: the unit of the next stop. Usually the same
  const t = R.outline.find(x => x.n === section), mine = u ? R.outline.find(x => x.n === u.th) : t;
  // coming back with a stop newly finished: the road and the marker move on once
  const from = last && last !== now && done(last) && u?.th === section && D.unit[last.split('.')[0]].th === section && !reduce() ? last : null, up = lastXp !== null && pts > lastXp;
  last = now; lastXp = pts;
  // what changed since the path was last drawn: a stop just finished, or just passed again on a later day
  const cur = {}; for (const v of new Set([...t.units, ...mine.units])) for (const id of nodeIds(v)) cur[id] = { p: share(id), g: state.done[id]?.g ? 1 : 0 };
  const ids = seen && !reduce() ? Object.keys(cur).filter(id => seen[id]) : [], fid = ids.find(id => cur[id].p === 1 && seen[id].p < 1) || ids.find(id => cur[id].g && !seen[id].g);
  const fx = fid ? { id: fid, gold: seen[fid].p === 1, p0: seen[fid].p === 1 ? 0 : seen[fid].p } : null; seen = { ...seen, ...cur };
  // before the first lesson is done the page is one picture and one button: what counts, switches and greets comes with the first success
  const newcomer = !Object.keys(state.done).length && !!u; first = newcomer && !wideQ.matches ? innerHeight > 640 ? Math.max(112, Math.min(380, innerHeight - 555)) : 92 : 0;
  main.innerHTML = `<div class="learn${newcomer ? ' lnew' : ''}${first ? ' lph' : ''}"${first ? ` style="--ph:${first}px"` : ''}><div class="yh" aria-hidden="true"><i class="ymk"></i><b>Yunhai</b></div><header class="hud"><button class="hm" tabindex="-1" aria-label="Yunhai. Back to the top"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="5.75" stroke-linecap="round" stroke-linejoin="round" d="M22.5 12H41.5M6 26H58M31 26L16.9 46.9Q13.5 52 18.5 52H47.3A8.2 8.2 0 1 0 43.77 36.4A12.5 12.5 0 0 0 41.1 26"/></svg></button><button class="badge glass" aria-label="Unit ${t.n}, ${esc(t.en)}. Open the course"><span class="num"><i>${esc(t.en)}</i><b>Unit ${t.n}</b></span>${icon('right')}</button><span class="sp"></span>
    ${st ? `<a href="#streak" class="chip glass c-fl" aria-label="Streak: ${st} day${st === 1 ? '' : 's'} in a row">${icon('flame')}${st}</a>` : ''}</header>
    <div class="roads">${R.outline.map((o, i) => `<section class="usec" data-n="${o.n}"><div class="utitle"><small class="num">${camp ? 'Base Camp · ' : ''}Unit ${o.n} of ${o.of || R.outline.length}</small><h1>${esc(o.en)}</h1><p lang="zh-CN">${esc(o.zh)}</p>${!newcomer && o.units.some(x => TRAILS[x.id]) ? `<button class="natsw" role="switch" aria-checked="${natural()}">${icon('dialogue')}<span>Natural Speech</span><i class="switch"></i></button>` : ''}</div>${o === mine ? `<div class="planp">${planCard(false)}</div>` : ''}<div class="path" style="width:${G.W}px;height:${tall(o)}px${fx && (o === t || o === mine) ? ';--rdd:1.5s' : ''}">${o === t || o === mine ? road(o, now, from, fx) : ''}</div>${finish(o, R.outline[i + 1])}</section>`).join('')}${camp ? ledge() : ''}</div>${aside(t, now, u)}
    ${u ? `<div class="nxl" data-id="${now}"><div class="nxl-l"></div></div>${goBtn(u, nodeOf(now), 'tohere')}${newcomer ? '<a class="lknow" href="#navigator">I know some Chinese</a>' : dueBtn()}` : ''}</div>`; learnLine(now); welcome().then(askOut);
  if (u) nextLine(u, nodeOf(now));
  const roads = $('.roads'), sec = n => $(`.usec[data-n="${n}"]`, roads), topOf = el => el.getBoundingClientRect().top + scrollY;
  // a unit's chapters are drawn when it comes near and put away when it is far; the unit you are in always stays
  if (camp) drawRoad($('.roads'));
  const fill = n => { const p = $('.path', sec(n)); if (p.firstChild) return; p.innerHTML = road(R.outline.find(x => x.n === n), now, null, null); if (camp) drawRoad(p); loadTheme(n).then(th => { TH[n] = th; }).catch(() => {}); };
  const near = new IntersectionObserver(es => es.forEach(e => { const n = +e.target.dataset.n; if (!e.target.isConnected) return near.disconnect(); if (e.isIntersecting) fill(n); else if (n !== t.n && n !== mine.n && !$('.bub1', e.target)) $('.path', e.target).replaceChildren(); }), { rootMargin: '1600px 0px' });
  const seenAt = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target.isConnected) nowIn(+e.target.dataset.n); }), { rootMargin: '-30% 0px -69% 0px' });
  $$('.usec', roads).forEach(s => { near.observe(s); seenAt.observe(s); });
  // the pill and the side list name the unit on screen
  function nowIn(n) { if (n === section) return; section = n; const o = R.outline.find(x => x.n === n); NAME(o); $('.uside').innerHTML = units(o, u); }
  // go to a unit, or to one of its chapters: a long way is cut short, then the page glides in, so the direction is always felt
  const glideTo = (n, el) => { fill(n); const y = Math.max(0, topOf(el()) - 92), d = y - scrollY, far = innerHeight * 1.5; if (reduce()) return scrollTo(0, y); if (Math.abs(d) > far) scrollTo(0, y - Math.sign(d) * far); requestAnimationFrame(() => scrollTo({ top: Math.max(0, topOf(el()) - 92), behavior: 'smooth' })); };
  $('.badge').onclick = () => { location.hash = 'courses.summit'; }; if ($('.dayslip')) $('.dayslip').onclick = reviewWays;
  const NAME = o => { const b = $('.badge'); $('i', b).textContent = o.en; $('b', b).textContent = 'Unit ' + o.n; b.setAttribute('aria-label', `Unit ${o.n}, ${o.en}. Open the course`); fit(); };
  // the pill never cuts a name short: it carries the unit's name where the whole name fits beside the mark, and "Unit N" where it does
  // not. The place of the mark is always kept free, so the answer is the same at the top of the page and further down.
  const wide = new Map();   // measured once for each name and width: measuring lays the page out
  const fit = () => { const b = $('.badge'); if (!b) return removeEventListener('resize', fit); const k = b.textContent + b.parentNode.childElementCount + innerWidth + document.fonts?.status; if (!wide.has(k)) { b.classList.remove('short'); const sp = $('span', b); wide.set(k, sp.scrollWidth > sp.clientWidth + 1); } b.classList.toggle('short', wide.get(k)); };
  fit(); addEventListener('resize', fit); document.fonts?.ready.then(fit);
  // One mark: large beside the name of the app at the top, and it shrinks into the row of pills as the page moves. Every part follows the
  // finger (css/path.css, "the head of Learn"); here only the distances are measured, and older browsers are told how far along it is.
  const hm = $('.hm'), hud = $('.hud'), yh = $('.yh'), root = $('.learn');
  // (while the page glides in, the head is its own frame of reference: the mark is measured from the page either way)
  const gauge = () => { if (!hm.isConnected) return removeEventListener('resize', gauge); const ym = $('.ymk', yh), inside = ym.offsetParent === yh, x = ym.offsetLeft + (inside ? yh.offsetLeft : 0) + ym.offsetWidth / 2, y = ym.offsetTop + (inside ? yh.offsetTop : 0) + ym.offsetHeight / 2, H = yh.offsetHeight ? hud.offsetTop - yh.offsetTop : 0,
      v = [H, x - hm.offsetLeft - hm.offsetWidth / 2 - hud.offsetLeft, y - hud.offsetTop - hm.offsetTop - hm.offsetHeight / 2];   // everything is read first and written once
    ['--H', '--hx', '--hy'].forEach((n, i) => { if (root.style.getPropertyValue(n) !== v[i] + 'px') root.style.setProperty(n, v[i] + 'px'); }); };
  gauge(); addEventListener('resize', gauge); document.fonts?.ready.then(gauge);
  const linked = CSS.supports('animation-timeline: scroll()'), H = () => parseFloat(root.style.getPropertyValue('--H')) || 0;
  const sink = () => { if (!hm.isConnected) return removeEventListener('scroll', sink); const p = H() ? Math.min(1, scrollY / H()) : 1; if (!linked) root.style.setProperty('--p', p); hm.tabIndex = p === 1 ? 0 : -1; };
  // Where the browser moves the head by the scroll itself, nothing here runs while the page scrolls: the mark only needs to know when the
  // large name has left the screen, and an observer tells it. Older browsers get the position once a frame.
  if (linked && self.IntersectionObserver) { const io = new IntersectionObserver(es => { if (!hm.isConnected) return io.disconnect(); hm.tabIndex = es.at(-1).isIntersecting ? -1 : 0; }); io.observe(yh); hm.tabIndex = -1; }
  else { let due = 0; addEventListener('scroll', () => { if (!hm.isConnected || due) return; due = requestAnimationFrame(() => { due = 0; sink(); }); }, { passive: true }); requestAnimationFrame(sink); }
  hm.onclick = () => scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' });
  // the pills beside it never give way: when a number grows, the name is measured again
  if (self.ResizeObserver) { const ro = new ResizeObserver(fit); $$('.hud .chip').forEach(c => ro.observe(c)); ro.observe($('.hud')); }
  $('.uside').onclick = e => { const b = e.target.closest('[data-u]'); if (b) glideTo(D.unit[b.dataset.u].th, () => $(`.uh[data-u="${b.dataset.u}"]`)); };
  const path = roads;
  // a stop goes down the moment it is touched, not when the browser decides it was a tap
  path.onpointerdown = e => { const b = e.target.closest('.stop'); if (!b || e.button) return; b.classList.add('dn'); const up = () => { b.classList.remove('dn'); ['pointerup', 'pointercancel'].forEach(x => removeEventListener(x, up)); }; ['pointerup', 'pointercancel'].forEach(x => addEventListener(x, up)); };
  path.onclick = e => { const sw = e.target.closest('.natsw'); if (sw) return turnOn(sw); const fo = e.target.closest('.pfold'); if (fo) return fold(fo); const b = e.target.closest('[data-id]'); if (b?.matches('.here') && !state.done[b.dataset.id]) location.hash = b.dataset.id; else if (b) bubble(b); else if (!e.target.closest('.bub1')) shut(); };
  path.onkeydown = e => { const b = e.key === 'Escape' && $('.bub1:not(.bye)'); if (b) { shut(); $(`.stop[data-id="${b.dataset.for}"]`)?.focus(); } };
  const here = $('.stop.here,.stop.soon'), mid = () => here.getBoundingClientRect().top + scrollY - (innerWidth < 1200 ? (innerHeight - 270) * .5 : innerHeight * .5);
  // Open at the very top while the next stop is on the first screen, so the unit's title is read first. Further down, centre the stop,
  // then make sure no title is left half under the pills: it sits clear below them.
  if (t !== mine) scrollTo(0, Math.max(0, t.n === 1 ? 0 : topOf($('.utitle', sec(t.n))) - 92));   // back to the unit you were looking at
  else if (here) {
    // a unit not yet begun also opens at the top: its name and the name of the app are read before the first stop
    const base = t.n === 1 ? 0 : topOf($('.utitle', sec(t.n))) - 92, first = here === $('.pfold,.stop', here.closest('.path')) || here.getBoundingClientRect().bottom + scrollY - base < innerHeight - (innerWidth < 1200 ? 264 : 116);
    scrollTo(0, first ? base : Math.max(0, mid()));
  for (let i = 0; !first && i < 4 && scrollY; i++) { const cut = $$('.utitle>*,.uh h2').find(el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < 96; }); if (!cut) break; scrollBy(0, cut.getBoundingClientRect().top - 104); }
    if (scrollY < 64) scrollTo(0, 0);   // never half of the name of the app
  }
  // A stop was just finished: its coin is brought into view, the ring sweeps round from the top (or on from where it stood) and closes,
  // the coin gives one press and takes its done look; only then does the road fill and the dish move on.
  const fel = fx && $(`.stop[data-id="${fx.id}"]`), wait = fel ? 1500 : 0;
  if (fel) {
    const y = fel.getBoundingClientRect().top + scrollY - innerHeight * .42, T = 900, D0 = 280, ease = 'cubic-bezier(.2,.7,.2,1)', fl = $('.fl', fel), tp = $('.tp', fel);
    scrollTo(0, Math.max(0, y));
    fl.animate({ strokeDashoffset: [1 - fx.p0, 0] }, { duration: T, delay: D0, easing: ease, fill: 'both' });
    tp.animate({ strokeDashoffset: [-fx.p0, -1] }, { duration: T, delay: D0, easing: ease, fill: 'both' }); // a dot riding the leading end
    tp.animate({ opacity: [0, 1, 1, 0], offset: [0, .08, .8, 1] }, { duration: T, delay: D0, fill: 'both' });
    setTimeout(() => { if (fel.isConnected) sfx('ring'); }, D0);
    setTimeout(() => { if (!fel.isConnected) return; fel.classList.remove('fresh'); fel.classList.add('done', 'pop'); }, D0 + T - 120);
    if (here && here !== fel) setTimeout(() => { if (here.isConnected) scrollTo({ top: Math.max(0, mid()), behavior: 'smooth' }); }, wait - 150);
  }
  if (from && here) {
    // the dish rolls along the stretch of road that was just walked (between chapters there is no stretch: it is simply there)
    const p = $('.rd-n path'), n = p?.getTotalLength(), end = p?.getPointAtLength(n);
    if (p) $('.ymark').animate(Array.from({ length: 25 }, (_, i) => { const q = p.getPointAtLength(n * i / 24); return { translate: `${q.x - end.x}px ${q.y - end.y}px` }; }), { duration: 700, delay: 750 + wait, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'backwards' });
    setTimeout(() => { if (here.isConnected) here.className = 'stop here land'; }, 1300 + wait);
  }
  // one button at a time: once a stop is pressed its own button takes over, and the pill comes back when that is put away (css/path.css)
  // the section's photographs arrive on their own and develop over the small ones already hanging
  loadTheme(t.n).then(th => { TH[t.n] = th; }).catch(() => {});
}
// Natural Speech on or off: the side stops of the road come and go, nothing else moves
function turnOn(b) {
  const on = !natural(), y = scrollY; setOption('nat', on); b.setAttribute('aria-checked', on);
  setTimeout(() => { if (!b.isConnected) return; learn(); scrollTo(0, y); if (on && !reduce()) $$('.trail').forEach((x, i) => x.animate([{ scale: 0 }, { scale: 1.12, offset: .7 }, { scale: 1 }], { duration: 420, delay: 60 * i, easing: 'ease-out', fill: 'backwards' })); $('.natsw')?.focus({ preventScroll: true }); }, reduce() ? 0 : 260);
}
// a finished part opens, or closes again, where it stands
function fold(b) { const id = b.dataset.fold, at = b.getBoundingClientRect().top; unfolded.has(id) ? unfolded.delete(id) : unfolded.add(id); learn(); const n = $(`.pfold[data-fold="${id}"]`); if (n) { scrollBy(0, n.getBoundingClientRect().top - at); n.focus({ preventScroll: true }); } }
const shut = () => { const b = $('.bub1:not(.bye)'); if (b) { b.classList.add('bye'); setTimeout(() => b.remove(), 160); } $$('.stop.sel').forEach(x => x.classList.remove('sel')); };
function bubble(el) {
  const id = el.dataset.id, was = $('.bub1:not(.bye)'), again = was?.dataset.for === id; shut(); if (again) return;
  const u = D.unit[id.split('.')[0]], n = nodeOf(id), x = parseFloat(el.style.left), d = state.done[id], b = document.createElement('div'), wide = Math.min(332, innerWidth - 24), lo = Math.min(-6, (G.W - wide) / 2), bx = Math.max(lo, Math.min(G.W - wide - lo, x - wide / 2));
  // every stop has a name of its own: a lesson and its practice are named by the words they teach
  const ws = n.type === 'lesson' && TH[u.th]?.units.find(v => v.id === u.id)?.lessons[+n.n[1] - 1]?.words;
  const name = u.names?.[n.n] || u.camp || n.type === 'trail', title = name ? esc(nodeTitle(u, n)) : n.type === 'grammar' ? `<span lang="zh-CN">${esc(nodeTitle(u, n))}</span><em class="gen">${esc(u.g.find(g => g.n === n.n)?.en || '')}</em>` : n.type === 'talk' || n.type === 'story' ? esc(nodeTitle(u, n)) : n.type === 'characters' ? `<span lang="zh-CN">${esc([...u.c].join(' '))}</span>` : ws ? `<span class="ws" lang="zh-CN">${ws.map(k => esc(D.byKey[k]?.w || k)).join(' ')}</span>` : esc(n.job);
  // the name of the stop, by what happens in it; what it is for, or that it is done; and one button
  b.className = 'bub1'; b.dataset.for = id; b.style.top = parseFloat(el.style.top) + (el.matches('.twig') ? 40 : 62) + 'px'; b.style.left = bx + 'px'; b.style.setProperty('--x', x - bx + 'px');
  b.innerHTML = `<small>${icon(n.ic || n.type)}${name ? '' : esc(n.t)}<em class="num">${leftOf(u, n)} min</em></small><b>${title}</b><span class="num">${d ? d.g ? 'Strong' : 'Done' : title === esc(n.job) ? el.matches('.here,.soon') ? 'Your next stop' : 'Not started' : esc(n.job)}</span><a class="btn main" href="#${id}">${hasPlace(id) ? 'Carry on' : d ? `Again${d.g ? '' : '<em class="num">1 of 2</em>'}` : esc(actOf(u, n))}</a>`;
  $('.bubble-host', el.closest('.path')).replaceChildren(b); el.classList.add('sel');
  // (its full size, not the size it has while it grows in)
  // the whole bubble, button included, always ends clear of the tab bar (the bar is hidden on wide screens' side layout only if absent)
  const foot = b.offsetParent.getBoundingClientRect().top + b.offsetTop + b.offsetHeight, bar = $('#tabs')?.getBoundingClientRect(), floor = (bar && bar.height ? bar.top : innerHeight) - 14, low = foot - floor; if (low > 0) scrollBy({ top: low, behavior: reduce() ? 'auto' : 'smooth' });
  $('a', b).focus({ preventScroll: true });
}
addEventListener('yh:minute', () => { if ($('.learn')) learn(); });   // a minute was done (js/minute.js): the day, the words due and the line are new
