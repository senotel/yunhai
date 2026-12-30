// Natural Speech as the learner meets it: a feature with a button of its own (under the unit's name and in Settings), and a card that says what it added
import { state, setOption } from './store.js';
import { inCamp } from './camp.js';
import { icon } from './icons.js';
import { chime } from './sfx.js';
import { TRAILS, natural } from './natural.js';
import { notice } from './notice.js';
import { $, $$ } from './core.js';
const pair = () => inCamp() ? ['再见', '拜拜'] : ['看望', '看看'];
const art = () => { const [a, b] = pair(); return `<i class="natv" lang="zh-CN" aria-hidden="true"><i>${a}</i><i>${b}</i></i>`; };
export const natBtn = () => { const on = natural(); return `<button class="natb" aria-pressed="${on}">${art()}<span><b>Natural Speech</b><small>${on ? 'Added to your course' : 'How people really talk'}</small></span><i class="natq">${icon(on ? 'yes' : 'plus')}</i></button>`; };
const extra = () => Object.entries(TRAILS).filter(([u]) => /^b/.test(u) === inCamp()).reduce((n, [, t]) => n + t.length, 0);
const card = title => { const [a, b] = pair(); return `<b class="ntc-t">${title}</b><p>They teach what people say in daily life, next to what you learn for the exam. You will understand both.</p>
  <div class="ntc-two" lang="zh-CN"><span><small lang="en">In your lessons</small>${a}</span>${icon('arrow')}<span><small lang="en">In real life</small>${b}</span></div>`; };
function set(on) {
  setOption('nat', on); $$('.natb').forEach(b => { b.setAttribute('aria-pressed', on); $('small', b).textContent = on ? 'Added to your course' : 'How people really talk'; $('.natq', b).innerHTML = icon(on ? 'yes' : 'plus'); });
  document.dispatchEvent(new CustomEvent('yunhai-nat', { detail: on }));
}
// the first extra lesson, where it leaves the road
async function show() {
  if (!$('.learn')) location.hash = '#learn';
  for (let i = 0; i < 40; i++) { const x = $$('.trail').find(t => !t.matches('.done')) || $('.trail'); if (x) { x.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); setTimeout(() => { if (x.isConnected && !$('.bub1')) x.click(); }, 700); return; } await new Promise(r => setTimeout(r, 60)); }
}
document.addEventListener('click', e => {
  if (!e.target.closest?.('.natb')) return;
  if (natural()) return notice(card('Natural Speech is on'), 'Turn off', () => set(false));
  chime('yes'); set(true); notice(card(`${extra()} extra lessons added`), 'See the first one', show);
});
