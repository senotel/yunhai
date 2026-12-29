// Speaking: read a sentence aloud, shadow one you only hear, or answer a question. Six in a session, each with a result.
// The listening is done by js/speech.js: with its own model it marks sounds and tones, with the browser's recogniser it marks which
// characters were understood, and with neither it records you and plays the model and you side by side. The page says which it is.
import { stop } from './audio.js';
import { sfx } from './sfx.js';
import { icon } from './icons.js';
import { isPunct } from './exercises.js';
import * as speech from './speech.js';
import { scoreCard } from './word-score.js';
import { $, esc, seg, line, plain, tones } from './core.js';
import { T, keep, R, page, setRedraw, sentences, level, hear, speedBtn, notice, loading, failed, round, index, IX, setKey, held } from './tools-kit.js';
import { draw, toneKey, hardest } from './tools-level.js';
import { toneSvg } from './tone-shape.js';

const MODES = [['read', 'Read aloud'], ['shadow', 'Shadow'], ['answer', 'Answer']];
const TASK = { read: 'Say it aloud', shadow: 'Listen, then say the same', answer: 'Answer aloud' };
const seen = new Set(), PASS = 70, ORD = ['neutral', '1st', '2nd', '3rd', '4th'];
// the sentence itself, every character under the shape of its tone; a word is still one thing to tap
const shapes = s => `<div class="tsay" lang="zh-CN">${s.t.map((t, i) => { if (isPunct(t)) return `<span class="pu">${esc(t)}</span>`; const cs = [...t], k = toneKey(tones(s.p[i] || '', cs.length)); return `<span class="tok" data-t="${esc(t)}" data-p="${esc(s.p[i] || '')}"><b>${cs.map((c, j) => `<i>${toneSvg(+k[j] || 0)}${esc(c)}</i>`).join('')}</b></span>`; }).join('').replace(/(<span class="tok"(?:(?!<span).)*<\/span>)((?:<span class="pu">[，。！？、；：”’…]+<\/span>)+)/g, '<span class="tpu">$1$2</span>')}</div>`;   // a comma or a full stop never starts a line of its own

