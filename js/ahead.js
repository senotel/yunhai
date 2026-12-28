// Where Summit leads. What an HSK level is asked for, level by level, on a slider the learner moves; then a goal of their own, held to commit.
// Facts: docs/learning-rhythm.md. They are worded as "asks for", never as a promise, and the official page is one tap away.
// In the introduction (steps "ahead" and "pledge" at the end of Base Camp's z0) and on Summit's own page.
import { $, $$, esc, openSheet, closeSheet } from './core.js';
import { state, setOption } from './store.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.hasAttribute('data-calm');
export const LEVELS = ['1', '2', '3', '4', '5', '6', '7–9'];
export const LIFE = ['Say who you are and order a tea', 'Get through a normal day', 'Travel and tell people about your life', 'Talk with strangers for hours', 'Study and work in Chinese', 'Argue, explain, persuade', 'Think in Chinese'];
// from: the first level at which it opens
export const DOORS = [
  { from: 3, ic: 'learn', t: 'Language scholarships', e: 'Some Chinese government scholarships ask for HSK 3' },
  { from: 4, ic: 'medal', t: 'A scholarship for a master’s', e: 'The Chinese Government Scholarship asks for HSK 4 to study in Chinese' },
  { from: 5, ic: 'book', t: 'University in Chinese', e: 'Many ask for HSK 5, Tsinghua among them' },
  { from: 5, ic: 'briefcase', t: 'Work permit points', e: 'HSK 5 gives 5, the most for language. Category B needs 60 in all' },
  { from: 6, ic: 'star', t: 'The most selective', e: 'Peking University asks for HSK 6 on some routes' }
];
const OFFICIAL = 'https://www.chinesetest.cn';
export function aheadHTML(at = 0) {
  return `<div class="ahead"><p class="ahl"><small>HSK</small><b class="num">${LEVELS[at]}</b></p><p class="ahlife" aria-live="polite">${LIFE[at]}</p>
    <div class="ahs" role="slider" tabindex="0" aria-label="HSK level" aria-valuemin="1" aria-valuemax="7" aria-valuenow="${at + 1}" aria-valuetext="HSK ${LEVELS[at]}" style="--n:${LEVELS.length - 1};--at:${at}"><i class="ahv"></i>${LEVELS.map((_, i) => `<u style="--i:${i}"></u>`).join('')}<i class="ahk"></i></div>
    <ul class="ahd">${DOORS.map(d => `<li data-from="${d.from}" class="${at + 1 >= d.from ? 'on' : ''}"><i>${icon(d.ic)}</i><span><b>${esc(d.t)}</b><small>${esc(d.e)}</small></span></li>`).join('')}</ul>
    <a class="ahoff" href="${OFFICIAL}" target="_blank" rel="noopener">Rules change every year. Official HSK site${icon('right')}</a></div>`;
}
export function wireAhead(el, moved = () => {}) {
  const s = $('.ahs', el); let at = +s.getAttribute('aria-valuenow') - 1, held = false;
  const set = v => {
    v = Math.max(0, Math.min(LEVELS.length - 1, v)); if (v === at) return; const up = v > at; at = v; s.setAttribute('aria-valuenow', at + 1); s.setAttribute('aria-valuetext', 'HSK ' + LEVELS[at]);
    $('.ahl b', el).textContent = LEVELS[at]; $('.ahlife', el).textContent = LIFE[at]; let opened = false;
    $$('.ahd li', el).forEach(l => { const on = at + 1 >= +l.dataset.from; if (on && !l.classList.contains('on')) { opened = true; if (!calm()) l.animate([{ scale: .95 }, { scale: 1.025, offset: .55 }, { scale: 1 }], { duration: 360, easing: 'ease-out' }); } l.classList.toggle('on', on); });
    sfx(opened && up ? 'match' : 'tap'); navigator.vibrate?.(opened ? 14 : 5); moved(at + 1);
  };
  const point = e => { const r = s.getBoundingClientRect(), pad = 22, f = Math.max(0, Math.min(1, (e.clientX - r.left - pad) / (r.width - 2 * pad))); s.style.setProperty('--at', f * (LEVELS.length - 1)); set(Math.round(f * (LEVELS.length - 1))); };
  const drop = () => { if (!held) return; held = false; s.classList.remove('hold'); s.style.setProperty('--at', at); };
  s.onpointerdown = e => { held = true; s.setPointerCapture?.(e.pointerId); s.classList.add('hold'); point(e); }; s.onpointermove = e => { if (held) point(e); }; s.onpointerup = s.onpointercancel = drop;
  s.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); set(at + d); s.style.setProperty('--at', at); } };
}

