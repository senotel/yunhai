// Draw a character to find it. A pad rises where the keyboard would stand; after every stroke the likeliest characters stand above it, one tap takes one.
import { $, esc } from './core.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { loadHand, match } from './draw-match.js';
import { follow } from './ink.js';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export function drawPad(btn, take) {
  const had = $('.dpad'); if (had) return had.shut();
  const box = document.createElement('section'); box.className = 'dpad'; box.setAttribute('aria-label', 'Draw a character');
  box.innerHTML = `<div class="dpc" aria-live="polite"></div><div class="dpw"><canvas></canvas><p>Draw here</p><button class="ib dpu" aria-label="Undo the last stroke" disabled>${icon('back')}</button><button class="ib dpx" aria-label="Clear the drawing" disabled>${icon('trash')}</button><button class="ib dpd" aria-label="Close the pad">${icon('down')}</button></div>`;
  btn.closest('.page').append(box); document.body.classList.add('drawing'); btn.setAttribute('aria-expanded', 'true');
  const cv = $('canvas', box), g = cv.getContext('2d'), out = $('.dpc', box), D = Math.min(3, devicePixelRatio || 1), strokes = []; let now = null, turn = 0;
  const size = () => { cv.width = cv.clientWidth * D; cv.height = cv.clientHeight * D; draw(); };
  const line = s => { g.beginPath(); g.moveTo(s[0][0] * D, s[0][1] * D); if (s.length < 2) g.lineTo(s[0][0] * D + .1, s[0][1] * D); for (let i = 1; i < s.length - 1; i++) g.quadraticCurveTo(s[i][0] * D, s[i][1] * D, (s[i][0] + s[i + 1][0]) / 2 * D, (s[i][1] + s[i + 1][1]) / 2 * D); if (s.length > 1) g.lineTo(s.at(-1)[0] * D, s.at(-1)[1] * D); g.stroke(); };
  function draw() { g.clearRect(0, 0, cv.width, cv.height); g.lineWidth = 9 * D; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = getComputedStyle(cv).color; strokes.forEach(line); if (now) line(now); }
  const find = async () => {
    const t = ++turn; box.classList.toggle('some', strokes.length > 0); $('.dpu', box).disabled = $('.dpx', box).disabled = !strokes.length; if (!strokes.length) { out.innerHTML = ''; return; }
    try { await loadHand(); } catch { if (t === turn) out.innerHTML = '<p>Connect once to draw</p>'; return; } if (t !== turn) return;
    out.innerHTML = match(strokes, 8).map(c => `<button data-c="${esc(c)}" lang="zh-CN">${esc(c)}</button>`).join('');
  };
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = e => { if (e.button || now) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* the finger is gone */ } now = [at(e)]; box.classList.add('some'); draw(); };
  cv.onpointermove = e => { if (!now) return; for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(x), q = now.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5) now.push(p); } draw(); };
  cv.onpointerup = cv.onpointercancel = () => { if (!now) return; strokes.push(now); now = null; draw(); find(); };
  $('.dpu', box).onclick = () => { strokes.pop(); draw(); find(); }; $('.dpx', box).onclick = () => { strokes.length = 0; draw(); find(); };
  out.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; strokes.length = 0; draw(); find(); sfx('tap'); take(b.dataset.c); };
  box.shut = () => { document.body.classList.remove('drawing'); btn.setAttribute('aria-expanded', 'false'); removeEventListener('resize', size); if (calm()) return box.remove(); box.style.pointerEvents = 'none'; box.animate([{ translate: '0 0' }, { translate: '0 105%' }], { duration: 220, easing: 'cubic-bezier(.4,0,.8,.4)', fill: 'forwards' }).finished.then(() => box.remove(), () => box.remove()); };
  $('.dpd', box).onclick = box.shut; addEventListener('resize', size); follow(cv, draw); addEventListener('hashchange', () => { removeEventListener('resize', size); document.body.classList.remove('drawing'); box.remove(); }, { once: true }); size();
  if (!calm()) box.animate([{ translate: '0 105%' }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.2,1,.3,1)' });
}
