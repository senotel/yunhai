// The Progress tab (#progress) and "Words I already know" (#progress.known). Every figure is read from what was really done:
// the saved state, the activity record (js/activity.js) and the official word list (content/hsk2026.tsv). Charts are drawn here, by us.
import { state } from './store.js';
import { A, K, days, sum, skill, span, dayKey, isKnown, startActivity } from './activity.js';
import { nextCard, reviewWays, monthOpen, monthPicks } from './week.js';
import { replayWaiting, replayStats, lastMonth, monthOf, nextOpens } from './replay-data.js';
import { streaks, dayNum, numKey } from './streak.js';
import { course as road, left as campUnits, allWords } from './camp.js';
import { remembered } from './memory.js';
import { icon } from './icons.js';
import { show, bdg, cause } from './tab-badge.js';
import { top, snack } from './ui.js';
import { thenCard } from './then.js';
import { outCard } from './out.js';
import { $, $$, D, main, esc, nodeIds, done, xp } from './core.js';

startActivity(state);
const plural = (n, w, ws = w + 's') => `${n.toLocaleString()} ${n === 1 ? w : ws}`;
const GB = (k, o) => new Date(k + 'T12:00').toLocaleDateString('en-US', o);
export { replayWaiting };

/* ---------- the official list ---------- */
// HSK 3.0 word list: one level per word (its lowest), in the list's own order. LV: the levels as the learner reads them.
export const LV = [['1', 'HSK 1'], ['2', 'HSK 2'], ['3', 'HSK 3'], ['4', 'HSK 4'], ['5', 'HSK 5'], ['6', 'HSK 6'], ['7-9', 'HSK 7 to 9']];
let H = null, hP = null;
const bare = p => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/gi, '').toLowerCase();
// data/hsk.json (tools/hsk_pack.py): { level: "word word" }, each word once at its lowest level. Pinyin (data/hskp.json) comes only for the search.
// entries a level has in the dictionary (js/dictionary.js): a word with two readings is two entries, and both pages say the same number
export const ENTRIES = { 1: 300, 2: 198, 3: 497, 4: 997, 5: 1591, 6: 1792, '7-9': 5584 };
export function parseHsk(words, pins = null) {
  const level = new Map(), rows = [], by = {};
  for (const [lv] of LV) { const ws = (words[lv] || '').split(' ').filter(Boolean), ps = pins?.[lv]?.split('|') || []; by[lv] = ws; ws.forEach((w, i) => { level.set(w, lv); rows.push({ w, lv, p: ps[i] || '', b: bare(ps[i] || '') }); }); }
  return { level, rows, by, pinyin: !!pins };
}
const getJ = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const hsk = () => hP ||= getJ('data/hsk.json').then(d => H = parseHsk(d)).catch(e => { hP = null; throw e; });

/* ---------- vocabulary ---------- */
// A word counts once it has been recalled in a lesson or on a card (a card with one successful day), or the learner added it.
const learned = () => new Set(allWords().filter(w => (state.cards[w.k]?.g || 0) >= 1).map(w => w.w));
// skip: words to leave out (those first met in a given month, for "where you stood before")
export function vocab(skip = null, before = Infinity) {
  const mine = learned(), k = { ...K, lv: Object.fromEntries(Object.entries(K.lv).filter(([, t]) => Math.abs(t) < before)), w: Object.fromEntries(Object.entries(K.w).filter(([, t]) => Math.abs(t) < before)) };
  if (skip) for (const w of skip) mine.delete(w);
  const all = new Set(mine); let added = 0;
  if (H) for (const r of H.rows) { if (isKnown(k, r.w, r.lv) && !all.has(r.w)) { all.add(r.w); added++; } }
  for (const [w, t] of Object.entries(k.w)) if (t > 0 && !all.has(w)) { all.add(w); added++; }
  const per = LV.map(([lv, name]) => { const ws = H?.by[lv] || [], m = ws.filter(w => all.has(w)).length, of = ENTRIES[lv] || ws.length, n = m === ws.length ? of : m; return { lv, name, n, of, pct: ws.length ? n / ws.length : 0 }; });
  // the level being worked on: the first one not yet nine tenths known
  const at = per.find(p => p.pct < .9) || per[per.length - 1];
  return { total: all.size, here: mine.size, added, per, at: [at.lv, Math.round(100 * at.pct)] };
}

