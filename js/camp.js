// Base Camp: HSK 1 of Summit, for someone who has never read a character. content/camp.json -> tools/camp.py -> data/camp.json.
// Its chapters are units like any other (id b1, b2 …) with stops of their own, so the road, the player, the medal and the cards treat them
// alike; they never count as chapters of level 5. Here: which road Learn shows, bringing the data over, and the steps only beginners need:
//   film   the opening: why anyone would want this (js/overture.js)
//   arrive a living place, drawn in code, and what is happening there: every stop is one moment of a journey (js/journey-art.js)
//   tune   a tone, followed with a finger while it is sung
//   show   one idea on a screen, with its sound: nothing is asked before it was shown
//   tone   one syllable, said by a person: which way does it move?
//   (js/wonders.js has the introduction’s own: turn, two, fuse, same, sky)
//   scene  a moment in English, and what to say in it
import { D, $, $$, esc, photo, say, line, plain, loadArt } from './core.js';
import { icon } from './icons.js';
import { state, setOption } from './store.js';
import { current } from './paths.js';
import { speak, loadVoice } from './audio.js';
import { sfx } from './sfx.js';
import { wonders } from './wonders.js';
import { meet, you } from './meet.js';

export const PACK = 17;                                   // its recordings: data/voice17.json
let got = null, data = null;
// someone who has chosen nothing and learned nothing yet begins here
const blank = () => state.opt.stage == null && !Object.keys(state.done).some(k => /^t\d/.test(k)) && Object.keys(state.cards).every(k => k.startsWith('b:'));
export const inCamp = () => current().id === 'summit' && (state.opt.stage === 1 || blank());
export const toStage = n => setOption('stage', n);
export const plan = () => data;
// asked for before the first page when the learner is here or has its words among the cards; otherwise when a page needs it
export const needed = () => inCamp() || Object.keys(state.cards).some(k => k.startsWith('b:'));
export const load = () => got ||= Promise.all([fetch('data/camp.json').then(r => { if (!r.ok) throw 0; return r.json(); })]).then(([d]) => {
  const words = {}; data = d; const units = d.chapters.map((c, i) => ({ ...c, id: 'b' + (i + 1), i, th: 1, camp: true })).filter(c => c.stops);
  for (const u of units) { u.nodes = u.stops; D.unit[u.id] = u; for (const w of u.words) { D.byKey[w.k] = w; D.byWord[w.w] ||= w; words[w.w] ||= w; } }
  for (const n in d.names) { D.senses[n] ||= `${plainly(d.names[n])}, a name`; D.dict[n] ||= D.senses[n]; }
  D.camp = { units, words, outline: [{ n: 1, camp: true, en: d.units[0].en, zh: d.units[0].zh, of: d.units.length, units }] };
  loadArt('camp'); loadVoice(PACK); return d;
}).catch(e => { got = null; throw e; });
const plainly = p => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const left = (d = data) => d.units.map((u, i) => ({ ...u, i, ch: d.chapters.map((c, n) => ({ ...c, n })).filter(c => c.u === i) }));

/* ---------- the shapes of the tones ---------- */
// Drawn from the pitch of the person who says them: the second only climbs, the third sinks to the floor and lasts twice as long.
const SHAPE = ['', 'M8 5H32', 'M10 19Q22 15 30 4', 'M4 14C8 20 11 27 19 27S30 24 36 18', 'M12 4Q22 9 28 27'], LONG = [0, .42, .42, .74, .34], NAME = ['', 'First tone', 'Second tone', 'Third tone', 'Fourth tone'];
const curve = n => `<svg class="tcurve" style="--d:${LONG[n]}s" viewBox="0 0 40 30" aria-hidden="true"><path pathLength="1" d="${SHAPE[n]}"/></svg>`;
const toneOf = p => { const s = p.normalize('NFD'); return ['\u0304', '\u0301', '\u030c', '\u0300'].findIndex(m => s.includes(m)) + 1; };

