// The Dictionary page reads js/dictionary.js. Until that module answers (or if its files fail to load), this stands in with the
// same functions and shapes, built on the word list Cloud already has (js/cloud-lex.js): about 28,000 words with level,
// pinyin and a short meaning, no sentences of its own. Nothing here touches the page.
export const LEVELS = [1, 2, 3, 4, 5, 6].map(n => ({ n, name: 'HSK ' + n })).concat([{ n: 7, name: 'HSK 7 to 9' }, { n: 8, name: 'Beyond HSK' }]);
const HAN = /[\u3400-\u9fff]/;
export const bare = s => String(s || '').toLowerCase().normalize('NFC').replace(/[üǖǘǚǜv]|u:/g, 'u').normalize('NFD').replace(/[^a-z]/g, '');
const hit = x => ({ id: x.w, w: x.w, t: '', p: x.p, level: x.lv, g: x.g });
export function make(lex) {
  const all = [...lex.values()].filter(x => x.w.length > 1 || x.lv < 8 || x.g), ix = all.map(x => ({ x, f: bare(x.p), g: (x.g || '').toLowerCase() }));
  for (const l of LEVELS) l.count = all.filter(x => x.lv === l.n).length;
  const byLevel = {};
  const pass = level => level == null ? () => true : (ls => x => ls.includes(x.lv))([].concat(level));
  function rank(e, raw, q, kind) {
    if (kind === 'zh') { const i = e.x.w.indexOf(raw); return i < 0 ? 9 : e.x.w === raw ? 0 : i ? 2 : 1; }
    let r = 9; const i = q ? e.f.indexOf(q) : -1;
    if (!i) r = e.f === q ? 0 : 1;
    const j = e.g.indexOf(raw);
    if (j >= 0) { const whole = e.g.split(/[;,] ?/).some(m => m === raw || m === 'to ' + raw); r = Math.min(r, whole ? .5 : /[a-z]/.test(e.g[j - 1] || ' ') ? 8 : 3); }
    return r;
  }
  async function search(q, { level, limit = 30 } = {}) {
    const raw = String(q || '').trim().toLowerCase(), kind = !raw ? '' : HAN.test(raw) ? 'zh' : '', b = bare(raw), ok = pass(level);
    if (!raw) return { q, kind: '', hits: [], more: 0, near: [] };
    const found = ix.filter(e => ok(e.x)).map(e => [rank(e, raw, b, kind), e]).filter(a => a[0] < 8.5).sort((a, c) => a[0] - c[0] || a[1].x.lv - c[1].x.lv || a[1].x.c - c[1].x.c);
    const k = kind || (found[0] && found[0][0] === Math.floor(found[0][0]) && found[0][0] < 2 ? 'pinyin' : 'en');
    return { q, kind: k, hits: found.slice(0, limit).map(a => hit(a[1].x)), more: Math.max(0, found.length - limit), near: [] };
  }
  async function entry(word) {
    const x = lex.get(word); if (!x) return null;
    return { id: x.w, w: x.w, t: '', p: x.p, level: x.lv, also: [], pos: x.pos, senses: (x.g ? x.g.split('; ') : []).map(g => ({ g, kind: '', t: '', x: [] })), others: [] };
  }
  async function browse(level, from = 0, n = 50) {
    const list = byLevel[level] ||= all.filter(x => x.lv === level).sort((a, b) => level === 8 ? a.c - b.c : bare(a.p) < bare(b.p) ? -1 : bare(a.p) > bare(b.p) ? 1 : 0);
    return { total: list.length, hits: list.slice(from, from + n).map(hit) };
  }
  return { LEVELS, ready: async () => {}, search, entry, browse, credits: ['Word list: HSK 3.0 syllabus. Meanings beyond the course: CC-CEDICT, CC BY-SA 4.0.'] };
}
