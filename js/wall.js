// The map on the hostel wall (Base Camp, Chapter 3), and one small word that turns a sentence around:
//   from   the learner's own country: found by typing or on the map, tied to the hostel with a thread, said in their own sentence. Kept on this device only.
//   wall   every guest met in the chapter, thread by thread, the learner’s among them
//   add    吗, 不 or 也 goes into a finished line; the meaning turns with it, and turns back when the word is taken out
// data/world.json (the land in dots, every place with its Chinese name) is drawn from Natural Earth, public domain.
import { $, $$, esc, plain } from './core.js';
import { speak, ready } from './audio.js';
import { sfx } from './sfx.js';
import { me } from './meet.js';
import { showHow } from './show-how.js';

const KEY = 'yunhai.home'; let mem = null, got = null; try { mem = globalThis.localStorage || null; } catch {}
// [code, English, 汉字, pinyin], or nothing yet
export const home = () => { try { return JSON.parse(mem?.getItem(KEY) || 'null'); } catch { return null; } };
export const world = () => got ||= fetch('data/world.json').then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { got = null; throw e; });
const THE = /^(United|Netherlands|Philippines|Bahamas|Maldives|Gambia|Dominican|Central|DR Congo|Marshall|Solomon|Comoros|Seychelles)/;
export const the = en => (THE.test(en) ? 'the ' : '') + en;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms)), flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const HOSTEL = 'CN', ease = t => 1 - (1 - t) ** 3;

// how far two words are from each other, for a name typed with a slip
export function slip(a, b) { let r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n; } return r[b.length]; }
// the places a few letters can mean, best first; never none
export function find(places, text, n = 3) {
  const q = flat(text); if (!q) return [];
  const rank = p => { const [c, en, zh, py, , , al = ''] = p, a = flat(en), w = [...a.split(' '), ...al.split(' ')].filter(Boolean); if (zh.startsWith(text.trim())) return 0; if (a === q || al.split(' ').includes(q)) return 0; if (a.startsWith(q)) return 1; if (w.some(x => x.startsWith(q))) return 2; if (`${a} ${al}`.includes(q)) return 3; if (flat(py).replace(/ /g, '').startsWith(q.replace(/ /g, ''))) return 4; return 5 + Math.min(...[a, ...w].map(x => slip(q, x.slice(0, q.length + 1)))) / q.length + (a[0] === q[0] ? 0 : .3); };
  const l = places.map(p => [rank(p), p]).sort((a, b) => a[0] - b[0] || a[1][1].length - b[1][1].length), near = l.filter(x => x[0] < 5); return (near.length ? near : l).slice(0, n).map(x => x[1]);
}
// before anything is typed: the places this phone's own languages point to, then the ones with the most learners
function guess(places) { const c = [...new Set([...(navigator.languages || [navigator.language || '']).map(l => (l.match(/[-_]([A-Z]{2})\b/) || [])[1]), 'US', 'GB', 'IN', 'BR'])].filter(x => x && x !== HOSTEL); return c.map(x => places.find(p => p[0] === x)).filter(Boolean).slice(0, 3); }

