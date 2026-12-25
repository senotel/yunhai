// Living light. A finger on or near a piece of glass lights it from inside: a soft highlight under the finger, a brighter glint along
// the rim, spreading to the pieces of glass beside it; and the glass leans a hair toward the touch and springs back when it lifts.
// Colourless. What Apple says this should feel like, and where it says so, is in docs/interaction-research.md.
//
// Cost: one handler for the pointer. Glass is found and measured once when a touch begins (never while it moves); a move only does
// arithmetic on those numbers and writes transform, translate and opacity on the few pieces within reach. The light itself is drawn in
// one layer of its own above the page, so nothing of the page is repainted or laid out. A scroll cancels the touch, and with it the light.
const SEL = '.glass,.lens,.round,.orbplay,.duecard', REACH = 120, SPOT = 280, MAX = 6, LEAN = 2.6;
const off = () => matchMedia('(prefers-reduced-motion:reduce)').matches || matchMedia('(prefers-reduced-transparency:reduce)').matches || document.documentElement.hasAttribute('data-calm') || !!globalThis.noTouchLight;   // the last one is a switch for measuring
if (!document.querySelector('link[href*="touch-light.css"]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="css/touch-light.css">');

// Each lit piece gets a small window of its own, blended into the page as light, so dark text and icons under it stay dark. Six of them,
// made once, hidden when not in use. They are not inside any layer of their own: a blend over the whole screen would cost every frame.
const host = document.createElement('div'); host.id = 'tlight'; host.setAttribute('aria-hidden', 'true');
host.innerHTML = '<i class="tw"><i class="ts"></i><i class="tr"><i></i></i></i>'.repeat(MAX);
const wins = [...host.children].map(w => ({ w, spot: w.firstChild, glint: w.lastChild.firstChild, el: null }));
const raise = () => { if (!host.isConnected) document.body.append(host); };

const facts = new WeakMap();   // per piece of glass, read once: its corner radius and whether it may lean
let drift = false, need = false, G = [], stale = true, at = 0, px = 0, py = 0, down = false, seen = false, raf = 0, last = 0, onEl = null, live = new Map();
const cost = { measure: 0, measures: 0, frame: 0, frames: 0 };   // what the light itself spends, for lightStats()
function measure() {
  const t0 = performance.now(), W = innerWidth, H = innerHeight; G = [];
  const modal = !!document.querySelector('dialog[open]');   // a sheet is above the light: nothing is lit while one is open
  // a page of its own above everything (choosing a course): the glass behind it must not shine through
  const over = document.querySelector('[aria-modal=true]:not(dialog)');
  if (!modal) for (const el of (over || document).querySelectorAll(SEL)) {
    const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
    let f = facts.get(el); if (!f) { const cs = getComputedStyle(el); f = { rad: cs.borderTopLeftRadius, lean: cs.translate === 'none' && cs.position !== 'fixed' && r.height < 200 }; facts.set(el, f); }
    const s = live.get(el); G.push({ el, l: r.left - (s?.x || 0), t: r.top - (s?.y || 0), w: r.width, h: r.height, f });   // where it rests, not where a lean has it
  }
  stale = false; at = performance.now(); cost.measure += at - t0; cost.measures++;
}
const gap = (g, x, y) => Math.hypot(Math.max(g.l - x, 0, x - g.l - g.w), Math.max(g.t - y, 0, y - g.t - g.h));

function frame(t) {
  const t0 = performance.now(); raf = 0; if (need) { need = false; measure(); } const dt = Math.min(.034, (t - last) / 1000 || .016); last = t;
  // which pieces are within reach, nearest first
  const near = seen ? G.map(g => [g, 1 - gap(g, px, py) / REACH]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, MAX) : [];
  const want = new Map(near.map(([g, a]) => [g.el, [g, a]]));
  for (const w of wins) {
    const hit = w.el && want.get(w.el);
    if (hit) { const [g, a] = hit; paint(w, g, a); want.delete(w.el); }
    else if (w.el) { w.el = null; w.w.style.opacity = 0; w.w.classList.remove('on'); }
  }
  for (const [el, [g, a]] of want) { const w = wins.find(x => !x.el); if (!w) break; w.el = el; w.w.classList.add('on'); const s = w.w.style; s.width = g.w + 'px'; s.height = g.h + 'px'; s.borderRadius = g.f.rad; s.transform = `translate3d(${g.l.toFixed(1)}px,${g.t.toFixed(1)}px,0)`; paint(w, g, a); }
  // the lean: each piece within reach is drawn a little toward the finger while it is down; all of them are sprung, so they come back with the speed they have
  for (const [g, a] of near) if (down && g.f.lean && !live.has(g.el)) live.set(g.el, { x: 0, y: 0, vx: 0, vy: 0 });
  let moving = false;
  for (const [el, s] of live) {
    const hit = down && near.find(x => x[0].el === el), g = hit?.[0], a = hit?.[1] || 0;
    const tx = g ? Math.max(-1, Math.min(1, (px - g.l - g.w / 2) / (g.w / 2 + REACH))) * LEAN * a : 0, ty = g ? Math.max(-1, Math.min(1, (py - g.t - g.h / 2) / (g.h / 2 + REACH))) * LEAN * a : 0;
    for (let d = dt; d > 0; d -= .004) { const h = Math.min(.004, d); s.vx += (-(s.x - tx) * 420 - s.vx * 19) * h; s.x += s.vx * h; s.vy += (-(s.y - ty) * 420 - s.vy * 19) * h; s.y += s.vy * h; }
    if (!g && Math.abs(s.x) < .05 && Math.abs(s.y) < .05 && Math.abs(s.vx) < 2 && Math.abs(s.vy) < 2) { if (el.isConnected) el.style.translate = ''; live.delete(el); }
    else { if (el.isConnected) el.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`; else live.delete(el); moving = true; }
  }
  if (moving) raf = requestAnimationFrame(frame);
  cost.frame += performance.now() - t0; cost.frames++;
}
function paint(w, g, a) {
  const k = (down ? 1 : .55) * Math.min(1, a * 1.6), x = px - g.l - SPOT / 2, y = py - g.t - SPOT / 2, m = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
  w.spot.style.transform = m; w.glint.style.transform = m; w.w.style.opacity = k.toFixed(3);
}
const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

// the one handler
function on(e) {
  if (!e.isPrimary) return;
  const type = e.type;
  // the glass is measured in the next frame, not here: a touch must never wait for the page to be laid out
  if (type === 'pointerdown' || (type === 'pointermove' && !seen)) { if (off()) return; raise(); if (stale || type === 'pointerdown' || performance.now() - at > 400) need = true; }
  if (type === 'pointerdown') { down = true; seen = true; px = e.clientX; py = e.clientY; onEl = null; }
  else if (type === 'pointermove') {
    if (off()) return; if (e.pointerType === 'touch' && !down) return;
    const age = performance.now() - at; if ((stale && age > 150) || age > 1000) need = true;   // the page may have changed under a resting mouse
    seen = true; px = e.clientX; py = e.clientY;
    if (down) { const g = G.find(g => gap(g, px, py) === 0), el = g?.el || null; if (el !== onEl) { if (el && onEl !== null && el.id !== 'tabs' && !el.closest('#tabs')) { try { navigator.vibrate?.(4); } catch { /* not allowed here */ } } onEl = el; } }
  } else { down = false; drift = type === 'pointercancel' && e.pointerType === 'touch'; if (!drift && e.pointerType !== 'mouse') seen = false; }
  kick();
}
// When the page takes a touch over to scroll, the pointer is cancelled but the finger is still there. Its place then comes from the
// touch itself (passive, so scrolling never waits for it), for as long as nothing has actually scrolled, and nothing leans.
function follow(e) {
  if (!drift) return;
  const t = e.touches[0]; if (!t || e.type !== 'touchmove') { drift = false; seen = false; return kick(); }
  px = t.clientX; py = t.clientY; kick();
}
for (const t of ['touchmove', 'touchend', 'touchcancel']) addEventListener(t, follow, { passive: true });
for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(t, on, { passive: true });
// anything that moves the page only marks the measurements as old; nothing is read here
// and once the page really scrolls under a finger, the light lets go: nothing of it runs during a scroll
addEventListener('scroll', () => { stale = true; if (drift) { drift = false; seen = false; kick(); } }, { passive: true, capture: true });
addEventListener('resize', () => { stale = true; }, { passive: true });
addEventListener('hashchange', () => { G = []; stale = true; seen = false; kick(); });   // a new page: what was lit is gone
document.documentElement.addEventListener('pointerleave', () => { if (drift) return; seen = false; down = false; kick(); });
export const lightStats = () => ({ pieces: G.length, lit: wins.filter(w => w.el).length, leaning: live.size, ...cost });
