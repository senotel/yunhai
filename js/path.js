// The Learn tab: one long road through all sixteen units, one stop per step. Every unit's place and height are there from the start; its
// chapters are drawn as they come near, so choosing a unit moves you down (or up) to it and nothing above is ever cut away. Each unit opens with its photograph, hung like a print above the road; nothing else stands beside it.
import { state, repeatCounts } from './store.js';
import { NODES } from './exercises.js';
import { icon } from './icons.js';
import { hasPlace } from './player.js';
import { stashed } from './learn-memory.js';
import { sfx } from './sfx.js';
import { planCard } from './plan-page.js';
import { slideList } from './pickers.js';
import { $, $$, D, main, esc, photo, thumb, medal, loadTheme, nodeOf, nodeIds, nodeTitle, done, nextId, xp, streak } from './core.js';

const STEP = 112, wideQ = matchMedia('(min-width:700px)');
let section = 0, last = null, lastXp = null, G, TH = {}, seen = null;
// The ring round a coin says how much of the stop is done: part way while a place is saved, full once finished,
// gold once it was passed again on a later day. p0 is where a ring that is about to fill starts from.
const share = id => { if (done(id)) return 1; const r = stashed(id); return r ? Math.max(.06, Math.min(.94, r.i / r.q.length)) : 0; };
const ring = (p, tip) => p || tip ? `<svg class="rg" viewBox="0 0 100 100" aria-hidden="true"><circle class="tk" cx="50" cy="50" r="46"/><circle class="fl" cx="50" cy="50" r="46" pathLength="1" style="stroke-dashoffset:${(1 - p).toFixed(3)}"/>${tip ? '<circle class="tp" cx="50" cy="50" r="46" pathLength="1"/>' : ''}</svg>` : '';
const reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const home = () => { section = 0; };
wideQ.addEventListener('change', () => { if ($('.learn')) learn(); });

