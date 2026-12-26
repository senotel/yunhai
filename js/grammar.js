// Grammar stops: a structure is shown, used and then brought back in later stops, each time in a sentence not seen before.
// The points are data/grammar.json (made from content/grammar.json); how firmly each is held is state.gram.
import { state } from './store.js';
import { shuffle, isPunct } from './exercises.js';

export const G = { list: [], by: {} };
let got = null;
export const loadGrammar = () => got ||= fetch('data/grammar.json').then(r => r.json()).then(d => { fill(d); return G; }).catch(() => { got = null; return G; });
export const fill = d => { G.list = d.points; G.by = Object.fromEntries(d.points.map(p => [p.id, p])); };

const DAY = 864e5, GAPS = [0, 1, 3, 7, 16, 35, 90];   // days until a point comes back, by how often it has gone well
// One question as a lesson step. It carries what it needs, so that a lesson left half way can be carried on.
export function step(p, x, rnd = Math.random) {
  const { q, ...rest } = x;
  if (q === 'build') return { type: 'order', s: rest.s, tiles: shuffle(rest.s.t.filter(t => !isPunct(t)), rnd), gid: p.id };
  if (q === 'fix') return { type: 'gq', q, gid: p.id, s: rest.s, bad: rest.bad, opts: shuffle([0, 1], rnd), why: rest.why };
  if (q === 'job') return { type: 'gq', q, gid: p.id, s: rest.s, a: rest.a, opts: [0, 1], why: rest.why };
  return { type: 'gq', q, gid: p.id, s: rest.s, ...(rest.ask ? { ask: rest.ask } : {}), o: rest.o, ...(rest.oe ? { oe: rest.oe } : {}), ...(rest.op ? { op: rest.op } : {}), a: q === 'fill' ? rest.o.indexOf(rest.s.t[rest.s.i]) : rest.a, opts: shuffle(rest.o.map((_, i) => i), rnd), why: rest.why };
}
export const stopSteps = (p, rnd) => [{ type: 'gram', gid: p.id }, ...p.steps.map(x => step(p, x, rnd))];

// The points a stop brings back. A pit stop and the review take up to three, whether due or not; a stop with words takes the one most overdue.
export function back(node, now = Date.now()) {
  const big = /^[rv]/.test(node); if (!big && !/^(l|p[124])/.test(node)) return [];
  const due = Object.entries(state.gram).filter(([id, g]) => G.by[id] && g.n > 0 && (big && g.n < 4 || now - g.t >= GAPS[Math.min(g.n - 1, 6)] * DAY));
  return due.sort((a, b) => a[1].t - b[1].t).slice(0, big ? 3 : 1).map(([id, g]) => { const p = G.by[id], all = [...p.more, ...p.steps]; return { ...step(p, all[(g.c || 0) % all.length]), again1: 1 }; });
}
// They are spread over the later part of a stop: never beside a step of the same kind, a page that only shows something, or the end
const SHOW = new Set(['word', 'hook', 'lead', 'gram']);
export function mixIn(q, add) {
  const out = [...q];
  add.forEach((s, j) => {
    const want = Math.round(out.length * (add.length === 1 ? .7 : .35 + .5 * j / (add.length - 1))), fits = i => i > 0 && i < out.length && out[i - 1].type !== s.type && out[i].type !== s.type && !out[i - 1].gid && !out[i].gid && !SHOW.has(out[i - 1].type);
    for (let d = 0; d < out.length; d++) { const i = [want + d, want - d].find(fits); if (i != null) { out.splice(i, 0, s); return; } }
  });
  return out;
}
// After a stop: a point met for the first time is held once; one brought back moves on a gap when it went well, and starts near again when it did not
export function learned(q, now = Date.now()) {
  for (const id of new Set(q.filter(s => s.gid).map(s => s.gid))) {
    const mine = q.filter(s => s.gid === id), bad = mine.some(s => s.miss), first = mine.some(s => s.type === 'gram'), old = state.gram[id], n = old?.n || 0;
    state.gram[id] = { n: first ? Math.max(1, n) : bad ? 1 : !n || now - old.t >= DAY / 2 ? n + 1 : n, t: now, c: (old?.c || 0) + (first ? 0 : 1) };
  }
}
