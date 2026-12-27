// A second tap that lands just as the screen changes was meant for what stood there before: a double tap on Continue must not skip a
// question. Whoever puts new buttons under the finger calls settled(); a tap that began before that does nothing, nor does one in the
// blink after it at the very place of the tap before. A quick tap anywhere else is meant, and works.
const BLINK = 260, SPOT = 36; let at = -1e9, down = -1e9, x = -1e4, y = -1e4, near = false;
export const settled = () => { at = performance.now(); };
// t: when the click arrives, d: when its finger came down, s: when the screen changed, n: whether the tap before was at the same place.
// A click from a key or from code has no fresh finger.
export const tooSoon = (t, d, s, n = true) => t - d < 1000 && t > s && d < s + (n ? BLINK : 0) && t - s < 1300;
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('pointerdown', e => { near = Math.hypot(e.clientX - x, e.clientY - y) < SPOT; x = e.clientX; y = e.clientY; down = performance.now(); }, true);
  window.addEventListener('click', e => { if ((e.isTrusted || e.seen) && !e.target.closest?.('.hop') && tooSoon(performance.now(), down, at, near)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
