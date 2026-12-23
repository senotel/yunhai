// How well words are being remembered, worked out from the review log alone (state.log), and the optional monthly check.
// A figure is shown only when there are enough reviews behind it; until then the page says how many there are.
import { state } from './store.js';
import { icon } from './icons.js';
import { $ } from './core.js';
import { checkWords, startCheck } from './deck.js';

const NEED = 30, BAND_NEED = 10, BANDS = [[1, 3, '1 to 3 days'], [4, 14, '4 to 14 days'], [15, 60, '15 to 60 days'], [61, 180, '2 to 6 months'], [181, Infinity, 'Over 6 months']];
// Reviews that came at least a day after the one before: only those say anything about memory. [word, time, grade, gap, form, seconds]
export function remembered(log = state.log) {
  const rows = log.filter(r => r[3] >= 1), ok = rows.filter(r => r[2] > 1).length;
  const bands = BANDS.map(([lo, hi, label]) => { const b = rows.filter(r => Math.round(r[3]) >= lo && Math.round(r[3]) <= hi); return { label, n: b.length, pct: b.length >= BAND_NEED ? Math.round(100 * b.filter(r => r[2] > 1).length / b.length) : null }; });
  return { n: rows.length, pct: rows.length >= NEED ? Math.round(100 * ok / rows.length) : null, bands };
}
const GB = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
export function memoryBlock() {
  const m = remembered(), c = state.opt.chk, ready = checkWords().length, open = ready >= 10 && (!c || Date.now() - c.t > 28 * 864e5), shown = m.bands.filter(b => b.pct != null);
  const head = m.pct != null ? `<div class="mm-fig"><b class="num">${m.pct}<small>%</small></b><span>remembered at review<small>${m.n.toLocaleString()} reviews that came a day or more after the last</small></span></div>`
    : `<div class="mm-wait"><b>Not enough reviews yet</b><p>This shows how often you still know a word when it comes back. It needs ${NEED} reviews made a day or more after the last one. ${m.n ? `You have ${m.n}.` : 'You have none so far.'}</p><div class="bar" role="img" aria-label="${m.n} of ${NEED} reviews"><i style="width:${100 * Math.min(1, m.n / NEED)}%"></i></div></div>`;
  const bands = shown.length > 1 ? `<ul class="mm-bands" aria-label="Remembered, by how long since the last review">${shown.map(b => `<li><span>${b.label}</span><i class="bar"><i style="width:${b.pct}%"></i></i><b class="num">${b.pct}%</b></li>`).join('')}</ul><p class="fine mm-aim">Around 85 to 92% is the aim. Much higher means reviewing more often than you need to.</p>` : '';
  const last = c ? `Last check: ${c.ok} of ${c.n} on ${GB(c.t)}.` : '';
  const check = open ? `<div class="mm-chk"><span><b>Monthly check</b><small>Ten words you have not seen for a month, typed from memory. Optional. ${last}</small></span><button class="btn small mm-go">Start</button></div>`
    : `<div class="mm-chk idle"><span><b>Monthly check</b><small>${c && ready >= 10 ? `${last} The next opens ${GB(c.t + 28 * 864e5)}.` : `${last} ${c ? 'The next opens' : 'Opens'} when ten words have gone a month unseen. ${ready ? `${ready} so far.` : 'None have yet.'}`}</small></span>${icon('clock')}</div>`;
  return `<h3>Memory</h3><section class="card mm">${head}${bands}${check}</section>`;
}
export const bindMemory = () => { const b = $('.mm-go'); if (b) b.onclick = startCheck; };
