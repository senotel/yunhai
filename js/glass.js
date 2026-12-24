// Clear glass that really bends what is behind it. Chromium can use an SVG lens as a backdrop filter;
// other browsers keep the CSS glass (light blur, bright rim), which needs no script.
const lens = !!window.chrome && CSS.supports('backdrop-filter', 'url(#a)') && !matchMedia('(prefers-reduced-transparency: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
let host, n = 0;
function map(w, h, r, rim) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), d = g.createImageData(w, h), hw = w / 2, hh = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // distance inside a rounded rectangle, and which way its edge faces
    const px = x + .5 - hw, py = y + .5 - hh, qx = Math.abs(px) - hw + r, qy = Math.abs(py) - hh + r;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
    const dist = r - len - Math.min(Math.max(qx, qy), 0), t = Math.max(0, 1 - dist / rim), k = t * t;
    let nx = 0, ny = 0;
    if (len > 0) { nx = ox / len * Math.sign(px); ny = oy / len * Math.sign(py); } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
    const i = (y * w + x) * 4;
    d.data[i] = 128 - nx * k * 127; d.data[i + 1] = 128 - ny * k * 127; d.data[i + 2] = 128; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c.toDataURL();
}
const made = {}, on = new WeakMap(), WHICH = '.lens,.orbplay,.now,.duecard,.deckbar .round';
const ro = lens && new ResizeObserver(es => es.forEach(({ target: el }) => {
  const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
  if (!w || !h) return;
  const r = Math.round(Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2)), blur = el.id === 'tabs' ? 5 : +el.dataset.blur || 2, key = [w, h, r, blur].join('x');
  if (on.get(el) === key) return;
  if (!made[key]) {
    if (!host) { host = document.createElementNS(NS, 'svg'); host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:absolute;width:0;height:0'; document.body.append(host); }
    const f = document.createElementNS(NS, 'filter');
    for (const [k, v] of Object.entries({ id: 'lens' + n, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
    f.innerHTML = `<feImage href="${map(w, h, r, Math.min(24, h / 2))}" x="0" y="0" width="${w}" height="${h}" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/><feDisplacementMap in="b" in2="m" scale="54" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix type="saturate" values="1.35"/>`;
    host.append(f); made[key] = 'lens' + n++;
  }
  on.set(el, key); el.dataset.lens = made[key]; if (!plain) el.style.backdropFilter = `url(#${made[key]})`;
}));
// A phone that cannot keep up. The lens is drawn again by the graphics chip on every frame in which the page moves under it. While the
// page scrolls, the time between frames is watched; if a good part of them come late, the glass goes back to the plain kind the style
// sheets already hold for other browsers (blur and a bright rim, no bending), once, when the scroll has come to rest, and stays that way
// for the visit and for two weeks after. It never goes the other way during a visit. Watching ends after about five seconds of smooth scrolling.
const KEY = 'yunhai.glass', DAYS = 14;
let plain = false, judged = !lens;
try { const t = +localStorage.getItem(KEY); if (t && Date.now() - t < DAYS * 864e5) plain = judged = true; } catch { /* no storage: judged again each visit */ }
function goPlain() {
  plain = judged = true; try { localStorage.setItem(KEY, Date.now()); } catch { /* as above */ }
  document.querySelectorAll('[data-lens]').forEach(el => { el.style.backdropFilter = ''; });
}
export const glassKind = () => (lens && !plain ? 'lens' : 'plain');
if (lens && !judged) {
  let raf = 0, prev = 0, idle = 0, gaps = [], good = 0, want = false;
  const tick = t => {
    raf = 0; if (judged) return;
    if (prev) { const d = t - prev; if (d < 250) gaps.push(d); }   // a longer gap is the app going to the background, not a slow frame
    prev = t;
    if (gaps.length >= 90) {
      const g = gaps.slice().sort((a, b) => a - b), frame = g[9], late = gaps.filter(d => d > frame * 1.7 + 2).length; gaps = [];
      if (late >= 27) want = true; else if ((good += 90) >= 270) judged = true;   // three frames in ten late: too much for this phone
    }
    if (performance.now() - idle < 120) raf = requestAnimationFrame(tick); else { prev = 0; if (want) goPlain(); }
  };
  addEventListener('scroll', () => { if (judged) return; idle = performance.now(); raf ||= requestAnimationFrame(tick); }, { passive: true });
}
export function glass(root = document) { if (lens) root.querySelectorAll(WHICH).forEach(el => ro.observe(el)); }
// lessons redraw their buttons as you answer
if (lens) new MutationObserver(ms => { for (const m of ms) for (const x of m.addedNodes) if (x.nodeType === 1) { if (x.matches(WHICH)) ro.observe(x); glass(x); } }).observe(document.querySelector('#main'), { childList: true, subtree: true });
// the light that lives in the glass under a finger
import './touch-light.js';