/* ---------- a goal, in the learner's own words: why, and when ---------- */
export const WHY = [['study', 'Study in China', 'learn', 'to study in China'], ['money', 'A scholarship', 'medal', 'for a scholarship'], ['work', 'My work', 'briefcase', 'for my work'], ['people', 'Someone I love', 'heart', 'for someone I love'], ['trip', 'Traveling', 'plane', 'to travel in China'], ['self', 'For myself', 'star', 'for myself']];
export const WHEN = [['am', 'Morning', 'in the morning'], ['noon', 'Midday', 'at midday'], ['pm', 'Evening', 'in the evening']];
const one = (list, id) => list.find(x => x[0] === id);
export const goalLine = (w = state.opt.why, t = state.opt.when) => { const a = one(WHY, w), b = one(WHEN, t); return a && b ? `One lesson ${b[2]}, ${a[3]}.` : ''; };
const HOLD = 1100;
export function pledgeHTML() {
  const o = state.opt; return `<div class="pledge"><ul class="plw" role="radiogroup" aria-label="What for">${WHY.map(([id, t, ic]) => `<li><button role="radio" data-w="${id}" aria-checked="${o.why === id}">${icon(ic)}<span>${t}</span></button></li>`).join('')}</ul>
    <h2>When will you learn?</h2><ul class="plt" role="radiogroup" aria-label="When">${WHEN.map(([id, t]) => `<li><button role="radio" data-t="${id}" aria-checked="${o.when === id}">${t}</button></li>`).join('')}</ul>
    <p class="plsay" aria-live="polite">${esc(goalLine())}</p></div>`;
}
// foot: where the button goes. done(true) once it is held to the end, done(false) for "Not now"
export function wirePledge(el, foot, done) {
  let why = state.opt.why, when = state.opt.when, over = false, t = 0, a = null;
  foot.innerHTML = `<button class="btn main plgo"><i class="plf"></i><span>Hold to commit</span></button><button class="btn soft plno">Not now</button>`;
  const go = $('.plgo', foot), fill = $('.plf', foot), paint = () => { $('.plsay', el).textContent = goalLine(why, when); go.disabled = !(why && when); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-w],[data-t]'); if (!b || over) return; if (b.dataset.w) why = b.dataset.w; else when = b.dataset.t; $$('[role=radio]', b.closest('ul')).forEach(x => x.setAttribute('aria-checked', x === b)); sfx('tap'); paint(); });
  const finish = () => { if (over || go.disabled) return; over = true; setOption('why', why); setOption('when', when); go.classList.add('kept'); $('span', go).textContent = 'It’s a promise'; sfx('unit'); navigator.vibrate?.([14, 70, 22]); setTimeout(() => done(true), calm() ? 200 : 900); };
  const press = () => { if (over || t || go.disabled) return; a = fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: HOLD, fill: 'forwards', easing: 'linear' }); t = setTimeout(finish, HOLD); navigator.vibrate?.(8); };
  const lift = () => { if (over || !t) return; clearTimeout(t); t = 0; const at = new DOMMatrix(getComputedStyle(fill).transform).a; a?.cancel(); fill.animate([{ transform: `scaleX(${at})` }, { transform: 'scaleX(0)' }], { duration: 240, easing: 'ease-out' }); };
  go.addEventListener('pointerdown', e => { go.setPointerCapture?.(e.pointerId); press(); }); go.addEventListener('pointerup', lift); go.addEventListener('pointercancel', lift); go.oncontextmenu = e => e.preventDefault();
  go.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) press(); } }; go.onkeyup = lift; go.onclick = e => { if (e.detail === 0 && !t) finish(); };
  $('.plno', foot).onclick = () => { if (!over) { over = true; done(false); } }; paint();
}
export function goalSheet(then = () => {}) { openSheet(`<h1 class="mid">Your goal</h1>${pledgeHTML()}<div class="plfoot"></div>`); wirePledge($('.pledge'), $('.plfoot'), ok => { closeSheet(); if (ok) then(); }); }
