import { state, save, countReview } from './store.js';
import { review } from './srs.js';
import { speak, stop, canListen, listen, chime, warm } from './audio.js';
import { stepsFor, again, isPunct, EAR } from './exercises.js';
import { icon } from './icons.js';
import { glass } from './glass.js';
import { $, $$, D, main, esc, pos, img, picture, plain, say, slow, starBtn, token, line, glue, sentence, literalBtn, loadTheme, loadStrokes, nodeOf, nodeTitle, after, done, nodeIds, openSheet, closeSheet, hidePop, streak } from './core.js';
import { openDisplay } from './display.js';
import { unitDeck, closeDeck } from './deck.js';

let run = null, live = 0, quietUntil = 0, pct = 0;
const RESUME = 'pomron.resume3', calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const saved = () => { try { return JSON.parse(localStorage.getItem(RESUME) || 'null'); } catch { return null; } };
const forget = () => { try { localStorage.removeItem(RESUME); } catch { /* fine */ } };
export const resumeId = () => saved()?.id;
export const leave = () => { live++; stop(); closeDeck(); run = null; document.body.classList.remove('playing'); };
const fail = () => { main.innerHTML = '<div class="play end"><h1>This lesson didn’t load</h1><p>Check your connection, then try again.</p><div class="acts"><button class="btn" onclick="location.reload()">Try again</button></div></div>'; };
const quiet = () => Date.now() < quietUntil;

export async function openNode(id) {
  const u = D.unit[id.split('.')[0]], node = nodeOf(id), mine = ++live;
  document.body.classList.add('playing');
  if (node.type === 'cards') return unitDeck(u, id, () => finish({ id, u, node, deck: true }));
  main.innerHTML = '<p class="wait">Opening…</p>'; warm(u.id, 'w' + u.th);
  try {
    const [theme, ink] = await Promise.all([loadTheme(u.th), loadStrokes(u.th)]);
    if (mine !== live) return;
    const unit = theme.units.find(x => x.id === u.id), old = saved();
    run = old?.id === id && old.q.length > old.i ? old : { id, i: 0, right: 0, asked: 0, missed: [], q: stepsFor(node.n, unit, D.byKey, { pool: D.words.filter(w => w.th === u.th), audio: !quiet(), strokes: new Set(Object.keys(ink)) }) };
    run.n ||= run.q.length;
    Object.assign(run, { unit, u, node, ink }); pct = 100 * run.i / run.n;
    shell(); draw();
  } catch (e) { console.error(e); if (mine === live) fail(); }
}
function keep() { const { id, q, i, n, right, asked, missed } = run; try { localStorage.setItem(RESUME, JSON.stringify({ id, q, i, n, right, asked, missed })); } catch { /* fine */ } }

/* ---------- the frame: it stays put while the steps slide past ---------- */
function shell() {
  main.innerHTML = `<div class="play"><header class="ptop"><button class="ib quit" aria-label="Leave">${icon('x')}</button>
    <div class="track" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"><i class="burst">${'<b></b>'.repeat(6)}</i></span></div>
    <button class="ib noear" aria-label="I can’t listen now" hidden>${icon('noear')}</button><button class="ib disp" aria-label="Display"><span lang="zh-CN">文</span><i>a</i></button><button class="ib more" aria-label="More">${icon('more')}</button></header><div class="stage"></div></div>`;
  $('.quit').onclick = quit; $('.disp').onclick = openDisplay; $('.more').onclick = menu; $('.noear').onclick = cantListen;
}
function quit() {
  if (!run.i || run.i >= run.q.length) { location.hash = 'learn'; return; }
  const left = run.q.length - run.i;
  openSheet(`<div class="ask2"><div class="prize sm">${img('🥺')}</div><h1>Leaving already?</h1><p>${left < 5 ? `Only ${left} more to go.` : run.i * 2 > run.q.length ? 'You’re over halfway there.' : 'You’re doing well.'} Your place is saved either way.</p><button class="btn wide main stay">Keep going</button><a class="btn soft wide" href="#learn">Leave for now</a></div>`, 'dialog');
  $('.stay').onclick = closeSheet;
}
function menu() {
  openSheet(`<h1 class="mid">${esc(run.node.t)}</h1><ul class="nodes"><li><button class="m1">${icon('list')}<span><b>Words in this unit</b></span>${icon('right')}</button></li><li><button class="m2">${icon('next')}<span><b>Skip this exercise</b></span></button></li><li><button class="m3">${icon('redo')}<span><b>Start this lesson again</b></span></button></li></ul>`);
  $('.m1').onclick = () => openSheet(`<h1 class="mid">Words in this unit</h1><ul class="recap">${D.words.filter(w => w.u === run.u.id).map(recapRow).join('')}</ul>`);
  $('.m2').onclick = next; $('.m3').onclick = () => { closeSheet(); forget(); openNode(run.id); };
}
function cantListen() {
  openSheet(`<div class="ask2"><h1>Can’t listen now?</h1><p>Listening exercises will be skipped, and come back in 15 minutes.</p><button class="btn wide main okq">Skip listening</button><button class="btn soft wide stay">Cancel</button></div>`, 'dialog');
  $('.stay').onclick = closeSheet; $('.okq').onclick = () => { quietUntil = Date.now() + 9e5; stop(); closeSheet(); EAR.has(run.q[run.i].type) ? next() : draw(); };
}
const recapRow = w => `<li><span class="wz">${token(w.w, w.p)}</span><span>${esc(w.g)}</span>${say(w.w)}</li>`;
// one example in a list of examples: an optional mark, the sentence, its audio
const xrow = (s, mark = '') => `<li>${mark}<div>${line(s)}<p class="en">${esc(s.e)}</p></div>${say(plain(s))}</li>`;

