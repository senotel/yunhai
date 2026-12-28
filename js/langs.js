// The dictionary in every other language. A language is one file of words, each beside the Chinese word it says (data/lang, made by tools/langs.py):
// looked up from its own side to find Chinese, from the Chinese side to give the meanings of a word in that language. No interface here.
//
// list()              -> Promise<[{ c, n, e, s, k }]>: code, its own name, its English name, the short name for the search bar, how many words
// load(code)          -> Promise<Tongue>; now(code) -> Tongue | null, at once
// Tongue.find(q, n)   -> { hits: [{ id, g }], exact, fixes }: Chinese words (numbers of js/dictionary.js), best first; fixes: what was probably meant
// Tongue.says(id)     -> [{ x, k, s }]: words for that Chinese word, best first; k: which of its meanings (-1 not known), s: how sure
// guess(q)            -> Promise<[{ c, z }]>: which languages have this word, likeliest first; z: how common it is there (0 to 8). English is among them
// around(q)           -> Promise<[{ c, w, z, v, how }]>: the words of every language that q is ('is'), begins ('begins') or nearly is ('near'), one for a
//                        language, likeliest first. So a word half typed or mistyped has a way on, in whichever language it is
import { VERSION } from './langs-version.js';
const BASE = new URL('../data/lang/', import.meta.url);
let read = async f => { const r = await fetch(new URL(`${f}?v=${VERSION}`, BASE)); if (!r.ok) throw new Error(`${f} ${r.status}`); return r.text(); };
const store = new Map(), get = f => { if (!store.has(f)) store.set(f, read(f).catch(e => { store.delete(f); throw e; })); return store.get(f); };
export const useReader = fn => { read = fn; store.clear(); TONGUES.clear(); };   // for tests

const LONE = { ß: 'ss', ł: 'l', ø: 'o', đ: 'd', ð: 'd', ı: 'i', æ: 'ae', œ: 'oe', þ: 'th', أ: 'ا', إ: 'ا', آ: 'ا', ى: 'ي', ة: 'ه', ي: 'ي', ی: 'ي', ک: 'ك', ё: 'е', 'ʻ': "'", '’': "'", 'ʼ': "'" };
// letters without their marks, so that a word typed on any keyboard is found. Marks that are letters of their own (Hindi, Thai) stay
export const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7\u064b-\u065f\u0670\u0640]/g, '').normalize('NFC').replace(/[ßłøđðıæœþأإآىةيیکё’ʻʼ]/g, c => LONE[c]).replace(/[-\s]+/g, ' ').trim();

let names = null;
export const list = () => names ? Promise.resolve(names) : get('list.json').then(t => names ||= JSON.parse(t).map(([c, n, e, s, k, two, sc, x]) => ({ c, n, e, s, k, two, sc, x, f: fold(n + ' ' + e + ' ' + c) })));
export const nameNow = c => names?.find(l => l.c === c) || null;

