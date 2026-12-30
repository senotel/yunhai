// Yunhai's sounds: the "Bright" set, chosen by the owner by ear (24 December 2026). Kenney Interface Sounds, CC0.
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

export const SILENT = false;   // true turns every effect off and hides its switch; voices and the buzz are not affected
const FILE = 'sfx/yunhai.mp3', FIRST = 0.10000;   // FIRST: where the first sound starts, to line up browsers that decode MP3 with a small offset
// name: [starts at, lasts] in seconds
const AT = { right1: [0.1, 0.2877], tap1: [0.4877, 0.0116], tap2: [0.5993, 0.0143], tap3: [0.7136, 0.059], wrong1: [0.8727, 0.329], match1: [1.3017, 0.1935], combo1: [1.5952, 0.2389], done1: [1.9341, 0.4854], streak1: [2.5195, 0.5329] };
// Every event: its takes (one is picked, never the same twice running) or its steps (a ladder), and its buzz on phones that have one.
// The levels are in the recordings: touches sit 16 dB under the voice and nothing is louder than speech. While a voice speaks everything
// but the touches steps back a further 14 dB.
const EVENTS = {
  tap:        { takes: ['tap2'], touch: true },                            // every press in the app: a button, a tile, a key, a choice
  drop:       { takes: ['tap2'], touch: true },                                    // a tile put down or sent back: the same press
  tick:       { takes: ['tap1'], touch: true },                                            // the last seconds of a timer
  turn:       { takes: ['match1'], buzz: 6 },                                              // your turn to speak in a role-play
  reveal:     { takes: [] },
  right:      { takes: ['right1'], buzz: 8 },   // always the same
  wrong:      { takes: ['wrong1'], buzz: [12, 60, 12] },
  match:      { steps: [['match1']], buzz: 6 },
  allmatched: { takes: ['combo1'], buzz: [8, 50, 14] },
  star:       { steps: [['match1']] },
  ring:       { takes: [], buzz: [0, 780, 14] },
  done:       { takes: ['done1'], buzz: 10 },
  perfect:    { takes: ['done1'], buzz: [10, 60, 10, 60, 18] },
  medal:      { takes: ['done1'], buzz: [14, 70, 22] },
  unit:       { takes: ['streak1'], buzz: [0, 800, 16, 70, 26] },
  charge:     { takes: [], buzz: [8, 62, 8, 54, 9, 46, 10, 38, 11, 31, 12, 25, 14, 19, 16, 14, 18, 10, 24] },   // something gathers, closer and closer (Natural Speech)
  streak:     { takes: ['streak1'], buzz: [10, 120, 10] }
};
// Every button, link and tab gives the one press sound, from one listener at the end of this file. Two exceptions: a press that has a
// sound of its own (right, wrong, a pair) gives only that, and a tile that speaks its word is answered by the voice.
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
function wake(e) {
  try {
    if (!AC || (!ctx && e?.type === 'pointerdown' && e.pointerType === 'touch')) return;   // making it takes a tenth of a second: when the finger lifts, not while it presses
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
  // the same thing always sounds exactly the same: no change of speed or level from one time to the next
  g.gain.value = level() * (quick ? .7 : 1);
  src.connect(g); g.connect(ev.touch ? out : under);
  src.start(0, Math.max(0, at[0] + shift - .001), at[1] + .002);
  src.onended = () => { try { src.disconnect(); g.disconnect(); } catch { /* gone */ } };
  last[ev.id] = now;
  return true;
}
const took = {}, take = (list, key) => { if (list.length < 2) return list[0]; let n; do n = list[Math.random() * list.length | 0]; while (n === took[key]); return took[key] = n; };

let lastAt = -99;
export function sfx(kind, { step, quiet } = {}) {
  try {
    kind = OLD[kind] || kind; lastAt = performance.now();
    const ev = EVENTS[kind]; if (!ev) return false;
    ev.id = kind;
    // the ladders: right answers in a row climb five steps and stay at the top; a wrong one starts again. Matched pairs climb the
    // scale as the board clears, and start again with a new board or after half a minute.
    const t = Date.now();
    if (kind === 'wrong') ladder.right = 0;
    if (kind === 'allmatched') ladder.match = 0;
    let names = ev.takes;
    if (ev.steps) {
      if (kind in ladder) { if (kind === 'match' && t - seen.match > 30000) ladder.match = 0; seen[kind] = t; step ??= ladder[kind] + 1; ladder[kind] = kind === 'right' && step >= ev.steps.length ? 0 : Math.min(step, ev.steps.length); }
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

// The one place where a press gets its sound. It runs after the button's own work, so a sound that work made stands in for it.
W.document?.addEventListener('click', e => {
  const b = e.target.closest?.('button,a[href],summary,[role=button],[role=tab]');
  if (!b || b.disabled || !e.isTrusted && !e.seen || performance.now() - lastAt < 60 || speaking.size && b.closest('.opts,.tiles,.pairs') || b.closest('[data-say],[data-slow],[data-voice],.say,.slow,.stage .tile')) return;
  sfx('tap');
});
