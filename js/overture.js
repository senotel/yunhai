// The opening of Base Camp: a film rendered in Blender (film/opening.mp4; its sources are kept out of the app), full screen, with one way out at
// the top, one way on at the end. Touch the picture to stop and go on. If it cannot play, the last frame is there with the same button: no one
// ever waits here for something that does not come.
import { icon } from './icons.js';
import { state } from './store.js';

let open = null;
export const filmOpen = () => !!open;
export function opening({ done } = {}) {
  if (open) return; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, root = document.createElement('div');
  root.className = 'opn vid'; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'An introduction to Chinese');
  root.innerHTML = `<div class="op-pic"><video playsinline webkit-playsinline preload="auto" poster="film/start.jpg" src="film/opening.mp4" disablepictureinpicture disableremoteplayback></video></div><i class="op-load" aria-hidden="true"></i><button class="op-play" aria-label="Play">${icon('play')}</button><button class="op-x" aria-label="Close">${icon('x')}</button><button class="btn main op-go">Begin</button>`;
  document.body.append(root); document.documentElement.classList.add('yr-open'); const $ = q => root.querySelector(q), v = $('video'); let over = false, late = 0, mine = false;
  v.muted = state.opt.sound === 'off'; const cls = (c, on) => root.classList.toggle(c, on);
  const play = () => { mine = false; cls('wait', false); return v.play().catch(e => { if (over || !v.isConnected || e.name === 'AbortError') return; cls('wait', true); }); };
  const fin = () => { clearTimeout(late); cls('busy', false); cls('fin', true); }, still = () => { v.remove(); $('.op-pic').innerHTML = '<img src="film/end.jpg" alt="">'; cls('wait', false); fin(); };
  // slow to arrive: a quiet ring after a moment, and after eight seconds the way on, film or no film
  const slow = () => { clearTimeout(late); late = setTimeout(() => { cls('busy', true); late = setTimeout(() => cls('fin', true), 7000); }, 900); };
  for (const x of ['waiting', 'stalled']) v.addEventListener(x, () => { if (!v.ended && v.readyState < 3) slow(); });
  for (const x of ['playing', 'timeupdate']) v.addEventListener(x, () => { clearTimeout(late); cls('busy', false); if (v.duration && v.currentTime > v.duration - 1.6) cls('fin', true); else if (!v.paused) cls('fin', false); });
  v.addEventListener('ended', fin); v.addEventListener('error', still);
  $('.op-pic').onclick = () => { if (v.ended || !v.isConnected) return; if (v.paused) play(); else { mine = true; v.pause(); cls('wait', true); } }; $('.op-play').onclick = play;
  const vis = () => { if (document.hidden) v.pause(); else if (!mine && !v.ended && !root.classList.contains('wait')) play(); };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); } else if (e.key === ' ' && e.target === root) { e.preventDefault(); $('.op-pic').onclick(); } };
  const close = finished => { if (over) return; over = true; clearTimeout(late); v.pause(); document.removeEventListener('visibilitychange', vis); document.removeEventListener('keydown', key, true); root.classList.add('bye'); setTimeout(() => { v.removeAttribute('src'); v.load(); root.remove(); open = null; if (!document.querySelector('.yr,.opn')) document.documentElement.classList.remove('yr-open'); }, 420); done?.(finished); };
  document.addEventListener('visibilitychange', vis); document.addEventListener('keydown', key, true); $('.op-x').onclick = () => close(false); $('.op-go').onclick = () => close(true); root.focus({ preventScroll: true });
  slow(); if (calm) { clearTimeout(late); cls('wait', true); } else play();
  return open = { close: () => close(false) };
}
export const closeOpening = () => open?.close();
