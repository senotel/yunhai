// The arithmetic of listening: what the model is fed, how high the voice is, and how well a line fits what was said.
// Plain numbers in and out; runs in the worker and in the tests alike.

/* ---------- log-mel energies, 80 bands every 10 ms, the way the model was trained (Kaldi's recipe) ---------- */
const N = 512, HALF = N / 2, cos = new Float64Array(HALF), sin = new Float64Array(HALF), rev = new Uint16Array(N);
for (let i = 0; i < HALF; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < 9; b++) r |= (i >> b & 1) << (8 - b); rev[i] = r; }
function fft(re, im) {
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const h = len >> 1, st = N / len;
    for (let i = 0; i < N; i += len) for (let k = 0; k < h; k++) {
      const c = cos[k * st], s = sin[k * st], a = i + k, b = a + h, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
}
const mel = f => 1127 * Math.log(1 + f / 700), WIN = Float64Array.from({ length: 400 }, (_, i) => (.5 - .5 * Math.cos(2 * Math.PI * i / 399)) ** .85);
const BANDS = Array.from({ length: 80 }, (_, i) => {
  const lo = mel(20), d = (mel(7600) - lo) / 81, l = lo + i * d, c = l + d, r = c + d, out = [];
  for (let k = 0; k < 256; k++) { const m = mel(k * 31.25), w = Math.min((m - l) / d, (r - m) / d); if (w > 0) out.push([k, w]); }
  return out;
});
export const FLOOR = Math.log(1.1920929e-7);
export const frames = n => Math.floor((n + 80) / 160);
export function fbank(x, first = 0, end = frames(x.length)) {
  const L = x.length, T = end - first, out = new Float32Array(T * 80), re = new Float64Array(N), im = new Float64Array(N), P = new Float64Array(257);
  for (let t = 0; t < T; t++) {
    re.fill(0); im.fill(0); let mean = 0;
    for (let i = 0; i < 400; i++) { let k = (first + t) * 160 - 120 + i; if (k < 0) k = -k - 1; if (k >= L) k = Math.max(0, 2 * L - 1 - k); re[i] = x[k] || 0; mean += re[i]; }
    mean /= 400; let prev = re[0] - mean;
    for (let i = 0; i < 400; i++) { const v = re[i] - mean; re[i] = (v - .97 * prev) * WIN[i]; prev = v; }
    fft(re, im); for (let k = 0; k <= 256; k++) P[k] = re[k] * re[k] + im[k] * im[k];
    for (let b = 0; b < 80; b++) { let s = 0; for (const [k, w] of BANDS[b]) s += P[k] * w; out[t * 80 + b] = Math.log(Math.max(s, 1.1920929e-7)); }
  }
  return out;
}

/* ---------- pitch, every 10 ms, in semitones above 55 Hz; 0 where there is no clear voice ---------- */
export function pitch(x16) {
  // half the rate is plenty for a voice; a gentle low-pass first
  const n = x16.length >> 1, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = .25 * (x16[2 * i - 1] || 0) + .5 * x16[2 * i] + .25 * (x16[2 * i + 1] || 0);
  const RATE = 8000, HOP = 80, WINL = 280, LO = 13, HI = 125, T = Math.floor((x16.length + 80) / 160), cand = [], power = new Float32Array(T); let top = 0;
  for (let t = 0; t < T; t++) {
    const mid = t * HOP, a = mid - (WINL + HI >> 1), d = new Float64Array(HI + 1); let e = 0, run = 0; const c = [];
    const at = i => x[a + i] || 0;
    for (let i = 0; i < WINL; i++) e += at(i) ** 2;
    power[t] = e; top = Math.max(top, e);
    if (e > 1e-5) {
      for (let lag = 1; lag <= HI; lag++) { let s = 0; for (let i = 0; i < WINL; i++) { const v = at(i) - at(i + lag); s += v * v; } run += s; d[lag] = run ? s * lag / run : 1; }
      for (let lag = LO; lag < HI; lag++) if (d[lag] < .55 && d[lag] <= d[lag - 1] && d[lag] < d[lag + 1]) {
        const u = d[lag - 1], v = d[lag], w = d[lag + 1], off = (u - w) / (2 * (u - 2 * v + w) || 1); c.push([12 * Math.log2(RATE / (lag + off) / 55), v + lag * .0006]);
      }
    }
    c.sort((p, q) => p[1] - q[1]); cand.push(c.slice(0, 5));
  }
  // the smoothest path through the candidates; being silent costs a little so that weak voice is still followed
  const NONE = .38; let cost = [0], back = [[-1]], prev = [[0, NONE]];
  const steps = [[[0, NONE]]];
  for (let t = 0; t < T; t++) {
    const quiet = power[t] < top * 1e-4, cur = quiet ? [[0, 0]] : [[0, NONE], ...cand[t]], nc = [], nb = [];
    for (const [f, v] of cur) { let b = 1e9, bi = 0; prev.forEach(([g], i) => { const j = f && g ? Math.min(1.2, Math.abs(f - g) * .16) : f || g ? .22 : 0, q = cost[i] + j; if (q < b) { b = q; bi = i; } }); nc.push(b + v); nb.push(bi); }
    cost = nc; back.push(nb); steps.push(cur); prev = cur;
  }
  const f0 = new Float32Array(T); let i = cost.indexOf(Math.min(...cost));
  for (let t = T; t > 0; t--) { f0[t - 1] = steps[t][i][0]; i = back[t][i]; }
  return { f0, power };
}

/* ---------- fitting a known line to what the model heard ---------- */
const NEG = -1e9, add = (a, b) => a < b ? (b - a < 40 ? b + Math.log1p(Math.exp(a - b)) : b) : (a - b < 40 ? a + Math.log1p(Math.exp(b - a)) : a);
// logp: T rows of V log-likelihoods, 0 is "nothing new". slots: for each sound of the line, the list of outputs that count as it.
// For every slot, with the rest of the line held as wanted: how likely each output is there (`alt`), and that nothing was there (`gone`).
export function fit(logp, T, V, slots, tries) {
  const S = slots.length, em = slots.map(ids => { const e = new Float64Array(T); for (let t = 0; t < T; t++) { let s = NEG; for (const k of ids) s = add(s, logp[t * V + k]); e[t] = s; } return e; });
  const bl = t => logp[t * V], A = [], B = [], a = (i, t) => i < 0 ? NEG : A[i][t];
  // A[i][t]: slot i sounding at t; B[i][t]: blank after i slots at t. Forward, then the same backward.
  for (let i = 0; i <= S; i++) {
    B.push(new Float64Array(T)); const prev = i ? A[i - 1] : null;
    for (let t = 0; t < T; t++) B[i][t] = bl(t) + (t ? add(B[i][t - 1], prev ? prev[t - 1] : NEG) : i ? NEG : 0);
    if (i < S) { A.push(new Float64Array(T)); for (let t = 0; t < T; t++) A[i][t] = em[i][t] + (t ? add(A[i][t - 1], add(B[i][t - 1], prev && !same(slots[i - 1], slots[i]) ? prev[t - 1] : NEG)) : i ? NEG : 0); }
  }
  const AR = [], BR = []; for (let i = 0; i <= S; i++) { AR.push(null); BR.push(null); }
  for (let i = S; i >= 0; i--) {       // BR[i]: from blank with i slots done, at t, to the end; AR[i]: slot i sounding from t on
    BR[i] = new Float64Array(T); if (i < S) AR[i] = new Float64Array(T);
    for (let t = T - 1; t >= 0; t--) {
      BR[i][t] = bl(t) + (t === T - 1 ? (i === S ? 0 : NEG) : add(BR[i][t + 1], i < S ? AR[i][t + 1] : NEG));
      if (i < S) AR[i][t] = em[i][t] + (t === T - 1 ? (i === S - 1 ? 0 : NEG) : add(AR[i][t + 1], add(BR[i + 1][t + 1], i + 1 < S && !same(slots[i], slots[i + 1]) ? AR[i + 1][t + 1] : NEG)));
    }
  }
  const total = add(A[S - 1][T - 1], B[S][T - 1]), sum = f => { let s = NEG; for (let t = 0; t < T; t++) s = add(s, f(t)); return s; };
  const res = slots.map((_, i) => {
    const alt = {};
    const enter = t => t ? add(B[i][t - 1], i ? A[i - 1][t - 1] : NEG) : i ? NEG : 0, exit = t => t === T - 1 ? (i === S - 1 ? 0 : NEG) : add(BR[i + 1][t + 1], i + 1 < S ? AR[i + 1][t + 1] : NEG);
    const In = Float64Array.from({ length: T }, (_, t) => enter(t)), Out = Float64Array.from({ length: T }, (_, t) => exit(t));
    for (const k of tries[i]) { let c = NEG, s = NEG; for (let t = 0; t < T; t++) { c = logp[t * V + k] + add(c, In[t]); s = add(s, c + Out[t]); } alt[k] = s; }
    // nothing there: straight from the slots before to the slots after, through at least one blank
    const gone = sum(t => (t ? add(B[i][t - 1], i ? A[i - 1][t - 1] : NEG) : i ? NEG : 0) + bl(t) + (t === T - 1 ? (i === S - 1 ? 0 : NEG) : add(BR[i + 1][t + 1] , i + 1 < S ? AR[i + 1][t + 1] : NEG)));
    let from = 0, to = 0, m = 0; for (let t = 0; t < T; t++) { const p = Math.exp(Math.min(0, A[i][t] + AR[i][t] - em[i][t] - total)); from += p * t; m += p; to = Math.max(to, p); }
    return { alt, gone, at: m ? from / m : 0, sure: to };
  });
  return { total, slots: res };
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// the likeliest thing said, with no line to go by
export function free(logp, T, V) {
  const out = []; let last = -1, score = 0;
  for (let t = 0; t < T; t++) { let b = 0; for (let k = 1; k < V; k++) if (logp[t * V + k] > logp[t * V + b]) b = k; score += logp[t * V + b]; if (b !== last && b) out.push({ k: b, t, p: logp[t * V + b] }); last = b; }
  return { out, score };
}

/* ---------- the pitch of each syllable ---------- */
// spans: for each syllable, when the model noticed its first sound and its vowel (in 40 ms steps; it notices things about 0.1 s late).
// Gives 17 numbers for each: ten points of its pitch against the whole line's middle, its own slope and bend, where the syllables
// beside it end and begin, how much of it is voiced and how long it is. Null where there is too little voice to say anything.
export function contour(f0, spans, LATE = 7) {
  const all = [...f0].filter(Boolean).sort((a, b) => a - b), mid = all.length ? all[all.length >> 1] : 0;
  const from = spans.map(([a]) => Math.max(0, Math.round(a * 4) - LATE)), cut = from.map((a, i) => [a, i + 1 < from.length ? Math.max(a + 6, from[i + 1]) : Math.min(f0.length, a + 60)]);
  const voiced = cut.map(([a, b]) => { // the longest stretch of voice, holes of up to 30 ms allowed
    let best = [], cur = [], hole = 0;
    for (let t = a; t < b; t++) { if (f0[t]) { if (hole > 3) { if (cur.length > best.length) best = cur; cur = []; } cur.push([t, f0[t]]); hole = 0; } else hole++; }
    return cur.length > best.length ? cur : best;
  });
  return voiced.map((v, i) => {
    if (v.length < 7) return null;
    const t0 = v[0][0], t1 = v[v.length - 1][0], pts = []; let k = 0;
    for (let j = 0; j < 10; j++) { const t = t0 + (t1 - t0) * j / 9; while (k + 1 < v.length - 1 && v[k + 1][0] < t) k++; const [a, x] = v[k], [b, y] = v[k + 1]; pts.push(x + (y - x) * Math.max(0, Math.min(1, (t - a) / (b - a || 1)))); }
    const near = pts.map(p => Math.max(-14, Math.min(14, p - mid))), m = near.reduce((s, p) => s + p, 0) / 10;
    const p = voiced[i - 1], n = voiced[i + 1], clip = d => Math.max(-14, Math.min(14, d));
    return [...near, near[9] - near[0], (near[4] + near[5]) / 2 - (near[0] + near[9]) / 2, p?.length ? clip(p[p.length - 1][1] - mid - m) : 0, n?.length ? clip(n[0][1] - mid - m) : 0, i ? 0 : 1, i + 1 < voiced.length ? 0 : 1, Math.min(4, (t1 - t0) / 12)].map(q => +q.toFixed(2));
  });
}
