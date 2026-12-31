// Words that may be slipping, every day (#week), and the course that comes with the Replay (#month). The choice of words is made in
// js/forget.js. A day's list is fixed when it is first looked at, so finishing it means something; tomorrow there is another.
import { minute, canMinute } from './minute.js';
import { state, today } from './store.js';
import { $, D, main, esc, say, token, thumb, dueCards, openSheet, closeSheet } from './core.js';
import { read1 } from './audio.js';
import { icon } from './icons.js';
import { top, tuck } from './ui.js';
import { dayNum } from './streak.js';
import { startDeck, brief } from './deck.js';
import { dayOf, planFor, slipping } from './forget.js';
import { interests, sizeFor } from './interest.js';
import { store, wordsOf, shelf, cover, lessonDone, find, likes, mine, split, searches } from './made.js';
import { dates, daysTo } from './calendar.js';
import { lastMonth, monthOf, monthOpen, seenReplays } from './replay-data.js';
import { nextUp } from './next.js';
import { course, face, inCamp, onCamp, load as campHere, nextStop } from './camp.js';
export { monthOpen };

const DAY = 'yunhai.week', MO = 'yunhai.month', get = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be blocked */ } };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, has = k => D.byKey[k] && (!D.byKey[k].own || !!D.byKey[k].camp);   // (course words, HSK 1's among them)
const lessonsFor = (ks, size) => planFor(ks, { cards: state.cards, log: state.log, looks: state.looks, size });

