// A card that drops in at the top, says what was just switched on, and leaves with a swipe up, left or right. It stays while it is held.
import { icon } from './icons.js';
import { spring, project, rubber, tracker } from './sheet-drag.js';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, STAY = 14000;
let box = null, bye = null;
export function notice(html, act, onAct) {
  bye?.(); const b = document.createElement('div'); box = b; b.className = 'ntc'; b.setAttribute('role', 'status');
  b.innerHTML = `${html}${act ? `<button class="btn soft ntc-go">${act}</button>` : ''}<button class="ntc-x" aria-label="Close">${icon('x')}</button>`;
  document.body.append(b);
  let x = 0, y = 0, sp = null, t = 0, moved = false, gone = false; const put = () => { b.style.translate = `${x}px ${y}px`; };
  const out = (ax, v = 0) => { if (gone) return; gone = true; clearTimeout(t); sp?.stop(); if (box === b) { box = null; bye = null; } const from = ax === 'x' ? x : y, to = ax === 'x' ? Math.sign(x + v / 9 || 1) * (innerWidth + 40) : -b.offsetHeight - 60;
    b.style.pointerEvents = 'none'; if (calm()) return b.remove(); sp = spring({ from, to, v, k: 260, tick: q => { ax === 'x' ? x = q : y = q; put(); }, over: q => Math.abs(q) >= Math.abs(to) - 2, done: () => b.remove() }); };
  const wait = () => { clearTimeout(t); t = setTimeout(() => out('y'), STAY); }; bye = () => out('y'); wait();
  if (!calm()) { y = -b.offsetHeight - 40; put(); sp = spring({ from: y, to: 0, k: 240, zeta: .82, tick: q => { y = q; put(); } }); }
  b.onpointerdown = e => {
    if (e.button || gone) return; clearTimeout(t); sp?.stop(); moved = false; const x0 = e.clientX - x, y0 = e.clientY - y, sx = e.clientX, sy = e.clientY, tx = tracker(), ty = tracker(); let ax = '';
    const move = m => { const dx = m.clientX - sx, dy = m.clientY - sy; if (!ax) { if (Math.hypot(dx, dy) < 7) return; ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; moved = true; b.setPointerCapture(e.pointerId); }
      tx.add(m.clientX); ty.add(m.clientY); if (ax === 'x') x = m.clientX - x0; else { const q = m.clientY - y0; y = q > 0 ? rubber(q, 90) : q; } put(); };
    const up = () => { b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up);
      const v = !ax ? 0 : ax === 'x' ? tx.v() : ty.v(), end = (ax === 'x' ? x : y) + project(v);
      if (ax === 'x' && Math.abs(end) > b.offsetWidth * .36) return out('x', v); if (ax === 'y' && end < -34) return out('y', v);
      const a = ax || 'y'; sp = spring({ from: a === 'x' ? x : y, to: 0, v, zeta: .85, tick: q => { a === 'x' ? x = q : y = q; put(); } }); wait(); setTimeout(() => { moved = false; }, 60); };
    b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  };
  b.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; return; } if (e.target.closest('.ntc-x')) out('y'); else if (e.target.closest('.ntc-go')) { out('y'); onAct(); } }, true);
}
export const hideNotice = () => bye?.();
addEventListener('hashchange', () => { if (!box?.dataset.keep) hideNotice(); });
