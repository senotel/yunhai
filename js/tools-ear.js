// Tools for the ear. Listening: hear a sentence and choose its meaning, or build it from its words, or let a playlist run hands-free.
// Tones: hear a word and pick its tone shape. Each is a short session with feedback on every answer.
import { stop } from './audio.js';
import { sfx } from './sfx.js';
import { icon } from './icons.js';
import { isPunct } from './exercises.js';
import { $, $$, esc, seg, line, plain, tones } from './core.js';
import { T, keep, R, turn, wait, page, setRedraw, sentences, words, audible, hear, speedBtn, notice, loading, failed, reveal, round, index } from './tools-kit.js';
import { shuffle, draw, toneKey, toneChoices } from './tools-level.js';

const seen = new Set();   // what this visit has already asked
const bigPlay = (label = 'Hear it again') => `<div class="thear"><button class="round big tplay" aria-label="${label}">${icon('sound')}</button><button class="tslow">Slow</button>${speedBtn()}</div>`;
function wirePlay(el, text, th) {
  const go = slow => { const b = $('.tplay', el); b.classList.add('on'); hear(text, th, slow).then(() => b.isConnected && b.classList.remove('on')); };
  $('.tplay', el).onclick = () => go(false); $('.tslow', el).onclick = () => go(true);
  el.addEventListener('tspeed', () => go(false));
  go(false);
}

