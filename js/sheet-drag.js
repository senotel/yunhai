// One drag for every sheet and dialog. The sheet follows the finger 1:1 from anywhere that is not scrolling, keeps the speed it is
// let go with, and either leaves in that same motion (the backdrop clearing in step with it) or springs back. A touch at any moment,
// also while it is opening, settling or leaving, takes hold of it where it is. Only `translate` and one custom property ever change.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

// A damped spring stepped in small fixed slices, so a slow frame cannot make it jump. zeta 1: no overshoot; below 1 it overshoots a little.
// Returns { stop }. tick(x, v) each frame; done() once, when it has come to rest or when over(x) says it has arrived.
export function spring({ from, to, v = 0, k = 320, zeta = 1, tick, done, over }) {
  const c = 2 * zeta * Math.sqrt(k); let x = from, raf = 0, last = 0, live = true;
  const frame = t => {
    if (!live) return;
    let dt = Math.min(.05, last ? (t - last) / 1000 : 1 / 60); last = t;
    for (; dt > 1e-6; dt -= .004) { const h = Math.min(.004, dt); v += (-(x - to) * k - v * c) * h; x += v * h; }
    const end = over ? over(x) : Math.abs(x - to) < .4 && Math.abs(v) < 12;
    if (end) { live = false; tick(over ? x : to, 0); done?.(); return; }
    tick(x, v); raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { stop() { live = false; cancelAnimationFrame(raf); }, get v() { return v; } };
}
// Where something let go at this speed would come to rest (the deceleration of a scroll view), in px from where it is.
export const project = (v, rate = .998) => v / 1000 * rate / (1 - rate) * .5;
// Past an edge the thing still follows, less and less.
export const rubber = (d, room = 240) => d * room * .55 / (room + .55 * d);
// Speed from the last moments of a gesture only: what the finger was doing when it left, not its average.
// Times are the finger's own (the event's time stamp), not when the page got round to it: on a slow phone the two are a frame or more apart.
const when = () => globalThis.event?.timeStamp || performance.now();
export function tracker() {
  let s = [];
  return { add(y, t = when()) { s.push([t, y]); while (s.length > 2 && t - s[0][0] > 90) s.shift(); },
    v(now = when()) { if (s.length < 2 || now - s.at(-1)[0] > 80) return 0; const [t0, y0] = s[0], [t1, y1] = s.at(-1); return t1 > t0 ? (y1 - y0) / (t1 - t0) * 1000 : 0; },
    clear() { s = []; } };
}
// Should a sheet let go at offset y (px down) with speed v (px/s) leave? A flick is enough, and so is about a third of its height; a tall sheet
// asks for no longer a pull than a short one.
export const leaves = (y, v, h) => y > 0 && v > -120 && (y > 24 && v > 500 || v > 900 || y + project(v) * .5 > Math.min(h * .33, 200));

const scrollerOf = (el, root) => { for (; el && el !== root; el = el.parentElement) { if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return el; } return root; };

export function sheetDrag(dlg, { close = () => dlg.close() } = {}) {
  let y = 0, H = 1, g = null, run = null, tr = tracker(), kill = null;
  const put = () => { dlg.style.translate = `0 ${y.toFixed(1)}px`; dlg.style.setProperty('--sd', Math.max(0, Math.min(1, 1 - y / H)).toFixed(3)); };
  const clear = () => { dlg.classList.remove('drag', 'snap'); dlg.style.translate = ''; dlg.style.removeProperty('--sd'); y = 0; };
  const still = () => { run?.stop(); run = null; };
  // take hold: from rest, from the middle of its own opening, or from a settle that is under way
  function hold() {
    if (!run) { const t = getComputedStyle(dlg).translate.split(' ')[1]; y = parseFloat(t) || 0; }
    still(); H = dlg.offsetHeight || 1; dlg.classList.add('drag'); put();
  }
  function release(v) {
    dlg.classList.remove('held');
    const go = leaves(y, v, H);
    if (calm()) { if (go) { dlg.classList.add('snap'); close(); requestAnimationFrame(clear); } else clear(); return; }
    if (go) run = spring({ from: y, to: H + 40, v: Math.max(v, 380), k: 210, tick: x => { y = x; put(); }, over: x => x >= H + 2,
      done: () => { run = null; dlg.classList.add('snap'); close(); requestAnimationFrame(() => requestAnimationFrame(clear)); } });
    // let go early: back up, with a little overshoot only when the finger gave it speed
    else run = spring({ from: y, to: 0, v, k: 380, zeta: Math.abs(v) > 300 ? .8 : 1, tick: x => { y = x; put(); }, done: () => { run = null; clear(); } });
  }
  const move = (cy, e) => {
    if (!g.on) {
      const dy = cy - g.y0, dx = g.cx - g.x0;
      if (g.lock || (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy))) { g.lock = true; return; }   // a sideways gesture belongs to what is under it
      const flat = g.sc.scrollHeight <= g.sc.clientHeight + 1;
      if (!run && (g.sc.scrollTop > 0 || dy <= 0 && !flat)) { g.y0 = cy; g.t0 = when(); return; }           // the content is scrolling, or the finger is going up
      if (!run && Math.abs(dy) < 4) return;
      hold(); g.on = true; g.base = cy - y; dlg.classList.add('held'); tr.clear(); tr.add(g.y0, g.t0);   // a quick flick may bring a single move: it is measured from where it began
    }
    if (e?.cancelable) e.preventDefault();
    const d = cy - g.base; y = d < 0 ? -rubber(-d, 120) : d; tr.add(cy); put();
  };
  const end = cancel => { const was = g; g = null; if (was?.on) release(cancel ? 0 : tr.v()); return was?.on; };

  dlg.addEventListener('touchstart', e => {
    if (e.touches.length > 1 || e.target.closest('[data-nodrag]')) { g = null; return; }
    const t = e.touches[0]; g = { id: t.identifier, x0: t.clientX, y0: t.clientY, cx: t.clientX, t0: when(), sc: scrollerOf(e.target, dlg), on: false };
    if (run) { hold(); g.on = true; g.base = t.clientY - y; dlg.classList.add('held'); tr.clear(); tr.add(t.clientY); }   // caught in flight
  }, { passive: true });
  dlg.addEventListener('touchmove', e => { if (!g) return; const t = [...e.touches].find(x => x.identifier === g.id); if (!t) return; g.cx = t.clientX; move(t.clientY, e); }, { passive: false });
  dlg.addEventListener('touchend', e => { if (g && ![...e.touches].some(x => x.identifier === g.id)) end(false); });
  dlg.addEventListener('touchcancel', () => end(true));
  // a mouse or a pen drags it the same way; text fields keep their own dragging
  dlg.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button || e.target.closest('input,textarea,[contenteditable],[data-nodrag]')) return;
    const inside = e.target !== dlg; if (!inside && !run) return;
    g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, cx: e.clientX, t0: when(), sc: scrollerOf(e.target, dlg), on: false, mouse: true };
    if (run) { hold(); g.on = true; g.base = e.clientY - y; tr.clear(); }
    const mv = ev => { if (!g || ev.pointerId !== g.id) return; g.cx = ev.clientX; if (!g.on && g.sc.scrollTop > 0) return; move(ev.clientY); if (g?.on) ev.preventDefault(); };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (g?.mouse && end(ev.type === 'pointercancel')) {   // the click that follows a drag is not a tap on what lay under it
        kill = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', kill, true); setTimeout(() => removeEventListener('click', kill, true), 60);
      }
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  // closed some other way while it was moving (Back, Esc, a button): nothing of the drag is left behind
  dlg.addEventListener('close', () => { still(); g = null; requestAnimationFrame(() => { if (!dlg.open) clear(); }); });
  return { get y() { return y; }, settle: release };
}
