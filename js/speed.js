// The voice speed: you hold the voice itself. The capsule shows the sound wave of the sample sentence and a lens of clear glass on it.
// Slide, and the wave opens out or draws together around the finger exactly as much as the speech will: slow is wide, fast is tight.
// Under the lens the wave stands taller. Every step is felt and heard, 1.0 more firmly. Let go, and the sentence is said while the wave
// runs through the glass at that speed. A tap anywhere sends the lens there. Arrow keys work too.
import { state, setOption } from './store.js';
import { sfx } from './sfx.js';
export const LOW = .7, HIGH = 1.3, STEP = .05, N = Math.round((HIGH - LOW) / STEP), PAD = 6;
export const stepOf = v => Math.max(0, Math.min(N, Math.round(((+v || 1) - LOW) / STEP))), valueOf = i => +(LOW + i * STEP).toFixed(2);
export const speedNow = () => valueOf(stepOf(state.opt.speed)), speedText = v => String(v).replace(/^(\d)$/, '$1.0') + '×';
export const speedHTML = () => { const v = speedNow(); requestAnimationFrame(wake); return `<div class="spd" role="slider" tabindex="0" aria-label="Voice speed" aria-valuemin="${LOW}" aria-valuemax="${HIGH}" aria-valuenow="${v}" aria-valuetext="${v} times" style="--i:${stepOf(v)}"><b class="num">${speedText(v)}</b><div class="spt" aria-hidden="true"><canvas></canvas><i class="spl"></i></div><i class="spn" aria-hidden="true"></i></div>`; };

