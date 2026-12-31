// Study plans on the page: the offer after a date is set, today's goals (#plan.<date>), the words of the day (#plan.<date>.new),
// and the small card on Learn and Me. What a day asks for is worked out in js/plan.js. A plan lives in its date: state.dates[id].plan =
//   { on, pace, lv: the word level of an exam, from: the learner's level now, t0: first day, day: { k, goals, ok }, hist: { day: [done, of] }, tips: [], todo: [] }
// Words and phrases that are not in the course become cards of the learner's own, in a set named after the date, so they come back like any other word.
import { state, save, today } from './store.js';
import { A, K, dayTotal, isKnown } from './activity.js';
import { dayNum, numKey } from './streak.js';
import { read1 } from './audio.js';
import { icon } from './icons.js';
import { chime } from './sfx.js';
import { top } from './ui.js';
import { go } from './back.js';
import { $, $$, D, main, esc, seg, say, token, openSheet, closeSheet, dueCards, done } from './core.js';
import { startDeck } from './deck.js';
import { weekCard } from './week.js';
import { actions, DO } from './today.js';
import { current, made } from './paths.js';
import { nextStop } from './camp.js';
import { ownCards } from './sets.js';
import { loadLex, lexNow } from './cloud-lex.js';
import { dates, daysTo, title, holiday, put, dateSheet } from './calendar.js';
import { examOf, hskOf, isHsk } from './exams.js';
import { kindOf, shape, suggest, finalDays, nearLevel, festOf, tipsFor, phrasesFor, mainland, dayGoals, doneIn } from './plan.js';

const GB = (k, o = { day: 'numeric', month: 'long' }) => new Date(k + 'T12:00').toLocaleDateString('en-US', o);
const plural = (n, w) => `${n.toLocaleString('en')} ${w}${n === 1 ? '' : 's'}`;
const lvName = n => n === 7 ? 'HSK 7 to 9' : 'HSK ' + n;
const TOOL = { listen: ['Listening', 'headphones'], read: ['Reading', 'book'], speak: ['Speaking', 'speaking'], write: ['Writing', 'pencil'], tones: ['Tones', 'sound'], grammar: ['Patterns', 'list'] };
const midnight = k => new Date(k + 'T00:00').getTime();
let T = null, TP = null;
const loadTrip = () => TP ||= fetch('data/trip.json').then(r => { if (!r.ok) throw new Error('trip ' + r.status); return r.json(); }).then(t => T = t).catch(e => { TP = null; throw e; });
const ready = () => Promise.all([loadTrip(), loadLex()]);
const live = e => e.plan?.on && kindOf(e) && !e.gone;
export const plans = (now = today()) => dates().filter(e => live(e) && e.d >= now);

