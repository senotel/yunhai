// The opening of Base Camp: one unbroken shot, a little over a minute, before the first word is taught. It says nothing about grammar. It is
// about people, a table, a road, and one day thinking in another language. The places are drawn by js/journey-art.js; the score, with the
// voices in it, is one file (sfx/opening.mp3, made by tools/opening_score.py). The thread can be plucked at any time, and it sings in tune.
import * as A from './journey-art.js';
import { sky } from './replay.js';
import { icon } from './icons.js';
import { state } from './store.js';
const { clamp, mix, ease } = A, esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
// where each part begins, in seconds. The score is cut to the same marks (tools/opening_score.py reads them from here).
export const AT = { hello: 0, city: 9, table: 21, road: 33, ink: 45, mind: 57, rise: 67, end: 76 };
export const VOICES = [[1.6, '你好！'], [23.4, '吃饭了吗？'], [36.2, '一路平安！'], [61.6, '月亮。'], [72.4, '你来了！']];
// [from, to, words, look]. A line in quotation marks is what was just said.
const SAY = [
  [1.8, 4.6, '你好', 'hanzi'], [4.9, 8.4, 'Somewhere, someone just said hello.'],
  [11.2, 14.6, 'Behind every window is a story.'], [15, 18.8, 'Soon, you can ask to hear it.'],
  [23.4, 26.6, '“Have you eaten?”', 'q', '吃饭了吗？'], [26.9, 31, 'It really means: I care about you.'],
  [36.2, 38.9, '“May your road be peaceful.”', 'q', '一路平安！'], [39.2, 43, 'Get lost. Ask the way. Make a friend.'],
  [46.6, 49.8, 'The sun. A mountain. The moon.'], [51, 55.6, 'Still written, three thousand years later.'],
  [58.2, 61.2, 'One night you’ll look up'], [61.6, 65.6, 'and this is the word that will come to you.'],
  [72.2, 1e9, 'You’re here.', 'big']
];
const NOTES = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880];

/* ---------- sound: the score, and the string under a finger ---------- */
function sound() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC || state.opt.sound === 'off') return null;
  const c = new AC(), out = c.createGain(); out.connect(c.destination); let buf = null, src = null, t0 = 0;
  const got = fetch('sfx/opening.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => c.decodeAudioData(b)).then(b => { buf = b; }).catch(() => {});
  const pluck = {}; const string = f => pluck[f] ||= (() => { const n = c.sampleRate * 2.4 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), N = Math.round(c.sampleRate / f), r = Float32Array.from({ length: N }, () => Math.random() * 2 - 1); for (let i = 1; i < N; i++) r[i] = r[i] * .5 + r[i - 1] * .5; for (let i = 0, j = 0; i < n; i++, j = (j + 1) % N) { const k = (j + 1) % N; d[i] = r[j]; r[j] = (r[j] + r[k]) * .4985; } return b; })();
  return { c, got,
    play(T) { if (!buf) return; this.stop(); src = c.createBufferSource(); const g = c.createGain(); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + .12); src.buffer = buf; src.connect(g).connect(out); src.g = g; if (T < buf.duration) src.start(0, T); t0 = c.currentTime - T; },
    stop() { if (!src) return; const s = src; s.g.gain.cancelScheduledValues(c.currentTime); s.g.gain.setTargetAtTime(0, c.currentTime, .08); setTimeout(() => { try { s.stop(); } catch { /* never started */ } }, 500); src = null; },
    now: () => src && c.state === 'running' ? c.currentTime - t0 : null,
    pluck(i, v) { if (c.state !== 'running') return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = string(NOTES[clamp(i, 0, NOTES.length - 1)]); g.gain.value = .22 * v; s.connect(g).connect(out); s.start(); },
    close() { this.stop(); setTimeout(() => c.close().catch(() => {}), 700); } };
}

