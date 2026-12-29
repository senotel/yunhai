// The streak page, the XP page, and the month calendar they share with Me. Every figure is read from what was really done:
// state.days (steps per day), state.done (each finished stop and when), nothing else.
import { state, firstDay } from './store.js';
import { holiday, datesOn, dateSheet, title, daysTo } from './calendar.js';
import { streaks, dayKey, dayNum, numKey } from './streak.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { todays } from './plan-page.js';
import { $, $$, D, main, esc, nodeOf, nodeTitle, nodeIds, done } from './core.js';
import { course, nextStop } from './camp.js';
import { reviewWays, dueNow } from './week.js';
import { hasPlace } from './learn-memory.js';

const GB = (k, o) => new Date(k + 'T12:00').toLocaleDateString('en-US', o), plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
const FULL = 20;   // exercises in a day that colour it fully in the calendar
const xpOf = d => 10 + (d.g ? 5 : 0);
// finished stops by the day they were last finished
// rv: also the days when every due card was cleared, which is worth a stop (state.done['rv.' + day])
export function stopsByDay(rv = false) {
  const out = {};
  if (rv) for (const [id, d] of Object.entries(state.done)) if (id.startsWith('rv.') && d?.t) (out[dayKey(d.t)] ||= []).push({ id, t: d.t, xp: 10, rv: true });
  for (const [id, d] of Object.entries(state.done)) { const [u] = id.split('.'); if (D.unit[u] && nodeOf(id) && d?.t) { (out[dayKey(d.t)] ||= []).push({ id, t: d.t, xp: 10 }); if (rv && d.g) (out[dayKey(d.gt || d.t)] ||= []).push({ id, t: d.gt || d.t, xp: 5, again: true }); } }
  for (const k in out) out[k].sort((a, b) => a.t - b.t);
  return out;
}
const stopName = id => { if (id.startsWith('rv.')) return ['Due cards cleared', { en: 'Reviews' }]; const u = D.unit[id.split('.')[0]], n = nodeOf(id); return [nodeTitle(u, n) || n.t, u]; };
const monday = n => n - ((new Date(n * 864e5).getUTCDay() + 6) % 7); // day number of the Monday of that week

