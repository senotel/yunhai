// Where Summit leads. What an HSK level is asked for, level by level, on a slider the learner moves; then a goal of their own.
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
  { from: 4, ic: 'medal', t: 'Master’s scholarship', e: 'The Chinese Government Scholarship asks for HSK 4 to study in Chinese' },
  { from: 5, ic: 'book', t: 'University in Chinese', e: 'Many ask for HSK 5, Tsinghua among them' },
  { from: 5, ic: 'briefcase', t: 'Work permit points', e: 'HSK 5 gives 5, the most for language. Category B needs 60 in all' },
  { from: 6, ic: 'star', t: 'Top universities', e: 'Peking University asks for HSK 6 on some routes' }
];
const OFFICIAL = 'https://www.chinesetest.cn';
// what stands under the list: the fact of the door that was tapped, or of the first one this level opens
const fact = (at, pick) => pick != null ? DOORS[pick].e : (DOORS.find(d => d.from === at + 1) || [...DOORS].reverse().find(d => d.from <= at + 1))?.e || `The first one opens at HSK ${DOORS[0].from}`;
// The doors stand above the slider, one line each, so that all of them are in sight and no hand covers them while it slides.
export function aheadHTML(at = 0) {
  return `<div class="ahead"><p class="ahl"><small>HSK</small><b class="num">${LEVELS[at]}</b></p><p class="ahlife" aria-live="polite">${LIFE[at]}</p>
    <ul class="ahd">${DOORS.map((d, i) => `<li data-from="${d.from}" class="${at + 1 >= d.from ? 'on' : ''}"><button data-i="${i}"><i>${icon(d.ic)}</i><b>${esc(d.t)}</b><em class="num">HSK ${d.from}</em>${icon('check')}</button></li>`).join('')}</ul>
    <p class="ahfact" aria-live="polite">${esc(fact(at))}</p>
    <div class="ahs" role="slider" tabindex="0" aria-label="HSK level" aria-valuemin="1" aria-valuemax="7" aria-valuenow="${at + 1}" aria-valuetext="HSK ${LEVELS[at]}" style="--n:${LEVELS.length - 1};--at:${at}"><i class="ahv"></i>${LEVELS.map((_, i) => `<u style="--i:${i}"></u>`).join('')}<i class="ahk"></i></div></div>`;
}
export const officialLink = () => `<a class="ahoff" href="${OFFICIAL}" target="_blank" rel="noopener">Official HSK site${icon('right')}</a>`;
export function wireAhead(el, moved = () => {}) {
  const s = $('.ahs', el); let at = +s.getAttribute('aria-valuenow') - 1, held = false;
  $('.ahd', el).onclick = e => { const b = e.target.closest('button'); if (b) { $('.ahfact', el).textContent = fact(at, +b.dataset.i); sfx('tap'); } };
  const set = v => {
    v = Math.max(0, Math.min(LEVELS.length - 1, v)); if (v === at) return; const up = v > at; at = v; s.setAttribute('aria-valuenow', at + 1); s.setAttribute('aria-valuetext', 'HSK ' + LEVELS[at]);
    $('.ahl b', el).textContent = LEVELS[at]; $('.ahlife', el).textContent = LIFE[at]; $('.ahfact', el).textContent = fact(at); let opened = false;
    $$('.ahd li', el).forEach(l => { const on = at + 1 >= +l.dataset.from; if (on && !l.classList.contains('on')) { opened = true; if (!calm()) $('i', l).animate([{ scale: .7 }, { scale: 1.12, offset: .55 }, { scale: 1 }], { duration: 360, easing: 'ease-out' }); } l.classList.toggle('on', on); });
    sfx(opened && up ? 'match' : 'tap'); navigator.vibrate?.(opened ? 14 : 5); moved(at + 1);
  };
  const point = e => { const r = s.getBoundingClientRect(), pad = 24, f = Math.max(0, Math.min(1, (e.clientX - r.left - pad) / (r.width - 2 * pad))); s.style.setProperty('--at', f * (LEVELS.length - 1)); set(Math.round(f * (LEVELS.length - 1))); };
  const drop = () => { if (!held) return; held = false; s.classList.remove('hold'); s.style.setProperty('--at', at); };
  s.onpointerdown = e => { held = true; s.setPointerCapture?.(e.pointerId); s.classList.add('hold'); point(e); }; s.onpointermove = e => { if (held) point(e); }; s.onpointerup = s.onpointercancel = drop;
  s.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); set(at + d); s.style.setProperty('--at', at); } };
}

/* ---------- a goal, in the learner's own words: why, and when ---------- */
export const WHY = [['study', 'Study in China', 'learn', 'to study in China'], ['money', 'A scholarship', 'medal', 'for a scholarship'], ['work', 'My work', 'briefcase', 'for my work'], ['people', 'Someone I love', 'heart', 'for someone I love'], ['trip', 'Traveling', 'plane', 'to travel in China'], ['self', 'For myself', 'star', 'for myself']];
export const WHEN = [['am', 'Morning', 'in the morning'], ['noon', 'Midday', 'at midday'], ['pm', 'Evening', 'in the evening']];
const one = (list, id) => list.find(x => x[0] === id);
export const goalLine = (w = state.opt.why, t = state.opt.when) => { const a = one(WHY, w), b = one(WHEN, t); return a && b ? `One lesson ${b[2]}, ${a[3]}.` : ''; };
export function pledgeHTML() {
  const o = state.opt; return `<div class="pledge"><ul class="plw" role="radiogroup" aria-label="What for">${WHY.map(([id, t, ic]) => `<li><button role="radio" data-w="${id}" aria-checked="${o.why === id}">${icon(ic)}<span>${t}</span></button></li>`).join('')}</ul>
    <h2>When will you learn?</h2><ul class="plt" role="radiogroup" aria-label="When">${WHEN.map(([id, t]) => `<li><button role="radio" data-t="${id}" aria-checked="${o.when === id}">${t}</button></li>`).join('')}</ul>
    <p class="plsay" aria-live="polite">${esc(goalLine())}</p></div>`;
}
// foot: where the button goes. done() once it is kept; leaving is the X of the sheet
export function wirePledge(el, foot, done) {
  let why = state.opt.why, when = state.opt.when, over = false;
  foot.innerHTML = `<button class="btn main wide plok">Set goal</button>`;
  const go = $('.plok', foot), paint = () => { $('.plsay', el).textContent = goalLine(why, when) || 'Choose one of each'; go.disabled = !(why && when); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-w],[data-t]'); if (!b || over) return; if (b.dataset.w) why = b.dataset.w; else when = b.dataset.t; $$('[role=radio]', b.closest('ul')).forEach(x => x.setAttribute('aria-checked', x === b)); sfx('tap'); paint(); });
  go.onclick = () => { if (over || go.disabled) return; over = true; setOption('why', why); setOption('when', when); sfx('unit'); done(); };
  paint();
}
export function goalSheet(then = () => {}) { openSheet(`<h1 class="mid">Your goal</h1>${pledgeHTML()}<div class="plfoot"></div>`); wirePledge($('.pledge'), $('.plfoot'), () => { closeSheet(); then(); }); }