/* ---------- small charts ---------- */
const ring = (p, label) => `<svg class="pg-ring" viewBox="0 0 120 120" role="img" aria-label="${label}"><circle cx="60" cy="60" r="52"/><circle class="v" cx="60" cy="60" r="52" pathLength="100" style="--p:${Math.max(0, Math.min(100, p))}"/></svg>`;
// a week of days as bars: [{ k, v, est }]
const weekBars = (rows, unit) => { const max = Math.max(1, ...rows.map(r => r.v)); return `<div class="pg-week">${rows.map((r, i) => `<div class="${r.v ? '' : 'nil'}${r.now ? ' now' : ''}${r.later ? ' later' : ''}${r.est ? ' est' : ''}" style="--h:${(r.v / max).toFixed(3)};--k:${i}" role="img" aria-label="${GB(r.k, { weekday: 'long' })}, ${r.v} ${unit}"><b class="num">${r.v || ''}</b><i></i><span>${'MTWTFSS'[i]}</span></div>`).join('')}</div>`; };
// a trend of percentages over the last weeks: a line with its last point marked; gaps where there was nothing to measure
function trend(vals, label) {
  const pts = vals.map((v, i) => v == null ? null : [8 + i * (284 / Math.max(1, vals.length - 1)), 58 - (Math.max(40, v) - 40) / 60 * 50]), ok = pts.filter(Boolean);
  if (ok.length < 2) return '';
  const d = pts.reduce((a, p, i) => p ? a + (a && pts[i - 1] ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) : a, ''), end = ok[ok.length - 1];
  return `<svg class="pg-trend" viewBox="0 0 300 66" preserveAspectRatio="none" role="img" aria-label="${label}"><path class="g" d="M8 8H292M8 33H292M8 58H292"/><path class="l" pathLength="1" d="${d}"/><circle cx="${end[0].toFixed(1)}" cy="${end[1].toFixed(1)}" r="4"/></svg>`;
}
const monday = n => n - ((new Date(n * 864e5).getUTCDay() + 6) % 7);
// percentage per week for the last n weeks, from a per-day reader f(row) -> [right, total]
function weekly(rows, f, n = 8, need = 5) {
  const w0 = monday(dayNum(dayKey())), by = {};
  for (const r of rows) { const w = (w0 - monday(dayNum(r.day))) / 7, [a, b] = f(r); if (w >= 0 && w < n && b) { (by[w] ||= [0, 0])[0] += a; by[w][1] += b; } }
  return [...Array(n)].map((_, i) => { const x = by[n - 1 - i]; return x && x[1] >= need ? Math.round(100 * x[0] / x[1]) : null; });
}