/* ---------- the shot ---------- */
// The circle on its way through the film: [time, x, y, size]. x and y are parts of the screen, size a part of its short side.
const PATHWAY = [[9, .7, .8, .055], [14, .7, .25, .085], [18.4, .7, .24, .09], [21.6, .5, .4, .47], [30.6, .5, .4, .47], [34, .68, .25, .075], [43.6, .68, .22, .075], [46.2, .5, .17, .085], [55, .5, .56, .085], [58, .5, .34, .17], [66, .5, .34, .17], [69, .5, -.2, .1]];
const circle = (k, T) => { let i = PATHWAY.findIndex(p => p[0] > T); if (i < 0) i = PATHWAY.length - 1; const a = PATHWAY[Math.max(0, i - 1)], b = PATHWAY[i], e = ease(a[0], b[0], T); return { x: mix(a[1], b[1], e) * k.W, y: mix(a[2], b[2], e) * k.H, r: mix(a[3], b[3], e) * k.S }; };
// The thread: where it lies in each part. Neighbors flow into one another.
const LAY = k => { const { W, H } = k, x = f => mix(-14, W + 14, f), P = Math.PI; return { hello: f => [x(f), H * .46], city: A.festoon(k), table: f => { const a = P * 1.5 + (f - .5) * P * 2.04, r = k.S * .505; return [W / 2 + Math.cos(a) * r, H * .4 + Math.sin(a) * r]; }, road: f => [x(f), H * .565], ink: f => [x(f), H * (.735 + .012 * Math.sin(f * P * 3))], mind: f => [x(f), H * (.6 - .07 * Math.sin(f * P))], rise: f => [W * (.5 - .42 * (1 - f) ** 2 + .17 * Math.sin(f * 9.4) * (1 - f)), mix(H * 1.04, A.summit(k)[1], f)] }; };
const KEYS = Object.keys(AT).slice(0, -1);

