// The learner's own dates (an exam, a trip, a holiday, anything), the public holidays of mainland China, and the daily plan
// that an exam or a trip asks for. Dates are calendar days ('YYYY-MM-DD'), compared as strings and counted as whole days,
// so nothing here depends on the time zone or on how a browser parses a date without a time.
import { state, save, today } from './store.js';
import { dayNum, numKey } from './streak.js';
import { icon } from './icons.js';
import { snack } from './ui.js';
import { $, $$, D, esc, seg, openSheet, closeSheet } from './core.js';
import { pickDate, pickChoice, dateField, choiceField, setField, dateText } from './pickers.js';
import { EXAMS, OWN, MODES, examOf, examName, hskOf, hasMode, isHsk } from './exams.js';

const KEY = /^\d{4}-\d\d-\d\d$/;
export const KINDS = [['exam', 'Exam'], ['trip', 'Trip'], ['holiday', 'Holiday'], ['own', 'Other']];
const GB = (k, o = { day: 'numeric', month: 'long' }) => new Date(k + 'T12:00').toLocaleDateString('en-GB', o);
const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;

/* ---------- public holidays of mainland China ----------
   The seven official holidays (State Council, "Regulation on public holidays for national annual festivals and memorial days").
   Only the day of each festival is marked. The days off around it are announced each year, usually in late autumn, so they are not shown.
   Lunar dates follow the official Chinese calendar (in 2027 and 2030 the new moon falls within minutes of midnight in Beijing). */
const LUNAR = { // Spring Festival, Qingming, Dragon Boat, Mid-Autumn
  2025: ['01-29', '04-04', '05-31', '10-06'], 2026: ['02-17', '04-05', '06-19', '09-25'], 2027: ['02-06', '04-05', '06-09', '09-15'], 2028: ['01-26', '04-04', '05-28', '10-03'],
  2029: ['02-13', '04-04', '06-16', '09-22'], 2030: ['02-03', '04-05', '06-05', '09-12'], 2031: ['01-23', '04-05', '06-24', '10-01'], 2032: ['02-11', '04-04', '06-12', '09-19'],
};
const NAMES = [['Spring Festival', '春节'], ['Qingming Festival', '清明节'], ['Dragon Boat Festival', '端午节'], ['Mid-Autumn Festival', '中秋节']];
const hol = {};
export function holiday(k) {
  const y = k.slice(0, 4);
  if (!hol[y]) { hol[y] = { [`${y}-01-01`]: ['New Year’s Day', '元旦'], [`${y}-05-01`]: ['Labour Day', '劳动节'], [`${y}-10-01`]: ['National Day', '国庆节'] }; (LUNAR[y] || []).forEach((d, i) => { const at = `${y}-${d}`; hol[y][at] = hol[y][at] ? [hol[y][at][0] + ' and ' + NAMES[i][0], hol[y][at][1] + '、' + NAMES[i][1]] : NAMES[i]; }); }
  return hol[y][k] || null;
}

/* ---------- the learner's dates ---------- */
export const dates = () => Object.values(state.dates).filter(e => e && !e.gone && KEY.test(e.d)).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t);
// every date that touches this day (a trip covers each of its days)
export const datesOn = k => dates().filter(e => e.d <= k && k <= (e.to && e.to > e.d ? e.to : e.d));
export const daysTo = (k, now = today()) => dayNum(k) - dayNum(now);
// the date the plan works towards: the nearest exam or trip that has not begun
export const target = (now = today()) => dates().find(e => (e.kind === 'exam' || e.kind === 'trip') && e.d >= now) || null;
export const title = e => e.name || (e.kind === 'exam' ? examName(examOf(e)) || 'Exam' : e.kind === 'trip' ? (e.place ? `Trip to ${e.place}` : 'Trip') : e.kind === 'holiday' ? 'Holiday' : 'Date');
function put(e) { const id = e.id || 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); state.dates[id] = { ...e, id, t: Date.now() }; save(); return state.dates[id]; }
function drop(id, after) {
  const e = state.dates[id]; if (!e) return;
  state.dates[id] = { ...e, gone: 1, t: Date.now() }; save(); after?.();
  snack(`“${title(e)}” deleted`, () => { state.dates[id] = { ...e, t: Date.now() }; save(); after?.(); });
}

