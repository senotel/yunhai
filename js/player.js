import { grow } from './unfold.js';
import { tuck } from './ui.js';
import { offer, thenScene, hasThen } from './then.js';
import { outRow } from './out.js';
import { hook } from './hooks.js';
import { state, save, countReview, setOption, stopDone } from './store.js';
import { speak, stop, warm, read1 } from './audio.js';
import * as speech from './speech.js';
import { chime, sfx, sfxReset } from './sfx.js';
import { recall } from './srs.js';
import { openPic, stepsFor, teachFirst, again, isPunct, shuffle, nodesOf, EAR, TIER, strangers, sents, taughtBefore } from './exercises.js';
import { G, loadGrammar, stopSteps, back as backPoints, mixIn, learned } from './grammar.js';
import { go, goBack } from './back.js';
import { built, FLAG } from './forget.js';
import { awake } from './awake.js';
import { round } from './further.js';
import { vary, place } from './vary.js';
import { clear, inside, light, look } from './backdrop.js';
import { OPEN, SETS, maps, has, live as inDepth } from './depth.js';
import { regain, dueFor, warmFor, known, mark, commit, stash, stashed, unstash, lastLeft, hasPlace, stamp, paintFade } from './learn-memory.js';
import { noteAnswer } from './activity.js';
import { spring, tracker, project, rubber } from './sheet-drag.js';
import { diff, spot, chars as marked, words as wordDiff } from './learn-diff.js';
import { icon } from './icons.js';
import { glass } from './glass.js';
import { $, $$, D, tones, libOf, main, esc, pos, photo, monogram, medal as medalOf, plain, say, slow, starBtn, token, line, senseIn, glue, sentence, literalBtn, loadTheme, loadStrokes, loadMore, loadPlan, dueCards, nodeOf, nodeTitle, after, done, nodeIds, openSheet, closeSheet, hidePop, streak } from './core.js';
import { openDisplay, askReading, undoBoth } from './display.js';
import { openReport } from './report.js';
import { moment, span } from './film-time.js';
import { unitDeck, closeDeck } from './deck.js';
import { settled } from './settle.js';
import { scoreCard } from './word-score.js';
import { toneRow } from './tone-shape.js';
import { toneKey } from './tools-level.js';
import { rightOrder } from './orders.js';
import { whyUsual } from './usual.js';
import { noteFor, trailSteps, PAIRS } from './natural.js';
import { naturalSteps } from './natural-steps.js';
import { FIRST, firstSteps } from './first-lesson.js';
import { courseOf } from './paths.js';
import { tookMinutes, minutesOf, stretch, partWith, actOf } from './minutes.js';
import { canOf, gainOf, noteOf, took, tookAll, long, when } from './flow.js';
import { alive, steps as campSteps, queue as campQueue } from './camp.js';
import { touch, even, TOUCH, OPEN as INPLACE } from './touch.js';
import { showHow } from './show-how.js';
import { inkNow, followInk, HINT } from './ink.js';

let run = null, live = 0, quietUntil = 0, pct = 0;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// PLAN: bump when the shape of steps changes. A place saved under an older plan, or before the chapter's content changed, is dropped.
// a word needs its card again when it was never got right, or when the chance that it is still there has fallen under two in three
const lost = k => { const c = state.cards[k]; return !!D.byKey[k] && (!c || !c.g || recall(c, Date.now()) < .67); };
const ready = (q, seen) => { const made = new Set(state.log.filter(built).map(r => r[0])); return teachFirst(q, lost, k => !!D.byKey[k] && !made.has(k), seen).map(s => s.back && !state.cards[s.k] ? { type: 'word', k: s.k, first: 1 } : s); };
// a place kept from before: what is left of it is looked over again, since words may have slipped, or never been taught, since then
const carry = r => { const done = r.q.slice(0, r.i), rest = ready(r.q.slice(r.i), done), more = rest.length - (r.q.length - r.i); return { ...r, q: [...done, ...rest], n: (r.n || r.q.length) + more }; };
const taughtHere = () => (run?.q || []).slice(0, run?.i + 1).filter(s => s.type === 'word').map(s => s.k);
// never the same activity twice running (js/vary.js). Words met: those of this chapter with a card that went well
const mixed = (q, unit, prev, before = []) => vary(q, { met: [...before, ...unit.lessons.flatMap(l => l.words)].filter(k => state.cards[k]?.g || taughtHere().includes(k)), byKey: D.byKey, pool: unit.lessons.flatMap(l => l.words).map(k => D.byKey[k]).filter(Boolean), audio: !quiet(), prev });
const PLAN = 6, forget = id => unstash(id);
export const resumeId = lastLeft;
const homeOf = it => it.auto || 'discover.item.' + it.id;
const home = () => run?.made ? homeOf(run.made) : run?.course ? 'courses.' + run.course : 'learn';   // where leaving a lesson leads
export { hasPlace };
// One lesson of a part runs into the next: the frame stays, the last step slides out and the next lesson's first scene slides in
let seam = null;
const flow = (id, r) => { seam = { last: r.q?.at(-1) || null, on: !!$('.play>.stage', main) }; run = null; const p = $('.pane:not(.out)', main); if (p) p.inert = true; settled(); go(id); };
export const leave = () => { live++; stop(); closeDeck(); run = null; if (seam) return; clear(); document.body.classList.remove('playing'); };
const fail = () => { seam = null; main.innerHTML = '<div class="play end"><h1>This lesson didn’t load</h1><p>Check your connection, then try again.</p><div class="acts"><button class="btn" onclick="location.reload()">Try again</button></div></div>'; };
const quiet = () => Date.now() < quietUntil;

// A lesson made in Discover: the same player over a small chapter of its own, put together from the words' home chapters (js/made.js)
export async function openMade(item, n) {
  const mine = ++live, les = item.lessons[n], ws = les.words.map(k => D.byKey[k]).filter(Boolean), id = `z-${item.id}.z${n + 1}`, sig = 'z' + ws.map(w => w.k).join('') + item.flow.join(), u = { id: 'z-' + item.id, en: item.name, th: ws[0]?.th };
  document.body.classList.add('playing'); paintFade(); main.innerHTML = '<div class="wait" role="status"><i class="ybar"></i><p>Opening…</p></div>'; await askReading(); if (mine !== live) return;
  try {
    for (const [k, x] of Object.entries(item.lent || {})) if (D.byKey[k] && !D.byKey[k].s) D.byKey[k].s = x.s;   // (the dictionary's sentence for a word that has none)
    const hsk1 = ws.some(w => w.camp), ths = [...new Set([...ws.map(w => w.camp ? 0 : w.th), ...ws.map(w => item.lent?.[w.k]?.th)].filter(Boolean))], [themes, inks] = await Promise.all([Promise.all(ths.map(loadTheme)), Promise.all(ths.map(loadStrokes))]);
    if (mine !== live) return;
    // the sentence chosen for a word by whoever made the lesson; only one the library really has is used
    const said = {}; for (const w of ws) { const z = item.say?.[w.k]; if (z) { const s = (await libOf(w).catch(() => [])).find(s => plain(s) === z); if (s) said[w.k] = s; } }
    if (mine !== live) return;
    if (item.film) for (const w of ws) { const l = item.lines[w.k]?.[0]; if (l?.e) said[w.k] = l; }   // the film's own line, when it has a translation
    // HSK 1's own sentences are a word or two: to build one, the longest line of the word's chapter that holds it
    const longer = w => (w.camp && Object.values(D.unit[w.u].lines).filter(l => l.t.includes(w.w) && l.t.length < 9).sort((a, b) => b.t.length - a.t.length)[0]) || w.s;
    const homes = new Set(ws.map(w => w.u)), pics = themes.flatMap(t => t.units).filter(x => homes.has(x.id)).flatMap(x => x.pics.flat()).filter(p => ws.some(w => p.w === w.w));
    const none = { chats: [], says: [], notes: [], chars: [], talks: [], dialogues: [] }, unit = { ...none, id: u.id, lessons: [{ words: ws.map(w => w.k) }], pics: [pics] }, ink = Object.assign({}, ...inks, ...(hsk1 ? D.camp.units.map(x => x.ink || {}) : []));
    const near = [...(hsk1 ? D.camp.units.flatMap(x => x.words) : []), ...D.words.filter(w => !w.own && homes.has(w.u))].filter(w => !ws.includes(w)), pool = hsk1 && near.length > 6 ? near : [...near, ...shuffle(D.words.filter(w => !w.own && !homes.has(w.u))).slice(0, 60)];
    const kept = stashed(id, sig), old = kept && carry(kept), q = old?.q || (item.only ? a => a : ready)(stepsFor('z', unit, item.film ? { ...D.byKey } : D.byKey, { flow: item.flow, only: item.only, lines: hsk1 && item.only ? longer : undefined, pool, audio: !quiet(), strokes: new Set(Object.keys(ink)), hard: HARD, easy: EASY.c, due: [], known, care: les.care }));
    if (!old && !item.only) q.splice(0, q.length, ...mixed(q, unit)); if (!q.length) throw Error('no steps'); run = { id, i: 0, n: q.length, right: 0, asked: 0, missed: [], tally: {}, sp: [0, 0], ms: 0, ...old, q, unit, u, node: { n: 'z', t: item.lessons.length > 1 ? `Lesson ${n + 1}` : item.name, type: 'made' }, ink, sig, made: item, said, at: 0, no: n };   // a lesson left half way carries on where it was
    shell(); draw();
  } catch (e) { console.error(e); if (mine === live) fail(); }
}
function finishMade(r, score, taught) {
  const key = `z-${r.made.id}.z${r.no + 1}`, met = [...new Set((r.q || []).filter(s => s.type === 'word' && !s.back).map(s => s.k))], more = r.made.lessons[r.no + 1];
  stopDone(key, score); countReview(); save();
  const ks = met.length ? met : r.missed || [];
  main.innerHTML = `<div class="play end"><p class="kick">${esc(r.made.name)}</p>${r.asked ? `<p class="fig num"><span>${score}</span><small>%</small></p>` : ''}<h1>${more ? `${esc(r.node.t)} complete` : r.made.lessons.length > 1 ? 'Course complete' : 'Lesson complete'}</h1>
    <div class="score">${met.length ? `<div><b class="num">${met.length}</b><span>New word${met.length === 1 ? '' : 's'}</span></div>` : ''}<div><b class="num">${streak()}</b><span>Day streak</span></div><div><b class="num">+10</b><span>XP</span></div></div>
    ${r.made.film ? `<p class="fwatch">${icon('film')}Now watch <b class="num">${esc(span(r.made.film, r.made.lessons[r.no]))}</b></p>` : ''}
    ${ks.length ? `<h3>${met.length ? 'Words you met' : 'Worth another look'}</h3><ul class="recap card">${ks.map(k => D.byKey[k]).filter(Boolean).map(recapRow).join('')}</ul>` : ''}</div>
    <footer class="foot endf">${more ? `<a class="btn main go" href="#play.${r.made.id}.${r.no + 1}">Next${icon('right')}</a><a class="btn soft" data-back href="#${homeOf(r.made)}">Done</a>` : `<a class="btn main go" data-back href="#${homeOf(r.made)}">Done</a>`}</footer>`;
  run = null; settled(); scrollTo(0, 0); sfxReset('right'); sfx(r.asked && score === 100 ? 'perfect' : 'done');
}

