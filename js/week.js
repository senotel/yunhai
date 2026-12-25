// The week in review (#week) and the month's words (#month): what is slipping, and what to do about it. The choice of words is made in
// js/forget.js. A week's list is fixed when it is first looked at and stays until the next Monday, so finishing it means something.
import { state, today } from './store.js';
import { $, D, main, esc, say, token } from './core.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { dayNum, numKey } from './streak.js';
import { startDeck } from './deck.js';
import { weekOf, monthOfWords, holds, rowsBy } from './forget.js';
import { store, wordsOf, shelf, minutes, cover, lessonDone, find } from './made.js';
import { dates, daysTo, title } from './calendar.js';
import { lastMonth, monthOf } from './replay-data.js';
import { thumb } from './core.js';

const WK = 'yunhai.week', MO = 'yunhai.month', get = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be blocked */ } };
const at = k => new Date(k + 'T00:00').getTime(), monday = n => n - ((new Date(n * 864e5).getUTCDay() + 6) % 7), plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const has = k => D.byKey[k] && !D.byKey[k].own;
export const held = k => holds(state.cards[k] || { s: .01, t: 0 }, state.log.filter(r => r[0] === k));

/* ---------- the week ---------- */
export function week() {
  const mon = monday(dayNum(today())), wk = numKey(mon), old = get(WK); if (old.wk === wk) return old;
  const days = [...Array(7)].map((_, i) => +!!state.days[numKey(mon - 7 + i)]); if (!days.some(Boolean)) return null;
  const w = { wk, days, ...weekOf({ cards: state.cards, log: state.log, from: at(numKey(mon - 7)), to: at(wk), has }) };
  put(WK, w); if (w.sets.length) store({ id: 'w' + wk.replaceAll('-', ''), auto: 'week', kind: w.sets.length > 1 ? 'course' : 'lesson', name: 'Your week', flow: ['again'], lessons: w.sets.map(words => ({ words })) });
  return w;
}
const idOf = w => 'w' + w.wk.replaceAll('-', ''), wordsIn = w => w.sets.flat();
const todo = w => [...(wordsIn(w).length ? [{ id: 'cards', t: 'Flash cards', n: wordsIn(w).length, m: Math.max(1, Math.round(wordsIn(w).length / 6)), ic: 'cards', ok: !!w.cards }] : []),
  ...w.sets.map((s, i) => ({ id: 'l' + i, t: w.sets.length > 1 ? `Lesson ${i + 1}` : 'Lesson', n: s.length, m: Math.max(2, s.length), ic: 'learn', ok: !!state.done[`z-${idOf(w)}.z${i + 1}`] }))];
// on Learn and Me, until everything in it is done
export function weekCard() {
  const w = D.words.length ? week() : null, l = w && todo(w), left = l?.filter(x => !x.ok).length; if (!left) return '';
  return `<a class="card planc" href="#week"><i class="sq">${icon('redo')}</i><span class="pc"><b>Your week</b><small>${plural(wordsIn(w).length, 'word')} to bring back</small></span><span class="pd"><b class="num">${l.length - left}/${l.length}</b></span></a>`;
}
const row = w => `<li><span class="wz">${token(w.w, w.p)}</span><span>${esc(w.g)}</span>${say(w.w)}</li>`;
const steps = l => `<ul class="nodes wsteps">${l.map(x => `<li><button data-s="${x.id}"><i class="sq">${icon(x.ok ? 'check' : x.ic)}</i><span><b>${x.t}</b><small>${plural(x.n, 'word')}</small></span><em class="n num">${x.m} min</em></button></li>`).join('')}</ul>`;
export function weekPage() {
  const w = week(), l = w ? todo(w) : [], next = l.find(x => !x.ok), ks = w ? wordsIn(w).filter(k => D.byKey[k]) : [], names = w ? (w.slipped.length ? w.slipped : ks).slice(0, 5).map(k => D.byKey[k]).filter(Boolean) : [];
  main.innerHTML = `<div class="page subp weekpg">${top('Your week', { back: '#progress' })}
    ${w ? `<section class="card wsum"><div class="wdots" role="img" aria-label="${plural(w.days.reduce((a, x) => a + x, 0), 'day')} studied">${w.days.map((d, i) => `<i class="${d ? 'on' : ''}">${'MTWTFSS'[i]}</i>`).join('')}</div>${w.of >= 20 ? `<p><b class="num">${w.right}</b><span class="num">of ${w.of} remembered</span></p>` : ''}</section>` : ''}
    ${ks.length ? `<h3>Slipping</h3><ul class="recap card">${names.map(row).join('')}</ul><h3>Bring them back</h3>${steps(l)}
      <div class="wways" role="group" aria-label="Other ways">${[['ear', 'headphones', 'Listen'], ['type', 'keys', 'Type'], ['recall', 'speaking', 'Say']].map(([m, ic, t]) => `<button class="btn soft small" data-m="${m}">${icon(ic)}${t}</button>`).join('')}</div>
      ${next ? `<footer class="pf glass one"><button class="btn main go" data-s="${next.id}">Start</button></footer>` : ''}`
      : `<div class="blank">${icon('check')}<h2>${w ? 'All holding' : 'Nothing yet'}</h2><a class="btn main" href="#learn">Learn</a></div>`}</div>`;
  $('.weekpg').onclick = e => {
    const b = e.target.closest('[data-s],[data-m]'); if (!b) return;
    if (b.dataset.m) return startDeck(ks, { mode: b.dataset.m });
    if (b.dataset.s === 'cards') return startDeck(ks, { mode: 'read', after: () => put(WK, { ...get(WK), cards: 1 }) });
    location.hash = `play.${idOf(w)}.${b.dataset.s.slice(1)}`;
  };
}

