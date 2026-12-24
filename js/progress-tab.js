// The Progress tab (#progress) and "Words I already know" (#progress.known). Every figure is read from what was really done:
// the saved state, the activity record (js/activity.js) and the official word list (content/hsk2026.tsv). Charts are drawn here, by us.
import { state } from './store.js';
import { A, K, days, sum, skill, span, dayKey, isKnown, setKnown, setLevel, keepKnown, startActivity } from './activity.js';
import { replayWaiting, replayStats, lastMonth, monthOf, nextOpens } from './replay-data.js';
import { streaks, dayNum, numKey } from './streak.js';
import { remembered } from './memory.js';
import { icon } from './icons.js';
import { top, snack } from './ui.js';
import { $, $$, D, main, esc, nodeIds, done, xp } from './core.js';

startActivity(state);
const plural = (n, w, ws = w + 's') => `${n.toLocaleString()} ${n === 1 ? w : ws}`;
const GB = (k, o) => new Date(k + 'T12:00').toLocaleDateString('en-GB', o);
export { replayWaiting };

/* ---------- the official list ---------- */
// HSK 3.0 word list: one level per word (its lowest), in the list's own order. LV: the levels as the learner reads them.
export const LV = [['1', 'HSK 1'], ['2', 'HSK 2'], ['3', 'HSK 3'], ['4', 'HSK 4'], ['5', 'HSK 5'], ['6', 'HSK 6'], ['7-9', 'HSK 7 to 9']];
let H = null, hP = null;
const bare = p => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/gi, '').toLowerCase();
// data/hsk.json (tools/hsk_pack.py): { level: "word word" }, each word once at its lowest level. Pinyin (data/hskp.json) comes only for the search.
export function parseHsk(words, pins = null) {
  const level = new Map(), rows = [], by = {};
  for (const [lv] of LV) { const ws = (words[lv] || '').split(' ').filter(Boolean), ps = pins?.[lv]?.split('|') || []; by[lv] = ws; ws.forEach((w, i) => { level.set(w, lv); rows.push({ w, lv, p: ps[i] || '', b: bare(ps[i] || '') }); }); }
  return { level, rows, by, pinyin: !!pins };
}
const getJ = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const hsk = () => hP ||= getJ('data/hsk.json').then(d => { hW = d; return (H = parseHsk(d)); }).catch(e => { hP = null; throw e; });
let hW = null, pP = null;
const hskPinyin = () => pP ||= hsk().then(() => getJ('data/hskp.json')).then(p => (H = parseHsk(hW, p))).catch(e => { pP = null; throw e; });

