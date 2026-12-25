// Yunhai's dictionary: every word, looked up on the device. No interface here; pages are built on these functions.
// Data: data/dict/ (made by tools/dictionary.py). Sources and licences: docs/dictionary.md.
//
// LEVELS                     [{ n: 1, name: 'HSK 1' }, … { n: 6, name: 'HSK 6' }, { n: 7, name: 'HSK 7 to 9' }, { n: 8, name: 'Beyond HSK' }],
//                            each with `count` once ready() has resolved. Everywhere below `level` is the number n.
// ready()                    -> Promise. Loads the search index. Optional: call it when the page opens so the first search is instant.
// core()                     -> Promise. HSK 1 to 6 only: small, loaded with the course itself. core(true) goes on to the 12,288 commonest words.
// ahead()                    -> Promise. Everything else, brought over once in the background and kept by the service worker.
// quick(q, limit = 40)       -> Hit[] | null, at once: the best of those words for q. null until core() is there. search() has the full answer.
// search(q, { level, limit = 30 })
//                            -> Promise<{ q, kind, hits: Hit[], more, near: Hit[] }>
//                            q: characters (simplified or traditional), pinyin (nihao, ni3hao3, nǐ hǎo, ni hao) or English.
//                            kind: 'zh' | 'pinyin' | 'en' | '' (empty query). A Latin query that is both (e.g. "can") answers with
//                            whichever fits better first and the other after it. more: how many further hits exist beyond limit.
//                            hits are best first: exact, then starts with, then contains; within each, HSK 1 upwards, then by use.
//                            near: nearest matches for a typing mistake, only filled when hits is empty (show as "Did you mean").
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
// levelOf(word)              -> Promise<number | 0>: 1 to 8, 0 when it is not in the dictionary
// credits: string[]          the lines a "Sources" page should show (the licences ask for it)

// VERSION is the fingerprint of data/dict (tools/dict_fast.py writes it): with it in the address a phone keeps a file until the data changes
const BASE = new URL('../data/dict/', import.meta.url), VERSION = '31d0cdc7';
let read = async f => { const r = await fetch(new URL(`${f}?v=${VERSION}`, BASE)); if (!r.ok) throw new Error(`${f} ${r.status}`); return r.json(); };
export const useReader = fn => { read = fn; store.clear(); I = P = W = Q = null; };   // for tests: fn(file) -> parsed JSON
const store = new Map();
const get = f => { if (!store.has(f)) store.set(f, read(f).catch(e => { store.delete(f); throw e; })); return store.get(f); };

export const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ n, name: n < 7 ? `HSK ${n}` : n === 7 ? 'HSK 7 to 9' : 'Beyond HSK' }));
export const credits = [
  'Meanings: CC-CEDICT, by its contributors, published by MDBG (CC BY-SA 4.0), and English Wiktionary, by its contributors (CC BY-SA 4.0).',
  'Sentences: the Yunhai course, Tatoeba.org, by its contributors (CC BY 2.0 FR), and English Wiktionary (CC BY-SA 4.0).',
  'Word frequency: Langle word data (CC BY-SA 4.0), from FrequencyWords by Hermit Dave and the Leipzig Corpora Collection.',
  'The dictionary data was selected, ordered and edited for Yunhai, and is shared under CC BY-SA 4.0.'];
const KIND = ['', 'surname', 'name', 'variant', 'measure', 'old', 'note'], SRC = ['course', 'tatoeba', 'wiktionary', 'own'];

