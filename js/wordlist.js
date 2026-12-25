// A pasted list, sorted into words. Pure, so it is tested on every kind of list people keep (tests/wordlist.test.js).
// Whatever stands between Chinese words separates them: spaces, commas, full stops, dashes, slashes, tabs, new lines, bullets, numbers,
// brackets, pinyin, English. Nothing disappears without a word: what could not be placed comes back in `lost`.
const HAN = /[\u3007\u3400-\u9fff\uf900-\ufaff]+/g;

// An unbroken run is cut so that as little as possible is left over, then into as few words as possible, then with the longest word first.
function cut(run, has) {
  const n = run.length, best = Array(n + 1); best[n] = { bad: 0, k: 0, w: [] };
  for (let i = n - 1; i >= 0; i--) {
    let b = { bad: best[i + 1].bad + 1, k: best[i + 1].k + 1, w: [[run[i], false], ...best[i + 1].w] };
    for (let l = 1; l <= Math.min(9, n - i); l++) if (has(run.slice(i, i + l))) { const r = best[i + l]; if (r.bad < b.bad || r.bad === b.bad && r.k + 1 <= b.k) b = { bad: r.bad, k: r.k + 1, w: [[run.slice(i, i + l), true], ...r.w] }; }
    best[i] = b;
  }
  return best[0].w;
}

/** has: is this a word. common: the everyday words, tried first when a run has to be cut.
 *  @returns {{words: string[], own: string[], cut: string[], lost: string[]}} words: on the lists. own: whole words that are on no list.
 *  cut: words taken out of an unbroken run (worth a look). lost: what is left over. */
export function sortWords(text, has, plainOf = x => x, common = has) {
  const words = new Set(), own = new Set(), cutUp = new Set(), lost = new Set();
  const know = w => has(w) ? w : has(plainOf(w)) ? plainOf(w) : '';
  // 一点(儿), 哪（里）: the brackets hold an optional ending
  text = String(text).normalize('NFKC').replace(/([\u3400-\u9fff]+)\(([\u3400-\u9fff]{1,2})\)/g, (m, a, b) => know(a + b) ? a + b : m)
    .replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, '');
  for (const run of text.match(HAN) || []) {
    const w = know(run); if (w) { words.add(w); continue; }
    let parts = cut(plainOf(run), common); if (parts.some(p => !p[1])) parts = cut(plainOf(run), has); const miss = parts.filter(p => !p[1]);
    if (run.length <= 4 && cut(plainOf(run), common).some(p => !p[1])) { own.add(run); continue; }          // short and unknown: a word of the learner's own
    // two or three single characters side by side that make a word together are that word: 吃 饭 → 吃饭
    for (let i = 0; i < parts.length - 1; i++) for (const n of [3, 2]) { const g = parts.slice(i, i + n), j = g.map(p => p[0]).join(''); if (g.length === n && g.every(p => p[1] && p[0].length === 1) && has(j)) { parts.splice(i, n, [j, true]); break; } }
    for (const [p, ok] of parts) if (ok) { if (!words.has(p)) { words.add(p); cutUp.add(p); } }
    let s = ''; for (const [p, ok] of [...parts, ['', true]]) { if (!ok) s += p; else if (s) { (s.length > 1 ? own : lost).add(s); s = ''; } }
  }
  // a line with letters and no Chinese at all cannot be read as Chinese words; said, not swallowed
  if (!words.size && !own.size) for (const l of text.split(/[\n;,]+/)) if (/\p{L}/u.test(l)) lost.add(l.trim().slice(0, 40));
  return { words: [...words], own: [...own], cut: [...cutUp], lost: [...lost] };
}
