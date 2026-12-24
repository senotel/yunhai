// Showing exactly what was wrong: the learner's answer set against the right one, part by part.
// Parts are whatever the answer is made of: word tiles, characters, pinyin syllables.

// The longest run of parts both share, in order. Returns which positions of each are in it.
export function lcs(a, b) {
  const T = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const A = new Set(), B = new Set();
  for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) { A.add(i++); B.add(j++); } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
  return { a: A, b: B };
}
// given: what the learner put; want: the right answer. off: positions of `given` that are wrong (not wanted, or out of
// place); fix: positions of `want` that the learner did not get (missing, or put elsewhere). A swap marks one part on each side
// of it and leaves the words that were in the right order alone.
export function diff(given, want) {
  const m = lcs(given, want);
  return { off: given.map((_, i) => i).filter(i => !m.a.has(i)), fix: want.map((_, i) => i).filter(i => !m.b.has(i)) };
}
// A short typed word: when the lengths match, each place is judged on its own, so that of two repeated characters
// (妈妈 typed as 马妈) the one that was actually wrong is the one marked.
export function spot(given, want) {
  if (given.length === want.length) { const at = given.map((_, i) => i).filter(i => given[i] !== want[i]); return { off: at, fix: at }; }
  const m = lcs(given, want);
  return { off: given.map((_, i) => i).filter(i => !m.a.has(i)), fix: want.map((_, i) => i).filter(i => !m.b.has(i)) };
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Characters of a short answer, the marked ones wrapped: cls 'off' in the learner's answer, 'fix' in the correction.
// Never by colour alone: base.css/steps.css give .off a wavy underline and .fix weight and a rule.
export const chars = (s, at, cls) => { const set = new Set(at); return [...s].map((c, i) => set.has(i) ? `<i class="${cls}">${esc(c)}</i>` : esc(c)).join(''); };
// Two short strings (a word typed on the keypad, a word picked from choices) against each other
export function words(given, want) {
  const d = spot([...given], [...want]);
  return { given: chars(given, d.off, 'off'), want: chars(want, d.fix, 'fix'), d };
}

// One tap on the character keypad. got: the keys used so far (indexes into keys, in order); it is changed in place.
// A used key gives its character back, but when the same character stands on another key that is still free, the tap
// takes that one: tapping 太 twice writes 太太 instead of writing it and taking it away again. False: nothing changed.
export function press(got, keys, i, max = 6) {
  if (got.includes(i)) { const twin = keys.findIndex((k, j) => k === keys[i] && !got.includes(j)); if (twin < 0) { got.splice(got.indexOf(i), 1); return true; } i = twin; }
  if (got.length >= max) return false;
  got.push(i); return true;
}
