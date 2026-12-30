// Out there: one small thing to do in real life, a row on the last page of a chapter. It is said in one sentence, taken or left, asked about once, the
// next time the app is opened, and then rests on Progress. A chapter may bring its own (field out: a sentence, or { t, q }); these are the first.
// What was said is kept in state.done as out-<chapter> { t: when, s: 1 taken, 2 asked and not yet, 3 done }: no stop, no points.
import { $, D, esc, openSheet, closeSheet } from './core.js';
import { state, save } from './store.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
export const OUT = { b1: { t: 'Say 谢谢 to someone this week. Even to the kettle.' }, b2: { t: 'Introduce yourself to a mirror, in Chinese. Mirrors never interrupt.' }, b3: { t: 'Find a map this week, and tell it 我是＿人 with your own country.' }, t1u1: { t: 'Call the person who used to wait at the door for you.', q: 'Did you call?' } };
export const missionOf = u => { const o = u && (u.out || OUT[u.id]); return !o ? null : typeof o === 'string' ? { t: o } : o; };
const at = id => state.done['out-' + id], set = (id, s) => { state.done['out-' + id] = { t: Date.now(), s }; save(); };
const zh = t => esc(t).replace(/[\u4e00-\u9fff]+/g, '<span lang="zh-CN">$&</span>');
// a quiet row on the chapter's last page: its circle takes it, and gives it back
const under = s => s ? 'Kept on Progress' : 'For real life';
export function outRow(u) { const o = missionOf(u && (D.unit[u.id] || u)), s = o && at(u.id)?.s; return !o || s > 1 ? '' : `<li><button class="oth-t" data-u="${u.id}" role="switch" aria-checked="${!!s}"><span><b>${zh(o.t)}</b><small>${under(s)}</small></span><i class="oth-c">${icon('check')}</i></button></li>`; }
// which one to ask about: taken before this opening of the app, and not asked about yet
export const toAsk = (done, opened, now = Date.now()) => Object.entries(done).filter(([k, d]) => k.startsWith('out-') && d.s === 1 && (d.t < opened || now - d.t > 432e5)).sort((a, b) => a[1].t - b[1].t)[0]?.[0].slice(4) || null;
export function askOut() {
  const id = toAsk(state.done, performance.timeOrigin), o = id && missionOf(D.unit[id]); if (!o || $('dialog[open],.opn')) return;
  set(id, 2);   // asked once, however it is closed
  const s = openSheet(`<div class="ask2"><p class="kick">${zh(o.t)}</p><h1>${esc(o.q || 'Did you say it?')}</h1><button class="btn wide main oth-y">Yes</button><button class="btn soft wide oth-n">Not yet</button></div>`, 'dialog'); $('.oth-y', s).onclick = () => { set(id, 3); closeSheet(); }; $('.oth-n', s).onclick = closeSheet;
}
const day = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export function outCard() {
  const l = Object.entries(state.done).filter(([k, d]) => k.startsWith('out-') && missionOf(D.unit[k.slice(4)]) && d.s > 0).sort((a, b) => b[1].t - a[1].t); if (!l.length) return '';
  return `<h3>Out in the world</h3><ul class="card oth">${l.map(([k, d]) => { const id = k.slice(4), t = zh(missionOf(D.unit[id]).t); return `<li>${d.s === 3 ? `<i class="oth-c">${icon('check')}</i><p>${t}<small class="num">${day(d.t)}</small></p>` : `<p>${t}</p><button class="btn small oth-d" data-u="${id}">Done</button>`}</li>`; }).join('')}</ul>`;
}
if (typeof document !== 'undefined') document.addEventListener('click', e => { const t = e.target.closest?.('.oth-t'); if (t) { const on = t.getAttribute('aria-checked') !== 'true'; set(t.dataset.u, +on); t.setAttribute('aria-checked', on); $('small', t).textContent = under(on); sfx('tap'); return; }
  const b = e.target.closest?.('.oth-d'); if (!b) return; set(b.dataset.u, 3); const c = b.closest('.oth'), n = document.createElement('div'); n.innerHTML = outCard(); c.replaceWith($('.oth', n)); });