/* ---------- today ---------- */
const idOf = d => 'w' + d.day.replaceAll('-', '');
export function slips() {
  // only words the measurements say are slipping (missed lately, and likely to be missed again): the list is never filled up with others
  const day = today(), old = get(DAY); if (old.day === day && old.ks?.length && old.slipped?.length === old.ks.length) return old;
  const d = { day, ...dayOf({ cards: state.cards, log: state.log, looks: state.looks, has, least: 0 }) }; if (!d.ks.length) return null;
  put(DAY, d); store({ id: idOf(d), auto: 'week', kind: 'lesson', name: 'Don’t lose these', flow: ['keep'], lessons: lessonsFor(d.ks) });
  return d;
}
const lessonOk = d => !!state.done[`z-${idOf(d)}.z1`], safe = d => !!d.cards && lessonOk(d), zh = d => d.ks.map(k => D.byKey[k]?.w).filter(Boolean);
// on Progress, and on Learn on a wide screen; no card on a day when nothing is slipping
export function weekCard(main1 = '') {
  const d = D.words.length ? slips() : null; if (!d) return ''; const ok = safe(d), ws = zh(d); let seen = 0, c = 0; while (seen < ws.length && (c += ws[seen].length) <= (ws.length > 3 ? 5 : 6)) seen++; seen ||= 1;   // only as many as fit whole, with the count of the rest
  return `<a class="card planc slipc${ok ? ' ok' : ''}" href="#week"><span class="pc"><small>${ok ? 'Safe for today' : 'You may be forgetting'}</small><b lang="zh-CN">${ws.slice(0, seen).map(esc).join('<i></i>')}${ws.length > seen ? `<em class="num">+${ws.length - seen}</em>` : ''}</b></span>${ok ? `<i class="sq">${icon('check')}</i>` : `<span class="btn small${main1}">Review</span>`}</a>`;
}
// The one thing to do on Progress: the words that are slipping today; with none of those the words that are due; with none due the next lesson.
const heads = (ws, most) => { let c = 0; const l = []; for (const w of ws) { if ((c += w.length + 1) > most) break; l.push(w); } return `<p class="pa-w" lang="zh-CN">${l.map(w => `<b>${esc(w)}</b>`).join('')}${ws.length > l.length ? `<em class="num">+${ws.length - l.length}</em>` : ''}</p>`; };
export function nextCard() {
  const d = D.words.length ? slips() : null; if (d && !safe(d)) return `<a class="card pacta slipc" href="#week"><small>You may be forgetting</small>${heads(zh(d), 12)}<span class="btn main wide">Review ${plural(d.ks.length, 'word')}</span></a>`;
  const ks = D.words.length ? owed() : [], ok = d ? `<i class="pa-ok">${icon('check')}Slipping words are safe for today</i>` : '';
  if (ks.length) return `<button class="card pacta" data-due><small>Due for review</small>${heads(ks.map(k => D.byKey[k].w), 12)}<span class="btn main wide">Review ${plural(ks.length, 'word')}</span>${ok}</button>`;
  const n = nextUp(); return n ? `<a class="card pacta les" href="#${n.id}">${face(n.u)}<span class="pc"><small>Chapter ${n.u.i + 1}</small><b>${esc(n.title)}</b></span><span class="btn main wide">${n.word}</span>${ok}</a>` : `<a class="card pacta" href="#courses"><small>Every lesson is finished</small><span class="btn main wide">Choose a course</span></a>`;
}
// Beside the lesson button on Learn: the words due now, the very number on the Cloud tab. Reviewed words are gone from it at once,
// and with none left the button is gone too. How to review them is the learner's choice.
// The Memory lesson holds the very same words as the cards: the ones most likely to be lost get the most of it (planFor in js/forget.js).
const owed = () => dueCards().filter(has);
export const dueNow = () => owed().length;
export function dueBtn() { const n = D.words.length ? owed().length : 0; return n ? `<button class="btn dayslip" aria-label="Review ${plural(n, 'word')}">Review <span class="num">${n}</span></button>` : ''; }
/* ---------- how long it takes: this learner's own pace where it is known ---------- */
const mins = sec => Math.max(1, Math.round(sec / 60));
function cardMin(n) { const t = state.log.filter(r => r[4] === 'card' && r[5] > 0).slice(-80); return mins(n * (t.length < 10 ? 9 : 3 + t.reduce((a, r) => a + Math.min(40, r[5]), 0) / t.length)); }   // to the answer, and three seconds with it
// a word that needs care has five steps in a Memory lesson, one that held has one, and a sentence ends it ("keep" in js/exercises.js)
const lessonMin = ls => mins(ls.reduce((a, l) => { const c = Object.keys(l.care).length; return a + 5 * c + l.words.length - c + 1; }, 0) * (onCamp() ? state.pace?.camp?.s || 11 : state.pace?.other?.s || 14));
export function reviewWays() {
  const ks = owed(); if (!ks.length) return;
  // Words that were missed and are slipping are taught again first; when all of them held, the cards are enough and quicker.
  const set = new Set(ks), lost = slipping(state.cards, state.log, Date.now(), k => set.has(k), state.looks).some(x => x.slipped), n = plural(ks.length, 'word');
  const ways = { cards: ['cards', 'Flashcards', cardMin(ks.length)], lesson: ['learn', 'Memory lesson', lessonMin(lessonsFor(ks))] }, [a, b] = lost ? ['lesson', 'cards'] : ['cards', 'lesson'];
  const say2 = w => `<span><b>${ways[w][1]}</b><small class="num">${n} · about ${ways[w][2]} min</small></span>`;
  const s = openSheet(`<h1 class="mid">Review</h1><div class="rways"><button class="btn main wide rvbig" data-w="${a}">${icon(ways[a][0])}${say2(a)}</button>
    <ul class="nodes"><li><button data-w="${b}"><i class="sq">${icon(ways[b][0])}</i>${say2(b)}${icon('right')}</button></li>${canMinute() ? `<li><button data-w="minute"><i class="sq">${icon('clock')}</i><span><b>One minute</b><small class="num">4 words</small></span>${icon('right')}</button></li>` : ''}</ul></div>`);
  $('.rways', s).onclick = e => {
    const w = e.target.closest('[data-w]')?.dataset.w; if (!w) return; closeSheet();
    if (w === 'minute') return minute();
    if (w === 'cards') return startDeck(ks);
    const id = 'due' + [...[...ks].sort().join() + today()].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);   // the same words on the same day are the same lesson, so one left half way goes on
    store({ id, auto: 'learn', kind: 'lesson', name: 'Memory lesson', flow: ['keep'], lessons: lessonsFor(ks) }); location.hash = `play.${id}.0`;
  };
}
const row = (w, ws) => `<li><span class="wz">${token(w.w, w.p)}</span><span>${esc(brief(w, ws))}</span>${say(read1(w.w, w.p))}</li>`;
// One thing at a time: the words that are slipping with their review; when they are safe, whatever else is due, the same number as on Cloud;
// and only when nothing at all is waiting, the tick and the way on.
export function weekPage() {
  const d = slips(), next = !d ? '' : !d.cards ? 'cards' : !lessonOk(d) ? 'lesson' : '', due = next ? [] : owed(), ws = (next ? d.ks : due).map(k => D.byKey[k]).filter(Boolean), met = Object.keys(state.cards).some(has), FEW = 6;
  const row1 = (attr, ic, t, more = '') => `<li><button ${attr}><i class="sq">${icon(ic)}</i><span><b>${t}</b></span>${more}</button></li>`, about = m => `<em class="n num">${m} min</em>`;
  const ways = () => (next === 'cards' ? '' : row1('data-s="cards"', d.cards ? 'check' : 'cards', 'Flashcards', about(cardMin(ws.length)))) + (next === 'lesson' ? '' : row1('data-s="lesson"', lessonOk(d) ? 'check' : 'learn', 'Memory lesson', about(lessonMin(lessonsFor(d.ks))))) + [['ear', 'headphones', 'Listen'], ['type', 'keys', 'Type'], ['recall', 'speaking', 'Say']].map(([m, ic, t]) => row1(`data-m="${m}"`, ic, t)).join('');
  const list = xs => `<ul class="recap card">${xs.map(w => row(w, ws)).join('')}</ul>`;
  main.innerHTML = `<div class="page subp weekpg">${top('Don’t lose these', { back: '#progress' })}
    ${ws.length ? `${list(ws.slice(0, FEW))}${ws.length > FEW ? tuck(`${ws.length - FEW} more`, list(ws.slice(FEW))) : ''}${next ? tuck('Other ways', `<ul class="nodes">${ways()}</ul>`) : ''}`
      : met ? `<div class="blank wdone">${icon('check')}<h2>Nothing is slipping today</h2></div>` : `<div class="blank">${icon('learn')}<h2>Learn a few words first</h2></div>`}
    ${ws.length ? `<button class="btn main wgo" ${next ? `data-s="${next}"` : 'data-due'}>${next === 'lesson' ? 'Start the lesson' : `Review ${plural(ws.length, 'word')}`}</button>` : `<a class="btn main wgo" href="#learn">${met ? 'Continue lesson' : 'Start lesson'}</a>`}</div>`;
  $('.weekpg').onclick = e => {
    const b = e.target.closest('[data-s],[data-m],[data-due]'); if (!b) return;
    if ('due' in b.dataset) return reviewWays();
    if (b.dataset.m) return startDeck(d.ks, { mode: b.dataset.m });
    if (b.dataset.s === 'cards') return startDeck(d.ks, { mode: 'read', after: () => put(DAY, { ...get(DAY), cards: 1 }), next: lessonOk(d) ? null : ['Start the lesson', `play.${idOf(d)}.0`] });
    location.hash = `play.${idOf(d)}.0`;
  };
}

