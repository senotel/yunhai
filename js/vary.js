// The same activity never comes twice in a row: the last hand on every lesson, whoever put it together (js/exercises.js, js/camp.js, js/further.js,
// js/made.js, js/grammar.js). A step waits a little while another kind goes first; when nothing else can go first, a quick look back at a
// word already met stands between the two.
import { shuffle, options, close, SHOWN } from './exercises.js';
export const kind = s => s.type === 'gq' && s.q ? 'gq:' + s.q : s.type;
// steps that teach or tell: nothing is taken past them, and they are not taken past anything
const FIXED = new Set([...SHOWN, 'arrive', 'begin', 'goal', 'show', 'turn', 'two', 'fuse', 'same', 'sky', 'whole', 'snap', 'swap', 'after', 'tune', 'duel', 'do', 'name', 'slot', 'add', 'from', 'wall', 'chain', 'page', 'wait', 'flick', 'pull', 'wheel', 'doors', 'socket', 'hinge', 'gaps', 'rank', 'place', 'payoff', 'question', 'caption', 'write']);
// One matching board at a time. A second board with other words is an activity of its own, later on; the same words again are not.
const boards = q => { const out = [], late = []; for (const s of q) { if (s.type !== 'pairs' || !s.more) { out.push(s); continue; } const { more, ...one } = s; out.push(one); const had = new Set(s.ks); for (const m of more) if (m.ks.filter(k => !had.has(k)).length > 2) { m.ks.forEach(k => had.add(k)); late.push([out.length, { type: 'pairs', ks: m.ks, right: m.right, ...(m.mode === 'wm' ? { see: 1 } : {}) }]); } }
  late.reverse().forEach(([at, s]) => out.splice(Math.max(1, Math.min(at - 4, out.length)), 0, s)); return out; };
// met: keys of words met before this lesson. byKey: every word. pool: words to choose wrong answers from. audio: the sound is on
export function vary(q, { met = [], byKey = {}, pool = [], audio = true, rnd = Math.random, prev = null } = {}) {
  const rest = boards(q.filter(Boolean)), out = [], known = [...new Set(met)].filter(k => byKey[k]), used = {}; let last = prev, turn = 0;
  const put = s => { out.push(s); last = s; if (s.type === 'word' && byKey[s.k] && !known.includes(s.k)) known.push(s.k); if (s.k != null) used[s.k] = out.length; };
  const between = (a, b) => {
    const ks = known.filter(k => k !== b?.k && k !== a?.k), k = (ks.length ? ks : known.filter(k => k !== b?.k)).sort((x, y) => (used[x] || 0) - (used[y] || 0))[0], w = byKey[k]; if (!w) return null;
    const from = [...known.map(x => byKey[x]), ...pool].filter(x => x && x.g && !close(x.g, w.g)); if (from.length < 2) return null;
    const mates = shuffle(known.map(x => byKey[x]).filter(x => x !== w && x.s && w.s && x.s.e !== w.s.e && !close(x.s.e, w.s.e)), rnd).slice(0, 2), bad = new Set([a, b].filter(Boolean).map(kind)), T = ['listen', 'meaning', 'gist'].filter(t => !bad.has(t) && (audio || t !== 'listen') && (t !== 'gist' || mates.length > 1 && known.length > 5)), t = T[turn++ % T.length]; if (!t) return null;
    if (t === 'gist') return { type: t, of: k, k, dir: 'en', opts: shuffle([k, ...mates.map(x => x.k)], rnd), fill: 1 };
    const near = known.map(x => byKey[x]).filter(x => x !== w && from.includes(x)), opts = options(w, near.length >= 3 ? near : [...near, ...from], t === 'listen' ? 'w' : 'g', t === 'listen' ? 2 : 3, rnd);
    return opts.length > 2 ? { type: t, k, opts, fill: 1 } : null;
  };
  while (rest.length) {
    if (!last || kind(rest[0]) !== kind(last)) { put(rest.shift()); continue; }
    let i = FIXED.has(rest[0].type) ? -1 : rest.findIndex((s, i) => i && kind(s) !== kind(last) && (s.k == null || s.k !== last.k && s.k !== rest[0].k)); if (i > 6 || i > 0 && FIXED.has(rest[i].type)) i = -1;
    if (i > 0) { put(rest.splice(i, 1)[0]); continue; }
    const f = between(last, rest[0]); if (f) put(f); put(rest.shift());
  }
  return out;
}
// Where a missed step comes back: four steps on or later, never beside its own kind or its own word. When every place is taken, null.
export function place(q, i, s, end) {
  const ok = at => { const a = q[at - 1], b = at < end ? q[at] : null; return !(a && (kind(a) === kind(s) || a.k != null && a.k === s.k)) && !(b && (kind(b) === kind(s) || b.k != null && b.k === s.k)); };
  for (let at = Math.min(i + 5, end); at <= end; at++) if (at > i + 1 && ok(at)) return at;
  for (let at = Math.min(i + 4, end); at > i + 1; at--) if (ok(at)) return at;
  return null;
}
