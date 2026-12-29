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
// A line under mist, every character on its own. thin: it can almost be read
export const fogHtml = (zh, cls = '') => `<button class="vl-fog ${cls}" lang="zh-CN" style="--n:${Math.min(11, Math.max(3, [...zh].length))}" aria-label="Clear the line">${[...zh].map(c => /[，。！？、]/.test(c) ? `<b class="vl-pu">${c}</b>` : `<b>${esc(c)}</b>`).join('')}<i class="vl-fing"></i></button>`;
// The finger clears it, character by character; a tap, Enter or Space clears all of it. need: how much is enough
export const wipe = (V, fog, need = .72) => new Promise(done => {
  const cs = [...fog.querySelectorAll('b')], seen = cs.map(() => 0); let from = null, far = 0, ended = false;
  const all = () => { if (ended) return; ended = true; V.root.onpointerdown = V.root.onpointermove = V.root.onpointerup = V.root.onpointercancel = null; cs.forEach(c => c.style.setProperty('--c', 1)); fog.classList.add('vl-ok'); const b = fog.getBoundingClientRect(); for (let i = 0; i < 5; i++) V.S.wipe(b.left + b.width * (.1 + .2 * i), b.top + b.height / 2, Math.max(60, b.width * .28)); navigator.vibrate?.(10); done(); };
  const rub = e => { if (!from) return; far = Math.max(far, Math.hypot(e.clientX - from[0], e.clientY - from[1])); V.S.wipe(e.clientX, e.clientY, 60); fog.classList.add('vl-by1'); cs.forEach((c, i) => { const b = c.getBoundingClientRect(); if (Math.hypot(b.left + b.width / 2 - e.clientX, (b.top + b.height / 2 - e.clientY) * .7) < Math.max(46, b.width * .8)) { seen[i] = Math.min(1, seen[i] + .2); c.style.setProperty('--c', seen[i]); } }); if (seen.reduce((a, b) => a + b, 0) >= cs.length * need) all(); };
  V.root.onpointerdown = e => { if (e.target.closest('header,footer')) return; from = [e.clientX, e.clientY]; far = 0; rub(e); }; V.root.onpointermove = rub;
  V.root.onpointerup = e => { const tap = from && far < 8 && e.target.closest('.vl-fog') === fog; from = null; if (tap) all(); }; V.root.onpointercancel = () => { from = null; };
  fog.onclick = e => { if (e.detail === 0) all(); }; setTimeout(() => { if (!ended && seen.every(x => !x)) fog.classList.add('vl-hint'); }, 1100);
});