export async function openNode(id) {
  const on = seam; seam = null; if (!on?.on) clear();
  const u = D.unit[id.split('.')[0]], more = id.endsWith('.more') && u.camp && round(u, D.camp.units, { done: state.done, cards: state.cards, names: ['林月', '林森'], shuffle }), node = more ? { n: 'more', t: 'Another round', type: 'camp', q: more } : nodeOf(id), mine = ++live; if (!node) { location.hash = 'learn'; return; }
  document.body.classList.add('playing'); paintFade(); if (node.type === 'trail') return openTrail(u, node, id); if (u.camp) undoBoth(); else await askReading(); if (mine !== live) return;   // (someone new to characters is not asked how to read them)
  if (u.camp) return openStop(u, node, id, on);
  if (node.type === 'cards') { clear(); const from = Date.now(), t = awake(); return unitDeck(u, id, res => finish({ id, u, node, deck: true, ...res, from, tm: Math.min(awake() - t, 6e4 * (res?.n || 20)) })); }
  if (!on?.on) main.innerHTML = '<div class="wait" role="status"><i class="ybar"></i><p>Opening…</p></div>'; warm(u.id, 'w' + u.th);
  try {
    const [theme, ink, more] = await Promise.all([loadTheme(u.th), loadStrokes(u.th), loadMore(u.th).catch(() => ({ s: {} })), loadGrammar()]); await loadPlan(u, theme.units.find(x => x.id === u.id));
    if (mine !== live) return;
    const point = G.list.find(p => p.u === u.id && p.n === node.n), unit = theme.units.find(x => x.id === u.id), drawn = !!unit.design?.q?.[node.n], sig = stamp(drawn ? unit : point || unit, PLAN), old = stashed(id, sig);
    const fresh = () => ({ id, i: 0, right: 0, asked: 0, missed: [], tally: {}, sp: [0, 0], ms: 0, q: mixed(point && !drawn ? stopSteps(point) : mixIn(ready(stepsFor(node.n, unit, D.byKey, { pool: D.words.filter(w => w.th === u.th), audio: !quiet(), strokes: new Set(Object.keys(ink)), hard: HARD, easy: EASY.c, owed: owedIn(unit), more: more.s, due: dueFor(u.id, D.byKey), warm: warmFor(u.id, D.byKey), known })), backPoints(node.n)), unit, on?.last) });
    // a place was kept: straight back to it. (Starting again is in the lesson's settings.)
    run = old ? { ...carry(old), id } : fresh(); run.n ||= run.q.length; run.tally ||= {}; run.sp ||= [0, 0]; Object.assign(run, { unit, u, node, ink, sig });
    shell(on); draw();
  } catch (e) { console.error(e); if (mine === live) fail(); }
}
// A Side Trail (js/natural.js): the same few steps for everyone, nothing in it is a course word
function openTrail(u, node, id) {
  const sig = 'n' + node.two.join(), old = stashed(id, sig), q = old?.q || trailSteps(node, shuffle, quiet()), unit = { id: u.id, lessons: [{ words: [] }], pics: [], chats: [], says: [], notes: [], chars: [], talks: [], dialogues: [] }; warm('nat');
  run = { id, i: 0, n: q.length, right: 0, asked: 0, missed: [], tally: {}, sp: [0, 0], ms: 0, ...old, q, unit, u, node, ink: {}, sig, at: 0 }; shell(); draw();
}
// The first lesson of a course that is not Summit (js/first-lesson.js)
export function openFirst(c) {
  live++; document.body.classList.add('playing'); paintFade(); warm('nat'); const f = FIRST[c], unit = { id: 'first', lessons: [{ words: [] }], pics: [], chats: [], says: [], notes: [], chars: [], talks: [], dialogues: [] };
  run = { id: 'first.' + c, course: c, i: 0, n: 0, right: 0, asked: 0, missed: [], tally: {}, sp: [0, 0], ms: 0, q: f.q(shuffle).filter(s => !quiet() || s.type !== 'gist1'), unit, u: { id: 'first', en: courseOf(c).name }, node: { n: 'first', t: 'First lesson', type: 'first' }, ink: {}, at: 0 }; run.n = run.q.length; shell(); draw();
}
function finishFirst(r) {
  const c = courseOf(r.course), f = FIRST[r.course], got = r.q.filter(s => r.knows?.[s.w]).length; state.done['first.' + c.id] = { s: 100, t: Date.now() }; save(); run = null;
  main.innerHTML = `<div class="play end fend"><div class="fscene"><img src="img/courses/${c.id}.webp" alt=""><div><h1>${esc(f.end || (got ? `${got} word${got === 1 ? '' : 's'} you never have to study` : 'You start right at the beginning'))}</h1><p>${esc(c.how)}</p></div></div></div><footer class="foot endf"><a class="btn main go" data-back href="#courses.${c.id}">Continue</a></footer>`; settled(); scrollTo(0, 0); sfx('done');
}
// A stop of Base Camp: its steps are written out in the course data, so nothing is chosen here but the order of the choices
async function openStop(u, node, id, on) {
  const sig = 'c3' + node.q.map(s => s.type + (s.k || s.n || s.s || '')).join(), old = stashed(id, sig), q = old?.q || [...campQueue(node, shuffle)]; warm('camp');
  const none = { chats: [], says: [], notes: [], chars: [], talks: [], dialogues: [] }, unit = { ...none, id: u.id, lessons: [{ words: u.words.map(w => w.k) }], pics: u.pics };
  u.words.forEach(w => { pyOf[w.w] ||= w.p; }); if (!old) q.splice(0, q.length, ...mixed(q, unit, on?.last, D.camp.units.slice(0, D.camp.units.indexOf(u)).flatMap(x => x.words || []).map(w => w.k)));
  run = { id, i: 0, n: q.length, right: 0, asked: 0, missed: [], tally: {}, sp: [0, 0], ms: 0, ...old, q, unit, u, node, ink: u.ink, sig, at: 0 }; shell(on); draw();
}
/* ---------- new words stand out; a word that has not been taught is explained ---------- */
// data/above.json: the words above HSK 4 in the course's sentences that the course does not teach (tools/above.py)
const HARD = new Set(), OLD = new Set(), EASY = { c: '' }; fetch('data/above.json').then(r => r.json()).then(a => { for (const t of a.hard) HARD.add(t); for (const t of a.old) OLD.add(t); EASY.c = a.easy || ''; }).catch(() => {});
const brief = g => (g || '').split(/[;(]/)[0].trim() || g;
const NEWHERE = new Set(['word', 'show', 'char', 'ways', 'meet1']);
const unmet = st => st.nw ? `<p class="unmet"><b lang="zh-CN">${esc(st.nw[0])}</b><i>${esc(st.nw[1])}</i><span>${esc(st.nw[2])}</span></p>` : '';   // a word of the line that has no card yet: told before it is asked
const dressKey = (pane, at, key) => $$(at + ' .tok', pane).forEach(t => { t.classList.add('nw'); if (key.includes($('b', t)?.textContent)) t.classList.add('aim'); });
function dress(pane, st) {
  const node = run.id.split('.')[1], kind = node[0], n = +node.slice(1); if (run.course) return st.type === 'meet1' ? dressKey(pane, '.nw2', st.key) : undefined; if (run.node?.type === 'trail') return st.type === 'ways' ? dressKey(pane, '.nw2', PAIRS[st.n].key) : undefined;
  const fresh = new Set(run.u.camp ? [...run.u.words.map(w => w.w), '林月', '林森'] : kind === 'l' || kind === 'p' ? run.unit.lessons[n - 1]?.words : kind === 's' || kind === 'z' ? run.unit.lessons.flatMap(l => l.words) : []);   // in the story, all the chapter's words
  const met = new Set(kind === 'z' ? [...run.unit.lessons[0].words, ...Object.keys(state.cards)] : run.q.slice(0, run.i + 1).filter(s => s.type === 'word').map(s => s.k));
  // the meaning printed is the one the word has in this sentence (core.js senseIn). A later course word used in an
  // everyday sense (白 as white, 才 as only then) is no stranger; used in the sense the course will teach, it is.
  const here = {}; for (const s of sents(st, run.unit, D.byKey)) s.t.forEach((t, i) => { here[t] ||= senseIn(s, i); });
  const odd = strangers(st, run.unit, D.byKey, { limit: taughtBefore(node, run.unit, D.byKey), hard: HARD, old: OLD, met, one: true })
    .filter(t => !D.byWord[t] || (here[t] ? here[t].main : !OLD.has(t) && t.length > 1));
  // one thing is marked: the word this step asks for, or the lesson's words where the step is about no single one. Anything else answers a tap.
  // Never a tile: a marked tile would say that it belongs. The pinyin stands over the word itself, not a second time over its example.
  const aim = st.type === 'scene' || st.type === 'question' || st.type === 'gist' || st.type === 'heard' || st.type === 'reads' || TOUCH.has(st.type) ? new Set() : st.type === 'gram' ? new Set(G.by[st.gid]?.keys) : st.gid ? new Set() : st.k && D.byKey[st.k] ? new Set([D.byKey[st.k].w]) : fresh;
  const asks = QUICK.has(st.type) || ['chat', 'order', 'note', 'type'].includes(st.type);   // in a question nothing is marked: only the answer under it is
  const intro = NEWHERE.has(st.type);   // "Pinyin on new words only": on the screen that introduces a word, over that word; never in a question
  const paint = () => { for (const t of $$('.tok:not(.dr),.tile:not(.dr)', pane)) { t.classList.add('dr'); const x = t.dataset.t ?? ($('b', t) || t).textContent; if (aim.has(x) && !t.matches('.tile') && !(asks && !t.closest('.foot'))) t.classList.add('aim'); if (intro && aim.has(x) && !t.closest('.eg')) t.classList.add('nw'); if (odd.includes(x)) t.classList.add('unk'); } };
  paint(); new MutationObserver(paint).observe(pane, { childList: true, subtree: true });
}

// Words of a chapter that moved into a New words stop already finished (unit.moved, set by the course data) and so have no card yet
const owedIn = unit => { const mv = new Set(unit.moved || []); return !mv.size ? [] : unit.lessons.flatMap((l, i) => state.done[`${unit.id}.l${i + 1}`] ? l.words.filter(k => mv.has(k) && !state.cards[k]) : []); };

// the time spent in a lesson: from touch to touch and step to step, two minutes at most for one of them, so that a phone left lying does not count
const beat = () => { if (!run) return; const t = awake(); run.tm = (run.tm || 0) + Math.min(t - (run.tl ?? t), 12e4); run.tl = t; };
addEventListener('pointerdown', beat, { capture: true, passive: true });
function keep() { beat(); const { id, q, n, right, asked, missed, tally, sp, ms, sig, tm, from } = run, i = reached(); stash(id, sig, { q, i, n, right, asked, missed, tally, sp, ms, tm, from }); }

/* ---------- the frame: it stays put while the steps slide past ---------- */
function shell(on) {
  run.t0 = awake(); run.i0 = run.i; run.tl = run.t0; run.from ||= Date.now(); run.span = !run.made && !run.course && run.u.th && run.node.n !== 'more' && run.node.type !== 'trail' ? stretch(run.u, run.node.n) : [0, 1]; pct = part(run.i);
  if (run.u.camp) { const at = q => q.find(s => s.type === 'arrive')?.n, x = run.u.places[at(run.q) || run.u.stops.filter(s => state.done[`${run.u.id}.${s.n}`]).map(s => at(s.q)).filter(Boolean).pop()]; x ? inside(x.art, run.id, alive) : clear(); }
  else { const set = run.unit.design?.pic?.[run.node.n], o = !set && run.unit.open?.[+run.id.split('.l')[1] - 1], pic = set ? openPic(run.unit, { pic: set }) : o ? openPic(run.unit, o) : run.u.pic || run.unit.pics?.flat()[0]?.pic, n = OPEN[(set || o) && pic?.p]; if (SETS.has(run.id.match(/^t(\d+)/)?.[1])) maps(run.id.match(/^t(\d+)/)[1]); pic ? light(pic, run.id, n && { hd: `art/open/${pic.p}.webp`, id: 'o' + pic.p, n }) : clear(); }
  if (on?.on && $('.play>.stage', main)) return;   // the same frame: its buttons already speak of the lesson that is running
  main.innerHTML = `<div class="play"><header class="ptop"><button class="ib quit" aria-label="Leave">${icon('x')}</button>
    <button class="hop hb" aria-label="Previous exercise" disabled>${icon('left')}</button><div class="track" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" style="--v:${pct / 100}"><b><span></span></b><i class="tip"><i class="burst"></i></i></div><button class="hop hf" aria-label="Next exercise" disabled>${icon('right')}</button>
    <button class="ib disp" aria-label="Lesson options">${icon('dots')}</button></header><div class="stage"></div></div>`;
  $('.quit').onclick = quit; $('.hb').onclick = () => hop(-1); $('.hf').onclick = () => hop(1); $('.disp').onclick = menu;
}
// Leaving asks nothing: the place is kept, and one tap on Learn is back at it
const reached = () => Math.max(run.top || 0, run.i);
export const midway = () => !!run && reached() > 0 && run.i < run.q.length;
const save1 = () => { if (midway()) keep(); };
export const backOut = () => { save1(); return home(); };
function quit() { save1(); goBack(home()); }
// what can be done in this lesson, short enough to stand on one screen; how it reads and sounds is one step further (js/display.js)
function menu() {
  const st = run.q[run.i], ear = st && !quiet() && (EAR.has(st.type) || ['pairs', 'reply'].includes(st.type)), row = (k, i, t, on = '') => `<li><button data-lm="${k}">${icon(i)}<span><b>${t}</b></span>${on}</button></li>`;
  const sh = openSheet(`<h1 class="mid">This lesson</h1><ul class="nodes lmenu">${row('skip', 'next', 'Skip this exercise')}${ear ? row('ear', 'noear', 'Can’t listen now') : ''}${row('words', 'list', 'Words in this chapter', icon('right'))}${row('rep', 'flag', 'Report a problem', icon('right'))}${row('set', 'gear', 'Settings', icon('right'))}${row('over', 'redo', 'Start again')}</ul>`);
  let sure = false; $('.lmenu', sh).onclick = e => {
    const b = e.target.closest('[data-lm]'), k = b?.dataset.lm; if (!k) return;
    if (k === 'skip') next(); if (k === 'ear') cantListen(); if (k === 'rep') openReport(run); if (k === 'set') openDisplay();
    if (k === 'words') openSheet(`<h1 class="mid">Words in this chapter</h1><ul class="recap">${(run.made || run.u.camp ? run.unit.lessons[0].words.map(k => D.byKey[k]) : D.words.filter(w => w.u === run.u.id)).map(recapRow).join('')}</ul>`);
    if (k === 'over') { if (!sure) { sure = true; $('b', b).textContent = 'Tap again to start over'; return; } const id = run.id; closeSheet(); forget(id); openNode(id); }
  };
}
function cantListen() {
  openSheet(`<div class="ask2"><h1>Can’t listen now?</h1><p>Listening exercises will be skipped, and come back in 15 minutes.</p><button class="btn wide main okq">Skip listening</button><button class="btn soft wide stay">Cancel</button></div>`, 'dialog');
  $('.stay').onclick = closeSheet; $('.okq').onclick = () => { quietUntil = Date.now() + 9e5; stop(); closeSheet(); EAR.has(run.q[run.i].type) ? next() : draw(); };
}
// a word of a film course: when it is said, and the line itself unless it is already the sentence above
const fromFilm = (w, s) => { const l = run.made?.lines?.[w.k]?.[0]; return !l ? '' : `<div class="fline">${icon('film')}<b class="num">${esc(moment(run.made.film, l.ep, l.at) || run.made.name)}</b>${l === s ? '' : `<div>${line(l)}</div>${say(plain(l))}`}</div>`; };
const recapRow = w => `<li><span class="wz">${token(w.w, w.p)}</span><span>${esc(w.g)}</span>${say(read1(w.w, w.p))}</li>`;
// one example in a list of examples: an optional mark, the sentence, its audio
const xrow = (s, mark = '') => `<li>${mark}<div>${line(s)}<p class="en">${esc(s.e)}</p></div>${say(plain(s))}</li>`;

// quiet: the scene is about somebody else than the person in the lesson's photograph, so the picture is only a dark, soft light
const EVEN = new Set(['word', 'cloze', 'type', 'gq', 'gram']);
const stand = st => look(st.type === 'arrive' || st.type === 'hook' || INPLACE.has(st.type), st.type === 'word' || TOUCH.has(st.type) && !INPLACE.has(st.type), false, !!st.quiet);
function draw() {
  if (quiet() && run.i >= reached() && run.q.slice(run.i).some(s => EAR.has(s.type))) run.q = [...run.q.slice(0, run.i), ...mixed(run.q.slice(run.i).filter(s => !EAR.has(s.type)), run.unit, run.q[run.i - 1], taughtHere())];
  if (run.i >= run.q.length) return finish(run);
  run.top = reached(); const gone = run.panes?.get(run.q[run.i]); if (gone) return again1(gone);
  keep(); stop(); hidePop(); run.hint = run.swap = false; run.plays = 0; run.at = Date.now(); run.aw = awake();
  const st = run.q[run.i], w = D.byKey[st.k], stage = $('.stage'), old = $('.pane:not(.out)', stage), pane = document.createElement('div');
  bar();
  $('.track').classList.remove('won');
  pane.className = 'pane is-' + st.type; pane.innerHTML = '<div class="step"></div><footer class="foot"></footer>';
  (run.panes ||= new Map()).set(st, pane); stage.append(pane); scrollTo(0, 0); settled(); stand(st);
  STEPS[st.type](st, w, $('.step', pane), $('.foot', pane)); if (!run.i && SCENE.has(st.type)) timed($('.foot .go', pane)); glass(pane); if (run.unit && run.id) dress(pane, st);
  if (st.again) $('.step', pane).insertAdjacentHTML('afterbegin', `<p class="was">${icon('redo')}Previous mistake</p>`);
  fitStep(pane, st.type); if (EVEN.has(st.type)) even($('.step', pane));   // no character is left alone on the last row
  if (old) {
    const a = $('.step>.ask:first-child', old), b = $('.step>.ask:first-child', pane), same = a && b && a.textContent === b.textContent;
    old.classList.remove('in', 'late', 'back'); old.classList.add('out'); old.inert = true; pane.classList.add('in'); pane.classList.toggle('late', !!$('.foot.result', old));   // the button waits until the answer sheet is out of its place
    [old, pane].forEach(x => x.classList.toggle('keep', !!same));
    away(old);
  }
}
// the first scene of a lesson: its button says what comes and how long it takes this learner
const SCENE = new Set(['arrive', 'lead']), timed = b => { if (b && !b.disabled && run.u?.th && !run.made) b.insertAdjacentHTML('beforeend', `<em class="yf-min num">${minutesOf(run.u, run.node)} min</em>`); };
// The two small arrows beside the bar: back to any exercise already seen, just as it was left, and forward again to the one still to do.
// Nothing is asked or counted twice, and an exercise that has not been reached is only reached by doing it.
const away = p => setTimeout(() => { if (p.classList.contains('out')) p.remove(); }, calm() ? 0 : 180);
function hops() { const b = $('.hb'), f = $('.hf'); if (b) { b.disabled = !run.i; f.disabled = run.i >= reached(); } }
function hop(d) { const to = run.i + d; if (to < 0 || to > reached() || run.i >= run.q.length) return; clearTimeout(run.q[run.i].t); closeSheet(); run.way = d; run.i = to; draw(); }
function again1(pane) {
  keep(); stop(); hidePop(); const st = run.q[run.i], old = $('.pane:not(.out)', $('.stage')); if (old === pane) return;
  run.hint = run.swap = false; run.plays = 0; run.at = Date.now(); run.aw = awake(); bar();
  pane.classList.remove('out', 'keep', 'in', 'back', 'late'); pane.inert = false; void pane.offsetWidth; pane.classList.add('in', ...(run.way < 0 ? ['back'] : [])); $('.stage').append(pane); scrollTo(0, 0); settled(); stand(st);
  if (old) { old.classList.remove('in', 'late', 'back', 'keep'); old.classList.add('out'); old.inert = true; away(old); }
}
// Everything a question needs stands above its button, on every screen: a step that is too tall is drawn tighter, one notch at a time
// (css/courses.css, "tight"), before it is seen, so nothing moves afterwards. Texts that are read by scrolling are left alone.
const LONG = new Set(['story', 'dialogue', 'talk', 'grammar', 'gram', 'lead', 'arrive', 'hook', ...INPLACE]);
function fitStep(pane, type) {
  const step = $('.step', pane), foot = $('.foot', pane); if (LONG.has(type) || !foot || foot.classList.contains('result')) return;
  const head = $('.stage').getBoundingClientRect().top + scrollY, over = () => Math.max(0, ...[...step.children].map(e => getComputedStyle(e).position === 'absolute' ? 0 : e.getBoundingClientRect().bottom)) - step.getBoundingClientRect().top + head + 8 - (innerHeight - foot.offsetHeight);
  // the picture gives way first, then the gaps and sizes, and it always keeps all the room that is left
  const pic = $('.hero-pic .photo,.bleed', step), LOW = [.8, 130, 110, 90, 64, 0]; step.classList.remove('t1', 't2', 't3', 't4', 't5');
  for (let n = 0; n < 6; n++) {
    if (n) step.classList.add('t' + n); if (pic) pic.style.height = '';
    const o = over(), h = pic?.offsetHeight; if (o <= 0) return;
    if (pic) { const to = Math.max(n ? LOW[n] : h * LOW[0], h - o); pic.style.height = to + 'px'; pic.style.aspectRatio = 'auto'; if (over() <= 0) return; if (n < 5) pic.style.aspectRatio = ''; }
  }
}
let fitW = innerWidth; addEventListener('resize', () => { const p = $('.play .pane:not(.out)'); if (p && innerWidth !== fitW) fitStep(p, (p.className.match(/is-(\w+)/) || [])[1]); fitW = innerWidth; });
const part = i => 100 * (run.span[0] + run.span[1] * i / Math.max(run.n, run.q.length));   // the bar is the whole part's: it goes on where the last lesson left it
function bar(spark) {
  hops();
  pct = Math.max(pct, part(run.i + (spark ? 1 : 0)));
  const t = $('.track'); t.setAttribute('aria-valuenow', Math.round(pct)); t.style.setProperty('--v', pct / 100);   // the bar is slid by transform (css/shell.css), never resized
  if (spark) { const b = $('.burst'); t.classList.add('won'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
}
const next = () => { closeSheet(); run.way = 1; run.i++; draw(); };
function cont(foot, label = 'Continue') { foot.innerHTML = `<button class="btn main go">${label}</button>`; $('.go', foot).onclick = next; }

/* ---------- the answer sheet ---------- */
// A right answer is quick and quiet: the tick, the line, its meaning. A word is added only when there is something true and unexpected to say
// about this learner (js/flow.js noteOf). A miss has no name for itself: the two answers beside each other say it.
const remark = (st, how, also, was) => { const n = noteOf({ again: st.again, also, rows: st.k == null ? [] : state.log.filter(r => r[0] === st.k), form: st.type, sec: how.sec, flags: how.flags, was, told: run.said1 ||= [] }); if (n) run.said1.push(n[0]); return n?.[1] || ''; };
const MARK = ok => `<i class="tick">${icon(ok ? 'yes' : 'no')}</i>`;
// body: [{ s, who }] sentences to show in full, or plain HTML
// fix: the words of s the learner did not get, shown in the colour of a right answer (and heavier, underlined)
// lite: a line that stands on the page above, whole and with its sound: here only what it means
const full = ls => ls.map(({ s, who, fix, fixc, lite }) => lite ? `<div class="fl lite"><i class="ab">${who}</i><p class="en">${esc(s.e)}</p></div>` : `<div class="fl${who || plain(s).length > 12 ? '' : ' big'}">${who ? `<i class="ab">${who}</i>` : ''}<div>${line(s, { mark: -1, fix, fixc })}<p class="en">${esc(s.e)}</p>${ls.length < 2 ? literalBtn(s) : ''}</div>${who ? say(plain(s)) : ''}</div>`).join('');
/* What the learner gave, and what it means: every wrong answer is shown beside the right one.
   mine: { lab: 'You chose' | 'You wrote' | 'You built', html }; why: one short line, only where the reason is known. */
// in Base Camp a word means what Base Camp taught: 好 is hǎo, good
const wordOf = t => run?.u.camp && D.camp?.words[t] || D.byWord[t];
const glossed = (g, not) => (run?.u.camp ? Object.values(D.camp?.words || {}) : D.words).find(x => x.g === g && x.w !== not);   // the word a meaning belongs to
const meansOf = t => brief(wordOf(t)?.g || D.dict[t] || '');
const wordMine = t => `<div class="gw"><span class="zh" lang="zh-CN">${token(t, wordOf(t)?.p || pyOf[t] || '')}</span><p>${esc(meansOf(t)) || '<span class="nomean">not a word on its own</span>'}</p></div>`;
// (a line that differs in most of its words is a different sentence: marking every word would say nothing)
const sentMine = (s, off) => `<div class="fl"><div>${line(s, { mark: -1, off: off && off.length * 2 <= s.t.length ? off : null })}${s.e ? `<p class="en">${esc(s.e)}</p>` : ''}</div></div>`;
const others = (opts, pick, right, show) => opts.filter(o => o !== pick && o !== right).map(show);
const textMine = (t, sub) => `<p class="ans1">${esc(t)}</p>${sub ? `<p class="en">${sub}</p>` : ''}`;
// a sentence put together from tiles: the words as given, the wrong ones marked, and what can honestly be said about the slip
let muteUntil = 0;   // the learner cannot speak just now
function builtMine(given, s, off) {
  const want = s.t.filter(t => !isPunct(t)), extra = given.filter(t => !want.includes(t)), sorted = a => [...a].sort().join('|');
  const why = sorted(given) === sorted(want) ? ''
    : extra.length ? `Not needed: ${extra.join('、')}` : '';
  return { mine: { lab: 'You built', html: `<div class="fl"><div><span class="zh built" lang="zh-CN">${given.map((t, i) => `<span class="tok${off.includes(i) ? ' off' : ''}"><b>${esc(t)}</b></span>`).join('')}</span></div></div>` }, why, own: 1 };
}
// Another right way to put it: the learner's own line stays on top, the one the course teaches under it.
const alsoRight = (x, s) => ({ mine: { also: 1, why: whyUsual(x, plain(s)), lab: 'Yours is right', html: `<p class="zh built" lang="zh-CN">${esc(bare(x))}</p>` } });
// aloud: the Chinese of the right answer. Every answer has one: it is said at once, and again from the button beside the verdict. Several lines are joined by a line break.
// Natural Speech is on: under the answer, what people say in that moment. Once a lesson for each line
const everyday = said => { const p = run.node?.type === 'trail' || run.course ? null : noteFor(said) || noteFor(D.byKey[run.q[run.i]?.k]?.w); if (!p || (run.told ||= []).includes(p.why)) return ''; run.told.push(p.why); return `<div class="natl"><small>${icon('dialogue')}In real life</small><div>${line(p.n, { mark: -1 })}<p class="en">${esc(p.n.e)}</p></div>${say(plain(p.n))}</div>`; };
const dom = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d; };
const zhIn = el => { const c = el.cloneNode(true); $$('small,em,.tiles,.en,i.mark', c).forEach(x => x.remove()); return c.textContent.replace(/\s/g, ''); };
// what can be read on the page above a low sheet: it is not said a second time in the sheet
function inSight(pane) {
  const low = innerHeight - 170, es = $$('.step :is(.zh,p,.hero,.passage,.tray,.typed,.bub,.opts button)', pane).filter(e => { const r = e.getBoundingClientRect(); return r.height && r.top > 40 && r.bottom <= low && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); });
  const zh = es.map(e => bare(zhIn(e))).join('|'), one = t => t.replace(/\s+/g, ' ').trim(), en = es.map(e => one(e.innerText)).join('|'); return { zh: t => !!bare(t) && zh.includes(bare(t)), en: t => !!one(t) && en.includes(one(t)) };
}
// The sheet in two parts. Right: only what the page does not say yet. Wrong: the right answer, what was given, why; everything else waits under "More"
function sheetOf(ok, pane, body, { mine, why, rest, ctx, override }, st, aloud) {
  const d = dom(Array.isArray(body) ? full(body) : body), c = dom(ctx), top = dom(), more = dom(), see = inSight(pane), say1 = (h, to) => to.insertAdjacentHTML('beforeend', h), gw = $('.gw', d);
  const lits = [...$$('.lit', d), ...$$('.lit', c)]; lits.forEach(x => x.remove()); $$('.gp', d).forEach(x => x.replaceWith(gw));
  const lines = $$('.fl', d), lead = gw || lines.findLast(x => !x.matches('.lite')), rows = [...d.children];
  if (ok && mine?.also) say1(`<p class="lab">${/^Yours is/.test(mine.why || '') ? 'Also common' : 'Preferred answer'}</p>`, top);
  for (const x of rows) {
    if (!x.matches('.fl')) { if (ok && x !== gw && x.matches('.ans1') && (see.en(x.textContent) || see.zh(x.textContent))) continue; if (ok && x.matches('.en') && see.en(x.textContent)) continue; top.append(x); continue; }
    if (gw) { if (!ok && bare(zhIn(x)) !== bare(zhIn($('.zh', gw) || gw))) more.append(x); continue; }   // (a word that is a whole sentence by itself is not said twice)
    if (!ok) { if (x !== lead || top.querySelector('.ans1')) more.append(x); else { $('.ab', x)?.remove(); top.append(x); } continue; }
    const z = $('.zh', x), e = $('.en', x); if (e && see.en(e.textContent)) { if (!z || see.zh(zhIn(z))) continue; e.remove(); } else if (z && see.zh(zhIn(z))) { z.remove(); $('.say', x)?.remove(); x.classList.add('lite'); }
    top.append(x);
  }
  if (ok) for (const x of $$('.fl', c)) { const z = $('.zh', x); if (z && see.zh(zhIn(z))) { z.remove(); $('.say', x)?.remove(); x.classList.add('lite'); top.append(x); } else { more.replaceChildren(...c.childNodes); break; } }
  else more.append(...c.childNodes);
  $$('.fl', top).forEach(x => { const m = $$('.tok.fix', x); if (m.length * 2 > $$('.tok', x).length) m.forEach(t => t.classList.remove('fix')); if ($('.say', x)?.dataset.say === aloud) $('.say', x).remove(); });
  if (ok && $('.fl', top)) top.replaceChildren(...[...top.children].filter(x => !x.matches('.ans1')));   // the line with its meaning says it already
  if (ok) { if (!top.children.length && D.byKey[st.k]) say1(word1(D.byKey[st.k]), top); if (mine?.why) say1(`<p class="aw-why">${esc(mine.why)}</p>`, top); else if (why && st.gid) say1(`<p class="aw-why">${esc(why)}</p>`, more); say1(everyday(aloud), top); }
  else {
    if (mine) say1(given1(mine), top); if (why) say1(`<p class="aw-why">${esc(why)}</p>`, top);
    $$('.fl', more).forEach(x => { if (!$('.say', x) && $('.zh', x)) say1(say(zhIn($('.zh', x))), x); });
    if (rest?.length) say1(`<p class="lab">Other answers</p>${rest.map(h => `<div class="alli">${h}</div>`).join('')}`, more);
    const act = dom(); act.className = 'aw-act'; if (lits[0]) act.append(lits[0]); if (G.by[st.gid]) say1(`<button class="lit gxp" data-g="${st.gid}">${icon('tip')}Explain ${esc(G.by[st.gid].t)}</button>`, act); if (override) say1(`<button class="lit ovr">${icon('check')}I was right</button>`, act); if (act.children.length) more.append(act);
  }
  $$('p.why', top).forEach(x => { x.className = 'aw-why'; }); return { top: top.innerHTML, more: more.innerHTML };
}
// "You chose 双方, both sides": one line, the wrong characters marked in it
function given1(mine) {
  const d = dom(mine.html), z = $('.zh', d), en = $('.gw p,.en,.ans1', d); if (!z && !en) return `<div class="aw-you">${icon('no')}<div>${mine.lab} ${mine.html}</div></div>`;
  if (z) $$('.tok', z).forEach(t => { const x = document.createElement('span'); if (t.matches('.off')) x.className = 'off'; x.innerHTML = $('b', t)?.innerHTML || ''; t.replaceWith(x); }); return `<div class="aw-you">${icon('no')}<div>${mine.lab} ${z ? `<span class="aw-zh" lang="zh-CN">${z.innerHTML}</span> ` : ''}${en ? `<span>${en.innerHTML}</span>` : ''}</div></div>`;
}
function judge(ok, foot, body, { retry = true, override = false, title, voice: aloud, mine, why, rest, ctx, own } = {}) {
  const st = run.q[run.i], pw = run.pick && !ok && st.k ? D.byWord[run.pick]?.k || D.words.find(x => x.g === run.pick)?.k : null, how = { sec: (awake() - run.aw) / 1000, flags: (run.hint ? FLAG.hint : 0) | (run.plays > 2 ? FLAG.replayed : 0) | (run.swap ? FLAG.changed : 0) | (run.shown ? FLAG.gaveUp : 0), pick: pw && pw !== st.k ? pw : undefined }; let back = null; run.pick = null; if (run.shown) { title ||= 'Here it is'; run.shown = false; }
  const seen = st.dn; st.dn = 1;
  const was = st.k == null ? null : run.tally[st.k] && { ...run.tally[st.k] }, made = TIER[st.type] > 1 && !run.hint;
  if (seen) { /* counted before */ } else if (!st.again) { run.asked++; run.ms += Math.min(awake() - run.aw, 12e4); mark(run.tally, st.k, ok, made, st.type, how); noteAnswer(st.type, ok, run.node?.type); } else if (ok) regain(run.tally, st.k);
  if (ok && !st.again && !seen) run.right++;
  if (!ok && !seen) {
    if (st.gid) st.miss = 1;
    if (st.k && !run.missed.includes(st.k)) run.missed.push(st.k);
    if (retry && !st.fill && (st.again || 0) < 2) { back = again(st); delete back.dn; const l = run.q.at(-1), end = run.q.length, at = place(run.q, reached(), back, end); if (at == null) run.q.splice(end, 0, ...mixed([back], run.unit, run.q[end - 1], taughtHere())); else run.q.splice(at, 0, back); }   // (beside neither the same word nor the same activity, and before the line a stop closes with)
  }
  // the question's own small speakers step back once the sheet has one for the same line; a big one stays, and then the sheet needs none
  const pane = foot.parentNode, tell = sheetOf(ok, pane, body, { mine, why, rest, ctx, override }, st, aloud), big = ok && aloud && $$('.step .snd', pane).find(b => b.dataset.say === aloud), heard = aloud && !aloud.includes('\n') && !big; $$('.step .say:not(.snd)', pane).forEach(b => { if (b.matches('.hint') || aloud && b.dataset.say === aloud && !b.matches('.sound .slow')) b.style.visibility = 'hidden'; });
  const note = ok ? title || remark(st, how, mine?.also, was) || (tell.top ? '' : 'Right') : title || 'Correct answer';
  chime(ok ? 'yes' : 'no'); if (ok) bar(true);
  foot.className = 'foot result aw fits ' + (ok ? 'yes' : 'no') + (note ? '' : ' yf-still'); settled();
  foot.innerHTML = `<button class="grab" aria-label="Hide the answer" aria-expanded="true"><i></i></button><div class="res" role="status"><div class="rh">${MARK(true)}${note ? `<strong>${note}</strong>` : '<span class="yf-hid">Right</span>'}${heard ? say(aloud) : ''}</div>
    <div class="full">${tell.top}${tell.more ? `<div class="aw-det" hidden>${tell.more}</div>` : ''}</div></div>
    <div class="rf"><button class="dnmore" aria-label="Scroll down" tabindex="-1">${icon('down')}</button>${tell.more ? `<button class="btn soft aw-more" aria-expanded="false"><span>More</span>${icon('up')}</button>` : ''}<button class="btn ${ok ? 'good' : 'main'} go">Continue</button></div>`;
  $('.go', foot).onclick = next; $('.go', foot).focus({ preventScroll: true });
  if ($$('.fl', foot).some(x => x.matches('.full>.fl:not(.lite)'))) $$('.full>.fl', foot).forEach(x => x.classList.toggle('big', bare(zhIn($('.zh', x) || x)).length < 9));
  // the learner's own words stand marked on the page: they are repeated only where the sheet covers them
  const own1 = $('.tray.bad,.ans.bad,.typed.shown', pane), own2 = own1 && ($$('.tile', own1).at(-1) || own1); if (own2 && own2.getBoundingClientRect().bottom < innerHeight - foot.offsetHeight) $('.aw-you', foot)?.remove();
  // more rises out of the sheet: its head goes up, the new rows come in under the old ones
  const mb = $('.aw-more', foot); if (mb) mb.onclick = () => { const det = $('.aw-det', foot), on = det.hidden; det.hidden = !on; mb.setAttribute('aria-expanded', on); $('span', mb).textContent = on ? 'Less' : 'More'; $('.res', foot).scrollTop = 0; if (on) even(det); };
  const o = $('.ovr', foot);
  if (o) o.onclick = () => { if (!st.again && !seen) { run.right++; if (st.k != null) { if (was) run.tally[st.k] = was; else delete run.tally[st.k]; mark(run.tally, st.k, true, made, st.type); } } if (back) run.q.splice(run.q.indexOf(back), 1); run.missed = run.missed.filter(k => k !== st.k); next(); };
  // the page stays exactly where it is; the sheet is what moves. The room under the page lets the learner scroll if they want to
  const step = $('.step', foot.parentNode); if (step) { const h = step.offsetHeight, was = parseFloat(getComputedStyle(step).paddingBottom), room = foot.offsetHeight + 24; if (room > was) { step.style.minHeight = h + room - was + 'px'; step.style.paddingBottom = room + 'px'; } }
  even($('.full', foot)); slideSheet(foot); uncut(pane, foot);
  const res = $('.res', foot), more = () => { foot.classList.toggle('rolled', res.scrollTop > 2); foot.classList.toggle('more', !foot.matches('.fits') && res.scrollHeight - res.scrollTop - res.clientHeight > 14); };
  $('.dnmore', foot).onclick = () => res.scrollBy({ top: res.clientHeight * .8, behavior: calm() ? 'auto' : 'smooth' });
  res.addEventListener('scroll', more, { passive: true }); new ResizeObserver(more).observe($('.full', res)); res.addEventListener('transitionend', more); setTimeout(more, 420);
  if (big) voice(pane, aloud, '.step .snd'); else if (heard) voice(foot, aloud, '.rh .say');
  else if (aloud) aloud.split('\n').reduce((p, l) => p.then(() => foot.isConnected && !foot.closest('.out') ? voice(foot, l, `.full .fl > .say[data-say="${CSS.escape(l)}"]`) : 0), Promise.resolve());
}
// Nothing on the page is cut through by the sheet: what its edge would cross is not shown at all, and comes back when there is room for it
// again. Answers go as one set: only the right one may stay by itself, and only whole.
const WHOLE = '.opts button,.tile,.tray,.ans,.typed,.bub,.say,.btn,.keys button,.lt li,.card', PICTURE = 'img,canvas,svg,video,.photo,.photo *';
function uncut(pane, foot) {
  const step = $('.step', pane); if (!step) return; let rects = null, raf = 0;
  const read = () => { const y = pane.scrollTop + scrollY, all = $$('*', step).filter(e => !e.matches(PICTURE) && (e.matches(WHOLE) || !e.childElementCount && e.textContent.trim()) && !e.parentElement.closest(WHOLE)); rects = all.map(e => { const r = e.getBoundingClientRect(); return [e, r.top + y, r.bottom + y]; }).filter(r => r[2] > r[1]); };
  const paint = () => { raf = 0; if (!pane.isConnected) return; if (!rects) read(); const line = innerHeight - foot.offsetHeight + pane.scrollTop + scrollY - 10, hit = rects.map(r => r[2] > line), opts = rects.some((r, i) => hit[i] && r[0].closest('.opts'));
    rects.forEach(([e], i) => e.classList.toggle('aw-under', hit[i] || opts && !!e.closest('.opts') && !e.matches('.good'))); };
  const soon = () => { raf ||= requestAnimationFrame(paint); }; paint(); new ResizeObserver(soon).observe(foot); new ResizeObserver(() => { rects = null; soon(); }).observe(step);
  pane.addEventListener('scroll', soon, { passive: true }); addEventListener('scroll', function f() { pane.isConnected ? soon() : removeEventListener('scroll', f); }, { passive: true });
}
// Pull the sheet down to look at your own answer, up to read the right one again. Continue stays in reach either way.
function slideSheet(foot) {
  const res = $('.res', foot), grab = $('.grab', foot), low = $('.rh', res).offsetHeight + 8; let full = res.offsetHeight, open = true, moved = false;
  // as tall as what it says, up to four fifths of the screen; an answer longer than that ends between two lines, never through one
  const cut = h => { const t0 = res.getBoundingClientRect().top - res.scrollTop, bs = $$('.full :is(p,.tok,.gw,button)', res).map(e => [e.getBoundingClientRect(), e.matches('.lab')]).filter(([r]) => r.height).map(([r, lab]) => [r.top - t0, r.bottom - t0, lab]); return Math.max(...bs.filter(b => !b[2]).map(b => b[1] + 3).filter(y => y <= h && !bs.some(b => b[0] < y && b[1] > y)), h * .5); };
  let fits; const size = () => { const h = res.style.height; res.style.transition = 'none'; res.style.height = 'auto'; const all = res.offsetHeight, cap = innerHeight * .8 - (foot.offsetHeight - res.offsetHeight); fits = all <= cap + 1; foot.classList.toggle('fits', fits); full = Math.round(fits ? all : cut(cap - 36)); grab.disabled = full - low < 24; res.style.height = h || full + 'px'; void res.offsetHeight; res.style.transition = ''; if (open) res.style.height = full + 'px'; };
  size(); new ResizeObserver(() => { if (open && !moved) size(); }).observe($('.full', res));   // what "More" holds opens inside it
  // The sheet keeps the speed it is let go with and springs to rest in that one motion; a touch at any moment takes hold of it again.
  let sp = null; const halt = () => { sp?.stop(); sp = null; };
  const settle = (to, v = 0) => {
    open = to; halt(); foot.classList.toggle('low', !to); if (!to) res.scrollTop = 0; grab.setAttribute('aria-expanded', to); grab.setAttribute('aria-label', to ? 'Hide the answer' : 'Show the answer');
    const end = to ? full : low, from = res.offsetHeight;
    if (calm() || Math.abs(from - end) < 1) { foot.classList.remove('drag'); res.style.height = end + 'px'; return; }
    foot.classList.add('drag');
    sp = spring({ from, to: end, v, zeta: Math.abs(v) > 300 ? .8 : 1, tick: h => { res.style.height = h + 'px'; }, done: () => { sp = null; foot.classList.remove('drag'); } });
  };
  grab.onclick = () => { if (!moved) settle(!open); };
  foot.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  // from the top of a long answer a pull down moves the sheet, anything else scrolls the answer
  let ty = 0; foot.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  foot.addEventListener('touchmove', e => { if (moved || (res.scrollTop <= 0 && e.touches[0].clientY > ty)) e.cancelable && e.preventDefault(); }, { passive: false });
  foot.onpointerdown = e => {
    moved = false; if (e.button) return; const free = fits || !open || !!e.target.closest('.grab,.rh,.rf');
    const held = !!sp; halt(); const y0 = e.clientY, h0 = res.offsetHeight, tr = tracker(); tr.add(y0);
    const move = m => {
      if (m.pointerId !== e.pointerId) return;
      if (!moved && (Math.abs(m.clientY - y0) < 6 || (!free && (res.scrollTop > 0 || m.clientY < y0)))) return;
      if (!moved) { moved = true; try { foot.setPointerCapture(e.pointerId); } catch {} foot.classList.add('drag'); }
      tr.add(m.clientY); const h = h0 - (m.clientY - y0); res.style.height = (h > full ? full + rubber(h - full, 160) : h < low ? low - rubber(low - h, 160) : h) + 'px';
    };
    const up = m => {
      if (m.pointerId !== e.pointerId) return;
      foot.removeEventListener('pointermove', move); ['pointerup', 'pointercancel'].forEach(x => foot.removeEventListener(x, up));
      const v = -tr.v();   // px/s of height: up is positive
      if (moved && open && res.offsetHeight > full + 18 && $('.aw-more[aria-expanded=false]', foot)) { moved = false; foot.classList.remove('drag'); $('.aw-more', foot).click(); }   // pulled up: that is asking for more
      else if (moved) { settle(grab.disabled || res.offsetHeight + project(v) > (full + low) / 2, v); setTimeout(() => { moved = false; }, 60); }
      else if (held) settle(open);   // a touch that only stopped it in flight: let it finish
    };
    foot.addEventListener('pointermove', move); ['pointerup', 'pointercancel'].forEach(x => foot.addEventListener(x, up));
  };
}
// fix: the characters of the word the learner did not get
// the photograph a word was met with: of a picture sentence, or its own. It stands beside the word again in the answer
const shotOf = w => run.unit.pics?.flat().find(x => x.w === w.w) || run.unit.words?.[w.k];
const gloss = (w, fix) => { const p = !run.u.camp && shotOf(w); return (p ? `<div class="gp">${photo(p.pic)}` : '') + word1(w, fix) + (p ? '</div>' : ''); };
const word1 = (w, fix) => `<div class="gw"><span class="zh" lang="zh-CN">${fix?.length ? token(w.w, w.p).replace(`<b>${esc(w.w)}</b>`, `<b>${marked(w.w, fix, 'fix')}</b>`) : token(w.w, w.p)}</span><p>${esc(w.g)}</p></div>`;

/* ---------- showing exactly what was wrong ---------- */
const toks = s => s.t.map((t, i) => isPunct(t) ? -1 : i).filter(i => i >= 0);
// the learner's words against the sentence: off = which of theirs are wrong, fix = which words of s (positions in s.t) they did not get
function sentDiff(given, s) { const at = toks(s), d = diff(given, at.map(i => s.t[i])); return { off: d.off, fix: d.fix.map(j => at[j]) }; }
// the same for a sentence typed on the keyboard, character by character
function typedDiff(text, s) {
  const g = [...bare(text)], of = [], want = []; s.t.forEach((t, i) => { if (!isPunct(t)) for (const c of t) { want.push(c); of.push(i); } });
  const d = diff(g, want); return { html: marked(g.join(''), d.off, 'off'), fix: [...new Set(d.fix.map(j => of[j]))] };
}
// After a wrong choice between sentences: the chosen one shows which of its words are wrong, the right one which words it needed
function contrast(box, opts, right, sOf) {
  const bad = $('.bad', box), good = $('.good', box); if (!bad || !good) return; box.classList.add('cmp');
  const a = sOf(opts[bad.dataset.i]), b = sOf(right), ia = toks(a), ib = toks(b), d = diff(ia.map(i => a.t[i]), ib.map(i => b.t[i]));
  $('.zh', bad).outerHTML = line(a, { mark: -1, off: d.off.map(j => ia[j]) }); $('.zh', good).outerHTML = line(b, { mark: -1, fix: d.fix.map(j => ib[j]) });
  return { a, off: d.off.map(j => ia[j]), fix: d.fix.map(j => ib[j]) };
}
// ...and between words: the wrong characters in the one chosen, the ones it needed in the right one
function contrastWord(box, given, want) {
  const d = wordDiff(given, want), bad = $('.bad b', box), good = $('.good b', box); box.classList.add('cmp');
  if (bad) bad.innerHTML = d.given; if (good) good.innerHTML = d.want; return d;
}
// Help is one thing with one look in one place: the eye, left of Check. It shows the answer; the exercise comes back later.
const EYE = `<button class="round giveup" aria-label="Show me the answer">${icon('eye')}</button>`;
main.addEventListener('click', e => { if (!run) return; if (e.target.closest('[data-say],.snd')) run.plays++; });

/* ---------- parts shared by the exercises ---------- */
const pyOf = {};
const wordFace = t => token(t, pyOf[t] || D.byWord[t]?.p || '', 'face');
const aloud = t => read1(t, pyOf[t] || D.byWord[t]?.p);
const learnPinyin = s => s.t.forEach((t, i) => { if (s.p[i]) pyOf[t] = s.p[i]; });
const ask = t => `<h1 class="ask">${t}</h1>`;
// a line with its sound at its end, as small as a full stop; and its English, which opens the sentence word by word
const lineSay = (s, o) => line(s, o).replace(/<\/span>$/, say(plain(s), 'Play the sentence', 'sayin') + '</span>');
const enLit = s => { const n = literalBtn(s).match(/data-lit="\d+"/); return n ? `<button class="enl" ${n[0]} aria-description="Word by word"><span>${esc(s.e)}\u2060${icon('right')}</span></button>` : `<p class="en">${esc(s.e)}</p>`; };
// English on and off for a whole page that is read: the line at the top of the screen stays where it is
const trAll = (el, box, rows) => { const b = $('.trall', el); b.onclick = () => { const top = $$(rows, box).find(x => x.getBoundingClientRect().bottom > 70), y = top?.getBoundingClientRect().top, o = box.classList.toggle('open'); b.setAttribute('aria-pressed', o); if (top && scrollY > 0) scrollBy(0, top.getBoundingClientRect().top - y); }; };
const TRALL = `<button class="ib trall" aria-label="English" aria-pressed="false">${icon('literal')}</button>`;
// The sound as the centre of the screen: a disc that pulses while it plays, and a small one beside it for slowly
// the word's own photograph gets its depth once it is there (js/depth.js)
function deepen(el, pic) {
  const id = String(pic?.p ?? pic), host = $('.bleed .photo', el); let n = 0; if (!host) return;
  const t = setInterval(() => { const img = $('img:not(.lo)', host); if (!host.isConnected || n++ > 60) return clearInterval(t); if (!has(id) || !img?.complete || !img.naturalWidth || host.closest('.pane')?.getAnimations().some(a => a.playState === 'running')) return; clearInterval(t); inDepth(host, img.src, id, { focus: [.5, .3], push: .022, zoom: 1.07 }); }, 120);
}
const ears = (text, cls = '') => `<div class="sound ${cls}">${text ? say(text, 'Play again', 'snd') : `<button class="say snd" aria-label="Play again">${icon('sound')}</button>`}<button class="say slow"${text ? ` data-say="${esc(text)}" data-slow="1"` : ''} aria-label="Play slowly">Slow</button></div>`;
const wave = text => `<span class="wave"><button class="say" data-say="${esc(text)}" aria-label="Play">${icon('sound')}</button><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>${slow(text)}</span>`;
// Play from code and light the same button a tap would
const voice = (el, text, sel = '.snd,.wave .say') => { const b = $(sel, el); b?.classList.add('on'); return speak(text).then(() => b?.classList.remove('on')); };
const checkBtn = foot => { foot.innerHTML = '<button class="btn main go" disabled>Check</button>'; return $('.go', foot); };
const kick = t => `<p class="kick">${t}</p>`;

// a Chinese line without spaces goes on to the next row between two words, never inside one or before its full stop
const byWord = t => { try { return [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(t)].map((x, i) => (i && x.isWordLike ? '<wbr>' : '') + esc(x.segment)).join(''); } catch { return esc(t); } };
// The Chinese an answer rests on: the right choice, or, when the choices are in English, the Chinese the question or the reason quotes
export const zhOf = x => { const zh = s => (String(s || '').match(/[\u4e00-\u9fff][\u4e00-\u9fff，。？！、]*/g) || []).sort((a, b) => b.length - a.length)[0]; return /[\u4e00-\u9fff]/.test(x.o[x.a]) ? x.o[x.a] : zh(x.q) || zh(x.why) || ''; };
// Pick one, change your mind, then check. The light questions (which meaning, which word) are answered by the tap itself.
const QUICK = new Set(['tone', 'tones', 'meaning', 'listen', 'picword', 'gist', 'cloze', 'scene', 'reply', 'hear', 'say', 'question', 'overhear', 'moment', 'gist1', 'reply1', 'tact', 'gq', 'caption', 'payoff']);
function choices(el, foot, opts, answer, cb, show = esc, cls = '') {
  const box = document.createElement('div'), quick = QUICK.has(run.q?.[run.i]?.type), go = checkBtn(foot); let at = -1; if (quick) foot.parentNode?.classList.add('tapped');   // the tap is the answer: no bar is kept free for a button that never comes
  box.className = 'opts ' + cls; box.setAttribute('role', 'radiogroup');
  if (cls === 'zhs') box.style.setProperty('--cols', opts.length < 5 ? 1 : 2);
  box.innerHTML = opts.map((o, i) => `<button role="radio" aria-checked="false" data-i="${i}">${show(o)}</button>`).join('');
  el.append(box);
  box.onclick = e => {
    const b = e.target.closest('[data-i]'); if (!b || go.onclick == null) return;
    if (at >= 0 && at !== +b.dataset.i) run.swap = true;
    at = +b.dataset.i; go.disabled = false; $$('[data-i]', box).forEach((x, i) => x.setAttribute('aria-checked', i === at));
    if (quick) return go.onclick();
    // Chinese says itself when it is touched, here as everywhere; English makes the sound of a press
    const zh = b.dataset.voice || $$('.tok b,.pu', b).map(x => x.textContent).join('') || $('.ozh', b)?.textContent; if (zh) speak(aloud(zh)); else chime('tap');
  };
  go.onclick = () => {
    go.onclick = null; const ok = opts[at] === answer; run.pick = ok ? null : opts[at];
    $$('[data-i]', box).forEach((x, i) => { x.disabled = true; const m = opts[i] === answer ? 'good' : i === at ? 'bad' : ''; if (m) { x.classList.add(m); x.insertAdjacentHTML('beforeend', `<i class="mark">${icon(m === 'good' ? 'yes' : 'no')}</i>`); } });
    cb(ok, opts[at]);
  };
  return box;
}

// Word tiles are objects: tap one and it flies to the answer line, leaving a well of its size; tap it there and it goes
// home; drag it along the line and the others make room. `grow` is a bubble whose backdrop follows its new size.
// onRest: the same words once nothing is held, for an exercise that checks itself.
function board(st, host, tiles, { onChange, onRest = () => {}, limit = 99, grow }) {
  const picked = []; let drag = null, locked = false;
  [host, tiles].forEach(x => x.classList.toggle('dense', st.tiles.length > 14));
  tiles.innerHTML = st.tiles.map((t, i) => `<span class="spot"><button class="tile" data-i="${i}">${wordFace(t)}</button></span>`).join('');
  const home = $$('.spot', tiles), btn = home.map(h => h.firstChild);
  const fly = (change, lift = -1) => {
    const was = btn.map(b => b.getBoundingClientRect()), g0 = grow?.getBoundingClientRect(); change(); refold();
    if (!calm()) {
      btn.forEach((b, i) => {
        if (b === drag?.b) return;
        const r = b.getBoundingClientRect(), dx = was[i].left - r.left, dy = was[i].top - r.top; if (Math.abs(dx) + Math.abs(dy) < 1) return;
        const from = `translate(${dx}px,${dy}px)`;
        if (i !== lift) return b.animate([{ transform: from }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,1.2,.5,1)' });
        b.classList.add('air'); // the travelling tile lifts off, crosses above the rest and settles
        b.animate([{ transform: from + ' scale(1)' }, { transform: `translate(${dx * .35}px,${dy * .35}px) scale(1.1)`, offset: .45 }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.3,1.1,.5,1)' }).onfinish = () => b.classList.remove('air');
      });
      const g1 = grow?.getBoundingClientRect();
      if (g0 && (Math.abs(g0.width - g1.width) > 1 || Math.abs(g0.height - g1.height) > 1)) grow.animate([{ transform: `scale(${g0.width / g1.width},${g0.height / g1.height})` }, { transform: 'none' }], { pseudoElement: '::before', duration: 300, easing: 'cubic-bezier(.3,1.2,.5,1)' });
    }
    onChange(picked.map(i => st.tiles[i])); if (!drag?.on) onRest(picked.map(i => st.tiles[i]));
  };
  // Only when the bank would run under the Check bar: rows of it that are completely used fold away
  const refold = () => {
    home.forEach(h => h.classList.remove('fold'));
    const bar = $('.foot', tiles.closest('.pane'))?.getBoundingClientRect().top ?? innerHeight; if (tiles.getBoundingClientRect().bottom + scrollY <= bar - 8) return;
    const rows = Map.groupBy ? Map.groupBy(home, h => h.offsetTop) : home.reduce((m, h) => m.set(h.offsetTop, [...m.get(h.offsetTop) || [], h]), new Map());
    rows.forEach(r => { if (r.every(h => h.matches('.empty'))) r.forEach(h => h.classList.add('fold')); });
  };
  const put = i => { const b = btn[i], h = home[i]; h.style.width = b.offsetWidth + 'px'; h.style.height = b.offsetHeight + 'px'; h.classList.add('empty'); picked.push(i); host.append(b); };
  const back = i => { picked.splice(picked.indexOf(i), 1); home[i].append(btn[i]); home[i].classList.remove('empty'); };
  host.onclick = tiles.onclick = e => {
    const b = e.target.closest('.tile'); if (!b || locked || drag) return;
    const i = +b.dataset.i;
    if (picked.includes(i)) { sfx('drop'); fly(() => back(i), i); } else if (picked.length < limit) { speak(aloud(st.tiles[i])); fly(() => put(i), i); }
  };
  // Hold a tile anywhere, in the bank or in the answer, and move it: over the answer the others make room for it where it is, let go
  // anywhere else it goes home. The finger holds the point it took; the resting place is measured without the lift.
  const follow = e => { const b = drag.b; b.style.transform = 'none'; const r = b.getBoundingClientRect(); b.style.transform = `translate(${e.clientX - r.left - drag.ox}px,${e.clientY - r.top - drag.oy}px) scale(1.06)`; };
  const order = () => picked.splice(0, picked.length, ...[...host.children].map(o => +o.dataset.i));
  const down = e => { const b = e.target.closest('.tile'); if (b && !locked && !e.button && e.isPrimary) drag = { b, x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; };
  const move = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const b = drag.b, i = +b.dataset.i;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      const r = b.getBoundingClientRect(); drag.on = true; drag.ox = drag.x - r.left; drag.oy = drag.y - r.top; b.classList.add('held'); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fine */ }
      if (!picked.includes(i)) speak(aloud(st.tiles[i]));
    }
    const h = host.getBoundingClientRect(), x = e.clientX - h.left, y = e.clientY - h.top, mine = picked.includes(i), over = y > -40 && y < h.height + (mine ? 36 : 12);
    if (!over && mine) fly(() => back(i));
    else if (over && (mine || picked.length < limit)) {
      const next = [...host.children].find(o => o !== b && (y < o.offsetTop - 4 || (y <= o.offsetTop + o.offsetHeight + 4 && x < o.offsetLeft + o.offsetWidth / 2))) || null;
      if (!mine) fly(() => { put(i); host.insertBefore(b, next); order(); }); else if (next !== b.nextElementSibling) fly(() => { host.insertBefore(b, next); order(); });
    }
    follow(e);
  };
  const lift = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { b, on } = drag; if (!on) { drag = null; return; }
    const t = b.style.transform; b.style.transform = ''; b.classList.remove('held'); setTimeout(() => { drag = null; }, 0); // the click that follows a drag is not a tap
    if (e.type === 'pointerup') sfx('drop'); onRest(picked.map(i => st.tiles[i]));
    if (!calm()) { b.classList.add('air'); b.animate([{ transform: t }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,1.3,.5,1)' }).onfinish = () => b.classList.remove('air'); }
  };
  for (const x of [host, tiles]) { x.onpointerdown = down; x.onpointermove = move; x.onpointerup = x.onpointercancel = lift; }
  onChange([]);
  // the first tiles a learner ever meets: one of them goes up to the line and comes back
  const t0 = btn[0]; let goes = null; showHow('tiles', host.closest('.step'), { after: 1500, at: t0, move: q => { if (drag || picked.length || locked) return; if (q && !goes) { const a = t0.getBoundingClientRect(), b = host.getBoundingClientRect(); goes = [b.left + b.width / 2 - a.left - a.width / 2, b.top + Math.min(b.height / 2, 30) - a.top - a.height / 2]; } t0.style.transform = q ? `translate(${goes[0] * q * .7}px,${goes[1] * q * .7}px)` : ''; t0.style.zIndex = q ? 5 : ''; } });
  return { lock() { locked = true; btn.forEach(b => { b.disabled = true; }); }, mark(off) { [...host.children].forEach((b, i) => b.classList.toggle('off', off.includes(i))); } };
}
const bare = s => [...s].filter(c => !isPunct(c) && c.trim()).join('');
const kindred = { 它: '他', 她: '他', 您: '你', 哪: '那' };
const same = (a, b) => { const n = s => bare(s).replace(/[它她您]/g, c => kindred[c]); return n(a) === n(b); };

// Characters typed one key at a time into a blank
function keypad(st, w, el, foot, blank, done) {
  const got = [], room = w.w.length + 1, keys = [...new Set(st.keys)], pad = document.createElement('div'), go = checkBtn(foot); if (keys.length % 2 && keys.length > 3) { const x = keys.findLastIndex(k => !w.w.includes(k)); if (x >= 0) keys.splice(x, 1); }   // two full rows, never a hole in the pad
  go.insertAdjacentHTML('beforebegin', EYE);
  $('.giveup', foot).onclick = () => { pad.onclick = null; run.shown = true; done(false, [...w.w].map((_, i) => i)); }; pad.className = 'keys'; pad.style.setProperty('--kc', keys.length > 6 ? 4 : Math.ceil(keys.length / 2));
  pad.innerHTML = keys.map((k, i) => `<button class="key" data-i="${i}" lang="zh-CN">${esc(k)}</button>`).join('') + `<button class="key del" aria-label="Delete">${icon('back')}</button>`;
  el.append(pad);
  const paint = () => { blank.innerHTML = got.map(i => `<span class="ch">${esc(keys[i])}</span>`).join('') + '<i class="caret"></i>'; go.disabled = !got.length; $('.del', pad).disabled = !got.length; };
  // every key stands there once and writes each time it is pressed, as on any keyboard: 姥姥 is one key, twice
  pad.onclick = e => { const b = e.target.closest('.key'); if (!b) return; if (b.matches('.del')) got.pop(); else if (got.length < room) got.push(+b.dataset.i); else return; chime('tap'); paint(); };
  go.onclick = () => {
    pad.onclick = null; const v = got.map(i => keys[i]).join(''), ok = v === w.w, d = spot([...v], [...w.w]); blank.className += ok ? ' good' : ' bad'; $('.caret', blank)?.remove();
    $$('.ch', blank).forEach((c, i) => c.classList.toggle('off', d.off.includes(i))); done(ok, d.fix, { lab: 'You wrote', html: `<div class="gw"><span class="zh built" lang="zh-CN">${marked(v, d.off, 'off')}</span><p>${esc(meansOf(v)) || '<span class="nomean">not a word</span>'}</p></div>` });
  };
  paint();
}

const mins = q => Math.max(2, Math.round(q.length * 11 / 60));   // a step takes about eleven seconds
const STEPS = {
  lead(st, w, el, foot) {
    el.innerHTML = `<div class="hero-pic">${photo(run.unit.lead.pic)}</div><div class="intro">${kick(`Chapter ${run.u.i + 1}`)}<h1>${esc(run.u.en)}</h1><p class="sub" lang="zh-CN">${esc(run.u.zh)}</p></div>${hook(run.u.id) ? `<p class="hookq">${esc(hook(run.u.id))}</p>` : run.unit.lead.last ? `<p class="lastl">${esc(run.unit.lead.last)}</p>` : ''}<p class="leads">${esc(run.unit.lead.en)}</p>`;
    cont(foot, 'Start');
  },
  // The hook: a question from the story and one line that can't be read yet. Nothing is asked; the stop is the way to the answer.
  hook(st, w, el, foot) {
    const o = run.unit.open[st.n];
    el.parentNode.classList.add('pict'); el.innerHTML = `${st.n ? '' : `<p class="kick hookc">Chapter ${run.u.i + 1} · ${esc(run.u.en)}</p>`}<h1 class="hookh">${esc(o.q)}</h1><div class="hookg" role="radiogroup" aria-label="Your guess">${o.g.map((g, i) => `<button role="radio" aria-checked="${st.g === i}" data-g="${i}">${esc(g)}</button>`).join('')}</div><div class="hookl">${say(plain(o.s), 'Play the line')}<div><p lang="zh-CN">${esc(plain(o.s))}</p><small>Clear to you in ${mins(run.q)} minutes</small></div></div>`;
    // a guess first: people who have guessed want the answer more and remember it better. It is never marked.
    $('.hookg', el).onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; st.g = +b.dataset.g; chime('tap'); $$('[data-g]', el).forEach(x => x.setAttribute('aria-checked', x === b)); clearTimeout(st.t); const at = run.i, r = run; st.t = setTimeout(() => { delete st.t; if (run === r && r.i === at) next(); }, 620); };
    cont(foot, 'Find out'); speak(plain(o.s));
  },
  // The payoff: the same line, after its words have been learned
  payoff(st, w, el, foot) {
    const o = run.unit.open[st.n], s = o.s, E = [s.e, ...o.x], g = run.q.find(x => x.type === 'hook' && x.n === st.n)?.g, mine = g == null ? '' : g === o.a ? 'Your guess was right. ' : `You guessed “${o.g[g]}”. `;
    el.innerHTML = `<p class="kick hookk">${esc(o.q)}</p>${ask('Now you can read it')}<div class="stim"><div class="qline">${say(plain(s), 'Play the line')}<p class="zhq">${line(s, { mark: -1 })}</p></div></div>`;
    choices(el, foot, st.opts, 0, (ok, pick) => judge(ok, foot, `${full([{ s }])}<p class="sohk">${esc(mine + o.so)}</p>`, { voice: plain(s), mine: { lab: 'You chose', html: textMine(E[pick]) } }), k => esc(E[k]), 'long'); speak(plain(s));
  },
  // Meeting a word: the character first, its sound, what it means, then the word at work (with a picture when the unit has one for it)
  word(st, w, el, foot) {
    const p = shotOf(w), at = D.words.indexOf(w);
    // the picture's own sentence only when the word is the one thing new in it
    const plainly = p?.s && p.s.t.every(x => { const v = D.byWord[x]; return x === w.w || (v ? D.words.indexOf(v) < at || OLD.has(x) || x.length < 2 : !HARD.has(x)); });
    let s = run.said?.[w.k] || st.s || (st.bare ? null : run.unit?.design?.home?.[w.k]) || (plainly ? { ...p.s, i: p.s.t.indexOf(w.w) } : w.s);
    if (!st.s && (st.back || st.first)) { const nx = run.q.slice(run.i + 1).find(x => x.k === w.k && x.s?.t && x.type !== 'word'); if (nx && plain(nx.s) === plain(s)) { const o = [run.unit?.design?.home?.[w.k], w.s, w.s2].find(x => x?.t && plain(x) !== plain(s)); if (o) s = o.i >= 0 ? o : { ...o, i: o.t.indexOf(w.w) }; } }
    const hero = p && !run.u.camp && !st.bare; el.parentNode.classList.toggle('pict', !!hero);
    el.innerHTML = `${hero ? `<div class="bleed">${photo(p.pic, p.hint)}</div>` : ''}${ask(st.back ? 'Look again' : 'New word')}<div class="meet">${starBtn(w.k)}<p class="pin" data-peek>${esc(w.p)}</p><h2 lang="zh-CN" style="--c:${Math.max(2, [...w.w].length)}"><button data-say="${esc(read1(w.w, w.p))}">${esc(w.w)}</button></h2><p class="gl">${esc(w.g)}</p>${say(read1(w.w, w.p), 'Play audio', 'mspk')}</div>
      ${st.bare ? '' : `<div class="eg"><div class="wex">${lineSay(s)}${enLit(s)}</div>${fromFilm(w, s)}</div>`}`;
    if (hero) deepen(el, p.pic);
    cont(foot); speak(read1(w.w, w.p));
  },
  meaning(st, w, el, foot) {
    el.innerHTML = `${ask('Select the correct meaning')}<div class="stim mid"><div class="hero" lang="zh-CN">${wordFace(w.w)}</div>${say(read1(w.w, w.p), 'Play audio', 'snd')}</div>`;
    choices(el, foot, st.opts, w.g, (ok, pick) => { const v = glossed(pick, w.w); judge(ok, foot, gloss(w) + full([{ s: st.s || w.s }]), { voice: w.w, mine: { lab: 'You chose', html: v ? `<div class="gw"><span class="zh" lang="zh-CN">${token(v.w, v.p)}</span><p>${esc(pick)}</p></div>` : textMine(pick) }, rest: others(st.opts, pick, w.g, g => { const o = glossed(g); return o ? `<div class="gw"><span class="zh" lang="zh-CN">${token(o.w, o.p)}</span><p>${esc(g)}</p></div>` : textMine(g); }) }); }); voice(el, w.w);
  },
  listen(st, w, el, foot) {
    el.innerHTML = `${ask('Select what you hear')}<div class="stim">${ears(w.w)}</div>`;
    const box = choices(el, foot, st.opts, w.w, (ok, pick) => { const d = ok ? null : contrastWord(box, pick, w.w); judge(ok, foot, gloss(w, d?.d.fix) + full([{ s: st.s || w.s }]), { voice: w.w, mine: { lab: 'You chose', html: wordMine(pick) }, rest: others(st.opts, pick, w.w, wordMine) }); }, o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs'); voice(el, w.w);
  },
  tones(st, w, el, foot) {   // the answers are shapes, not letters: no pinyin in an exercise
    const row = o => toneRow(toneKey(tones(o, [...w.w].length)));
    el.innerHTML = `${ask('Which tones do you hear?')}<div class="stim">${ears(w.w)}</div>`; const mine = o => `<div class="gw">${row(o)}</div>`;
    choices(el, foot, st.opts, w.p, (ok, pick) => judge(ok, foot, gloss(w) + full([{ s: st.s || w.s }]), { voice: w.w, mine: { lab: 'You chose', html: mine(pick) }, rest: others(st.opts, pick, w.p, mine) }), row, 'tps'); voice(el, w.w);
  },
  cloze(st, w, el, foot) {
    const s = st.s || w.s; w.x.forEach((x, i) => { pyOf[x] ||= w.xp[i]; }); for (const x in st.xp) pyOf[x] ||= st.xp[x];
    el.innerHTML = `${ask('Complete the sentence')}<div class="stim"><div class="passage gapped" id="cl">${line(s, { hide: s.i })}<p class="en">${esc(s.e)}</p></div></div>`;
    const gap = $('.gap', el), inGap = token(s.t[s.i], s.p[s.i], 'tok mark'); roomFor(gap, [...st.opts.map(esc), inGap]);
    const box = choices(el, foot, st.opts, w.w, (ok, pick) => {
      let d = null;
      // right: the word stands in the sentence. Wrong: the word chosen stays in the gap, its wrong characters marked
      if (ok) { gap.classList.add('filled'); gap.innerHTML = inGap; } else { gap.classList.add('bad'); gap.innerHTML = (d = contrastWord(box, pick, w.w)).given; }
      judge(ok, foot, ok ? [{ s }] : gloss(w, d.d.fix) + full([{ s, fix: [s.i], fixc: { i: s.i, at: d.d.fix } }]), { voice: plain(s), mine: { lab: 'You chose', html: wordMine(pick) }, rest: others(st.opts, pick, w.w, wordMine) });
    }, wordFace, 'zhs');
    $$('[data-i]', box).forEach((b, i) => { b.dataset.voice = st.opts[i]; });
    box.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b && !b.disabled) { gap.classList.add('live'); gap.textContent = st.opts[b.dataset.i]; } });
  },
  // Audio on one side, meaning on the other. Matched pairs join up at the end.
  // Matching: one exercise of one or more sets. When a set is done its pairs gather into a row at the top of the same page
  // and the next set grows out of it; the heading, the bar and the page stand still.
  pairs(st, _, el, foot) {
    // (with sound off every set is read, so one set is enough)
    const all = [{ ks: st.ks, right: st.right, mode: st.see ? 'wm' : 'sm' }], W = k => D.byKey[k], slipped = new Set(), seen = [];
    let sel = null, slips = 0, n = 0, left = 0, mode = 'sm';
    const face = k => `<b lang="zh-CN">${esc(W(k).w)}</b>`;
    el.innerHTML = `${ask('Tap the matching pairs')}<ul class="pdone" aria-label="Pairs matched so far"></ul><div class="pairs"></div>`;
    foot.innerHTML = '<button class="btn main go" disabled>Continue</button>';
    const grid = $('.pairs', el), done = $('.pdone', el);
    if (all.length > 1) done.style.cssText = `display:flex;align-content:flex-start;min-height:${Math.ceil(new Set(all.flatMap(s => s.ks)).size / 4) * 36 - 6}px`;   // room for the finished pairs from the start, so the grid never shifts
    const deal = () => {
      const set = all[n]; mode = quiet() && set.mode !== 'wm' ? 'wm' : set.mode; left = set.ks.length; sel = null;
      grid.style.setProperty('--n', set.ks.length); grid.dataset.mode = mode; grid.dataset.set = n;
      grid.innerHTML = set.ks.map((k, i) => `<button data-s="l" data-k="${esc(k)}" style="--d:${i * 45}ms" aria-label="${mode === 'wm' ? esc(W(k).w) : 'Audio ' + (i + 1)}">${mode === 'wm' ? face(k) : `<span class="pp">${icon('sound')}</span>`}</button><button data-s="r" data-k="${esc(set.right[i])}" style="--d:${i * 45 + 20}ms">${mode === 'sw' ? face(set.right[i]) : esc(W(set.right[i]).g)}</button>`).join('');
      if (n > 0 && !calm()) { grid.classList.remove('grow'); void grid.offsetWidth; grid.classList.add('grow'); }
    };
    // the finished set: its pairs fly together into small tokens above, then the next set is dealt in the same place
    const gather = () => {
      const fresh = all[n].ks.filter(k => !seen.includes(k)); seen.push(...fresh);
      const from = Object.fromEntries($$('[data-s=l]', grid).map(b => [b.dataset.k, b.getBoundingClientRect()]));
      done.insertAdjacentHTML('beforeend', fresh.map(k => `<li data-k="${esc(k)}">${icon('yes')}<b lang="zh-CN">${esc(W(k).w)}</b></li>`).join(''));
      if (!calm()) {
        $$('li', done).forEach((li, i) => { const f = from[li.dataset.k], t = li.getBoundingClientRect(); if (!f) return;
          if (fresh.includes(li.dataset.k)) li.animate([{ transform: `translate(${f.left - t.left}px,${f.top - t.top}px) scale(1.25)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: i * 40, easing: 'cubic-bezier(.3,1.15,.5,1)', fill: 'backwards' });
          else li.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 380, delay: i * 40 }); });
        grid.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = function () { this.cancel(); n++; deal(); };
      } else { n++; deal(); }
    };
    const finish = () => {
      const ks = [...new Set(all.flatMap(s => s.ks))];
      const seen = st.dn; st.dn = 1; if (!st.again && !seen) { run.asked++; if (slips < 2) run.right++; ks.forEach(k => mark(run.tally, k, !slipped.has(k), false, 'pairs')); noteAnswer(all.some(s => s.mode !== 'wm') && !quiet() ? 'listening' : 'reading', slips < 2, run.node?.type); } bar(true);
      setTimeout(() => { done.remove();
        $('.ask', el).textContent = 'Look them over'; grid.outerHTML = `<ul class="joined">${ks.map((k, i) => `<li style="--d:${i * 60}ms"${slipped.has(k) ? ' class="slip"' : ''}>${say(read1(W(k).w, W(k).p))}<span>${token(W(k).w, W(k).p)}</span><span>${esc(W(k).g)}${slipped.has(k) ? `<em>${icon('no')}Mixed up once</em>` : ''}</span></li>`).join('')}</ul>`;
        $('.go', foot).disabled = false; $('.go', foot).onclick = next; }, calm() ? 50 : 760);
    };
    grid.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.s === 'l' || mode === 'sw') speak(read1(W(b.dataset.k).w, W(b.dataset.k).p)); else chime('tap');
      if (!sel || sel.dataset.s === b.dataset.s) { sel?.classList.remove('sel'); sel = sel === b ? null : b; sel?.classList.add('sel'); return; }
      const a = sel; sel = null; a.classList.remove('sel');
      if (a.dataset.k !== b.dataset.k) {
        slips++; const k = (a.dataset.s === 'l' ? a : b).dataset.k; slipped.add(k); if (!run.missed.includes(k)) run.missed.push(k); chime('no');
        [a, b].forEach(x => { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 420); }); return;
      }
      [a, b].forEach(x => { x.disabled = true; x.classList.add('good'); if (x.dataset.s === 'l') x.innerHTML = face(x.dataset.k); setTimeout(() => x.classList.replace('good', 'gone'), 620); });
      if (--left) { sfx('match'); return; }
      if (n < all.length - 1) { sfx('match'); setTimeout(() => { if (el.isConnected) gather(); }, calm() ? 60 : 640); return; }
      sfx('allmatched'); sfxReset(); finish();
    };
    deal();
  },
  order(st, w, el, foot) {
    const s = st.s; learnPinyin(s); if (w) w.x.forEach((x, i) => { pyOf[x] ||= w.xp[i]; });
    const pic = st.mode === 'pic', want = s.t.filter(t => !isPunct(t)).join('');
    el.innerHTML = `${ask(pic ? 'Describe the picture' : 'Translate the sentence')}${pic ? `<div class="hero-pic">${photo(run.unit.pics[st.pic[0]][st.pic[1]].pic, st.hint, 'two')}</div>` : `<div class="stim mid"><p class="qq big">${esc(s.e)}</p>${unmet(st)}</div>`}<div class="tray"></div><div class="tiles"></div>`;
    foot.innerHTML = `${EYE}<button class="btn main go" disabled>Check</button>${run.u.camp ? '' : `<button class="round kb" aria-label="Type instead">${icon('keys')}</button>`}`;   // nobody on HSK 1 was shown how Chinese is typed on a phone
    const tray = $('.tray', el), go = $('.go', foot); let now = '', got = [];
    const b = board(st, tray, $('.tiles', el), { onChange: ws => { got = ws; now = ws.join(''); go.disabled = !now; } });
    $('.giveup', foot).onclick = () => { b.lock(); const t = $('.typed', el); if (t) t.disabled = true; run.shown = true; judge(false, foot, [{ s }], { voice: plain(s), why: G.by[st.gid]?.ord }); };
    if ($('.kb', foot)) $('.kb', foot).onclick = () => {
      const h = tray.offsetHeight; tray.outerHTML = `<textarea class="typed" style="height:${h}px" rows="2" lang="zh-CN" aria-label="Your sentence" placeholder="Type in Chinese"></textarea>`; $('.tiles', el).style.visibility = 'hidden'; $('.kb', foot).remove();
      // Check waits while the phone keyboard is still composing a character: the letters typed so far are not the answer
      const t = $('.typed', el); let composing = false; t.focus(); go.disabled = true;
      const read = () => { now = t.value; go.disabled = composing || !bare(now) || /[a-z]/i.test(now) && !/[a-z]/i.test(want); };
      t.oninput = e => { composing = !!e.isComposing; read(); }; t.addEventListener('compositionstart', () => { composing = true; read(); }); t.addEventListener('compositionend', () => { composing = false; read(); });
      t.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!go.disabled) go.click(); } };
    };
    go.onclick = () => {
      b.lock(); const t = $('.typed', el), how = rightOrder(bare(now), bare(want), same, !!t), ok = !!how; let fix = null, mw = how === 'other' ? alsoRight(now, s) : {};
      // wrong: the tiles (or typed characters) that are not right are marked where they stand; the answer shows what was needed
      if (t && !ok) { const d = typedDiff(now, s); fix = d.fix; mw = { mine: { lab: 'You wrote', html: `<div class="fl"><div><span class="zh built" lang="zh-CN">${d.html}</span></div></div>` } }; t.outerHTML = `<div class="typed shown" style="height:${t.offsetHeight}px" lang="zh-CN">${d.html}</div>`; } else if (t) t.disabled = true;
      else if (!ok) { const d = sentDiff(got, s); b.mark(d.off); fix = d.fix; mw = builtMine(got, s, d.off); const g = G.by[st.gid]; if (!mw.why && g?.ord) mw.why = g.ord; }
      $('.tray', el)?.classList.add(ok ? 'good' : 'bad'); judge(ok, foot, [{ s, fix }], { override: true, voice: plain(s), ...mw });
    };
  },
  chat(st, _, el, foot) {
    const c = st.c || run.unit.chats[st.n]; learnPinyin(c.b);
    el.innerHTML = `${ask('Answer with all the words')}<div class="talk">${turn(c.a, 'l')}<div class="turn r"><div class="bub ans"><div class="tray"></div></div></div></div><div class="tiles"></div>`;
    const go = checkBtn(foot); let now = []; go.insertAdjacentHTML('beforebegin', EYE);
    const b = board(st, $('.ans .tray', el), $('.tiles', el), { grow: $('.ans', el), onChange: ws => { now = ws; go.disabled = ws.length !== st.tiles.length; $('.ans', el).classList.toggle('has', !!ws.length); } });
    go.onclick = () => { b.lock(); const how = rightOrder(bare(now.join('')), bare(plain(c.b)), same), ok = !!how, d = ok ? null : sentDiff(now, c.b); if (d) b.mark(d.off); $('.ans', el).classList.add(ok ? 'good' : 'bad'); judge(ok, foot, ok ? [{ s: c.a, who: 'A', lite: 1 }, { s: c.b, who: 'B' }] : [{ s: c.a, who: 'A', lite: 1 }, { s: c.b, who: 'B', fix: d.fix }], { override: true, voice: plain(c.b), ...(d ? builtMine(now, c.b, d.off) : how === 'other' ? alsoRight(now.join(''), c.b) : {}) }); };
    $('.giveup', foot).onclick = () => { b.lock(); run.shown = true; judge(false, foot, [{ s: c.a, who: 'A', lite: 1 }, { s: c.b, who: 'B' }], { voice: plain(c.b) }); };
    voice(el, plain(c.a), '.turn .say');
  },
  reply(st, _, el, foot) {
    const c = st.c || run.unit.chats[st.n], all = [c.b, ...c.x], text = plain(c.a); st.k ||= c.w?.[0];
    el.innerHTML = `${ask('Select the correct sentence to complete the dialogue')}<div class="stim"><div class="talk"><div class="turn l"><div class="bub">${quiet() ? line(c.a, { mark: -1 }) : wave(text)}</div></div><div class="turn r"><div class="bub ans"><div class="slot"></div></div></div></div></div>`;
    roomFor($('.slot', el), st.opts.map(i => line(all[i], { mark: -1 })));
    const box = choices(el, foot, st.opts, 0, (ok, pick) => {
      // wrong: the reply chosen stays in the bubble with its wrong words marked
      const d = ok ? null : contrast(box, st.opts, 0, i => all[i]);
      $('.slot', el).innerHTML = d ? line(d.a, { mark: -1, off: d.off }) : line(c.b, { mark: -1 }); $('.ans', el).classList.add(ok ? 'good' : 'bad');
      judge(ok, foot, ok ? [{ s: c.a, who: 'A', lite: 1 }, { s: c.b, who: 'B' }] : [{ s: c.b, who: 'B', fix: d.fix }], { voice: plain(c.b), ...(d ? { mine: { lab: 'You chose', html: sentMine(all[pick], d.off) }, why: all[pick].why, own: 1, ctx: `<p class="lab said">It answers</p>${full([{ s: c.a, who: 'A' }])}` } : {}), rest: others(st.opts, pick, 0, i => sentMine(all[i]) + (all[i].why ? `<p class="why">${esc(all[i].why)}</p>` : '')) });   // wrong: the right reply first, the line it answers under it
    }, i => line(all[i], { mark: -1 }), 'long');
    box.addEventListener('click', e => { const b = e.target.closest('[data-i]'), s = $('.slot', el); if (b && s) { s.innerHTML = line(all[st.opts[b.dataset.i]], { mark: -1 }); $('.ans', el).classList.add('has'); } });
    if (!quiet()) voice(el, text);
  },
  hear(st, w, el, foot) {
    const c = st.c || run.unit.chats[st.n]; st.k ||= c.w?.[0];
    el.innerHTML = `${ask(esc(c.q))}<div class="stim">${ears('')}</div>`;
    const snd = $('.snd', el), live = () => el.isConnected && !foot.matches('.result') && !el.closest('.out');
    const both = async slowly => { snd.classList.add('on'); await speak(plain(c.a), slowly); if (live()) await speak(plain(c.b), slowly); snd.classList.remove('on'); };
    snd.onclick = () => both(false); $('.slow', el).onclick = () => both(true);
    choices(el, foot, st.opts, 0, (ok, pick) => { const at = c.b.t.includes(w?.w) || !c.a.t.includes(w?.w) ? 'b' : 'a';   // right: the page shows the answer already, so the sheet has the line it was heard in
      judge(ok, foot, ok ? full([{ s: c[at], who: at.toUpperCase() }]).replace(/<i class="ab">.<\/i>/, '') : textMine(c.o[0]), { voice: `${plain(c.a)}\n${plain(c.b)}`, mine: { lab: 'You chose', html: textMine(c.o[pick]) }, why: c.why, ctx: `<p class="lab said">What was said</p>${full([{ s: c.a, who: 'A' }, { s: c.b, who: 'B' }])}` }); }, i => esc(c.o[i]), 'long'); both(false);
  },
  say(st, _, el, foot) {
    const c = run.unit.says[st.n]; st.k ||= c.w?.[0];
    el.innerHTML = `${ask('Select the correct answer')}<div class="stim"><div class="passage">${line(c.t, { mark: -1 })}</div></div>`;
    const box = choices(el, foot, st.opts, 0, (ok, pick) => { const d = ok ? null : contrast(box, st.opts, 0, i => c.o[i]); judge(ok, foot, [{ s: c.o[0], fix: d?.fix }], { voice: plain(c.o[0]), mine: d && { lab: 'You chose', html: sentMine(c.o[pick], d.off) }, why: c.o[pick]?.why, own: 1, rest: others(st.opts, pick, 0, i => sentMine(c.o[i]) + (c.o[i].why ? `<p class="why">${esc(c.o[i].why)}</p>` : '')) }); }, i => line(c.o[i], { mark: -1 }), 'long');
    $$('.passage', el).forEach(p => p.insertAdjacentHTML('beforeend', trBtn(c.t.e)));
  },
  note(st, _, el, foot) {
    const c = run.unit.notes[st.n], text = plain(c.s); st.k ||= c.w?.[0];
    el.innerHTML = `${ask('True or false?')}<div class="stim"><div class="ticket">${say(text)}<div>${line(c.s, { mark: -1 })}</div></div><div class="claim">${line(c.q, { mark: -1 })}</div></div>`;
    foot.innerHTML = `<div class="tf"><button class="btn" data-a="1">${icon('yes')}True</button><button class="btn" data-a="">${icon('no')}False</button></div>`;
    $('.tf', foot).onclick = e => { const b = e.target.closest('button'); if (!b) return; $('.ticket>div', el).insertAdjacentHTML('beforeend', `<p class="en">${esc(c.s.e)}</p>`); { const ok = !!b.dataset.a === c.a; judge(ok, foot, textMine(c.a ? 'True' : 'False'), { voice: plain(c.a ? c.q : c.s), mine: { lab: 'You chose', html: textMine(b.dataset.a ? 'True' : 'False') }, why: c.why, ctx: full([{ s: c.q }]) }); } };
  },
  type(st, w, el, foot) {
    const s = st.s || w.s, i = s.i, aloud = run.node?.type === 'listening' && !quiet();   // anywhere else the sound would give the answer away: it comes after
    el.innerHTML = `${ask('Type the missing word')}<div class="stim">${aloud ? ears(plain(s), 'sm') : ''}<div class="passage gapped">${line(s, { hide: i })}<p class="en">${esc(s.e)}</p></div></div>`;
    const blank = $('.gap', el); roomFor(blank, [[...w.w, '好'].map(c => `<span class="ch">${c}</span>`).join('') + '<i class="caret"></i>']); blank.classList.add('live');   // room for one character too many: the line never breaks anew while it is typed
    keypad(st, w, el, foot, blank, (ok, at, mine) => judge(ok, foot, ok ? [{ s }] : gloss(w, at) + full([{ s, fix: [i], fixc: { i, at } }]), { voice: plain(s), mine })); if (aloud) voice(el, plain(s));
  },
  spell(st, w, el, foot) {
    el.innerHTML = `${ask('Type this in Chinese')}<div class="stim mid"><p class="qq big">${esc(w.g)}</p><div class="gap live solo" lang="zh-CN"></div></div>`;
    keypad(st, w, el, foot, $('.solo', el), (ok, fix, mine) => judge(ok, foot, gloss(w, fix) + full([{ s: st.s || w.s }]), { voice: w.w, mine }));
  },
  // Before a word made of characters already met is taught: what might it mean? Never counted, never wrong on the record.
  guess(st, w, el, foot) {
    el.innerHTML = `${ask('Take a guess')}<div class="stim mid"><div class="hero" lang="zh-CN">${wordFace(w.w)}</div></div>`;
    choices(el, foot, st.opts, w.g, ok => {
      chime(ok ? 'yes' : 'tap'); if (ok) bar(true);
      settled(); foot.className = 'foot result ' + (ok ? 'yes' : 'hm');
      foot.innerHTML = `<div class="res" role="status"><div class="rh">${ok ? MARK(true) : ''}<strong>${ok ? 'Good guess' : 'Now you know'}</strong>${say(read1(w.w, w.p))}</div><div class="full">${gloss(w)}</div></div><div class="rf"><button class="btn ${ok ? 'good' : 'main'} go">Meet the word</button></div>`;
      voice(foot, w.w, '.rh .say'); $('.go', foot).onclick = next; $('.go', foot).focus({ preventScroll: true }); $('.step', foot.parentNode).style.paddingBottom = foot.offsetHeight + 24 + 'px';
    });
  },
  // read a whole sentence closely: the other choices are the lesson's own sentences
  gist(st, _, el, foot) {
    const w = D.byKey[st.of], s = w.s, zh = st.dir === 'zh', S = k => D.byKey[k].s;
    el.innerHTML = `${ask('Select the correct translation')}<div class="stim">${zh ? `<p class="qq big">${esc(s.e)}</p>` : `<div class="qline">${say(plain(s), 'Play the sentence')}<p class="zhq">${line(s, { mark: -1 })}</p></div>`}</div>`;
    const box = choices(el, foot, st.opts, st.of, (ok, pick) => { const d = ok || !zh ? null : contrast(box, st.opts, st.of, S); judge(ok, foot, [{ s, fix: d?.fix }], { voice: plain(s), mine: { lab: 'You chose', html: sentMine(S(pick), d?.off) }, rest: others(st.opts, pick, st.of, k => sentMine(S(k))) }); }, k => zh ? line(S(k), { mark: -1 }) : esc(S(k).e), 'long');
    if (!zh) speak(plain(s));
  },
  // the photograph the word was met with, alone: no English
  picword(st, w, el, foot) {
    const p = run.unit.pics[st.pic[0]][st.pic[1]];
    el.innerHTML = `${ask('Which word goes with the picture?')}<div class="hero-pic">${photo(p.pic, '', 'two')}</div>`;
    const box = choices(el, foot, st.opts, w.w, (ok, pick) => { const d = ok ? null : contrastWord(box, pick, w.w); judge(ok, foot, gloss(w, d?.d.fix) + full([{ s: { ...p.s, i: p.s.t.indexOf(w.w) } }]), { voice: w.w, mine: { lab: 'You chose', html: wordMine(pick) }, rest: others(st.opts, pick, w.w, wordMine) }); }, o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs');
  },
  caption(st, _, el, foot) {
    const set = run.unit.pics[st.set], p = set[st.n];
    el.innerHTML = `${ask('Select the sentence that fits the picture')}<div class="hero-pic">${photo(p.pic, p.hint, 'two')}</div>`;
    const box = choices(el, foot, st.opts, st.n, (ok, pick) => { const d = ok ? null : contrast(box, st.opts, st.n, i => set[i].s); judge(ok, foot, [{ s: p.s, fix: d?.fix }], { voice: plain(p.s), mine: d && { lab: 'You chose', html: sentMine(set[pick].s, d.off) }, rest: others(st.opts, pick, st.n, i => sentMine(set[i].s)) }); }, i => line(set[i].s, { mark: -1 }), 'long');
  },
  write(st, w, el, foot) {
    // one new character in a lesson; in the Writing stop the whole word, one character after another on the same pad
    const cs = st.all ? [...w.w].filter(c => run.ink[c]) : [st.c]; if (!cs.includes(st.c)) cs.unshift(st.c);
    let at = 0, slips = 0, hw = null;
    // a character still to be written is never shown above the pad: the word has an empty place there, and what was written fills it
    const blind = st.stage === 'memory' || st.stage === 'word', hid = c => cs.indexOf(c) >= at;
    const head = () => { const h = $('.wordhead h2', el); if (h) h.innerHTML = [...w.w].map(c => hid(c) ? `<i class="hidc${c === cs[at] ? ' wr-now' : ''}"></i>` : esc(c)).join(''); $('#ink', el)?.setAttribute('aria-label', `Writing pad for ${cs[at]}${cs.length > 1 ? `, character ${at + 1} of ${cs.length}` : ''}`); };
    // The Writing stop takes one character through stages (exercises.js, WRITING): watch, trace, fade, memory; then the word in its sentence.
    const sg = st.stage, part = sg && sg !== 'word' && run.unit.chars.find(x => x.c === st.c), own = sg !== 'word' ? null : st.s?.i >= 0 ? st.s : w.s.i >= 0 ? w.s : null, sent = own?.t.some((t, i) => i !== own.i && !isPunct(t)) ? own : null;   // (a line that is only the word again helps nobody)
    // teach before asking: the first time a character is written, anywhere, its strokes draw themselves first. A touch goes straight to writing
    const title = { trace: 'Trace the character', fade: 'Write it as the outline fades', memory: 'Write it from memory', word: 'Write the word from memory' }[sg];
    el.innerHTML = `${ask(title || (cs.length > 1 ? 'Write the word' : 'Write the character'))}${sent ? `<div class="wsent"><div>${line(sent, { hide: sent.i })}</div><p class="en">${esc(sent.e)}</p></div>` : ''}<div class="wordhead wr-head">${w.w.length > 1 ? '<h2 lang="zh-CN"></h2>' : ''}<p class="gl">${esc(brief(w.g))}</p>${say(read1(w.w, w.p))}</div>${part ? `<p class="cparts"><span><b lang="zh-CN">${esc(part.a)}</b> ${esc(part.ag)}</span><i>+</i><span><b lang="zh-CN">${esc(part.b)}</b> ${part.bg ? esc(part.bg) : `sounds like ${esc(part.bp)}`}</span></p>` : ''}
      <div class="pad"><svg class="grid" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0v100M0 50h100M0 0l100 100M100 0 0 100"/></svg><div id="ink"></div><button class="wr-re" aria-label="Start again" hidden>${icon('redo')}</button></div>`;
    head(); el.classList.toggle('wrs', !!sent);
    foot.innerHTML = `<button class="round eye" aria-label="Show me the strokes">${icon('eye')}</button><button class="btn soft go skip2">Skip</button>`;
    $('.go', foot).onclick = next;   // Skip costs nothing: no mark, no score
    const re = $('.wr-re', el);      // there is something to wipe away only once a stroke stands
    import('./hanzi-writer.js').then(({ default: HW }) => {
      const box = $('#ink', el); if (!box) return;
      // the whole square stands where the answer will not cover it (css/touch.css, is-write), so it keeps its place when the answer comes. On a short screen it is smaller, or, at the last, only above the buttons
      const sq = box.parentNode, top = sq.getBoundingClientRect().top, room = Math.min(foot.getBoundingClientRect().top - top - 8, Math.max(170, innerHeight - 250 - top)); if (room < sq.offsetWidth) sq.style.width = Math.max(150, room) + 'px';
      const px = box.clientWidth; followInk(box, () => hw);
      const quiz = () => { const a = $('.ask', el) || $('.pwhat', el); if (a && a.dataset.t) { a.textContent = a.dataset.t; delete a.dataset.t; } return hw.quiz({ onComplete: d => {
        slips += d.totalMistakes;
        if (at < cs.length - 1) return setTimeout(() => { if (!box.isConnected || foot.classList.contains('result')) return; at++; head(); make(); }, 650);
        // tracing and writing over the fading outline are practice: nothing is marked, the next step follows
        if (sg === 'trace' || sg === 'fade') return setTimeout(() => { if (box.isConnected && live === run.i) next(); }, 700);
        at = cs.length; head(); at--;   // written: now it can be seen
        // a character that stands on the page is right; many slips only mean that the word comes back sooner
        if (slips >= 5 * cs.length) run.hint = true;
        judge(true, foot, gloss(w), { retry: false, voice: w.w, title: slips ? '' : 'Every stroke right' });
        // only an answer taller than that moves it: what was written stays in view
        requestAnimationFrame(() => { const p = box.parentNode, r = p.getBoundingClientRect(), top = Math.max(...$$('.wordhead,.cparts,.wsent', el).map(x => x.getBoundingClientRect().bottom)) + 12, end = innerHeight - foot.offsetHeight - 14, k = Math.max(.4, Math.min(1, (end - top) / r.height)); if (r.bottom <= end + 1) return; p.style.cssText += `;transition:transform .55s cubic-bezier(.22,1,.36,1);transform:translateY(${Math.min(0, (top + end) / 2 - r.top - r.height / 2)}px) scale(${k})`; });
      }, onCorrectStroke: d => { re.hidden = !d.strokesRemaining; if (sg === 'fade' && d.strokesRemaining <= Math.ceil((d.strokeNum + 1 + d.strokesRemaining) / 2)) hw.hideOutline(); } }); };
      const live = run.i;
      const strokes = c => run.ink[c]?.strokes?.length || 8, shown = () => new Set(localStorage.getItem('yunhai.strokes') || ''), keep = c => { try { localStorage.setItem('yunhai.strokes', [...shown().add(c)].join('')); } catch { } };
      const make = () => { box.innerHTML = ''; hw = HW.create(box, cs[at], { width: px, height: px, padding: px * .06, charDataLoader: (c, ok) => ok(run.ink[c]), showCharacter: false, strokeAnimationSpeed: 1.8 * Math.max(1, strokes(cs[at]) / 7), delayBetweenStrokes: Math.min(220, 1100 / strokes(cs[at])), showOutline: sg !== 'memory' && sg !== 'word', strokeColor: inkNow(), outlineColor: 'rgba(136,136,136,.3)', drawingColor: inkNow(), drawingWidth: 22, highlightColor: HINT, showHintAfterMisses: sg === 'trace' ? 1 : 2, markStrokeCorrectAfterMisses: 4, leniency: sg === 'trace' ? 2.1 : 1.8 }); if (sg === 'trace' || !shown().has(cs[at])) { const a = $('.ask', el) || $('.pwhat', el); if (a) { a.dataset.t = a.textContent; a.textContent = 'Watch, then write'; } keep(cs[at]); demo(); } else quiz(); };
      make();
      $('.eye', foot).onclick = () => demo();
      // the strokes are shown once; a touch on the pad ends the showing and the writing begins
      function demo() { const h = hw; let on = true; h.cancelQuiz(); const write = () => { if (!on) return; on = false; box.removeEventListener('pointerdown', write, true); if (box.isConnected && h === hw && !foot.classList.contains('result')) { h.hideCharacter({ duration: 0 }); quiz(); } }; box.addEventListener('pointerdown', write, true); h.animateCharacter({ onComplete: () => setTimeout(write, 250) }); }
      re.onclick = () => { re.hidden = true; hw.cancelQuiz(); hw.hideCharacter({ duration: 0 }); quiz(); };
    }).catch(next);
    speak(read1(w.w, w.p));
  },
  // Learn characters: the part that carries the meaning, the part that carries the sound
  char(st, _, el, foot) {
    const c = run.unit.chars[st.n];
    el.innerHTML = `${ask('Learn characters')}<div class="card wordcard"><p class="pin">${esc(c.p)}</p><h2 class="hz" lang="zh-CN">${esc(c.c)}</h2><p class="gl">as in <span lang="zh-CN">${esc(c.w)}</span>, ${esc(D.byKey[c.k].g)}</p><div class="says">${say(c.c)}</div></div>
      <div class="halves"><div class="card"><small>Meaning part</small><b lang="zh-CN">${esc(c.a)}</b><span>${esc(c.ag)}</span></div><i>+</i><div class="card"><small>${c.bg ? 'Other part' : 'Sound part'}</small><b lang="zh-CN">${esc(c.b)}</b><span>${esc(c.bg || c.bp)}</span></div></div>
      ${c.kin.length ? `<p class="body"><span lang="zh-CN">${esc(c.b)}</span> also gives the sound in ${c.kin.map(x => `<span class="kin">${token(x.c, x.p)}</span>`).join('')}</p>` : ''}`;
    cont(foot); speak(read1(c.c, c.p));
  },
  part(st, _, el, foot) {
    const c = run.unit.chars[st.n];
    el.innerHTML = `${ask('Which part hints at the meaning?')}<div class="stim mid"><p class="pin">${esc(c.p)}</p><h2 class="hz" lang="zh-CN">${esc(c.c)}</h2><p class="cap">as in <span lang="zh-CN">${esc(c.w)}</span>, ${esc(D.byKey[c.k].g)}</p></div>`;
    choices(el, foot, st.opts, c.a, (ok, pick) => judge(ok, foot, `<p><b lang="zh-CN">${esc(c.a)}</b> is ${esc(c.ag)}. ${c.bg ? `<b lang="zh-CN">${esc(c.b)}</b> is ${esc(c.bg)}; it does not give the sound.` : `<b lang="zh-CN">${esc(c.b)}</b> (${esc(c.bp)}) gives the sound.`}</p>`, { voice: c.c, mine: { lab: 'You chose', html: `<p><b lang="zh-CN">${esc(pick)}</b>${pick === c.b ? c.bg ? `: ${esc(c.bg)}` : `: the sound part (${esc(c.bp)})` : ''}</p>` } }), o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs');
  },
  join(st, _, el, foot) {
    const c = run.unit.chars[st.n], got = [];
    el.innerHTML = `${ask('Pick the two parts')}<p class="prompt">${esc(c.p)}, as in <span lang="zh-CN">${esc(c.w.replaceAll(c.c, '□'))}</span>, ${esc(D.byKey[c.k].g)}</p><div class="stim"><div class="halves pickd"><b lang="zh-CN"></b><i>+</i><b lang="zh-CN"></b></div></div><div class="opts zhs">${st.tiles.map((t, i) => `<button data-i="${i}"><b lang="zh-CN">${esc(t)}</b></button>`).join('')}</div>`;
    foot.innerHTML = '<button class="btn main go" disabled>Check</button>';
    const box = $('.opts', el), paint = () => { $$('.pickd b', el).forEach((b, i) => { b.textContent = got[i] == null ? '' : st.tiles[got[i]]; }); $$('button', box).forEach((b, i) => b.classList.toggle('sel', got.includes(i))); $('.go', foot).disabled = got.length !== 2; };
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, at = got.indexOf(i); if (at >= 0) got.splice(at, 1); else if (got.length < 2) got.push(i); else return; chime('tap'); paint(); };
    $('.go', foot).onclick = () => { box.onclick = null; const s = got.map(i => st.tiles[i]); judge(s.includes(c.a) && s.includes(c.b), foot, `<p class="eq" lang="zh-CN">${esc(c.a)} + ${esc(c.b)} = ${esc(c.c)}</p><p class="en">${esc(c.ag)} + ${esc(c.bg || `the sound ${c.bp}`)}: ${esc(c.c)} ${esc(c.p)}, as in ${esc(c.w)}, ${esc(D.byKey[c.k].g)}</p>`, { voice: c.c, mine: { lab: 'You built', html: `<p class="eq" lang="zh-CN">${s.map(esc).join(' + ')}</p>` } }); };
    speak(read1(c.c, c.p));
  },
  kin(st, _, el, foot) {
    const c = run.unit.chars[st.n], k = c.kin.find(x => x.c === st.a);
    el.innerHTML = `${ask('Spot the pattern')}<div class="stim mid"><p class="pin">${esc(c.p)}</p><h2 class="hz" lang="zh-CN">${esc(c.c)}</h2><p class="cap">Which character shares its sound part?</p></div>`;
    choices(el, foot, st.opts, st.a, (ok, pick) => { judge(ok, foot, `<p>Both use <b lang="zh-CN">${esc(c.b)}</b>: <span lang="zh-CN">${esc(c.c)}</span> ${esc(c.p)}, <span lang="zh-CN">${esc(k.c)}</span> ${esc(k.p)}, as in <span lang="zh-CN">${esc(k.w)}</span>.</p>`, { voice: k.c, mine: { lab: 'You chose', html: `<p><b lang="zh-CN">${esc(pick)}</b>: no ${esc(c.b)} in it.</p>` } }); }, o => `<b lang="zh-CN">${esc(o)}</b>`, 'zhs');
  },
  grammar(st, _, el, foot) {
    const g = run.unit.lessons[st.n].grammar;
    el.innerHTML = `${kick('Grammar')}<h1 class="pat" lang="zh-CN">${esc(g.p)}</h1><p class="body">${esc(g.n)}</p><ul class="xs card">${g.ex.map(s => xrow(s)).join('')}</ul>`;
    cont(foot);
  },
  // A structure of its own stop: its shape, what it says, two lines that use it. The full explanation opens only when asked for.
  // A new use of a word already known stands beside the old one, with the sign that tells the two apart.
  gram(st, _, el, foot) {
    const p = G.by[st.gid], d = p.d, side = (o, cls, lab) => `<div class="card guse ${cls}"><small>${lab}</small><p class="gh" lang="zh-CN">${esc(o.h).replace(/[\u4e00-\u9fff]+/g, z => `<b>${z}</b>`)}</p><h2>${esc(o.m)}</h2>${cls === 'us1' ? `<div class="gex">${lineSay(o.s)}<p class="en">${esc(o.s.e)}</p></div>` : ''}</div>`;
    el.innerHTML = d ? `<h1 class="pat" lang="zh-CN">${esc(p.t)}</h1><p class="body">${esc(d.rule)}</p>${side(d.old, 'us0', 'You know')}${side(d.new, 'us1', 'New')}`
      : `<h1 class="ttl">${esc(p.en)}</h1><p class="gpat">${p.f.map(([t, k]) => `<span class="${['g0', 'g1', 'g2'][k]}"${k ? ' lang="zh-CN"' : ''}>${esc(t)}</span>`).join('')}</p><ul class="xs card">${p.ex.map(s => `<li><div>${lineSay(s)}<p class="en">${esc(s.e)}</p></div></li>`).join('')}</ul>`;
    cont(foot); foot.insertAdjacentHTML('afterbegin', `<button class="btn soft gxp" data-g="${p.id}">Explain</button>`);
  },
  // One question about a structure: fill the gap, say what the line means, say which use it is, or find the line that is right
  gq(st, _, el, foot) {
    const s = st.s, p = G.by[st.gid], heard = `<div class="stim"><div class="qline">${say(plain(s), 'Play the sentence')}<p class="zhq">${line(s, { mark: -1 })}</p></div></div>`, done = (ok, mine, rest, lead = '') => judge(ok, foot, lead ? lead + full([{ s }]) : [{ s }], { voice: plain(s), mine: { lab: 'You chose', html: mine }, why: st.why, rest });
    if (st.q === 'fill') {
      st.o.forEach((o, i) => { pyOf[o] = st.op[i]; }); const face = i => `<div class="gw"><span class="zh" lang="zh-CN">${token(st.o[i], st.op[i])}</span>${st.oe[i] ? `<p>${esc(st.oe[i])}</p>` : ''}</div>`;
      el.innerHTML = `${ask('Complete the sentence')}<div class="stim"><div class="passage gapped" id="cl">${line(s, { hide: s.i })}<p class="en">${esc(s.e)}</p></div></div>`;
      const gap = $('.gap', el), inGap = token(s.t[s.i], s.p[s.i], 'tok mark'); roomFor(gap, [...st.o.map(esc), inGap]);
      const box = choices(el, foot, st.opts, st.a, (ok, i) => { if (ok) { gap.classList.add('filled'); gap.innerHTML = inGap; } else { gap.classList.add('bad'); gap.innerHTML = `<span class="ch off">${esc(st.o[i])}</span>`; } done(ok, face(i), others(st.opts, i, st.a, face)); }, i => wordFace(st.o[i]), 'zhs');
      if (st.o.some(o => o.length > 3)) box.style.setProperty('--cols', 1);   // a long word gets a row, not a narrow tile
      $$('[data-i]', box).forEach((b, i) => { b.dataset.voice = st.o[st.opts[i]]; });
      box.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b && !b.disabled) { gap.classList.add('live'); gap.textContent = st.o[st.opts[b.dataset.i]]; } });
    } else if (st.q === 'fix') {
      el.innerHTML = `${ask('Which one is right?')}<div class="stim"><div class="qline qmid"><p>${esc(s.e)}</p></div></div>`;
      choices(el, foot, st.opts, 0, ok => done(ok, sentMine(st.bad)), i => line(i ? st.bad : s, { mark: -1 }), 'long');
    } else {
      const o = st.q === 'job' ? [p.d.old.m, p.d.new.m] : st.o, show = i => `<p class="ans1">${esc(o[i])}</p>`;
      el.innerHTML = `${ask(st.q === 'job' ? `What does <span lang="zh-CN">${esc(p.t)}</span> mean here?` : esc(st.ask))}${heard}`;
      choices(el, foot, st.opts, st.a, (ok, i) => done(ok, show(i), others(st.opts, i, st.a, show), show(st.a)), i => esc(o[i]), 'long'); speak(plain(s));
    }
  },
  talk(st, _, el, foot) {
    const t = run.unit.talks[st.n];
    el.innerHTML = `${kick('Teacher Talk')}<h1 class="ttl">${esc(t.t)}</h1><p class="body">${esc(t.b[0])}</p>
      <ul class="xs card">${t.ex.map(x => xrow(x.s, `<i class="vd ${x.ok ? 'y' : 'n'}" role="img" aria-label="${x.ok ? 'Natural' : 'Not natural'}">${icon(x.ok ? 'yes' : 'no')}</i>`)).join('')}</ul><p class="body">${esc(t.b[1])}</p>`;
    cont(foot, 'Quick check');
  },
  dialogue(st, _, el, foot) {
    const d = run.unit.dialogues[st.n], first = d.l[0].w; let n = 0;
    el.innerHTML = `<div class="thd"><h1>${esc(d.en)}</h1>${TRALL}</div><div class="conv"></div>`;
    foot.innerHTML = '<button class="btn soft all">Show all</button><button class="btn main go">Next line</button>';
    const chat = $('.conv', el), go = $('.go', foot); trAll(el, chat, '.dlg');
    // a line is a bubble: a touch on it says it, a touch on a word opens the word
    chat.addEventListener('click', e => { const b = e.target.closest('.dlb'); if (b && !e.target.closest('.tok,button')) $('.sayin', b).click(); });
    const add = talk => {
      const x = d.l[n++], div = document.createElement('div');
      div.className = 'dlg' + ((d.me ? x.w === d.me : x.w !== first) ? ' me' : '');   // in a role-play the learner's side is the learner's
      div.innerHTML = `${monogram(x.w)}<span class="yf-hid" lang="zh-CN">${esc(x.w)}</span><div class="dlb">${lineSay(x.s, { mark: -1 })}<p class="en">${esc(x.s.e)}</p></div>`;
      chat.append(div);
      if (talk) { speak(plain(x.s)); if (n > 1) div.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); }
      if (n === d.l.length) { go.textContent = 'Answer questions'; go.onclick = next; $('.all', foot)?.remove(); }
    };
    // Role-play (dialogues[n].me): the learner takes that person's cued lines. The partner's line plays, then the cue is
    // shown and the line is picked from three or built from tiles; one more try after a slip, then the line is given and
    // said in the conversation. Practice only: nothing is marked. At the end the whole conversation stands to read back.
    const cued = () => d.me && d.l[n] && d.l[n].w === d.me && d.l[n].cue;
    const turn = () => {
      const x = d.l[n], want = x.s.t.filter(t => !isPunct(t)), box = document.createElement('div'); let tries = 0;
      box.className = 'rp'; foot.classList.add('wait');   // nothing to press down there until the line is said
      const done = ok => { if (!box.isConnected) return; box.remove(); foot.classList.remove('wait'); go.textContent = 'Next line'; add(true); chat.lastElementChild.classList.add('mine', ok ? 'got' : 'given'); if (cued()) turn(); };
      // a wrong line: what it means, why it is wrong where that is known, then one more try
      const slip = said => { const n = $('.rpn', box), last = ++tries > 1; n.innerHTML = `${said?.e ? `<b>“${esc(said.e)}”</b>` : '<b>Not in that order</b>'}${said?.why ? ` ${esc(said.why)}` : ''}`; if (last) setTimeout(() => done(false), said?.e ? 2600 : 500); };
      if (x.how === 'build') {
        learnPinyin(x.s); box.innerHTML = `<h2 class="cue">${esc(x.cue)}</h2><p class="rpn" role="status"></p><div class="tray"></div><div class="tiles"></div>`;
        const deal = () => { const b = board({ tiles: shuffle(want) }, $('.tray', box), $('.tiles', box), { onChange: () => {}, onRest: ws => {
          if (ws.length < want.length) return; if (ws.join('') === want.join('')) return done(true);
          b.lock(); b.mark(sentDiff(ws, x.s).off); chime('no'); slip(); if (tries < 2) setTimeout(() => { $('.tray', box).textContent = ''; deal(); }, 1100);
        } }); };
        deal();
      } else {
        const opts = shuffle([x.s, ...(x.x || [])]);
        box.innerHTML = `<h2 class="cue">${esc(x.cue)}</h2><p class="rpn" role="status"></p><div class="opts long">${opts.map((s, j) => `<button class="rpb" data-j="${j}">${line(s, { mark: -1 })}</button>`).join('')}</div>`;
        box.onclick = e => { const b = e.target.closest('.rpb'); if (!b || b.disabled) return; if (opts[+b.dataset.j] === x.s) return done(true); b.disabled = true; b.classList.add('bad'); b.insertAdjacentHTML('beforeend', `<i class="mark">${icon('no')}</i>`); chime('no'); speak(plain(opts[+b.dataset.j])); slip(opts[+b.dataset.j]); if (tries > 1) box.onclick = e => { if (e.target.closest('.rpb:not([disabled])')) done(false); }; };
      }
      el.append(box); box.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    };
    go.onclick = () => { add(true); if (cued()) turn(); };
    if (d.me) $('.all', foot).remove(); else $('.all', foot).onclick = () => { while (n < d.l.length) add(false); };
    if (cued()) turn(); else { add(true); if (cued()) turn(); }
  },
  story(st, _, el, foot) {
    const s = run.unit.story; let at = 0, on = 0;
    el.innerHTML = `<div class="hero-pic">${photo(s.pic)}</div><div class="thd big"><h1>${esc(s.en)}</h1>${TRALL}</div><div class="tale">${s.p.map((x, i) => `<div class="para" data-n="${i}">${line(x, { mark: -1 })}<p class="en">${esc(x.e)}</p></div>`).join('')}</div>`;
    trAll(el, $('.tale', el), '.para');
    foot.innerHTML = `<div class="deckbar" style="display:none"><button class="round b" aria-label="Back one paragraph">${icon('prev')}</button><button class="round pl" aria-label="Play">${icon('play')}</button><button class="round f" aria-label="Forward one paragraph">${icon('next')}</button></div><button class="btn main go">Play the story</button>`;
    // first the story, then its questions: the main button changes over once the story has been started, and is loud again at its end
    const go = $('.go', foot), later = end => { $('.deckbar', foot).style.display = ''; go.textContent = 'Questions'; go.className = `btn ${end ? 'main' : 'soft'} go`; go.onclick = next; }; go.onclick = () => { later(); play(); };
    new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); later(true); } }).observe($(`.para[data-n="${s.p.length - 1}"]`, el));
    const pl = $('.pl', foot), mark = () => $$('.para', el).forEach((p, i) => p.classList.toggle('on', !!on && i === at));
    const play = async () => {
      const mine = ++on; pl.innerHTML = icon('pause'); pl.setAttribute('aria-label', 'Pause');
      while (at < s.p.length) {
        mark(); $(`.para[data-n="${at}"]`, el)?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
        await speak(plain(s.p[at])); if (mine !== on || !el.isConnected) return; at++;
      }
      at = 0; halt(); later(true);
    };
    const halt = () => { on = 0; stop(); mark(); pl.innerHTML = icon('play'); pl.setAttribute('aria-label', 'Play'); };
    pl.onclick = () => on ? halt() : play();
    $('.b', foot).onclick = () => { at = Math.max(0, at - 1); play(); }; $('.f', foot).onclick = () => { at = Math.min(s.p.length - 1, at + 1); play(); };
  },
  question(st, _, el, foot) {
    const src = st.from === 'talk' ? run.unit.talks[st.n] : st.from === 'story' ? run.unit.story : run.unit.dialogues[st.d], x = st.from === 'talk' ? src.q : src.qs[st.n];
    const back = st.from === 'story' ? src.p : st.from === 'dialogue' ? src.l.map(l => l.s) : null;
    el.innerHTML = `${ask(x.qt ? 'Answer the question' : /[\u4e00-\u9fff]/.test(x.q) ? `<span lang="zh-CN">${byWord(x.q)}</span>` : esc(x.q))}<div class="stim">${x.qt ? `<div class="qline">${say(x.q)}<p class="qzh">${line(x.qt, { mark: -1 })}</p></div>` : ''}${back ? `<button class="lit look">${icon('story')}Look back at the ${st.from}</button>` : ''}${x.qe ? `<p class="en qe later">${esc(x.qe)}</p>` : ''}</div>`;
    const oe = i => x.oe?.[i] && /[\u4e00-\u9fff]/.test(x.o[i]) ? esc(x.oe[i]) : '';
    const said = o => { const i = x.o.indexOf(o); return x.ot ? `<div class="fl"><div>${line(x.ot[i], { mark: -1 })}<p class="en">${oe(i)}</p></div></div>` : textMine(o, oe(i)); };
    choices(el, foot, x.o, x.o[x.a], (ok, pick) => { $('.qe', el)?.classList.remove('later'); judge(ok, foot, said(x.o[x.a]) + (ok && x.why ? `<p class="why">${esc(x.why)}</p>` : ''), { voice: zhOf(x), mine: { lab: 'You chose', html: said(pick) }, why: x.why, rest: x.oe ? others(x.o, pick, x.o[x.a], said).filter((h, i, a) => a.some(y => y.includes('class="en"'))) : [] }); }, o => x.ot ? line(x.ot[x.o.indexOf(o)], { mark: -1 }) : /[\u4e00-\u9fff]/.test(o) ? `<span class="ozh" lang="zh-CN">${esc(o)}</span>` : esc(o), 'long');
    if (back) $('.look', el).onclick = () => openSheet(`<div class="tale">${back.map(s => `<div class="para">${line(s, { mark: -1 })}</div>`).join('')}</div>`);
  },
  // One to four lines, heard or read, and one question about them. Heard, the text stays away until it is answered
  passage(st, el, foot, heard) {
    const says = st.s.map(x => x.s), text = says.map(plain), all = text.join('\n'), show = says.map((s, i) => ({ s, who: st.s[i].who }));
    el.innerHTML = `${ask(esc(st.q))}<div class="stim">${heard ? ears('') : `<div class="pass-ls">${show.map(({ s, who }) => `<div class="pass-l">${who ? `<small${/[\u4e00-\u9fff]/.test(who) ? ' lang="zh-CN"' : ''}>${esc(who)}</small>` : ''}${line(s, { mark: -1 })}</div>`).join('')}</div>`}</div>`;
    const snd = $('.snd', el), live = () => el.isConnected && !foot.matches('.result') && !el.closest('.out'), run1 = async slowly => { snd.classList.add('on'); for (const t of text) if (live()) await speak(t, slowly); snd.classList.remove('on'); };
    if (heard) { snd.onclick = () => run1(false); $('.slow', el).onclick = () => run1(true); }
    choices(el, foot, st.opts, 0, (ok, i) => judge(ok, foot, `${textMine(st.o[0])}<div class="pass-a">${show.map(({ s }) => `<div>${heard ? line(s, { mark: -1 }) : ''}<p class="en">${esc(s.e)}</p></div>`).join('')}</div>`, { voice: all, mine: { lab: 'You chose', html: textMine(st.o[i]) }, why: st.why }), i => /[\u4e00-\u9fff]/.test(st.o[i]) ? `<span class="ozh" lang="zh-CN">${esc(st.o[i])}</span>` : esc(st.o[i]), 'long'); if (heard) run1(false);
  },
  heard(st, _, el, foot) { STEPS.passage(st, el, foot, true); },
  reads(st, _, el, foot) { STEPS.passage(st, el, foot, false); },
  // Say it from the meaning, then hear the model. The second time round there is only the meaning to go on.
  speak(st, w, el, foot) {
    const s = st.s || w.s, text = plain(s), mute = Date.now() < muteUntil, mic = !mute && speech.ready().mic; let shown = false; if (mic && !speech.ready().own) speech.prepare().catch(() => {});
    el.innerHTML = `${ask('Say this in Chinese')}<div class="sayit"><p class="qq big">${esc(s.e)}</p>${unmet(st)}<div class="veil" id="cl" hidden>${line(s, { mark: -1 })}<div class="says">${say(text)}${slow(text)}</div></div></div>
      <div class="micz">${mic ? `<button class="orbplay mic" aria-label="Record">${icon('speaking')}</button>` : ''}<p class="heard" role="status">${mic ? 'Tap and say it' : mute ? 'Say it in your head' : 'Say it aloud'}</p></div>`;
    const out = $('.heard', el), b = $('.mic', el);
    const tell = (ok, made) => { if (st.dn) return; st.dn = 1; mark(run.tally, st.k, ok, made, 'speak'); if (!ok && !run.missed.includes(st.k)) run.missed.push(st.k); };
    // the model is shown and played only after the try; how long the try took is kept, never shown as a clock
    const reveal = () => { if (shown) return; shown = true; run.sp[st.pass - 1] += Math.min(Date.now() - run.at, 6e4); $('#cl', el).hidden = false; bar(true); };
    const self = (why = '') => {
      reveal(); speak(text); b?.remove(); out.textContent = why + 'Did you say it like this?';
      foot.innerHTML = '<div class="tf"><button class="btn" data-a="">Not yet</button><button class="btn main" data-a="1">I said it</button></div>';
      $('.tf', foot).onclick = e => { const x = e.target.closest('button'); if (!x) return; tell(!!x.dataset.a, false); next(); };
    };
    foot.innerHTML = `<button class="btn ${mic ? 'soft skip2' : 'main'} go">${mic ? 'I can’t speak now' : 'Show the answer'}</button>`; $('.go', foot).onclick = () => { if (!mic && !mute) return self(); muteUntil = Date.now() + 9e5; reveal(); speak(text); b?.remove(); out.textContent = ''; cont(foot); };   // no voice just now: nothing is counted against the word, and the next ones do not ask again for a while
    if (!mic) return; showHow('speak', el, { after: 1200, ms: 1000, at: b, move: q => { b.style.scale = q ? 1 - .08 * q : ''; } });
    let ctl = null, fin = null, mine = '';
    b.onclick = async () => {
      if (ctl) return fin.abort();   // tapped again: that was it, check it
      stop(); $('.micz .wsc', el)?.remove(); ctl = new AbortController(); fin = new AbortController(); b.classList.add('on');
      try {
        const r = await speech.listen({ text: s.t, pinyin: s.p, signal: ctl.signal, done: fin.signal, onState: x => { out.textContent = x === 'listening' ? 'Say it, then tap to check' : x === 'asking' ? 'Allow the microphone' : 'One moment'; } });
        if (!el.isConnected) return;
        if (mine) URL.revokeObjectURL(mine); mine = r.url || '';
        if (r.score == null) { b.classList.remove('on'); return self(); }   // recorded, with nothing to check it: the learner compares
        const first = !shown; reveal(); let n = 0;
        $$('#cl .tok', el).forEach(t => { if (isPunct(t.dataset.t)) return; $('b', t).innerHTML = [...t.dataset.t].map(c => `<i class="${r.chars[n++]?.ok ? 'hit' : 'miss'}">${esc(c)}</i>`).join(''); });
        const off = r.chars.filter(c => !c.ok || c.tone?.ok === false), ok = r.score >= 70; chime(ok ? 'yes' : 'no'); if (first) tell(ok, true);
        out.insertAdjacentHTML('beforebegin', scoreCard(s.t, r)); out.innerHTML = !off.length ? 'Clear' : `Work on <b lang="zh-CN">${esc([...new Set(off.map(c => c.c))].slice(0, 4).join(' '))}</b>`;
        cont(foot); speak(text);
      } catch (e) {
        if (!el.isConnected) return;
        if (e.code === 'denied' || e.code === 'unsupported') return self(e.message + ' ');
        out.textContent = e.code === 'stopped' ? 'Tap and say it' : e.message || 'Try again';
      } finally { ctl = null; b.classList.remove('on'); }
    };
  }
};
Object.assign(STEPS, {
}, naturalSteps({ ask, choices, judge, cont, voice, ears }), firstSteps({ run: () => run, ask, choices, judge, cont, voice, ears, next }), campSteps({ run: () => run, ask, kick, choices, judge, cont, voice, ears, full, next, board }), touch({ run: () => run, ask, cont, bar, mins }));
// Which expected characters were heard, in order (longest common subsequence)
export function hits(a, b) {
  const T = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const got = new Set();
  for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) { got.add(i++); j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
  return got;
}

