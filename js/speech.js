// Speaking: listen to the learner say a known word or line, and tell them what was heard and what was off.
//
//   ready()                 what this device can do right now (at once, nothing is asked or loaded)
//   await prepare(onProgress)   fetch the listening model once (about 7 MB, kept on the device); onProgress(0..1)
//   await listen({ text, pinyin, onLevel, onState, signal, done })      done: a signal that says "that was it": what was said so far is checked
//        -> { heard, pinyin, score, chars: [{ c, p, ok, tone: { said, want, ok } | null, sound }], url, how }
//           heard is in characters when every sound was right (a wrong tone still shows in pinyin), otherwise what was said, in pinyin
//        or throws an Error with .code 'denied' | 'unsupported' | 'silent' | 'offline' | 'stopped' and a .message fit to show
//
// Three ways of listening, best first:
//   'own'      our model on this device: private, works without a connection, hears sounds and tones, keeps the recording
//   'browser'  the browser's speech recognition: needs a connection, sends the sound to the browser's maker, cannot hear tones, no recording
//   'record'   no check at all: the recording comes back with score null, to be compared by ear. A score is never made up.
import { target, compare, readings, write } from './speech-text.js';
import * as own from './speech-own.js';

const canMic = () => !!(globalThis.navigator?.mediaDevices?.getUserMedia && (globalThis.AudioContext || globalThis.webkitAudioContext));

const TELL = {
  denied: 'The microphone is off for this site. Allow it in the browser’s site settings, then try again.',
  nomic: 'No microphone was found. Check that nothing else is using it, then try again.',
  unsupported: 'The microphone can’t be used here.',
  silent: 'Nothing was heard. Hold the phone closer and say it again.',
  unclear: 'That was not clear enough to check. Say it once more, a little slower.',
  offline: 'No connection.',
  stopped: 'Stopped.'
};
const oops = (code, why = code) => Object.assign(new Error(TELL[why]), { code });

export function ready() {
  const mic = canMic(), model = own.can();
  return {
    mic, own: mic && own.loaded(), record: mic,
    how: mic && own.loaded() ? 'own' : mic ? 'record' : null,   // what listen() will use now
    model: mic && model,                                                             // prepare() can bring the model here
    saved: own.saved(),                                                              // it is already on this device
    mb: own.MB
  };
}
// Loads the model (from this device if it was fetched before). Answers ready(); throws 'offline' or 'unsupported'.
export async function prepare(onProgress = () => {}) {
  if (!canMic() || !own.can()) throw oops('unsupported');
  try { await own.load(onProgress); } catch (e) { throw Object.assign(oops(globalThis.navigator?.onLine === false || e?.code === 'offline' ? 'offline' : 'unsupported'), { cause: e }); }
  return ready();
}
export const forget = () => own.forget();
export const ahead = () => canMic() ? own.ahead() : Promise.resolve();

/* ---------- the microphone ---------- */
// The worklet hands over the raw sound in small pieces; it is written here as text so that nothing extra has to be fetched.
const TAP = 'registerProcessor("tap",class extends AudioWorkletProcessor{constructor(){super();this.k=Math.round(sampleRate*.02);this.b=new Float32Array(this.k);this.n=0}process(i){const c=i[0][0];if(c)for(const x of c){this.b[this.n++]=x;if(this.n===this.k){this.port.postMessage(this.b.slice());this.n=0}}return true}})';
let tapUrl = '';

