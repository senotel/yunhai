// Steps for the chapters where the learner meets people (Base Camp, from Chapter 2 on):
//   do     a word done with the hand: the light is pulled in for “I”, two lights meet, the sun is lifted. A movement that means the word is remembered longer.
//   slot   Chinese answers where it asks: the answer goes into the very place the question word stood in
//   name   the learner's own name, in the learner's first sentence. It is kept on this device only.
import { grow } from './unfold.js';
import { home, the } from './wall.js';
import { $, $$, esc } from './core.js';
import { speak } from './audio.js';
import { sfx } from './sfx.js';
import { icon } from './icons.js';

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
    const x = k.run().u.acts[st.n];
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd mact m-${x.as}" role="slider" tabindex="0" aria-label="${esc(x.h)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><canvas aria-hidden="true"></canvas><i class="mveil"></i><svg class="mth" aria-hidden="true"><path/></svg><i class="morb a"></i>${x.as === 'meet' ? '<i class="morb b"></i>' : ''}<b class="mzh" lang="zh-CN">${esc(x.c)}</b><p class="wcap"><b>${esc(x.p)}</b><span>${esc(x.e)}</span></p></div>`;
    const box = $('.wnd', el), a = $('.a', box), b = $('.b', box), path = $('path', box); alive(el, $('canvas', box), x.art, 1); requestAnimationFrame(() => box.classList.add('on')); let p = 0, held = null, over = false, side = 1;
    foot.innerHTML = '<button class="btn soft go skip2">Show me</button>'; const go = $('.go', foot);
    // where the light stands, 0 to 1 of its way
    const put = v => {
      p = Math.max(0, Math.min(1, v)); box.style.setProperty('--p', p); box.setAttribute('aria-valuenow', Math.round(p * 100)); const W = box.clientWidth, H = box.clientHeight, y = H * .4; let A, B;
      if (x.as === 'me') { A = [W / 2, H * (.18 + .5 * p)]; B = [W / 2, H + 20]; } else if (x.as === 'glad') { A = [W / 2, H * (.68 - .5 * p)]; B = [W / 2, H + 20]; } else if (x.as === 'away') { A = [W * (.5 + .56 * p * side), H * (.4 - .1 * p)]; B = [W / 2, y]; } else { A = [W * (.17 + .33 * p), y]; B = [W * (.83 - .33 * p), y]; }
      a.style.transform = `translate(${A[0]}px,${A[1]}px)`; if (b) b.style.transform = `translate(${B[0]}px,${B[1]}px)`;
      const s = (1 - p) * (x.as === 'meet' ? H * .16 : W * .16); path.setAttribute('d', x.as === 'meet' ? `M${A}Q${(A[0] + B[0]) / 2} ${y + s} ${B}` : `M${A}C${A[0] + s} ${(A[1] + B[1]) / 2} ${A[0] - s} ${(A[1] + B[1]) / 2} ${B}`);
    };
    put(0); new ResizeObserver(() => { if (box.isConnected) put(p); }).observe(box);
    const end = async () => { if (over) return; over = true; held = null; box.classList.remove('held'); put(1); box.classList.add('is'); sfx('right'); navigator.vibrate?.(12); k.cont(foot); await speak(x.c); };
    const run = (from, to, ms, bend, last) => { const t0 = performance.now(), f = now => { if (!box.isConnected || held || over) return; const t = Math.min(1, (now - t0) / (calm() ? 1 : ms)); put(from + (to - from) * bend(t)); if (t < 1) requestAnimationFrame(f); else last?.(); }; requestAnimationFrame(f); };
    const glide = () => run(p, 1, 1100 * (1 - p) + 120, t => t * t * (3 - 2 * t), end);
    go.onclick = () => { if (!over) { go.disabled = true; glide(); } };
    box.addEventListener('pointerdown', e => { if (over) return speak(x.c); const r = box.getBoundingClientRect(); held = { x: e.clientX, y: e.clientY, p, s: e.clientX - r.left < r.width / 2 ? 1 : -1 }; box.setPointerCapture(e.pointerId); box.classList.add('held'); });
    box.addEventListener('pointermove', e => { if (!held || over) return; const W = box.clientWidth, H = box.clientHeight, dx = e.clientX - held.x, dy = e.clientY - held.y; put(held.p + (x.as === 'away' ? (side = Math.abs(dx) > 4 && held.p < .05 ? Math.sign(dx) : side, dx * side / (W * .42)) : x.as === 'me' ? dy / (H * .45) : x.as === 'glad' ? -dy / (H * .4) : dx * held.s / (W * .3))); if (p > .96) end(); });
    for (const q of ['pointerup', 'pointercancel']) box.addEventListener(q, () => { if (!held) return; held = null; box.classList.remove('held'); if (p > .55) glide(); else run(p, 0, 260, t => 1 - (1 - t) ** 3); });
    box.addEventListener('keydown', e => { const d = { ArrowRight: .15, ArrowUp: .15, ArrowLeft: -.15, ArrowDown: -.15 }[e.key]; if (d && !over) { e.preventDefault(); put(p + d); if (p > .96) end(); } });
  },
  slot(st, _, el, foot) {
    const x = k.run().u.slots[st.n], own = me(), of = [...x.o, ...(x.me && own ? [[own, '', '', '', 1]] : []), ...(x.land && home() && home()[0] !== 'CN' ? [[home()[2], home()[3], `I’m from ${the(home()[1])}.`, `我是${home()[2]}人。`]] : [])], done = new Set(); let busy = false, free = false;
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd mslot"><div class="mrw" lang="zh-CN">${row(x.q, x.at)}</div><i class="mdrop" aria-hidden="true"></i><div class="mrw" lang="zh-CN">${row(x.a)}</div><p class="wse">${esc(x.qe)}</p></div>${x.w ? `<button class="lit how" aria-expanded="false">${icon('tip')}How it works</button><div class="howb" hidden>${x.w.map(w => `<p>${esc(w)}</p>`).join('')}</div>` : ''}<div class="wadd">${of.map((o, i) => `<button class="wti" data-i="${i}"${o[4] ? ` style="--n:${[...o[0]].length}"` : ''}><b lang="${o[4] ? 'en' : 'zh-CN'}">${esc(o[0])}</b></button>`).join('')}</div>`;
    const box = $('.wnd', el), en = $('.wse', el), tiles = $$('.wti', el), hole = $('.hole', box), hz = $('b', hole), hp = $('small', hole); foot.innerHTML = '<button class="btn soft go skip2">Show me</button>'; const go = $('.go', foot);
    const put = async t => {
      if (busy) return; busy = true; const o = of[+t.dataset.i], src = $('b', t), f = src.getBoundingClientRect(), h = hz.getBoundingClientRect(), fly = src.cloneNode(true); tiles.forEach(q => q.classList.toggle('mon', q === t)); fly.className = 'wfly'; fly.style.cssText = `left:${f.left + f.width / 2}px;top:${f.top + f.height / 2}px`; document.body.append(fly); hz.textContent = hp.textContent = '\u00a0';
      const way = fly.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${h.left + h.width / 2 - f.left - f.width / 2}px),calc(-50% + ${h.top + h.height / 2 - f.top - f.height / 2}px)) scale(.8)` }], { duration: calm() ? 1 : 380, easing: 'cubic-bezier(.3,0,.2,1)' });
      await way.finished.catch(() => {}); fly.remove(); busy = false; if (!box.isConnected) return;
      hole.classList.add('mset'); hz.textContent = o[0]; hz.lang = o[4] ? 'en' : 'zh-CN'; hp.textContent = o[1] || '\u00a0'; en.textContent = o[4] ? x.me.replace('{you}', own) : o[2]; box.classList.remove('lglow'); void box.offsetWidth; box.classList.add('lglow'); sfx('tap'); navigator.vibrate?.(8); done.add(t);
      if (!free) { free = true; k.cont(foot); } speak(o[4] ? before(x.a) : o[3]);
    };
    tiles.forEach(t => { t.onclick = () => put(t); }); go.onclick = () => { go.disabled = true; put(tiles.find(t => !done.has(t)) || tiles[0]); };
    const hw = $('.how', el), hb = $('.howb', el); if (hw) hw.onclick = () => { const on = hw.getAttribute('aria-expanded') !== 'true'; hw.setAttribute('aria-expanded', on); grow(hb, on).then(() => { if (on && hb.isConnected) hb.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); }); };
    wait(300).then(() => { if (el.isConnected && !done.size) speak(x.qs); });
  },
  name(st, _, el, foot) {
    const x = k.run().u.slots[st.n];
    el.innerHTML = `${k.ask('And you?')}<div class="wnd mslot mname"><div class="mrw" lang="zh-CN">${row(x.a)}</div><p class="wse"></p></div><input class="mnin" type="text" maxlength="16" autocomplete="given-name" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Your name" placeholder="Your name">`;
    const box = $('.wnd', el), i = $('.mnin', el), hole = $('.hole', box), hz = $('b', hole), en = $('.wse', box); i.value = me(); foot.innerHTML = '<button class="btn main go">That’s me</button>'; const go = $('.go', foot); let said = false;
    const paint = () => { const n = tidy(i.value); hole.classList.toggle('mset', !!n); hz.lang = 'en'; hz.textContent = n || '\u00a0'; en.textContent = n ? `My name is ${n}.` : ''; go.disabled = !n; }; paint(); i.addEventListener('input', paint);
    // it says the first words and leaves the name for the learner to say
    go.onclick = async () => { const n = tidy(i.value); if (!n || said) return; said = true; mem?.setItem(KEY, n); i.blur(); box.classList.add('lglow'); sfx('right'); k.cont(foot); speak(before(x.a)); };
    i.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go.click(); } });
  }
});