// A place that will be filled is as large as the largest thing that can stand in it, from the start: a choice never pushes the words around it.
const roomFor = (box, faces) => { const was = box.innerHTML; let w = 0, h = 0; faces.forEach(f => { box.innerHTML = f; w = Math.max(w, box.offsetWidth); h = Math.max(h, box.offsetHeight); }); box.innerHTML = was; if (w) { box.style.minWidth = `${w}px`; if (h > box.offsetHeight + 1) box.style.minHeight = `${h}px`; } };
const trBtn = e => `<button class="tr2" aria-label="Show English" data-e="${esc(e)}">${icon('literal')}</button>`;
main.addEventListener('click', e => { const b = e.target.closest('.tr2'); if (b) { const p = document.createElement('p'); p.className = 'en'; p.textContent = b.dataset.e; b.replaceWith(p); } });
// two people talking, as in a messages app: no faces, the side says who; the first line carries its own play button
const turn = (s, side) => `<div class="turn ${side}">${say(plain(s))}<div class="bub">${line(s, { mark: -1 })}</div></div>`;

// The explanation of a structure, for whoever wants it: when to use it, its order, what it gets mixed up with
main.addEventListener('click', e => {
  const b = e.target.closest('.gxp'), p = b && G.by[b.dataset.g]; if (!p) return;
  const part = x => `<section><h3>${esc(x.h)}</h3><p class="body">${esc(x.b)}</p>${x.ex ? `<ul class="xs card">${x.ex.map(s => `<li><i class="vd ${s.ok ? 'y' : 'n'}" role="img" aria-label="${s.ok ? 'Right' : 'Wrong'}">${icon(s.ok ? 'yes' : 'no')}</i><div>${s.ok ? lineSay(s) : line(s)}<p class="en">${esc(s.e)}</p></div></li>`).join('')}</ul>` : ''}</section>`;
  // first when to use it and the one pair that shows right beside wrong; the rest is folded
  const pair = p.x.findIndex((x, i) => i && x.ex?.some(s => !s.ok)), first = p.x.filter((x, i) => !i || i === pair), more = p.x.filter(x => !first.includes(x));
  openSheet(`<div class="gexp"><h1 class="pat" lang="zh-CN">${esc(p.t)}</h1><p class="lead">${esc(p.en)}</p>${first.map(part).join('')}${more.length ? tuck('More about it', `<div class="gexp">${more.map(part).join('')}</div>`) : ''}</div>`);
});

