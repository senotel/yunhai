// Tools: four things that work today, each on what the learner has already met.
//   Speaking   say a word or a sentence, hear the model, hear yourself, see the tone shapes
//   Listening  the sentences of a chapter played hands-free, and a quiz by ear
//   Reading    the stories of every finished chapter in one place
//   Going to China   a practical guide (content/guide.json, sources in docs/guide-sources.md)
// Nothing is listed here before it works. Routes: #tools, #tools.speak, #tools.listen, #tools.read, #tools.read.<chapter>, #tools.china, #tools.china.<section>
import { state, setOption } from './store.js';
import { speak, stop, canListen, listen } from './audio.js';
import { chime } from './sfx.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { NODES, isPunct } from './exercises.js';
import { SPEEDS, nearSpeed } from './display.js';
import { $, $$, D, main, esc, seg, line, say, slow, plain, tones, thumb, photo, loadTheme, done } from './core.js';

const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
const STORY = NODES.find(n => n.type === 'story');
const known = () => D.words.filter(w => !w.own && state.cards[w.k]);
const stories = () => D.units.filter(u => STORY && done(u.id + '.' + STORY.n));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let run = 0; // every screen that plays or listens holds a turn; leaving the screen ends it
addEventListener('yh:nav', () => { run++; });
const page = (cls, title, body, back = '#tools') => { run++; stop(); main.innerHTML = `<div class="page subp tools ${cls}">${top(title, { back })}${body}</div>`; };
const empty = (text, href = '#learn', label = 'Go to lessons') => `<div class="card empty"><p>${text}</p><a class="btn main small" href="${href}">${label}</a></div>`;
// chapters with words the learner has met, newest first
const chapters = () => { const ids = new Set(known().map(w => w.u)); return D.units.filter(u => ids.has(u.id)).reverse(); };
const pickCh = (now) => `<label class="tsel"><span>From</span><select id="tch"><option value="">Everything I have met</option>${chapters().map(u => `<option value="${u.id}"${u.id === now ? ' selected' : ''}>Chapter ${u.i + 1} · ${esc(u.en)}</option>`).join('')}</select></label>`;
const pool = ch => known().filter(w => w.s && (!ch || w.u === ch));
const warmFor = ws => Promise.all([...new Set(ws.map(w => w.th))].slice(0, 4).map(n => loadTheme(n).catch(() => null)));

/* ---------- home ---------- */
function home() {
  const k = known().length, st = stories().length, sent = pool().length;
  const row = (href, ic, t, d, fact) => `<li><a href="${href}"><i class="sq">${icon(ic)}</i><span><b>${t}</b><small>${d}</small></span>${fact ? `<em class="n num">${fact}</em>` : ''}${icon('right')}</a></li>`;
  run++; stop();
  main.innerHTML = `<div class="page tools"><h1 class="big">Tools</h1>
    <p class="tlead">Practice outside the lessons, on the words and stories you already have.</p>
    <ul class="nodes thome">
      ${row('#tools.speak', 'speaking', 'Speaking', 'Say it, hear the model, hear yourself.', k ? plural(k, 'word') : '')}
      ${row('#tools.listen', 'headphones', 'Listening', 'Your sentences, hands-free, and a quiz by ear.', sent ? plural(sent, 'sentence') : '')}
      ${row('#tools.read', 'story', 'Reading', 'The stories of the chapters you have finished.', st ? plural(st, 'story').replace('storys', 'stories') : '')}
      ${row('#tools.china', 'flag', 'Going to China', 'Manners, apps, paying, trains and what to know first.', '')}
    </ul>
    ${k ? '' : '<p class="fine tfoot">Speaking and Listening fill up as you meet words in the lessons.</p>'}</div>`;
}