// ---------- the index ----------
let I = null, P = null, W = null, Q = null;
const undelta = s => { if (!s) return []; let a = 0; return s.split(',').map(x => a += parseInt(x, 36)); };
const pairs = s => new Map(s.split(' ').map(x => x.split(':')));
export async function ready() {
  if (I) return;
  await core(true); const d = await get('index.json');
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
  const s = simplify(q.replace(/\s+/g, '')).replace(/[a-z]+/g, x => x), found = new Map(), low = I.text;
  for (let k = -1; (k = low.indexOf(s, k + 1)) >= 0;) {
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
  const start = raw.length === 1 && raw[0].length > 1 ? (ks[0].length < raw[0].length ? ks[0] : raw[0]) : raw.length > 1 ? key : '';
  if (start) for (const k in main) if (k !== key && k.startsWith(start)) put(post(main, k)[0], k.startsWith(start + ' ') ? 2 : 3);
  return { list: rank(found), exact };
}

// ---------- typing mistakes ----------
const edits = s => {   // every string one slip away
  const out = new Set(), abc = 'abcdefghijklmnopqrstuvwxyz';
  for (let i = 0; i <= s.length; i++) {
    if (i < s.length) out.add(s.slice(0, i) + s.slice(i + 1));
    if (i < s.length - 1) out.add(s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2));
    for (const c of abc) { out.add(s.slice(0, i) + c + s.slice(i)); if (i < s.length) out.add(s.slice(0, i) + c + s.slice(i + 1)); }
  }
  out.delete(s); return out;
};
const far = (a, b, max) => {   // how many slips apart, giving up beyond max
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = [...Array(b.length + 1).keys()], pp;
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1); lo = Math.min(lo, c[j]); }
    if (lo > max) return max + 1; pp = p; p = c;
  }
  return p[b.length];
};
const FUZZY = [[/zh/g, 'z'], [/ch/g, 'c'], [/sh/g, 's'], [/z(?!h)/g, 'zh'], [/c(?!h)/g, 'ch'], [/s(?!h)/g, 'sh'], [/ng/g, 'n'], [/n(?![aeiouvg])/g, 'ng'], [/l/g, 'n'], [/n(?=[aeiouv])/g, 'l'], [/f/g, 'h'], [/h/g, 'f'], [/r/g, 'l']];
function sameSound(keys, limit) {   // words whose toneless syllables are one of these
  const { B, from } = phon(), found = new Map();
  for (let i = 0; i < I.n && i < 90000; i++) { let k = ''; for (let a = from[i]; a < from[i + 1]; a++) k += (k && ' ') + B[a]; if (keys.has(k)) found.set(i, keys.get(k)); }
  return rank(found).slice(0, limit);
}
async function nearest(q, limit) {
  if (/[\u3400-\u9fff]/.test(q)) {
    const s = simplify(q.replace(/[^\u3400-\u9fff]/g, '')), n = s.length;
    if (n > 4) return [...new Set((await segment(s)).filter(x => x.id >= 0 && (x.w.length > 1 || n < 7)).map(x => x.id))].slice(0, limit);
    const { bi, names } = phon(), cs = [...I.chars], syl = I.syls.split(' '), sound = c => { const k = cs.indexOf(c); return k < 0 ? 0 : bi.get(syl[I.usual[k]].slice(0, -1)) + 1; };
    const key = [...s].map(sound), same = key.includes(0) ? [] : sameSound(new Map([[key.join(' '), 0]]), limit), m = new Map();
    same.forEach(i => m.set(i, 0));
    if (n > 1) for (let i = 0; i < I.n && i < 90000; i++) if (I.at[i + 1] - 1 - I.at[i] === n) { let d = 0; for (let k = 0; k < n && d < 2; k++) if (I.text[I.at[i] + k] !== s[k]) d++; if (d < 2 && n > 1) { if (!m.has(i)) m.set(i, 1); } }
    return rank(m).slice(0, limit);
  }
  const s = q.toLowerCase().replace(/[^a-zü']/g, '').replace(/ü/g, 'v'); if (s.length < 3) return [];
  const keys = new Map(), put = (t, r) => parses(t, false).forEach(p => { const k = p.map(x => x.b).join(' '); if (!(keys.get(k) <= r)) keys.set(k, r); });
  if (s.length < 25) { for (const [a, b] of FUZZY) { const t = s.replace(a, b); if (t !== s) put(t, 0); } for (const t of edits(s)) put(t, 1); }
  const py = new Map(sameSound(keys, limit).map((i, k) => [i, k]));
  const all = await get('en/list.json'), sh = new Set([s.slice(0, 2), s[1] + s[0], s[0] + s[2]].filter(x => all.includes(x))), en = new Map(), max = s.length > 6 ? 2 : 1, st = stem(stem(uk(s)));
  for (const f of sh) { const d = await get(`en/${f}.json`); for (const k in d) if (!k.includes(' ')) { const e = Math.min(far(st, k, max), far(s, k, max)); if (e <= max) undelta(d[k].split(';')[0]).slice(0, 4).forEach((i, j) => { if (i < 60000 && !(en.get(i) <= e * 4 + j)) en.set(i, e * 4 + j); }); } }
  const a = [...py.keys()], b = rank(en), out = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if (i < b.length) out.push(b[i]); if (i < a.length) out.push(a[i]); }
  return [...new Set(out)].slice(0, limit);
}

// ---------- the commonest words, at once ----------
const MARK = /[\u0300-\u036f]/g, flat = s => s.toLowerCase().replace(/ü/g, 'v').normalize('NFD').replace(MARK, '').replace(/[^a-z]/g, '');
const add = (d, n = Q.w.length) => { Q.w.push(...d.w.split('\n')); Q.d.p.push(...d.p); Q.d.g.push(...d.g); for (const k in d.t) Q.d.t[+k + n] = d.t[k]; Q.py.push(...d.p.map(flat)); Q.en.push(...d.g.map(g => ' ' + g.toLowerCase().replace(/\([^)]*\)/g, ''))); };
export async function core(more = false) {
  if (!Q) { const d = await get('c0.json'); if (!Q) { LEVELS.forEach((l, i) => { l.count = d.starts[i + 1] - d.starts[i]; }); Q = { d: { starts: d.starts, p: [], g: [], t: {} }, w: [], py: [], en: [], all: false }; add(d); } }
  if (more && !Q.all) { const d = await get('c1.json'); if (!Q.all) { Q.all = true; add(d); } }
}
export async function ahead(kept = 'yunhai.dict') {
  const n = globalThis.navigator?.connection; if (n?.saveData || (n && n.effectiveType !== '4g') || !navigator.serviceWorker?.controller || localStorage.getItem(kept) === VERSION) return;
  await ready(); const [C, cut] = I.cut, fs = [...Array(Math.ceil((I.n - C) / cut)).keys()].map(k => `h/${k}.json`).concat((await get('en/list.json')).map(s => `en/${s}.json`));
  for (const f of fs) { while (document.hidden) await new Promise(r => setTimeout(r, 4000)); const r = await fetch(new URL(`${f}?v=${VERSION}`, BASE), { priority: 'low' }); if (!r.ok) return; await r.arrayBuffer(); }
  localStorage.setItem(kept, VERSION);
}
export function quick(q, limit = 40) {
  if (!Q) return null; const s = String(q ?? '').normalize('NFC').trim().toLowerCase(), { d, w, py, en } = Q, n = w.length, by = [[], [], [], [], []]; if (!s) return [];
  if (/[\u3400-\u9fff]/.test(s)) { const z = s.replace(/\s+/g, ''); for (let i = 0; i < n; i++) { const x = w[i], t = d.t[i] || '', k = x.indexOf(z), j = k < 0 && t ? t.indexOf(z) : k; if (j >= 0) by[x === z || t === z ? 0 : j ? 2 : 1].push(i); } }
  else {
    if (/\d/.test(s)) return null;
    const p = flat(s), tone = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(s) && s.replace(/[\s'’-]/g, ''), e = tone ? '' : s.replace(/^(to|a|an|the) (?=.)/, ''), P = [[], [], [], [], []], E = [[], [], [], [], []];
    for (let i = 0; i < n; i++) {
      if (p && py[i].startsWith(p) && (!tone || d.p[i].toLowerCase().replace(/[\s'’-]/g, '').startsWith(tone))) P[py[i] === p ? 0 : 1].push(i);
      if (e.length > 1) { const g = en[i], k = g.indexOf(' ' + e); if (k >= 0) { const parts = g.split(/[;,]/), full = parts.findIndex(x => x.trim().replace(/^(to|a|an|the) /, '') === e); E[full === 0 ? 0 : full > 0 ? 1 : /[a-z]/.test(g[k + e.length + 1] || '') ? 3 : 2].push(i); } }
    }
    const a = P[0][0] ?? 1e9, b = E[0][0] ?? 1e9, first = a === 1e9 && b === 1e9 ? E[1].length || E[2].length ? E : P : a < b ? P : E, then = first === P ? E : P;
    by.splice(0, 5, first.flat(), then.flat());
  }
  return [...new Set(by.flat())].slice(0, limit).map(i => ({ id: i, w: w[i], t: d.t[i] || '', p: d.p[i], level: 1 + d.starts.findIndex((x, l) => i < d.starts[l + 1]), g: d.g[i] }));
}

// ---------- the functions pages use ----------
export async function search(q, { level, limit = 30 } = {}) {
  await ready();
  const s = String(q ?? '').normalize('NFC').trim(), want = level == null || level === '' ? null : new Set([level].flat().map(Number));
  if (!s) return { q, kind: '', hits: [], more: 0, near: [] };
  let kind, ids;
  if (/[\u3400-\u9fff〇\u{20000}-\u{3ffff}]/u.test(s)) { kind = 'zh'; ids = byChars(s); }
  else {
    const latin = s.toLowerCase(), py = letters(latin) ? byPinyin(latin) : { list: [], exact: [], whole: 0 };
    const spelt = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü1-5]/.test(latin), en = spelt && py.list.length ? { list: [], exact: [] } : await byEnglish(latin);
    const a = py.exact[0] ?? 1e9, b = en.exact[0] ?? 1e9, first = !en.list.length ? 'pinyin' : !py.list.length ? 'en' : a === 1e9 && b === 1e9 ? (py.whole || py.short ? 'pinyin' : 'en') : py.whole > 1 && a < 60000 || a < b ? 'pinyin' : 'en';
    const word_ = /[0-9]|^[a-z]{1,4}$/.test(latin) ? byLatin(s) : [];
    kind = first; ids = [...new Set([...word_, ...(first === 'en' ? [...en.list, ...py.list] : [...py.list, ...en.list])])];
  }
  if (want) ids = ids.filter(i => want.has(lv(i)));
  const hits = await Promise.all(ids.slice(0, limit).map(hit));
  const near = ids.length ? [] : await Promise.all((await nearest(s, 60)).filter(i => !want || want.has(lv(i))).slice(0, 8).map(hit));
  return { q, kind, hits, more: Math.max(0, ids.length - limit), near };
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
export const isWord = w => table().has(w);
export const plain = w => simplify(w);
