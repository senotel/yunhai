// What every tool shares: the learner's level and topic (kept under pomron.tools and nowhere else), the pools of sentences and
// words for that level, sound that only plays what can be played, and the frame of a short session: progress, feedback on
// every answer, a result and "Again". Nothing here needs a finished lesson.
import { state, save, countReview } from './store.js';
import { speak, stop, loadVoice } from './audio.js';
import { go } from './back.js';
import { sfx, sfxReset } from './sfx.js';
import { icon } from './icons.js';
import { top, tuck } from './ui.js';
import { noteAnswer } from './activity.js';
import { speedHTML } from './speed.js';
import { $, $$, D, main, esc, seg, line, say, plain, openSheet, closeSheet } from './core.js';
import { onCamp, allWords, PACK } from './camp.js';
import { LEVELS, fromRow, levelMap, offered, pickLevel, verdict, xpFor } from './tools-level.js';

/* ---------- what is remembered ---------- */
const KEY = 'pomron.tools', BLANK = { lv: '', topic: 0, n: {}, xp: 0, best: {}, read: {}, rl: '', mode: {}, last: '' };
export const T = (() => { try { return { ...BLANK, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...BLANK }; } })();
export const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch { /* storage may be blocked: the choice lasts until the page closes */ } };

/* ---------- one screen at a time ---------- */
export const R = { n: 0 };   // every screen that plays, listens or counts holds a turn; leaving the screen ends it
export const turn = () => ++R.n;
addEventListener('yh:nav', () => { R.n++; });
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const plural = (n, w, ws = w + 's') => `${n.toLocaleString()} ${n === 1 ? w : ws}`;

/* ---------- data ---------- */
export let IX = null;   // data/tools.json once it is here
let ixP = null; const files = {};
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
export const index = () => ixP ||= json('data/tools.json').then(d => { d.map = levelMap(d.lv); IX = d; return d; }).catch(e => { ixP = null; throw e; });
const graded = k => files[k] ||= json(`data/tools${k}.json`).then(rows => rows.map(fromRow)).catch(e => { delete files[k]; throw e; });
export const gradedAll = () => Promise.all([graded('3'), graded('4')]).then(a => a.flat());
export const known = () => allWords().filter(w => state.cards[w.k]);
const inLevel = lv => x => lv === '3' ? x <= 3 : x === +lv;   // 3 holds everything up to it
const course = () => D.words.filter(w => !w.own && w.s);
export const counts = () => ({ 1: IX ? IX.w.filter(x => x[2] === 1).length : 99, 2: IX ? IX.w.filter(x => x[2] === 2).length : 99, 3: IX?.n[3] ?? 99, 4: IX?.n[4] ?? 99, 5: course().length, mine: known().length, me: known().filter(w => w.s).length });
export const levels = () => offered(counts(), 30, onCamp());
export const level = () => pickLevel(T.lv, levels());
export const topics = () => D.outline.map(t => [t.n, t.en]);
export const topicName = () => D.outline.find(t => t.n === +T.topic)?.en || '';
// The sentences of the chosen level, of the chosen topic when it has enough of them. list.wide says the topic was too thin.
export async function sentences(min = 8) {
  const lv = level(); let all;
  if (lv === '4') all = await graded(lv); else if (lv < 4) all = (await graded('3')).filter(x => inLevel(lv)(x.lv));
  else all = (lv === 'me' ? known().filter(w => w.s) : course()).map(w => ({ th: w.camp ? PACK : w.th, lv: w.camp ? 1 : 5, s: w.s, w }));
  const mine = +T.topic ? all.filter(x => x.th === +T.topic) : all;
  if (mine.length >= min) return mine;
  const out = [...all]; out.wide = !!+T.topic; return out;
}
// Words for the level: [{ w, p, g, th }]
export function words() {
  const lv = level();
  if (lv <= 4) return (IX?.w || []).filter(x => inLevel(lv)(x[2])).map(([w, p]) => ({ w, p, g: D.dict[w] || '', th: 0 })).filter(x => x.g);
  const all = lv === 'me' ? known() : D.words.filter(w => !w.own), mine = +T.topic ? all.filter(w => w.th === +T.topic) : all;
  return mine.length >= 12 ? mine : all;
}

