import { state, save, connect, sync, countReview, today, setOption, exportCode, importCode } from './store.js';
import { review, recall, waitLabel } from './srs.js';
import { speak, stop, canSpeak, canListen, listen } from './audio.js';
import { lessonSteps, storySteps, isPunct, shuffle } from './exercises.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), pop = $('#pop');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const POS = { 名: 'noun', 动: 'verb', 形: 'adjective', 副: 'adverb', 量: 'measure word', 连: 'conjunction', 介: 'preposition', 代: 'pronoun', 数: 'number', 叹: 'interjection', 助: 'particle', 后缀: 'suffix', 前缀: 'prefix' };
const pos = p => p.replace(/[（）()]/g, '').split('、').map(x => POS[x] || x).filter(Boolean).join(', ');
let outline, words, dict, byKey = {}, byWord = {}, order = [], where = {};
const themes = {};
const loadTheme = async n => themes[n] ||= await getJSON(`data/theme${n}.json`);
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l6 5V4L8 9zm13-1.5a6 6 0 0 1 0 9M19.5 5a10 10 0 0 1 0 14" fill="currentColor" fill-rule="evenodd"/><path d="M17 8a5 5 0 0 1 0 8M19.5 5a10 10 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.3l-5.7 3.2 1.2-6.4L2.8 9.7l6.4-.8z"/></svg>'
};
const plain = s => s.t.join('');
const say = (text, label = 'Play audio') => canSpeak() ? `<button class="say" data-say="${esc(text)}" aria-label="${label}">${ICON.play}</button>` : '';
const starred = k => !!state.stars[k]?.on;
const starBtn = k => `<button class="star" data-star="${esc(k)}" aria-pressed="${starred(k)}" aria-label="Star this word">${ICON.star}</button>`;

// Sentence as tappable words. hide: token index shown as a blank. mark: index highlighted.
function line(s, { mark = s.i, hide = -1, fill = '' } = {}) {
  const show = state.opt.pinyin === 'on';
  return `<span class="zh" lang="zh-CN">` + s.t.map((t, i) => {
    if (i === hide) return `<span class="gap">${esc(fill) || '&emsp;&emsp;'}</span>`;
    if (isPunct(t)) return `<span>${esc(t)}</span>`;
    const cls = i === mark ? ' class="tok mark"' : ' class="tok"';
    return show && s.p[i]
      ? `<ruby${cls} data-t="${esc(t)}" data-p="${esc(s.p[i])}">${esc(t)}<rt>${esc(s.p[i])}</rt></ruby>`
      : `<span${cls} data-t="${esc(t)}" data-p="${esc(s.p[i])}">${esc(t)}</span>`;
  }).join('') + '</span>';
}

/* ---------- course ---------- */
const lessonDone = id => !!state.done[id];
const nextId = () => order.find(id => !lessonDone(id));