/* ---------- the page ---------- */
const toReplay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1;
// of HSK 1 only the first chapters are written: a chapter still to come counts as long as one that is here
const course = () => { const R = road(), ids = R.units.flatMap(nodeIds), got = ids.filter(done).length, ch = R.units.filter(u => nodeIds(u).every(done)).length, per = ids.length / R.units.length; if (R.camp) return { n: Math.round(per * R.chapters), got, ch, chs: R.chapters, units: campUnits().map(n => { const mine = R.units.filter(u => u.u === n.i).flatMap(nodeIds); return mine.filter(done).length / (per * n.ch.length); }) }; return { n: ids.length, got, ch, chs: D.units.length, units: D.outline.map(o => { const u = o.units.flatMap(nodeIds); return u.filter(done).length / u.length; }) }; };
const skillCard = (name, ic, s, rows, k) => {
  const tr = trend(weekly(rows, r => { const x = r.sk?.[k]; return x ? [x[0], x[0] + x[1]] : [0, 0]; }), `${name}, share right each week`);
  return s.n >= 20 ? `<div class="pg-skill"><span>${icon(ic)}${name}</span><b class="num">${s.pct}<small>%</small></b><em>right first time, ${plural(s.n, 'answer')}</em>${tr}</div>`
    : `<div class="pg-skill few"><span>${icon(ic)}${name}</span><b class="num">${s.n}<small> of 20 answers</small></b><i class="bar"><i style="width:${5 * s.n}%"></i></i></div>`;
};
function overview() {
  drawOverview(); const why = $('[data-why=mile]');
  const due = $('.pacta[data-due]'); if (due) due.onclick = reviewWays;
  if (why) why.onclick = () => { try { localStorage.setItem(MILE, newMile()); } catch { /* storage may be blocked */ } paintShine(); };
}
// How the number grew: the words first met in the last eight weeks, added up day by day, as the line of a hill with today on its top.
function hill(rows, total) {
  const t = dayNum(dayKey()), at = [...Array(57)].map((_, i) => 0); for (const r of rows) { const i = 56 - (t - dayNum(r.day)); if (i >= 0 && i <= 56) at[i] += r.w?.length || 0; }
  const all = at.reduce((a, b) => a + b, 0); let n = 0; const y = at.map(v => (n += v, all ? 78 - 62 * n / all : 78)), p = y.map((v, i) => [i * 100 / 56, v]).filter((_, i) => i % 4 === 0);
  const d = p.reduce((a, [x, v], i) => { if (!i) return `M0 ${v.toFixed(1)}`; const [q, w] = p[i - 1], m = ((q + x) / 2).toFixed(1); return `${a}C${m} ${w.toFixed(1)} ${m} ${v.toFixed(1)} ${x.toFixed(1)} ${v.toFixed(1)}`; }, '');
  return all ? `<div class="pg-hill" style="--y:${y[56].toFixed(1)}%" role="img" aria-label="${all} new words in eight weeks"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="pgh" x2="0" y2="1"><stop class="a"/><stop class="b" offset="1"/></linearGradient></defs><path class="f" d="${d}V100H0Z"/><path class="l" pathLength="1" d="${d}"/></svg><i></i></div>` : '';
}
function drawOverview() {
  const rows = days(A, state), now = dayKey(), t = dayNum(now), mon = monday(t), S = streaks(state.days), V = vocab(), C = course(), wait = replayWaiting(), ym = lastMonth(), mile = newMile(), fresh = sum(rows.filter(r => dayNum(r.day) > t - 30), r => r.w?.length);
  const by = Object.fromEntries(rows.map(r => [r.day, r])), wk = [...Array(7)].map((_, i) => { const k = numKey(mon + i), r = by[k]; return { k, v: Math.round((r?.s || 0) / 60), now: k === now, later: k > now }; }), wkSec = sum(rows.filter(r => r.day >= numKey(mon)), r => r.s), lv = V.per.find(p => p.lv === String(road().level || V.at[0]));
  main.innerHTML = `<div class="page pgp pgo"><header class="ztop"><h1 class="big">Progress</h1><a class="btn small pg-add" href="#progress.known">${icon('plus')}<span>Add words</span></a></header>
    <div class="cols"><div class="col">
    <section class="pg-hero${V.total ? '' : ' nil'}"><b class="num">${V.total.toLocaleString()}</b><span>${V.total === 1 ? 'word' : 'words'} you know</span>${fresh && fresh < V.total ? `<em class="num">${fresh.toLocaleString()} new in 30 days</em>` : ''}${hill(rows, V.total)}</section>
    ${nextCard()}
    ${mile ? cause({ id: 'mile', ic: 'medal', small: 'Milestone', t: `${mile} words learned`, go: 'See them', href: '#allwords' }) : ''}
    </div><div class="col">
    <section class="card pg-now"><div class="pg-h"><p><b class="num">${span(wkSec)}</b><span>this week</span></p><a class="pg-st" href="#streak">${icon('flame')}<span class="num">${plural(S.n, 'day')}</span></a></div>${weekBars(wk, 'minutes')}</section>
    <a class="card pg-far" href="#progress.stats">${lv ? `<span><b>${lv.name}</b><em class="num">${lv.n.toLocaleString()} of ${lv.of.toLocaleString()} words</em></span><i class="bar"><i style="width:${(100 * lv.pct).toFixed(1)}%"></i></i>` : ''}<span><b>Chapters</b><em class="num">${C.ch} of ${C.chs}</em></span><i class="bar"><i style="width:${(100 * C.got / C.n).toFixed(1)}%"></i></i><span class="pg-all"><b>All your numbers</b>${icon('right')}</span></a>
    ${monthOpen() ? `<a class="pg-replay glass${wait ? '' : ' seen'}" href="#month"><i class="pg-sky" aria-hidden="true"></i><span><small>Yunhai Replay</small><b>${monthOf(ym).name}</b></span><i class="pg-play">${icon('play')}${bdg(wait ? 1 : 0)}</i></a>`
      : `<div class="pg-replay glass shut"><span><small>Yunhai Replay</small><b>Opens ${nextOpens()}</b></span><b class="num pg-days">${toReplay()}<small>${toReplay() === 1 ? 'day' : 'days'}</small></b></div>`}
    ${thenCard()}${outCard()}</div></div></div>`;
  import('./replay.js').catch(() => {}); // warm, so the tap that opens the film is also the tap that starts its sound
}
// Everything that can be measured, for whoever wants it: one row away from the page that says how far you are
function statsPage() {
  const rows = days(A, state), now = dayKey(), t = dayNum(now), mon = monday(t), V = vocab(), C = course(), M = remembered();
  const byDay = Object.fromEntries(rows.map(r => [r.day, r])), wk = [...Array(7)].map((_, i) => { const k = numKey(mon + i), r = byDay[k]; return { k, v: Math.round((r?.s || 0) / 60), now: k === now, later: k > now }; });
  const wkSec = sum(rows.filter(r => r.day >= numKey(mon)), r => r.s), allSec = sum(rows, r => r.s), recent = rows.filter(r => dayNum(r.day) > t - 30), sl = skill(recent, 'l'), sr = skill(recent, 'r');
  const kept = trend(weekly(state.log.filter(r => r[3] >= 1).map(r => ({ day: dayKey(r[1]), ok: r[2] > 1 })), r => [r.ok ? 1 : 0, 1]), 'Remembered at review, each week');
  main.innerHTML = `<div class="page subp pgp pgs">${top('Your numbers', { back: '#progress' })}<div class="cols"><div class="col">
    ${allSec ? `<h3>Study time</h3>    <section class="card pg-time"><div class="pg-h"><b class="num">${span(wkSec)}</b><span>this week</span><em class="num">${span(allSec)} in total</em></div>${weekBars(wk, 'minutes')}
      </section>` : ''}
    <h3>Course</h3>
    <section class="card pg-course">${ring(100 * C.got / C.n, `${C.got} of ${C.n} stops finished`)}<div><b class="num">${Math.floor(100 * C.got / C.n)}<small>%</small></b><span>${C.ch} of ${C.chs} chapters</span></div>
      <div class="pg-units" role="img" aria-label="The units, how far each is done">${C.units.map(p => `<i style="--p:${p.toFixed(3)}"></i>`).join('')}</div></section>
    <ul class="nodes pg-more"><li><a href="#xp"><span><b>XP</b></span><em class="n num">${xp().toLocaleString()}</em>${icon('right')}</a></li></ul>
    </div><div class="col">
    ${sl.n >= 20 || sr.n >= 20 ? `<h3>Listening and reading</h3><section class="card pg-skills">${skillCard('Listening', 'headphones', sl, rows, 'l')}${skillCard('Reading', 'book', sr, rows, 'r')}</section>` : ''}
    ${M.pct != null ? `<h3>Flashcard memory</h3><section class="card pg-keep"><div class="pg-h"><b class="num">${M.pct}<small>%</small></b><span>remembered at review</span></div>${kept}</section>` : ''}
    <h3>HSK levels</h3>
    <section class="card pg-hsk">${H ? `<ul>${V.per.map(p => `<li class="${p.lv === V.at[0] ? 'at' : ''}"><span>${p.name}</span><i class="bar" role="img" aria-label="${p.n} of ${p.of} words"><i style="width:${(100 * p.pct).toFixed(1)}%"></i></i><b class="num">${p.n.toLocaleString()}<small> of ${p.of.toLocaleString()}</small></b></li>`).join('')}</ul>
` : `<p class="none">Opening the word list…</p>`}</section>
    </div></div></div>`;
}
export async function playReplay() {
  const ym = lastMonth(), M = monthOf(ym);
  await hsk().catch(() => {});
  const rows = days(A, state), met = new Set(rows.filter(r => r.day >= M.first && r.day <= M.last).flatMap(r => r.w || []).map(k => D.byKey[k]?.w).filter(Boolean));
  const stats = replayStats({ rows, ym, cards: state.cards, words: D.words, log: state.log, hsk: H ? { before: vocab(met, new Date(M.first + 'T00:00').getTime()).at, after: vocab().at } : null });
  const { openReplay } = await import('./replay.js'); openReplay({ ...stats, keep: monthOpen() && !stats.sample && !!(await monthPicks().catch(() => [])).length });
}

