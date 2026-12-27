// Pieces every Cloud page shares: Chinese set with pinyin, the bubble for a tapped word, the level mark, stars and "known"
// for any word, and the mode dial (press, hold and slide along the glass).
import { state, save } from './store.js';
import { speak, read1 } from './audio.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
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
// a course word counts as known once it has a card; any word can be marked known by hand
export const isKnown = w => flag('known', w) || !!(courseWord(w) && state.cards[courseWord(w).k]);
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

/* ---------- the mode dial ----------
   A strip of names on a rail of glass. A tap chooses, and the names stay where they are. Pressed and held (or taken by the lens), the
   lens follows the finger over the names, which stay still too; at either end of the rail they come in slowly. A plain swipe moves
   the strip with the finger. onInput fires at every name crossed, onChange once when the finger lifts. */
export const dialHTML = (items, now, label = 'Mode') => `<div class="cdial" role="radiogroup" aria-label="${label}"><div class="cstrip"><i class="cthumb" aria-hidden="true"></i>${items.map(([v, n]) => `<button role="radio" data-v="${v}" aria-checked="${v === now}" tabindex="${v === now ? 0 : -1}">${n}</button>`).join('')}</div></div>`;
export function dial(root, { onInput = () => {}, onChange = () => {} } = {}) {
  const strip = $('.cstrip', root), thumb = $('.cthumb', root), btns = $$('button', strip);
  let i = Math.max(0, btns.findIndex(b => b.getAttribute('aria-checked') === 'true')), W = 0, S = 0, cs = [], g = null, timer = 0, cur = 0;
  const measure = () => { W = root.clientWidth; cs = btns.map(b => [b.offsetLeft, b.offsetWidth]); const z = cs[cs.length - 1]; S = Math.max(W, z[0] + z[1] + 4); };   // not scrollWidth: the lens is a child and would stretch it
  const clamp = o => Math.max(0, Math.min(Math.max(0, S - W), o));
  const seen = k => { const [l, w] = cs[k]; return clamp(Math.max(l + w + 26 - W, Math.min(l - 26, cur))); };   // moves only as far as it must to show the whole name
  const at = s => { let best = 0, d = 1e9; cs.forEach(([l, w], k) => { const x = Math.abs(s - l - w / 2) - w / 2; if (x < d) { d = x; best = k; } }); return best; };
  const slide = o => { cur = o; root.classList.toggle('mid', o > 2); root.classList.toggle('endd', o >= Math.max(0, S - W) - 2); strip.style.transform = `translate3d(${(-o).toFixed(1)}px,0,0)`; };
  const mark = k => { if (!cs[k]) return; thumb.style.translate = `${cs[k][0]}px`; thumb.style.width = cs[k][1] + 'px'; btns.forEach((b, j) => { b.setAttribute('aria-checked', j === k); b.tabIndex = j === k ? 0 : -1; }); };
  const set = (k, live) => { if (k === i) return; i = k; mark(k); sfx(live ? 'tick' : 'tap'); if (live) { try { navigator.vibrate?.(4); } catch { /* not allowed here */ } } onInput(btns[k].dataset.v, live); };
  const rest = () => { measure(); mark(i); slide(seen(i)); };
  let raf = 0, gap = 0, was = 0, tl = 0;
  // the lens lies under the finger itself, as wide as the names it is between; only the first grab closes a gap, in a blink
  const under = c => {
    const mid = ([l, w]) => l + w / 2, z = cs.length - 1; let k = 0; while (k < z - 1 && mid(cs[k + 1]) < c) k++;
    const a = cs[k], b = cs[Math.min(z, k + 1)], u = b === a ? 0 : Math.max(0, Math.min(1, (c - mid(a)) / (mid(b) - mid(a)))), w = a[1] + (b[1] - a[1]) * u;
    return [Math.max(cs[0][0], Math.min(cs[z][0] + cs[z][1] - w, c - w / 2)), w];
  };
  const follow = () => {
    raf = 0; if (!g?.on) return; const x = g.x1, edge = 40, push = x < edge ? (x - edge) / 7 : x > W - edge ? (x - W + edge) / 7 : 0, o = clamp(cur + push);
    if (o !== cur) slide(o); set(at(x + cur), true);
    const [l, w] = under(x + cur), now = performance.now(); if (was) gap *= Math.exp(-Math.min(50, now - was) / 30); else gap = tl - l; was = now; if (Math.abs(gap) < .3) gap = 0;
    tl = l + gap; thumb.style.translate = `${tl.toFixed(1)}px`; thumb.style.width = w.toFixed(1) + 'px';
    if (gap || push && o !== 0 && o !== S - W) raf = requestAnimationFrame(follow);
  };
  const engage = () => { if (!g || g.on || g.pan) return; g.on = true; was = 0; tl = cs[i][0]; root.classList.add('scrub'); follow(); };
  root.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button) return;
    measure(); const r = root.getBoundingClientRect(), x = e.clientX - r.left; g = { l: r.left, x0: x, x1: x, o0: cur, on: false, pan: false, from: i, own: at(x + cur) === i, tr: [[e.timeStamp, x]] };
    try { root.setPointerCapture(e.pointerId); } catch { /* an old browser: the slide still works while the finger stays on the rail */ }
    root.style.setProperty('--fx', x + 'px'); root.classList.add('press'); clearTimeout(timer); timer = setTimeout(engage, 170);
  });
  root.addEventListener('pointermove', e => {
    if (!g) return; g.x1 = Math.max(0, Math.min(W, e.clientX - g.l)); g.tr.push([e.timeStamp, e.clientX - g.l]); if (g.tr.length > 5) g.tr.shift();
    if (!g.on && !g.pan && Math.abs(g.x1 - g.x0) > 6) { if (g.own || S <= W) engage(); else { g.pan = true; clearTimeout(timer); root.classList.remove('press'); root.classList.add('pan'); } }
    if (g.pan) slide(clamp(g.o0 - (e.clientX - g.l - g.x0))); else { root.style.setProperty('--fx', g.x1 + 'px'); if (g.on && !raf) follow(); }
  });
  const end = e => {
    if (!g) return; clearTimeout(timer); cancelAnimationFrame(raf); raf = 0;
    const was = g; g = null; root.classList.remove('press', 'scrub', 'pan');
    if (was.pan) { const a = was.tr[0], z = was.tr.at(-1), v = z[0] > a[0] && e.timeStamp - z[0] < 90 ? (z[1] - a[1]) / (z[0] - a[0]) : 0; slide(clamp(cur - v * 160)); return; }
    if (!was.on && e.type === 'pointerup') set(at(was.x0 + cur), false);
    slide(seen(i)); mark(i);
    if (i !== was.from) onChange(btns[i].dataset.v);
  };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  // keyboard and assistive taps
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) { const was = i; set(btns.indexOf(b), false); rest(); if (i !== was) onChange(b.dataset.v); } });
  root.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault(); const k = e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : Math.max(0, Math.min(btns.length - 1, i + d)), was = i;
    set(k, false); rest(); btns[k].focus(); if (i !== was) onChange(btns[k].dataset.v);
  });
  new ResizeObserver(() => { if (!g) rest(); }).observe(root);
  rest();
  return { set: v => { const k = btns.findIndex(b => b.dataset.v === v); if (k >= 0) { i = k; rest(); } }, get value() { return btns[i].dataset.v; } };
}
