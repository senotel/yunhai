// Base Camp: HSK 1 of Summit, for someone who has never read a character. content/camp.json -> tools/camp.py -> data/camp.json.
// Its chapters are units like any other (id b1, b2 …) with stops of their own, so the road, the player, the medal and the cards treat them
// alike; they never count as chapters of level 5. Here: which road Learn shows, bringing the data over, and the steps only beginners need:
//   begin  the introduction: a first sentence, built by the learner inside the clouds (js/begin.js)
//   arrive a living place, and what is happening there: every stop is one moment of a journey (js/place.js)
//   tune   a tone, followed with a finger while it is sung
//   show   one idea on a screen, with its sound: nothing is asked before it was shown
//   tone   one syllable, said by a person: which way does it move?
//   (js/wonders.js has the introduction’s own: turn, two, fuse, same, sky; js/sentence.js its end: whole, snap, swap, after)
//   scene  a moment in English, and what to say in it
import { D, $, $$, esc, photo, thumb, say, line, plain, loadArt, nextOn } from './core.js';
import { icon } from './icons.js';
import { state, setOption } from './store.js';
import { current, made } from './paths.js';
import { speak, loadVoice } from './audio.js';
import { sfx } from './sfx.js';
import { wonders } from './wonders.js';
import { sentence } from './sentence.js';
import { meet, you } from './meet.js';
import { wall } from './wall.js';
import { album } from './album.js';
import { seen, learned } from './show-how.js';

export const PACK = 17;                                   // its recordings: data/voice17.json
let got = null, data = null;
// someone who has chosen nothing and learned nothing yet begins here
const blank = () => state.opt.stage == null && !Object.keys(state.done).some(k => /^t\d/.test(k)) && Object.keys(state.cards).every(k => k.startsWith('b:'));
export const inCamp = () => current().id === 'summit' && (state.opt.stage === 1 || blank());
// The course the learner is on, for every page that speaks of "the course": its units, chapters and words. A beginner's cards, tools and figures
// are HSK 1's, never level 5's. chapters and size count the whole level, written or not.
export const onCamp = () => inCamp() && !!D.camp;
export const course = () => onCamp() ? { camp: true, level: 1, outline: D.camp.outline, units: D.camp.units, words: campWords(), chapters: data.chapters.length, size: data.chapters.reduce((n, c) => n + c.n, 0) }
  : { camp: false, level: 5, outline: D.outline, units: D.units, words: D.words.filter(w => !w.own), chapters: D.units.length, size: D.words.length };
