// Typing mistakes in the dictionary's search: from what was typed to what was meant, on the phone, in a few thousandths of a second.
// The idea is a spelling checker's: of all the words the dictionary can find, take the one that is both a likely slip away and commonly used.
//   load(d)            d: data/dict/fix.json (tools/dict_fix.py)
//   sounds(list)       [flat pinyin] of the dictionary's words, commonest first: 'pengyou'
//   known(q)           whether every word typed is one the dictionary can find, or the start of one
//   fixes(q, n = 3)    -> [{ q, kind: 'en' | 'pinyin' }], likeliest first; [] when nothing is near
//   shapeCost(a, b)    how unlike two characters look: 0.5 (easily mixed up) to 1.3
// How often it is right was measured on real misspellings (docs/dictionary.md).
let E = null, Y = null, S = null;
const mask = s => { let m = 0; for (let i = 0; i < s.length; i++) m |= 1 << (s.charCodeAt(i) - 97); return m; };
const bits = x => { x -= x >> 1 & 0x55555555; x = (x & 0x33333333) + (x >> 2 & 0x33333333); return (x + (x >> 4) & 0x0f0f0f0f) * 0x01010101 >>> 24; };
const make = (w, z) => { const at = new Map(), m = new Int32Array(w.length); w.forEach((x, i) => { at.set(x, i); m[i] = mask(x); }); return { w, z, at, m, by: Int32Array.from(w.keys()).sort((a, b) => z[b] - z[a]) }; };   // by: commonest first
export function load(d) {
  const w = d.w.split(' '); E = make(w, Float32Array.from(d.z, c => 1 + (c.charCodeAt(0) - 97) * .26));
  S = { parts: new Map(d.s.split(' ').map(x => { const c = [...x]; return [c[0], c.slice(1)]; })), alike: d.a.split(' ') };
}
export function sounds(list) {
  const at = new Map(); list.forEach((p, i) => { if (p && !at.has(p)) at.set(p, i); });
  Y = make([...at.keys()], Float32Array.from(at.values(), i => 7.4 - 1.15 * Math.log10(i + 12))); Y.also = new Set([...at.keys()].filter(p => p.includes('v')).map(p => p.replace(/v/g, 'u')));   // many people type a plain u for ü
}
export const reset = () => { E = Y = S = null; };
export const loaded = () => !!E, heard = () => !!Y;