/* ---------- what there is to learn ---------- */
// how common a word is, commonest first. A single character counts as a little rarer than it looks: much of its use is inside other words.
const cost = w => (lexNow()?.get(w)?.c ?? 150) + (w.length === 1 ? 35 : 0);
const course = () => D.words.filter(w => !w.own);
const knows = (w, lv) => isKnown(K, w, lv === 7 ? '7-9' : String(lv));
// words of the levels above `from`, up to `lv`: the course's own cards for level 5, the official list for the others, commonest first
function wordsUpTo(from, lv) {
  const out = [];
  for (let l = from + 1; l <= lv; l++) {
    if (l === 5) out.push(...course().filter(w => !knows(w.w, 5)).map(w => ({ k: w.k, c: cost(w.w) })));
    else out.push(...[...lexNow().values()].filter(r => r.lv === l && !knows(r.w, l)).map(r => ({ k: '~w' + r.w, it: { id: 'w' + r.w, f: r.w, p: r.p, m: r.g }, c: cost(r.w) })).sort((a, b) => a.c - b.c));
  }
  return out;
}
const fest = e => e.kind === 'holiday' ? festOf(T, e, Array.from({ length: Math.min(20, Math.max(1, dayNum(e.to || e.d) - dayNum(e.d) + 1)) }, (_, i) => holiday(numKey(dayNum(e.d) + i))?.[0]).filter(Boolean)) : '';
const TRAVEL = [3, 6, 7];   // eating, transport, shopping: the course's units a traveler needs
function poolOf(e, plan) {
  if (kindOf(e) === 'exam') {
    const all = wordsUpTo(plan.from, plan.lv), days = daysTo(e.d, plan.t0 || today()), fits = shape({ kind: 'exam', days, left: all.length, pace: plan.pace }).all;
    return fits ? all : all.map((x, i) => [x, i]).sort((a, b) => a[0].c - b[0].c || a[1] - b[1]).map(x => x[0]);   // when not all fit, the commonest come first
  }
  const ph = phrasesFor(T, fest(e), plan.from).map(p => ({ k: '~p' + p.id, it: { id: 'p' + p.id, f: p.f, p: p.p, m: p.m } })), seen = new Set(ph.map(x => x.it.f));
  const more = plan.from < 4 ? wordsUpTo(plan.from, 3) : course().filter(w => TRAVEL.includes(w.th)).map(w => ({ k: w.k, c: cost(w.w) }));
  return [...ph, ...more.filter(x => !seen.has(x.it?.f)).sort((a, b) => a.c - b.c)];
}
// the day's own cards go into the plan's set, so that they can be reviewed now and later
function keepCards(e, items) {
  if (!items.length) return;
  const id = 'plan-' + e.id, s = state.sets[id] && !state.sets[id].gone ? state.sets[id] : state.sets[id] = { name: title(e), c: Date.now(), t: 0, items: [] }, has = new Set(s.items.map(i => i.id || i));
  s.items.push(...items.filter(i => !has.has(i.id))); s.t = Date.now(); ownCards();
}

/* ---------- today ---------- */
const toolCounts = () => { try { return JSON.parse(localStorage.getItem('pomron.tools') || '{}').n || {}; } catch { return {}; } };
const canType = k => { const w = D.byKey[k]?.w || ''; return w.length <= 6 && /^\p{Script=Han}+$/u.test(w); };
const met = pool => pool.filter(x => state.cards[x.k]).length;
// today's list is fixed when the day is first opened; it needs the word lists, so it is made once they are here
async function openDay(e) {
  const now = today(), plan = e.plan; if (plan.day?.k === now || daysTo(e.d) <= 0) return e;
  await ready();
  const pool = poolOf(e, plan), base = toolCounts(), by = new Map(pool.map(x => [x.k, x]));
  const goals = dayGoals({ e, plan, now, pool: pool.map(x => x.k), cards: state.cards, due: dueCards(), tips: kindOf(e) === 'exam' ? [] : tipsFor(T, e, fest(e)), todo: e.kind === 'trip' && mainland(e) ? T.todo : [], canType, dayStart: midnight(now) });
  for (const g of goals) if (g.tool) g.b = base[g.tool] || 0;
  keepCards(e, goals.filter(g => g.id === 'new').flatMap(g => g.ks.map(k => by.get(k)?.it).filter(Boolean)));
  return put({ ...state.dates[e.id], plan: { ...plan, day: { k: now, goals, ok: [] }, of: pool.length, met: met(pool) } });
}
function progress(e) {
  const d = e.plan.day; if (!d || d.k !== today()) return null;
  const start = midnight(d.k), n = toolCounts(), t = dayTotal(A, d.k)?.tl || {};
  const ctx = { cards: state.cards, dayStart: start, ok: d.ok, plan: e.plan, tool: (x, b) => Math.max((n[x] || 0) - b, t[x] || 0), lessons: Object.entries(state.done).filter(([id, v]) => id.includes('.') && !id.startsWith('rv.') && v?.t >= start).length };
  const rows = d.goals.map(g => ({ ...g, at: Math.min(g.n, doneIn(g, ctx)) }));
  return { rows, x: rows.filter(g => g.at >= g.n).length, n: rows.length, part: rows.reduce((a, g) => a + g.at / g.n, 0) / (rows.length || 1) };
}
// the day's result is kept once it changes; true the first time everything is ticked
function keepDay(e, p) {
  const h = e.plan.hist?.[e.plan.day.k]; if (h && h[0] === p.x && h[1] === p.n) return false;
  put({ ...e, plan: { ...e.plan, hist: { ...e.plan.hist, [e.plan.day.k]: [p.x, p.n] } } });
  return p.n > 0 && p.x === p.n && h?.[0] !== p.n;
}
const change = (id, f) => { const e = state.dates[id]; put({ ...e, plan: f(structuredClone(e.plan)) }); };
const tick = (id, gid) => change(id, p => { if (p.day && !p.day.ok.includes(gid)) p.day.ok.push(gid); return p; });

