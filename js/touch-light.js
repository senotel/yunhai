// Two things a finger expects of a real object. Glass catches light where it is touched, and a switch can be slid as well as tapped.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const ON = '.btn,.glass,.round,.nodes>li,.zlist>li,.costages>li,.cocard,.choice,.opt,.tile';
let lit = null; const out = () => { const x = lit; lit = null; if (x) { x.classList.add('out'); setTimeout(() => x.remove(), 360); } };
addEventListener('pointerdown', e => {
  out(); if (!e.isPrimary || e.button || calm()) return; const b = e.target.closest?.('button,a[href],[role=button],[role=switch]'), x = b?.closest(ON); if (!x || b.disabled) return;
  const r = x.getBoundingClientRect(); if (r.height > innerHeight * .6) return; const d = lit = document.createElement('div'); d.className = 'tlight'; d.setAttribute('aria-hidden', 'true');
  d.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(x).borderRadius};--lx:${e.clientX - r.left}px;--ly:${e.clientY - r.top}px`;
  if (!x.closest('dialog')) document.body.append(d); else lit = null;   // a sheet moves with the finger: its light would be left behind
}, { passive: true });
for (const n of ['pointerup', 'pointercancel', 'scroll', 'hashchange']) addEventListener(n, out, { passive: true, capture: true });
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
