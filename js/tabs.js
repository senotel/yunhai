// The tab bar's lens. A tap glides it to the tab; press and hold lifts it out of the bar, it follows the finger,
// stretching with speed, the icons under it grow, and letting go chooses. Only transform and opacity ever change.
// At rest its place is its tab's number, in widths of itself (--at): nothing measured, so a bar that was hidden or resized cannot leave it on another tab.
import { sfx } from './sfx.js';
import { $, $$ } from './core.js';
const nav = $('#tabs'), links = $$('#tabs a'), N = links.length;
nav.insertAdjacentHTML('afterbegin', '<i class="tl" aria-hidden="true"><i></i></i>');
const lens = $('.tl', nav), skin = lens.firstChild;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let at = 0, cell = 0, left = 0, x = 0, v = 0, L = 0, lv = 0, tx = 0, hold = null, raf = 0, last = 0, over = -1, runs = [], gap = 0, placed = false, down = false;   // down: the bar stands on its end at the side of a wide screen (css/wide.css), and everything here runs along it
const measure = () => { const r = nav.getBoundingClientRect(); if (!r.width) { cell = 0; return; } const cs = getComputedStyle(nav), pad = parseFloat(cs.paddingLeft) || 5; down = cs.getPropertyValue('--down').trim() === '1'; cell = ((down ? r.height : r.width) - 2 * pad) / N; left = (down ? r.top : r.left) + pad; };
const along = e => down ? e.clientY : e.clientX, move = d => down ? `translate3d(0,${d},0)` : `translate3d(${d},0,0)`;
const put = (px, sx = 1, sy = 1) => { lens.style.transform = move(px.toFixed(2) + 'px'); skin.style.transform = down ? `scale(${(1 + (sx - 1) * .3).toFixed(4)},${sy.toFixed(4)})` : `scale(${sx.toFixed(4)},${sy.toFixed(4)})`; };
// how much each icon grows: 1 right under the lens, 0 a whole cell away
const swell = k => links.forEach((a, i) => a.style.setProperty('--m', (Math.max(0, 1 - Math.abs(x / cell - i)) * k).toFixed(3)));
const still = () => { runs.forEach(a => a.cancel()); runs = []; };
function rest(i, animate) {
  const from = x, sx0 = 1 + .2 * L, sy0 = 1 + .34 * L, far = Math.abs(i * cell - from) / cell;
  at = i; x = tx = i * cell; v = lv = 0; L = 0; over = -1; still();
  nav.removeAttribute('data-hold'); links.forEach(a => { a.removeAttribute('data-over'); a.style.removeProperty('--m'); });
  lens.style.transform = move(i * 100 + '%'); skin.style.transform = '';
  if (!animate || calm() || !cell) return;
  // on the compositor, so drawing the new page cannot make the lens stutter
  runs = [lens.animate([{ transform: move(from + 'px') }, { transform: move(i * 100 + '%') }], { duration: 360, easing: 'cubic-bezier(.25,1.2,.35,1)' }),
    skin.animate(down ? [{ transform: 'none' }, { transform: `scale(.98,${1 + Math.min(.2, .08 * far)})`, offset: .26 }, { transform: 'none' }] : [{ transform: `scale(${sx0},${sy0})` }, { transform: `scale(${1 + Math.min(.3, .16 * far)},${1 - Math.min(.1, .05 * far)})`, offset: .26 }, { transform: 'scale(1,1)' }], { duration: 360, easing: 'cubic-bezier(.3,1.35,.5,1)' })];
}
// called by the router: the page has changed, by a tap here, a link, the keyboard or the back button
export function tabAt(i) {
  if (i < 0) return; document.documentElement.style.setProperty('--tab', i);   // each tab has its own place under the sky (css/sky.css)
  const held = !!hold; if (hold) { clearTimeout(hold.timer); cancelAnimationFrame(raf); raf = 0; hold = null; }   // the page changed under the finger: the page wins
  if (i === at && placed && !held) return; const seen = cell; measure(); x = at * cell; rest(i, placed && seen > 0 && i !== at); placed = true;
}
function frame(t) {
  raf = 0; if (!hold?.on) return;
  let dt = Math.min(.034, (t - last) / 1000 || .016); const span = dt; last = t;
  for (; dt > 0; dt -= .004) { const h = Math.min(.004, dt); gap *= Math.exp(-34 * h); lv += (-(L - 1) * 420 - lv * 34) * h; L += lv * h; }
  // under the finger itself, never behind it: only the first grab closes a gap, in a blink
  const was = x; x = tx + gap; v += ((x - was) / span - v) * .3;
  const s = Math.min(.34, Math.abs(v) / 2400);
  put(x, 1 + .2 * L + s, 1 + .34 * L - s * .3); swell(Math.max(0, L));
  raf = requestAnimationFrame(frame);
}
const cellOf = cx => Math.max(0, Math.min(N - 1, Math.floor((cx - left) / cell)));
function aim(cx) {
  const max = (N - 1) * cell, raw = cx - left - cell / 2;
  tx = raw < 0 ? raw * .28 : raw > max ? max + (raw - max) * .28 : raw; // past either end it resists
  const i = cellOf(cx); if (i !== over) { if (over >= 0) { sfx('tick'); navigator.vibrate?.(5); } over = i; links.forEach((a, j) => a.toggleAttribute('data-over', j === i)); }
  if (calm()) { x = i * cell; put(x); }
}
function lift(e) {
  if (!hold || hold.on) return; hold.on = true; nav.setAttribute('data-hold', ''); still(); measure();
  x = at * cell; v = 0; over = -1; aim(along(e)); gap = x - tx;
  if (!calm()) { last = performance.now(); raf ||= requestAnimationFrame(frame); }
}
nav.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button) return;
  measure(); try { nav.setPointerCapture(e.pointerId); } catch { /* an old browser: the gesture still works inside the bar */ }
  hold = { id: e.pointerId, x0: along(e), on: false, e, timer: setTimeout(() => lift(hold.e), 170) };
});
nav.addEventListener('pointermove', e => {
  if (!hold || e.pointerId !== hold.id) return; hold.e = e;
  if (!hold.on && Math.abs(along(e) - hold.x0) > 7) lift(e);
  if (hold.on) aim(along(e));
});
function end(e) {
  if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; clearTimeout(h.timer); cancelAnimationFrame(raf); raf = 0;
  if (e.type === 'pointercancel') return rest(at, h.on);
  const i = cellOf(along(e)), a = links[i], same = a.hasAttribute('aria-current') && location.hash === a.getAttribute('href');
  rest(i, true);
  if (same) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  // the lens is already on its way when the page is drawn
  else requestAnimationFrame(() => { location.hash = a.getAttribute('href'); });
}
nav.addEventListener('pointerup', end); nav.addEventListener('pointercancel', end);
// the pointer is handled above; a click from the keyboard or a screen reader still follows the link
nav.addEventListener('click', e => { if (e.detail || e.pointerType) e.preventDefault(); }, true);
nav.addEventListener('contextmenu', e => e.preventDefault());
nav.addEventListener('dragstart', e => e.preventDefault());
nav.addEventListener('keydown', e => {
  const i = links.indexOf(document.activeElement), d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
  if (i >= 0 && d) { e.preventDefault(); links[(i + d + N) % N].focus(); }
});
addEventListener('resize', () => { measure(); if (placed && !hold) rest(at, false); else x = tx = at * cell; });
