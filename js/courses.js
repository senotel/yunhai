// The six courses on the page. #courses: all of them; #courses.<id>: one course, its stages and its one button; #courses.<id>.<n>: one stage,
// walked as a road. Choosing one is a moment of its own: the photograph fills the screen and the button is held until the ring closes.
// What a course is lives in js/paths.js. Units that are made (Summit, HSK 5) lead to Learn; the others show their shape and say so.
import { state, setOption } from './store.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { COURSES, courseOf, current, chosen, choose, made, fast, shapeOf, picture, paceOf, chaptersOf } from './paths.js';
import { $, $$, D, main, esc, thumb, seg, nodeIds, done, medal, streak, xp } from './core.js';
import { toUnit } from './path.js';

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const pic = c => `<img src="${picture(c)}" alt="" draggable="false" decoding="async">`;
const bar = (back, right = '') => `<header class="cobar"><a class="ib" data-back href="${back}" aria-label="Back">${icon('left')}</a>${right}</header>`;
const active = c => chosen() ? current() === c : c.id === 'summit' && Object.keys(state.done).length > 0;
const n1 = x => x.toLocaleString('en');

export function coursesPage(rest = '') {
  const [id, n] = rest.split('.'), c = courseOf(id); if (!c) return all();
  const s = n && c.stages[+n - 1]; return s ? s.live ? units(c, s) : stagePage(c, s) : one(c);
}

/* ---------- all six ---------- */
function all() {
  main.innerHTML = `<div class="page copg">${bar('#learn')}<h1>Choose your course</h1>
    <div class="colist">${[...COURSES].sort((a, b) => active(b) - active(a)).map(c => `<a class="cocard" href="#courses.${c.id}">${pic(c)}${active(c) ? `<i class="coyou">${icon('check')}Your course</i>` : ''}<span><b>${esc(c.name)}</b><i>${esc(c.for)}</i><em class="num">${c.words} words<u></u>${esc(c.time)}</em></span></a>`).join('')}</div></div>`;
}

/* ---------- the pace of levels 1 to 3: what it changes is counted in front of you ---------- */
const WAY = ['Time for every sound. Each chapter ends in one real conversation.', 'More words, more reading. The same pace as HSK 4 and up.'];
const figures = c => { const p = paceOf(c); return [['each', p.each, 'new words<br>a chapter'], ['chapters', p.chapters, 'chapters'], ['months', p.months, 'months at<br>one a day']]; };
function pace(c) {
  const roll = (el, to, after = '') => {
    const from = parseInt(el.textContent, 10), t0 = performance.now(), T = calm() ? 1 : 420; el.dataset.to = to;
    const step = () => { if (+el.dataset.to !== to) return; const k = Math.min(1, (performance.now() - t0) / T); el.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3)) + after; if (k < 1) requestAnimationFrame(step); };
    step();
  };
  for (const [k, v] of figures(c)) roll($(`.cofig [data-f=${k}]`), v);
  for (const x of $$('.costages [data-c]')) roll(x, chaptersOf(c, +x.dataset.c), ' chapters');
  const p = $('.copace p'); p.textContent = WAY[+fast()]; if (!calm()) p.animate({ opacity: [0, 1] }, { duration: 260 });
}

