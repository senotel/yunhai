// A clearing: one full screen inside the live sky of the introduction (js/sky.js), by day or by night. The short scenes of js/then.js,
// js/out.js and js/minute.js happen in it. veil() opens one; the scene fills `set`, waits for `go`, wipes with `fog`, and ends with close().
// Closing by the cross, Back or Escape rejects nothing: `gone` simply resolves, and whoever opened it goes on.
import { icon } from './icons.js';
import { stop } from './audio.js';
import { sky } from './sky.js';
import { esc } from './core.js';
export const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const pause = ms => new Promise(r => setTimeout(r, still() ? Math.min(ms, 120) : ms));
export function veil({ label, cover = .75, cls = '', bar = 0 }) {
  const root = document.createElement('div'); root.className = 'opn vl ' + cls; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', label);
  root.innerHTML = `<header><button class="op-x" aria-label="Close">${icon('x')}</button>${bar ? '<i class="vl-bar"><b></b></i>' : ''}</header><div class="vl-st"></div><footer></footer>`;
  const was = document.activeElement; document.body.append(root); document.documentElement.classList.add('yr-open'); root.focus({ preventScroll: true });
  const $ = (q, e = root) => e.querySelector(q), stage = $('.vl-st'), foot = $('footer'), S = sky(root); S.set({ cover }); let over = false, n = 0, ok; const gone = new Promise(r => { ok = r; });
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); V.close(); } else if (e.key === 'Tab') { const f = [...root.querySelectorAll('button:not(:disabled),a[href]')].filter(b => b.offsetParent); const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0)?.focus(); } } };
  document.addEventListener('keydown', key, true);
  const V = { root, stage, foot, S, gone, $, over: () => over,
    // the words of the last scene drift off, the new ones come out of the mist. A scene that was closed never goes on
    async set(html) { if (bar) $('.vl-bar b').style.transform = `scaleX(${n++ / bar})`; const old = stage.firstElementChild; foot.replaceChildren(); if (old) { old.classList.add('vl-by'); await pause(230); } if (over) await new Promise(() => {}); if (old) S.heal(); stage.innerHTML = `<div class="vl-sc">${html}</div>`; return stage.firstElementChild; },
    go: (...labels) => new Promise(r => { foot.replaceChildren(...labels.map((l, i) => { const b = document.createElement('button'); b.className = 'btn ' + (i ? 'soft' : 'main'); b.textContent = l; b.onclick = () => over || r(i); return b; })); }),
    close() { if (over) return; over = true; stop(); document.removeEventListener('keydown', key, true); removeEventListener('yh:nav', V.close); root.classList.add('bye'); setTimeout(() => { S.off(); root.remove(); if (!document.querySelector('.yr,.opn')) document.documentElement.classList.remove('yr-open'); was?.isConnected && was.focus?.({ preventScroll: true }); ok(); }, still() ? 0 : 380); } };
  $('.op-x').onclick = V.close; addEventListener('yh:nav', V.close); return V;   // another page opens: this does not stay lying over it
}