/* ---------- vocabulary ---------- */
// A word counts once it has been recalled in a lesson or on a card (a card with one successful day), or the learner added it.
const learned = () => new Set(D.words.filter(w => !w.own && (state.cards[w.k]?.g || 0) >= 1).map(w => w.w));
// skip: words to leave out (those first met in a given month, for "where you stood before")
export function vocab(skip = null, before = Infinity) {
  const mine = learned(), k = { ...K, lv: Object.fromEntries(Object.entries(K.lv).filter(([, t]) => Math.abs(t) < before)), w: Object.fromEntries(Object.entries(K.w).filter(([, t]) => Math.abs(t) < before)) };
  if (skip) for (const w of skip) mine.delete(w);
  const all = new Set(mine); let added = 0;
  if (H) for (const r of H.rows) { if (isKnown(k, r.w, r.lv) && !all.has(r.w)) { all.add(r.w); added++; } }
  for (const [w, t] of Object.entries(k.w)) if (t > 0 && !all.has(w)) { all.add(w); added++; }
  const per = LV.map(([lv, name]) => { const ws = H?.by[lv] || [], n = ws.filter(w => all.has(w)).length; return { lv, name, n, of: ws.length, pct: ws.length ? n / ws.length : 0 }; });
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
const course = () => { const ids = D.units.flatMap(nodeIds), got = ids.filter(done).length, ch = D.units.filter(u => nodeIds(u).every(done)).length; return { n: ids.length, got, ch, chs: D.units.length, units: D.outline.map(o => { const u = o.units.flatMap(nodeIds); return u.filter(done).length / u.length; }) }; };
const skillCard = (name, ic, s, rows, k) => {
  const tr = trend(weekly(rows, r => { const x = r.sk?.[k]; return x ? [x[0], x[0] + x[1]] : [0, 0]; }), `${name}, share right each week`);
  return s.n >= 20 ? `<div class="pg-skill"><span>${icon(ic)}${name}</span><b class="num">${s.pct}<small>%</small></b><em>right first time, ${plural(s.n, 'answer')}</em>${tr}</div>`
    : `<div class="pg-skill wait"><span>${icon(ic)}${name}</span><b>Not measured yet</b><em>Shown after 20 answers. ${s.n ? `You have ${s.n}.` : 'Every answer from today counts.'}</em><i class="bar"><i style="width:${5 * s.n}%"></i></i></div>`;
};
function overview() {
  const rows = days(A, state), now = dayKey(), t = dayNum(now), mon = monday(t), S = streaks(state.days), V = vocab(), C = course(), M = remembered();
  const byDay = Object.fromEntries(rows.map(r => [r.day, r])), wk = [...Array(7)].map((_, i) => { const k = numKey(mon + i), r = byDay[k]; return { k, v: Math.round((r?.s || 0) / 60), now: k === now, later: k > now }; });
  const wkSec = sum(rows.filter(r => r.day >= numKey(mon)), r => r.s), allSec = sum(rows, r => r.s), recent = rows.filter(r => dayNum(r.day) > t - 30);
  const sl = skill(recent, 'l'), sr = skill(recent, 'r'), fresh = !rows.length && !V.total, wait = replayWaiting(), ym = lastMonth();
  const kept = trend(weekly(state.log.filter(r => r[3] >= 1).map(r => ({ day: dayKey(r[1]), ok: r[2] > 1 })), r => [r.ok ? 1 : 0, 1]), 'Remembered at review, each week');
  main.innerHTML = `<div class="page pgp"><h1 class="big">Progress</h1>
    ${wait ? `<button class="pg-replay glass" aria-label="Play your Yunhai Replay for ${monthOf(ym).name}"><i class="pg-sky" aria-hidden="true"></i><span><small>Yunhai Replay</small><b>${monthOf(ym).name}, as a film</b><em>About a minute. Yours to keep and share.</em></span><i class="pg-play">${icon('play')}</i></button>` : `<button class="pg-replay glass seen"><span><small>Yunhai Replay</small><b>Watch ${monthOf(ym).name} again</b><em>The next one opens on ${nextOpens()}.</em></span><i class="pg-play">${icon('play')}</i></button>`}
    <div class="cols"><div class="col">
    <section class="pg-hero" aria-label="${V.total} words known"><b class="num">${V.total.toLocaleString()}</b><span>${V.total === 1 ? 'word' : 'words'} you know</span>
      <p>${fresh ? 'Your first lesson puts the first words here. Words you already know can be added in a moment.' : `${V.here.toLocaleString()} learned here${V.added ? `, ${V.added.toLocaleString()} added by you` : ''}.`}</p>
      <a class="btn small pg-add" href="#progress.known">${icon('plus')}Words I already know</a></section>
    <div class="trio pg-trio"><a href="#streak"><b class="num">${S.n.toLocaleString()}</b><span>${icon('flame')}Day streak</span></a><div><b class="num">${wkSec ? span(wkSec) : '0 min'}</b><span>${icon('clock')}This week</span></div><a href="#xp"><b class="num">${xp().toLocaleString()}</b><span>${icon('bolt')}XP</span></a></div>
    <h3>Study time</h3>
    ${allSec ? `    <section class="card pg-time"><div class="pg-h"><b class="num">${span(wkSec)}</b><span>this week</span><em class="num">${span(allSec)} in total</em></div>${weekBars(wk, 'minutes')}
      <p class="fine">Only active minutes count.${A.since && A.since < now ? ` Measured since ${GB(A.since, { day: 'numeric', month: 'long' })}.` : ''}</p></section>` : `<section class="card pg-mini"><p>Your active minutes show here, day by day, from your first lesson.</p><a class="btn small" href="#learn">Start a lesson</a></section>`}
    <h3>Course</h3>
    <section class="card pg-course">${ring(100 * C.got / C.n, `${C.got} of ${C.n} stops finished`)}<div><b class="num">${Math.floor(100 * C.got / C.n)}<small>%</small></b><span>${C.got.toLocaleString()} of ${C.n.toLocaleString()} stops</span><span>${C.ch} of ${C.chs} chapters whole</span></div>
      <div class="pg-units" role="img" aria-label="The sixteen units, how far each is done">${C.units.map(p => `<i style="--p:${p.toFixed(3)}"></i>`).join('')}</div></section>
    </div><div class="col">
    <h3>Listening and reading</h3>
    ${sl.n >= 20 || sr.n >= 20 ? `    <section class="card pg-skills">${skillCard('Listening', 'headphones', sl, rows, 'l')}${skillCard('Reading', 'book', sr, rows, 'r')}<p class="fine">The share of answers right at the first try over the last 30 days, in lessons and tools. The line is week by week.</p></section>` : `<section class="card pg-mini"><p>Your scores show here after 20 answers in each. ${sl.n + sr.n ? `${sl.n + sr.n} so far.` : 'Every answer counts from today.'}</p><a class="btn small" href="#tools.listen">Practise listening</a></section>`}
    <h3>Flashcard memory</h3>
    <section class="card ${M.pct != null ? 'pg-keep' : 'pg-mini'}">${M.pct != null ? '' : `<p>How often you still know a word when its card comes back. Shown after 30 reviews made a day or more apart. ${M.n ? `${M.n} so far.` : ''}</p><a class="btn small" href="#cards">Review cards</a>`}${M.pct != null ? `<div class="pg-h"><b class="num">${M.pct}<small>%</small></b><span>remembered at review</span></div>${kept}<p class="fine">From ${plural(M.n, 'review')} that came a day or more after the last one. Around 85 to 92% is the aim.</p>`
      : ''}</section>
    <h3>HSK levels</h3>
    <section class="card pg-hsk">${H ? `<ul>${V.per.map(p => `<li class="${p.lv === V.at[0] ? 'at' : ''}"><span>${p.name}</span><i class="bar" role="img" aria-label="${p.n} of ${p.of} words"><i style="width:${(100 * p.pct).toFixed(1)}%"></i></i><b class="num">${p.n.toLocaleString()}<small> of ${p.of.toLocaleString()}</small></b></li>`).join('')}</ul>
      <p class="fine">Each bar is the words you know out of the official HSK 3.0 list for that level (${H.rows.length.toLocaleString()} different words in all; a word on two levels counts at the lower one). A word counts when you have recalled it here, or added it yourself.</p>` : `<p class="none">Opening the word list…</p>`}</section>
    <ul class="nodes pg-links"><li><a href="#streak"><i class="sq">${icon('flame')}</i><span><b>Streak</b><small>${S.n ? plural(S.n, 'day') + ' running' : 'Start with one step today'}</small></span>${icon('right')}</a></li><li><a href="#xp"><i class="sq">${icon('bolt')}</i><span><b>XP</b><small>${xp().toLocaleString()} so far</small></span>${icon('right')}</a></li></ul>
    </div></div></div>`;
  $('.pg-replay').onclick = playReplay;
  import('./replay.js').catch(() => {}); // warm, so the tap that opens the film is also the tap that starts its sound
}
export async function playReplay() {
  const ym = lastMonth(), M = monthOf(ym);
  await hsk().catch(() => {});
  const rows = days(A, state), met = new Set(rows.filter(r => r.day >= M.first && r.day <= M.last).flatMap(r => r.w || []).map(k => D.byKey[k]?.w).filter(Boolean));
  const stats = replayStats({ rows, ym, cards: state.cards, words: D.words, log: state.log, hsk: H ? { before: vocab(met, new Date(M.first + 'T00:00').getTime()).at, after: vocab().at } : null });
  const { openReplay } = await import('./replay.js'); openReplay(stats);
}

/* ---------- words I already know ---------- */
// Text pasted by the learner: anything between Chinese words separates them; an unbroken run is cut into the longest words on the lists.
export function wordsIn(text, has) {
  const out = new Set(), lost = [];
  for (const run of text.match(/[\u3400-\u9fff]+/g) || []) {
    if (has(run)) { out.add(run); continue; }
    const got = [], miss = [];
    for (let i = 0; i < run.length;) { let n = Math.min(6, run.length - i); while (n > 0 && !has(run.slice(i, i + n))) n--; if (n) { got.push(run.slice(i, i + n)); i += n; } else miss.push(run[i++]); }
    // a short run that is not made of listed words is taken as a word of the learner's own
    if (miss.length && run.length <= 4) out.add(run); else { got.forEach(w => out.add(w)); lost.push(...miss); }
  }
  return { words: [...out], lost: [...new Set(lost)] };
}
function knownPage() {
  let q = '';
  const has = w => !!H?.level.has(w) || !!D.byWord[w], on = w => isKnown(K, w, H?.level);
  // always two short lines, each with its own place: a press changes the numbers and nothing moves
  const head = () => { const V = vocab(); return `<b>${V.total.toLocaleString()} ${V.total === 1 ? 'word' : 'words'} in your vocabulary</b><span>${V.added ? V.added.toLocaleString() : 'None'} added by you</span>`; };
  const many = (n, all, of) => all && n < of ? `${n.toLocaleString()} of ${of.toLocaleString()} words` : `${of.toLocaleString()} words`;
  // the list is written once; after that only the switches and the numbers change
  const paintLv = () => { const ul = $('.pk-lv'); if (!H) return; if (!$('[data-lv]', ul)) { ul.innerHTML = levels(); return; } $$('[data-lv]', ul).forEach(b => { const ws = H.by[b.dataset.lv] || [], all = (K.lv[b.dataset.lv] || 0) > 0; b.setAttribute('aria-checked', all); $('small', b).textContent = many(ws.filter(on).length, all, ws.length); }); };
  const levels = () => LV.map(([lv, name]) => { const ws = H?.by[lv] || [], n = ws.filter(on).length, all = (K.lv[lv] || 0) > 0; return `<li><button data-lv="${lv}" role="switch" aria-checked="${all}"><span><b>${name}</b><small class="num">${many(n, all, ws.length)}</small></span><i class="switch"></i></button></li>`; }).join('');
  const found = () => {
    const s = q.trim(), b = bare(s); if (!s) return '';
    const hits = (H?.rows || []).filter(r => /[\u3400-\u9fff]/.test(s) ? r.w.includes(s) : b && r.b.startsWith(b)).sort((a, c) => a.w.length - c.w.length || LV.findIndex(l => l[0] === a.lv) - LV.findIndex(l => l[0] === c.lv)).slice(0, 40);
    const own = /^[\u3400-\u9fff]{1,8}$/.test(s) && !hits.some(r => r.w === s) ? [{ w: s, p: '', lv: '' }] : [];
    return [...own, ...hits].map(r => `<li><button data-w="${esc(r.w)}" role="checkbox" aria-checked="${on(r.w)}"><span class="face" lang="zh-CN"><small>${esc(r.p)}</small><b>${esc(r.w)}</b></span><em>${r.lv ? LV.find(l => l[0] === r.lv)[1] : 'Beyond HSK'}</em><i class="pk-tick">${icon('check')}</i></button></li>`).join('') || `<li class="none">No word on the list matches. Type it in characters to add it anyway.</li>`;
  };
  main.innerHTML = `<div class="page subp pkp">${top('Words I already know', { back: '#progress' })}
    <p class="pk-sum num" aria-live="polite">${head()}</p>
    <label class="search pk-find">${icon('search')}<input type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Character or pinyin" aria-label="Find a word to add"></label>
    <ul class="nodes pk-res" hidden></ul>
    <h3>A whole level at once</h3><ul class="nodes pk-lv">${H ? levels() : '<li class="none">Opening the word list…</li>'}</ul>
    <p class="fine">Turn on every level you have finished elsewhere. You can still take single words back by searching for them.</p>
    <h3>Paste a list</h3><section class="card pk-paste"><textarea rows="4" placeholder="你好 谢谢 朋友 …" aria-label="Chinese words, in any layout" lang="zh-CN"></textarea><button class="btn main wide" disabled>Add these words</button><p class="fine">From a spreadsheet, a notes app or another course. Only the Chinese is read; pinyin and English are ignored.</p></section></div>`;
  const res = $('.pk-res'), sumEl = $('.pk-sum'), ta = $('.pk-paste textarea'), go = $('.pk-paste .btn');
  const paint = () => { sumEl.innerHTML = head(); paintLv(); res.innerHTML = found(); res.hidden = !q.trim(); };
  $('.pk-find input').oninput = e => { q = e.target.value; res.innerHTML = found(); res.hidden = !q.trim(); };
  res.onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; const w = b.dataset.w, to = !on(w); setKnown(K, w, to); keepKnown(); b.setAttribute('aria-checked', to); sumEl.innerHTML = head(); paintLv(); navigator.vibrate?.(8); };
  $('.pk-lv').onclick = e => {
    const b = e.target.closest('[data-lv]'); if (!b || !H) return; const lv = b.dataset.lv, to = !((K.lv[lv] || 0) > 0), was = JSON.stringify(K);
    setLevel(K, lv, to, H.by[lv]); keepKnown(); paint(); navigator.vibrate?.(8);
    snack(to ? `${H.by[lv].length.toLocaleString()} words added` : `${LV.find(l => l[0] === lv)[1]} taken back`, () => { const o = JSON.parse(was); K.w = o.w; K.lv = o.lv; K.lv[lv] = (to ? -1 : 1) * Date.now(); keepKnown(); paint(); });
  };
  ta.oninput = () => { go.disabled = !/[\u3400-\u9fff]/.test(ta.value); };
  go.onclick = () => {
    const { words, lost } = wordsIn(ta.value, has), fresh = words.filter(w => !on(w)), now = Date.now();
    for (const w of fresh) setKnown(K, w, true, now); keepKnown(); ta.value = ''; go.disabled = true; paint();
    snack(fresh.length ? `${plural(fresh.length, 'word')} added${words.length > fresh.length ? `, ${words.length - fresh.length} you had already` : ''}` : words.length ? 'You had all of these already' : 'No Chinese words found', fresh.length ? () => { for (const w of fresh) delete K.w[w]; keepKnown(); paint(); } : null);
    if (lost.length) $('.pk-paste .fine').textContent = `Left out, not words on their own: ${lost.slice(0, 12).join(' ')}${lost.length > 12 ? ' …' : ''}`;
  };
  hskPinyin().then(paint, () => {}); hsk().then(paint, () => { $('.pk-lv').innerHTML = '<li class="none">The word list did not load. Check your connection and open this page again.</li>'; });
}