// a place that moves, and answers a finger. strip: only a window onto it, above a question
// the places along the road, each drawn once as it comes near
const ROAD = ['station', 'morning', 'valley', 'market', 'gate', 'ink', 'dusk', 'moon'];
export const placeAt = u => `<div class="photo alv in" data-place="${ROAD[(parseInt(u.id.slice(1)) - 1) % 8]}"><canvas aria-hidden="true"></canvas></div>`;
export function drawRoad(host) {
  const near = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); const cv = e.target.firstChild; cv.still = true; alive(host, cv, e.target.dataset.place, 1); }), { rootMargin: '500px 0px' });
  host.querySelectorAll('.alv').forEach(x => { if (!x.seen) { x.seen = 1; near.observe(x); } });
}
// Gives { wake, rest, off }: at rest it stands still. A place with a picture of its own (js/place.js) is that picture; the train is drawn.
export async function alive(el, cv, art, strip) {
  const P = await import('./place.js').catch(() => ({ PICS: {} })), box = cv.parentNode; if (!box?.isConnected) return null;
  if (P.PICS[art]) { if (strip) { cv.outerHTML = P.strip(art); return null; } return P.place(cv, art, { touch: el.id === 'bd' ? document.body : box }).catch(() => null); }
  return import('./journey-art.js').then(A => {
    if (!box.isConnected || !box.clientWidth || !box.clientHeight) return null; const W = box.clientWidth, H = strip ? W * 1.45 : box.clientHeight, q = Math.min(devicePixelRatio || 1, 2); cv.width = W * q; cv.height = H * q; const g = cv.getContext('2d'), kit = A.studio(W, H, q), s = A.silk(), own = {}, calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let t = calm || strip ? 6 : 0, last = performance.now(), hand = null, x0 = 0, at, on = true;
    const go = now => { if (!on || !cv.isConnected || el.closest('.out')) return; const dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now; if (!calm) t += dt; own.vx = (own.vx || 0) * .96; s.step(dt); g.setTransform(q, 0, 0, q, 0, 0); at = A.PLACES[art](g, kit, t, hand, s, own); if (!calm && !cv.still) requestAnimationFrame(go); }; requestAnimationFrame(go); if (strip) return null;
    const pad = el.id === 'bd' ? document.body : box, busy = e => !on || el.id === 'bd' && !el.classList.contains('open') || e.target.closest?.('button,a,dialog'), spot = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    const down = e => { if (busy(e)) return; hand = spot(e); x0 = hand.x; }, up = () => { hand = null; }, move = e => { if (busy(e)) return; const p = spot(e); if (hand) { own.vx = (p.x - x0) * .002 * (p.y > H * .45 ? -1 : 1); x0 = p.x; } if (at) { const f = A.clamp(p.x / W, .03, .97), y = at(f)[1]; if (Math.abs(p.y - y) < 14) s.shake(f, (e.movementY || 1) * .5); } if (hand) hand = p; };
    const ears = [['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['pointermove', move]]; ears.forEach(([n, f]) => pad.addEventListener(n, f));
    return { wake() { if (on) return; on = true; last = performance.now(); requestAnimationFrame(go); }, rest() { on = false; hand = null; }, off() { on = false; ears.forEach(([n, f]) => pad.removeEventListener(n, f)); } };
  }, () => null);
}
// a soft voice that follows the finger up and down while a tone is traced
function singer() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC || state.opt.sound === 'off') return null;
  try {
    const c = singer.c ||= new AC(); c.resume().catch(() => {}); const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'sawtooth'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .06); g.connect(c.destination);
    for (const [f, q, a] of [[820, 7, 1], [1250, 9, .5], [2700, 9, .14]]) { const b = c.createBiquadFilter(), x = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; x.gain.value = a; o.connect(b).connect(x).connect(g); }
    o.start(); return { to: f => o.frequency.setTargetAtTime(f, c.currentTime, .025), stop: () => { g.gain.setTargetAtTime(0, c.currentTime, .05); o.stop(c.currentTime + .3); } };
  } catch { return null; }
}

