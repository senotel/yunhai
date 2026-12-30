// Discover, "Learn a movie or series": choose subtitle files, see how much is understood now, choose how many words to learn, make the course.
// The files are read on the phone and only the lines that teach a word are kept.
import { $, $$, D, main, esc, say, toast, openSheet, closeSheet } from './core.js';
import { icon } from './icons.js';
import { go } from './back.js';
import { top } from './ui.js';
import { stop, read1 } from './audio.js';
import { state } from './store.js';
import { K, isKnown } from './activity.js';
import { loadLex } from './cloud-lex.js';
import * as DICT from './dictionary.js';
import { read, join, study, cover, build, title, clock } from './film.js';
import { gauge, foldRow, opens } from './film-word.js';
import { storeFilm, newId, filmKey } from './made.js';

const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`, FLOW = ['words', 'pairs', 'listen', 'fill', 'build'], PAGE = 60;
let st = null, name = '', n = 0, off = new Set(), mark = 0;

export function filmPage() {
  stop(); st = null; off = new Set(); const mine = ++mark; loadLex().catch(() => {}); DICT.ready().catch(() => {});
  main.innerHTML = `<div class="page disc dfpage">${top('', { back: '#discover' })}<div class="fhead"><i>${icon('film')}</i><h1>Learn a movie or series</h1><p>Choose its Chinese subtitle files. Add the English ones for translations.</p></div>
    <div class="facts"><label class="btn main wide fpick">${icon('plus')}Choose files<input type="file" multiple accept=".srt,.vtt,.ass,.ssa,.txt,text/plain,application/x-subrip,application/octet-stream" class="vh"></label>
    <ul class="nodes"><li><button class="fpaste"><i class="sq">${icon('copy')}</i><span><b>Paste text</b></span>${icon('right')}</button></li><li><button class="ftry"><i class="sq">${icon('play')}</i><span><b>Try a short scene</b></span>${icon('right')}</button></li></ul></div><p class="fmsg" role="status"></p></div>`;
  const msg = $('.fmsg'), say2 = t => { msg.textContent = t; };
  const use = async (files, called) => {
    say2('Reading…');
    try {
      const eps = join(files); if (!eps.length) return say2('No Chinese lines were found in there.');
      const [lex] = await Promise.all([loadLex(), DICT.ready()]); if (mine !== mark) return;
      st = study(eps, lex, (w, lv) => lv < 5 || isKnown(K, w) || !!state.cards[filmKey(w)], DICT.plain); st.eps.forEach((e, i) => { e.name = title(files.length ? eps[i].name : ''); });
      name = called || title(eps[0].name); if (!st.words.length) return say2('You already know every word in this one.');
      n = Math.min(st.words.length, 40); result();
    } catch (e) { console.error(e); say2('That did not open. Check your connection and try again.'); }
  };
  $('.fpick input').onchange = async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    if (fs.length > 120 || fs.some(f => f.size > 5e6)) return say2(fs.some(f => /^video/.test(f.type)) ? 'That is a video. Choose its subtitle file.' : 'Those files are too large to be subtitles.');
    use(await Promise.all(fs.map(async f => ({ name: f.name, text: read(await f.arrayBuffer()) }))));
  };
  $('.ftry').onclick = async () => { try { use([{ name: 'scene.srt', text: await (await fetch('data/scene.srt')).text() }], 'The missing letter'); } catch { say2('That did not open. Check your connection and try again.'); } };
  $('.fpaste').onclick = () => {
    const sh = openSheet(`<h1 class="mid">Paste text</h1><textarea class="fpt" rows="8" lang="zh-CN" spellcheck="false" placeholder="你好！好久不见。" aria-label="Subtitles or a script"></textarea><button class="btn main wide fpgo" disabled>Continue</button>`), t = $('.fpt', sh), b = $('.fpgo', sh);
    t.oninput = () => { b.disabled = !/[\u3400-\u9fff]/.test(t.value); }; b.onclick = () => { const text = t.value; closeSheet(); use([{ name: 'pasted.txt', text }], 'My movie'); }; t.focus();
  };
}

const chosen = () => st.words.slice(0, n).filter(w => !off.has(w.w));
function result() {
  const sizes = [...new Set([20, 40, 80, 150].filter(x => x < st.words.length).concat(Math.min(st.words.length, 150)))].sort((a, b) => a - b); if (!sizes.includes(n)) n = sizes[0];
  const last = st.eps.at(-1).to; document.body.classList.add('making');
  main.innerHTML = `<div class="page disc dwiz dfpage">${top('Your movie', { back: '#discover' })}<section class="card fcov"><h3>Words you understand</h3><div class="fg"></div></section>
    <p class="fsum num">${[st.eps.length > 1 ? plural(st.eps.length, 'episode') : last ? clock(last) : '', plural(st.lines.length, 'line'), `${plural(st.words.length, 'word')} new to you`].filter(Boolean).join(' · ')}</p>
    <label class="dfield"><span>Name</span><input id="fn" maxlength="60" autocomplete="off" value="${esc(name)}"></label>
    ${sizes.length > 1 ? `<h3>How many to learn</h3><div class="seg fsize" role="group" aria-label="How many words" style="--n:${sizes.length};--i:${sizes.indexOf(n)}">${sizes.map(x => `<button data-v="${x}" aria-pressed="${x === n}">${x}</button>`).join('')}</div>` : ''}
    <ul class="nodes dacts">${foldRow('words', 'cards', 'Words', n)}</ul><div class="dwords" hidden><p class="zsub">Tap a word to leave it out.</p><ul class="zlist card fwords"></ul></div></div><footer class="zfoot"><button class="btn main wide dnext">Create course</button></footer>`;
  opens($('.dfold'), $('.dwords')); const ul = $('.fwords'); let shown = PAGE;
  const row = w => `<li class="dword${off.has(w.w) ? ' out' : ''}"><button data-w="${esc(w.w)}" aria-pressed="${!off.has(w.w)}"><b lang="zh-CN">${esc(w.w)}</b><span><small>${esc(w.p)}${w.n > 1 ? ` · ${w.n} times` : ''}</small>${esc(w.g.split(';')[0])}</span><i class="ck"><i>${icon('check')}</i></i></button>${say(read1(w.w, w.p))}</li>`;
  const sum = () => { const ws = chosen(); $('.fg').innerHTML = gauge(...cover(st, ws)); $('.dnext').disabled = ws.length < 3; $('.dfold .n').textContent = ws.length; };
  const list = () => { ul.innerHTML = st.words.slice(0, Math.min(n, shown)).map(row).join('') + (n > shown ? `<li><button class="btn wide fmore">Show all ${n}</button></li>` : ''); };
  list(); sum();
  ul.onclick = e => { if (e.target.closest('.fmore')) { shown = 1e3; return list(); } const b = e.target.closest('[data-w]'); if (!b) return; const w = b.dataset.w; off.has(w) ? off.delete(w) : off.add(w); b.setAttribute('aria-pressed', !off.has(w)); b.parentNode.classList.toggle('out', off.has(w)); sum(); };
  $('.fsize')?.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; n = +b.dataset.v; $('.fsize').style.setProperty('--i', sizes.indexOf(n)); $$('.fsize button').forEach(x => x.setAttribute('aria-pressed', x === b)); list(); sum(); });
  $('#fn').oninput = e => { name = e.target.value; };
  $('.dnext').onclick = async () => { const b = $('.dnext'); b.disabled = true; try { const id = await create(); (await import('./discover.js')).born(id); } catch (e) { console.error(e); b.disabled = false; toast('There is no room left to save this'); } };
  scrollTo(0, 0);
}
async function create() {
  const ws = chosen(), c = build(st, ws), [now, then] = cover(st, ws), own = {}, lines = {}, count = {};
  const line = l => ({ ...l, t: [...l.t], p: [...l.p] });
  await Promise.all(c.words.map(async w => {
    const k = filmKey(w.w); lines[k] = w.lines.map(line); count[k] = ws.find(x => x.w === w.w).n; if (k[0] !== '≈') return;
    // its own sentence: the film's line when it is translated, else one from the dictionary, else the line as it is
    let s = lines[k].find(l => l.e); if (!s) { const x = (await DICT.entry(w.w, w.p).catch(() => null))?.senses.flatMap(y => y.x).find(y => y.e && y.i >= 0 && y.t.length < 18); s = x ? { t: x.t, p: x.p, e: x.e, i: x.i } : lines[k][0]; }
    own[w.w] = { p: w.p, g: w.g, pos: w.pos, lv: w.lv, s };
  }));
  const it = { id: newId(), kind: 'course', name: name.trim() || 'My movie', about: '', by: 'You', flow: FLOW, pic: D.byWord['影片']?.u, film: { eps: st.eps, now, then, n: count }, lines, gl: c.gloss, lessons: c.lessons.map(l => ({ ...l, words: l.words.map(filmKey) })) };
  return storeFilm(it, own);
}
