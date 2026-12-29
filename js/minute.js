// One minute: a whole small lesson for a day with no more time than that, under the main button of Learn. Four things to do with words the
// learner really met, the ones most likely to be fading first: a line under mist, a piece that is missing, a word to hear, and one line to
// say before the mist goes. It counts as today's visit, goes to the same memory schedule as everything else, and ends at the next stop.
// welcome(): after two or more days away Learn opens under thin mist with the learner's own last line. One wipe, and in.
import { $, $$, D, esc, plain, nextOn, nodeOf, done } from './core.js';
import { state, save, countReview, today } from './store.js';
import { recall } from './srs.js';
import { isPunct, shuffle } from './exercises.js';
import { mark, commit } from './learn-memory.js';
import { noteAnswer } from './activity.js';
import { read1, speak } from './audio.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { course, allWords } from './camp.js';
import { lineOf } from './still.js';
import { veil, fogHtml, wipe, pause } from './veil.js';
const zhs = s => s.t.filter(t => !isPunct(t)), bare = g => g.replace(/\s*\([^)]*\)/g, '').toLowerCase().trim(), parts = g => bare(g).split(/[;,]\s*/).filter(Boolean);
// two words that could stand for each other are never both offered: 你 and 您, two names for one grandmother
export const rival = (a, b) => a.w === b.w || a.w.includes(b.w) || b.w.includes(a.w) || parts(a.g).some(x => parts(b.g).includes(x));
/* The four steps, chosen without chance from what was met: ws the words, cards their cards. Words from an earlier day come first, the most
   faded of them first; a word first met today only when there is nothing older. null when too little was met */