// Records until the speaker has finished. Answers the sound at 16 kHz, cut to the speech with a little room round it.
// `along` ({ begin, hear }) is given the speech while it is still going on.
export async function record({ size = 4, onLevel, onState, signal, done: enough, along } = {}) {
  if (!canMic()) throw oops('unsupported');
  if (signal?.aborted) throw oops('stopped');
  onState?.('asking');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); }
  catch (e) { throw /NotAllowed|Security/.test(e?.name) ? oops('denied') : oops('unsupported', 'nomic'); }
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext; let ctx, src;
  try { ctx = new Ctx({ sampleRate: 16000 }); src = ctx.createMediaStreamSource(stream); }          // the browser brings the sound to 16 kHz
  catch { ctx?.close().catch(() => {}); ctx = new Ctx(); src = ctx.createMediaStreamSource(stream); }   // or, where it will not, it is done at the end
  const off = () => { stream.getTracks().forEach(t => t.stop()); ctx.close().catch(() => {}); };
  try {
    if (signal?.aborted) throw oops('stopped');
    await ctx.resume();
    await ctx.audioWorklet.addModule(tapUrl ||= URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })));
    const tap = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 1 }), mute = ctx.createGain();
    mute.gain.value = 0; src.connect(tap); tap.connect(mute); mute.connect(ctx.destination);   // it must lead somewhere, or some phones never run it
    const rate = ctx.sampleRate, ear = new Ear(rate, size), parts = []; let fed = -1;
    const live = along && rate === 16000, join = from => { const n = parts.slice(from), out = new Float32Array(n.reduce((k, p) => k + p.length, 0)); let at = 0; for (const p of n) { out.set(p, at); at += p.length; } return out; };
    onState?.('listening');
    const why = await new Promise(done => {
      signal?.addEventListener('abort', () => done('stopped'), { once: true });
      if (enough?.aborted) done('end'); enough?.addEventListener('abort', () => done(ear.said() || ear.max0 > -58 ? 'end' : 'silent'), { once: true });   // tapped to finish: a quiet voice counts too
      stream.getAudioTracks()[0].addEventListener('ended', () => done('nomic'), { once: true });
      let last = Date.now(); const dog = setInterval(() => { if (Date.now() - last > 3000) { clearInterval(dog); done('nomic'); } }, 500);   // the microphone gives nothing at all
      tap.port.onmessage = e => {
        last = Date.now(); parts.push(e.data);
        const r = ear.push(e.data); onLevel?.(ear.level);
        if (live) { if (ear.a < 0) fed = -1; else if (fed < 0) { fed = Math.max(0, Math.floor((ear.a - .3) * rate / e.data.length)); along.begin(); along.hear(join(fed)); } else along.hear(e.data.slice()); } if (r) { clearInterval(dog); done(r); }
      };
    });
    tap.port.onmessage = null;
    if (why === 'stopped') throw oops('stopped');
    if (why === 'nomic') throw oops('unsupported', 'nomic');
    if (why === 'silent') throw oops('silent');
    onState?.('thinking'); onLevel?.(0);
    const all = join(0);
    const [a, b] = ear.said() ? ear.span() : [0, all.length]; const cut = all.slice(Math.max(0, a - .3 * rate | 0), Math.min(all.length, b + .3 * rate | 0));
    return { x: rate === 16000 ? cut : await to16k(cut, rate), heard: fed >= 0 };
  } finally { off(); }
}
// Hears when speech starts and stops: the level, 50 times a second, against the room's own noise.
export class Ear {
  constructor(rate, size = 4) { this.rate = rate; this.t = 0; this.floor = -52; this.on = 0; this.gap = 0; this.a = -1; this.b = 0; this.level = 0; this.peak = -90; this.max0 = -90; this.max = 5 + size * .7; this.wait = .75 + Math.min(.45, size * .035); }
  push(x) {
    let s = 0; for (const v of x) s += v * v;
    const db = 10 * Math.log10(s / x.length + 1e-10); this.t += this.dt = x.length / this.rate;
    this.level = Math.max(0, Math.min(1, (db + 58) / 46));
    // the room: the quietest it has been lately, creeping up slowly so that a fan that starts is taken in
    this.floor = db < this.floor ? Math.max(-75, this.floor + (db - this.floor) * .5) : this.floor + (this.a < 0 || db < this.floor + 8 ? .25 : .04) * Math.min(1, db - this.floor);
    this.peak = Math.max(this.peak - .05, db); if (this.t > .15) this.max0 = Math.max(this.max0, db);
    const loud = db > Math.max(this.floor + 9, -50) && (this.a < 0 || db > this.peak - 28);
    if (loud) { this.on += this.dt; this.gap = 0; if (this.on >= .07 && this.a < 0) this.a = this.t - this.on; if (this.a >= 0) this.b = this.t; }
    else { this.gap += this.dt; if (this.gap > .12) this.on = 0; }
    if (this.a < 0) return this.t > 7 ? 'silent' : '';
    if (this.gap >= this.wait) { if (this.b - this.a > .16) return 'end'; this.a = -1; }   // a click or a knock is not speech
    return this.t - this.a > this.max ? 'end' : '';
  }
  said() { return this.a >= 0 && this.b > this.a; }
  span() { return [Math.round(this.a * this.rate), Math.round(this.b * this.rate)]; }
}
async function to16k(x, rate) {
  if (!x.length) throw oops('silent');
  const n = Math.ceil(x.length * 16000 / rate), c = new OfflineAudioContext(1, n, 16000), b = c.createBuffer(1, x.length, rate), s = c.createBufferSource();
  b.copyToChannel(x, 0); s.buffer = b; s.connect(c.destination); s.start();
  return (await c.startRendering()).getChannelData(0);
}
export function wav(x, rate = 16000) {
  const v = new DataView(new ArrayBuffer(44 + x.length * 2)), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, x.length * 2, true);
  let top = .01; for (const s of x) top = Math.max(top, Math.abs(s)); const g = Math.min(8, .9 / top);     // played back at a comfortable loudness
  x.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s * g)) * 32767, true));
  return new Blob([v.buffer], { type: 'audio/wav' });
}