/* ---------- the pieces ---------- */
const ring = (part, inner, cls = '') => `<span class="pr ${cls}${part >= 1 ? ' full' : ''}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53"/><circle class="v" cx="60" cy="60" r="53" pathLength="100" style="--p:${(100 * Math.min(1, part)).toFixed(1)}"/></svg><span>${inner}</span></span>`;
const LABEL = {
  new: g => [g.what === 'words' ? `Learn ${plural(g.n, 'new word')}` : `${g.n} phrases and words`, 'plus'], review: g => [`Review ${plural(g.n, 'word')}`, 'cards'], check: () => ['Check this week’s words', 'target'],
  lesson: () => ['Finish 1 lesson', 'learn'], ear: () => ['Understand them by ear', 'headphones'], say: () => ['Say them from memory', 'speaking'],
};
const label = g => {
  if (g.tip) { const t = findTip(g.tip); return [t ? t.h : 'One custom', 'flag']; }
  if (g.todo) return [T?.todo.find(t => t.id === g.todo)?.t || 'Get ready', 'check'];
  if (g.tool) return TOOL[g.tool];
  if (g.id === 'new' && g.what === 'phrases' && g.ks.every(k => k.startsWith('~p'))) return [`Learn ${g.n} phrases`, 'plus'];
  return LABEL[g.id](g);
};
const findTip = id => T && (T.tips.find(t => t.id === id) || Object.values(T.fest).flatMap(f => f.tips).find(t => t.id === id));