/* ---------- speaking ---------- */
// One syllable's pitch as a line in a five-level box: high and level, rising, dipping, falling, or a dot for the neutral tone.
const SHAPE = { 'ˉ': 'M3 5H25', 'ˊ': 'M3 17L25 5', 'ˇ': 'M3 12C9 24 14 24 25 8', 'ˋ': 'M3 5L25 21' };
function toneShapes(s) {
  const out = [];
  s.t.forEach((t, i) => { if (isPunct(t)) return; const cs = [...t], ms = tones(s.p[i] || '', cs.length); cs.forEach((c, j) => out.push([c, ms[j]])); });
  return `<div class="tshape" role="img" aria-label="Tone shapes">${out.map(([c, m]) => `<span><svg viewBox="0 0 28 26" aria-hidden="true">${SHAPE[m] ? `<path d="${SHAPE[m]}"/>` : '<circle cx="14" cy="14" r="2.2"/>'}</svg><b lang="zh-CN">${esc(c)}</b></span>`).join('')}</div>`;
}
// which of the wanted characters were heard, in order (longest common subsequence)
function heard(a, b) {
  const T = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const got = new Set(); for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) { got.add(i++); j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
  return got;
}
const ui = { kind: 'word', ch: '', sp: 0, show: false, gap: 'same', li: 0 };
function speakPage() {
  const ws = known(); if (!ws.length) return page('tspeak', 'Speaking', empty('Meet a few words in a lesson first. Then they are here to say aloud.'));
  const canRec = !!(navigator.mediaDevices?.getUserMedia && self.MediaRecorder), mic = canListen();
  page('tspeak', 'Speaking', `${seg('What to say', 'tkind', [['word', 'Words'], ['sent', 'Sentences']], ui.kind)}${pickCh(ui.ch)}
    <section class="card tsay"></section>
    <p class="fine tfoot">${mic ? 'The check uses your browser’s speech recognition. It can tell which characters it recognised. It cannot judge tones or accent, and it sends the recording to the browser’s maker.' : 'This browser has no speech recognition, so nothing here can check what you said.'} ${canRec ? 'Your own recording stays on this device and is gone when you leave the page.' : ''} The surest judge is your ear: play the model, then yourself.</p>`);
  const mineT = run; let list = [], mineUrl = '', rec = null;
  const item = () => { const w = list[ui.sp % list.length]; return ui.kind === 'word' ? { w, s: { t: [w.w], p: [w.p], e: w.g }, text: w.w } : { w, s: w.s, text: plain(w.s) }; };
  const draw = () => {
    const box = $('.tsay'); if (!list.length) { box.innerHTML = '<p class="none">No sentences here yet.</p>'; return; }
    const { s, text } = item(); if (mineUrl) { URL.revokeObjectURL(mineUrl); mineUrl = ''; }
    box.innerHTML = `<p class="tcount num">${ui.sp % list.length + 1} of ${list.length}</p><div class="tline">${line(s, { mark: -1 })}</div>${toneShapes(s)}<p class="en">${esc(s.e)}</p>
      <div class="trow">${say(text, 'Play the model', 'big')}${slow(text)}</div>
      <div class="tmine">${canRec ? `<button class="btn soft trec">${icon('speaking')}<span>Record yourself</span></button><button class="btn soft tplay" hidden>${icon('play')}Yours, then the model</button>` : ''}${mic ? `<button class="btn soft tcheck">${icon('check')}<span>Check what is heard</span></button>` : ''}</div>
      <div class="tres" aria-live="polite"></div>
      <div class="tnav"><button class="btn soft small tprev">${icon('left')}Back</button><button class="btn main small tnext">Next${icon('right')}</button></div>`;
  };
  const load = () => { list = ui.kind === 'word' ? ws.filter(w => !ui.ch || w.u === ui.ch) : pool(ui.ch); list = [...list].sort((a, b) => (state.cards[a.k].due || 0) - (state.cards[b.k].due || 0)); ui.sp = 0; warmFor(list.slice(0, 40)); draw(); };
  load();
  $('[data-o=tkind]').onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.dataset.v === ui.kind) return; ui.kind = b.dataset.v; $$('[data-o=tkind] button').forEach((x, i) => { x.setAttribute('aria-pressed', x === b); if (x === b) x.parentNode.style.setProperty('--i', i); }); load(); };
  $('#tch').onchange = e => { ui.ch = e.target.value; load(); };
  $('.tsay').onclick = async e => {
    const b = e.target.closest('button'); if (!b || !list.length) return; const { text } = item(), res = $('.tres');
    if (b.matches('.tnext,.tprev')) { rec?.stop(); ui.sp = (ui.sp + (b.matches('.tnext') ? 1 : list.length - 1)) % list.length; draw(); return; }
    if (b.matches('.trec')) {
      if (rec) { rec.stop(); return; }
      try {
        stop(); const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = []; if (mineT !== run) { stream.getTracks().forEach(t => t.stop()); return; }
        rec = new MediaRecorder(stream); rec.ondataavailable = ev => parts.push(ev.data);
        rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); rec = null; if (mineT !== run || !b.isConnected) return; b.classList.remove('live'); $('span', b).textContent = 'Record again'; if (!parts.length) return; mineUrl = URL.createObjectURL(new Blob(parts, { type: parts[0].type })); $('.tplay').hidden = false; $('.tplay').click(); };
        rec.start(); b.classList.add('live'); $('span', b).textContent = 'Stop'; setTimeout(() => rec?.state === 'recording' && rec.stop(), 12000);
      } catch { res.innerHTML = '<p>The microphone is not available. Allow it for this site in your browser’s settings, then try again.</p>'; }
      return;
    }
    if (b.matches('.tplay') && mineUrl) { stop(); const a = new Audio(mineUrl), t = run; a.onended = () => { if (t === run) setTimeout(() => t === run && speak(text), 350); }; a.play().catch(() => {}); return; }
    if (b.matches('.tcheck')) {
      stop(); b.disabled = true; $('span', b).textContent = 'Listening…'; res.innerHTML = '';
      const want = [...text].filter(c => !isPunct(c)), t = run;
      try {
        // some browsers offer speech recognition and then never answer: give up after a while and say so
        const alts = await Promise.race([listen(), new Promise((_, no) => setTimeout(() => no('silent'), 12000))]); if (t !== run || !b.isConnected) return;
        const best = alts.map(h => [heard(want, [...h].filter(c => !isPunct(c))), h]).sort((a, z) => z[0].size - a[0].size)[0], all = best[0].size === want.length;
        chime(all ? 'yes' : 'tap');
        res.innerHTML = `<p class="theard" lang="zh-CN">${want.map((c, i) => `<i class="${best[0].has(i) ? 'ok' : 'miss'}">${esc(c)}</i>`).join('')}</p><p>${all ? 'Every character was recognised.' : `Recognised ${best[0].size} of ${want.length}. It heard “<span lang="zh-CN">${esc(best[1])}</span>”.`} Tones are not judged.</p>`;
      } catch (err) { if (t !== run || !b.isConnected) return; res.innerHTML = `<p>${err === 'not-allowed' || err === 'service-not-allowed' ? 'The microphone is not allowed for this site.' : err === 'network' ? 'Speech recognition needs a connection and did not get one.' : err === 'silent' ? 'Speech recognition did not answer. In this browser it may not work at all. Use Record yourself and your ear.' : 'Nothing was heard. Try again, a little closer to the microphone.'}</p>`; }
      if (b.isConnected) { b.disabled = false; $('span', b).textContent = 'Check what is heard'; }
    }
  };
}

