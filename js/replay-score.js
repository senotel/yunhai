// The score of the Yunhai Replay film. Original music, made for it: night under the clouds (a low drone and air), a plucked string
// that gathers a pulse as the numbers come, one second of near silence, the break through the top of the clouds, and a calm close on
// the four notes of the app's own right-answer sound. How it was made and measured: sfx/replay.md.
//
//   open(ids)        inside the tap that opens the film: ids = the scenes that will play, in order. Unlocks sound, starts loading.
//   ready()          a promise: the file is decoded (at once when sound is off or loading failed). The film may hold its first frame for it.
//   scene(id, at)    at each scene's first frame; at = seconds into it (0 in normal play, more after a tap ahead or back)
//   hold(on)         finger down: fade in 60 ms and stop the clock; up: carry on from the same sample
//   close()          fade out in 0.3 s and let everything go
//
// One file (sfx/replay.mp3) holds a section for every scene, each exactly as long as its scene plus a tail that rings over the
// next one, three 8 s beds that loop under them, and the rush for a skipped scene. Nothing is fetched until open(). The picture
// owns the clock: this only ever starts things when it is told to. Follows the Sound effects switch. Never throws.
import { state } from './store.js';

const FILE = 'sfx/replay.mp3', FIRST = 0.12023;      // FIRST: where the first sound starts, to line up browsers that decode MP3 with an offset
// name: [starts at, lasts] in seconds. Written by the build; do not edit by hand.
const AT = { cal: [0.1, 0.2], whoosh: [0.42, 1.2], title: [1.74, 9.5], words: [11.36, 9.5], stream: [20.98, 8.5], best: [29.6, 8.5], avg: [38.22, 7.5], skills: [45.84, 8.5], hard: [54.46, 6.0], level: [60.58, 10.0], kept: [70.7, 7.5], streak: [78.32, 8.5], end: [86.94, 8.0], bed_night: [95.06, 8.5], bed_day: [103.68, 8.5], bed_air: [112.3, 8.5] };
const LEN = { title: 7, words: 7, stream: 6, best: 6, avg: 5, skills: 6, hard: 6, level: 7, kept: 5, streak: 6, end: 8 };   // the film's cue sheet: 120 beats a minute, whole beats
const NIGHT = { title: .7, words: .85, stream: .9, best: .9, avg: 1, skills: 1, hard: 1 }, DAY = { level: 1, kept: .8, streak: .8, end: .8 };
const LOOP = 8, PAD = .25, OUT = 1.06;                    // OUT: half a decibel back, lost in the MP3 coding (measured)

const W = globalThis, AC = W.AudioContext || W.webkitAudioContext, OAC = W.OfflineAudioContext || W.webkitOfflineAudioContext;
let ctx = null, master = null, buf = null, shift = 0, ids = Object.keys(LEN), cur = null, beds = null, held = false, want = null, life = 0, wake = null, asked = 0, failed = false;
const on = () => state.opt.sound !== 'off' && state.opt.fx !== 'off';
const ramp = (p, v, t, dur) => { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + dur); };

async function load(mine) {
  const r = await fetch(FILE); if (!r.ok) throw new Error(FILE);
  const bytes = await r.arrayBuffer(), dec = OAC ? new OAC(2, 1, 32000) : ctx;      // 32 kHz is all this music needs, and a quarter less memory
  const b = await new Promise((ok, no) => { const p = dec.decodeAudioData(bytes, ok, no); p?.then?.(ok, no); });
  if (mine !== life) return;
  const d = b.getChannelData(0), end = Math.min(d.length, b.sampleRate); let i = 0;
  while (i < end && Math.abs(d[i]) < .004) i++;
  shift = i < end ? i / b.sampleRate - FIRST : 0; if (Math.abs(shift) > .08) shift = 0;
  buf = b;
  const w = wake, waited = w && !(want && want.when - asked > 50); wake = null; w?.();    // a film still waiting on ready() starts the scene itself; one that gave up has called scene() since
  if (want && !held && !waited) { const late = (performance.now() - want.when) / 1000; if (want.at + late < LEN[want.id] - .3) play(want.id, want.at + late, true); }
}

export function open(list) {
  try {
    close(true);
    if (!AC || !on()) return;
    failed = false;
    ids = Array.isArray(list) && list.length ? list.filter(i => LEN[i]) : Object.keys(LEN);
    const mine = ++life;
    ctx = new AC({ latencyHint: 'playback' });
    master = ctx.createGain(); master.gain.value = OUT; master.connect(ctx.destination);                          // no limiter: the mix was mastered to peak at -2 dB as it stands
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);                 // iOS: a sound started inside the tap
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    load(mine).catch(() => { if (mine === life) { failed = true; const w = wake; wake = null; w?.(); } });
  } catch { /* no sound output */ }
}

