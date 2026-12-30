// The introduction's cloud (js/sky.js) laid over a picture. Same texture, same light from the upper left, but worked out point by point on a
// small canvas instead of a second sky on the graphics chip: the place behind it already has that one to itself. A finger parts it, and it
// parts along its own billows, because the finger takes away cover, not paint.
//   mist(canvas, { c, y, h, low })   c: how thick (1 hides, 0 is a haze, -.4 nothing), y and h: where the bank lies and how tall, 0 to 1 of
//                                    the canvas, low: a sea of cloud along the foot of it
//   .set(o)  .put(o) at once  .wipe(x, y, r) in page points  .heal() closes again  .tone(avg) the light of the picture  .off()
//   puff(size)  one small cloud, as a canvas
import { tile } from './sky.js';
import { state } from './store.js';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, N = 256;
const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let T = null; const tex = () => T ||= tile(), layers = {};
// one octave of the texture at the size it is drawn, once around in both directions
const octave = (ch, k, H) => layers[ch + '|' + k + '|' + H] ||= (() => {
  const t = tex(), n = Math.round(H / k), o = new Float32Array(n * n), at = (x, y) => t[((y % N) * N + x % N) * 4 + ch] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * N, v = y / n * N, i = u | 0, j = v | 0, f = u - i, g = v - j; o[y * n + x] = (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; }
  return { o, n };
})();
// how thick the cloud is at every point, t seconds in
function thick(D, W, H, S, t, from, to) {
  const A = octave(0, .5, S), B = octave(1, 1.25, S), C = octave(0, 3.1, S), sa = t * .005 * A.n % A.n, sb = t * .009 * B.n % B.n, sc = Math.round(t * .013 * C.n) % C.n, ia = sa | 0, fa = sa - ia, ib = sb | 0, fb = sb - ib;
  for (let y = from; y < to; y++) { const ra = (y % A.n) * A.n; for (let x = 0; x < W; x++) {
    let p = (x + ia) % A.n, q = p + 1 === A.n ? 0 : p + 1; const a = A.o[ra + p] * (1 - fa) + A.o[ra + q] * fa, rb = ((y + a * .07 * B.n | 0) % B.n) * B.n; p = (x + ib) % B.n; q = p + 1 === B.n ? 0 : p + 1;
    const b = B.o[rb + p] * (1 - fb) + B.o[rb + q] * fb; D[y * W + x] = a * .6 + b * .28 + C.o[((y + b * .05 * C.n | 0) % C.n) * C.n + (x + sc) % C.n] * .12;
  } }
}
// colour one point: d its thickness, over the threshold th; the light is what the cloud up and to the left of it lets through
const HI = [255, 253, 249], LO = [200, 214, 229];
function shade(D, W, H, S, px, cov, hi, lo, from, to) {
  const off = [1, 2, 3, 4].map(i => [Math.round(-.014 * S * i), Math.round(-.024 * S * i)]), rx = Math.round(-.025 * S), ry = Math.round(-.043 * S), far = (x, y) => D[(y < from ? from : y) * W + (x < 0 ? 0 : x)];
  for (let y = from; y < to; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = cov(x, y, i); if (c <= -.45) { px[i * 4 + 3] = 0; continue; }
    const k = c < -.1 ? 0 : c > 1 ? 1 : (c + .1) / 1.1, th = .86 - .66 * k * k * (3 - 2 * k), d = D[i]; if (d <= th) { px[i * 4 + 3] = 0; continue; }
    let m = (d - th) / .3; m = m > 1 ? 1 : m * m * (3 - 2 * m); if (c < .05) m *= ease(-.45, .05, c);
    let s = 0; const low = th > .36 ? th : .36; for (const [a, b] of off) { const v = far(x + a, y + b) - low; if (v > 0) s += v; }
    let l = .72 + (d - far(x + rx, y + ry)) * 2.4 - s * .36 + (.45 - y / H) * .22; l = (l - .05) / .75; l = l < 0 ? 0 : l > 1 ? 1 : l * l * (3 - 2 * l); const e = 26 * (1 - m) * (1 - m), j = i * 4;
    px[j] = lo[0] + (hi[0] - lo[0]) * l + e; px[j + 1] = lo[1] + (hi[1] - lo[1]) * l + e; px[j + 2] = lo[2] + (hi[2] - lo[2]) * l + e; px[j + 3] = m * 255;
  }
}
// The same cloud worked out by the graphics chip. One of it serves every bank of mist: it draws there and is copied here, so a lesson never holds more than one
const VS = 'attribute vec2 p;varying vec2 q;void main(){q=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 q;uniform sampler2D n,m;uniform float t,r;uniform vec4 a;uniform vec3 hi,lo;
float D(vec2 p){float x=texture2D(n,vec2(p.x*.5+t*.005,p.y*.5)).r,y=texture2D(n,vec2(p.x*1.25+t*.009,p.y*1.25+x*.07)).g;return x*.6+y*.28+texture2D(n,vec2(p.x*3.1+t*.013,p.y*3.1+y*.05)).r*.12;}
void main(){vec2 p=vec2(q.x*r,q.y);float o=max(a.x-max(0.,abs(q.y-a.y)-a.z*.5)*3.,a.w-(1.-q.y)*3.4+.55),c=o-texture2D(m,q).r*1.6;gl_FragColor=vec4(0.);if(o<=-.45||c<=-.45)return;
float k=c<-.1?0.:c>1.?1.:(c+.1)/1.1,h=.86-.66*k*k*(3.-2.*k),d=D(p);if(d<=h)return;float v=min(1.,(d-h)/.3);v=v*v*(3.-2.*v);if(c<.05)v*=smoothstep(-.45,.05,c);
float s=0.,w=max(h,.36);for(int i=1;i<5;i++)s+=max(0.,D(p-vec2(.014,.024)*float(i))-w);
float l=clamp((.72+(d-D(p-vec2(.025,.043)))*2.4-s*.36+(.45-q.y)*.22-.05)/.75,0.,1.);l=l*l*(3.-2.*l);gl_FragColor=vec4(min(vec3(1.),(mix(lo,hi,l)+26.*(1.-v)*(1.-v))/255.)*v,v);}`;
let G; const chip = () => {
  if (G !== undefined) return G; G = null; const cv = document.createElement('canvas'), g = cv.getContext('webgl', { failIfMajorPerformanceCaveat: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!g) return G;
  const P = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); g.attachShader(P, x); } g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return G; g.useProgram(P);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const p = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(p); g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
  const bind = (i, wrap) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_WRAP_S, wrap], [g.TEXTURE_WRAP_T, wrap], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); };
  bind(0, g.REPEAT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, N, N, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(tex().buffer, tex().byteOffset, N * N * 4)); bind(1, g.CLAMP_TO_EDGE); const U = Object.fromEntries(['n', 'm', 't', 'r', 'a', 'hi', 'lo'].map(k => [k, g.getUniformLocation(P, k)])); g.uniform1i(U.n, 0); g.uniform1i(U.m, 1);
  cv.addEventListener('webglcontextlost', () => { G = undefined; }); return G = { cv, g, U, who: null };
};

(self.requestIdleCallback || (f => setTimeout(f, 600)))(() => chip());   // made ready before a finger is waiting for it

export function mist(cv, first = {}) {
  const g = cv.getContext('2d'), to = { c: 1, y: .5, h: .4, low: -.4, ...first }, at = { ...to }; let W = 0, H = 0, D, M, img, fit = .56, t = 40 + Math.random() * 60, last = 0, raf = 0, on = false, over = false, healing = false, slow = 0, seen = 0, hi = HI, lo = LO, hot = 0, B, fresh = true;
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false; const old = M, ow = W, oh = H; W = Math.round(w * fit); H = Math.round(h * fit); cv.width = W; cv.height = H; D = img = null; M = new Float32Array(W * H); B = new Uint8Array(W * H); fresh = true; if (old) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) M[y * W + x] = old[Math.min(oh - 1, y * oh / H | 0) * ow + Math.min(ow - 1, x * ow / W | 0)]; return true; };
  const paint = () => {
    if (!W && !size()) return; const X = chip();
    if (X) {
      const { cv: c, g: z, U } = X; if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); } z.viewport(0, 0, W, H);
      if (fresh || X.who !== api) { for (let i = 0; i < B.length; i++) B[i] = M[i] * 255; z.activeTexture(z.TEXTURE1); z.texImage2D(z.TEXTURE_2D, 0, z.LUMINANCE, W, H, 0, z.LUMINANCE, z.UNSIGNED_BYTE, B); fresh = false; X.who = api; }
      z.uniform1f(U.t, t % 1e3); z.uniform1f(U.r, W / H); z.uniform4f(U.a, at.c, at.y, at.h, at.low); z.uniform3fv(U.hi, hi); z.uniform3fv(U.lo, lo); z.drawArrays(z.TRIANGLES, 0, 3);
      g.clearRect(0, 0, W, H); g.drawImage(c, 0, c.height - H, W, H, 0, 0, W, H); return;
    }
    D ||= new Float32Array(W * H); img ||= g.createImageData(W, H); const S = H, rows = new Float32Array(H); let a = H, b = 0;
    for (let y = 0; y < H; y++) { const v = y / H, d = Math.abs(v - at.y) - at.h * .5; rows[y] = Math.max(at.c - Math.max(0, d) * 3, at.low - (1 - v) * 3.4 + .55); if (rows[y] > -.45) { if (y < a) a = y; b = y + 1; } }
    img.data.fill(0); if (b > a) { thick(D, W, H, S, t, a, b); shade(D, W, H, S, img.data, (x, y, i) => rows[y] - M[i] * 1.6, hi, lo, a, b); } g.putImageData(img, 0, 0);
  };
  const loop = now => {
    raf = 0; if (over || !on) return; raf = requestAnimationFrame(loop); if (now - last < 24 && now > hot) return;   // 30 pictures a second when nobody touches it, all of them under a finger
    const dt = Math.min(.06, last ? (now - last) / 1000 : .03), e = 1 - Math.exp(-dt * 2.6); last = now; t += dt; for (const k in to) at[k] += (to[k] - at[k]) * e;
    if (healing) { let most = 0; for (let i = 0; i < M.length; i++) { M[i] -= dt * .9; if (M[i] < 0) M[i] = 0; else if (M[i] > most) most = M[i]; } if (!most) healing = false; fresh = true; }
    const t0 = performance.now(); paint(); slow += performance.now() - t0; if (++seen === 24) { if (G && slow / 24 > 5) G = null; else if (slow / 24 > 9 && fit > .3) { fit *= .76; size(); } slow = seen = 0; }   // a phone that cannot keep up gets a softer cloud, never a slow one; one whose graphics chip is the slow part goes without it
  };
  const wake = () => { if (over || raf) return; last = 0; if (calm()) { Object.assign(at, to); paint(); } else raf = requestAnimationFrame(loop); };
  const eye = new IntersectionObserver(es => { on = es.at(-1).isIntersecting; on ? wake() : (cancelAnimationFrame(raf), raf = 0); }); eye.observe(cv);   // back and forward between exercises: it rests while it is away
  const fitted = () => { if (cv.isConnected && size()) paint(); }; addEventListener('resize', fitted);
  const api = {
    set(o) { Object.assign(to, o); if (calm()) { Object.assign(at, to); paint(); } return api; }, put(o) { Object.assign(to, o); Object.assign(at, to); paint(); return api; },
    wipe(x, y, r) { if (!W && !size()) return; const b = cv.getBoundingClientRect(), k = W / b.width, X = (x - b.left) * k, Y = (y - b.top) * k, R = r * k; healing = false; fresh = true; hot = performance.now() + 500;
      for (let j = Math.max(0, Y - R | 0); j < Math.min(H, Y + R); j++) for (let i = Math.max(0, X - R | 0); i < Math.min(W, X + R); i++) { const d = 1 - Math.hypot(i - X, j - Y) / R; if (d > 0) { const n = j * W + i; const v = ease(0, .95, d); if (v > M[n]) M[n] += (v - M[n]) * .72; } } if (calm()) paint(); },
    // a word that is known lies clear from the start
    open(b, pad = 10) {
      if (!W && !size()) return; const r = cv.getBoundingClientRect(), k = W / r.width, x0 = (b.left - r.left) * k, x1 = (b.right - r.left) * k, y0 = (b.top - r.top + b.height * .2) * k, y1 = (b.bottom - r.top - b.height * .2) * k, R = (b.height * .9 + pad * 2 + 24) * k; fresh = true; hot = performance.now() + 500;
      for (let j = Math.max(0, y0 - R | 0); j < Math.min(H, y1 + R); j++) for (let i = Math.max(0, x0 - R | 0); i < Math.min(W, x1 + R); i++) { const v = ease(0, .9, 1 - Math.hypot(Math.max(x0 - i, 0, i - x1), Math.max(y0 - j, 0, j - y1)) / R), n = j * W + i; if (v > M[n]) M[n] = v; } if (calm()) paint();
    },
    heal() { healing = true; if (calm()) { M?.fill(0); fresh = true; healing = false; paint(); } },
    // avg: the picture's own light, [r, g, b]. The cloud takes a little of its color, and at night it is a night cloud
    tone([r, g2, b]) { const most = Math.max(r, g2, b, 1), day = Math.min(1, .66 + (r * .3 + g2 * .55 + b * .15) / 255 * .8), tint = [r, g2, b].map(v => v / most); hi = HI.map((v, i) => v * day * (.8 + .2 * tint[i])); lo = LO.map((v, i) => v * day * (.78 + .22 * tint[i])); if (calm()) paint(); },
    off() { over = true; cancelAnimationFrame(raf); eye.disconnect(); removeEventListener('resize', fitted); }
  };
  return api;
}
export function puff(w = 150, h = 110) {
  const cv = document.createElement('canvas'), q = 1.4, W = cv.width = Math.round(w * q), H = cv.height = Math.round(h * q), S = Math.round(H * 1.5), D = new Float32Array(W * H), g = cv.getContext('2d'), img = g.createImageData(W, H); thick(D, W, H, S, 61, 0, H);
  shade(D, W, H, S, img.data, (x, y) => { const a = (x / W - .5) * 2, b = (y / H - .52) * 2, r = a * a + b * b * (b > 0 ? 1.5 : 1.05); return 1.22 - r * 1.75; }, HI, LO.map(v => v + 14), 0, H); g.putImageData(img, 0, 0); return cv;
}
// the picture behind a lesson, boiled down to one color
export function light(pic) {
  const src = pic ? pic.querySelector('canvas,img') : document.querySelector('#bd .hd,#bd .bdp canvas,#bd .bdp img'); if (!src || !(src.width || src.naturalWidth)) return null; const c = document.createElement('canvas'); c.width = c.height = 4;
  try { const g = c.getContext('2d'); g.drawImage(src, 0, 0, 4, 4); const p = g.getImageData(0, 0, 4, 4).data, s = [0, 0, 0]; for (let i = 0; i < 64; i++) if (i % 4 < 3) s[i % 4] += p[i] / 16; return s[0] + s[1] + s[2] > 3 ? s : null; } catch { return null; }
}
// The sound of a hand through mist: breath, louder the faster it goes. Nothing at all with the sounds off
export function breeze() {
  const AC = self.AudioContext || self.webkitAudioContext; if (!AC || state.opt.sound === 'off' || state.opt.fx === 'off') return { to() {}, stop() {} };
  try {
    const c = breeze.c ||= new AC(); c.resume().catch(() => {}); const n = c.sampleRate * 2, buf = breeze.b ||= (() => { const b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) d[i] = (l = l * .86 + (Math.random() * 2 - 1) * .14) * 2.4; return b; })(), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = .5; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start();
    return { to(v) { const k = Math.min(1, v / 1800), t = c.currentTime; g.gain.setTargetAtTime(k * .05, t, .05); f.frequency.setTargetAtTime(380 + 900 * k, t, .06); g.gain.setTargetAtTime(0, t + .09, .12); }, stop() { g.gain.setTargetAtTime(0, c.currentTime, .12); s.stop(c.currentTime + .8); } };
  } catch { return { to() {}, stop() {} }; }
}