/* ---------- the plan ----------
   Honest arithmetic, nothing else. A new word is met once and then comes back after about 1, 3, 7, 16 and 35 days (js/srs.js for a word
   that is remembered each time), so the reviews a plan brings can be counted. More than MAX new words a day is not a plan anyone keeps. */
export const MAX = 20, EASY = 12, STEPS = [1, 4, 11, 27, 62];
export function plan({ left, days, due = 0, soon = 0 }) {
  if (days <= 0) return { days: 0, perDay: 0, covers: 0, left, reviews: 0, ok: left === 0, need: 0 };
  const need = Math.ceil(left / days), ok = need <= MAX, perDay = ok ? need : EASY, covers = Math.min(left, perDay * days);
  // reviews the new words bring before the day, plus what is already waiting or falls due before it
  let rv = 0; for (let i = 0; i < days; i++) rv += Math.min(perDay, Math.max(0, covers - perDay * i)) * STEPS.filter(s => s <= days - 1 - i).length;
  const reviews = Math.round((rv + due + soon) / days);
  return { days, perDay, covers, left, reviews, ok, need };
}
const TRAVEL = [3, 6, 7]; // Eating well, Travel and transport, Money and shopping: the course's most travel-useful units, until the Travel course is out
export function planFor(e, now = today()) {
  const days = daysTo(e.d, now), pool = D.words.filter(w => !w.own && (e.kind !== 'trip' || TRAVEL.includes(w.th))), left = pool.filter(w => !state.cards[w.k]).length;
  const end = Date.parse(e.d + 'T00:00'), t = Date.now(), cs = Object.values(state.cards), due = cs.filter(c => c.due <= t).length, soon = cs.filter(c => c.due > t && c.due < end).length;
  const first = {};
  for (const r of state.log) if (!(r[0] in first)) first[r[0]] = r[1];
  const fresh = Object.keys(first).filter(k => today(first[k]) === now && D.byKey[k] && !D.byKey[k].own).length, seen = state.log.filter(r => today(r[1]) === now).length;
  // today's share is worked out from where the day began, so it does not shrink under the learner's feet as they go
  const q = plan({ left: left + fresh, days, due: due + Math.max(0, seen - fresh), soon });
  return { ...q, left, total: pool.length, met: pool.length - left, fresh, seen: Math.max(0, seen - fresh), e };
}
// one sentence that says what the days left ask for, and says so plainly when the whole of it does not fit
export function planLine(p) {
  const e = p.e, what = e.kind === 'trip' ? 'travel words' : 'words', on = `${e.kind === 'trip' ? 'your trip' : 'your exam'} on ${GB(e.d)}`;
  if (p.days <= 0) return e.kind === 'trip' ? 'Your trip starts today. Have a good journey.' : 'Your exam is today. Good luck.';
  const head = `${plural(p.days, 'day')} to ${on}`;
  if (!p.left) return `${head}: you have met every one of the ${p.total.toLocaleString()} ${what}. About ${plural(Math.max(p.reviews, 1), 'review')} a day keeps them.`;
  if (p.ok) return `${head}: ${plural(p.perDay, 'new word')} and about ${plural(p.reviews, 'review')} a day covers the ${p.left.toLocaleString()} ${what} you have not met.`;
  return `${head}: all ${p.left.toLocaleString()} ${what} left would take ${p.need} new a day, more than stays in memory. ${p.perDay} a day is realistic and covers ${p.covers.toLocaleString()} of them, with about ${plural(p.reviews, 'review')} a day.`;
}
// Today's goal, for Learn and Me. Nothing is shown when no exam or trip is ahead.
export function planCard() {
  const e = target(); if (!e || !D.words.length) return '';
  const p = planFor(e), n = p.days, bar = (a, b, label) => `<div class="pl-row"><span>${label}</span><b class="num">${Math.min(a, b).toLocaleString()} of ${b.toLocaleString()}</b><i class="bar"><i style="width:${b ? Math.min(100, 100 * a / b) : 100}%"></i></i></div>`;
  const behind = e.n0 && p.ok && p.perDay > e.n0 ? `<p class="pl-note">The words left are now spread over fewer days, so each day carries a little more than at the start. That is all it means.</p>` : '';
  const soonNote = e.kind === 'exam' ? 'Exam practice is coming. For now the plan covers words and sentence patterns, not exam technique.' : 'The Travel course is coming. For now the plan covers the course’s food, transport and shopping words. The guide under Tools has what to know before you go.';
  const other = e.kind === 'exam' && hskOf(examOf(e)) !== 5 ? ' Yunhai teaches the HSK 5 words today, so the plan counts those.' : '';
  return `<section class="card plan" aria-label="Today’s goal"><div class="pl-h"><b class="num">${Math.max(0, n)}</b><span>${n === 1 ? 'day' : 'days'} to<br><strong>${esc(title(e))}</strong></span><a class="more" href="#streak" aria-label="Open the calendar">${GB(e.d, { day: 'numeric', month: 'short' })}${icon('right')}</a></div>
    <p class="pl-say">${esc(planLine(p))}</p>
    ${n > 0 ? `<h4>Today</h4>${p.left + p.fresh ? bar(p.fresh, p.perDay, 'New words') : ''}${bar(p.seen, Math.max(1, p.reviews), 'Reviews')}` : ''}${behind}
    <p class="fine">${soonNote}${other}</p></section>`;
}
// the dates ahead, nearest first, as a short list with days left (Me)
export function ahead(max = 3) {
  const now = today(), list = dates().filter(e => (e.to || e.d) >= now).slice(0, max);
  return list.length ? `<ul class="nodes dlist">${list.map(e => { const n = daysTo(e.d, now); return `<li><button data-date="${e.id}"><i class="sq">${icon(e.kind === 'exam' ? 'target' : e.kind === 'trip' ? 'flag' : 'calendar')}</i><span><b>${esc(title(e))}</b><small>${GB(e.d, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}${e.to && e.to > e.d ? ' to ' + GB(e.to) : ''}${e.place && e.kind !== 'trip' ? ' · ' + esc(e.place) : ''}</small></span><em class="n num">${n > 0 ? plural(n, 'day') : n === 0 ? 'Today' : 'Now'}</em></button></li>`; }).join('')}</ul>` : '';
}

/* ---------- add or change a date ---------- */
// HSK sittings in 2027 on which two independent guides agree (docs/course-research.md). Offered as suggestions only: the test centre decides.
const HSK = ['2027-01-09', '2027-03-14', '2027-04-10', '2027-05-16', '2027-06-26', '2027-09-12', '2027-10-16', '2027-11-07', '2027-12-11'];
export function dateSheet(from = {}, after) {
  const old = from.id ? state.dates[from.id] : null, e = { kind: 'exam', d: from.d || numKey(dayNum(today()) + 30), level: 5, ...old };
  let ex = examOf(e);
  const sug = HSK.filter(k => k >= today()).slice(0, 4), exText = id => id === OWN ? 'Another exam' : examName(id);
  const f = (name, label, attrs, val = '') => `<label data-f="${name}"><span>${label}</span><input name="${name}" value="${esc(val)}" ${attrs}></label>`;
  const sh = openSheet(`<h1 class="mid">${old ? 'Change date' : 'Add a date'}</h1><form class="own dform" novalidate>
    ${seg('Kind of date', 'dkind', KINDS.map(([v, t]) => [v, t]), e.kind)}
    ${choiceField('exam', 'Which exam', ex, exText(ex))}
    <div class="pkf" data-f="mode"><span>How you sit it</span>${seg('How you sit it', 'dmode', MODES, e.mode || '')}</div>
    ${f('name', 'Name', 'maxlength="40" autocomplete="off" placeholder="What is it?"', e.name || '')}
    ${f('place', 'Place', 'maxlength="40" autocomplete="off" placeholder="Optional"', e.place || '')}
    <div class="two">${dateField('d', 'Date', e.d)}${dateField('to', 'Until', e.to || '', { empty: 'No date' })}</div>
    ${sug.length ? `<div class="dsug" data-f="sug"><small>HSK dates reported for 2027. Check with your test centre.</small>${sug.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === e.d}">${GB(k, { day: 'numeric', month: 'short' })}</button>`).join('')}</div>` : ''}
    <p class="fine derr" role="alert" hidden></p>
    <button class="btn main wide">${old ? 'Save' : 'Add to calendar'}</button>${old ? '<button type="button" class="btn soft wide ddel">Delete</button>' : ''}</form>`);
  const form = $('.dform', sh), pressed = o => $(`[data-o=${o}] [aria-pressed=true]`, form).dataset.v, kind = () => pressed('dkind');
  const show = () => { const k = kind(), on = { exam: k === 'exam', mode: k === 'exam' && hasMode(ex), name: k !== 'trip' && (k !== 'exam' || ex === OWN), to: k === 'trip' || k === 'holiday', place: true, sug: k === 'exam' && isHsk(ex) };
    for (const l of $$('[data-f]', form)) if (l.dataset.f in on) l.hidden = !on[l.dataset.f];
    $('[data-f=place] span', form).textContent = k === 'trip' ? 'Where to' : k === 'exam' ? 'Test centre' : 'Place';
    $('[data-f=name] span', form).textContent = k === 'exam' ? 'Name of the exam' : 'Name'; $('#pf-d', form).textContent = k === 'trip' || k === 'holiday' ? 'From' : 'Date'; };
  $('[data-o=dkind]', form).addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (!b) return; ev.preventDefault(); $$('[data-o=dkind] button', form).forEach((x, i) => { x.setAttribute('aria-pressed', x === b); if (x === b) x.parentNode.style.setProperty('--i', i); }); show(); });
  $$('.seg button', form).forEach(b => b.type = 'button'); show();
  const mark = () => $$('.dsug button', form).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === form.elements.d.value));
  const setDate = (n, v) => { setField(form, n, v, dateText(v) || 'No date'); if (n === 'd') { mark(); if (form.elements.to.value && form.elements.to.value < v) setField(form, 'to', '', 'No date'); } };
  if ($('.dsug', form)) $('.dsug', form).onclick = ev => { const b = ev.target.closest('[data-k]'); if (b) setDate('d', b.dataset.k); };
  // the exam and the dates are chosen in our own pickers, which open over this sheet
  form.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-pick]'); if (!b) return; const n = b.dataset.pick;
    if (n === 'exam') { const v = await pickChoice({ title: 'Which exam', groups: EXAMS, value: ex, last: { v: OWN, t: 'Another exam', sub: 'Give it its own name' } }); if (v) { ex = v; setField(form, 'exam', v, exText(v)); show(); } return; }
    const d = form.elements.d.value, v = await pickDate({ title: $('#pf-' + n, form).textContent, value: form.elements[n].value || d, min: n === 'to' && d ? d : '2020-01-01', clear: n === 'to',
      marks: k => [...datesOn(k).filter(x => x.id !== old?.id).map(title), holiday(k)?.[0]].filter(Boolean).join(', ') });
    if (v != null) setDate(n, v);
  });
  form.onsubmit = ev => {
    ev.preventDefault(); const v = n => form.elements[n].value.trim(), k = kind(), d = v('d'), to = k === 'trip' || k === 'holiday' ? v('to') : '', err = $('.derr', form);
    const bad = !KEY.test(d) ? 'Choose a date.' : to && !KEY.test(to) ? 'Choose the last day, or leave it empty.' : to && to < d ? 'The last day is before the first.' : (k === 'exam' ? ex === OWN : k !== 'trip') && !v('name') ? 'Give it a name.' : k === 'trip' && !v('place') ? 'Say where you are going.' : '';
    err.hidden = !bad; err.textContent = bad; if (bad) return;
    const rec = { ...(old || {}), kind: k, d, to: to && to > d ? to : '', name: k === 'trip' || (k === 'exam' && ex !== OWN) ? '' : v('name'), place: v('place'), level: k === 'exam' ? hskOf(ex) : undefined, exam: k === 'exam' ? ex : undefined, mode: k === 'exam' && hasMode(ex) ? pressed('dmode') : undefined };
    // what the plan asked for on the day the date was set, so a later, heavier day can be explained
    if (k === 'exam' || k === 'trip') { const p = planFor({ ...rec }); rec.n0 = old?.d === d && old?.n0 ? old.n0 : p.ok ? p.perDay : 0; }
    put(rec); closeSheet(); after?.(d);
  };
  if (old) $('.ddel', form).onclick = () => { closeSheet(); drop(old.id, after); };
  return sh;
}
