// Natural Speech as the learner meets it: a feature with a button of its own (under the unit's name and in Settings), a light that gathers when it is turned on, and a short line below that says what it added
import { state, setOption } from './store.js';
import { inCamp } from './camp.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { TRAILS, natural } from './natural.js';
import { notice } from './notice.js';
import { $, $$ } from './core.js';
const pair = () => inCamp() ? ['再见', '拜拜'] : ['看望', '看看'];
const art = () => { const [a, b] = pair(); return `<i class="natv" lang="zh-CN" aria-hidden="true"><i>${a}</i><i>${b}</i></i>`; };
const extra = () => Object.entries(TRAILS).filter(([u]) => /^b/.test(u) === inCamp()).reduce((n, [, t]) => n + t.length, 0);
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
const under = on => on ? `On, with ${extra()} extra lessons` : 'How people really talk';
const NAME = ['Natural', 'Speech'].map((w, k) => `<span>${[...w].map((c, i) => `<i style="--i:${i + k * 8}">${c}</i>`).join('')}</span>`).join(' ');
// --ph: the light on the edge keeps its place in its round when the page around it is drawn again
export const natBtn = () => { const on = natural(); return `<button class="natb" aria-pressed="${on}" aria-label="Natural Speech. ${under(on)}" style="--ph:${-Math.round(performance.now() % 9000)}ms"><i class="natr" aria-hidden="true"></i>${art()}<span><b aria-hidden="true">${NAME}</b><small>${under(on)}</small></span><i class="natq">${icon(on ? 'check' : 'plus')}</i></button>`; };
const note = () => { const [a, b] = pair(); return `<p><b>${extra()} lessons added</b><span>In class <i lang="zh-CN">${a}</i>, in real life <i lang="zh-CN">${b}</i></span></p>`; };
const paint = on => $$('.natb').forEach(b => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `Natural Speech. ${under(on)}`); $('small', b).textContent = under(on); $('.natq', b).innerHTML = icon(on ? 'check' : 'plus'); });
const tell = on => document.dispatchEvent(new CustomEvent('yunhai-nat', { detail: on }));
let turn = 0;
// On at the first touch. Then the button trembles while the light gathers in it, lets go, and only after that the road grows its extra stops
async function on(b) {
  const mine = ++turn; setOption('nat', true);
  if (!calm()) { b.classList.add('natgo'); sfx('charge'); await wait(560); b.classList.remove('natgo'); if (mine !== turn) return; b.classList.add('natup'); }
  paint(true); sfx('medal'); notice(note(), 'See one', show); await wait(calm() ? 0 : 900); b.classList.remove('natup'); if (mine === turn) tell(true);
}
function off(b) { ++turn; setOption('nat', false); b.classList.remove('natgo', 'natup'); paint(false); tell(false); notice('<p><b>Natural Speech is off</b></p>', 'Turn on', () => { const n = $('.natb'); if (n) on(n); else { setOption('nat', true); tell(true); } }); }
// the first extra lesson, where it leaves the road
async function show() {
  if (!$('.learn')) location.hash = '#learn';
  for (let i = 0; i < 40; i++) { const x = $$('.trail').find(t => !t.matches('.done')) || $('.trail'); if (x) { x.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); setTimeout(() => { if (x.isConnected && !$('.bub1')) x.click(); }, 700); return; } await new Promise(r => setTimeout(r, 60)); }
}
document.addEventListener('click', e => { const b = e.target.closest?.('.natb'); if (b) natural() ? off(b) : on(b); });