/* ---------- one course ---------- */
function one(c) {
  const on = active(c), live = made(c), slow = c.stages.some(s => s.shape === 'steps');
  main.innerHTML = `<div class="page copg coone"><section class="cohero">${pic(c)}<div><h1>${esc(c.name)}</h1><p>${esc(c.for)}</p></div></section>${bar('#courses', '<a class="btn small" href="#courses">All courses</a>')}
    <div class="cofacts"><div><b class="num">${c.words}</b><span>words</span></div><div><b>${esc(c.time)}</b><span>at a steady pace</span></div></div>
    <p class="coway"><b>${esc(c.from)}</b>${icon('right')}<b>${esc(c.to)}</b></p>
    <p class="cohow">${esc(c.how)}</p>
    <div class="cogo">${on ? '<a class="btn main wide" href="#learn">Continue</a>' : `<button class="btn main wide">Choose ${esc(c.name)}</button>`}${live ? '' : '<p class="cosoon">Lessons are being made</p>'}</div>
    ${slow ? `<section class="copace"><h2>Your pace, HSK 1 to 3</h2>${seg('Pace of HSK 1 to 3', 'fast', [['0', 'Steady'], ['1', 'Fast']], fast() ? '1' : '0')}<div class="cofig">${figures(c).map(([k, v, t]) => `<div><b class="num" data-f="${k}">${v}</b><span>${t}</span></div>`).join('')}</div><p>${WAY[+fast()]}</p></section>` : ''}
    <ol class="costages">${c.stages.map((s, i) => { const got = s.live && D.units.filter(u => nodeIds(u).every(done)).length; return `<li${s.live ? ' class="live"' : ''}><a href="#courses.${c.id}.${i + 1}"><i class="codot"></i><span><b>${esc(s.name)}</b><small>${esc(s.can)}</small></span><em class="num">${s.live && got ? `${got} of ${D.units.length}` : `${s.extra ? 'up to ' : ''}${n1(s.words)} words${s.shape === 'steps' ? `<small data-c="${i}">${chaptersOf(c, i)} chapters</small>` : ''}`}</em>${icon('right')}</a></li>`; }).join('')}</ol>
</div>`;
  const f = $('.copace .seg'); if (f) f.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; setOption('fast', +b.dataset.v); $$('button', f).forEach((x, i) => { const y = x === b; x.setAttribute('aria-pressed', y); if (y) f.style.setProperty('--i', i); }); pace(c); };
  const go = $('.cogo button'); if (go) go.onclick = () => begin(c);
}

/* ---------- the choice: held, not tapped ---------- */
const HOLD = 1300;
function begin(c) {
  const el = document.createElement('div'); el.className = 'cobegin'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', c.name);
  el.innerHTML = `${pic(c)}<button class="ib cox" aria-label="Not yet">${icon('x')}</button><div><h1>${esc(c.name)}</h1><p class="num">${c.words} words · ${esc(c.time)}</p>
    <button class="cohold" aria-label="Hold to begin ${esc(c.name)}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/><circle class="v" cx="50" cy="50" r="47" pathLength="1"/></svg><i class="ymk"></i></button><p>Hold to begin</p></div>`;
  document.body.append(el); const b = $('.cohold', el), v = $('.v', el); let t = 0, a = null, over = false; b.focus({ preventScroll: true });
  const close = () => { el.remove(); removeEventListener('hashchange', close); }; addEventListener('hashchange', close);
  const finish = () => {
    if (over) return; over = true; choose(c.id); sfx('unit'); navigator.vibrate?.([14, 70, 22]);
    if (calm()) { close(); location.hash = 'learn'; return; }
    el.classList.add('go'); setTimeout(() => { removeEventListener('hashchange', close); location.hash = 'learn'; el.classList.add('bye'); setTimeout(() => el.remove(), 700); }, 1100);
  };
  const press = () => { if (over || t) return; b.classList.add('on'); a = v.animate({ strokeDashoffset: [1, 0] }, { duration: HOLD, fill: 'forwards' }); t = setTimeout(finish, HOLD); navigator.vibrate?.(8); };
  const lift = () => { if (over || !t) return; clearTimeout(t); t = 0; b.classList.remove('on'); const p = +getComputedStyle(v).strokeDashoffset.replace('px', '') || 0; a?.cancel(); v.animate({ strokeDashoffset: [p, 1] }, { duration: 260, easing: 'ease-out' }); };
  b.onpointerdown = e => { b.setPointerCapture?.(e.pointerId); press(); }; b.onpointerup = b.onpointercancel = lift; b.oncontextmenu = e => e.preventDefault();
  b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } }; b.onkeyup = lift;
  b.onclick = e => { if (e.detail === 0) finish(); };   // a screen reader presses without holding
  $('.cox', el).onclick = close; el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
}
export const closeBegin = () => { const x = $('.cobegin:not(.go) .cox'); x?.click(); return !!x; };

/* ---------- a stage that is made: its units ---------- */
function units(c, s) {
  const full = u => nodeIds(u).every(done);
  main.innerHTML = `<div class="page copg cost">${bar('#courses.' + c.id)}<h1>${esc(s.name)}</h1><p class="cocan">${esc(s.can)}</p>
    <ul class="nodes counits">${D.outline.map(t => { const n = t.units.filter(full).length, all = n === t.units.length; return `<li><button data-t="${t.n}">${thumb(t.pic)}<span><b>${esc(t.en)}</b><small class="num">Unit ${t.n}${n && !all ? ` · ${n} of ${t.units.length}` : ''}</small></span>${all ? `<em class="gilt">${icon('medal')}</em>` : icon('right')}</button></li>`; }).join('')}</ul></div>`;
  $('.counits').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { toUnit(+b.dataset.t); location.hash = 'learn'; } };
}