/* ---------- the tab glints when there is something new behind it ---------- */
// A mark that is always there stops being seen, so the gold has a reason, and the reason is a card at the top of the page with the
// same number on its button: a milestone passed, or a Replay to watch. It goes when that card is tapped.
const GLINT = 'yunhai.glint', MILE = 'yunhai.mile', STEPS = [10, 25, 50, 100, 200, 400, 800, 1200, 1600];
const kept = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
// the largest milestone not yet looked at
const newMile = () => { const n = metWords(), m = STEPS.findLast(x => n >= x) || 0; return m > (+kept(MILE) || +(/^met (\d+)/.exec(kept(GLINT))?.[1] || 0)) ? m : 0; };
const metWords = () => Object.keys(state.cards || {}).filter(k => D.byKey[k]).length;
// The icon is alive: a ring that closes on the next word milestone (never quite finished, so it asks to be), and three bars
// for the last three days. With something new behind the tab both turn to gold and light runs across them.
const STILL = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.hasAttribute('data-calm');
let drawn = '';
function drawIcon(a, lit) {
  const n = metWords(), next = STEPS.find(x => x > n) || STEPS.at(-1), prev = STEPS.findLast(x => x <= n) || 0, part = n >= STEPS.at(-1) ? 1 : Math.max(.06, (n - prev) / (next - prev));
  const d0 = dayNum(dayKey()), by = Object.fromEntries(Object.entries(state.days || {}).map(([k, v]) => [dayNum(k), v])), v = [2, 1, 0].map(b => by[d0 - b] || 0), top = Math.max(...v, 1);
  const hs = v.some(Boolean) ? v.map(x => 26 + 62 * x / top) : [30, 52, 76], key = [part.toFixed(3), hs, lit, STILL()].join(); if (key === drawn) return; drawn = key;
  const ink = lit ? 'url(#pgAu)' : 'currentColor', run = lit && !STILL() ? '<animateTransform attributeName="gradientTransform" type="translate" values="-300 0;300 0;300 0" keyTimes="0;.42;1" dur="3.2s" repeatCount="indefinite"/>' : '';
  $('.ic', a).outerHTML = `<svg class="ic pgic" viewBox="0 0 256 256" aria-hidden="true">${lit ? `<defs><linearGradient id="pgAu" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="256" y2="216"><stop offset="0" class="g1"/><stop offset=".38" class="g1"/><stop offset=".5" class="g2"/><stop offset=".62" class="g1"/><stop offset="1" class="g1"/>${run}</linearGradient></defs>` : ''}
    <circle cx="128" cy="128" r="106" fill="none" stroke="${lit ? 'url(#pgAu)' : 'currentColor'}" stroke-width="22" opacity="${lit ? .5 : .32}"/><circle cx="128" cy="128" r="106" fill="none" stroke="${ink}" stroke-width="22" stroke-linecap="round" pathLength="1" stroke-dasharray="${part} 1" transform="rotate(-90 128 128)"/>
    <g fill="${ink}">${hs.map((h, i) => `<rect x="${66 + i * 46}" y="${(174 - h).toFixed(1)}" width="32" height="${h.toFixed(1)}" rx="12"/>`).join('')}</g></svg>`;
}
export function paintShine() {
  const a = $('#tabs a[data-i=progress]'), n = (newMile() ? 1 : 0) + (replayWaiting() ? 1 : 0); if (!a) return;
  a.toggleAttribute('data-replay', n > 0); drawIcon(a, n > 0); show('progress', n);
}
paintShine(); addEventListener('yh:nav', paintShine); addEventListener('yh:replay', paintShine);

export function progressTab(rest = '') {
  if (rest === 'known') return void import('./known-page.js').then(m => { if (location.hash === '#progress.known') m.knownPage({ LV, hsk, vocab }); });
  if (rest === 'stats') { statsPage(); if (!H) hsk().then(() => { if ($('.pgs')) { const y = scrollY; statsPage(); scrollTo(0, y); } }, () => { const p = $('.pg-hsk .none'); if (p) p.textContent = 'The word list did not load. Check your connection.'; }); return; }
  overview();
  if (rest === 'replay') playReplay();
  if (!H) hsk().then(() => { if ($('.pgp') && !$('.yr')) { const y = scrollY; overview(); scrollTo(0, y); } }, () => {});
}