/* ---------- the tab glints when there is something new behind it ---------- */
// A mark that is always there stops being seen, so the glint has a reason (a Replay to watch, a milestone passed, last week to
// look back on), goes the moment the page is opened, and comes back only with the next reason.
const GLINT = 'yunhai.glint', STEPS = [10, 25, 50, 100, 200, 400, 800, 1200, 1600];
const reason = () => {
  if (replayWaiting()) return 'replay ' + lastMonth();
  const met = metWords(), m = STEPS.findLast(x => met >= x); if (m) { const seen = +(/^met (\d+)/.exec(last())?.[1] || 0); if (m > seen) return `met ${m} week ${monday(dayNum(dayKey()))}`; }
  const mon = monday(dayNum(dayKey())); return Object.keys(state.days || {}).some(k => dayNum(k) >= mon - 7 && dayNum(k) < mon) ? `met ${m || 0} week ${mon}` : '';
};
const last = () => { try { return localStorage.getItem(GLINT) || ''; } catch { return ''; } };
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
export function paintShine() { const a = $('#tabs a[data-i=progress]'), r = reason(), lit = !!r && r !== last(); if (!a) return; a.toggleAttribute('data-replay', lit); drawIcon(a, lit); if (lit) setTimeout(() => tease(a, r), 1400); }
// Once a visit, a small note rises from the tab and says exactly what is new. It is a way in, it goes by itself, and it never covers a lesson.
const tease = (a, r) => {
  if ($('.pgtip') || r === last() || document.body.classList.contains('making') || $('.play,.deck,dialog[open]') || a.hasAttribute('aria-current') || !a.offsetWidth) return;
  try { if (sessionStorage.getItem(GLINT)) return; sessionStorage.setItem(GLINT, 1); } catch { return; }
  const m = +(/^met (\d+)/.exec(r)?.[1] || 0), was = +(/^met (\d+)/.exec(last())?.[1] || 0), text = r[0] === 'r' ? `Your ${GB(lastMonth() + '-15', { month: 'long' })} is ready to watch` : m > was ? `${m} words. See how far you’ve come` : 'See how last week went';
  const tip = document.createElement('a'); tip.className = 'pgtip'; tip.href = '#progress'; tip.textContent = text; document.body.append(tip);
  const nav = $('#tabs').getBoundingClientRect(), t = a.getBoundingClientRect(), mid = t.left + t.width / 2, w = tip.offsetWidth, x = Math.min(innerWidth - w - 12, Math.max(12, mid - w / 2)); tip.style.left = x + 'px'; tip.style.bottom = innerHeight - nav.top + 12 + 'px'; tip.style.setProperty('--at', mid - x + 'px');
  const go = () => { tip.classList.add('out'); setTimeout(() => tip.remove(), 260); removeEventListener('yh:nav', go); }; addEventListener('yh:nav', go); setTimeout(go, 6500);
};
const seenShine = () => { const r = reason(); if (r) try { localStorage.setItem(GLINT, r); } catch { /* storage may be blocked */ } paintShine(); };
paintShine(); addEventListener('yh:nav', paintShine); addEventListener('yh:replay', paintShine);

export function progressTab(rest = '') {
  seenShine();
  if (rest === 'known') return knownPage();
  overview();
  if (rest === 'replay') playReplay();
  if (!H) hsk().then(() => { if ($('.pgp') && !$('.yr')) { const y = scrollY; overview(); scrollTo(0, y); } }, () => { const p = $('.pg-hsk .none'); if (p) p.textContent = 'The word list did not load. Check your connection.'; });
}
