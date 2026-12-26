// A number on a tab is a promise: the same red number stands on the one control that clears it. That
// control is the first thing on the page the tab opens. show(tab, n): on the tabs. bdg(n): the number for a control.
import { $, esc } from './core.js';
const text = n => n > 99 ? '99+' : String(n);
export const bdg = n => n ? `<em class="bdg num" aria-hidden="true">${text(n)}</em>` : '';
export function show(tab, n) {
  const a = $(`#tabs a[data-i=${tab}]`); if (!a) return; let b = $('.bdg', a);
  if (!n) { b?.remove(); a.removeAttribute('aria-description'); return; }
  if (!b) { a.insertAdjacentHTML('beforeend', bdg(n)); b = $('.bdg', a); } b.textContent = text(n); a.setAttribute('aria-description', `${n} waiting`);
}