export async function speakPage() {
  setRedraw(speakPage);
  const mode = MODES.some(m => m[0] === T.mode.speak) ? T.mode.speak : 'read';
  const box = page('tspeak', 'Speaking', '', { topic: true }), t = R.n;
  box.innerHTML = `${seg('Kind of practice', 'tmode', MODES, mode)}<div class="tstage"></div>`;
  $('[data-o=tmode]', box).onclick = e => { const b = e.target.closest('[data-v]'); if (b && b.dataset.v !== T.mode.speak) { T.mode.speak = b.dataset.v; keep(); setTimeout(speakPage, 160); } };
  const stage = $('.tstage', box); loading(stage);
  let pool;
  try { await index(); pool = mode === 'answer' ? chats() : (await sentences()).filter(x => { const n = plain(x.s).length; return n >= 4 && n <= (mode === 'shadow' ? 11 : 15); }); }
  catch { if (t === R.n) failed(stage, speakPage); return; }
  if (t !== R.n) return;
  if (pool.length < 6) pool = (await sentences(0)).filter(x => plain(x.s).length <= 22);
  if (speech.ready().model && !speech.ready().own) speech.prepare().catch(() => {});
  const start = () => {
    const key = setKey('speak', mode), was = held(key), qs = was?.qs || draw(pool, 6, seen, x => plain(x.s)).map(({ th, s, q }) => ({ th, s, q })); qs.forEach(x => seen.add(plain(x.s)));
    const scores = [...(was?.more || [])];
    stage.innerHTML = `<div class="tround"></div>${notice(pool)}`;
    round($('.tround', stage), { tool: 'speak', n: qs.length, set: { key, qs, more: () => scores }, again: start, label: ok => ok ? 'Close enough' : 'Not yet',
      done: () => scores.length ? `<p class="tavg num">Average score ${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)} of 100</p>` : '',
      ask: (i, el, answer) => one(mode, qs[i], el, answer, scores) });
  };
  start();
}
// Question and answer pairs from the chapters (data/tools.json, qa). The question is within the level; the answers carry the course's words.
function chats() {
  const lv = level(), row = r => ({ th: r[0], q: { t: r[2].split('|'), p: r[3].split('|'), e: r[4] }, s: { t: r[5].split('|'), p: r[6].split('|'), e: r[7] } });
  // on HSK 1 and 2 the answer is as easy as the question may be; there is no harder word to say
  const low = lv < 3, all = (IX.qa || []).filter(r => low ? r[1] <= +lv + 1 : lv === '3' ? r[1] <= 3 : lv === '4' ? r[1] === 4 : true).map(row).filter(x => !low || hardest(x.s, IX.map) <= 3), mine = +T.topic ? all.filter(x => x.th === +T.topic) : all;
  if (mine.length >= 6) return mine;
  all.wide = !!+T.topic; return all;
}
function one(mode, x, el, answer, scores) {
  const text = plain(x.s), hidden = mode !== 'read';
  el.innerHTML = `<h2 class="task">${TASK[mode]}</h2>
    ${x.q ? `<div class="tqa"><div>${line(x.q, { mark: -1 })}<p class="en">${esc(x.q.e)}</p></div><button class="say" data-say="${esc(plain(x.q))}" aria-label="Hear the question">${icon('sound')}</button></div><p class="tcue">Think of your answer, then see one you can use and say it.</p>` : ''}
    <div class="tcard${hidden ? ' covered' : ''}"><div class="tline">${x.q ? line(x.s, { mark: -1 }) : shapes(x.s)}</div><p class="en">${esc(x.s.e)}</p>${hidden ? `<button class="tpeek">${icon('eye')}${x.q ? 'Show an answer' : 'Show the words'}</button>` : ''}</div>
    <div class="thear flat"><button class="round tplay" aria-label="Hear the model">${icon('sound')}</button><button class="tslow">Slow</button>${speedBtn()}</div>
    <div class="tmicw"><button class="tmic" aria-label="Start speaking"><i></i>${icon('speaking')}</button><p class="tstate" aria-live="polite">Tap and say it</p></div>
    <div class="tres" aria-live="polite"></div>`;
  const play = slow => hear(text, x.th, slow);
  $('.tplay', el).onclick = () => play(false); $('.tslow', el).onclick = () => play(true);
  if ($('.tpeek', el)) $('.tpeek', el).onclick = () => $('.tcard', el).classList.remove('covered');
  if (mode === 'shadow') play(false); else if (x.q) hear(plain(x.q), x.th);
  const mic = $('.tmic', el), state = $('.tstate', el), res = $('.tres', el), t = R.n;
  let ctl = null, fin = null, mine = '', marked = false;
  const bye = () => { if (mine) URL.revokeObjectURL(mine); mine = ''; };
  addEventListener('yh:nav', function off() { removeEventListener('yh:nav', off); ctl?.abort(); bye(); });
  const mark = (ok, html, said) => { if (marked) { const d = $('.tdetail'); if (d) d.outerHTML = html; return; } marked = true; $('.tcard', el).classList.remove('covered'); $('.tmicw', el).classList.add('small'); answer(ok, html, said); };
  const judge = why => {   // no checker: the learner is the judge
    res.innerHTML = `<p>${why}</p><div class="tself"><button class="btn" data-ok="1">${icon('yes')}Close enough</button><button class="btn" data-ok="">${icon('redo')}Not yet</button></div>`;
    $('.tself', res).onclick = e => { const b = e.target.closest('button'); if (!b) return; res.innerHTML = ''; mark(!!b.dataset.ok, '<div class="tdetail"></div>'); };
  };
  // nothing can listen here: say it first, hear the model, and only then judge
  const aloud = (why = '') => { res.innerHTML = `${why ? `<p>${esc(why)}</p>` : ''}<p>Say it aloud, then compare.</p><button class="btn main tsaid">I said it</button>`; $('.tsaid', res).onclick = () => { $('.tcard', el).classList.remove('covered'); play(false); judge('Did it sound like the model?'); }; };
  if (!speech.ready().how) { $('.tmicw', el).hidden = true; aloud(); return; }
  mic.onclick = async () => {
    if (ctl) { if (mic.classList.contains('think')) return; fin.abort(); state.textContent = 'One moment'; mic.classList.add('think'); return; }
    if (x.q) $('.tcard', el).classList.remove('covered');   // an answer is said with its words in view
    stop(); res.innerHTML = ''; ctl = new AbortController(); fin = new AbortController(); mic.classList.add('live'); mic.setAttribute('aria-label', 'Stop'); const lvl = mic.firstElementChild;
    try {
      const r = await speech.listen({ text: x.s.t, pinyin: x.s.p, signal: ctl.signal, done: fin.signal,
        onState: s => { state.textContent = s === 'asking' ? 'Allow the microphone' : s === 'listening' ? 'Say it, then tap to check' : 'One moment'; mic.classList.toggle('think', s === 'thinking'); },
        onLevel: l => { lvl.style.scale = 1 + Math.min(1, l) * .55; } });
      if (t !== R.n || !el.isConnected) return;
      bye(); mine = r.url || '';
      if (r.score == null) {   // recorded only: model, then you
        state.textContent = 'The model, then you';
        await play(false); if (t !== R.n) return; if (mine) await new Promise(done => { const a = new Audio(mine); a.onended = a.onerror = done; a.play().catch(done); });
        if (t !== R.n || !el.isConnected) return; state.textContent = 'Tap to say it again';
        if (!marked) judge('Did it sound like the model?');
        return;
      }
      scores.push(r.score); state.textContent = 'Tap to say it again';
      const bad = r.chars.filter(c => c.sound !== false && c.tone && c.tone.ok === false), miss = r.chars.filter(c => !c.ok).length;
      const is = el.querySelectorAll('.tsay i'); if (is.length === r.chars.length) is.forEach((x, i) => x.classList.toggle('amiss', !r.chars[i].ok || r.chars[i].tone?.ok === false));   // color only where something was off
      mark(r.score >= PASS, `<div class="tdetail">${scoreCard(x.s.t, r)}<p class="theard" lang="zh-CN">${r.chars.map(c => `<i class="${c.ok ? 'ok' : 'miss'}">${esc(c.c)}</i>`).join('')}</p>
        <p class="en">${miss ? `${r.heard && r.heard !== text ? `I heard <span lang="zh-CN">${esc(r.heard)}</span>. ` : ''}${miss} of ${r.chars.length} ${miss === 1 ? 'character was' : 'characters were'} not clear.` : 'Every character came through.'}${bad.length ? ` Tones to mind: ${bad.slice(0, 4).map(c => `<span lang="zh-CN">${esc(c.c)}</span> is ${ORD[c.tone.want]}, heard ${ORD[c.tone.said] || 'unclear'}`).join('; ')}.` : ''}</p>
        <div class="tself">${mine ? `<button class="btn small tmine">${icon('play')}Hear yourself</button>` : ''}<button class="btn small" data-say="${esc(text)}">${icon('sound')}Model</button></div></div>`, r.score >= PASS ? 'Clear' : miss || bad.length ? 'Listen to the marked words again' : 'Not clear yet');
      const m = $('.tmine'); if (m) m.onclick = () => { stop(); new Audio(mine).play().catch(() => {}); };
    } catch (e) {
      if (t !== R.n || !el.isConnected) return;
      state.textContent = 'Tap and say it';
      if (e.code === 'unsupported') { $('.tmicw', el).hidden = true; if (!marked) aloud('The microphone can’t be used here.'); }
      else if (e.code !== 'stopped') { res.innerHTML = `<p>${esc(e.message || 'Nothing was heard. Try again, a little closer.')}</p>${marked ? '' : '<button class="btn small tskipme">Go on without it</button>'}`; const k = $('.tskipme', res); if (k) k.onclick = () => aloud(); sfx('tap'); }
    } finally { ctl = null; if (mic.isConnected) { mic.classList.remove('live', 'think'); mic.setAttribute('aria-label', 'Start speaking'); lvl.style.scale = ''; } }
  };
}
