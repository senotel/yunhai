// Yunhai's sounds: a real plucked zither (a 16-string dan tranh, cousin of the guzheng, tuned B C# D# F# G#), a wood block, a small
// singing bowl and a hand bell, all recorded, none made by an oscillator. Why each sound is what it is: docs/sound-research.md.
//
//   sfx('right')            a name from the list below; returns true when a sound was started
//   sfx('star', { step: 2 })  the second of the three stars; `step` also overrides the ladders of 'right' and 'match'
//   chime('yes')            the old four names still work: yes, no, tap, done
//   voice(true / false)     tell it a voice is speaking, so sounds step back under it (it also notices by itself)
//
// One file holds every sound end to end (sfx/yunhai.mp3, fetched once when the page is idle and decoded once); each is played from its
// place in that buffer through Web Audio, so a tap sounds within a few milliseconds. Nothing here can throw: no sound output, a blocked
// context or a missing file all end in silence.
import { state } from './store.js';

// The owner turned down every sound in this file (24 December 2026). Until a new set is chosen all effects are silent; voices and the
// buzz are not affected. Set to false when the new set is in: the switch in Settings comes back by itself.
export const SILENT = true;
const FILE = 'sfx/yunhai.mp3', FIRST = 0.10145;   // FIRST: where the first sound starts, to line up browsers that decode MP3 with a small offset
// name: [starts at, lasts] in seconds. Written by the build (S/sfx/tools/build.py); do not edit by hand.
const AT = {
  drop1: [0.1, 0.1187], drop2: [0.3087, 0.1237], tap1: [0.5224, 0.0938], tap2: [0.7062, 0.0938], tap3: [0.89, 0.0938], tick: [1.0738, 0.0738],
  match1: [1.2376, 0.5527], match2: [1.8804, 0.6675], match3: [2.6379, 0.6525], match4: [3.3804, 0.6126], match5: [4.083, 0.6076],
  right1a: [4.7806, 0.8421], right1b: [5.7127, 0.7972], right1c: [6.5999, 0.872], right2: [7.5619, 0.877], right3: [8.5289, 0.882],
  right4: [9.5009, 0.7922], right5a: [10.3831, 0.8221], right5b: [11.2952, 0.7373], wrong1: [12.1226, 0.5527], wrong2: [12.7653, 0.5178],
  reveal: [13.3731, 0.418], turn: [13.8812, 0.2634], allmatched: [14.2346, 0.9917], done: [15.3163, 1.2811], medal: [16.6874, 2.3287],
  perfect: [19.1061, 1.4657], ring: [20.6618, 1.7201], star1: [22.4719, 0.6525], star2: [23.2144, 0.5927], star3: [23.8971, 0.5078],
  streak: [24.4949, 1.8997], unit: [26.4846, 3.2217], 'b/tap1': [29.7963, 0.0838], 'b/tap2': [29.9701, 0.0838], 'c/tap1': [30.1439, 0.0838],
  'c/tap2': [30.3177, 0.0888], 'b/match1': [30.4965, 0.5078], 'b/match2': [31.0943, 0.4879], 'b/match3': [31.6722, 0.4031],
  'b/match4': [32.1653, 0.4829], 'b/match5': [32.7382, 0.4679], 'b/right1': [33.2961, 0.6924], 'b/right2': [34.0786, 0.6525],
  'b/right3': [34.8211, 0.5877], 'b/right4': [35.4988, 0.6475], 'b/right5': [36.2363, 0.6376], 'b/wrong1': [36.9638, 0.428],
  'c/match1': [37.4819, 0.6226], 'c/match2': [38.1944, 0.6026], 'c/match3': [38.8871, 0.5777], 'c/match4': [39.5548, 0.5378],
  'c/match5': [40.1825, 0.5128], 'c/right1': [40.7854, 0.8171], 'c/right2': [41.6925, 0.7872], 'c/right3': [42.5697, 0.7423],
  'c/right4': [43.402, 0.7024], 'c/right5': [44.1944, 0.6924], 'c/wrong1': [44.9769, 0.5777], 'b/done': [45.6446, 1.0217], 'c/done': [46.7562, 1.1614]
};
// Which family plays the five everyday sounds: 'a' zither and wood block, 'b' kalimba and claves, 'c' marimba and bamboo.
// Everything else is always the zither family. The owner chooses by ear (the listening page), then this is one letter each.
const PICK = { tap: 'a', right: 'a', wrong: 'a', match: 'a', done: 'a' };
const alt = (ev, list) => PICK[ev] === 'a' ? list : [...new Set(list.map(n => `${PICK[ev]}/${n.replace(/[ab]$/, '')}`))].filter(n => AT[n]);
const fam = (ev, names) => Array.isArray(names[0]) ? names.map(l => alt(ev, l)) : alt(ev, names);
// Every event: its takes (one is picked, never the same twice running) or its steps (a ladder), and its buzz on phones that have one.
// The levels are in the recordings: touches sit 20 dB under the voice, answers 7 to 10, the big moments 3 to 5, so nothing is louder
// than speech. While a voice speaks everything but the touches steps back a further 14 dB.
const EVENTS = {
  tap:        { takes: fam('tap', ['tap1', 'tap2', 'tap3']), touch: true },                 // a tile picked up, a key, a choice
  drop:       { takes: ['drop1', 'drop2'], touch: true },                                   // a tile put down or sent back
  tick:       { takes: ['tick'], touch: true },                                             // the last seconds of a timer
  turn:       { takes: ['turn'], buzz: 6 },                                                // your turn to speak in a role-play
  reveal:     { takes: ['reveal'] },                                                       // a new word is shown
  right:      { steps: fam('right', [['right1a', 'right1b', 'right1c'], ['right2'], ['right3'], ['right4'], ['right5a', 'right5b']]), buzz: 8 },
  wrong:      { takes: fam('wrong', ['wrong1', 'wrong2']), buzz: [12, 60, 12] },
  match:      { steps: fam('match', [['match1'], ['match2'], ['match3'], ['match4'], ['match5']]), buzz: 6 },
  allmatched: { takes: ['allmatched'], buzz: [8, 50, 14] },
  star:       { steps: [['star1'], ['star2'], ['star3']] },
  ring:       { takes: ['ring'], buzz: [0, 780, 14] },                                    // starts with the 900 ms sweep; its top note lands as the ring closes
  done:       { takes: fam('done', ['done']), buzz: 10 },
  perfect:    { takes: ['perfect'], buzz: [10, 60, 10, 60, 18] },
  medal:      { takes: ['medal'], buzz: [14, 70, 22] },
  unit:       { takes: ['unit'], buzz: [0, 800, 16, 70, 26] },
  streak:     { takes: ['streak'], buzz: [10, 120, 10] }
};
// Deliberately silent, so there is no entry for them: pressing Check (the answer's own sound follows at once), page and tab
// changes, scrolling, opening a sheet, typing, and any tile that speaks its word when touched (the voice is the feedback).
export const SOUNDS = Object.keys(EVENTS);
const OLD = { yes: 'right', no: 'wrong', tap: 'tap', done: 'done' };

