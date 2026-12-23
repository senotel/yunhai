import { state, save, countReview } from './store.js';
import { review, recall, waitLabel } from './srs.js';
import { speak, stop, canSpeak, canListen, listen, chime } from './audio.js';
import { stepsFor, isPunct, hasGold } from './exercises.js';
import { icon } from './icons.js';
import { glass } from './glass.js';
import { $, $$, D, main, esc, pos, img, picture, plain, say, slow, starBtn, token, line, glue, sentence, view, loadTheme, loadStrokes, nodeOf, after, done, nodeIds, dueCards, openSheet, closeSheet, paintPinyin, hidePop } from './core.js';

let run = null, live = 0;
const RESUME = 'pomron.resume2';
const saved = () => { try { return JSON.parse(localStorage.getItem(RESUME) || 'null'); } catch { return null; } };
const forget = () => { try { localStorage.removeItem(RESUME); } catch { /* fine */ } };
export const resumeId = () => saved()?.id;
export const leave = () => { live++; stop(); view.gold = false; run = null; document.body.classList.remove('playing'); };
const fail = () => { main.innerHTML = '<div class="play end"><h1>This lesson didn’t load</h1><p>Check your connection, then try again.</p><div class="acts"><button class="btn" onclick="location.reload()">Try again</button></div></div>'; };

export async function openNode(hash) {
  const gold = hash.endsWith('.gold'), id = gold ? hash.slice(0, -5) : hash, u = D.unit[id.split('.')[0]], node = nodeOf(id), mine = ++live;
  document.body.classList.add('playing');
  if (node.type === 'cards') return deckFor(u, id);
  main.innerHTML = '<p class="wait">Opening…</p>';
  try {
    const [theme, ink] = await Promise.all([loadTheme(u.th), loadStrokes(u.th)]);
    if (mine !== live) return;
    const unit = theme.units.find(x => x.id === u.id), old = saved();
    run = old?.id === hash && old.q.length > old.i ? old : { id: hash, i: 0, right: 0, asked: 0, missed: [],
      q: stepsFor(node.n, unit, D.byKey, { pool: D.words.filter(w => w.th === u.th), audio: canSpeak(), strokes: new Set(Object.keys(ink)), gold }) };
    Object.assign(run, { unit, u, node, ink, node_id: id, gold });
    view.gold = gold;
    draw();
  } catch (e) { console.error(e); if (mine === live) fail(); }
}
function keep() { const { id, q, i, right, asked, missed } = run; try { localStorage.setItem(RESUME, JSON.stringify({ id, q, i, right, asked, missed })); } catch { /* fine */ } }

const frame = (pct, extra) => `<div class="play"><header class="ptop"><a class="round lens" href="#learn" aria-label="Leave">${icon('x')}</a>
  <div class="track" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="width:${pct}%"></span></div>${extra}</header>
  <div class="step" id="step"></div><footer class="foot" id="foot"></footer></div>`;

function draw() {
  if (run.i >= run.q.length) return finish();
  keep(); stop(); hidePop();
  const st = run.q[run.i], w = D.byKey[st.k];
  main.innerHTML = frame(100 * run.i / run.q.length, run.gold ? `<span class="goldtag">${icon('crown')}Gold</span>` : '<button class="round lens pybtn" aria-label="Show pinyin"><span lang="zh-CN">拼</span></button>');
  main.firstChild.classList.add('is-' + st.type);
  const el = $('#step'), foot = $('#foot');
  STEPS[st.type](st, w, el, foot);
  paintPinyin(); glass(main); scrollTo(0, 0);
}
const next = () => { closeSheet(); run.i++; draw(); };
function cont(foot, label = 'Continue', tip) {
  foot.innerHTML = `${tip ? tipBtn : ''}<button class="btn go">${label}</button>`;
  $('.go', foot).onclick = next; if (tip) bindTip(foot, tip);
}
// The tip: word use and the grammar behind it, one tap away on every exercise
const tipBtn = `<button class="round tip" aria-label="Tip">${icon('tip')}</button>`;
function bindTip(foot, w) {
  const b = $('.tip', foot); if (!b) return;
  b.onclick = () => {
    const les = run.unit.lessons.findIndex(l => l.words.includes(w.k)), g = les >= 0 && (run.unit.lessons[les].grammar || run.unit.lessons[les ^ 1].grammar);
    openSheet(`<div class="wordhead"><h2 lang="zh-CN">${esc(w.w)}</h2>${say(w.w)}${starBtn(w.k)}</div><p class="pin">${esc(w.p)}</p><p class="gl">${esc(w.g)} <span class="pos">${esc(pos(w.pos))}</span></p>
      ${g ? `<h3>Grammar in this lesson</h3><p class="pat" lang="zh-CN">${esc(g.p)}</p><p>${esc(g.n)}</p>${g.ex.map(s => sentence(s)).join('')}` : ''}`);
  };
}