/* ---------- listening ---------- */
const GAPS = [['short', 'Short'], ['same', 'Repeat'], ['long', 'Long']];
const wait = ms => new Promise(r => setTimeout(r, ms));
function listenPage() {
  if (!pool().length) return page('tlisten', 'Listening', empty('The sentences of your lessons come here once you have met their words.'));
  page('tlisten', 'Listening', `${pickCh(ui.ch)}
    <section class="card tplayer"><p class="tcount num"></p><div class="tnow" aria-live="off"></div>
      <div class="tctl"><button class="round tpv" aria-label="Previous sentence">${icon('prev')}</button><button class="round big tgo" aria-label="Play">${icon('play')}</button><button class="round tnx" aria-label="Next sentence">${icon('next')}</button></div>
      <div class="bar"><i></i></div></section>
    <h3>Speed</h3>${seg('Speed', 'tspeed', SPEEDS.map(v => [v, `<span class="num">${v}×</span>`]), nearSpeed())}
    <h3>Gap to say it yourself</h3>${seg('Gap after each sentence', 'tgap', GAPS, ui.gap)}
    <ul class="nodes fxrow"><li><button class="tshow" role="switch" aria-checked="${ui.show}"><span><b>Show the text</b><small>Off trains the ear. A tap on the card shows one sentence.</small></span><i class="switch"></i></button></li></ul>
    <h3>Quiz by ear</h3><section class="card tquiz"><p>Hear a sentence, choose what it means. Eight questions, nothing is recorded.</p><button class="btn main small tq">Start</button></section>
    <p class="fine tfoot">Playback stops when the screen locks or the page is hidden: browsers do not let a web page keep speaking in the background.</p>`);
  let list = [], playing = false, peek = false;
  const cur = () => list[ui.li % list.length];
  const draw = () => { const w = cur(), on = ui.show || peek; $('.tcount').textContent = `${ui.li % list.length + 1} of ${list.length}`; $('.tnow').innerHTML = on ? `${line(w.s, { mark: -1 })}<p class="en">${esc(w.s.e)}</p>` : `<button class="thid">${icon('eye')}Show this sentence</button>`; $('.tplayer .bar i').style.width = `${100 * (ui.li % list.length + 1) / list.length}%`; };
  const btn = () => { const b = $('.tgo'); if (!b) return; b.innerHTML = icon(playing ? 'pause' : 'play'); b.setAttribute('aria-label', playing ? 'Pause' : 'Play'); };
  const halt = () => { playing = false; run++; stop(); btn(); };
  async function play() {
    const t = ++run; playing = true; btn();
    while (t === run && $('.tplayer')) {
      peek = false; draw(); const t0 = Date.now(); await speak(plain(cur().s)); if (t !== run) return;
      const len = Math.max(900, Date.now() - t0); await wait(ui.gap === 'short' ? 900 : ui.gap === 'long' ? len * 2 + 800 : len + 500); if (t !== run) return;
      ui.li = (ui.li + 1) % list.length;
    }
  }
  const load = () => { halt(); list = pool(ui.ch); ui.li = 0; warmFor(list.slice(0, 60)); draw(); };
  load();
  $('#tch').onchange = e => { ui.ch = e.target.value; load(); };
  $('.tgo').onclick = () => playing ? halt() : play();
  $('.tpv').onclick = () => { const p = playing; halt(); ui.li = (ui.li + list.length - 1) % list.length; peek = false; draw(); if (p) play(); };
  $('.tnx').onclick = () => { const p = playing; halt(); ui.li = (ui.li + 1) % list.length; peek = false; draw(); if (p) play(); };
  $('.tnow').onclick = e => { if (e.target.closest('.thid')) { peek = true; draw(); } };
  const pick = (name, set) => $(`[data-o=${name}]`).onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; $$(`[data-o=${name}] button`).forEach((x, i) => { x.setAttribute('aria-pressed', x === b); if (x === b) x.parentNode.style.setProperty('--i', i); }); set(b.dataset.v); };
  pick('tspeed', v => { setOption('speed', +v); if (playing) { halt(); play(); } }); pick('tgap', v => { ui.gap = v; });
  $('.tshow').onclick = e => { ui.show = !ui.show; e.currentTarget.setAttribute('aria-checked', ui.show); draw(); };
  document.addEventListener('visibilitychange', function off() { if (!$('.tplayer')) return document.removeEventListener('visibilitychange', off); if (document.hidden && playing) halt(); });
  // the quiz: the sentence is only heard; the three meanings are of sentences the learner has also met
  $('.tquiz').onclick = async e => {
    const box = $('.tquiz'); if (!e.target.closest('.tq')) return;
    const all = pool(ui.ch).length >= 3 ? pool(ui.ch) : pool(); if (all.length < 3) { box.innerHTML = '<p>Three sentences are needed for a quiz. Meet a few more words first.</p>'; return; }
    halt(); const qs = shuffle(all).slice(0, 8); let i = 0, right = 0; const t = run;
    const ask = () => {
      if (i >= qs.length) { box.innerHTML = `<p class="tscore"><b class="num">${right} of ${qs.length}</b> by ear.</p><p>${right === qs.length ? 'Every one. Try a faster speed.' : right >= qs.length * .6 ? 'Most of them. The ones you missed are worth hearing again.' : 'These are hard without the text. Listen with a longer gap, then try again.'}</p><button class="btn main small tq">Again</button>`; return; }
      const w = qs[i], opts = shuffle([w, ...shuffle(all.filter(x => x !== w && x.s.e !== w.s.e)).slice(0, 2)]);
      box.innerHTML = `<p class="tcount num">${i + 1} of ${qs.length}</p><div class="trow">${say(plain(w.s), 'Hear it again', 'big')}${slow(plain(w.s))}</div><div class="topts">${opts.map(o => `<button class="btn soft" data-k="${esc(o.k)}">${esc(o.s.e)}</button>`).join('')}</div><div class="tres" aria-live="polite"></div>`;
      speak(plain(w.s));
      $('.topts', box).onclick = ev => {
        const b = ev.target.closest('[data-k]'); if (!b || box.dataset.done) return; box.dataset.done = 1; const ok = b.dataset.k === w.k; if (ok) right++; chime(ok ? 'yes' : 'no');
        $$('.topts button', box).forEach(x => { x.disabled = true; if (x.dataset.k === w.k) x.classList.add('qok'); else if (x === b) x.classList.add('qno'); });
        $('.tres', box).innerHTML = `${line(w.s, { mark: -1 })}<button class="btn main small tnextq">${i + 1 < qs.length ? 'Next' : 'See the result'}</button>`;
        $('.tnextq', box).onclick = () => { delete box.dataset.done; i++; if (t === run) ask(); };
      };
    };
    ask();
  };
}

