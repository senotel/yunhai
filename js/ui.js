// Small pieces shared by the pages behind the tabs: the top row with Back, a question sheet, and a message with Undo.
import { icon } from './icons.js';
import { $, esc, openSheet, closeSheet } from './core.js';

// Back in the top row does what Back does everywhere: the page you were on before, as you left it (js/back.js).
addEventListener('yh:nav', () => { if (Date.now() - snackAt > 600) hideSnack(); }); // an Undo belongs to the page it was offered on
export const top = (title, { back = '#me', right = '', cls = '' } = {}) => `<header class="tbar ${cls}"><a class="ib" data-back href="${back}" aria-label="Back">${icon('left')}</a><h1>${esc(title)}</h1><span class="tbar-r">${right}</span></header>`;

// Quiet things behind one row: closed until it is asked for. What stands above the row never moves.
// what was unfolded on a page is still unfolded when Back returns to it
const unfolds = new Set(), foldKey = label => location.hash + '|' + String(label).replace(/<[^>]*>/g, '').trim();
const tucked = (label, cls) => (!cls || cls === 'dmo') && !!globalThis.location && unfolds.has(foldKey(label));
export const tuck = (label, inner, cls = '') => `<div class="tuckw ${cls}${tucked(label, cls) ? ' tkopen' : ''}"><button class="btn soft wide tuckb" aria-expanded="${tucked(label, cls)}">${label}${icon('down')}</button><div class="tkin"><div>${inner}</div></div></div>`;
globalThis.document?.addEventListener?.('click', e => { const b = e.target.closest?.('.tuckb'); if (!b) return; const on = b.parentNode.classList.toggle('tkopen'), k = foldKey(b.textContent); b.setAttribute('aria-expanded', on); if (on) unfolds.add(k); else unfolds.delete(k); });

// A question with two answers. Resolves true only when the action is chosen.
export function ask({ title, text = '', yes, no = 'Cancel', danger = false }) {
  return new Promise(done => {
    const sh = openSheet(`<div class="ask2"><h1>${esc(title)}</h1><p>${esc(text)}</p><button class="btn wide ${danger ? 'bad' : 'main'} ayes">${esc(yes)}</button><button class="btn soft wide ano">${esc(no)}</button></div>`, 'dialog');
    let ok = false;
    $('.ayes', sh).onclick = () => { ok = true; closeSheet(); };
    $('.ano', sh).onclick = closeSheet;
    sh.addEventListener('close', () => done(ok), { once: true });
  });
}

// A message that stays long enough to change your mind.
let snackT, snackAt = 0;
export function snack(text, undo, label = 'Undo') {
  let s = $('#snack'); if (!s) { s = document.createElement('div'); s.id = 'snack'; s.setAttribute('role', 'status'); document.body.append(s); }
  s.innerHTML = `<span>${esc(text)}</span>${undo ? `<button>${esc(label)}</button>` : ''}`;
  const off = () => { s.classList.remove('on'); clearTimeout(snackT); };
  if (undo) $('button', s).onclick = () => { off(); undo(); };
  s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); snackAt = Date.now();
  clearTimeout(snackT); snackT = setTimeout(off, undo ? 7000 : 2600);
}
export function hideSnack() { $('#snack')?.classList.remove('on'); clearTimeout(snackT); }
