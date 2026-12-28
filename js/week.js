// Words that may be slipping, every day (#week), and the course that comes with the Replay (#month). The choice of words is made in
// js/forget.js. A day's list is fixed when it is first looked at, so finishing it means something; tomorrow there is another.
import { state, today } from './store.js';
import { $, D, main, esc, say, token, thumb, dueCards, openSheet, closeSheet } from './core.js';
import { read1 } from './audio.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { dayNum, numKey } from './streak.js';
import { startDeck } from './deck.js';
import { dayOf, planFor } from './forget.js';
import { interests, sizeFor } from './interest.js';
import { store, wordsOf, shelf, cover, lessonDone, find, likes, mine, split, searches } from './made.js';
import { dates, daysTo } from './calendar.js';
import { lastMonth, monthOf, monthOpen } from './replay-data.js';
export { monthOpen };

const DAY = 'yunhai.week', MO = 'yunhai.month', get = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be blocked */ } };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, has = k => D.byKey[k] && (!D.byKey[k].own || !!D.byKey[k].camp);   // (course words, HSK 1's among them)
const lessonsFor = (ks, size) => planFor(ks, { cards: state.cards, log: state.log, looks: state.looks, size });

/* ---------- today ---------- */
const idOf = d => 'w' + d.day.replaceAll('-', '');
export function slips() {
  const day = today(), old = get(DAY); if (old.day === day && old.ks?.length) return old;
  const d = { day, ...dayOf({ cards: state.cards, log: state.log, looks: state.looks, has }) }; if (!d.ks.length) return null;
  put(DAY, d); store({ id: idOf(d), auto: 'week', kind: 'lesson', name: 'Don’t lose these', flow: ['keep'], lessons: lessonsFor(d.ks) });
  return d;
}
const lessonOk = d => !!state.done[`z-${idOf(d)}.z1`], safe = d => !!d.cards && lessonOk(d), zh = d => d.ks.map(k => D.byKey[k]?.w).filter(Boolean);
// on Learn, Progress and Me, every day from the first word learned
export function weekCard(main1 = '') {
  const d = D.words.length ? slips() : null; if (!d) return ''; const ok = safe(d), ws = zh(d); let seen = 0, c = 0; while (seen < ws.length && (c += ws[seen].length) <= (ws.length > 3 ? 5 : 6)) seen++; seen ||= 1;   // only as many as fit whole, with the count of the rest
  return `<a class="card planc slipc${ok ? ' ok' : ''}" href="#week"><span class="pc"><small>${ok ? 'Safe for today' : 'You may be forgetting'}</small><b lang="zh-CN">${ws.slice(0, seen).map(esc).join('<i></i>')}${ws.length > seen ? `<em class="num">+${ws.length - seen}</em>` : ''}</b></span>${ok ? `<i class="sq">${icon('check')}</i>` : `<span class="btn small${main1}">Review</span>`}</a>`;
}
// Beside the lesson button on Learn: the words due now, the very number on the Cloud tab. Reviewed words are gone from it at once,
// and with none left the button is gone too. How to review them is the learner's choice.
// The Memory lesson holds the very same words as the cards: the ones most likely to be lost get the most of it (planFor in js/forget.js).
const owed = () => dueCards().filter(has);
export function dueBtn() { const n = D.words.length ? owed().length : 0; return n ? `<button class="btn dayslip" aria-label="Review ${plural(n, 'word')}">Review <span class="num">${n}</span></button>` : ''; }
export function reviewWays() {
  const ks = owed(); if (!ks.length) return;
  const s = openSheet(`<h1 class="mid">Review</h1><ul class="nodes rways"><li><button data-w="cards"><i class="sq">${icon('cards')}</i><span><b>Flashcards</b><small class="num">${plural(ks.length, 'word')}</small></span>${icon('right')}</button></li>
    <li><button data-w="lesson"><i class="sq">${icon('learn')}</i><span><b>Memory lesson</b><small class="num">${plural(ks.length, 'word')}</small></span>${icon('right')}</button></li></ul>`);
  $('.rways', s).onclick = e => {
    const w = e.target.closest('[data-w]')?.dataset.w; if (!w) return; closeSheet();
    if (w === 'cards') return startDeck(ks);
    const id = 'due' + [...[...ks].sort().join() + today()].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);   // the same words on the same day are the same lesson, so one left half way goes on
    store({ id, auto: 'learn', kind: 'lesson', name: 'Memory lesson', flow: ['keep'], lessons: lessonsFor(ks) }); location.hash = `play.${id}.0`;
  };
}
const row = w => `<li><span class="wz">${token(w.w, w.p)}</span><span>${esc(w.g.replace(/\s*\([^)]*\)/g, '') || w.g)}</span>${say(read1(w.w, w.p))}</li>`;
export function weekPage() {
  const d = slips(), ws = d ? d.ks.map(k => D.byKey[k]).filter(Boolean) : [], n = dayNum(today()), wd = i => 'SMTWTFS'[new Date((n - 6 + i) * 864e5).getUTCDay()], on = i => !!state.days[numKey(n - 6 + i)], cut = Date.now() - 7 * 864e5;
  const tries = state.log.filter(r => r[1] >= cut && r[3] >= 1 && r[4] !== 'lesson'), right = tries.filter(r => r[2] > 1).length, next = !d ? '' : !d.cards ? 'cards' : !lessonOk(d) ? 'lesson' : '';
  const step = (id, ic, t, ok) => `<li><button data-s="${id}"><i class="sq">${icon(ok ? 'check' : ic)}</i><span><b>${t}</b></span><em class="n num">${id === 'cards' ? 1 : Math.max(2, ws.length)} min</em></button></li>`;
  main.innerHTML = `<div class="page subp weekpg">${top('Don’t lose these', { back: '#progress' })}
    ${ws.length ? `<ul class="recap card">${ws.map(row).join('')}</ul>
      ${next ? `<button class="btn main wide wgo" data-s="${next}">${next === 'cards' ? `Save ${plural(ws.length, 'word')}` : 'Start the lesson'}</button>` : ''}
      <ul class="nodes wsteps">${step('cards', 'cards', 'Flashcards', d.cards)}${step('lesson', 'learn', 'Lesson', lessonOk(d))}</ul>
      <div class="wways" role="group" aria-label="Other ways">${[['ear', 'headphones', 'Listen'], ['type', 'keys', 'Type'], ['recall', 'speaking', 'Say']].map(([m, ic, t]) => `<button class="btn small" data-m="${m}">${icon(ic)}${t}</button>`).join('')}</div>
      <h3>Last 7 days</h3><section class="card wsum"><div class="wdots" role="img" aria-label="${plural([...Array(7)].filter((_, i) => on(i)).length, 'day')} studied">${[...Array(7)].map((_, i) => `<i class="${on(i) ? 'on' : ''}">${wd(i)}</i>`).join('')}</div>${tries.length >= 10 ? `<p><b class="num">${right}</b><span class="num">of ${tries.length} remembered</span></p>` : ''}</section>`
      : `<div class="blank">${icon('learn')}<h2>Learn a few words first</h2><a class="btn main" href="#learn">Start</a></div>`}</div>`;
  $('.weekpg').onclick = e => {
    const b = e.target.closest('[data-s],[data-m]'); if (!b) return;
    if (b.dataset.m) return startDeck(d.ks, { mode: b.dataset.m });
    if (b.dataset.s === 'cards') return startDeck(d.ks, { mode: 'read', after: () => put(DAY, { ...get(DAY), cards: 1 }), next: lessonOk(d) ? null : ['Start the lesson', `play.${idOf(d)}.0`] });
    location.hash = `play.${idOf(d)}.0`;
  };
}