const W = globalThis, AC = W.AudioContext || W.webkitAudioContext, OAC = W.OfflineAudioContext || W.webkitOfflineAudioContext;
let ctx = null, out = null, under = null, buf = null, shift = 0, loading = null, asked = 0;
const last = {}, ladder = { right: 0, match: 0 }, seen = { right: 0, match: 0 };
const on = () => state.opt.sound !== 'off' && state.opt.fx !== 'off';      // the Sound effects switch; opt.fx is there for a second switch if effects and voice are ever split
const level = () => { const v = +state.opt.fxvol; return v >= 0 && v <= 1 ? v : 1; };

// The file: fetched when the page has gone quiet, decoded without needing a tap first (an offline context is not held back by the autoplay rule)
function load() {
  return loading ||= (async () => {
    const r = await fetch(FILE); if (!r.ok) throw new Error(FILE);
    const bytes = await r.arrayBuffer(), dec = OAC ? new OAC(1, 1, 44100) : ctx;
    if (!dec) throw new Error('no decoder');
    const b = await new Promise((ok, no) => { const p = dec.decodeAudioData(bytes, ok, no); p?.then?.(ok, no); });
    const d = b.getChannelData(0), end = Math.min(d.length, b.sampleRate); let i = 0;
    while (i < end && Math.abs(d[i]) < .004) i++;
    shift = i < end ? i / b.sampleRate - FIRST : 0; if (Math.abs(shift) > .08) shift = 0;
    buf = b;
  })().catch(() => { loading = null; });
}
// The context: made on the first touch, woken on every later one (a phone suspends it when the app goes to the background)
function wake() {
  try {
    if (!AC) return;
    if (!ctx) {
      ctx = new AC({ latencyHint: 'interactive' });
      out = ctx.createGain(); under = ctx.createGain(); under.connect(out); out.connect(ctx.destination);
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);   // iOS needs a sound started inside the touch
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    load();
  } catch { /* no sound output */ }
}
if (W.addEventListener) {
  for (const e of ['pointerdown', 'touchend', 'keydown']) W.addEventListener(e, wake, { capture: true, passive: true });
  W.document?.addEventListener('visibilitychange', () => { if (!W.document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); });
  const idle = W.requestIdleCallback || (f => setTimeout(f, 1500));
  (W.document?.readyState === 'complete' ? idle : f => W.addEventListener('load', () => idle(f), { once: true }))(() => { if (on()) load(); });
}

