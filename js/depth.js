// A photograph with depth. Each has a small map of how near everything in it is (art/deepN.json, made with Depth Anything V2 Small, Apache 2.0).
// The near moves a little more than the far as the picture drifts, as a finger passes, or as the phone tilts, so you look into it, not at it.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// photographs that open a New words stop, tall and sharp (art/open), and the section whose maps hold them; and the sections that have maps
export const OPEN = { 19533659: 1, 1557182: 1, 5194874: 1, 5368942: 1 }, SETS = new Set(['1']);
// the face each story lesson shows on the road, known before its chapter is loaded
export const FACE = { 't1u1.l1': 19533659, 't1u1.l2': 1557182, 't1u1.l3': 5194874, 't1u1.l4': 5368942 };
const MAP = {}, uri = b => 'data:image/webp;base64,' + b; let asked = null;
export const maps = n => asked ||= fetch(`art/deep${n}.json`).then(r => r.ok ? r.json() : {}).then(o => Object.assign(MAP, o), () => { asked = null; });
export const has = id => !!MAP[id];
// where the learner is looking from: -1 to 1 each way, followed softly
const aim = { x: 0, y: 0 }, at = { x: 0, y: 0 }; let level = null, wired = false;
function wire() {
  if (wired) return; wired = true;
  addEventListener('pointermove', e => { aim.x = e.clientX / innerWidth * 2 - 1; aim.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { aim.x = aim.y = 0; }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; level ||= { g: e.gamma, b: e.beta }; level.g += (e.gamma - level.g) * .02; level.b += (e.beta - level.b) * .02; const c = v => Math.max(-1, Math.min(1, v)); aim.x = c((e.gamma - level.g) / 14); aim.y = c((e.beta - level.b) / 14); }, { passive: true });
}
const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 u;uniform sampler2D i,d;uniform vec2 s,o,m;uniform float z;
void main(){vec2 q=(u-.5)*s/z+o;vec2 v=q;for(int k=0;k<10;k++)v=mix(v,q-m*(texture2D(d,v).r-.45),.6);gl_FragColor=vec4(texture2D(i,v).rgb,1.);}`;
const picture = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
// host: the frame the picture fills. src: the picture. id: its map. focus: which part stays when it is cut to fit. Gives back off(), or null.
export async function live(host, src, id, { focus = [.5, .3], push = .03, zoom = 1.09 } = {}) {
  if (calm() || !MAP[id]) return null;
  let I, D; try { [I, D] = await Promise.all([picture(src), picture(uri(MAP[id]))]); } catch { return null; }
  if (!host.isConnected) return null;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null; gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  [I, D].forEach((im, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); });
  const U = n => gl.getUniformLocation(P, n); gl.uniform1i(U('i'), 0); gl.uniform1i(U('d'), 1); const uS = U('s'), uO = U('o'), uM = U('m'), uZ = U('z');
  cv.className = 'deep'; cv.setAttribute('aria-hidden', 'true'); host.append(cv); wire(); let on = true, last = 0, W = 0, H = 0, w = 0, h = 0, lw = 0, lh = 0; const ro = new ResizeObserver(() => { w = host.clientWidth; h = host.clientHeight; }); ro.observe(host);
  const paint = now => {
    if (!on) return; if (!host.isConnected) return off(); requestAnimationFrame(paint); if (document.hidden || now - last < 24) return; last = now;
    if (!w || !h) return; const k = Math.min(2, devicePixelRatio || 1);
    if (w !== W || h !== H) { W = w; H = h; cv.width = Math.round(w * k); cv.height = Math.round(h * k); gl.viewport(0, 0, cv.width, cv.height); const f = I.width / I.height, r = w / h, sx = r > f ? 1 : r / f, sy = r > f ? f / r : 1; gl.uniform2f(uS, sx, sy); gl.uniform2f(uO, sx / 2 + (1 - sx) * focus[0], sy / 2 + (1 - sy) * focus[1]); }
    at.x += (aim.x - at.x) * .09; at.y += (aim.y - at.y) * .09; if (cv.classList.contains('in') && w === lw && h === lh && Math.abs(aim.x - at.x) + Math.abs(aim.y - at.y) < .002) return; lw = w; lh = h;
    gl.uniform2f(uM, push * at.x * 1.5, push * .9 * at.y); gl.uniform1f(uZ, zoom + .02);
    gl.drawArrays(gl.TRIANGLES, 0, 3); if (!cv.classList.contains('in')) cv.classList.add('in');
  };
  const off = () => { if (!on) return; on = false; ro.disconnect(); cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  requestAnimationFrame(paint); return off;
}
