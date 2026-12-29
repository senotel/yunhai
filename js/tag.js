// The tag's list: tap the tag, choose, done. It opens under the tag, over whatever the word was opened in.
import { state, save } from './store.js';
import { review, DAY } from './srs.js';
import { chime } from './sfx.js';
import { icon } from './icons.js';
import { D } from './core.js';
import { K, setKnown, keepKnown } from './activity.js';
import { dictSet, ownCards } from './sets.js';
import { TAGS, tagHtml } from './tag-chip.js';

// The key of a word that is in no lesson: its card in the learner's own set, made when it is first tagged
const ownKey = w => { const s = dictSet(false), it = s?.items.find(x => typeof x === 'object' && x.f === w); return it ? '~' + it.id : ''; };
const keyOf = d => d.k || D.byWord[d.w]?.k || ownKey(d.w);
/* Strong: the word goes back to the schedule it had; a word not learned yet counts as known. Fading: it is due now and asked for more
   softly than a miss. Relearn: it is due now and starts over, so the Memory lesson teaches it again. */
export function setTag(k, v, now = Date.now()) {
  const old = state.cards[k], was = state.tags[k], c = old ? { ...old } : review(null, v ? 2 : 4, now), p = was?.p || { s: c.s, due: c.due };
  if (v === 0) { if (was?.p) { c.s = Math.max(c.s, p.s); c.due = Math.max(p.due, now + DAY); } else if (old) c.due = Math.max(c.due, now + Math.max(1, c.s) * DAY); }
  else { const gone = Math.max(.5, (now - c.t) / DAY); c.s = v === 2 ? Math.min(c.s, .4) : Math.min(c.s, Math.max(.4, .13 * gone)); c.due = now; delete c.r; }
  c.t += 1; state.cards[k] = c;   // (the newest change is the one that is kept when two devices meet)
  state.tags[k] = { v, t: now, ...(v ? { p } : {}) }; save(); dispatchEvent(new Event('yh:tag'));
}
let menu = null;
const shut = () => { if (!menu) return; menu.from.setAttribute('aria-expanded', false); const m = menu; menu = null; m.el.classList.add('bye'); setTimeout(() => m.el.remove(), 140); };
function open(from) {
  shut(); const host = from.closest('dialog') || document.body, el = document.createElement('div'), now = +from.querySelector('.tgd').dataset.v;
  el.className = 'tagm glass'; el.setAttribute('role', 'listbox'); el.setAttribute('aria-label', 'How well you know this word');
  el.innerHTML = TAGS.map(([n, s], v) => `<button role="option" data-v="${v}" aria-selected="${v === now}"><i class="tgd" data-v="${v}"></i><span><b>${n}</b><small>${s}</small></span>${v === now ? icon('check') : ''}</button>`).join('');
  host.append(el); menu = { el, from }; from.setAttribute('aria-expanded', true);
  // inside a sheet "fixed" is measured from the sheet: find where 0,0 really is
  el.style.left = el.style.top = '0'; const o = el.getBoundingClientRect(), r = from.getBoundingClientRect(), box = host === document.body ? { left: 0, right: document.documentElement.clientWidth, bottom: innerHeight } : host.getBoundingClientRect();
  const x = Math.max(box.left + 12, Math.min(box.right - o.width - 12, r.left + r.width / 2 - o.width / 2)), up = r.bottom + o.height + 16 > Math.min(box.bottom, innerHeight);
  el.style.left = x - o.left + 'px'; el.style.top = (up ? r.top - o.height - 8 : r.bottom + 8) - o.top + 'px'; el.style.transformOrigin = `${r.left + r.width / 2 - x}px ${up ? '100%' : '0'}`;
  el.classList.add('in'); (el.querySelector('[aria-selected=true]') || el.firstChild).focus({ preventScroll: true });
}
function choose(from, v) {
  const d = from.dataset; let k = keyOf(d);
  if (!k) { const s = dictSet(true), it = { id: 'd' + Date.now().toString(36), f: d.w, p: d.p, m: d.g }; s.items.push(it); s.t = Date.now(); ownCards(); k = '~' + it.id; }
  setTag(k, v); chime('tap');
  if (v === 0 || K.w[d.w] > 0) { setKnown(K, d.w, v === 0); keepKnown(); }   // Strong is "I know this word": the list of known words says the same, so Progress and films do too
  document.querySelectorAll('.tagc').forEach(b => { if (b === from || b.dataset.w === d.w) { b.dataset.k = k; b.innerHTML = tagHtml(k, d.w); } });
}
// taken before anything else hears of it: a tap on the list does not close the bubble the word stands in
document.addEventListener('click', e => {
  const c = e.target.closest?.('.tagc'), o = e.target.closest?.('.tagm button');
  if (o && menu) { e.stopImmediatePropagation(); const f = menu.from; choose(f, +o.dataset.v); shut(); f.focus({ preventScroll: true }); }
  else if (c) { e.stopImmediatePropagation(); menu?.from === c ? shut() : open(c); }
  else if (menu) { e.stopImmediatePropagation(); e.preventDefault(); shut(); }
}, true);
document.addEventListener('keydown', e => {
  if (!menu) return; const bs = [...menu.el.children], i = bs.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); const f = menu.from; shut(); f.focus(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); }
}, true);
addEventListener('scroll', shut, true); addEventListener('hashchange', shut);
