// Finding words, chapters and themes by what they mean, on the phone (Discover). "weddings" leads to Chapter 1, "technology" to 计算机 and 软件.
// data/topics.bin holds a short vector for every common English word, course word and chapter (tools/topics.py). No server is asked.
import { D } from './core.js';
let X = null, going = null;
const HAN = /[\u3400-\u9fff]/, bare = p => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const SMALL = new Set('a an the and or of to in on at for with about my your i me we you it is are be do how what learn words word chinese lesson course some new from'.split(' '));
export const ready = () => going ||= Promise.all([fetch('data/topics.json').then(r => r.json()), fetch('data/topics.bin').then(r => r.arrayBuffer())]).then(([m, b]) => {
  const a = new Int8Array(b), n = m.dim, row = i => a.subarray(i * n, i * n + n), [v, w] = m.n;
  X = { n, at: new Map(m.v.split(' ').map((t, i) => [t, i])), vocab: m.v.split(' '), en: i => row(i), word: new Map(m.k.map((k, i) => [k, row(v + i)])), unit: i => row(v + w + i) };
  return X;
}).catch(e => { going = null; throw e; });
const len = v => { let s = 0; for (const x of v) s += x * x; return Math.sqrt(s) || 1; };
const cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s / len(a) / len(b); };
// the word as typed, its plain form, then the closest spelling
function lookup(t) {
  const tries = [t, t.replace(/ies$/, 'y'), t.replace(/(es|s)$/, ''), t.replace(/s$/, ''), t.replace(/ing$/, ''), t.replace(/ing$/, 'e'), t.replace(/ed$/, ''), t.replace(/ed$/, 'e'), t.replace(/(.)\1ing$/, '$1')];
  for (const x of tries) if (x.length > 1 && X.at.has(x)) return X.at.get(x);
  if (t.length < 4) return -1;
  let best = -1, low = Math.max(1, Math.floor(t.length / 4)) + .5;
  X.vocab.forEach((v, i) => { if (Math.abs(v.length - t.length) > 2 || v[0] !== t[0]) return; const d = slip(t, v); if (d < low) { low = d; best = i; } });
  return best;
}
function slip(a, b) {   // how many letters differ
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; }
  return p[b.length];
}
const own = () => D.words.filter(w => !w.own);
const inGloss = (w, t) => (' ' + w.g.toLowerCase().replace(/[^a-z]+/g, ' ') + ' ').includes(' ' + t + ' ');
// the words typed that name a course word: written, in pinyin or by its meaning
export function exact(q) {
  const t = q.trim().toLowerCase(); if (!t) return [];
  if (HAN.test(t)) { const c = [...t].filter(x => HAN.test(x)).join(''); return own().map(w => [w.w === c ? 0 : w.w.includes(c) ? 1 : c.includes(w.w) && w.w.length > 1 ? 2 : 9, w]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].w.length - b[1].w.length).map(x => x[1]); }
  const p = bare(t), ts = t.split(/[^a-z]+/).filter(x => x.length > 1 && !SMALL.has(x)), one = x => x.replace(/s$/, '');
  return own().map(w => { const g = w.g.toLowerCase().replace(/\(.*?\)/g, '').split(/[;,]/).map(x => x.trim().replace(/^(to|a|an|the) /, ''));
    return [g[0] === t || g[0] === one(t) ? 0 : g.includes(t) || g.includes(one(t)) ? 1 : p.length > 2 && bare(w.p) === p ? 1.5 : ts.length && ts.every(x => inGloss(w, x) || inGloss(w, one(x))) ? 2 : p.length > 3 && t === p && bare(w.p).startsWith(p) ? 3 : 9, w]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
// vectors for what was typed; sure: every part of it was understood
function aim(q) {
  const t = q.trim().toLowerCase();
  if (HAN.test(t)) { const ws = exact(t).slice(0, 4); return { vs: ws.map(w => X.word.get(w.k)).filter(Boolean), sure: ws.length > 0 }; }
  const ts = [...new Set(t.split(/[^a-z]+/).filter(x => x.length > 1 && !SMALL.has(x)))], is = ts.map(lookup), ok = is.filter(i => i >= 0);
  if (ok.length) return { vs: ok.map(X.en), sure: ok.length === ts.length };
  const ws = exact(t).slice(0, 3); return { vs: ws.map(w => X.word.get(w.k)).filter(Boolean), sure: ws.length > 0 };
}
const near = (vs, v) => { const c = vs.map(x => cos(x, v)); return Math.max(...c) + .3 * c.reduce((a, b) => a + b, 0) / c.length; };
const LINK = /^(measure word|particle|\()/i;
// the course words nearest to a theme, best first -> { words, sure, good }. good: how many of them, from the front, truly belong to it.
// "coffee" is no word of the course and only a few drinks and foods are near it: sure is then false, and gas is not one of the good ones.
export async function themeWords(q, n = 40) {
  await ready(); const { vs, sure } = aim(q), ex = exact(q); if (!vs.length) return { words: ex.slice(0, n), sure: ex.length > 0, good: ex.length };
  const first = new Map(ex.map((w, i) => [w.k, .5 - Math.min(.3, i * .03)]));
  const rows = own().map(w => [near(vs, X.word.get(w.k) || vs[0]) + (first.get(w.k) || 0) - (LINK.test(w.g) ? .35 : 0), w]).sort((a, b) => b[0] - a[0]), best = rows[0][0], weak = !ex.length && best < .72, low = weak ? best * .8 : .5;
  return { sure: sure && !weak, words: rows.slice(0, n).map(x => x[1]), good: rows.filter(x => x[0] >= low).length };
}
// chapters for a word or a theme, best first. Never empty: when nothing was understood, sure is false and the course's own order answers.
// before the vectors are here (the first seconds of a first visit): the words typed, their chapters, and chapters whose name has it
export function plainly(q, n = 3) {
  if (X) return null; const t = q.trim().toLowerCase().replace(/s$/, ''), ws = exact(q), us = [...new Set([...D.units.filter(u => (t.length > 2 && u.en.toLowerCase().includes(t)) || (HAN.test(t) && u.zh.includes(t))), ...ws.map(w => D.unit[w.u])])].filter(Boolean).slice(0, n);
  return { ws: ws.slice(0, 3), units: us, hits: u => ws.filter(w => w.u === u.id).slice(0, 4) };
}
export async function chapters(q, n = 4) {
  await ready(); const { vs, sure } = aim(q), ex = exact(q).slice(0, 6), t = q.trim().toLowerCase().replace(/s$/, '');
  const th = vs.length ? await themeWords(q, 24) : null, top = th ? th.words.slice(0, th.good) : ex, pts = {}; top.forEach((w, i) => { pts[w.u] = (pts[w.u] || 0) + .09 * (1 - i / 30); }); ex.forEach((w, i) => { pts[w.u] = (pts[w.u] || 0) + (i ? .06 : .2); });
  const rows = D.units.map((u, i) => [(vs.length ? near(vs, X.unit(i)) : 0) + (pts[u.id] || 0) + (t.length > 2 && !HAN.test(t) && u.en.toLowerCase().includes(t) ? .4 : 0) + (HAN.test(t) && u.zh.includes(t) ? .4 : 0), u]).sort((a, b) => b[0] - a[0] || a[1].i - b[1].i);
  return { sure: sure || ex.length > 0, units: rows.filter(([p, u], i) => !i || p >= .5 || top.some(w => w.u === u.id)).slice(0, n).map(x => x[1]), hits: u => top.filter(w => w.u === u.id).slice(0, 4) };
}
// how well something with a name and words of its own (a made lesson or course) answers a search
export async function fits(q, items) {
  await ready(); const { vs } = aim(q), t = q.trim().toLowerCase().replace(/s$/, ''), ex = new Set(exact(q).slice(0, 8).map(w => w.k)), top = new Set((await themeWords(q, 30)).words.map(w => w.k));
  return items.map(it => { const ks = it.lessons.flatMap(l => l.words), hit = ks.filter(k => top.has(k)).length / Math.sqrt(ks.length || 1); return [hit * .5 + (ks.some(k => ex.has(k)) ? .5 : 0) + (`${it.name} ${it.about || ''}`.toLowerCase().includes(t) ? 1 : 0) + (vs.length ? .2 : 0), it]; }).filter(x => x[0] > .9).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
