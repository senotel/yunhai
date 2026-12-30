// Display, voice speed, sound effects and text size: one panel, opened from a lesson or from the Me page.
import { SILENT, sfx } from './sfx.js';
import { state, setOption } from './store.js';
import { $, $$, seg, openSheet, closeSheet } from './core.js';
import { icon } from './icons.js';
import { speak } from './audio.js';
import { speedHTML, speedNow, speedText } from './speed.js';
import { menu, grow } from './unfold.js';
// How the learner reads: chosen before the first lesson, and at any time from the mark at the top of a lesson.
// drawn, not typed: a phone's own Chinese font would push them out of the middle (文: Noto Sans SC, wén: Geist; both under the Open Font License)
const T = d => `<svg class="ic rdic" viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">${d}</svg>`;
const SHOW = [['both', 'Pinyin and characters', T('<path d="M10 8.7H11L11.5 13.5L13.7 8.7H14.7L15.2 13.5L17.4 8.7H18.4L15.6 14.4H14.5L14 10L11.9 14.4H10.7ZM18.7 11.5Q18.8 10.6 19.3 10Q19.7 9.3 20.4 8.9Q21 8.5 21.8 8.5Q22.6 8.5 23.1 8.9Q23.6 9.2 23.8 9.9Q24 10.6 23.8 11.6L23.8 11.8H19.6Q19.5 12.7 19.8 13.2Q20.2 13.7 20.9 13.7Q21.5 13.7 21.9 13.4Q22.3 13.2 22.5 12.7L23.5 12.8Q23.1 13.6 22.4 14.1Q21.7 14.6 20.8 14.6Q20 14.6 19.4 14.2Q18.9 13.8 18.7 13.1Q18.5 12.5 18.7 11.5ZM21.7 9.4Q21 9.4 20.5 9.8Q20 10.2 19.7 11H22.9Q23 10.2 22.7 9.8Q22.3 9.4 21.7 9.4ZM22.5 6.5H23.6L22.3 7.9H21.6ZM25.7 8.7H26.6L26.4 9.7Q26.7 9.1 27.2 8.8Q27.8 8.5 28.4 8.5Q29.3 8.5 29.7 9.1Q30.1 9.7 29.9 10.7L29.3 14.4H28.4L29 11Q29.1 10.2 28.9 9.7Q28.7 9.3 28 9.3Q27.4 9.3 26.9 9.8Q26.4 10.2 26.2 11L25.6 14.4H24.7Z" opacity=".66"/><path d="M18.7 18.4C19.2 19.2 19.7 20.3 19.9 21L21.3 20.5C21.1 19.9 20.5 18.8 20 18ZM12.4 21V22.3H15C16 24.8 17.4 27 19.1 28.8C17.2 30.3 15 31.5 12.2 32.3C12.5 32.6 12.9 33.2 13 33.5C15.8 32.6 18.1 31.3 20 29.7C21.9 31.4 24.2 32.6 26.9 33.4C27.1 33 27.5 32.5 27.8 32.2C25.1 31.5 22.8 30.4 21 28.8C22.7 27.1 24 24.9 24.9 22.3H27.6V21ZM20 27.9C18.5 26.3 17.2 24.4 16.4 22.3H23.5C22.7 24.5 21.5 26.4 20 27.9Z"/>')], ['new', 'Pinyin on new words only', T('<path d="M10 7.6H11L11.5 12.4L13.7 7.6H14.7L15.2 12.4L17.4 7.6H18.4L15.6 13.3H14.5L14 8.9L11.9 13.3H10.7ZM18.7 10.4Q18.8 9.5 19.3 8.9Q19.7 8.2 20.4 7.8Q21 7.4 21.8 7.4Q22.6 7.4 23.1 7.8Q23.6 8.1 23.8 8.8Q24 9.5 23.8 10.5L23.8 10.7H19.6Q19.5 11.6 19.8 12.1Q20.2 12.6 20.9 12.6Q21.5 12.6 21.9 12.3Q22.3 12.1 22.5 11.6L23.5 11.7Q23.1 12.5 22.4 13Q21.7 13.5 20.8 13.5Q20 13.5 19.4 13.1Q18.9 12.7 18.7 12Q18.5 11.4 18.7 10.4ZM21.7 8.3Q21 8.3 20.5 8.7Q20 9.1 19.7 9.9H22.9Q23 9.1 22.7 8.7Q22.3 8.3 21.7 8.3ZM22.5 5.4H23.6L22.3 6.8H21.6ZM25.7 7.6H26.6L26.4 8.6Q26.7 8 27.2 7.7Q27.8 7.4 28.4 7.4Q29.3 7.4 29.7 8Q30.1 8.6 29.9 9.6L29.3 13.3H28.4L29 9.9Q29.1 9.1 28.9 8.6Q28.7 8.2 28 8.2Q27.4 8.2 26.9 8.7Q26.4 9.1 26.2 9.9L25.6 13.3H24.7Z" opacity=".66"/><path d="M10.2 16.0H30" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-dasharray=".1 2.45"/><path d="M18.7 19.5C19.2 20.3 19.7 21.4 19.9 22.1L21.3 21.6C21.1 21 20.5 19.9 20 19.1ZM12.4 22.1V23.4H15C16 25.9 17.4 28.1 19.1 29.9C17.2 31.4 15 32.6 12.2 33.4C12.5 33.7 12.9 34.3 13 34.6C15.8 33.7 18.1 32.4 20 30.8C21.9 32.5 24.2 33.7 26.9 34.5C27.1 34.1 27.5 33.6 27.8 33.3C25.1 32.6 22.8 31.5 21 29.9C22.7 28.2 24 26 24.9 23.4H27.6V22.1ZM20 29C18.5 27.4 17.2 25.5 16.4 23.4H23.5C22.7 25.6 21.5 27.5 20 29Z"/>')], ['zh', 'Characters only', T('<path d="M18.3 10.5C19 11.6 19.6 13 19.9 13.9L21.7 13.3C21.4 12.4 20.6 11 20 10ZM10.2 14V15.6H13.6C14.9 18.8 16.6 21.7 18.8 24C16.4 26 13.5 27.4 9.9 28.5C10.3 28.9 10.8 29.6 11 30C14.6 28.8 17.6 27.3 20 25.2C22.5 27.3 25.4 28.9 28.9 29.9C29.2 29.4 29.7 28.7 30.1 28.4C26.6 27.5 23.7 26 21.3 24C23.4 21.7 25.1 19 26.4 15.6H29.8V14ZM20.1 22.8C18 20.8 16.4 18.3 15.3 15.6H24.5C23.4 18.5 22 20.9 20.1 22.8Z"/>')], ['py', 'Pinyin only', T('<path d="M6.5 17.4H7.9L8.5 23.9L11.5 17.4H12.9L13.5 23.9L16.5 17.4H17.9L14.1 25.2H12.5L11.9 19.3L9.1 25.2H7.5ZM18.2 21.3Q18.4 20.1 19 19.2Q19.6 18.3 20.5 17.8Q21.4 17.3 22.5 17.3Q23.5 17.3 24.2 17.7Q24.9 18.2 25.1 19.1Q25.4 20.1 25.2 21.4L25.1 21.7H19.4Q19.3 23 19.8 23.6Q20.2 24.2 21.3 24.2Q22 24.2 22.6 23.9Q23.1 23.5 23.4 22.9L24.7 23Q24.2 24.1 23.2 24.8Q22.3 25.4 21.1 25.4Q20 25.4 19.2 24.9Q18.5 24.4 18.3 23.5Q18 22.6 18.2 21.3ZM22.2 18.4Q21.3 18.4 20.7 19Q20 19.6 19.6 20.6H23.9Q24 19.5 23.6 19Q23.1 18.4 22.2 18.4ZM23.4 14.6H24.8L23.1 16.5H22.1ZM27.7 17.4H28.9L28.6 18.8Q29.1 18.1 29.8 17.7Q30.5 17.3 31.3 17.3Q32.6 17.3 33.1 18.1Q33.7 18.9 33.4 20.2L32.5 25.2H31.3L32.1 20.6Q32.3 19.5 32 18.9Q31.7 18.4 30.9 18.4Q29.9 18.4 29.3 18.9Q28.6 19.5 28.4 20.6L27.6 25.2H26.3Z"/>')], ['tone', 'Characters and tone marks', T('<path d="M17.6 12.5L22.4 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.6 15.9C19.1 16.8 19.7 18.1 19.9 18.8L21.4 18.3C21.2 17.6 20.5 16.4 20 15.5ZM11.7 18.9V20.2H14.6C15.7 23 17.1 25.4 19 27.4C17 29.1 14.5 30.3 11.4 31.2C11.7 31.5 12.2 32.2 12.3 32.5C15.4 31.5 17.9 30.2 20 28.4C22.1 30.2 24.6 31.6 27.6 32.4C27.8 32 28.2 31.4 28.6 31.1C25.6 30.4 23.1 29.1 21.1 27.4C22.9 25.5 24.3 23.1 25.4 20.2H28.3V18.9ZM20 26.4C18.3 24.7 17 22.6 16 20.2H23.9C22.9 22.7 21.7 24.7 20 26.4Z"/>')]];
const nowShow = () => SHOW.find(([v]) => v === state.opt.show) || SHOW[1];   // new words only, unless another way was chosen
const showList = () => `<ul class="nodes pick">${SHOW.map(([v, t, i]) => `<li><button data-show="${v}" aria-pressed="${nowShow()[0] === v}"><i class="sq">${i}</i><span><b>${t}</b></span><i class="dot"></i></button></li>`).join('')}</ul>`;
// in the panel one row holds the way chosen; a tap unfolds the five out of it, over the page (js/unfold.js)
const showFace = ([, t, i]) => `<i class="sq">${i}</i><span><b>${t}</b></span>`;
const readRow = () => `<li><button data-read aria-haspopup="listbox" aria-expanded="false">${showFace(nowShow())}${icon('down')}</button></li>`;
// a row with its two or three answers beside its name: one press, nothing to open
export const segRow = (name, control) => `<li class="segr"><div><span><b>${name}</b></span>${control}</div></li>`;
export const sizeRow = () => segRow('Text size', seg('Text size', 'size', [['s', '<span class="a1">A</span>'], ['m', '<span class="a2">A</span>'], ['l', '<span class="a3">A</span>']], state.opt.size || 'm'));
const onOff = (what, on, name, off = false) => `<li${off ? ' hidden' : ''}><button data-${what} role="switch" aria-checked="${on}"><span><b>${name}</b></span><i class="switch"></i></button></li>`;
const natRow = () => onOff('nat', state.opt.nat === true, 'Natural Speech'), fxRow = () => onOff('fx', state.opt.sound !== 'off', 'Sound effects', SILENT);
// A row that opens where it stands: its name, what is set now, and below it what it holds. Nothing above the row moves
export const openRow = (name, inner, { val = '', cls = '' } = {}) => `<li class="opl ${cls}"><button class="oplb" aria-expanded="false">${name}${val === '' ? '' : `<em class="n num">${val}</em>`}${icon('down')}</button><div class="opin" hidden>${inner}</div></li>`;
globalThis.document?.addEventListener?.('click', e => { const b = e.target.closest?.('.oplb'); if (!b) return; const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); grow(b.nextElementSibling, on); });
// asked once, before the first lesson
export function askReading() {
  if (state.opt.rd) return; setOption('rd', 1);
  return new Promise(ok => { const d = openSheet(`<h1 class="mid">How do you want to read?</h1><div data-panel>${showList()}</div><button class="btn main wide rdgo">Start</button>`); $('.rdgo', d).onclick = closeSheet; d.addEventListener('close', () => ok(), { once: true }); });
}
// For part of 27 December 2026 beginners were switched to pinyin over everything without being asked: put back, unless they chose it
export function undoBoth() { if (state.opt.rd || state.opt.show !== 'both') return; setOption('show', 'new'); paintDisplay(); }
export function paintDisplay() {
  const b = document.body; SHOW.forEach(([k]) => b.classList.toggle('show-' + k, k === nowShow()[0]));
  b.dataset.size = state.opt.size || 'm';
}
export const displaySummary = () => `${nowShow()[1]} · ${{ s: 'Small', l: 'Large' }[state.opt.size] || 'Medium'}`;
// in a lesson the glass slider is there at once; in Settings it unfolds out of its row
export const displayPanel = () => `<div class="panel" data-panel><h3>Voice speed</h3>${speedHTML()}
  <ul class="nodes fxrow">${readRow()}${sizeRow()}${natRow()}${fxRow()}</ul></div>`;
