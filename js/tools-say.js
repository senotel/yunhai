// Speaking: read a sentence aloud, shadow one you only hear, or answer a question. Six in a session, each with a result.
// The listening is done by js/speech.js: with its own model it marks sounds and tones, with the browser's recogniser it marks which
// characters were understood, and with neither it records you and plays the model and you side by side. The page says which it is.
import { stop } from './audio.js';
import { sfx } from './sfx.js';
import { icon } from './icons.js';
import { isPunct } from './exercises.js';
import * as speech from './speech.js';
import { $, esc, seg, line, plain, tones } from './core.js';
import { T, keep, R, page, setRedraw, sentences, level, hear, speedBtn, notice, loading, failed, round, index, IX } from './tools-kit.js';
import { draw, toneKey } from './tools-level.js';
import { toneSvg } from './tools-ear.js';

const MODES = [['read', 'Read aloud'], ['shadow', 'Shadow'], ['answer', 'Answer']];
const TASK = { read: 'Say it aloud', shadow: 'Listen, then say the same', answer: 'Answer aloud' };
const seen = new Set(), PASS = 70, ORD = ['neutral', '1st', '2nd', '3rd', '4th'];
const shapes = s => { const out = []; s.t.forEach((t, i) => { if (isPunct(t)) return; const cs = [...t], k = toneKey(tones(s.p[i] || '', cs.length)); cs.forEach((c, j) => out.push([c, +k[j] || 0])); }); return `<div class="tshape" role="img" aria-label="Tone shapes">${out.map(([c, d]) => `<span>${toneSvg(d)}<b lang="zh-CN">${esc(c)}</b></span>`).join('')}</div>`; };
const HOW = { own: 'Sounds and tones are checked on this device. Nothing is sent anywhere.', browser: 'Your browser’s speech recognition marks which characters it understood. It cannot judge tones, and it sends the sound to the browser’s maker.', record: 'Nothing can check speech on this device, so you are recorded and hear the model and yourself side by side. The recording stays here and is gone when you leave.' };