/* ---------- what one slip costs ---------- */
const KEYS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], xy = {}; KEYS.forEach((r, y) => [...r].forEach((c, x) => { xy[c] = [x + y * .5, y]; }));
const table = f => { const t = new Float32Array(676); for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) t[a * 26 + b] = a === b ? 0 : f(String.fromCharCode(97 + a), String.fromCharCode(97 + b)); return t; };
const beside = (a, b) => Math.hypot(xy[a][0] - xy[b][0], xy[a][1] - xy[b][1]) < 1.3, both = (s, a, b) => s.split(' ').some(p => p.includes(a) && p.includes(b));
export const COST = { near: .85, vowel: .62, alike: .7, sub: 1.15, twin: .42, mute: .6, gap: .85, extra: .95, swap: .62, first: .35, sound: .75, len: .06, rate: 2.3 };
let SUB, SUBP; const setup = () => {
  SUB = table((a, b) => 'aeiou'.includes(a) && 'aeiou'.includes(b) || both('iy', a, b) ? COST.vowel : both('ckq csz gj fv sx', a, b) ? COST.alike : beside(a, b) ? COST.near : COST.sub);
  SUBP = table((a, b) => both('ln fh lr ou zj cq sx bp dt gk ei uv jq yi', a, b) ? .7 : beside(a, b) ? .85 : 1.15);
}; setup(); export const retune = o => { Object.assign(COST, o); setup(); };
// how far two words are apart, giving up beyond max. pin: the slips of pinyin (zh for z, ng for n) in place of those of English
const p0 = new Float32Array(48), p1 = new Float32Array(48), p2 = new Float32Array(48);
export function apart(a, b, max, pin = false) {
  const n = a.length, m = b.length, T = pin ? SUBP : SUB; if (n > 40 || m > 40) return 99;
  let pp = p0, p = p1, c = p2; p[0] = 0;
  const drop = (s, i, o) => {   // a letter of s that the other word lacks
    const x = s[i], w = i ? s[i - 1] : ''; if (x === w || x === s[i + 1]) return COST.twin;
    if (pin) return x === 'h' && 'zcs'.includes(w) && w ? .45 : x === 'g' && w === 'n' ? .45 : o;
    return x === 'e' && i === s.length - 1 || x === 'h' && 'wrgct'.includes(w) || x === 'u' && w === 'g' || x === 'k' && w === 'c' || x === 'c' && s[i + 1] === 'k' ? COST.mute : 'aeiou'.includes(x) ? o - .15 : o; };
  for (let j = 1; j <= m; j++) p[j] = p[j - 1] + drop(b, j - 1, COST.gap) + (j === 1 ? COST.first : 0);
  for (let i = 1; i <= n; i++) {
    const x = a.charCodeAt(i - 1) - 97, dx = drop(a, i - 1, COST.extra); c[0] = p[0] + dx + (i === 1 ? COST.first : 0); let lo = c[0];
    for (let j = 1; j <= m; j++) {
      const y = b.charCodeAt(j - 1) - 97; let v = p[j - 1] + (x === y ? 0 : T[x * 26 + y] + (i === 1 && j === 1 ? COST.first : 0));
      const u = p[j] + dx, l = c[j - 1] + drop(b, j - 1, COST.gap); if (u < v) v = u; if (l < v) v = l;
      if (i > 1 && j > 1 && x !== y && x === b.charCodeAt(j - 2) - 97 && a.charCodeAt(i - 2) - 97 === y) { const t = pp[j - 2] + COST.swap; if (t < v) v = t; }
      c[j] = v; if (v < lo) lo = v;
    }
    if (lo > max) return 99; const t = pp; pp = p; p = c; c = t;
  }
  return p[m];
}
// how a word is said, roughly: fone and phone, nesesary and necessary come out the same
const spoken = new Map(); export const sound = w => { let s = spoken.get(w); if (s === undefined) { s = w.replace(/^(kn|gn|pn)/, 'n').replace(/^wr/, 'r').replace(/^ps/, 's').replace(/ph/g, 'f').replace(/([^aeiou]|^)gh/g, '$1g').replace(/gh/g, '').replace(/[ts]ion|cian|shun/g, 'XN').replace(/sch|sh/g, 'X').replace(/tch|ch/g, 'C').replace(/[tc](?=ia|iou)/g, 'X').replace(/ck|qu?/g, 'k').replace(/x/g, 'ks').replace(/sc(?=[eiy])/g, 's').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/z/g, 's').replace(/dge?/g, 'j').replace(/g(?=[eiy])/g, 'j').replace(/(.)\1+/g, '$1').replace(/e$/, '').replace(/[aeiouy]+/g, 'a'); spoken.set(w, s); } return s; };
const plainApart = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };

/* ---------- one word ---------- */
const most = n => n < 4 ? 1.2 : n < 6 ? 1.9 : n < 9 ? 2.7 : 3.4;
export function word(s, L = E, pin = false, n = 6) {
  if (!L || s.length < 2) return [];
  const max = most(s.length), m = mask(s), k = s.length < 4 ? 3 : s.length < 6 ? 4 : 5, dl = s.length < 4 ? 1 : s.length < 7 ? 2 : 3, out = [], se = pin ? '' : sound(s), rate = COST.rate - COST.len * Math.max(0, s.length - 5);
  let worst = -99;
  for (const i of L.by) {
    if (L.z[i] < worst - 2) break;
    if (bits(L.m[i] ^ m) > k) continue; const w = L.w[i]; if (w.length - s.length > dl || s.length - w.length > dl) continue;
    // no closer than this can it still beat what was found
    const lim = Math.min(max, (L.z[i] - worst) / rate + (pin ? 0 : COST.sound)); if (lim <= 0) continue;
    let d = apart(s, w, lim, pin); if (d > max) continue;
    if (!pin && d > .5) { const g = plainApart(se, sound(w)); d += (g === 0 ? -COST.sound : (g - 1) * .28) * Math.min(1, d); }
    const v = L.z[i] - rate * d; if (v <= worst && out.length >= n) continue;
    out.push({ w, v, d }); out.sort((a, b) => b.v - a.v); if (out.length > n) out.length = n; if (out.length === n) worst = out[n - 1].v;
  }
  // still being typed: a common word that begins almost like this
  if (s.length > 4) for (const i of L.by) {
    if (L.z[i] < Math.max(pin ? 2.5 : 3.4, worst + 1)) break; const w = L.w[i]; if (w.length < s.length + 2 || w[0] !== s[0] || bits(m & ~L.m[i]) > 2 || out.some(o => o.w === w)) continue;
    const lim = Math.min(1.9, (L.z[i] - 1 - worst) / rate), d = Math.min(apart(s, w.slice(0, s.length), lim, pin), apart(s, w.slice(0, s.length + 1), lim, pin)); if (d > lim) continue;
    const v = L.z[i] - rate * d - 1 - .12 * (w.length - s.length); if (v <= worst && out.length >= n) continue;
    out.push({ w, v, d }); out.sort((a, b) => b.v - a.v); if (out.length > n) out.length = n; if (out.length === n) worst = out[n - 1].v;
  }
  return out;
}
const has = (L, w) => !!L && (L.at.has(w) || !!L.also?.has(w));
const starts = (L, s) => { if (!L) return false; if (L.w !== E.w) return L.w.some(w => w.startsWith(s)) || [...L.also].some(w => w.startsWith(s)); let a = 0, b = L.w.length; while (a < b) { const m = a + b >> 1; if (L.w[m] < s) a = m + 1; else b = m; } return !!L.w[a]?.startsWith(s); };
const flat = s => s.toLowerCase().normalize('NFD').replace(/u\u0308/g, 'v').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
const LINK = new Set('a an the to of in on at for and or by with as is be it from i my me you your he she we they'.split(' '));
const wordsOf = q => q.toLowerCase().replace(/['’]s?\b/g, '').match(/[a-z]+/g) || [];
export const whole = q => { const ws = wordsOf(q); return ws.length > 0 && ws.every(w => LINK.has(w) || has(E, w)) || has(Y, flat(q)); };   // every word typed is a word by itself, not only the start of one
export const known = q => { const ws = wordsOf(q), p = flat(q); return ws.length > 0 && ws.every((w, i) => LINK.has(w) || has(E, w) || i === ws.length - 1 && starts(E, w)) || starts(Y, p); };
// two words written as one
function split(s) { let best = null; for (let i = 2; i < s.length - 1; i++) { const a = E.at.get(s.slice(0, i)), b = E.at.get(s.slice(i)); if (a === undefined || b === undefined || i < 3 && !LINK.has(s.slice(0, i)) || s.length - i < 3 && !LINK.has(s.slice(i)) || Math.min(E.z[a], E.z[b]) < 3.6) continue; const v = Math.min(E.z[a], E.z[b]) - 1.6; if (!best || v > best.v) best = { w: s.slice(0, i) + ' ' + s.slice(i), v, d: 1 }; } return best; }

// a whole sentence in pinyin: the words it is made of
const words = p => { if (!Y || p.length < 5) return null; const n = p.length, best = Array(n + 1).fill(1e9), back = []; best[0] = 0;
  for (let i = 0; i < n; i++) for (let k = 2; k < 13 && i + k <= n; k++) { const j = Y.at.get(p.slice(i, i + k)); if (j === undefined || k === 1) continue; const c = best[i] + 9 - Y.z[j]; if (c < best[i + k]) { best[i + k] = c; back[i + k] = i; } }
  if (best[n] > 1e8) return null; const out = []; for (let e = n; e; e = back[e]) out.unshift(p.slice(back[e], e)); return out.length > 1 && out.length < 9 ? out : null; };
const SYL = /^(?:(?:[zcs]h?|[bpmfdtnlgkhjqxryw])?(?:iang|iong|uang|ueng|ang|eng|ing|ong|ian|iao|uai|uan|ai|an|ao|ei|en|er|ia|ie|in|iu|ou|ua|ue|ui|un|uo|ve|a|e|i|o|u|v))+$/, syllables = p => SYL.test(p);
export const syllable = s => SYL.test(s.replace(/ü/g, 'v').replace(/[ ']/g, ''));

// Several words, each perhaps a word by itself (gree tea, want ot): the whole is compared with the meanings the dictionary really has.
//   list: [{ t: 'green tea', j: 'greentea', m: mask }], commonest first
export const heading = t => ({ t, j: t.replace(/[^a-z]/g, ''), m: mask(t.replace(/[^a-z]/g, '')) });
export function phrase(q, list) {
  const s = wordsOf(q.replace(/^\s*(to|a|an|the) (?=\S+ \S)/i, '')).join(''); if (s.length < 5 || s.length > 38) return []; const m = mask(s), max = s.length < 7 ? 1.3 : s.length < 11 ? 1.9 : 2.4, out = [], seen = new Set();
  for (let i = 0; i < list.length; i++) { const x = list[i]; if (Math.abs(x.j.length - s.length) > 2 || bits(x.m ^ m) > 3 || seen.has(x.t)) continue; const d = apart(s, x.j, max); if (d > max) continue; seen.add(x.t); out.push({ t: x.t, v: d + .22 * Math.log10(i + 10) }); }
  return out.sort((a, b) => a.v - b.v).slice(0, 3).map(x => x.t);
}

/* ---------- what was typed ---------- */
let kept = new Map(), kn = 0;
export function fixes(q, n = 3, how = false) {   // how: with v, how likely each is. Asked for several times while a letter is typed: worked out once
  const at = (Y?.w.length || 0) + (E?.w.length || 0); if (at !== kn || kept.size > 60) { kept = new Map(); kn = at; }
  let l = kept.get(q); if (!l) kept.set(q, l = work(q)); return l.slice(0, n).map(f => how ? f : { q: f.q, kind: f.kind });
}
function work(q, n = 12) {
  if (!E) return []; const ws = wordsOf(q), p = flat(q), out = []; if (!ws.length || p.length > 40) return [];
  if (ws.length < 7) {   // each word that is unknown is mended, the others stay
    let list = [{ q: [], v: 0, k: 0 }];
    for (const w of ws) {
      const ok = LINK.has(w) || has(E, w), rare = ok && !LINK.has(w) && E.z[E.at.get(w)] < 3.4, one = !ok ? word(w) : rare ? [{ w, v: E.z[E.at.get(w)] }, ...word(w).filter(o => o.w !== w)].sort((a, b) => b.v - a.v) : [{ w, v: 0 }]; if (!ok) { const s = split(w); if (s) { one.push(s); one.sort((a, b) => b.v - a.v); } if (!one.length) one.push(null); }
      list = list.flatMap(x => one.slice(0, ws.length > 1 ? 2 : 6).map(o => o ? { q: [...x.q, o.w], v: x.v + o.v, k: x.k + (!ok || rare) } : { q: x.q, v: x.v - 4, k: x.k + 1 })).filter(x => x.q.length).sort((a, b) => b.v - a.v).slice(0, 6);
    }
    for (const x of list) { const t = x.q.join(' '); if (t !== ws.join(' ') && (x.q.length === 1 ? t.length > 2 : x.q.some(w => !LINK.has(w)))) out.push({ q: t, kind: 'en', v: x.v / (x.k || 1) }); }
  }
  // letters that make up whole syllables are more likely pinyin, and so is a word no English one is near
  const lean = ws.length > 1 ? -.9 : syllables(p) ? .9 : -.35;
  if (Y && p.length > 1) for (const x of word(p, Y, true)) if (x.w !== p) out.push({ q: x.w, kind: 'pinyin', v: x.v + lean });
  if (has(Y, p) && /[1-5]|[\u0300-\u036f]/.test(q.normalize('NFD'))) out.unshift({ q: p, kind: 'pinyin', v: 9 });   // the letters are right, a tone is not
  if (!out.length || out.every(x => x.v < 0)) { const w = words(p); if (w) out.unshift({ q: w.join(' '), kind: 'words', v: 8 }); }
  const top = out.sort((a, b) => b.v - a.v)[0]?.v ?? 0, seen = new Set();
  const forms = q => [q, q + 's', q.replace(/s$/, '')];   // a word and its plural are one suggestion
  return out.filter(x => x.v > top - 4 && !forms(x.q).some(f => seen.has(f)) && seen.add(x.q)).slice(0, n).map(({ q, kind, v }) => ({ q: kind === 'pinyin' ? q.replace(/v/g, 'ü') : q, kind, v }));
}
export function shapeCost(a, b) { if (!S) return 1; if (S.alike.some(g => g.includes(a) && g.includes(b))) return .5; const x = S.parts.get(a) || [], y = S.parts.get(b) || [], n = x.filter(c => y.includes(c) || c === b).length + (y.includes(a) ? 1 : 0); return n ? .75 : 1.3; }