/* ---------- the wave ---------- */
// 慢慢来，不着急 (Take your time, no rush): six syllables, each a swell of its own loudness and length, with a breath after the first three
const SAID = [[.27, .85], [.25, .88], [.3, .66], [.16, 0], [.14, .95], [.2, .9], [.3, .42], [.12, 0]], WHOLE = SAID.reduce((a, x) => a + x[0], 0);
const loud = t => { t = ((t % WHOLE) + WHOLE) % WHOLE; for (const [d, h] of SAID) { if (t < d) { const u = t / d; return h * Math.sin(Math.PI * u ** .72) ** .8; } t -= d; } return 0; };
const GAP = 6, waves = new WeakMap();
const wave = el => { let w = waves.get(el); if (!w) waves.set(el, w = { f: stepOf(state.opt.speed), at: .62, live: 0, tall: 0 }); return w; };
function draw(el) {
  const c = el.querySelector('canvas'), W = c.clientWidth, H = c.clientHeight; if (!W) return; const w = wave(el), d = Math.min(3, devicePixelRatio || 1);
  if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
  const x = c.getContext('2d'), half = el.querySelector('.spl').offsetWidth / 2, lens = PAD + half + (W - 2 * (PAD + half)) * w.f / N, v = LOW + w.f * STEP, n = Math.ceil(W / GAP) + 1;
  x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); x.fillStyle = getComputedStyle(el).color;
  for (let k = -n; k <= n; k++) {
    const px = lens + k * GAP; if (px < 7 || px > W - 7) continue; const far = Math.abs(px - lens) / half, in1 = Math.max(0, 1 - far ** 4);
    const grain = .8 + .2 * Math.sin((w.at + k * .021 * v) * 97), h = Math.max(3, loud(w.at + k * .021 * v) * grain * H * (.54 + (.2 + .1 * w.tall) * in1)), edge = Math.min(1, (px - 4) / 26, (W - 4 - px) / 26), bw = 2.4 + 1.1 * in1;
    x.globalAlpha = edge * (in1 > 0 ? .55 + .45 * in1 : px < lens ? .5 : .24); x.beginPath(); x.roundRect(px - bw / 2, (H - h) / 2, bw, h, bw / 2); x.fill();
  }
}
// moves only while it is held, on its way to a mark, or saying the sentence; otherwise nothing runs
function flow(el) {
  const w = wave(el); if (w.on) return; w.on = true; let t = performance.now();
  const step = now => {
    if (!el.isConnected) { w.on = false; return; } const dt = Math.min(.05, (now - t) / 1000); t = now; const held = g?.el === el;
    w.tall += ((held ? 1 : 0) - w.tall) * Math.min(1, dt * 14); if (!held) w.f += (w.to - w.f) * Math.min(1, dt * 15);
    if (w.live > 0) { w.live -= dt; w.at += dt * (LOW + w.f * STEP) * Math.min(1, w.live * 3); }
    draw(el); if (held || w.live > 0 || w.tall > .01 || Math.abs(w.f - w.to) > .004) requestAnimationFrame(step); else { w.on = false; w.f = w.to; draw(el); }
  };
  requestAnimationFrame(step);
}
let sizes = null;
function wake() {
  sizes ||= new ResizeObserver(l => l.forEach(x => draw(x.target.closest('.spd')))); document.querySelectorAll('.spd').forEach(el => { wave(el).to ??= stepOf(state.opt.speed); sizes.observe(el.querySelector('canvas')); draw(el); });
}
if (globalThis.document?.documentElement) { const again = () => requestAnimationFrame(() => document.querySelectorAll('.spd').forEach(draw)); new MutationObserver(again).observe(document.documentElement, { attributes: true }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', again); }

let g = null;
const parts = el => ({ lens: el.querySelector('.spl'), num: el.querySelector('b') });
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.hasAttribute('data-calm');
function show(el, p, i) { const v = valueOf(i); p.num.textContent = speedText(v); el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', v + ' times'); }
function settle(el, p, i) { p.lens.style.transform = ''; el.style.setProperty('--i', i); show(el, p, i); const w = wave(el); w.to = i; if (still()) { w.f = i; draw(el); } else flow(el); }
function save(el, i, from) { if (i === from) return; setOption('speed', valueOf(i)); if (!still()) { wave(el).live = WHOLE / valueOf(i); flow(el); } el.dispatchEvent(new CustomEvent('speed', { bubbles: true })); }
export const paintSpeed = root => root.querySelectorAll?.('.spd').forEach(el => settle(el, parts(el), stepOf(state.opt.speed)));

addEventListener('pointerdown', e => {
  const el = e.target.closest?.('.spd'); if (!el || !e.isPrimary || e.button) return;
  const p = parts(el), r = el.querySelector('.spt').getBoundingClientRect(), w = p.lens.offsetWidth, pad = PAD, i = stepOf(state.opt.speed), run = r.width - 2 * pad - w;
  const x = pad + run * i / N, on = e.clientX - r.left >= x - 6 && e.clientX - r.left <= x + w + 6;
  g = { id: e.pointerId, el, p, l: r.left, pad, run, x0: e.clientX, y0: e.clientY, grab: on ? e.clientX - r.left - x : w / 2, on, from: i, i, v: 0, px: e.clientX, t: e.timeStamp };
  try { el.setPointerCapture(e.pointerId); } catch { /* still works while the finger stays on it */ }
  el.classList.add('hold'); flow(el); if (on) sfx('tap');
});
addEventListener('pointermove', e => {
  if (!g || e.pointerId !== g.id) return;
  if (!g.moved && Math.abs(e.clientX - g.x0) < 4) return; if (!g.moved) { g.moved = true; g.el.classList.add('slide'); }
  let q = e.clientX - g.l - g.pad - g.grab; const over = q < 0 ? q : q > g.run ? q - g.run : 0; q = Math.max(0, Math.min(g.run, q)) + Math.sign(over) * Math.min(9, Math.sqrt(Math.abs(over)) * 1.3);   // past the end it gives a little, like a spring
  const dt = Math.max(1, e.timeStamp - g.t); g.v = g.v * .6 + (e.clientX - g.px) / dt * .4; g.px = e.clientX; g.t = e.timeStamp;
  const s = still() ? 0 : Math.min(.1, Math.abs(g.v) * .07), f = Math.max(0, Math.min(N, q / g.run * N)), k = Math.round(f);
  g.p.lens.style.transform = `translate3d(${(q - g.run * g.from / N).toFixed(1)}px,0,0) scale(${(1.06 + s).toFixed(3)},${(1.06 - s * .6).toFixed(3)})`; wave(g.el).f = f;
  if (k !== g.i) { g.i = k; show(g.el, g.p, k); sfx('tick'); try { navigator.vibrate?.(valueOf(k) === 1 ? 14 : 5); } catch { /* not allowed here */ } }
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
