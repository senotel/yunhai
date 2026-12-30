// A word of a film course, with the lines it is said in; and the bar that shows how much of the film is understood.
import { D, esc, say, slow, starBtn, sentence, openSheet, pos } from './core.js';
import { read1 } from './audio.js';
import { icon } from './icons.js';
import { moment } from './film-time.js';
import { grow } from './unfold.js';
export function filmWord(it, k) {
  const w = D.byKey[k]; if (!w) return; const ls = it.lines[k] || [];
  openSheet(`<article class="word"><header class="whead"><p class="pin">${esc(w.p)}</p><h2 lang="zh-CN">${esc(w.w)}</h2><div class="says">${say(read1(w.w, w.p))}${slow(read1(w.w, w.p))}${starBtn(k)}</div></header>
    <p class="gl">${esc(w.g)}</p><p class="fine">${[pos(w.pos), it.film.n?.[k] > 1 ? `Said ${it.film.n[k]} times` : ''].filter(Boolean).map(esc).join(' · ')}</p>
    ${ls.map(l => `<h3>${esc(moment(it.film, l.ep, l.at) || it.name)}</h3><div class="wsents">${sentence(l, { slow: true })}</div>`).join('')}
    ${w.s?.e && !ls.some(l => l.t.join('') === w.s.t.join('')) ? `<h3>Another sentence</h3><div class="wsents">${sentence(w.s, { slow: true })}</div>` : ''}</article>`, 'wordsheet');
}
export const gauge = (now, then) => `<div class="fgauge" role="img" aria-label="Words understood: ${now} percent now, ${then} percent after the course" style="--a:${now};--b:${then}"><i></i><b></b></div><div class="flgl"><span><b class="num">${now}%</b>now</span><span><b class="num">${then}%</b>after</span></div>`;
export const filmStrip = it => `<section class="card fcov"><h3>Words you understand</h3>${gauge(it.film.now, it.film.then)}</section>`;

// the last row of a pane that opens what stands under the pane (js/unfold.js), so nothing above it moves
export const foldRow = (id, ic, name, n = '', on = false) => `<li><button class="dfold" data-f="${id}" aria-expanded="${on}"><i class="sq">${icon(ic)}</i><span><b>${name}</b></span>${n === '' ? '' : `<em class="n num">${n}</em>`}${icon('down')}</button></li>`;
export const opens = (b, box) => { if (b) b.onclick = () => { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); grow(box, on); }; };
