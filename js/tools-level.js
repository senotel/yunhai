// The parts of Tools that only think: levels, picking, tone patterns, scores. No page, no storage, so they can be tested (tests/tools.test.js).
// Levels come from data/tools.json (tools/tools_index.py): a sentence is as hard as its hardest word in the official HSK 3.0 list.
export const LEVELS = [['1', 'HSK 1'], ['2', 'HSK 2'], ['3', 'HSK 3'], ['4', 'HSK 4'], ['5', 'HSK 5'], ['me', 'My words']];
export const MIN_MINE = 12;   // "My words" is offered once this many words have been met in lessons
// what each choice honestly is, in a line
export const levelNote = (lv, n = {}) => lv === '1' || lv === '2' ? `The hardest word is HSK ${lv}. ${(n[lv] || 0).toLocaleString()} sentences.` : lv === '3' ? `Every word is HSK 1 to 3. ${(n[3] || 0).toLocaleString()} sentences.`
  : lv === '4' ? `The hardest word is HSK 4. ${(n[4] || 0).toLocaleString()} sentences.`
  : lv === '5' ? `The course's own sentences, one new HSK 5 word in each. ${(n[5] || 0).toLocaleString()} sentences.`
  : `Only words you have met in lessons. ${(n.me || 0).toLocaleString()} sentences.`;
export const fromRow = r => ({ th: r[0], lv: r[1], s: { t: r[2].split('|'), p: r[3].split('|'), e: r[4], ...(r[5] ? { m: r[5] } : {}) } });
export const levelMap = lv => { const m = {}; for (const k in lv) for (const w of lv[k].split(' ')) m[w] = +k; return m; };
const punct = t => /^[^\p{L}\p{N}]+$/u.test(t);
export const hardest = (s, map) => s.t.reduce((a, t) => punct(t) ? a : Math.max(a, map[t] ?? 0), 0);
// which levels may be shown: one with too little in it is hidden, never padded out
// low: for someone on HSK 1, whose three levels are the first three; everyone else has 3, 4 and 5
export const offered = (counts, min = 30, low = false) => LEVELS.filter(([v]) => v !== 'me' && (low ? v > 3 : v < 3) ? false : v === 'me' ? (counts.mine || 0) >= MIN_MINE : (counts[v] || 0) >= min).map(([v]) => v);
export const pickLevel = (want, list) => list.includes(want) ? want : list.includes('1') ? '1' : list.includes('4') ? '4' : list[0] || '5';
export function shuffle(a, rnd = Math.random) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// n things for a session, never the ones just seen while others remain
export function draw(pool, n, seen = new Set(), key = x => x, rnd = Math.random) {
  const fresh = pool.filter(x => !seen.has(key(x))), rest = pool.filter(x => seen.has(key(x)));
  return [...shuffle(fresh, rnd), ...shuffle(rest, rnd)].slice(0, n);
}
// tone patterns: marks are 'ˉ' 'ˊ' 'ˇ' 'ˋ' and '·' for the neutral tone, one per syllable
export const TONE = { 'ˉ': 1, 'ˊ': 2, 'ˇ': 3, 'ˋ': 4, '·': 0 };
export const toneKey = marks => marks.map(m => TONE[m] ?? 0).join('');
export function toneChoices(key, rnd = Math.random) {
  const n = key.length, all = new Set([key]);
  // near misses first: one syllable changed
  const near = []; for (let i = 0; i < n; i++) for (const d of '1234') if (d !== key[i] && key[i] !== '0') near.push(key.slice(0, i) + d + key.slice(i + 1));
  for (const k of shuffle(near, rnd)) { if (all.size >= 4) break; all.add(k); }
  for (let g = 0; all.size < 4 && g < 50; g++) all.add([...key].map(c => c === '0' ? '0' : '1234'[Math.floor(rnd() * 4)]).join(''));
  return shuffle([...all], rnd);
}
// which of the wanted characters were heard, in order (longest common subsequence)
export function heardIn(a, b) {
  const T = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const got = new Set(); for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) { got.add(i++); j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
  return got;
}
// a session's result in words; nothing is praised that was not done
export const verdict = (right, total) => !total ? '' : right === total ? 'Every one.' : right >= total * .75 ? 'Most of them.' : right >= total * .4 ? 'About half. Once more and it will sit better.' : 'A hard set. Try it again, or one level down.';
export const xpFor = (right, total) => total ? 5 + Math.round(5 * right / total) : 0;
export const clock = ms => { const s = Math.max(0, ms) / 1000; return s < 60 ? s.toFixed(1) + ' s' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; };
// search: characters, pinyin without tone marks, or English
const bare = p => p.normalize('NFD').replace(/[\u0300-\u036f\s’'·-]/g, '').toLowerCase();
export function lookUp(q, entries, limit = 40) {
  const raw = q.trim().toLowerCase(), b = bare(raw); if (!raw) return [];
  const zh = /[\u4e00-\u9fff]/.test(raw), out = [];
  for (const e of entries) {
    let rank = 9;
    if (zh) { if (e.w === raw) rank = 0; else if (e.w.startsWith(raw)) rank = 1; else if (e.w.includes(raw)) rank = 2; else if (raw.includes(e.w) && e.w.length > 1) rank = 3; }
    else {
      const p = bare(e.p || ''), g = (e.g || '').toLowerCase();
      if (p && p === b) rank = 0; else if (new RegExp(`(^|[;,(] ?|to )${raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[;,)])`).test(g)) rank = 1; else if (p && p.startsWith(b)) rank = 2; else if (new RegExp(`\\b${raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(g)) rank = 3;
    }
    if (rank < 9) out.push([rank, e.w.length, e]);
  }
  return out.sort((a, z) => a[0] - z[0] || a[1] - z[1]).slice(0, limit).map(x => x[2]);
}
