// The steps of a Side Trail (js/natural.js): the exam's line and the line people say, side by side; what was just said; which line fits; two piles
import { $, $$, esc, say, line, plain } from './core.js';
import { speak } from './audio.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { PAIRS } from './natural.js';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.hasAttribute('data-calm');
const row = s => `${line(s, { mark: -1 })}<p class="en">${esc(s.e)}</p>`;
export const naturalSteps = k => ({
  // the exam's line first, alone and large. One press, and it makes room for the other
  ways(st, _, el, foot) {
    const p = PAIRS[st.n];
    el.innerHTML = `${k.ask(esc(p.on))}<div class="nways"><div class="card nw1"><small>On the exam</small>${row(p.x)}${say(plain(p.x))}</div><div class="card nw2" hidden><small>${icon('dialogue')}In real life</small>${row(p.n)}${say(plain(p.n))}</div><p class="nwhy" hidden>${esc(p.why)}</p></div>`;
    const one = $('.nw1', el), two = $('.nw2', el), why = $('.nwhy', el);
    foot.innerHTML = '<button class="btn main go">In real life</button>';
    $('.go', foot).onclick = async () => {
      const was = one.getBoundingClientRect().top; two.hidden = why.hidden = false; one.classList.add('nwo'); sfx('reveal');
      if (!calm()) { const d = was - one.getBoundingClientRect().top; if (d) one.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); two.animate([{ opacity: 0, transform: 'translateY(26px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,1.1,.3,1)', fill: 'backwards', delay: 60 }); why.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 420, fill: 'backwards' }); }
      k.cont(foot); const b = $('.say', two); b.classList.add('on'); await speak(plain(p.n)); b.classList.remove('on');
    };
    speak(plain(p.x));
  },
  overhear(st, _, el, foot) {
    const p = PAIRS[st.n], text = plain(p.n); el.innerHTML = `${k.ask('What did they say?')}<div class="stim">${k.ears('')}</div>`;
    k.choices(el, foot, st.opts, p.n.e, (ok, pick) => k.judge(ok, foot, [{ s: p.n }], { voice: text, mine: { lab: 'You chose', html: `<p class="ans1">${esc(pick)}</p>` } }), esc, 'long'); k.voice(el, text);
  },
  moment(st, _, el, foot) {
    const p = PAIRS[st.n]; el.innerHTML = `${k.ask('What fits this moment?')}<div class="stim"><p class="qq big">${esc(p.on)}</p></div>`;
    k.choices(el, foot, st.opts.map(plain), plain(p.n), (ok, pick) => k.judge(ok, foot, [{ s: p.n }], { voice: plain(p.n), why: p.why, mine: { lab: 'You chose', html: row(st.opts.find(s => plain(s) === pick)) } }), t => line(st.opts.find(s => plain(s) === t), { mark: -1 }), 'long');
  },
  // one line at a time goes to one of two piles. A line put on the wrong pile comes back, and the right one lights up
  sides(st, _, el, foot) {
    let at = 0, slips = 0, busy = false; const left = [0, 0];
    el.innerHTML = `${k.ask('Where do you hear it?')}<div class="nsort"><div class="nlane"></div><div class="npiles">${st.of.map((t, i) => `<button class="npile" data-i="${i}"><span class="nstack"></span><b>${esc(t)}</b></button>`).join('')}</div></div>`; foot.innerHTML = '';
    const lane = $('.nlane', el), piles = $$('.npile', el);
    const deal = () => { lane.innerHTML = `<div class="ncard" lang="zh-CN">${esc(st.rows[at][0])}</div>`; const c = lane.firstChild; if (!calm()) c.animate([{ opacity: 0, transform: 'translateY(-24px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,1.2,.4,1)' }); speak(st.rows[at][0]); busy = false; };
    const put = async i => {
      if (busy || at >= st.rows.length) return; busy = true; const [t, right] = st.rows[at], c = lane.firstChild, a = c.getBoundingClientRect(), slot = $('.nstack', piles[i]), b = slot.getBoundingClientRect(), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
      if (i !== right) { slips++; sfx('no'); piles[right].classList.add('nhint'); if (!calm()) await c.animate([{ transform: 'none' }, { transform: `translate(${dx * .35}px,${dy * .35}px)`, offset: .45 }, { transform: 'none' }], { duration: 420, easing: 'ease-in-out' }).finished.catch(() => {}); busy = false; return; }
      sfx('match'); piles.forEach(p => p.classList.remove('nhint')); if (!calm()) await c.animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(.42)`, opacity: .7 }], { duration: 300, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
      if (!el.isConnected) return; left[i]++; slot.insertAdjacentHTML('beforeend', `<i lang="zh-CN">${esc(t)}</i>`); at++;
      if (at < st.rows.length) return deal(); lane.innerHTML = ''; piles.forEach(p => { p.disabled = true; }); $('.ask', el).textContent = slips ? 'All sorted' : 'Sorted, first time'; lane.innerHTML = `<div class="ndone">${icon('yes')}</div>`; sfx('right'); k.cont(foot);   // the full piles are the answer: they stay in view
    };
    piles.forEach((p, i) => { p.onclick = () => put(i); }); deal();
  }
});
