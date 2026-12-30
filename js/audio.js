// Every line has a recorded voice: MP3 clips packed one file per chapter (normal speed first, then spoken slowly as '~' + text), found through a small index.
// A row marked 1 is a word read by a person: Slow plays its gently slowed copy ('~' + text) or, without one, the same clip again.
// A row marked -1 is a voice the owner has turned down: it is never played.
// Anything without a clip falls back to the device's own Mandarin voice, then to the page's voice service.
import { state } from './store.js';
// packs of which a learner only ever hears a line or two: each line is fetched by itself (the 200 places of js/wall.js)
const ALONE = new Set(['from']);
const clips = {}, indexes = {}, packs = new Map(), urls = new Map(), normal = {};
const json = u => indexes[u] ||= fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { delete indexes[u]; return {}; }).then(ix => {
  for (const [pack, rows] of Object.entries(ix)) { let at = 0; for (const [text, len, person] of rows) { if (len && person !== -1 && (!clips[text] || pack === 'camp')) clips[text] = [pack, at, len, person]; at += len; if (text[0] !== '~') normal[pack] = at; } }
  for (const t of Object.keys(clips)) if (t.includes('他')) clips[t.replaceAll('他', '她')] ||= clips[t];   // he and she sound the same
});
export const loadVoice = n => json(`data/voice${n}.json`);
// where every recording of the course is: small, brought over once the app is open, so that a word of any chapter can be said on any page
export const everyVoice = () => Promise.all(Array.from({ length: 20 }, (_, n) => loadVoice(n)));
// Read bytes from..to of a file as they arrive, handing each piece to `put(offset, piece)`. Asks for just that range; a server that
// sends the whole file anyway is read from the start and stopped once `to` has gone by. Resolves to whether ranges worked.
async function read(url, from, to, put, head) {
  const r = await fetch(url, { headers: { Range: `bytes=${from}-${to === Infinity ? '' : to - 1}` } });
  if (!r.ok) throw new Error(url);
  const ranged = r.status === 206; let at = ranged ? from : 0; head?.(ranged);
  if (!r.body?.getReader) { put(at, new Uint8Array(await r.arrayBuffer())); return ranged; }
  for (const rd = r.body.getReader(); ;) {
    const { done, value } = await rd.read(); if (done) break;
    put(at, value); at += value.length;
    if (at >= to) { rd.cancel().catch(() => {}); break; }
  }
  return ranged;
}
// A pack holds its lines at normal speed first, then the slow readings. Only the normal part is fetched when a pack is opened, and it
// plays as it arrives; a slow reading is fetched when it is asked for. Keep a handful of packs, newest last.
function pack(name) {
  let p = packs.get(name);
  if (p) { packs.delete(name); packs.set(name, p); return p; }
  if (!normal[name]) return { failed: true, got: 0 };                             // not in any index that has been read
  p = { url: `voice/${name}.mp3`, parts: [], got: 0, wake: [], end: normal[name] };
  p.add = (o, b) => { if (o + b.length <= p.got) return; if (o < p.got) { b = b.subarray(p.got - o); o = p.got; } p.parts.push([o, b]); p.got = o + b.length; p.wake.splice(0).forEach(f => f()); };
  p.more = to => (p.busy ||= read(p.url, p.got, to, p.add, r => { p.ranged = r; }).finally(() => { p.busy = null; p.wake.splice(0).forEach(f => f()); }));
  if (ALONE.has(name)) p.ranged = true; else p.more(p.end).catch(() => { packs.delete(name); p.failed = true; });
  packs.set(name, p);
  if (packs.size > 8) packs.delete(packs.keys().next().value);
  return p;
}
// one line made ready before it is asked for
export const ready = text => clip(text).catch(() => {});
export const warm = (...names) => names.forEach(n => pack(n));
const cut = (parts, at, len) => {
  const out = new Uint8Array(len);
  for (const [o, b] of parts) if (o < at + len && o + b.length > at) { const from = Math.max(at, o), to = Math.min(at + len, o + b.length); out.set(b.subarray(from - o, to - o), from - at); }
  return out;
};
async function bytes(p, at, len) {
  while (p.got < at + len) {
    if (p.failed) throw new Error('no pack');
    if (p.busy && !(p.ranged && at - p.got > 120000)) { await new Promise(f => p.wake.push(f)); continue; }   // still arriving, and not far off
    if (p.ranged) { const one = []; await read(p.url, at, at + len, (o, b) => one.push([o, b])); return cut(one, at, len); }   // a slow reading or a line far ahead, alone
    p.more(Infinity).catch(() => { p.failed = true; });                          // no ranges here: read the rest of the file, once
  }
  return cut(p.parts, at, len);
}
async function clip(text) {
  const c = clips[text]; if (!c) return null;
  if (urls.has(text)) return urls.get(text);
  const [name, at, len] = c, u = URL.createObjectURL(new Blob([await bytes(pack(name), at, len)], { type: 'audio/mpeg' }));
  urls.set(text, u);
  if (urls.size > 80) { const [k, old] = urls.entries().next().value; urls.delete(k); URL.revokeObjectURL(old); }
  return u;
}
// A number has no recording of its own: it is put together from recorded pieces (四百, 五十六, 万 …), each cut close, the last one with
// the fall that ends a phrase (its key ends in a full stop). voice/num.mp3, data/voice18.json; made by tools/number_voice.py.
let ctx = null; const pcm = new Map();
async function joined(zh, gap = 0) {
  if (urls.has(zh + gap)) return urls.get(zh + gap); await loadVoice(18); const { sounds } = await import('./numbers.js'), ps = sounds(zh.slice(1)); ctx ||= new OfflineAudioContext(1, 1, 24000);
  const parts = await Promise.all(ps.map(async (p, i) => { const k = '#' + p + (i === ps.length - 1 ? '.' : ''), c = clips[k] || clips['#' + p] || clips['#' + p + '.']; if (!c) throw new Error(k); if (!pcm.has(k)) { const b = await ctx.decodeAudioData((await bytes(pack(c[0]), c[1], c[2])).buffer), x = b.getChannelData(0); let a = 0, z = x.length - 1; while (a < z && Math.abs(x[a]) < .006) a++; while (z > a && Math.abs(x[z]) < .006) z--; pcm.set(k, x.slice(Math.max(0, a - 120), z + 240)); } return pcm.get(k); }));
  const G = i => Math.round(24000 * (gap + (/[万亿点负]/.test(ps[i]) ? .07 : -.012))), out = new Float32Array(parts.reduce((n, x, i) => n + x.length + Math.max(0, G(i)), 2400)); let at = 480;
  parts.forEach((x, i) => { const f = 240; for (let k = 0; k < x.length; k++) out[at + k] += x[k] * Math.min(1, k / f, (x.length - k) / f); at += x.length + G(i); });
  const n = Math.min(out.length, at + 1200), v = new DataView(new ArrayBuffer(44 + n * 2)), t = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 24000, true); v.setUint32(28, 48000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, out[i])) * 32767, true);
  const u = URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' })); urls.set(zh + gap, u); return u;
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
// Several lines, joined by line breaks, are said one after the other; anything said in between ends it.
export async function speak(text, slow = false) {
  if (!text.includes('\n')) return one(text, slow);
  for (const t of text.split('\n')) { const p = one(t, slow), mine = turn; await p; if (mine !== turn) return; }
}
// A line of a story that several people say has one recording for each of them (你好！|林月, data/voice19.json).
// A character that is read in two ways carries its reading (长|zhǎng) and plays the clip of that reading, where it has one of its own.
export const read1 = (t, p) => p && [...t].length === 1 && !/\s/.test(p) ? `${t}|${p.toLowerCase()}` : t;
async function one(text, slow) {
  text = text.replace(/\s/g, ''); stop();
  const mine = turn, ended = new Promise(r => { settle = r; }); let rate = +state.opt.speed || 1;
  try {
    if (text[0] === '#') {
      const u = await joined(text, slow ? .16 : 0); if (mine !== turn) return; told(text.slice(1), 'clip'); player.src = u; player.playbackRate = player.defaultPlaybackRate = Math.max(.5, Math.min(2, rate * (slow ? .88 : 1)));
      player.onended = player.onerror = () => { if (mine === turn) settle?.(); }; await player.play(); return ended;
    }
    if (text.includes('|')) { await loadVoice(/\|([\u4e00-\u9fff]|$)/.test(text) ? 19 : 0); if (mine !== turn) return; if (!clips[text]) text = text.split('|')[0]; }
    if (!clips[text]) { await everyVoice(); if (mine !== turn) return; }      // a word of another chapter: in a review, a set of cards, the dictionary
    const real = slow && clips['~' + text];   // spoken slowly by the same voice, not stretched
    if (slow && !real && !clips[text]?.[3]) rate *= .75;
    const key = real ? '~' + text : text;       // a recording that did not arrive is asked for once more before anything else speaks
    const u = await clip(key).catch(() => { if (mine !== turn) return; packs.delete(clips[key][0]); return clip(key); });
    if (mine !== turn) return;
    if (u) {
      told(text, 'clip'); player.src = u; player.playbackRate = player.defaultPlaybackRate = Math.max(0.5, Math.min(2, rate));
      player.onended = player.onerror = () => { if (mine === turn) settle?.(); };
      await player.play(); return ended;
    }
  } catch (e) { if (mine !== turn || e?.name === 'NotAllowedError') return; }
  text = text.split('|')[0].replace('#', ''); told(text, voice || claudeVoice ? 'device' : 'none');
  if (voice) {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = rate * 0.95; u.onend = u.onerror = () => { if (mine === turn) settle?.(); };
    synth.speak(u); return ended;
  }
  if (claudeVoice) return claudeVoice.speak(text, { rate: Math.max(0.7, rate) }).catch(() => {});
}

// What is being said and by whom, for the tests: 'clip' a recording, 'device' the phone's own voice, 'none' nothing could say it
const told = (text, by) => dispatchEvent(new CustomEvent('yh:say', { detail: { text: text.split('|')[0], read: text.split('|')[1], by } }));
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