export function choose(ws, cards, now = Date.now(), day = t => today(t)) {
  const met = ws.filter(w => cards[w.k]?.t && w.s && w.g).map(w => ({ w, old: day(cards[w.k].t) < day(now), r: recall(cards[w.k], now) })).sort((a, b) => b.old - a.old || a.r - b.r).map(x => x.w), used = new Set(), out = {};
  if (met.length < 4) return null; const text = w => plain(w.s), three = (w, field) => { const o = []; for (const x of met) if (o.length < 2 && !rival(x, w) && !o.some(y => rival(y, x)) && (!field || field(x))) o.push(x); return o.length === 2 ? o : null; };
  const take = f => { for (const w of met) { if (used.has(w.k) || [...used].some(k => met.find(x => x.k === k) && text(met.find(x => x.k === k)) === text(w))) continue; const o = f(w); if (o) { used.add(w.k); return { w, o }; } } return null; };
  out.fog = take(w => { const e = []; for (const x of met) if (e.length < 2 && text(x) !== text(w) && bare(x.s.e) !== bare(w.s.e) && !e.some(y => bare(y.s.e) === bare(x.s.e))) e.push(x); return e.length === 2 ? e : null; });
  out.gap = take(w => zhs(w.s).length > 1 && w.s.t.includes(w.w) ? three(w, x => !w.s.t.includes(x.w)) : null); out.say = take(() => []);
  // the word to hear may come out of a line already seen: it stands alone here
  const h = met.find(w => !used.has(w.k) && three(w, x => [...x.w].length <= [...w.w].length + 1)) || met.find(w => w !== out.gap?.w && three(w)); out.ear = h && { w: h, o: three(h, x => [...x.w].length <= [...h.w].length + 1) || three(h) };
  return out.fog && out.gap && out.say && out.ear ? out : null;
}
const pick = () => D.words.length ? choose(allWords().filter(w => state.cards[w.k]), state.cards) : null;
export const minuteBtn = () => pick() ? '<button class="mnt-b">1 minute</button>' : '';
const why = (w, s) => s.t.length > 2 || plain(s) !== w.w ? `<p class="mnt-y"><b lang="zh-CN">${esc(w.w)}</b> ${esc(w.g)}</p>` : '';
let going = false;
export async function minute() {
  const P = pick(); if (!P || going) return; going = true;
  const V = veil({ label: 'One minute', cover: .85, bar: 4 }), tally = {}, t0 = performance.now(), tell = t => V.over() ? Promise.resolve() : speak(t).catch(() => {}), head = (el, t) => { $('h1', el).textContent = t; };
  const judged = (w, ok, made, form, sec) => { mark(tally, w.k, ok, made, form, { sec }); noteAnswer(form === 'say' ? 'speak' : form, ok); sfx(ok ? 'right' : 'wrong'); };
  V.gone.then(() => { going = false; if (Object.keys(tally).length && !tally.kept) { commit(tally); countReview(); save(); dispatchEvent(new Event('yh:minute')); } });   // left half way: what was answered still counts
  const kept = () => { commit(tally); countReview(); save(); for (const k in tally) delete tally[k]; };
  // choices that stay where they are: a wrong one says what it is and steps back, the right one lights up
  const choices = (el, w, opts, right, form, no) => new Promise(r => { const at = performance.now(); let miss = false; $$('.mnt-o button', el).forEach((b, i) => { b.onclick = () => { if (V.over() || b.disabled) return; const ok = opts[i] === right; if (!miss || ok) judgedOnce(ok); if (!ok) { miss = true; b.disabled = true; b.classList.add('mnt-no'); no(opts[i]); return; } $$('.mnt-o button', el).forEach(x => { x.disabled = true; }); b.classList.add('mnt-ok'); r(!miss); }; }); const judgedOnce = ok => { if (!miss) judged(w, ok, false, form, Math.round((performance.now() - at) / 1000)); else sfx('right'); }; });

  /* 1. a line under mist */
  { const { w, o } = P.fog, s = w.s, all = shuffle([w, ...o]), el = await V.set(`<h1>Clear the line</h1>${fogHtml(plain(s))}<div class="mnt-o mnt-long" hidden>${all.map(x => `<button>${esc(x.s.e)}</button>`).join('')}</div><div class="mnt-w"></div>`), fog = $('.vl-fog', el);
    pause(500).then(() => tell(plain(s))); await wipe(V, fog); fog.inert = true; await pause(250); tell(plain(s)); head(el, 'What does it say?'); $('.mnt-o', el).hidden = false;
    await choices(el, w, all, w, 'gist', x => { $('.mnt-w', el).innerHTML = `<p>That would be <b lang="zh-CN">${esc(plain(x.s))}</b></p>`; }); $('.mnt-w', el).innerHTML = why(w, s); await V.go('Continue'); }
  /* 2. the missing piece: carried into the gap, or tapped */
  { const { w, o } = P.gap, s = w.s, i = s.t.indexOf(w.w), all = shuffle([w, ...o]), el = await V.set(`<h1>One piece is missing</h1><div class="mnt-q" lang="zh-CN" style="--n:${Math.min(11, Math.max(5, [...plain(s)].length + 1))}">${s.t.map((t, j) => j === i ? `<i class="mnt-g" style="--k:${[...w.w].length}"></i>` : `<b>${esc(t)}</b>`).join('')}</div><p class="mnt-e">${esc(s.e)}</p><div class="mnt-o mnt-zh" lang="zh-CN">${all.map(x => `<button>${esc(x.w)}</button>`).join('')}</div><div class="mnt-w"></div>`), gap = $('.mnt-g', el);
    $$('.mnt-o button', el).forEach(b => { let from = null; b.onpointerdown = e => { if (b.disabled) return; from = [e.clientX, e.clientY, 0]; b.setPointerCapture?.(e.pointerId); }; b.onpointermove = e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; from[2] = Math.max(from[2], Math.hypot(x, y)); if (from[2] > 8) { b.classList.add('mnt-up'); b.style.translate = `${x}px ${y}px`; } };
      b.onpointerup = b.onpointercancel = e => { if (!from) return; const far = from[2] > 8, g = gap.getBoundingClientRect(), c = b.getBoundingClientRect(), hit = Math.hypot(c.left + c.width / 2 - g.left - g.width / 2, c.top + c.height / 2 - g.top - g.height / 2) < 90; from = null; b.classList.remove('mnt-up'); b.style.translate = ''; if (far) { const stopIt = x => { if (x.isTrusted) { x.stopPropagation(); x.preventDefault(); } }; addEventListener('click', stopIt, true); setTimeout(() => removeEventListener('click', stopIt, true), 60); if (hit && e.type === 'pointerup') b.click(); } }; });
    await choices(el, w, all, w, 'cloze', x => { $('.mnt-w', el).innerHTML = `<p><b lang="zh-CN">${esc(x.w)}</b> ${esc(x.g)}</p>`; }); gap.textContent = w.w; gap.classList.add('mnt-in'); tell(plain(s)); $('.mnt-w', el).innerHTML = why(w, s); await V.go('Continue'); }
  /* 3. a word to hear */
  { const { w, o } = P.ear, all = shuffle([w, ...o]), t = read1(w.w, w.p), el = await V.set(`<h1>Which one do you hear?</h1><button class="mnt-s" data-say="${esc(t)}" aria-label="Hear it again">${icon('sound')}</button><div class="mnt-o mnt-zh" lang="zh-CN">${all.map(x => `<button>${esc(x.w)}</button>`).join('')}</div><div class="mnt-w"></div>`);
    pause(450).then(() => tell(t)); await choices(el, w, all, w, 'listen', x => { $('.mnt-w', el).innerHTML = `<p><b lang="zh-CN">${esc(x.w)}</b> ${esc(x.g)}</p>`; tell(t); }); $('.mnt-w', el).innerHTML = `<p class="mnt-y"><b lang="zh-CN">${esc(w.w)}</b> ${esc(w.g)}</p>`; await V.go('Continue'); }
  /* 4. said aloud before it can be read. Only the learner knows whether it was right */
  { const { w } = P.say, s = w.s, at = performance.now(), el = await V.set(`<h1>Say it, then clear it</h1><p class="mnt-e mnt-big">${esc(s.e)}</p>${fogHtml(plain(s))}<div class="mnt-w"></div>`), fog = $('.vl-fog', el);
    await wipe(V, fog); fog.inert = true; const sec = Math.round((performance.now() - at) / 1000); tell(plain(s)); head(el, 'Was that what you said?'); $('.mnt-w', el).innerHTML = why(w, s); const no = await V.go('Yes', 'Not yet'); judged(w, !no, true, 'say', sec); }
  /* where it leads: the true time, the words, the next stop */
  const secs = Math.round((performance.now() - t0) / 1000), ws = [...new Set([P.fog.w, P.gap.w, P.ear.w, P.say.w])], back = ws.filter(w => tally[w.k] && !tally[w.k].miss); kept();
  const nx = nextOn(course().units), node = nx && nodeOf(nx), l = nx && await lineOf(nx).catch(() => null), el = await V.set(`<h1>${back.length ? back.length === 1 ? 'One word, still yours' : `${['', '', 'Two', 'Three', 'Four'][back.length]} words, still yours` : 'You have met these again'}</h1><p class="mnt-r" lang="zh-CN">${(back.length ? back : ws).map(w => `<b>${esc(w.w)}</b>`).join('')}</p><p class="mnt-e num">${secs < 60 ? `${secs} seconds` : `${secs / 60 | 0} min ${secs % 60} s`}</p>`); $('.vl-bar b', V.root).style.transform = 'none';
  if (!nx) return V.go('Done').then(V.close); const i = await V.go(`Next: ${node.type === 'camp' ? node.t : l?.q ? 'the next line' : node.t}`, 'Done'); V.close(); dispatchEvent(new Event('yh:minute')); if (!i) V.gone.then(() => { location.hash = nx; });
}
if (typeof document !== 'undefined') document.addEventListener('click', e => { if (e.target.closest?.('.mnt-b')) minute(); });