function complete(id, score) {
  const u = D.unit[id.split('.')[0]], had = nodeIds(u).every(done);
  stopDone(id, score); // keeps the best score; a pass on a later day counts as the second, strong one
  countReview(); save();
  return !had && nodeIds(u).every(done);
}
export function finish(r) {
  beat(); stop(); forget(r.id); hidePop(); if (r.course) return finishFirst(r);
  if (!r.deck && !r.made && r.t0 != null) tookMinutes(r.u, (r.q || []).length - r.i0, awake() - r.t0); learned(r.q || []);
  const score = r.asked ? Math.round(100 * r.right / r.asked) : 100, id = r.id;
  // a late word (one that moved into a stop already finished) gets its card here too, though it was only shown and checked
  const taught = [...(r.node.type === 'lesson' ? r.unit.lessons[+r.node.n[1] - 1].words : []), ...(r.q || []).filter(s => (s.late || s.first || r.made) && s.type === 'word').map(s => s.k)];
  // one report per word this stop tested goes to the memory schedule the flash cards use
  if (!r.deck) commit(r.tally || {}, taught, r.asked ? Math.round((r.ms || 0) / r.asked / 1000) : 0);
  if (r.made) return finishMade(r, score, taught);
  // straight on into the next lesson of the part. Only the end of a part has a page; what was gone through again leads back to where it was opened
  const of = partWith(r.u, r.node.n)?.of || [], idOf = n => r.u.id + '.' + n.n, open = () => of.filter(n => !done(idOf(n))), had = !open().length, old = done(id), medal = complete(id, score), left = open();
  if (r.tm && !old) took(id, r.tm, r.from);
  if (had) { run = null; settled(); sfx('done'); return goBack('learn'); }
  if (left.length) return flow(idOf(left.find(n => of.indexOf(n) > of.findIndex(x => x.n === r.node.n)) || left[0]), r);
  endPart(r, of, medal);
}
// The end of a part, the only page between lessons: the lines the learner can now say, the time it took, one change against their own past, and
// the way into the next part. The end of a chapter is the same page under its medal, with one thing to do in real life.
async function endPart(r, of, medal) {
  const u = r.u, mine = live, idOf = n => u.id + '.' + n.n, all = medal ? nodesOf(u) : of, left = nodesOf(u).filter(n => !done(idOf(n))), last = nodesOf(u).indexOf(of.at(-1));
  const nx = medal ? after(idOf(nodesOf(u).at(-1))) || (u.camp ? u.id + '.more' : null) : idOf(left.find(n => nodesOf(u).indexOf(n) > last) || left[0]), v = nx && D.unit[nx.split('.')[0]], more = nx?.endsWith('.more');
  const unit = r.unit || await loadTheme(u.th).then(t => t.units.find(x => x.id === u.id)).catch(() => null); if (mine !== live) return;
  const can = canOf(u, all, { unit, byKey: D.byKey, whole: medal }), cans = can.length > 3 ? [can[0], can[can.length >> 1], can.at(-1)] : can, t = tookAll(all.map(idOf), state.epoch) || tookAll(of.map(idOf), state.epoch), g = t && gainOf(state.log, t.from, k => D.byKey[k]), w = g && `<b lang="zh-CN">${esc(D.byKey[g.k].w)}</b>`;
  const change = !g ? '' : g.kind === 'back' ? `You missed ${w} ${when(g.t)}. Now you have it.` : `${w} took you ${g.a.toFixed(1)} seconds the first time. Now ${g.b.toFixed(1)}.`;
  const p = nx && !more && partWith(v, nx.split('.')[1]), own = medal ? `${hasThen(u.id) ? `<li><button class="yf-own"><i class="sq">${icon('speaking')}</i><span><b>Your voice, then and now</b></span>${icon('right')}</button></li>` : ''}${outRow(u)}` : '';
  look(false, false, true); main.innerHTML = `<div class="play end yf-end">${medal ? `<div class="won">${medalOf(u, 'xl')}</div>` : ''}<p class="kick">${esc(medal ? u.en : partWith(u, of[0].n).name)}</p><h1>You can now</h1>
    <ul class="nodes yf-can">${cans.map(c => `<li><button data-say="${esc(plain(c.s))}"><span><b lang="zh-CN" style="--n:${[...plain(c.s)].length}">${esc(plain(c.s))}</b><small>${esc((c.s.e || '').replace(/ \(.*/, ''))}</small></span><i>${icon('sound')}</i></button></li>`).join('')}</ul>
    ${medal ? own && `<ul class="nodes yf-out">${own}</ul>` : t || change ? `<p class="yf-true num">${change || `${icon('clock')}<span>It took you ${long(t.ms)}.</span>`}</p>` : ''}</div>
    <footer class="foot endf yf-foot">${nx ? `<a class="btn main go" href="#${nx}"><span><b>${more ? 'Another round' : esc(medal ? v.en : p.name)}</b>${more ? '' : `<small class="num">${Math.max(1, Math.round(p.left))} min</small>`}</span></a><a class="yf-done" data-back href="#learn">Done</a>` : '<a class="btn main go" data-back href="#learn">Done</a>'}</footer>`;
  run = null; settled(); scrollTo(0, 0); sfxReset('right'); sfx(medal ? 'medal' : 'done');
  // the learner's own voice, and the line that comes next. A chapter ends on one page: nothing opens over it by itself
  $('.yf-own')?.addEventListener('click', () => thenScene(u)); if (!r.deck) offer(u, r.id);
}
addEventListener('keydown', e => {
  if (!document.body.classList.contains('playing') || e.metaKey || e.ctrlKey || $('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const p = $('.pane:not(.out)') || main;
  if (/^[1-9]$/.test(e.key)) $$('.opts [data-i],.keys .key,.tf button', p)[e.key - 1]?.click();
  if (e.key === 'Backspace') $('.del', p)?.click();
  if (e.key === 'Enter' && !e.target.closest('button,a')) $('.go:not(:disabled)', p)?.click();
  if (e.key === 'Escape' && !e.defaultPrevented && run && $('#pop').hidden && !$('dialog[open]')) quit();
});
