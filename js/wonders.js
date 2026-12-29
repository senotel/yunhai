// The introduction to Chinese: small wonders under a finger (content/camp.json "wonders"). Nothing here is a test of memory: what is asked can
// be seen. Each can be done by dragging, by a tap, or with the main button, which does it for you until it says Continue.
//   turn   a real thing turns into its character while the finger moves, and back
//   two    two characters just met stand side by side: what are they together?
//   fuse   one character put to another makes a new one
//   same   the person changes, the verb never does
//   sky    everything that can now be read, among the stars
import { $, $$, esc } from './core.js';
import { speak } from './audio.js';
import { sfx } from './sfx.js';

const COLS = 6, FRAMES = 36;
export const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const sheet = {}, load = n => sheet[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { delete sheet[n]; no(); }; i.src = `art/turn/${n}.webp`; });
// a character standing in space: the same solid as in the film where there is one, plain type elsewhere
const SOLID = { 山: 'shan', 火: 'huo', 木: 'mu', 休: 'xiu', 林: 'lin', 森: 'sen' }, solid = (c, cls = '') => SOLID[c] ? `<b lang="zh-CN" class="wg solid ${cls}"><img src="art/turn/c-${SOLID[c]}.webp" alt="${esc(c)}" draggable="false"></b>` : glyph(c, cls);
const glyph = (c, cls = '') => `<b lang="zh-CN" class="wg ${cls}">${esc(c)}</b>`;
const cap = x => `<p class="wcap"><b>${esc(x.p)}</b><span>${esc(x.e)}</span></p>`;
// the main button: does the thing for the learner, then leads on (the second half of a double tap on the button before it does not count)
export const lead = (k, foot, act, label = 'Show me') => { const t0 = performance.now(); foot.innerHTML = `<button class="btn ${label === "Show me" ? "soft skip2" : "main"} go">${label}</button>`; const b = $('.go', foot); let done = false; b.onclick = () => { if (!done && performance.now() - t0 > 400) { b.disabled = true; act(); } }; return (last = 'Continue') => { if (done) return; done = true; k.cont(foot, last); }; };