/* ---------- sound: play what exists ---------- */
const zhVoice = () => !!self.claude || (self.speechSynthesis?.getVoices() || []).some(v => /^(zh|cmn)/i.test(v.lang));
const rec = {};
const recorded = n => rec[n] ||= json(`data/voice${n}.json`).then(ix => { const s = new Set(); for (const rows of Object.values(ix)) for (const [t] of rows) if (t[0] !== '~') s.add(t); return s; }).catch(() => new Set());
// Keep only what this device can say: everything when it has a Chinese voice of its own, otherwise the lines that were recorded.
export async function audible(items, text = x => plain(x.s)) {
  if (!zhVoice() && self.speechSynthesis && !self.speechSynthesis.getVoices().length) await Promise.race([new Promise(r => self.speechSynthesis.addEventListener?.('voiceschanged', r, { once: true })), wait(250)]);
  if (zhVoice()) return items;
  const sets = {}; await Promise.all([...new Set(items.map(x => x.th || 0))].map(async n => { sets[n] = await recorded(n); }));
  const common = await recorded(0), out = items.filter(x => { const t = text(x).replace(/\s/g, ''); return sets[x.th || 0].has(t) || common.has(t); });
  out.recordedOnly = true; out.wide = items.wide; return out;
}
export const hear = async (text, th = 0, slow = false) => { const t = R.n; if (th) await loadVoice(th); if (t === R.n) return speak(text, slow); };

/* ---------- the page frame ---------- */
let redraw = () => {};
export const setRedraw = f => { redraw = f; };
// Everything that is set rather than practiced is behind one button in the title bar, which says the level. Its sheet holds the level, the topic
// where the level has topics, the voice speed where something is said, and what a tool adds of its own (gap). A change takes effect when the
// sheet closes, so nothing plays or moves behind it.
const LV = { levels, now: level, pick: v => { T.lv = v; } };
let S = {};
const themed = () => typeof S.topic === 'function' ? S.topic(S.lv.now()) : !!S.topic;
export const byTopic = lv => lv === '5' || lv === 'me';   // the lists of words of HSK 1 to 4 have no topics
const setBtn = () => { const name = LEVELS.find(([v]) => v === S.lv.now())[1], t = themed() && +T.topic; return `<button class="btn small tset" aria-haspopup="dialog" aria-label="Level ${name}${t ? `, topic ${esc(topicName())}` : ''}. Change">${name}${t ? '<i></i>' : ''}</button>`; };
export const onSettings = f => { S.open = f; };
function settings() {
  S.open?.(); stop();
  const ls = S.lv.levels(), at = () => JSON.stringify([S.lv.now(), themed() && +T.topic]), was = at(), t = R.n;
  const row = (n, name) => `<li><button role="radio" aria-checked="${n === +T.topic}" data-n="${n}"><span><b>${esc(name)}</b></span><em>${icon('check')}</em></button></li>`, now = () => esc(topicName() || 'All topics');
  const sh = openSheet(`<h1 class="mid">Level</h1>${seg('Level', 'tlv', LEVELS.filter(([v]) => ls.includes(v)), S.lv.now())}${S.speed ? `<div data-panel><h3>Voice speed</h3>${speedHTML()}</div>` : ''}${S.gap ? `<h3>Pause after each sentence</h3>${seg('Pause after each sentence', 'tgap', S.gap.all, S.gap.now())}` : ''}
    <div class="ttw"${themed() ? '' : ' hidden'}>${tuck(`<span>Topic</span><em>${now()}</em>`, `<ul class="nodes ttopics" role="radiogroup" aria-label="Topic">${row(0, 'All topics')}${topics().map(([n, en]) => row(n, en)).join('')}</ul>`)}</div><div class="shfoot"><button class="btn main wide tsdone">Done</button></div>`, 'tsheet');
  $('.inner', sh).onclick = e => {
    const v = e.target.closest('[data-o=tlv] [data-v]'), g = e.target.closest('[data-o=tgap] [data-v]'), n = e.target.closest('[data-n]');
    if (v) { S.lv.pick(v.dataset.v); keep(); $('.ttw', sh).hidden = !themed(); }
    if (g) S.gap.pick(g.dataset.v);
    if (n) { T.topic = +n.dataset.n; keep(); $$('[data-n]', sh).forEach(x => x.setAttribute('aria-checked', x === n)); $('.ttw em', sh).textContent = topicName() || 'All topics'; $('.tuckb', sh).click(); }
    if (e.target.closest('.tsdone')) closeSheet();
  };
  sh.addEventListener('close', () => { $('.inner', sh).onclick = null; stop(); if (at() !== was && t === R.n) redraw(); }, { once: true });
}
// title bar with Back and that one button, then the tool. lv: levels of the page's own; right: another button beside it
export function page(cls, title, body, { back = '#cloud', scope = true, topic = false, speed = false, gap = null, lv = LV, right = '' } = {}) {
  turn(); stop(); S = { topic, speed, gap, lv };
  main.innerHTML = `<div class="page subp tools tin ${cls}">${top(title, { back, right: right + (scope ? setBtn() : '') })}<div class="tbox">${body}</div></div>`;
  return $('.tbox');
}
main.addEventListener('click', e => { if (e.target.closest('.tset')) settings(); });
export const notice = () => '';
export const loading = (box, what = 'Opening') => { box.innerHTML = `<p class="none">${what}…</p>`; };
export const failed = (box, again) => { box.innerHTML = `<div class="card tfail"><p>This did not load. Check your connection.</p><button class="btn main small">Try again</button></div>`; $('button', box).onclick = again; };
// what was asked, shown after the answer: the sentence, its English, and a button to hear it
export const reveal = (s, th = 0) => `<div class="trev"><div>${line(s, { mark: -1 })}<p class="en">${esc(s.e)}</p></div>${say(plain(s))}</div>`;

