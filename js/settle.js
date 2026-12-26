// A second tap that lands just as the screen changes was meant for what stood there before: a double tap on Continue must not skip a
// question. Whoever puts new buttons under the finger calls settled(); a tap that began before that, or in the blink after it, does nothing.
const BLINK = 260; let at = -1e9, down = -1e9;
export const settled = () => { at = performance.now(); };
// t: when the click arrives, d: when its finger came down, s: when the screen changed. A click from a key or from code has no fresh finger.
export const tooSoon = (t, d, s) => t - d < 1000 && t > s && d < s + BLINK && t - s < 1300;
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('pointerdown', () => { down = performance.now(); }, true);
  window.addEventListener('click', e => { if ((e.isTrusted || e.seen) && tooSoon(performance.now(), down, at)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
