// Natural Speech as the learner meets it: its name and a switch (under the unit's name and in Settings). Off, the knob holds a flat line; on, the line speaks.
// The switch follows a finger that slides it. Turning it on only lights it up
import { state, setOption } from './store.js';
import { sfx } from './sfx.js';
import { natural } from './natural.js';
import { notice, hideNotice } from './notice.js';
import { $, $$ } from './core.js';
const NAME = ['Natural', 'Speech'].map((w, k) => `<span>${[...w].map((c, i) => `<i style="--i:${i + k * 8}">${c}</i>`).join('')}</span>`).join(' ');
const KNOB = `<i class="nsw" aria-hidden="true"><i class="nst"></i><i class="nsk">${[0, 1, 2, 3, 4].map(i => `<i style="--i:${i}"></i>`).join('')}</i></i>`;
export const natBtn = () => `<button class="natb" role="switch" aria-checked="${natural()}" aria-label="Natural Speech"><i class="natr" aria-hidden="true"></i><b aria-hidden="true">${NAME}</b>${KNOB}</button>`;
let still = 0;
const paint = on => { const all = $$('.natb'); all.forEach(b => { b.classList.remove('natmove'); b.offsetWidth; b.classList.add('natmove'); b.setAttribute('aria-checked', on); }); clearTimeout(still); still = setTimeout(() => all.forEach(b => b.classList.remove('natmove')), 1150); };
const tell = on => document.dispatchEvent(new CustomEvent('yunhai-nat', { detail: on }));
// The knob glides over and the light spreads from it across the button. The road grows its extra stops, and one short line says what it does. (The big effects are kept for the goal in the introduction)
function on() { setOption('nat', true); paint(true); sfx('tap'); notice('<p><b>Lessons now add how people really talk</b></p>'); tell(true); }
function off() { setOption('nat', false); hideNotice(); paint(false); sfx('tap'); tell(false); }
let slid = 0;
document.addEventListener('click', e => { const b = e.target.closest?.('.natb'); if (!b) return; if (performance.now() - slid < 400) return; natural() ? off() : on(); });
document.addEventListener('pointerdown', e => {
  const s = !e.button && e.target.closest?.('.nsw'), b = s && s.closest('.natb'); if (!b) return; const x0 = e.clientX, W = s.offsetWidth - $('.nsk', s).offsetWidth - 8, from = natural() ? 1 : 0; let at = from, drag = false;
  const move = m => { const dx = m.clientX - x0; if (!drag && Math.abs(dx) < 5) return; if (!drag) { drag = true; try { s.setPointerCapture(m.pointerId); } catch { /* the finger is gone */ } } at = Math.max(0, Math.min(1, from + dx / W)); s.style.setProperty('--at', at); s.classList.add('held'); };
  const up = () => { for (const [k, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) removeEventListener(k, f); s.classList.remove('held'); s.style.removeProperty('--at'); if (!drag) return; slid = performance.now(); if (at > .5 !== !!from) from ? off() : on(); };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
