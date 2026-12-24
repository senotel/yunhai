// The Explorer's engine: what is known about a word's neighbours. No page, no network.
//   data = { ex: data/cloud-explorer.json, rel: data/cloud-rel.json, lex: the word list (js/cloud-lex.js) }
//   explore(word, data) -> { w, p, g, lv, groups, syn, ant, family, known }
//     groups   hand-written comparisons that include the word (how they differ, with an example each)
//     syn      words close in meaning (Wiktionary, kept only where our own meanings of both words agree)
//     ant      opposites (hand-checked pairs first, then Wiktionary pairs that each page confirms)
//     family   common words built with the same character
//   find(q, data)       -> words that have something to show, best first
// Nothing here guesses: a list is empty when nothing is recorded.
const TONES = { ā: 'a', á: 'a', ǎ: 'a', à: 'a', ē: 'e', é: 'e', ě: 'e', è: 'e', ī: 'i', í: 'i', ǐ: 'i', ì: 'i', ō: 'o', ó: 'o', ǒ: 'o', ò: 'o', ū: 'u', ú: 'u', ǔ: 'u', ù: 'u', ǖ: 'v', ǘ: 'v', ǚ: 'v', ǜ: 'v', ü: 'v' };
export const plain = s => String(s || '').toLowerCase().replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g, c => TONES[c]).replace(/[^a-z]/g, '');
const HAN = /[\u3400-\u9fff]/;
let IDX = null, SRC = null;
function index(data) {
  if (SRC === data.ex) return IDX;
  const by = new Map(), ant = new Map();
  for (const g of data.ex.groups) for (const x of g.w) { if (!by.has(x.w)) by.set(x.w, []); by.get(x.w).push(g); }
  for (const [a, b] of data.ex.ant) { for (const [x, y] of [[a, b], [b, a]]) { if (!ant.has(x)) ant.set(x, []); ant.get(x).push(y); } }
  SRC = data.ex; return IDX = { by, ant };
}
const card = (w, data, own) => { const x = data.lex?.get(w); return { w, p: own?.p || x?.p || '', g: own?.g || x?.g || '', lv: x?.lv || 0 }; };
export function explore(word, data) {
  const { by, ant } = index(data), w = String(word || '').trim(), groups = by.get(w) || [];
  const mine = groups.flatMap(g => g.w).find(x => x.w === w), inGroups = new Set(groups.flatMap(g => g.w.map(x => x.w)));
  const syn = (data.rel?.syn?.[w] || []).filter(x => !inGroups.has(x) && data.lex?.get(x)?.g).slice(0, 8).map(x => card(x, data));
  const a = [...new Set([...(ant.get(w) || []), ...(data.rel?.ant?.[w] || []).slice(0, 2)])].filter(x => x !== w).slice(0, 4).map(x => card(x, data));
  let family = [];
  if (data.lex && HAN.test(w)) {
    const chars = w.length === 1 ? [w] : [...w].filter(c => !'子儿头们的了么'.includes(c));   // 桌子 is about 桌, not about 子
    const seen = new Set([w, ...inGroups, ...syn.map(x => x.w), ...a.map(x => x.w)]);
    for (const x of data.lex.values()) if (x.lv < 7 && x.w.length > 1 && x.w.length <= 4 && !seen.has(x.w) && x.g && chars.some(c => x.w.includes(c))) family.push(x);
    family = family.sort((x, y) => (y.w.includes(w) - x.w.includes(w)) || x.lv - y.lv || x.c - y.c).slice(0, 8).map(x => card(x.w, data));
  }
  const me = card(w, data, mine);
  return { ...me, groups, syn, ant: a, family, known: !!(groups.length || syn.length || a.length || data.lex?.has(w)) };
}
// every word that has a comparison, synonyms or opposites to show
export function find(q, data, limit = 30) {
  q = String(q || '').trim(); if (!q) return [];
  const { by, ant } = index(data), han = HAN.test(q), pq = plain(q), eq = q.toLowerCase(), out = [];
  const rich = w => by.has(w) ? 3 : ant.has(w) || data.rel?.ant?.[w] ? 2 : data.rel?.syn?.[w] ? 1 : 0;
  const pool = new Set([...by.keys(), ...ant.keys(), ...Object.keys(data.rel?.syn || {}), ...Object.keys(data.rel?.ant || {})]);
  for (const w of pool) {
    const x = data.lex?.get(w) || { p: by.get(w)?.[0].w.find(y => y.w === w)?.p || '', g: by.get(w)?.[0].w.find(y => y.w === w)?.g || '', lv: 0, c: 99 }; let s = 0;
    if (han) s = w === q ? 100 : w.startsWith(q) ? 60 : w.includes(q) ? 40 : 0;
    else { const p = plain(x.p), g = (x.g || '').toLowerCase();
      if (pq && p === pq) s = 90; else if (pq.length > 1 && p.startsWith(pq)) s = 50;
      if (new RegExp(`(^|[^a-z])(to )?${eq.replace(/[^a-z' -]/g, '')}($|[^a-z])`).test(g) && eq.replace(/[^a-z]/g, '').length > 1) s = Math.max(s, g.split(/[,;]/)[0].replace(/^to /, '').trim() === eq ? 85 : 55); }
    if (s) out.push({ w, p: x.p, g: x.g, lv: x.lv, s: s + rich(w) * 3 - (x.c || 99) / 50 });
  }
  return out.sort((a, b) => b.s - a.s).slice(0, limit);
}
export const groupsByLevel = data => { const m = new Map(); for (const g of data.ex.groups) { if (!m.has(g.lv)) m.set(g.lv, []); m.get(g.lv).push(g); } return [...m].sort((a, b) => a[0] - b[0]); };
