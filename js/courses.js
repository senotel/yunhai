// The six courses on the page. #courses: all of them; #courses.<id>: one course, its one button and its stages; #courses.<id>.<n>: one stage.
// What a course is lives in js/paths.js. Units that are made (Summit, HSK 5) lead to Learn; the others say so.
import { top } from './ui.js';
import { go } from './back.js';
import { state } from './store.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { COURSES, courseOf, current, chosen, choose, made, shapeOf, picture } from './paths.js';
import { $, D, main, esc, thumb, nodeIds, done, streak, nextOn, openSheet } from './core.js';
import { toUnit } from './path.js';
import { navCard } from './navigator.js';
import * as CAMP from './camp.js';
import { openRow } from './display.js';
import { FIRST } from './first-lesson.js';
import { aheadHTML, officialLink, wireAhead, goalLine, goalSheet } from './ahead.js';

const pic = c => `<img src="${picture(c)}" alt="" draggable="false" decoding="async">`;
const bar = (back, right = '') => `<header class="cobar"><a class="ib" data-back href="${back}" aria-label="Back">${icon('left')}</a>${right}</header>`;
const active = c => chosen() ? current() === c : c.id === 'summit' && Object.keys(state.done).length > 0;
const HERE = '<i class="cohr">You are here</i>';
const n1 = x => x.toLocaleString('en');

export function coursesPage(rest = '') {
  const [id, n] = rest.split('.'), c = courseOf(id); if (!c) return all();
  const s = n && c.stages[+n - 1]; return s ? s.camp ? campPage(c, s) : s.live ? units(c, s) : stagePage(c, s) : one(c);
}

/* ---------- all six ---------- */
function all() {
  main.innerHTML = `<div class="page copg">${top('Choose your course', { back: '#learn' })}${navCard()}
    <div class="colist">${[...COURSES].sort((a, b) => active(b) - active(a)).map(c => `<a class="cocard" href="#courses.${c.id}">${pic(c)}${active(c) ? `<i class="coyou">${icon('check')}Your course</i>` : c.id === 'summit' && !COURSES.some(active) ? `<i class="coyou">${icon('star')}Recommended</i>` : ''}<span><b>${esc(c.name)}</b><i>${esc(c.for)}</i><em class="num">${c.words} words<u></u>${esc(c.time)}</em></span></a>`).join('')}</div></div>`;
}

/* ---------- one course ---------- */
// the photograph, what it asks of you in one line, one button, then the levels. Where they lead and a goal of one's own wait in a sheet
const facts = c => `${c.words} words · ${esc(c.time)}`, levelText = s => `${s.extra ? 'up to ' : ''}${n1(s.words)} words`;
function one(c) {
  const on = active(c), live = made(c), at = on && live ? CAMP.inCamp() ? 0 : c.stages.findIndex(s => s.live && !s.camp) : -1;   // at: the level they are in
  main.innerHTML = `<div class="page copg coone"><section class="cohero">${pic(c)}<div><h1>${esc(c.name)}</h1><p>${esc(c.for)}</p></div></section>${bar('#courses', '<a class="btn small" href="#courses">All courses</a>')}
    <p class="cofacts num">${facts(c)}</p>
    <div class="cogo">${on ? '<a class="btn main wide" href="#learn">Continue</a>' : `<button class="btn main wide">Choose ${esc(c.name)}</button><a class="cofirst" href="#${c.id === 'summit' ? 'b1.z0' : 'first.' + c.id}">${icon('play')}Try the first lesson</a>`}</div>
    <ol class="costages">${c.stages.map((s, i) => { const got = s.live && !s.camp && D.units.filter(u => nodeIds(u).every(done)).length; return `<li${live && !s.live ? ' class="cosn"' : ''}><a href="#courses.${c.id}.${i + 1}"><span><b>${esc(s.name)}</b><small>${s.camp ? s.level + ' · ' : ''}${esc(s.can)}</small>${i === at ? HERE : ''}</span><em class="num">${live && !s.live ? 'Being made' : got ? `${got} of ${D.units.length}` : levelText(s)}</em>${icon('right')}</a></li>`; }).join('')}</ol>${live ? '' : '<p class="cosoon">The lessons after the first are being made</p>'}
    ${c.id === 'summit' ? `<ul class="nodes cowhere"><li><button><span><b>Where it leads</b></span>${icon('right')}</button></li></ul>` : ''}</div>`;
  const go = $('.cogo button'); if (go) go.onclick = () => begin(c);
  if ($('.cowhere')) $('.cowhere button').onclick = () => {
    const d = openSheet(`<h1 class="mid">Where it leads</h1><div class="coahead">${aheadHTML(4)}<ul class="nodes"><li><button class="cogoal"><i class="sq">${icon('target')}</i><span><b>${goalLine() ? 'Your goal' : 'Set a goal'}</b>${goalLine() ? `<small>${esc(goalLine())}</small>` : ''}</span>${icon('right')}</button></li></ul>${officialLink()}</div>`);
    wireAhead($('.coahead', d)); $('.cogoal', d).onclick = () => goalSheet();
  };
}

/* ---------- the choice ---------- */
function begin(c) { choose(c.id); if (c.id === 'summit' && !Object.keys(state.done).some(k => /^t\d/.test(k))) CAMP.toStage(1); sfx('unit'); go('learn', { fresh: true }); }