function part(name, to, { at = 0, loop = false, when = 0 } = {}) {
  const src = ctx.createBufferSource(), g = ctx.createGain(), a = AT[name]; src.buffer = buf; src.connect(g); g.connect(to);
  if (loop) { src.loop = true; src.loopStart = a[0] + shift + PAD; src.loopEnd = a[0] + shift + PAD + LOOP; src.start(when, a[0] + shift + PAD); }
  else src.start(when, Math.max(0, a[0] + shift + at), Math.max(.01, a[1] - at));
  src.onended = () => { try { src.disconnect(); g.disconnect(); } catch { /* gone */ } };
  return { src, g, name };
}

function play(id, at, late) {
  const L = LEN[id]; if (!L || !ctx || !buf || !on()) return;
  at = Math.max(0, Math.min(at, L - .05));
  const t = ctx.currentTime + .015, i = ids.indexOf(id), next = ids[i + 1], lv = ids.indexOf('level'), dayFrom = lv >= 0 ? lv : ids.indexOf('kept');
  const day = dayFrom >= 0 && i >= dayFrom, hush = next === 'level';            // hush: the last second before the break is nothing but air
  // the section before this one: left to ring out if it had run its length, faded in a fifth of a second if it was cut short
  const jump = !!cur && t - cur.t0 < LEN[cur.id] - .2;
  if (cur && jump) { const old = cur; ramp(old.g.gain, 0, t, .2); try { old.src.stop(t + .25); } catch { /* ended */ } }
  if (jump || (at > .1 && !late && cur)) { const w = part('whoosh', master, { when: t }); w.g.gain.value = .8; }
  const p = part(id, master, { at, when: t }); p.id = id; p.t0 = t - at;
  if (at > 0) { p.g.gain.setValueAtTime(0, t); p.g.gain.linearRampToValueAtTime(1, t + (late ? .4 : .06)); }
  if (hush && at < L - 1.05) { const a = Math.max(t, p.t0 + L - 1.3); p.g.gain.setValueAtTime(1, a); p.g.gain.linearRampToValueAtTime(0, p.t0 + L - 1); }
  cur = p;
  // the beds: night under the clouds, day above them, air all the way
  if (!beds) { beds = {}; for (const k of ['night', 'day', 'air']) { beds[k] = part('bed_' + k, master, { loop: true, when: t }); beds[k].g.gain.value = 0; } }
  const n = beds.night.g.gain, d = beds.day.g.gain, a = beds.air.g.gain, tn = day ? 0 : NIGHT[id] || 0, td = day ? DAY[id] || 0 : 0;
  if (id === 'title' && at < 2.5) { n.cancelScheduledValues(t); n.setValueAtTime(tn * at / 2.5, t); n.linearRampToValueAtTime(tn, p.t0 + 2.5); } else ramp(n, tn, t, .3);
  if (id === 'end') {                                                             // no loop at the end: the day bed is gone by 5 s, the air by 6.5 s
    const v = d.value || td, dur = Math.max(.2, p.t0 + 5 - t), curve = Float32Array.from({ length: 33 }, (_, k) => v * (1 - k / 32) ** 2);
    d.cancelScheduledValues(t); d.setValueCurveAtTime(curve, t, dur);
    a.cancelScheduledValues(t); a.setValueAtTime(a.value, t); a.linearRampToValueAtTime(0, Math.max(t + .1, p.t0 + 6.5));
  }
  else { ramp(d, td, t, .3); ramp(a, 1, t, .3); }
  if (hush && at < L - 1.05) { const s0 = Math.max(t + .31, p.t0 + L - 1.3), s1 = p.t0 + L - 1; n.setValueAtTime(tn, s0); n.linearRampToValueAtTime(0, s1); a.setValueAtTime(1, s0); a.linearRampToValueAtTime(1.5, s1); }
}

export function ready() {
  if (!ctx || buf || failed) return Promise.resolve();
  asked = performance.now(); const old = wake; return new Promise(ok => { wake = () => { old?.(); ok(); }; });
}

export function scene(id, at = 0) {
  try {
    if (!ctx || !LEN[id]) return;
    if (!on()) return close();
    want = { id, at: +at || 0, when: performance.now() };
    if (ctx.state !== 'running' && !held) ctx.resume().catch(() => {});
    if (buf) play(id, want.at, false);
  } catch { /* stay silent */ }
}

export function hold(is) {
  try {
    if (!ctx || !master) return;
    held = !!is; const mine = life;
    if (held) { ramp(master.gain, 0, ctx.currentTime, .06); setTimeout(() => { if (held && mine === life && ctx) ctx.suspend().catch(() => {}); }, 80); }
    else ctx.resume().then(() => { if (mine === life && ctx && !held) ramp(master.gain, OUT, ctx.currentTime, .08); }).catch(() => {});
  } catch { /* stay silent */ }
}

export function close(now) {
  try {
    life++; const c = ctx, m = master, w = wake; wake = null; w?.(); ctx = master = buf = cur = beds = want = null; held = false;
    if (!c) return;
    const end = () => c.close().catch(() => {});
    if (now === true || c.state !== 'running') return end();
    ramp(m.gain, 0, c.currentTime, .3); setTimeout(end, 380);
  } catch { /* gone */ }
}
