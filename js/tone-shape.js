// The four tones as shapes: what the Tones tool, the Speaking tool and a lesson's "Which tones do you hear?" all draw.
// One syllable's pitch as a line in a five-level box: high and level, rising, dipping, falling, or a dot for the neutral tone.
const SHAPE = ['', 'M3 5H25', 'M3 17L25 5', 'M3 12C9 24 14 24 25 8', 'M3 5L25 21'];
export const toneSvg = d => `<svg viewBox="0 0 28 26" aria-hidden="true">${SHAPE[d] ? `<path d="${SHAPE[d]}"/>` : '<circle cx="14" cy="14" r="2.2"/>'}</svg>`;
const NAME = ['neutral', 'first', 'second', 'third', 'fourth'];
export const toneRow = key => `<span class="tshape" role="img" aria-label="${[...key].map(d => NAME[d]).join(', ')}">${[...key].map(d => `<span>${toneSvg(+d)}<b class="num">${+d || '·'}</b></span>`).join('')}</span>`;