function draw() {
  while (quiet() && run.i < run.q.length && EAR.has(run.q[run.i].type)) run.i++;
  if (run.i >= run.q.length) return finish(run);
  keep(); stop(); hidePop();
  const st = run.q[run.i], w = D.byKey[st.k], stage = $('.stage'), old = $('.pane:not(.out)', stage), pane = document.createElement('div');
  bar();
  $('.track').classList.remove('won'); $('.noear').hidden = quiet() || !(EAR.has(st.type) || ['pairs', 'reply'].includes(st.type));
  pane.className = 'pane is-' + st.type; pane.innerHTML = '<div class="step"></div><footer class="foot"></footer>';
  stage.append(pane); scrollTo(0, 0);
  STEPS[st.type](st, w, $('.step', pane), $('.foot', pane)); glass(pane);
  if (st.again) $('.step', pane).insertAdjacentHTML('afterbegin', `<p class="was">${icon('redo')}Previous mistake</p>`);
  if (old) {
    const a = $('.step>.ask:first-child', old), b = $('.step>.ask:first-child', pane), same = a && b && a.textContent === b.textContent;
    old.classList.add('out'); old.inert = true; pane.classList.add('in'); [old, pane].forEach(x => x.classList.toggle('keep', !!same));
    setTimeout(() => old.remove(), calm() ? 0 : 260);
  }
}
function bar(spark) {
  pct = Math.max(pct, 100 * run.i / Math.max(run.n, run.q.length)); if (spark) pct = Math.max(pct, 100 * (run.i + 1) / Math.max(run.n, run.q.length));
  const t = $('.track'); t.setAttribute('aria-valuenow', Math.round(pct)); t.firstChild.style.width = pct + '%';
  if (spark) { const b = $('.burst'); t.classList.add('won'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
}
const next = () => { closeSheet(); run.i++; draw(); };
function cont(foot, label = 'Continue') { foot.innerHTML = `<button class="btn main go">${label}</button>`; $('.go', foot).onclick = next; }

/* ---------- the answer sheet ---------- */
const PRAISE = ['Correct', 'Nicely done', 'Spot on', 'Exactly', 'Well done', 'That’s it'];
// the mark draws itself: a disc, then the stroke
const MARK = ok => `<svg class="tick" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="14"/><path pathLength="1" d="${ok ? 'M8 14.6l4 4 8-8.6' : 'M9.4 9.4l9.2 9.2M18.6 9.4l-9.2 9.2'}"/></svg>`;
// body: [{ s, who }] sentences to show in full, or plain HTML
const full = ls => ls.map(({ s, who }) => `<div class="fl${who || plain(s).length > 12 ? '' : ' big'}">${who ? `<i class="ab">${who}</i>` : ''}<div>${line(s, { mark: -1 })}<p class="en">${esc(s.e)}</p>${ls.length < 2 ? literalBtn(s) : ''}</div>${who ? say(plain(s)) : ''}</div>`).join('');
function judge(ok, foot, body, { retry = true, override = false, title, voice } = {}) {
  const st = run.q[run.i];
  if (!st.again) run.asked++;
  if (ok && !st.again) run.right++;
  if (!ok) {
    if (st.k && !run.missed.includes(st.k)) run.missed.push(st.k);
    if (retry && (st.again || 0) < 2) run.q.push(again(st));
  }
  run.combo = ok ? (run.combo || 0) + 1 : 0;
  chime(ok ? 'yes' : 'no'); if (ok) bar(true);
  foot.className = 'foot result ' + (ok ? 'yes' : 'no');
  foot.innerHTML = `<div class="res" role="status"><div class="rh">${MARK(ok)}<strong>${title || (!ok ? 'Not quite' : [3, 5, 8, 12].includes(run.combo) ? `${run.combo} in a row` : PRAISE[run.i % PRAISE.length])}</strong>${voice ? say(voice) : ''}</div>
    <div class="full">${!ok && !title && body ? '<p class="lab">Correct answer</p>' : ''}${Array.isArray(body) ? full(body) : body || ''}</div></div>
    <div class="rf">${!ok && override ? '<button class="btn soft ovr">Accept my answer</button>' : ''}<button class="btn ${ok ? 'good' : 'main'} go">Continue</button></div>`;
  $('.go', foot).onclick = next; $('.go', foot).focus({ preventScroll: true });
  const o = $('.ovr', foot);
  if (o) o.onclick = () => { if (!st.again) run.right++; if (retry && run.q.at(-1).again) run.q.pop(); run.missed = run.missed.filter(k => k !== st.k); next(); };
  // the sheet must never hide what was answered: make room under the page and bring the answer above the sheet
  const step = $('.step', foot.parentNode), h = foot.offsetHeight, mine = step && ['.typed', '.tray', '.ans', '.gap.good,.gap.bad', '.opts .bad', '.opts .good', '.claim', '.pickd', '.pad'].map(q => $(q, step)).find(Boolean);
  if (step) step.style.paddingBottom = h + 24 + 'px';
  if (mine) { const r = mine.getBoundingClientRect(), over = Math.min(r.bottom - (innerHeight - h - 16), r.top - 72); if (over > 0) scrollBy({ top: over, behavior: calm() ? 'auto' : 'smooth' }); }
  if (voice) speak(voice);
}
const gloss = w => `<div class="gw"><span class="zh" lang="zh-CN">${token(w.w, w.p)}</span><p>${esc(w.g)}</p></div>`;

/* ---------- parts shared by the exercises ---------- */
const pyOf = {};
const wordFace = t => token(t, pyOf[t] || D.byWord[t]?.p || '', 'face');
const learnPinyin = s => s.t.forEach((t, i) => { if (s.p[i]) pyOf[t] = s.p[i]; });
const ask = t => `<h1 class="ask">${t}</h1>`;
// The sound as the centre of the screen: a disc flanked by a waveform that moves only while it plays
const bars = `<span class="bars" aria-hidden="true">${'<i></i>'.repeat(8)}</span>`;
const ears = (text, cls = '') => `<div class="sound ${cls}">${bars}${text ? say(text, 'Play again', 'snd') : `<button class="say snd" aria-label="Play again">${icon('sound')}</button>`}${bars}<button class="say slow pill"${text ? ` data-say="${esc(text)}" data-slow="1"` : ''} aria-label="Play slowly">${icon('slow')}Slower</button></div>`;
const wave = text => `<span class="wave"><button class="say" data-say="${esc(text)}" aria-label="Play">${icon('sound')}</button><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>${slow(text)}</span>`;
// Play from code and light the same button a tap would
const voice = (el, text, sel = '.snd,.wave .say') => { const b = $(sel, el); b?.classList.add('on'); return speak(text).then(() => b?.classList.remove('on')); };
const checkBtn = foot => { foot.innerHTML = '<button class="btn main go" disabled>Check</button>'; return $('.go', foot); };
const kick = t => `<p class="kick">${t}</p>`;

// Pick one, change your mind, then check.
function choices(el, foot, opts, answer, cb, show = esc, cls = '') {
  const box = document.createElement('div'), go = checkBtn(foot); let at = -1;
  box.className = 'opts ' + cls; box.setAttribute('role', 'radiogroup');
  if (cls === 'zhs') box.style.setProperty('--cols', opts.length === 3 ? (opts.some(o => [...String(o)].length > 3) || document.body.matches('.show-py') ? 1 : 3) : 2);
  box.innerHTML = opts.map((o, i) => `<button role="radio" aria-checked="false" data-i="${i}">${show(o)}</button>`).join('');
  el.append(box);
  box.onclick = e => {
    const b = e.target.closest('[data-i]'); if (!b || go.onclick == null) return;
    at = +b.dataset.i; go.disabled = false; $$('[data-i]', box).forEach((x, i) => x.setAttribute('aria-checked', i === at));
    if (b.dataset.voice) speak(b.dataset.voice); else chime('tap');
  };
  go.onclick = () => {
    go.onclick = null; const ok = opts[at] === answer;
    $$('[data-i]', box).forEach((x, i) => { x.disabled = true; const m = opts[i] === answer ? 'good' : i === at ? 'bad' : ''; if (m) { x.classList.add(m); x.insertAdjacentHTML('beforeend', `<i class="mark">${icon(m === 'good' ? 'yes' : 'no')}</i>`); } });
    cb(ok, opts[at]);
  };
  return box;
}

// Word tiles are objects: tap one and it flies to the answer line, leaving a well of its size; tap it there and it goes
// home; drag it along the line and the others make room. `grow` is a bubble whose backdrop follows its new size.
function board(st, host, tiles, { onChange, limit = 99, grow }) {
  const picked = []; let drag = null, locked = false;
  [host, tiles].forEach(x => x.classList.toggle('dense', st.tiles.length > 14));
  tiles.innerHTML = st.tiles.map((t, i) => `<span class="spot"><button class="tile" data-i="${i}">${wordFace(t)}</button></span>`).join('');
  const home = $$('.spot', tiles), btn = home.map(h => h.firstChild);
  const fly = (change, lift = -1) => {
    const was = btn.map(b => b.getBoundingClientRect()), g0 = grow?.getBoundingClientRect(); change(); refold();
    if (!calm()) {
      btn.forEach((b, i) => {
        if (b === drag?.b) return;
        const r = b.getBoundingClientRect(), dx = was[i].left - r.left, dy = was[i].top - r.top; if (Math.abs(dx) + Math.abs(dy) < 1) return;
        const from = `translate(${dx}px,${dy}px)`;
        if (i !== lift) return b.animate([{ transform: from }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,1.2,.5,1)' });
        b.classList.add('air'); // the travelling tile lifts off, crosses above the rest and settles
        b.animate([{ transform: from + ' scale(1)' }, { transform: `translate(${dx * .35}px,${dy * .35}px) scale(1.1)`, offset: .45 }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.3,1.1,.5,1)' }).onfinish = () => b.classList.remove('air');
      });
      const g1 = grow?.getBoundingClientRect();
      if (g0 && (Math.abs(g0.width - g1.width) > 1 || Math.abs(g0.height - g1.height) > 1)) grow.animate([{ transform: `scale(${g0.width / g1.width},${g0.height / g1.height})` }, { transform: 'none' }], { pseudoElement: '::before', duration: 300, easing: 'cubic-bezier(.3,1.2,.5,1)' });
    }
    onChange(picked.map(i => st.tiles[i]));
  };
  // Only when the bank would run under the Check bar: rows of it that are completely used fold away
  const refold = () => {
    home.forEach(h => h.classList.remove('fold'));
    const bar = $('.foot', tiles.closest('.pane'))?.getBoundingClientRect().top ?? innerHeight; if (tiles.getBoundingClientRect().bottom + scrollY <= bar - 8) return;
    const rows = Map.groupBy ? Map.groupBy(home, h => h.offsetTop) : home.reduce((m, h) => m.set(h.offsetTop, [...m.get(h.offsetTop) || [], h]), new Map());
    rows.forEach(r => { if (r.every(h => h.matches('.empty'))) r.forEach(h => h.classList.add('fold')); });
  };
  const put = i => { const b = btn[i], h = home[i]; h.style.width = b.offsetWidth + 'px'; h.style.height = b.offsetHeight + 'px'; h.classList.add('empty'); picked.push(i); host.append(b); };
  const back = i => { picked.splice(picked.indexOf(i), 1); home[i].append(btn[i]); home[i].classList.remove('empty'); };
  host.onclick = tiles.onclick = e => {
    const b = e.target.closest('.tile'); if (!b || locked || drag) return;
    const i = +b.dataset.i;
    if (picked.includes(i)) { chime('tap'); fly(() => back(i), i); } else if (picked.length < limit) { speak(st.tiles[i]); fly(() => put(i), i); }
  };
  // Reorder by dragging inside the answer line. Positions come from layout (offset*), so tiles still gliding don't confuse it.
  const follow = e => { const b = drag.b, h = host.getBoundingClientRect(); b.style.transform = `translate(${e.clientX - h.left - drag.ox - b.offsetLeft}px,${e.clientY - h.top - drag.oy - b.offsetTop}px) scale(1.06)`; };
  host.onpointerdown = e => { const b = e.target.closest('.tile'); if (b && !locked && !e.button) drag = { b, x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; };
  host.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const b = drag.b, h = host.getBoundingClientRect(), x = e.clientX - h.left, y = e.clientY - h.top;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.on = true; drag.ox = drag.x - h.left - b.offsetLeft; drag.oy = drag.y - h.top - b.offsetTop; b.classList.add('held'); try { host.setPointerCapture(e.pointerId); } catch { /* fine */ }
    }
    const next = [...host.children].find(o => o !== b && (y < o.offsetTop - 4 || (y <= o.offsetTop + o.offsetHeight + 4 && x < o.offsetLeft + o.offsetWidth / 2))) || null;
    if (next !== b.nextElementSibling) fly(() => { host.insertBefore(b, next); picked.splice(0, picked.length, ...[...host.children].map(o => +o.dataset.i)); });
    follow(e);
  };
  host.onpointerup = host.onpointercancel = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { b, on } = drag, t = b.style.transform, away = on && e.type === 'pointerup' && e.clientY - host.getBoundingClientRect().bottom > 36;
    if (!on) { drag = null; return; }
    b.style.transform = ''; b.classList.remove('held'); setTimeout(() => { drag = null; }, 0); // the click that follows a drag is not a tap
    if (away) { drag = null; return fly(() => back(+b.dataset.i), +b.dataset.i); }
    if (!calm()) { b.classList.add('air'); b.animate([{ transform: t }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,1.3,.5,1)' }).onfinish = () => b.classList.remove('air'); }
  };
  onChange([]);
  return { lock() { locked = true; btn.forEach(b => { b.disabled = true; }); } };
}
const bare = s => [...s].filter(c => !isPunct(c) && c.trim()).join('');
const kindred = { 它: '他', 她: '他', 您: '你', 哪: '那' };
const same = (a, b) => { const n = s => bare(s).replace(/[它她您]/g, c => kindred[c]); return n(a) === n(b); };

// Characters typed one key at a time into a blank
function keypad(st, w, el, foot, blank, done) {
  const got = [], pad = document.createElement('div'), go = checkBtn(foot); pad.className = 'keys';
  pad.innerHTML = st.keys.map((k, i) => `<button class="key" data-i="${i}" lang="zh-CN">${esc(k)}</button>`).join('') + `<button class="key del" aria-label="Delete">${icon('back')}</button>`;
  el.append(pad);
  const paint = () => { blank.innerHTML = got.map(i => `<span class="ch">${esc(st.keys[i])}</span>`).join('') + '<i class="caret"></i>'; go.disabled = !got.length; $$('.key', pad).forEach((k, i) => { if (k.matches('.del')) k.disabled = !got.length; else { k.classList.toggle('used', got.includes(i)); k.setAttribute('aria-pressed', got.includes(i)); } }); };
  // a used key gives its character back when tapped again
  pad.onclick = e => { const b = e.target.closest('.key'); if (!b) return; const i = +b.dataset.i; if (b.matches('.del')) got.pop(); else if (got.includes(i)) got.splice(got.indexOf(i), 1); else if (got.length > 5) return; else got.push(i); chime('tap'); paint(); };
  go.onclick = () => { pad.onclick = null; const v = got.map(i => st.keys[i]).join(''), ok = v === w.w; blank.className += ok ? ' good' : ' bad'; $('.caret', blank)?.remove(); done(ok); };
  paint();
}

const STEPS = {
  lead(st, w, el, foot) {
    el.innerHTML = `<div class="hero-pic">${picture(run.unit.lead.pic)}</div><div class="intro">${kick(`Unit ${run.u.i + 1}`)}<h1>${esc(run.u.en)}</h1><p class="sub" lang="zh-CN">${esc(run.u.zh)}</p></div><p class="lead">${esc(run.unit.lead.en)}</p>`;
    cont(foot, 'Start');
  },
  // Meeting a word: the character first, its sound, what it means, then the word at work (with a picture when the unit has one for it)
  word(st, w, el, foot) {
    const p = run.unit.pics.flat().find(x => x.s.t.includes(w.w)), s = p ? { ...p.s, i: p.s.t.indexOf(w.w) } : w.s;
    el.innerHTML = `${ask('New word')}<div class="meet"><p class="pin">${esc(w.p)}</p><h2 lang="zh-CN" style="--c:${Math.max(2, [...w.w].length)}"><button data-say="${esc(w.w)}">${esc(w.w)}</button></h2><div class="says">${say(w.w, 'Play audio', 'bigsay')}${slow(w.w)}${starBtn(w.k)}</div>
      <p class="gl">${esc(w.g)}</p><p class="pos">${esc(pos(w.pos))}</p></div>
      <div class="eg">${p ? `<div class="hero-pic">${picture(p.pic, p.hint)}</div>` : ''}<div class="egl"><div>${line(s)}<p class="en">${esc(s.e)}</p>${literalBtn(s)}</div>${say(plain(s))}</div></div>`;
    cont(foot); speak(w.w);
  },
  meaning(st, w, el, foot) {
    el.innerHTML = `${ask('Select the correct meaning')}<div class="stim mid"><div class="hero" lang="zh-CN">${wordFace(w.w)}</div>${say(w.w, 'Play audio', 'snd')}</div>`;
    choices(el, foot, st.opts, w.g, ok => judge(ok, foot, gloss(w) + full([{ s: w.s }]), { voice: w.w })); voice(el, w.w);
  },
  listen(st, w, el, foot) {
    el.innerHTML = `${ask('Select what you hear')}<div class="stim">${ears(w.w)}</div>`;
    choices(el, foot, st.opts, w.w, ok => judge(ok, foot, gloss(w) + full([{ s: w.s }]), { voice: w.w }), o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs'); voice(el, w.w);
  },
  cloze(st, w, el, foot) {
    w.x.forEach((x, i) => { pyOf[x] ||= w.xp[i]; });
    el.innerHTML = `${ask('Complete the sentence')}<div class="stim"><div class="passage" id="cl">${line(w.s, { hide: w.s.i })}<p class="en">${esc(w.s.e)}</p></div></div>`;
    const box = choices(el, foot, st.opts, w.w, ok => { $('#cl', el).innerHTML = `${line(w.s)}<p class="en">${esc(w.s.e)}</p>`; judge(ok, foot, [{ s: w.s }], { voice: plain(w.s) }); }, wordFace, 'zhs');
    $$('[data-i]', box).forEach((b, i) => { b.dataset.voice = st.opts[i]; });
  },
  // Audio on one side, meaning on the other. Matched pairs join up at the end.
  pairs(st, _, el, foot) {
    let sel = null, slips = 0, left = st.ks.length; const mute = quiet(), W = k => D.byKey[k];
    const face = k => `<b lang="zh-CN">${esc(W(k).w)}</b>`;
    el.innerHTML = `${ask('Tap the matching pairs')}<div class="pairs" style="--n:${st.ks.length}">${st.ks.map((k, i) => `<button data-s="l" data-k="${esc(k)}" aria-label="${mute ? esc(W(k).w) : 'Audio ' + (i + 1)}">${mute ? face(k) : `<span class="pp">${icon('sound')}</span>`}</button><button data-s="r" data-k="${esc(st.right[i])}">${esc(W(st.right[i]).g)}</button>`).join('')}</div>`;
    foot.innerHTML = '<button class="btn main go" disabled>Continue</button>';
    $('.pairs', el).onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.s === 'l') speak(W(b.dataset.k).w); else chime('tap');
      if (!sel || sel.dataset.s === b.dataset.s) { sel?.classList.remove('sel'); sel = sel === b ? null : b; sel?.classList.add('sel'); return; }
      const a = sel; sel = null; a.classList.remove('sel');
      if (a.dataset.k !== b.dataset.k) {
        slips++; if (!run.missed.includes(a.dataset.k)) run.missed.push(a.dataset.k); chime('no');
        [a, b].forEach(x => { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 420); }); return;
      }
      [a, b].forEach(x => { x.disabled = true; x.classList.add('good'); if (x.dataset.s === 'l') x.innerHTML = face(x.dataset.k); setTimeout(() => x.classList.replace('good', 'gone'), 620); });
      chime('yes');
      if (--left) return;
      if (!st.again) { run.asked++; if (slips < 2) run.right++; } bar(true);
      setTimeout(() => { if (!el.isConnected) return;
        $('.pairs', el).outerHTML = `<ul class="joined">${st.ks.map((k, i) => `<li style="--d:${i * 60}ms">${say(W(k).w)}<span>${token(W(k).w, W(k).p)}</span><span>${esc(W(k).g)}</span></li>`).join('')}</ul>`;
        $('.go', foot).disabled = false; $('.go', foot).onclick = next; }, calm() ? 50 : 760);
    };
  },
  order(st, w, el, foot) {
    const s = st.s; learnPinyin(s); if (w) w.x.forEach((x, i) => { pyOf[x] ||= w.xp[i]; });
    const pic = st.mode === 'pic', want = s.t.filter(t => !isPunct(t)).join('');
    el.innerHTML = `${ask(pic ? 'Describe the picture' : 'Translate the sentence')}${pic ? `<div class="hero-pic">${picture(run.unit.pics[st.pic[0]][st.pic[1]].pic, st.hint)}</div><p class="hintline">${esc(st.hint)}</p>` : `<div class="qline">${say(plain(s), 'Play the sentence')}<p>${esc(s.e)}</p></div>`}<div class="tray"></div><div class="tiles"></div>`;
    foot.innerHTML = `<button class="round kb" aria-label="Type instead">${icon('keys')}</button><button class="btn main go" disabled>Check</button>`;
    const tray = $('.tray', el), go = $('.go', foot); let now = '';
    const b = board(st, tray, $('.tiles', el), { onChange: ws => { now = ws.join(''); go.disabled = !now; } });
    $('.kb', foot).onclick = () => {
      tray.outerHTML = `<textarea class="typed" rows="2" lang="zh-CN" aria-label="Your sentence" placeholder="Type in Chinese"></textarea>`; $('.tiles', el).remove(); $('.kb', foot).remove();
      const t = $('.typed', el); t.focus(); go.disabled = true; t.oninput = () => { now = t.value; go.disabled = !bare(now); };
      t.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!go.disabled) go.click(); } };
    };
    go.onclick = () => { b.lock(); const t = $('.typed', el), ok = same(now, want); if (t) t.disabled = true; $('.tray', el)?.classList.add(ok ? 'good' : 'bad'); judge(ok, foot, [{ s }], { override: true, voice: plain(s) }); };
  },
  chat(st, _, el, foot) {
    const c = run.unit.chats[st.n]; learnPinyin(c.b);
    el.innerHTML = `${ask('Complete the chat using <mark>all the words</mark>')}<div class="talk">${turn(c.a, c.f[0], 'l')}<div class="turn r"><div class="bub ans"><div class="tray"></div></div><div class="face2">${img(c.f[1], 'av')}</div></div></div><div class="tiles"></div>`;
    const go = checkBtn(foot); let now = [];
    const b = board(st, $('.ans .tray', el), $('.tiles', el), { grow: $('.ans', el), onChange: ws => { now = ws; go.disabled = ws.length !== st.tiles.length; $('.ans', el).classList.toggle('has', !!ws.length); } });
    go.onclick = () => { b.lock(); judge(same(now.join(''), plain(c.b)), foot, [{ s: c.a, who: 'A' }, { s: c.b, who: 'B' }], { override: true }); speak(plain(c.b)); };
    voice(el, plain(c.a), '.face2 .say');
  },
  reply(st, _, el, foot) {
    const c = run.unit.chats[st.n], all = [c.b, ...c.x], text = plain(c.a); st.k ||= c.w[0];
    el.innerHTML = `${ask('Select the correct sentence to complete the dialogue')}<div class="stim"><div class="talk"><div class="turn l"><div class="face2">${img(c.f[0], 'av')}</div><div class="bub">${quiet() ? line(c.a, { mark: -1 }) : wave(text)}</div></div><div class="turn r"><div class="bub ans"><div class="slot"></div></div><div class="face2">${img(c.f[1], 'av')}</div></div></div></div>`;
    const box = choices(el, foot, st.opts, 0, ok => { $('.slot', el).outerHTML = line(c.b, { mark: -1 }); judge(ok, foot, [{ s: c.a, who: 'A' }, { s: c.b, who: 'B' }]); speak(plain(c.b)); }, i => line(all[i], { mark: -1 }), 'long');
    box.addEventListener('click', e => { const b = e.target.closest('[data-i]'), s = $('.slot', el); if (b && s) { s.innerHTML = line(all[st.opts[b.dataset.i]], { mark: -1 }); $('.ans', el).classList.add('has'); } });
    if (!quiet()) voice(el, text);
  },
  hear(st, _, el, foot) {
    const c = run.unit.chats[st.n]; st.k ||= c.w[0];
    el.innerHTML = `${ask('Listen to the recording and answer the question')}<div class="stim">${ears('')}<p class="qq big">${esc(c.q)}</p></div>`;
    const snd = $('.snd', el), live = () => el.isConnected && !foot.matches('.result') && !el.closest('.out');
    const both = async slowly => { snd.classList.add('on'); await speak(plain(c.a), slowly); if (live()) await speak(plain(c.b), slowly); snd.classList.remove('on'); };
    snd.onclick = () => both(false); $('.slow', el).onclick = () => both(true);
    choices(el, foot, st.opts, 0, ok => { judge(ok, foot, [{ s: c.a, who: 'A' }, { s: c.b, who: 'B' }]); }, i => esc(c.o[i]), 'long'); both(false);
  },
  say(st, _, el, foot) {
    const c = run.unit.says[st.n]; st.k ||= c.w[0];
    el.innerHTML = `${ask('Select the correct answer')}<div class="stim"><div class="passage">${line(c.t, { mark: -1 })}</div></div>`;
    choices(el, foot, st.opts, 0, ok => judge(ok, foot, [{ s: c.o[0] }], { voice: plain(c.o[0]) }), i => line(c.o[i], { mark: -1 }), 'long');
    $$('.passage', el).forEach(p => p.insertAdjacentHTML('beforeend', trBtn(c.t.e)));
  },
  note(st, _, el, foot) {
    const c = run.unit.notes[st.n], text = plain(c.s); st.k ||= c.w[0];
    el.innerHTML = `${ask('Read and choose True or False')}<div class="stim"><div class="ticket">${say(text)}<div>${line(c.s, { mark: -1 })}</div></div><div class="claim"><p class="tfq">True or false?</p>${line(c.q, { mark: -1 })}</div></div>`;
    foot.innerHTML = `<div class="tf"><button class="btn" data-a="1">${icon('yes')}True</button><button class="btn" data-a="">${icon('no')}False</button></div>`;
    $('.tf', foot).onclick = e => { const b = e.target.closest('button'); if (!b) return; $('.ticket>div', el).insertAdjacentHTML('beforeend', `<p class="en">${esc(c.s.e)}</p>`); judge(!!b.dataset.a === c.a, foot, [{ s: c.q }], { title: `This statement is ${c.a ? 'true' : 'false'}:` }); };
  },
  type(st, w, el, foot) {
    const i = w.s.i;
    el.innerHTML = `${ask('Type the missing words')}<div class="stim">${ears(plain(w.s), 'sm')}<div class="passage plainp">${line(w.s, { hide: i })}<p class="en">${esc(w.s.e)}</p></div></div>`;
    const blank = $('.gap', el); blank.classList.add('live');
    keypad(st, w, el, foot, blank, ok => judge(ok, foot, [{ s: w.s }], { voice: plain(w.s) })); if (!quiet()) voice(el, plain(w.s));
  },
  spell(st, w, el, foot) {
    el.innerHTML = `${ask('Write this in Chinese')}<div class="stim mid"><p class="qq big">${esc(w.g)}</p><span class="tag">${esc(pos(w.pos))}</span><div class="gap live solo" lang="zh-CN"></div></div>`;
    keypad(st, w, el, foot, $('.solo', el), ok => judge(ok, foot, gloss(w) + full([{ s: w.s }]), { voice: w.w }));
  },
  caption(st, _, el, foot) {
    const set = run.unit.pics[st.set], p = set[st.n];
    el.innerHTML = `${ask('Select the sentence that fits the picture')}<div class="hero-pic">${picture(p.pic, p.hint)}</div>`;
    choices(el, foot, st.opts, st.n, ok => judge(ok, foot, [{ s: p.s }], { voice: plain(p.s) }), i => line(set[i].s, { mark: -1 }), 'long');
  },
  write(st, w, el, foot) {
    el.innerHTML = `${ask('Write the character')}<div class="wordhead"><p class="pin">${esc(w.p)}</p><h2 lang="zh-CN">${[...w.w].map(c => c === st.c ? `<u>${esc(c)}</u>` : esc(c)).join('')}</h2>${say(w.w)}</div><p class="gl center">${esc(w.g)}</p>
      <div class="pad"><svg class="grid" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0v100M0 50h100M0 0l100 100M100 0 0 100"/></svg><div id="ink" aria-label="Writing pad for ${esc(st.c)}"></div></div>`;
    foot.innerHTML = `<button class="round eye" aria-label="Show me the strokes">${icon('eye')}</button><button class="round again" aria-label="Start again">${icon('redo')}</button><button class="btn soft go">Skip</button>`;
    $('.go', foot).onclick = next;
    import('./hanzi-writer.js').then(({ default: HW }) => {
      const box = $('#ink', el); if (!box) return;
      const dark = getComputedStyle(document.body).color, px = box.clientWidth;
      const hw = HW.create(box, st.c, { width: px, height: px, padding: px * .06, charDataLoader: (c, ok) => ok(run.ink[c]), showCharacter: false, showOutline: true, strokeColor: dark, outlineColor: 'rgba(136,136,136,.3)', drawingColor: dark, drawingWidth: 22, highlightColor: '#ba163f', showHintAfterMisses: 2 });
      const quiz = () => hw.quiz({ onComplete: d => { judge(d.totalMistakes < 5, foot, gloss(w), { retry: false }); } });
      quiz();
      $('.eye', foot).onclick = () => { hw.cancelQuiz(); hw.animateCharacter({ onComplete: () => setTimeout(() => { if (box.isConnected && !foot.classList.contains('result')) { hw.hideCharacter(); quiz(); } }, 500) }); };
      $('.again', foot).onclick = () => { hw.cancelQuiz(); hw.hideCharacter({ duration: 0 }); quiz(); };
    }).catch(next);
    speak(w.w);
  },
  // Learn characters: the part that carries the meaning, the part that carries the sound
  char(st, _, el, foot) {
    const c = run.unit.chars[st.n];
    el.innerHTML = `${ask('Learn characters')}<div class="card wordcard"><p class="pin">${esc(c.p)}</p><h2 class="hz" lang="zh-CN">${esc(c.c)}</h2><p class="gl">as in <span lang="zh-CN">${esc(c.w)}</span>, ${esc(D.byKey[c.k].g)}</p><div class="says">${say(c.c)}</div></div>
      <div class="halves"><div class="card"><small>Meaning part</small><b lang="zh-CN">${esc(c.a)}</b><span>${esc(c.ag)}</span></div><i>+</i><div class="card"><small>Sound part</small><b lang="zh-CN">${esc(c.b)}</b><span>${esc(c.bp)}</span></div></div>
      ${c.kin.length ? `<p class="body"><span lang="zh-CN">${esc(c.b)}</span> also gives the sound in ${c.kin.map(x => `<span class="kin">${token(x.c, x.p)}</span>`).join('')}</p>` : ''}`;
    cont(foot); speak(c.c);
  },
  part(st, _, el, foot) {
    const c = run.unit.chars[st.n];
    el.innerHTML = `${ask('Which part hints at the meaning?')}<div class="stim mid"><p class="pin">${esc(c.p)}</p><h2 class="hz" lang="zh-CN">${esc(c.c)}</h2><p class="cap">as in <span lang="zh-CN">${esc(c.w)}</span>, ${esc(D.byKey[c.k].g)}</p></div>`;
    choices(el, foot, st.opts, c.a, ok => judge(ok, foot, `<p><b lang="zh-CN">${esc(c.a)}</b> is ${esc(c.ag)}. <b lang="zh-CN">${esc(c.b)}</b> (${esc(c.bp)}) gives the sound.</p>`), o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs');
  },
  join(st, _, el, foot) {
    const c = run.unit.chars[st.n], got = [];
    el.innerHTML = `${ask('Pick the two parts')}<p class="prompt">${esc(c.p)}, as in <span lang="zh-CN">${esc(c.w.replaceAll(c.c, '□'))}</span>, ${esc(D.byKey[c.k].g)}</p><div class="stim"><div class="halves pickd"><b lang="zh-CN"></b><i>+</i><b lang="zh-CN"></b></div></div><div class="opts zhs">${st.tiles.map((t, i) => `<button data-i="${i}"><b lang="zh-CN">${esc(t)}</b></button>`).join('')}</div>`;
    foot.innerHTML = '<button class="btn main go" disabled>Check</button>';
    const box = $('.opts', el), paint = () => { $$('.pickd b', el).forEach((b, i) => { b.textContent = got[i] == null ? '' : st.tiles[got[i]]; }); $$('button', box).forEach((b, i) => b.classList.toggle('sel', got.includes(i))); $('.go', foot).disabled = got.length !== 2; };
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, at = got.indexOf(i); if (at >= 0) got.splice(at, 1); else if (got.length < 2) got.push(i); else return; chime('tap'); paint(); };
    $('.go', foot).onclick = () => { box.onclick = null; const s = got.map(i => st.tiles[i]); judge(s.includes(c.a) && s.includes(c.b), foot, `<p class="eq" lang="zh-CN">${esc(c.a)} + ${esc(c.b)} = ${esc(c.c)}</p>`); speak(c.c); };
    speak(c.c);
  },
  kin(st, _, el, foot) {
    const c = run.unit.chars[st.n], k = c.kin.find(x => x.c === st.a);
    el.innerHTML = `${ask('Spot the pattern')}<div class="stim mid"><p class="pin">${esc(c.p)}</p><h2 class="hz" lang="zh-CN">${esc(c.c)}</h2><p class="cap">Which character shares its sound part?</p></div>`;
    choices(el, foot, st.opts, st.a, ok => { judge(ok, foot, `<p>Both use <b lang="zh-CN">${esc(c.b)}</b>: <span lang="zh-CN">${esc(c.c)}</span> ${esc(c.p)}, <span lang="zh-CN">${esc(k.c)}</span> ${esc(k.p)}, as in <span lang="zh-CN">${esc(k.w)}</span>.</p>`); speak(k.c); }, o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs');
  },
  grammar(st, _, el, foot) {
    const g = run.unit.lessons[st.n].grammar;
    el.innerHTML = `${kick('Grammar')}<h1 class="pat" lang="zh-CN">${esc(g.p)}</h1><p class="body">${esc(g.n)}</p><ul class="xs card">${g.ex.map(s => xrow(s)).join('')}</ul>`;
    cont(foot);
  },
  talk(st, _, el, foot) {
    const t = run.unit.talks[st.n];
    el.innerHTML = `${kick('Teacher Talk')}<h1 class="ttl">${esc(t.t)}</h1><p class="body">${esc(t.b[0])}</p>
      <ul class="xs card">${t.ex.map(x => xrow(x.s, `<i class="vd ${x.ok ? 'y' : 'n'}" role="img" aria-label="${x.ok ? 'Natural' : 'Not natural'}">${icon(x.ok ? 'yes' : 'no')}</i>`)).join('')}</ul><p class="body">${esc(t.b[1])}</p>`;
    cont(foot, 'Quick check');
  },
  dialogue(st, _, el, foot) {
    const d = run.unit.dialogues[st.n], first = d.l[0].w; let n = 0;
    el.innerHTML = `<div class="intro">${kick('Dialogue')}<h1 class="ttl">${esc(d.en)}</h1>${d.zh ? `<p class="sub" lang="zh-CN">${esc(d.zh)}</p>` : ''}</div><div class="conv"></div>`;
    foot.innerHTML = '<button class="btn soft all">Show all</button><button class="btn main go">Next line</button>';
    const chat = $('.conv', el), go = $('.go', foot);
    const add = talk => {
      const x = d.l[n++], div = document.createElement('div');
      div.className = 'ln' + (x.w === first ? '' : ' me');
      div.innerHTML = `<div class="spk">${img(d.face[x.w], 'av')}<span lang="zh-CN">${esc(x.w)}</span>${say(plain(x.s))}<button class="tr" aria-label="Show English" aria-pressed="false">${icon('literal')}</button></div><div class="bb">${line(x.s, { mark: -1 })}<p class="en">${esc(x.s.e)}</p></div>`;
      chat.append(div); $('.tr', div).onclick = e => e.currentTarget.setAttribute('aria-pressed', div.classList.toggle('open'));
      if (talk) { speak(plain(x.s)); if (n > 1) div.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); }
      if (n === d.l.length) { go.textContent = 'Answer questions'; go.onclick = next; $('.all', foot).remove(); }
    };
    go.onclick = () => add(true);
    $('.all', foot).onclick = () => { while (n < d.l.length) add(false); };
    add(true);
  },
  story(st, _, el, foot) {
    const s = run.unit.story, no = run.u.i + 1; let at = 0, on = 0;
    el.innerHTML = `<div class="hero-pic">${picture(s.pic)}</div><div class="intro">${kick(`<span lang="zh-CN">老茶馆</span> The Old Teahouse · Chapter ${no}`)}<h1 class="ttl">${esc(s.en)}</h1><p class="sub" lang="zh-CN">${esc(s.zh)}</p></div>
      <button class="tr btn small" aria-pressed="false">${icon('literal')}<span>Show English</span></button><div class="tale">${s.p.map((x, i) => `<div class="para" data-n="${i}">${line(x, { mark: -1 })}<p class="en">${esc(x.e)}</p></div>`).join('')}</div>`;
    $('.tr', el).onclick = e => { const o = $('.tale', el).classList.toggle('open'); e.currentTarget.setAttribute('aria-pressed', o); e.currentTarget.lastChild.textContent = o ? 'Hide English' : 'Show English'; };
    foot.innerHTML = `<div class="deckbar"><button class="round b" aria-label="Back one paragraph">${icon('prev')}</button><button class="round pl" aria-label="Play">${icon('play')}</button><button class="round f" aria-label="Forward one paragraph">${icon('next')}</button></div><button class="btn main go">Questions</button>`;
    $('.go', foot).onclick = next;
    const pl = $('.pl', foot), mark = () => $$('.para', el).forEach((p, i) => p.classList.toggle('on', !!on && i === at));
    const play = async () => {
      const mine = ++on; pl.innerHTML = icon('pause'); pl.setAttribute('aria-label', 'Pause');
      while (at < s.p.length) {
        mark(); $(`.para[data-n="${at}"]`, el)?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
        await speak(plain(s.p[at])); if (mine !== on || !el.isConnected) return; at++;
      }
      at = 0; halt();
    };
    const halt = () => { on = 0; stop(); mark(); pl.innerHTML = icon('play'); pl.setAttribute('aria-label', 'Play'); };
    pl.onclick = () => on ? halt() : play();
    $('.b', foot).onclick = () => { at = Math.max(0, at - 1); play(); }; $('.f', foot).onclick = () => { at = Math.min(s.p.length - 1, at + 1); play(); };
  },
  question(st, _, el, foot) {
    const src = st.from === 'talk' ? run.unit.talks[st.n] : st.from === 'story' ? run.unit.story : run.unit.dialogues[st.d], x = st.from === 'talk' ? src.q : src.qs[st.n];
    const back = st.from === 'story' ? src.p : st.from === 'dialogue' ? src.l.map(l => l.s) : null;
    el.innerHTML = `${ask(st.from === 'talk' ? 'Quick check' : 'Answer the question')}<div class="stim"><p class="qq big">${esc(x.q)}</p>${back ? `<button class="lit look">${icon('story')}Look back at the ${st.from}</button>` : ''}</div>`;
    choices(el, foot, x.o, x.o[x.a], ok => judge(ok, foot, `<p class="ans1">${esc(x.o[x.a])}</p>`), o => /[\u4e00-\u9fff]/.test(o) ? `<span class="ozh" lang="zh-CN">${esc(o)}</span>` : esc(o), 'long');
    if (back) $('.look', el).onclick = () => openSheet(`<div class="tale">${back.map(s => `<div class="para">${line(s, { mark: -1 })}</div>`).join('')}</div>`);
  },
  speak(st, w, el, foot) {
    const s = w.s; let mic = canListen();
    el.innerHTML = `${ask('Say it aloud')}<div class="sayit" id="cl">${line(s, { mark: -1 })}<p class="en">${esc(s.e)}</p><div class="says">${say(plain(s))}${slow(plain(s))}</div></div>
      <div class="micz">${mic ? `<button class="orbplay mic" aria-label="Record">${icon('speaking')}</button>` : ''}<p class="heard" role="status">${mic ? 'Listen, then tap and speak.' : 'Listen, then repeat it aloud.'}</p></div>`;
    cont(foot, mic ? 'Skip' : 'I said it'); if (mic) $('.go', foot).classList.replace('main', 'soft'); speak(plain(s));
    if (!mic) return;
    const out = $('.heard', el), b = $('.mic', el);
    b.onclick = async () => {
      stop(); b.disabled = true; b.classList.add('on'); out.textContent = 'Listening…';
      try {
        const want = [...plain(s)].filter(c => !isPunct(c)), best = (await listen()).map(h => hits(want, [...h].filter(c => !isPunct(c)))).sort((a, z) => z.size - a.size)[0];
        let n = 0; $$('#cl .tok').forEach(t => { const cs = [...t.dataset.t]; $('b', t).innerHTML = cs.map(c => `<i class="${best.has(n++) ? 'hit' : 'miss'}">${esc(c)}</i>`).join(''); });
        const pct = Math.round(100 * best.size / want.length); chime(pct >= 80 ? 'yes' : 'no');
        out.textContent = pct >= 80 ? `${pct}% recognised. Clear.` : `${pct}% recognised. Try the orange parts again.`;
        cont(foot);
      } catch (e) {
        const blocked = /not-allowed|service/.test(String(e));
        out.textContent = blocked ? 'The microphone isn’t available here. Repeat it aloud, then continue.' : 'Nothing was heard. Try again a little louder.';
        if (blocked) { b.remove(); cont(foot, 'I said it'); return; }
      }
      b.disabled = false; b.classList.remove('on');
    };
  }
};
// Which expected characters were heard, in order (longest common subsequence)
export function hits(a, b) {
  const T = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const got = new Set();
  for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) { got.add(i++); j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
  return got;
}

