// A place of Base Camp: one picture from the world of the film (art/place/NAME.webp) and how far away everything in it is (NAME.z.webp).
// From the two a place with depth is made: it leans with the finger, mist drifts behind the near things and in front of the far ones,
// rain falls, and now and then a light runs along the red thread. Without WebGL the picture itself is shown.
const V = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}', F = `precision highp float;varying vec2 v;uniform sampler2D c,z;uniform vec2 r,look;uniform float t,ar,zoom,mist,my,rain,night;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
void main(){vec2 k=r.x/r.y<ar?vec2(r.x/r.y/ar,1.):vec2(1.,ar/(r.x/r.y));vec2 u=(v-.5)*k*.93+.5;u.y=1.-u.y;vec2 p=u;float d=.5;
for(int i=0;i<10;i++){d=texture2D(z,p).r;p=u+look*(d-.35)*.045-(u-vec2(.5,.45))*zoom*(.25+d*.75);}
vec3 q=texture2D(c,p).rgb;d=texture2D(z,p).r;
float w=fb(vec2(u.x*2.2-t*.035/(.45+d),u.y*5.+t*.01)),b=exp(-pow((u.y-my)*4.2,2.));float m=smoothstep(.32,.85,w)*b*mist*smoothstep(1.,.25,d);
vec3 fc=mix(vec3(.86,.85,.82),vec3(.42,.43,.46),night);q=mix(q,fc,m);
float red=clamp((q.r-max(q.g,q.b)-.12)*4.,0.,1.),g=pow(.5+.5*sin(u.x*5.+u.y*3.-t*1.1),14.);q+=vec3(.95,.22,.3)*red*g*.6;
if(rain>0.){for(int i=0;i<3;i++){float s=1.+float(i)*.8;vec2 e=vec2(v.x*r.x/r.y*46.*s+v.y*3.,v.y*2.1*s+t*(2.6-float(i)*.4));float o=h(vec2(floor(e.x),float(i)));e.y+=o*9.;float l=step(.93,h(vec2(floor(e.x),floor(e.y))))*smoothstep(0.,.5,fract(e.y))*smoothstep(1.,.96,fract(e.y))*smoothstep(.5,.2,abs(fract(e.x)-.5));q+=l*.13*rain/s;}}
q+=(h(v*r+fract(t)*91.)-.5)*.035;gl_FragColor=vec4(q,1.);}`;
// mist: how much; at: at which height of the picture; night: dark mist; rain
export const PICS = {};
const src = (n, k = '') => `art/place/${n}${k}.webp`, img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
// cv fills its box. Gives { wake, rest, off }: at rest the picture stands still and costs nothing.
export async function place(cv, name, { on = () => {}, touch = cv.parentNode } = {}) {
  const P = PICS[name], calm = matchMedia('(prefers-reduced-motion:reduce)').matches, [A, Z] = await Promise.all([img(src(name)), img(src(name, '.z')).catch(() => null)]), box = cv.parentNode; if (!box?.isConnected) return null;
  const q = Math.min(devicePixelRatio || 1, 2) * .8, size = () => { cv.width = Math.max(1, box.clientWidth * q); cv.height = Math.max(1, box.clientHeight * q); }; size();
  const flat = () => { const n = new Image(); n.src = A.src; n.alt = ''; n.className = 'flat'; cv.replaceWith(n); on(); return { wake() {}, rest() {}, off() {} }; }, gl = Z && cv.getContext('webgl', { preserveDrawingBuffer: true, alpha: false, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: true }); if (!gl) return flat();
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, V)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, F)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return flat();
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), tex = (i, m) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m); };
  tex(0, A); tex(1, Z); gl.uniform1i(U('c'), 0); gl.uniform1i(U('z'), 1); gl.uniform1f(U('ar'), A.width / A.height); gl.uniform1f(U('mist'), P.mist || 0); gl.uniform1f(U('my'), P.at ?? .5); gl.uniform1f(U('rain'), P.rain || 0); gl.uniform1f(U('night'), P.night ?? 1);
  const ur = U('r'), ut = U('t'), ul = U('look'), uz = U('zoom'), look = [0, 0], want = [0, 0]; let t = 0, last = 0, run = 0, dead = false;
  const paint = () => { gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(ur, cv.width, cv.height); gl.uniform1f(ut, t); gl.uniform2f(ul, look[0] + Math.sin(t * .31) * .35, look[1] + Math.sin(t * .23) * .2); gl.uniform1f(uz, .075 * (1 - Math.exp(-t * .22))); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const go = now => { if (dead || !run) return; if (!cv.isConnected) return off(); t += Math.min(.05, (now - last) / 1000); last = now; for (const i of [0, 1]) look[i] += (want[i] - look[i]) * .07; paint(); requestAnimationFrame(go); };
  const wake = () => { if (dead || run) return; if (calm) { t = 20; paint(); return; } run = 1; last = performance.now(); requestAnimationFrame(go); }, rest = () => { run = 0; }, off = () => { if (dead) return; dead = true; run = 0; touch.removeEventListener('pointermove', lean); removeEventListener('resize', fit); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  const lean = e => { const b = box.getBoundingClientRect(); want[0] = (e.clientX - b.left) / b.width * 2 - 1; want[1] = (e.clientY - b.top) / b.height * 2 - 1; }, fit = () => { size(); if (!run) paint(); };
  touch.addEventListener('pointermove', lean, { passive: true }); addEventListener('resize', fit); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead) { dead = true; flat(); } }); wake(); on(); return { wake, rest, off };
}
// a window onto a place, wide: the part of the picture where the subject stands
export const strip = name => `<img class="flat strip" src="${src(name)}" alt="" decoding="async" loading="lazy">`;
