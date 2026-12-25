// Every button, link and switch goes down when it is touched and springs back when it is let go, however short the touch. A browser on a
// phone shows a press (:active) only after a tenth of a second, so a quick tap showed nothing. Here the pressed one gets the class "dn",
// which the style sheets treat exactly like :active, and keeps it long enough to be seen. A touch that turns into a scroll takes it off.
const WHAT = 'button,a[href],summary,[role=button],[role=switch],[role=tab],[role=radio],label.press', WAIT = 40, SEEN = 120;
let el = null, at = 0, timer = 0;
const down = x => { x.classList.add('dn'); at = performance.now(); };
const up = x => x.classList.remove('dn');
function drop() { clearTimeout(timer); if (el) up(el); el = null; }
addEventListener('pointerdown', e => {
  drop(); if (!e.isPrimary || e.button) return; const x = e.target.closest?.(WHAT); if (!x || x.disabled || x.getAttribute('aria-disabled') === 'true') return;
  // a finger may be starting to scroll: wait a moment so that a list does not blink under it. A mouse never is.
  el = x; at = 0; if (e.pointerType === 'touch') timer = setTimeout(() => el === x && down(x), WAIT); else down(x);
}, { capture: true, passive: true });
addEventListener('pointerup', () => { if (!el) return; clearTimeout(timer); const x = el; el = null; if (!at) down(x); setTimeout(up, Math.max(0, SEEN - (performance.now() - at)), x); }, { capture: true, passive: true });
addEventListener('pointercancel', drop, { capture: true, passive: true });
addEventListener('pointermove', e => { if (el && e.isPrimary && !el.matches('.tile,.stop')) { const r = el.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) drop(); } }, { capture: true, passive: true });
