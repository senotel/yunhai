// Chapter 2 of Base Camp is one train ride, seen from the seat by the window: first light, morning, rain, a tunnel, gold, dusk, the city at night.
// It is one world all the way (one row of mountains, one wire beside the track), and only the hour moves on. Drawn live, so that it answers
// the hand: lean to look around, wipe the fogged glass. The wire is the red thread of the journey.
import { clamp, mix, ease, moon, sun } from './journey-art.js';
const TAU = Math.PI * 2, rnd = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`, tint = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
// the light of each hour: high sky, middle, horizon, the color of the ground's shadow, the wall of the carriage
const HOURS = [
  [0, '#38406e', '#c98593', '#ffd6a8', '#2b2a4a', '#2a2230'], [.2, '#5f97cb', '#aed3e6', '#f7ecd2', '#2f5a5c', '#3b3430'], [.38, '#4d90c8', '#9fcfe3', '#e4f1ec', '#2a5e52', '#40382f'],
  [.5, '#59666f', '#8b989e', '#bac2c1', '#38474a', '#2a2a2b'], [.66, '#56689a', '#e8a874', '#ffe2a2', '#4a4238', '#3a2a20'], [.82, '#2a2450', '#b0527c', '#ff9f70', '#241d3c', '#24182a'], [1, '#050817', '#101a3c', '#2a3564', '#070a18', '#14121c']
].map(([h, ...c]) => [h, c.map(rgb)]);
const light = h => { let i = 0; while (i < HOURS.length - 2 && HOURS[i + 1][0] < h) i++; const [a, A] = HOURS[i], [b, B] = HOURS[i + 1], t = clamp((h - a) / (b - a)); return A.map((c, j) => tint(c, B[j], t)); };
// towers of limestone: steep sides, soft tops, each in its own place; x in world units
function karst(x, w, s) { let y = 0; const c = Math.floor(x / w); for (let i = c - 1; i <= c + 1; i++) { const m = (i + .5 + (rnd(i, s) - .5) * .6) * w, r = w * mix(.3, .62, rnd(i, s + 1)), d = Math.abs(x - m) / r, h = mix(.32, 1, rnd(i, s + 2)); y = Math.max(y, h / (1 + Math.pow(d, 4.2))); } return y; }
const rough = (x, s) => Math.sin(x * .11 + s) * .5 + Math.sin(x * .27 + s * 2) * .3 + Math.sin(x * .63 + s * 3) * .2;
function towers(g, W, base, high, x0, w, s, fill) {
  g.beginPath(); g.moveTo(-2, base); for (let x = -2; x <= W + 3; x += 3) g.lineTo(x, base - high * karst(x + x0, w, s) - high * .035 * rough(x + x0, s)); g.lineTo(W + 3, base); g.closePath(); g.fillStyle = fill; g.fill();
}
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function city(kit, C) {
  return kit.once('ridecity', () => { const c = document.createElement('canvas'), w = 1400, h = 420; c.width = w; c.height = h; const g = c.getContext('2d');
    for (let L = 0; L < 2; L++) for (let i = 0; i < 26; i++) {
      const x = i * w / 26 + rnd(i, L) * 20, bw = mix(26, 58, rnd(i, L + 3)), bh = mix(90, L ? 250 : 390, Math.pow(rnd(i, L + 5), 1.6)); const d = g.createLinearGradient(0, h - bh, 0, h); d.addColorStop(0, L ? '#0b1027' : '#141b3d'); d.addColorStop(1, L ? '#131a38' : '#222c5a'); g.fillStyle = d; g.fillRect(x, h - bh, bw, bh);
      for (let yy = h - bh + 8; yy < h - 8; yy += 8) for (let xx = x + 5; xx < x + bw - 6; xx += 7) { const q = rnd(xx * 3.1 + yy, L + i); if (q > .62) { g.fillStyle = q > .985 ? '#ff6d86' : q > .8 ? '#ffe3b0' : '#ffcf8c'; g.globalAlpha = mix(.25, .95, rnd(xx, yy)); g.fillRect(xx, yy, 3, 3.4); } } g.globalAlpha = 1;
    } return c; });
}
// h: the hour (0 first light … 1 night). mode: rain, tunnel, city
export function ride(h, mode) {
  return (g, k, t, hand, _s, o) => {
    const { W, H, S } = k, [hi, mid, low, dark, wall] = light(h), x = W * .055, y = H * .045, w = W * .89, b = H * .60, R = S * .09;
    // the train's own way: it breathes, and it answers a hand that leans
    o.lean = mix(o.lean || 0, hand ? clamp((hand.x - W / 2) / W, -.5, .5) : 0, .06); const go = t * 1 + 4 * ease(0, 4, t), jog = Math.sin(t * 2.1) * .5 + Math.sin(t * 5.3) * .25;
    g.fillStyle = css(wall); g.fillRect(0, 0, W, H);
    g.save(); round(g, x, y, w, b - y, R); g.clip(); g.translate(0, jog * .7);
    const hz = H * .425, px = o.lean * W * .5;
    let d = g.createLinearGradient(0, y, 0, hz); d.addColorStop(0, css(hi)); d.addColorStop(.62, css(mid)); d.addColorStop(1, css(low)); g.fillStyle = d; g.fillRect(0, 0, W, H);
    if (mode === 'tunnel') {
      g.fillStyle = '#060608'; g.fillRect(0, 0, W, H); const v = t * 1.15;
      for (let i = 0; i < 5; i++) { const f = ((i / 5 + v) % 1), X = W * 1.5 - f * W * 2.2; const q = g.createLinearGradient(X - W * .34, 0, X + W * .1, 0); q.addColorStop(0, 'rgba(255,190,120,0)'); q.addColorStop(.72, 'rgba(255,205,150,.5)'); q.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = q; g.fillRect(X - W * .34, H * .19, W * .44, S * .012); g.globalAlpha = .16; g.fillRect(X - W * .34, H * .12, W * .44, H * .2); g.globalAlpha = 1; }
      // the wall of rock, just seen, and the lamp of the carriage in the black glass
      for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(255,220,180,${.05 - i * .008})`; g.lineWidth = 1; g.beginPath(); for (let X = 0; X <= W; X += 8) { const Y = H * (.3 + i * .075) + rough(X + v * 1600, i) * 5; X ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }
      const L = g.createRadialGradient(W * (.3 - o.lean * .2), H * .16, 0, W * (.3 - o.lean * .2), H * .16, S * .5); L.addColorStop(0, 'rgba(255,214,160,.5)'); L.addColorStop(.12, 'rgba(255,190,120,.2)'); L.addColorStop(1, 'rgba(255,180,110,0)'); g.fillStyle = L; g.fillRect(0, 0, W, H);
    } else {
      const day = clamp(1 - Math.abs(h - .4) / .5), sx = W * mix(.78, .24, clamp(h / .85)) - px * .1, sy = mix(hz * .93, H * .13, Math.sin(clamp(h / .85) * Math.PI));
      if (h >= .92) { for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${mix(.15, .8, rnd(i, 9)) * (.75 + .25 * Math.sin(t * 2 + i))})`; g.fillRect(rnd(i, 7) * W, y + rnd(i, 8) * hz * .7, 1.4, 1.4); } moon(g, W * .7 - px * .1, H * .15, S * .075, 1); } else if (mode !== 'rain') sun(g, sx, sy, S * .06, 1, h > .55 || h < .1 ? 1 : .6);
      // clouds that belong to the hour
      for (let i = 0; i < 5; i++) { const cx = ((rnd(i, 20) * 1.6 * W - go * (3 + i) - px * .2) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * .3, cy = mix(y + H * .04, hz * .72, rnd(i, 21)), cw = S * mix(.3, .7, rnd(i, 22)); const q = g.createRadialGradient(cx, 0, 0, cx, 0, cw); q.addColorStop(0, css(tint(low, [255, 255, 255], .3), mode === 'rain' ? .3 : .42)); q.addColorStop(1, css(low, 0)); g.save(); g.translate(0, cy); g.scale(1, .13); g.fillStyle = q; g.beginPath(); g.arc(cx, 0, cw, 0, TAU); g.fill(); g.restore(); }
      const lay = [[.34, W * .42, 9, .20, .22, 1], [.27, W * .33, 22, .42, .38, 4], [.18, W * .27, 52, .66, .6, 8]];
      lay.forEach(([up, cw, sp, dep, a, s], i) => {
        const X = go * sp + px * (.2 + i * .3) + 900 * i, top = tint(low, dark, dep), foot = tint(low, dark, dep * .45), q = g.createLinearGradient(0, hz - H * up, 0, hz); q.addColorStop(0, css(top)); q.addColorStop(1, css(foot)); towers(g, W, hz + 2, H * up, X, cw, s, q);
        const m = g.createLinearGradient(0, hz - H * .1, 0, hz + 4); m.addColorStop(0, css(low, 0)); m.addColorStop(1, css(low, .5 - i * .12)); g.fillStyle = m; g.fillRect(0, hz - H * .1, W, H * .1 + 4); });
      if (mode === 'city') { const c = city(k), s = H * .3 / 420, cw = 1400 * s, X = -((go * 26 + px) % cw); g.globalAlpha = ease(0, 1.5, t); for (let q = X; q < W; q += cw) g.drawImage(c, q, hz - H * .285, cw, H * .3); g.globalAlpha = 1; }
      // fields full of water: the sky lies in them, and the paths between them run past
      d = g.createLinearGradient(0, hz, 0, b); d.addColorStop(0, css(tint(low, dark, .12))); d.addColorStop(.5, css(tint(mid, dark, .3))); d.addColorStop(1, css(tint(hi, dark, .55))); g.fillStyle = d; g.fillRect(0, hz, W, H);
      if (mode !== 'rain') { const q = g.createLinearGradient(0, hz, 0, b); q.addColorStop(0, h > .9 ? 'rgba(210,222,255,.35)' : css(tint(low, [255, 255, 255], .5), .75)); q.addColorStop(1, css(low, 0)); g.fillStyle = q; const c = h > .9 ? W * .7 - px * .1 : sx; for (let i = 0; i < 9; i++) { const Y = hz + (b - hz) * Math.pow(i / 9, 1.4) + 2, ww = S * (.05 + i * .012) * (1 + .4 * Math.sin(t * 2.3 + i * 2)); g.fillRect(c - ww, Y, ww * 2, 1.6 + i * .3); } }
      const rows = 8; for (let i = 0; i < rows; i++) {
        const f = Math.pow((i + 1) / rows, 1.9), Y = hz + (b - hz) * f, th = 1 + 6 * f, sp = 70 + 520 * f, gap = W * (.24 + .9 * f), X = go * sp * .55 + px * (1 + 2 * f), Y0 = hz + (b - hz) * Math.pow(i / rows, 1.9);
        g.fillStyle = css(tint(dark, tint([70, 120, 70], low, .25), day * .55), .72); g.fillRect(0, Y - th * .5, W, th);
        g.beginPath(); for (let j = Math.floor(X / gap) - 1; j < (X + W) / gap + 2; j++) { const q = j * gap - X + rnd(j, i) * gap * .4, sl = (q - W / 2) * .22; g.moveTo(q, Y); g.lineTo(q - sl, Y0); g.lineTo(q - sl + th * .8, Y0); g.lineTo(q + th * 1.6, Y); } g.fill();
        // young rice, in lines
        if (i > 1 && i < 7) { g.strokeStyle = css(tint([90, 150, 80], dark, 1 - day * .8), .42); g.lineWidth = Math.max(.7, 1.6 * f); g.beginPath(); for (let j = Math.floor(X / 9); j < (X + W) / 9 + 1; j++) { if (rnd(Math.floor(j / 22), i + 30) < .45) continue; const q = j * 9 - X; g.moveTo(q, Y - th); g.lineTo(q + 1.2 * Math.sin(t * 2 + j), Y - th - 3 - 8 * f); } g.stroke(); }
      }
      // houses with someone home
      for (let j = Math.floor((go * 60 + px) / 620) - 1; j < (go * 60 + px + W) / 620 + 1; j++) { const q = j * 620 - go * 60 - px + rnd(j, 40) * 260, Y = hz + H * .018, s = S * .05; if (q < -80 || q > W + 80) continue; g.fillStyle = css(tint(dark, low, .16)); g.fillRect(q, Y - s, s * 1.8, s); g.beginPath(); g.moveTo(q - s * .4, Y - s * .92); g.quadraticCurveTo(q + s * .5, Y - s * 1.25, q + s * .9, Y - s * 1.7); g.quadraticCurveTo(q + s * 1.3, Y - s * 1.25, q + s * 2.2, Y - s * .92); g.fill(); if (h > .6 || h < .1 || mode === 'rain') { g.fillStyle = 'rgba(255,205,130,.95)'; g.fillRect(q + s * .5, Y - s * .62, s * .24, s * .3); g.fillRect(q + s * 1.05, Y - s * .62, s * .24, s * .3); } }
      // the wire beside the track: poles go by, and between them hangs the thread
      const D = W * 1.1, X = go * 210 + px * 2.4, top = H * .2, sag = H * .055, n0 = Math.floor(X / D) - 1; g.lineCap = 'round';
      const wire = u => { const f = u / D - Math.floor(u / D); return top + sag * 4 * f * (1 - f) + Math.sin(t * 1.7 + u * .01) * 1.6 * Math.sin(f * Math.PI); };
      for (let j = n0; j < n0 + 4; j++) { const q = j * D - X; g.strokeStyle = css(tint(dark, [0, 0, 0], .35), .9); g.lineWidth = S * .013; g.beginPath(); g.moveTo(q, top - H * .02); g.lineTo(q, H); g.stroke(); g.lineWidth = S * .009; g.beginPath(); g.moveTo(q - S * .045, top); g.lineTo(q + S * .045, top); g.stroke(); }
      for (const [lw, a] of [[5, .2], [1.8, 1]]) { g.strokeStyle = h > .75 ? `rgba(255,92,130,${a})` : `rgba(196,30,66,${a})`; g.lineWidth = lw; g.beginPath(); for (let q = -6; q <= W + 6; q += 6) q < 0 ? g.moveTo(q, wire(q + X)) : g.lineTo(q, wire(q + X)); g.stroke(); }
      if (mode === 'rain') fog(g, k, t, hand, o, { x, y, w, b, low, dark });
    }
    // the glass itself: a wide soft reflection
    d = g.createLinearGradient(0, y, w, b); d.addColorStop(.18, 'rgba(255,255,255,0)'); d.addColorStop(.3, 'rgba(255,255,255,.10)'); d.addColorStop(.42, 'rgba(255,255,255,.02)'); d.addColorStop(.5, 'rgba(255,255,255,.07)'); d.addColorStop(.6, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, W, H); g.restore();
    inside(g, k, t, { x, y, w, b, R, low, mid, wall, o, jog, dim: mode === 'tunnel' });
    return null;
  };
}
// rain on the glass, breath on the inside of it: a finger clears it
function fog(g, k, t, hand, o, { x, y, w, b, low }) {
  const { W, H, S, dpr } = k, q = Math.min(1.5, dpr); if (!o.fog) { const c = o.fog = document.createElement('canvas'); c.width = W * q; c.height = H * q; o.fg = c.getContext('2d'); o.fg.scale(q, q); o.fg.lineCap = o.fg.lineJoin = 'round'; o.lay = a => { const f = o.fg; f.globalCompositeOperation = 'source-over'; f.fillStyle = css(tint(low, [255, 255, 255], .28), a); f.fillRect(0, 0, W, H); }; o.lay(.82); o.drop = Array.from({ length: 16 }, (_, i) => ({ x: x + rnd(i, 50) * w, y: y + rnd(i, 51) * (b - y), v: 0, r: mix(1.6, 3.4, rnd(i, 52)), z: rnd(i, 53) * 5 })); }
  const f = o.fg; if ((o.n = (o.n || 0) + 1) % 40 === 0 && !hand) o.lay(.012); f.globalCompositeOperation = 'destination-out';
  // before anyone touches it, a slow stroke shows that the glass can be wiped
  if (!hand && !o.own) { const m = t < .5 ? 0 : Math.min(1, (t - .5) / 1.7), at = u => [x + w * (.16 + .68 * u), y + (b - y) * (.4 + .2 * Math.sin(u * 9.5))]; o.m ??= 0; if (m > o.m) { f.strokeStyle = 'rgba(0,0,0,.92)'; f.lineWidth = S * .15; f.beginPath(); f.moveTo(...at(o.m)); for (let u = o.m; u < m; u += .02) f.lineTo(...at(u)); f.lineTo(...at(m)); f.stroke(); o.m = m; } }
  if (hand) { o.own = 1; f.strokeStyle = 'rgba(0,0,0,.9)'; f.lineWidth = S * .11; f.shadowColor = '#000'; f.shadowBlur = 5; f.beginPath(); f.moveTo(...(o.was || [hand.x, hand.y])); f.lineTo(hand.x + .01, hand.y); f.stroke(); f.shadowBlur = 0; o.was = [hand.x, hand.y]; } else o.was = null;
  for (const p of o.drop) { p.z -= .016; if (p.z < 0) { p.v = Math.min(p.v + .03, 2.2); const y0 = p.y; p.y += p.v; p.x += Math.sin(p.y * .09 + p.r) * .25; f.strokeStyle = 'rgba(0,0,0,.55)'; f.lineWidth = p.r * 1.7; f.beginPath(); f.moveTo(p.x, y0); f.lineTo(p.x, p.y); f.stroke(); if (rnd(Math.floor(p.y / 40), p.r) > .93) { p.z = .5; p.v = 0; } if (p.y > b + 6) { p.y = y - 4; p.x = x + rnd(t, p.r) * w; p.z = 1 + rnd(t, 3) * 4; p.v = 0; } } }
  g.drawImage(o.fog, 0, 0, W, H);
  for (const p of o.drop) { const d = g.createRadialGradient(p.x - p.r * .3, p.y - p.r * .5, 0, p.x, p.y, p.r * 1.5); d.addColorStop(0, 'rgba(255,255,255,.95)'); d.addColorStop(.5, css(tint(low, [40, 60, 70], .4), .5)); d.addColorStop(1, 'rgba(255,255,255,.3)'); g.fillStyle = d; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 1.35, 0, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 26; i++) { const z = (rnd(i, 60) + t * (1.4 + rnd(i, 61))) % 1, X = x + ((rnd(i, 62) + z * .3) % 1) * w, Y = y + z * (b - y); g.moveTo(X, Y); g.lineTo(X + 5, Y + 15); } g.stroke();
}
// the carriage: the frame, curtains that swing with the train, a small table and a glass of tea
function inside(g, k, t, { x, y, w, b, R, low, mid, wall, o, jog, dim }) {
  const { W, H, S } = k, warm = tint(wall, [255, 214, 170], .16); let d = g.createLinearGradient(0, b, 0, H); d.addColorStop(0, css(tint(wall, low, .13))); d.addColorStop(.5, css(wall)); d.addColorStop(1, css(tint(wall, [0, 0, 0], .5)));
  g.fillStyle = d; g.beginPath(); g.rect(0, 0, W, H); g.roundRect(x, y, w, b - y, R); g.fill('evenodd');
  for (const [i, c, l] of [[-3, tint(wall, [0, 0, 0], .45), 7], [1.5, warm, 1.4], [-6.5, tint(warm, [255, 255, 255], .25), 1]]) { g.strokeStyle = css(c, l === 1 ? .5 : .95); g.lineWidth = l; round(g, x + i, y + i, w - 2 * i, b - y - 2 * i, R - i); g.stroke(); }
  // curtains: folds that are lit from outside
  for (const side of [0, 1]) { const cw = W * .115, sw = Math.sin(t * 1.3 + side) * 1.6 + jog; g.save(); if (side) { g.translate(W, 0); g.scale(-1, 1); } g.beginPath(); g.moveTo(0, 0); g.lineTo(cw * 1.05, 0); g.bezierCurveTo(cw * 1.1 + sw * .4, b * .3, cw * .95 + sw, b * .55, cw * .62 + sw, b * .74); g.bezierCurveTo(cw * .8 + sw * 1.5, b * .9, cw * .95 + sw * 1.8, b, cw * .98 + sw * 2, b * 1.06); g.lineTo(0, b * 1.06); g.closePath(); g.clip(); const n = 6, c0 = tint(tint(wall, mid, .42), [255, 240, 225], .1), c1 = tint(wall, [0, 0, 0], .25);
    for (let i = 0; i < n; i++) { const a = i / n * cw * 1.12, e = (i + 1) / n * cw * 1.12 + 1, q = g.createLinearGradient(a + sw * .6, 0, e + sw * .6, 0); q.addColorStop(0, css(c1)); q.addColorStop(.34, css(tint(c1, c0, .75))); q.addColorStop(.52, css(tint(c0, low, .3))); q.addColorStop(.7, css(tint(c1, c0, .6))); q.addColorStop(1, css(c1)); g.fillStyle = q; g.beginPath(); g.moveTo(a, 0); g.lineTo(e, 0); g.quadraticCurveTo(mix(a, cw * .3, .3) + sw, b * .74, e * .98 + sw * 2, b * 1.06); g.lineTo(a * .98 + sw * 2, b * 1.06); g.quadraticCurveTo(mix(a, cw * .3, .5) + sw, b * .74, a, 0); g.fill(); }
    g.fillStyle = 'rgba(176,28,58,.95)'; g.beginPath(); g.ellipse(cw * .3 + sw, b * .742, cw * .42, S * .011, .06, 0, TAU); g.fill(); g.restore(); }
  // the table under the window
  const ty = b + H * .035; d = g.createLinearGradient(0, ty, 0, ty + H * .06); d.addColorStop(0, css(tint(warm, low, dim ? .06 : .32))); d.addColorStop(.2, css(tint(wall, low, .2))); d.addColorStop(1, css(tint(wall, [0, 0, 0], .3))); g.fillStyle = 'rgba(0,0,0,.28)'; round(g, W * .1, ty + 5, W * .8, H * .06, 12); g.fill(); g.fillStyle = d; round(g, W * .08, ty, W * .84, H * .042, 10); g.fill();
  const cx = W * .72, cy = ty + H * .008, r = S * .052, hh = S * .12, sl = Math.sin(t * 2.1) * .045 + Math.sin(t * 5.3) * .02 - (o.lean || 0) * .16; g.save(); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(cx + 3, cy + 2, r * 1.15, r * .3, 0, 0, TAU); g.fill();
  const glass = () => { g.beginPath(); g.moveTo(cx - r, cy - hh); g.lineTo(cx - r * .86, cy - r * .1); g.quadraticCurveTo(cx - r * .8, cy + r * .2, cx, cy + r * .22); g.quadraticCurveTo(cx + r * .8, cy + r * .2, cx + r * .86, cy - r * .1); g.lineTo(cx + r, cy - hh); };
  g.save(); glass(); g.clip(); const lv = cy - hh * .66; d = g.createLinearGradient(cx - r, 0, cx + r, 0); d.addColorStop(0, 'rgba(150,84,22,.9)'); d.addColorStop(.35, 'rgba(238,170,74,.9)'); d.addColorStop(.7, 'rgba(206,126,40,.9)'); d.addColorStop(1, 'rgba(120,62,16,.92)'); g.fillStyle = d; g.beginPath(); g.moveTo(cx - r * 1.2, lv - sl * r * 2); g.lineTo(cx + r * 1.2, lv + sl * r * 2); g.lineTo(cx + r * 1.2, cy + r); g.lineTo(cx - r * 1.2, cy + r); g.fill();
  for (let i = 0; i < 4; i++) { g.save(); g.translate(cx + (rnd(i, 70) - .5) * r * 1.1, cy - r * .1 - (i % 2) * r * .5 + Math.sin(t * 1.1 + i) * 1.5); g.rotate(rnd(i, 71) * 3 + sl); g.fillStyle = 'rgba(60,74,26,.85)'; g.beginPath(); g.ellipse(0, 0, r * .3, r * .08, 0, 0, TAU); g.fill(); g.restore(); }
  g.fillStyle = 'rgba(255,232,180,.75)'; g.beginPath(); g.ellipse(cx, lv, r * .95, r * .16, sl, 0, TAU); g.fill(); g.restore();
  glass(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.1; g.stroke(); g.beginPath(); g.ellipse(cx, cy - hh, r, r * .22, 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - r * .68, cy - hh * .84); g.lineTo(cx - r * .6, cy - r * .4); g.stroke();
  for (let i = 0; i < 3; i++) { const f = (t * .22 + i / 3) % 1; g.strokeStyle = `rgba(255,255,255,${.2 * Math.sin(f * Math.PI)})`; g.lineWidth = 3 + 5 * f; g.beginPath(); for (let j = 0; j < 9; j++) { const u = f * .7 + j * .035, X = cx + Math.sin(u * 7 + i * 2 + t * .6) * r * .55 * u * 1.4, Y = cy - hh - u * S * .24; j ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); } g.restore();
}
export const RIDE = { dawn: ride(0), morning: ride(.2), noon: ride(.38), rain: ride(.5, 'rain'), mist: ride(.76, 'rain'), tunnel: ride(.6, 'tunnel'), gold: ride(.66), ridedusk: ride(.82), ridenight: ride(1), cityline: ride(1, 'city') };