/* ---------- reading ---------- */
function readPage(id) {
  const u = id && D.unit[id];
  if (u && done(u.id + '.' + STORY.n)) return story(u);
  const list = stories();
  page('tread', 'Reading', list.length ? `<p class="tlead">${plural(list.length, 'story').replace('storys', 'stories')} from the chapters you have finished. Pinyin steps back on the words you know; tap any word to see it.</p>
    <ul class="nodes tlib">${[...list].reverse().map(v => `<li><a href="#tools.read.${v.id}">${thumb(v.pic)}<span><b>${esc(v.story)}</b><small>Chapter ${v.i + 1} · ${esc(v.en)}</small></span>${icon('right')}</a></li>`).join('')}</ul>`
    : empty('A story closes every chapter. Finish a chapter and its story is kept here to read again.'));
}
async function story(u) {
  page('tread tstory', 'Reading', '<p class="none">Opening the story…</p>', '#tools.read'); const t = run;
  let th; try { th = await loadTheme(u.th); } catch { if (t === run) $('.none').textContent = 'The story did not load. Check your connection and open it again.'; return; }
  if (t !== run) return;
  const st = th.units.find(x => x.id === u.id)?.story; if (!st?.p) { $('.none').textContent = 'This story is not available.'; return; }
  $('.none').outerHTML = `${st.pic ? photo(st.pic, '', 'tpic') : ''}<h2 class="ttitle">${esc(st.en)}<span lang="zh-CN">${esc(st.zh || '')}</span></h2><p class="tby">Chapter ${u.i + 1} · ${esc(u.en)}</p>
    <div class="trow tall"><button class="btn soft small tplayall">${icon('play')}<span>Play the story</span></button><button class="btn soft small ten" aria-pressed="false">English</button></div>
    <div class="tbody">${st.p.map((p, i) => `<div class="tp" data-i="${i}"><div>${line(p, { mark: -1 })}<p class="en" hidden>${esc(p.e)}</p></div>${say(plain(p))}</div>`).join('')}</div>
    <p class="fine tfoot">Tap a word for its meaning. Words you have recalled on two days lose their pinyin here, as in lessons.</p>`;
  $('.ten').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); $$('.tbody .en').forEach(x => { x.hidden = !on; }); };
  let going = false;
  $('.tplayall').onclick = async e => {
    const b = e.currentTarget; if (going) { going = false; run++; stop(); $('span', b).textContent = 'Play the story'; $$('.tp.on').forEach(x => x.classList.remove('on')); return; }
    going = true; const me = ++run; $('span', b).textContent = 'Stop';
    for (let i = 0; i < st.p.length && me === run; i++) { const el = $(`.tp[data-i="${i}"]`); if (!el) return; $$('.tp.on').forEach(x => x.classList.remove('on')); el.classList.add('on'); el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); await speak(plain(st.p[i])); if (me === run) await wait(450); }
    if (me === run && b.isConnected) { going = false; $('span', b).textContent = 'Play the story'; $$('.tp.on').forEach(x => x.classList.remove('on')); }
  };
}