export const wonders = k => ({
  turn(st, _, el, foot) {
    const x = k.run().u.wonders[st.n]; el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd turn" role="slider" tabindex="0" aria-label="${esc(x.h)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><canvas aria-hidden="true"></canvas>${cap(x)}<i class="wtr" aria-hidden="true"><i></i><b></b></i></div>`;
    const box = $('.wnd', el), cv = $('canvas', box), g = cv.getContext('2d'); let img = null, p = 0, to = 0, drawn = -1, raf = 0, held = null, told = false;
    const free = lead(k, foot, () => glide());
    const paint = () => {
      const f = Math.round(p * (FRAMES - 1)); box.style.setProperty('--p', p); if (!img || f === drawn) return; drawn = f; const w = img.naturalWidth / COLS, h = img.naturalHeight / Math.ceil(FRAMES / COLS), s = Math.max(cv.width / w, cv.height / h);   // the picture fills the stage; what is cut off is floor or air
      g.imageSmoothingQuality = 'high'; g.drawImage(img, (f % COLS) * w + 1, Math.floor(f / COLS) * h + 1, w - 2, h - 2, (cv.width - w * s) * (st.n === 'yue' ? .9 - .4 * p : .5), (cv.height - h * s) * .2, w * s, h * s);
    };
    const step = () => { raf = 0; if (!box.isConnected) return; p += (to - p) * .28; if (Math.abs(to - p) < .002) p = to; paint(); full(p > .985); if (p !== to) raf = requestAnimationFrame(step); };
    const go = v => { to = Math.max(0, Math.min(1, v)); box.setAttribute('aria-valuenow', Math.round(to * 100)); raf ||= requestAnimationFrame(step); };
    // let go near the end and it finishes by itself; the button does the whole turn, unhurried
    const glide = () => { const a = to, t0 = performance.now(), d = still() ? 1 : 1500 * (1 - a) + 200, run = now => { if (!box.isConnected || held) return; const t = Math.min(1, (now - t0) / d); go(a + (1 - a) * (t * t * (3 - 2 * t))); if (t < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); };
    const full = on => { if (on === box.classList.contains('is')) return; box.classList.toggle('is', on); if (on) { if (!told) { sfx('right'); navigator.vibrate?.(10); } speak(x.c); told = true; free(); } };
    const size = () => { const r = box.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1); cv.width = r.width * q; cv.height = r.height * q; drawn = -1; paint(); }; size(); new ResizeObserver(() => { if (box.isConnected) size(); }).observe(box);
    load(st.n).then(i => { if (!box.isConnected) return; img = i; paint(); box.classList.add('on'); }, () => { box.classList.add('on', 'bare'); $('.wcap', box).insertAdjacentHTML('beforebegin', `<b class="wbig" lang="zh-CN">${esc(x.c)}</b>`); });
    const nx = k.run().q.slice(k.run().i + 1).find(s => s.type === 'turn'); if (nx) load(nx.n).catch(() => {});
    box.addEventListener('pointerdown', e => { held = { x: e.clientX, y: e.clientY, at: to, far: 0 }; box.setPointerCapture(e.pointerId); box.classList.add('held'); });
    box.addEventListener('pointermove', e => { if (!held) return; const dx = e.clientX - held.x; held.far = Math.max(held.far, Math.abs(dx), Math.abs(e.clientY - held.y)); go(held.at + dx / (box.clientWidth * .72)); });
    const up = () => { if (!held) return; const tap = held.far < 8; held = null; box.classList.remove('held'); if (tap && to > .98) speak(x.c); else if (tap || to > .8) glide(); }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('keydown', e => { const d = { ArrowRight: .1, ArrowUp: .1, ArrowLeft: -.1, ArrowDown: -.1 }[e.key]; if (d) { e.preventDefault(); go(to + d); } });
  },
  two(st, _, el, foot) {
    const x = k.run().u.wonders[st.n];
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd wpair">${x.of.map(([c, e]) => `<button data-say="${esc(c)}">${solid(c)}<small>${esc(e)}</small></button>`).join('')}</div>`;
    // a guess, so nothing is marked: the answer lights up, and the two characters step together
    foot.innerHTML = '<button class="btn main go" disabled>Continue</button>'; const box = document.createElement('div'); box.className = 'opts'; box.innerHTML = st.opts.map(o => `<button>${esc(o)}</button>`).join(''); el.append(box);
    box.onclick = e => { const b = e.target.closest('button'); if (!b || box.classList.contains('told')) return; box.classList.add('told'); for (const o of $$('button', box)) o.classList.add(o.textContent === x.o[0] ? 'yes' : 'no'); const w = $('.wnd', el); w.classList.add('as1'); w.insertAdjacentHTML('beforeend', cap({ p: x.p, e: x.o[0].toLowerCase() })); b.classList.add('yrs'); if (b.textContent === x.o[0]) sfx('right'); speak(x.c); k.cont(foot); };
  },
  fuse(st, _, el, foot) {
    const x = k.run().u.wonders[st.n]; let n = 0; for (const a of x.add) if (SOLID[a[2]]) new Image().src = `art/turn/c-${SOLID[a[2]]}.webp`;
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd fuse"><button class="wbase" aria-label="Hear ${esc(x.at[1])}, ${esc(x.at[2])}" data-say="${esc(x.at[0])}">${solid(x.at[0])}</button>${cap({ p: x.at[1], e: x.at[2] })}</div><div class="wadd">${x.add.map(a => `<button class="wti" aria-label="${esc(a[1])}"><b lang="zh-CN">${esc(a[0])}</b><small>${esc(a[1])}</small></button>`).join('')}</div>`;
    const box = $('.wnd', el), base = $('.wbase', el), tiles = $$('.wti', el), free = lead(k, foot, () => auto());
    const put = t => {
      if (t.disabled || n >= x.add.length) return; const a = x.add[n++], from = t.getBoundingClientRect(), aim = base.getBoundingClientRect(); t.classList.add('gone'); t.disabled = true;
      const fly = $('b', t).cloneNode(true); fly.className = 'wfly'; fly.style.cssText = `left:${from.left + from.width / 2}px;top:${from.top + from.height / 2}px`; document.body.append(fly); t.style.translate = '';
      const land = () => { fly.remove(); base.dataset.say = a[2]; base.innerHTML = solid(a[2], 'new'); const c = $('.wcap', box); c.innerHTML = `<b>${esc(a[3])}</b><span>${esc(a[4])}</span>`; box.classList.remove('lglow'); void box.offsetWidth; box.classList.add('lglow'); sfx('right'); navigator.vibrate?.(10); speak(a[2]); if (n === x.add.length) free(); };
      const m = fly.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${aim.left + aim.width / 2 - from.left - from.width / 2}px),calc(-50% + ${aim.top + aim.height / 2 - from.top - from.height / 2}px)) scale(1.7)`, opacity: .2 }], { duration: still() ? 1 : 340, easing: 'cubic-bezier(.3,0,.2,1)' }); m.onfinish = land; m.oncancel = land;
    };
    const auto = async () => { for (const t of tiles) { if (!box.isConnected) return; if (!t.disabled) { put(t); await new Promise(r => setTimeout(r, 1500)); } } };
    for (const t of tiles) {
      let at = null; t.addEventListener('pointerdown', e => { if (t.disabled) return; at = { x: e.clientX, y: e.clientY, far: 0 }; t.setPointerCapture(e.pointerId); t.classList.add('drag'); });
      t.addEventListener('pointermove', e => { if (!at) return; const dx = e.clientX - at.x, dy = e.clientY - at.y; at.far = Math.max(at.far, Math.hypot(dx, dy)); t.style.translate = `${dx}px ${dy}px`; const r = box.getBoundingClientRect(); box.classList.toggle('near', e.clientY < r.bottom + 10); });
      const up = e => { if (!at) return; const far = at.far, near = box.classList.contains('near'); at = null; t.classList.remove('drag'); box.classList.remove('near'); if (e.type === 'pointerup' && (far < 8 || near)) { t.dataset.used = 1; put(t); } else t.style.translate = ''; };
      t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up); t.addEventListener('click', () => { if (!t.disabled && !t.dataset.used) put(t); });
    }
  },
  same(st, _, el, foot) {
    const x = k.run().u.wonders[st.n], [v, vp] = x.v;
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd same"><div class="wsz" lang="zh-CN"><span class="who"></span><span class="vb"><small lang="zh-Latn">${esc(vp)}</small><b>${esc(v)}</b></span></div><p class="wse"></p></div><div class="wseg" role="radiogroup" aria-label="Who">${x.i.map((r, i) => `<button role="radio" data-i="${i}">${esc(r[2] === 'I' ? 'I' : r[2].toLowerCase())}</button>`).join('')}<i aria-hidden="true"></i></div>`;
    const who = $('.who', el), en = $('.wse', el), seg = $('.wseg', el), bs = $$('button', seg); let at = -1, held = false; seg.style.setProperty('--n', bs.length); k.cont(foot);
    const pick = (i, loud = true) => { if (i === at) return; at = i; const [c, p, e, b] = x.i[i]; seg.style.setProperty('--i', i); bs.forEach((q, j) => q.setAttribute('aria-checked', j === i)); who.innerHTML = `<small lang="zh-Latn">${esc(p)}</small><b>${esc(c)}</b>`; en.innerHTML = `${esc(e)} <b>${esc(b)}</b>`; if (loud) { sfx('tap'); speak(c + v); } };
    const find = e => { const r = seg.getBoundingClientRect(); return Math.max(0, Math.min(bs.length - 1, Math.floor((e.clientX - r.left) / r.width * bs.length))); };
    seg.addEventListener('pointerdown', e => { held = true; seg.setPointerCapture(e.pointerId); pick(find(e)); }); seg.addEventListener('pointermove', e => { if (held) pick(find(e)); }); for (const q of ['pointerup', 'pointercancel']) seg.addEventListener(q, () => { held = false; });
    seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
    pick(0, false); speak(x.i[0][0] + v);
  },
  sky(st, _, el, foot) {
    const x = k.run().u.wonders[st.n], P = [[24, 18], [70, 10], [49, 28], [80, 36], [19, 45], [52, 53], [80, 62], [30, 70], [66, 82]];
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd sky"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${P.map(p => p.join()).join(' ')}"/></svg>${x.i.map((r, i) => `<button class="wst" data-say="${esc(r[0])}" style="left:${P[i][0]}%;top:max(${P[i][1]}%,48px);--d:${i * 90}ms">${glyph(r[0])}<small>${esc(r[2])}</small></button>`).join('')}</div>`;
    $('.wnd', el).addEventListener('click', e => { e.target.closest('.wst')?.classList.add('lglow'); }); k.cont(foot);
  }
});
