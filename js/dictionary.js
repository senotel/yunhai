// Yunhai's dictionary: every word, looked up on the device. No interface here; pages are built on these functions.
// Data: data/dict/ (made by tools/dictionary.py). Sources and licences: docs/dictionary.md.
//
// LEVELS                     [{ n: 1, name: 'HSK 1' }, … { n: 6, name: 'HSK 6' }, { n: 7, name: 'HSK 7 to 9' }, { n: 8, name: 'Beyond HSK' }],
//                            each with `count` once ready() has resolved. Everywhere below `level` is the number n.
// ready()                    -> Promise. Loads the search index. Optional: call it when the page opens so the first search is instant.
// core()                     -> Promise. HSK 1 to 6 only: small, loaded with the course itself. core(true) goes on to the 16,384 commonest words.
// ahead()                    -> Promise. Everything else, brought over once in the background and kept by the service worker.
// quick(q, limit = 40)       -> Hit[] | null, at once: the best of those words for q. null until core() is there. search() has the full answer.
//                            quick(q, limit, kind) keeps to one part: 'pinyin' or 'en'. kinds(q) -> { pinyin, en }: 2 a word is exactly that, 1 words begin or
//                            go with it, 0 nothing; and guess: the likelier part. Characters are always looked up as characters.
// search(q, { level, limit = 30, kind })
//                            -> Promise<{ q, kind, hits: Hit[], more, near: Hit[] }>
//                            q: characters (simplified or traditional), pinyin (nihao, ni3hao3, nǐ hǎo, ni hao) or English.
//                            kind: 'zh' | 'pinyin' | 'en' | '' (empty query). A Latin query that is both (e.g. "can") answers with
//                            whichever fits better first and the other after it. more: how many further hits exist beyond limit.
//                            hits are best first: exact, then starts with, then contains; within each, HSK 1 upwards, then by use.
//                            near: nearest matches for a typing mistake, only filled when hits is empty; fixes: what was probably meant, as text.
// mender()                   -> Promise. What mend() needs. mend(q) -> { fixes: [{ q, kind }], hits } | null, at once: corrections and what the first one finds.
// which(q)                   -> { part: 'pinyin' | 'en' | '', sure, v } at once: what a query without characters is. English wins whenever it is an English word
//                            or most likely becomes one; only a word that sounds like Chinese and hardly exists in English is pinyin first. sure: no other
//                            language needs to be asked; v: how likely the English (0 to 8), to weigh against a word of another language (js/langs.js)
// whole(q)                   whether every word typed is complete (clen is only the start of clench: clean may have been meant)
// spelt(q)                   whether what is typed is (the start of) something the dictionary knows
//                            level: a number or an array of numbers, to keep only those levels.
//                            Calls may overlap while someone types: compare result.q with the field before drawing.
// entry(word, pinyin)        -> Promise<Entry | null>. pinyin is optional (with tone marks); without it, the commonest reading.
//                            word may be traditional.
// browse(level, from = 0, n = 50)
//                            -> Promise<{ total, hits: Hit[] }>. One level in pinyin order (Beyond HSK: commonest first).
//
// Hit    { id, w, t, p, level, g }      w simplified, t traditional ('' when the same), p pinyin with tone marks, g short meaning
// Entry  { id, w, t, p, level, also, pos, mw, alt, senses: Sense[], others: Hit[] }
//          also: higher HSK levels at which the word comes back with a further use; pos: Chinese part-of-speech marks from the
//          HSK list ('动、名') or ''; others: the same characters with another reading (行 xíng / háng)
// Sense  { g, kind, t, x: Line[] }      in order of how common they are; g the meaning
//          kind: '' | 'surname' | 'name' | 'variant' | 'measure' | 'old' | 'note'   (say it quietly beside the meaning)
//          t: traditional form when this meaning has its own (后: 後 / 后), else ''
//          x: 0 to 2 sentences. Many rare words have none: show nothing then.
// Line   { t: string[], p: string[], e, i, m, src }   the app's own sentence shape, so line() in core.js can draw it:
//          words, their pinyin ('' for punctuation), English, i = index of this word in t (-1 when it is split up),
//          m = which meaning other words have (as in the course), src: 'course' | 'tatoeba' | 'wiktionary' | 'own'
// segment(text)              -> Promise<[{ w, id, level }]>: a sentence cut into dictionary words; id -1 for punctuation and unknown text.
// hitsOf(ids)                the words with these numbers, in this order: Hit[] at once for the commonest, else a promise
// levelOf(word)              -> Promise<number | 0>: 1 to 8, 0 when it is not in the dictionary
// credits: string[]          the lines a "Sources" page should show (the licences ask for it)

import * as FIX from './dict-fix.js';
// VERSION is the fingerprint of data/dict (tools/dict_fast.py writes it): with it in the address a phone keeps a file until the data changes
const BASE = new URL('../data/dict/', import.meta.url), VERSION = '087e8ec9';
let read = async f => { const r = await fetch(new URL(`${f}?v=${VERSION}`, BASE)); if (!r.ok) throw new Error(`${f} ${r.status}`); return r.json(); };
export const useReader = fn => { read = fn; store.clear(); I = P = W = Q = null; X.clear(); XR.clear(); XK = null; FIX.reset(); };   // for tests: fn(file) -> parsed JSON
const store = new Map();
const get = f => { if (!store.has(f)) store.set(f, read(f).catch(e => { store.delete(f); throw e; })); return store.get(f); };