// The result card. Missed items come round again before the end.
function judge(ok, foot, html, { retry = true, override = false, w } = {}) {
  const st = run.q[run.i];
  if (!st.again) run.asked++;
  if (ok && !st.again) run.right++;
  if (!ok) {
    if (st.k && !run.missed.includes(st.k)) run.missed.push(st.k);
    if (retry && (st.again || 0) < 2) run.q.push({ ...st, again: (st.again || 0) + 1 });
  }
  chime(ok);
  foot.className = 'foot result ' + (ok ? 'yes' : 'no');
  foot.innerHTML = `<div class="res" role="status"><strong>${ok ? 'Correct' : 'Not quite'}</strong><div>${html || ''}</div></div>
    <div class="rowbtn">${w ? tipBtn : ''}${!ok && override ? '<button class="btn soft ovr">Mine works too</button>' : ''}<button class="btn go">Continue</button></div>`;
  if (w) bindTip(foot, w);
  $('.go', foot).onclick = next;
  const o = $('.ovr', foot);
  if (o) o.onclick = () => { if (!st.again) run.right++; if (retry) run.q.pop(); run.missed = run.missed.filter(k => k !== st.k); next(); };
}
const gloss = w => `<p class="en"><b lang="zh-CN">${esc(w.w)}</b> ${esc(w.p)} · ${esc(w.g)}</p>`;
const reveal = (s, w) => { const g = view.gold; view.gold = false; const h = `${line(s)}<p class="en">${esc(s.e)}</p>${w ? gloss(w) : ''}`; view.gold = g; return h; };

function choices(el, opts, answer, cb, show = esc, cls = '') {
  const box = document.createElement('div');
  box.className = 'opts ' + cls;
  box.innerHTML = opts.map((o, i) => `<button data-i="${i}">${show(o)}</button>`).join('');
  el.append(box);
  box.onclick = e => {
    const b = e.target.closest('button');
    if (!b || box.dataset.done) return;
    box.dataset.done = 1;
    const ok = opts[b.dataset.i] === answer;
    $$('button', box).forEach((x, i) => { x.disabled = true; if (opts[i] === answer) x.classList.add('good'); });
    if (!ok) b.classList.add('bad');
    cb(ok);
  };
}
const pyOf = {};
const wordFace = t => { const p = D.byWord[t]?.p || pyOf[t] || ''; return token(t, p, 'face'); };
const learnPinyin = s => s.t.forEach((t, i) => { if (s.p[i]) pyOf[t] ||= s.p[i]; });
const ask = t => `<p class="ask">${t}</p>`;

