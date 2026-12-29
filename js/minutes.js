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
export const stepsOf = n => n.q?.[0]?.type === 'begin' ? 14 : n.q?.length || n.len || STEPS_OF[n.type] || 10;
export const minutesOf = (u, n) => Math.max(1, Math.round(stepsOf(n) * secs(u) / 60));
// what a finished stop really took. Each one moves the average a quarter of the way; an odd one (left lying about, or tapped through) is held in bounds
export function tookMinutes(u, steps, ms) {
  if (!u || steps < 5) return; const s = Math.max(4, Math.min(40, ms / 1000 / steps)), k = kind(u), p = (state.pace ||= {})[k];
  state.pace[k] = p ? { s: +(p.s + (s - p.s) / 4).toFixed(1), n: p.n + 1 } : { s: +((FIRST[k] + s) / 2).toFixed(1), n: 1 }; save();
}
// a part starts at a stop and runs to the next part's first
export const PARTS = { b1: [['z0', 'The teahouse'], ['z4', 'The old gate'], ['z7', 'The way back'], ['z9', 'The evening']], b2: [['z1', 'On the train'], ['z4', 'Getting to know them'], ['z8', 'Not strangers now']], b3: [['z1', 'The empty map'], ['z4', 'Crossed threads'], ['z8', 'The whole wall']], t1u1: [['l1', 'The door opens'], ['t1', 'The wedding'], ['t2', 'Who called her name?']], core: [['l1', 'Meet the words'], ['t1', 'Go deeper'], ['t2', 'Make it yours']] };
export function partsOf(u) {
  const ns = nodesOf(u), cut = u.parts || PARTS[u.id] || (u.camp ? [] : PARTS.core), at = cut.map(([n]) => ns.findIndex(x => x.n === n)); if (!cut.length || at.some(i => i < 0)) return [];
  return cut.map(([, name], i) => { const of = ns.slice(at[i], at[i + 1]), id = n => u.id + '.' + n.n; return { name, of, done: of.filter(n => done(id(n))).length, left: of.filter(n => !done(id(n))).reduce((s, n) => { const r = stashed(id(n)); return s + stepsOf(n) * secs(u) / 60 * (r ? 1 - r.i / r.q.length : 1); }, 0) }; });
}
export const partNow = u => { const ps = partsOf(u), i = ps.findIndex(p => p.done < p.of.length); return i < 0 ? null : { ...ps[i], i, all: ps }; };
// the part a stop belongs to, with every stop still to do; a chapter without parts is one. A side stop belongs to none
export const partWith = (u, n) => (partsOf(u).length ? partsOf(u) : [{ name: u.en, of: nodesOf(u), left: nodesOf(u).filter(x => !done(u.id + '.' + x.n)).reduce((s, x) => s + stepsOf(x) * secs(u) / 60, 0) }]).find(p => p.of.some(x => x.n === n)) || null;
// how much of its part lies before a stop, and how much the stop is: the bar at the top runs on from one lesson to the next. Gone through again, it stands alone
export function stretch(u, n) {
  const p = !done(u.id + '.' + n) && partWith(u, n); if (!p) return [0, 1]; const sum = ns => ns.reduce((s, x) => s + stepsOf(x), 0), all = sum(p.of);
  return [sum(p.of.filter(x => done(u.id + '.' + x.n))) / all, sum(p.of.filter(x => x.n === n)) / all];
}
// what the learner does in a stop, for its button: its own words (act), those of the place it opens in, or by kind
const ACT = { lesson: 'Meet the words', listening: 'Listen', building: 'Build the lines', review: 'Mix them', talk: 'Tell them apart', writing: 'Write by hand', replies: 'Answer them', pictures: 'Say what you see', dialogue: 'Follow the talk', speaking: 'Say it aloud', story: 'Read the story', cards: 'Recall the words', characters: 'Look inside', grammar: 'Try the pattern', trail: 'Listen in' };
export const actOf = (u, n) => n.act || n.go || u.places?.[n.q?.find(s => s.type === 'arrive')?.n]?.go || ACT[n.type] || 'Start';
// minutes still to go in a stop: all of it, or what is left from the place that was kept
export const leftOf = (u, n) => { const r = stashed(u.id + '.' + n.n); return Math.max(1, Math.round(stepsOf(n) * secs(u) / 60 * (r ? 1 - r.i / r.q.length : 1))); };