/* ---------- the course that comes with the Replay: here for the first days of a month, then gone ---------- */
const known = () => Object.keys(state.cards).filter(has).length;
export async function monthPicks() {
  const ym = lastMonth(), old = get(MO); if (old.ym === ym && old.picks) return old.picks.map(p => ({ ...p, it: find(p.id) })).filter(p => p.it);
  const ahead = dates().filter(e => daysTo(e.d) > 0 && daysTo(e.d) <= 200).sort((a, b) => a.d < b.d ? -1 : 1), begun = shelf().filter(it => it.lessons.some((_, i) => lessonDone(it, i)));
  const first = Object.keys(state.days).sort()[0], road = D.units.filter(u => !state.done[u.id + '.l1']).slice(0, 2).map(u => u.en);
  const list = interests({ dates: ahead, liked: likes(), own: mine(), done: begun, searched: searches(), days: first ? dayNum(today()) - dayNum(first) : 0, next: road });
  const { themeWords } = await import('./find.js'), used = new Set(), picks = [], n = sizeFor(known());
  for (const x of list) {
    if (picks.length === 3) break;
    const r = await themeWords(x.q, 90), ks = r.words.map(w => w.k).filter(k => !state.cards[k] && !used.has(k)).slice(0, n); if (!r.sure || ks.length < 6) continue;
    ks.forEach(k => used.add(k)); const id = `m${ym.replace('-', '')}${picks.length}`;
    store({ id, auto: 'month', kind: 'course', name: x.name.slice(0, 40), flow: shelf()[0].flow, lessons: split(ks, 'course') }); picks.push({ id, why: x.why });
  }
  if (known()) put(MO, { ym, picks }); return picks.map(p => ({ ...p, it: find(p.id) }));
}
export function monthPage(rest = '') {
  if (!monthOpen() && rest !== 'preview') return void (location.hash = 'progress');
  const M = monthOf(lastMonth()), left = 5 - new Date().getDate();
  main.innerHTML = `<div class="page subp weekpg monthpg">${top(M.name, { back: '#progress' })}
    <button class="pg-replay glass wfilm"><span><small>Yunhai Replay</small><b>${M.name}</b></span><i class="pg-play">${icon('play')}</i></button><div class="mpicks"></div></div>`;
  $('.wfilm').onclick = () => import('./progress-tab.js').then(m => m.playReplay());
  const box = $('.mpicks');
  monthPicks().then(ps => { if (!box.isConnected || !ps.length) return; const [a, ...more] = ps, at = Math.max(0, a.it.lessons.findIndex((_, i) => !lessonDone(a.it, i)));
    box.innerHTML = `<div class="hrow"><h3>Made for you</h3>${left >= 0 ? `<span class="num">${left ? plural(left + 1, 'day') + ' left' : 'Last day'}</span>` : ''}</div>
      <section class="card rhero">${thumb(cover(a.it))}<small>${esc(a.why)}</small><h2>${esc(a.it.name)}</h2><p lang="zh-CN">${wordsOf(a.it).slice(0, 6).map(w => esc(w.w)).join(' · ')}</p><a class="btn main wide" href="#play.${a.it.id}.${at}">Start</a></section>
      ${more.length ? `<ul class="nodes">${more.map(p => `<li><a href="#play.${p.it.id}.${Math.max(0, p.it.lessons.findIndex((_, i) => !lessonDone(p.it, i)))}">${thumb(cover(p.it))}<span><b>${esc(p.it.name)}</b><small>${esc(p.why)}</small></span>${icon('right')}</a></li>`).join('')}</ul>` : ''}`;
  }, () => {});
}