// the land in dots. fly(code) goes to a place; tie(code) lays its thread to the hostel; at(x, y) says whose land a finger is on
function chart(cv, D) {
  const g = cv.getContext('2d'), rows = D.rows.map(r => r.match(/../g)), N = D.n, R = rows.length, hue = '#ff6f92', spot = Object.fromEntries(D.places.map(p => [p[0], [p[4], p[5]]])); let W = 1, H = 1, q = 1, view = [.5, .5, 1], going = 0; const lit = new Map(), ties = new Map();
  const cell = (i, j) => [(i + (j % 2 ? .5 : 0) + .25) / N, (j + .5) / R], tall = () => W * R * .866 / N, to = ([x, y]) => [((x - view[0]) * view[2] + .5) * W, (y - view[1]) * view[2] * tall() + H / 2];
  const draw = () => {
    g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); const r = W / N * view[2] * .36;
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const c = rows[j][i]; if (c === '..') continue; const [x, y] = to(cell(i, j)); if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue; const l = lit.get(c) || 0; g.fillStyle = `rgba(255,255,255,${.2 + .76 * l})`; g.beginPath(); g.arc(x, y, r * (1 + .28 * l), 0, 7); g.fill(); }
    const b = to(spot[HOSTEL]);
    for (const [c, t] of ties) {
      const a = to(spot[c]), own = c === HOSTEL, m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - Math.min(H * .2, Math.hypot(a[0] - b[0], a[1] - b[1]) * .24)]; g.strokeStyle = hue; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a);
      if (own) g.arc(a[0], a[1] - 7, 7, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * t); else for (let k = 1; k <= 40 * t; k++) { const u = k / 40; g.lineTo((1 - u) ** 2 * a[0] + 2 * u * (1 - u) * m[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m[1] + u * u * b[1]); } g.stroke();
      if (!own && t > .97) { g.fillStyle = hue; g.beginPath(); g.arc(...b, 3, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 12; g.beginPath(); g.arc(...a, 4.2, 0, 7); g.fill(); g.shadowBlur = 0;
    }
  };
  const size = () => { q = Math.min(devicePixelRatio || 1, 2.5); W = cv.clientWidth || 1; H = cv.clientHeight || 1; cv.width = W * q; cv.height = H * q; draw(); }; new ResizeObserver(() => { if (cv.isConnected) size(); }).observe(cv); size();
  const run = (ms, f) => { const n = ++going, t0 = performance.now(); if (calm()) ms = 1; return new Promise(r => { const s = now => { if (n !== going || !cv.isConnected) return r(false); const t = Math.min(1, Math.max(0, now - t0) / ms); f(t); draw(); if (t < 1) requestAnimationFrame(s); else r(true); }; requestAnimationFrame(s); }); };
  return {
    // one place at a time: the last one goes dark, the map moves so that both ends of the thread are in sight
    fly(c) { const a = spot[c], b = spot[HOSTEL], from = [...view], old = new Map(lit); ties.clear(); const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]), z = Math.max(1, Math.min(2.4, .66 / Math.max(dx, .01), H * .52 / Math.max(dy * tall(), 1))), up = Math.min(H * .2, Math.hypot(dx * W, dy * tall()) * z * .24) * .5, aim = z > 1.02 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - up / (z * tall()), z] : [.5, .5, 1]; return run(900, t => { const e = ease(t); view = from.map((v, i) => v + (aim[i] - v) * e); for (const [k, v] of old) if (k !== c) lit.set(k, v * (1 - e)); lit.set(c, Math.max(old.get(c) || 0, e)); if (t > .25) ties.set(c, ease((t - .25) / .75)); }); },
    tie(c) { return run(620, t => { lit.set(c, Math.max(lit.get(c) || 0, ease(t) * .8)); ties.set(c, Math.max(ties.get(c) || 0, ease(t))); }); },
    at(x, y) { let best = [22, null]; for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) if (rows[j][i] !== '..') { const [a, b] = to(cell(i, j)), d = Math.hypot(a - x, b - y); if (d < best[0]) best = [d, rows[j][i]]; } return best[1]; }
  };
}

