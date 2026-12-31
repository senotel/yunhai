// The introduction to Summit: not a film, something you do. You start inside a cloud with a sentence you cannot understand, and end having
// built that sentence. What every scene is for: docs/introduction.md. The sky is js/sky.js. It holds the learner's own numbers (time, words,
// how fast) and shows only those. Everything a finger does here can also be done by a tap or the keyboard, and nothing can be failed.
import { esc } from './core.js';
import { icon } from './icons.js';
import { state, setOption } from './store.js';
import { speak, loadVoice, stop } from './audio.js';
import { sfx } from './sfx.js';
import { sky } from './sky.js';
import { markSvg, markDone } from './replay-mark.js';
import { WHY, WHEN, aheadHTML, wireAhead, goalLine } from './ahead.js';
import { GLYPH } from './begin-data.js';

export const TEA = '我想喝茶。', WORDS = ['我', '想', '喝', '茶'], ENDS = [['喝茶', 'drink tea', '我想喝茶。'], ['回家', 'go home', '我想回家。'], ['见你', 'see you', '我想见你。'], ['去中国', 'go to China', '我想去中国。'], ['学中文', 'learn Chinese', '我想学中文。']];
export const PIECES = [['leaves', [0, 3]], ['a person', [3, 5]], ['a tree', [5, 9]]];
const HOLD = 2100, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, calm() ? Math.min(ms, 120) : ms)), buzz = p => navigator.vibrate?.(p);
const glyph = (c, a = 0, b = 99, cls = '') => `<svg class="bgl ${cls}" viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(0 900) scale(1 -1)">${GLYPH[c].slice(a, b).map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
export const clock = s => s < 60 ? `${s} s` : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;

let open = null;
export function opening({ done, left } = {}) {
  if (open) return open; const root = document.createElement('div'); root.className = 'opn bgn'; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'An introduction to Chinese');
  root.innerHTML = `<header><button class="op-x" aria-label="Close">${icon('x')}</button><i class="bgp"><b></b></i></header><div class="bgs"></div><footer></footer>`;
  document.body.append(root); document.documentElement.classList.add('yr-open'); const $ = (q, e = root) => e.querySelector(q), $$ = (q, e = root) => [...e.querySelectorAll(q)], stage = $('.bgs'), foot = $('footer'), S = sky(root);
  let over = false, t0 = 0, scene = 0; const me = { known: false, fast: 0, took: 0 }, SCENES = 9; loadVoice(17); root.focus({ preventScroll: true });
  const live = f => (...a) => { if (!over) return f(...a); }, tell = t => over ? Promise.resolve() : speak(t).catch(() => {});
  // a new scene: the old words drift away like mist, the new ones come out of it
  const set = async html => { $('.bgp b').style.transform = `scaleX(${++scene / SCENES})`; const old = $('.bsc', stage); foot.classList.add('gone'); if (old) { old.classList.add('bye'); await wait(260); } foot.replaceChildren(); foot.classList.remove('gone'); stage.innerHTML = `<div class="bsc">${html}</div>`; if (over) throw 0; return $('.bsc', stage); };
  const go = (label, cls = 'main') => new Promise(r => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = live(() => r(label)); foot.append(b); foot.classList.remove('gone'); });
  const head = (el, t) => { const h = $('h1', el); if (h.textContent === t) return; h.classList.add('bswp'); setTimeout(() => { h.textContent = t; h.classList.remove('bswp'); }, calm() ? 0 : 170); };
  const pop = (el, k = 1.07) => calm() || el.animate([{ scale: 1 }, { scale: k, offset: .4 }, { scale: 1 }], { duration: 340, easing: 'cubic-bezier(.3,.7,.3,1)' });
  // hold something and bring it to a place. A tap, Enter or Space brings it there by itself
  const carry = (it, home, near, landed) => {
    let from = null, gone = false; const put = (x, y, ms = 0) => { it.style.transition = ms && !calm() ? `transform ${ms}ms cubic-bezier(.25,1.1,.4,1)` : 'none'; it.style.transform = `translate(${x}px,${y}px)`; it._x = x; it._y = y; };
    const land = () => { if (gone) return; gone = true; const [x, y] = home(); put(x, y, 320); it.classList.remove('held'); it.classList.add('in'); it.disabled = true; setTimeout(live(landed), calm() ? 0 : 230); };
    it._x = it._x || 0; it._y = it._y || 0; it.onpointerdown = e => { if (gone) return; e.preventDefault(); it.setPointerCapture?.(e.pointerId); from = [e.clientX - it._x, e.clientY - it._y, it._x, it._y, 0]; it.classList.add('held'); sfx('tap'); };
    it.onpointermove = e => { if (!from || gone) return; const x = e.clientX - from[0], y = e.clientY - from[1]; from[4] = Math.max(from[4], Math.hypot(x - from[2], y - from[3])); put(x, y); };
    it.onpointerup = it.onpointercancel = () => { if (!from || gone) return; const [, , x, y, far] = from, [hx, hy] = home(); from = null; it.classList.remove('held'); if (far < 8 || Math.hypot(it._x - hx, it._y - hy) < near) land(); else put(x, y, 360); };
    it.onclick = e => { if (e.detail === 0) land(); }; return put;
  };

  /* 1. A sentence in the cloud. Wipe it clear */
  async function mist() {
    S.set({ cover: 1 }); const el = await set(`<h1>Someone is talking to you</h1><button class="bfog" lang="zh-Hans" aria-label="Wipe the cloud away">${[...TEA.slice(0, -1)].map(c => `<b>${c}</b>`).join('')}<i class="btip"></i></button>`), fog = $('.bfog', el), cs = $$('b', fog), seen = cs.map(() => 0);
    await wait(700); tell(TEA); await new Promise(r => {
      let on = false, ended = false; const all = () => { if (ended) return; ended = true; root.onpointerdown = root.onpointermove = root.onpointerup = null; cs.forEach(c => c.style.setProperty('--c', 1)); const b = fog.getBoundingClientRect(); for (let i = 0; i < 5; i++) S.wipe(b.left + b.width * (.1 + .2 * i), b.top + b.height / 2, b.width * .3); fog.classList.add('ok'); r(); };
      const rub = e => { if (!on) return; S.wipe(e.clientX, e.clientY, 62); fog.classList.add('on'); cs.forEach((c, i) => { const b = c.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - e.clientX, (b.top + b.height / 2 - e.clientY) * .7); if (d < 70) { seen[i] = Math.min(1, seen[i] + .16); c.style.setProperty('--c', seen[i]); } }); if (seen.reduce((a, b) => a + b) > 3.1) { buzz(10); all(); } };
      root.onpointerdown = e => { if (e.target.closest('header')) return; on = true; rub(e); }; root.onpointermove = rub; root.onpointerup = root.onpointercancel = () => { on = false; }; fog.onclick = e => { if (e.detail === 0) all(); }; setTimeout(live(() => { if (!ended && seen.every(x => !x)) fog.classList.add('hint'); }), 900);
    });
    await wait(450); await tell(TEA); head(el, 'What did they say?'); const a = await Promise.race([go('No idea yet'), go('I know this', 'soft')]); me.known = a === 'I know this'; t0 = performance.now(); fog.classList.add('away'); head(el, me.known ? 'Then watch how it works' : 'You will in 90 seconds'); foot.classList.add('gone'); S.heal(); await wait(1500);
  }
  /* 2. A character is made of pictures. Put tea together */
  async function tea() {
    S.set({ cover: .74 }); const el = await set(`<h1>Put these together</h1><div class="bmk"><div class="bbox">${glyph('茶', 0, 99, 'gho')}${PIECES.map(([l, [a, b]], i) => `<button class="bpc bpc${i}" aria-label="${l}">${glyph('茶', a, b)}<span>${l}</span></button>`).join('')}</div><p class="bcap"><b lang="zh-Hans">茶</b><span>tea</span></p></div>`), box = $('.bbox', el), ps = $$('.bpc', box); let n = 0;
    await wait(60); const u = box.clientWidth, out = [[-.6, 1.17], [0, .92], [.6, .62]]; await new Promise(r => ps.forEach((p, i) => { p._x = 0; const put = carry(p, () => [0, 0], u * .3, () => { sfx('match', { step: n }); buzz(8); if (++n === 3) r(); }); put(out[i][0] * u, out[i][1] * u, 700); }));
    box.classList.add('one'); pop(box); sfx('right'); await tell('茶'); el.classList.add('told'); head(el, 'A person among the leaves. Tea.'); await wait(500); await go('Continue');
  }
  /* 3. 喝: what it means, why it looks so, then use it, then find it again */
  async function drink() {
    S.set({ cover: .62 }); const el = await set(`<h1>This means “drink”</h1><div class="bmk bdr"><div class="bbox big">${glyph('喝')}${glyph('喝', 0, 3, 'blip')}<button class="bmth" aria-label="The mouth"></button></div><p class="bcap"><b lang="zh-Hans">喝</b><span>drink</span></p><button class="bchip" lang="zh-Hans" aria-label="Tea. Bring it to the mouth" disabled>茶</button></div>`), box = $('.bbox', el), chip = $('.bchip', el), mouth = $('.bmth', el);
    await wait(450); el.classList.add('told'); await tell('喝'); await wait(500); head(el, 'You drink with your mouth. Tap it'); el.classList.add('bask'); await new Promise(r => { mouth.onclick = live(r); }); el.classList.remove('bask'); mouth.remove(); sfx('match'); buzz(8); pop($('.blip', box), 1.2); tell('喝');
    await wait(500); chip.disabled = false; el.classList.add('serve'); head(el, 'Now drink the tea'); await new Promise(r => carry(chip, () => { const m = $('.blip', box).getBoundingClientRect(), c = chip.getBoundingClientRect(); return [chip._x + m.left + m.width * .2 - c.left - c.width / 2, chip._y + m.top + m.height * .47 - c.top - c.height / 2]; }, 86, r));
    chip.classList.add('gulp'); buzz([10, 50, 16]); sfx('match', { step: 1 }); pop(box, 1.1); await wait(380);
    const e2 = await set(`<h1>You just said “drink tea”</h1><div class="bmk"><div class="bduo bpair">${[['茶', 'tea'], ['喝', 'drink']].reverse().map(([c, t]) => `<button class="bgx told" data-c="${c}" aria-label="${c}" disabled>${glyph(c)}<span>${t}</span></button>`).join('')}</div></div>`), two = $$('.bgx', e2); scene--;
    await tell('喝茶'); await wait(700); two.forEach(b => b.classList.remove('told')); $('.bduo', e2).append(two[0]); head(e2, 'Which one is “drink”?'); two.forEach(b => { b.disabled = false; });
    await new Promise(r => two.forEach(b => { b.onclick = live(() => { b.classList.add('told'); if (b.dataset.c === '喝') { two.forEach(x => { x.disabled = true; }); r(); } else { sfx('wrong'); b.disabled = true; tell('茶'); } }); }));
    sfx('right'); buzz(10); two.forEach(b => b.classList.add('told')); pop(two[0], 1.1); head(e2, 'You can read “drink” and “tea”'); await tell('喝'); await go('Continue');
  }
  /* 4. 我 is you; 想 has a heart in it. Hold it */
  async function want() {
    S.set({ cover: .52 }); const el = await set(`<h1>This is you</h1><div class="bmk"><div class="bduo"><button class="bgx" aria-label="I">${glyph('我')}<span>I</span></button><button class="bgx hrt" aria-label="Hold the heart" hidden>${glyph('想')}${glyph('想', 9, 13, 'blip')}${glyph('想', 9, 13, 'fill')}<span>want</span></button></div></div>`), [a, b] = $$('.bgx', el);
    a.classList.add('call'); await new Promise(r => { a.onclick = live(r); }); a.classList.remove('call'); a.classList.add('told'); sfx('match'); pop(a); await tell('我'); b.hidden = false; await wait(350); head(el, 'This one has a heart. Hold it');
    await new Promise(r => { let k = 0, on = false, last = 0, ended = false, beat = 0; const fill = $('.fill', b), tick = t => { if (ended || over) return; const dt = last ? Math.min(50, t - last) : 16; last = t; k = Math.max(0, Math.min(1, k + (on ? dt / 1000 : -dt / 500))); fill.style.setProperty('--k', k); b.classList.toggle('beat', on); if (on && t - beat > 430) { beat = t; buzz(12); pop(b, 1.05); } if (k >= 1) { ended = true; r(); return; } if (on || k > 0) requestAnimationFrame(tick); else last = 0; }; const start = () => { if (!on) { on = true; last = 0; requestAnimationFrame(tick); } }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); start(); }; b.onpointerup = b.onpointercancel = () => { on = false; }; b.onclick = e => { if (e.detail === 0) start(); }; b.oncontextmenu = e => e.preventDefault(); });
    b.classList.remove('beat'); b.classList.add('told'); sfx('right'); pop(b, 1.1); await tell('想'); head(el, 'I want'); await wait(400); await go('Continue');
  }
  /* 5. Ten seconds. If they run out, the clock simply goes on */
  async function build() {
    S.set({ cover: .46 }); const mix = ['喝', '我', '茶', '想'], el = await set(`<h1>Build a Chinese sentence in 10 seconds</h1><div class="bmk"><div class="brng"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle class="v" cx="50" cy="50" r="46" pathLength="1"/></svg><b class="num">10</b></div><p class="bwant">I want to drink tea</p><div class="bslt" lang="zh-Hans">${WORDS.map(() => '<i></i>').join('')}</div><div class="btls" lang="zh-Hans">${mix.map(c => `<button data-c="${c}" disabled>${c}</button>`).join('')}</div></div>`);
    await go('Start'); foot.classList.add('gone'); setTimeout(live(() => foot.replaceChildren()), 250); el.classList.add('run'); const v = $('.brng .v', el), num = $('.brng b', el), slots = $$('.bslt i', el), from = performance.now(); let n = 0, tick = 10, stopIt = false; $$('.btls button', el).forEach(b => { b.disabled = false; });
    const run = () => { if (stopIt || over) return; const s = (performance.now() - from) / 1000, left = Math.max(0, 10 - s); v.style.strokeDashoffset = 1 - left / 10; const c = Math.ceil(left); if (c !== tick) { tick = c; num.textContent = c || ''; if (c && c < 4) sfx('tick'); if (!c) { el.classList.add('late'); num.innerHTML = icon('check'); num.classList.add('ease'); } } requestAnimationFrame(run); }; run();
    await new Promise(r => $$('.btls button', el).forEach(b => { b.onclick = () => { if (b.dataset.c !== WORDS[n]) { sfx('wrong'); calm() || b.animate([{ translate: '0' }, { translate: '-7px' }, { translate: '6px' }, { translate: '-3px' }, { translate: '0' }], { duration: 300 }); return; } const s = slots[n], f = b.getBoundingClientRect(); s.textContent = b.dataset.c; s.className = 'on'; const g = s.getBoundingClientRect(); calm() || s.animate([{ transform: `translate(${f.left - g.left}px,${f.top - g.top}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' }); b.disabled = true; b.classList.add('used'); sfx('match', { step: n }); buzz(8); if (++n === 4) r(); }; }));
    stopIt = true; me.fast = Math.round((performance.now() - from) / 100) / 10; el.classList.add('built'); num.className = 'num big'; num.textContent = me.fast.toFixed(1); $('.bwant', el).textContent = 'seconds'; head(el, me.fast <= 10 ? 'You did it' : 'You built it'); sfx('perfect'); await wait(350); await tell(TEA); await go('Continue');
  }
  /* 6. The same voice as at the start. Now you understand. The learner's own before and after */
  async function result() {
    S.set({ cover: .62 }); const opts = ['Where is the tea?', 'I want to drink tea', 'I want to go home'], el = await set(`<h1>The same person, the same words</h1><button class="bagn" aria-label="Hear it again"><i>${icon('sound')}</i></button><ul class="bans">${opts.map((o, i) => `<li><button data-i="${i}">${o}</button></li>`).join('')}</ul>`);
    $('.bagn', el).onclick = () => tell(TEA); await wait(350); tell(TEA); await new Promise(r => { $('.bans', el).onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.i !== '1') { sfx('wrong'); b.disabled = true; tell(TEA); return; } b.classList.add('yes'); $$('.bans button', el).forEach(x => { x.disabled = true; }); sfx('right'); buzz(10); r(); }; });
    me.took = Math.round((performance.now() - t0) / 1000); await wait(700); S.set({ cover: .30 });
    const e2 = await set(`<h1>${me.known ? 'Built by you' : 'That was you'}</h1><div class="ba">${me.known ? '' : `<p class="bws"><small>Before</small><span>“No idea yet”</span></p>`}<p class="bnw"><small>${me.known ? 'Your sentence' : `${clock(me.took)} later`}</small><b lang="zh-Hans">我想喝茶</b><span>I want to drink tea</span></p><ul><li><b class="num">4</b>words you can read</li><li><b class="num">${me.fast.toFixed(1)} s</b>to build a sentence</li></ul></div>`); scene--; sfx('done'); buzz([10, 60, 14]); void e2; await go('What else can I say?');
  }
  /* 7. One pattern, many sentences: the end is a wheel */
  async function wheel() {
    S.set({ cover: .40 }); const el = await set(`<h1>Now turn the end</h1><div class="whl"><b lang="zh-Hans">我想</b><div class="rol" tabindex="0" role="listbox" aria-label="The end of the sentence" lang="zh-Hans">${ENDS.map((x, i) => `<button role="option" data-i="${i}">${x[0]}</button>`).join('')}</div><i class="blens"></i></div><p class="bwen" aria-live="polite">I want to drink tea</p><p class="bcnt"><b class="num">1</b> <span>sentence</span></p>`), rol = $('.rol', el), its = $$('button', rol), had = new Set([0]); let at = 0, t = 0, ok; const enough = new Promise(r => { ok = r; });
    const h = its[0].offsetHeight, shape = () => its.forEach((b, i) => { const d = (i * h - rol.scrollTop) / h; b.style.transform = `perspective(420px) rotateX(${Math.max(-70, Math.min(70, -d * 26))}deg) scale(${1 - Math.min(.22, Math.abs(d) * .1)})`; b.style.opacity = Math.max(.12, 1 - Math.abs(d) * .55); });
    const rest = () => { const i = Math.max(0, Math.min(ENDS.length - 1, Math.round(rol.scrollTop / h))); if (i === at) return; at = i; its.forEach((b, j) => b.setAttribute('aria-selected', j === i)); $('.bwen', el).textContent = 'I want to ' + ENDS[i][1]; if (!had.has(i)) { had.add(i); $('.bcnt b', el).textContent = had.size; $('.bcnt span', el).textContent = 'sentences'; pop($('.bcnt b', el), 1.3); if (had.size === 3) { head(el, 'You learned a pattern'); ok(); } } tell(ENDS[i][2]); };
    let near = 0; rol.onscroll = () => { shape(); const i = Math.round(rol.scrollTop / h); if (i !== near) { near = i; sfx('tick'); buzz(5); } clearTimeout(t); t = setTimeout(live(rest), 130); }; rol.onclick = e => { const b = e.target.closest('button'); if (b) rol.scrollTo({ top: b.dataset.i * h, behavior: calm() ? 'auto' : 'smooth' }); };
    rol.onkeydown = e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); rol.scrollTo({ top: Math.max(0, near + d) * h, behavior: 'auto' }); } }; shape(); setTimeout(live(() => { if (had.size < 2) calm() || el.querySelector('.rol').animate([{ translate: '0' }, { translate: '0 -14px' }, { translate: '0' }], { duration: 700, easing: 'ease-in-out' }); }), 900); await enough; await wait(700); await go('Where does this go?');
  }
  /* 8. What opens at each level: every door in sight while the finger slides */
  async function page() {
    S.set({ cover: .5 }); const el = await set(`<h1>Where it takes you</h1>${aheadHTML(0)}`); let ok; const seen = new Promise(r => { ok = r; });
    wireAhead(el, v => { S.set({ cover: .58 - v * .06 }); if (v >= 4) ok(); }); await Promise.race([seen, wait(6000)]); await wait(500); await go('I want this');
  }
  /* 9. A goal of one's own, held to commit. Holding draws the clouds together into the logo */
  async function goal() {
    let why = state.opt.why, when = state.opt.when; S.set({ cover: .42 }); let el = await set(`<h1>What do you want it for?</h1><ul class="bwhy">${WHY.map(([id, t, ic]) => `<li><button data-w="${id}">${icon(ic)}<span>${t}</span></button></li>`).join('')}</ul>`);
    why = await new Promise(r => { $('.bwhy', el).onclick = e => { const b = e.target.closest('button'); if (b) { b.classList.add('yes'); sfx('tap'); setTimeout(live(() => r(b.dataset.w)), 240); } }; });
    el = await set(`<h1>When will you learn?</h1><ul class="bwhy btri">${WHEN.map(([id, t]) => `<li><button data-t="${id}"><span>${t}</span></button></li>`).join('')}</ul>`); scene--; when = await new Promise(r => { $('.bwhy', el).onclick = e => { const b = e.target.closest('button'); if (b) { b.classList.add('yes'); sfx('tap'); setTimeout(live(() => r(b.dataset.t)), 240); } }; });
    el = await set(`<h1 class="bvow"><span>${goalLine(why, when).split(' ').map((w, i) => `<i style="--i:${i}">${esc(w)}</i>`).join(' ')}</span></h1>`); scene--; root.classList.add('sworn'); foot.innerHTML = `<button class="btn main bhold" aria-label="Hold to set goal"><i class="bhr"></i><i class="bhf"></i><b>${[...'Hold to set goal'].map((c, i) => c === ' ' ? ' ' : `<i style="--i:${i}">${c}</i>`).join('')}</b></button><button class="btn soft">Not now</button>`; const [hold, no] = $$('button', foot);
    const kept = await new Promise(r => { let k = 0, on = false, last = 0, ended = false; const end = v => { if (!ended) { ended = true; r(v); } }, tick = t => { if (ended || over) return; const dt = last ? Math.min(50, t - last) : 16; last = t; const was = k; k = Math.max(0, Math.min(1, k + (on ? dt / HOLD : -dt / 600))); if (on && (k * 12 | 0) !== (was * 12 | 0)) buzz(6 + (k * 16 | 0)); if (on) for (const [q, n] of [[.34, 0], [.67, 1]]) if (was < q && k >= q) sfx('match', { step: n }); hold.style.setProperty('--k', k); const z = calm() || !on ? 0 : k * k * 2.6; hold.style.translate = `${(Math.random() - .5) * z}px ${(Math.random() - .5) * z}px`; S.mark(k * .94); S.set({ gather: k, cover: .42 - k * .55, deep: k * .8 }); root.style.setProperty('--dk', k); if (k >= 1) return end(true); if (on || k > 0) requestAnimationFrame(tick); else last = 0; };
      const start = () => { if (!on && !ended) { on = true; last = 0; hold.classList.add('on'); requestAnimationFrame(tick); } }; hold.onpointerdown = e => { e.preventDefault(); hold.setPointerCapture?.(e.pointerId); start(); }; hold.onpointerup = hold.onpointercancel = () => { on = false; hold.classList.remove('on'); }; hold.onclick = e => { if (e.detail === 0) start(); }; hold.oncontextmenu = e => e.preventDefault(); no.onclick = () => end(false); });
    if (kept) await burst(hold);
    if (kept) { setOption('why', why); setOption('when', when); } await logo(S.form, kept);
  }
  // the bar is full: it shakes with all it holds, then lets go. Light runs over the whole page, the words of the goal leap, sparks fly up to where the logo will be
  async function burst(b) {
    b.style.translate = ''; b.disabled = true; foot.classList.add('bheld'); if (calm()) { sfx('perfect'); return; }
    root.classList.add('bgo'); b.classList.add('bfull'); sfx('charge'); await wait(620); root.classList.remove('bgo'); root.classList.add('bfree'); b.classList.add('free'); sfx('perfect'); buzz([30, 40, 50, 40, 90]);
    const f = b.getBoundingClientRect(), x = f.left + f.width / 2, y = f.top + f.height / 2, ty = innerHeight * .4 - y, box = document.createElement('div'); box.className = 'bfx'; box.style.cssText = `left:${x}px;top:${y}px`; box.innerHTML = '<i class="bfl"></i>' + '<i class="bfr"></i>'.repeat(3) + '<i class="bfs"></i>'.repeat(60); root.append(box); const far = Math.hypot(innerWidth, innerHeight);
    $('.bfl', box).animate([{ transform: 'scale(.1)', opacity: 1 }, { transform: 'scale(1)', opacity: .9, offset: .35 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' });
    $$('.bfr', box).forEach((r, i) => r.animate([{ transform: 'scale(.05)', opacity: 1 }, { transform: `scale(${far / 420})`, opacity: 0 }], { duration: 1100 + i * 160, delay: i * 130, easing: 'cubic-bezier(.15,.7,.35,1)', fill: 'both' }));
    $$('.bfs', box).forEach((s, i) => { const a = Math.PI * (1.02 + .96 * ((i * .618) % 1)), d = innerHeight * (.16 + .34 * ((i * .377) % 1)), px = Math.cos(a) * d * .8, py = Math.sin(a) * d, z = .6 + (i % 5) * .32, sx = (((i * .755) % 1) - .5) * f.width * .8; s.animate([{ transform: `translate(${sx}px,0) scale(0)`, opacity: 1 }, { transform: `translate(${sx + px}px,${py}px) scale(${z})`, opacity: 1, offset: .42, easing: 'cubic-bezier(.6,0,.7,.4)' }, { transform: `translate(0,${ty}px) scale(${z * .3})`, opacity: 0 }], { duration: 1250 + (i % 7) * 60, delay: (i % 4) * 22, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'both' }); });
    S.set({ gather: 1, cover: -.6, deep: 1 }); root.style.setProperty('--dk', 1); setTimeout(() => box.remove(), 2200); await wait(1080);
  }
  async function logo(k, kept) {
    foot.classList.add('gone'); $('.bsc', stage)?.classList.add('bye'); S.set({ gather: 1, cover: -.6, deep: 1 }); root.style.setProperty('--dk', 1); const ms = calm() ? 1 : kept ? 520 : 2300, from = performance.now();
    await new Promise(r => { const f = t => { if (over) return; const p = Math.min(1, (t - from) / ms); S.mark(k + (1 - k) * p); if (p < 1) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
    sfx('unit'); buzz([14, 70, 26]); root.classList.add('logo'); setTimeout(S.clear, 420); stage.innerHTML = `${markSvg(markDone, 'blogo')}<div class="bsc bend"><h1>${[...'Yunhai'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</h1></div>`; foot.replaceChildren();
    await Promise.race([wait(calm() ? 1500 : 3400), wait(900).then(() => new Promise(r => { root.onclick = r; }))]); close(true);
  }
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); } }, lean = e => { if (e.pointerType === 'mouse' || e.buttons) S.tilt((e.clientX / innerWidth - .5) * -1.4, (e.clientY / innerHeight - .5) * -.8); };
  const close = finished => { if (over) return; over = true; stop(); document.removeEventListener('keydown', key, true); root.removeEventListener('pointermove', lean); root.classList.add('bye'); if (!finished) document.documentElement.classList.remove('yr-open'); setTimeout(() => { S.off(); root.remove(); open = null; if (!document.querySelector('.yr,.opn')) document.documentElement.classList.remove('yr-open'); }, calm() ? 0 : 420); finished ? done?.() : left?.(); };
  document.addEventListener('keydown', key, true); root.addEventListener('pointermove', lean); $('.op-x').onclick = () => close(false);
  (async () => { try { for (const f of [mist, tea, drink, want, build, result, wheel, page, goal]) { if (over) return; await f(); } } catch (e) { if (e) { console.error(e); close(true); } } })();
  return open = { close: () => close(false), scene: () => scene };
}
export const closeOpening = () => open?.close();
