// Display, voice speed, sound effects and text size: one panel, opened from a lesson or from the Me page.
import { SILENT } from './sfx.js';
import { state, setOption } from './store.js';
import { $, $$, seg, line, say, openSheet } from './core.js';
import { speak } from './audio.js';
const SHOW = [['py', 'Pinyin only', '<span class="tk">wén</span>'], ['zh', 'Characters only', '<span class="tk" lang="zh-CN">文</span>'], ['both', 'Pinyin and characters', '<span class="tk"><small>wén</small><span lang="zh-CN">文</span></span>'], ['tone', 'Characters with tone marks', '<span class="tk"><small>ˊ</small><span lang="zh-CN">文</span></span>']];
export function paintDisplay() {
  const b = document.body; ['py', 'zh', 'both', 'tone'].forEach(k => b.classList.toggle('show-' + k, k === state.opt.show));
  b.dataset.size = state.opt.size || 'm';
}
// The sample line is the one the speed slider plays, so what you read is what you hear.
const PV = { t: ['这样', '听', '得', '清楚', '吗', '？'], p: ['zhèyàng', 'tīng', 'de', 'qīngchu', 'ma', ''], e: 'Can you hear this clearly?' };
export const displaySummary = () => `${SHOW.find(([v]) => v === state.opt.show)?.[1] || SHOW[2][1]} · ${{ s: 'Small', l: 'Large' }[state.opt.size] || 'Medium'}`;
// the same four speeds a lesson's menu offers; an older in-between setting shows as the nearest
export const SPEEDS = [0.75, 0.9, 1, 1.15], nearSpeed = () => { const now = +state.opt.speed || 1; return SPEEDS.reduce((a, b) => Math.abs(b - now) < Math.abs(a - now) ? b : a); };
export const displayPanel = () => `<div class="panel" data-panel>
  <div class="pv card"><div class="pvl">${line(PV)}</div><div class="pvf">${say(PV.t.join(''), 'Play the sample')}<p class="en">${PV.e}</p></div></div>
  <h3>Show</h3><ul class="nodes pick">${SHOW.map(([v, t, i]) => `<li><button data-show="${v}" aria-pressed="${state.opt.show === v}"><i class="sq">${i}</i><span><b>${t}</b></span><i class="dot"></i></button></li>`).join('')}</ul>
  <h3>Text size</h3>${seg('Text size', 'size', [['s', '<span class="a1">A</span>'], ['m', '<span class="a2">A</span>'], ['l', '<span class="a3">A</span>']], state.opt.size || 'm')}
  <h3>Voice speed</h3>${seg('Voice speed', 'speed', SPEEDS.map(v => [v, `<span class="num">${v}×</span>`]), nearSpeed())}
  <ul class="nodes fxrow"${SILENT ? ' hidden' : ''}><li><button data-fx role="switch" aria-checked="${state.opt.sound !== 'off'}"><span><b>Sound effects</b></span><i class="switch"></i></button></li></ul></div>`;
export const openDisplay = () => openSheet(`<h1 class="mid">Display</h1>${displayPanel()}`);
document.addEventListener('click', e => {
  const p = e.target.closest('[data-panel]'), b = p && e.target.closest('button'); if (!b) return;
  // the sample line blinks so the eye catches what changed
  const flick = () => { const l = $('.pvl', p); paintDisplay(); if (!l) return; l.classList.remove('flick'); void l.offsetWidth; l.classList.add('flick'); };
  if (b.dataset.show) { setOption('show', b.dataset.show); $$('[data-show]', p).forEach(x => x.setAttribute('aria-pressed', x === b)); flick(); }
  if (b.dataset.v && b.closest('[data-o=size]')) { setOption('size', b.dataset.v); flick(); }
  if (b.dataset.v && b.closest('[data-o=speed]') && +b.dataset.v !== +state.opt.speed) { setOption('speed', +b.dataset.v); speak('这样听得清楚吗？'); }
  if ('fx' in b.dataset) { const on = state.opt.sound === 'off'; setOption('sound', on ? 'on' : 'off'); b.setAttribute('aria-checked', on); }
});