export const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ n, name: n < 7 ? `HSK ${n}` : n === 7 ? 'HSK 7 to 9' : 'Beyond HSK' }));
export const credits = [
  'Meanings: CC-CEDICT, by its contributors, published by MDBG (CC BY-SA 4.0), and English Wiktionary, by its contributors (CC BY-SA 4.0).',
  'Sentences: the Yunhai course, Tatoeba.org, by its contributors (CC BY 2.0 FR), and English Wiktionary (CC BY-SA 4.0).',
  'Word frequency: Langle word data (CC BY-SA 4.0), from FrequencyWords by Hermit Dave and the Leipzig Corpora Collection; wordfreq by Robyn Speer (CC BY-SA 4.0).',
  'English search: English Wiktionary translation tables (CC BY-SA 4.0), WordNet 3.1 by Princeton University, and lemmatization-lists by Michal Měchura (ODbL).',
  'Other languages: PanLex, by The Long Now Foundation (CC0), English Wiktionary translation tables (CC BY-SA 4.0) and Tatoeba.org (CC BY 2.0 FR).',
  'The dictionary data was selected, ordered and edited for Yunhai, and is shared under CC BY-SA 4.0.'];
const KIND = ['', 'surname', 'name', 'variant', 'measure', 'old', 'note'], SRC = ['course', 'tatoeba', 'wiktionary', 'own'];

// ---------- the index ----------
let I = null, P = null, W = null, Q = null;
const undelta = s => { if (!s) return []; let a = 0; return s.split(',').map(x => a += parseInt(x, 36)); };
const pairs = s => new Map(s.split(' ').map(x => x.split(':')));
export async function ready() {
  if (I) return;
  await core(true); mender().catch(() => {}); const d = await get('index.json');
  if (I) return;
  const at = new Int32Array(d.n + 1), text = '\n' + d.words + '\n';   // word i is text.slice(at[i], at[i + 1] - 1)
  for (let i = 0, k = 1; i < d.n; i++) { at[i] = k; k = text.indexOf('\n', k) + 1; at[i + 1] = k; }
  const simp = [...d.simp]; const t2s = new Map([...d.trad].map((c, i) => [c, simp[i]]));
  LEVELS.forEach((l, i) => { l.count = d.starts[i + 1] - d.starts[i]; });
  I = { ...d, text, at, t2s, us: pairs(d.us), irr: pairs(d.irr) };
  phon();
}
const word = i => I.text.slice(I.at[i], I.at[i + 1] - 1);
const lv = i => { let l = 1; while (l < 8 && i >= I.starts[l]) l++; return l; };
const idAt = pos => { let a = 0, b = I.n; while (a < b - 1) { const m = a + b >> 1; if (I.at[m] <= pos) a = m; else b = m; } return a; };
const simplify = s => [...s].map(c => I.t2s.get(c) || c).join('');
const idsOf = w => { const out = []; if (!w || w.includes('\n')) return out; for (let k = -1; (k = I.text.indexOf(`\n${w}\n`, k + 1)) >= 0;) out.push(idAt(k + 1)); return out; };
async function hit(i) {
  const [C, cut] = I.cut, near = i < C, g = near ? Q.d : await get(`h/${Math.floor((i - C) / cut)}.json`), k = near ? i : (i - C) % cut;
  return { id: i, w: word(i), t: g.t[k] || '', p: g.p[k], level: lv(i), g: g.g[k] };
}

