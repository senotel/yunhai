// Two ways a thing opens, and the only two. Nothing snaps open, and nothing on the page jumps to make room.
//   menu(): a row with one answer out of several. The choices unfold out of the row itself, over the page: the answer that stands there
//           keeps its place under the finger, the rest open above and below it. A choice folds the menu back into the row.
//   grow(): more of the same page, under the button that asks for it. It opens downward at one pace and closes the same way.
import { settle } from './back.js';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.hasAttribute('data-calm');
const OUT = 'cubic-bezier(.32,.72,0,1)';   // starts at once, lands softly, never overshoots: a surface with an edge must not bounce

// row: the button pressed. rows: [[value, html]], drawn as the row draws its own. at: which one stands there now. pick(value): told at once.
export function menu(row, rows, at, pick, label) {
  const box = row.closest('li') || row, d = document.createElement('dialog'); d.className = 'unf'; d.setAttribute('aria-label', label);
  d.innerHTML = `<i class="unf-dim"></i><div class="unf-at"><div class="unf-cut"><div class="unf-in" role="listbox" aria-label="${label}">${rows.map(([, h], i) => `<button role="option" aria-selected="${i === at}">${h}<i class="unf-v">${row.lastElementChild.outerHTML}</i></button>`).join('')}</div></div></div>`;
  document.body.append(d); d.showModal();
  const dim = d.firstChild, place = d.children[1], cut = place.firstChild, list = cut.firstChild, bs = [...list.children], wall = 10; let now = at, going = false, run = [], full = '';
  const where = () => { const q = box.getBoundingClientRect(), width = box.offsetWidth, height = box.offsetHeight; return { width, height, left: q.left + (q.width - width) / 2, top: q.top + (q.height - height) / 2 }; };   // its place at rest: the finger may still hold it down
  const r = where(), look = getComputedStyle(box), round = parseFloat(look.borderTopLeftRadius) || 18, skin = look.backgroundColor;
  place.style.left = `${r.left}px`; place.style.width = `${r.width}px`; bs.forEach(b => { b.style.height = `${r.height}px`; });
  const all = r.height * rows.length, top = Math.max(wall, Math.min(r.top - at * r.height, innerHeight - wall - all)); place.style.top = `${top}px`; place.style.height = `${all}px`;
  // folded: only the answer shows, exactly where the row is
  const shut = i => { const y = where().top - top; return { clip: `inset(${y}px 0 ${all - y - r.height}px round ${round}px)`, y: y - i * r.height }; };
  const open = `inset(0 0 0 round ${round}px)`, move = (el, frames, ms) => { const a = el.animate(frames, { duration: calm() ? 1 : ms, easing: OUT, fill: 'both' }); run.push(a); return a; };
  const go = (on, ms) => {
    const s = shut(now), c = getComputedStyle(cut).clipPath, y = run.length ? new DOMMatrix(getComputedStyle(list).transform).m42 : s.y, was = run; run = [];
    const v = +getComputedStyle(dim).opacity, marks = bs.map(b => b.querySelector('.dot')), m0 = marks.map(m => +getComputedStyle(m).opacity);
    const own = getComputedStyle(cut).backgroundColor; full ||= own; const last = move(cut, [{ clipPath: c === 'none' ? s.clip : c, backgroundColor: was.length ? own : skin }, { clipPath: on ? open : s.clip, backgroundColor: on ? full : skin }], ms);
    move(list, [{ transform: `translateY(${y}px)` }, { transform: `translateY(${on ? 0 : s.y}px)` }], ms); move(dim, [{ opacity: on && !was.length ? 0 : v }, { opacity: +on }], ms);
    marks.forEach((m, i) => move(m, [{ opacity: on && !was.length ? 0 : m0[i] }, { opacity: +on }], on ? 160 : ms * .6)); const v0 = bs.map(b => b.querySelector('.unf-v')); v0.forEach((m, i) => move(m, [{ opacity: on ? +(i === at) : 0 }, { opacity: on ? 0 : +(i === now) }], on ? 160 : ms)); was.forEach(a => a.cancel()); return last.finished.catch(() => {});
  };
  row.setAttribute('aria-expanded', 'true'); box.style.visibility = 'hidden'; go(true, 420); bs[at].focus({ preventScroll: true });
  const close = d.close.bind(d);
  d.close = async () => { if (going) return; going = true; await go(false, 320); box.style.visibility = ''; row.setAttribute('aria-expanded', 'false'); close(); d.remove(); row.focus({ preventScroll: true }); settle(); };   // Back and Escape fold it too
  d.addEventListener('cancel', e => { e.preventDefault(); d.close(); });
  d.addEventListener('click', e => {
    const i = bs.indexOf(e.target.closest('button')); if (going) return; if (i < 0) return d.close();
    bs.forEach((b, j) => b.setAttribute('aria-selected', i === j)); if (i !== now) { now = i; pick(rows[i][0]); }
    setTimeout(() => d.close(), calm() ? 0 : 170);   // the mark is seen to move first
  });
  d.addEventListener('keydown', e => { const k = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); bs[Math.max(0, Math.min(bs.length - 1, bs.indexOf(document.activeElement) + k))].focus(); } });
}

const moving = new WeakMap();
export function grow(el, on) {
  const old = moving.get(el), h0 = old || !el.hidden ? el.getBoundingClientRect().height : 0, o0 = h0 ? +getComputedStyle(el).opacity : 0; old?.cancel(); el.hidden = false;
  const s = getComputedStyle(el), full = el.getBoundingClientRect().height, mt = s.marginTop, mb = s.marginBottom, pt = s.paddingTop, pb = s.paddingBottom, k = full ? h0 / full : 0, px = (v, q) => `${parseFloat(v) * q}px`;
  const f = (h, o, q) => ({ height: `${h}px`, minHeight: 0, opacity: o, marginTop: px(mt, q), marginBottom: px(mb, q), paddingTop: px(pt, q), paddingBottom: px(pb, q), overflow: 'clip', boxSizing: 'border-box' });
  const a = el.animate([f(h0, o0, k), f(on ? full : 0, +on, +on)], { duration: calm() ? 1 : on ? 360 : 280, easing: OUT }); moving.set(el, a);
  return a.finished.then(() => { moving.delete(el); if (!on) el.hidden = true; }, () => {});
}
