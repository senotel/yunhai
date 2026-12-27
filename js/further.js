// Nobody is told where to stop: after any stop of Base Camp there is another round for those who want one, and another after that.
// Only words already met, the shakiest first, in sentences made of nothing else; every sentence is one that has a recording.
const HAN = /\p{Script=Han}/u;
export function round(u, units, { done, cards = {}, names = [], shuffle, n = 12 }) {
  const stops = units.slice(0, units.indexOf(u) + 1).flatMap(x => x.stops.filter(s => done[`${x.id}.${s.n}`]).map(s => [x, s])), ks = [...new Set(stops.flatMap(([, s]) => s.q.filter(q => q.type === 'word').map(q => q.k)))];
  if (ks.length < 4) return null;
  const W = Object.fromEntries(units.flatMap(x => x.words).map(w => [w.k, w])), met = new Set([...ks.map(k => W[k].w), ...names]), sure = k => (cards[k]?.s || 0) + (cards[k]?.l ? -2 : 0);
  const order = shuffle(ks).sort((a, b) => sure(a) - sure(b)), pool = [...order.slice(0, Math.max(5, Math.ceil(ks.length / 2)))], word = i => pool[i % pool.length], other = (k, m, by = x => x) => { const out = [], seen = new Set([by(k)]); for (const x of shuffle(ks)) if (!seen.has(by(x)) && out.length < m) { seen.add(by(x)); out.push(x); } return out; };
  const said = {}; for (const [x] of stops) for (const s of Object.values(x.lines)) if (s.t.every(t => !HAN.test(t) || met.has(t))) said[s.t.join('')] = s;
  const lines = shuffle(Object.values(said)), long = lines.filter(s => s.t.filter(t => HAN.test(t)).length > 1), scenes = shuffle(Object.keys(u.scenes || {}).filter(k => stops.some(([x, s]) => x === u && s.q.some(q => q.type === 'scene' && q.n === k))));
  const has = s => ks.filter(k => s.t.includes(W[k].w)).sort((a, b) => W[b].w.length - W[a].w.length)[0], w = k => W[k].w, g = k => W[k].g, q = []; let at = 0, li = 0;
  const make = {
    listen: () => { const k = word(at++); return { type: 'listen', k, opts: [w(k), ...other(k, 2).map(w)] }; },
    meaning: () => { const k = word(at++); return { type: 'meaning', k, opts: [g(k), ...other(k, 3, g).map(g)] }; },
    gist: () => { const k = word(at++), o = other(k, 2, x => W[x].s.e); return W[k].s.t.every(t => !HAN.test(t) || met.has(t)) && o.length === 2 ? { type: 'gist', of: k, k, dir: 'en', opts: [k, ...o] } : make.meaning(); },
    order: () => { const s = long[li++ % (long.length || 1)]; if (!s) return make.listen(); const t = s.t.filter(x => HAN.test(x)), more = shuffle([...met]).filter(x => !t.some(y => y.includes(x) || x.includes(y))).slice(0, 2); return { type: 'order', k: has(s), s, tiles: [...t, ...more] }; },
    spell: () => { const k = pool.slice(at).concat(pool).find(x => w(x).length > 1); at++; if (!k) return make.meaning(); const c = [...w(k)], more = [...new Set([...met].join(''))].filter(x => !c.includes(x)); return { type: 'spell', k, keys: [...c, ...shuffle(more).slice(0, Math.max(0, 7 - c.length))] }; },
    speak: () => { const s = long[li++ % (long.length || 1)]; return s ? { type: 'speak', k: has(s), s, pass: 2 } : make.listen(); },
    scene: () => scenes.length ? { type: 'scene', n: scenes.pop() } : make.order(),
    pairs: () => { const p = [...new Set([...pool.slice(0, 3), ...order])].slice(0, 5); return p.length > 3 ? { type: 'pairs', ks: p, right: p, see: 0, more: [{ ks: p, right: p, mode: 'wm' }] } : make.listen(); }
  };
  for (const k of ['listen', 'order', 'meaning', 'scene', 'spell', 'order', 'gist', 'scene', 'listen', 'pairs', 'order', 'speak'].slice(0, n)) q.push(make[k]());
  return q;
}