/* ---------- the course that comes with the Replay: here for the first days of a month, then gone ---------- */
const known = () => Object.keys(state.cards).filter(has).length;
export async function monthPicks() {
  // Themes are looked up among the words of HSK 5, so a beginner is never given one: theirs is the next chapter of the road they are on
  if (inCamp()) { await campHere(); const id = nextStop(), u = id && D.unit[id.split('.')[0]]; return u ? [{ u, to: id, why: 'Next on your road' }] : []; }
  const ym = lastMonth(), lv = course().level, old = get(MO); if (old.ym === ym && old.lv === lv && old.picks) return old.picks.map(p => ({ ...p, it: find(p.id) })).filter(p => p.it);
  const ahead = dates().filter(e => daysTo(e.d) > 0 && daysTo(e.d) <= 200).sort((a, b) => a.d < b.d ? -1 : 1), begun = shelf().filter(it => it.lessons.some((_, i) => lessonDone(it, i)));
  const first = Object.keys(state.days).sort()[0], road = course().units.filter(u => !state.done[u.id + '.l1']).slice(0, 2).map(u => u.en);
  const list = interests({ dates: ahead, liked: likes(), own: mine(), done: begun, searched: searches(), days: first ? dayNum(today()) - dayNum(first) : 0, next: road });
  const { themeWords } = await import('./find.js'), used = new Set(), picks = [], n = sizeFor(known());
  for (const x of list) {
    if (picks.length === 3) break;
    const r = await themeWords(x.q, 90), ks = r.words.map(w => w.k).filter(k => !state.cards[k] && !used.has(k)).slice(0, n); if (!r.sure || ks.length < 6) continue;
    ks.forEach(k => used.add(k)); const id = `m${ym.replace('-', '')}${picks.length}`;
    store({ id, auto: 'month', kind: 'course', name: x.name.slice(0, 40), flow: shelf()[0].flow, lessons: split(ks, 'course') }); picks.push({ id, why: x.why });
  }
  if (known()) put(MO, { ym, lv, picks }); return picks.map(p => ({ ...p, it: find(p.id) }));
}
export function monthPage(rest = '') {
  if (!monthOpen() && rest !== 'preview') return void (location.hash = 'progress');
  const M = monthOf(lastMonth()), left = 5 - new Date().getDate();
  main.innerHTML = `<div class="page subp weekpg monthpg">${top(M.name, { back: '#progress' })}
    <button class="pg-replay glass wfilm"><span><small>Yunhai Replay</small><b>${M.name}</b></span><i class="pg-play">${icon('play')}</i></button><div class="mpicks"></div></div>`;
  // one black control at a time: the film until it has been watched, then the lesson
  const seen = () => !!seenReplays()[lastMonth()], mark = () => { const w = $('.wfilm'); if (!w) return removeEventListener('yh:replay', mark); w.classList.toggle('seen', seen()); $('.rhero .btn')?.classList.toggle('main', seen()); };
  mark(); addEventListener('yh:replay', mark); $('.wfilm').onclick = () => import('./progress-tab.js').then(m => m.playReplay());
  const box = $('.mpicks'), at = p => p.to || `play.${p.it.id}.${Math.max(0, p.it.lessons.findIndex((_, i) => !lessonDone(p.it, i)))}`, pic = p => p.u ? face(p.u) : thumb(cover(p.it)), name = p => esc(p.u ? p.u.en : p.it.name), words = p => (p.u ? p.u.words : wordsOf(p.it)).slice(0, 6);
  monthPicks().then(ps => { if (!box.isConnected || !ps.length) return; const [a, ...more] = ps;
    box.innerHTML = `<div class="hrow"><h3>Made for you</h3>${left >= 0 ? `<span class="num">${left ? plural(left + 1, 'day') + ' left' : 'Last day'}</span>` : ''}</div>
      <section class="card rhero">${pic(a)}<small>${esc(a.why)}</small><h2>${name(a)}</h2><p lang="zh-CN">${words(a).map(w => esc(w.w)).join(' · ')}</p><a class="btn wide" href="#${at(a)}">Start</a></section>
      ${more.length ? `<ul class="nodes">${more.map(p => `<li><a href="#${at(p)}">${pic(p)}<span><b>${name(p)}</b><small>${esc(p.why)}</small></span>${icon('right')}</a></li>`).join('')}</ul>` : ''}`; mark();
  }, () => {});
}
