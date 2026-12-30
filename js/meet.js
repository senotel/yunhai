// Steps for the chapters where the learner meets people (Base Camp, from Chapter 2 on):
//   do     a word done with the hand: the light is pulled in for “I”, two lights meet, the sun is lifted. A movement that means the word is remembered longer.
//   slot   Chinese answers where it asks: the answer goes into the very place the question word stood in
//   name   the learner's own name, in the learner's first sentence. It is kept on this device only.
import { home, the } from './wall.js';
import { $, $$, esc, openSheet } from './core.js';
import { speak } from './audio.js';
import { sfx } from './sfx.js';
import { icon } from './icons.js';
import { showHow } from './show-how.js';

const KEY = 'yunhai.me'; let mem = null; try { mem = globalThis.localStorage || null; } catch {}
export const me = () => mem?.getItem(KEY) || '';
export const tidy = s => s.replace(/[<>{}\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
// {you} in a scene: the learner's name, or nothing at all
export const you = s => me() ? s.replace(/\{you\}/g, me()) : s.replace(/,? ?\{you\}/g, '');
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
const row = (t, hot = []) => t.map(([z, p], i) => `<span class="mtk${hot.includes(i) ? ' hot' : ''}${z ? '' : ' hole'}"><small lang="zh-Latn">${esc(p || '\u00a0')}</small><b lang="zh-CN">${esc(z || '\u00a0')}</b></span>`).join('');
const before = t => t.slice(0, t.findIndex(r => !r[0])).map(r => r[0]).join('');

export const meet = (k, alive) => ({
  do(st, _, el, foot) {
    // each light carries its word from the start, so what is being moved can be read. (One word tied out of two threads has nothing to carry)
    const x = k.run().u.acts[st.n], cs = [...x.c], two = x.as === 'meet', on = two ? cs.length === 2 ? cs : ['', ''] : x.as === 'away' ? [''] : [x.c], pane = el.parentNode;
    pane.classList.add('tch-cine'); if (document.querySelector('#bd')?.dataset.art !== x.art) { const b = document.createElement('div'); b.className = 'tch-pic'; b.innerHTML = '<canvas aria-hidden="true"></canvas>'; pane.prepend(b); alive(el, b.firstChild, x.art); }
    const orb = (c, t) => `<i class="morb ${c}"${t ? ` lang="zh-CN" style="--l:${[...t].length}"` : ''}>${t ? `<b>${esc(t)}</b>` : ''}</i>`;
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd mact m-${x.as}" role="slider" tabindex="0" aria-label="${esc(x.h)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i class="mveil"></i><svg class="mth" aria-hidden="true"><path/></svg>${orb('a', on[0])}${two ? orb('b', on[1]) : ''}<b class="mzh" lang="zh-CN">${esc(x.c)}</b><p class="wcap"><span>${esc(x.e)}</span></p></div>`;
    const box = $('.wnd', el), a = $('.a', box), b = $('.b', box), path = $('path', box); let p = 0, held = null, over = false, side = 1, far = 0, touched = false, turn = 0;
    foot.innerHTML = '<button class="btn soft go skip2">Show me</button>'; const go = $('.go', foot);
    // two words end beside each other, exactly where the finished word stands
    const half = () => two && cs.length === 2 ? parseFloat(getComputedStyle($('.mzh', box)).fontSize) / 2 : 0;
    // where the light stands, 0 to 1 of its way
    const put = v => {
      p = Math.max(0, Math.min(1, v)); box.style.setProperty('--p', p); box.setAttribute('aria-valuenow', Math.round(p * 100)); const W = box.clientWidth, H = box.clientHeight, y = H * .4, h2 = half(); let A, B;
      if (x.as === 'me') { A = [W / 2, H * (.18 + .5 * p)]; B = [W / 2, H + 20]; } else if (x.as === 'glad') { A = [W / 2, H * (.68 - .5 * p)]; B = [W / 2, H + 20]; } else if (x.as === 'away') { A = [W * (.5 + .56 * p * side), H * (.4 - .1 * p)]; B = [W / 2, y]; } else { A = [W * .24 + (W * .26 - h2) * p, y]; B = [W * .76 - (W * .26 - h2) * p, y]; }
      a.style.transform = `translate(${A[0]}px,${A[1]}px)`; if (b) b.style.transform = `translate(${B[0]}px,${B[1]}px)`;
      const s = (1 - p) * (x.as === 'meet' ? H * .16 : W * .16); path.setAttribute('d', x.as === 'meet' ? `M${A}Q${(A[0] + B[0]) / 2} ${y + s} ${B}` : `M${A}C${A[0] + s} ${(A[1] + B[1]) / 2} ${A[0] - s} ${(A[1] + B[1]) / 2} ${B}`);
    };
    put(0); new ResizeObserver(() => { if (box.isConnected) put(p); }).observe(box);
    const end = async () => { if (over) return; over = true; held = null; box.classList.remove('held'); put(1); box.classList.add('is'); $('.ask', el).classList.add('m-said'); sfx('right'); navigator.vibrate?.(12); k.cont(foot); await speak(x.c); };
    const run = (from, to, ms, bend, last) => { const mine = ++turn, t0 = performance.now(), f = now => { if (!box.isConnected || held || over || mine !== turn) return; const t = Math.min(1, (now - t0) / (calm() ? 1 : ms)); put(from + (to - from) * bend(t)); if (t < 1) requestAnimationFrame(f); else last?.(); }; requestAnimationFrame(f); };
    const glide = () => run(p, 1, 1100 * (1 - p) + 120, t => t * t * (3 - 2 * t), end);
    go.onclick = () => { if (!over) { touched = true; go.disabled = true; glide(); } };
    box.addEventListener('pointerdown', e => { if (over) return speak(x.c); const r = box.getBoundingClientRect(); touched = true; far = 0; held = { x: e.clientX, y: e.clientY, p, s: e.clientX - r.left < r.width / 2 ? 1 : -1 }; box.setPointerCapture(e.pointerId); box.classList.add('held'); });
    box.addEventListener('pointermove', e => { if (!held || over) return; const W = box.clientWidth, H = box.clientHeight, dx = e.clientX - held.x, dy = e.clientY - held.y; far = Math.max(far, Math.hypot(dx, dy)); put(held.p + (x.as === 'away' ? (side = Math.abs(dx) > 4 && held.p < .05 ? Math.sign(dx) : side, dx * side / (W * .42)) : x.as === 'me' ? dy / (H * .45) : x.as === 'glad' ? -dy / (H * .4) : dx * held.s / (W * .26 - half()))); if (p > .96) end(); });
    for (const q of ['pointerup', 'pointercancel']) box.addEventListener(q, () => { if (!held) return; held = null; box.classList.remove('held'); if (p > .55 || far < 6) glide(); else run(p, 0, 260, t => 1 - (1 - t) ** 3); });
    box.addEventListener('keydown', e => { const d = { ArrowRight: .15, ArrowUp: .15, ArrowLeft: -.15, ArrowDown: -.15 }[e.key]; if (d && !over) { e.preventDefault(); touched = true; put(p + d); if (p > .96) end(); } });
    // untouched, it shows once which way it goes
    showHow('do-' + x.as, el, { after: 900, at: a, move: q => { if (!over && !held) put(q * .4); } });
  },
  slot(st, _, el, foot) {
    const x = k.run().u.slots[st.n], own = me(), of = [...x.o, ...(x.me && own ? [[own, '', '', '', 1]] : []), ...(x.land && home() && home()[0] !== 'CN' ? [[home()[2], home()[3], `I’m from ${the(home()[1])}.`, `我是${home()[2]}人。`]] : [])], done = new Set(); let busy = false, free = false;
    const size = r => r.reduce((n, [t]) => n + (t ? [...t].length : 2.2), 0), long = x.me || x.land || size(x.a) < 7 ? 0 : Math.max(size(x.q), size(x.a)) + .3;   // a long line gets smaller letters, so that it stays one line
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd mopen mslot${long ? ' mlong' : ''}"${long ? ` style="--c:${long};--k:${x.a.length}"` : ''}><div class="mrw" lang="zh-CN">${row(x.q, x.at)}</div><i class="mdrop" aria-hidden="true"></i><div class="mrw" lang="zh-CN">${row(x.a)}</div><p class="wse">${esc(x.qe)}</p></div><div class="wadd">${of.map((o, i) => `<button class="wti" data-i="${i}"${o[4] ? ` style="--n:${[...o[0]].length}"` : ''}><b lang="${o[4] ? 'en' : 'zh-CN'}">${esc(o[0])}</b></button>`).join('')}</div>`;
    const box = $('.wnd', el), en = $('.wse', el), tiles = $$('.wti', el), hole = $('.hole', box), hz = $('b', hole), hp = $('small', hole); const how = () => { if (!x.w) return; foot.insertAdjacentHTML('afterbegin', `<button class="round how" aria-label="How it works">${icon('tip')}</button>`); $('.how', foot).onclick = () => openSheet(`<h1 class="mid">How it works</h1>${x.w.map(w => `<p class="howb">${esc(w).replace(/[\u4e00-\u9fff]+/g, '<span lang="zh-CN">$&</span>')}</p>`).join('')}`); }; foot.innerHTML = ''; how();
    const put = async t => {
      if (busy) return; busy = true; const o = of[+t.dataset.i], src = $('b', t), f = src.getBoundingClientRect(), h = hz.getBoundingClientRect(), fly = src.cloneNode(true); tiles.forEach(q => q.classList.toggle('mon', q === t)); fly.className = 'wfly'; fly.style.cssText = `left:${f.left + f.width / 2}px;top:${f.top + f.height / 2}px`; document.body.append(fly); hz.textContent = hp.textContent = '\u00a0';
      const way = fly.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${h.left + h.width / 2 - f.left - f.width / 2}px),calc(-50% + ${h.top + h.height / 2 - f.top - f.height / 2}px)) scale(.8)` }], { duration: calm() ? 1 : 380, easing: 'cubic-bezier(.3,0,.2,1)' });
      await way.finished.catch(() => {}); fly.remove(); busy = false; if (!box.isConnected) return;
      hole.classList.add('mset'); hz.textContent = o[0]; hz.lang = o[4] ? 'en' : 'zh-CN'; hp.textContent = o[1] || '\u00a0'; en.textContent = o[4] ? x.me.replace('{you}', own) : o[2]; box.classList.remove('lglow'); void box.offsetWidth; box.classList.add('lglow'); sfx('tap'); navigator.vibrate?.(8); done.add(t);
      if (!free) { free = true; k.cont(foot); how(); } speak(o[4] ? before(x.a) : o[3]);
    };
    tiles.forEach(t => { t.onclick = () => put(t); });
    wait(300).then(() => { if (el.isConnected && !done.size) speak(x.qs); }); showHow('slot', el, { after: 1500, at: tiles[0], move: q => { tiles[0].style.scale = q ? 1 - .08 * q : ''; } });
  },
  name(st, _, el, foot) {
    const x = k.run().u.slots[st.n];
    el.innerHTML = `${k.ask('And you?')}<div class="wnd mopen mslot mname"><label class="mrw" lang="zh-CN">${row(x.a)}</label><p class="wse"></p></div>`;
    const box = $('.wnd', el), hole = $('.hole', box), en = $('.wse', box); $('b', hole).outerHTML = '<input class="mnin" lang="en" type="text" maxlength="16" autocomplete="given-name" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Your name" placeholder="Your name">'; const i = $('.mnin', hole); i.value = me(); foot.innerHTML = '<button class="btn main go">That’s me</button>'; const go = $('.go', foot); let said = false;
    const ruler = document.createElement('canvas').getContext('2d'), fit = () => { const s = getComputedStyle(i), n = 26, room = el.clientWidth - [...hole.parentNode.children].reduce((w, x) => w + (x === hole ? 0 : x.offsetWidth), 0) - 48; ruler.font = `${s.fontWeight} ${n}px ${s.fontFamily}`; const w = Math.max(ruler.measureText(i.value).width, ruler.measureText(i.placeholder).width) + 8, k = Math.min(1, room / w); i.style.fontSize = n * k + 'px'; i.style.width = Math.ceil(w * k) + 'px'; };   // a long name is set smaller, never cut off
    const paint = () => { const n = tidy(i.value); hole.classList.toggle('mset', !!n); en.textContent = n ? `My name is ${n}.` : ''; go.disabled = !n; fit(); }; paint(); i.addEventListener('input', paint);
    // it says the first words and leaves the name for the learner to say
    go.onclick = async () => { const n = tidy(i.value); if (!n || said) return; said = true; mem?.setItem(KEY, n); i.blur(); box.classList.add('lglow'); sfx('right'); k.cont(foot); speak(before(x.a)); };
    i.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go.click(); } });
  }
});