// ---------- pinyin ----------
const TONES = new Map([...'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'].map((c, i) => [c, ['aeiouv'[i >> 2], i % 4 + 1]]));
[['ń', 2], ['ň', 3], ['ǹ', 4]].forEach(([c, t]) => TONES.set(c, ['n', t]));
function phon() {   // each word as numbers: which syllable (base) and which tone, one for each character
  if (P) return P;
  const syls = I.syls.split(' '), names = [], bi = new Map();
  const base = Uint16Array.from(syls, s => { const b = s.slice(0, -1); if (!bi.has(b)) { bi.set(b, names.length); names.push(b); } return bi.get(b); }), tone = Uint8Array.from(syls, s => +s.at(-1));
  const usual = new Uint16Array(65536), far = new Map(), cs = [...I.chars];
  cs.forEach((c, i) => { if (c.length === 1) usual[c.charCodeAt(0)] = I.usual[i] + 1; else far.set(c, I.usual[i] + 1); });
  const B = new Uint16Array(I.text.length), T = new Uint8Array(I.text.length), from = new Int32Array(I.n + 1), odd = new Map(), xs = I.xs.split(',');
  undelta(I.xi).forEach((id, k) => odd.set(id, xs[k]));
  let n = 0;
  for (let i = 0; i < I.n; i++) {
    from[i] = n; const x = odd.get(i);
    if (x !== undefined) for (const a of x.split(' ')) { const s = parseInt(a, 36); B[n] = base[s] + 1; T[n++] = tone[s]; }
    else for (let k = I.at[i], e = I.at[i + 1] - 1; k < e; k++) {
      let u = usual[I.text.charCodeAt(k)];
      if (!u && k + 1 < e) { u = far.get(I.text.slice(k, k + 2)) || 0; if (u) k++; }
      B[n] = u ? base[u - 1] + 1 : 0; T[n++] = u ? tone[u - 1] : 0;
    }
  }
  from[I.n] = n;
  // where each syllable stands, so that a search looks only at words that have it
  const head = new Int32Array(names.length + 3), own = new Int32Array(n); for (let i = 0; i < I.n; i++) own.fill(i, from[i], from[i + 1]);
  for (let k = 0; k < n; k++) head[B[k] + 2]++; for (let b = 1; b < head.length; b++) head[b] += head[b - 1];
  const at = new Int32Array(n); for (let k = 0; k < n; k++) at[head[B[k] + 1]++] = k;
  return P = { names, bi, B, T, from, own, places: b => at.subarray(head[b], head[b + 1]) };
}
const letters = q => {   // 'nǐ hao3' -> letters, a tone and a break for each place
  const l = [], tone = [], brk = new Set();
  for (let c of q.toLowerCase().normalize('NFC').replace(/u:/g, 'v').replace(/ü/g, 'v')) {
    const t = TONES.get(c);
    if (t) { l.push(t[0]); tone.push(t[1]); } else if (/[a-z]/.test(c)) { l.push(c); tone.push(0); }
    else if (/[1-5]/.test(c) && l.length) { tone[l.length - 1] ||= +c; brk.add(l.length); } else if (/[\s'’·-]/.test(c)) brk.add(l.length); else return null;
  }
  return l.length ? { l: l.join(''), tone, brk } : null;
};
function parses(q, partial = true) {   // every way to cut it into syllables; the last one may be unfinished
  const x = letters(q), out = []; if (!x || x.l.length > 40) return out;
  const { names, bi } = phon(), L = x.l.length;
  const go = (i, acc) => {
    if (out.length > 24) return;
    if (i === L) { out.push(acc); return; }
    for (let k = Math.min(6, L - i); k > 0; k--) {
      let ok = true; for (let b = i + 1; b < i + k; b++) if (x.brk.has(b)) ok = false;
      if (!ok) continue;
      const s = x.l.slice(i, i + k), ts = x.tone.slice(i, i + k).filter(Boolean); if (ts.length > 1) continue;
      const id = bi.get(s); if (id !== undefined && !(s === 'r' && !i) && !(k === 1 && 'mnr'.includes(s) && i + k < L && s !== 'r')) go(i + k, [...acc, { b: id + 1, t: ts[0] || 0 }]);
      if (partial && i + k === L && !ts.length) { const set = new Set(); names.forEach((n, j) => { if (n !== s && n.startsWith(s)) set.add(j + 1); }); if (set.size) go(L, [...acc, { set, t: 0 }]); }
    }
  };
  go(0, []);
  return out.sort((a, b) => a.length - b.length);
}
function byPinyin(q) {
  const ps = parses(q); let whole = ps.filter(p => !p.at(-1).set), found = new Map();
  const short = !ps.length && /^[a-z]{2,6}$/.test(q);
  if (short) {   // initials: nh -> 你好
    const { names } = phon(); ps.push([...q].map(c => ({ t: 0, set: new Set(names.map((n, j) => n[0] === c ? j + 1 : 0).filter(Boolean)) })));
  }
  const { B, T, from, own, places } = phon(), free = new Set([...'一不'].map(c => c.charCodeAt(0)));
  const fits = (s, k, i, c) => (s.set ? s.set.has(B[k]) : s.b === B[k]) && (!s.t || s.t === T[k] || T[k] === 5 || s.t === 5 || free.has(I.text.charCodeAt(I.at[i] + c)));
  for (const p of ps) {
    const n = p.length, part = !!p.at(-1).set, add = part ? 1 : 0;
    let last = -1;
    for (const b of p[0].set || [p[0].b]) for (const k of places(b)) {
      const i = own[k], a = from[i], m = from[i + 1] - a, o = k - a; if (i === last || o + n > m || (o && (n < 2 || part))) continue;
      let c = 0; while (c < n && fits(p[c], k + c, i, o + c)) c++;
      if (c < n) continue;
      last = i; let r = o ? 4 : m === n ? add : 2 + add;
      if (r < 2 && i > 60000) r = 3;   // a rare word that sounds like it comes after common ones that begin like it
      if (!(found.get(i) <= r)) found.set(i, r);
    }
  }
  return { short, list: rank(found), whole: whole.length ? whole[0].length : 0, exact: [...found].filter(([, r]) => r === 0).map(([i]) => i).sort((a, b) => a - b) };
}
const rank = m => [...m].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(x => x[0]);

// ---------- characters ----------
function byChars(q) {
  // As typed first, then as simplified: a few characters (么, 著, 宁) are simplified ones and also the traditional form of another
  const raw = q.replace(/\s+/g, ''), found = new Map(), low = I.text;
  for (const s of new Set([raw, simplify(raw)])) for (let k = -1; (k = low.indexOf(s, k + 1)) >= 0;) {
    const i = idAt(k), a = I.at[i], b = I.at[i + 1] - 1, r = k === a ? k + s.length === b ? 0 : 1 : 2;
    if (!(found.get(i) <= r)) found.set(i, r);
  }
  return rank(found);
}

// ---------- English ----------
const STOP = new Set('to a an the of in on at for and or by with as is be it its from used etc sth sb one s that this which who into out up'.split(' '));
function stem(w) {   // the same steps as stem() in tools/dictionary.py
  w = w.toLowerCase().replace(/’/g, "'").replace(/'s$|s'$/, '');
  if (I.irr.has(w)) return I.irr.get(w);
  if (w.length > 4 && /(ies|ied)$/.test(w)) return w.slice(0, -3) + 'y';
  if (w.length > 4 && /(ss|sh|ch|x|zz)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
  for (const e of ['ing', 'ed']) if (w.length > e.length + 2 && w.endsWith(e) && /[aeiouy]/.test(w.slice(0, -e.length))) {
    let b = w.slice(0, -e.length);
    if (b.length > 2 && b.at(-1) === b.at(-2) && !'lsz'.includes(b.at(-1))) b = b.slice(0, -1);
    return b.endsWith('ee') ? b : b.replace(/e+$/, '');
  }
  return w.length > 3 && w.endsWith('e') && !w.endsWith('ee') ? w.slice(0, -1) : w;
}
const uk = w => I.us.get(w) || (/^[a-z]{3,}iz(e|es|ed|er|ers|ing|ation|ations|ational)$/.test(w) && !/^(citiz|deniz|.*(size|sizes|prize|prizes|seize|seizes|seized)$)/.test(w) ? w.replace(/iz(?=(e|es|ed|er|ers|ing|ation|ations|ational)$)/, 'is') : w);
const shardOf = k => { const a = k.split(' ')[0].slice(0, 2).replace(/[^a-z]/g, ''); return a ? a.padEnd(2, '_') : '__'; };
const shardFile = async k => { const s = shardOf(k); return (await get('en/list.json')).includes(s) ? get(`en/${s}.json`) : {}; };
async function byEnglish(q) {
  let raw = (q.toLowerCase().match(/[a-z]+(?:['’][a-z]+)?/g) || []).map(uk);
  while (raw.length > 1 && /^(to|a|an|the|be|very)$/.test(raw[0])) raw = raw.slice(1);
  { const x = raw.filter(w => !/^(someone|somebody|something|sb|sth)('s)?$/.test(w)); if (x.length) raw = x; }   // the index leaves these out of a meaning too (tools/dictionary.py)
  if (!raw.length) return { list: [], exact: [] };
  const ks = raw.map(w => stem(stem(w))), found = new Map(), key = ks.join(' ');
  const put = (ids, r) => ids.forEach(i => { if (r < 1 && i > 60000) r = 1; if (!(found.get(i) <= r)) found.set(i, r); });
  const main = await shardFile(key), post = (s, k) => (Object.hasOwn(s, k) ? s[k] : '').split(';').map(undelta);
  post(main, key).forEach((ids, j) => put(ids, j === 0 ? 0 : j === 1 ? 1 : 3));
  const exact = post(main, key)[0].slice();
  if (raw.length > 1) {   // all of the words somewhere in the meaning
    const need = ks.filter(k => !STOP.has(k) && k.length > 1), sets = [];
    for (const k of need) sets.push(new Set(post(await shardFile(k), k).flat()));
    if (sets.length) put([...sets[0]].filter(i => sets.every(s => s.has(i))), sets.length > 1 ? 2 : 4);
  }
  const own = answers(q.toLowerCase().replace(/[a-z]+/g, w => (I.am ||= new Map([...I.us].map(([a, b]) => [b, a]))).get(w) || w)); if (own.own.length > 1) return { list: [...new Set([...own.own, ...rank(found), ...own.all])], exact: own.own.slice().sort((a, b) => a - b) };
  if (own.all.length) return { list: [...new Set([...own.own, ...(raw.length > 1 ? rank(found) : []), ...own.all, ...rank(found)])], exact: own.own.length ? own.own.slice() : exact };
  if (slip(q)) return { list: [], exact: [] };
  const start = raw.length === 1 && raw[0].length > 1 ? (ks[0].length < raw[0].length ? ks[0] : raw[0]) : raw.length > 1 ? key : '';
  if (start) for (const k in main) if (k !== key && k.startsWith(start)) put(post(main, k)[0], k.startsWith(start + ' ') ? 2 : 3);
  return { list: rank(found), exact };
}

// ---------- English words and their best answers (data/dict/w0.json, w1.json; tools/dict_en.py) ----------
const X = new Map(), XR = new Map(); let XK = null;   // word -> its line; rarer Chinese words these answers start with; the words in alphabetical order
const takeEn = d => {
  for (const l of d.w.split('\n')) { const i = l.indexOf('\t'); X.set(l.slice(0, i), l.slice(i + 1)); }
  if (d.r) for (const l of d.r.split('\n')) { const [a, w, t, p, g] = l.split('\t'), id = parseInt(a, 36); XR.set(id, { id, w, t, p, level: 8, g }); } XK = null;
};
const plainEn = q => q.toLowerCase().replace(/’/g, "'").replace(/[.!?,]+$/, '').replace(/[\s-]+/g, ' ').trim();
const lineOf = q => { const s = plainEn(q); if (!s) return null; for (const x of [s, s.replace(/^(to|a|an|the) (?=.)/, ''), s.replace(/'s$/, '')]) { const l = X.get(x); if (l) return l; } return null; };
// { z: how common (1.5 to 7.5), plain: a word people mean, not a name, near: its answers only come close, ids }
export function english(q) {
  const l = lineOf(q); if (!l) return null; const name = l[1] === '!', near = l[name ? 2 : 1] === '~';
  return { z: 1.5 + (l.charCodeAt(0) - 97) * .24, plain: !name, near, ids: l.slice(1 + name + near).split(' ').map(x => parseInt(x, 36)) };
}
// the English words that begin like this, commonest first
export function goesOn(q, n = 12) {
  const s = plainEn(q); if (s.length < 2 || !X.size) return []; XK ||= [...X.keys()].sort(); let a = 0, b = XK.length; while (a < b) { const m = a + b >> 1; if (XK[m] < s) a = m + 1; else b = m; }
  const out = []; for (; a < XK.length && XK[a].startsWith(s); a++) if (XK[a] !== s) { const l = X.get(XK[a]); out.push([l.charCodeAt(0) - 97 - (l[1] === '!' ? 4 : 0) - (XK[a].length - s.length) * .25, XK[a]]); }
  return out.sort((x, y) => y[0] - x[0]).slice(0, n).map(x => x[1]);
}
// the Chinese words for it: its own, then (still being typed) those of the likeliest English words that begin so
// a slip that also happens to begin a rarer word: "teh" begins Tehran, but it is "the"
const slip = q => { const s = plainEn(q); if (s.length < 3 || !FIX.loaded() || !/^[a-z' ]+$/.test(s) || X.has(s) || every(s) || FIX.syllable(s) && (Q.py.some(p => p.startsWith(flat(s))) || Q.pu.some(p => p.startsWith(flat(s))))) return false; const g = goesOn(s, 1)[0], z = g ? english(g).z - .1 * (g.length - s.length) : 0, f = FIX.fixes(s, 8, true).find(x => x.kind === 'en'); return !!f && f.v > z + 1.2; };
const answers = q => { const e = english(q), g = (slip(q) ? [] : goesOn(q, 14)).map(w => english(w).ids), out = e ? [...e.ids] : []; for (let k = 0; k < 2; k++) for (const ids of g) if (ids[k] !== undefined) out.push(ids[k]);   // a sentence nobody wrote down as a word: what each of its words is
  if (!out.length && every(plainEn(q))) for (const w of plainEn(q).match(/[a-z']+/g)) if (!SMALL.has(w)) { const x = english(w); if (x && (x.plain || x.z > 4)) out.push(x.ids[0]); }
  return { own: e ? e.ids : [], all: [...new Set(out)] }; };
const SMALL = new Set("a an the is are am was were be been to of in on at do does did it its that this and or for with by as so i'm it's".split(' '));

// ---------- typing mistakes (js/dict-fix.js) ----------
// what a mistake is mended with comes just after the commonest words, so it is there before anything is typed
export const mender = () => FIX.loaded() ? Promise.resolve() : get('fix.json').then(d => { if (!FIX.loaded()) FIX.load(d); if (Q && !FIX.heard()) FIX.sounds(Q.py); });
// At once: what was probably meant, and the words it finds. null while everything typed is known, or nothing is near.
// three suggestions, and never all of one kind while the other has a likely one: "sunv" may be sun, and may be sūnnǚ
const blend = (a, b, own) => { const top = a.slice(0, 4), x = b.filter(i => own.has(i) && !top.includes(i)).slice(0, 4); return [...top, ...x, ...a, ...b]; };   // "he", "like", "fan": pinyin and English at once. The likelier reading first, the other one's own words right behind it
const both = l => { const a = l.slice(0, 3), o = a.length === 3 && new Set(a.map(f => f.kind)).size === 1 && l.slice(3).find(f => f.kind !== a[0].kind); return o ? [...a, o] : a; };
// every meaning of the common words, by itself: what a mistyped phrase is held against
const said = () => { if (Q.said?.n === Q.en.length) return Q.said; const seen = new Set(), l = []; for (const g of Q.en) for (const x of g.split(/[;,]/)) { const t = x.trim().replace(/^(to|a|an|the) (?=.)/, ''); if (t.length > 4 && t.length < 40 && t.includes(' ') && /^[a-z' -]+$/.test(t) && !seen.has(t)) { seen.add(t); l.push(FIX.heading(t)); } } l.n = Q.en.length; return Q.said = l; };
export function mend(q, limit = 40, kind) {
  const s = String(q ?? '').normalize('NFC').trim(); if (!Q || !FIX.loaded() || /[\u3400-\u9fff]/.test(s) || !/[a-z]{2}/i.test(s.normalize('NFD').replace(MARK, ''))) return null;
  const list = (kind ? FIX.fixes(s, 8).filter(f => f.kind === kind || f.kind === 'words').slice(0, 3)  : both(FIX.fixes(s, 8))), of = f => f.kind === 'words' ? f.q.split(' ').map(w => quick(w, 1)?.[0]).filter(Boolean) : quick(f.q, limit, kind) || [];
  if (/[a-z] +[a-z]/i.test(s) && kind !== 'pinyin' && list[0]?.kind !== 'pinyin') { const ph = FIX.phrase(s, said()).map(q => ({ q, kind: 'en' })); list.unshift(...ph); for (let i = list.length - 1; i >= ph.length; i--) if (ph.some(f => f.q === list[i].q) || i > 3) list.splice(i, 1); }
  const good = list.map(f => ({ ...f, hits: of(f) })).filter(f => f.hits.length); if (!good.length) return list.length ? { fixes: list, hits: [] } : null;
  return { fixes: good.map(({ q, kind }) => ({ q, kind })), hits: good[0].hits };
}
export const whole = q => !FIX.loaded() || FIX.whole(String(q ?? ''));
export const spelt = q => !FIX.loaded() || !!english(String(q ?? '')) || !slip(String(q ?? '')) && FIX.known(String(q ?? ''));
// Characters: another word that sounds the same, looks almost the same, has them the other way round, or one too many or too few
async function nearest(q, limit, kind) {
  if (!/[\u3400-\u9fff]/.test(q)) {
    const m = mend(q, limit, kind); if (!m) return [];
    if (m.hits.length) return m.hits.map(h => h.id);
    if (kind !== 'pinyin') for (const f of m.fixes) { const r = await byEnglish(f.q); if (r.list.length) return r.list.slice(0, limit); } return [];
  }
  const s = simplify(q.replace(/[^\u3400-\u9fff]/g, '')), n = s.length, { bi, B, from } = phon(), cs = [...I.chars], syl = I.syls.split(' '), sound = c => { const k = cs.indexOf(c); return k < 0 ? 0 : bi.get(syl[I.usual[k]].slice(0, -1)) + 1; };
  const key = [...s].map(sound), m = new Map(), end = Math.min(I.n, 45000), put = (i, d) => { const v = d + .45 * Math.log10(i + 30); if (!(m.get(i) <= v)) m.set(i, v); };
  const like = [...s].map(c => { const seen = new Map(); return x => { let v = seen.get(x); if (v === undefined) seen.set(x, v = FIX.shapeCost(x, c)); return v; }; }), codes = [...s].map(c => c.charCodeAt(0)), total = codes.reduce((a, b) => a + b, 0), text = I.text;
  if (n > 1 && n < 7) for (let i = 0; i < end; i++) {
    const a = I.at[i], len = I.at[i + 1] - 1 - a; if (len < 2 || len < n - 1 || len > n + 1) continue;
    if (len === n) {
      let d = 0, off = 0, last = -1;
      let sum = 0; for (let k = 0; k < n; k++) sum += text.charCodeAt(a + k); const turned = n < 5 && sum === total;
      for (let k = 0; k < n && (d < 1.4 || turned); k++) { if (text.charCodeAt(a + k) === codes[k]) continue; const c = text[a + k]; off++; last = k; const same = key[k] && B[from[i] + k] === key[k], look = like[k](c); d += Math.min(same ? .4 : 1.3, look) - (same && look < 1 ? .15 : 0); }
      if (off < n && (off === 1 || d < 1.2) || off === n && d < .45 * n) put(i, d);
      else if (turned && last > 0 && I.text.slice(a, a + n).split('').sort().join() === s.split('').sort().join()) put(i, .7);
    } else if (n > 2 || len > n) { const [x, y] = len > n ? [I.text.slice(a, a + len), s] : [s, I.text.slice(a, a + len)]; let k = 0; while (k < y.length && x[k] === y[k]) k++; if (x.slice(k + 1) === y.slice(k)) put(i, len > n ? 1.5 : 1.1); }
  }
  if (n === 1) { const ids = []; for (let i = 0; i < end && ids.length < limit; i++) if (I.at[i + 1] - 1 - I.at[i] === 1 && B[from[i]] === key[0] && key[0]) ids.push(i); return ids; }
  const list = rank(m), cut = n > 3 ? await segment(s) : [], parts = cut.filter(x => x.id >= 0 && (x.w.length > 1 || n > 4 && cut.length > 2)).map(x => x.id);   // a phrase: the words in it
  return [...new Set(parts.length > 1 || n > 4 && parts.length ? [...parts, ...list] : [...list, ...parts])].slice(0, limit);
}

// ---------- the commonest words, at once ----------
const MARK = /[\u0300-\u036f]/g, flat = s => s.toLowerCase().normalize('NFD').replace(/u\u0308/g, 'v').replace(MARK, '').replace(/[^a-z]/g, '');
const add = (d, n = Q.w.length) => { Q.w.push(...d.w.split('\n')); Q.d.p.push(...d.p); Q.d.g.push(...d.g); for (const k in d.t) Q.d.t[+k + n] = d.t[k]; Q.py.push(...d.p.map(flat)); Q.pu = Q.py.map(p => p.includes('v') ? p.replace(/v/g, 'u') : p); had = ['', null]; Q.said = null; Q.en.push(...d.g.map(g => ' ' + g.toLowerCase().replace(/\([^)]*\)/g, ''))); };
export async function core(more = false) {
  if (!X.size) get('w0.json').catch(() => {});   // both at once
  if (!Q) { const d = await get('c0.json'); if (!Q) { LEVELS.forEach((l, i) => { l.count = d.starts[i + 1] - d.starts[i]; }); Q = { d: { starts: d.starts, p: [], g: [], t: {} }, w: [], py: [], en: [], all: false }; add(d); } }
  if (!X.size) { const d = await get('w0.json').catch(() => null); if (d && !X.size) { takeEn(d); had = ['', null]; } }
  if (more) await mender().catch(() => {});
  if (more && !Q.all) { const d = await get('c1.json'); if (!Q.all) { Q.all = true; add(d); if (FIX.loaded()) FIX.sounds(Q.py); } const e = await get('w1.json').catch(() => null); if (e && !Q.more) { Q.more = true; takeEn(e); had = ['', null]; } }
}
// What a search needs, put away by the page itself: on the very first visit these files are read before the service worker is there to keep
// them, and without a connection the next search would have no English and no pinyin.
const FIRST = ['c0.json', 'w0.json', 'c1.json', 'w1.json', 'fix.json', 'order.json', 'index.json', 'en/list.json'];
export async function keep() {
  if (!globalThis.caches) return; const c = await caches.open('yunhai-dict');
  for (const f of FIRST) { const u = new URL(`${f}?v=${VERSION}`, BASE).href; if (!await c.match(u)) await c.add(u).catch(() => {}); }
}
export async function ahead(kept = 'yunhai.dict') {
  const n = globalThis.navigator?.connection; if (n?.saveData || !navigator.serviceWorker?.controller || localStorage.getItem(kept) === VERSION) return;
  await ready(); const [C, cut] = I.cut, fs = [...Array(Math.ceil((I.n - C) / cut)).keys()].map(k => `h/${k}.json`).concat((await get('en/list.json')).map(s => `en/${s}.json`));
  for (const f of fs) { while (document.hidden) await new Promise(r => setTimeout(r, 4000)); const r = await fetch(new URL(`${f}?v=${VERSION}`, BASE), { priority: 'low' }); if (!r.ok) return; await r.arrayBuffer(); }
  localStorage.setItem(kept, VERSION);
}
export function kinds(q) {
  const s = String(q ?? '').normalize('NFC').trim().toLowerCase(); if (/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]|[a-z][1-5]/.test(s)) return { pinyin: 1, en: 0, guess: 'pinyin' }; if (!Q || !s) return null;
  const [P, E] = latin(s), of = L => L[0].length ? 2 : L.some(x => x.length) ? 1 : 0, w = which(s);
  return { pinyin: of(P), en: Math.max(of(E), english(s) ? 2 : 0), guess: w.part };
}
const every = s => { const ws = s.match(/[a-z]+(?:'[a-z]+)?/g) || []; return ws.length > 1 && !/[^a-z' .,!?-]/.test(s) && ws.every(w => X.has(w) || LITTLE.has(w)); }, LITTLE = new Set("a i s t m d re ll ve im ive id x i'm it's i've i'll i'd he's she's don't what's that's".split(' '));
export function which(q) {
  const s = plainEn(String(q ?? '').normalize('NFC')); if (!Q || !s) return { part: '', sure: false, v: 0 };
  if (/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]|[a-z][1-5]/.test(s)) { const [P] = latin(s); return { part: P.some(x => x.length) || /[1-5]/.test(s) ? 'pinyin' : '', sure: P[0].length > 0, v: 0 }; }
  if (/[^a-zü' .,!?-]/.test(s)) return { part: '', sure: false, v: 0 };
  const [P] = latin(s), e = english(s), py = P[0][0], n = s.length, one = n < 7 && FIX.syllable(s);
  if (e && py !== undefined) {   // both: he, long, women, hen
    const en = e.plain && (n < 3 ? e.z > 5.5 : e.z > 4.3 || !one && n > 3 && (e.z > 3.6 || py > 1990) || py >= I_HSK) || !e.plain && !one && py >= I_HSK;
    return { part: en ? 'en' : 'pinyin', sure: true, v: e.z };
  }
  if (e) return { part: 'en', sure: e.plain ? e.z > 3 : e.z > 4.2, v: e.z + (e.plain ? 1 : 0) };
  if (every(s)) return { part: 'en', sure: true, v: 7 };
  if (py !== undefined) return { part: 'pinyin', sure: true, v: 0 };
  // neither yet: the start of an English word, of a word in pinyin, or a slip
  const g = goesOn(s, 1)[0], z = g ? english(g).z - .1 * (g.length - n) : 0, f = FIX.loaded() ? FIX.fixes(s, 4, true) : [], fe = f.find(x => x.kind === 'en'), begins = P[1].length ? 6.6 - 1.15 * Math.log10(P[1][0] + 12) : FIX.syllable(s) ? 1.5 : 0;
  const en = Math.max(z > 0 ? z - .7 : 0, fe ? fe.v : 0), pin = Math.max(begins, f[0]?.kind === 'pinyin' ? f[0].v : 0);
  const wrong = !P[1].length && slip(s);
  return { part: !en && !pin ? '' : pin > en ? 'pinyin' : 'en', slip: wrong, sure: n < 3 || !!g && n < 4 && !wrong, v: Math.max(en, begins && n > 2 ? begins + .6 : 0) };
}
const I_HSK = 5375;
let had = ['', null];
function latin(s) {   // the common words it may be: as pinyin, as English; each exact first
  if (had[0] === s && had[2] === Q.w.length) return had[1]; const { d, py, pu, en } = Q, n = Q.w.length;
  const p = flat(s), tone = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(s) && s.replace(/[\s'’-]/g, ''), e = tone ? '' : s.replace(/^(to|a|an|the) (?=.)/, ''), P = [[], [], [], [], []], E = [[], [], [], [], []];
  for (let i = 0; i < n; i++) {
    if (p && (py[i].startsWith(p) || pu[i].startsWith(p)) && (!tone || d.p[i].toLowerCase().replace(/[\s'’-]/g, '').startsWith(tone))) P[py[i] === p || pu[i] === p ? 0 : 1].push(i);
    if (e.length > 1) { const g = en[i], k = g.indexOf(' ' + e); if (k >= 0) { const parts = g.split(/[;,]/), full = parts.findIndex(x => x.trim().replace(/^(to|a|an|the) /, '') === e); E[full === 0 ? 0 : full > 0 ? 1 : /[a-z]/.test(g[k + e.length + 1] || '') ? 3 : 2].push(i); } }
  }
  // English: the answers of the list, then meanings that hold the whole word; a word that only looks like it (mall in mallet) is no answer
  if (e.length > 1 && X.size) { const o = answers(s), now = i => i < n || XR.has(i); if (o.own.length || E[0].length || slip(s)) E[3] = []; E[1] = [...new Set([...E[0], ...E[1], ...E[2]])]; E[0] = o.own.filter(now); E[2] = o.all.filter(now); }
  had = [s, [P, E], n]; return had[1];
}
export function quick(q, limit = 40, kind) {
  if (!Q) return null; const s = String(q ?? '').normalize('NFC').trim().toLowerCase(), { d, w } = Q, n = w.length, by = [[], [], [], [], []]; if (!s) return [];
  if (/[\u3400-\u9fff]/.test(s)) { const z = s.replace(/\s+/g, ''); for (let i = 0; i < n; i++) { const x = w[i], t = d.t[i] || '', k = x.indexOf(z), j = k < 0 && t ? t.indexOf(z) : k; if (j >= 0) by[x === z || t === z ? 0 : j ? 2 : 1].push(i); } }
  else {
    if (/\d/.test(s)) return null;
    const [P, E] = latin(s);
    if (kind) by.splice(0, 5, (kind === 'en' ? E : P).flat()); else {
    const first = which(s).part === 'pinyin' || !E.some(x => x.length) ? P : E, then = first === P ? E : P;
    by.splice(0, 5, blend(first.flat(), then.flat(), new Set([...then[0], ...then[1]]))); }
  }
  return [...new Set(by.flat())].slice(0, limit).map(i => XR.get(i) || ({ id: i, w: w[i], t: d.t[i] || '', p: d.p[i], level: 1 + d.starts.findIndex((x, l) => i < d.starts[l + 1]), g: d.g[i] }));
}

// ---------- the functions pages use ----------
export async function search(q, { level, limit = 30, kind: part } = {}) {
  await ready();
  const s = String(q ?? '').normalize('NFC').trim(), want = level == null || level === '' ? null : new Set([level].flat().map(Number));
  if (!s) return { q, kind: '', hits: [], more: 0, near: [] };
  let kind, ids;
  if (/[\u3400-\u9fff〇\u{20000}-\u{3ffff}]/u.test(s)) { kind = 'zh'; ids = byChars(s); }
  else {
    const latin = s.toLowerCase(), py = letters(latin) ? byPinyin(latin) : { list: [], exact: [], whole: 0 };
    const spelt = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü1-5]/.test(latin), en = part === 'pinyin' || part !== 'en' && spelt && py.list.length ? { list: [], exact: [] } : await byEnglish(latin);
    const a = py.exact[0] ?? 1e9, b = en.exact[0] ?? 1e9, first = !en.list.length ? 'pinyin' : !py.list.length ? 'en' : which(s).part || (a < b ? 'pinyin' : 'en');
    const word_ = /[0-9]|^[a-z]{1,4}$/.test(latin) ? byLatin(s) : [];
    if (part) { kind = part; ids = part === 'en' ? en.list : py.list; }
    else { kind = first; ids = [...new Set([...word_, ...(first === 'en' ? blend(en.list, py.list, new Set(py.exact)) : blend(py.list, en.list, new Set(en.exact)))])]; }
  }
  if (want) ids = ids.filter(i => want.has(lv(i)));
  const hits = await Promise.all(ids.slice(0, limit).map(hit));
  const near = ids.length ? [] : await Promise.all((await nearest(s, 60, part)).filter(i => !want || want.has(lv(i))).slice(0, 8).map(hit));
  return { q, kind, hits, more: Math.max(0, ids.length - limit), near, fixes: ids.length ? [] : FIX.fixes(s, 8).filter(f => !part || f.kind === part || f.kind === 'words').slice(0, 3) };
}
function byLatin(q) { const out = [], s = q.toUpperCase(); for (let k = -1; (k = I.text.indexOf('\n' + s, k + 1)) >= 0 && out.length < 8;) out.push(idAt(k + 1)); return out; }

const spelling = p => { const x = letters(String(p || '').replace(/[()/].*/, '')); return x ? [x.l, x.tone.filter(Boolean).join('')] : ['', '']; };
export async function entry(w, pinyin) {
  await ready();
  const s = String(w ?? '').trim(); let ids = idsOf(s); if (!ids.length) ids = idsOf(simplify(s));
  if (!ids.length) return null;
  const all = await Promise.all(ids.map(hit)), [l, t] = spelling(pinyin);
  const pick = l && (all.find(h => { const [a, b] = spelling(h.p); return a === l && b === t; }) || all.find(h => spelling(h.p)[0] === l)) || all.find(h => s !== h.w && h.t === s) || all[0];
  const i = pick.id, [E, cut, F] = I.hsk, near = i < cut;
  const row = (await get(near ? `e${Math.floor(i / E)}.json` : `f${Math.floor((i - cut) / F)}.json`))[near ? i % E : (i - cut) % F];
  const [ss, also = '', pos = '', mw = [], alt = ''] = row;
  return { ...pick, also: also ? also.split(',').map(Number) : [], pos, alt, mw: mw.map(([w, p]) => ({ w, p })), others: all.filter(h => h !== pick),
    senses: ss.map(([g, k = 0, t = '', x = []]) => ({ g, kind: KIND[k], t, x: x.map(([t, p, e, src, m]) => { const ts = t.split(' '); return { t: ts, p: p.split(' ').map(a => a.replace(/_/g, ' ')), e, i: ts.indexOf(pick.w), src: SRC[src], ...(m && { m }) }; }) })) };
}
// the words with these numbers: at once when they are among the commonest, else a promise
export const hitsOf = ids => Q && ids.every(i => i < Q.w.length) ? ids.map(i => ({ id: i, w: Q.w[i], t: Q.d.t[i] || '', p: Q.d.p[i], level: 1 + Q.d.starts.findIndex((x, l) => i < Q.d.starts[l + 1]), g: Q.d.g[i] })) : ready().then(() => Promise.all(ids.map(hit)));
export async function browse(level, from = 0, n = 50) {
  await ready();
  const l = Number(level), a = I.starts[l - 1], total = I.starts[l] - a; if (!(l >= 1 && l <= 8)) return { total: 0, hits: [] };
  const order = l < 8 ? (await get('order.json'))[l - 1].split(',') : null, ids = [];
  for (let k = Math.max(0, from); k < Math.min(total, from + n); k++) ids.push(a + (order ? parseInt(order[k], 36) : k));
  return { total, hits: await Promise.all(ids.map(hit)) };
}
const table = () => { if (!W) { W = new Map(); I.words.split('\n').forEach((w, i) => { if (!W.has(w)) W.set(w, i); }); } return W; };
export async function levelOf(w) { await ready(); const i = table().get(w) ?? table().get(simplify(w)); return i === undefined ? 0 : lv(i); }
export async function segment(text) {
  await ready();
  const m = table(), cs = [...text], plain = cs.map(c => I.t2s.get(c) || c), n = cs.length, best = Array(n + 1).fill(Infinity), back = Array(n + 1).fill(null); best[0] = 0;
  for (let i = 0; i < n; i++) for (let k = 1; k <= 12 && i + k <= n; k++) {   // the likeliest cut: common words cost little, each word costs something
    const w = plain.slice(i, i + k).join(''), id = m.get(w) ?? m.get(cs.slice(i, i + k).join('')); if (id === undefined && k > 1) continue;
    const c = best[i] + (id === undefined ? 16 : Math.log(id + 60) + 2); if (c < best[i + k]) { best[i + k] = c; back[i + k] = [i, id ?? -1]; }
  }
  const out = []; for (let e = n; e > 0;) { const [i, id] = back[e]; out.unshift({ w: cs.slice(i, e).join(''), id, level: id < 0 ? 0 : lv(id) }); e = i; }
  return out.reduce((r, x) => { const p = r.at(-1); if (x.id < 0 && p?.id < 0 && /^[a-z0-9]$/i.test(x.w) && /[a-z0-9]$/i.test(p.w)) p.w += x.w; else r.push(x); return r; }, []);
}
// after ready(): is this a word, and its simplified form
export const numberOf = w => I ? table().get(w) ?? -1 : -1;
export const isWord = w => table().has(w);
export const plain = w => simplify(w);