/* ---------- month calendar: how much was done each day ---------- */
const level = n => !n ? 0 : n >= FULL ? 4 : n >= FULL * .6 ? 3 : n >= FULL * .25 ? 2 : 1;
export function calendar(host) {
  const S = streaks(state.days), by = stopsByDay(), now = dayKey(), first = firstDay() || now, last = `${+now.slice(0, 4) + 3}-12`; // from the first day ever to three years ahead
  let ym = now.slice(0, 7), sel = now;
  const shift = (m, d) => { const [y, mo] = m.split('-').map(Number), t = new Date(Date.UTC(y, mo - 1 + d, 1)); return t.toISOString().slice(0, 7); };
  const detail = () => {
    const st = by[sel] || [], n = Math.max(state.days[sel] || 0, st.length), rest = S.rest[sel];
    const ev = datesOn(sel), h = holiday(sel), away = daysTo(sel, now);
    const what = n ? '' : rest ? 'Rest day. The streak carried on.' : sel > now ? (ev.length || h ? '' : `In ${plural(away, 'day')}`) : '';
    const box = $('.cal-d', host); box.style.minHeight = box.offsetHeight + 'px';   // a day with less to tell does not make the page shorter
    box.innerHTML = `<div class="cal-dh"><b>${sel === now ? 'Today' : GB(sel, { weekday: 'long', day: 'numeric', month: 'long', ...(sel.slice(0, 4) === now.slice(0, 4) ? {} : { year: 'numeric' }) })}</b><span class="num">${n ? plural(n, 'exercise') : ''}</span></div>
      ${sel === first ? `<p class="cal-1">Day 1. You started here.</p>` : ''}${what ? `<p>${what}</p>` : ''}
      ${ev.map(e => `<button class="cal-e" data-date="${e.id}"><i class="sq">${icon(e.kind === 'exam' ? 'target' : e.kind === 'trip' ? 'flag' : 'calendar')}</i><span><b>${esc(title(e))}</b><small>${[e.to && e.to > e.d ? `${GB(e.d, { day: 'numeric', month: 'short' })} to ${GB(e.to, { day: 'numeric', month: 'short' })}` : '', e.kind !== 'trip' ? e.place : '', e.d > now ? `in ${plural(daysTo(e.d, now), 'day')}` : ''].filter(Boolean).map(esc).join(' · ') || 'Your date'}</small></span>${icon('pencil')}</button>`).join('')}
      ${h ? `<p class="cal-hol"><span lang="zh-CN">${h[1]}</span>${h[0]}. A public holiday in mainland China.</p>` : ''}
      ${sel >= now ? `<button class="btn soft small wide cal-add">${icon('plus')}Add a date</button>` : ''}
      ${st.length ? `<ul>${st.slice(0, 6).map(s => { const [t, u] = stopName(s.id); return `<li><span>${esc(t)}</span><small>${esc(u.en)}</small></li>`; }).join('')}${st.length > 6 ? `<li><small>and ${st.length - 6} more</small></li>` : ''}</ul>` : ''}`;
  };
  const grid = () => {
    const [y, m] = ym.split('-').map(Number), lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, len = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const active = [...Array(len)].filter((_, i) => state.days[`${ym}-${String(i + 1).padStart(2, '0')}`] > 0).length;
    $('.cal-m', host).textContent = GB(ym + '-01', { month: 'long', year: 'numeric' });
    $('.cal-n', host).textContent = active ? plural(active, 'day') : '';
    $('.cal-prev', host).disabled = ym <= first.slice(0, 7); $('.cal-next', host).disabled = ym >= last; $('.cal-now', host).hidden = ym === now.slice(0, 7);
    return '<i></i>'.repeat(lead) + [...Array(len)].map((_, i) => {
      const k = `${ym}-${String(i + 1).padStart(2, '0')}`, n = state.days[k] || 0;
      const ev = datesOn(k), h = holiday(k);
      return `<button class="cd l${level(n)}${k === now ? ' now' : ''}${S.rest[k] ? ' rd' : ''}${k > now ? ' later' : ''}${k < first ? ' pre' : ''}${k === first ? ' d1' : ''}${ev.length ? ' ev' : ''}${h ? ' hol' : ''}" data-d="${k}" aria-pressed="${k === sel}" aria-label="${GB(k, { day: 'numeric', month: 'long' })}, ${[k === first ? 'day 1' : '', ...ev.map(title), h ? h[0] : '', n ? plural(n, 'exercise') : S.rest[k] ? 'rest day' : k > now ? '' : 'nothing'].filter(Boolean).map(esc).join(', ')}"><span class="num">${i + 1}</span>${k === first ? '<em>Day 1</em>' : ''}</button>`;
    }).join('');
  };
  host.innerHTML = `<div class="cal-h"><div><b class="cal-m"></b><span class="cal-n num"></span></div><button class="btn soft small cal-now" hidden>Today</button><button class="ib cal-prev" aria-label="Previous month">${icon('left')}</button><button class="ib cal-next" aria-label="Next month">${icon('right')}</button></div>
    <div class="cal-w" aria-hidden="true">${[...'MTWTFSS'].map(d => `<span>${d}</span>`).join('')}</div><div class="cal-g"></div>
    <div class="cal-k" aria-hidden="true"><b><i class="kd"></i>Your dates</b><b><i class="kh"></i>Holiday in China</b></div><div class="cal-d" aria-live="polite"></div>`;
  const g = $('.cal-g', host);
  const turn = d => {
    const to = shift(ym, d); if ((d < 0 && $('.cal-prev', host).disabled) || (d > 0 && $('.cal-next', host).disabled)) return;
    ym = to; g.innerHTML = grid(); g.classList.remove('f', 'b'); void g.offsetWidth; g.classList.add(d > 0 ? 'f' : 'b');
  };
  g.innerHTML = grid(); detail();
  $('.cal-prev', host).onclick = () => turn(-1); $('.cal-next', host).onclick = () => turn(1);
  const show = k => { sel = k; ym = k.slice(0, 7); g.innerHTML = grid(); detail(); host.dispatchEvent(new CustomEvent('dates', { bubbles: true })); };
  $('.cal-now', host).onclick = () => show(now);
  // a date is added on the chosen day, or changed where it stands; the month is drawn again around it
  $('.cal-d', host).onclick = e => { const b = e.target.closest('[data-date]'); if (b) dateSheet({ id: b.dataset.date }, d => show(d || sel)); else if (e.target.closest('.cal-add')) dateSheet({ d: sel }, d => show(d || sel)); };
  host.openDate = id => dateSheet({ id }, d => show(d || sel));
  g.onclick = e => { const b = e.target.closest('.cd'); if (!b) return; sel = b.dataset.d; $$('.cd', g).forEach(x => x.setAttribute('aria-pressed', x === b)); detail(); };
  // a sideways swipe turns the month; the arrow keys walk the days
  let sx = null; g.onpointerdown = e => { sx = e.isPrimary ? [e.clientX, e.clientY] : null; };
  g.onpointerup = e => { if (!sx) return; const dx = e.clientX - sx[0], dy = e.clientY - sx[1]; sx = null; if (Math.abs(dx) > 56 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1); };
  g.onkeydown = e => {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], b = e.target.closest('.cd'); if (!d || !b) return; e.preventDefault();
    const k = numKey(dayNum(b.dataset.d) + d); if (k.slice(0, 7) > last || k < first.slice(0, 8) + '01') return;
    if (k.slice(0, 7) !== ym) turn(k < ym ? -1 : 1);
    const nb = $(`.cd[data-d="${k}"]`, g); if (nb) { nb.focus(); nb.click(); }
  };
}

