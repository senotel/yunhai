// The learner's own dates (an exam, a trip, a holiday, anything), the public holidays of mainland China, and the sheet
// that adds one (its study plan: js/plan-page.js). Dates are calendar days ('YYYY-MM-DD'), compared as strings and counted as whole days,
// so nothing here depends on the time zone or on how a browser parses a date without a time.
import { state, save, today } from './store.js';
import { dayNum, numKey } from './streak.js';
import { icon } from './icons.js';
import { snack, tuck } from './ui.js';
import { $, $$, D, esc, seg, openSheet, closeSheet } from './core.js';
import { pickDate, pickChoice, dateField, choiceField, setField, dateText } from './pickers.js';
import { offerPlan } from './plan-page.js';
import { course } from './camp.js';
import { EXAMS, OWN, MODES, examOf, examName, hskOf, hasMode, isHsk } from './exams.js';

const KEY = /^\d{4}-\d\d-\d\d$/;
export const KINDS = [['exam', 'Exam'], ['trip', 'Trip'], ['holiday', 'Holiday'], ['own', 'Other']];
const GB = (k, o = { day: 'numeric', month: 'long' }) => new Date(k + 'T12:00').toLocaleDateString('en-US', o);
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
  if (!hol[y]) { hol[y] = { [`${y}-01-01`]: ['New Year’s Day', '元旦'], [`${y}-05-01`]: ['Labor Day', '劳动节'], [`${y}-10-01`]: ['National Day', '国庆节'] }; (LUNAR[y] || []).forEach((d, i) => { const at = `${y}-${d}`; hol[y][at] = hol[y][at] ? [hol[y][at][0] + ' and ' + NAMES[i][0], hol[y][at][1] + '、' + NAMES[i][1]] : NAMES[i]; }); }
  return hol[y][k] || null;
}