const TONGUES = new Map(), dig = c => c === '-' ? -1 : parseInt(c, 36);
class Tongue {
  constructor(c) { this.c = c; this.z = new Map(); this.x = new Map(); this.keys = null; }
  add(text) {
    let id = 0;
    for (const l of text.split('\n')) {
      const k = l.indexOf(' '); if (k < 0) continue; id += parseInt(l.slice(0, k), 36); this.z.set(id, l.slice(k + 1));
      for (const w of l.slice(k + 1).split('|')) { const x = w.slice(0, -2), f = fold(x), s = dig(w.at(-1)), a = this.x.get(f); if (a) a.push(id, s, x); else this.x.set(f, [id, s, x]); }
    }
    this.keys = null;
  }
  get sorted() { return this.keys ||= [...this.x.keys()].sort(); }
  says(id) { return (this.z.get(id) || '').split('|').filter(Boolean).map(w => ({ x: w.slice(0, -2), k: dig(w.at(-2)), s: dig(w.at(-1)) })); }
  has(q) { return this.x.has(fold(q)); }
  of(f, q, by, plus) { const a = this.x.get(f) || []; for (let i = 0; i < a.length; i += 3) { const v = a[i + 1] + plus + (a[i + 2] === q ? 12 : 0) - Math.log2(a[i] + 60) * .9, o = by.get(a[i]); if (!(o?.v >= v)) by.set(a[i], { id: a[i], g: a[i + 2], v }); } }
  find(q, n = 40) {
    q = q.normalize('NFC').trim(); const f = fold(q), by = new Map(); if (!f) return { hits: [], exact: false, fixes: [] };
    const exact = this.x.has(f); if (exact) this.of(f, q, by, 200);
    // then what begins like it, the nearest in length first
    const K = this.sorted; let a = 0, b = K.length; while (a < b) { const m = a + b >> 1; if (K[m] < f) a = m + 1; else b = m; }
    if (f.length > 1 || !exact) for (let i = a, c = 0; i < K.length && c < 400 && K[i].startsWith(f); i++, c++) if (K[i] !== f) this.of(K[i], q, by, 60 - Math.min(40, (K[i].length - f.length) * 3));
    let fixes = []; if (!by.size) { fixes = this.near(f); if (fixes[0]) this.of(fold(fixes[0]), q, by, 0); }
    return { hits: [...by.values()].sort((x, y) => y.v - x.v).slice(0, n), exact, fixes, total: by.size };
  }
  // a slip of the finger, or an ending: gatos finds gato
  near(f) {
    const L = f.length, out = [], most = L < 4 ? 1 : L < 8 ? 2 : 3; if (L < 3) return [];
    for (const k of this.x.keys()) { if (Math.abs(k.length - L) > most || k[0] !== f[0] && k[1] !== f[1]) continue; const d = edits(f, k, most); if (d <= most) { const a = this.x.get(k); out.push([d + (k[0] === f[0] ? 0 : .6) - (f.startsWith(k) ? .7 : 0) + Math.log2(a[0] + 60) * .05 - a[1] * .01, a[2]]); } }
    return out.sort((x, y) => x[0] - y[0]).slice(0, 3).map(x => x[1]);
  }
}
function edits(a, b, max) {   // swapped neighbors count once
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; let low = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c[j] = v; if (v < low) low = v; } if (low > max) return 99; p2 = p; p = c; }
  return p[b.length];
}
export const now = c => { const t = TONGUES.get(c); return t?.ready ? t : null; };
export async function load(c) {
  const had = TONGUES.get(c); if (had) return had.first;
  const t = new Tongue(c); TONGUES.set(c, t);
  // the common words first, so that the first answer does not wait for the rare ones
  t.first = get(c + '.txt').then(x => { t.add(x); t.ready = true; const two = nameNow(c)?.two; t.all = names && !two ? Promise.resolve() : get(c + '.2.txt').then(y => t.add(y), () => {}); return t; });
  t.first.catch(() => TONGUES.delete(c)); return t.first;
}

// the example sentences, as people have put them in that language: sentences(code) -> Promise<(words of the sentence) => text | ''>
const mark = s => { let h = 5381; for (const c of s) h = (Math.imul(h, 33) + c.codePointAt(0)) >>> 0; return h; };
export const sentences = async c => { if (!nameNow(c)?.x) return () => ''; const m = new Map((await get(`s/${c}.txt`)).split('\n').map(l => { const i = l.indexOf('\t'); return [+l.slice(0, i), l.slice(i + 1)]; })); return t => m.get(mark(t.join(''))) || ''; };