/* ---------- the month: open for the first seven days of the next one ---------- */
export const monthOpen = (d = new Date()) => d.getDate() <= 7;
export function monthItem() {
  const ym = lastMonth(), id = 'm' + ym.replace('-', ''), old = get(MO); if (old.ym === ym) return old.n ? find(id) : null;
  const M = monthOf(ym), ls = monthOfWords({ cards: state.cards, log: state.log, from: at(M.first), to: at(M.last) + 864e5, has }); put(MO, { ym, n: ls.length });
  if (!ls.length) return null;
  const it = { id, auto: 'month', kind: 'course', name: `${M.name}, for good`, flow: ['again'], lessons: ls.map(words => ({ words })) }; store(it); return it;
}
// courses that fit a date in the calendar: for an exam the ones with most words still to learn
function forGoal(e) {
  if (e.kind === 'exam') return shelf().map(it => [it, wordsOf(it).filter(w => !state.cards[w.k]).length]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  const ids = e.kind === 'trip' ? ['ytrip', 'ykitchen'] : ['yfamily', 'ykitchen']; return shelf().filter(it => ids.includes(it.id));
}
export function monthPage(rest = '') {
  if (!monthOpen() && rest !== 'preview') return void (location.hash = 'progress');
  const M = monthOf(lastMonth()), it = monthItem(), goals = dates().filter(e => e.kind !== 'own' && daysTo(e.d) > 0 && daysTo(e.d) <= 200).sort((a, b) => a.d < b.d ? -1 : 1).slice(0, 1), at0 = it ? it.lessons.findIndex((_, i) => !lessonDone(it, i)) : -1, left = 7 - new Date().getDate();
  main.innerHTML = `<div class="page subp weekpg">${top(M.name, { back: '#progress' })}
    <button class="pg-replay glass wfilm"><span><small>Yunhai Replay</small><b>${M.name}, as a film</b></span><i class="pg-play">${icon('play')}</i></button>
    ${it ? `<h3>Words worth keeping</h3><p class="wlist" lang="zh-CN">${[...new Set(it.lessons.flatMap(l => l.words))].map(k => `<span>${esc(D.byKey[k]?.w || '')}</span>`).join('')}</p>
      <ul class="nodes wsteps">${it.lessons.map((l, i) => `<li><a href="#play.${it.id}.${i}"><i class="sq num">${lessonDone(it, i) ? icon('check') : i + 1}</i><span><b>${i === it.lessons.length - 1 ? 'All of them' : `Lesson ${i + 1}`}</b><small>${plural(l.words.length, 'word')}</small></span></a></li>`).join('')}</ul>` : ''}
    ${goals.map(e => `<div class="hrow"><h3>For ${esc(title(e))}</h3><span class="num">${plural(daysTo(e.d), 'day')}</span></div><ul class="nodes">${forGoal(e).map(c => `<li><a href="#discover.item.${c.id}">${thumb(cover(c))}<span><b>${esc(c.name)}</b><small>${plural(wordsOf(c).length, 'word')}</small></span></a></li>`).join('')}</ul>`).join('')}
    ${left >= 0 && left < 7 ? `<p class="fine wleft">${left ? `Open for ${plural(left, 'more day')}` : 'Last day'}</p>` : ''}
    ${at0 >= 0 ? `<footer class="pf glass one"><a class="btn main go" href="#play.${it.id}.${at0}">Start</a></footer>` : ''}</div>`;
  $('.wfilm').onclick = () => import('./progress-tab.js').then(m => m.playReplay());
}
