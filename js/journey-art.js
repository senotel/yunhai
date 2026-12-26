// The places of Base Camp, drawn by hand in code: nothing here is a picture file. They move in one
// unbroken shot, and every stop of the chapter opens on one of them (js/camp.js). Each place is a function of time, so it is always alive.
// Two things run through all of it: a red thread (in an old Chinese story it ties together the people who are meant to meet) and a circle
// (the moon, a table, the sun, a character). Crimson belongs to the thread alone.
import { RIDE } from './ride-art.js';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
const TAU = Math.PI * 2, rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, t, al = 1) => { a = hex(a); b = hex(b); return `rgba(${a.map((v, i) => Math.round(mix(v, b[i], t))).join()},${al})`; };
const sheet = (w, h, k, draw) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); g.scale(k, k); draw(g); return c; };
const noise = seed => { const r = rng(seed), v = Array.from({ length: 512 }, r); return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(v[i & 511], v[i + 1 & 511], u); }; };
const glow = (g, x, y, r, rgb, a) => { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(${rgb},${a})`); d.addColorStop(.35, `rgba(${rgb},${a * .36})`); d.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
const fall = (g, W, H, stops) => { const d = g.createLinearGradient(0, 0, 0, H); stops.forEach(([p, c]) => d.addColorStop(p, c)); g.fillStyle = d; g.fillRect(0, 0, W, H); };

/* ---------- what is worked out once for a screen size ---------- */
export function studio(W, H, dpr) {
  const S = Math.min(W, H * .62), kit = { W, H, S, dpr, cache: new Map() };
  kit.once = (name, make) => { if (!kit.cache.has(name)) kit.cache.set(name, make()); return kit.cache.get(name); };
  return kit;
}
const stars = (g, k, t, a) => {
  const list = k.once('stars', () => { const r = rng(7); return Array.from({ length: Math.round(k.W * k.H / 2600) }, () => [r() * k.W, r() ** 1.5 * k.H * .75, .35 + r() ** 4 * 1.25, r() * 40]); });
  for (const [x, y, s, p] of list) { g.fillStyle = `rgba(235,240,255,${a * (.35 + .4 * Math.sin(t * .9 + p) ** 2)})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
};
// soft banks of mist: a few wide blurred shapes made once, slid past at different speeds
const mist = (g, k, t, y, h, rgb, a, seed = 1) => {
  const c = k.once('mist' + seed + rgb, () => sheet(k.W * 2, 160, .5, q => { const r = rng(seed * 91); for (let i = 0; i < 26; i++) { const x = r() * k.W * 2, w = 60 + r() * k.W * .42, yy = 60 + r() * 40; for (const o of [-k.W * 2, 0, k.W * 2]) { q.save(); q.translate(x + o, yy); q.scale(1, .16 + r() * .06); glow(q, 0, 0, w, rgb, .3); q.restore(); } } }));
  const x = -((t * 9 * (seed % 2 ? 1 : .6) + seed * 137) % (k.W * 2)); g.globalAlpha = a; g.drawImage(c, x, y, k.W * 2, h); g.drawImage(c, x + k.W * 2, y, k.W * 2, h); g.globalAlpha = 1;
};

/* ---------- the circle: what it is made of ---------- */
export function moon(g, x, y, r, a = 1, t = 0) {
  if (a <= 0 || r < .5) return; g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; glow(g, x, y, r * 5.2, '150,170,220', .2); glow(g, x, y, r * 2.1, '225,232,255', .34); g.globalCompositeOperation = 'source-over';
  const d = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); d.addColorStop(0, '#fffdf6'); d.addColorStop(.7, '#f0ede2'); d.addColorStop(1, '#cfd0d2'); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.clip();
  for (const [px, py, pr, pa] of [[-.32, -.22, .34, .1], [.12, -.38, .22, .08], [.3, .06, .3, .09], [-.12, .3, .26, .07], [-.52, .16, .18, .07], [.42, .46, .16, .06], [.02, .02, .13, .06]]) glow(g, x + px * r, y + py * r, pr * r * 2.5, '92,100,124', pa * 2.6);
  g.restore();
}
export function sun(g, x, y, r, a = 1, hot = 1) {
  if (a <= 0 || r < .5) return; g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; glow(g, x, y, r * 9, '255,176,120', .2 * hot); glow(g, x, y, r * 4, '255,214,170', .42 * hot); g.globalCompositeOperation = 'source-over';
  const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, '#fffaf0'); d.addColorStop(.8, '#ffeccb'); d.addColorStop(1, '#ffdca6'); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
}

