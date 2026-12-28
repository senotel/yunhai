// How long a stop takes, in real minutes: its number of steps times the seconds a step takes this learner (a sensible start until they have done a few).
// And the named parts of a chapter, so what is ahead is always a short stretch with a name, never seventeen stops in a row.
import { state, save } from './store.js';
import { nodesOf } from './exercises.js';
import { done } from './core.js';
import { stashed } from './learn-memory.js';
// steps of a stop of HSK 5, by kind (the average over 24 chapters)
export const STEPS_OF = { lesson: 18, listening: 11, building: 12, review: 19, talk: 8, writing: 10, replies: 18, pictures: 10, dialogue: 8, speaking: 14, story: 7, cards: 19, characters: 8, grammar: 7, trail: 7 };
const FIRST = { camp: 11, other: 14 };
const kind = u => u.camp ? 'camp' : 'other', secs = u => state.pace?.[kind(u)]?.s || FIRST[kind(u)];
export const stepsOf = n => n.q?.[0]?.type === 'begin' ? 14 : n.q?.length || STEPS_OF[n.type] || 10;
export const minutesOf = (u, n) => Math.max(1, Math.round(stepsOf(n) * secs(u) / 60));
// what a finished stop really took. Each one moves the average a quarter of the way; an odd one (left lying about, or tapped through) is held in bounds
export function tookMinutes(u, steps, ms) {
  if (!u || steps < 5) return; const s = Math.max(4, Math.min(40, ms / 1000 / steps)), k = kind(u), p = (state.pace ||= {})[k];
  state.pace[k] = p ? { s: +(p.s + (s - p.s) / 4).toFixed(1), n: p.n + 1 } : { s: +((FIRST[k] + s) / 2).toFixed(1), n: 1 }; save();
}
// a part starts at a stop and runs to the next part's first
export const PARTS = { b1: [['z0', 'Arrive'], ['z3', 'The four tones'], ['z6', 'The way back'], ['z9', 'The evening']], b2: [['z1', 'On the train'], ['z4', 'Getting to know them'], ['z7', 'Not strangers now']], core: [['l1', 'Meet the words'], ['t1', 'Go deeper'], ['t2', 'Make it yours']] };
export function partsOf(u) {
  const ns = nodesOf(u), cut = PARTS[u.id] || (u.camp ? [] : PARTS.core), at = cut.map(([n]) => ns.findIndex(x => x.n === n)); if (!cut.length || at.some(i => i < 0)) return [];
  return cut.map(([, name], i) => { const of = ns.slice(at[i], at[i + 1]), id = n => u.id + '.' + n.n; return { name, of, done: of.filter(n => done(id(n))).length, left: of.filter(n => !done(id(n))).reduce((s, n) => { const r = stashed(id(n)); return s + stepsOf(n) * secs(u) / 60 * (r ? 1 - r.i / r.q.length : 1); }, 0) }; });
}
export const partNow = u => { const ps = partsOf(u), i = ps.findIndex(p => p.done < p.of.length); return i < 0 ? null : { ...ps[i], i, all: ps }; };
