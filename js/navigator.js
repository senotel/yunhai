// Navigator: where you stand, where you want to go, when you arrive. #navigator
// Three short questions set the needle roughly; the test then narrows it, question by question (js/navigator-mind.js), and the band on the
// dial closes in as it does. Then the way: a course, a goal, the time a day, and the day you arrive, all moving together under the finger.
// The answers of a running test are kept in memory only; what comes out is kept as state.opt.nav.
import { go, goBack } from './back.js';
import { toStage, nextStop, load as camp } from './camp.js';
import { state, setOption, today } from './store.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { speak, stop, everyVoice } from './audio.js';
import { $, $$, main, esc, starBtn, D } from './core.js';
import { pickDate, pickChoice, dateText } from './pickers.js';
import { COURSES, courseOf, choose, made } from './paths.js';
import { tuck } from './ui.js';
import { settled } from './settle.js';
import { dates, put } from './calendar.js';
import * as M from './navigator-mind.js';
import { FIRST } from './navigator-first.js';

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.hasAttribute('data-calm');
const DAY = 864e5, wait = ms => new Promise(f => setTimeout(f, ms));
// The test never waits: it begins with the questions inside the app and takes the rest as soon as they are here. A slow connection is
// given up after a while and asked again with the next question.
let bank = { w: FIRST, s: {}, g: {}, a: [] }, asked = null;
const loadBank = () => asked ||= fetch('data/navigator.json', { signal: AbortSignal.timeout?.(20000) }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(b => { bank = b; V.heard = new Set(b.a); }).catch(() => { asked = null; });
const V = { at: '', ask: {}, s: null, used: new Set(), miss: [], tally: {}, q: null, n: 0 };
const saved = () => state.opt.nav || null, keep = x => setOption('nav', { ...(saved() || {}), ...x });
// The day to arrive is one of the learner's own dates (js/calendar.js), so Me counts down to it too. Until one is chosen here, the next exam in
// the calendar is that day; `any` keeps it empty once it was cleared.
const NAVD = 'nav', ownDay = () => { const e = state.dates[NAVD]; return e && !e.gone && e.d >= today() ? e : null; };
const byDay = () => ownDay()?.d || (saved()?.any ? '' : (saved()?.by >= today() ? saved().by : '') || dates().find(e => e.kind === 'exam' && e.d >= today())?.d || '');
function setDay(d, name) { const e = ownDay(); if (d) put({ ...(e || { id: NAVD, kind: 'own' }), d, name }); else if (e) put({ ...e, gone: 1 }); keep({ by: '', any: d ? 0 : 1 }); }
// a goal or course changed on the way renames the date it set
const named = () => { if (ownDay()) setDay(byDay(), R().g?.name || 'Your goal'); };
// someone who knows a few words is never called Zero
const lvText = (lv, words) => M.passed(lv) < 1 && words ? 'Just started' : M.levelText(M.passed(lv));

/* ---------- the dial ---------- */
const A0 = -112, A1 = 112, ang = v => A0 + (A1 - A0) * Math.max(0, Math.min(M.TOP, v)) / M.TOP;
const xy = (a, r) => { const t = (a - 90) * Math.PI / 180; return [(160 + r * Math.cos(t)).toFixed(2), (160 + r * Math.sin(t)).toFixed(2)]; };
const arc = (a, b, r) => { const [x0, y0] = xy(a, r), [x1, y1] = xy(b, r); return `M${x0} ${y0}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
function dial(mid = '') {
  let t = ''; for (let i = 0; i <= 70; i++) { const big = i % 10 === 0, a = ang(i / 10), [x0, y0] = xy(a, 139), [x1, y1] = xy(a, big ? 123 : 131); t += `<path class="${big ? 'nb' : ''}" data-v="${i / 10}" d="M${x0} ${y0}L${x1} ${y1}"/>`; }
  const names = ['0', '1', '2', '3', '4', '5', '6', '9'].map((n, i) => { const [x, y] = xy(ang(i), 107); return `<text x="${x}" y="${y}" data-v="${i}">${n}</text>`; }).join('');
  return `<div class="ndial"><svg viewBox="0 0 320 236" aria-hidden="true"><path class="nring" d="${arc(A0, A1, 148)}"/><path class="nband" d=""/><g class="nt">${t}</g><g class="nn">${names}</g><g class="nhand"><path d="M160 24L164.6 40Q160 37.6 155.4 40Z"/></g></svg><div class="nmid">${mid}</div></div>`;
}
// the needle and the band travel together; w is half the width of the band, in levels
const now = { v: 0, w: 3.5 }; let run = 0;
function set(v, w) { now.v = v; now.w = w; const h = $('.nhand'); if (!h) return; h.setAttribute('transform', `rotate(${ang(v).toFixed(2)} 160 160)`); const a = Math.max(0, v - w), b = Math.min(M.TOP, v + w); $('.nband').setAttribute('d', w > .02 ? arc(ang(a), Math.max(ang(a) + .5, ang(b)), 148) : ''); $$('.nt path').forEach(p => p.classList.toggle('in', +p.dataset.v >= a - .01 && +p.dataset.v <= b + .01)); $$('.nn text').forEach(p => p.classList.toggle('in', +p.dataset.v >= a - .3 && +p.dataset.v <= b + .3)); }
function move(v, w, ms = 900, step) {
  const id = ++run, v0 = now.v, w0 = now.w, t0 = performance.now(); if (calm()) { set(v, w); step?.(1); return Promise.resolve(); }
  return new Promise(ok => { const f = t => { if (id !== run || !$('.nhand')) return ok(); const x = Math.min(1, (t - t0) / ms), e = 1 - (1 - x) ** 4; set(v0 + (v - v0) * e, w0 + (w - w0) * e); step?.(e); x < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
}
// Before anything is known the needle rests at zero, with nothing lit: a level is never shown before it was found
const rest = () => { run++; set(0, 0); };

/* ---------- the frame every screen stands in ---------- */
function screen(name, html, { back = true } = {}) {
  const was = $('.nvg'), first = !was; V.at = name; stop();
  const draw = () => { main.innerHTML = `<div class="nvg n-${name.split('.')[0]}"><header class="nbar">${back ? `<button class="ib nback" aria-label="Back">${icon('left')}</button>` : '<span></span>'}<button class="ib nx" aria-label="Close">${icon('x')}</button></header>${html}</div>`; scrollTo(0, 0); $('.nx').onclick = () => goBack('learn'); const b = $('.nback'); if (b) b.onclick = navBack; };
  draw(); settled(); if (!first) $('.nvg').classList.add('nin');
}
export function navigatorPage() {
  if (V.at === 'test' && V.s) return question(true);
  if (saved()?.lv != null && saved().c) return way();
  intro();
}
export function navBack() {   // true: handled here
  const a = V.at; if (!$('.nvg')) return false;
  if (a.startsWith('ask.')) { const i = +a.slice(4); i ? ask(i - 1) : intro(); return true; }
  if (a === 'ready') { ask(QS.length - 1); return true; }
  if (a === 'test') { V.s = null; ready(); return true; }
  return false;
}
function intro() {
  screen('intro', `${dial()}<h1>HSK Navigator</h1><p>Your level, your way, and the day you arrive.</p><button class="btn main wide nbegin">Find my level</button>`, { back: false });
  rest(); loadBank(); $('.nbegin').onclick = () => { V.ask = {}; ask(0); };
}

/* ---------- three questions ---------- */
const QS = [
  { k: 'why', t: 'Why Chinese?', o: [['exam', 'An HSK exam', 'medal'], ['people', 'Talking with people', 'dialogue'], ['work', 'Work', 'briefcase'], ['travel', 'Travel', 'plane'], ['shows', 'Series, movies, books', 'film']] },
  { k: 'now', t: 'How much can you do today?', o: [[0, 'Nothing yet'], [.7, 'A few words and phrases'], [2, 'Simple conversations'], [3.6, 'Most of everyday life'], [5.2, 'Work, study and news'], [6.4, 'Nearly everything']] },
  { k: 'read', t: 'Can you read characters?', o: [['no', 'No, only pinyin', 'nǐ hǎo'], ['yes', 'Yes', '你好']] }];
function ask(i) {
  const q = QS[i];
  screen('ask.' + i, `<div class="nask"><h1>${q.t}</h1><div class="nopts">${q.o.map(([v, t, x], j) => `<button class="nopt${V.ask[q.k] === v ? ' on' : ''}" data-j="${j}">${x ? /^[a-z]+$/.test(x) ? icon(x) : `<em lang="zh-CN">${x}</em>` : `<i class="nlv" style="--n:${j}"><u></u><u></u><u></u><u></u><u></u></i>`}<b>${t}</b></button>`).join('')}</div></div>`);
  $('.nopts').onclick = async e => {
    const b = e.target.closest('.nopt'); if (!b || b.classList.contains('go')) return; b.classList.add('go'); V.ask[q.k] = q.o[+b.dataset.j][0]; await wait(calm() ? 0 : 200); if (V.at !== 'ask.' + i) return;
    if (q.k === 'now' && V.ask.now === 0) { V.lv = 0; V.miss = []; V.tally = {}; return result(); }
    i + 1 < QS.length ? ask(i + 1) : ready();
  };
}

/* ---------- the test ---------- */
function ready() {   // said once, right before the first question
  screen('ready', `${dial()}<h1>Answer only what you know</h1><p>For the most accurate result, avoid guessing. If you’re unsure, choose <b>I don’t know</b>.</p><button class="btn main wide nstart">Start the test</button>`);
  rest(); loadBank(); $('.nstart').onclick = start;
}
function start() {
  loadBank();
  everyVoice().catch(() => {}); V.s = M.begin(V.ask.now, 1.25); V.used = new Set(); V.miss = []; V.tally = {}; V.n = 0; now.v = V.ask.now; now.w = 2.4; question();
}
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function pick() {
  loadBank(); const B = bank, lv = M.nextLevel(V.s), heard = V.heard ||= new Set(B.a); let kind = M.KINDS[V.n % M.KINDS.length];
  const from = k => k === 'gap' ? B.g[lv] || [] : k === 'line' ? B.s[lv] || [] : k === 'hear' ? [...B.w[lv], ...(B.s[lv] || [])].filter(x => heard.has(x[0].replaceAll('|', ''))) : B.w[lv];
  let pool = from(kind).filter(x => !V.used.has(x[0])); if (pool.length < 4) { kind = 'word'; pool = from(kind).filter(x => !V.used.has(x[0])); }
  for (let d = 1; !pool.length && d < 8; d++) pool = [...(B.w[lv - d] || []), ...(B.w[lv + d] || [])].filter(x => !V.used.has(x[0]));   // all of a level used: the nearest one
  if (!pool.length) pool = B.w[lv]; const x = pool[Math.floor(Math.random() * pool.length)]; V.used.add(x[0]); const t = x[0].split('|'), p = x[1].split('|');
  return kind === 'gap' ? { kind, lv, t, p, e: x[2], at: x[3], right: t[x[3]], o: mix([t[x[3]], ...x.slice(4)]) } : { kind, lv, t, p, right: x[2], o: mix(x.slice(2)) };
}
const HEAD = { word: 'What does it mean?', line: 'What does it say?', hear: 'What do you hear?', gap: 'Which word is missing?' };
// a mark of punctuation never starts a line: it goes with the word before it
const glue = t => t.reduce((a, w, i) => { if (a.length && /^[，。！？、；：”’）…—,.!?]+$/.test(w)) a.at(-1)[2] += w; else a.push([i, w, '']); return a; }, []);
const han = /[\u4e00-\u9fff]/;
function zh(q) { const py = V.ask.read !== 'yes'; return `<p class="nzh${q.t.length > 1 ? ' long' : ''}" lang="zh-CN">${glue(q.t).map(([i, w, tail]) => `<span${i === q.at ? ' class="ngap"' : ''}>${py && q.p[i] && i !== q.at ? `<small>${esc(q.p[i])}</small>` : ''}<b>${i === q.at ? '<i>&nbsp;</i>' : esc(w)}${esc(tail)}</b></span>`).join('')}</p>`; }
function question(again) {
  const q = again && V.q || pick(); V.q = q; const show = !$('.n-test');
  if (show) { screen('test', `${dial('<b class="nstep num"></b>')}<div class="nq"></div>`); set(now.v, now.w); }
  const text = q.t.join(''), el = $('.nq'); $('.nstep').textContent = V.n + 1;
  el.innerHTML = `<div class="nqi"><h1>${HEAD[q.kind]}</h1><div class="nstim">${q.kind === 'hear' ? `<button class="say snd nsnd" data-say="${esc(text)}" aria-label="Play again">${icon('sound')}</button>` : zh(q)}${q.kind === 'gap' ? `<p class="nen">${esc(q.e)}</p>` : ''}</div>
    <div class="nopts nans${q.o.every(x => x.length < 16) ? ' two' : ''}">${q.o.map((o, j) => `<button class="nopt" data-j="${j}"${han.test(o) ? ' lang="zh-CN"' : ''}><b>${esc(o)}</b></button>`).join('')}</div><button class="btn nskip">I don’t know</button></div>`;
  settled(); const at = V.n; if (q.kind === 'hear') setTimeout(() => { if (V.n === at && V.at === 'test' && $('.nsnd')) speak(text); }, show ? 500 : 260);
  let over = false;
  const done = async (how, b) => {
    if (over) return; over = true; b?.classList.add('go'); const side = q.kind === 'hear' ? 'Listening' : q.kind === 'gap' ? 'Grammar and use' : 'Reading', T = V.tally[side] ||= [0, 0]; T[1]++; if (how === 'yes') T[0]++; else V.miss.push({ t: q.t, p: q.p, e: q.kind === 'gap' ? q.e : q.right, w: q.kind === 'gap' ? q.right : '' });
    V.s = M.answer(V.s, q.lv, how); V.n++; const v = M.mean(V.s), w = Math.min(3.4, 1.5 * M.spread(V.s)); move(v, w, 700); await wait(calm() ? 0 : 260); if (V.at !== 'test' || !V.s) return; stop();
    if (M.enough(V.s)) { V.lv = v; V.s = null; V.q = null; $('.nqi')?.classList.add('out'); await wait(calm() ? 0 : 420); return result(); }
    $('.nqi')?.classList.add('out'); await wait(calm() ? 0 : 130); if (V.at === 'test' && V.s) question();
  };
  $('.nans').onclick = e => { const b = e.target.closest('.nopt'); if (b) done(q.o[+b.dataset.j] === q.right ? 'yes' : 'no', b); }; $('.nskip').onclick = e => done('skip', e.currentTarget);
}

/* ---------- where to begin ---------- */
// The course, and the very chapter of it. Only what is written is ever offered: a course still to come is kept as "Later", and when their own
// level has no chapters yet, the nearest chapter there is takes its place. A course that needs everyday Chinese first begins with Summit.
let CAMPD = null; const chapters = () => camp().then(d => { CAMPD = d; }, () => {});
const openTo = (want, words) => made(want) && !(M.NEEDS[want.id] > words) ? want : courseOf('summit');
function begin() {
  const s = saved(), want = courseOf(s.want || s.c) || courseOf(M.fits(s.why, s.min || 30)), c = openTo(courseOf(s.c) || want, s.words), own = c.stages[M.startIn(c, s.words).stage];
  const lists = Object.fromEntries(c.stages.map((S, i) => [i, S.camp ? CAMPD?.chapters.map((x, k) => ({ ...x, id: 'b' + (k + 1) })) || [{ id: 'b1', stops: true }] : S.live ? D.units.map(u => ({ id: u.id, en: u.en, stops: true })) : null]).filter(x => x[1]));
  const at = M.madeIn(c, s.words, lists), S = c.stages[at.stage];
  return { c, S, later: want.id !== c.id ? `Later: ${want.name}` : own.live ? '' : `${own.name} is being made`, ...at };
}
const laterLine = b => b.later ? `<p class="cosoon">${esc(b.later)}</p>` : '';
const startLine = b => `${esc(b.c.name)} · ${esc(b.S.name)}, Chapter ${b.n}`;
function depart(b) { choose(b.c.id); if (b.c.id === 'summit') toStage(b.S.camp ? 1 : 5); setOption('from', b.id); keep({ on: Date.now() }); sfx('unit'); go('learn', { fresh: true }); const id = D.unit[b.id] && nextStop(); if (id) go(id); }   // the lesson opens; Back from it is Learn

/* ---------- where you stand ---------- */
async function result() {
  const come = chapters();
  const lv = V.lv, words = M.wordsAt(lv), from = { ...now }; const T = Object.entries(V.tally);
  keep({ lv: +lv.toFixed(2), words, t0: Date.now(), why: V.ask.why, c: null, want: '', ts: T });
  const told = T.length || V.miss.length ? tuck('Your answers', `${T.length ? `<ul class="nskill">${T.map(([k, [a, b]]) => `<li><span>${k}</span><i style="--p:${a / b}"></i><em class="num">${a} of ${b}</em></li>`).join('')}</ul>` : ''}${V.miss.length ? `<button class="btn wide nmiss">Words to look at<em class="num">${V.miss.length}</em></button>` : ''}`, 'ntold') : '';
  screen('result', `${dial('<small>Your level</small><b class="nlvl"></b><span class="nwords num"></span>')}
    <div class="nres"><div class="nrec"></div>${told}</div>`, { back: false });
  first(); await come; if (V.at !== 'result') return; const b = begin();
  $('.nrec').innerHTML = `<p class="nfrom"><small>Start here</small>${startLine(b)}</p><button class="btn main wide ngo1">Start lesson</button><button class="nlink nnext">Goal and date</button>`;
  $('.ngo1').onclick = () => depart(b); const nx = $('.nnext'); if (nx) nx.onclick = way; const m = $('.nmiss'); if (m) m.onclick = missed;
  Object.assign(now, from); set(now.v, now.w); const L = $('.nlvl'), W = $('.nwords'); L.textContent = lvText(lv, words); L.classList.toggle('nlong', L.textContent.length > 8);
  await move(lv, .02, 1500, e => { W.textContent = words ? `about ${Math.round(words * e / 10) * 10 || 0} words` : 'A fresh start'; });
  $('.n-result')?.classList.add('set'); if (words) W.textContent = `about ${words.toLocaleString('en')} words`; sfx('unit'); try { navigator.vibrate?.([10, 50, 18]); } catch { /* not allowed here */ }
}
async function missed() {
  const { openSheet } = await import('./core.js');
  openSheet(`<h1 class="mid">Words to look at</h1><ul class="nml">${V.miss.map(x => `<li><button class="say" data-say="${esc(x.t.join(''))}" aria-label="Play audio">${icon('sound')}</button><div><p class="nzh s" lang="zh-CN">${glue(x.t).map(([i, w, tail]) => `<span${x.w === w ? ' class="nhit"' : ''}><small>${esc(x.p[i] || '')}</small><b>${esc(w + tail)}</b></span>`).join('')}</p><p class="nen">${esc(x.e)}</p></div>${x.t.length === 1 && D.byWord?.[x.t[0]] ? starBtn(x.t[0]) : ''}</li>`).join('')}</ul>`);
}

/* ---------- the way ---------- */
// a way saved on a course that has no lessons yet goes on with the one that has, and the wish is kept
const best = gs => (gs[Math.min(gs.length - 1, 1)] || gs[0])?.i ?? null;
const R = () => { const s = saved(), a = courseOf(s.c), c = openTo(a, s.words), gs = M.goals(c, s.words); const g = (c === a && gs.find(x => x.i === s.g)) || gs.find(x => x.i === best(gs)) || null; return { s, c, gs, g }; };
function first() { const s = saved(), want = courseOf(M.fits(s.why, s.min || 30)), c = openTo(want, s.words); keep({ c: c.id, want: want.id, g: best(M.goals(c, s.words)), min: s.min || 30 }); }
const when = d => { const t = new Date(Date.now() + d * DAY); return d > 330 ? t.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : t.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); };
// short enough for half a row: the day while it is near, the month when it is far
const soon = k => new Date(k + 'T12:00').toLocaleDateString('en-US', Date.parse(k) - Date.now() > 330 * DAY ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' });
function way() {
  const { s, c, gs, g } = R(); if (s.c !== c.id) { keep({ c: c.id, want: s.want || s.c, g: g.i }); return way(); }
  const by = byDay(), b = begin(), i = M.EFFORT.indexOf(s.min), more = COURSES.filter(x => openTo(x, s.words) === x && M.goals(x, s.words).length); if (!CAMPD) chapters().then(() => { if (CAMPD && V.at === 'way') way(); });
  screen('way', `<h1 class="nwt">Your way</h1><p class="narr"><small>You arrive</small><b></b><span></span></p>
    <div class="neff" role="slider" tabindex="0" aria-label="Time a day" aria-valuemin="0" aria-valuemax="${M.EFFORT.length - 1}" style="--i:${Math.max(0, i)};--m:${M.EFFORT.length - 1}"><b class="num"></b><div class="nef"><i class="nel"></i>${M.EFFORT.map((_, k) => `<u style="--k:${k}"></u>`).join('')}</div></div>
    <div class="nset"><button class="btn ngoal"><small>Goal</small><b>${esc(g.name)}</b>${icon('down')}</button><button class="btn nby"><small>Arrive by</small><b>${by ? soon(by) : 'Any day'}</b>${icon('calendar')}</button></div>
    ${tuck('Your route', `<ol class="nroute"></ol>${laterLine(b)}<div class="nsoon"></div>${more.length > 1 ? '<button class="btn wide nother">Another course</button>' : ''}<button class="nlink nredo">Take the test again</button>`, 'nroad')}
    <div class="ngo"><button class="btn main wide nstart">Start lesson</button></div>`, { back: false });
  paint(); slide($('.neff'));
  $('.ngoal').onclick = async () => { const v = await pickChoice({ title: 'Goal', groups: [{ items: gs.map(x => ({ v: String(x.i), t: x.name, sub: x.can })) }], value: String(g.i) }); if (v != null) { keep({ g: +v }); named(); refit(); way(); } };
  $('.nby').onclick = async () => { const v = await pickDate({ title: 'Arrive by', value: by, min: today(Date.now() + 7 * DAY), max: today(Date.now() + 3650 * DAY), clear: !!by }); if (v == null) return; setDay(v, g.name); refit(); way(); };
  if ($('.nother')) $('.nother').onclick = async () => { const v = await pickChoice({ title: 'Course', groups: [{ items: more.map(x => ({ v: x.id, t: x.name, sub: x.for })) }], value: c.id }); if (v != null && v !== c.id) { const a = M.goals(courseOf(v), s.words); keep({ c: v, want: '', g: best(a) }); named(); refit(); way(); } };
  $('.nstart').onclick = () => depart(b);
  // a press inside the fold draws the page again and leaves the fold open
  if (V.road) $('.nroad .tuckb').click(); $('.nroad').addEventListener('click', () => { V.road = $('.nroad')?.classList.contains('tkopen'); });
  $('.nredo').onclick = () => { V.ask = {}; ask(0); };
  $('.nsoon').onclick = e => { const f = e.target.closest('[data-g]'); if (f) { keep({ g: +f.dataset.g }); named(); refit(); return way(); } const b = e.target.closest('[data-m]'); if (!b) return; const re = b.dataset.c !== c.id, a = courseOf(b.dataset.c); keep({ min: +b.dataset.m, ...(re ? { c: b.dataset.c, g: a.stages.findIndex(x => x.words >= g.words) } : {}) }); if (re) { named(); way(); } else { const el = $('.neff'); el.style.setProperty('--i', M.EFFORT.indexOf(+b.dataset.m)); paint(); } };
}
// a date asks for so much a day: the effort follows it, to the next step that is enough
function refit() { const { s, c, g } = R(), by = byDay(); if (!by || !g) return; const m = M.minutesFor(c.id, s.words, g.words, Math.round((Date.parse(by) - Date.now()) / DAY)); keep({ min: m ? M.EFFORT.find(x => x >= m) : M.EFFORT.at(-1) }); }
function paint() {
  const { s, c, g } = R(), by = byDay(), b = begin(), d = M.daysFor(c.id, s.words, g.words, s.min), box = $('.n-way'); if (!box) return;
  $('.narr b', box).textContent = when(d); const late = by && Date.now() + d * DAY > Date.parse(by) + 3 * DAY, early = by ? Math.round((Date.parse(by) - Date.now()) / DAY) - d : 0;
  $('.narr span', box).textContent = !by ? `about ${M.span(d)} from now` : late ? `${M.span(-early)} after ${dateText(by)}` : early > 6 ? `${M.span(early)} early` : 'on time'; $('.narr', box).classList.toggle('late', !!late);
  const el = $('.neff', box), t = M.timeText(s.min); $('b', el).textContent = `${t} a day`; el.setAttribute('aria-valuenow', M.EFFORT.indexOf(s.min)); el.setAttribute('aria-valuetext', t + ' a day');
  const more = M.sooner(c.id, s.words, g.words, s.min).filter(o => made(courseOf(o.course))), fit = late ? M.goals(c, s.words).filter(x => x.i < g.i && Date.now() + M.daysFor(c.id, s.words, x.words, s.min) * DAY <= Date.parse(by)).at(-1) : null;
  $('.nsoon', box).innerHTML = (fit ? `<button class="nopt" data-g="${fit.i}"><span><b>${esc(fit.name)} by ${dateText(by)}</b><small>${M.timeText(s.min)} a day</small></span>${icon('flag')}</button>` : '') + more.map(o => `<button class="nopt" data-m="${o.min}" data-c="${o.course}"><span><b>${M.span(o.days)} sooner</b><small>${o.course !== c.id ? esc(courseOf(o.course).name) + ', ' : ''}${M.timeText(o.min)} a day</small></span>${icon('bolt')}</button>`).join('');
  const st = M.startIn(c, s.words), stops = c.stages.slice(st.stage, g.i + 1);
  $('.nroute', box).innerHTML = `<li class="here"><i></i><span><b>Today</b><small>${lvText(s.lv, s.words)}${s.words ? ` · about ${s.words.toLocaleString('en')} words` : ''}</small></span></li><li class="nstn"><i></i><span><b>${esc(b.S.name)}, Chapter ${b.n}</b><small>${esc(b.name)}</small></span></li>` + stops.map((x, k) => `<li class="${st.stage + k === g.i ? 'nlast' : ''}"><i></i><span><b>${esc(x.name)}</b><small>${esc(x.can)}</small></span><em>${when(M.daysFor(c.id, s.words, x.words, s.min))}</em></li>`).join('');
}
function slide(el) {
  const N = M.EFFORT.length - 1; let g = null;
  const to = i => { i = Math.max(0, Math.min(N, i)); if (M.EFFORT[i] === saved().min) return; keep({ min: M.EFFORT[i] }); el.style.setProperty('--i', i); sfx('tick'); try { navigator.vibrate?.(5); } catch { /* not allowed here */ } paint(); };
  const at = x => { const r = $('.nef', el).getBoundingClientRect(), w = $('.nel', el).offsetWidth; return Math.round((x - r.left - w / 2 - 6) / (r.width - w - 12) * N); };
  el.onpointerdown = e => { if (!e.isPrimary || e.button) return; g = e.pointerId; try { el.setPointerCapture(g); } catch { /* fine */ } el.classList.add('hold'); if (e.target.closest('.nef')) to(at(e.clientX)); };
  el.onpointermove = e => { if (e.pointerId === g) to(at(e.clientX)); }; el.onpointerup = el.onpointercancel = () => { g = null; el.classList.remove('hold'); };
  el.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); to(M.EFFORT.indexOf(saved().min) + d); } };
}
// the one line other pages show: start here, or where the way stands
export function navCard() {
  const s = saved(); if (!s?.c || s.lv == null) return `<a class="navc" href="#navigator">${mark()}<span><b>HSK Navigator</b><small>Find your level and your way</small></span>${icon('right')}</a>`;
  const { c, g } = R(); if (!g) return ''; return `<a class="navc" href="#navigator">${mark()}<span><b>${esc(g.name)}, ${when(M.daysFor(c.id, s.words, g.words, s.min))}</b><small>${esc(c.name)} · ${M.timeText(s.min)} a day</small></span>${icon('right')}</a>`;
}
const mark = () => `<svg class="navm" viewBox="0 0 48 48" aria-hidden="true"><path d="M8.5 35.5A20 20 0 1 1 39.5 35.5"/><path class="p" d="M24 24L31.5 11.5"/><circle cx="24" cy="24" r="3"/></svg>`;