/* ---------- the steps ---------- */
// k: what every step in the player is made of (js/player.js)
export const steps = k => ({
  ...wonders(k),
  ...meet(k, alive),
  film(st, _, el, foot) {
    el.innerHTML = ''; import('./overture.js').then(m => { if (el.isConnected) m.opening({ done: () => { if (el.isConnected) k.next(); } }); }, () => k.next());
  },
  arrive(st, _, el, foot) {
    const x = k.run().u.places[st.n]; el.innerHTML = `<div class="arw"><h1>${esc(x.h)}</h1><p>${esc(x.l)}</p></div>`; k.cont(foot, x.go || 'Go in');
  },
  tune(st, _, el, foot) {
    const n = st.n, P = SHAPE[n]; el.innerHTML = `${k.ask(['', 'Hold one high note', 'Climb, like “Huh?”', 'Sink as low as you can', 'Drop, like “Stop!”'][n])}<div class="stim tun"><button class="tup" data-say="${esc(st.s)}"><b>${esc(st.s)}</b></button><svg class="tcv" viewBox="-2 0 44 32" role="img" aria-label="${NAME[n]}. Follow the line with your finger."><path class="tr" d="${P}"/><path class="tg" d="${P}" pathLength="1"/><circle class="th" r="2.1"/></svg></div>`;
    k.cont(foot); const sv = $('.tcv', el), tr = $('.tr', sv), tg = $('.tg', sv), th = $('.th', sv), L = tr.getTotalLength(); let p = 0, on = false, hum = null, full = false;
    const put = v => { p = v; const c = tr.getPointAtLength(v * L); th.setAttribute('cx', c.x); th.setAttribute('cy', c.y); tg.style.strokeDashoffset = 1 - v; hum?.to(150 + (28 - c.y) * 6.4); }; put(0);
    const near = e => { const m = sv.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); let best = [1e9, p]; for (let i = 0; i <= 42; i++) { const v = Math.min(1, p + i * .012), c = tr.getPointAtLength(v * L), d = Math.hypot(c.x - q.x, c.y - q.y); if (d < best[0]) best = [d, v]; } return best; };
    const end = () => { on = false; hum?.stop(); hum = null; };
    sv.addEventListener('pointerdown', e => { if (full) { full = false; sv.classList.remove('sung'); put(0); } const [d] = near(e); if (d > 9) return; on = true; sv.setPointerCapture(e.pointerId); hum = singer(); put(p); });
    sv.addEventListener('pointermove', e => { if (!on) return; for (const x of e.getCoalescedEvents?.().concat(e) || [e]) { const [d, v] = near(x); if (d < 9 && v > p) put(v); } if (p > .93) { end(); full = true; put(1); sv.classList.add('sung'); sfx('right'); speak(st.s); } });
    for (const x of ['pointerup', 'pointercancel']) sv.addEventListener(x, end);
    speak(st.s).then(() => { if (el.isConnected && !p) sv.classList.add('hint'); });
  },
  goal(st, _, el, foot) {
    const u = k.run().u;
    el.innerHTML = `<div class="hero-pic">${photo(u.pic)}</div><div class="intro">${k.kick(`Chapter ${u.i + 1}`)}<h1>${esc(u.en)}</h1></div><ul class="cgoal card">${['th', 'ty', 'tb'].map(x => u.lines[x]).filter(Boolean).map(s => `<li>${say(plain(s))}<b>${esc(s.e.replace(/ \(.*/, ''))}</b></li>`).join('')}</ul>`;
    k.cont(foot, 'Start');
  },
  show(st, _, el, foot) {
    const x = k.run().u.shows[st.n], as = x.as || 'one', tones = as === 'tones', key = ([z, p]) => tones ? p : p.includes(' ') || !z || [...z].length > 1 ? (z.endsWith('好') && z !== '好' ? z + '！' : z || p) : z;
    const it = (r, i) => { const [z, p, e] = r; return `<button class="shi" data-say="${esc(key(r))}" data-i="${i}">${tones ? curve(toneOf(p)) : ''}<span class="shz">${as === 'pin' ? `<small class="shp">${esc(p).replace(/[ǎàáā]/, '<mark>$&</mark>')}</small>` : `<small>${esc(p)}</small>`}${z ? `<b lang="zh-CN">${esc(z)}</b>` : ''}</span><em>${esc(e)}</em></button>`; };
    el.innerHTML = `${k.ask(esc(x.h))}<div class="stim"><div class="shw as-${as}${as === 'sum' && x.i.map(r => r[0]).join('').length > 4 ? ' snug' : ''}">${x.i.map((r, i) => (as === 'sum' && i ? `<i class="shs" aria-hidden="true">${i === x.i.length - 1 ? '=' : '+'}</i>` : '') + it(r, i)).join('')}</div>${x.b ? `<p class="shb">${esc(x.b)}</p>` : ''}</div>`;
    k.cont(foot);
    // said once by itself, one after another, each lit while it sounds; a tap at any moment takes over
    const bs = $$('.shi', el); let mine = true; el.addEventListener('pointerdown', () => { mine = false; }, { once: true });
    (async () => { for (const [i, b] of bs.entries()) { if (!mine || !el.isConnected || el.closest('.out')) return; b.classList.add('on'); await speak(key(x.i[i])); b.classList.remove('on'); await new Promise(r => setTimeout(r, 220)); } })();
  },
  // the two that are taken for each other, side by side: one climbs, the other sinks. Said in turn, twice, by one person
  duel(st, _, el, foot) {
    const T = [[st.s[0], 2, 'climbs'], [st.s[1], 3, 'sinks']];
    el.innerHTML = `${k.ask('One climbs, one sinks')}<div class="stim"><div class="shw as-tones duel">${T.map(([s, n, w]) => `<button class="shi" data-say="${esc(s)}" aria-label="${NAME[n]}, ${esc(s)}">${curve(n)}<span class="shz"><b class="tpy">${esc(s)}</b></span><em>${w}</em></button>`).join('')}</div><p class="shb">One ends at the top. The other drops to the bottom first.</p></div>`;
    k.cont(foot); const bs = $$('.shi', el); let mine = true; el.addEventListener('pointerdown', () => { mine = false; }, { once: true });
    (async () => { for (const i of [0, 1, 0, 1]) { if (!mine || !el.isConnected || el.closest('.out')) return; bs[i].classList.add('on'); await speak(T[i][0]); bs[i].classList.remove('on'); await new Promise(r => setTimeout(r, 380)); } })();
  },
  tone(st, _, el, foot) {
    el.innerHTML = `${k.ask('Which tone do you hear?')}<div class="stim">${k.ears(st.s)}</div>`;
    const card = n => `<button class="tnr" data-say="${esc(st.all[n - 1])}" aria-label="${NAME[n]}, ${esc(st.all[n - 1])}">${curve(n)}<b>${esc(st.all[n - 1])}</b><span>${NAME[n]}</span>${icon('sound')}</button>`;
    k.choices(el, foot, st.of, st.n, (ok, pick) => k.judge(ok, foot, card(st.n), { voice: st.s, mine: { lab: 'You chose', html: `${card(pick)}` }, rest: [1, 2, 3, 4].filter(n => n !== st.n && n !== pick).map(card) }), n => `<span class="tno">${curve(n)}<b>${esc(st.all[n - 1])}</b></span>`, 'tns');
    k.voice(el, st.s);
  },
  scene(st, _, el, foot) {
    const x = k.run().u.scenes[st.n];
    el.innerHTML = `${k.ask('What do you say?')}<div class="hero-pic scp"><canvas aria-hidden="true"></canvas></div><p class="qq big">${esc(x.q)}</p>${x.a ? `<div class="talk"><div class="turn l"><div class="bub">${line(x.a, { mark: -1 })}</div>${say(plain(x.a), 'Hear it again')}</div></div>` : ''}`;
    alive(el, $('.scp canvas', el), x.art, 1);
    k.choices(el, foot, st.opts, 0, (ok, pick) => k.judge(ok, foot, [{ s: x.o[0] }], { voice: plain(x.o[0]), mine: { lab: 'You chose', html: k.full([{ s: x.o[pick] }]) }, why: x.o[pick].why, own: 1 }), i => line(x.o[i], { mark: -1 }), 'long');
    if (x.a) k.voice(el, plain(x.a), '.turn .say');
  }
});
// a stop's steps, with their choices in new places every time
export function queue(node, shuffle) {
  return node.q.map(s => ({ ...s, ...(s.type === 'scene' ? { opts: shuffle([0, 1, 2]) } : {}), ...(s.opts ? { opts: shuffle(s.opts) } : {}), ...(s.tiles ? { tiles: shuffle(s.tiles) } : {}), ...(s.keys ? { keys: shuffle(s.keys) } : {}), ...(s.right ? { right: shuffle(s.right), more: s.more?.map(m => ({ ...m, ks: shuffle(m.ks), right: shuffle(m.right) })) } : {}) }));
}
export const ledge = () => { const all = left(); return `<div class="ledge"><h2>Coming next</h2>${all.map(u => { const cs = u.ch.filter(c => !c.stops); return cs.length ? `<section><h3>${esc(u.en)}<span lang="zh-CN">${esc(u.zh)}</span></h3><ol>${cs.map(c => `<li><i class="num">${c.n + 1}</i>${esc(c.en)}</li>`).join('')}</ol></section>` : ''; }).join('')}</div>`; };
