// The ink that strokes are written in, for what is drawn by hand on a canvas or by the stroke writer: such a drawing does not change by itself
// when day turns to night, so it is told. It stops listening once its place on the page is gone.
export const inkNow = () => getComputedStyle(document.body).color;
export const HINT = '#e2466f';   // the stroke that is shown after a slip, clear on day and night
export function follow(el, again) {
  const mq = matchMedia('(prefers-color-scheme:dark)'), go = () => requestAnimationFrame(() => { if (el.isConnected) return again(); ob.disconnect(); mq.removeEventListener('change', go); }), ob = new MutationObserver(go);
  ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); mq.addEventListener('change', go);
}
// a stroke writer (js/hanzi-writer.js) and the place it stands in
export const followInk = (box, writer) => follow(box, () => { const c = inkNow(), w = writer(); w?.updateColor('strokeColor', c, { duration: 0 }); w?.updateColor('drawingColor', c, { duration: 0 }); });
