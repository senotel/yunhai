// One motion language for things that are not dragged. Sheets, pickers and the answer sheet use the spring in js/sheet-drag.js;
// what is here is for content that arrives. Only transform and opacity move, everything is short, and nothing overshoots.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const EASE = 'cubic-bezier(.22,1,.36,1)';
let last = -1;
// A page arrives after a tab change. Its parts come in from the side the tab lies on, a few pixels and a fade, so the tabs read as places
// beside one another. A part that holds glass only slides (a fade would switch its blur off for a moment); a part that holds something
// pinned to the screen is left alone (a transform would unpin it while it runs).
export function arrive(root) {
  const i = [...document.querySelectorAll('#tabs a')].findIndex(a => a.hasAttribute('aria-current')), dir = last < 0 || i === last ? 0 : i > last ? 1 : -1; last = i;
  const page = root.firstElementChild; if (!page || calm() || !page.animate) return;
  const from = dir ? `translate3d(${dir * 14}px,0,0)` : 'translate3d(0,8px,0)', run = []; let n = 0;
  for (const el of page.children) {
    if (n > 7) break; if (el.matches('.tohere,.pf,.dendf,.foot,.course,dialog') || el.querySelector('.tohere,.pf,.dendf,.foot,.course')) continue;
    const glass = el.matches('.glass,.lens,.hud') || el.querySelector('.glass,.lens,.orbplay,.now,.duecard');
    const a = el.animate(glass ? [{ transform: from }, { transform: 'none' }] : [{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, delay: Math.min(n, 4) * 10, easing: EASE, fill: 'backwards' }); a.pause(); run.push(a); n++;
  }
  // Drawing a new page can take a few frames on a phone. The parts wait at their start until the page has been drawn once, and only then
  // move, so the motion is seen from its beginning and never starts half way.
  requestAnimationFrame(() => requestAnimationFrame(() => run.forEach(a => a.play())));
}