/* ---------- a session ---------- */
// A set that is left half way is still there when the learner comes back to it in this visit: its questions, and what was answered. A set is
// known by its tool, level, topic and kind of practice; finishing it forgets it.
const SETS = 'yunhai.sets', sets = () => { try { return JSON.parse(sessionStorage.getItem(SETS)) || {}; } catch { return {}; } };
export const setKey = (tool, ...more) => [tool, level(), +T.topic, ...more].join('|');
export const held = k => sets()[k] || null;
export const hold = (k, v) => { const s = sets(); if (v) s[k] = v; else delete s[k]; try { sessionStorage.setItem(SETS, JSON.stringify(s)); } catch { /* storage may be blocked: a set then lasts as long as its page */ } };
// set: { key, qs, more } keeps the set as above. ask(i, el, answer): draw question i into el and call answer(ok, html, what it is called) once. Every answer gets its feedback and a Next within thumb reach.
export function round(box, { tool, n, ask, again, done, set, still = false, label = ok => ok ? 'Right' : 'Not quite' }) {
  const t = R.n, marks = [...(set && held(set.key)?.marks || [])]; let i = marks.length;
  sfxReset('right');
  const bar = () => `<div class="tprog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}" aria-label="Question ${Math.min(i + 1, n)} of ${n}">${Array.from({ length: n }, (_, j) => `<i class="${j < marks.length ? (marks[j] ? 'y' : 'x') : j === i ? 'now' : ''}"></i>`).join('')}</div>`;
  const next = () => {
    if (t !== R.n || !box.isConnected) return;
    if (i >= n) return end();
    box.innerHTML = `${bar()}<div class="tq"></div><div class="tfb" aria-live="polite" hidden></div>`;
    let answered = false;
    ask(i, $('.tq', box), (ok, html = '', said = '') => {
      if (answered || t !== R.n || !box.isConnected) return; answered = true; marks.push(!!ok); noteAnswer(tool, !!ok); if (set) hold(set.key, { qs: set.qs, marks, more: set.more?.() }); sfx(ok ? 'right' : 'wrong');
      $('.tprog', box).outerHTML = bar();
      const fb = $('.tfb', box); fb.hidden = false; fb.classList.add(ok ? 'ok' : 'no');
      fb.innerHTML = `<p class="tfbt">${icon(ok ? 'yes' : 'no')}<b>${said || label(!!ok)}</b></p>${html}<button class="btn main wide tnext">${i + 1 < n ? 'Next' : 'See the result'}</button>`;
      $('.tnext', fb).onclick = () => { stop(); i++; next(); };
      if (still) requestAnimationFrame(() => fb.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }));   // elsewhere it rises over the page (css/tools.css) and nothing under it moves
    });
    if (!still) scrollTo(0, 0);
  };
  const end = () => { if (set) hold(set.key); const right = marks.filter(Boolean).length; result(box, { tool, right, total: n, again, still, extra: done?.(marks) || '' }); };
  next();
}
// The end of any session: what was done, plainly, and the way straight back in.
export function result(box, { tool, right, total, again, big, still = false, line: said, extra = '' }) {
  const xp = xpFor(right, total); T.n[tool] = (T.n[tool] || 0) + 1; T.xp += xp; T.last = tool; keep();
  countReview(); save();   // a finished session is a day's practice, as a lesson is
  sfx(right === total ? 'perfect' : 'done');
  box.innerHTML = `<div class="tend"><p class="tbig num">${big ?? `${right}<small>of ${total}</small>`}</p><p class="tverdict">${esc(said ?? verdict(right, total))}</p>${extra}<p class="fine num">+${xp} XP</p>
    <button class="btn main wide tagain">${icon('redo')}Again</button><button class="btn soft wide tallb">All practice</button></div>`;
  $('.tagain', box).onclick = again; $('.tallb', box).onclick = () => go('tools.all', { back: true }); if (!still) scrollTo(0, 0);
}
