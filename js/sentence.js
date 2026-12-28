// The end of the introduction (Base Camp, z0): one whole sentence, from noise to meaning (content/camp.json "wonders", "want").
//   whole  a sentence is heard and seen in one piece; then it comes apart, and each piece opens under a finger
//   snap   the pieces are put back in order by hand, and lock into one line that is said as one
//   swap   我想 stands still, what comes after it is exchanged: the pattern is seen, never explained
//   after  the same sentence, the same picture as at the start, and now it says something
// As in the rest of the introduction nothing is marked, and the main button does it for whoever does not want to.
import { $, $$, esc, say } from './core.js';
import { speak } from './audio.js';
import { sfx } from './sfx.js';
import { lead, still } from './wonders.js';
import { state } from './store.js';
import { rightOrder, ORDERS } from './orders.js';

const wait = ms => new Promise(r => setTimeout(r, ms)), plain = s => s.replace(/[^\u4e00-\u9fff]/g, ''), same = (a, b) => a === b, here = el => el.isConnected && !el.closest('.out');
const words = x => x.t.map(r => r[0]);
// each character lights up as it is said (x.at: when, in seconds): counted from the moment the voice starts, at the speed it speaks
const sung = (box, x) => {
  if (still()) return; addEventListener('yh:say', e => { if (e.detail.text !== x.s) return; const v = Math.max(.5, Math.min(2, +state.opt.speed || 1));
    $$('.sng', box).forEach((c, i) => { c.getAnimations().forEach(a => a.cancel()); c.animate([{ opacity: .42 }, { opacity: .42, offset: .3 }, { opacity: 1 }], { duration: 260, delay: Math.max(0, x.at[i] * 1000 / v - 80), fill: 'backwards', easing: 'ease-out' }); }); }, { once: true });
};
const chars = z => [...z].map(c => `<span class="sng">${esc(c)}</span>`).join('');
// said once, with its button lit, the way a tap does it
const tell = async (box, x) => { const b = $('.say', box); b.classList.add('on'); sung(box, x); await speak(x.s); b.classList.remove('on'); };