const trBtn = e => `<button class="tr2" aria-label="Show English" data-e="${esc(e)}">${icon('literal')}</button>`;
main.addEventListener('click', e => { const b = e.target.closest('.tr2'); if (b) { const p = document.createElement('p'); p.className = 'en'; p.textContent = b.dataset.e; b.replaceWith(p); } });
const turn = (s, face, side) => `<div class="turn ${side}"><div class="face2">${img(face, 'av')}${say(plain(s))}</div><div class="bub">${line(s, { mark: -1 })}</div></div>`;

function complete(id, score) {
  const u = D.unit[id.split('.')[0]], had = nodeIds(u).every(done), old = state.done[id];
  state.done[id] = { ...old, t: Date.now(), s: Math.max(score, old?.s || 0) };
  countReview(); save();
  return !had && nodeIds(u).every(done);
}
export function finish(r) {
  stop(); forget(); hidePop();
  const now = Date.now(), score = r.asked ? Math.round(100 * r.right / r.asked) : 100, id = r.id;
  const taught = r.node.type === 'lesson' ? r.unit.lessons[+r.node.n[1] - 1].words : [], fresh = taught.filter(k => !state.cards[k]);
  fresh.forEach(k => { state.cards[k] = review(null, r.missed.includes(k) ? 2 : 3, now); });
  const medal = complete(id, score), nx = after(id), ks = taught.length ? taught : r.missed || [], same = nx && nx.split('.')[0] === r.u.id, nn = nx && nodeOf(nx);
  const ids = nodeIds(r.u), at = ids.indexOf(id), got = ids.filter(done).length, days = streak();
  const stat = (v, label, unit = '') => `<div><b class="num"><span data-to="${v}">${v}</span>${unit}</b><span>${label}</span></div>`;
  const stats = [r.asked ? stat(score, 'Accuracy', '%') : '', taught.length ? stat(taught.length, taught.length === 1 ? 'New word' : 'New words') : '', stat(days, 'Day streak'), '<div><b class="num">+10</b><span>XP</span></div>'].filter(Boolean).slice(0, 3);
  main.innerHTML = `<div class="play end"><div class="prize">${img(medal ? '🏆' : score >= 90 ? '🎉' : '💪', 'pz')}<i></i><i></i><i></i></div>
    <h1>${medal ? 'Unit complete' : score >= 90 ? 'Sharp work' : `${esc(r.node.t)} complete`}</h1><p class="lead">${medal ? `You earned the ${esc(r.u.en)} medal.` : `${esc(nodeTitle(r.u, r.node))}${r.node.of && !/talk|story/.test(r.node.type) ? ' ' + r.node.of : ''} · ${esc(r.u.en)}`}</p>
    <div class="score">${stats.join('')}</div>
    <div class="stops" role="img" aria-label="${got} of ${ids.length} stops done in this unit">${ids.map((x, i) => `<i class="${i === at ? 'now' : done(x) ? 'on' : x === nx ? 'nx' : ''}"></i>`).join('')}</div><p class="stopl"><span class="num">${got} of ${ids.length}</span> stops in this unit</p>
    ${ks.length ? `<h3>${taught.length ? 'Words you met' : 'Worth another look'}</h3><ul class="recap card">${ks.map(k => D.byKey[k]).filter(Boolean).map(recapRow).join('')}</ul>${taught.length ? '<p class="stopl">They are in your flash cards now.</p>' : ''}` : ''}</div>
    <footer class="foot endf"><a class="btn path" href="#learn" aria-label="Back to the path">${icon('learn')}</a>${nx ? `<a class="btn main go" href="#${nx}">${same ? `Next: ${esc(nn.t)}` : 'Start the next unit'}${icon('right')}</a>` : ''}</footer>`;
  if (!calm()) $$('[data-to]', main).forEach(el => {
    const to = +el.dataset.to, t0 = performance.now() + 380, tick = t => { const k = Math.min(1, Math.max(0, (t - t0) / 700)); el.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
    el.textContent = 0; requestAnimationFrame(tick);
  });
  run = null; scrollTo(0, 0); chime('done');
}
addEventListener('keydown', e => {
  if (!document.body.classList.contains('playing') || e.metaKey || e.ctrlKey || $('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const p = $('.pane:not(.out)') || main;
  if (/^[1-9]$/.test(e.key)) $$('.opts [data-i],.keys .key,.tf button', p)[e.key - 1]?.click();
  if (e.key === 'Backspace') $('.del', p)?.click();
  if (e.key === 'Enter' && !e.target.closest('button,a')) $('.go:not(:disabled)', p)?.click();
  if (e.key === 'Escape' && run && $('#pop').hidden) quit();
});
