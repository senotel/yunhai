// The photo album (Base Camp, Chapter 4): who belongs to whom, and a page of the learner's own.
//   chain   a red thread goes from photo to photo; every person it reaches makes the sentence one 的 longer
//   page    a photo of someone the learner knows, or a face drawn with a finger, and captions that write themselves. Kept on this device only.
import { $, $$, esc } from './core.js';
import { speak, ready } from './audio.js';
import { sfx } from './sfx.js';
import { icon } from './icons.js';
import { showHow } from './show-how.js';
import { WHO, TOO, captions } from './captions.js';

const KEY = 'yunhai.page'; let mem = null; try { mem = globalThis.localStorage || null; } catch {}
export const mine = () => { try { return JSON.parse(mem?.getItem(KEY) || 'null'); } catch { return null; } };
const keep = p => { try { p ? mem.setItem(KEY, JSON.stringify(p)) : mem.removeItem(KEY); } catch {} };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
const say = (el, t) => el.isConnected ? ready().then(() => el.isConnected && speak(t)).catch(() => {}) : null;
const corners = '<i class="al-c"></i><i class="al-c"></i><i class="al-c"></i><i class="al-c"></i>';
const come = (x, ms = 320) => { if (!calm()) x.animate([{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.16,1,.3,1)' }); };

export const album = k => ({
  /* ---------- one 的 after another ---------- */
  chain(st, _, el, foot) {
    const of = st.of, n = of.length; let at = 0, busy = false, grip = null, done = false;
    el.innerHTML = `${k.ask(esc(st.h))}<div class="al-chain${n < 4 ? ' al-three' : ''}"><svg class="al-th" aria-hidden="true"><path class="al-tied"/><path class="al-loose"/></svg>${of.map((x, i) => `<button class="al-ph al-p${i}" data-i="${i}" aria-label="${i ? 'Link the next photo' : esc(x.e)}"><span class="al-in"><img src="art/place/${x.art}.webp" alt="" draggable="false">${corners}</span><em class="al-pin"></em></button>`).join('')}</div><div class="al-say"><p class="al-zh" lang="zh-CN"></p><p class="al-en" aria-live="polite"></p></div>`;
    foot.innerHTML = ''; const box = $('.al-chain', el), ph = $$('.al-ph', el), zh = $('.al-zh', el), en = $('.al-en', el), tied = $('.al-tied', el), loose = $('.al-loose', el);
    const pin = i => { const b = box.getBoundingClientRect(), a = $('.al-pin', ph[i]).getBoundingClientRect(); return [a.left + a.width / 2 - b.left, a.top + a.height / 2 - b.top]; };
    const arc = ([a, b], [c, d]) => { const l = Math.hypot(c - a, d - b); return `M${a} ${b}Q${(a + c) / 2} ${(b + d) / 2 + l * .16} ${c} ${d}`; };
    const draw = () => { tied.setAttribute('d', of.slice(0, at).map((_, i) => arc(pin(i), pin(i + 1))).join('')); };
    // the pieces the last link added are the ones in red
    const tell = () => { const a = of[at].t, b = at ? of[at - 1].t.length : 0; zh.innerHTML = a.reduce((o, t, i) => { const s = `<b${i >= b && at ? ' class="al-new"' : ''}>${esc(t)}</b>`; t === '的' ? o[o.length - 1] += s : o.push(s); return o; }, []).map(s => `<span>${s}</span>`).join(''); en.textContent = of[at].e; come(en); };
    const show = () => ph.forEach((p, i) => { p.classList.toggle('al-seen', i <= at); p.classList.toggle('al-next', i === at + 1); p.disabled = i > at + 1; if (i <= at) p.setAttribute('aria-label', of[i].e); });
    const link = async from => {
      if (busy || at >= n - 1) return; busy = true; const a = pin(at), b = pin(at + 1), f = from || a;
      if (!calm()) await new Promise(r => { const t0 = performance.now(), ms = from ? 130 : 380, go = now => { const t = Math.min(1, (now - t0) / ms), e = 1 - (1 - t) ** 3; loose.setAttribute('d', arc(a, [f[0] + (b[0] - f[0]) * e, f[1] + (b[1] - f[1]) * e])); t < 1 && el.isConnected ? requestAnimationFrame(go) : r(); }; requestAnimationFrame(go); });
      if (!el.isConnected) return; loose.setAttribute('d', ''); at++; draw(); sfx('match'); navigator.vibrate?.(12); show(); tell(); await say(el, of[at].z); busy = false;
      if (at === n - 1 && !done && el.isConnected) { done = true; k.cont(foot); }
    };
    const near = e => { const r = ph[at + 1]?.getBoundingClientRect(); return !!r && e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 14 && e.clientY < r.bottom + 14; };
    box.addEventListener('pointerdown', e => { if (e.button || busy || done) return; const p = e.target.closest('.al-ph'); if (!p || +p.dataset.i !== at) return; grip = [e.clientX, e.clientY, 0]; box.setPointerCapture(e.pointerId); });
    box.addEventListener('pointermove', e => { if (!grip) return; if (Math.hypot(e.clientX - grip[0], e.clientY - grip[1]) > 6) grip[2] = 1; if (!grip[2]) return; const b = box.getBoundingClientRect(), q = [e.clientX - b.left, e.clientY - b.top]; loose.setAttribute('d', arc(pin(at), q)); if (near(e)) { grip = null; link(q); } });
    const up = e => { if (!grip) return; const g = grip; grip = null; loose.setAttribute('d', ''); if (!g[2] && e.type === 'pointerup') say(el, of[at].z); };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('click', e => { const i = +e.target.closest('.al-ph')?.dataset.i; if (i === at + 1) link(); else if (i < at) say(el, of[i].z); });
    ph.forEach(p => p.addEventListener('keydown', e => { if (+p.dataset.i === at && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); say(el, of[at].z); } }));
    const ro = new ResizeObserver(() => el.isConnected ? draw() : ro.disconnect()); ro.observe(box);
    show(); tell(); draw(); wait(380).then(() => { if (!at) say(el, of[0].z); });
    const reach = q => { const a = pin(0), b = pin(1); return [a[0] + (b[0] - a[0]) * q * .85, a[1] + (b[1] - a[1]) * q * .85]; };
    showHow('chain', el, { after: 1300, at: q => { const b = box.getBoundingClientRect(), c = reach(q); return [b.left + c[0], b.top + c[1]]; }, move: q => { if (!at && !busy && !grip) loose.setAttribute('d', q ? arc(pin(0), reach(q)) : ''); } });
  },

  /* ---------- a page of one's own ---------- */
  page(st, _, el, foot) {
    let p = mine() || {}, ink = false;
    el.innerHTML = `${k.ask('')}<div class="al-page"><div class="al-own"><span class="al-in"></span></div><div class="al-caps"></div></div><div class="al-pick"></div>`;
    foot.innerHTML = ''; const ask = $('.ask', el), own = $('.al-in', el), caps = $('.al-caps', el), pick = $('.al-pick', el);
    const picture = () => { own.innerHTML = (p.src ? `<img src="${p.src}" alt="">` : '') + corners; if (p.src) { const i = $('img', own); if (!calm()) i.animate([{ opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }); } };
    const lines = last => { const c = captions(p); caps.innerHTML = c.map(([z, e]) => `<button class="al-cap" data-z="${z}"><b lang="zh-CN">${z}</b><small>${e}</small></button>`).join('') + '<i class="al-ln" aria-hidden="true"></i>'.repeat(3 - c.length); const x = last && $$('.al-cap', caps).pop(); if (x) { if (!calm()) x.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 700, easing: 'cubic-bezier(.4,0,.3,1)' }); sfx('match'); say(el, x.dataset.z); } };
    caps.onclick = e => { const b = e.target.closest('.al-cap'); if (b) say(el, b.dataset.z); };
    const choose = (h, xs, then) => { ask.textContent = h; pick.innerHTML = xs.map(([z, e], i) => `<button class="wti al-t" data-i="${i}"><b lang="zh-CN" style="--n:${z.length}">${z}</b></button>`).join(''); come(pick); $$('.al-t', pick).forEach(b => { b.onclick = () => { pick.innerHTML = ''; then(+b.dataset.i); keep(p); lines(true); setTimeout(() => el.isConnected && next(), calm() ? 300 : 900); }; }); };
    const next = () => {
      if (!p.src) return start();
      if (!p.w) { ask.textContent = 'He or she?'; pick.innerHTML = ''; const o = ['他', '她']; choose('He or she?', o.map(z => [z]), i => { p.w = o[i]; }); return; }
      if (!p.r) { const o = Object.keys(WHO); return choose(`Who is ${p.w === '她' ? 'she' : 'he'} to you?`, o.map(z => [z]), i => { p.r = o[i]; }); }
      if (!p.too) { const o = Object.keys(TOO[p.r]); return choose('And what else?', o.map(z => [TOO[p.r][z][0]]), i => { p.too = o[i]; }); }
      if (p.cn == null) return choose('Chinese, or not?', [['是中国人'], ['不是中国人']], i => { p.cn = !i; });
      end();
    };
    const end = () => { ask.textContent = 'Your page. Show it to someone.'; pick.innerHTML = '<button class="btn quiet al-again">Make another</button>'; $('.al-again', pick).onclick = () => { p = {}; keep(null); foot.innerHTML = ''; picture(); lines(); start(); }; k.cont(foot); };
    const start = () => {
      ask.textContent = 'Who belongs here?'; pick.innerHTML = `<label class="btn main al-file">Choose a photo<input type="file" accept="image/*" class="vh"></label><button class="btn quiet al-draw">${icon('pencil')}Draw a face</button>`;
      $('input', pick).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const b = await createImageBitmap(f), s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 360; c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) * .35, s, s, 0, 0, 360, 360); take(c); } catch { ask.textContent = 'That file won’t open. Try another photo.'; } };
      $('.al-draw', pick).onclick = paper;
    };
    const take = c => { p = { src: c.toDataURL('image/jpeg', .8) }; keep(p); sfx('match'); picture(); next(); };
    const paper = () => {
      ink = false; ask.textContent = 'Draw them. Two eyes will do.'; own.innerHTML = '<canvas width="360" height="360" aria-label="Draw a face with your finger"></canvas>' + corners; const c = $('canvas', own), g = c.getContext('2d'); let a = null;
      const clear = () => { g.fillStyle = '#f6f1e6'; g.fillRect(0, 0, 360, 360); g.strokeStyle = '#1a2751'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; }; clear();
      pick.innerHTML = '<button class="btn main al-ok" disabled>Put it in</button><button class="btn quiet al-draw">Start over</button>'; const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 360, (e.clientY - r.top) / r.height * 360]; };
      c.onpointerdown = e => { c.setPointerCapture(e.pointerId); a = at(e); g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + .1, a[1]); g.stroke(); if (!ink) { ink = true; $('.al-ok', pick).disabled = false; } };
      c.onpointermove = e => { if (!a) return; const b = at(e); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); a = b; }; c.onpointerup = c.onpointercancel = () => { a = null; };
      $('.al-ok', pick).onclick = () => take(c); $('.al-draw', pick).onclick = paper;
    };
    picture(); lines(); next();
  }
});