export const sentence = k => ({
  whole(st, _, el, foot) {
    const x = k.run().u.wonders[st.n];
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd snt"><button class="snr" lang="zh-CN" data-say="${esc(x.s)}">${x.t.map(([z, p, e]) => `<span class="snp"><small lang="zh-Latn">${esc(p)}</small><b>${chars(z)}</b><em lang="en">${esc(e)}</em></span>`).join('')}</button>${say(x.s, 'Hear it again', 'snd')}</div>`;
    const box = $('.wnd', el), ask = $('.ask', el); let ps = $$('.snp', box); k.cont(foot, 'Open it'); box.addEventListener('click', e => { if (e.target.closest('.say,button.snr')) sung(box, x); });
    const open = b => { if (!b.classList.contains('sno')) { b.classList.add('sno'); sfx('reveal'); } speak(b.dataset.say); if (ps.every(p => p.classList.contains('sno'))) free(); };
    let free = () => {};
    // the line comes apart where its words do: the letters stand where they stood, only the gaps grow
    $('.go', foot).onclick = () => {
      ask.style.minHeight = ask.offsetHeight + 'px'; const was = ps.map(p => p.getBoundingClientRect().left); ask.textContent = x.tap; box.classList.add('snx'); sfx('turn');
      // one button becomes four
      const row = document.createElement('div'); row.className = 'snr'; row.lang = 'zh-CN'; ps = ps.map(p => { const b = document.createElement('button'); b.className = 'snp'; b.append(...p.childNodes); row.append(b); return b; }); $('.snr', box).replaceWith(row);
      ps.forEach((p, i) => { p.dataset.say = x.t[i][0]; p.setAttribute('aria-label', x.t[i][0]); if (!still()) p.animate([{ transform: `translateX(${was[i] - p.getBoundingClientRect().left}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.3,.5,1)' }); });
      free = lead(k, foot, async () => { for (const p of ps) if (!p.classList.contains('sno')) { if (!here(el)) return $('.go', foot) && ($('.go', foot).disabled = false); open(p); await wait(1050); } });
    };
    box.addEventListener('click', e => { const b = e.target.closest('button.snp'); if (b) { e.stopPropagation(); open(b); } });
    wait(350).then(() => { if (here(el)) tell(box, x); });
  },
  snap(st, _, el, foot) {
    const x = k.run().u.wonders[st.n], want = words(x), n = want.length, tiles = [...st.tiles]; if (tiles.join() === want.join()) tiles.push(tiles.shift());   // never already in order
    el.innerHTML = `${k.ask(esc(x.put))}<div class="wnd snt snb"><div class="tray"></div><p class="wse">${esc(x.e)}</p></div><div class="tiles"></div>`;
    const box = $('.wnd', el), tray = $('.tray', box), bank = $('.tiles', el); let over = false;
    // the first piece that does not stand where it would in the sentence (in whichever of its right orders goes on longest) is ringed until something is moved
    const mark = got => { const far = o => { let i = 0, at = 0; while (i < n && o.startsWith(got[i], at)) at += got[i++].length; return i; }; $$('.tile', tray)[Math.max(...[plain(x.s), ...(ORDERS.get(plain(x.s)) || [])].map(far))]?.classList.add('snw'); };
    const check = got => {
      if (over || got.length < n) return; const now = got.join(''), ok = rightOrder(now, plain(x.s), same);
      // not a sentence yet: it does not hold, and the pieces stay where they can be moved
      if (!ok) { mark(got); if (!still()) tray.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); return; }
      over = true; b.lock(); free(); wait(still() ? 0 : 330).then(() => join(now + '。'));
    };
    // the gaps close and four pieces are one line
    const join = line => {
      if (!box.isConnected) return; const ts = $$('.tile', tray), was = ts.map(t => t.getBoundingClientRect().left); tray.classList.add('snj'); tray.dataset.say = line; tray.setAttribute('role', 'button');
      if (!still()) ts.forEach((t, i) => t.animate([{ transform: `translateX(${was[i] - t.getBoundingClientRect().left}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.5,0,.2,1.25)' }));
      box.classList.add('lglow'); sfx('match'); navigator.vibrate?.(12); wait(still() ? 0 : 200).then(() => { if (here(el)) speak(line); });
    };
    const b = k.board({ tiles }, tray, bank, { limit: n, onChange() { for (const t of $$('.snw', el)) t.classList.toggle('snw', false); }, onRest: check });
    const free = lead(k, foot, async () => {
      for (const t of $$('.tile', tray)) t.click(); await wait(still() ? 20 : 320);   // whatever lies there goes home first
      for (const w of want) { if (over) return; if (!here(el)) { $('.go', foot).disabled = false; return; } const t = $$('.tile', bank).find(t => $('b', t).textContent === w); if (t) t.click(); await wait(still() ? 60 : 620); }
    });
  },
  swap(st, _, el, foot) {
    const x = k.run().u.wonders[st.n], of = x.of, face = i => `<b lang="zh-CN">${esc(of[i][0])}</b>`; let at = 0, busy = false;
    el.innerHTML = `${k.ask(esc(x.h))}<div class="wnd snt snc"><button class="sng2" data-say="${esc(of[0][2])}"><b lang="zh-CN">${esc(x.stay[0])}</b><span class="snh" lang="zh-CN">${face(0)}</span><em>${esc(x.stay[1])}</em><em class="snv">${esc(of[0][1])}</em></button></div><div class="wadd"><button class="wti snk" data-i="1">${face(1)}</button></div>`;
    const box = $('.wnd', el), line = $('.sng2', box), hole = $('.snh', box), en = $('.snv', box), tile = $('.snk', el);
    // Continue is there while the tea stands in the line; put the first words back and the button is what it was
    const show = () => lead(k, foot, async () => { while (busy) await wait(50); if (!at) swap(); });
    const swap = async () => {
      if (busy) return; busy = true; const to = +tile.dataset.i; if (!to) free = show(); const a = $('b', tile), b = $('b', hole), f = a.getBoundingClientRect(), h = b.getBoundingClientRect(), out = at; box.classList.remove('near');
      tile.style.transition = 'none'; tile.style.translate = ''; const home = a.getBoundingClientRect(); tile.style.transition = '';   // (it may have been dragged: what comes out goes to where it lay)
      const cross = (i, p, q, bend) => { const ink = i === to ? ['#fff', '#ff9db3'] : ['#ff9db3', '#fff']; const s = document.createElement('b'); s.className = 'wfly snf'; s.lang = 'zh-CN'; s.textContent = of[i][0]; s.style.cssText = `left:${p.left + p.width / 2}px;top:${p.top + p.height / 2}px;font-size:${getComputedStyle(i === to ? a : b).fontSize}`; document.body.append(s); const dx = q.left + q.width / 2 - p.left - p.width / 2, dy = q.top + q.height / 2 - p.top - p.height / 2; return s.animate([{ transform: 'translate(-50%,-50%)', color: ink[0] }, { transform: `translate(calc(-50% + ${dx / 2 + bend}px),calc(-50% + ${dy / 2}px))` }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`, color: ink[1] }], { duration: still() ? 1 : 460, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {}).then(() => s.remove()); };
      // the two pass each other: one comes out, the other goes in
      a.style.visibility = b.style.visibility = 'hidden'; en.classList.add('snq'); sfx('turn'); await Promise.all([cross(to, f, h, Math.abs(f.top - h.top) < 60 ? 0 : 46), cross(out, h, home, -46)]); busy = false; if (!box.isConnected) return;
      at = to; hole.innerHTML = face(to); tile.innerHTML = face(out); tile.dataset.i = out; en.textContent = of[to][1]; en.classList.remove('snq'); line.dataset.say = of[to][2]; box.classList.remove('lglow'); void box.offsetWidth; box.classList.add('lglow'); sfx('match'); navigator.vibrate?.(10); if (to) free(); if (here(el)) speak(of[to][2]);
    };
    let free = show(), held = null;
    tile.addEventListener('pointerdown', e => { if (busy) return; held = { x: e.clientX, y: e.clientY, far: 0 }; tile.setPointerCapture(e.pointerId); tile.classList.add('drag'); });
    tile.addEventListener('pointermove', e => { if (!held) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; held.far = Math.max(held.far, Math.hypot(dx, dy)); if (held.far < 8) return; tile.style.translate = `${dx}px ${dy}px`; box.classList.toggle('near', e.clientY < box.getBoundingClientRect().bottom + 10); });
    const up = e => { if (!held) return; const far = held.far, near = box.classList.contains('near'); held = null; tile.classList.remove('drag'); box.classList.remove('near'); if (e.type === 'pointerup' && (far < 8 || near)) { tile.used = 1; swap(); } else tile.style.translate = ''; };
    tile.addEventListener('pointerup', up); tile.addEventListener('pointercancel', up); tile.addEventListener('click', () => { if (tile.used) tile.used = 0; else swap(); });
  },
  after(st, _, el, foot) {
    const x = k.run().u.wonders[st.n];
    el.innerHTML = `${k.ask(esc(x.now))}<div class="wnd snt"><button class="snr" lang="zh-CN" data-say="${esc(x.s)}"><span class="snp"><b>${chars(plain(x.s))}</b></span></button>${say(x.s, 'Hear it again', 'snd')}<p class="wse sne" aria-live="polite"></p></div><div class="opts">${st.opts.map(o => `<button>${esc(o)}</button>`).join('')}</div>`;
    const box = $('.wnd', el), opts = $('.opts', el); foot.innerHTML = '<button class="btn main go" disabled>Finish</button>'; box.addEventListener('click', e => { if (e.target.closest('[data-say]')) sung(box, x); });
    opts.onclick = e => { const b = e.target.closest('button'); if (!b || opts.classList.contains('told')) return; opts.classList.add('told'); for (const o of $$('button', opts)) o.classList.add(o.textContent === x.o[0] ? 'yes' : 'no'); const ok = b.textContent === x.o[0]; b.classList.add('yrs'); $('.ask', el).textContent = ok ? x.got : x.miss; if (ok) sfx('right'); $('.sne', box).textContent = x.e; box.classList.add('snu'); k.cont(foot, 'Finish'); tell(box, x); };
    wait(350).then(() => { if (here(el) && !opts.classList.contains('told')) tell(box, x); });
  }
});
