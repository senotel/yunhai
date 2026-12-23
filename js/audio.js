// Speech comes from the device's own Mandarin voice; on claude.ai it falls back to the page's voice service.
import { state } from './store.js';
let voice = null, claudeVoice = null;
const synth = self.speechSynthesis;
function pick() {
  const all = synth?.getVoices() || [];
  const zh = all.filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|TW|yue/i.test(v.lang));
  voice = zh.find(v => /natural|premium|enhanced|xiaoxiao|tingting|google/i.test(v.name)) || zh[0]
    || all.find(v => /^zh.TW/i.test(v.lang)) || null;
}
pick();
synth?.addEventListener?.('voiceschanged', pick);
self.claude?.use?.('tts').then(t => { claudeVoice = t; }).catch(() => {});

export const canSpeak = () => !!(voice || claudeVoice);
export function stop() { try { synth?.cancel(); claudeVoice?.stop(); } catch { /* nothing playing */ } }
export function speak(text, slow = false) {
  stop();
  const rate = slow ? 0.6 : +state.opt.rate || 0.9;
  return new Promise(done => {
    if (voice) {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice; u.lang = voice.lang; u.rate = rate;
      u.onend = u.onerror = () => done();
      synth.speak(u);
    } else if (claudeVoice) {
      claudeVoice.speak(text, { rate: Math.max(0.7, rate) }).then(done, done);
    } else done();
  });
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

// Two soft chimes for right and wrong, made on the spot.
let ctx;
export function chime(ok) {
  navigator.vibrate?.(ok ? 8 : [12, 60, 12]);
  if (state.opt.sound === 'off') return;
  try {
    ctx ||= new (self.AudioContext || self.webkitAudioContext)();
    (ok ? [784, 1175] : [330, 262]).forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.09;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.45);
    });
  } catch { /* no sound output */ }
}
