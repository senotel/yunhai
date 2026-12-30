// Every button, link and switch goes down the instant it is touched and springs back when it is let go, however short the touch. A
// browser on a phone shows a press (:active) only after a tenth of a second, so a quick tap showed nothing. Here the pressed one gets
// the class "dn", which the style sheets treat exactly like :active, and shrinks by an animation of its own, so no style can weaken it.
// A tap that leaves the page or closes a sheet waits until the press has been seen (SEEN from the touch), then does its work: before,
// "Leave for now" was gone before it could go down. A touch that turns into a scroll takes the press off.
const WHAT = 'button,a[href],summary,[role=button],[role=switch],[role=tab],[role=radio],label.press', WAIT = 45, SEEN = 95;
const ROW = 'li>a,li>button,li>div>a,.cocard,.stop,summary', OWN = '.tile,.stop,.cohold,.spd,.word,.tch-drop,.tch-line,.tch-puff';   // ROW: long lists under a scrolling thumb. OWN: moved by code of their own.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let el = null, at = 0, timer = 0, last = null, lastAt = 0, drawn = false;
// a busy phone may skip pictures: the press counts as seen only once one was drawn with the button well down
const watch = t0 => { drawn = false; const f = () => { if (t0 !== lastAt) return; if (performance.now() - t0 > 40) requestAnimationFrame(() => { if (t0 === lastAt) drawn = true; }); else requestAnimationFrame(f); }; requestAnimationFrame(f); };
const moving = new WeakMap();
// the shrink is about the same number of points on any button, so a small one and a wide one feel equally deep
const depth = x => { const w = Math.max(x.offsetWidth || 44, 44); return Math.min(.96, Math.max(.9, 1 - 17 / w)); };
// A row with something of its own beside it (a star, a tick) is two controls on one line. Press the row and the whole line goes down, never
// just the part that is the link. A control that is drawn as a button of its own moves alone.
const bare = x => { const s = getComputedStyle(x); return s.boxShadow === 'none' && s.backgroundImage === 'none' && /^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor); };
export function face(x) {
  const li = x.closest('.nodes>li,.costages>li,.zlist>li'); if (li && !x.matches('.star,.ck,.ib,.rm,.grip,.dheart,.step3 button') && x.offsetWidth > li.offsetWidth * .45) return li.parentElement.childElementCount === 1 && li.parentElement.offsetHeight < li.offsetHeight + 28 ? li.parentElement : li;   // a row is one button: all of it goes down, and a row alone in its card takes the card with it
  const p = x.parentElement; if (!p || p.matches('body,main,.page,.seg,p,header,nav') || !p.childElementCount || x.matches('.btn,.bgx')) return x;
  const a = x.getBoundingClientRect(), b = p.getBoundingClientRect();
  return a.width > b.width * .45 && a.width < b.width - 8 && b.height < a.height * 1.5 && b.height < 200 && bare(x) ? p : x;
}
const faces = new WeakMap();
function down(b) {
  const x = faces.get(b)?.contains(b) && faces.get(b) !== b ? faces.get(b) : face(b); faces.set(b, x); if (x !== b) x.classList.add('dnr');
  b.classList.add('dn'); at = lastAt = performance.now(); last = b; watch(at); if (b.matches(OWN) || calm() || !x.animate) return;
  const from = moving.get(x) ? getComputedStyle(x).scale : '1'; moving.get(x)?.cancel();
  const a = x.animate({ scale: [from === 'none' ? '1' : from, String(depth(x))] }, { duration: 55, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'forwards' }); a.startTime = performance.now(); moving.set(x, a);   // its clock starts at the touch, not at the next picture
}
function up(b) {
  const x = faces.get(b) || b; b.classList.remove('dn'); x.classList.remove('dnr'); const a = moving.get(x); if (!a) return; moving.delete(x); const s = getComputedStyle(x).scale; a.cancel(); if (!x.isConnected || s === 'none') return;
  const c = x.animate({ scale: [s, x === b ? '1.022' : '1.006', '.996', '1'], offset: [0, .42, .74, 1] }, { duration: 340, easing: 'cubic-bezier(.3,.7,.4,1)' }); moving.set(x, c); c.onfinish = () => { if (moving.get(x) === c) moving.delete(x); };
}
function drop() { clearTimeout(timer); if (el) up(el); el = last = null; }
addEventListener('pointerdown', e => {
  drop(); last = null; if (!e.isPrimary || e.button) return; const x = e.target.closest?.(WHAT); if (!x || x.disabled || x.getAttribute('aria-disabled') === 'true') return;
  // in a list a finger may be starting to scroll: wait a moment there so that rows do not blink under it. Everything else answers at once.
  el = x; at = 0; if (e.pointerType === 'touch' && x.matches(ROW) && !x.matches('.btn')) timer = setTimeout(() => el === x && down(x), WAIT); else down(x);
}, { capture: true, passive: true });
addEventListener('pointerup', () => { if (!el) return; clearTimeout(timer); const x = el; el = null; if (!at) down(x); const t0 = at, free = () => { if (t0 === lastAt && !drawn && performance.now() - t0 < 350) return void setTimeout(free, 12); up(x); }; setTimeout(free, Math.max(0, SEEN + 15 - (performance.now() - at))); }, { capture: true, passive: true });
addEventListener('pointercancel', drop, { capture: true, passive: true });
addEventListener('pointermove', e => { if (el && e.isPrimary && !el.matches('.tile,.stop')) { const r = el.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) drop(); } }, { capture: true, passive: true });
// a held finger keeps the button down: the browser's own menu for links and pictures would cancel the press (a mouse keeps its menu)
let touch = false; addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; }, { capture: true, passive: true });
addEventListener('contextmenu', e => { if (touch && e.target.closest?.(WHAT)) e.preventDefault(); }, { capture: true });
// what a tap takes away or leads away from: links inside the app, and everything in a sheet
const LEAVES = 'a[href^="#"],.sheet button,.sheet a[href],[role=dialog] button,[role=dialog] a[href],.foot .btn';
addEventListener('click', e => {
  if (!e.isTrusted || !last || e.detail === 0 || e.ctrlKey || e.metaKey || e.shiftKey) return; const x = e.target.closest?.(WHAT); if (x !== last || !x.matches(LEAVES) || x.matches(OWN) || x.closest('#tabs')) return;
  const gone = () => performance.now() - lastAt; if (gone() > SEEN - 8 && drawn) return;
  e.preventDefault(); e.stopImmediatePropagation(); const t = e.target;
  const t0 = lastAt, go = () => { if (!t.isConnected) return; if (t0 === lastAt && (gone() < SEEN || !drawn && gone() < 350)) return void setTimeout(go, 12); const c = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: e.clientX, clientY: e.clientY }); c.seen = true; t.dispatchEvent(c); };
  setTimeout(go, Math.max(0, SEEN - gone()));
}, { capture: true });
