// Stop just before the answer. Every part of a chapter opens with a line the learner cannot read yet. Whoever leaves at the end of a part
// leaves with that line: said once, still in mist, above the button on the last page; and it is what Learn shows first, above its button.
// Nothing is stored: a stop that opens a part and has not been begun is the whole condition. The lines are the course's own: a step that
// opens a stop with a line (type mist), the opening line of a lesson (unit.open), or, for HSK 1, the plan's (docs/lesson-plans.md).
import { $, D, esc, loadTheme, nodeOf, plain, done } from './core.js';
import { nodesOf } from './exercises.js';
import { partsOf } from './minutes.js';
import { hasPlace } from './learn-memory.js';
import { speak } from './audio.js';
import { icon } from './icons.js';
// the line each stop of HSK 1 exists for
export const LINES = { b1: { z1: '你好！', z2: '谢谢你！', z5: '老师好！', z7: '老师再见！', z9: '您好，老师！' }, b2: { z1: '我叫林月。', z2: '你好，我叫林月。', z3: '你叫什么名字？', z5: '请问，您叫什么名字？', z6: '我是老师。', z8: '我认识你！', z9: '认识你很高兴！' } };
// { zh, e, q }: the line, what it means, and the question it answers in the story (HSK 5 only)
export async function lineOf(id) {
  const [uid, n] = id.split('.'), u = D.unit[uid], node = u && nodeOf(id); if (!node) return null;
  if (u.camp) {
    const m = node.q?.find(s => s.type === 'mist'), of = v => v?.t?.join ? v : Object.values(u.lines).find(l => plain(l) === v) || u.lines[v], l = (m && of(m.s ?? m.l ?? m.k)) || of(LINES[uid]?.[n]); return l ? { zh: plain(l), e: l.e.replace(/ \(.*/, ''), q: '' } : null;
  }
  if (n[0] !== 'l') return null; const o = (await loadTheme(u.th)).units.find(x => x.id === uid)?.open?.[+n.slice(1) - 1]; return o ? { zh: plain(o.s), e: o.s.e, q: o.q } : null;
}
const real = u => nodesOf(u).filter(n => n.q?.[0]?.type !== 'begin');   // (the introduction is not a stop with a line)
// the first line of a chapter, for its first stop and for Then and now
export const firstStop = u => u.id + '.' + real(u)[0].n;
// the stops from this one to the end of its part, when it opens one; the very first stop of a road opens nothing
export function partFrom(id) {
  const [uid, n] = id.split('.'), u = D.unit[uid]; if (!u || !nodeOf(id)) return null; const ids = real(u).map(x => x.n);
  if (n === ids[0]) { if (!u.i) return null; const p = partsOf(u)[0]; return (p ? p.of.map(x => x.n).filter(x => ids.includes(x)) : ids).map(x => uid + '.' + x); }
  const p = partsOf(u).slice(1).find(p => p.of[0]?.n === n); return p ? p.of.map(x => uid + '.' + x.n) : null;
}
export async function opens(id) { const p = id && !done(id) && !hasPlace(id) && partFrom(id); if (!p) return null; for (const x of p) { const l = await lineOf(x).catch(() => null); if (l) return { ...l, id: x }; } return null; }
const html = l => `<button class="stl" data-say="${esc(l.zh)}" aria-label="Hear the line that comes next"><span lang="zh-CN" style="--n:${Math.max(6, [...l.zh].length)}" aria-hidden="true">${[...l.zh].map(c => `<b>${esc(c)}</b>`).join('')}</span>${icon('sound')}</button>`;
let told = '';   // said once by itself, wherever it is met first
const tell = (l, el) => { if (told === l.zh || !el.offsetParent && !el.closest('.learn')) return; told = l.zh; setTimeout(() => { if (el.isConnected && !$('.opn')) { el.classList.add('on'); speak(l.zh).catch(() => {}).then(() => el.classList.remove('on')); } }, 900); };
// the last page of a part: above its buttons
export async function endLine(nx) { const f = $('.play.end+.endf'); if (!nx || !f) return; const l = await opens(nx); if (!l || !f.isConnected) return; f.classList.add('stl-f'); f.insertAdjacentHTML('afterbegin', `<div class="stl-w">${html(l)}</div>`); tell(l, $('.stl', f)); }
// Learn: above its button, until the stop is begun. (Where the page already names the next stop, .nxl, this line takes its place: css/still.css)
export async function learnLine(now) { const b = $('.tohere'); if (!now || !b) return; const l = await opens(now); if (!l || !b.isConnected || $('.stl')) return; b.insertAdjacentHTML('beforebegin', html(l)); if (navigator.userActivation?.hasBeenActive !== false) tell(l, $('.stl')); }
