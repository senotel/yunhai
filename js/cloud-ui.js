// Pieces every Cloud page shares: Chinese set with pinyin, the bubble for a tapped word, the level mark, stars and "known"
// for any word.
import { state, save } from './store.js';
import { speak, read1 } from './audio.js';
import { icon } from './icons.js';
import { $, $$, D, esc, token, glue, say, hidePop, toast, senseOf } from './core.js';
import { flag, setFlag } from './cloud-store.js';
import { lexNow, levelName } from './cloud-lex.js';

export const PUNCT = /^[，。！？；：、“”‘’（）《》【】…—·\-,.!?;:'"()\s]+$/;
const OPEN = /^[“‘《（【「『〈]+$/, CLOSE = /^[，。、；：）》】」』〉”’！？]+$/;
// One line of Chinese: words with their pinyin, punctuation glued to its word. mark: positions to tint; dif: positions to underline.
export function zline(t, p, { cls = '', mark = [], dif = [] } = {}) {
  return `<span class="zh full ${cls}" lang="zh-CN">${glue(t, t.map((w, i) => PUNCT.test(w) ? `<span class="pu${OPEN.test(w) ? ' o' : CLOSE.test(w) ? '' : ' m'}">${esc(w)}</span>` : token(w, p[i] || '', 'tok' + (mark.includes(i) ? ' mark' : '') + (dif.includes(i) ? ' dif' : ''))))}</span>`;
}
export const lv = n => n ? `<i class="clv${n > 6 ? ' hi' : ''}">${levelName(n)}</i>` : '';

/* ---------- any word: what it means, starred, known ---------- */
export const courseWord = w => D.byWord[w] || null;
export function lookup(w, p = '') {
  const flat = q => (q || '').replace(/[ '’]/g, '').toLowerCase(), x = lexNow()?.get(w);
  let c = courseWord(w); if (c && flat(p || x?.p || c.p) !== flat(c.p)) c = null;   // the course may teach another reading of it
  return { w, p: p || x?.p || c?.p || '', g: (c && senseOf(w, c.p).g) || x?.g || D.dict[w] || '', lv: x?.lv || 0, pos: x?.pos || c?.pos || '', course: c };
}
export const isStar = w => { const c = courseWord(w); return c ? !!state.stars[c.k]?.on : flag('stars', w); };
export function setStar(w, on) {
  const c = courseWord(w);
  if (c) { state.stars[c.k] = { on, t: Date.now() }; save(); } else setFlag('stars', w, on);
  $$('[data-cstar]').filter(b => b.dataset.cstar === w).forEach(b => b.setAttribute('aria-pressed', on));
}
export const starFor = w => `<button class="star" data-cstar="${esc(w)}" aria-pressed="${isStar(w)}" aria-label="Star this word">${icon('star')}</button>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cstar]'); if (!b) return;
  const on = !isStar(b.dataset.cstar); setStar(b.dataset.cstar, on); toast(on ? 'Added to starred words' : 'Removed from starred words');
});

/* ---------- the bubble for a tapped word ---------- */
const pop = $('#pop');
export function wordPop(el) {
  const t = el.dataset.t, x = lookup(t, el.dataset.p), host = el.closest('dialog') || document.body;
  $$('.tok.sel').forEach(n => n.classList.remove('sel')); el.classList.add('sel'); speak(read1(t, x.p));
  if (pop.parentNode !== host) host.append(pop);
  pop.innerHTML = `<div class="ph"><span class="pw"><small>${esc(x.p)}</small><b lang="zh-CN">${esc(t)}</b></span>${say(read1(t, x.p))}${starFor(t)}</div><p>${esc(x.g || 'Meaning on its way')}</p><a class="cpopgo" href="#cloud.dictionary.${encodeURIComponent(t)}">${lv(x.lv)}<span>Open in Dictionary</span>${icon('right')}</a>`;
  pop.hidden = false; pop.style.left = pop.style.top = '0'; pop.style.animation = 'none';
  const o = pop.getBoundingClientRect(), r = el.getBoundingClientRect(), mid = r.left + r.width / 2;
  const box = host.matches('dialog') ? host.getBoundingClientRect() : { left: 0, right: document.documentElement.clientWidth, top: 0, bottom: innerHeight };
  const left = Math.max(box.left + 12, Math.min(box.right - o.width - 12, mid - o.width / 2)), up = r.top - o.height - 12 > box.top + 8 || r.bottom + o.height + 12 > box.bottom;
  pop.style.left = left - o.left + 'px'; pop.style.top = (up ? Math.max(box.top + 4, r.top - o.height - 12) : r.bottom + 12) - o.top + 'px';
  pop.style.transformOrigin = `${mid - left}px ${up ? '100%' : '0'}`; pop.style.animation = '';
}
// Words on a Cloud page open Cloud's bubble (any word, with its level), not the course's.
document.addEventListener('click', e => {
  const tok = e.target.closest?.('.cl .tok, .csheet .tok');
  if (tok && !tok.closest('button')) { e.stopImmediatePropagation(); if (tok.classList.contains('sel') && !pop.hidden) hidePop(); else wordPop(tok); }
}, true);
pop.addEventListener('click', e => { if (e.target.closest('.cpopgo')) hidePop(); });

/* ---------- copy ----------
   The button answers itself: its icon turns into a tick for a moment, so nobody has to look elsewhere. */
export const copyBtn = (text, label = 'Copy') => `<button class="ccopy" data-copy="${esc(text)}" aria-label="${label}">${icon('copy')}${icon('check')}</button>`;
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
    try { document.execCommand('copy'); } catch { /* no clipboard here */ }
    document.body.removeChild(a);
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.ccopy'); if (!b) return;
  copy(b.dataset.copy); b.classList.add('done'); const l = b.getAttribute('aria-label'); if (l !== 'Copied') b.dataset.l = l; b.setAttribute('aria-label', 'Copied');
  clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('done'); b.setAttribute('aria-label', b.dataset.l); }, 1600);
});
// A box that shows one of several texts keeps the height of the longest, so nothing under it moves when the text changes.
export function hold(el, htmls) {
  if (!el?.isConnected) return; const c = el.cloneNode(false); c.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;min-height:0;width:${el.clientWidth}px`; el.parentNode.append(c);
  let h = 0; for (const x of htmls) { c.innerHTML = x; h = Math.max(h, c.offsetHeight); } c.remove(); el.style.minHeight = h + 'px';
}
