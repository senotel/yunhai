// Natural Speech as the learner meets it: its name and a switch (under the unit's name and in Settings). Off, the knob holds a flat line; on, the line speaks.
// The switch follows a finger that slides it. Turning it on lets the light gather, and one short line says what it does
import { state, setOption } from './store.js';
import { sfx } from './sfx.js';
import { natural } from './natural.js';
import { notice, hideNotice } from './notice.js';
import { $, $$ } from './core.js';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
const NAME = ['Natural', 'Speech'].map((w, k) => `<span>${[...w].map((c, i) => `<i style="--i:${i + k * 8}">${c}</i>`).join('')}</span>`).join(' ');
const KNOB = `<i class="nsw" aria-hidden="true"><i class="nst"></i><i class="nsk">${[0, 1, 2, 3, 4].map(i => `<i style="--i:${i}"></i>`).join('')}</i></i>`;
// --ph: the light on the edge keeps its place in its round when the page around it is drawn again
export const natBtn = () => `<button class="natb" role="switch" aria-checked="${natural()}" aria-label="Natural Speech" style="--ph:${-Math.round(performance.now() % 9000)}ms"><i class="natr" aria-hidden="true"></i><b aria-hidden="true">${NAME}</b>${KNOB}</button>`;
const paint = on => $$('.natb').forEach(b => b.setAttribute('aria-checked', on));
const tell = on => document.dispatchEvent(new CustomEvent('yunhai-nat', { detail: on }));
let turn = 0;
// The knob goes over at the first touch. Then the whole thing trembles while the light gathers, lets go, and only after that the road grows its extra stops
async function on(b) {
  const mine = ++turn; setOption('nat', true); paint(true);
  if (!calm()) { b.classList.add('natgo'); sfx('charge'); await wait(560); b.classList.remove('natgo'); if (mine !== turn) return; b.classList.add('natup'); }
  sfx('medal'); notice('<p><b>Lessons now add how people really talk</b></p>'); await wait(calm() ? 0 : 900); b.classList.remove('natup'); if (mine === turn) tell(true);
}
function off(b) { ++turn; setOption('nat', false); b.classList.remove('natgo', 'natup'); hideNotice(); paint(false); sfx('tap'); tell(false); }
let slid = 0;
document.addEventListener('click', e => { const b = e.target.closest?.('.natb'); if (!b) return; if (performance.now() - slid < 400) return; natural() ? off(b) : on(b); });
document.addEventListener('pointerdown', e => {
  const s = !e.button && e.target.closest?.('.nsw'), b = s && s.closest('.natb'); if (!b) return; const x0 = e.clientX, W = s.offsetWidth - $('.nsk', s).offsetWidth - 8, from = natural() ? 1 : 0; let at = from, drag = false;
  const move = m => { const dx = m.clientX - x0; if (!drag && Math.abs(dx) < 5) return; if (!drag) { drag = true; try { s.setPointerCapture(m.pointerId); } catch { /* the finger is gone */ } } at = Math.max(0, Math.min(1, from + dx / W)); s.style.setProperty('--at', at); s.classList.add('held'); };
  const up = () => { for (const [k, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) removeEventListener(k, f); s.classList.remove('held'); s.style.removeProperty('--at'); if (!drag) return; slid = performance.now(); if (at > .5 !== !!from) from ? off(b) : on(b); };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