/* ---------- back after two days or more ---------- */
const BACK = 'yunhai.back', DAY = 864e5;
// the last thing that was really done: { t, id } of the last stop, { t, k } of the last word
export function lastSeen({ done = {}, log = [], days = {} }) { const ds = Object.entries(done).filter(([k, d]) => k.includes('.') && d?.t > 1e12).sort((a, b) => b[1].t - a[1].t), r = log.at(-1), d = Object.keys(days).filter(k => days[k] > 0).sort().at(-1); return { t: Math.max(ds[0]?.[1].t || 0, r?.[1] || 0, d ? new Date(d + 'T12:00').getTime() : 0), ids: ds.slice(0, 4).map(x => x[0]), k: r && (!ds.length || r[1] > ds[0][1].t + 6e4) ? r[0] : null, kk: r?.[0] }; }
export const awayDays = (t, now = Date.now()) => t ? Math.round((new Date(today(now) + 'T12:00') - new Date(today(t) + 'T12:00')) / DAY) : 0;
let asked = false;
const lines = async ids => { for (const i of ids) { const l = await lineOf(i).catch(() => null); if (l) return l; } };
export async function welcome() {
  if (asked || $('.opn,.yr')) return; asked = true; const x = lastSeen(state); let was = ''; try { was = localStorage.getItem(BACK) || ''; } catch { /* storage may be blocked */ } if (awayDays(x.t) < 2 || was === today()) return;
  const of = k => D.byKey[k]?.s && { zh: plain(D.byKey[k].s), e: D.byKey[k].s.e }, l = (x.k && of(x.k)) || (await lines(x.ids)) || of(x.kk); if (!l || !$('.learn')) return; try { localStorage.setItem(BACK, today()); } catch { /* as above */ }
  const V = veil({ label: 'Your last line', cover: .5, cls: 'vl-back' }), el = await V.set(`<h1>Your last line</h1>${fogHtml(l.zh, 'vl-thin')}<p class="mnt-big mnt-h">${esc(l.e)}</p>`); await wipe(V, $('.vl-fog', el), .5); $('.mnt-h', el).classList.add('mnt-in'); V.S.set({ cover: .05 }); await Promise.all([Promise.race([speak(l.zh).catch(() => {}), new Promise(r => setTimeout(r, 6000))]), pause(1500)]); await pause(500); V.close(); await V.gone;
}