export async function speakPage() {
  setRedraw(speakPage);
  const mode = MODES.some(m => m[0] === T.mode.speak) ? T.mode.speak : 'read';
  const box = page('tspeak', 'Speaking', '', { topic: true }), t = R.n;
  box.innerHTML = `${seg('Kind of practice', 'tmode', MODES, mode)}<div class="tstage"></div><div class="tmodel"></div><p class="fine tfoot thow"></p>`;
  $('[data-o=tmode]', box).onclick = e => { const b = e.target.closest('[data-v]'); if (b && b.dataset.v !== T.mode.speak) { T.mode.speak = b.dataset.v; keep(); setTimeout(speakPage, 160); } };
  const stage = $('.tstage', box); loading(stage);
  let pool;
  try { await index(); pool = mode === 'answer' ? chats() : (await sentences()).filter(x => { const n = plain(x.s).length; return n >= 4 && n <= (mode === 'shadow' ? 11 : 15); }); }
  catch { if (t === R.n) failed(stage, speakPage); return; }
  if (t !== R.n) return;
  if (pool.length < 6) pool = (await sentences(0)).filter(x => plain(x.s).length <= 22);
  const foot = () => { const r = speech.ready(), el = $('.thow', box); if (el) el.textContent = r.how ? HOW[r.how] : 'This device has no microphone the page can use. Say each one aloud and mark yourself.'; model(box); };
  foot();
  if (speech.ready().model && !speech.ready().own && speech.ready().saved) speech.prepare().then(foot, () => {});   // already on the device: open it quietly
  const start = () => {
    const N = Math.min(6, pool.length), qs = draw(pool, N, seen, x => plain(x.s)); qs.forEach(x => seen.add(plain(x.s)));
    const scores = [];
    stage.innerHTML = `<div class="tround"></div>${notice(pool)}`;
    round($('.tround', stage), { tool: 'speak', n: N, again: start, label: ok => ok ? 'Clear' : 'Keep at it',
      done: () => scores.length ? `<p class="tavg num">Average score ${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)} of 100</p>` : '',
      ask: (i, el, answer) => one(mode, qs[i], el, answer, scores) });
  };
  start();
}
// the one optional download: the model that hears tones
function model(box) {
  const el = $('.tmodel', box), r = speech.ready(); if (!el) return;
  if (!r.model || r.own || r.saved) { el.innerHTML = ''; return; }
  if (el.firstChild) return;
  el.innerHTML = `<button class="btn small tdl">${icon('down')}Check my tones too (about ${Math.round(r.mb || 9)} MB, once)</button>`;
  $('.tdl', el).onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    try { await speech.prepare(p => { b.textContent = `Downloading ${Math.round(p * 100)}%`; }); el.innerHTML = ''; const h = $('.thow', box); if (h) h.textContent = HOW[speech.ready().how] || ''; }
    catch (err) { b.disabled = false; b.textContent = err.message || 'The download did not finish. Try again'; }
  };
}
// Question and answer pairs from the chapters (data/tools.json, qa). The question is within the level; the answers carry the course's words.
function chats() {
  const lv = level(), row = r => ({ th: r[0], q: { t: r[2].split('|'), p: r[3].split('|'), e: r[4] }, s: { t: r[5].split('|'), p: r[6].split('|'), e: r[7] } });
  const all = (IX.qa || []).filter(r => lv === '3' ? r[1] <= 3 : lv === '4' ? r[1] === 4 : true).map(row), mine = +T.topic ? all.filter(x => x.th === +T.topic) : all;
  if (mine.length >= 6) return mine;
  all.wide = !!+T.topic; return all;
}
function one(mode, x, el, answer, scores) {
  const text = plain(x.s), hidden = mode !== 'read';
  el.innerHTML = `<h2 class="task">${TASK[mode]}</h2>
    ${x.q ? `<div class="tqa"><div>${line(x.q, { mark: -1 })}<p class="en">${esc(x.q.e)}</p></div><button class="say" data-say="${esc(plain(x.q))}" aria-label="Hear the question">${icon('sound')}</button></div><p class="tcue">Think of your answer, then see one you can use and say it.</p>` : ''}
    <div class="tcard${hidden ? ' veil' : ''}"><div class="tline">${line(x.s, { mark: -1 })}</div>${x.q ? '' : shapes(x.s)}<p class="en">${esc(x.s.e)}</p>${hidden ? `<button class="tpeek">${icon('eye')}${x.q ? 'Show an answer' : 'Show the words'}</button>` : ''}</div>
    <div class="thear flat"><button class="round tplay" aria-label="Hear the model">${icon('sound')}</button><button class="tslow">Slow</button>${speedBtn()}</div>
    <div class="tmicw"><button class="tmic" aria-label="Start speaking"><i></i>${icon('speaking')}</button><p class="tstate" aria-live="polite">Tap and say it</p></div>
    <div class="tres" aria-live="polite"></div>`;
  const play = slow => hear(text, x.th, slow);
  $('.tplay', el).onclick = () => play(false); $('.tslow', el).onclick = () => play(true);
  if ($('.tpeek', el)) $('.tpeek', el).onclick = () => $('.tcard', el).classList.remove('veil');
  if (mode === 'shadow') play(false); else if (x.q) hear(plain(x.q), x.th);
  const mic = $('.tmic', el), state = $('.tstate', el), res = $('.tres', el), t = R.n;
  let ctl = null, mine = '', marked = false;
  const bye = () => { if (mine) URL.revokeObjectURL(mine); mine = ''; };
  addEventListener('yh:nav', function off() { removeEventListener('yh:nav', off); ctl?.abort(); bye(); });
  const mark = (ok, html) => { if (marked) { const d = $('.tdetail'); if (d) d.outerHTML = html; return; } marked = true; $('.tcard', el).classList.remove('veil'); $('.tmicw', el).classList.add('small'); answer(ok, html); };
  const judge = why => {   // no checker: the learner is the judge
    res.innerHTML = `<p>${why}</p><div class="tself"><button class="btn" data-ok="1">${icon('yes')}Close enough</button><button class="btn" data-ok="">${icon('redo')}Not yet</button></div>`;
    $('.tself', res).onclick = e => { const b = e.target.closest('button'); if (!b) return; res.innerHTML = ''; mark(!!b.dataset.ok, '<div class="tdetail"><p class="en">Marked by you.</p></div>'); };
  };
  if (!speech.ready().how) { $('.tmicw', el).hidden = true; judge('Say it aloud after the model, then mark yourself.'); return; }
  mic.onclick = async () => {
    if (ctl) { ctl.abort(); return; }
    if (x.q) $('.tcard', el).classList.remove('veil');   // an answer is said with its words in view
    stop(); res.innerHTML = ''; ctl = new AbortController(); mic.classList.add('live'); mic.setAttribute('aria-label', 'Stop'); const lvl = mic.firstElementChild;
    try {
      const r = await speech.listen({ text: x.s.t, pinyin: x.s.p, signal: ctl.signal,
        onState: s => { state.textContent = s === 'asking' ? 'Allow the microphone' : s === 'listening' ? 'Listening. Tap to stop' : 'One moment'; mic.classList.toggle('think', s === 'thinking'); },
        onLevel: l => { lvl.style.scale = 1 + Math.min(1, l) * .55; } });
      if (t !== R.n || !el.isConnected) return;
      bye(); mine = r.url || '';
      if (r.score == null) {   // recorded only: model, then you
        state.textContent = 'The model, then you';
        await play(false); if (t !== R.n) return; if (mine) await new Promise(done => { const a = new Audio(mine); a.onended = a.onerror = done; a.play().catch(done); });
        if (t !== R.n || !el.isConnected) return; state.textContent = 'Tap to say it again';
        if (!marked) judge('How close were you to the model?');
        return;
      }
      scores.push(r.score); state.textContent = 'Tap to say it again';
      const bad = r.chars.filter(c => c.sound !== false && c.tone && c.tone.ok === false), miss = r.chars.filter(c => !c.ok).length;
      mark(r.score >= PASS, `<div class="tdetail"><p class="tscore num">${r.score}<small>of 100</small></p><p class="theard" lang="zh-CN">${r.chars.map(c => `<i class="${c.ok ? 'ok' : 'miss'}">${esc(c.c)}</i>`).join('')}</p>
        <p class="en">${miss ? `${r.heard && r.heard !== text ? `I heard <span lang="zh-CN">${esc(r.heard)}</span>. ` : ''}${miss} of ${r.chars.length} ${miss === 1 ? 'character was' : 'characters were'} not clear.` : 'Every character came through.'}${bad.length ? ` Tones to mind: ${bad.slice(0, 4).map(c => `<span lang="zh-CN">${esc(c.c)}</span> is ${ORD[c.tone.want]}, heard ${ORD[c.tone.said] || 'unclear'}`).join('; ')}.` : r.how === 'browser' ? ' Tones were not judged.' : ''}</p>
        <div class="tself">${mine ? `<button class="btn small tmine">${icon('play')}Hear yourself</button>` : ''}<button class="btn small" data-say="${esc(text)}">${icon('sound')}Model</button></div></div>`);
      const m = $('.tmine'); if (m) m.onclick = () => { stop(); new Audio(mine).play().catch(() => {}); };
    } catch (e) {
      if (t !== R.n || !el.isConnected) return;
      state.textContent = 'Tap and say it';
      if (e.code === 'unsupported' && speech.ready().how) { res.innerHTML = '<p>Speech recognition does not work in this browser. Tap again: you will be recorded and can compare yourself with the model.</p>'; const h = document.querySelector('.thow'); if (h) h.textContent = HOW[speech.ready().how]; }
      else if (e.code === 'unsupported') { $('.tmicw', el).hidden = true; if (!marked) judge((e.message || 'The microphone cannot be used here.') + ' Say it aloud and mark yourself.'); }
      else if (e.code !== 'stopped') { res.innerHTML = `<p>${esc(e.message || 'Nothing was heard. Try again, a little closer.')}</p>${marked ? '' : '<button class="btn small tskipme">Mark it myself</button>'}`; const k = $('.tskipme', res); if (k) k.onclick = () => judge('Say it aloud after the model, then mark yourself.'); sfx('tap'); }
    } finally { ctl = null; if (mic.isConnected) { mic.classList.remove('live', 'think'); mic.setAttribute('aria-label', 'Start speaking'); lvl.style.scale = ''; } }
  };
}
