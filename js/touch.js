// Eight steps where the finger does something that is the meaning (docs/lesson-plans.md). Their data stands in the step itself, so every course
// can use them. S = a sentence { t: [words], p: [pinyin], e: 'English', m? }.
//   mist    a line in the cloud: wiped clear at the start of a lesson (m: 'open'), understood at its end (m: 'pay')
//   wait    a moment that has stopped with an empty bubble: carry a line into it, and somebody answers
//   pull    a word pulled apart like a drop of water: each half says itself. Let go and it closes
//   flick   a small cloud, sent the way the voice moved
//   wheel   one place in a line that turns
//   doors   cases carried through one of two doors; the rule stands behind them, at the end
//   socket  another word set into a line: it holds, or it is pushed out again
//   hinge   the connecting word is the pin of a hinge: turn it, and the second half that swings round is another one
// Everything a finger does here a tap and the keyboard do too. An answer is given inside the scene, so no sheet comes up over it.
import { $, $$, D, esc, line, photo, plain, say } from './core.js';
import { state } from './store.js';
import { speak, read1 } from './audio.js';
import { sfx } from './sfx.js';
import { icon } from './icons.js';
import { isPunct, openPic, shuffle } from './exercises.js';
import { mark } from './learn-memory.js';
import { noteAnswer } from './activity.js';
import { awake } from './awake.js';
import { toneSvg } from './tone-shape.js';
import { alive, singer } from './camp.js';
import { hold as holdScene } from './backdrop.js';
import { mist as cloud, light, breeze } from './mist.js';

export const TOUCH = new Set(['mist', 'wait', 'pull', 'flick', 'wheel', 'doors', 'socket', 'hinge']);
export const OPEN = new Set(['mist', 'wait', 'do']);   // these happen in the place itself, not in front of it (do is in js/meet.js)
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, calm() ? Math.min(ms, 60) : ms)), buzz = p => { if (state.opt.haptic !== 'off') navigator.vibrate?.(p); };
const cap = (v, a, b) => Math.max(a, Math.min(b, v)), han = s => /[\u4e00-\u9fff]/.test(s), zh = s => `<span lang="zh-CN">${esc(s)}</span>`;

