// What a lesson stands in. A stop of Base Camp happens inside its place: the picture fills the screen while you arrive, then stays behind the
// exercises, dimmed and still, and comes back at the end. A stop of the other levels stands under the open sky, and its photograph comes when it is what one looks at.
// It lives outside <main>, so that it stays put while the steps slide past.
import { photo } from './core.js';
import { live, maps } from './depth.js';
let box = null, now = '', scene = null;
const root = document.documentElement;
export function clear() { scene?.off?.(); scene = null; document.querySelectorAll('#bd').forEach(x => x.remove()); box = null; now = ''; delete root.dataset.cine; }
// a lesson that runs on into the next lays its place over the one before, which goes once it is covered
const make = (key, cls, html) => { const was = box; scene?.off?.(); scene = null; delete root.dataset.cine; if (was) setTimeout(() => was.remove(), 1400); now = key; box = document.createElement('div'); box.id = 'bd'; box.className = cls; box.setAttribute('aria-hidden', 'true'); box.innerHTML = html; (was || document.querySelector('.wall')).after(box); return box; };
// draw(host, canvas, art) starts the picture and gives back { wake, rest, off } (js/camp.js alive)
export function inside(art, key, draw) {
  if (now === key) return; make(key, 'place', '<div class="bdp"><canvas></canvas></div><canvas class="bds" width="54" height="117"></canvas><i class="bdn"></i><i class="bdv"></i><i class="bdf"></i>'); root.dataset.cine = '';
  const mine = box; mine.dataset.art = art; Promise.resolve(draw(box, box.querySelector('canvas'), art)).then(s => { if (mine !== box) return s?.off?.(); scene = s; mine.classList.add('on'); if (!mine.classList.contains('open')) hush(); });
}
// deep: { hd, id } the photograph a New words stop opens with, tall and sharp, with its depth (js/depth.js)
export function light(pic, key, deep) {
  if (now === key) return; const mine = make(key, 'wash', `<div class="bdp">${photo(pic)}</div><canvas class="bds" width="54" height="117"></canvas><i class="bdv"></i><i class="bdf"></i>`); let n = 0;
  const t = setInterval(() => { const img = mine.querySelector('.photo img'); if (mine !== box || n++ > 80) return clearInterval(t); if (!img?.complete || !img.naturalWidth) return; clearInterval(t); still('.photo img', 6, ' saturate(.6)'); mine.classList.add('on'); }, 100);
  if (!deep) return;
  const big = new Image(), host = mine.querySelector('.bdp'); big.src = deep.hd;
  Promise.all([big.decode(), maps(deep.n)]).then(() => { if (mine !== box) return; big.className = 'flat hd'; big.alt = ''; host.append(big); if (mine.classList.contains('open')) step(mine, host, deep); mine.step = () => step(mine, host, deep); }, () => {});
}
// a moment that waits for the learner: the place stands still until they speak (js/touch.js)
export const hold = on => { on ? scene?.rest?.() : scene?.wake?.(); };
const step = (mine, host, d) => { if (!scene) live(host, d.hd, d.id, { push: .034 }).then(off => { if (!off) return; if (mine !== box || !mine.classList.contains('open')) return off(); scene = { off }; }); };
// open: the place itself is what you look at. Otherwise it is quiet: the picture stops, and is only there.
let t = 0; // the quiet picture: a tiny copy, blurred once, stretched over the screen. (A blur laid over a full page is worked out again for every frame.)
const still = (from = '.bdp canvas,.bdp img', soft = 2.2, more = '') => { const src = box?.querySelector(from), to = box?.querySelector('.bds'); if (!src || !to) return; const W = src.width || src.naturalWidth, H = src.height || src.naturalHeight, g = to.getContext('2d'), k = Math.max(54 / W, 117 / H); try { g.filter = `blur(${soft}px)${more}`; const e = soft * 2; g.drawImage(src, (54 - W * k) / 2 - e, (117 - H * k) / 2 - e, W * k + 2 * e, H * k + 2 * e); } catch { /* the veil alone will do */ } };
const hush = () => { still();  clearTimeout(t); t = setTimeout(() => { if (box && !box.classList.contains('open')) { still(); scene?.rest?.(); } }, 900); };
// near: a new word stands in the place itself. end: the last page, where the picture is a soft light behind the words.
export function look(open, near, end, quiet) {
  if (!box) return; box.classList.toggle('open', !!open); box.classList.toggle('near', !!near); box.classList.toggle('ended', !!end); box.classList.toggle('quiet', !!quiet);
  if (box.classList.contains('wash')) { if (open) root.dataset.cine = ''; else delete root.dataset.cine; if (open && !quiet) return box.step?.(); const s = scene; scene = null; return void (s && setTimeout(() => s.off(), 600)); }
  if (open) { clearTimeout(t); scene?.wake?.(); } else hush();
}