export const wall = k => ({
  from(st, _, el, foot) {
    el.innerHTML = `${k.ask('Where are you from?')}<div class="wnd mopen wl"><canvas aria-hidden="true"></canvas><div class="wl-say"><div class="wl-row" lang="zh-CN"><b>我是</b><span class="wl-in"><small lang="zh-Latn">&nbsp;</small><b>&nbsp;</b></span><b>人</b></div><p class="wl-en" aria-live="polite">&nbsp;</p></div></div><input class="mnin wl-q" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Your country" placeholder="Your country"><div class="wl-pick"></div>`;
    foot.innerHTML = '<button class="btn soft go skip2">Skip</button>'; $('.go', foot).onclick = () => k.next(); const inp = $('.wl-q', el), pick = $('.wl-pick', el), slot = $('.wl-in', el), en = $('.wl-en', el), cv = $('canvas', el); let D = null, map = null, now = null, free = false;
    const show = l => { pick.innerHTML = l.map(p => `<button class="wl-c${now?.[0] === p[0] ? ' mon' : ''}" data-c="${p[0]}">${esc(p[1])}</button>`).join(''); l.forEach(p => ready(`我是${p[2]}人。`)); };
    const choose = async p => {
      if (!p || !el.isConnected) return; now = p; mem?.setItem(KEY, JSON.stringify(p.slice(0, 4))); inp.value = ''; inp.blur(); $$('.wl-c', pick).forEach(b => b.classList.toggle('mon', b.dataset.c === p[0])); sfx('tap'); navigator.vibrate?.(8);
      slot.style.setProperty('--n', [...p[2]].length); $('b', slot).textContent = p[2]; $('small', slot).textContent = p[3]; en.textContent = `I’m from ${the(p[1])}.`; slot.classList.add('mset'); if (!calm()) slot.animate([{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.3,.4,1)' });
      if (!free) { free = true; k.cont(foot); } map?.fly(p[0]); await wait(260); if (now === p && el.isConnected && !el.closest('.out')) speak(`我是${p[2]}人。`);
    };
    pick.onclick = e => { const b = e.target.closest('.wl-c'); if (b) choose(D.places.find(p => p[0] === b.dataset.c)); };
    inp.addEventListener('focus', () => inp.select()); inp.addEventListener('input', () => { if (D) show(inp.value.trim() ? find(D.places, inp.value) : guess(D.places)); }); inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && D && inp.value.trim()) { e.preventDefault(); choose(find(D.places, inp.value)[0]); } });
    world().then(d => { if (!el.isConnected) return; D = d; map = chart(cv, d); const h = home(), p = h && d.places.find(x => x[0] === h[0]); show(p ? [p, ...guess(d.places).filter(x => x !== p)].slice(0, 3) : guess(d.places)); cv.parentNode.classList.add('on'); cv.onclick = e => { const b = cv.getBoundingClientRect(), c = map.at(e.clientX - b.left, e.clientY - b.top), q = c && d.places.find(x => x[0] === c); if (q) { show([q, ...guess(d.places).filter(x => x !== q)].slice(0, 3)); choose(q); } }; if (p) choose(p); }, () => { if (el.isConnected) k.next(); });
  },
  wall(st, _, el, foot) {
    const h = home(), rows = [...st.pins.map(([c, n]) => [c, n]), ...(h ? [[h[0], me() || 'You', 1]] : [])];
    el.innerHTML = `${k.ask(esc(st.h))}<div class="wnd mopen wl wl-all"><canvas aria-hidden="true"></canvas></div><ul class="wl-who">${rows.map(([c, n, own]) => `<li data-c="${c}"${own ? ' class="wl-me"' : ''}><b>${esc(n)}</b><span>&nbsp;</span></li>`).join('')}</ul>`; k.cont(foot);
    world().then(async d => { if (!el.isConnected) return; const map = chart($('canvas', el), d), li = $$('.wl-who li', el); li.forEach(x => { $('span', x).textContent = d.places.find(p => p[0] === x.dataset.c)[1]; }); $('.wnd', el).classList.add('on'); await wait(500); for (const x of li) { if (!el.isConnected || el.closest('.out')) return; x.classList.add('mset'); sfx('tick'); await map.tie(x.dataset.c); await wait(140); } sfx('right'); if (h && el.isConnected && !el.closest('.out')) speak(`我是${h[2]}人。`); }, () => {});
  },
  add(st, _, el, foot) {
    const a = st.a.t, z = a.length - 1, end = st.b.t.at(-1), n = st.b.t.join('').length; let on = false, busy = false, free = false;
    const cell = t => `<b>${esc(t)}</b>`, hole = '<button class="wl-hole" aria-label="Take it out" disabled><b>&nbsp;</b></button>';
    el.innerHTML = `${k.ask(esc(st.h))}<div class="wnd mopen wl-add"><div class="wl-line" lang="zh-CN" style="--n:${n}">${a.slice(0, st.i).map(cell).join('')}${hole}${a.slice(st.i, z).map(cell).join('')}<b class="wl-end">${esc(a[z])}</b></div><p class="wl-en" aria-live="polite">${esc(st.a.e)}</p></div><div class="wadd"><button class="wti wl-t"><b lang="zh-CN">${esc(st.w)}</b></button></div>`;
    foot.innerHTML = ''; const t = $('.wl-t', el), hl = $('.wl-hole', el), en = $('.wl-en', el), pu = $('.wl-end', el), box = $('.wl-add', el);
    const turn = v => { on = v; hl.classList.toggle('mset', v); hl.disabled = !v; $('b', hl).textContent = v ? st.w : '\u00a0'; pu.textContent = v ? end : a[z]; en.textContent = (v ? st.b : st.a).e.replace(/ \(polite\)$/, ''); if (!calm()) en.animate([{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }); t.classList.toggle('wl-gone', v); };
    const off = () => { const x = $('b', t).getBoundingClientRect(), y = $('b', hl).getBoundingClientRect(); return [y.left + y.width / 2 - x.left - x.width / 2, y.top + y.height / 2 - x.top - x.height / 2]; };
    let pos = [0, 0]; const put = (x, y) => { pos = [x, y]; t.style.translate = `${x}px ${y}px`; };
    const slide = (x, y, ms) => { const f = pos; t.classList.add('drag'); if (calm()) { put(x, y); return Promise.resolve(); } const m = t.animate([{ translate: `${f[0]}px ${f[1]}px` }, { translate: `${x}px ${y}px` }], { duration: ms, easing: 'cubic-bezier(.3,0,.15,1)' }); put(x, y); return m.finished.catch(() => {}); };
    const into = async () => { if (busy || on) return; busy = true; const [x, y] = off(); await slide(x + pos[0], y + pos[1], 300); if (!el.isConnected) return; turn(true); put(0, 0); t.classList.remove('drag'); box.classList.remove('lglow'); void box.offsetWidth; box.classList.add('lglow'); sfx('match'); navigator.vibrate?.(10); busy = false; if (!free) { free = true; k.cont(foot); } speak(plain(st.b)); };
    hl.onclick = () => { if (busy || !on) return; turn(false); sfx('tap'); speak(plain(st.a)); };
    let grip = null; t.addEventListener('pointerdown', e => { if (busy || on) return; grip = [e.clientX, e.clientY, 0]; t.setPointerCapture(e.pointerId); });
    t.addEventListener('pointermove', e => { if (!grip) return; const x = e.clientX - grip[0], y = e.clientY - grip[1]; if (Math.hypot(x, y) > 6) grip[2] = 1; if (grip[2]) { t.classList.add('drag'); put(x, y); const o = off(); hl.classList.toggle('near', Math.hypot(...o) < 74); } });
    const up = async e => { if (!grip) return; const moved = grip[2]; grip = null; hl.classList.remove('near'); if (!moved) { if (e.type === 'pointerup') into(); return; } if (Math.hypot(...off()) < 90) into(); else { await slide(0, 0, 260); t.classList.remove('drag'); } }; t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up); t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); into(); } });
    wait(320).then(() => { if (el.isConnected && !on) speak(plain(st.a)); }); let goes = null;
    showHow('add', el, { after: 1500, at: t, move: q => { if (busy || on || grip) return; goes ||= off(); put(goes[0] * q * .75, goes[1] * q * .75); hl.classList.toggle('near', q > .8); } });
  }
});
