// Every line has a recorded voice: MP3 clips packed one file per chapter (normal speed first, then spoken slowly as '~' + text), found through a small index.
// Anything without a clip falls back to the device's own Mandarin voice, then to the page's voice service.
import { state } from './store.js';
const clips = {}, indexes = {}, packs = new Map(), urls = new Map();
const json = u => indexes[u] ||= fetch(u).then(r => r.ok ? r.json() : {}, () => ({})).then(ix => { for (const [pack, rows] of Object.entries(ix)) { let at = 0; for (const [text, len] of rows) { clips[text] ||= [pack, at, len]; at += len; } } });
export const loadVoice = n => json(`data/voice${n}.json`);
// A pack is read as it arrives, so its first lines can play while the rest is still on its way. Keep a handful, newest last.
function pack(name) {
  let p = packs.get(name);
  if (p) { packs.delete(name); packs.set(name, p); return p; }
  p = { url: `voice/${name}.mp3`, parts: [], got: 0, wake: [], ranges: false };
  p.done = fetch(p.url).then(async r => {
    if (!r.ok) throw new Error(name);
    p.ranges = r.headers.get('accept-ranges') === 'bytes';
    const add = b => { p.parts.push([p.got, b]); p.got += b.length; p.wake.splice(0).forEach(f => f()); };
    if (!r.body?.getReader) return add(new Uint8Array(await r.arrayBuffer()));
    for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; add(value); }
  });
  p.done.catch(() => { packs.delete(name); p.failed = true; }).finally(() => p.wake.splice(0).forEach(f => f()));
  packs.set(name, p);
  if (packs.size > 8) packs.delete(packs.keys().next().value);
  return p;
}
export const warm = (...names) => names.forEach(n => pack(n));
// the bytes of one clip: as soon as that much of the pack is here, or fetched alone when it lies far ahead and the server can do that
async function bytes(p, at, len) {
  if (p.got < at + len && p.ranges && at - p.got > 150000) {
    const r = await fetch(p.url, { headers: { Range: `bytes=${at}-${at + len - 1}` } }).catch(() => null);
    if (r?.status === 206) return new Uint8Array(await r.arrayBuffer());
  }
  while (p.got < at + len) { if (p.failed) throw new Error('no pack'); await new Promise(f => p.wake.push(f)); }
  const out = new Uint8Array(len);
  for (const [o, b] of p.parts) if (o < at + len && o + b.length > at) { const from = Math.max(at, o), to = Math.min(at + len, o + b.length); out.set(b.subarray(from - o, to - o), from - at); }
  return out;
}
async function clip(text) {
  const c = clips[text]; if (!c) return null;
  if (urls.has(text)) return urls.get(text);
  const [name, at, len] = c, u = URL.createObjectURL(new Blob([await bytes(pack(name), at, len)], { type: 'audio/mpeg' }));
  urls.set(text, u);
  if (urls.size > 80) { const [k, old] = urls.entries().next().value; urls.delete(k); URL.revokeObjectURL(old); }
  return u;
}
// One player for everything: phones only let a sound start by itself once a tap has started this same player.
const player = new Audio(); player.preservesPitch = player.webkitPreservesPitch = true;
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
let unlocked = false;
addEventListener('pointerup', () => { if (unlocked) return; unlocked = true; if (player.paused) { player.src = SILENCE; player.play().catch(() => { unlocked = false; }); } }, true);

let voice = null, claudeVoice = null, turn = 0, settle = null;
const synth = self.speechSynthesis;
function pick() {
  const all = synth?.getVoices() || [], zh = all.filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|TW|yue/i.test(v.lang));
  voice = zh.find(v => /natural|premium|enhanced|xiaoxiao|google/i.test(v.name)) || zh[0] || all.find(v => /^zh.TW/i.test(v.lang)) || null;
}
pick(); synth?.addEventListener?.('voiceschanged', pick);
self.claude?.use?.('tts').then(t => { claudeVoice = t; }).catch(() => {});

export const canSpeak = () => true;
export function stop() { turn++; player.pause(); settle?.(); settle = null; try { synth?.cancel(); claudeVoice?.stop(); } catch { /* nothing playing */ } }
export async function speak(text, slow = false) {
  text = text.replace(/\s/g, ''); stop();
  const real = slow && clips['~' + text];   // spoken slowly by the same voice, not stretched
  const mine = turn, rate = (+state.opt.speed || 1) * (slow && !real ? 0.75 : 1), ended = new Promise(r => { settle = r; });
  try {
    const u = await clip(real ? '~' + text : text);
    if (mine !== turn) return;
    if (u) {
      player.src = u; player.playbackRate = player.defaultPlaybackRate = Math.max(0.5, Math.min(2, rate));
      player.onended = player.onerror = () => { if (mine === turn) settle?.(); };
      await player.play(); return ended;
    }
  } catch (e) { if (mine !== turn || e?.name === 'NotAllowedError') return; }
  if (voice) {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = rate * 0.95; u.onend = u.onerror = () => { if (mine === turn) settle?.(); };
    synth.speak(u); return ended;
  }
  if (claudeVoice) return claudeVoice.speak(text, { rate: Math.max(0.7, rate) }).catch(() => {});
}

const Rec = self.SpeechRecognition || self.webkitSpeechRecognition;
export const canListen = () => !!Rec;
export function listen() {
  return new Promise((ok, fail) => {
    const r = new Rec();
    let got = null;
    r.lang = 'zh-CN'; r.maxAlternatives = 3;
    r.onresult = e => { got = [...e.results[0]].map(a => a.transcript); };
    r.onerror = e => fail(e.error);
    r.onend = () => got ? ok(got) : fail('no-speech');
    r.start();
  });
}

// Soft chimes made on the spot: right, wrong, and a run of three for a finished lesson.
let ctx;
const TUNE = { yes: [784, 1175], no: [330, 262], tap: [620], done: [659, 784, 988, 1319] };
export function chime(kind) {
  if (kind !== 'tap') navigator.vibrate?.(kind === 'no' ? [12, 60, 12] : 8);
  if (state.opt.sound === 'off') return;
  try {
    ctx ||= new (self.AudioContext || self.webkitAudioContext)();
    TUNE[kind].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.09, loud = kind === 'tap' ? 0.025 : 0.08;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + (kind === 'tap' ? 0.09 : 0.42));
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.45);
    });
  } catch { /* no sound output */ }
}
