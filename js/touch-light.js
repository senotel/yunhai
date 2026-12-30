// A switch can be slid as well as tapped. (The light that used to appear under a finger is gone: it kept the button's old size while the button
// went down, and stood around it as a second ring.)
// The knob goes with the finger over its 20 px and stays on the side it is let go on. A tap still flips it.
let k = null;
addEventListener('pointerdown', e => { const b = e.isPrimary && !e.button && e.target.closest?.('[role=switch]'), s = b && b.querySelector('.switch'); k = s ? { b, s, x: e.clientX, at: b.getAttribute('aria-checked') === 'true' ? 20 : 0, on: false } : null; }, { passive: true });
addEventListener('pointermove', e => { if (!k || !e.isPrimary) return; const d = e.clientX - k.x; if (!k.on && Math.abs(d) < 5) return; k.on = true; k.now = Math.max(0, Math.min(20, k.at + d)); k.s.dataset.hold = ''; k.s.style.setProperty('--kx', Math.min(14, k.now) + 'px'); }, { passive: true });
const done = e => {
  if (!k) return; const { b, s, at, on, now } = k; k = null; if (!on) return; delete s.dataset.hold; s.style.removeProperty('--kx');
  const kill = c => { if (c.isTrusted) { c.stopPropagation(); c.preventDefault(); } }; addEventListener('click', kill, true); setTimeout(() => removeEventListener('click', kill, true), 80);   // the one click below is the only one
  if (e.type === 'pointerup' && (now > 10) !== (at > 10)) b.click();
};
addEventListener('pointerup', done); addEventListener('pointercancel', done);
