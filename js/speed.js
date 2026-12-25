// The voice speed: a deep capsule of clear glass with a lens to take hold of. Held, the lens lifts out of the glass and stays exactly under
// the finger; the marks rise as it passes, each one is felt and heard; let go, it springs to the nearest mark and the sample is played.
// A tap anywhere sends it there. Arrow keys work too. Only transform and opacity change while it moves.
import { state, setOption } from './store.js';
import { sfx } from './sfx.js';
export const LOW = .7, HIGH = 1.3, STEP = .05, N = Math.round((HIGH - LOW) / STEP);
export const stepOf = v => Math.max(0, Math.min(N, Math.round(((+v || 1) - LOW) / STEP))), valueOf = i => +(LOW + i * STEP).toFixed(2);
export const speedNow = () => valueOf(stepOf(state.opt.speed)), speedText = v => String(v).replace(/^(\d)$/, '$1.0') + '×';
export const speedHTML = () => { const v = speedNow(); return `<div class="spd" role="slider" tabindex="0" aria-label="Voice speed" aria-valuemin="${LOW}" aria-valuemax="${HIGH}" aria-valuenow="${v}" aria-valuetext="${v} times" style="--i:${stepOf(v)}"><span class="spm" aria-hidden="true">${'<i></i>'.repeat(N + 1)}</span><i class="spl" aria-hidden="true"><b class="num">${speedText(v)}</b></i></div>`; };

let g = null;
const parts = el => ({ lens: el.querySelector('.spl'), num: el.querySelector('b'), marks: [...el.querySelectorAll('.spm i')] });
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.hasAttribute('data-calm');
// the marks near the lens stand taller, like grass around a stone; calm phones see them only light up
function rise(p, f) { p.marks.forEach((m, i) => { const d = Math.abs(i - f), k = Math.max(0, 1 - d / 3.4); m.style.transform = still() ? '' : `scaleY(${(1 + k * k * 1.5).toFixed(3)})`; m.classList.toggle('in', i <= f); }); }
function show(el, p, i) { const v = valueOf(i); p.num.textContent = speedText(v); el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', v + ' times'); }
function settle(el, p, i) { p.lens.style.transform = ''; el.style.setProperty('--i', i); rise(p, i); show(el, p, i); }
function save(el, i, from) { if (i === from) return; setOption('speed', valueOf(i)); el.dispatchEvent(new CustomEvent('speed', { bubbles: true })); }
export const paintSpeed = root => root.querySelectorAll?.('.spd').forEach(el => settle(el, parts(el), stepOf(state.opt.speed)));

addEventListener('pointerdown', e => {
  const el = e.target.closest?.('.spd'); if (!el || !e.isPrimary || e.button) return;
  const p = parts(el), r = el.getBoundingClientRect(), w = p.lens.offsetWidth, pad = 5, i = stepOf(state.opt.speed), run = r.width - 2 * pad - w;
  const x = pad + run * i / N, on = e.clientX - r.left >= x - 6 && e.clientX - r.left <= x + w + 6;
  g = { id: e.pointerId, el, p, l: r.left, pad, run, x0: e.clientX, y0: e.clientY, grab: on ? e.clientX - r.left - x : w / 2, on, from: i, i, v: 0, px: e.clientX, t: e.timeStamp };
  try { el.setPointerCapture(e.pointerId); } catch { /* still works while the finger stays on it */ }
  el.classList.add('hold'); if (on) sfx('tap');
});
addEventListener('pointermove', e => {
  if (!g || e.pointerId !== g.id) return;
  if (!g.moved && Math.abs(e.clientX - g.x0) < 4) return; if (!g.moved) { g.moved = true; g.el.classList.add('slide'); }
  let q = e.clientX - g.l - g.pad - g.grab; const over = q < 0 ? q : q > g.run ? q - g.run : 0; q = Math.max(0, Math.min(g.run, q)) + Math.sign(over) * Math.min(9, Math.sqrt(Math.abs(over)) * 1.3);   // past the end it gives a little, like a spring
  const dt = Math.max(1, e.timeStamp - g.t); g.v = g.v * .6 + (e.clientX - g.px) / dt * .4; g.px = e.clientX; g.t = e.timeStamp;
  const s = still() ? 0 : Math.min(.1, Math.abs(g.v) * .07), f = Math.max(0, Math.min(N, q / g.run * N)), k = Math.round(f);
  g.p.lens.style.transform = `translate3d(${(q - g.run * g.from / N).toFixed(1)}px,0,0) scale(${(1.08 + s).toFixed(3)},${(1.12 - s).toFixed(3)})`; rise(g.p, f);
  if (k !== g.i) { g.i = k; show(g.el, g.p, k); sfx('tick'); try { navigator.vibrate?.(4); } catch { /* not allowed here */ } }
}, { passive: true });
const end = e => {
  if (!g || e.pointerId !== g.id) return; const was = g; g = null; let i = was.i;
  if (!was.moved && e.type === 'pointerup' && !was.on) { i = Math.max(0, Math.min(N, Math.round((e.clientX - was.l - was.pad - was.grab) / was.run * N))); if (i !== was.from) sfx('tap'); }
  if (e.type === 'pointercancel') i = was.from;
  was.el.classList.remove('hold', 'slide'); void was.el.offsetWidth; settle(was.el, was.p, i); save(was.el, i, was.from);
};
addEventListener('pointerup', end); addEventListener('pointercancel', end);
addEventListener('keydown', e => {
  const el = e.target.closest?.('.spd'); if (!el) return; const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], from = stepOf(state.opt.speed);
  if (!d && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault(); const i = e.key === 'Home' ? 0 : e.key === 'End' ? N : Math.max(0, Math.min(N, from + d));
  if (i !== from) { sfx('tick'); settle(el, parts(el), i); save(el, i, from); }
});
