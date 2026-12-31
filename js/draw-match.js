// Which character was drawn? The strokes are compared with every character of data/hand.bin (made by tools/hand.mjs), on the phone, with no connection.
// Any stroke order counts, strokes may run together or one may be missing, and the drawing may sit anywhere at any size.
const K = 6;   // points kept of each stroke
const far = (x, y) => Math.sqrt(x * x + y * y);
let T = null, busy = null;
export const loadHand = () => T ? Promise.resolve(T) : busy ||= fetch('data/hand.bin').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(open).catch(e => { busy = null; throw e; });
export function open(buf) {
  const b = new Uint8Array(buf), n = new DataView(buf).getUint32(0, true), ch = [], at = new Uint32Array(n + 1), cnt = b.subarray(4 + 2 * n, 4 + 3 * n), pts = b.subarray(4 + 3 * n); let p = 0;
  for (let i = 0; i < n; i++) { ch.push(String.fromCharCode(b[4 + 2 * i] | b[5 + 2 * i] << 8)); at[i] = p; p += cnt[i]; } at[n] = p;
  // kept as numbers from 0 to 1, with the way each stroke runs
  const f = new Float32Array(p * K * 2); for (let i = 0; i < f.length; i++) f[i] = pts[i] / 255; const ink = new Float32Array(n * 32); for (let i = 0; i < n; i++) wash(f, at[i], cnt[i], ink, i * 32); return T = { n, ch, at, cnt, f, len: lens(f, p), ink };
}
// where the ink lies, on a grid of four by four, flat strokes apart from steep ones: a first look that costs next to nothing
function wash(f, s0, c, out, at) {
  let w = 0; for (let s = s0; s < s0 + c; s++) for (let k = 1; k < K; k++) { const p = (s * K + k) * 2, dx = f[p] - f[p - 2], dy = f[p + 1] - f[p - 1], l = far(dx, dy); if (!l) continue; const x = Math.max(0, Math.min(2.999, (f[p] + f[p - 2]) * 2 - .5)), y = Math.max(0, Math.min(2.999, (f[p + 1] + f[p - 1]) * 2 - .5)), X = x | 0, Y = y | 0, u = x - X, v = y - Y, flat = dx * dx / (l * l); w += l;
    for (const [q, g] of [[Y * 4 + X, (1 - u) * (1 - v)], [Y * 4 + X + 1, u * (1 - v)], [Y * 4 + X + 4, (1 - u) * v], [Y * 4 + X + 5, u * v]]) { out[at + q] += l * g * flat; out[at + 16 + q] += l * g * (1 - flat); } }
  for (let i = 0; i < 32; i++) out[at + i] /= w || 1;
}
function lens(f, m) { const o = new Float32Array(m); for (let s = 0; s < m; s++) { let l = 0; for (let k = 1; k < K; k++) { const a = (s * K + k) * 2; l += far(f[a] - f[a - 2], f[a + 1] - f[a - 1]); } o[s] = l; } return o; }
// a stroke as K points, the same way apart
export function even(s, k = K) {
  const d = [0]; for (let i = 1; i < s.length; i++) d.push(d[i - 1] + far(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1])); const L = d[d.length - 1], out = []; let j = 1;
  for (let i = 0; i < k; i++) { const t = L * i / (k - 1); while (j < d.length - 1 && d[j] < t) j++; const a = s[j - 1] || s[0], b = s[j] || s[0], w = d[j] > d[j - 1] ? (t - d[j - 1]) / (d[j] - d[j - 1]) : 0; out.push([a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]); } return out;
}
// moved and scaled into one square. A flat or a narrow character (一, 丨) keeps its shape
export function fit(strokes) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0, h = y1 - y0, m = Math.max(w, h) || 1, soft = v => v / m < .3 ? m : m * (.35 + .65 * v / m), W = soft(w), H = soft(h);
  return strokes.map(s => s.map(([x, y]) => [.5 + (x - (x0 + x1) / 2) / W, .5 + (y - (y0 + y1) / 2) / H]));
}
export const pack = strokes => { const f = new Float32Array(strokes.length * K * 2); fit(strokes.map(s => even(s, 24))).forEach((s, i) => even(s).forEach(([x, y], k) => { f[(i * K + k) * 2] = x; f[(i * K + k) * 2 + 1] = y; })); return f; };
// how far one stroke is from another; drawn backwards costs a little
function gap(a, i, b, j, la, lb) {
  let d = 0, r = 0; const p = i * K * 2, q = j * K * 2; for (let k = 0; k < K; k++) { const x = a[p + 2 * k], y = a[p + 2 * k + 1], u = 2 * k, v = 2 * (K - 1 - k); d += far(x - b[q + u], y - b[q + u + 1]); r += far(x - b[q + v], y - b[q + v + 1]); }
  const e = 2 * (K - 1), ax = a[p + e] - a[p], ay = a[p + e + 1] - a[p + 1], bx = b[q + e] - b[q], by = b[q + e + 1] - b[q + 1], na = far(ax, ay), nb = far(bx, by), c = na > .08 && nb > .08 ? (ax * bx + ay * by) / (na * nb) : .7;
  return Math.min(d / K + .12 * (1 - c), r / K + .12 * (1 + c) + .06) + .15 * Math.abs(la - lb);
}
const LOST = .34;
export function match(strokes, limit = 8, t = T) {
  strokes = strokes.filter(s => s.length); const m = strokes.length; if (!t || !m) return [];
  const u = pack(strokes), ul = lens(u, m), low = Math.max(1, m - (m > 6 ? 2 : m > 3 ? 1 : 0)), high = m + Math.max(1, Math.ceil(m * .5)), hits = [];
  const C = new Float32Array(m * 64), rowMin = new Float32Array(m), colMin = new Float32Array(64);
  const my = new Float32Array(32), first = []; wash(u, 0, m, my, 0);
  for (let i = 0; i < t.n; i++) { if (t.cnt[i] < low || t.cnt[i] > high || t.cnt[i] > 63) continue; let d = 0; for (let k = 0, p = i * 32; k < 32; k++) d += Math.abs(my[k] - t.ink[p + k]); first.push([i, d]); }
  for (const [i] of first.sort((a, b) => a[1] - b[1]).slice(0, 700)) {
    const n = t.cnt[i]; const o = t.at[i]; rowMin.fill(9); colMin.fill(9);
    for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) { const c = gap(u, a, t.f, o + b, ul[a], t.len[o + b]); C[a * n + b] = c; if (c < rowMin[a]) rowMin[a] = c; if (c < colMin[b]) colMin[b] = c; }
    let s = 0, w = 0; for (let a = 0; a < m; a++) { const l = .25 + ul[a]; s += l * Math.min(rowMin[a], LOST); w += l; } for (let b = 0; b < n; b++) { const l = .25 + t.len[o + b]; s += l * Math.min(colMin[b], LOST); w += l; }
    const q = s / w; if (hits.length < 50 || q < hits[hits.length - 1][1]) { let k = hits.length; while (k && hits[k - 1][1] > q) k--; hits.splice(k, 0, [i, q]); if (hits.length > 50) hits.pop(); }
  }
  // the nearest ones again, each stroke to one stroke only, and the lines of the whole drawing against the whole character
  return hits.map(([i, q]) => { const n = t.cnt[i], o = t.at[i], pairs = []; for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) pairs.push([gap(u, a, t.f, o + b, ul[a], t.len[o + b]) + .012 * Math.abs(a / m - b / n), a, b]); pairs.sort((x, y) => x[0] - y[0]);
    const A = new Set(), B = new Set(); let s = 0, w = 0; for (const [c, a, b] of pairs) { if (A.has(a) || B.has(b)) continue; if (c > LOST) break; A.add(a); B.add(b); const l = .25 + (ul[a] + t.len[o + b]) / 2; s += l * c; w += l; }
    for (let a = 0; a < m; a++) if (!A.has(a)) { const l = .25 + ul[a]; s += l * LOST * .8; w += l; } for (let b = 0; b < n; b++) if (!B.has(b)) { const l = .25 + t.len[o + b]; s += l * LOST * .8; w += l; }
    return [i, .45 * q + .4 * s / w + .5 * whole(u, m, t.f, o, n) + .0022 * Math.log2(2 + i)]; }).sort((a, b) => a[1] - b[1]).slice(0, limit).map(([i]) => t.ch[i]);
}
// ink against ink: strokes that run together still cover the same places in the same direction
function whole(a, m, b, o, n) {
  const bits = (f, s0, c) => { const r = []; for (let s = s0; s < s0 + c; s++) for (let k = 1; k < K; k++) { const p = (s * K + k) * 2, x0 = f[p - 2], y0 = f[p - 1], x1 = f[p], y1 = f[p + 1], l = far(x1 - x0, y1 - y0); if (l < .008) continue; r.push([(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / l, (y1 - y0) / l, l]); } return r; };
  const A = bits(a, 0, m), B = bits(b, o, n), one = (P, Q) => { let s = 0, w = 0; for (const p of P) { let d = .3; for (const q of Q) { const e = far(p[0] - q[0], p[1] - q[1]) + .09 * (1 - Math.abs(p[2] * q[2] + p[3] * q[3])); if (e < d) d = e; } s += d * p[4]; w += p[4]; } return w ? s / w : .3; };
  return (one(A, B) + one(B, A)) / 2;
}
