// What a lesson stands in. A stop of Base Camp happens inside its place: the picture fills the screen while you arrive, then stays behind the
// exercises, dimmed and still, and comes back at the end. A stop of the other levels has the light of its own photograph on the wall.
// It lives outside <main>, so that it stays put while the steps slide past.
import { photo } from './core.js';
let box = null, now = '', scene = null;
const root = document.documentElement;
export function clear() { scene?.off?.(); scene = null; box?.remove(); box = null; now = ''; delete root.dataset.cine; }
const make = (key, cls, html) => { clear(); now = key; box = document.createElement('div'); box.id = 'bd'; box.className = cls; box.setAttribute('aria-hidden', 'true'); box.innerHTML = html; document.querySelector('.wall').after(box); return box; };
// draw(host, canvas, art) starts the picture and gives back { wake, rest, off } (js/camp.js alive)
export function inside(art, key, draw) {
  if (now === key) return; make(key, 'place', '<div class="bdp"><canvas></canvas></div><canvas class="bds" width="54" height="117"></canvas><i class="bdn"></i><i class="bdv"></i><i class="bdf"></i>'); root.dataset.cine = '';
  const mine = box; Promise.resolve(draw(box, box.querySelector('canvas'), art)).then(s => { if (mine !== box) return s?.off?.(); scene = s; mine.classList.add('on'); if (!mine.classList.contains('open')) hush(); });
}
export function light(pic, key) {
  if (now === key) return; const mine = make(key, 'wash', `${photo(pic)}<canvas class="bds" width="54" height="117"></canvas>`); let n = 0;
  const t = setInterval(() => { const img = mine.querySelector('.photo img'); if (mine !== box || n++ > 80) return clearInterval(t); if (!img?.complete || !img.naturalWidth) return; clearInterval(t); still('.photo img', 6, ' saturate(.65)'); mine.querySelector('.photo').remove(); mine.classList.add('on'); }, 100);
}
// open: the place itself is what you look at. Otherwise it is quiet: the picture stops, and is only there.
let t = 0; // the quiet picture: a tiny copy, blurred once, stretched over the screen. (A blur laid over a full page is worked out again for every frame.)
const still = (from = '.bdp canvas,.bdp img', soft = 2.2, more = '') => { const src = box?.querySelector(from), to = box?.querySelector('.bds'); if (!src || !to) return; const W = src.width || src.naturalWidth, H = src.height || src.naturalHeight, g = to.getContext('2d'), k = Math.max(54 / W, 117 / H); try { g.filter = `blur(${soft}px)${more}`; const e = soft * 2; g.drawImage(src, (54 - W * k) / 2 - e, (117 - H * k) / 2 - e, W * k + 2 * e, H * k + 2 * e); } catch { /* the veil alone will do */ } };
const hush = () => { still();  clearTimeout(t); t = setTimeout(() => { if (box && !box.classList.contains('open')) { still(); scene?.rest?.(); } }, 900); };
// near: a new word stands in the place itself.
export function look(open, near) { if (!box?.classList.contains('place')) return; box.classList.toggle('open', !!open); box.classList.toggle('near', !!near); if (open) { clearTimeout(t); scene?.wake?.(); } else hush(); }