// the same words as the button of Learn (js/path.js)
const lessonWord = () => { const id = nextStop(); return id && (hasPlace(id) || nodeIds(D.unit[id.split('.')[0]]).some(done)) ? 'Continue lesson' : 'Start lesson'; };

/* ---------- streak ---------- */
export function streakPage() {
  const S = streaks(state.days), now = dayKey(), t = dayNum(now), mon = monday(t);
  const week = [...Array(7)].map((_, i) => { const k = numKey(mon + i), n = state.days[k] || 0; return `<li class="${n ? 'on' : S.rest[k] ? 'rd' : ''}${k === now ? ' now' : ''}${k > now ? ' later' : ''}"><span>${'MTWTFSS'[i]}</span><i>${n ? icon('check') : ''}</i></li>`; }).join('');
  // the figure while a run is alive; without one, only what starts it: no zero, and nothing about a run that ended
  main.innerHTML = `<div class="page subp streak">${top('Streak', { back: '#learn', cls: 'bare' })}
    <div class="cols"><div class="col">
    ${S.n ? `<section class="sk-hero${S.today ? ' glow' : ''}" aria-label="${plural(S.n, 'day')} streak"><b class="num">${S.n.toLocaleString()}</b><span>${icon('flame')}day streak</span></section>` : `<section class="sk-zero">${icon('flame')}<h2>One lesson or one review is day 1</h2></section>`}
    ${S.active ? `<ol class="sk-week" aria-label="This week">${week}</ol>` : ''}
    <div class="sk-now"></div><ul class="nodes todo" aria-label="Today"></ul></div><div class="col">
    <section class="card cal" aria-label="Calendar"></section></div></div></div>`;
  // today: the first thing still open is the button, the others wait below it
  const list = () => {
    const ul = $('.todo'), box = $('.sk-now'); if (!ul) return; const all = todays(list), i = all.findIndex(a => a.at < a.n), a = all[i], n = a?.id === 'cards' ? dueNow() : 0;
    box.innerHTML = !a ? '' : n ? `<button class="btn main wide">Review ${plural(n, 'word')}</button>` : `<a class="btn main wide" href="${a.href}">${esc(a.id === 'stop' ? lessonWord() : a.t)}</a>`; if (n) box.firstChild.onclick = reviewWays;
    const rest = S.active ? all.filter((_, k) => k !== i) : []; ul.hidden = !rest.length;
    ul.innerHTML = rest.map(a => { const ok = a.at >= a.n; return `<li class="${ok ? 'ok' : ''}"><a href="${a.href}"><i class="tdot">${ok ? icon('check') : ''}</i><span><b>${esc(a.t)}</b></span>${!ok && a.at ? `<em class="n num">${a.at} of ${a.n}</em>` : ''}${ok ? '' : icon('right')}</a></li>`; }).join('');
  }; list();
  calendar($('.cal'));
}