/* ---------- listening ---------- */
const MODES = [['choose', 'Choose'], ['build', 'Build'], ['play', 'Playlist']];
export async function listenPage() {
  setRedraw(listenPage);
  const mode = MODES.some(m => m[0] === T.mode.listen) ? T.mode.listen : 'choose';
  const box = page('tlisten', 'Listening', '', { topic: true }), t = R.n;
  box.innerHTML = `${seg('Kind of practice', 'tmode', MODES, mode)}<div class="tstage"></div>`;
  $('[data-o=tmode]', box).onclick = e => { const b = e.target.closest('[data-v]'); if (b && b.dataset.v !== T.mode.listen) { T.mode.listen = b.dataset.v; keep(); setTimeout(listenPage, 160); } };
  const stage = $('.tstage', box); loading(stage);
  let pool; try { await index(); pool = await audible(await sentences()); } catch { if (t === R.n) failed(stage, listenPage); return; }
  if (t !== R.n) return;
  if (pool.length < 4) { stage.innerHTML = `<div class="card tfail"><p>This device has no Chinese voice, and nothing at this level and topic has been recorded yet.</p><button class="btn main small">Use HSK 5, all topics</button></div>`; $('button', stage).onclick = () => { T.lv = '5'; T.topic = 0; keep(); listenPage(); }; return; }
  if (mode === 'play') return playlist(stage, pool);
  const start = () => {
    const N = Math.min(8, pool.length), qs = draw(pool, N, seen, x => plain(x.s)); qs.forEach(x => seen.add(plain(x.s)));
    stage.innerHTML = `<div class="tround"></div>${notice(pool)}`;
    round($('.tround', stage), { tool: 'listen', n: N, again: start, ask: (i, el, answer) => (mode === 'build' ? build : choose)(qs[i], pool, el, answer) });
  };
  start();
}
// hear it, choose what it means
function choose(x, pool, el, answer) {
  const text = plain(x.s), others = shuffle(pool.filter(o => o.s.e !== x.s.e)).sort((a, b) => Math.abs(a.s.e.length - x.s.e.length) - Math.abs(b.s.e.length - x.s.e.length)).slice(0, 6);
  const opts = shuffle([x, ...shuffle(others).slice(0, 2)]);
  el.innerHTML = `<h2 class="task">What does it mean?</h2>${bigPlay()}<div class="opts" role="radiogroup">${opts.map((o, i) => `<button role="radio" aria-checked="false" data-i="${i}">${esc(o.s.e)}</button>`).join('')}</div>`;
  wirePlay(el, text, x.th);
  $('.opts', el).onclick = e => {
    const b = e.target.closest('button'); if (!b || el.dataset.done) return; el.dataset.done = 1;
    const ok = opts[+b.dataset.i] === x;
    $$('.opts button', el).forEach((o, i) => { o.disabled = true; if (opts[i] === x) o.classList.add('good'); else if (o === b) o.classList.add('bad'); });
    answer(ok, reveal(x.s));
  };
}
// hear it, put its words in order
export function build(x, pool, el, answer, { heard = true, task = 'Build what you hear' } = {}) {
  const text = plain(x.s), ws = x.s.t.filter(w => !isPunct(w)), tiles = shuffle(ws.map((w, i) => ({ w, i }))), got = [];
  if (tiles.length > 1 && tiles.every((o, i) => o.w === ws[i])) tiles.reverse();
  el.innerHTML = `<h2 class="task">${task}</h2>${heard ? bigPlay() : `<p class="tcue">${esc(x.s.e)}</p>`}<div class="tans" aria-label="Your sentence" aria-live="polite"></div><div class="tbank"></div><button class="btn main wide tcheck" disabled>Check</button>`;
  if (heard) wirePlay(el, text, x.th);
  const paint = () => {
    $('.tans', el).innerHTML = got.map((o, j) => `<button class="ttile" lang="zh-CN" data-j="${j}">${esc(o.w)}</button>`).join('');
    $('.tbank', el).innerHTML = tiles.map((o, j) => `<button class="ttile" lang="zh-CN" data-j="${j}"${got.includes(o) ? ' disabled' : ''}>${esc(o.w)}</button>`).join('');
    $('.tcheck', el).disabled = got.length !== tiles.length;
  };
  paint();
  $('.tbank', el).onclick = e => { const b = e.target.closest('.ttile'); if (!b || b.disabled || el.dataset.done) return; got.push(tiles[+b.dataset.j]); sfx('tap'); paint(); };
  $('.tans', el).onclick = e => { const b = e.target.closest('.ttile'); if (!b || el.dataset.done) return; got.splice(+b.dataset.j, 1); sfx('drop'); paint(); };
  $('.tcheck', el).onclick = () => {
    if (el.dataset.done) return; el.dataset.done = 1;
    const ok = got.map(o => o.w).join('') === ws.join('');
    $('.tans', el).classList.add(ok ? 'good' : 'bad'); $('.tcheck', el).hidden = true; $$('.ttile', el).forEach(b => { b.disabled = true; });
    answer(ok, reveal(x.s));
  };
}
// the sentences one after another, with a gap to say each one yourself
const GAPS = [['short', 'Short gap'], ['same', 'Room to repeat'], ['long', 'Long gap']];
const pl = { i: 0, gap: 'same', show: false };
function playlist(stage, pool) {
  const list = shuffle(pool).slice(0, 40); pl.i = 0;
  stage.innerHTML = `${notice(pool)}<section class="card tplayer"><p class="tcount num"></p><div class="tnow" aria-live="off"></div>
      <div class="tctl"><button class="round tpv" aria-label="Previous sentence">${icon('prev')}</button><button class="round big tgo" aria-label="Play">${icon('play')}</button><button class="round tnx" aria-label="Next sentence">${icon('next')}</button></div>
      <div class="tbar2"><i></i></div><div class="thear flat">${speedBtn()}</div></section>
    ${seg('Gap after each sentence', 'tgap', GAPS, pl.gap)}
    <ul class="nodes fxrow"><li><button class="tshow" role="switch" aria-checked="${pl.show}"><span><b>Show the text</b><small>Off trains the ear. Tap the card to see one sentence.</small></span><i class="switch"></i></button></li></ul>
    <p class="fine tfoot">${list.length} sentences, in a new order each time. Playing stops when the screen locks: a web page may not speak in the background.</p>`;
  let playing = false, peek = false;
  const cur = () => list[pl.i % list.length];
  const paint = () => { const x = cur(), on = pl.show || peek; $('.tcount', stage).textContent = `${pl.i % list.length + 1} of ${list.length}`; $('.tnow', stage).innerHTML = on ? `${line(x.s, { mark: -1 })}<p class="en">${esc(x.s.e)}</p>` : `<button class="thid">${icon('eye')}Show this sentence</button>`; $('.tbar2 i', stage).style.transform = `scaleX(${(pl.i % list.length + 1) / list.length})`; };
  const btn = () => { const b = $('.tgo', stage); if (!b) return; b.innerHTML = icon(playing ? 'pause' : 'play'); b.setAttribute('aria-label', playing ? 'Pause' : 'Play'); };
  const halt = () => { playing = false; turn(); stop(); btn(); };
  async function play() {
    const t = turn(); playing = true; btn();
    while (t === R.n && stage.isConnected) {
      peek = false; paint(); const t0 = Date.now(); await hear(plain(cur().s), cur().th); if (t !== R.n) return;
      const len = Math.max(900, Date.now() - t0); await wait(pl.gap === 'short' ? 900 : pl.gap === 'long' ? len * 2 + 800 : len + 500); if (t !== R.n) return;
      pl.i = (pl.i + 1) % list.length;
    }
  }
  paint();
  const step = d => { const p = playing; halt(); pl.i = (pl.i + list.length + d) % list.length; peek = false; paint(); if (p) play(); };
  $('.tgo', stage).onclick = () => playing ? halt() : play();
  $('.tpv', stage).onclick = () => step(-1); $('.tnx', stage).onclick = () => step(1);
  $('.tnow', stage).onclick = e => { if (e.target.closest('.thid')) { peek = true; paint(); } };
  $('[data-o=tgap]', stage).onclick = e => { const b = e.target.closest('[data-v]'); if (b) pl.gap = b.dataset.v; };
  $('.tshow', stage).onclick = e => { pl.show = !pl.show; e.currentTarget.setAttribute('aria-checked', pl.show); paint(); };
  stage.addEventListener('tspeed', () => { if (playing) { halt(); play(); } });
  document.addEventListener('visibilitychange', function off() { if (!stage.isConnected) return document.removeEventListener('visibilitychange', off); if (document.hidden && playing) halt(); });
}