/* ---------- Base Camp: what it holds, and the way in ---------- */
// the chapters still to come: one row for each unit, its chapters inside
const coming = () => CAMP.left().map(u => [u, u.ch.filter(x => !x.stops)]).filter(x => x[1].length).map(([u, cs]) => openRow(`<span><b>${esc(u.en)}</b></span>`, `<ol class="colater">${cs.map(x => `<li><i class="num">${x.n + 1}</i>${esc(x.en)}</li>`).join('')}</ol>`, { val: cs.length })).join('');
function campPage(c, s) {
  const on = CAMP.inCamp() && active(c);
  main.innerHTML = `<div class="page copg cost">${top(s.name, { back: '#courses.' + c.id })}<p class="cocan">${s.level} · ${esc(s.can)}</p><div class="cogo"><button class="btn main wide">${on ? 'Continue' : 'Start Base Camp'}</button></div><div class="campl"></div></div>`;
  $('.cogo button').onclick = () => { if (!active(c)) choose(c.id); CAMP.toStage(1); go('learn', { fresh: true }); };
  CAMP.load().then(() => { const box = $('.campl'), here = on && nextOn(D.camp.units)?.split('.')[0]; if (!box) return; box.innerHTML = `<ul class="nodes counits">${D.camp.units.map(u => `<li><button data-c>${CAMP.face(u)}<span><b>${esc(u.en)}</b><small class="num">Chapter ${u.i + 1} · ${u.n} words</small>${u.id === here ? HERE : ''}</span>${nodeIds(u).every(done) ? `<em class="gilt">${icon('medal')}</em>` : icon('right')}</button></li>`).join('')}</ul><h3>Being made</h3><ul class="nodes">${coming()}</ul>`; box.addEventListener('click', e => { if (e.target.closest('[data-c]')) $('.cogo button').click(); }); }).catch(() => {});
}

/* ---------- a stage that is made: its units ---------- */
function units(c, s) {
  const full = u => nodeIds(u).every(done), on = active(c) && !CAMP.inCamp(), nx = on && nextOn(D.units), here = nx ? D.unit[nx.split('.')[0]].th : 0;
  main.innerHTML = `<div class="page copg cost">${top(s.name, { back: '#courses.' + c.id })}<p class="cocan">${esc(s.can)}</p><div class="cogo"><button class="btn main wide">${on ? 'Continue' : `Start ${esc(s.name)}`}</button></div>
    <ul class="nodes counits">${D.outline.map(t => { const n = t.units.filter(full).length, all = n === t.units.length; return `<li><button data-t="${t.n}">${thumb(t.pic)}<span><b>${esc(t.en)}</b><small class="num">Unit ${t.n}${n && !all ? ` · ${n} of ${t.units.length}` : ''}</small>${t.n === here ? HERE : ''}</span>${all ? `<em class="gilt">${icon('medal')}</em>` : icon('right')}</button></li>`; }).join('')}</ul></div>`;
  $('.cogo button').onclick = () => { if (!active(c)) choose(c.id); CAMP.toStage(5); go('learn', { fresh: true }); };
  $('.counits').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { CAMP.toStage(5); toUnit(+b.dataset.t); go('learn', { fresh: true }); } };
}

/* ---------- a stage whose lessons are still to come: its chapters by name, and how one of them goes ---------- */
function stagePage(c, s) {
  const i = c.stages.indexOf(s), nx = c.stages[i + 1];
  main.innerHTML = `<div class="page copg cost">${top(s.name, { back: '#courses.' + c.id })}<p class="cocan">${esc(s.can)}</p><p class="cocan num">${levelText(s)} · Being made</p>
    <ol class="card counames">${s.units.map(u => `<li>${esc(u)}</li>`).join('')}</ol>
    <ul class="nodes">${openRow('<span><b>Inside a chapter</b></span>', `<ol class="coshape">${shapeOf(c, s).map(([t, ic, job]) => `<li><i class="sq">${icon(ic)}</i><span><b>${esc(t)}</b><small>${esc(job)}</small></span></li>`).join('')}</ol>`)}${nx ? `<li><a href="#courses.${c.id}.${i + 2}"><span><b>Next: ${esc(nx.name)}</b></span>${icon('right')}</a></li>` : ''}</ul></div>`;
}
// Learn, while the chosen course has only its first lesson: that lesson is the page, and once it is done the way on is Summit, which is made
export function skeleton() {
  const c = current(), st = streak(), over = !!state.done['first.' + c.id];
  main.innerHTML = `<div class="learn coskel"><header class="hud"><a class="badge glass" href="#courses.${c.id}"><span>${esc(c.name)}</span>${icon('right')}</a><span class="sp"></span>${st ? `<a href="#streak" class="chip glass c-fl" aria-label="Streak: ${st} day${st === 1 ? '' : 's'} in a row">${icon('flame')}${st}</a>` : ''}</header>
    <div class="cofl${over ? ' over' : ''}">${pic(c)}</div><h1>${esc(over ? 'The next lessons are being made' : FIRST[c.id].t)}</h1><p class="cocan">${over ? 'Your course is kept. Until then, Summit is ready.' : 'Your first lesson. The others are being made.'}</p>
    <ul class="nodes">${openRow('<span><b>What comes after</b></span>', `<ol class="colater">${c.stages.map((s, i) => `<li><i class="num">${i + 1}</i>${esc(s.name)}</li>`).join('')}</ol>`)}${over ? `<li><a href="#first.${c.id}"><span><b>First lesson again</b></span>${icon('right')}</a></li>` : ''}</ul>
    ${over ? '<button class="btn main tohere coon">Go on with Summit</button>' : `<a class="btn main tohere" href="#first.${c.id}">Start first lesson</a>`}</div>`;
  if (over) $('.coon').onclick = () => { choose('summit'); go('learn', { fresh: true }); };
}