/* ---------- XP ---------- */
export function xpPage() {
  const by = stopsByDay(true), now = dayKey(), t = dayNum(now), all = Object.values(by).flat(), total = all.reduce((a, s) => a + s.xp, 0), of = k => (by[k] || []).reduce((a, s) => a + s.xp, 0);
  const firstDay = Object.keys(by).sort()[0] || now, w0 = monday(t), wFirst = monday(dayNum(firstDay)), best = Object.keys(by).reduce((a, k) => Math.max(a, of(k)), 0);
  // the course they are on is the scale: every stop on the road is worth the same, so a unit is a fixed stretch of XP (side stops for characters add a little more)
  const road = course().outline, per = road.map(o => o.units.reduce((a, u) => a + nodeIds(u).length * 10, 0)), whole = per.reduce((a, b) => a + b, 0);
  const got = road.map(o => o.units.reduce((a, u) => a + nodeIds(u).filter(done).length * 10, 0)), ui = got.findIndex((x, i) => x < per[i]), at = ui < 0 ? road.length - 1 : ui, cur = road[at];
  const ways = `<h3>How XP is earned</h3>
    <ul class="nodes facts"><li><div><i class="sq">${icon('flag')}</i><span><b>Finish a stop</b></span><em class="n">10 XP</em></div></li>
      <li><div><i class="sq">${icon('redo')}</i><span><b>Pass it again another day</b></span><em class="n">5 XP</em></div></li>
      <li><div><i class="sq">${icon('cards')}</i><span><b>Clear your due cards</b></span><em class="n">10 XP</em></div></li></ul>`;
  // nothing earned yet: what will be here, and the one way to begin
  if (!total) { const id = nextStop(); main.innerHTML = `<div class="page subp xp">${top('XP', { back: '#learn', cls: 'bare' })}<section class="sk-zero">${icon('bolt')}<h2>Every finished stop counts here</h2></section><a class="btn main wide xpgo" href="#${id || 'learn'}">${lessonWord()}</a>${ways}</div>`; return; }
  let wk = w0, sel = null;
  const recent = [...all].sort((a, b) => b.t - a.t).slice(0, 12);
  main.innerHTML = `<div class="page subp xp">${top('XP', { back: '#learn', cls: 'bare' })}
    <div class="cols"><div class="col">
    <section class="xp-hero" aria-label="${total} XP"><span>${icon('bolt')}XP</span><b class="num">${total.toLocaleString()}</b></section>
    <div class="trio"><div><b class="num">${of(now).toLocaleString()}</b><span>Today</span></div><div><b class="num">${[...Array(7)].reduce((a, _, i) => a + of(numKey(w0 + i)), 0).toLocaleString()}</b><span>This week</span></div><div><b class="num">${best.toLocaleString()}</b><span>Best day</span></div></div>
    <section class="card xp-week"><div class="cal-h"><div><b class="xw-t"></b><span class="xw-n num"></span></div><button class="ib xw-prev" aria-label="Previous week">${icon('left')}</button><button class="ib xw-next" aria-label="Next week">${icon('right')}</button></div><div class="xw-bars"></div><div class="xw-none" hidden><p></p><a class="btn main small" href="#learn">Go to lessons</a></div></section>
    </div><div class="col"><h3>The course in XP</h3>
    <section class="card xp-course"><div class="xc-h"><b>Unit ${cur.n} · ${esc(cur.en)}</b><span class="num">${got[at].toLocaleString()} of ${per[at].toLocaleString()}</span></div>
      <div class="xc-bar" role="img" aria-label="${got.reduce((a, b) => a + b, 0)} of ${whole} XP along the road" style="--n:${road.length}">${road.map((o, i) => `<i style="--p:${Math.min(1, got[i] / per[i])}"></i>`).join('')}</div>
      </section>
    ${ways}
    <h3>Recent</h3><ul class="nodes xp-log">${recent.map(s => { const [n, u] = stopName(s.id), k = dayKey(s.t); return `<li><div><span><b>${esc(n)}${s.again ? ', again' : ''}</b><small>${esc(u.en)} · ${k === now ? 'Today' : GB(k, { day: 'numeric', month: 'short' })}</small></span><em class="n">+${s.xp}</em></div></li>`; }).join('')}</ul></div></div></div>`;
  const bars = $('.xw-bars');
  const paint = dir => {
    const ks = [...Array(7)].map((_, i) => numKey(wk + i)), vs = ks.map(of), max = Math.max(50, ...vs), sum = vs.reduce((a, b) => a + b, 0);
    $('.xw-t').textContent = sel ? (sel === now ? 'Today' : GB(sel, { weekday: 'long', day: 'numeric', month: 'long' })) : wk === w0 ? 'This week' : `${GB(ks[0], { day: 'numeric', month: 'short' })} to ${GB(ks[6], { day: 'numeric', month: 'short' })}`;
    $('.xw-n').textContent = `${(sel ? of(sel) : sum).toLocaleString()} XP`;
    $('.xw-prev').disabled = wk <= wFirst; $('.xw-next').disabled = wk >= w0;
    bars.innerHTML = ks.map((k, i) => `<button class="${vs[i] ? '' : 'nil'}${k === now ? ' now' : ''}${k > now ? ' later' : ''}" data-d="${k}" aria-pressed="${k === sel}" aria-label="${GB(k, { weekday: 'long', day: 'numeric', month: 'long' })}, ${vs[i]} XP" style="--h:${vs[i] / max};--k:${i}"><b class="num">${vs[i] || ''}</b><i></i><span>${'MTWTFSS'[i]}</span></button>`).join('');
    // a week with nothing in it is a line of text, not an empty chart
    const none = !sum, box = $('.xw-none'); bars.hidden = none; box.hidden = !none; $('.xp-week').classList.toggle('bare', none);
    if (none) { $('p', box).textContent = wk === w0 ? 'Nothing yet' : 'Nothing that week.'; $('a', box).hidden = wk !== w0; }
    if (dir) { bars.classList.remove('f', 'b'); void bars.offsetWidth; bars.classList.add(dir); }
  };
  paint();
  $('.xw-prev').onclick = () => { wk -= 7; sel = null; paint('b'); }; $('.xw-next').onclick = () => { wk += 7; sel = null; paint('f'); };
  bars.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset.d, kb = b === document.activeElement; sel = sel === d ? null : d; paint(); if (kb) $(`[data-d="${d}"]`, bars)?.focus(); };
}