/* ---------- a stage as a road: the shape of its chapters, without lessons ---------- */
const STEP = 104;
function road(shape, k) {
  const W = 320, C = W / 2, at = shape.map((x, i) => ({ x: Math.round(C + Math.sin(i * Math.PI / 2.5 + (k % 2 ? Math.PI : 0)) * 78), y: 44 + i * STEP }));
  const d = at.slice(1).map((b, i) => { const a = at[i], m = (a.y + b.y) / 2; return `M${a.x} ${a.y}C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`; }).join('');
  return `<div class="path" style="width:${W}px;height:${at.at(-1).y + 60}px"><svg class="road" viewBox="0 0 ${W} ${at.at(-1).y + 60}" aria-hidden="true"><g class="rd-a"><path class="w" d="${d}"/><path d="${d}"/></g></svg>${at.map((p, i) => `<button class="stop" style="top:${p.y}px;left:${p.x}px" data-s="${i}" aria-label="${esc(shape[i][0])}"><i class="sw"></i><span class="sc">${icon(shape[i][1])}</span></button>`).join('')}<div class="bubble-host"></div></div>`;
}
const roads = (c, s) => { const sh = shapeOf(c, s); return `<div class="coroads">${s.units.map((u, k) => `<section><div class="utitle"><small class="num">Unit ${k + 1} of ${s.units.length}</small><h1>${esc(u)}</h1></div>${road(sh, k)}</section>`).join('')}</div>`; };
function wire(root, shapeAt) {
  root.onclick = e => {
    const b = e.target.closest('.stop'), old = $('.bub1', root); if (e.target.closest('.bub1')) return; const again = b && old && b.classList.contains('sel'); old?.remove(); $$('.stop.sel', root).forEach(x => x.classList.remove('sel')); if (!b || again) return;
    const [t, ic, job] = shapeAt(b)[+b.dataset.s], x = parseFloat(b.style.left), bx = Math.max(-6, Math.min(-6, x - 166)), el = document.createElement('div');
    el.className = 'bub1'; el.style.cssText = `top:${parseFloat(b.style.top) + 62}px;left:${bx}px;--x:${x - bx}px`; el.innerHTML = `<small>${icon(ic)}${esc(t)}</small><b>${esc(job)}</b><span>Not made yet</span>`;
    $('.bubble-host', b.closest('.path')).append(el); b.classList.add('sel');
  };
}
function stagePage(c, s) {
  const i = c.stages.indexOf(s), nx = c.stages[i + 1];
  main.innerHTML = `<div class="page copg cost">${bar('#courses.' + c.id)}<h1>${esc(s.name)}</h1><p class="cocan">${esc(s.can)}</p>${roads(c, s)}${nx ? `<a class="btn wide conext" href="#courses.${c.id}.${i + 2}">${esc(nx.name)}${icon('right')}</a>` : ''}</div>`;
  wire($('.coroads'), () => shapeOf(c, s));
}
// Learn, while the chosen course has no lessons yet: the same page, drawn from its skeleton
export function skeleton() {
  const c = current(), st = streak();
  main.innerHTML = `<div class="learn coskel"><header class="hud"><a class="badge glass" href="#courses.${c.id}"><span>${esc(c.name)}</span>${icon('right')}</a><span class="sp"></span><a href="#streak" class="chip glass c-fl${st ? '' : ' cold'}" aria-label="Streak: ${st} days in a row">${icon('flame')}${st}</a><a href="#xp" class="chip glass c-xp" aria-label="${xp()} experience points">${icon('bolt')}${xp().toLocaleString()}</a></header>
    <p class="cosoon">Lessons are being made</p>${c.stages.map((s, i) => `<section class="costage" data-i="${i}"><h2>${esc(s.name)}</h2><p class="cocan">${esc(s.can)}</p>${roads(c, s)}</section>`).join('')}</div>`;
  wire($('.coskel'), b => shapeOf(c, c.stages[+b.closest('.costage').dataset.i]));
}