// A voice is speaking: everything steps back under it within 30 ms and returns over a third of a second.
const speaking = new Set();
function lean() {
  if (!ctx) return;
  try { const t = ctx.currentTime, g = under.gain; g.cancelScheduledValues(t); g.setTargetAtTime(speaking.size ? .2 : 1, t, speaking.size ? .012 : .11); } catch { /* closed */ }
}
export function voice(is, who = 'app') { is ? speaking.add(who) : speaking.delete(who); lean(); }
// The app's voice plays through an <audio> element and, failing that, the device's own speech: both are watched here so that the
// voice code needs no change. If it ever calls voice(true) and voice(false) itself, these few lines can go.
try {
  const P = W.HTMLMediaElement?.prototype, play = P?.play, known = new WeakSet();
  if (play) P.play = function () {
    if (!known.has(this)) {
      known.add(this);
      this.addEventListener('playing', () => { if (!(this.duration < .3) && !this.muted) voice(true, this); });
      for (const e of ['pause', 'ended', 'emptied', 'error']) this.addEventListener(e, () => voice(false, this));
    }
    return play.apply(this, arguments);
  };
  const syn = W.speechSynthesis, say = syn?.speak;
  if (say) syn.speak = function (u) {
    try { u.addEventListener('start', () => voice(true, u)); for (const e of ['end', 'error']) u.addEventListener(e, () => voice(false, u)); setTimeout(() => voice(false, u), 20000); } catch { /* not an utterance */ }
    return say.apply(this, arguments);
  };
} catch { /* nothing to watch */ }

function buzz(p) {
  try { if (p != null && state.opt.haptic !== 'off' && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(p); } catch { /* not allowed */ }
}
function start(name, ev) {
  const at = AT[name]; if (!at || !buf || !ctx) return false;
  const src = ctx.createBufferSource(), g = ctx.createGain(), now = ctx.currentTime, quick = ev.touch && now - (last[ev.id] || -9) < .13;
  src.buffer = buf;
  // a little life in the touch sounds only (a few percent of speed, a decibel or two); the tuned ones are left exactly in tune
  if (ev.touch) src.playbackRate.value = .97 + Math.random() * .06;
  g.gain.value = level() * (ev.touch ? (.84 + Math.random() * .32) * (quick ? .7 : 1) : .94 + Math.random() * .12);
  src.connect(g); g.connect(ev.touch ? out : under);
  src.start(0, Math.max(0, at[0] + shift - .001), at[1] + .002);
  src.onended = () => { try { src.disconnect(); g.disconnect(); } catch { /* gone */ } };
  last[ev.id] = now;
  return true;
}
const took = {}, take = (list, key) => { if (list.length < 2) return list[0]; let n; do n = list[Math.random() * list.length | 0]; while (n === took[key]); return took[key] = n; };

export function sfx(kind, { step, quiet } = {}) {
  try {
    kind = OLD[kind] || kind;
    const ev = EVENTS[kind]; if (!ev) return false;
    ev.id = kind;
    // the ladders: right answers in a row climb five steps and stay at the top; a wrong one starts again. Matched pairs climb the
    // scale as the board clears, and start again with a new board or after half a minute.
    const t = Date.now();
    if (kind === 'wrong') ladder.right = 0;
    if (kind === 'allmatched') ladder.match = 0;
    let names = ev.takes;
    if (ev.steps) {
      if (kind in ladder) { if (kind === 'match' && t - seen.match > 30000) ladder.match = 0; seen[kind] = t; step ??= ladder[kind] + 1; ladder[kind] = Math.min(step, ev.steps.length); }
      step = Math.max(1, Math.min(step || 1, ev.steps.length)); names = ev.steps[step - 1];
    }
    if (!quiet && !ev.touch) buzz(ev.buzz);
    if (SILENT || !on() || !names?.length) return false;
    const name = take(names, kind + (step || ''));
    if (!ctx) return false;                                   // no touch yet: the browser would not let it sound anyway
    if (ctx.state === 'running' && buf) return start(name, ev);
    // not ready yet (the very first touch, or back from the background): play only if it becomes ready while the moment is still fresh
    const mine = ++asked, t0 = performance.now();
    Promise.all([ctx.resume(), load()]).then(() => { if (mine === asked && buf && ctx.state === 'running' && performance.now() - t0 < 180) start(name, ev); }).catch(() => {});
    return false;
  } catch { return false; }
}
export const sfxReset = (which = 'match') => { ladder[which] = 0; };   // a new board of pairs, or a new lesson ('right')
export const chime = kind => { sfx(kind); };                           // drop-in for the old chime(kind) from audio.js
