// Cloud's Pronunciation: "How do I say it correctly?" A word or a short line, syllable by syllable: the tones as they are
// really said, how to make the hard sounds, near sounds to compare by ear, and then the learner's own voice beside the model.
// Listening is the speaking engine's (js/speech.js). This page only ever uses it on the device: with the listening model when
// it is here, otherwise as a plain recording to compare by ear. Nothing that is said leaves the phone from this page.
import * as speech from './speech.js';
import { pitch } from './speech-dsp.js';
import { stop, loadVoice } from './audio.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { $, $$, main, esc, say, slow, hidePop } from './core.js';
import { loadLex } from './cloud-lex.js';
import { segment, isPunct } from './cloud-analyze.js';
import { sounds, tipsFor, neighbours, charTable, wavSamples, overlay, verdictLine, toneName } from './cloud-sound.js';
import { courseWord } from './cloud-ui.js';

const TRY = ['你好', '不要', '一下', '知道', '女儿', '我想喝水'], MAX = 24;
const P = { text: '' };
const href = t => '#cloud.pronunciation.' + encodeURIComponent(t);
let table = null;

// the tone as a small drawing: the right line in ink, the learner's line (when there is one) in the accent
const Y = l => (52 - (l - 1) * 11).toFixed(1), X = x => (6 + x * 52).toFixed(1);
const path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0])} ${Y(p[1])}`).join('');
function plot(shape, mine) {
  const dot = shape.length === 2 && shape[0][1] === shape[1][1] && shape[1][0] - shape[0][0] < .5;
  return `<svg class="ptone" viewBox="0 0 64 60" aria-hidden="true"><path class="pg" d="M4 8H60M4 52H60"/>${shape.length ? `<path class="pm${dot ? ' dot' : ''}" d="${path(shape)}"/>` : ''}${mine ? `<path class="pu" d="${path(mine.map((v, i) => [i / (mine.length - 1), v]))}"/>` : ''}</svg>`;
}
function whole(syl, runs) {
  const said = syl.filter(s => s.shape.length), n = said.length;
  const model = said.map((s, i) => `<path class="pm" d="${s.shape.map((p, j) => `${j ? 'L' : 'M'}${(6 + (i + .12 + p[0] * .76) / n * (64 * n - 12)).toFixed(1)} ${Y(p[1])}`).join('')}"/>`).join('');
  const you = runs.map(r => `<path class="pu" d="${r.map((p, j) => `${j ? 'L' : 'M'}${(6 + p[0] * (64 * n - 12)).toFixed(1)} ${Y(p[1])}`).join('')}"/>`).join('');
  return `<svg class="ptone wide" viewBox="0 0 ${64 * n} 60" preserveAspectRatio="none" aria-hidden="true"><path class="pg" d="M4 8H${64 * n - 4}M4 52H${64 * n - 4}"/>${model}${you}</svg>`;
}
const col = (s, mine, v) => `<div class="psyl${s.differs ? ' ch' : ''}${v ? ' ' + v.kind : ''}">${plot(s.shape, mine)}<b class="pyy">${esc(s.saidP)}</b><span class="pc" lang="zh-CN">${esc(s.c)}</span>${s.differs && s.saidP !== s.p ? `<small>written ${esc(s.p)}</small>` : s.half ? '<small>stays low</small>' : '<small>&nbsp;</small>'}</div>`;

// is there a recording of exactly this text? (the index of each chapter's voice pack lists what was recorded)
const packs = new Map();
const rows = n => packs.get(n) || packs.set(n, fetch(`data/voice${n}.json`).then(r => r.ok ? r.json() : {}, () => ({})).then(ix => new Set(Object.values(ix).flatMap(r => r.map(x => x[0]))))).get(n);
async function recorded(text) {
  const th = courseWord(text)?.th || 0;
  try { await loadVoice(th); const sets = await Promise.all([rows(0), ...(th ? [rows(th)] : [])]); return sets.some(s => s.has(text)); } catch { return false; }
}

function page(text) {
  stop(); hidePop();
  P.text = text = [...String(text || '')].slice(0, 60).join('');
  main.innerHTML = `<div class="page subp cl tin cpron">${top('Pronunciation', { back: '#cloud' })}
    <div class="cin0"><label class="cfield"><span class="vh">A word or short sentence</span><textarea id="pin" rows="1" maxlength="60" lang="zh-CN" placeholder="A Chinese word or short sentence" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">${esc(text)}</textarea></label><button class="ib cclr" aria-label="Clear"${text ? '' : ' hidden'}>${icon('x')}</button></div>
    <div class="ctry"><span>Try</span><div class="ctryrow">${TRY.map(t => `<a href="${href(t)}" lang="zh-CN">${esc(t)}</a>`).join('')}</div></div>
    <div class="pout" aria-live="polite"></div></div>`;
  const input = $('#pin'), out = $('.pout');
  const go = () => { const v = input.value.trim(); if (v && v !== text) location.hash = href(v); };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); go(); } });
  input.addEventListener('input', () => { $('.cclr').hidden = !input.value; });
  input.addEventListener('change', go);
  $('.cclr').onclick = () => { input.value = ''; $('.cclr').hidden = true; input.focus(); };
  if (!text) { out.innerHTML = `<p class="xlead">Type or paste something in Chinese to see how it is said: each syllable, its tone as spoken, and the sounds to take care with. Then record yourself and compare.</p>`; return; }
  show(text, out);
}

async function show(text, out) {
  let lex; try { lex = await loadLex(); } catch { out.innerHTML = '<div class="card tfail"><p>The word list did not load. Check your connection.</p><button class="btn main small">Try again</button></div>'; $('button', out).onclick = () => show(text, out); return; }
  if (!out.isConnected) return;
  if (!/[\u3400-\u9fff]/.test(text)) { out.innerHTML = `<div class="blank">${icon('search')}<h2>No Chinese here yet</h2><p>Type the word in characters. The Dictionary finds it from pinyin or English.</p><a class="btn" href="#cloud.dictionary">Open the Dictionary</a></div>`; return; }
  const toks = segment(text, lex).filter(t => t.kind !== 'other'), T = toks.map(t => t.w), PY = toks.map(t => t.p);
  const syl = sounds(T, PY), n = syl ? syl.filter(s => !s.r).length : 0;
  if (!syl || syl.some(s => !s.base)) { out.innerHTML = `<div class="blank">${icon('search')}<h2>A reading is missing</h2><p>One of these characters has no reading in the word list yet, so the line cannot be laid out truthfully.</p><a class="btn" href="#cloud.dictionary.${encodeURIComponent(text)}">Look it up in the Dictionary</a></div>`; return; }
  if (n > MAX) { out.innerHTML = `<div class="blank">${icon('speaking')}<h2>A shorter piece works better</h2><p>Up to ${MAX} characters at a time: one sentence, said well.</p></div>`; return; }
  table ||= charTable(lex);
  const line = T.join(''), whys = [...syl.filter(s => s.why).reduce((m, s) => { const k = s.why; if (!m.has(k)) m.set(k, { ...s, cs: [] }); if (!m.get(k).cs.includes(s.c)) m.get(k).cs.push(s.c); return m; }, new Map()).values()], tips = tipsFor(syl).slice(0, 6);
  const near = []; for (const s of syl) { if (s.r) continue; const ns = neighbours(s.base, s.said).map(x => ({ ...x, ch: table.get(x.base + x.tone) })).filter(x => x.ch); if (ns.length && !near.some(x => x.s.base === s.base && x.s.said === s.said)) near.push({ s, ns: ns.slice(0, 3) }); }
  const words = toks.filter(t => !isPunct(t.w));
  out.innerHTML = `<div class="cin">
    <section class="phero"><div class="psyls" data-n="${Math.min(n, 9)}">${syl.filter(s => !s.r || true).map(s => s.r ? `<div class="psyl r"><i class="ptone"></i><b class="pyy">r</b><span class="pc" lang="zh-CN">${esc(s.c)}</span><small>&nbsp;</small></div>` : col(s)).join('')}</div>
      <div class="pplay">${say(line, 'Listen')}${slow(line)}<span class="pvoice"></span></div></section>
    ${whys.length ? `<h3>Tones as they are said</h3><ul class="pwhy">${whys.map(s => `<li><span class="pk" lang="zh-CN">${esc(s.cs.join(' '))}</span><p>${s.cs.length === 1 ? `<b>${esc(s.r ? 'r' : s.saidP)}</b>${s.differs && s.saidP !== s.p ? ` <i>written ${esc(s.p)}</i>` : ''}<br>` : ''}${esc(s.why)}</p></li>`).join('')}</ul>` : ''}
    ${tips.length ? `<h3>Sounds to take care with</h3><ul class="ptips">${tips.map(t => `<li><h4>${esc(t.title)}</h4><p>${esc(t.how)}</p>${t.slip ? `<p class="pslip">${esc(t.slip)}</p>` : ''}</li>`).join('')}</ul>` : ''}
    ${near.length ? `<h3>Compare by ear</h3><div class="pnear">${near.slice(0, 5).map(({ s, ns }) => `<div class="pnrow"><button class="pn on" data-say="${esc(s.c)}"><b>${esc(s.saidP)}</b><span lang="zh-CN">${esc(s.c)}</span></button>${ns.map(x => `<button class="pn" data-say="${esc(x.ch.w)}" aria-label="${esc(x.p)}, ${esc(x.why)}"><b>${esc(x.p)}</b><span lang="zh-CN">${esc(x.ch.w)}</span></button>`).join('')}<p>${esc([...new Set(ns.map(x => x.why))].join(' · '))}</p></div>`).join('')}</div><p class="fine xnote">Tap each one and listen for the difference. Where there is no recording, your phone’s own voice reads it.</p>` : ''}
    <h3>Your turn</h3><section class="prec">
      <div class="tmicw small"><button class="tmic" aria-label="Start recording"><i></i>${icon('speaking')}</button><p class="tstate" aria-live="polite">Tap and say it</p></div>
      <div class="pres"></div><p class="fine phow"></p><div class="pmodel"></div></section>
    ${words.length ? `<ul class="nodes dlinks">${words.length === 1 ? `<li><a href="#cloud.dictionary.${encodeURIComponent(words[0].w)}"><span><b>Open ${esc(words[0].w)} in the Dictionary</b></span>${icon('right')}</a></li><li><a href="#cloud.explorer.${encodeURIComponent(words[0].w)}"><span><b>What words are related to it?</b></span>${icon('right')}</a></li>` : `<li><a href="#cloud.analyzer" data-an="1"><span><b>How is this sentence built?</b></span>${icon('right')}</a></li>`}</ul>` : ''}</div>`;
  recorded(line).then(ok => { const el = $('.pvoice', out); if (el) el.textContent = ok ? 'Recorded voice' : 'Your phone’s own voice'; });
  recorder(out, { T, PY, syl, line });
}

function recorder(out, { T, PY, syl, line }) {
  const mic = $('.tmic', out), state = $('.tstate', out), res = $('.pres', out), howEl = $('.phow', out), modelEl = $('.pmodel', out);
  let ctl = null, mine = '';
  const foot = () => {
    const r = speech.ready();
    howEl.textContent = !r.mic ? '' : r.own ? 'Sounds and tones are checked on this phone. Your recording stays here.' : 'You are recorded on this phone to compare by ear and by tone line. Your recording stays here.';
    modelEl.innerHTML = r.mic && r.model && !r.own ? `<button class="btn small">Check sounds and tones: ${r.mb} MB</button>` : '';
    const b = $('button', modelEl); if (b) b.onclick = async () => { b.disabled = true; b.style.width = b.offsetWidth + 'px'; try { await speech.prepare(p => { b.textContent = `Downloading ${Math.round(p * 100)}%`; }); } catch (e) { b.disabled = false; b.textContent = e.code === 'offline' ? 'No connection. Try again' : 'This phone cannot run it. Recording still works'; return; } foot(); };
  };
  if (!speech.ready().mic) { $('.tmicw', out).hidden = true; res.innerHTML = '<p class="pnote">This browser gives the page no microphone. Say it aloud after the model and compare by ear.</p>'; return; }
  foot();
  if (speech.ready().model && !speech.ready().own && speech.ready().saved) speech.prepare().then(foot, () => {});
  const idle = t => { ctl = null; mic.classList.remove('live', 'think'); mic.setAttribute('aria-label', 'Start recording'); mic.firstElementChild.style.scale = ''; state.textContent = t; };
  mic.onclick = async () => {
    if (ctl) { ctl.abort(); return; }
    stop(); ctl = new AbortController(); mic.classList.add('live'); mic.setAttribute('aria-label', 'Stop'); const lvl = mic.firstElementChild;
    try {
      const r = await speech.listen({ text: T, pinyin: PY, how: speech.ready().own ? 'own' : 'record', signal: ctl.signal,   // never the browser's recogniser: that one sends sound away
        onState: s => { state.textContent = s === 'asking' ? 'Allow the microphone' : s === 'listening' ? 'Listening. Tap to stop' : 'One moment'; mic.classList.toggle('think', s === 'thinking'); },
        onLevel: l => { lvl.style.scale = 1 + Math.min(1, l) * .55; } });
      if (!out.isConnected) return;
      if (mine) URL.revokeObjectURL(mine); mine = r.url || '';
      let ov = null; try { if (mine) ov = overlay(pitch(wavSamples(await (await fetch(mine)).arrayBuffer())).f0, syl); } catch { ov = null; }
      if (!out.isConnected) return;
      const said = syl.filter(s => !s.r), vs = said.map((s, i) => verdictLine(r.chars[syl.indexOf(s)] || r.chars[i])), checked = r.score != null;
      const bad = vs.filter(v => v.kind === 'miss' || v.kind === 'tone'), unsure = vs.filter(v => v.kind === 'unsure');
      const head = !checked ? 'Recorded. Listen to the model, then to yourself.' : !bad.length && !unsure.length ? 'That came through clearly, sounds and tones.' : !bad.length ? 'The sounds came through. Some tones could not be told for sure: try once more, a little slower.' : `${bad.length} of ${said.length} to work on.`;
      res.innerHTML = `<p class="phead">${esc(head)}</p>
        ${ov?.by === 'syllable' ? `<div class="psyls mine" data-n="${Math.min(said.length, 9)}">${said.map((s, i) => col(s, ov.lines[i], checked ? vs[i] : null)).join('')}</div>` : ov?.by === 'whole' ? whole(syl, ov.runs) : ''}
        <p class="pkey"><i class="km"></i>the tone <i class="ku"></i>you</p>
        ${ov ? `<p class="fine">${ov.by === 'syllable' ? 'Your line is set at the same average height as the model, so compare the shape.' : 'The syllables ran together in this recording, so your line is shown whole. Compare its shape with the tones below it.'}</p>` : '<p class="fine">There was too little clear voice to draw your tone line. Try again a little closer to the phone.</p>'}
        ${checked && (bad.length || unsure.length) ? `<ul class="pver">${said.map((s, i) => vs[i].kind === 'ok' ? '' : `<li class="${vs[i].kind}"><span lang="zh-CN">${esc(s.c)}</span><p><b>${esc(s.saidP)}</b> ${esc(vs[i].text)}</p></li>`).join('')}</ul>` : ''}
        <div class="pagain">${say(line, 'The model')}<span>Model</span>${mine ? `<button class="say pme" aria-label="Your recording">${icon('play')}</button><span>You</span>` : ''}</div>`;
      const me = $('.pme', res); if (me) me.onclick = () => { stop(); const a = new Audio(mine); a.play().catch(() => {}); };
      idle('Tap to try again'); foot();
    } catch (e) {
      if (!out.isConnected) return;
      idle(e.code === 'stopped' ? 'Tap and say it' : 'Tap to try again');
      if (e.code !== 'stopped') res.innerHTML = `<p class="pnote">${esc(e.message || 'That did not work. Try once more.')}</p>`;
    }
  };
}
export function pronunciationPage(rest = '') { let t = Array.isArray(rest) ? rest.join('.') : String(rest || ''); try { t = decodeURIComponent(t); } catch { /* as typed */ } return page(t.trim()); }
export { toneName };