/* ---------- going to China ---------- */
let guide = null;
const getGuide = () => guide ||= fetch('content/guide.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { guide = null; throw e; });
const sent = ([z, p, e]) => { const t = z.split(' '), py = p.split(' '); let j = 0; return { t, p: t.map(x => isPunct(x) ? '' : py[j++] || ''), e }; };
const GBd = k => new Date(k + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
async function chinaPage(id) {
  page('tchina', 'Going to China', '<p class="none">Opening the guide…</p>', id ? '#tools.china' : '#tools'); const t = run;
  let g; try { g = await getGuide(); } catch { if (t === run) $('.none').textContent = 'The guide did not load. Check your connection and open it again.'; return; }
  if (t !== run) return; const s = g.sections.find(x => x.id === id);
  if (!s) { $('.none').outerHTML = `<p class="tlead">What to know before a first visit, in plain words, with sentences you can use.</p>
    <ul class="nodes tlib">${g.sections.map((x, i) => `<li><a href="#tools.china.${x.id}"><i class="sq num">${i + 1}</i><span><b>${esc(x.t)}</b><small>${esc(x.lead)}</small></span>${icon('right')}</a></li>`).join('')}</ul>
    <p class="fine tfoot">Checked ${GBd(g.checked)}. Entry, payment and phone rules change often: where an item says so, read the official source before you book. This is a guide, not legal advice.</p>`; return; }
  const i = g.sections.indexOf(s), nx = g.sections[i + 1];
  $('.none').outerHTML = `<h2 class="ttitle">${esc(s.t)}</h2><p class="tlead">${esc(s.lead)}</p>
    <div class="titems">${s.items.map(it => `<section class="card"><h3>${esc(it.h)}</h3><p>${esc(it.p)}</p>${it.often || it.checked ? `<p class="toften">${icon('clock')}${it.checked ? `Checked ${GBd(it.checked)}. ` : ''}${it.often ? 'Changes often. Check before you book.' : ''}</p>` : ''}</section>`).join('')}</div>
    ${s.say?.length ? `<h3>Useful to say</h3><div class="card tsays">${s.say.map(x => { const o = sent(x); return `<div class="tp"><div>${line(o, { mark: -1 })}<p class="en">${esc(o.e)}</p></div>${say(plain(o))}</div>`; }).join('')}</div><p class="fine">These sentences are said by your device’s own Chinese voice, if it has one. They are not recordings.</p>` : ''}
    ${nx ? `<a class="btn soft wide tnextsec" href="#tools.china.${nx.id}">Next: ${esc(nx.t)}${icon('right')}</a>` : ''}
    <p class="fine tfoot">Checked ${GBd(g.checked)}.</p>`;
}

export function toolsPage(rest = '') {
  const [a, ...b] = rest.split('.'), id = b.join('.');
  if (a === 'speak') speakPage(); else if (a === 'listen') listenPage(); else if (a === 'read') readPage(id); else if (a === 'china') chinaPage(id); else home();
}
