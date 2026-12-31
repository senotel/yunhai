// A sky one can touch: real-time clouds, lit from the upper left, drawn on the phone's own graphics chip. The introduction happens inside
// it (js/begin.js). cover: 1 = inside the cloud, 0 = clear. wipe(x, y, r): a finger parts the cloud. mark(k): the clouds draw together and
// become the logo, k 0..1; clear(): the cloud goes and leaves the mark. Without WebGL there is a still sky and everything works the same.
import { MARK, markSvg, drawMark, markDone } from './replay-mark.js';

const N = 256;
// a tile of cloud texture: rounded cells at three sizes, twice (two channels). Made once, about 60 ms, off the first frame
export function tile() {
  const out = new Uint8Array(N * N * 4), cells = (n, seed) => { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; return Array.from({ length: n * n }, () => [r(), r()]); };
  const layer = (n, seed) => {
    const c = cells(n, seed), f = new Float32Array(N * N), k = n / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x * k, v = y * k, i = u | 0, j = v | 0; let m = 9;
      for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const p = c[((j + b + n) % n) * n + (i + a + n) % n], dx = i + a + p[0] - u, dy = j + b + p[1] - v, d = dx * dx + dy * dy; if (d < m) m = d; }
      f[y * N + x] = 1 - Math.min(1, Math.sqrt(m));
    } return f;
  };
  const a = layer(4, 11), b = layer(9, 23), c = layer(19, 5), d = layer(6, 71), e = layer(14, 97), g = layer(30, 41);
  for (let i = 0; i < N * N; i++) { out[i * 4] = 255 * (a[i] * .55 + b[i] * .3 + c[i] * .15); out[i * 4 + 1] = 255 * (d[i] * .5 + e[i] * .32 + g[i] * .18); out[i * 4 + 3] = 255; }
  return out;
}
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;uniform vec2 R;uniform float T,C,K,D,F,G;uniform vec2 P;uniform sampler2D A,W,L;
float den(vec2 p){float a=texture2D(A,p*.5+vec2(T*.005,0.)).r,b=texture2D(A,p*1.25+vec2(T*.009,a*.07)).g,c=texture2D(A,p*3.1+vec2(T*.013,b*.05)).r;return a*.6+b*.28+c*.12;}
float logo(vec2 q,float r){if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;float s=texture2D(L,q).r*2.;s+=texture2D(L,q+vec2(r,0.)).r+texture2D(L,q-vec2(r,0.)).r+texture2D(L,q+vec2(0.,r)).r+texture2D(L,q-vec2(0.,r)).r;r*=.7;s+=texture2D(L,q+vec2(r,r)).r+texture2D(L,q-vec2(r,r)).r+texture2D(L,q+vec2(r,-r)).r+texture2D(L,q+vec2(-r,r)).r;return s*.1;}
void main(){
 vec2 uv=gl_FragCoord.xy/R;uv.y=1.-uv.y;vec2 p=vec2((uv.x-.5)*R.x/R.y,uv.y)+P*.02;vec2 c=vec2(0.,.4);p=c+(p-c)*(1.+K*.9);
 vec3 sky=mix(mix(vec3(.60,.735,.86),vec3(.945,.935,.915),smoothstep(0.,1.05,uv.y)),mix(vec3(.13,.29,.46),vec3(.60,.72,.81),smoothstep(0.,1.1,uv.y)),D);
 float w=texture2D(W,uv).r;float cov=clamp(C+(uv.y-.5)*.34*(1.-C)*(1.-K)-w*1.5,-.6,1.);float th=mix(.86,.2,smoothstep(-.1,1.,cov));
 float d=den(p),m=smoothstep(th,th+.13,d)*smoothstep(-.45,.05,cov);vec2 l=vec2(-.5,-.86);float s=0.;for(int i=1;i<5;i++)s+=max(0.,den(p+l*float(i)*.028)-max(th,.36));
 float rim=d-den(p+l*.05),lit=clamp(.66+rim*2.4-s*.55+(.45-uv.y)*.25,0.,1.);
 vec3 cl=mix(mix(vec3(.63,.71,.80),vec3(.80,.86,.915),smoothstep(.3,1.,C)),vec3(1.,.995,.98),smoothstep(.05,.8,lit));cl+=.10*pow(1.-m,2.);cl=mix(cl,cl*vec3(.90,.95,1.02),D*.6);
 vec3 o=mix(sky,cl,m);
 if(F>.001){float sz=.30*R.y/R.x;vec2 q=vec2((uv.x-.5)/min(.66,sz*1.9)+.5,(uv.y-.4)*R.y/R.x/min(.66,sz*1.9)+.5);float fl=1.-F;float n=(texture2D(A,uv*vec2(1.6*R.x/R.y,1.6)+vec2(T*.012,0.)).g-.5)*fl;vec2 qn=q+n*.16;
  float r=.012+fl*.035;float g=logo(qn,r);float a=smoothstep(.36-fl*.14,.56,g+n*.35);float up=logo(qn+vec2(-.035,-.05),r+.02);vec3 lc=mix(vec3(1.),vec3(.74,.82,.90),smoothstep(.15,1.,up)*.72);float sh=logo(qn+vec2(-.03,-.055),.05+fl*.03);o=mix(o,o*.80,G*sh*.55*(1.-a)*smoothstep(0.,.3,F));o=mix(o,lc,G*a*smoothstep(0.,.16,F));}
 o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(o,1.);}`;

export function sky(host) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); host.prepend(cv); const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const to = { cover: 1, deep: 0, gather: 0 }, at = { cover: 1, deep: 0, gather: 0 }; let form = 0, keep = 1, gone = false, over = false, raf = 0, last = 0, T = 40, par = [0, 0], want = [0, 0];
  const wipe = document.createElement('canvas'), wx = wipe.getContext('2d'); wipe.width = 64; wipe.height = 128; let wet = false, heal = false;
  const lg = document.createElement('canvas'), lx = lg.getContext('2d'); lg.width = lg.height = 256; const tmp = document.createElement('div'); tmp.className = 'sk-tmp'; tmp.innerHTML = markSvg(0); host.append(tmp); let drawn = -1;
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  const api = {
    ok: false, get form() { return form; },
    set(o) { Object.assign(to, o); if (calm) { Object.assign(at, to); once(); } return api; },
    wipe(x, y, r) { const b = cv.getBoundingClientRect(), X = (x - b.left) / b.width * 64, Y = (y - b.top) / b.height * 128, q = r / b.width * 64; wx.save(); wx.translate(X, Y); wx.scale(1, 128 * b.width / (64 * b.height)); const g = wx.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, 'rgb(255 0 0/.75)'); g.addColorStop(1, 'rgb(255 0 0/0)'); wx.fillStyle = g; wx.beginPath(); wx.arc(0, 0, q, 0, 7); wx.fill(); wx.restore(); wet = true; heal = false; if (calm) once(); },
    heal() { heal = true; if (calm) { wx.fillStyle = '#000'; wx.fillRect(0, 0, 64, 128); heal = false; wet = true; once(); } },
    mark(k) { form = Math.max(0, Math.min(1, k)); if (calm) once(); },
    clear() { gone = true; if (calm) { keep = 0; once(); } },   // the cloud logo dissolves: the drawn mark on top of it is what stays
    tilt(x, y) { want = [x, y]; },
    off() { over = true; cancelAnimationFrame(raf); removeEventListener('resize', size); document.removeEventListener('visibilitychange', wake); gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
  wx.fillStyle = '#000'; wx.fillRect(0, 0, 64, 128); lx.fillStyle = '#000'; lx.fillRect(0, 0, 256, 256);
  let U = {}, fit = 1, slow = 0, seen = 0, once = () => {}; const size = () => { const q = Math.max(.75, Math.min(1, (devicePixelRatio || 1) * .5)) * (innerWidth > 900 ? .7 : 1) * fit; cv.width = Math.max(2, cv.clientWidth * q | 0); cv.height = Math.max(2, cv.clientHeight * q | 0); gl?.viewport(0, 0, cv.width, cv.height); once(); };
  const wake = () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden && !over && !calm && api.ok) raf = requestAnimationFrame(loop); };
  const tex = (n, w, h, px, wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); if (px instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, px); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); };
  const put = (n, c) => { gl.activeTexture(gl.TEXTURE0 + n); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  const paint = () => {
    if (heal) { wx.fillStyle = 'rgb(0 0 0/.045)'; wx.fillRect(0, 0, 64, 128); wet = true; }
    if (wet) { put(1, wipe); wet = false; }
    if (form > 0 && form !== drawn) { drawn = form; const sv = tmp.firstChild; drawMark(sv, .7 + form * (markDone - .7)); lx.setTransform(1, 0, 0, 1, 0, 0); lx.fillStyle = '#000'; lx.fillRect(0, 0, 256, 256); lx.setTransform(3, 0, 0, 3, 32, 32); lx.strokeStyle = '#fff'; lx.lineCap = lx.lineJoin = 'round'; [...sv.children].forEach(s => { lx.lineWidth = +s.getAttribute('stroke-width'); lx.stroke(new Path2D(s.getAttribute('d'))); }); put(2, lg); }
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.T, T); gl.uniform1f(U.C, at.cover); gl.uniform1f(U.K, at.gather); gl.uniform1f(U.D, at.deep); gl.uniform1f(U.F, form); gl.uniform1f(U.G, keep); gl.uniform2f(U.P, par[0], par[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = t => { if (over) return; raf = requestAnimationFrame(loop); const dt = Math.min(.05, last ? (t - last) / 1000 : .016);
    if (last && fit > .4) { slow += t - last; if (++seen === 40) { if (slow / 40 > 23) { fit *= .72; size(); } slow = seen = 0; } }   // a phone that cannot keep up gets a softer sky, never a slow one
     last = t; T += dt; if (gone) keep = Math.max(0, keep - dt * 2.6); const e = 1 - Math.exp(-dt * 1.7); for (const k in to) at[k] += (to[k] - at[k]) * e; par = par.map((v, i) => v + (want[i] - v) * e); paint(); };
  try {
    if (!gl) throw 0; const mk = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; }, pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error('link'); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); for (const n of 'RTCKDFGPAWL') U[n] = gl.getUniformLocation(pr, n);
    tex(0, N, N, tile(), true); tex(1, 0, 0, wipe); tex(2, 0, 0, lg); gl.uniform1i(U.A, 0); gl.uniform1i(U.W, 1); gl.uniform1i(U.L, 2); api.ok = true; once = () => { if (!over) paint(); };
    cv.addEventListener('webglcontextlost', () => { over || host.classList.add('nosky'); });
  } catch (e) { if (e) console.warn('sky', e.message); host.classList.add('nosky'); }
  addEventListener('resize', size); document.addEventListener('visibilitychange', wake); size(); wake(); return api;
}