let table = null;
const chars = () => table ||= fetch(new URL('../speech/readings.txt', import.meta.url)).then(r => { if (!r.ok) throw r; return r.text(); }).then(readings).catch(() => { table = null; throw oops('offline'); });

// A line as the browser's recogniser heard it. It writes characters, never tones, so tones are not judged here.
export function judgeText(want, guesses, R) {
  const m = compare(want, guesses, R);
  const cs = want.map((x, i) => { const off = m.out[i].off, sound = off < .3; return { c: x.c, p: x.p, ok: sound, tone: null, sound, off }; });
  const score = Math.round(100 * cs.reduce((s, x) => s + 1 - Math.min(1, x.off * 1.2), 0) / cs.length);
  return { heard: m.text, pinyin: m.cs.map((c, j) => { const i = m.out.findIndex(o => o.at === j), rs = R.get(c) || [], r = i >= 0 && rs.find(y => y.base === want[i].base) || rs[0]; return r ? write(r.base, r.tone) : c; }).join(' '), score, chars: cs.map(({ off, ...x }) => x) };
}

/* ---------- one try ---------- */
let busy = null;
export async function listen({ text, pinyin, onLevel, onState, signal, done, how } = {}) {
  if (busy) { busy.abort(); await new Promise(r => setTimeout(r, 60)); }   // a second tap ends the first try
  const me = busy = new AbortController(), pass = () => me.abort(); signal?.addEventListener('abort', pass); if (signal?.aborted) me.abort();
  try {
    const want = target(text, pinyin), size = want?.length || 4, opt = { size, onLevel, onState, done, signal: me.signal }, r = ready();
    const auto = !how, coming = auto && want && r.model && !r.own ? prepare().catch(() => {}) : null;   // still on its way: it comes while the learner speaks
    how ||= want ? r.how : r.mic ? 'record' : null;                       // a line whose pinyin does not fit cannot be checked fairly
    if (!how) throw oops('unsupported');
    const { x, heard } = await record(how === 'own' ? { ...opt, along: own } : opt), url = URL.createObjectURL(wav(x));
    if (coming) { await Promise.race([coming, new Promise(f => setTimeout(f, 2e4))]); if (me.signal.aborted) throw oops('stopped'); if (ready().own) how = 'own'; }
    if (how === 'record') return { heard: '', pinyin: '', score: null, chars: (want || []).map(({ c, p }) => ({ c, p, ok: null, tone: null, sound: null })), url, how };
    const res = await own.judge(heard ? null : x, want);
    if (me.signal.aborted) throw oops('stopped');
    if (!res) throw oops('silent', 'unclear');
    return { ...res, url, how };
  } finally { signal?.removeEventListener('abort', pass); if (busy === me) busy = null; }
}