/* ---------- a table, from above ---------- */
// Made once, at the size it is seen: a dark lacquered table, a glass turntable that really turns, and dinner for whoever comes.
const shade = (g, blur, y, a) => { g.shadowColor = `rgba(8,3,2,${a})`; g.shadowBlur = blur; g.shadowOffsetY = y; };
const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const lit = (g, x, y, r, stops) => { const d = g.createRadialGradient(x - r * .34, y - r * .42, r * .05, x, y, r); stops.forEach(([p, c]) => d.addColorStop(p, c)); return d; };
function plate(g, x, y, r, rim = '#f4f1ea') {
  const b = g.canvas.width / 520; g.save(); shade(g, 14 * b, 7 * b, .55); disc(g, x, y, r, lit(g, x, y, r, [[0, '#fffefb'], [.8, rim], [1, '#cfc8bb']])); g.restore();
  g.strokeStyle = 'rgba(58,92,130,.55)'; g.lineWidth = r * .028; g.beginPath(); g.arc(x, y, r * .9, 0, TAU); g.stroke(); g.lineWidth = r * .012; g.beginPath(); g.arc(x, y, r * .84, 0, TAU); g.stroke();
  disc(g, x, y, r * .72, lit(g, x + r * .1, y + r * .16, r * .72, [[0, '#ece7dc'], [1, '#faf8f3']]));
}
function bowl(g, x, y, r, soup, inside) {
  const b = g.canvas.width / 520; g.save(); shade(g, 14 * b, 8 * b, .6); disc(g, x, y, r, lit(g, x, y, r, [[0, '#ffffff'], [.75, '#eeeae1'], [1, '#beb6a7']])); g.restore();
  disc(g, x, y, r * .87, '#cdc5b6'); disc(g, x, y + r * .02, r * .83, lit(g, x, y, r * .83, soup)); g.save(); g.beginPath(); g.arc(x, y, r * .82, 0, TAU); g.clip(); inside?.(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r * .03; g.beginPath(); g.arc(x, y, r * .93, 3.5, 4.9); g.stroke();
}
function dumpling(g, x, y, r, a) {
  g.save(); g.translate(x, y); g.rotate(a); shade(g, 5, 3, .35); g.fillStyle = lit(g, 0, 0, r, [[0, '#fffaf0'], [.7, '#f1e4cb'], [1, '#d3bd97']]);
  g.beginPath(); g.moveTo(-r, r * .1); g.bezierCurveTo(-r * .8, -r * .95, r * .8, -r * .95, r, r * .1); g.bezierCurveTo(r * .55, r * .62, -r * .55, r * .62, -r, r * .1); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(150,116,70,.5)'; g.lineWidth = r * .055; g.lineCap = 'round'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * r * .23, -r * (.56 - .04 * i * i)); g.quadraticCurveTo(i * r * .19, -r * .24, i * r * .13, -r * .1); g.stroke(); } g.restore();
}
const leaf = (g, x, y, r, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(-r, 0); g.bezierCurveTo(-r * .4, -r * .62, r * .6, -r * .5, r, 0); g.bezierCurveTo(r * .6, r * .42, -r * .4, r * .5, -r, 0); g.fill(); g.strokeStyle = 'rgba(224,240,196,.55)'; g.lineWidth = r * .07; g.beginPath(); g.moveTo(-r * .9, 0); g.lineTo(r * .8, 0); g.stroke(); g.restore(); };
const tableTop = R => g => {
  g.translate(R * 1.08, R * 1.08); const r = rng(11);
  disc(g, 0, 0, R, lit(g, 0, 0, R, [[0, '#7b3f27'], [.55, '#56281a'], [1, '#2e130d']])); g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() > .5 ? '20,6,3' : '190,112,72'},${.035 + r() * .05})`; g.lineWidth = .4 + r() * 1.6; const y = (r() * 2 - 1) * R, b = (r() - .5) * R * .16; g.beginPath(); g.moveTo(-R, y); g.bezierCurveTo(-R * .3, y + b, R * .3, y - b, R, y + b * .4); g.stroke(); } g.restore();
  g.strokeStyle = 'rgba(255,196,150,.42)'; g.lineWidth = R * .012; g.beginPath(); g.arc(0, 0, R * .985, 3.4, 5.2); g.stroke();
  // six places: a bowl of rice, a cup of tea, chopsticks on their rest
  for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6 + .26); g.translate(0, -R * .81);
    bowl(g, 0, 0, R * .105, [[0, '#ffffff'], [1, '#ece8de']], () => { for (let j = 0; j < 46; j++) { const a = r() * TAU, d = Math.sqrt(r()) * R * .078; g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(r() * 6); g.fillStyle = r() > .5 ? '#ffffff' : '#d9d3c4'; g.beginPath(); g.ellipse(0, 0, R * .013, R * .0055, 0, 0, TAU); g.fill(); g.restore(); } });
    bowl(g, -R * .185, R * .055, R * .052, [[0, '#d9a441'], [1, '#a8701c']]);
    g.save(); g.translate(R * .165, R * .03); g.rotate(.06); shade(g, 5, 3, .5); g.fillStyle = '#e9e2d4'; g.fillRect(-R * .03, -R * .055, R * .06, R * .02); for (const o of [-.012, .012]) { g.fillStyle = '#1d0f0b'; g.beginPath(); g.moveTo(R * (o - .007), R * .13); g.lineTo(R * (o * .7 - .003), -R * .12); g.lineTo(R * (o * .7 + .003), -R * .12); g.lineTo(R * (o + .007), R * .13); g.fill(); g.fillStyle = '#c99a4a'; g.fillRect(R * (o - .007), R * .1, R * .014, R * .018); } g.restore(); g.restore(); }
};
const turntable = R => g => {
  g.translate(R * .64, R * .64); const T = R * .6, r = rng(5); g.save(); shade(g, 22, 10, .6); disc(g, 0, 0, T, 'rgba(66,30,20,.9)'); g.restore(); const s = g.createLinearGradient(-T, -T, T, T); s.addColorStop(0, 'rgba(255,255,255,.3)'); s.addColorStop(.42, 'rgba(255,255,255,.05)'); s.addColorStop(.55, 'rgba(255,255,255,.17)'); s.addColorStop(1, 'rgba(255,255,255,.03)'); disc(g, 0, 0, T, s); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = R * .006; g.beginPath(); g.arc(0, 0, T * .992, 0, TAU); g.stroke();
  // the soup in the middle
  bowl(g, 0, 0, R * .195, [[0, '#f0b45a'], [.7, '#cf7f2b'], [1, '#8f4c14']], () => {
    g.lineCap = 'round'; for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? '#f6dfa8' : '#e8c883'; g.lineWidth = R * .011; const a = r() * TAU, d = r() * R * .11; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, R * (.03 + r() * .07), a, a + 1.6 + r()); g.stroke(); }
    for (let i = 0; i < 30; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * .14; g.strokeStyle = r() > .4 ? '#5d9a3e' : '#8cc25f'; g.lineWidth = R * .006; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, R * .009, 0, TAU); g.stroke(); }
    for (const [x, y] of [[-.07, -.05], [.06, .05]]) { disc(g, x * R, y * R, R * .05, '#fff8e8'); disc(g, x * R, y * R, R * .024, lit(g, x * R, y * R, R * .024, [[0, '#ffc244'], [1, '#e78a1c']])); } });
  const at = (i, d = .405) => [Math.cos(i * TAU / 5 - 1.57) * R * d, Math.sin(i * TAU / 5 - 1.57) * R * d];
  let [x, y] = at(0); plate(g, x, y, R * .15); for (let i = 0; i < 7; i++) { const a = i * TAU / 6, d = i < 6 ? R * .072 : 0; dumpling(g, x + Math.cos(a) * d, y + Math.sin(a) * d, R * .04, a + 1.57); }
  [x, y] = at(1); plate(g, x, y, R * .145); for (let i = 0; i < 24; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * .075; leaf(g, x + Math.cos(a) * d, y + Math.sin(a) * d, R * (.032 + r() * .018), r() * 6, ['#3f7d35', '#5a9c43', '#2f6630', '#78b257'][i % 4]); }
  [x, y] = at(2); plate(g, x, y, R * .14); for (let i = 0; i < 20; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * .068, q = R * .022; g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); g.rotate(r() * 1.6); shade(g, 3, 2, .35); g.fillStyle = lit(g, 0, 0, q * 1.5, [[0, '#fffdf4'], [1, '#e9cfa4']]); g.fillRect(-q, -q, q * 2, q * 2); g.restore(); } for (let i = 0; i < 14; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * .08; disc(g, x + Math.cos(a) * d, y + Math.sin(a) * d, R * .007, i % 2 ? '#6fae4c' : '#a8431c'); }
  // a whole fish, for luck
  [x, y] = at(3, .41); g.save(); g.translate(x, y); g.rotate(3 * TAU / 5 - .05); g.save(); shade(g, 14, 7, .5); g.fillStyle = lit(g, 0, 0, R * .21, [[0, '#ffffff'], [1, '#d6cfc1']]); g.beginPath(); g.ellipse(0, 0, R * .2, R * .115, 0, 0, TAU); g.fill(); g.restore(); g.fillStyle = lit(g, 0, -R * .01, R * .16, [[0, '#e0a066'], [.6, '#b56a34'], [1, '#7d3f1c']]); g.beginPath(); g.moveTo(-R * .15, 0); g.bezierCurveTo(-R * .08, -R * .075, R * .05, -R * .06, R * .1, -R * .008); g.lineTo(R * .16, -R * .045); g.quadraticCurveTo(R * .135, 0, R * .16, R * .045); g.lineTo(R * .1, R * .008); g.bezierCurveTo(R * .05, R * .06, -R * .08, R * .075, -R * .15, 0); g.fill(); g.strokeStyle = 'rgba(70,28,10,.55)'; g.lineWidth = R * .006; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-R * .03 + i * R * .028, 0, R * .034, 2.3, 4); g.stroke(); } disc(g, -R * .11, -R * .012, R * .008, '#fff'); disc(g, -R * .11, -R * .012, R * .004, '#111'); for (let i = 0; i < 9; i++) { g.strokeStyle = i % 3 ? '#79b257' : '#d9583a'; g.lineWidth = R * .006; g.beginPath(); g.moveTo(-R * .07 + i * R * .018, -R * .02 + (i % 2) * R * .02); g.lineTo(-R * .05 + i * R * .018, R * .012 + (i % 2) * R * .02); g.stroke(); } g.restore();
  [x, y] = at(4); plate(g, x, y, R * .14); for (let i = 0; i < 9; i++) { const a = i * TAU / 8, d = i < 8 ? R * .068 : 0; g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); shade(g, 3, 2, .3); disc(g, 0, 0, R * .03, lit(g, 0, 0, R * .03, [[0, '#ffc26d'], [.8, '#ee8a2c'], [1, '#b85c10']])); disc(g, 0, -R * .004, R * .005, '#5c7a2c'); g.restore(); }
};
// x, y, r: where the table is. spin: how far the turntable has been turned.
export function table(g, k, x, y, r, spin, a, t, steam = 1) {
  if (a <= 0 || r < 2) return; const R = Math.min(560, k.S * .56), q = Math.min(k.dpr, 2), top = k.once('top', () => sheet(R * 2.16, R * 2.16, q, tableTop(R))), turn = k.once('turn', () => sheet(R * 1.28, R * 1.28, q, turntable(R))), s = r / R;
  g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); g.drawImage(top, -R * 1.08, -R * 1.08, R * 2.16, R * 2.16); g.save(); g.rotate(spin); g.drawImage(turn, -R * .7, -R * .7, R * 1.4, R * 1.4); g.restore();
  if (steam > 0) { g.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) { const p = (t * .16 + i / 9) % 1, w = Math.sin(p * Math.PI); glow(g, Math.sin(i * 2.4 + t * .5 + p * 2) * R * .13, -p * R * .5 + R * .05, R * (.09 + p * .2), '255,244,228', .17 * w * steam); } }
  g.restore();
}
const room = (g, k, a = 1) => { g.globalAlpha = a; const { W, H, S } = k, d = g.createRadialGradient(W / 2, H * .42, S * .2, W / 2, H * .42, Math.hypot(W, H) * .62); d.addColorStop(0, '#8a5232'); d.addColorStop(.45, '#3d1f16'); d.addColorStop(1, '#0c0606'); g.fillStyle = d; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };

/* ---------- a city at night ---------- */
// Three depths of buildings, the roofs of the old town in front, and hundreds of windows that come on one after another.
function city(k) {
  return k.once('city', () => {
    const { W, H, S } = k, ground = H * .775, q = Math.min(k.dpr, 2), win = [], r = rng(23), M = 40;
    const layers = [[.44, .11, '#1a2242', '#2a2f56', 5], [.33, .13, '#121830', '#1d2142', 6], [.2, .16, '#0a0e1d', '#10142a', 7.5]].map(([hh, ww, a, b, gap], i) => sheet(W + 2 * M, H, q, g => {
      for (let x = -10; x < W + 2 * M;) {
        const w = S * ww * (.7 + r() * .8), h = H * hh * (.42 + r() ** 1.4 * .75), y = ground - h, d = g.createLinearGradient(0, y, 0, ground); d.addColorStop(0, a); d.addColorStop(1, b); g.fillStyle = d; g.fillRect(x, y, w, h + 4);
        if (r() > .55) { g.fillRect(x + w * .3, y - S * .02, w * .4, S * .024); if (r() > .5) g.fillRect(x + w * .49, y - S * .075, 1.4, S * .075); }
        const s = gap * .42 * (S / 390 * .5 + .6), st = gap * (S / 390 * .5 + .7);
        for (let yy = y + st; yy < ground - st; yy += st * 1.35) for (let xx = x + st * .7; xx < x + w - st * .7; xx += st) if (r() < .5) win.push({ i, x: xx - M, y: yy, w: s, h: s * 1.35, on: r(), c: r() < .75 ? `255,${190 + r() * 40 | 0},${110 + r() * 60 | 0}` : `${200 + r() * 40 | 0},220,255`, a: .45 + r() * .55, lit: 0 });
        x += w + r() * S * .02;
      }
    }));
    // the old town: long roofs that curl up at their ends
    const roofs = sheet(W + 2 * M, H, q, g => { const u = S; for (const [cx, y, w, c, e] of [[.06, .76, .5, '#070a15', 1], [.98, .755, .56, '#070a15', 1], [.42, .81, .62, '#04060d', .9], [.92, .86, .62, '#030409', 1]]) {
      const x = M + cx * W, hw = w * u / 2, Y = y * H, hh = u * .07; g.fillStyle = c; g.beginPath(); g.moveTo(x - hw * 1.12, Y - hh * .32); g.quadraticCurveTo(x - hw * .86, Y + hh * .1, x - hw * .6, Y - hh * .35); g.quadraticCurveTo(x - hw * .5, Y - hh * .8, x - hw * .46, Y - hh); g.lineTo(x + hw * .46, Y - hh); g.quadraticCurveTo(x + hw * .5, Y - hh * .8, x + hw * .6, Y - hh * .35); g.quadraticCurveTo(x + hw * .86, Y + hh * .1, x + hw * 1.12, Y - hh * .32); g.lineTo(x + hw * .98, Y + hh * .42); g.lineTo(x + hw * .86, Y + hh * .42); g.lineTo(x + hw * .86, H); g.lineTo(x - hw * .86, H); g.lineTo(x - hw * .86, Y + hh * .42); g.lineTo(x - hw * .98, Y + hh * .42); g.fill();
      g.strokeStyle = 'rgba(120,140,200,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - hw * .46, Y - hh); g.lineTo(x + hw * .46, Y - hh); g.stroke();
      for (let i = -4; i <= 4; i++) { g.fillStyle = `rgba(255,186,104,${.5 * e})`; g.fillRect(x + i * hw * .17 - hw * .055, Y + hh * .75, hw * .11, hh * .8); g.fillStyle = c; for (let j = 1; j < 3; j++) g.fillRect(x + i * hw * .17 - hw * .055 + j * hw * .11 / 3 - .6, Y + hh * .75, 1.2, hh * .8); g.fillRect(x + i * hw * .17 - hw * .055, Y + hh * 1.12, hw * .11, 1.2); } } });
    return { layers, win, roofs, ground, M };
  });
}
// up: how far the buildings have risen; lights: how many windows are lit; pan: the view sliding sideways; hand: where a finger is
export function drawCity(g, k, t, { up = 1, lights = 1, pan = 0, hand = null, behind = null } = {}) {
  const { W, H, S } = k, c = city(k); fall(g, W, H, [[0, '#060918'], [.45, '#121a3c'], [.72, '#38335f'], [1, '#0a0b18']]); stars(g, k, t, .9); glow(g, W * .5, c.ground, W * .9, '255,150,96', .16 * up); behind?.();
  c.layers.forEach((l, i) => {
    const rise = ease(i * .1, .7 + i * .15, up), dy = (1 - rise) * H * .5, dx = pan * (.3 + i * .35); g.save(); g.beginPath(); g.rect(0, 0, W, c.ground + 2); g.clip(); g.translate(-c.M - dx, dy); g.drawImage(l, 0, 0, W + 2 * c.M, H); g.translate(c.M, 0);
    for (const w of c.win) { if (w.i !== i) continue; const near = hand ? Math.hypot(w.x - dx - hand.x, w.y - hand.y) : 1e9; if (near < S * .15) w.lit = 1; else w.lit *= .995; const on = Math.max(clamp((lights - w.on) * 9), w.lit); if (on <= .02) continue; g.fillStyle = `rgba(${w.c},${w.a * on * (near < S * .15 ? 1 : .8)})`; g.fillRect(w.x, w.y, w.w, w.h); if (w.a > .93 || near < S * .1) { g.globalCompositeOperation = 'lighter'; glow(g, w.x + w.w / 2, w.y + w.h / 2, w.w * 4.5, w.c, .22 * on); g.globalCompositeOperation = 'source-over'; } }
    g.restore(); if (i < 2) mist(g, k, t, c.ground - H * (.15 - i * .05), H * .16, '110,104,168', .34 * up, i + 1);
  });
  const rr = ease(.35, 1, up); g.globalAlpha = rr; g.drawImage(c.roofs, -c.M - pan * 1.4, (1 - rr) * H * .16, W + 2 * c.M, H); g.globalAlpha = 1;
}
// a paper lantern on the thread
export function lantern(g, x, y, r, tilt, a) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; glow(g, x, y + r * 1.5, r * 5, '255,150,84', .32); g.globalCompositeOperation = 'source-over'; g.translate(x, y); g.rotate(tilt); g.strokeStyle = '#5a1420'; g.lineWidth = Math.max(1, r * .08); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, r * .5); g.stroke();
  const d = g.createRadialGradient(0, r * 1.45, r * .1, 0, r * 1.45, r * 1.25); d.addColorStop(0, '#fff0c9'); d.addColorStop(.35, '#ffb869'); d.addColorStop(.8, '#e0603a'); d.addColorStop(1, '#b23a2c'); g.fillStyle = d; g.beginPath(); g.ellipse(0, r * 1.45, r * 1.08, r * .92, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(120,30,24,.4)'; g.lineWidth = Math.max(.6, r * .035); for (const q of [.3, .66]) { g.beginPath(); g.ellipse(0, r * 1.45, r * 1.08 * q, r * .92, 0, 0, TAU); g.stroke(); } g.fillStyle = '#c99a4a'; g.fillRect(-r * .4, r * .46, r * .8, r * .14); g.fillRect(-r * .4, r * 2.3, r * .8, r * .14); g.strokeStyle = '#e0a04c'; g.lineWidth = Math.max(.6, r * .05); for (const i of [-1, 0, 1]) { g.beginPath(); g.moveTo(i * r * .14, r * 2.44); g.lineTo(i * r * .17, r * 3.1); g.stroke(); } g.restore();
}

/* ---------- a river between mountains ---------- */
const SKY = { dawn: [['#2c3a63', '#8d7fa3', '#f3b39a', '#ffe0bd'], '#39506b', '#c9a9ae', '255,226,204'], day: [['#8db4c9', '#c4dbe0', '#eaf0ea', '#fbf6ea'], '#37665f', '#bcd5cf', '250,252,248'], dusk: [['#241d44', '#6d3f6d', '#dc7766', '#ffc089'], '#2b2748', '#a9647a', '255,190,160'], night: [['#050817', '#0d1535', '#25305e', '#3a4474'], '#0b1026', '#2f3a68', '120,140,200'] };
// steep, rounded peaks like those of the south: a sum of a few tall soft towers over low hills
const peak = (seed, n, lo, hi) => { const r = rng(seed), v = noise(seed), ts = Array.from({ length: n }, (_, i) => [(i + .15 + r() * .7) / n * 1.5 - .25, .035 + r() * .045, lo + r() ** .8 * (hi - lo)]); return x => ts.reduce((m, [c, w, h]) => { const d = Math.abs(x - c) / w; return Math.max(m, h * Math.exp(-Math.pow(d, 2.3) * .5)); }, .05 + v(x * 7) * .05) + v(x * 46) * .012 + v(x * 110) * .005; };
function hills(k, mood) {
  return k.once('hills' + mood, () => { const { W, H, S } = k, M = S * .3, water = H * .66, [sky, near, far] = SKY[mood];
    return { water, M, ls: [[3, 7, .1, .3, 1], [17, 6, .12, .34, .72], [29, 5, .1, .3, .42], [41, 4, .07, .2, .12]].map(([seed, n, lo, hi, f]) => sheet(W + 2 * M, H, Math.min(k.dpr, 2) * .8, g => { const p = peak(seed, n, lo, hi), d = g.createLinearGradient(0, water - H * hi, 0, water); d.addColorStop(0, blend(near, far, f * .86)); d.addColorStop(1, blend(near, sky[3], .3 + f * .62)); g.fillStyle = d; g.beginPath(); g.moveTo(0, water); for (let x = 0; x <= W + 2 * M; x += 1.5) g.lineTo(x, water - p(x / (W + 2 * M)) * H); g.lineTo(W + 2 * M, water); g.fill(); })) }; });
}
export function drawRiver(g, k, t, { mood = 'dawn', pan = 0, up = 1, hand = null, sunAt = null, train = null, boat = true } = {}) {
  const { W, H, S } = k, c = hills(k, mood), [sky, near, , fog] = SKY[mood], w = c.water; fall(g, W, w, [[0, sky[0]], [.42, sky[1]], [.8, sky[2]], [1, sky[3]]]); if (mood === 'night') stars(g, k, t, .9);
  if (sunAt) sun(g, sunAt.x, sunAt.y, sunAt.r, sunAt.a ?? 1, mood === 'day' ? .35 : 1);
  const land = q => c.ls.forEach((l, i) => { q.drawImage(l, -c.M - pan * (.12 + i * .22), (1 - ease(i * .1, .75 + i * .08, up)) * H * .3, W + 2 * c.M, H); if (i < 3) mist(q, k, t, w - H * (.17 - i * .035), H * .17, fog, .62 - i * .12, i + 3); });
  g.save(); g.beginPath(); g.rect(0, 0, W, w); g.clip(); land(g); g.restore();
  if (train) viaduct(g, k, t, w, train);
  // the water holds the whole picture upside down, broken by long soft ripples
  const d = g.createLinearGradient(0, w, 0, H); d.addColorStop(0, sky[3]); d.addColorStop(.3, sky[2]); d.addColorStop(1, sky[0]); g.fillStyle = d; g.fillRect(0, w, W, H - w);
  const mir = k.once('mir', () => sheet(W, H - w + 2, .5, () => {})), q = mir.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, mir.width, mir.height); q.drawImage(g.canvas, 0, Math.max(0, (2 * w - H) * k.dpr), W * k.dpr, Math.min(H - w, w) * k.dpr, 0, 0, mir.width, mir.height);
  const n = 46, hh = (H - w) / n; for (let i = 0; i < n; i++) { const p = i / n, y = Math.round(w + i * hh), y2 = Math.round(w + (i + 1) * hh), sx = Math.sin(t * 1.3 + i * .9) * (1 + p * 7) + Math.sin(t * .7 + i * .31) * p * 5, sy = mir.height * (1 - (i + 1) / n); g.globalAlpha = .62 * (1 - p * .72); g.drawImage(mir, 0, sy, mir.width, mir.height / n, sx - 8, y, W + 16, y2 - y); } g.globalAlpha = 1;
  g.fillStyle = blend(near, sky[0], .4, .16); g.fillRect(0, w, W, H - w);
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 34; i++) { const p = (i * .618 + .07) % 1, y = w + p * p * (H - w), x = ((i * .381 + t * .006 * (1 + p)) % 1) * W, l = S * (.02 + p * .12); g.strokeStyle = `rgba(${fog},${.09 + .12 * Math.sin(t * 1.1 + i * 2) ** 2})`; g.lineWidth = .6 + p * 1.1; g.beginPath(); g.moveTo(x - l, y); g.lineTo(x + l, y); g.stroke(); } g.globalCompositeOperation = 'source-over';
  if (hand) for (let i = 0; i < 3; i++) if (hand.y > w) { g.strokeStyle = `rgba(255,255,255,${.4 - i * .12})`; g.lineWidth = 1.4; g.beginPath(); const rr = ((t * .7 + i / 3) % 1) * S * .2; g.ellipse(hand.x, hand.y, rr, rr * .3, 0, 0, TAU); g.stroke(); }
  if (boat) raft(g, k, t, w); mist(g, k, t, w - H * .045, H * .1, fog, .8, 9);
}
function raft(g, k, t, w) {
  const { W, H, S } = k, x = W * (.24 + .05 * Math.sin(t * .06)), y = w + H * .075 + Math.sin(t * .9) * 1.5, u = S * .16; g.save(); g.translate(x, y); g.rotate(Math.sin(t * .7) * .008);
  g.fillStyle = 'rgba(10,14,26,.24)'; g.beginPath(); g.ellipse(0, u * .09, u * .56, u * .05, 0, 0, TAU); g.fill(); g.fillStyle = '#10141f'; g.beginPath(); g.moveTo(-u * .56, -u * .07); g.quadraticCurveTo(-u * .4, u * .05, 0, u * .05); g.quadraticCurveTo(u * .4, u * .05, u * .56, -u * .07); g.quadraticCurveTo(u * .3, -u * .015, 0, -u * .015); g.quadraticCurveTo(-u * .3, -u * .015, -u * .56, -u * .07); g.fill();
  g.beginPath(); g.moveTo(-u * .1, 0); g.quadraticCurveTo(-u * .09, -u * .3, u * .08, -u * .3); g.quadraticCurveTo(u * .25, -u * .3, u * .26, 0); g.fill(); g.globalCompositeOperation = 'lighter'; glow(g, -u * .3, -u * .13, u * .55, '255,170,90', .55); disc(g, -u * .3, -u * .13, u * .028, '#ffe2ae'); g.restore();
}
// a long bridge with a night train on it; p: how far across the train is
function viaduct(g, k, t, w, { p, a = 1, y = .565 }) {
  const { W, H, S } = k, Y = H * y, n = 7; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(38,40,66,.92)'; for (let i = 0; i <= n; i++) { const x = W * (i + .2) / n; g.beginPath(); g.moveTo(x - S * .008, Y); g.lineTo(x + S * .008, Y); g.lineTo(x + S * .012, w); g.lineTo(x - S * .012, w); g.fill(); } g.fillRect(0, Y, W, S * .011);
  const L = S * 1.15, x = mix(-L * 1.05, W + L * .1, p), h = S * .034; g.globalCompositeOperation = 'lighter'; glow(g, x + L, Y - h * .5, S * .16, '255,238,206', .55 * a); g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#eef0f4'; g.beginPath(); g.moveTo(x, Y - 1); g.lineTo(x, Y - h); g.lineTo(x + L * .93, Y - h); g.quadraticCurveTo(x + L * .985, Y - h * .85, x + L, Y - 1); g.fill(); g.fillStyle = '#ffcf87'; for (let i = 0; i < 40; i++) { if (i % 8 === 7) continue; g.fillRect(x + L * .02 + i * L * .0222, Y - h * .7, L * .013, h * .3); } g.restore();
}

/* ---------- a round gate in a white wall ---------- */
export function drawGate(g, k, t, { mood = 'day', open = 1, hand = null } = {}) {
  const { W, H, S } = k, x = W / 2, y = H * .44, r = S * .39 * mix(.9, 1, ease(0, 1, open)), night = mood === 'night'; g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); drawRiver(g, k, t, { mood, pan: 20 * Math.sin(t * .08), boat: false, sunAt: night ? null : { x: x + r * .4, y: y - r * .45, r: S * .05 } }); g.restore();
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.arc(x, y, r, 0, TAU, true); g.clip(); fall(g, W, H, night ? [[0, '#1b2140'], [.8, '#272d50'], [.86, '#141830'], [1, '#0a0d1c']] : [[0, '#d9d5cb'], [.6, '#efebe1'], [.835, '#dcd6c8'], [.84, '#8f8a80'], [1, '#625e57']]);
  // the shadow of bamboo, moving on the wall
  g.globalAlpha = night ? .35 : .2; g.fillStyle = '#28332f'; const bam = (bx, lean, seed) => { const rr = rng(seed), sw = Math.sin(t * .6 + seed) * .025; g.save(); g.translate(bx, H * .84); g.rotate(lean + sw); g.fillRect(-S * .006, -H * .95, S * .012, H * .95); for (let i = 0; i < 26; i++) { const yy = -H * (.2 + rr() * .74), s = rr() > .5 ? 1 : -1, an = s * (.5 + rr() * .9) + sw * 5, l = S * (.07 + rr() * .07); g.save(); g.translate(0, yy); g.rotate(an); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .1, -l * .6, 0, -l * 1.25); g.quadraticCurveTo(-l * .1, -l * .6, 0, 0); g.fill(); g.restore(); } g.restore(); };
  bam(W * .06, .05, 3); bam(W * .16, .12, 8); bam(W * .93, -.07, 5); g.globalAlpha = 1; g.restore();
  g.strokeStyle = night ? '#0c1022' : '#5a554d'; g.lineWidth = S * .026; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.strokeStyle = night ? 'rgba(160,180,240,.4)' : 'rgba(255,255,255,.5)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r - S * .012, 0, TAU); g.stroke();
  if (hand) { g.globalCompositeOperation = 'lighter'; glow(g, hand.x, hand.y, S * .3, '255,244,214', .3); g.globalCompositeOperation = 'source-over'; }
}

/* ---------- ink on paper: a picture turning into a character ---------- */
// Every stroke has two shapes: how the thing was once drawn, and how it is written now.
const arc = (cx, cy, r, a, b, n = 14) => Array.from({ length: n }, (_, i) => { const q = mix(a, b, i / (n - 1)); return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; }), P = Math.PI;
export const GLYPH = {
  日: [[arc(.5, .5, .34, -P * .62, -P * 1.4), [[.27, .1], [.27, .93]]], [arc(.5, .5, .34, -P * .62, P * .4), [[.27, .13], [.73, .13], [.73, .93]]], [[[.46, .5], [.54, .5]], [[.28, .49], [.72, .49]]], [arc(.5, .5, .34, P * .62, P * .38, 6), [[.28, .85], [.72, .85]]]],
  山: [[[[.34, .84], [.42, .5], [.5, .12], [.58, .5], [.66, .84]], [[.5, .84], [.5, .5], [.5, .1], [.5, .5], [.5, .84]]], [[[.04, .84], [.12, .6], [.2, .36], [.28, .6], [.36, .84], [.66, .84]], [[.14, .4], [.14, .6], [.14, .84], [.3, .85], [.5, .85], [.86, .84]]], [[[.64, .84], [.72, .6], [.8, .4], [.88, .6], [.96, .84]], [[.86, .94], [.86, .7], [.86, .38], [.86, .7], [.86, .94]]]],
  月: [[arc(.46, .5, .4, -P * .55, -P * 1.42), [[.31, .1], [.31, .5], [.28, .75], [.16, .95]]], [arc(.74, .42, .46, -P * .82, -P * 1.3), [[.31, .11], [.74, .11], [.74, .5], [.74, .93], [.64, .87]]], [[[.36, .42], [.36, .5]], [[.32, .37], [.73, .37]]], [[[.36, .5], [.37, .58]], [[.32, .62], [.73, .62]]]]
};
const along = (pts, n) => { const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const L = d[d.length - 1]; let j = 0; return Array.from({ length: n }, (_, i) => { const s = L * i / (n - 1); while (j < d.length - 2 && d[j + 1] < s) j++; const f = (s - d[j]) / (d[j + 1] - d[j] || 1); return [mix(pts[j][0], pts[j + 1][0], f), mix(pts[j][1], pts[j + 1][1], f)]; }); };
const LAID = Object.fromEntries(Object.entries(GLYPH).map(([c, s]) => [c, s.map(p => p.map(q => along(q, 40)))]));
// x, y, s: a square of side s with its middle at x, y. draw: how much of it has been drawn; now: from picture (0) to character (1)
export function ink(g, c, x, y, s, draw, now, a = 1, rgb = '22,22,26') {
  if (a <= 0 || draw <= 0) return; const st = LAID[c], n = st.length; g.save(); g.translate(x - s / 2, y - s / 2); g.fillStyle = `rgba(${rgb},${a})`; g.strokeStyle = g.fillStyle; g.lineJoin = 'round';
  st.forEach(([p, q], i) => { const e = ease(i * .08, .76 + i * .08, now), len = Math.round(40 * ease(i / n * .8, i / n * .8 + .45, draw)); if (len < 2) return; const L = [], R = []; for (let j = 0; j < len; j++) { const f = j / 39, at = u => [mix(p[u][0], q[u][0], e) * s, mix(p[u][1], q[u][1], e) * s], [ax, ay] = at(Math.max(0, j - 1)), [bx, by] = at(Math.min(39, j + 1)), [mx, my] = at(j), dl = Math.hypot(bx - ax, by - ay) || 1, w = s * mix(.016, .027, e) * (.8 + .34 * Math.sin(P * Math.min(1, f * 1.1 + .08)) + .05 * Math.sin(j * .55 + i * 5)); L.push([mx - (by - ay) / dl * w, my + (bx - ax) / dl * w]); R.unshift([mx + (by - ay) / dl * w, my - (bx - ax) / dl * w]); }
    g.lineWidth = s * .034; g.beginPath(); [...L, ...R].forEach(([u, v], j) => j ? g.lineTo(u, v) : g.moveTo(u, v)); g.closePath(); g.fill(); g.stroke(); }); g.restore();
}
export function paper(g, k, a = 1) {
  if (a <= 0) return; const { W, H } = k, c = k.once('paper', () => sheet(W, H, 1, q => { const d = q.createRadialGradient(W * .4, H * .32, 10, W / 2, H / 2, Math.hypot(W, H) * .6); d.addColorStop(0, '#fdfaf2'); d.addColorStop(.7, '#f3ecdd'); d.addColorStop(1, '#dfd3bd'); q.fillStyle = d; q.fillRect(0, 0, W, H); const r = rng(3); for (let i = 0; i < W * H / 260; i++) { q.strokeStyle = `rgba(${r() > .5 ? '140,116,80' : '255,255,255'},${.05 + r() * .09})`; q.lineWidth = .5; const x = r() * W, y = r() * H, an = r() * 6, l = 3 + r() * 12; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(an) * l * .5 + r() * 3, y + Math.sin(an) * l * .5, x + Math.cos(an) * l, y + Math.sin(an) * l); q.stroke(); } }));
  g.globalAlpha = a; g.drawImage(c, 0, 0, W, H); g.globalAlpha = 1;
}
export function nightSky(g, k, t, a = 1) { g.globalAlpha = a; fall(g, k.W, k.H, [[0, '#04060f'], [.55, '#0c1330'], [1, '#1d2450']]); g.globalAlpha = 1; stars(g, k, t, a); mist(g, k, t, k.H * .8, k.H * .26, '96,112,180', .5 * a, 5); }

/* ---------- peaks above the clouds ---------- */
// Stone islands in a sea of cloud, the light behind them. rise: how far they have come up; the tallest carries the path.
export function peaks(g, k, t, rise, a = 1) {
  if (a <= 0) return; const { W, H, S } = k, c = k.once('peaks', () => [[61, .2, .3, '#c98f98', '#f2c3a8', 9, 0], [73, .74, .4, '#8d6a92', '#e0a49b', 7, 1], [88, .5, .56, '#3f3a63', '#a9779a', 5, 2]].map(([seed, at, h, top, foot, rough, i]) => sheet(W * 1.3, H * .7, Math.min(k.dpr, 2) * .8, q => {
    const v = noise(seed), hh = H * h * .62, w = S * [.2, .26, .4][i], cx = W * (.15 + at), f = x => { const d = Math.abs(x - cx) / w; return Math.max(0, Math.exp(-(d ** 1.5) * 1.5) * (1 + (v(x / S * 16) - .5) * .28) + (v(x / S * 38 + 9) - .5) * .06 * (1 - d * .3)); }, base = H * .7, d = q.createLinearGradient(0, base - hh, 0, base - hh * .06); d.addColorStop(0, top); d.addColorStop(.75, foot);
    q.beginPath(); q.moveTo(0, base); for (let x = 0; x < W * 1.3; x += 1) q.lineTo(x, base - f(x) * hh); q.lineTo(W * 1.3, base); q.closePath(); q.fillStyle = d; q.fill(); q.save(); q.clip(); const r = rng(seed);
    for (let j = 0; j < 90; j++) { const x = cx + (r() - .5) * w * 2.6, y0 = base - f(x) * hh * (.98 - r() * .5), l = hh * (.05 + r() * .17); q.strokeStyle = r() > .45 ? 'rgba(255,226,196,.17)' : 'rgba(30,20,60,.13)'; q.lineWidth = .8 + r() * 2.2; q.beginPath(); q.moveTo(x, y0); q.quadraticCurveTo(x + (r() - .5) * w * .1, y0 + l * .5, x + (x > cx ? 1 : -1) * w * .06 * r(), y0 + l); q.stroke(); } q.restore();
    // their feet are lost in the cloud
    q.globalCompositeOperation = 'destination-out'; const m = q.createLinearGradient(0, base - hh * .5, 0, base - hh * .03); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000'); q.fillStyle = m; q.fillRect(0, base - hh * .5, W * 1.3, hh); })));
  c.forEach((l, i) => { const e = ease(i * .12, .7 + i * .15, rise), y = H * (.585 + i * .055) - H * .7 + (1 - e) * H * .2; g.globalAlpha = a * e; g.drawImage(l, -W * .15 - Math.sin(t * .1) * i * 3, y, W * 1.3, H * .7); g.globalAlpha = 1; mist(g, k, t * 1.4, H * (.5 + i * .06), H * .16, '255,226,214', .85 * a * e, 11 + i); });
}
export const summit = k => [k.W * .52, k.H * .316];

/* ---------- the thread ---------- */
// A real string: each point is pulled back to where the picture wants it and hands its movement on to its neighbors, so a finger can pluck it.
export function silk(n = 72) {
  const o = new Float32Array(n), v = new Float32Array(n);
  return { n, o,
    step(dt) { const m = Math.max(1, Math.min(4, Math.round(dt * 120))), h = dt / m * 60; for (let s = 0; s < m; s++) { for (let i = 1; i < n - 1; i++) v[i] += ((o[i - 1] + o[i + 1] - 2 * o[i]) * .3 - o[i] * .006) * h; for (let i = 1; i < n - 1; i++) { v[i] *= 1 - .016 * h; o[i] += v[i] * h; } } },
    pull(f, d) { const c = f * (n - 1); for (let i = 1; i < n - 1; i++) { const w = i < c ? i / c : (n - 1 - i) / (n - 1 - c); o[i] = mix(o[i], d * w ** 1.6, .5); v[i] = 0; } },
    shake(f, d) { const c = f * (n - 1); for (let i = 1; i < n - 1; i++) v[i] += d * Math.exp(-(((i - c) / 3) ** 2)); },
    // at(f) -> [x, y]: where the thread lies at rest; from..to: the part of it that is there
    draw(g, at, { w = 2, a = 1, from = 0, to = 1, bright = 1 } = {}) {
      if (a <= 0 || to <= from) return; const pts = []; for (let i = 0; i < n; i++) { const f = i / (n - 1); if (f < from - .02 || f > to + .02) continue; const [x, y] = at(f), [x2, y2] = at(Math.min(1, f + .01)), [x1, y1] = at(Math.max(0, f - .01)), l = Math.hypot(x2 - x1, y2 - y1) || 1; pts.push([x - (y2 - y1) / l * o[i], y + (x2 - x1) / l * o[i]]); } if (pts.length < 2) return;
      const run = () => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts[pts.length - 1]); g.stroke(); };
      g.save(); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = bright > .5 ? 'lighter' : 'source-over'; for (const [q, al] of [[9, .05], [4.6, .11], [2.4, .22]]) { g.strokeStyle = `rgba(230,38,84,${al * a * bright})`; g.lineWidth = w * q; run(); } g.globalCompositeOperation = 'source-over'; g.strokeStyle = `rgba(${bright > .5 ? '255,72,112' : '186,22,63'},${a})`; g.lineWidth = w; run(); if (bright > .5) { g.strokeStyle = `rgba(255,214,222,${.75 * a})`; g.lineWidth = w * .34; run(); } g.restore();
    } };
}
// an s-shaped string of lanterns across the top of a street
export const festoon = k => f => [mix(-20, k.W + 20, f), k.H * (.07 + .055 * Math.sin(f * P)) + k.S * .05 * Math.sin(f * P * 3)];

/* ---------- a place, on its own, for the start of a stop ---------- */
const line = (k, y, amp = .012, f2 = 2) => f => [mix(-10, k.W + 10, f), k.H * (y + amp * Math.sin(f * P * f2))];
export const PLACES = {
  ...RIDE,
  station: (g, k, t, h, s) => { drawRiver(g, k, t, { mood: 'dawn', up: ease(0, 1.8, t), pan: h ? (h.x - k.W / 2) * .06 : 0, hand: h, sunAt: { x: k.W * .68, y: k.H * mix(.4, .24, ease(0, 5, t)), r: k.S * .075 }, train: { p: ease(.3, 7, t) * .62 } }); s.draw(g, line(k, .565, 0), { w: 1.8, to: ease(.1, 1.6, t) }); return line(k, .565, 0); },
  tea: (g, k, t, h, s, o) => { room(g, k); table(g, k, k.W / 2, k.H * .45, k.S * .47 * mix(.9, 1, ease(0, 1.4, t)), o.spin = (o.spin ?? 0) + .0022 + (o.vx || 0), 1, t); return null; },
  valley: (g, k, t, h, s) => { drawRiver(g, k, t, { mood: 'day', up: ease(0, 1.8, t), pan: h ? (h.x - k.W / 2) * .06 : 0, hand: h, sunAt: { x: k.W * .3, y: k.H * .2, r: k.S * .06 } }); const at = f => [mix(-10, k.W + 10, f), k.H * (.36 + .05 * Math.sin(f * P))]; s.draw(g, at, { w: 1.8, to: ease(.4, 2, t), bright: .2 }); return at; },
  market: (g, k, t, h, s) => { drawCity(g, k, t, { up: ease(0, 2, t), lights: ease(.6, 4, t), hand: h, pan: 8 * Math.sin(t * .1), behind: () => moon(g, k.W * .3, k.H * .27, k.S * .08, ease(.4, 1.6, t)) }); const at = festoon(k); s.draw(g, at, { w: 1.6, to: ease(0, 1.4, t) }); hang(g, k, at, s, t, ease(.5, 2.4, t)); return at; },
  gate: (g, k, t, h) => { drawGate(g, k, t, { open: ease(0, 1.6, t), hand: h }); return null; },
  ink: (g, k, t, h, s) => { paper(g, k); const { W, H, S } = k; ink(g, '山', W / 2, H * .43, S * .5, ease(.2, 1.7, t), ease(2, 3.6, t)); const at = line(k, .72, .016, 3); s.draw(g, at, { w: 2, to: ease(.4, 2, t), bright: .1 }); return at; },
  dusk: (g, k, t, h, s) => { drawRiver(g, k, t, { mood: 'dusk', up: ease(0, 1.6, t), hand: h, pan: h ? (h.x - k.W / 2) * .06 : 0, sunAt: { x: k.W * .36, y: k.H * mix(.3, .43, ease(0, 14, t)), r: k.S * .08 } }); const at = f => [mix(-10, k.W + 10, f), k.H * (.2 + .06 * Math.sin(f * P * 1.5))]; s.draw(g, at, { w: 1.8, to: ease(.3, 2, t) }); return at; },
  moon: (g, k, t, h, s) => { drawRiver(g, k, t, { mood: 'night', up: ease(0, 1.6, t), hand: h, pan: h ? (h.x - k.W / 2) * .06 : 0 }); moon(g, k.W * .5, k.H * mix(.4, .24, ease(0, 3, t)), k.S * .12, 1); const at = f => [mix(-10, k.W + 10, f), k.H * (.42 - .05 * Math.sin(f * P))]; s.draw(g, at, { w: 1.6, a: .9, to: ease(.4, 2, t) }); return at; }
};
export function hang(g, k, at, s, t, a) { for (let i = 0; i < 7; i++) { const f = .07 + i * .143, [x, y] = at(f), j = Math.round(f * (s.n - 1)); lantern(g, x, y + s.o[j], k.S * (i % 2 ? .03 : .038), Math.sin(t * .8 + i * 1.7) * .07 + s.o[j] * .012, ease(i * .09, i * .09 + .4, a)); } }
export { room };