/* ---------- the learner's dates ---------- */
export const dates = () => Object.values(state.dates).filter(e => e && !e.gone && KEY.test(e.d)).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t);
// every date that touches this day (a trip covers each of its days)
export const datesOn = k => dates().filter(e => e.d <= k && k <= (e.to && e.to > e.d ? e.to : e.d));
export const daysTo = (k, now = today()) => dayNum(k) - dayNum(now);
export const title = e => e.name || (e.kind === 'exam' ? examName(examOf(e)) || 'Exam' : e.kind === 'trip' ? (e.place ? `Trip to ${e.place}` : 'Trip') : e.kind === 'holiday' ? 'Holiday' : 'Date');
export function put(e) { const id = e.id || 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); state.dates[id] = { ...e, id, t: Date.now() }; save(); return state.dates[id]; }
function drop(id, after) {
  const e = state.dates[id]; if (!e) return;
  state.dates[id] = { ...e, gone: 1, t: Date.now() }; save(); after?.();
  snack(`“${title(e)}” deleted`, () => { state.dates[id] = { ...e, t: Date.now() }; save(); after?.(); });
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
  const old = from.id ? state.dates[from.id] : null, e = { kind: 'exam', d: from.d > today() ? from.d : '', level: course().level, ...old };   // today is never taken for granted: a date is chosen
  let ex = examOf(e);
  const sug = HSK.filter(k => k >= today()).slice(0, 4), exText = id => id === OWN ? 'Another exam' : examName(id);
  const f = (name, label, attrs, val = '') => `<label data-f="${name}"><span>${label}</span><input name="${name}" value="${esc(val)}" ${attrs}></label>`;
  const sh = openSheet(`<h1 class="mid">${old ? 'Change date' : 'Add a date'}</h1><form class="own dform" novalidate>
    ${seg('Kind of date', 'dkind', KINDS.map(([v, t]) => [v, t]), e.kind)}
    ${choiceField('exam', 'Which exam', ex, exText(ex))}
    ${f('name', 'Name', 'maxlength="40" autocomplete="off" placeholder="What is it?"', e.name || '')}
    <div class="two">${dateField('d', 'Date', e.d)}${dateField('to', 'Until', e.to || '', { empty: 'No date' })}</div>
    ${sug.length ? `<div class="dsug" data-f="sug"><small>Reported dates. Check with your test center.</small>${sug.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === e.d}">${GB(k, { day: 'numeric', month: 'short' })}</button>`).join('')}<button type="button" class="dany" data-pick="d"></button></div>` : ''}
    <div class="dwhere">${f('place', 'Place', 'maxlength="40" autocomplete="off"', e.place || '')}</div>
    ${tuck('Details', `<div class="dopt"><div class="pkf" data-f="mode"><span>How you sit it</span>${seg('How you sit it', 'dmode', MODES, e.mode || '')}</div></div>`, `dextra${e.mode || (e.place && e.kind !== 'trip') ? ' tkopen' : ''}`)}
    <button class="btn main wide">${old ? 'Save' : 'Add to calendar'}</button>${old && old.kind !== 'own' && daysTo(old.d) > 0 ? `<button type="button" class="btn wide dplan">${icon('calendar')}${old.plan?.on ? 'Open the study plan' : 'Make a study plan'}</button>` : ''}${old ? `<button type="button" class="btn del wide ddel">${icon('trash')}Delete</button>` : ''}</form>`);
  const form = $('.dform', sh), pressed = o => $(`[data-o=${o}] [aria-pressed=true]`, form).dataset.v, kind = () => pressed('dkind');
  // what is needed stands in the sheet; what may be added waits under Details. A trip asks where to, so there the place is out here
  const chips = () => kind() === 'exam' && isHsk(ex) && !!sug.length;
  const show = () => { const k = kind(), trip = k === 'trip', on = { d: !chips(), exam: k === 'exam', mode: k === 'exam' && hasMode(ex), name: k !== 'trip' && (k !== 'exam' || ex === OWN), to: k === 'trip' || k === 'holiday', place: true, sug: chips() };
    for (const l of $$('[data-f]', form)) if (l.dataset.f in on) l.hidden = !on[l.dataset.f];
    $(trip ? '.dwhere' : '.dopt', form).append($('[data-f=place]', form)); $('.dextra', form).hidden = trip; $('.two', form).hidden = !on.d; form.elements.place.placeholder = trip ? 'City or country' : '';
    $('[data-f=place] span', form).textContent = trip ? 'Where to' : k === 'exam' ? 'Test center' : 'Place';
    $('[data-f=name] span', form).textContent = k === 'exam' ? 'Name of the exam' : 'Name'; $('#pf-d', form).textContent = k === 'trip' || k === 'holiday' ? 'From' : 'Date'; can(); };
  // the button wakes up when there is a day, and a name where only a name can say what it is
  const can = () => { const d = form.elements.d.value; $('.btn.main', form).disabled = !KEY.test(d) || !$('[data-f=name]', form).hidden && !form.elements.name.value.trim(); };
  $('.dextra .tuckb', form).type = 'button'; $('.dextra .tuckb', form).setAttribute('aria-expanded', $('.dextra', form).classList.contains('tkopen')); form.oninput = () => can();
  $('[data-o=dkind]', form).addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (!b) return; ev.preventDefault(); $$('[data-o=dkind] button', form).forEach((x, i) => { x.setAttribute('aria-pressed', x === b); if (x === b) x.parentNode.style.setProperty('--i', i); }); show(); });
  $$('.seg button', form).forEach(b => b.type = 'button');
  // a day of one's own shows on the last chip
  const mark = () => { const d = form.elements.d.value, own = d && !sug.includes(d), o = $('.dany', form); $$('.dsug [data-k]', form).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === d)); if (o) { o.textContent = own ? dateText(d) : 'Other date'; o.setAttribute('aria-pressed', !!own); } can(); };
  show(); mark();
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
    ev.preventDefault(); const v = n => form.elements[n].value.trim(), k = kind(), d = v('d'), to = k === 'trip' || k === 'holiday' ? v('to') : '';
    if ($('.btn.main', form).disabled) return;
    const rec = { ...(old || {}), kind: k, d, to: to && to > d ? to : '', name: k === 'trip' || (k === 'exam' && ex !== OWN) ? '' : v('name'), place: v('place'), level: k === 'exam' ? hskOf(ex) : undefined, exam: k === 'exam' ? ex : undefined, mode: k === 'exam' && hasMode(ex) ? pressed('dmode') : undefined };
    const was = old?.plan?.on && old.d === d && old.exam === rec.exam && old.place === rec.place; if (rec.plan?.on && !was) rec.plan = { ...rec.plan, day: null };   // the rest of the plan is worked out again
    const e = put(rec); closeSheet(); after?.(d);
    // a study plan is offered for every kind of date but "Other", once; after that it waits in this sheet
    if (k !== 'own' && daysTo(d) > 0 && !e.plan) offerPlan(e, () => after?.(d));
  };
  if ($('.dplan', form)) $('.dplan', form).onclick = () => { closeSheet(); old.plan?.on ? location.hash = 'plan.' + old.id : offerPlan(state.dates[old.id], () => after?.(old.d)); };
  if (old) $('.ddel', form).onclick = () => { closeSheet(); drop(old.id, after); };
  return sh;
}
