// The mark in the Replay: one full cloud, which parts into three pieces, and the three settle as the three strokes of the mark.
// Each piece is one round-ended line with a width. Fat and overlapping, the three read as a single cloud; thin and in place, they are
// the mark. Nothing else is drawn. The film's clock drives it (js/replay.js), so it holds, skips and rewinds with the film.
export const MARK = ['M22.5 12H41.5', 'M6 26H58', 'M31 26L16.9 46.9Q13.5 52 18.5 52H47.3A8.2 8.2 0 1 0 43.77 36.4A12.5 12.5 0 0 0 41.1 26'];
const THIN = 5.75, N = 72, OPEN = .9, STEP = .12, LEN = 1.3;   // the cloud is whole until OPEN; each piece leaves STEP after the last and takes LEN
// the cloud: [x1, y1, x2, y2, width] for the crown, the long base and the right shoulder
const CLOUD = [[25.5, 27.5, 28, 27.5, 30], [14, 42.5, 50, 42.5, 19], [43, 38.5, 46.5, 38.5, 27]];
export const markDone = OPEN + 2 * STEP + LEN;
const clamp = x => Math.min(1, Math.max(0, x)), ease = t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
export const markSvg = (at, cls = '') => `<svg class="yr-mark ${cls}" data-at="${at}" viewBox="0 0 64 64" aria-hidden="true">${MARK.map(d => `<path stroke-width="${THIN}" d="${d}"/>`).join('')}</svg>`;
let pts;
// t: seconds since the cloud began to appear; anything past markDone is the mark itself
export function drawMark(svg, t) {
  const k = t >= markDone ? 2 : Math.max(0, t); if (svg._k === k) return; svg._k = k;
  const ps = svg.children, seen = clamp(t / .7); svg.style.opacity = seen.toFixed(3);
  svg.style.transform = t >= .7 ? '' : `scale(${(.92 + .08 * (1 - (1 - seen) ** 3)).toFixed(4)})`;
  if (k === 2) return void MARK.forEach((d, i) => { ps[i].setAttribute('d', d); ps[i].setAttribute('stroke-width', THIN); });
  pts ||= [...ps].map((p, i) => { p.setAttribute('d', MARK[i]); const n = p.getTotalLength(); return Array.from({ length: N }, (_, j) => { const q = p.getPointAtLength(n * j / (N - 1)); return [q.x, q.y]; }); });
  CLOUD.forEach(([x1, y1, x2, y2, w], i) => {
    const m = ease(clamp((t - OPEN - i * STEP) / LEN));
    ps[i].setAttribute('d', 'M' + pts[i].map(([x, y], j) => { const u = j / (N - 1), a = x1 + (x2 - x1) * u, b = y1 + (y2 - y1) * u; return `${(a + (x - a) * m).toFixed(2)} ${(b + (y - b) * m).toFixed(2)}`; }).join('L'));
    ps[i].setAttribute('stroke-width', (w + (THIN - w) * m ** .55).toFixed(2));
  });
}
