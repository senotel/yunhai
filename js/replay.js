// Yunhai Replay: the film of one month. One fixed choreography for everyone, each learner's own numbers (js/replay-data.js).
// The idea: yun hai is a sea of clouds. The camera starts in the dark under it and climbs, one deck of cloud for each scene,
// until it breaks through the top into a sunrise. Passing through a deck is the cut between two scenes, so nothing is a slide.
// Three layers: a WebGL sky (clouds with real parallax, lit), a 2D canvas (falling characters, the words streaming past),
// and type in the DOM, scrubbed by the same clock so that holding a finger down freezes every part of the picture at once.
// Clock: BEAT = 0.5 s (120 beats a minute). Every cue below sits on a beat, so music can be laid under it later.
import { nextOpens, markSeen } from './replay-data.js';
import { sfx } from './sfx.js';
export const BEAT = .5;
const MARK = ['M22.5 12H41.5', 'M6 26H58', 'M31 26L16.9 46.9Q13.5 52 18.5 52H47.3A8.2 8.2 0 1 0 43.77 36.4A12.5 12.5 0 0 0 41.1 26'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const outCubic = t => 1 - Math.pow(1 - clamp(t), 3), GB = (k, o) => new Date(k + 'T12:00').toLocaleDateString('en-GB', o);
const mark = (at, cls = '') => `<svg class="yr-mark ${cls}" viewBox="0 0 64 64" aria-hidden="true">${MARK.map((d, i) => `<path class="a draw" style="--at:${at + i * BEAT}${i === 2 ? ';--len:2.2s' : ''}" pathLength="1" d="${d}"/>`).join('')}</svg>`;
const a = (at, html, cls = '', tag = 'p') => `<${tag} class="a ${cls}" style="--at:${at}">${html}</${tag}>`;
const count = (n, at, dur = 1.5, suffix = '') => `<b class="num" data-n="${n}" data-at="${at}" data-dur="${dur}" data-s="${suffix}">0${suffix}</b>`;
const ring = (p, at) => `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53"/><circle class="a arc" style="--at:${at};--p:${p}" cx="60" cy="60" r="53" pathLength="100"/></svg>`;

/* ---------- the scenes: what is said, and for how many seconds (always whole beats) ---------- */
export function scenes(s) {
  const m = s.month, list = [];
  list.push({ id: 'title', dur: 7, html: `${mark(.5)}${a(2.5, 'Yunhai Replay', 'yr-over')}${a(3, esc(m), 'yr-title trk', 'h2')}${a(3.5, s.year, 'yr-year num')}${a(5, 'Tap to move on. Hold to pause.', 'yr-hint')}` });
  list.push({ id: 'words', dur: 7, fall: s.words, html: `${a(.5, `In ${esc(m)} you met`, 'yr-over')}<div class="yr-gap" role="img" aria-label="${s.words}"></div>${a(3.5, s.words === 1 ? 'new word' : 'new words', 'yr-big2')}${a(4.5, `${s.stops.toLocaleString()} ${s.stops === 1 ? 'stop' : 'stops'} finished along the way`, 'yr-sub num')}` });
  if (s.list.length >= 6) list.push({ id: 'stream', dur: 6, stream: 1, html: `${a(.5, 'Some of them', 'yr-over ytop')}${a(4, 'Each one is yours now.', 'yr-sub ylow')}` });
  const bd = s.best, max = Math.max(1, ...s.per.map(p => p[1]));
  list.push({ id: 'best', dur: 6, html: `${a(.5, 'Your best day', 'yr-over')}${a(1, esc(GB(bd.day, { weekday: 'long' })), 'yr-title', 'h2')}${a(1.5, esc(GB(bd.day, { day: 'numeric', month: 'long' })), 'yr-big2')}
    <div class="yr-sky" aria-hidden="true">${s.per.map(([d, v], i) => `<i class="a ybar${d === +bd.day.slice(8) ? ' ytop' : ''}" style="--at:${(d === +bd.day.slice(8) ? 3 : 2 + i * .03).toFixed(2)};--h:${(v / max).toFixed(3)}"></i>`).join('')}</div>
    ${a(3.5, [bd.steps ? `${bd.steps.toLocaleString()} steps` : '', bd.nw ? `${bd.nw} new words` : '', bd.st ? `${bd.st} stops` : ''].filter(Boolean).slice(0, 2).join(', '), 'yr-sub num')}` });
  list.push({ id: 'avg', dur: 5, html: `${a(.5, 'You averaged', 'yr-over')}<h2 class="a yr-fig" style="--at:1">${count(s.avg, 1, 1.5)}</h2>${a(2, s.avg === 1 ? 'word a day' : 'words a day', 'yr-big2')}${a(3, `across ${s.days} ${s.days === 1 ? 'day' : 'days'} of study${s.minutes >= 20 ? `, ${s.minutes >= 120 ? Math.round(s.minutes / 60) + ' hours' : s.minutes + ' minutes'} of it with your whole attention` : ''}`, 'yr-sub num')}` });
  if (s.listen != null || s.read != null) list.push({ id: 'skills', dur: 6, html: `${a(.5, 'Right at the first try', 'yr-over')}<div class="yr-rings">${[['Listening', s.listen, 1], ['Reading', s.read, 2]].filter(x => x[1] != null).map(([n, v, at]) => `<div class="a" style="--at:${at}">${ring(v, at + .5)}<h2>${count(v, at + .5, 1.5, '%')}</h2><p>${n}</p></div>`).join('')}</div>${a(4, 'Your ear and your eye, measured answer by answer.', 'yr-sub')}` });
  if (s.hard) list.push({ id: 'hard', dur: 6, html: `${a(.5, 'The one that fought back', 'yr-over')}${a(1.5, esc(s.hard.p), 'yr-py')}<h2 class="yr-zi" lang="zh-CN">${[...s.hard.w].map((c, i) => `<span class="a zi" style="--at:${1.5 + i * BEAT}">${esc(c)}</span>`).join('')}</h2>${a(3, esc(s.hard.g), 'yr-big2')}${a(4, `Missed ${s.hard.l} ${s.hard.l === 1 ? 'time' : 'times'}. Then it stayed.`, 'yr-sub num')}` });
  if (s.hsk) { const [b, bp] = s.hsk.before, [e, ep] = s.hsk.after, same = b === e, nm = x => x === '7-9' || x === 7 ? '7 to 9' : x;
    list.push({ id: 'level', dur: 7, rise: 1, html: `${a(.5, 'Your level', 'yr-over')}<div class="yr-lv">${same ? `<h2 class="a" style="--at:1.5">HSK ${nm(e)}</h2>` : `<h2 class="a yfrom" style="--at:1.5">HSK ${nm(b)}</h2><i class="a yline" style="--at:2.5"></i><h2 class="a" style="--at:3.5">HSK ${nm(e)}</h2>`}</div>
      ${a(same ? 3 : 4.5, same ? (ep > bp ? `From ${bp}% to ${ep}% of its words in a month` : `${ep}% of its words are yours`) : `From HSK level ${nm(b)} to ${nm(e)} in a month`, 'yr-big2 num')}${a(same ? 4 : 5.5, 'Above the clouds, the view changes.', 'yr-sub')}` }); }
  list.push(s.kept != null ? { id: 'kept', dur: 5, html: `${a(.5, 'When your cards came back', 'yr-over')}<h2 class="a yr-fig" style="--at:1">${count(s.kept, 1, 1.5, '%')}</h2>${a(2, 'remembered', 'yr-big2')}${a(3, `${s.reviews.toLocaleString()} reviews in ${esc(m)}`, 'yr-sub num')}` }
    : { id: 'kept', dur: 5, html: `${a(.5, 'You came back to your cards', 'yr-over')}<h2 class="a yr-fig" style="--at:1">${count(s.reviews, 1, 1.5)}</h2>${a(2, s.reviews === 1 ? 'review' : 'reviews', 'yr-big2')}${a(3, 'Every one makes a word last longer.', 'yr-sub')}` });
  const lit = s.per.filter(p => p[1] > 0).length;
  list.push({ id: 'streak', dur: 6, html: `${a(.5, 'Your longest run', 'yr-over')}<h2 class="a yr-fig" style="--at:1">${count(s.streak, 1, 1.5)}</h2>${a(2, s.streak === 1 ? 'day' : 'days in a row', 'yr-big2')}
    <div class="yr-dots" aria-hidden="true">${s.per.map(([, v], i) => `<i class="a ydot${v > 0 ? ' on' : ''}" style="--at:${(2.5 + i * .05).toFixed(2)}"></i>`).join('')}</div>${a(4.5, `${lit} of ${s.len} days had Chinese in them`, 'yr-sub num')}` });
  list.push({ id: 'end', dur: 8, end: 1, html: `${mark(.5, 'sm')}${a(2, `That was ${esc(m)}.`, 'yr-title', 'h2')}${a(3, `The next Replay opens on ${nextOpens()}.`, 'yr-sub')}
    <div class="a yr-acts" style="--at:4"><button class="yr-btn main" data-do="share">Share</button><button class="yr-btn" data-do="again">Watch again</button><button class="yr-btn soft" data-do="close">Done</button></div>` });
  // the score: the app's own Bright set, quiet, on the beat. [seconds into the scene, sound]. It follows the sound switch (js/sfx.js).
  const SCORE = { title: [[.5, 'tap'], [1, 'tap'], [1.5, 'tap'], [3, 'match']], words: [[2, 'tap'], [2.5, 'tap'], [3, 'tap'], [4.5, 'right']], best: [[3, 'match']], avg: [[2.5, 'right']], skills: [[3, 'match'], [4, 'match']],
    hard: [[1.5, 'tap'], [2, 'tap'], [2.5, 'tap'], [4, 'match']], level: [[.5, 'streak'], [3.5, 'match']], kept: [[2.5, 'right']], streak: [[2.5, 'tap'], [3, 'tap'], [3.5, 'tap'], [4, 'match']], end: [[2, 'done']] };
  let t = 0; for (const sc of list) { sc.t0 = t; t += sc.dur; sc.score = SCORE[sc.id] || []; }
  return list;
}

/* ---------- the sky ---------- */
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform vec3 uCam;uniform float uPitch,uLight,uSun,uTop,uN,uTime,uFov;uniform sampler2D uTex;
const float TH=.34;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec3 d=normalize(vec3(uv.x,uv.y+uPitch,uFov));
  // sky: ink at night, silver by day, a pale band at the horizon
  float hz=exp(-abs(d.y)*6.);
  vec3 night=mix(vec3(.008,.01,.016),vec3(.085,.095,.115),hz),day=mix(vec3(.46,.5,.56),vec3(.98,.97,.96),hz);
  vec3 col=mix(night,day,uLight);
  // stars, only in the dark and only upwards
  vec2 sp=d.xy/(d.z+.4)*110.;float st=hash(floor(sp));
  col+=step(.99,st)*smoothstep(.45,.0,length(fract(sp)-.5))*(1.-uLight)*(1.-uLight)*smoothstep(.0,.2,d.y)*(.55+.45*sin(uTime*2.+st*40.));
  // the sun: a small crimson disc with a white bloom, low over the sea and off to one side
  vec3 sd=normalize(vec3(.1,uSun,1.));float sa=max(dot(d,sd),0.);
  float disc=smoothstep(.99972,.99982,sa),up=smoothstep(-.1,.03,uSun);
  col+=vec3(1.,.97,.95)*(pow(sa,40.)*.3+pow(sa,700.)*.55)*up;
  col=mix(col,vec3(.87,.1,.25),disc*up);
  // Decks of cloud at whole heights. Each deck is a few thin slices, fuller in the middle than at its top and bottom, so the
  // clouds are rounded and slide over themselves as the camera moves: depth from parallax, not from a painted picture.
  vec3 lit=mix(vec3(.5,.53,.6),vec3(1.),uLight),shade=mix(vec3(.012,.015,.022),vec3(.5,.53,.59),uLight),haze=mix(night,day,uLight);
  float down=step(d.y,0.),sg=mix(1.,-1.,down),base=floor(uCam.y+.5),A=0.;vec3 C=vec3(0.);
  for(int k=0;k<3;k++){
    if(float(k)>=uN||A>.97)break;
    float n=base+sg*float(k);
    float cov=n>uTop+.5?.3:(n<.5?.44:.6);
    vec2 off=n*vec2(3.7,1.9);
    for(int j=0;j<4;j++){
      float r=(float(j)/3.-.5)*sg;                       // where in the deck: -.5 its floor, .5 its top; the near side first
      float t=(n+r*TH-uCam.y)/(d.y+sg*1e-4);
      if(t<=.02||t>60.)continue;
      vec2 p=uCam.xz+d.xz*t+off;
      float den=texture2D(uTex,p*.11).r*.62+texture2D(uTex,p*.53+.31).g*.38-abs(r)*.3;
      float al=smoothstep(.93-cov,1.1-cov,den)*.8*smoothstep(.0,.05,abs(n+r*TH-uCam.y));
      // lit from above: tops bright, floors and thick middles in their own shadow
      float sh=clamp(.5+r*1.25-(den-(.95-cov))*1.3,0.,1.)*mix(.4,1.,down);
      vec3 c=mix(shade,lit,sh*sh*(3.-2.*sh));
      c+=vec3(1.,.95,.92)*pow(sa,10.)*.5*up*(.4+r);
      float fog=1.-exp(-t*.075);c=mix(c,haze,fog);al*=1.-smoothstep(34.,60.,t);
      C+=(1.-A)*al*c;A+=(1.-A)*al;
    }
  }
  col=mix(col,C/max(A,1e-3),A);
  // inside a deck everything is cloud
  float nn=floor(uCam.y+.5),near=(uCam.y-nn)/(TH*.62),ncov=nn>uTop+.5?.3:(nn<.5?0.:1.);
  col=mix(col,mix(shade,lit,.7),exp(-near*near)*ncov*.96);
  col+=(hash(gl_FragCoord.xy+uTime)-.5)*.014;
  gl_FragColor=vec4(col,1.);
}`;
function noiseTex() {
  const N = 256, out = new Uint8Array(N * N * 4), rnd = s => { let x = s; return () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; };
  for (let ch = 0; ch < 2; ch++) {
    const f = new Float32Array(N * N); let amp = .5, tot = 0;
    for (const L of [4, 8, 16, 32, 64]) {
      const r = rnd(L * 7 + ch * 101), g = Float32Array.from({ length: L * L }, r), c = N / L;
      for (let y = 0; y < N; y++) { const gy = y / c, y0 = gy | 0, fy = gy - y0, wy = fy * fy * (3 - 2 * fy), ya = (y0 % L) * L, yb = ((y0 + 1) % L) * L;
        for (let x = 0; x < N; x++) { const gx = x / c, x0 = gx | 0, fx = gx - x0, wx = fx * fx * (3 - 2 * fx), xa = x0 % L, xb = (x0 + 1) % L;
          f[y * N + x] += amp * mix(mix(g[ya + xa], g[ya + xb], wx), mix(g[yb + xa], g[yb + xb], wx), wy); } }
      tot += amp; amp *= .5;
    }
    for (let i = 0; i < N * N; i++) out[i * 4 + ch] = clamp((f[i] / tot - .5) * 1.9 + .5) * 255;
  }
  return out;
}
function sky(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG); if (!vs || !fs) return null;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTex());
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const U = Object.fromEntries(['uRes', 'uCam', 'uPitch', 'uLight', 'uSun', 'uTop', 'uN', 'uTime', 'uFov'].map(n => [n, gl.getUniformLocation(pr, n)]));
  return { draw(c) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform3f(U.uCam, c.x, c.y, c.z); gl.uniform1f(U.uPitch, c.pitch); gl.uniform1f(U.uLight, c.light); gl.uniform1f(U.uSun, c.sun); gl.uniform1f(U.uTop, c.top); gl.uniform1f(U.uN, c.n); gl.uniform1f(U.uTime, c.time % 100); gl.uniform1f(U.uFov, c.fov); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    lose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
// no WebGL: a still sky that only changes its light. Plain, never broken.
const flatSky = canvas => { const g = canvas.getContext('2d'); return { draw(c) { const L = c.light, v = x => Math.round(mix(x[0], x[1], L)), gr = g.createLinearGradient(0, 0, 0, canvas.height); gr.addColorStop(0, `rgb(${v([4, 128])},${v([5, 135])},${v([8, 148])})`); gr.addColorStop(.62, `rgb(${v([22, 247])},${v([24, 245])},${v([30, 242])})`); gr.addColorStop(1, `rgb(${v([10, 205])},${v([11, 208])},${v([15, 214])})`); g.fillStyle = gr; g.fillRect(0, 0, canvas.width, canvas.height); }, lose() {} }; };

/* ---------- the camera: one move from the first frame to the last ---------- */
// Height is in decks: scene i lives between deck i and deck i + 1. It drifts through the middle and goes through the deck at each cut.
export function camera(T, list, topAt) {
  const last = list.length - 1; let i = list.findIndex(s => T < s.t0 + s.dur); if (i < 0) i = last;
  const s = list[i], u = clamp((T - s.t0) / s.dur), q = 2 * u - 1, r = .5 + .38 * q * q * q * q * q + .12 * q;
  const y = i + (i === last ? Math.min(r, .5 + .04 * q) : i === 0 ? Math.max(r, .46 + .08 * u) : r), rise = clamp((y - topAt) / 1.2);
  // at a cut the lens opens wide and the camera surges forward, so going through the deck is felt; out of the last deck the light floods in
  const cut = Math.pow(Math.abs(q), 6) * (i === last && q > 0 ? 0 : i === 0 && q < 0 ? 0 : 1), up = y - topAt;
  return { i, u, y, x: Math.sin(T * .11) * .9, z: T * .5 + 1.6 * (i + .5 + .5 * q * q * q * q * q) + Math.sin(T * .37) * .2, pitch: -.14 + .025 * Math.sin(T * .23) - .1 * rise - .05 * cut, fov: 1.1 - .42 * cut,
    light: y < topAt ? .02 + .26 * Math.pow(y / topAt, 1.7) : mix(.28, 1, outCubic(up / 2.2)) + .4 * Math.exp(-Math.pow((up - .22) / .16, 2)), sun: y < topAt - .3 ? -.3 : mix(-.12, .09, sstep(topAt - .3, topAt + 3, y)), top: topAt };
}

/* ---------- the film ---------- */
let open = null;
export function openReplay(stats) {
  if (open) return open; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, list = scenes(stats), total = list[list.length - 1].t0 + list[list.length - 1].dur;
  const lvI = list.findIndex(s => s.rise), topAt = lvI < 0 ? list.length - 3 : lvI;
  const root = document.createElement('div'); root.className = 'yr' + (calm ? ' calm' : ''); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', `Yunhai Replay, ${stats.month} ${stats.year}`); root.tabIndex = -1;
  root.innerHTML = `<canvas class="yr-gl" aria-hidden="true"></canvas><canvas class="yr-2d" aria-hidden="true"></canvas>
    ${list.map((s, i) => `<section class="yr-s yr-${s.id}" data-i="${i}" aria-hidden="true">${s.html}</section>`).join('')}
    <div class="yr-bar" aria-hidden="true">${list.map(() => '<i><b></b></i>').join('')}</div>
    <header class="yr-top"><span>Yunhai Replay</span><button class="yr-x" data-do="close" aria-label="Close">×</button></header>
    ${stats.sample ? '<p class="yr-sample">Sample</p>' : ''}<p class="yr-hold" aria-hidden="true">Paused</p>`;
  document.body.append(root); document.documentElement.classList.add('yr-open');
  const $ = (q, r = root) => r.querySelector(q), $$ = (q, r = root) => [...r.querySelectorAll(q)], secs = $$('.yr-s'), segs = $$('.yr-bar b'), glc = $('.yr-gl'), cv = $('.yr-2d'), g = cv.getContext('2d');
  const counts = secs.map(s => $$('[data-n]', s));
  const settle = secs.map(s => Math.max(...$$('.a', s).map(e => parseFloat(e.style.getPropertyValue('--at')) || 0)) + 2.4);
  let W = 0, H = 0, dpr = 1, glScale = 1, S = null, T = 0, last = 0, raf = 0, held = false, target = null, cur = -1, layers = 3, slow = 0, frames = 0, parts = null, atlas = null, dead = false;
  try { S = sky(glc); } catch { S = null; }
  if (!S) { const c2 = document.createElement('canvas'); c2.className = 'yr-gl'; glc.replaceWith(c2); S = flatSky(c2); }
  const glEl = $('.yr-gl');
  function size() {
    W = root.clientWidth; H = root.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
    const gw = Math.round(clamp(W * .55, 300, 860) * glScale); glEl.width = gw; glEl.height = Math.round(gw * H / W);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); parts = null;
  }
  /* glyphs for the falling characters: the learner's own words, drawn once into a strip */
  const chars = [...new Set([...stats.list.map(w => w.w).join(''), ...'云海学习听说读写'])].slice(0, 40), G = 28;
  function makeAtlas() { atlas = document.createElement('canvas'); atlas.width = G * chars.length; atlas.height = G * 2; const x = atlas.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `500 ${G * .82}px "PingFang SC","Hiragino Sans GB","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif`;
    chars.forEach((c, i) => { x.fillStyle = '#fff'; x.fillText(c, i * G + G / 2, G / 2 + 1); x.fillStyle = '#111112'; x.fillText(c, i * G + G / 2, G * 1.5 + 1); }); }
  // where the digits are: draw the number, keep the points that fall inside it
  function makeParts(n) {
    const txt = n.toLocaleString(), o = document.createElement('canvas'), ow = o.width = 600, oh = o.height = 220, x = o.getContext('2d');
    x.font = '500 200px Geist,-apple-system,"Helvetica Neue",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const tw = x.measureText(txt).width, k = Math.min(1, 560 / tw);
    x.setTransform(k, 0, 0, k, ow / 2, oh / 2); x.fillText(txt, 0, 8); const d = x.getImageData(0, 0, ow, oh).data;
    const scale = Math.min((W - 28) / (tw * k), H * .3 / 150, 1.5), pts = []; let step = 6;
    const scan = () => { pts.length = 0; for (let y = step / 2; y < oh; y += step) for (let px = step / 2; px < ow; px += step) if (d[((y | 0) * ow + (px | 0)) * 4 + 3] > 120) pts.push([px, y]); };
    scan(); while (pts.length > 380 && step < 24) { step += 1; scan(); }
    const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), cy = H * .43;
    parts = { txt, fs: 200 * k * scale, cy: cy + 8 * k * scale, size: Math.max(8, step * scale * 1.12), p: pts.map(([px, py]) => { const tx = W / 2 + (px - ow / 2) * scale, ty = cy + (py - oh / 2) * scale, r = rnd(), r2 = rnd(); return { tx, ty, sx: tx + (r2 - .5) * 90, sy: -30 - r * H * .9, d: 1 + (px / ow) * 1.1 + r * 1.3, g: (rnd() * chars.length) | 0, w: rnd() * 6.28 }; }) };
  }
  function drawFall(local, dur, day) {
    if (!parts) makeParts(list[cur].fall); if (!atlas) makeAtlas();
    const out = sstep(dur - 1, dur - .15, local), sz = parts.size * dpr, row = day ? G : 0, solid = sstep(3.5, 4.5, local);
    // once the characters have landed, the figure they made comes up through them
    if (solid > 0 && out < .5) { g.globalAlpha = solid * (1 - out * 2); g.fillStyle = day ? '#111112' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 ${parts.fs * dpr * (1 + out * .5)}px Geist,-apple-system,"Helvetica Neue",Arial,sans-serif`; g.fillText(parts.txt, W / 2 * dpr, parts.cy * dpr); }
    for (const p of parts.p) {
      const k = clamp((local - p.d) / 1.5); if (k <= 0) continue;
      // falls faster and faster, lands, gives a little
      const e = k < .82 ? Math.pow(k / .82, 2.2) : 1 + Math.sin((k - .82) / .18 * Math.PI) * .035 * (1 - (k - .82) / .18);
      // at the end the figure bursts towards the lens: every character flies out along its own line from the middle, growing as it comes
      const b = out * out * (2.2 + p.w * .5), x0 = mix(p.sx, p.tx, outCubic(k)) + (k >= 1 ? Math.sin(local * 1.3 + p.w) * .35 : 0), y0 = mix(p.sy, p.ty, e);
      const x = x0 + (x0 - W / 2) * b + Math.cos(p.w) * b * 40, y = y0 + (y0 - H * .43) * b * 2.4 + Math.sin(p.w) * b * 60, s = sz * (k < 1 ? mix(1.9, 1, k) : 1) * (1 + b * 1.6);
      g.globalAlpha = (k < 1 ? mix(.25, .95, k) : .78 + .22 * Math.sin(local * 2 + p.w)) * (1 - out) * (1 - .62 * solid);
      g.drawImage(atlas, p.g * G, row, G, G, x * dpr - s / 2, y * dpr - s / 2, s, s);
    }
    g.globalAlpha = 1;
  }
  // the month's words coming out of the distance and past the camera. Each word is drawn once, large, and only scaled after that.
  let sprites = null;
  function makeSprites(day) {
    const ZH = '"PingFang SC","Hiragino Sans GB","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif', fs = 64 * Math.min(dpr, 1.5);
    sprites = stats.list.slice(0, 26).map(w => { const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = `500 ${fs}px ${ZH}`; const tw = Math.max(x.measureText(w.w).width, fs * 1.6) + 8; c.width = Math.ceil(tw); c.height = Math.ceil(fs * 1.75);
      x.fillStyle = day ? '#111112' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `500 ${fs}px ${ZH}`; x.fillText(w.w, c.width / 2, fs * 1.18); x.globalAlpha = .6; x.font = `400 ${fs * .34}px Geist,sans-serif`; x.fillText(w.p, c.width / 2, fs * .3); return c; });
    sprites.day = day; sprites.fs = fs;
  }
  function drawStream(local, dur, day) {
    if (!sprites || sprites.day !== day) makeSprites(day);
    const n = Math.min(sprites.length, 14), fade = sstep(0, .35, local) * (1 - sstep(dur - .8, dur - .1, local));
    for (let i = 0; i < n; i++) {
      // Depth lanes: every word has its own ray out of the middle of the picture and its own moment on it. Rays spread as they come
      // near, and neighbours on the ring are never near at the same time, so no two large words cover each other.
      const ang = (i + .5) / n * 6.2832 + .35, k = ((local * .17 + ((i * 5) % n) / n) % 1 + 1) % 1, near = k * k * k, rad = .1 + near * 1.15;
      const x = W / 2 + Math.cos(ang) * rad * Math.max(W * .62, 250), y = H * .5 + Math.sin(ang) * rad * H * .44, c = sprites[i], sc = (10 + near * 66) * dpr / sprites.fs;
      const al = fade * sstep(0, .1, k) * sstep(1, .86, k) * sstep(H * .08, H * .17, y) * sstep(H * .96, H * .86, y) * (.3 + .7 * sstep(0, .25, near)); if (al < .02) continue;
      g.globalAlpha = al; g.drawImage(c, x * dpr - c.width * sc / 2, y * dpr - c.height * sc * .62, c.width * sc, c.height * sc);
    }
    g.globalAlpha = 1;
  }
  const sceneAt = () => { const i = list.findIndex(s => T < s.t0 + s.dur); return i < 0 ? list.length - 1 : i; };
  const go = i => { target = clamp(i, 0, list.length - 1); if (calm) { T = list[target].t0; target = null; } };
  function frame(now) {
    raf = 0; if (dead) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    // slow device: fewer decks first, then a smaller sky
    if (!held && target == null && document.visibilityState === 'visible') { frames++; if (dt > .024) slow++; if (frames === 90) { if (slow > 40) { if (glScale > .6) { glScale *= .78; size(); } else if (layers > 2) layers = 2; else if (glScale > .4) { glScale *= .72; size(); } } frames = slow = 0; } }
    if (target != null) { const to = list[target].t0 + (target ? .46 : 0), dir = Math.sign(to - T) || 1; T += dir * dt * Math.max(16, Math.abs(to - T) * 14); if ((to - T) * dir <= 0) { T = to; target = null; } }
    else if (!held) { const end = list[list.length - 1]; T = Math.min(T + dt, end.t0 + end.dur - .01); }
    paint(now / 1000); raf = requestAnimationFrame(frame);
  }
  function paint(clock) {
    const i = sceneAt(), sc = list[i], local = T - sc.t0, C = camera(calm ? sc.t0 + sc.dur * .5 : T, list, topAt), day = C.light > .58;
    if (!noSky) S.draw({ ...C, n: layers, time: calm ? 0 : clock });
    if (i !== cur) { cur = i; parts = null; root.classList.toggle('last', !!sc.end); secs.forEach((s, j) => { s.classList.toggle('on', j === i); s.setAttribute('aria-hidden', j !== i); if (j !== i) s.style.opacity = 0; }); if (!held && target == null && sc.rise) navigator.vibrate?.([10, 60, 18]); if (sc.end) { markSeen(stats.ym); dispatchEvent(new Event('yh:replay')); } }
    if (!calm && !held && target == null && local > prevLocal && local - prevLocal < .2) for (const [at, k] of sc.score) if (at > prevLocal && at <= local) sfx(k, { quiet: true });
    prevLocal = local; root.classList.toggle('day', C.light > .5);
    const sec = secs[i], inn = sstep(0, .35, local), out = sc.end ? 0 : sstep(sc.dur - .75, sc.dur - .1, local);
    // the clock is handed to the type only while something in the scene is still arriving: after that the scene costs nothing
    const tt = calm ? 99 : Math.min(local, settle[i]); if (tt !== sec._t) { sec._t = tt; sec.style.setProperty('--t', tt.toFixed(3)); } sec.style.opacity = calm ? 1 : (inn * (1 - out)).toFixed(3); sec.style.transform = calm ? '' : `translate3d(0,${(out * out * 120 - (1 - inn) * 26).toFixed(1)}px,0) scale(${(1 - .05 * out).toFixed(4)})`;
    for (const el of counts[i]) { const k = calm ? 1 : outCubic((local - el.dataset.at) / el.dataset.dur), v = Math.round(el.dataset.n * k).toLocaleString() + el.dataset.s; if (el.textContent !== v) el.textContent = v; }
    segs.forEach((b, j) => { b.style.transform = `scaleX(${j < i ? 1 : j > i ? 0 : clamp(local / sc.dur).toFixed(4)})`; });
    g.clearRect(0, 0, cv.width, cv.height);
    if (sc.fall != null) { if (calm) drawCalmNumber(sc.fall, day); else drawFall(local, sc.dur, day); }
    if (sc.stream) { if (calm) drawStill(day); else drawStream(local, sc.dur, day); }
  }
  function drawCalmNumber(n, day) { g.fillStyle = day ? '#111112' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 ${Math.min(150, W * .3) * dpr}px Geist,sans-serif`; g.fillText(n.toLocaleString(), W / 2 * dpr, H * .43 * dpr); }
  function drawStill(day) { g.fillStyle = day ? '#111112' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 ${26 * dpr}px "PingFang SC","Noto Sans SC","Noto Sans CJK SC",sans-serif`; stats.list.slice(0, 12).forEach((w, i) => g.fillText(w.w, (W * (.25 + .25 * (i % 3))) * dpr, (H * .3 + (i / 3 | 0) * 52) * dpr)); }

  /* ---------- hands: tap right to move on, left to go back, hold to pause ---------- */
  let down = null, holdT = 0, noSky = false, prevLocal = 0;
  const setHeld = v => { held = v; root.classList.toggle('held', v); };
  root.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; down = { x: e.clientX, t: performance.now() }; clearTimeout(holdT); holdT = setTimeout(() => { if (down) setHeld(true); }, 200); });
  const up = e => { clearTimeout(holdT); if (!down) return; const d = down; down = null; if (held) return setHeld(false); if (e.type !== 'pointerup') return;
    const i = target ?? sceneAt(); if (d.x < W * .3) go(T - list[i].t0 > 1.2 && target == null ? i : i - 1); else if (i < list.length - 1) go(i + 1); };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('contextmenu', e => e.preventDefault());
  const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go((target ?? sceneAt()) + 1); else if (e.key === 'ArrowLeft') go((target ?? sceneAt()) - 1); else if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); setHeld(!held); } };
  root.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; if (b.dataset.do === 'close') close(); else if (b.dataset.do === 'again') { T = 0; cur = -1; target = null; } else share(b); });
  const vis = () => { last = performance.now(); };
  function close() {
    if (dead) return; dead = true; open = null; cancelAnimationFrame(raf); removeEventListener('keydown', key); removeEventListener('resize', size); removeEventListener('hashchange', close); document.removeEventListener('visibilitychange', vis);
    document.documentElement.classList.remove('yr-open'); root.classList.add('bye'); setTimeout(() => { S.lose(); root.remove(); }, calm ? 0 : 420);
  }
  addEventListener('keydown', key); addEventListener('resize', size); setTimeout(() => { if (!dead) addEventListener('hashchange', close); }, 500); document.addEventListener('visibilitychange', vis);

  /* ---------- the share card: an image made here, on the device ---------- */
  async function share(btn) {
    btn.disabled = true;
    try {
      const blob = await card(), file = new File([blob], `yunhai-replay-${stats.ym}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: `Yunhai Replay, ${stats.month}` });
      else { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = file.name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); btn.textContent = 'Saved as an image'; }
    } catch { /* the share sheet was closed: nothing to say */ }
    btn.disabled = false;
  }
  function card() {
    const c = document.createElement('canvas'), w = c.width = 1080, h = c.height = 1920, x = c.getContext('2d');
    // the sky of the last scene, as it is at this moment
    S.draw({ ...camera(total - .5, list, topAt), n: 3, time: 0 }); const k = Math.max(w / glEl.width, h / glEl.height); x.imageSmoothingQuality = 'high'; x.drawImage(glEl, (w - glEl.width * k) / 2, (h - glEl.height * k) / 2, glEl.width * k, glEl.height * k);
    const veil = x.createLinearGradient(0, 0, 0, h); veil.addColorStop(0, '#ffffff00'); veil.addColorStop(.55, '#ffffff59'); veil.addColorStop(1, '#ffffffcc'); x.fillStyle = veil; x.fillRect(0, 0, w, h);
    const ink = '#111112', soft = '#11111299', F = (px, wt = 500) => `${wt} ${px}px Geist,-apple-system,"Helvetica Neue",Arial,sans-serif`;
    x.save(); x.translate(92, 120); x.scale(2.6, 2.6); x.lineWidth = 5.75; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = ink; MARK.forEach(d => x.stroke(new Path2D(d))); x.restore();
    x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.font = F(40); x.fillText('Yunhai Replay', 92, 380); x.font = F(150); x.fillText(stats.month, 86, 530); x.fillStyle = soft; x.font = F(54, 400); x.fillText(String(stats.year), 92, 610);
    const figs = [[stats.words.toLocaleString(), stats.words === 1 ? 'new word' : 'new words'], [String(stats.days), 'days of study'], [String(stats.streak), 'days in a row'], stats.listen != null && [stats.listen + '%', 'listening'], stats.read != null && [stats.read + '%', 'reading'], stats.kept != null && [stats.kept + '%', 'remembered'], stats.minutes >= 60 && [Math.round(stats.minutes / 60) + ' h', 'of study']].filter(Boolean).slice(0, 6);
    figs.forEach(([v, l], i) => { const cx = 92 + (i % 2) * 470, cy = 900 + (i / 2 | 0) * 270; x.fillStyle = ink; x.font = F(124); x.fillText(v, cx - 4, cy); x.fillStyle = soft; x.font = F(40, 400); x.fillText(l, cx, cy + 62); });
    if (stats.hsk) { const [b] = stats.hsk.before, [e, ep] = stats.hsk.after; x.fillStyle = ink; x.font = F(46); x.fillText(b === e ? `HSK ${e}, ${ep}% of its words` : `From HSK ${b} to HSK ${e} in a month`, 92, 1700); }
    x.fillStyle = '#ba163f'; x.beginPath(); x.arc(104, 1790, 12, 0, 7); x.fill(); x.fillStyle = soft; x.font = F(38, 400); x.fillText('Yunhai · learn Mandarin', 134, 1803);
    if (stats.sample) { x.fillStyle = ink; x.font = F(40); x.textAlign = 'right'; x.fillText('Sample', w - 92, 1803); }
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), 'image/png'));
  }
  open = { close, card, seek: t => { T = clamp(t, 0, total - .01); target = null; }, hold: setHeld, paint: () => paint(performance.now() / 1000), list, total, stats: () => ({ layers, glScale, T }), sky: v => { noSky = !v; } };
  size(); last = performance.now(); root.focus({ preventScroll: true }); paint(0);
  if (calm) { let at = performance.now(); const tick = () => { if (dead) return; const now = performance.now(); if (!held) T = Math.min(T + (now - at) / 1000, total - .01); at = now; paint(0); setTimeout(tick, 250); }; tick(); }
  else raf = requestAnimationFrame(frame);
  return open;
}
export const replayOpen = () => open;
