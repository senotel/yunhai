// One motion language for things that are not dragged. Sheets, pickers and the answer sheet use the spring in js/sheet-drag.js;
// what is here is for content that arrives. Only transform and opacity move, everything is short, and nothing overshoots.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const EASE = 'cubic-bezier(.22,1,.36,1)';
let last = -1;
// Two moves, and only two. A tab is a place beside this one: its page slides in a little from the side the tab lies on, whole from its first
// picture. Anything deeper comes from the right and leaves to the right again on Back, while the old page is kept as a picture under it until
// the new one is painted (View Transitions), so nobody ever sees a half drawn screen. Parts pinned to the screen stay where they are.
const PIN = '.tohere,.pf,.dendf,.foot,.course,dialog';
export function turn(draw, { deep = 0, tabs = 0 } = {}) {
  const go = () => { const runs = draw() === false ? [] : slide(document.querySelector('#main')?.firstElementChild, deep ? deep * 30 : tabs * 16); return runs; };
  if (!deep || calm() || !document.startViewTransition || document.hidden) { const r = go(); requestAnimationFrame(() => requestAnimationFrame(() => r.forEach(a => a.play()))); return; }
  let r = []; const t = document.startViewTransition(() => { r = go(); }), play = () => r.forEach(a => a.play()); t.ready.then(play, play); t.finished.catch(() => {});
}
function slide(page, x) {
  if (!page || !x || calm() || !page.animate) return [];
  return [...page.children].slice(0, 14).filter(el => !el.matches(PIN) && !el.querySelector(PIN)).map(el => { const a = el.animate([{ transform: `translate3d(${x}px,0,0)` }, { transform: 'none' }], { duration: 260, easing: EASE, fill: 'backwards' }); a.pause(); return a; });
}
// which way the tab that was opened lies from the one before it: -1, 0 or 1
export function side() { const i = [...document.querySelectorAll('#tabs a')].findIndex(a => a.hasAttribute('aria-current')), d = last < 0 || i === last ? 0 : i > last ? 1 : -1; last = i; return d; }