/* ---------- Me: every date ahead once, with today's part of its plan ---------- */
export function datesList(again = () => {}) {
  const now = today(), list = dates().filter(e => (e.to || e.d) >= now).slice(0, 4), due = [];
  const html = list.map(e => {
    const n = daysTo(e.d), on = !!e.plan?.on && kindOf(e) && n > 0, p = on ? progress(e) : null; if (on && !p) due.push(openDay(e)); const next = p?.rows.find(g => g.at < g.n); if (next && (next.tip || next.todo) && !T) due.push(loadTrip());
    const day = GB(e.d, { weekday: 'short', day: 'numeric', month: 'short' }) + (e.to && e.to > e.d ? ' to ' + GB(e.to, { day: 'numeric', month: 'short' }) : ''), face = on ? ring(p?.part || 0, p ? p.x === p.n && p.n ? icon('check') : `<b class="num">${p.x}/${p.n}</b>` : '', 's') : `<i class="sq">${icon(e.kind === 'exam' ? 'target' : e.kind === 'trip' ? 'flag' : 'calendar')}</i>`;
    const inner = `${face}<span><b>${esc(title(e))}</b><small>${on ? next ? esc(label(next)[0]) : p ? 'Today is done' : ' ' : day}</small></span><em class="mdays"><b class="num">${n > 0 ? n : ''}</b><small>${n > 0 ? n === 1 ? 'day' : 'days' : n === 0 ? 'Today' : 'Now'}</small></em>`;
    return `<li>${on ? `<a href="#plan.${e.id}">${inner}</a>` : `<button data-date="${e.id}">${inner}</button>`}</li>`; }).join('');
  if (due.length) Promise.all(due).then(again, () => {}); return html;
}
/* ---------- the card on Learn ---------- */
export const planCard = (day = true) => D.words.length ? (day ? weekCard() : '') + plans().slice(0, 3).map(oneCard).join('') + unplanned().map(askCard).join('') : '';
// a date ahead that was never asked about gets a card of its own, until it is answered either way
const unplanned = () => Object.values(state.dates).filter(e => e && e.d && !e.x && !e.gone && kindOf(e) && !e.plan && daysTo(e.d) > 0).sort((a, b) => a.d < b.d ? -1 : 1).slice(0, 1);
const askCard = e => { const n = daysTo(e.d); return `<button class="card planc pask" data-ask="${e.id}"><i class="sq">${icon(kindOf(e) === 'exam' ? 'target' : kindOf(e) === 'trip' ? 'flag' : 'calendar')}</i><span class="pc"><b>${esc(title(e))}</b><small>Make a study plan</small></span><span class="pd"><b class="num">${n}</b><small>${n === 1 ? 'day' : 'days'}</small></span></button>`; };
document.addEventListener('click', ev => { const b = ev.target.closest?.('[data-ask]'), e = b && state.dates[b.dataset.ask]; if (e) offerPlan(e, () => { if (state.dates[e.id]?.plan) $$(`[data-ask="${e.id}"]`).forEach(x => x.remove()); }); });
function oneCard(e) {
  const mine = () => $$(`.planc[href="#plan.${e.id}"]`);
  const p = progress(e), n = daysTo(e.d);
  if (!p && n > 0) openDay(e).then(f => mine().forEach(c => { const t = document.createElement('template'); t.innerHTML = oneCard(f); c.replaceWith(t.content); })).catch(() => {});
  const next = p?.rows.find(g => g.at < g.n);
  if (next && (next.tip || next.todo) && !T) loadTrip().then(() => mine().forEach(c => { c.querySelector('small').textContent = label(next)[0]; })).catch(() => {});
  return `<a class="card planc" href="#plan.${e.id}">${ring(p?.part || 0, p ? p.x === p.n && p.n ? icon('check') : `<b class="num">${p.x}/${p.n}</b>` : '', 's')}<span class="pc"><b>${esc(title(e))}</b><small>${n <= 0 ? 'Today' : p && !next ? 'Today is done' : next ? esc(label(next)[0]) : ' '}</small></span><span class="pd"><b class="num">${n > 0 ? n : ''}</b>${n > 0 ? `<small>${n === 1 ? 'day' : 'days'}</small>` : ''}</span></a>`;
}

// today's three actions (js/today.js), from the course and the nearest date. again() is called when the date's own list has had to be made first
export function todays(again) {
  const e = plans().find(x => daysTo(x.d) > 0), p = e && progress(e), now = today(), c = current(), t = dayTotal(A, now) || {}, late = () => again && again();
  if (e && !p) openDay(e).then(late).catch(() => {}); else if (p?.rows.some(g => g.tip || g.todo) && !T) loadTrip().then(late).catch(() => {});
  const start = midnight(now), due = dueCards().length;
  const rows = p ? p.rows.map((g, i) => { const [name, ic] = g.tool && DO[g.tool] || label(g); return { t: name, ic, n: g.n, at: g.at, i, href: '#plan.' + e.id }; }).filter(g => g.t && g.n) : [];
  const stops = Object.entries(state.done).filter(([id, v]) => id.includes('.') && !id.startsWith('rv.') && v?.t >= start).length, nx = nextStop();
  const got = actions({ course: c.id, live: made(c) && !!(nx || stops), plan: rows.sort((a, b) => (a.at >= a.n) - (b.at >= b.n)), due, reviewed: (t.rv || []).reduce((a, b) => a + b, 0), stops, tools: t.tl || {}, day: dayNum(now) });
  if (!made(c) && !state.done['first.' + c.id]) { got.unshift({ id: 'first', t: 'Start first lesson', ic: 'learn', n: 1, at: 0, href: '#first.' + c.id }); got.length = Math.min(3, got.length); }   // a course still being made has one lesson, and it comes first
  return got.map(a => a.id === 'stop' ? { ...a, href: nx ? '#' + nx : '#learn' } : a);
}

