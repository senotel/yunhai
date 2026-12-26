// Base Camp: HSK 1 of Summit, for someone who has never read a character. content/camp.json -> tools/camp.py -> data/camp.json.
// Its chapters are units like any other (id b1, b2 …) with stops of their own, so the road, the player, the medal and the cards treat them
// alike; they never count as chapters of level 5. Here: which road Learn shows, bringing the data over, and the three steps only beginners need:
//   show   one idea on a screen, with its sound: nothing is asked before it was shown
//   tone   one syllable, said by a person: which way does it move?
//   scene  a moment in English, and what to say in it
import { D, $, $$, esc, photo, say, line, plain, loadArt } from './core.js';
import { state, setOption } from './store.js';
import { current } from './paths.js';
import { speak, loadVoice } from './audio.js';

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
  data = d; const units = d.chapters.map((c, i) => ({ ...c, id: 'b' + (i + 1), i, th: 1, camp: true })).filter(c => c.stops);
  for (const u of units) { u.nodes = u.stops; D.unit[u.id] = u; for (const w of u.words) { D.byKey[w.k] = w; D.byWord[w.w] ||= w; } }
  D.camp = { units, outline: [{ n: 1, camp: true, en: d.units[0].en, zh: d.units[0].zh, of: d.units.length, units }] };
  loadArt('camp'); loadVoice(PACK); return d;
}).catch(e => { got = null; throw e; });
export const left = (d = data) => d.units.map((u, i) => ({ ...u, i, ch: d.chapters.map((c, n) => ({ ...c, n })).filter(c => c.u === i) }));

/* ---------- the shapes of the tones ---------- */
const SHAPE = ['', 'M5 7H35', 'M5 23Q22 21 35 6', 'M5 13Q14 27 21 25T35 14', 'M5 5Q24 9 35 25'], NAME = ['', 'First tone', 'Second tone', 'Third tone', 'Fourth tone'];
const curve = n => `<svg class="tcurve" viewBox="0 0 40 30" aria-hidden="true"><path pathLength="1" d="${SHAPE[n]}"/></svg>`;
const toneOf = p => { const s = p.normalize('NFD'); return ['\u0304', '\u0301', '\u030c', '\u0300'].findIndex(m => s.includes(m)) + 1; };

/* ---------- the steps ---------- */
// k: what every step in the player is made of (js/player.js)
export const steps = k => ({
  goal(st, _, el, foot) {
    const u = k.run().u;
    el.innerHTML = `<div class="hero-pic">${photo(u.pic)}</div><div class="intro">${k.kick(`Chapter ${u.i + 1}`)}<h1>${esc(u.en)}</h1></div><ul class="cgoal card">${['th', 'ty', 'tb'].map(x => u.lines[x]).filter(Boolean).map(s => `<li>${say(plain(s))}<b>${esc(s.e.replace(/ \(.*/, ''))}</b></li>`).join('')}</ul>`;
    k.cont(foot, 'Start');
  },
  show(st, _, el, foot) {
    const x = k.run().u.shows[st.n], as = x.as || 'one', tones = as === 'tones', key = ([z, p]) => tones ? p : p.includes(' ') || !z || [...z].length > 1 ? (z.endsWith('好') && z !== '好' ? z + '！' : z || p) : z;
    const it = (r, i) => { const [z, p, e] = r; return `<button class="shi" data-say="${esc(key(r))}" data-i="${i}">${tones ? curve(toneOf(p)) : ''}<span class="shz">${as === 'pin' ? `<small class="shp">${esc(p).replace(/[ǎàáā]/, '<mark>$&</mark>')}</small>` : `<small>${esc(p)}</small>`}${z ? `<b lang="zh-CN">${esc(z)}</b>` : ''}</span><em>${esc(e)}</em></button>`; };
    el.innerHTML = `${k.ask(esc(x.h))}<div class="stim"><div class="shw as-${as}">${x.i.map((r, i) => (as === 'sum' && i ? `<i class="shs" aria-hidden="true">${i === x.i.length - 1 ? '=' : '+'}</i>` : '') + it(r, i)).join('')}</div>${x.b ? `<p class="shb">${esc(x.b)}</p>` : ''}</div>`;
    k.cont(foot);
    // said once by itself, one after another, each lit while it sounds; a tap at any moment takes over
    const bs = $$('.shi', el); let mine = true; el.addEventListener('pointerdown', () => { mine = false; }, { once: true });
    (async () => { for (const [i, b] of bs.entries()) { if (!mine || !el.isConnected || el.closest('.out')) return; b.classList.add('on'); await speak(key(x.i[i])); b.classList.remove('on'); await new Promise(r => setTimeout(r, 220)); } })();
  },
  tone(st, _, el, foot) {
    el.innerHTML = `${k.ask('Which tone do you hear?')}<div class="stim">${k.ears(st.s)}</div>`;
    const card = n => `<div class="tnr">${curve(n)}<b>${esc(st.all[n - 1])}</b><span>${NAME[n]}</span></div>`;
    k.choices(el, foot, st.of, st.n, (ok, pick) => k.judge(ok, foot, card(st.n), { voice: st.s, mine: { lab: 'You chose', html: `${card(pick)}` }, rest: [1, 2, 3, 4].filter(n => n !== st.n && n !== pick).map(card) }), n => `<span class="tno">${curve(n)}<b>${esc(st.all[n - 1])}</b></span>`, 'tns');
    k.voice(el, st.s);
  },
  scene(st, _, el, foot) {
    const x = k.run().u.scenes[st.n];
    el.innerHTML = `${k.ask('What do you say?')}<div class="hero-pic scp">${photo(x.pic, '', 'two')}</div><p class="qq big">${esc(x.q)}</p>${x.a ? `<div class="talk"><div class="turn l"><div class="bub">${line(x.a, { mark: -1 })}</div>${say(plain(x.a), 'Hear it again')}</div></div>` : ''}`;
    k.choices(el, foot, st.opts, 0, (ok, pick) => k.judge(ok, foot, [{ s: x.o[0] }], { voice: plain(x.o[0]), mine: { lab: 'You chose', html: k.full([{ s: x.o[pick] }]) }, why: x.o[pick].why, own: 1 }), i => line(x.o[i], { mark: -1 }), 'long');
    if (x.a) k.voice(el, plain(x.a), '.turn .say');
  }
});
// a stop's steps, with their choices in new places every time
export function queue(node, shuffle) {
  return node.q.map(s => ({ ...s, ...(s.type === 'scene' ? { opts: shuffle([0, 1, 2]) } : {}), ...(s.opts ? { opts: shuffle(s.opts) } : {}), ...(s.tiles ? { tiles: shuffle(s.tiles) } : {}), ...(s.keys ? { keys: shuffle(s.keys) } : {}), ...(s.right ? { right: shuffle(s.right), more: s.more?.map(m => ({ ...m, ks: shuffle(m.ks), right: shuffle(m.right) })) } : {}) }));
}
export const ledge = () => { const all = left(); return `<div class="ledge"><h2>Coming next</h2>${all.map(u => { const cs = u.ch.filter(c => !c.stops); return cs.length ? `<section><h3>${esc(u.en)}<span lang="zh-CN">${esc(u.zh)}</span></h3><ol>${cs.map(c => `<li><i class="num">${c.n + 1}</i>${esc(c.en)}</li>`).join('')}</ol></section>` : ''; }).join('')}</div>`; };