const STEPS = {
  lead(st, w, el, foot) {
    el.innerHTML = `<div class="hero-pic">${picture(run.unit.lead.pic)}</div><h1>${esc(run.u.en)}</h1><p class="lead">${esc(run.unit.lead.en)}</p>`;
    cont(foot, 'Let’s go');
  },
  word(st, w, el, foot) {
    el.innerHTML = `${ask('New word')}<div class="card wordcard"><p class="pin">${esc(w.p)}</p><h2 lang="zh-CN">${esc(w.w)}</h2><p class="gl">${esc(w.g)}</p><p class="pos">${esc(pos(w.pos))}</p>
      <div class="says">${say(w.w)}${slow(w.w)}${starBtn(w.k)}</div></div>${sentence(w.s, { slow: true })}`;
    cont(foot, 'Continue', w); speak(w.w);
  },
  meaning(st, w, el, foot) {
    el.innerHTML = `${ask('What does this mean?')}<div class="wordhead big">${wordFace(w.w)}${say(w.w)}</div>`;
    choices(el, st.opts, w.g, ok => { judge(ok, foot, reveal(w.s, w), { w }); speak(w.w); });
    speak(w.w);
  },
  listen(st, w, el, foot) {
    el.innerHTML = `${ask('Which word do you hear?')}<div class="ears"><button class="orbplay" data-say="${esc(w.w)}" aria-label="Play again">${icon('sound')}</button>${slow(w.w)}</div>`;
    choices(el, st.opts, w.w, ok => judge(ok, foot, reveal(w.s, w), { w }), o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs');
    foot.innerHTML = '<button class="btn soft skip">Can’t listen now</button>'; $('.skip', foot).onclick = next;
    speak(w.w);
  },
  cloze(st, w, el, foot) {
    w.x.forEach((x, i) => { pyOf[x] ||= w.xp[i]; });
    el.innerHTML = `${ask('Complete the sentence')}<div class="card big" id="cl">${line(w.s, { hide: w.s.i })}<p class="en">${esc(w.s.e)}</p></div>`;
    choices(el, st.opts, w.w, ok => { $('#cl').innerHTML = `${line(w.s)}<p class="en">${esc(w.s.e)}</p>`; judge(ok, foot, gloss(w), { w }); speak(plain(w.s)); }, wordFace, 'zhs');
  },
  match(st, _, el, foot) {
    const ws = st.ks.map(k => D.byKey[k]), left = ws.map(w => w.k), right = [...left].sort(() => Math.random() - .5);
    let sel = null, slips = 0, left_n = ws.length;
    el.innerHTML = `${ask('Tap the pairs')}<div class="match"><div>${left.map(k => `<button data-s="l" data-k="${esc(k)}">${wordFace(D.byKey[k].w)}</button>`).join('')}</div><div>${right.map(k => `<button data-s="r" data-k="${esc(k)}">${esc(D.byKey[k].g)}</button>`).join('')}</div></div>`;
    $('.match', el).onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.s === 'l') speak(D.byKey[b.dataset.k].w);
      if (!sel || sel.dataset.s === b.dataset.s) { sel?.classList.remove('sel'); sel = sel === b ? null : b; sel?.classList.add('sel'); return; }
      const a = sel; sel = null; a.classList.remove('sel');
      if (a.dataset.k === b.dataset.k) {
        [a, b].forEach(x => { x.classList.add('good'); x.disabled = true; });
        if (!--left_n) judge(slips < 2, foot, slips ? `${slips} mismatch${slips > 1 ? 'es' : ''} on the way.` : '', { retry: false });
      } else {
        slips++; if (!run.missed.includes(a.dataset.k)) run.missed.push(a.dataset.k);
        [a, b].forEach(x => { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 450); });
      }
    };
  },
  build(st, w, el, foot) {
    const s = st.s, picked = []; learnPinyin(s); if (w) { pyOf[w.w] ||= w.p; w.x.forEach((x, i) => { pyOf[x] ||= w.xp[i]; }); }
    const blanks = s.t.map((_, i) => i).filter(i => !isPunct(s.t[i]) && !st.fixed.includes(i));
    const head = { en: `${ask(st.fixed.length ? 'Fill in the missing words' : 'Say this in Chinese')}<p class="prompt">${esc(s.e)}</p>`,
      ear: `${ask('Write what you hear')}<div class="ears"><button class="orbplay" data-say="${esc(plain(s))}" aria-label="Play again">${icon('sound')}</button>${slow(plain(s))}</div>`,
      pic: `${ask('Make a sentence for the picture')}${st.pic ? `<div class="hero-pic">${picture(run.unit.pics[st.pic[0]][st.pic[1]].pic, st.hint)}</div>` : ''}<p class="hintline">${esc(st.hint)}</p>` }[st.mode];
    el.innerHTML = `${head}<div class="tray" aria-label="Your sentence"></div><div class="tiles"></div>`;
    const tray = $('.tray', el), tiles = $('.tiles', el), tile = (i, where) => `<button class="tile" data-${where}="${i}">${wordFace(st.tiles[i])}</button>`;
    const paint = () => {
      let n = 0;
      tray.innerHTML = glue(s.t, s.t.map((t, i) => {
        if (isPunct(t)) return st.fixed.length ? `<span class="pu" lang="zh-CN">${esc(t)}</span>` : '';
        if (st.fixed.includes(i)) return token(t, s.p[i]);
        const p = picked[n++];
        return p == null ? (st.fixed.length ? '<span class="hole"></span>' : '') : tile(p, 'x');
      }));
      tiles.innerHTML = st.tiles.map((t, i) => picked.includes(i) ? `<span class="tile used" aria-hidden="true">${wordFace(t)}</span>` : tile(i, 'i')).join('');
      $('.go', foot).disabled = picked.length !== blanks.length;
    };
    foot.innerHTML = `${w ? tipBtn : ''}<button class="btn go">Check</button>`; if (w) bindTip(foot, w);
    paint();
    tiles.onclick = e => { const b = e.target.closest('button'); if (b && picked.length < blanks.length) { picked.push(+b.dataset.i); paint(); } };
    tray.onclick = e => { const b = e.target.closest('button'); if (b) { picked.splice(picked.indexOf(+b.dataset.x), 1); paint(); } };
    $('.go', foot).onclick = () => {
      tray.onclick = tiles.onclick = null; $$('button', el).forEach(b => { if (b.classList.contains('tile')) b.disabled = true; });
      const ok = picked.map(i => st.tiles[i]).join('') === blanks.map(i => s.t[i]).join('');
      judge(ok, foot, reveal(s), { override: st.mode !== 'ear', w }); speak(plain(s));
    };
    if (st.mode === 'ear') speak(plain(s));
  },
  caption(st, _, el, foot) {
    const set = run.unit.pics[st.set], p = set[st.n];
    el.innerHTML = `${ask('Which sentence fits the picture?')}<div class="hero-pic">${picture(p.pic, p.hint)}</div>`;
    choices(el, st.opts, st.n, ok => { judge(ok, foot, `<p class="en">${esc(p.s.e)}</p>`); speak(plain(p.s)); }, i => line(set[i].s, { mark: -1 }), 'long');
  },
  slot(st, w, el, foot) {
    const s = w.s, rest = s.t.map((t, i) => i).filter(i => i !== s.i), target = s.t.slice(0, s.i).join('') + '|' + s.t.slice(s.i + 1).join('');
    const btn = i => `<button class="put" data-v="${esc(rest.filter(j => j < i).map(j => s.t[j]).join('') + '|' + rest.filter(j => j >= i).map(j => s.t[j]).join(''))}" aria-label="Place here"></button>`;
    const out = [];
    rest.forEach((i, n) => {
      if (!isPunct(s.t[i]) || (n && !isPunct(s.t[rest[n - 1]]))) out.push(btn(i));
      out.push(isPunct(s.t[i]) ? `<span class="pu">${esc(s.t[i])}</span>` : token(s.t[i], s.p[i]));
    });
    if (rest.length && !isPunct(s.t[rest.at(-1)])) out.push(btn(s.t.length));
    el.innerHTML = `${ask('Where does this word go?')}<div class="wordhead big">${wordFace(w.w)}${say(w.w)}</div><p class="prompt">${esc(s.e)}</p><div class="card slots" lang="zh-CN">${out.join('')}</div>`;
    const box = $('.slots', el);
    box.onclick = e => {
      const b = e.target.closest('.put'); if (!b) return;
      box.onclick = null; b.innerHTML = wordFace(w.w); b.classList.add('on');
      judge(b.dataset.v === target, foot, reveal(s, w), { override: true, w }); speak(plain(s));
    };
  },
  write(st, w, el, foot) {
    el.innerHTML = `${ask('Write the character')}<div class="wordhead"><p class="pin">${esc(w.p)}</p><h2 lang="zh-CN">${[...w.w].map(c => c === st.c ? `<u>${esc(c)}</u>` : esc(c)).join('')}</h2>${say(w.w)}</div><p class="gl center">${esc(w.g)}</p>
      <div class="pad"><svg class="grid" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0v100M0 50h100M0 0l100 100M100 0 0 100"/></svg><div id="ink" aria-label="Writing pad for ${esc(st.c)}"></div></div>`;
    foot.innerHTML = `<button class="round eye" aria-label="Show me the strokes">${icon('eye')}</button><button class="round again" aria-label="Start again">${icon('redo')}</button><button class="btn soft go">Skip</button>`;
    $('.go', foot).onclick = next;
    import('./hanzi-writer.js').then(({ default: HW }) => {
      const box = $('#ink'); if (!box) return;
      const dark = getComputedStyle(document.body).color, px = box.clientWidth;
      const hw = HW.create(box, st.c, { width: px, height: px, padding: px * .06, charDataLoader: (c, ok) => ok(run.ink[c]), showCharacter: false, showOutline: true, strokeColor: dark, outlineColor: 'rgba(136,136,136,.3)', drawingColor: dark, drawingWidth: 22, highlightColor: '#ba163f', showHintAfterMisses: 2 });
      const quiz = () => hw.quiz({ onComplete: d => { judge(d.totalMistakes < 5, foot, gloss(w), { retry: false, w }); } });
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
    cont(foot, 'Continue', D.byKey[c.k]); speak(c.c);
  },
  part(st, _, el, foot) {
    const c = run.unit.chars[st.n];
    el.innerHTML = `${ask('Which part hints at the meaning?')}<div class="wordhead"><h2 class="hz" lang="zh-CN">${esc(c.c)}</h2></div><p class="gl center">${esc(c.p)}, as in <span lang="zh-CN">${esc(c.w)}</span>, ${esc(D.byKey[c.k].g)}</p>`;
    choices(el, st.opts, c.a, ok => judge(ok, foot, `<p><b lang="zh-CN">${esc(c.a)}</b> is ${esc(c.ag)}. <b lang="zh-CN">${esc(c.b)}</b> (${esc(c.bp)}) gives the sound.</p>`), o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs');
  },
  join(st, _, el, foot) {
    const c = run.unit.chars[st.n], got = [];
    el.innerHTML = `${ask('Pick the two parts')}<p class="prompt">${esc(c.p)}, as in <span lang="zh-CN">${esc(c.w.replaceAll(c.c, '□'))}</span>, ${esc(D.byKey[c.k].g)}</p><div class="halves pickd"><b lang="zh-CN"></b><i>+</i><b lang="zh-CN"></b></div><div class="opts zhs">${st.tiles.map((t, i) => `<button data-i="${i}"><b lang="zh-CN">${esc(t)}</b></button>`).join('')}</div>`;
    foot.innerHTML = '<button class="btn go" disabled>Check</button>';
    const box = $('.opts', el), paint = () => { $$('.pickd b', el).forEach((b, i) => { b.textContent = got[i] == null ? '' : st.tiles[got[i]]; }); $$('button', box).forEach((b, i) => b.classList.toggle('sel', got.includes(i))); $('.go', foot).disabled = got.length !== 2; };
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, at = got.indexOf(i); if (at >= 0) got.splice(at, 1); else if (got.length < 2) got.push(i); paint(); };
    $('.go', foot).onclick = () => { box.onclick = null; const s = got.map(i => st.tiles[i]); judge(s.includes(c.a) && s.includes(c.b), foot, `<p class="eq" lang="zh-CN">${esc(c.a)} + ${esc(c.b)} = ${esc(c.c)}</p>`); speak(c.c); };
    speak(c.c);
  },
  kin(st, _, el, foot) {
    const c = run.unit.chars[st.n], k = c.kin.find(x => x.c === st.a);
    el.innerHTML = `${ask('Spot the pattern')}<p class="prompt">Which character shares its sound part with <span lang="zh-CN">${esc(c.c)}</span>?</p>`;
    choices(el, st.opts, st.a, ok => { judge(ok, foot, `<p>Both use <b lang="zh-CN">${esc(c.b)}</b>: <span lang="zh-CN">${esc(c.c)}</span> ${esc(c.p)}, <span lang="zh-CN">${esc(k.c)}</span> ${esc(k.p)}, as in <span lang="zh-CN">${esc(k.w)}</span>.</p>`); speak(k.c); }, o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs');
  },
  grammar(st, _, el, foot) {
    const g = run.unit.lessons[st.n].grammar;
    el.innerHTML = `${ask('Grammar')}<div class="card"><h2 class="pat" lang="zh-CN">${esc(g.p)}</h2><p>${esc(g.n)}</p></div>${g.ex.map(s => sentence(s, { slow: true })).join('')}`;
    cont(foot);
  },
  talk(st, _, el, foot) {
    const t = run.unit.talks[st.n];
    el.innerHTML = `<div class="teacher">${ask('Teacher Talk')}</div><h1 class="ttl">${esc(t.t)}</h1><p class="body">${esc(t.b[0])}</p>
      <div class="exs">${t.ex.map(x => `<div class="${x.ok ? 'okx' : 'nox'}"><i class="mk" aria-label="${x.ok ? 'Natural' : 'Not natural'}">${icon(x.ok ? 'check' : 'x')}</i>${sentence(x.s)}</div>`).join('')}</div><p class="body">${esc(t.b[1])}</p>`;
    cont(foot, 'Quick check');
  },
  dialogue(st, _, el, foot) {
    const d = run.unit.dialogues[st.n], first = d.l[0].w; let n = 0;
    el.innerHTML = `${ask('Dialogue')}<h1 class="ttl">${esc(d.en)}</h1><div class="chat"></div>`;
    foot.innerHTML = '<button class="btn soft all">Show all</button><button class="btn go">Next line</button>';
    const chat = $('.chat', el), go = $('.go', foot);
    const add = talk => {
      const x = d.l[n++], div = document.createElement('div');
      div.className = 'turn' + (x.w === first ? '' : ' me');
      div.innerHTML = `<div class="who">${img(d.face[x.w], 'av')}<span lang="zh-CN">${esc(x.w)}</span></div><div class="bubble">${line(x.s, { mark: -1 })}<p class="en">${esc(x.s.e)}</p><div class="says">${say(plain(x.s))}<button class="tr">English</button></div></div>`;
      chat.append(div); $('.tr', div).onclick = () => div.classList.toggle('open');
      if (talk) { speak(plain(x.s)); div.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
      if (n === d.l.length) { go.textContent = 'Answer questions'; go.onclick = next; $('.all', foot).remove(); }
    };
    go.onclick = () => add(true);
    $('.all', foot).onclick = () => { while (n < d.l.length) add(false); };
    add(true);
  },
  story(st, _, el, foot) {
    const s = run.unit.story, no = run.u.i + 1; let at = 0, on = 0;
    el.innerHTML = `<div class="hero-pic">${picture(s.pic)}</div>${ask(`老茶馆 The Old Teahouse · Chapter ${no}`)}<h1 class="ttl">${esc(s.en)}</h1><p class="sub" lang="zh-CN">${esc(s.zh)}</p>
      <button class="tr btn soft">Show English</button><div class="tale">${s.p.map((x, i) => `<div class="para" data-n="${i}">${line(x, { mark: -1 })}<p class="en">${esc(x.e)}</p></div>`).join('')}</div>`;
    $('.tr', el).onclick = e => { const o = $('.tale', el).classList.toggle('open'); e.target.textContent = o ? 'Hide English' : 'Show English'; };
    foot.innerHTML = `${canSpeak() ? `<div class="deckbar"><button class="round b" aria-label="Back one paragraph">${icon('prev')}</button><button class="round pl" aria-label="Play">${icon('play')}</button><button class="round f" aria-label="Forward one paragraph">${icon('next')}</button></div>` : ''}<button class="btn go">Questions</button>`;
    $('.go', foot).onclick = next;
    if (!canSpeak()) return;
    const pl = $('.pl', foot), mark = () => $$('.para', el).forEach((p, i) => p.classList.toggle('on', !!on && i === at));
    const play = async () => {
      const mine = ++on; pl.innerHTML = icon('pause'); pl.setAttribute('aria-label', 'Pause');
      while (at < s.p.length) {
        mark(); $(`.para[data-n="${at}"]`, el)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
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
    el.innerHTML = `${ask(st.from === 'talk' ? 'Quick check' : `About the ${st.from}`)}<h1 class="ttl q">${esc(x.q)}</h1>`;
    choices(el, x.o, x.o[x.a], ok => judge(ok, foot, `<p>${esc(x.o[x.a])}</p>`), esc, 'long');
    if (back) { foot.innerHTML = `<button class="btn soft look">Look back at the ${st.from}</button>`; $('.look', foot).onclick = () => openSheet(`<div class="tale">${back.map(s => `<div class="para">${line(s, { mark: -1 })}</div>`).join('')}</div>`); }
  },
  speak(st, w, el, foot) {
    const s = w.s; let mic = canListen();
    el.innerHTML = `${ask('Say it aloud')}<div class="card big" id="cl">${line(s, { mark: -1 })}<p class="en">${esc(s.e)}</p><div class="says">${say(plain(s))}${slow(plain(s))}</div></div>
      <p class="heard" role="status">${mic ? 'Listen, then tap and speak.' : 'Listen, then repeat it aloud.'}</p>${mic ? `<div class="ears"><button class="orbplay mic" aria-label="Record">${icon('speaking')}</button></div>` : ''}`;
    cont(foot, mic ? 'Skip' : 'I said it'); if (mic) $('.go', foot).classList.add('soft'); speak(plain(s));
    if (!mic) return;
    const out = $('.heard', el), b = $('.mic', el);
    b.onclick = async () => {
      stop(); b.disabled = true; b.classList.add('on'); out.textContent = 'Listening…';
      try {
        const want = [...plain(s)].filter(c => !isPunct(c)), best = (await listen()).map(h => hits(want, [...h].filter(c => !isPunct(c)))).sort((a, z) => z.size - a.size)[0];
        let n = 0; $$('#cl .tok').forEach(t => { const cs = [...t.dataset.t]; $('b', t).innerHTML = cs.map(c => `<i class="${best.has(n++) ? 'hit' : 'miss'}">${esc(c)}</i>`).join(''); });
        const pct = Math.round(100 * best.size / want.length); chime(pct >= 80);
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

function complete(id, score, gold) {
  const u = D.unit[id.split('.')[0]], had = nodeIds(u).every(done), old = state.done[id];
  state.done[id] = { t: Date.now(), s: Math.max(score, old?.s || 0), ...(gold || old?.g ? { g: 1 } : {}) };
  countReview(); save();
  return !had && nodeIds(u).every(done);
}
function finish() {
  stop(); forget();
  const now = Date.now(), score = run.asked ? Math.round(100 * run.right / run.asked) : 100, id = run.node_id;
  const taught = run.node.type === 'lesson' ? run.unit.lessons[+run.node.n[1] - 1].words : [], fresh = taught.filter(k => !state.cards[k]);
  fresh.forEach(k => { state.cards[k] = review(null, run.missed.includes(k) ? 2 : 3, now); });
  const medal = complete(id, score, run.gold), nx = after(id), ks = taught.length ? taught : run.missed, wasGold = run.gold;
  view.gold = false;
  main.innerHTML = `<div class="play end"><div class="prize">${img(medal ? '🏆' : wasGold ? '🥇' : score >= 90 ? '🎉' : '💪', 'pz')}</div>
    <h1>${medal ? 'Unit complete' : wasGold ? 'Gold earned' : score >= 90 ? 'Beautifully done' : 'Done'}</h1><p class="lead">${medal ? `You earned the ${esc(run.u.en)} medal. Take the pit stop next.` : `${run.asked ? score + '% right first time. ' : ''}+${wasGold ? 15 : 10} XP`}</p>
    ${ks.length ? `<h3>${taught.length ? 'Added to your flash cards' : 'Worth another look'}</h3><ul class="recap card">${ks.map(k => D.byKey[k]).map(w => `<li><span class="wz">${token(w.w, w.p)}</span><span>${esc(w.g)}</span>${say(w.w)}</li>`).join('')}</ul>` : ''}</div>
    <footer class="foot"><a class="btn soft" href="#learn">Course</a>${nx ? `<a class="btn" href="#${nx}">Next</a>` : ''}</footer>`;
  if (hasGold(run.node.type) && !wasGold && !state.done[id].g) $('.lead').insertAdjacentHTML('afterend', `<a class="goldgo" href="#${id}.gold">${icon('crown')}<span><b>Go for gold</b>The same practice in pinyin only</span>${icon('right')}</a>`);
  paintPinyin(); scrollTo(0, 0); chime(true);
}

/* ---------- flash cards ---------- */
let deck = null;
function deckFor(u, id) {
  const now = Date.now(), here = new Set(D.words.filter(w => w.u === u.id).map(w => w.k)), known = Object.keys(state.cards).filter(k => D.byKey[k]);
  const older = known.filter(k => !here.has(k)).sort((a, b) => recall(state.cards[a], now) - recall(state.cards[b], now));
  const ks = [...new Set([...dueCards(), ...older, ...here])].slice(0, 12);
  startDeck(ks, { id, back: '#learn' });
}
export function startDeck(ks, { id = null, back = '#cards' } = {}) { live++; run = null; view.gold = false; document.body.classList.add('playing'); deck = { q: [...ks], i: 0, n: 0, again: 0, id, back }; card(); }
function card() {
  stop(); hidePop();
  if (deck.i >= deck.q.length) {
    const d = deck, medal = d.id && complete(d.id, Math.round(100 * (d.n - d.again) / Math.max(1, d.n)), false), nx = d.id && after(d.id);
    main.innerHTML = `<div class="play end"><div class="prize">${img(medal ? '🏆' : '⭐', 'pz')}</div><h1>Review done</h1><p class="lead">${d.n} card${d.n === 1 ? '' : 's'}, ${d.again} forgotten.</p></div>
      <footer class="foot"><a class="btn ${nx ? 'soft' : ''} back" href="${d.back}">${d.id ? 'Course' : 'Flash cards'}</a>${nx ? `<a class="btn" href="#${nx}">Next unit</a>` : ''}</footer>`;
    if (location.hash === d.back) $('.back').onclick = () => dispatchEvent(new Event('hashchange'));
    return;
  }
  const w = D.byKey[deck.q[deck.i]], rec = state.opt.dir === 'recall';
  main.innerHTML = frame(100 * deck.i / deck.q.length, `<span class="count">${deck.q.length - deck.i}</span>`);
  $('.round', main).onclick = e => { if (location.hash === deck.back) { e.preventDefault(); dispatchEvent(new Event('hashchange')); } };
  $('#step').innerHTML = `<button class="card flash" aria-label="Show answer">${rec ? `<p class="gl">${esc(w.g)}</p>${line(w.s, { hide: w.s.i })}<p class="en">${esc(w.s.e)}</p>` : `<h2 lang="zh-CN">${esc(w.w)}</h2><span class="bare">${line(w.s)}</span>`}<em>Tap to turn over</em></button>`;
  const turn = () => {
    $('#step').innerHTML = `<div class="card flash back"><p class="pin">${esc(w.p)}</p><h2 lang="zh-CN">${esc(w.w)}</h2><p class="gl">${esc(w.g)}</p><p class="pos">${esc(pos(w.pos))}</p>${line(w.s)}<p class="en">${esc(w.s.e)}</p><div class="says">${say(w.w)}${say(plain(w.s), 'Play sentence')}${starBtn(w.k)}</div></div>`;
    const now = Date.now(), c = state.cards[w.k];
    $('#foot').innerHTML = `<div class="grades">${['Again', 'Hard', 'Good', 'Easy'].map((g, i) => `<button data-g="${i + 1}" class="g${i + 1}"><b>${g}</b><span>${waitLabel(review(c, i + 1, now).due - now)}</span></button>`).join('')}</div>`;
    $('.grades').onclick = e => {
      const g = +e.target.closest('button')?.dataset.g; if (!g) return;
      state.cards[w.k] = review(state.cards[w.k], g); deck.n++;
      if (g === 1) { deck.again++; deck.q.push(w.k); }
      countReview(); save(); deck.i++; card();
    };
    speak(w.w);
  };
  $('#foot').innerHTML = '<button class="btn go">Show answer</button>'; $('.go').onclick = $('.flash').onclick = turn;
  glass(main); scrollTo(0, 0);
}
addEventListener('keydown', e => {
  if (!document.body.classList.contains('playing') || e.metaKey || e.ctrlKey || $('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (/^[1-5]$/.test(e.key)) $$('.grades button,.opts button')[e.key - 1]?.click();
  if (e.key === 'Enter' && !e.target.closest('button,a')) $('.go:not(:disabled)')?.click();
});