/* ---------- which language is it? ---------- */
const mine = () => (globalThis.navigator?.languages || []).map(l => l.toLowerCase().split('-')[0]);
export const shard = f => { const k = [...f].slice(0, 3).map(c => c.codePointAt(0)); let h = 0; for (const c of k) h = (h * 131 + c) % 1021; return h; };
const page = new Map();
async function lines(n) { if (!page.has(n)) page.set(n, new Map((await get(`find/${n}.txt`)).split('\n').map(l => l.split('\t')))); return page.get(n); }
// no connection and this part of the list was never fetched: ask the languages that are on the phone
async function kept(q, likes) {
  const r = []; for (const c of new Set([...likes, ...mine()])) { if (c === 'en' || !nameNow(c)) continue; try { const h = (await load(c)).find(q, 1); if (h.hits.length && !h.fixes.length) r.push({ c, z: 5, v: 5 }); } catch { /* not on the phone */ } } return r;
}
// ahead of time: the list, and all of the languages the phone speaks or that were used lately
export async function ahead(codes = []) {
  await list(); for (const c of new Set([...codes, ...mine()].slice(0, 6))) if (c && c !== 'en' && nameNow(c)) { const t = await load(c); await t.all; if (nameNow(c).x) await get(`s/${c}.txt`); }
}
export async function guess(q, likes = []) {
  const f = fold(q); if (!f) return []; let l; try { l = (await lines(shard(f))).get(f); } catch { return kept(q, likes); } if (!l) return [];
  const own = mine();   // a language the phone speaks, or one looked up lately, is likelier
  return l.split(' ').map(x => { const [, c, z] = x.match(/^(\D+)(\d+)$/); return { c, z: z / 10, v: z / 10 + (own.includes(c) && c !== 'en' ? 1 : 0) + (likes.includes(c) ? .8 : 0) + (c === 'en' ? .3 : 0) }; }).sort((a, b) => b.v - a.v);
}
// how likely the languages are for this person
const lean = (c, likes) => (likes.includes(c) ? .8 : 0) + (mine().includes(c) ? 1 : 0);
export async function around(q, likes = []) {
  const f = fold(q), n = [...f].length; if (n < 3) return (await guess(q, likes)).filter(x => x.c !== 'en').map(x => ({ ...x, w: q, how: 'is' }));
  const best = new Map(), put = (w, l, how, off) => { for (const x of l.split(' ')) { const [, c, z] = x.match(/^(\D+)(\d+)$/); if (c === 'en') continue; const v = z / 10 + lean(c, likes) - off, o = best.get(c); if (!o || o.how !== 'is' && v > o.v) best.set(c, { c, w, z: z / 10, v, how }); } };
  let main; try { main = await lines(shard(f)); } catch { return (await kept(q, likes)).map(x => ({ ...x, w: q, how: 'is' })); }
  if (main.has(f)) put(f, main.get(f), 'is', 0);
  const most = n < 5 ? 1 : 2, look = (m, first) => { for (const [w, l] of m) { if (w === f || !l) continue; if (w.startsWith(f)) { put(w, l, 'begins', .4 + .25 * (w.length - f.length)); continue; } if (n < 4 || Math.abs(w.length - f.length) > most) continue; const d = edits(f, w, most); if (d <= most) put(w, l, 'near', 1.9 * d + (first ? .2 : 0) + (f.startsWith(w) ? 1.5 : 0) + (w.length < f.length ? .6 : w.length > f.length ? -.3 : 0)); } };
  look(main);
  // a slip in the first three letters: they are kept elsewhere, so look there too
  if (!main.has(f) && n > 3) { const c = [...f], t = [[1, 0, 2, 3], [0, 2, 1, 3], [0, 1, 3, 2]].map(o => shard([...o.map(i => c[i]), ...c.slice(4)].join(''))), more = [shard(c.slice(0, 2).join('') + c.slice(3).join('')), shard(c.slice(0, 1).join('') + c.slice(2).join('')), shard(c.slice(0, 2).join('') + c.slice(1).join('')), shard(c.slice(0, 3).join('').slice(0, 2) + c[2] + c.slice(2).join(''))];
    const see = l => Promise.all([...new Set(l)].filter(x => x !== shard(f)).map(x => lines(x).then(m => look(m, true), () => {})));
    await see([...t, ...more]); const good = () => [...best.values()].some(x => x.v > 2.4);
    if (!good() && /^[a-z]+$/.test(f)) await see([...'aeiou'].flatMap(a => [c[0] + a + c[1], c[0] + c[1] + a]).map(shard)); }   // a vowel left out: grcias
  return [...best.values()].sort((a, b) => (b.how === 'is') * 1.2 + b.v - (a.how === 'is') * 1.2 - a.v);
}
