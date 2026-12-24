// The word list Cloud reads on the device (data/cloud-lex.txt, made by tools/cloud.py): every HSK word with its level and part
// of speech, the commoner words beyond the list, and the characters. One row: word, pinyin, level, part of speech, meaning, cost.
// Level 1 to 6 are the HSK levels, 7 is HSK 7 to 9, 8 is beyond HSK.
export const LEVEL_NAMES = ['', 'HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6', 'HSK 7 to 9', 'Beyond HSK'];
export const levelName = n => LEVEL_NAMES[n] || '';
export function parseLex(text) {
  const m = new Map(); let max = 1;
  for (const row of text.split('\n')) {
    const [w, p, lv, pos, g, c] = row.split('\t'); if (!w) continue;
    m.set(w, { w, p, lv: +lv, pos, g, c: +c || 150 }); if (w.length > max) max = w.length;
  }
  m.maxLen = max; return m;
}
let P = null, L = null;
export const lexNow = () => L;
export const loadLex = (get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); })) =>
  P ||= get('data/cloud-lex.txt').then(t => (L = parseLex(t))).catch(e => { P = null; throw e; });