function pomegranate() {
  // 16 chambers, one per theme; one seed per lesson or story
  const c = [];
  outline.forEach((t, ti) => {
    const ids = t.units.flatMap(u => [...u.lessons.map(l => l.id), u.story.id]);
    const a0 = (ti / 16) * Math.PI * 2 - Math.PI / 2, span = Math.PI / 8;
    const rows = [[48, 2], [64, 2], [80, 3], [96, 4], [112, 4]];
    let i = 0;
    for (const [r, n] of rows) for (let j = 0; j < n && i < ids.length; j++, i++) {
      const a = a0 + span * ((j + 0.75) / (n + 0.5)), x = 150 + r * Math.cos(a), y = 176 + r * Math.sin(a);
      c.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.6" ry="3.9" transform="rotate(${(a * 180 / Math.PI).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" class="${lessonDone(ids[i]) ? 'ripe' : 'pale'}"/>`);
    }
  });
  const n = order.filter(lessonDone).length;
  return `<svg class="fruit" viewBox="0 0 300 320" role="img" aria-label="A pomegranate with ${n} of ${order.length} seeds ripe">
    <path class="skin" d="M121 50 112 8l24 17 14-21 14 21 24-17-9 42z"/><circle class="skin" cx="150" cy="176" r="136"/>
    <circle class="pith" cx="150" cy="176" r="122"/>${c.join('')}<circle class="core" cx="150" cy="176" r="30"/>
    <text x="150" y="174" class="num">${n}</text><text x="150" y="190" class="lab">of ${order.length}</text></svg>`;
}

function home() {
  const next = nextId(), at = next && where[next], learned = Object.keys(state.cards).length, due = dueCards().length;
  const openT = at ? at.t.n : 1;
  main.innerHTML = `
  <section class="hero"><div class="wrap">
    <div>
      <h1>${learned ? 'Keep going' : 'Start HSK 5'}</h1>
      <p class="sub">${learned.toLocaleString()} of 1,600 new words met</p>
      ${next ? `<a class="btn light" href="#${next}"><b>${state.resume?.id === next ? 'Resume' : at.story ? 'Pit stop' : 'Next lesson'}</b><span>${esc(at.en)}, <i lang="zh-CN">${esc(at.zh)}</i></span></a>` : '<p>Every lesson is finished. Keep your reviews going.</p>'}
      ${due ? `<a class="btn ghost" href="#cards"><b>Review</b><span>${due} card${due > 1 ? 's' : ''} due</span></a>` : ''}
    </div>${pomegranate()}
  </div></section>
  <section class="wrap themes">${outline.map(t => {
    const ids = t.units.flatMap(u => [...u.lessons.map(l => l.id), u.story.id]), d = ids.filter(lessonDone).length;
    return `<details ${t.n === openT ? 'open' : ''}><summary><span class="tz" lang="zh-CN">${esc(t.zh)}</span><span class="te">${esc(t.en)}</span><span class="td">${d} of ${ids.length}</span></summary>
      <div class="units">${t.units.map(u => `<div class="unit"><h3>${esc(u.en)} <span lang="zh-CN">${esc(u.zh)}</span></h3><ol>
        ${u.lessons.map(l => row(l.id, l.en, l.zh, l.n + ' words', next)).join('')}
        ${row(u.story.id, 'Pit stop: ' + u.story.en, u.story.zh, 'Story', next, true)}</ol></div>`).join('')}</div></details>`;
  }).join('')}</section>`;
}
const row = (id, en, zh, meta, next, stop) => `<li><a class="row${stop ? ' stop' : ''}${id === next ? ' next' : ''}" href="#${id}">
  <span class="seed ${lessonDone(id) ? 'ripe' : ''}" aria-hidden="true"></span><span class="rt"><b>${esc(en)}</b><i lang="zh-CN">${esc(zh)}</i></span>
  <span class="meta">${lessonDone(id) ? state.done[id].s + '%' : meta}</span></a></li>`;

/* ---------- lesson player ---------- */
let run = null;
async function openLesson(id) {
  const at = where[id];
  main.innerHTML = '<p class="wrap wait">Loading the lesson…</p>';
  const theme = await loadTheme(at.t.n);
  if (location.hash.slice(1) !== id) return;
  const unit = theme.units[at.u], lesson = at.story ? null : unit.lessons.find(l => l.id === id);
  let q, saved = state.resume;
  if (saved?.id === id && saved.q?.length > saved.i) run = { ...saved };
  else {
    if (lesson) q = lessonSteps(lesson, lesson.words.map(k => byKey[k]), words.filter(w => w.th === at.t.n), canSpeak());
    else {
      const inUnit = new Set(unit.lessons.flatMap(l => l.words)), now = Date.now();
      const older = Object.keys(state.cards).filter(k => byKey[k] && !inUnit.has(k))
        .sort((a, b) => recall(state.cards[a], now) - recall(state.cards[b], now)).map(k => byKey[k]);
      q = storySteps(unit, [...inUnit].map(k => byKey[k]), older);
    }
    run = { id, q, i: 0, right: 0, asked: 0, missed: [] };
  }
  run.unit = unit; run.lesson = lesson; run.at = at;
  draw();
}
function keep() {
  const { id, q, i, right, asked, missed } = run;
  state.resume = { id, q, i, right, asked, missed };
  try { localStorage.setItem('pomron.resume', JSON.stringify(state.resume)); } catch { /* fine without */ }
}
try { state.resume = JSON.parse(localStorage.getItem('pomron.resume') || 'null'); } catch { /* fine without */ }

function draw() {
  if (run.i >= run.q.length) return finish();
  keep(); stop();
  const st = run.q[run.i], w = byKey[st.k];
  main.innerHTML = `<div class="play"><div class="bar"><a href="#course" class="x" aria-label="Leave lesson">✕</a>
    <div class="track" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="${run.q.length}" aria-valuenow="${run.i}"><span style="width:${100 * run.i / run.q.length}%"></span></div>
    <button class="py" aria-pressed="${state.opt.pinyin === 'on'}">Pinyin</button></div>
    <div class="step" id="step"></div><div class="foot" id="foot"></div></div>`;
  STEPS[st.type](st, w, $('#step'), $('#foot'));
  if (!('ontouchstart' in self)) main.focus({ preventScroll: true });
}
const nextStep = () => { run.i++; draw(); scrollTo(0, 0); };
function cont(foot, label = 'Continue') {
  foot.innerHTML = `<button class="btn go">${label}</button>`;
  $('.go', foot).onclick = nextStep;
}

// Shared result bar. Missed items come round again at the end of the lesson.
function judge(ok, foot, answer, { retry = true, override = false } = {}) {
  const st = run.q[run.i];
  if (!st.again) run.asked++;
  if (ok && !st.again) run.right++;
  if (!ok) {
    if (st.k && !run.missed.includes(st.k)) run.missed.push(st.k);
    if (retry && (st.again || 0) < 2) run.q.push({ ...st, again: (st.again || 0) + 1 });
  }
  foot.className = 'foot ' + (ok ? 'yes' : 'no');
  foot.innerHTML = `<div class="res" role="status"><b>${ok ? 'Correct' : 'Not quite'}</b><div>${answer || ''}</div></div>
    ${!ok && override ? '<button class="link ovr">My order also works</button>' : ''}<button class="btn go">Continue</button>`;
  $('.go', foot).onclick = nextStep;
  const o = $('.ovr', foot);
  if (o) o.onclick = () => {
    if (!st.again) run.right++;
    if (retry) run.q.pop();
    run.missed = run.missed.filter(k => k !== st.k);
    nextStep();
  };
}
function choices(step, foot, opts, answer, done, { zh = false } = {}) {
  const box = document.createElement('div');
  box.className = 'opts';
  box.innerHTML = opts.map((o, i) => `<button data-i="${i}" ${zh ? 'lang="zh-CN" class="ozh"' : ''}><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join('');
  step.append(box);
  box.onclick = e => {
    const b = e.target.closest('button');
    if (!b || box.dataset.done) return;
    box.dataset.done = 1;
    const ok = opts[b.dataset.i] === answer;
    $$('button', box).forEach((x, i) => { x.disabled = true; if (opts[i] === answer) x.classList.add('good'); });
    if (!ok) b.classList.add('bad');
    done(ok);
  };
}
const sentenceBlock = (s, o) => `<div class="sent">${say(plain(s))}<div>${line(s, o)}</div></div>`;
const reveal = (s, w) => `${line(s, { mark: s.i })}<br><span class="en">${esc(s.e)}</span>${w ? `<br><span class="en"><b lang="zh-CN">${esc(w.w)}</b> ${esc(w.p)}: ${esc(w.g)}</span>` : ''}`;

const STEPS = {
  word(st, w, el, foot) {
    el.innerHTML = `<p class="ask">New word</p><div class="wordhead">${say(w.w)}<h2 lang="zh-CN">${esc(w.w)}</h2>${starBtn(w.k)}</div>
      <p class="pin">${esc(w.p)}</p><p class="gl">${esc(w.g)} <span class="pos">${esc(pos(w.pos))}</span></p>
      ${sentenceBlock(w.s)}<p class="en">${esc(w.s.e)}</p>`;
    cont(foot);
    speak(w.w);
  },
  meaning(st, w, el, foot) {
    el.innerHTML = `<p class="ask">What does it mean?</p><div class="wordhead">${say(w.w)}<h2 lang="zh-CN">${esc(w.w)}</h2></div>`;
    choices(el, foot, st.opts, w.g, ok => { judge(ok, foot, reveal(w.s, w)); speak(w.w); });
  },
  listen(st, w, el, foot) {
    el.innerHTML = `<p class="ask">Which word do you hear?</p><div class="ears"><button class="say big" data-say="${esc(w.w)}" aria-label="Play again">${ICON.play}</button>
      <button class="link" data-say="${esc(w.w)}" data-slow="1">Slower</button><button class="link skip">Can't listen now</button></div>`;
    choices(el, foot, st.opts, w.w, ok => judge(ok, foot, reveal(w.s, w)), { zh: true });
    $('.skip', el).onclick = nextStep;
    speak(w.w);
  },
  cloze(st, w, el, foot) {
    el.innerHTML = `<p class="ask">Fill the gap</p><div class="sent big" id="cl">${line(w.s, { hide: w.s.i })}</div><button class="link hint">Show English</button>`;
    $('.hint', el).onclick = e => { const p = document.createElement('p'); p.className = 'en'; p.textContent = w.s.e; e.target.replaceWith(p); };
    choices(el, foot, st.opts, w.w, ok => {
      $('#cl').innerHTML = line(w.s);
      judge(ok, foot, `<span class="en">${esc(w.s.e)}</span><br><span class="en"><b lang="zh-CN">${esc(w.w)}</b> ${esc(w.p)}: ${esc(w.g)}</span>`);
      speak(plain(w.s));
    }, { zh: true });
  },
  build(st, w, el, foot) {
    const s = st.s, picked = [], target = s.t.filter(t => !isPunct(t)).join('');
    el.innerHTML = `<p class="ask">Build the sentence</p><p class="prompt">${esc(s.e)}</p><div class="tray" lang="zh-CN" aria-label="Your sentence"></div><div class="tiles" lang="zh-CN"></div>`;
    const tray = $('.tray', el), tiles = $('.tiles', el);
    const paint = () => {
      const tile = i => `<button data-i="${i}">${esc(s.t[i])}</button>`;
      tray.innerHTML = picked.map(tile).join('');
      tiles.innerHTML = st.tiles.map(i => picked.includes(i) ? `<span class="used">${esc(s.t[i])}</span>` : tile(i)).join('');
      $('.go', foot).disabled = picked.length !== st.tiles.length;
    };
    foot.innerHTML = '<button class="btn go">Check</button>';
    paint();
    tiles.onclick = e => { const b = e.target.closest('button'); if (b) { picked.push(+b.dataset.i); paint(); } };
    tray.onclick = e => { const b = e.target.closest('button'); if (b) { picked.splice(picked.indexOf(+b.dataset.i), 1); paint(); } };
    $('.go', foot).onclick = () => {
      tray.onclick = tiles.onclick = null;
      const ok = picked.map(i => s.t[i]).join('') === target;
      judge(ok, foot, line(s), { override: true });
      speak(plain(s));
    };
  },
  slot(st, w, el, foot) {
    const s = w.s, rest = s.t.map((t, i) => i).filter(i => i !== s.i);
    const gaps = rest.filter(i => !isPunct(s.t[i]));
    const endsWithWord = !s.t.slice(s.i + 1).some(t => !isPunct(t));
    const target = s.t.slice(0, s.i).join('') + '|' + s.t.slice(s.i + 1).join('');
    const btn = i => {
      const left = rest.filter(j => j < i).map(j => s.t[j]).join(''), right = rest.filter(j => j >= i).map(j => s.t[j]).join('');
      return `<button class="put" data-v="${esc(left + '|' + right)}" aria-label="Place here"></button>`;
    };
    const html = [];
    rest.forEach((i, n) => {
      if (!isPunct(s.t[i])) html.push(btn(i));
      else if (n && !isPunct(s.t[rest[n - 1]])) html.push(btn(i));
      html.push(`<span>${esc(s.t[i])}</span>`);
    });
    if (rest.length && !isPunct(s.t[rest.at(-1)])) html.push(btn(s.t.length));
    el.innerHTML = `<p class="ask">Where does this word go?</p><div class="wordhead">${say(w.w)}<h2 lang="zh-CN">${esc(w.w)}</h2></div><p class="prompt">${esc(s.e)}</p><div class="slots" lang="zh-CN">${html.join('')}</div>`;
    const box = $('.slots', el);
    box.onclick = e => {
      const b = e.target.closest('.put'); if (!b) return;
      box.onclick = null; b.textContent = w.w; b.classList.add('on');
      judge(b.dataset.v === target, foot, reveal(s, w), { override: true });
      speak(plain(s));
    };
  },
  grammar(st, w, el, foot) {
    const g = run.lesson.grammar;
    el.innerHTML = `<p class="ask">Grammar</p><h2 class="gram" lang="zh-CN">${esc(g.p)}</h2><p class="note">${esc(g.n)}</p>
      ${g.ex.map(s => `${sentenceBlock(s)}<p class="en">${esc(s.e)}</p>`).join('')}`;
    cont(foot);
  },
  dialogue(st, w, el, foot) {
    const d = run.lesson.dialogue, who = [...new Set(d.map(x => x.w))];
    el.innerHTML = `<p class="ask">Dialogue: listen or read, then answer</p><div class="tools">${canSpeak() ? '<button class="link all">Play all</button>' : ''}<button class="link trans">Show English</button></div>
      <div class="talk">${d.map((x, i) => `<div class="turn w${who.indexOf(x.w) % 3}" data-n="${i}"><b lang="zh-CN">${esc(x.w)}</b>${sentenceBlock(x.s, { mark: -1 })}<p class="en" hidden>${esc(x.s.e)}</p></div>`).join('')}</div>`;
    playAll(el, d.map(x => plain(x.s)));
    cont(foot, 'Answer questions');
  },
  story(st, w, el, foot) {
    const s = run.unit.story;
    el.innerHTML = `<p class="ask">Pit stop. The old teahouse</p><h2 class="gram" lang="zh-CN">${esc(s.zh)}</h2><p class="note">${esc(s.en)}</p>
      <div class="tools">${canSpeak() ? '<button class="link all">Play all</button>' : ''}<button class="link trans">Show English</button></div>
      <div class="tale">${s.p.map((x, i) => `<div class="turn" data-n="${i}">${sentenceBlock(x, { mark: -1 })}<p class="en" hidden>${esc(x.e)}</p></div>`).join('')}</div>`;
    playAll(el, s.p.map(plain));
    cont(foot, 'Answer questions');
  },
  question(st, w, el, foot) {
    const src = st.from === 'story' ? run.unit.story : run.lesson, x = src.qs[st.n];
    const lines = st.from === 'story' ? src.p : src.dialogue.map(d => d.s);
    el.innerHTML = `<p class="ask">Answer from the ${st.from}</p><p class="prompt" lang="zh-CN">${esc(x.q)}</p><details class="again"><summary>Look back at the ${st.from}</summary>${lines.map(s => `<p>${line(s, { mark: -1 })}</p>`).join('')}</details>`;
    choices(el, foot, x.o, x.o[x.a], ok => judge(ok, foot, `<span lang="zh-CN">${esc(x.o[x.a])}</span>`), { zh: true });
  },
  speak(st, w, el, foot) {
    const s = w.s, mic = canListen();
    el.innerHTML = `<p class="ask">Say it aloud</p>${sentenceBlock(s)}<p class="en">${esc(s.e)}</p>${mic ? '<button class="btn mic">Record</button>' : ''}<p class="heard" role="status">${mic ? '' : 'Repeat after the audio, then continue.'}</p>`;
    cont(foot);
    if (!mic) return;
    const out = $('.heard', el), b = $('.mic', el);
    b.onclick = async () => {
      stop(); b.disabled = true; b.textContent = 'Listening…';
      try {
        const want = [...plain(s)].filter(c => !isPunct(c));
        const best = (await listen()).map(h => { const got = [...h].filter(c => !isPunct(c)); return { h, n: common(want, got) }; }).sort((a, z) => z.n - a.n)[0];
        out.textContent = `Heard: ${best.h}. ${best.n} of ${want.length} characters matched.`;
      } catch (e) {
        out.textContent = /not-allowed|service/.test(e) ? 'The microphone is not available here. Repeat after the audio, then continue.' : 'Nothing was heard. Try again a little louder.';
        if (/not-allowed|service/.test(e)) { b.remove(); return; }
      }
      b.disabled = false; b.textContent = 'Record again';
    };
  }
};
// longest common subsequence length
function common(a, b) {
  let row = Array(b.length + 1).fill(0);
  for (const x of a) { const nx = [0]; b.forEach((y, j) => nx.push(x === y ? row[j] + 1 : Math.max(row[j + 1], nx[j]))); row = nx; }
  return row.at(-1);
}
function playAll(el, lines) {
  $('.trans', el).onclick = e => {
    const on = e.target.dataset.on = e.target.dataset.on === '1' ? '0' : '1';
    $$('.turn .en', el).forEach(p => { p.hidden = on !== '1'; });
    e.target.textContent = on === '1' ? 'Hide English' : 'Show English';
  };
  const all = $('.all', el); if (!all) return;
  let token = 0;
  all.onclick = async () => {
    if (all.dataset.on) { token++; delete all.dataset.on; all.textContent = 'Play all'; stop(); $$('.turn.on', el).forEach(t => t.classList.remove('on')); return; }
    const mine = ++token; all.dataset.on = 1; all.textContent = 'Stop';
    for (let i = 0; i < lines.length; i++) {
      if (mine !== token || !el.isConnected) return;
      const t = $(`.turn[data-n="${i}"]`, el);
      t.classList.add('on'); t.scrollIntoView({ block: 'nearest' });
      await speak(lines[i]); t.classList.remove('on');
    }
    if (mine === token) { delete all.dataset.on; all.textContent = 'Play all'; }
  };
}

function finish() {
  stop();
  const now = Date.now(), score = run.asked ? Math.round(100 * run.right / run.asked) : 100;
  const fresh = run.lesson ? run.lesson.words.filter(k => !state.cards[k]) : [];
  fresh.forEach(k => { state.cards[k] = review(null, run.missed.includes(k) ? 2 : 3, now); });
  const best = Math.max(score, state.done[run.id]?.s || 0);
  state.done[run.id] = { t: now, s: best };
  countReview();
  state.resume = null; try { localStorage.removeItem('pomron.resume'); } catch { /* fine */ }
  save(); badge();
  const nx = order[order.indexOf(run.id) + 1], ks = run.lesson ? run.lesson.words : run.missed;
  main.innerHTML = `<div class="play end"><h1>${run.lesson ? 'Lesson done' : 'Pit stop done'}</h1><p class="score">${score}% right first time</p>
    ${fresh.length ? `<p>${fresh.length} words added to your flash cards.</p>` : ''}
    ${ks.length ? `<ul class="recap">${ks.map(k => byKey[k]).map(w => `<li>${say(w.w)}<b lang="zh-CN">${esc(w.w)}</b><span>${esc(w.p)}</span><span>${esc(w.g)}</span>${run.missed.includes(w.k) ? '<em>Missed</em>' : ''}</li>`).join('')}</ul>` : ''}
    <div class="acts">${nx ? `<a class="btn" href="#${nx}">Next: ${esc(where[nx].en)}</a>` : ''}<a class="link" href="#course">Back to course</a></div></div>`;
  scrollTo(0, 0);
}

/* ---------- flash cards ---------- */
const dueCards = () => { const now = Date.now(); return Object.entries(state.cards).filter(([k, c]) => byKey[k] && c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([k]) => k); };
function badge() { const n = dueCards().length, b = $('#due'); b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', n + ' due'); }
let deck = null;
function cardsHome() {
  const due = dueCards(), known = Object.keys(state.cards).filter(k => byKey[k]), stars = Object.keys(state.stars).filter(k => starred(k) && byKey[k]);
  const fresh = words.filter(w => !state.cards[w.k]).length, week = [...Array(14)].map((_, i) => { const t = Date.now() - (13 - i) * 864e5; return [today(t), state.days[today(t)] || 0]; });
  const top = Math.max(10, ...week.map(x => x[1]));
  main.innerHTML = `<div class="wrap cardhome"><h1>Flash cards</h1>
    <div class="deckrow"><button class="deck main" data-d="due" ${due.length ? '' : 'disabled'}><b>${due.length}</b><span>${due.length ? 'due now' : known.length ? 'Nothing due' : 'No cards yet'}</span></button>
    <button class="deck" data-d="new" ${fresh ? '' : 'disabled'}><b>${Math.min(+state.opt.fresh, fresh)}</b><span>new words, without a lesson</span></button>
    <button class="deck" data-d="weak" ${known.length ? '' : 'disabled'}><b>${Math.min(20, known.length)}</b><span>weakest words</span></button>
    <button class="deck" data-d="stars" ${stars.length ? '' : 'disabled'}><b>${stars.length}</b><span>starred words</span></button></div>
    ${!known.length ? '<p>Finishing a lesson adds its words here. You can also start with new words straight away.</p>' : ''}
    <div class="form"><label>Show first <select id="dir"><option value="read">Chinese, recall the meaning</option><option value="recall">English, recall the Chinese</option></select></label>
    <label>Study one theme <select id="th"><option value="">Choose a theme</option>${outline.map(t => `<option value="${t.n}">${esc(t.en)} (${words.filter(w => w.th === t.n && state.cards[w.k]).length} met)</option>`).join('')}</select></label></div>
    <h2>Last 14 days</h2><div class="days" role="img" aria-label="Reviews per day, ${week.reduce((a, x) => a + x[1], 0)} in 14 days">${week.map(([d, n]) => `<div title="${d}: ${n}"><i style="height:${n ? Math.max(4, 100 * n / top) : 1}%"></i><span>${+d.slice(8)}</span></div>`).join('')}</div></div>`;
  $('#dir').value = state.opt.dir;
  $('#dir').onchange = e => setOption('dir', e.target.value);
  const weakest = ks => ks.sort((a, b) => recall(state.cards[a], Date.now()) - recall(state.cards[b], Date.now()));
  $('#th').onchange = e => {
    if (!e.target.value) return;
    const inT = words.filter(w => w.th === +e.target.value).map(w => w.k);
    start([...weakest(inT.filter(k => state.cards[k])), ...inT.filter(k => !state.cards[k])].slice(0, 20));
  };
  $('.deckrow').onclick = e => {
    const d = e.target.closest('.deck')?.dataset.d; if (!d) return;
    start(d === 'due' ? due : d === 'new' ? words.filter(w => !state.cards[w.k]).slice(0, +state.opt.fresh).map(w => w.k) : d === 'weak' ? weakest(known).slice(0, 20) : shuffle(stars));
  };
}
function start(ks) { deck = { q: ks, i: 0, n: 0, again: 0 }; card(); }
function card() {
  stop(); badge();
  if (deck.i >= deck.q.length) {
    main.innerHTML = `<div class="play end"><h1>Review done</h1><p class="score">${deck.n} card${deck.n === 1 ? '' : 's'}, ${deck.again} forgotten</p><div class="acts"><button class="btn back">Back to flash cards</button></div></div>`;
    $('.back').onclick = cardsHome; deck = null; return;
  }
  const w = byKey[deck.q[deck.i]], recallDir = state.opt.dir === 'recall';
  main.innerHTML = `<div class="play"><div class="bar"><button class="x" aria-label="Leave review">✕</button><div class="track"><span style="width:${100 * deck.i / deck.q.length}%"></span></div><span class="count">${deck.q.length - deck.i} left</span></div>
    <div class="flash" id="flash">${recallDir
      ? `<p class="gl">${esc(w.g)} <span class="pos">${esc(pos(w.pos))}</span></p><div class="sent big">${line(w.s, { hide: w.s.i })}</div><p class="en">${esc(w.s.e)}</p>`
      : `<div class="wordhead">${say(w.w)}<h2 lang="zh-CN">${esc(w.w)}</h2></div><div class="sent">${line(w.s)}</div>`}</div>
    <div class="foot" id="foot"><button class="btn go">Show answer</button></div></div>`;
  $('.x').onclick = cardsHome;
  $('.go').onclick = () => {
    $('#flash').innerHTML = `<div class="wordhead">${say(w.w)}<h2 lang="zh-CN">${esc(w.w)}</h2>${starBtn(w.k)}</div><p class="pin">${esc(w.p)}</p><p class="gl">${esc(w.g)} <span class="pos">${esc(pos(w.pos))}</span></p>${sentenceBlock(w.s)}<p class="en">${esc(w.s.e)}</p>`;
    const now = Date.now(), c = state.cards[w.k];
    $('#foot').innerHTML = `<div class="grades">${['Again', 'Hard', 'Good', 'Easy'].map((g, i) => `<button data-g="${i + 1}" class="g${i + 1}"><b>${g}</b><span>${waitLabel(review(c, i + 1, now).due - now)}</span></button>`).join('')}</div>`;
    $('.grades').onclick = e => {
      const g = +e.target.closest('button')?.dataset.g; if (!g || !deck) return;
      state.cards[w.k] = review(state.cards[w.k], g);
      deck.n++; if (g === 1) { deck.again++; deck.q.push(w.k); }
      countReview(); save(); deck.i++; card();
    };
    speak(w.w);
  };
}

/* ---------- word list ---------- */
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f\s'’-]/g, '').toLowerCase();
function wordList() {
  main.innerHTML = `<div class="wrap words"><h1>Words</h1><div class="form"><label>Search <input id="find" type="search" autocomplete="off" placeholder="Hanzi, pinyin or English"></label>
    <label>Show <select id="flt"><option value="">All 1,600</option><option value="met">Met</option><option value="new">Not met yet</option><option value="star">Starred</option></select></label></div><p class="tot" role="status"></p><ul class="list"></ul><button class="link more" hidden>Show more</button></div>`;
  let lim = 100;
  const paint = () => {
    const raw = $('#find').value.trim().toLowerCase(), q = flat(raw), f = $('#flt').value;
    const hit = words.filter(w => (!f || (f === 'star' ? starred(w.k) : !!state.cards[w.k] === (f === 'met'))) && (!raw || w.w.includes(raw) || flat(w.p).startsWith(q) || w.g.toLowerCase().includes(raw)));
    $('.tot').textContent = hit.length + ' words';
    $('.list').innerHTML = hit.slice(0, lim).map(w => `<li><details><summary><b lang="zh-CN">${esc(w.w)}</b><span>${esc(w.p)}</span><span>${esc(w.g)}</span></summary><div>${sentenceBlock(w.s)}<p class="en">${esc(w.s.e)}</p><p>${starBtn(w.k)}<a class="link" href="#${w.l}">Lesson: ${esc(where[w.l].en)}</a></p></div></details></li>`).join('') || '<li class="none">No words match. Try pinyin without tones.</li>';
    $('.more').hidden = hit.length <= lim;
  };
  $('#find').oninput = $('#flt').onchange = () => { lim = 100; paint(); };
  $('.more').onclick = () => { lim += 200; paint(); };
  paint();
}

/* ---------- options ---------- */
function options() {
  main.innerHTML = `<div class="wrap opt"><h1>Options</h1><div class="form col">
    <label>Pinyin <select id="o-pinyin"><option value="tap">Hidden, tap a word to see it</option><option value="on">Always shown</option></select></label>
    <label>Audio speed <select id="o-rate"><option value="0.7">Slow</option><option value="0.9">Normal</option><option value="1.1">Fast</option></select></label>
    <label>New cards per session <select id="o-fresh"><option>10</option><option>15</option><option>20</option><option>30</option></select></label></div>
    <p>${canSpeak() ? '' : 'No Mandarin voice was found on this device, so audio and listening exercises are off. Adding a Chinese voice in your device settings turns them on.'}</p>
    <h2>Your progress</h2><p>${sync.mode === 'account' ? 'Saved to your account and on this device.' : sync.mode === 'browser' ? 'Saved in this browser only. Copy a backup now and then.' : 'This browser is blocking storage. Copy a backup before you close the page.'}</p>
    <p><button class="btn" id="copy">Copy backup</button></p>
    <label>Restore a backup <textarea id="paste" rows="3" placeholder="Paste a backup here"></textarea></label><p><button class="btn ghost2" id="restore">Restore</button> <span id="msg" role="status"></span></p>
    <h2>Sources</h2><p>The word list is the level 5 list of the HSK 3.0 syllabus published in November 2025. Lessons and stories were written for Pomron with AI and have not been checked by a teacher. Tap definitions come from <a href="https://cc-cedict.org/">CC-CEDICT</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p></div>`;
  for (const k of ['pinyin', 'rate', 'fresh']) { const s = $('#o-' + k); s.value = state.opt[k]; s.onchange = () => setOption(k, s.value); }
  const msg = t => { $('#msg').textContent = t; };
  $('#copy').onclick = () => navigator.clipboard.writeText(exportCode()).then(() => msg('Backup copied.'), () => { $('#paste').value = exportCode(); $('#paste').select(); msg('Copy the text from the box.'); });
  $('#restore').onclick = () => { try { importCode($('#paste').value); badge(); msg('Progress restored.'); } catch { msg('That is not a Pomron backup.'); } };
}

/* ---------- shared behaviour ---------- */
document.addEventListener('click', e => {
  const s = e.target.closest('[data-say]'), t = e.target.closest('.tok'), st = e.target.closest('[data-star]');
  if (s) { speak(s.dataset.say, !!s.dataset.slow); return; }
  if (st) { const k = st.dataset.star; state.stars[k] = { on: !starred(k), t: Date.now() }; st.setAttribute('aria-pressed', starred(k)); save(); return; }
  if (e.target.closest('.py')) {
    setOption('pinyin', state.opt.pinyin === 'on' ? 'tap' : 'on');
    $('.py').setAttribute('aria-pressed', state.opt.pinyin === 'on');
    document.body.classList.toggle('pyon', state.opt.pinyin === 'on');
    // rewrite the sentences in place so an answered step stays answered
    $$('.tok').forEach(x => { const on = state.opt.pinyin === 'on', r = document.createElement(on && x.dataset.p ? 'ruby' : 'span'); r.className = x.className; r.dataset.t = x.dataset.t; r.dataset.p = x.dataset.p; r.textContent = x.dataset.t; if (on && x.dataset.p) { const rt = document.createElement('rt'); rt.textContent = x.dataset.p; r.append(rt); } x.replaceWith(r); });
    return;
  }
  if (t) {
    const w = byWord[t.dataset.t], r = t.getBoundingClientRect();
    pop.innerHTML = `<b lang="zh-CN">${esc(t.dataset.t)}</b> <span>${esc(t.dataset.p)}</span><p>${esc(w ? w.g : dict[t.dataset.t] || 'No definition')}</p>${say(t.dataset.t)}`;
    pop.hidden = false;
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8)) + 'px';
    pop.style.top = (r.bottom + pop.offsetHeight + 12 > innerHeight ? Math.max(8, r.top - pop.offsetHeight - 6) : r.bottom + 6) + 'px';
    return;
  }
  if (!e.target.closest('#pop')) pop.hidden = true;
});
addEventListener('scroll', () => { pop.hidden = true; }, { passive: true });
addEventListener('keydown', e => {
  if (e.key === 'Escape') pop.hidden = true;
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !$('.play')) return;
  if (/^[1-4]$/.test(e.key)) {
    const b = $(`.grades [data-g="${e.key}"]`) || $(`.opts:not([data-done]) button[data-i="${e.key - 1}"]`);
    if (b) { e.preventDefault(); b.click(); }
  } else if ((e.key === 'Enter' || e.key === ' ') && !/BUTTON|A|SUMMARY/.test(e.target.tagName)) {
    const b = $('.go:not(:disabled)'); if (b) { e.preventDefault(); b.click(); }
  }
});
function route() {
  stop(); pop.hidden = true; deck = null;
  const h = location.hash.slice(1) || 'course';
  document.body.classList.toggle('playing', !!where[h]);
  $$('#top nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + h));
  scrollTo(0, 0);
  if (where[h]) openLesson(h).catch(fail);
  else ({ cards: cardsHome, words: wordList, options })[h]?.() ?? (['cards', 'words', 'options'].includes(h) || home());
}
const fail = e => { console.error(e); main.innerHTML = '<div class="wrap wait"><p>The course files did not load. Check your connection, then try again.</p><button class="btn" onclick="location.reload()">Try again</button></div>'; };

(async () => {
  [outline, words, dict] = await Promise.all(['data/outline.json', 'data/words.json', 'data/dict.json'].map(getJSON));
  words.forEach(w => { byKey[w.k] = w; byWord[w.w] ||= w; });
  outline.forEach(t => t.units.forEach((u, ui) => {
    u.lessons.forEach(l => { where[l.id] = { t, u: ui, en: l.en, zh: l.zh }; order.push(l.id); });
    where[u.story.id] = { t, u: ui, en: u.story.en, zh: u.story.zh, story: true }; order.push(u.story.id);
  }));
  addEventListener('hashchange', route);
  badge(); route();
  connect(() => { badge(); if (!$('.play')) route(); });
})().catch(fail);