/* ---------- the plan's own page ---------- */
export function planPage(rest = '') {
  const [id, sub] = rest.split('.'), e = id ? state.dates[id] : plans()[0];
  // no plan: Me, where dates live. Asked for by itself, the sheet that adds one opens there at once
  if (!e || !live(e)) { main.innerHTML = ''; return void setTimeout(() => { go('me', { back: true }); if (!id) setTimeout(() => $('.mdate')?.click(), 160); }, 0); }   // a beat: a sheet is closed while history is still being put in order
  const was = location.hash, still = () => location.hash === was;
  if (e.plan.day?.k !== today() && daysTo(e.d) > 0 || !T) {
    main.innerHTML = `<div class="page subp planpg">${top(title(e), { back: '#me' })}</div>`;
    return void openDay(e).then(ready).then(() => still() && planPage(rest)).catch(() => { if (still()) { $('.planpg').insertAdjacentHTML('beforeend', '<div class="card tfail"><p>The plan did not load. Check your connection.</p><button class="btn small">Try again</button></div>'); $('.tfail .btn').onclick = () => planPage(rest); } });
  }
  return sub === 'new' ? newWords(e) : dayPage(e);
}
function dayPage(e) {
  const n = daysTo(e.d), p = progress(e), plan = e.plan, now = today(), won = p && keepDay(e, p), h = state.dates[e.id].plan.hist || {}, t0 = dayNum(plan.t0), nth = dayNum(now) - t0 + 1, whole = dayNum(e.d) - t0;
  const exam = kindOf(e) === 'exam', fin = finalDays(whole), last = numKey(dayNum(e.d) - fin), inFinal = now >= last, pool = poolOf(e, plan), m = met(pool), aim = exam ? Math.min(pool.length, Math.max(m, shape({ kind: 'exam', days: Math.max(1, n), left: pool.length - m, met: m, pace: plan.pace }).covers + m)) : 0;
  const from = Math.max(t0, dayNum(now) - 3), week = Array.from({ length: 7 }, (_, i) => numKey(from + i)).filter(k => k <= e.d);
  main.innerHTML = `<div class="page subp planpg${won ? ' won' : ''}">${top(title(e), { back: '#me', right: `<button class="ib pdate" aria-label="Change the date">${icon('calendar')}</button><button class="ib pedit" aria-label="Change the plan">${icon('gear')}</button>` })}
    <section class="plhero">${ring(p?.part || (n <= 0 ? 1 : 0), n > 0 ? `<b class="num">${n}</b><small>${n === 1 ? 'day to go' : 'days to go'}</small>` : `<b class="ptd">Today</b>`)}
      <div class="pway" role="img" aria-label="Day ${nth} of ${whole}. New ${exam ? 'words' : 'phrases'} until ${GB(last)}, then review only"><i style="--w:${whole - fin};--p:${Math.min(1, (nth - 1) / Math.max(1, whole - fin))}"></i>${fin ? `<i style="--w:${fin};--p:${inFinal ? Math.min(1, (dayNum(now) - dayNum(last) + 1) / fin) : 0}"></i>` : ''}</div>
      <div class="pwayl" style="--a:${whole - fin};--b:${fin || 0}"><span${inFinal ? '' : ' class="on"'}>${exam ? 'Learn' : 'Get ready'}</span>${fin ? `<span${inFinal ? ' class="on"' : ''}>${inFinal ? 'Final review' : 'Review from ' + GB(last, { day: 'numeric', month: 'short' })}</span>` : ''}</div></section>
    <div class="pweek">${week.map(k => { const r = h[k], f = r && r[0] >= r[1] && r[1]; return `<span class="${k === now ? 'now' : k > now ? 'later' : ''}${f ? ' full' : ''}" role="img" aria-label="${GB(k)}${r ? `, ${r[0]} of ${r[1]} goals` : ''}"><small>${GB(k, { weekday: 'narrow' })}</small><i style="--p:${r ? 100 * r[0] / r[1] : 0}">${f ? icon('check') : `<b class="num">${+k.slice(8)}</b>`}</i></span>`; }).join('')}</div>
    ${n > 0 && p.x < p.n ? `<button class="btn main wide plday">${p.part ? 'Continue' : 'Start'}</button>` : ''}
    ${n > 0 ? `<div class="hrow"><h3>${p.n && p.x === p.n ? `Day ${nth} done` : 'Today'}</h3><span class="num">${p.x} of ${p.n}</span></div>
    <ul class="nodes goals">${p.rows.map((g, i) => { const [t, ic] = label(g), ok = g.at >= g.n; return `<li class="${ok ? 'ok' : ''}"><button data-g="${i}"><i class="sq">${icon(ic)}</i><span><b>${esc(t)}</b>${g.n > 1 ? `<i class="bar" aria-hidden="true"><i style="width:${100 * g.at / g.n}%"></i></i>` : ''}</span>${g.n > 1 && !ok ? `<em class="num">${g.at} of ${g.n}</em>` : ''}<i class="gt" role="img" aria-label="${ok ? 'Done' : 'To do'}">${icon('check')}</i></button></li>`; }).join('')}</ul>` : ''}
    ${exam ? `<div class="hrow"><h3>Words</h3><span class="num">${m.toLocaleString('en')} of ${aim.toLocaleString('en')}</span></div><div class="bar pbar"><i style="width:${aim ? 100 * m / aim : 0}%"></i></div>` : ''}
    ${state.sets['plan-' + e.id]?.items?.length ? `<a class="btn wide pset" href="#set.plan-${e.id}">${icon('cards')}${exam ? 'Words so far' : 'All phrases so far'}</a>` : ''}</div>`;
  if (won) { chime('done'); navigator.vibrate?.([12, 60, 18]); }
  $('.pdate').onclick = () => dateSheet({ id: e.id }, () => { if (state.dates[e.id]?.gone) go('me'); else planPage(e.id); });
  $('.pedit').onclick = () => offerPlan(state.dates[e.id], () => planPage(e.id));
  if ($('.plday')) $('.plday').onclick = () => open(state.dates[e.id], p.rows.find(g => g.at < g.n));
  if ($('.goals')) $('.goals').onclick = ev => { const b = ev.target.closest('[data-g]'); if (b) open(state.dates[e.id], p.rows[+b.dataset.g]); };
}
const ORDER = id => ({ check: { mode: 'type' }, ear: { mode: 'ear' }, say: { mode: 'recall' } })[id] || {};
function open(e, g) {
  const here = 'plan.' + e.id;
  if (g.id === 'new') return void (location.hash = here + '.new');
  if (g.id === 'lesson') { const n = nextStop(); return void (location.hash = n || 'learn'); }
  if (g.tool) return void (location.hash = 'tools.' + g.tool);
  if (g.tip) { const t = findTip(g.tip); chime('tap'); openSheet(`<h1 class="mid">${esc(t.h)}</h1><p class="ptip">${esc(t.p)}</p><button class="btn main wide">Got it</button>`).querySelector('.btn').onclick = () => { closeSheet(); change(e.id, p => ({ ...p, tips: [...new Set([...(p.tips || []), g.tip])] })); chime('yes'); planPage(e.id); }; return; }
  if (g.todo) {
    const t = T.todo.find(x => x.id === g.todo), ok = (e.plan.todo || []).includes(g.todo);
    const s = openSheet(`<h1 class="mid">${esc(t.t)}</h1>${t.go ? `<a class="btn wide" href="#${t.go}">How</a>` : ''}<button class="btn main wide pdone">${ok ? 'Not done yet' : 'Done'}</button>`);
    $('.pdone', s).onclick = () => { closeSheet(); change(e.id, p => ({ ...p, todo: ok ? p.todo.filter(x => x !== g.todo) : [...(p.todo || []), g.todo] })); chime('yes'); planPage(e.id); }; return;
  }
  const left = g.id === 'review' ? g.ks.filter(k => !(state.cards[k]?.t >= midnight(today()))) : g.ks, ks = (left.length ? left : g.ks).filter(k => D.byKey[k]);
  startDeck(ks, { ...ORDER(g.id), after: () => { if (g.id !== 'review') tick(e.id, g.id); } });
}
// the day's new words: read and hear them first, then find out which stayed
function newWords(e) {
  const g = e.plan.day?.goals.find(x => x.id === 'new'); if (!g) return dayPage(e);
  const all = g.ks.map(k => D.byKey[k]).filter(Boolean), left = g.ks.filter(k => !state.cards[k] && D.byKey[k]), go = (left.length ? left : g.ks.filter(k => D.byKey[k])).slice(0, 20), ws = go.map(k => D.byKey[k]);   // twenty at a time
  main.innerHTML = `<div class="page subp planpg pnew">${top(all.length > 20 ? `${all.length - left.length} of ${all.length}` : label(g)[0], { back: '#plan.' + e.id })}<ul class="plist">${ws.map(w => `<li${state.cards[w.k] ? ' class="ok"' : ''}><span><b lang="zh-CN">${esc(w.w)}</b><small>${esc(w.p)}</small><em>${esc(w.g)}</em></span>${say(read1(w.w, w.p))}</li>`).join('')}</ul>
    <footer class="pf glass one"><button class="btn main begin">Practice ${go.length}</button></footer></div>`;
  $('.begin').onclick = () => startDeck(go);
}