// the next stop of the course they are on, never of another; none while that course has no lessons
export const nextStop = () => made(current()) ? nextOn(course().units) : null;
export const campWords = () => D.camp ? D.camp.units.flatMap(u => u.words) : [];
// Every course word that can be on a card, of both roads
export const allWords = () => [...D.words.filter(w => !w.own), ...campWords()];
// a chapter's own picture: its photograph, or on HSK 1 the place it stands at on the road
export const face = (u, cls = '') => u.camp ? `<span class="photo th in ${cls}" aria-hidden="true"><img src="art/place/${ROAD[(parseInt(u.id.slice(1)) - 1) % 8]}.webp" alt="" loading="lazy" decoding="async"></span>` : thumb(u.pic, cls);
// its sentence patterns, each with the lines that are built on it
export const patterns = () => D.camp ? D.camp.units.flatMap(u => Object.values(u.slots || {}).flatMap(s => s.o.map(o => Object.values(u.lines).find(l => plain(l) === o[3])).filter(Boolean).map(l => ({ th: PACK, g: { p: s.h, n: s.w.join(' ') }, s: l })))) : [];
export const toStage = n => setOption('stage', n);
export const plan = () => data;
// asked for before the first page when the learner is here or has its words among the cards; otherwise when a page needs it
export const needed = () => inCamp() || Object.keys(state.cards).some(k => k.startsWith('b:'));
export const load = () => got ||= Promise.all([fetch('data/camp.json').then(r => { if (!r.ok) throw 0; return r.json(); })]).then(([d]) => {
  const words = {}; data = d; const units = d.chapters.map((c, i) => ({ ...c, id: 'b' + (i + 1), i, th: 1, camp: true })).filter(c => c.stops);
  for (const u of units) { u.nodes = u.stops; D.unit[u.id] = u; for (const w of u.words) { D.byKey[w.k] = w; D.byWord[w.w] ||= w; words[w.w] ||= w; } }
  for (const n in d.names) { D.senses[n] ||= `${plainly(d.names[n])}, a name`; D.dict[n] ||= D.senses[n]; }
  D.camp = { units, words, outline: [{ n: 1, camp: true, en: d.units[0].en, zh: d.units[0].zh, of: d.units.length, chs: d.chapters.filter(c => !c.u).length, units }] };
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
// Gives { wake, rest, off }: at rest it stands still. The picture and its depth are in js/place.js.
export async function alive(el, cv, art, strip) {
  const P = await import('./place.js').catch(() => ({ PICS: {} })), box = cv.parentNode; if (!box?.isConnected) return null;
  if (P.PICS[art]) { if (strip) { cv.outerHTML = P.strip(art); return null; } return P.place(cv, art, { touch: el.id === 'bd' ? document.body : box }).catch(() => null); }
  return null;
}
// a soft voice that follows the finger up and down while a tone is traced
export function singer() {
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
  ...sentence(k),
  ...meet(k, alive),
  ...wall(k),
  ...album(k),
  begin(st, _, el, foot) {
    // under the introduction, and there for whoever closed it: the mark, and the way in again
    el.innerHTML = `<button class="bgagain" aria-label="Start the introduction"><i class="ymk" aria-hidden="true"></i></button><h1 class="bgmid">An introduction to Chinese</h1>`;
    const roll = () => import('./begin.js').then(m => { if (el.isConnected) m.opening({ done: () => { if (el.isConnected) k.next(); }, left: () => { if (el.isConnected) $('.quit')?.click(); } }); }, () => k.next()); k.cont(foot, 'Start'); $('.go', foot).onclick = roll; el.firstChild.onclick = roll; roll();
  },
  arrive(st, _, el, foot) {
    const x = k.run().u.places[st.n]; el.innerHTML = `<div class="arw"><h1>${esc(x.h)}</h1><p>${esc(x.l)}</p></div>`; k.cont(foot, x.go || 'Go in');
  },
  tune(st, _, el, foot) {
    const n = st.n, P = SHAPE[n]; el.innerHTML = `${k.ask(['', 'Hold one high note', 'Climb, like “Huh?”', 'Sink as low as you can', 'Drop, like “Stop!”'][n])}<div class="stim tun"><button class="tup" data-say="${esc(st.s)}"><b>${esc(st.s)}</b></button><svg class="tcv" viewBox="-2 0 44 32" role="img" aria-label="${NAME[n]}. Follow the line with your finger."><path class="tr" d="${P}"/><path class="tg" d="${P}" pathLength="1"/><circle class="th" r="2.1"/></svg></div>`;
    foot.innerHTML = '<button class="btn soft go skip2">Skip</button>'; $('.go', foot).onclick = () => k.next(); const sv = $('.tcv', el), tr = $('.tr', sv), tg = $('.tg', sv), th = $('.th', sv), L = tr.getTotalLength(); let p = 0, on = false, hum = null, full = false;
    const put = v => { p = v; const c = tr.getPointAtLength(v * L); th.setAttribute('cx', c.x); th.setAttribute('cy', c.y); tg.style.strokeDashoffset = 1 - v; hum?.to(150 + (28 - c.y) * 6.4); }; put(0);
    const near = e => { const m = sv.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); let best = [1e9, p]; for (let i = 0; i <= 42; i++) { const v = Math.min(1, p + i * .012), c = tr.getPointAtLength(v * L), d = Math.hypot(c.x - q.x, c.y - q.y); if (d < best[0]) best = [d, v]; } return best; };
    const end = () => { on = false; hum?.stop(); hum = null; };
    sv.addEventListener('pointerdown', e => { if (full) { full = false; sv.classList.remove('sung'); put(0); } const [d] = near(e); if (d > 9) return; on = true; sv.setPointerCapture(e.pointerId); hum = singer(); put(p); });
    sv.addEventListener('pointermove', e => { if (!on) return; for (const x of e.getCoalescedEvents?.().concat(e) || [e]) { const [d, v] = near(x); if (d < 9 && v > p) put(v); } if (p > .93) { end(); full = true; learned('tune'); put(1); sv.classList.add('sung'); sfx('right'); speak(st.s); if ($('.skip2', foot)) k.cont(foot); } });
    for (const x of ['pointerup', 'pointercancel']) sv.addEventListener(x, end);
    speak(st.s).then(() => { if (el.isConnected && !p && !seen('tune')) sv.classList.add('hint'); });
  },
  goal(st, _, el, foot) {
    const u = k.run().u;
    el.innerHTML = `<div class="hero-pic">${photo(u.pic)}</div><div class="intro">${k.kick(`Chapter ${u.i + 1}`)}<h1>${esc(u.en)}</h1></div><ul class="cgoal card">${['th', 'ty', 'tb'].map(x => u.lines[x]).filter(Boolean).map(s => `<li>${say(plain(s))}<b>${esc(s.e.replace(/ \(.*/, ''))}</b></li>`).join('')}</ul>`;
    k.cont(foot, 'Start');
  },
  show(st, _, el, foot) {
    const x = k.run().u.shows[st.n], as = x.as || 'one', tones = as === 'tones', key = ([z, p]) => tones ? p : p.includes(' ') || !z || [...z].length > 1 ? (z.endsWith('好') && z !== '好' ? z + '！' : z || p) : z;
    const it = (r, i) => { const [z, p, e] = r; return `<button class="shi" data-say="${esc(key(r))}" data-i="${i}">${tones ? curve(toneOf(p)) : ''}<span class="shz">${as === 'pin' ? `<small class="shp">${esc(p).replace(/[ǎàáā]/, '<mark>$&</mark>')}</small>` : `<small>${esc(p)}</small>`}${z ? `<b lang="zh-CN">${esc(z)}</b>` : ''}</span><em>${esc(e)}</em><i class="shv">${icon('sound')}</i></button>`; };
    el.innerHTML = `${k.ask(esc(x.h))}<div class="stim"><div class="shw as-${as}${as === 'sum' && x.i.map(r => r[0]).join('').length > 4 ? ' snug' : ''}">${x.i.map((r, i) => (as === 'sum' && i ? `<i class="shs" aria-hidden="true">${i === x.i.length - 1 ? '=' : '+'}</i>` : '') + it(r, i)).join('')}</div>${x.b ? `<p class="shb">${esc(x.b)}</p>` : ''}</div>`;
    k.cont(foot);
    // said once by itself, one after another, each lit while it sounds; a tap at any moment takes over
    const bs = $$('.shi', el); let mine = true; el.addEventListener('pointerdown', () => { mine = false; }, { once: true });
    (async () => { for (const [i, b] of bs.entries()) { if (!mine || !el.isConnected || el.closest('.out')) return; b.classList.add('on'); await speak(key(x.i[i])); b.classList.remove('on'); await new Promise(r => setTimeout(r, 220)); } })();
  },
  // the two that are taken for each other, side by side: one climbs, the other sinks. Said in turn, twice, by one person
  duel(st, _, el, foot) {
    const T = [[st.s[0], 2, 'climbs'], [st.s[1], 3, 'sinks']];
    el.innerHTML = `${k.ask('One climbs, one sinks')}<div class="stim"><div class="shw as-tones duel">${T.map(([s, n, w]) => `<button class="shi" data-say="${esc(s)}" aria-label="${NAME[n]}, ${esc(s)}">${curve(n)}<span class="shz"><b class="tpy">${esc(s)}</b></span><em>${w}</em><i class="shv">${icon('sound')}</i></button>`).join('')}</div><p class="shb">One ends at the top. The other drops to the bottom first.</p></div>`;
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