/* ---------- what can be tested without a screen ---------- */
// How long ago, in words, never rounded in the app's favor
export function ago(ms) {
  const s = Math.max(1, Math.floor(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24), n = (v, w) => `${v} ${w}${v === 1 ? '' : 's'} ago`;
  return s < 90 ? n(s, 'second') : m < 90 ? n(m, 'minute') : h < 36 ? n(h, 'hour') : n(d, 'day');
}
// The one true line at the end: what was only sound at the start, and how long ago. Nothing when nothing was
// a sentence never leaves one lonely character on its last row: a little smaller if that makes it one row, else rows of even length
export function even(root) {
  for (const z of root.querySelectorAll('.zh,.tch-line')) {
    const rows = () => { const r = []; for (const t of z.children) { if (t.tagName === 'I') continue; const y = t.offsetTop + t.offsetHeight; if (!r.length || y - r.at(-1).y > 6) r.push({ y, n: 0 }); r.at(-1).n += (t.textContent.match(/[\u4e00-\u9fff]/g) || []).length; } return r; };
    let r = rows(); if (r.length < 2 || r.at(-1).n > 2 && r.at(-1).n * 2 >= r[0].n) continue; const px = parseFloat(getComputedStyle(z).fontSize), w = z.offsetWidth, n = r.length;
    for (const s of [.92, .85, .78, ...(px > 40 ? [.72, .66] : [])]) { z.style.fontSize = `${px * s}px`; if (rows().length < n) break; } if (rows().length < n) { if (rows().length > 1) even(z.parentNode); continue; } z.style.fontSize = '';
    for (let x = w - 6; x > w * .45; x -= 6) { z.style.maxWidth = `${x}px`; r = rows(); if (r.length > n) { z.style.maxWidth = `${x + 6}px`; break; } }
  }
  // answers to choose from are set in one size, or the size would say something
  const zs = [...root.querySelectorAll('.opts .zh')]; if (zs.some(z => z.style.fontSize)) { const px = Math.min(...zs.map(z => parseFloat(getComputedStyle(z).fontSize))); zs.forEach(z => { z.style.fontSize = `${px}px`; }); }
}
export const payLine = (open, now) => !open?.at || !open.fog?.length ? '' : `${ago(now - open.at)}, ${open.fog.length < 3 ? open.fog.join(' and ') : 'this'} ${open.fog.length === 2 ? 'were' : 'was'} only sound.`;
// Which way a finger went: 1 along, 2 up, 3 down and staying low, 4 down. path: [[x, y]], y grows downward. of: the tones it can be
export function toneOf(path, of) {
  const [x0, y0] = path[0], [x1, y1] = path.at(-1), dx = Math.abs(x1 - x0), dy = y1 - y0; if (Math.hypot(dx, dy) < 26) return 0;
  const a = Math.atan2(-dy, Math.max(dx, 1)) * 180 / Math.PI, deep = Math.max(...path.map(p => p[1])) - y0, low = path.find(p => p[1] - y0 >= deep * .85), dip = deep > 16 && Math.abs(x1 - low[0]) > .3 * Math.max(dx, 1), has = t => of.includes(t);
  if (has(3) && has(4) && a < -18) return dip ? 3 : 4; if (has(3) && dip) return 3;
  return of.map(t => [t, Math.abs(a - { 1: 0, 2: 42, 3: -36, 4: -46 }[t])]).sort((p, q) => p[1] - q[1])[0][0];
}
// The outline of a drop that is being pulled in two. n: characters in each half, f: the size of one, d: how far each half has gone, q: the shiver of its
// inner end after it broke. Closed it is one long drop, then a neck, then two
export function drop([a, b], f, d, q = 0) {
  const pad = f * .25, R = f * .75, c = (a - b) * f / 2, L = -(a + b) * f / 2 - pad - d, E = -L, i1 = c - d + Math.min(d, pad) + q, i2 = c + d - Math.min(d, pad) - q, k = cap(d / (f * .62), 0, 1), w = R * (1 - k * k * (3 - 2 * k)), n = v => v.toFixed(1), B = R * .552;
  if (w < R * .06) { const one = (l, r) => `M${n(l + R)} ${n(-R)}H${n(r - R)}A${n(R)} ${n(R)} 0 0 1 ${n(r - R)} ${n(R)}H${n(l + R)}A${n(R)} ${n(R)} 0 0 1 ${n(l + R)} ${n(-R)}Z`; return one(L, Math.max(i1, L + 2 * R)) + one(Math.min(i2, E - 2 * R), E); }
  const s = R * k, x1 = Math.max(L + R, i1 - s), x2 = Math.min(E - R, i2 + s), h1 = Math.max(6, (c - x1) * .55), h2 = Math.max(6, (x2 - c) * .55);
  return `M${n(L + R)} ${n(-R)}H${n(x1)}C${n(x1 + h1)} ${n(-R)} ${n(c - h1 * .6)} ${n(-w)} ${n(c)} ${n(-w)}S${n(x2 - h2)} ${n(-R)} ${n(x2)} ${n(-R)}H${n(E - R)}C${n(E - R + B)} ${n(-R)} ${n(E)} ${n(-B)} ${n(E)} 0S${n(E - R + B)} ${n(R)} ${n(E - R)} ${n(R)}H${n(x2)}C${n(x2 - h2)} ${n(R)} ${n(c + h2 * .6)} ${n(w)} ${n(c)} ${n(w)}S${n(x1 + h1)} ${n(R)} ${n(x1)} ${n(R)}H${n(L + R)}C${n(L + R - B)} ${n(R)} ${n(L)} ${n(B)} ${n(L)} 0S${n(L + R - B)} ${n(-R)} ${n(L + R)} ${n(-R)}Z`;
}

/* ---------- weight ---------- */
// Something that can be held. Under a finger it is exactly where the finger is and leans into its speed; let go, it keeps that speed and a
// spring carries it to where it belongs. A short touch, Enter or Space is a tap.
function thing(el, { grab, move, drop, tap, lean = .012, paint = o => { el.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) rotate(${o.r.toFixed(2)}deg)`; } }) {
  const o = { x: 0, y: 0, vx: 0, vy: 0, r: 0, held: false, idle: false }; let raf = 0, last = 0, goal = null, from = null, far = 0, trail = [];
  const step = now => {
    raf = 0; if (!el.isConnected) return; const dt = Math.min(.032, last ? (now - last) / 1000 : .016); last = now;
    if (goal) for (let i = 0; i < 4; i++) { const h = dt / 4; for (const [p, v, g] of [['x', 'vx', goal.x], ['y', 'vy', goal.y]]) { o[v] += ((g - o[p]) * goal.k - o[v] * goal.c) * h; o[p] += o[v] * h; } }
    else if (now - (trail.at(-1)?.[2] || 0) > 50) { o.vx *= .8; o.vy *= .8; }
    o.r += (cap(o.vx * lean, -11, 11) - o.r) * (1 - Math.exp(-dt * 14)); paint(o);
    if (goal && Math.hypot(goal.x - o.x, goal.y - o.y) < .6 && Math.hypot(o.vx, o.vy) < 14 && Math.abs(o.r) < .4) { const d = goal.done; o.x = goal.x; o.y = goal.y; o.vx = o.vy = o.r = 0; goal = null; paint(o); d?.(); return; }
    raf = requestAnimationFrame(step);
  };
  const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(step); } };
  o.to = (x, y, { k = 320, c = 26, done } = {}) => { if (calm()) { goal = null; Object.assign(o, { x, y, vx: 0, vy: 0, r: 0 }); paint(o); setTimeout(() => done?.(), 0); return; } goal = { x, y, k, c, done }; run(); };
  o.go = to => new Promise(r => o.to(to[0], to[1], { ...to[2], done: r })); o.put = (x, y) => { goal = null; Object.assign(o, { x, y, vx: 0, vy: 0, r: 0 }); paint(o); };
  el.addEventListener('pointerdown', e => { if (o.idle || e.button || !e.isPrimary) return; el.setPointerCapture?.(e.pointerId); goal = null; far = 0; trail = [[e.clientX, e.clientY, performance.now()]]; from = [e.clientX - o.x, e.clientY - o.y, e.clientX, e.clientY]; o.held = true; el.classList.add('tch-held'); grab?.(o, e); });
  el.addEventListener('pointermove', e => { if (!o.held || !e.isPrimary) return; const now = performance.now(); far = Math.max(far, Math.hypot(e.clientX - from[2], e.clientY - from[3])); o.x = e.clientX - from[0]; o.y = e.clientY - from[1]; trail.push([e.clientX, e.clientY, now]); while (trail.length > 2 && now - trail[0][2] > 80) trail.shift(); const [a, b] = [trail[0], trail.at(-1)], dt = Math.max(8, b[2] - a[2]) / 1000; o.vx = (b[0] - a[0]) / dt; o.vy = (b[1] - a[1]) / dt; paint(o); run(); if (far > 6) move?.(o, e); });
  const end = e => { if (!o.held || !e.isPrimary) return; o.held = false; el.classList.remove('tch-held'); if (performance.now() - trail.at(-1)[2] > 90) o.vx = o.vy = 0; if (far > 8 && !o.idle) drop?.(o, e); else if (e.type === 'pointercancel') o.to(0, 0); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  el.addEventListener('click', e => { if (far > 8 && e.detail) { far = 0; return; } far = 0; if (!o.idle) tap?.(o, e); }); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('dragstart', e => e.preventDefault());
  return o;
}
// from the middle of one box to the middle of another, for something that already stands at o
const way = (el, o, to, dy = 0) => { const a = el.getBoundingClientRect(), b = to.getBoundingClientRect(); return [o.x + b.left + b.width / 2 - a.left - a.width / 2, o.y + b.top + b.height / 2 - a.top - a.height / 2 + dy]; };
const mid = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
const come = (el, dy = 14, delay = 0) => { el.hidden = false; if (!calm()) el.animate([{ opacity: 0, transform: `translateY(${dy}px)`, filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 420, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); return el; };
const pop = (el, k = 1.06) => { if (!calm()) el.animate([{ scale: 1 }, { scale: k, offset: .35 }, { scale: 1 }], { duration: 360, easing: 'cubic-bezier(.3,.7,.3,1)' }); };

// k: what the player lends (js/player.js)
export const touch = k => {
  const gone = el => !el.isConnected || !!el.closest('.pane.out');
  const head = (el, t) => { const h = $('.ask', el); if (h.textContent === t) return; h.textContent = t; if (!calm()) h.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'none' }], { duration: 320 }); };
  // an answer given in the scene counts like any other: once, and the first try is what counts
  const count = (st, ok, as) => {
    if (st.dn) return; st.dn = 1; const r = k.run(), ms = awake() - r.aw; r.asked++; r.ms += Math.min(ms, 12e4); if (ok) r.right++; else if (st.k && !r.missed.includes(st.k)) r.missed.push(st.k);
    mark(r.tally, st.k, ok, false, st.type, { sec: ms / 1000 }); noteAnswer(as || st.type, ok, r.node?.type); k.bar(true);
  };
  // how far: one dot for each side of the thing that is turned, filled once it was seen
  const dots = n => `<p class="tch-pips" aria-hidden="true">${'<i></i>'.repeat(n)}</p>`;
  const done = (foot, label) => { k.cont(foot, label); foot.classList.add('tch-in'); };
  // the voice, with the button beside it lit while it speaks
  const tell = (el, text, btn) => { if (gone(el)) return Promise.resolve(); btn?.classList.add('on'); return speak(text).catch(() => {}).then(() => btn?.classList.remove('on')); };
  // the place itself stands behind the step; another one only when the step names it
  const inPlace = (el, art, pic) => { const pane = el.parentNode; pane.classList.add('tch-cine'); if (pic) { const at = openPic(k.run().unit, { pic }); if (at) { const b = document.createElement('div'); b.className = 'tch-pic'; b.innerHTML = photo(at); pane.prepend(b); return b; } } if (!art || document.querySelector('#bd')?.dataset.art === art) { if (!document.querySelector('#bd')) pane.classList.add('tch-bare'); return null; } const b = document.createElement('div'); b.className = 'tch-pic'; b.innerHTML = '<canvas aria-hidden="true"></canvas>'; pane.prepend(b); alive(el, b.firstChild, art).then(s => { b.scene = s; }); return b; };
  // Has the learner met this word? One of the course that has no card yet is still sound. Words below the course are taken as read, names are not
  const met = t => { const r = k.run(), camp = r.u?.camp, w = camp ? D.camp?.words[t] : D.byWord[t]; return isPunct(t) || (w && (camp || !w.camp) ? !!state.cards[w.k]?.g || (r.q || []).slice(0, r.i).some(s => s.type === 'word' && s.k === w.k) : !camp); };

  return {
    /* ---------- a line in the cloud ---------- */
    mist(st, _, el, foot) {
      const s = st.s, text = plain(s), pane = el.parentNode, pay = st.m === 'pay', n = [...text].filter(c => !isPunct(c)).length, run = k.run(), pic = inPlace(el, st.art, st.pic);
      const cv = document.createElement('canvas'); cv.className = pay ? 'tch-fog' : 'tch-fog tch-bank'; cv.setAttribute('aria-hidden', 'true'); el.before(cv);
      const fog = pay ? [] : [...new Set(s.t.filter(t => !met(t)))], tok = (t, i) => pay ? '' : `<b class="tch-w${isPunct(t) ? ' tch-pu' : ''}" data-i="${i}">${esc(t)}</b>`;
      // a mark never stands at the head of a row
      const words = s.t.reduce((a, t, i) => { if (isPunct(t) && a.length) a[a.length - 1] += tok(t, i); else a.push(tok(t, i)); return a; }, []).map(h => `<span>${h}</span>`).join('');
      el.innerHTML = `${k.ask(esc(st.h || (pay ? 'The same voice' : 'Someone is talking to you')))}<div class="tch-mist${pay ? ' tch-pay' : ''}">${pay ? `<div class="tch-read" style="--n:${cap(n, 3, 7)}">${line(s, { mark: -1 })}</div>` : `<button class="tch-line" lang="zh-CN" style="--n:${cap(n, 3, 7)}" aria-label="Wipe the cloud away">${words}<i class="tch-tip"></i></button>`}<p class="tch-en" hidden>${esc(s.e)}</p><p class="tch-true" hidden></p></div>${pay ? `<div class="tch-ask"></div>` : ''}`;
      foot.innerHTML = ''; even(el); const box = $('.tch-mist', el), F = cloud(cv, pay ? { c: -.4, y: .5, h: .2, low: .86 } : { c: 1, y: .46, h: .42, low: -.4 }); let tries = 0; const tint = setInterval(() => { const c = light(pic); if (c) F.tone(c); if (c && tries > 2 || ++tries > 20 || !pane.isConnected) clearInterval(tint); }, 250); const now = light(pic); if (now) F.tone(now);
      if (pay) return payoff(); st.fog = fog.filter(t => !isPunct(t));
      const lineEl = $('.tch-line', el), bs = $$('.tch-w', lineEl), mine = bs.filter(b => fog.includes(b.dataset.i && s.t[b.dataset.i]) && !b.matches('.tch-pu')), seen = new Map(mine.map(b => [b, 0])), wind = breeze(); let on = false, over = false, last = null;
      const all = mine.length ? mine : bs.filter(b => !b.matches('.tch-pu')); if (!mine.length) all.forEach(b => seen.set(b, 0));
      bs.forEach(b => b.style.setProperty('--c', seen.has(b) || b.matches('.tch-pu') ? 0 : 1));
      const lay = () => { const b = lineEl.getBoundingClientRect(), h = innerHeight, y = (b.top + b.height / 2) / h, H = cap(b.height / h + .2, .3, .56), d = Math.max(0, $('.ask', el).getBoundingClientRect().bottom / h + .07 - (y - H)) / 2; F.put({ y: y + d, h: H - d });   // (never over the words above it)
      bs.forEach(x => { if (!seen.has(x) && !x.matches('.tch-pu')) F.open(x.getBoundingClientRect(), 6); }); }; requestAnimationFrame(() => setTimeout(lay, calm() ? 0 : 320)); lay();
      const clear = async () => {
        if (over) return; over = true; pane.classList.remove('tch-rub'); wind.stop(); sfx('match'); buzz(10); bs.forEach(b => { b.style.setProperty('--c', 1); F.open(b.getBoundingClientRect(), 16); }); lineEl.classList.add('tch-ok'); lineEl.disabled = true; F.set({ c: -.1, low: .34 }); st.at = Date.now();
        await wait(500); await tell(el, text); if (gone(el)) return; const till = run.q.findIndex((x, i) => i > run.i && x.type === 'mist' && x.m === 'pay' && plain(x.s) === text), m = till - run.i > 8 && k.mins?.(run.q.slice(run.i, till + 1)); done(foot, till > 0 ? 'Find out' : 'Continue'); if (m) { const p = $('.tch-true', el); p.textContent = `You will understand it in about ${m} minutes.`; come(p); }
      };
      const rub = e => {
        if (over) return; const t = performance.now(), pts = last ? Array.from({ length: Math.max(1, Math.min(9, Math.ceil(Math.hypot(e.clientX - last[0], e.clientY - last[1]) / 22))) }, (_, i, a) => a) : [0], N = pts.length; if (last) wind.to(Math.hypot(e.clientX - last[0], e.clientY - last[1]) / Math.max(6, t - last[2]) * 1000);
        for (let i = 1; i <= N; i++) { const x = last ? last[0] + (e.clientX - last[0]) * i / N : e.clientX, y = last ? last[1] + (e.clientY - last[1]) * i / N : e.clientY; F.wipe(x, y, 98); for (const [b, v] of seen) { const r = b.getBoundingClientRect(), dx = Math.max(0, Math.abs(r.left + r.width / 2 - x) - r.width * .32), dy = Math.abs(r.top + r.height / 2 - y) * .75; if (Math.hypot(dx, dy) < 50) { const c = Math.min(1, v + .09 / Math.max(1, r.width / 90)); seen.set(b, c); b.style.setProperty('--c', c); } } }
        last = [e.clientX, e.clientY, t]; lineEl.classList.add('tch-on'); if (all.every(b => seen.get(b) > .86)) clear();
      };
      pane.classList.add('tch-rub'); let begun = 0; pane.addEventListener('pointerdown', e => { if (over || e.target.closest('.foot')) return; on = true; last = null; begun = [e.clientX, e.clientY]; pane.setPointerCapture?.(e.pointerId); rub(e); });
      pane.addEventListener('pointermove', e => { if (on) for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) rub(x); });
      // a tap clears the word it touches
      const up = e => { if (!on) return; on = false; last = null; if (over || !begun || Math.hypot(e.clientX - begun[0], e.clientY - begun[1]) > 8) return; const b = [...seen.keys()].find(x => { const r = x.getBoundingClientRect(); return e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; }); if (b) { seen.set(b, 1); b.style.setProperty('--c', 1); F.open(b.getBoundingClientRect(), 12); if (all.every(x => seen.get(x) > .86)) clear(); } };
      pane.addEventListener('pointerup', up); pane.addEventListener('pointercancel', up); lineEl.addEventListener('click', e => { if (e.detail === 0) clear(); });
      wait(420).then(() => tell(el, text)); setTimeout(() => { if (!over && !gone(el) && !$('.tch-on', el)) lineEl.classList.add('tch-hint'); }, 1500); return;

      // the end of the lesson: the same voice, and what it says is no question any more
      function payoff() {
        const was = run.q.find(x => x.type === 'mist' && x.m !== 'pay' && plain(x.s) === text), o = st.o || [], ask = $('.tch-ask', el), rd = $('.tch-read', el); rd.insertAdjacentHTML('afterend', say(text, 'Hear it again')); const btn = $('.tch-mist>.say', el);
        ask.innerHTML = shuffle(o.map((_, i) => i)).map(i => `<button class="tch-o" data-i="${i}">${esc(o[i])}</button>`).join('') + '<div class="tch-told"></div>'; let slips = 0;
        const end = async ok => { if (st.o) count(st, ok, 'listen'); const en = $('.tch-en', el), tr = $('.tch-true', el), t = payLine(was, Date.now()); sfx('right'); F.set({ c: -.4, low: -.4 }); pane.classList.add('tch-clear'); ask.classList.add('tch-bye'); await wait(260); $('.tch-told', ask).append(en, tr); /* told where the answers stood: the sentence keeps its place */ come(en); if (t) { tr.innerHTML = t.replace(/[\u4e00-\u9fff]+/g, m => zh(m)); come(tr, 14, 260); } done(foot); tell(el, text, btn); };
        if (!o.length) { wait(400).then(() => tell(el, text, btn)).then(() => { if (!gone(el)) end(true); }); return; }
        ask.onclick = e => { const b = e.target.closest('.tch-o'); if (!b || b.disabled) return; if (b.dataset.i !== '0') { slips++; sfx('wrong'); b.disabled = true; tell(el, text, btn); return; } $$('.tch-o', ask).forEach(x => { x.disabled = true; }); b.classList.add('tch-yes'); setTimeout(() => { if (el.isConnected) end(!slips); }, calm() ? 0 : 420); };
        wait(400).then(() => tell(el, text, btn));
      }
    },

    /* ---------- a moment that waits ---------- */
    wait(st, _, el, foot) {
      const pane = el.parentNode, pic = inPlace(el, st.art, st.pic), order = st.ord ||= shuffle(st.o.map((_, i) => i)), hear = st.hear; let slips = 0, busy = true;
      const bub = (s, cls) => `<div class="tch-they ${cls}"><div class="tch-say">${line(s, { mark: -1 })}<p>${esc(s.e)}</p></div>${say(plain(s), 'Hear it again')}</div>`;
      el.innerHTML = `${k.ask(esc(st.q))}<div class="tch-scene">${hear ? bub(hear, 'tch-first') : ''}<div class="tch-you"><div class="tch-slot" aria-live="polite"><i></i><span></span><b class="tch-ghost" aria-hidden="true">${st.o.map(x => `<em>${line(x.s, { mark: -1 })}<p>${esc(x.s.e)}</p></em>`).join('')}</b></div></div><div class="tch-rr"><div class="tch-re"></div>${st.o.some(x => x.r) ? `<b class="tch-ghost tch-rg" aria-hidden="true">${st.o.filter(x => x.r).map(x => `<em>${bub(x.r, '')}</em>`).join('')}</b>` : ''}</div></div><div class="tch-low"><p class="tch-note" aria-live="polite" hidden></p><div class="tch-tray">${order.map(i => `<button class="tch-line1" data-i="${i}">${line(st.o[i].s, { mark: -1 })}</button>`).join('')}</div></div>`;
      foot.innerHTML = ''; even(el); const slot = $('.tch-slot', el), into = $('span', slot), re = $('.tch-re', el), note = $('.tch-note', el), tray = $('.tch-tray', el), bs = $$('.tch-line1', tray);
      { const zs = bs.map(b => $('.zh', b)), px = Math.min(...zs.map(z => parseFloat(getComputedStyle(z).fontSize))); zs.forEach(z => { z.style.fontSize = px + 'px'; }); }   // the answers of one screen are set in one size
      { const g = $('.tch-rg', el); if (g && tray.getBoundingClientRect().bottom - el.getBoundingClientRect().top + ($('.stage')?.getBoundingClientRect().top || 0) > innerHeight - 14) g.remove(); }   // the reply has its room from the start, so the talk stands still when it comes; on a short phone the talk goes up instead
      const halt = on => { pane.classList.toggle('tch-stop', on); document.querySelector('#bd')?.classList.toggle('tch-frozen', on); if (pic) on ? pic.scene?.rest?.() : pic.scene?.wake?.(); else holdScene(on); }, lean = to => { const p = pic || document.querySelector('#bd .bdp'); if (p && !calm()) p.animate([{ transform: 'none' }, { transform: to, offset: .4 }, { transform: 'none' }], { duration: 1700, easing: 'cubic-bezier(.3,0,.2,1)' }); };
      // a long talk on a short phone: the place of the answers, empty now, is given to the talk
      const snug = on => { const low = $('.tch-low', el); low.classList.remove('tch-snug'); if (!on) return; let p = el; while (p && p.scrollHeight <= p.clientHeight + 1) p = p.parentElement; if (p || low.getBoundingClientRect().top + 84 > innerHeight - 74) low.classList.add('tch-snug'); };
      const yours = () => { if (gone(el)) return; halt(true); slot.classList.add('tch-await'); tray.classList.add('tch-in'); busy = false; };
      const give = async (b, o) => {
        if (busy) return; busy = true; const x = st.o[b.dataset.i]; slot.classList.remove('tch-near'); all.forEach(a => { a.idle = true; }); sfx('drop'); await o.go([...way(b, o, slot), { k: 420, c: 34 }]); if (!el.isConnected) return;
        // the line becomes the bubble
        const f = b.getBoundingClientRect(); b.style.visibility = 'hidden'; into.innerHTML = `${line(x.s, { mark: -1 })}<p>${esc(x.s.e)}</p>`; even(into); slot.classList.remove('tch-await'); slot.classList.add('tch-full'); const g = slot.getBoundingClientRect(); if (!calm()) slot.animate([{ transform: `translate(${f.left + f.width / 2 - g.left - g.width / 2}px,${f.top + f.height / 2 - g.top - g.height / 2}px) scale(${f.width / g.width},${f.height / g.height})` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,1.3,.5,1)' }); buzz(10); tray.classList.remove('tch-in');
        halt(false); await tell(el, plain(x.s)); if (!el.isConnected) return; await wait(160);
        lean(x.ok ? 'scale(1.045)' : 'scale(1.012) translateX(-1.2%)'); if (x.r) { re.innerHTML = bub(x.r, 'tch-new'); even(re); snug(true); await tell(el, plain(x.r), $('.say', re)); if (!el.isConnected) return; }
        note.innerHTML = `<b>${esc(x.e || '')}</b>${!x.ok && x.why ? `<span>${esc(x.why)}</span>` : ''}`; come(note); if ($('.tch-snug', el)) requestAnimationFrame(() => note.scrollIntoView({ block: 'end', behavior: calm() ? 'auto' : 'smooth' }));   // a long talk goes up, as talks do
        if (x.ok) { sfx('right'); pane.classList.add('tch-warm'); count(st, !slips); done(foot); return; }
        slips++; b.classList.add('tch-tried'); foot.innerHTML = '<button class="btn main go">Take it back</button>'; foot.classList.add('tch-in');
        $('.go', foot).onclick = async () => { foot.innerHTML = ''; foot.classList.remove('tch-in'); note.hidden = true; re.innerHTML = ''; snug(false); into.innerHTML = ''; slot.classList.remove('tch-full'); b.style.visibility = ''; b.disabled = true; o.to(0, 0); all.forEach(a => { a.idle = false; }); sfx('drop'); yours(); };
      };
      const near = b => { const [x, y] = mid(b), r = slot.getBoundingClientRect(); return x > r.left - 90 && x < r.right + 60 && y < r.bottom + 60; };
      const all = bs.map(b => { const o = thing(b, { grab: () => sfx('tap'), move: () => slot.classList.toggle('tch-near', near(b)), drop: o => near(b) || o.vy < -700 ? give(b, o) : (slot.classList.remove('tch-near'), o.to(0, 0)), tap: o => give(b, o) }); return o; });
      (async () => { await wait(500); if (hear) await tell(el, plain(hear), $('.tch-first .say', el)); await wait(hear ? 200 : 500); yours(); })();
    },

    /* ---------- a word like a drop of water ---------- */
    pull(st, _, el, foot) {
      const w = st.w, of = st.of, n = of.map(x => [...x.z].length), sound = x => read1(x.z || x.w, x.p);
      el.innerHTML = `${k.ask('Pull it apart')}<button class="tch-drop" aria-label="${esc(w.w)}. Pull it apart"><svg aria-hidden="true"><defs><linearGradient id="tchg" x1="0" y1="0" x2="0" y2="1"><stop class="tch-g1"/><stop class="tch-g2" offset=".5"/><stop class="tch-g3" offset="1"/></linearGradient></defs><g><path class="tch-sh"/><path class="tch-bo"/><path class="tch-ri"/></g></svg>${of.map(x => `<span class="tch-half" lang="zh-CN"><b>${esc(x.z)}</b><small lang="en">${esc(x.e)}</small></span>`).join('')}</button><p class="tch-whole"><b>${esc(w.e)}</b><span style="visibility:hidden">${of.map((x, i) => `<span class="tch-pt">${zh(x.z)} ${esc(x.e)}${i < of.length - 1 ? '<i>+</i>' : ''}</span>`).join('')}${st.h ? `<em>${esc(st.h)}</em>` : ''}</span></p>`;
      foot.innerHTML = ''; const box = $('.tch-drop', el), g = $('g', box), ps = $$('path', box), hs = $$('.tch-half', box), low = $('.tch-whole', el); let W = 0, f = 80, d = 0, v = 0, goal = null, broke = false, held = new Map(), at0 = 0, from = 0, raf = 0, last = 0, shiver = 0, shAt = 0, ended = false, says = Promise.resolve(), tapped = false, far = 0;
      const size = () => { W = box.clientWidth; f = Math.min(96, (W - 14) / (n[0] + n[1] + 2.2), box.clientHeight * .42); box.style.setProperty('--f', f + 'px'); g.setAttribute('transform', `translate(${W / 2} ${box.clientHeight * .44})`); draw(); }, most = () => (W - (n[0] + n[1] + .5) * f) / 2 - 6, snap = () => Math.min(f * .6, most() * .8);
      const draw = () => { const q = shiver * Math.sin((performance.now() - shAt) / 46) * Math.exp(-(performance.now() - shAt) / 190), p = drop(n, f, d, broke ? q : 0), c = (n[0] - n[1]) * f / 2; ps.forEach(x => x.setAttribute('d', p)); hs.forEach((h, i) => { h.style.transform = `translate(${W / 2 + (i ? c + d + n[1] * f / 2 : c - d - n[0] * f / 2)}px,${box.clientHeight * .44}px)`; }); };
      const split = () => { if (broke) return; broke = true; shiver = f * .1; shAt = performance.now(); box.classList.add('tch-apart'); low.classList.add('tch-dim'); sfx('match'); buzz([8, 30, 6]); says = (async () => { await wait(120); for (const i of [0, 1]) { if (gone(el)) return; hs[i].classList.add('tch-lit'); await tell(el, sound(of[i])); hs[i].classList.remove('tch-lit'); await wait(140); } })(); };
      const join = async () => { broke = false; box.classList.remove('tch-apart'); low.classList.remove('tch-dim'); sfx('drop'); buzz(12); pop(box, 1.035); const eq = $(':scope>span[style]', low); if (eq) { eq.removeAttribute('style'); come(eq); } await tell(el, sound(w)); if (!ended && !gone(el)) { ended = true; done(foot); } };
      const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }, spring = (to, k1 = 210, c1 = 15, then) => { goal = { to, k1, c1, then }; if (calm()) { d = to; v = 0; const t = goal.then; goal = null; draw(); t?.(); return; } run(); };
      const tick = now => { raf = 0; if (!el.isConnected) return; const dt = Math.min(.03, last ? (now - last) / 1000 : .016); last = now; if (goal) { for (let i = 0; i < 4; i++) { v += ((goal.to - d) * goal.k1 - v * goal.c1) * dt / 4; d += v * dt / 4; } if (!goal.to && d <= 0) { d = 0; const t = goal.then; v = 0; goal = null; draw(); t?.(); return; } if (Math.abs(goal.to - d) < .4 && Math.abs(v) < 8) { d = goal.to; v = 0; const t = goal.then; goal = null; t?.(); } } draw(); if (goal || now - shAt < 900) raf = requestAnimationFrame(tick); };
      const shut = () => { const t = broke; says.then(() => { if (!held.size && !tapped && el.isConnected) spring(0, 260, 17, t ? join : null); }); };
      // before it breaks it holds against the finger, like water
      const follow = raw => { raw = Math.max(0, raw); const s = snap(), m = most(); if (!broke && raw * .62 < s) { d = raw * .62; goal = null; draw(); return; } const to = raw > m ? m + (1 - 1 / ((raw - m) / 90 + 1)) * 5 : Math.max(raw, s); if (!broke) { split(); spring(Math.max(to, s * 1.35), 420, 26); } else if (goal) goal.to = to; else { d = to; draw(); if (performance.now() - shAt < 900) run(); } };
      const reach = () => { const xs = [...held.values()]; if (xs.length > 1) return Math.abs(xs[0].x - xs[1].x) / 2; const p = xs[0], c = box.getBoundingClientRect().left + W / 2 + (n[0] - n[1]) * f / 2; return p.s * (p.x - c); };
      box.onpointerdown = e => { if (e.button) return; box.setPointerCapture?.(e.pointerId); const c = box.getBoundingClientRect().left + W / 2 + (n[0] - n[1]) * f / 2; if (!held.size) far = 0; held.set(e.pointerId, { x: e.clientX, x0: e.clientX, s: e.clientX < c ? -1 : 1 }); at0 = reach(); from = broke ? d : d / .62; tapped = false; };
      box.onpointermove = e => { const p = held.get(e.pointerId); if (!p) return; p.x = e.clientX; far = Math.max(far, Math.abs(p.x - p.x0)); if (far > 5) follow(from + reach() - at0); };
      box.onpointerup = box.onpointercancel = e => { if (!held.delete(e.pointerId)) return; if (held.size) { at0 = reach(); from = broke ? d : d / .62; return; } if (far > 5) shut(); };
      box.onclick = e => { if (far > 5 && e.detail) { far = 0; return; } far = 0; if (broke) { tapped = false; shut(); return; } tapped = true; split(); spring(Math.min(most(), f * .82), 170, 15); says.then(() => { if (tapped) { tapped = false; shut(); } }); };
      box.oncontextmenu = e => e.preventDefault(); new ResizeObserver(() => { if (el.isConnected) size(); }).observe(box); size(); wait(350).then(() => tell(el, sound(w)));
    },

    /* ---------- the way the voice moved ---------- */
    flick(st, _, el, foot) {
      const of = st.of, NAME = ['', 'Stays level', 'Climbs', 'Stays low', 'Falls'], WHY = ['', 'It stays high and level.', 'It climbs.', 'It goes low and stays there.', 'It starts high and falls.'], LONG = [0, .5, .5, .72, .36];
      el.innerHTML = `${k.ask(esc(st.h || 'Send it the way the voice moved'))}<div class="tch-sky"><svg class="tch-ways" aria-hidden="true">${of.map(n => `<path data-n="${n}"/>`).join('')}<path class="tch-trail"/></svg>${of.map(n => `<button class="tch-end" data-n="${n}" aria-label="${NAME[n]}">${n === 3 ? '<svg viewBox="0 0 28 26" aria-hidden="true"><path d="M3 7C6 17 10 20 16 20H25"/></svg>' : toneSvg(n)}<span>${NAME[n]}</span></button>`).join('')}<button class="tch-puff" aria-label="Hear it again"></button></div><p class="tch-note tch-flat" aria-live="polite">&nbsp;</p>`;
      foot.innerHTML = ''; const sky = $('.tch-sky', el), pf = $('.tch-puff', sky), ends = $$('.tch-end', sky), trail = $('.tch-trail', sky), note = $('.tch-note', el); let S = [0, 0], E = {}, slips = 0, busy = false, over = false, path = [], hum = null;
      const lay = () => { const W = sky.clientWidth, H = sky.clientHeight, y0 = !of.includes(2) && (of.includes(1) || of.includes(4)) ? .32 : .5; const far = W - 68; S = [68, H * y0]; E = { 1: [far, H * y0], 2: [far, H * (y0 - .32)], 3: [far, H * Math.min(.84, y0 + .32)], 4: [of.includes(3) ? W * .54 : far, H * Math.min(.86, y0 + (of.includes(3) ? .52 : .42))] }; for (const b of ends) { const [x, y] = E[b.dataset.n]; b.style.left = x + 'px'; b.style.top = y + 'px'; } for (const n of of) $(`path[data-n="${n}"]`, sky).setAttribute('d', road(n)); pf.style.left = S[0] + 'px'; pf.style.top = S[1] + 'px'; };
      const road = n => { const [x, y] = S, [a, b] = E[n], w = a - x; return n === 1 ? `M${x} ${y}L${a} ${b}` : n === 2 ? `M${x} ${y}C${x + w * .35} ${y} ${x + w * .7} ${y - (y - b) * .45} ${a} ${b}` : n === 3 ? `M${x} ${y}C${x + w * .16} ${y} ${x + w * .2} ${b} ${x + w * .48} ${b}L${a} ${b}` : `M${x} ${y}C${x + w * .3} ${y} ${x + w * .72} ${y + (b - y) * .5} ${a} ${b}`; };
      const hear = () => { if (gone(el)) return; pf.classList.add('tch-hum'); return tell(el, st.s).then(() => pf.classList.remove('tch-hum')); };
      // along the road of a tone, in the time the voice takes, leaving its shape behind
      const fly = (n, ms, from = 0) => new Promise(r => { const p = $(`path[data-n="${n}"]`, sky), L = p.getTotalLength(), t0 = performance.now(), x0 = o.x, y0 = o.y; trail.setAttribute('d', p.getAttribute('d')); trail.style.strokeDasharray = L; trail.style.opacity = 1; if (calm()) ms = 1; const go = t => { if (!el.isConnected) return; const q = Math.min(1, (t - t0) / ms), e = n === 4 ? q * q * (1.6 - .6 * q) : 1 - (1 - q) ** 1.6, c = p.getPointAtLength(L * e), b = Math.max(0, 1 - q * 3) * from; o.put(c.x - S[0] + (x0 - c.x + S[0]) * b, c.y - S[1] + (y0 - c.y + S[1]) * b); trail.style.strokeDashoffset = L * (1 - e); if (q < 1) requestAnimationFrame(go); else r(); }; requestAnimationFrame(go); });
      const choose = async n => {
        if (busy || over) return; if (!n) { o.to(0, 0); return; } busy = true; o.idle = true; hum?.stop(); hum = null; const ok = n === st.n, b = ends.find(x => +x.dataset.n === n); await fly(n, 340, 1); if (!el.isConnected) return; b.classList.add(ok ? 'tch-yes' : 'tch-nope');
        if (!ok) { slips++; sfx('wrong'); note.textContent = ''; trail.style.opacity = 0; b.disabled = true; await wait(260); o.to(0, 0, { k: 150, c: 15 }); note.textContent = 'Not that way. Listen again.'; busy = false; o.idle = false; hear(); return; }
        over = true; sfx('right'); count(st, !slips, 'tones'); $(`path[data-n="${n}"]`, sky).classList.add('tch-lit'); sky.classList.add('tch-over'); note.innerHTML = `${st.w ? `<b lang="zh-CN">${esc(st.w)}</b> ` : ''}${esc(st.why || WHY[n])}${st.e ? ` <span>${esc(st.e)}</span>` : ''}`; pop(note);
        await wait(420); if (gone(el)) return; o.put(0, 0); tell(el, st.s); await fly(n, LONG[n] * 1000); if (!el.isConnected) return; done(foot); o.idle = false;
      };
      const o = thing(pf, { lean: .006, grab: () => { path = [[0, 0]]; }, move: x => { if (over) return; if (!hum) hum = singer?.(); path.push([x.x, x.y]); hum?.to(cap(210 - x.y * .55, 95, 330)); }, drop: x => { hum?.stop(); hum = null; if (over) return x.to(0, 0); path.push([x.x + x.vx * .1, x.y + x.vy * .1]); choose(toneOf(path, of)); }, tap: x => { x.to(0, 0); hear(); }, paint: x => { const v = Math.min(1, Math.hypot(x.vx, x.vy) / 2600), a = Math.atan2(x.vy, x.vx); pf.style.transform = `translate3d(${x.x.toFixed(1)}px,${x.y.toFixed(1)}px,0) rotate(${a}rad) scale(${1 + v * .34},${1 - v * .2}) rotate(${-a}rad)`; } });
      ends.forEach(b => { b.onclick = () => choose(+b.dataset.n); }); new ResizeObserver(() => { if (el.isConnected) lay(); }).observe(sky); lay(); wait(450).then(hear);
    },

    /* ---------- one place in a line that turns ---------- */
    wheel(st, _, el, foot) {
      const o = st.o, at = st.a.indexOf(null), fixed = st.a.filter(Boolean).join(''), most = Math.max(...o.map(x => [...x.z].length)), n = [...fixed].length + most, two = n > 9, need = Math.max(2, Math.min(o.length, st.need || 2)), had = new Set([0]);
      const fx = a => a.length ? `<b lang="zh-CN">${esc(a.join(''))}</b>` : '';
      el.innerHTML = `${k.ask(esc(st.h || 'Turn it'))}<div class="tch-wheel${two ? ' tch-two' : !fixed ? '' : at ? ' tch-la' : ' tch-ra'}" style="--n:${two ? Math.max([...fixed].length, most) : n};--m:${most}"><i class="tch-lens"></i>${fx(st.a.slice(0, at))}<div class="tch-roll" tabindex="0" role="listbox" aria-label="${esc(st.h || 'Turn it')}" lang="zh-CN">${o.map((x, i) => `<button role="option" tabindex="-1" data-i="${i}" aria-selected="${!i}">${esc(x.z)}</button>`).join('')}</div>${fx(st.a.slice(at + 1))}</div>${dots(o.length)}<p class="tch-we" aria-live="polite">${esc(o[0].s.e)}</p>`;
      foot.innerHTML = ''; const rol = $('.tch-roll', el), its = $$('button', rol), en = $('.tch-we', el), pips = $$('.tch-pips i', el), light1 = i => { pips.forEach((x, j) => x.classList.toggle('tch-lit', j === i)); pips[i].classList.add('tch-was'); }; light1(0); let now = 0, near = 0, t = 0, free = false;
      const box = $('.tch-wheel', el), last = at && st.a.slice(at + 1).join('') ? box.lastElementChild : null, tail = /[。！？]$/.test(st.a.at(-1) || '') ? .24 : 0, sit = i => { box.style.setProperty('--dx', two || !fixed ? 0 : (most - [...o[i].z].length) / 2 * (at ? 1 : -1) * .98 + tail + 'em'); if (last && !two) last.style.transform = `translateX(calc(var(--dx,0em) - ${(most - [...o[i].z].length) * .98}em))`; }; sit(0);   // the whole line stays in the middle, however long the word in it is
      const h = () => its[0].offsetHeight || 1, shape = () => { const H = h(); its.forEach((b, i) => { const x = i - rol.scrollTop / H; b.style.transform = calm() ? 'none' : `perspective(420px) rotateX(${cap(-x * 28, -74, 74)}deg) scale(${1 - Math.min(.24, Math.abs(x) * .11)})`; b.style.opacity = Math.max(.1, 1 - Math.abs(x) * .6); }); };
      const rest = () => { const i = cap(Math.round(rol.scrollTop / h()), 0, o.length - 1); if (i === now || gone(el)) return; now = i; its.forEach((b, j) => b.setAttribute('aria-selected', j === i)); en.textContent = o[i].s.e; if (!calm()) en.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260 }); had.add(i); light1(i); tell(el, plain(o[i].s)).then(() => { if (!free && had.size >= need && !gone(el)) { free = true; done(foot); } }); };
      rol.onscroll = () => { shape(); const i = Math.round(rol.scrollTop / h()); if (i !== near) { near = i; sit(cap(i, 0, o.length - 1)); sfx('tick'); buzz(5); } clearTimeout(t); t = setTimeout(rest, 120); }; const turn = i => { if (i >= 0 && i < o.length) rol.scrollTo({ top: i * h(), behavior: calm() ? 'auto' : 'smooth' }); };
      rol.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (+b.dataset.i !== near) turn(+b.dataset.i); else tell(el, plain(o[now].s)); }; rol.onkeydown = e => { const x = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (x) { e.preventDefault(); turn(near + x); } };
      // a mouse can take hold of it too
      let grip = null; rol.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') grip = [e.clientY, rol.scrollTop, 0]; }); rol.addEventListener('pointermove', e => { if (!grip) return; const y = e.clientY - grip[0]; if (Math.abs(y) > 4) { grip[2] = 1; rol.style.scrollSnapType = 'none'; rol.scrollTop = grip[1] - y; } }); const loose = () => { if (!grip) return; const g = grip; grip = null; if (g[2]) { turn(cap(Math.round(rol.scrollTop / h()), 0, o.length - 1)); setTimeout(() => { rol.style.scrollSnapType = ''; }, 350); const eat = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, { capture: true }), 60); } }; rol.addEventListener('pointerup', loose); rol.addEventListener('pointerleave', loose);
      requestAnimationFrame(shape); shape(); wait(400).then(() => tell(el, plain(o[0].s))); setTimeout(() => { if (had.size < 2 && !near && !gone(el) && !calm()) rol.animate([{ translate: '0' }, { translate: `0 ${-h() * .42}px` }, { translate: '0' }], { duration: 1000, easing: 'ease-in-out' }); }, 1500);   // untouched, it shows once that it turns
    },

    /* ---------- two doors ---------- */
    doors(st, _, el, foot) {
      const ds = [st.a, st.b], items = st.ord ? st.ord.map(i => st.items[i]) : (st.ord = shuffle(st.items.map((_, i) => i))).map(i => st.items[i]); let at = 0, slips = 0, busy = false;
      el.innerHTML = `${k.ask(esc(st.h || 'Which door?'))}<div class="tch-doors">${ds.map((d, i) => `<button class="tch-door tch-d${i}" data-i="${i}" aria-label="${esc(d.w)}, ${esc(d.e)}"><span class="tch-room" data-w="${esc(d.w)}"><span class="tch-in1"></span></span><span class="tch-leaf"><b lang="zh-CN" style="--n:${Math.max(2, [...d.w].length)}">${esc(d.w)}</b><small>${esc(d.e)}</small><i></i><em class="tch-why" aria-live="polite"></em></span></button>`).join('')}</div><p class="tch-note" aria-live="polite">&nbsp;</p><div class="tch-deal"></div>`;
      foot.innerHTML = ''; const dr = $$('.tch-door', el), deal = $('.tch-deal', el), note = $('.tch-note', el), swing = (i, v, ms = 0) => { const l = $('.tch-leaf', dr[i]); l.style.transition = ms && !calm() ? `transform ${ms}ms cubic-bezier(.3,1,.4,1)` : 'none'; l.style.transform = v ? `perspective(1300px) rotateY(${(i ? 1 : -1) * 76 * v}deg)` : 'none'; dr[i].style.setProperty('--o', v); };
      // a door opens as the case comes near it, whichever it is: it gives nothing away
      const pull = (c, i) => { const [x, y] = mid(c), b = dr[i].getBoundingClientRect(), dx = Math.max(0, Math.abs(x - b.left - b.width / 2) - b.width * .3), dy = Math.max(0, y - b.bottom + 34); return cap(1 - Math.hypot(dx, dy) / 128, 0, 1); };
      const next = () => {
        const it = items[at]; if (!it) return close(); deal.innerHTML = `<button class="tch-case"><b${han(it.z) ? ' lang="zh-CN"' : ''}>${esc(it.z)}</b>${it.e ? `<small>${esc(it.e)}</small>` : ''}</button>`; const c = deal.firstChild; let o; if (!calm()) c.animate([{ opacity: 0, transform: 'translateY(40px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,1.2,.4,1)' }); busy = false;
        const go = async i => {
          if (busy) return; busy = true; o.idle = true; const ok = i === it.d; swing(i, 1, 200); swing(1 - i, 0, 260); await o.go([...way(c, o, dr[i], 6), { k: 260, c: 27 }]); if (!el.isConnected) return; if (ok) note.innerHTML = '&nbsp;';
          if (!ok) { slips++; sfx('wrong'); note.textContent = it.why || ''; pop(note, 1.02); o.vy = 620; await o.go([0, 0, { k: 170, c: 17 }]); swing(i, 0, 300); o.idle = false; busy = false; return; }
          if (!calm()) c.animate([{ scale: 1, opacity: 1 }, { scale: .34, opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards' }); await wait(230); $('.tch-in1', dr[i]).insertAdjacentHTML('beforeend', `<em${han(it.z) ? ' lang="zh-CN"' : ''}>${esc(it.z)}</em>`); $$('.tch-why', el).forEach((w, j) => { w.innerHTML = j === i && it.why ? `<b${han(it.z) ? ' lang="zh-CN"' : ''}>${esc(it.z)}</b> ${esc(it.why)}` : ''; }); swing(i, 0, 340); sfx('match'); buzz(8); if (han(it.z)) tell(el, it.z); at++; await wait(at < items.length ? 260 : 1700); if (el.isConnected) next();
        };
        o = thing(c, { grab: () => sfx('tap'), move: () => ds.forEach((_, i) => swing(i, pull(c, i))), drop: x => { const p = ds.map((_, i) => pull(c, i)), i = p[0] > p[1] ? 0 : 1; if (p[i] > .4) go(i); else if (x.vy < -650) go(mid(c)[0] + x.vx * .16 < innerWidth / 2 ? 0 : 1); else { ds.forEach((_, j) => swing(j, 0, 260)); x.to(0, 0); } }, tap: x => { x.to(0, 0); } }); dr.forEach((b, i) => { b.onclick = () => go(i); });
      };
      // all of them are through: both doors stand open, what went in is there to see, and only now the rule
      const close = () => { const box = $('.tch-doors', el), y = box.getBoundingClientRect().top; box.style.cssText = `flex:none;height:${box.offsetHeight}px`; deal.innerHTML = ''; dr.forEach((b, i) => { b.disabled = true; setTimeout(() => swing(i, 1.13, 620), i * 90); }); el.classList.add('tch-told'); note.innerHTML = `<b>${esc(st.rule).replace(/[\u4e00-\u9fff]+/g, '<i lang="zh-CN">$&</i>')}</b>`; come(note, 10, 260); box.style.marginTop = `${parseFloat(getComputedStyle(box).marginTop) + y - box.getBoundingClientRect().top}px`; sfx('right'); count(st, slips * 3 <= items.length); done(foot); };
      setTimeout(next, calm() ? 0 : 260);
    },

    /* ---------- another word in the line ---------- */
    socket(st, _, el, foot) {
      const s = st.s, own = { w: s.t[st.i], p: s.p[st.i], ok: 1, s, own: 1 }, xs = st.ord ? st.ord.map(i => st.x[i]) : (st.ord = shuffle(st.x.map((_, i) => i))).map(i => st.x[i]), good = xs.filter(x => x.ok), held = new Set(); let slips = 0, busy = false, over = false, now = own;
      const row = () => s.t.reduce((a, t, i) => { const h = i === st.i ? `<span class="tch-hole"><b>${esc(t)}</b></span>` : `<b${isPunct(t) ? ' class="tch-pu"' : ''}>${esc(t)}</b>`; if (isPunct(t) && a.length) a[a.length - 1] += h; else a.push(h); return a; }, []).map(h => `<span>${h}</span>`).join('');
      el.innerHTML = `${k.ask(esc(st.h || 'What else can stand here?'))}<div class="tch-sock"><button class="tch-row" lang="zh-CN" style="--n:${cap(Math.max(...[own, ...xs].map(x => [...x.w].length)) + [...plain(s)].length - [...own.w].length + .9, 6, 11)}" aria-label="Hear the line">${row()}</button><p class="tch-we" aria-live="polite">${esc(s.e)}</p></div><p class="tch-note" aria-live="polite">&nbsp;</p><div class="tch-plugs">${xs.map((x, i) => `<button class="tch-plug" data-i="${i}" lang="zh-CN">${esc(x.w)}</button>`).join('')}</div>`;
      foot.innerHTML = ''; const hole = $('.tch-hole', el), inn = $('b', hole), en = $('.tch-we', el), note = $('.tch-note', el), rowEl = $('.tch-row', el); rowEl.onclick = () => tell(el, plain(now.s)); inn.textContent = [own, ...good].map(x => x.w).sort((a, b) => b.length - a.length)[0]; rowEl.style.minHeight = rowEl.offsetHeight + 'px'; hole.style.minWidth = hole.offsetWidth + 'px'; inn.textContent = own.w;   // the longest word decides how much room the line gets, so nothing below it moves
      const set = x => { const a = hole.offsetWidth; now = x; inn.textContent = x.w; const b = hole.offsetWidth; if (!calm()) { hole.animate([{ width: a + 'px' }, { width: b + 'px' }], { duration: 260, easing: 'cubic-bezier(.3,1.3,.5,1)' }); inn.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3,1.4,.5,1)' }); en.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); } en.textContent = x.s.e; };
      const send = async (b, o, x) => {
        if (busy) return; busy = true; all.forEach(a => { a.idle = true; }); hole.classList.remove('tch-near'); hole.classList.add('tch-open'); await o.go([...way(b, o, hole), { k: 520, c: 38 }]); if (!el.isConnected) return;
        if (!x.ok) { slips++; held.has(x) || held.add(x); sfx('wrong'); hole.classList.add('tch-push'); if (!calm()) await b.animate([{ translate: '0' }, { translate: '-5px' }, { translate: '5px' }, { translate: '-3px' }, { translate: '0' }], { duration: 230 }).finished.catch(() => {}); o.vy = 1300; o.vx = (Math.random() - .5) * 500; hole.classList.remove('tch-open', 'tch-push'); note.textContent = x.why || ''; pop(note, 1.02); b.classList.add('tch-tried'); await o.go([0, 0, { k: 150, c: 15 }]); }
        else { const back = $$('.tch-plug', el).find(p => p.classList.contains('tch-used')); hole.classList.remove('tch-open'); b.style.visibility = 'hidden'; set(x); sfx('match'); buzz(12); hole.classList.add('tch-set'); note.textContent = x.why || ' '; o.put(0, 0); if (back) { back.classList.remove('tch-used'); back.style.visibility = ''; come(back, -16); } b.classList.add('tch-used'); held.add(x); busy = false; all.forEach(a => { a.idle = false; }); await tell(el, plain(x.s)); hole.classList.remove('tch-set'); if (gone(el)) return; if (good.every(g => held.has(g)) && !over) { over = true; count(st, !slips); sfx('right'); done(foot); } return; }
        busy = false; all.forEach(a => { a.idle = false; });
      };
      const near = b => { const [x, y] = mid(b), [a, c] = mid(hole); return Math.hypot((x - a) * .8, y - c) < 78; };
      const all = $$('.tch-plug', el).map((b, i) => thing(b, { grab: () => sfx('tap'), move: () => hole.classList.toggle('tch-near', near(b)), drop: o => { const [x, y] = mid(b), [a, c] = mid(hole), up = o.vy < -420 && Math.abs(x + o.vx * (c - y) / Math.min(-1, o.vy) - a) < 130; hole.classList.remove('tch-near'); near(b) || up ? send(b, o, xs[i]) : o.to(0, 0); }, tap: o => send(b, o, xs[i]) }));
      wait(420).then(() => tell(el, plain(s)));
    },

    /* ---------- the word two halves turn on ---------- */
    hinge(st, _, el, foot) {
      const o = st.o, a = st.a, seen = new Set(); let p = 0, v = 0, goal = null, raf = 0, last = 0, face = -1, held = null, far = 0, free = false, rock = 0, rockAt = 0; const N = o.length, at = q => ((Math.round(q) % N) + N) % N;
      el.innerHTML = `${k.ask(esc(st.h || 'Turn the word in the middle'))}<div class="tch-hinge" role="slider" tabindex="0" aria-label="${esc(st.h || 'Turn the word in the middle')}" aria-valuemin="1" aria-valuemax="${N}" aria-valuenow="1"><div class="tch-p1"><div>${line(a, { mark: -1 })}<p>${esc(a.e)}</p></div></div><div class="tch-pin"><i></i><b lang="zh-CN"></b><i></i></div><div class="tch-p2"><div class="tch-p3"></div></div></div>${dots(N)}<p class="tch-note" aria-live="polite">&nbsp;</p>`;
      foot.innerHTML = ''; const box = $('.tch-hinge', el), pin = $('.tch-pin b', box), leaf = $('.tch-p2', box), inn = $('.tch-p3', leaf), note = $('.tch-note', el), pips = $$('.tch-pips i', el);
      const draw = () => { const i = at(p); if (i !== face) { face = i; pin.textContent = o[i].w; inn.innerHTML = `${line(o[i].b, { mark: -1 })}<p>${esc(o[i].b.e)}</p>`; pips.forEach((x, j) => x.classList.toggle('tch-lit', j === i)); box.setAttribute('aria-valuenow', i + 1); box.setAttribute('aria-valuetext', o[i].w + plain(o[i].b)); if (far > 5 || goal) { sfx('tick'); buzz(6); } } const t = (p - Math.round(p)) * 180, dt = performance.now() - rockAt, sway = rock ? rock * (1 - Math.exp(-dt / 260) * Math.cos(dt / 120)) : 0; leaf.style.transform = `perspective(1400px) rotateX(${t}deg) rotateZ(${sway}deg)`; leaf.style.setProperty('--dark', Math.abs(t) / 90); pin.style.transform = `perspective(300px) translateZ(-24px) rotateX(${t}deg) translateZ(24px)`; };
      const whole = i => plain(a) + o[i].w + plain(o[i].b);
      const rest = async () => { const i = at(p), x = o[i]; if (gone(el)) return; if (!x.ok) { rock = -4.5; rockAt = performance.now(); sfx('wrong'); run(); } else { sfx('match'); buzz(12); pop(box, 1.012); } note.innerHTML = esc(x.why || '') || '&nbsp;'; pop(note, 1.02); seen.add(i); pips[i].classList.add('tch-was'); if (x.ok) await tell(el, whole(i)); if (!free && seen.size === N && !gone(el)) { free = true; done(foot); } };
      const tick = now => { raf = 0; if (!el.isConnected) return; const dt = Math.min(.03, last ? (now - last) / 1000 : .016); last = now; if (goal != null) { for (let i = 0; i < 4; i++) { v += ((goal - p) * 190 - v * 21) * dt / 4; p += v * dt / 4; } if (Math.abs(goal - p) < .003 && Math.abs(v) < .06) { p = goal; goal = null; v = 0; draw(); rest(); } } draw(); if (goal != null || rock && now - rockAt < 1700) raf = requestAnimationFrame(tick); }, run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
      const to = q => { rock = 0; note.innerHTML = '&nbsp;'; if (calm()) { p = q; draw(); rest(); return; } goal = q; run(); }, turn = d => to(Math.round(goal ?? p) + d);
      box.onpointerdown = e => { if (e.button || e.target.closest('.say')) return; box.setPointerCapture?.(e.pointerId); held = [e.clientY, goal == null ? p : p, e.clientY, performance.now()]; far = 0; goal = null; };
      box.onpointermove = e => { if (!held) return; const y = e.clientY - held[0], t = performance.now(); far = Math.max(far, Math.abs(y)); if (far <= 5) return; rock = 0; const q = held[1] - y / 190; v = v * .4 + .6 * (q - p) / Math.max(.008, (t - held[3]) / 1000); p = q; held[3] = t; draw(); };
      box.onpointerup = box.onpointercancel = () => { if (!held) return; const h = held; held = null; if (far <= 5) return; if (performance.now() - h[3] > 90) v = 0; const q = Math.round(p + cap(v * .12, -.6, .6)), was = Math.round(h[1]); if (q === was && Math.abs(p - was) < .02) { p = was; draw(); return; } to(q); };
      box.onclick = e => { if (far > 5) { far = 0; return; } if (e.target.closest('.say')) return; turn(1); }; box.onkeydown = e => { const d = { ArrowDown: -1, ArrowUp: 1, ArrowRight: 1, ArrowLeft: -1, Enter: 1, ' ': 1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); turn(d); } };
      // the leaf is as tall as its longest half from the start, so nothing moves while it turns
      const tall = () => { inn.style.minHeight = ''; const i = Math.max(face, 0), h = Math.max(...o.map(x => { inn.innerHTML = `${line(x.b, { mark: -1 })}<p>${esc(x.b.e)}</p>`; return inn.offsetHeight; })); face = -1; p = i; inn.style.minHeight = h + 'px'; };
      tall(); draw(); wait(450).then(() => { if (!seen.size && !gone(el) && goal == null && !held) rest(); });
      // untouched, it shows once that it turns
      setTimeout(() => { if (calm() || p || goal != null || held || gone(el)) return; const t0 = performance.now(), f = now => { if (held || goal != null || !el.isConnected) return; const t = Math.min(1, (now - t0) / 1000); p = t < 1 ? .17 * Math.sin(Math.PI * t) ** 2 : 0; draw(); if (t < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, 1500);
    }
  };
};