/* ---------- the offer ---------- */
// Asked once for every new date; opened again from the plan's page or the date's own sheet, where it also stops the plan.
let lexed = false;
export async function offerPlan(e, after) {
  const kind = kindOf(e), days = daysTo(e.d), old = e.plan?.on ? e.plan : null; if (!kind || days <= 0) return;
  const head = `<p class="pbig"><b class="num">${days}</b><span>${days === 1 ? 'day' : 'days'} to<br><strong>${esc(title(e))}</strong></span></p>`;
  // the offer is there at once; the word lists it counts with may take a moment on a slow line, and can be asked for again
  if (!T || !lexed) {
    const w = openSheet(`<div class="poffer pwait">${head}</div>`, 'plansheet'), here = () => w.open && $('.pwait', w);
    try { await ready(); lexed = true; } catch { if (here()) { here().insertAdjacentHTML('beforeend', '<div class="card tfail"><p>The plan did not load. Check your connection.</p><button class="btn small">Try again</button></div>'); $('.tfail .btn', w).onclick = () => offerPlan(e, after); } return; }
    if (!here()) return;
  }
  const ex = kind === 'exam' ? examOf(e) : '', ownLv = kind === 'exam' && !isHsk(ex), known = [1, 2, 3, 4, 5, 6].filter(l => K.lv[l] > 0).pop() || 0;
  const pl = { lv: kind === 'exam' ? old?.lv || hskOf(ex) || nearLevel(ex) : 0, t0: today(), ...(old ? { t0: old.t0 } : {}) }; pl.from = old?.from ?? (known || (kind === 'exam' ? pl.lv - 1 : 4)); if (kind === 'exam') pl.from = Math.min(pl.from, pl.lv - 1);
  const count = () => poolOf(e, { ...pl, pace: 'full' }).filter(x => !state.cards[x.k]).length;
  let left = count(); pl.pace = old?.pace || suggest(kind);
  const chips = (name, list, now) => `<div class="pchips" role="group" data-c="${name}">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === now}">${t}</button>`).join('')}</div>`;
  const s = openSheet(`<div class="poffer">${head}
    <h3>Your level now</h3>${kind === 'exam' ? '<div class="pfrom"></div>' : chips('from', [[0, 'New'], [2, 'HSK 1 or 2'], [4, 'HSK 3 or 4'], [5, 'HSK 5 or above']], pl.from >= 5 ? 5 : pl.from >= 3 ? 4 : pl.from >= 1 ? 2 : 0)}
    ${ownLv ? `<h3>Words up to</h3>${chips('lv', [1, 2, 3, 4, 5, 6].map(l => [l, 'HSK ' + l]), pl.lv)}` : ''}
    <h3>${kind === 'exam' ? 'Words' : 'Pace'}</h3>${seg('Pace', 'ppace', kind === 'exam' ? [['light', 'Core'], ['steady', 'Most'], ['full', 'All']] : [['light', 'Light'], ['steady', 'Steady'], ['full', 'Full']], pl.pace)}
    <ul class="pday"></ul><button class="btn main wide pgo">${old ? 'Save' : 'Start the plan'}</button><button class="btn ${old ? 'del' : 'soft'} wide pno">${old ? 'Stop the plan' : 'Not now'}</button></div>`, 'plansheet');
  const draw = () => {
    const q = shape({ kind, days, left, pace: pl.pace }) , li = (ic, t, r = '') => `<li>${icon(ic)}<span>${t}</span>${r ? `<em class="num">${r}</em>` : ''}</li>`;
    if ($('.pfrom', s)) $('.pfrom', s).innerHTML = chips('from', [[0, 'New'], ...[1, 2, 3, 4, 5, 6].filter(l => l < pl.lv).map(l => [l, 'HSK ' + l])], pl.from);
    $$('[data-o=ppace] button', s).forEach((b, i) => { const on = b.dataset.v === pl.pace; b.setAttribute('aria-pressed', on); if (on) b.parentNode.style.setProperty('--i', i); });
    $('.pday', s).innerHTML = (kind === 'exam' ? [
      q.perDay ? li('plus', `${plural(q.perDay, 'new word')} a day`, q.all ? `all ${left.toLocaleString('en')}` : `${q.covers.toLocaleString('en')} of ${left.toLocaleString('en')}`) : '']
      : [li('plus', kind === 'trip' ? `${q.perDay} phrases a day, vital ones first` : `${q.perDay} phrases a day`), li('flag', kind === 'trip' && e.place ? `One custom of ${esc(e.place)} a day` : 'One custom a day'), kind === 'trip' && mainland(e) ? li('check', 'One thing to get ready') : '', li('cards', 'Reviews', q.reviews ? `about ${Math.min(40, q.reviews)}` : '')])
      .join('') + li('clock', `About ${q.minutes < 90 ? `${q.minutes} minutes` : `${Math.round(q.minutes / 30) / 2} hours`} a day`);
  };
  s.querySelector('.poffer').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const c = b.closest('[data-c]')?.dataset.c;
    if (c) { pl[c] = +b.dataset.v; if (c === 'lv') pl.from = Math.min(pl.from, pl.lv - 1); $$(`[data-c=${c}] button`, s).forEach(x => x.setAttribute('aria-pressed', x === b)); left = count(); chime('tap'); return draw(); }
    if (b.closest('[data-o=ppace]')) { pl.pace = b.dataset.v; return draw(); }
    const now = state.dates[e.id];
    if (b.matches('.pgo')) { const p = { hist: {}, tips: [], todo: [], ...(now.plan || {}), ...pl, on: 1 }; if (!old || old.pace !== pl.pace || old.from !== pl.from || old.lv !== pl.lv) p.day = null; if (!old) { p.t0 = today(); p.hist = {}; } put({ ...now, plan: p }); closeSheet(); after?.(); if (!old) { chime('done'); location.hash = 'plan.' + e.id; } }
    if (b.matches('.pno')) { put({ ...now, plan: { ...(now.plan || {}), on: 0 } }); closeSheet(); after?.(); if (old) location.hash = 'me'; }
  };
  draw();
}