/* ---------- the road ---------- */
const heights = {};
const curve = (a, b) => { const m = (a.y + b.y) / 2; return `M${a.x} ${a.y}C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`; };
const lane = (cls, d, attr = '') => d ? `<g class="${cls}"><path class="w" d="${d}"${attr}/><path d="${d}"${attr}/></g>` : '';
const count = u => nodeIds(u).filter(done).length;
const headOf = u => { const { W } = G; return W / 2 + 178 + 30 * (Math.ceil(u.en.length * 12.6 / W) - 1) + 22 * Math.ceil(u.goal.length * 7.4 / (W - 8)); };
const tall = t => heights[G.W + '.' + t.n] ||= t.units.reduce((y, u) => y + headOf(u) + NODES.length * STEP, 20);
function road(t, now, from, fx) {
  const { W, A } = G, C = W / 2, stops = [], heads = [], cu = now ? D.unit[now.split('.')[0]].i : 1e9; let y = 0;
  t.units.forEach((u, k) => {
    heads.push({ u, y }); y += headOf(u);
    const sx = i => Math.sin(i * Math.PI / 2.5 + (k % 2 ? Math.PI : 0));
    NODES.forEach((n, i) => { stops.push({ u, n, i, id: u.id + '.' + n.n, x: Math.round(C + sx(i) * A), y: y + STEP / 2 }); y += STEP; });
  });
  const pairs = stops.slice(1).map((s, i) => [stops[i], s]).filter(p => p[0].u === p[1].u), at = id => stops.find(s => s.id === id), here = at(now), was = from && at(from);
  const isNew = p => was && p[0] === was && p[1] === here, walked = p => done(p[0].id) && (done(p[1].id) || p[1].id === now);
  const side = s => s.x > C ? -1 : 1, twigs = stops.filter(s => s.u.c && s.n.n === 'l3');
  // fx: the stop whose ring is about to fill. It keeps its old look until the ring closes.
  const cls = id => { const d = state.done[id]; return fx?.id === id ? (fx.gold ? ' done strong' : '') + ' fresh' : d ? ' done' + (d.g ? ' strong' : '') : ''; }, rg = id => fx?.id === id ? ring(fx.gold ? 1 : fx.p0, true) : ring(share(id));
  return `<svg class="road" viewBox="0 0 ${W} ${y + 20}" aria-hidden="true">${lane('rd-a', pairs.map(p => curve(...p)).join('') + twigs.map(s => `M${s.x} ${s.y}h${side(s) * 78}`).join(''))}${lane('rd-g', pairs.filter(p => walked(p) && !isNew(p)).map(p => curve(...p)).join(''))}${lane('rd-g rd-n', pairs.filter(isNew).map(p => curve(...p)).join(''), ' pathLength="1"')}</svg>
    ${heads.map(h => { const n = count(h.u), all = n === NODES.length; return `<div class="uh${h.u.i > cu ? ' far' : ''}" style="top:${h.y}px" data-u="${h.u.id}">${photo(h.u.pic, '', 'two')}<h2><small class="num${all ? ' gilt' : ''}">${all ? icon('medal') : ''}Chapter ${h.u.i + 1}${all ? ' · Complete' : ` · ${h.u.n} new words`}</small>${esc(h.u.en)}<span lang="zh-CN">${esc(h.u.zh)}</span></h2><p class="goal">${esc(h.u.goal)}</p></div>`; }).join('')}
    ${here ? `<i class="ymark" style="top:${here.y}px;left:${here.x}px"></i>` : ''}
    ${stops.map(r => `<button class="stop${cls(r.id)}${r.id === now ? was ? ' soon' : ' here' : ''}" style="top:${r.y}px;left:${r.x}px" data-id="${r.id}" aria-label="${esc(nodeTitle(r.u, r.n))}${done(r.id) ? ', done' : r.id === now ? ', your next stop' : ''}"><i class="sw"></i><span class="sc">${icon(r.n.ic || r.n.type)}</span>${rg(r.id)}</button>`).join('')}
    ${twigs.map(r => `<button class="stop twig${cls(r.u.id + '.c')}" style="top:${r.y}px;left:${r.x + side(r) * 78}px" data-id="${r.u.id}.c" aria-label="Chinese characters: ${esc(r.u.c)}${done(r.u.id + '.c') ? ', done' : ''}"><i class="sw"></i><span class="sc" lang="zh-CN">${esc(r.u.c[0])}</span>${rg(r.u.id + '.c')}</button>`).join('')}
    <div class="bubble-host"></div>`;
}
// under a finished unit: its six medals (16 units, six chapters in each; in the code a unit is a theme, a chapter a unit)
function finish(t, nx) {
  const all = t.units.every(u => count(u) === NODES.length);
  if (!all) return '';
  return `<div class="fin won">${row(t)}<h2>${nx ? `Unit ${t.n} complete` : 'Course complete'}</h2>${nx ? '' : '<a class="btn main" href="#cards">Review</a>'}</div>`;
}
const row = t => `<div class="won6">${t.units.map(u => medal(u)).join('')}</div>`;
// wide screens: the next step and the section's units stay in view beside the road
function aside(t, now, u) {
  const n = now && nodeOf(now), first = !Object.keys(state.done).length;
  return `<aside class="side">${planCard()}<div class="card upnext">${now ? `${photo(u.pic, '', 'two')}<h3>${first ? 'Start here' : 'Up next'}</h3><h2>${esc(n.type === 'talk' || n.type === 'story' ? nodeTitle(u, n) : n.t)}</h2><p class="sub">Chapter ${u.i + 1}, ${esc(u.en)}</p><a class="btn main wide" href="#${now}">${hasPlace(now) ? 'Carry on' : first ? 'Start' : 'Continue'}</a>`
    : `<h3>All done</h3><h2>Course complete</h2><p class="sub">Every stop is finished. Your cards keep the words fresh.</p><a class="btn main wide" href="#cards">Review cards</a>`}</div>
    <div class="uside">${units(t, u)}</div></aside>`;
}
const units = (t, u) => `<h3>Unit ${t.n} · ${esc(t.en)}</h3><ul class="nodes ulist">${t.units.map(v => { const c = count(v), all = c === NODES.length; return `<li${v === u ? ' class="next"' : ''}><button data-u="${v.id}">${medal(v, 's')}<span><b>${esc(v.en)}</b><small class="num">Chapter ${v.i + 1}${all ? ' · complete' : c ? ' · started' : ''}</small></span></button></li>`; }).join('')}</ul>`;
export function learn() {
  G = wideQ.matches ? { W: 440, A: 112 } : { W: 320, A: 78 };
  const now = nextId(), u = now && D.unit[now.split('.')[0]], st = streak(), pts = xp(); section ||= u ? u.th : D.outline.at(-1).n;
  // t: the unit on screen. mine: the unit of the next stop. Usually the same
  const t = D.outline.find(x => x.n === section), mine = u ? D.outline.find(x => x.n === u.th) : t;
  // coming back with a stop newly finished: the road and the marker move on once
  const from = last && last !== now && done(last) && u?.th === section && D.unit[last.split('.')[0]].th === section && !reduce() ? last : null, up = lastXp !== null && pts > lastXp;
  last = now; lastXp = pts;
  // what changed since the path was last drawn: a stop just finished, or just passed again on a later day
  const cur = {}; for (const v of new Set([...t.units, ...mine.units])) for (const id of nodeIds(v)) cur[id] = { p: share(id), g: state.done[id]?.g ? 1 : 0 };
  const ids = seen && !reduce() ? Object.keys(cur).filter(id => seen[id]) : [], fid = ids.find(id => cur[id].p === 1 && seen[id].p < 1) || ids.find(id => cur[id].g && !seen[id].g);
  const fx = fid ? { id: fid, gold: seen[fid].p === 1, p0: seen[fid].p === 1 ? 0 : seen[fid].p } : null; seen = { ...seen, ...cur };
  main.innerHTML = `<div class="learn"><div class="yh" aria-hidden="true"><i class="ymk"></i><b>Yunhai</b></div><header class="hud"><button class="hm" tabindex="-1" aria-label="Yunhai. Back to the top"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="5.75" stroke-linecap="round" stroke-linejoin="round" d="M22.5 12H41.5M6 26H58M31 26L16.9 46.9Q13.5 52 18.5 52H47.3A8.2 8.2 0 1 0 43.77 36.4A12.5 12.5 0 0 0 41.1 26"/></svg></button><button class="badge glass" aria-haspopup="dialog" aria-expanded="false" aria-label="Unit ${t.n}, ${esc(t.en)}. Open the course"><span class="num"><i>${esc(t.en)}</i><b>Unit ${t.n}</b></span>${icon('down')}</button><span class="sp"></span>
    <a href="#streak" class="chip glass c-fl${st ? '' : ' cold'}" aria-label="Streak: ${st} day${st === 1 ? '' : 's'} in a row">${icon('flame')}${st}</a><a href="#xp" class="chip glass c-xp${up ? ' up' : ''}" aria-label="${pts} experience points">${icon('bolt')}${pts.toLocaleString()}</a></header>
    <div class="roads">${D.outline.map((o, i) => `<section class="usec" data-n="${o.n}"><div class="utitle"><small class="num">Unit ${o.n} of ${D.outline.length}</small><h1>${esc(o.en)}</h1><p lang="zh-CN">${esc(o.zh)}</p></div>${o === mine ? `<div class="planp">${planCard()}</div>` : ''}<div class="path" style="width:${G.W}px;height:${tall(o)}px${fx && (o === t || o === mine) ? ';--rdd:1.5s' : ''}">${o === t || o === mine ? road(o, now, from, fx) : ''}</div>${finish(o, D.outline[i + 1])}</section>`).join('')}</div>${aside(t, now, u)}
    ${u ? `<button class="round tohere off" aria-label="Go to your place">${icon('down')}</button>` : ''}</div>`;
  const roads = $('.roads'), sec = n => $(`.usec[data-n="${n}"]`, roads), topOf = el => el.getBoundingClientRect().top + scrollY;
  // a unit's chapters are drawn when it comes near and put away when it is far; the unit you are in always stays
  const fill = n => { const p = $('.path', sec(n)); if (p.firstChild) return; p.innerHTML = road(D.outline.find(x => x.n === n), now, null, null); loadTheme(n).then(th => { TH[n] = th; }).catch(() => {}); };
  const near = new IntersectionObserver(es => es.forEach(e => { const n = +e.target.dataset.n; if (!e.target.isConnected) return near.disconnect(); if (e.isIntersecting) fill(n); else if (n !== t.n && n !== mine.n && !$('.bub1', e.target)) $('.path', e.target).replaceChildren(); }), { rootMargin: '1600px 0px' });
  const seenAt = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target.isConnected) nowIn(+e.target.dataset.n); }), { rootMargin: '-30% 0px -69% 0px' });
  $$('.usec', roads).forEach(s => { near.observe(s); seenAt.observe(s); });
  // the pill and the side list name the unit on screen
  function nowIn(n) { if (n === section) return; section = n; const o = D.outline.find(x => x.n === n); NAME(o); $('.uside').innerHTML = units(o, u); }
  // go to a unit, or to one of its chapters: a long way is cut short, then the page glides in, so the direction is always felt
  const glideTo = (n, el) => { fill(n); const y = Math.max(0, topOf(el()) - 92), d = y - scrollY, far = innerHeight * 1.5; if (reduce()) return scrollTo(0, y); if (Math.abs(d) > far) scrollTo(0, y - Math.sign(d) * far); requestAnimationFrame(() => scrollTo({ top: Math.max(0, topOf(el()) - 92), behavior: 'smooth' })); };
  const go = n => glideTo(n, () => n === 1 ? $('.yh') : $('.utitle', sec(n)));
  $('.badge').onclick = () => course(go);
  const NAME = o => { const b = $('.badge'); $('i', b).textContent = o.en; $('b', b).textContent = 'Unit ' + o.n; b.setAttribute('aria-label', `Unit ${o.n}, ${o.en}. Open the course`); fit(); };
  // the pill never cuts a name short: it carries the unit's name where the whole name fits beside the mark, and "Unit N" where it does
  // not. The place of the mark is always kept free, so the answer is the same at the top of the page and further down.
  const fit = () => { const b = $('.badge'); if (!b) return removeEventListener('resize', fit); b.classList.remove('short'); const sp = $('span', b); b.classList.toggle('short', sp.scrollWidth > sp.clientWidth + 1); };
  fit(); addEventListener('resize', fit); document.fonts?.ready.then(fit);
  // One mark: large beside the name of the app at the top, and it shrinks into the row of pills as the page moves. Every part follows the
  // finger (css/path.css, "the head of Learn"); here only the distances are measured, and older browsers are told how far along it is.
  const hm = $('.hm'), hud = $('.hud'), yh = $('.yh'), root = $('.learn');
  const gauge = () => { if (!hm.isConnected) return removeEventListener('resize', gauge); const big = $('.ymk', yh), H = yh.offsetHeight ? hud.offsetTop - yh.offsetTop : 0;
    root.style.setProperty('--H', H + 'px'); root.style.setProperty('--hx', big.offsetLeft + big.offsetWidth / 2 - hm.offsetLeft - hm.offsetWidth / 2 - hud.offsetLeft + 'px');
    root.style.setProperty('--hy', big.offsetTop + big.offsetHeight / 2 - hud.offsetTop - hm.offsetTop - hm.offsetHeight / 2 + 'px'); };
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
  path.onclick = e => { const b = e.target.closest('[data-id]'); if (b) bubble(b); else if (!e.target.closest('.bub1')) shut(); };
  path.onkeydown = e => { const b = e.key === 'Escape' && $('.bub1:not(.bye)'); if (b) { shut(); $(`.stop[data-id="${b.dataset.for}"]`)?.focus(); } };
  const here = $('.stop.here,.stop.soon'), mid = () => here.getBoundingClientRect().top + scrollY - innerHeight * .5, jump = $('.tohere');
  // Open at the very top while the next stop is on the first screen, so the unit's title is read first. Further down, centre the stop,
  // then make sure no title is left half under the pills: it sits clear below them.
  if (t !== mine) scrollTo(0, Math.max(0, t.n === 1 ? 0 : topOf($('.utitle', sec(t.n))) - 92));   // back to the unit you were looking at
  else if (here) {
    // a unit not yet begun also opens at the top: its name and the name of the app are read before the first stop
    const base = t.n === 1 ? 0 : topOf($('.utitle', sec(t.n))) - 92, first = here === $('.stop', here.closest('.path')) || here.getBoundingClientRect().bottom + scrollY - base < innerHeight - 116;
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
  if (jump) {
    jump.onclick = () => { const y = mid(), far = innerHeight * 1.5; if (Math.abs(y - scrollY) > far && !reduce()) scrollTo(0, y + Math.sign(scrollY - y) * far); requestAnimationFrame(() => scrollTo({ top: mid(), behavior: 'smooth' })); };
    // whether the place you are at is on screen: an observer says so when it changes, nothing is measured while the page scrolls
    if (here && self.IntersectionObserver) { const io = new IntersectionObserver(es => { if (!jump.isConnected) return io.disconnect(); const e = es.at(-1); jump.classList.toggle('off', e.isIntersecting); jump.classList.toggle('up', !e.isIntersecting && e.boundingClientRect.top < 0); }, { rootMargin: '40px 0px -60px 0px' }); io.observe(here); }
    else { jump.classList.toggle('off', false); jump.classList.toggle('up', !here && u.th < section); }
  }
  // the section's photographs arrive on their own and develop over the small ones already hanging
  loadTheme(t.n).then(th => { TH[t.n] = th; }).catch(() => {});
}
/* ---------- the course: opens downwards out of the pill it belongs to ---------- */
function course(go) {
  if ($('.course')) return shutCourse();
  const badge = $('.badge'), r = badge.getBoundingClientRect(), el = document.createElement('div'), full = v => count(v) === NODES.length, got = D.outline.filter(s => s.units.every(full)).length;
  const w = Math.min(400, innerWidth - 24), left = Math.max(12, Math.min(r.left, innerWidth - 12 - w));
  el.className = 'course';
  // clear glass, like the tab bar: the panel is the glass, the list scrolls inside it
  el.innerHTML = `<div class="cpanel glass lens" data-blur="16" role="dialog" aria-label="Course" style="top:${r.bottom + 8}px;left:${left}px;max-height:${innerHeight - r.bottom - 116}px"><div class="cscroll"><header><h2>Course</h2><p>HSK 3.0, the new syllabus</p></header>
    <button class="lvl" aria-expanded="true"><span><b>HSK level 5</b><small class="num">${got} of ${D.outline.length} units complete · ${D.words.length.toLocaleString()} new words</small></span>${icon('down')}</button>
    <ul class="nodes clist">${D.outline.map(s => { const n = s.units.filter(full).length, all = n === s.units.length; return `<li${s.n === section ? ' class="next"' : ''}><button data-t="${s.n}"${s.n === section ? ' aria-current="true"' : ''}>${thumb(s.pic)}<span><b>${esc(s.en)}</b><small class="num">Unit ${s.n} · ${all ? 'complete' : `${n} of ${s.units.length} chapters`}</small></span>${all ? `<em class="gilt">${icon('medal')}</em>` : s.n === section ? `<em class="at">${icon('check')}</em>` : ''}</button></li>`; }).join('')}</ul>
    </div></div>`;
  $('.learn').append(el); badge.setAttribute('aria-expanded', true);
  const panel = $('.cpanel', el), box = $('.cscroll', el), cur = $('[aria-current]', el);
  // press and hold a unit: the highlight lifts out as a lens and follows the finger from unit to unit; letting go opens that unit
  const sl = slideList(box, { rows: '[data-t]' });
  el.onclick = e => { const b = e.target.closest('[data-t]'), l = e.target.closest('.lvl'); if (l) { const o = l.getAttribute('aria-expanded') !== 'true'; l.setAttribute('aria-expanded', o); $('.clist', el).hidden = !o; sl.place(o ? cur : null); } else if (b) { el.remove(); badge.setAttribute('aria-expanded', false); go(+b.dataset.t); } else if (!e.target.closest('.cpanel')) shutCourse(); };
  el.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); shutCourse(); badge.focus(); } };
  cur?.scrollIntoView({ block: 'center' }); sl.place(cur); (cur || $('.lvl', el)).focus({ preventScroll: true });
  // it grows out of the pill it belongs to: from the pill's own place and size to its own, and goes back the same way
  const pr = panel.getBoundingClientRect(), from = `translate(${r.left - pr.left}px,${r.top - pr.top}px) scale(${(r.width / pr.width).toFixed(4)},${(r.height / pr.height).toFixed(4)})`;
  el.grow = from;
  if (!reduce()) {
    panel.animate([{ transform: from, opacity: 0, borderRadius: '22px / 180px' }, { opacity: 1, offset: .18 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'linear(0,.009,.035 2.1%,.141 4.4%,.723 12.9%,.938 16.7%,1.017,1.049,1.066,1.074 24.3%,1.076,1.074,1.07,1.062 29.9%,1.047 32.8%,1.02 39.6%,1.008 43.1%,.999,.995 51%,.994 53.8%,.995 57.1%,.999 69.8%,1.001 76.9%,1.001 83.8%,1)' });
    box.animate([{ opacity: 0 }, { opacity: 0, offset: .2 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
  }
}
function shutCourse() {
  const el = $('.course'); if (!el || el.matches('.bye')) return; el.classList.add('bye'); $('.badge')?.setAttribute('aria-expanded', false);
  if (reduce()) return el.remove();
  $('.cscroll', el).animate({ opacity: [1, 0] }, { duration: 110, fill: 'forwards' });
  $('.cpanel', el).animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .6 }, { transform: el.grow, opacity: 0 }], { duration: 240, easing: 'cubic-bezier(.5,0,.75,.35)', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
}
const shut = () => { const b = $('.bub1:not(.bye)'); if (b) { b.classList.add('bye'); setTimeout(() => b.remove(), 160); } $$('.stop.sel').forEach(x => x.classList.remove('sel')); };
function bubble(el) {
  const id = el.dataset.id, was = $('.bub1:not(.bye)'), again = was?.dataset.for === id; shut(); if (again) return;
  const u = D.unit[id.split('.')[0]], n = nodeOf(id), x = parseFloat(el.style.left), d = state.done[id], b = document.createElement('div'), bx = Math.max(-6, Math.min(G.W - 326, x - 166));
  // every stop has a name of its own: a lesson and its practice are named by the words they teach
  const ws = n.type === 'lesson' && TH[u.th]?.units.find(v => v.id === u.id)?.lessons[+n.n[1] - 1]?.words;
  const title = n.type === 'talk' || n.type === 'story' ? esc(nodeTitle(u, n)) : n.type === 'characters' ? `<span lang="zh-CN">${esc([...u.c].join(' '))}</span>` : ws ? `<span class="ws" lang="zh-CN">${ws.map(k => esc(D.byKey[k]?.w || k)).join(' ')}</span>` : esc(u.en);
  // three levels: the stop's name, what is in it (its words or title; otherwise what it is for), then one line: its purpose or how it went
  const own = n.type === 'talk' || n.type === 'story' || n.type === 'characters' || ws, state1 = d ? (d.g ? `Strong. Passed twice, best ${d.s ?? 100}%` : `Done, best ${d.s ?? 100}%. ${repeatCounts(id) ? 'A second pass today makes it strong' : 'A second pass counts from tomorrow'}`) : el.matches('.here,.soon') ? 'Your next stop' : 'Not started';
  b.className = 'bub1'; b.dataset.for = id; b.style.top = parseFloat(el.style.top) + (el.matches('.twig') ? 40 : 62) + 'px'; b.style.left = bx + 'px'; b.style.setProperty('--x', x - bx + 'px');
  b.innerHTML = `<small>${icon(n.ic || n.type)}${esc(n.t)}</small><b>${own ? title : esc(n.job)}</b><span class="num">${own && !d ? esc(n.job) : state1}</span><a class="btn" href="#${id}">${hasPlace(id) ? 'Carry on' : d ? `Again${d.g ? '' : '<em class="num">1 of 2</em>'}` : 'Start'}</a>`;
  $('.bubble-host', el.closest('.path')).replaceChildren(b); el.classList.add('sel');
  // (its full size, not the size it has while it grows in)
  // the whole bubble, button included, always ends clear of the tab bar (the bar is hidden on wide screens' side layout only if absent)
  const foot = b.offsetParent.getBoundingClientRect().top + b.offsetTop + b.offsetHeight, bar = $('#tabs')?.getBoundingClientRect(), floor = (bar && bar.height ? bar.top : innerHeight) - 14, low = foot - floor; if (low > 0) scrollBy({ top: low, behavior: reduce() ? 'auto' : 'smooth' });
  $('a', b).focus({ preventScroll: true });
}
