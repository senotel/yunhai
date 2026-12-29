// What stands between the lessons of a chapter, worked out from the course and from what this learner really did. No page here and nothing
// drawn: tested in node (tests/flow.test.js). js/player.js shows it at the end of a part, js/path.js on Learn.
import { built } from './forget.js';
const text = s => s.t.join(''), word = t => /[\p{L}\p{N}]/u.test(t), 
  zh = l => l.map(x => x?.t ? { s: x, en: '' } : x).filter((x, i, a) => x?.s?.t && a.findIndex(y => y?.s?.t && text(y.s) === text(x.s)) === i);
const camp = n => (n.q || []).filter(s => /^(speak|order|mist)$/.test(s.type) && s.s?.t).map(s => s.s);

/* ---------- the line a stop is there for ---------- */
// u: the chapter as Learn knows it; unit: the same one with its texts (HSK 5, once they are there). A stop may bring its own: n.line, a sentence or
// the key of one of the chapter's lines. hide: the word that is still in the mist, one the stop teaches where it teaches one
const fits = s => s?.t && text(s).length <= 18;
export function lineFor(u, n, { unit, byKey = {} } = {}) {
  const own = n.line?.t ? n.line : u.lines?.[n.line], at = +n.n?.slice(1) - 1, ws = unit?.lessons || [], of = k => byKey[k]?.s, open = unit?.open || [];
  const some = (i, from = 0) => { const l = (ws[i]?.words || []).map(of).filter(fits); return l[from % l.length]; };
  const less = i => fits(open[i]?.s) ? open[i].s : some(i);
  const s = own || (n.q ? camp(n).at(-1) || of(n.q.find(x => x.k)?.k) : /^[lp]\d/.test(n.n) ? n.n[0] === 'l' ? less(at) : some(at) : /^[rg]\d/.test(n.n) ? some(at, 2) : n.n === 'd' ? unit?.dialogues?.[0]?.l[0]?.s : n.n === 'k' ? some(3, 1) : n.n === 'x1' ? unit?.pics?.flat()[1]?.s : null);
  if (!fits(s)) return null; const new1 = new Set([...(n.q || []).filter(x => x.type === 'word').map(x => byKey[x.k]?.w), ...(/^l\d/.test(n.n) ? ws[at]?.words || [] : []).map(k => byKey[k]?.w)]);
  let hide = s.t.findIndex(t => new1.has(t)); if (hide < 0 && s.i >= 0) hide = s.i; if (hide < 0) s.t.forEach((t, i) => { if (word(t) && (hide < 0 || t.length >= s.t[hide].length)) hide = i; });
  return { s, hide };
}
/* ---------- what can be said now ---------- */
// The lines of some stops, [{ s, en }]. Written in the data (can: on a stop, or on the chapter under the stop's key; a plain list on the chapter is
// for its end). Otherwise the lines the learner built and said there
export function canOf(u, ns, { unit, byKey = {}, whole = false } = {}) {
  const listed = [unit?.can, u.can].find(Array.isArray), own = whole && listed || ns.flatMap(n => n.can || unit?.can?.[n.n] || u.can?.[n.n] || []); if (own.length) return zh(own).slice(0, 5);
  const said = ns.flatMap(n => n.q ? camp(n).slice(-1) : n.n[0] === 'l' ? [unit?.open?.[+n.n[1] - 1]?.s || byKey[unit?.lessons?.[+n.n[1] - 1]?.words[0]]?.s] : n.n === 'd' ? (unit?.dialogues || []).slice(0, 2).flatMap(d => d.l.filter(l => l.w === d.me).slice(1, 2).map(l => l.s)) : []);
  const all = zh(said.map(s => ({ s, en: '' }))), most = 3; if (all.length <= most) return all;
  return Array.from({ length: most }, (_, i) => all[Math.round((all.length - 1) * i / (most - 1))]);   // spread over the whole way, the last one always
}

/* ---------- one true change ---------- */
const DAY = 864e5, day = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
// "on Tuesday", "yesterday", "earlier": when something was, the way one says it
export const when = (t, now = Date.now()) => { const n = Math.round((day(now) - day(t)) / DAY); return n < 1 ? 'earlier' : n < 2 ? 'yesterday' : n < 7 ? 'on ' + new Date(t).toLocaleDateString('en-US', { weekday: 'long' }) : 'on ' + new Date(t).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); };
const asked = r => r[4] !== 'lesson' && r[4] !== 'card', FAST = .6;
// The learner against their own past, from the review log (js/forget.js says what a row holds). First a word that was missed the time before and is
// right since; otherwise the same question answered in well under the time it took at first. Nothing true: null
export function gainOf(log, since, has = () => true) {
  const by = {}; for (const r of log) if (asked(r) && has(r[0])) (by[r[0]] ||= []).push(r); let back = null, fast = null;
  for (const [k, rs] of Object.entries(by)) {
    const z = rs.at(-1), p = rs.at(-2); if (!p || z[1] < since || z[2] < 2) continue; const n = rs.filter(r => r[2] === 1).length;
    if (p[2] === 1 && !(z[7] & 3) && (!back || n > back.n)) back = { kind: 'back', k, t: p[1], n };
    const a = rs.find(r => r[4] === z[4]); if (a !== z && a[2] > 1 && a[5] >= 3 && a[5] < 60 && z[5] > .3 && z[5] <= a[5] * FAST && (!fast || z[5] / a[5] < fast.b / fast.a)) fast = { kind: 'fast', k, a: a[5], b: z[5] };
  }
  return back || fast;
}
// What is worth a word after a right answer: only what is true of this learner and could not be taken for granted. Otherwise nothing.
// rows: this word's rows from the log. was: how it went earlier in this lesson, { miss, made }. told: what was already said in it
export function noteOf({ again, also, rows = [], form, sec, flags = 0, was, told = [] }, now = Date.now()) {
  if (also) return ['also', 'Another right way to say it']; if (again) return ['again', 'Missed before, right now'];
  const rs = rows.filter(asked), z = rs.at(-1), a = rs.find(r => r[4] === form); if (flags & 27 || was?.miss) return null;
  if (z?.[2] === 1 && !was) return ['back', `You missed this ${when(z[1], now)}. Not now`];
  if (/^(type|spell)$/.test(form) && !flags && !was?.made && rs.length && !rs.some(built) && !told.includes('mind')) return ['mind', 'From memory, for the first time'];
  if (a && a[2] > 1 && a[5] >= 4 && a[5] < 60 && sec > .3 && sec <= a[5] / 2 && !told.includes('fast')) return ['fast', `${sec.toFixed(1)} s. The first time took you ${a[5].toFixed(1)}`];
  return null;
}

/* ---------- the time it really took ---------- */
// yunhai.took: { stop: [milliseconds at it, when it was begun] }, the last time through. Kept on this phone only
const KEY = 'yunhai.took', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export function took(id, ms, from) { const o = read(); o[id] = [Math.round(ms), from]; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* storage may be blocked */ } }
// some stops together: { ms, from }, or null when one of them was not measured
export function tookAll(ids, epoch = 0, o = read()) { const r = ids.map(i => o[i]); return ids.length && r.every(x => x && x[1] > epoch) ? { ms: r.reduce((a, x) => a + x[0], 0), from: Math.min(...r.map(x => x[1])) } : null; }
export const long = ms => { const m = Math.round(ms / 6e4); return m < 1 ? 'less than a minute' : m === 1 ? '1 minute' : m < 60 ? m + ' minutes' : `${m / 60 | 0} h ${m % 60} min`; };