export const lessonRows = () => readRow() + openRow('<span><b>Voice speed</b></span>', speedHTML(), { val: speedText(speedNow()), cls: 'spr' }) + natRow() + fxRow();
export const openDisplay = () => openSheet(`<h1 class="mid">Settings</h1>${displayPanel()}`);
document.addEventListener('click', e => {
  const pk = e.target.closest('.show-zh [data-peek]'); if (pk) pk.classList.toggle('on');
  const p = e.target.closest('[data-panel]'), b = p && e.target.closest('button'); if (!b) return;
  if ('read' in b.dataset) return menu(b, SHOW.map(s => [s[0], showFace(s) + '<i class="dot"></i>']), SHOW.indexOf(nowShow()), v => { setOption('show', v); setOption('rd', 1); paintDisplay(); b.innerHTML = showFace(nowShow()) + icon('down'); }, 'Reading');
  if (b.dataset.show) { setOption('show', b.dataset.show); setOption('rd', 1); $$('[data-show]', p).forEach(x => x.setAttribute('aria-pressed', x === b)); paintDisplay(); }
  if (b.dataset.v && b.closest('[data-o=size]')) { setOption('size', b.dataset.v); paintDisplay(); }
  if ('nat' in b.dataset) { const on = state.opt.nat !== true; setOption('nat', on); b.setAttribute('aria-checked', on); }
  if ('fx' in b.dataset) { const on = state.opt.sound === 'off'; if (!on) sfx('tap'); setOption('sound', on ? 'on' : 'off'); b.setAttribute('aria-checked', on); }
});
document.addEventListener('speed', e => { const v = e.target.closest('.spr')?.querySelector('.oplb em'); if (v) v.textContent = speedText(speedNow()); if (e.target.closest('[data-panel]')) speak('慢慢来，不着急。'); });