/* ---------- tones ---------- */
// One syllable's pitch as a line in a five-level box: high and level, rising, dipping, falling, or a dot for the neutral tone.
const SHAPE = ['', 'M3 5H25', 'M3 17L25 5', 'M3 12C9 24 14 24 25 8', 'M3 5L25 21'];
export const toneSvg = d => `<svg viewBox="0 0 28 26" aria-hidden="true">${SHAPE[d] ? `<path d="${SHAPE[d]}"/>` : '<circle cx="14" cy="14" r="2.2"/>'}</svg>`;
const NAME = ['neutral', 'first', 'second', 'third', 'fourth'];
export const toneRow = key => `<span class="tshape" role="img" aria-label="${[...key].map(d => NAME[d]).join(', ')}">${[...key].map(d => `<span>${toneSvg(+d)}<b class="num">${+d || '·'}</b></span>`).join('')}</span>`;
export async function tonesPage() {
  setRedraw(tonesPage);
  const box = page('ttones', 'Tones', ''), t = R.n; loading(box);
  let pool; try { await index(); pool = await audible(words().filter(w => { const n = [...w.w].length; return n >= 1 && n <= 2 && !/\s/.test(w.p); }), w => w.w); } catch { if (t === R.n) failed(box, tonesPage); return; }
  if (t !== R.n) return;
  pool = pool.map(w => ({ ...w, key: toneKey(tones(w.p, [...w.w].length)) })).filter(w => /^[0-4]+$/.test(w.key) && /[1-4]/.test(w.key) && w.key.length === [...w.w].length);
  const two = pool.filter(w => w.key.length === 2); if (two.length >= 20) pool = two;   // pairs are where tones go wrong
  if (pool.length < 8) { box.innerHTML = `<div class="card tfail"><p>There are too few recorded words at this level for this device. HSK 5 has them all.</p><button class="btn main small">Use HSK 5</button></div>`; $('button', box).onclick = () => { T.lv = '5'; keep(); tonesPage(); }; return; }
  const start = () => {
    const N = 10, qs = draw(pool, N, seen, w => 't' + w.w); qs.forEach(w => seen.add('t' + w.w));
    box.innerHTML = '<div class="tround"></div>';
    round($('.tround', box), { tool: 'tones', n: N, again: start, ask: (i, el, answer) => {
      const w = qs[i], opts = toneChoices(w.key);
      el.innerHTML = `<h2 class="task">Which tones do you hear?</h2>${bigPlay()}<div class="opts zhs ttopts" role="radiogroup">${opts.map(k => `<button role="radio" aria-checked="false" data-k="${k}">${toneRow(k)}</button>`).join('')}</div>`;
      wirePlay(el, w.w, w.th);
      $('.opts', el).onclick = e => {
        const b = e.target.closest('button'); if (!b || el.dataset.done) return; el.dataset.done = 1;
        const ok = b.dataset.k === w.key;
        $$('.opts button', el).forEach(o => { o.disabled = true; if (o.dataset.k === w.key) o.classList.add('good'); else if (o === b) o.classList.add('bad'); });
        answer(ok, `<div class="trev"><div><p class="tword"><b lang="zh-CN">${esc(w.w)}</b><span>${esc(w.p)}</span></p><p class="en">${esc(w.g)}</p></div><button class="say" data-say="${esc(w.w)}" aria-label="Play audio">${icon('sound')}</button></div>`);
      };
    } });
  };
  start();
}