let open = null;
export const openingOpen = () => !!open;
// done(finished): called once, when the learner goes on (finished) or closes it
export function opening({ done } = {}) {
  if (open) return; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, root = document.createElement('div'); root.className = 'opn'; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'An introduction to Chinese');
  root.innerHTML = `<canvas class="op-sky"></canvas><canvas class="op-cv"></canvas><div class="op-say" aria-live="polite"></div><button class="op-x" aria-label="Close">${icon('x')}</button><button class="op-next" aria-label="Next scene">${icon('right')}</button><button class="btn main op-go">Begin</button>`;
  document.body.append(root); document.documentElement.classList.add('yr-open'); let skc = root.querySelector('.op-sky'); const $ = q => root.querySelector(q), cv = $('.op-cv'), box = $('.op-say'), g = cv.getContext('2d', { alpha: true });
  let k, lay, T = 0, last = 0, raf = 0, said = -1, hand = null, spin = 0, vs = 0, lastX = 0, moved = 0, over = false, heavy = 0, cap = Math.min(devicePixelRatio || 1, 2), string = A.silk(), at = null, grabbed = false, skyGl = null, broke = false, sung = -1, ended = false;
  const size = () => { const W = innerWidth, H = innerHeight; cv.width = Math.round(W * cap); cv.height = Math.round(H * cap); const q = Math.min(1, 900 / H) * Math.min(cap, 1.25); skc.width = Math.round(W * q * .72); skc.height = Math.round(H * q * .72); k = A.studio(W, H, cap); lay = LAY(k); };
  // The sky is drawn by the graphics chip. Some phones refuse it, lose it, or hand back black: then it is painted here instead, on a canvas of
  // its own (one that has met the chip can never be painted on), so the opening is never a black screen.
  const paintSky = () => { const x = document.createElement('canvas'); x.className = 'op-sky'; skc.replaceWith(x); skc = x; size(); const q = x.getContext('2d'); skyGl = { painted: true, draw(c) { q.setTransform(x.width / k.W, 0, 0, x.height / k.H, 0, 0); if (c.light < .3) A.nightSky(q, k, T); else { const m = q.createLinearGradient(0, 0, 0, k.H); m.addColorStop(0, '#6d86ad'); m.addColorStop(.6, '#f2dccf'); m.addColorStop(1, '#cfd6e2'); q.fillStyle = m; q.fillRect(0, 0, k.W, k.H); } } }; };
  const eye = document.createElement('canvas'); eye.width = eye.height = 8; const look = eye.getContext('2d', { willReadFrequently: true });
  const dark = () => { look.drawImage(skc, 0, 0, 8, 8); const d = look.getImageData(0, 0, 8, 8).data; let n = 0; for (let i = 0; i < 256; i += 4) n += d[i] + d[i + 1] + d[i + 2]; return n / 192 < 5; };
  size(); try { skyGl = sky(skc); } catch { skyGl = null; } if (!skyGl) paintSky(); else skc.addEventListener('webglcontextlost', () => { if (!over) paintSky(); });
  let seen = 0; const drawSky = c => { try { skyGl.draw(c); if (!skyGl.painted && seen < 3 && T > .4) { seen++; if (dark()) paintSky(), skyGl.draw(c); } } catch { paintSky(); skyGl.draw(c); } };
  let au = null; try { au = sound(); au?.c.resume().catch(() => {}); } catch { au = null; }
  // the picture starts when the score is ready, or without it after a moment
  let started = false; const begin = () => { if (started || over) return; started = true; au?.play(T); last = performance.now(); raf = requestAnimationFrame(frame); };
  if (au) { au.got.then(begin); setTimeout(begin, 600); au.got.then(() => { if (started && !over && au.now() == null) au.play(T); }); } else begin();
  const part = t => KEYS.findLastIndex(n => AT[n] <= t);
  const word = () => {
    const i = SAY.findIndex(s => T >= s[0] && T < s[1]); if (i === said) return; said = i; box.querySelectorAll('p:not(.bye)').forEach(p => { p.classList.add('bye'); setTimeout(() => p.remove(), 700); }); if (i < 0) return;
    const [, , w, look = '', zh] = SAY[i], p = document.createElement('p'); p.className = look; if (look === 'hanzi') p.lang = 'zh-CN'; p.setAttribute('aria-label', w); p.innerHTML = (zh ? `<small lang="zh-CN" aria-hidden="true">${zh}</small>` : '') + (look === 'hanzi' ? [...w] : w.split(' ')).map((x, j) => `<span aria-hidden="true" style="--i:${j}">${esc(x)}</span>`).join(look === 'hanzi' ? '' : ' '); box.append(p);
  };
  const seek = t => { T = t; said = -2; au?.play(T); };
  const thread = () => {
    // between two parts the thread is on its way from one shape to the next
    const i = part(T), a = lay[KEYS[Math.max(0, i - 1)]], b = lay[KEYS[i]], e = i ? ease(AT[KEYS[i]] - .2, AT[KEYS[i]] + 2.4, T) : 1; at = e >= 1 ? b : f => { const p = a(f), q = b(f); return [mix(p[0], q[0], e), mix(p[1], q[1], e)]; };
    const light = T > 45.6 && T < 57.6 ? 0 : 1; return { light, i };
  };
  const pic = dt => {
    const { W, H, S } = k, o = circle(k, T), c = k.once('push', () => ({})), h = hand && !grabbed ? hand : null; g.setTransform(cap, 0, 0, cap, 0, 0); g.clearRect(0, 0, W, H);
    const shown = (a, b, c2, d) => ease(a, b, T) * (1 - ease(c2, d, T));
    // the sky shader is under everything: seen at the very start, and again when the clouds are broken through
    const deep = 1 - ease(8.2, 10.4, T), up = ease(66.6, 69, T); skc.style.visibility = deep > 0 || up > 0 ? '' : 'hidden';
    if (deep > 0 || up > 0) { const q = up > 0 ? T - 66.6 : T; drawSky(up > 0 ? { x: Math.sin(T * .1), y: mix(3.3, 4.75, ease(0, 5.2, q)), z: T * .55, pitch: mix(.3, -.03, ease(0, 5, q)), fov: 1.05, roll: 0, wisp: .5 * (1 - ease(1, 5, q)), light: mix(.1, 1, ease(.6, 5.6, q)), sun: mix(-.12, .105, ease(1.4, 8, q)), top: 3, n: 3, warm: 1, time: T } : { x: 0, y: .52 + T * .004, z: T * .24, pitch: .12, fov: 1.2, roll: 0, wisp: .16, light: .22, sun: -.4, top: 6, n: 3, warm: 1, time: T }); }
    if (T > 8 && T < 22.2) {   // the city; at its end the camera falls into the moon
      const a = ease(8.4, 10.4, T), z = ease(18.6, 21.4, T), zoom = 1 + z * z * 5; g.save(); g.globalAlpha = a; if (z > 0) { g.translate(o.x, o.y); g.scale(zoom, zoom); g.translate(-.7 * W, -.24 * H); }
      A.drawCity(g, k, T, { up: ease(8.6, 12.4, T), lights: ease(10.6, 17.5, T), hand: h, pan: 10 * Math.sin(T * .12), behind: () => z > 0 ? 0 : A.moon(g, o.x, o.y, o.r, ease(9.6, 12, T), T) }); g.restore();
      if (a < 1) { g.globalCompositeOperation = 'destination-in'; g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    }
    if (T > 20 && T < 35) { const a = shown(20.2, 21.6, 31.6, 33.6); g.save(); A.room(g, k, a); g.restore(); }
    if (T > 31.4 && T < 47) {   // the road: the table has become the sun
      const a = ease(31.6, 33.8, T); g.save(); const L = k.once('land', () => { const x = document.createElement('canvas'); x.width = cv.width; x.height = cv.height; return x; }), q = a < 1 ? L.getContext('2d') : g; if (a < 1) q.setTransform(cap, 0, 0, cap, 0, 0);
      A.drawRiver(q, k, T, { mood: 'dawn', up: ease(31.8, 35.4, T), pan: (T - 39) * 5 + (h ? (h.x - W / 2) * .06 : 0), hand: h, train: { p: ease(33.6, 44.4, T) * .92, a: ease(33, 34.4, T) }, sunAt: a < 1 ? null : { ...o, a: 1 - ease(44.4, 46, T) } }); if (a < 1) { g.globalAlpha = a; g.drawImage(L, 0, 0, W, H); } g.restore(); if (a < 1) A.sun(g, o.x, o.y, o.r, ease(32, 33.8, T));
    }
    if (T > 18.6 && T < 34.4) { const m = 1 - ease(20.2, 21.6, T); A.table(g, k, o.x, o.y, o.r * 1.0, spin, ease(19.8, 21.2, T) * (1 - ease(32.4, 34, T)), T, ease(21.4, 22.6, T)); if (T < 22) A.moon(g, o.x, o.y, o.r, m, T); }
    if (T > 44 && T < 59) {   // the picture becomes writing, on paper
      const a = shown(44.4, 46.4, 56.4, 58.2); A.paper(g, k, a); const s = S * .3, y = [.17, .37, .57];
      for (const [i, z] of ['日', '山', '月'].entries()) A.ink(g, z, W / 2, H * y[i], s, ease(45.2 + i * .75, 47 + i * .75, T), ease(49.6 + i * .5, 51.6 + i * .5, T), a * (i === 2 ? 1 : 1 - ease(55.4, 56.6, T)));
    }
    if (T > 56 && T < 69.4) {   // night again, and the moon with its new name
      const a = ease(56.4, 58.2, T), out = 1 - ease(66.6, 68.6, T), L = k.once('land', () => { const x = document.createElement('canvas'); x.width = cv.width; x.height = cv.height; return x; }), q = L.getContext('2d'); if (a * out > 0) { q.setTransform(cap, 0, 0, cap, 0, 0); A.nightSky(q, k, T); g.globalAlpha = a * out; g.drawImage(L, 0, 0, W, H); g.globalAlpha = 1; }
      const r = o.r * (1 + .012 * Math.sin(T)); A.moon(g, o.x, o.y, r, a * ease(56.6, 58.6, T) * out, T); A.ink(g, '月', o.x, o.y, r * 1.2, ease(61.2, 62.6, T), 1, out * ease(61.2, 61.8, T), '34,40,66');
    }
    if (T > 68.4) A.peaks(g, k, T, ease(68.6, 73.2, T));
    const { light } = thread(); string.step(dt); if (grabbed && hand) string.pull(clamp(hand.f, .03, .97), hand.d);
    const w = mix(1.6, 2.4, T < 9 ? 1 : 0), from = T < 9 ? .5 - .5 * ease(.6, 3.2, T) : 0, to = T < 9 ? .5 + .5 * ease(.6, 3.2, T) : 1; string.draw(g, at, { w, from, to, bright: light, a: T > 21 && T < 33 ? mix(1, .75, ease(21, 22, T)) : 1 });
    if (T < 2.6) { const a = 1 - ease(1, 2.6, T), b = .6 + .4 * Math.sin(T * 5); g.globalAlpha = a * ease(0, .7, T); g.fillStyle = '#ff4870'; g.beginPath(); g.arc(W / 2, H * .46, 2.6 + b, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (T > 10.4 && T < 21.4) A.hang(g, k, at, string, T, ease(10.6, 13, T) * (1 - ease(18.6, 19.8, T)));
    if (T > 67.6) { const [x, y] = at(1), a = ease(68.4, 70, T), q = g.createRadialGradient(x, y, 0, x, y, 26); q.addColorStop(0, `rgba(255,235,240,${a})`); q.addColorStop(.2, `rgba(255,90,128,${.6 * a})`); q.addColorStop(1, 'rgba(255,90,128,0)'); g.fillStyle = q; g.fillRect(x - 26, y - 26, 52, 52); }
  };
  const frame = now => {
    if (over) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const real = au?.now(); T = real != null && Math.abs(real - T) < .6 ? mix(T + dt, real, .2) : T + dt;
    spin += .0016 + vs; vs *= .965; word();
    for (const [i, [t]] of VOICES.entries()) if (T >= t && T < t + .3 && sung !== i) { sung = i; string.shake(.5, 5); }
    if (T < 4 && T > 1.6) string.shake(.35 + .3 * Math.random(), 1.6 * Math.exp(-(T - 1.6) * 1.6));
    try { pic(calm ? 0 : dt); } catch (e) { if (!broke) console.warn(e); broke = true; }   // one scene that cannot be drawn never stops the film
    // a phone that cannot keep up gets fewer pixels, never fewer pictures
    heavy = mix(heavy, performance.now() - now, .05); if (heavy > 20 && cap > 1) { cap = Math.max(1, cap - .5); heavy = 0; size(); }
    root.classList.toggle('light', T > 45.4 && T < 57.2); if (!ended && T >= 73.6) { ended = true; root.classList.add('fin'); }
  };
  /* touch: windows light up, the table turns, the hills lean, and the thread can be plucked wherever it is */
  const near = e => { if (!at) return null; let best = [1e9]; for (let i = 1; i < 60; i++) { const f = i / 60, [x, y] = at(f), d = Math.hypot(e.clientX - x, e.clientY - y); if (d < best[0]) best = [d, f, e.clientY - y, e.clientX - x]; } return best; };
  const off = f => { const [x1, y1] = at(Math.max(0, f - .01)), [x2, y2] = at(Math.min(1, f + .01)), l = Math.hypot(x2 - x1, y2 - y1) || 1, [x, y] = at(f); return clamp((hand.x - x) * -(y2 - y1) / l + (hand.y - y) * (x2 - x1) / l, -90, 90); };
  const release = () => { if (!grabbed) return; grabbed = false; au?.pluck(Math.floor(hand.f * NOTES.length), clamp(Math.abs(hand.d) / 40, .3, 1)); if (Math.abs(hand.d) < 6) string.shake(hand.f, 6); navigator.vibrate?.(8); };
  root.addEventListener('pointerdown', e => { au?.c.resume().then(() => { if (au.now() == null && started) au.play(T); }).catch(() => {}); if (e.target.closest('button')) return; hand = { x: e.clientX, y: e.clientY }; lastX = e.clientX; moved = 0; const n = near(e); if (n && n[0] < 44) { grabbed = true; hand.f = n[1]; hand.d = off(n[1]); } });
  root.addEventListener('pointermove', e => { if (!hand) return; const y0 = hand.y, x0 = hand.x; hand = { ...hand, x: e.clientX, y: e.clientY }; moved += Math.hypot(e.clientX - x0, e.clientY - y0); if (grabbed) { hand.d = off(hand.f); if (Math.abs(hand.d) >= 88) { release(); } return; } if (T > 21 && T < 32) vs = mix(vs, (e.clientX - lastX) * .0022 * (e.clientY > k.H * .4 ? -1 : 1), .5); lastX = e.clientX;
    const n = near(e), was = near({ clientX: x0, clientY: y0 }); if (n && was && Math.sign(n[2]) !== Math.sign(was[2]) && n[0] < 60) { au?.pluck(Math.floor(n[1] * NOTES.length), .6); string.shake(n[1], Math.sign(e.clientY - y0) * 7); } });
  const lift = () => { release(); hand = null; }; root.addEventListener('pointerup', lift); root.addEventListener('pointercancel', lift);
  const close = fin => { if (over) return; over = true; cancelAnimationFrame(raf); au?.close(); root.classList.add('bye'); document.removeEventListener('visibilitychange', vis); removeEventListener('resize', turn); document.removeEventListener('keydown', key, true); setTimeout(() => { root.remove(); skyGl.lose?.(); open = null; document.documentElement.classList.remove('yr-open'); }, 420); done?.(fin); };
  const next = () => { const n = KEYS.find(x => AT[x] > T + .2); seek(n ? AT[n] + (n === 'rise' ? 0 : -.4) : Math.max(T, 73.4)); };
  const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); au?.stop(); } else if (started && !over) { last = performance.now(); au?.play(T); raf = requestAnimationFrame(frame); } };
  const turn = () => size(), key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); } else if (e.key === 'ArrowRight') next(); };
  document.addEventListener('visibilitychange', vis); addEventListener('resize', turn); document.addEventListener('keydown', key, true);
  $('.op-x').onclick = () => close(false); $('.op-next').onclick = next; $('.op-go').onclick = () => close(true); root.focus({ preventScroll: true });
  open = { close: () => close(false), at: t => { begin(); au?.stop(); T = t; said = -2; }, draw: () => { word(); pic(.016); } };
  return open;
}
export const closeOpening = () => open?.close();
