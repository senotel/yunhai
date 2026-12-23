import { state, save, today } from './store.js';
import { speak, loadVoice, warm } from './audio.js';
import { isPunct, NODES, CHARS } from './exercises.js';
import { code, sceneHTML } from './scene.js';
import { icon } from './icons.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const main = $('#main');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const POS = { 名: 'noun', 动: 'verb', 形: 'adjective', 副: 'adverb', 量: 'measure word', 连: 'conjunction', 介: 'preposition', 代: 'pronoun', 数: 'number', 叹: 'interjection', 助: 'particle', 后缀: 'suffix', 前缀: 'prefix' };
export const pos = p => p.replace(/[（）()]/g, '').split('、').map(x => POS[x] || x).filter(Boolean).join(', ');

/* ---------- course data ---------- */
export const D = { outline: [], words: [], dict: {}, byKey: {}, byWord: {}, units: [], unit: {} };
const memo = {};
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }
const once = u => memo[u] ||= getJSON(u).catch(e => { delete memo[u]; throw e; });
const pics = {}, loadArt = n => once(`art/${n}.json`).then(o => Object.assign(pics, o));
export const loadTheme = n => Promise.all([once(`data/theme${n}.json`), loadArt(n), loadVoice(n)]).then(([t]) => t);
export const loadMore = n => Promise.all([once(`data/more${n}.json`), loadVoice(n)]).then(([m]) => m);
export const loadStrokes = n => once(`data/strokes${n}.json`);
export async function loadCourse() {
  [D.outline, D.words, D.dict] = await Promise.all(['outline', 'words', 'dict'].map(f => getJSON(`data/${f}.json`)).concat(loadArt('core')));
  loadVoice(0).then(() => warm('common'));
  D.words.forEach(w => { D.byKey[w.k] = w; D.byWord[w.w] ||= w; });
  D.outline.forEach(t => t.units.forEach(u => { u.th = t.n; u.i = D.units.length; D.units.push(u); D.unit[u.id] = u; }));
}
// every step of the course, in order: "t1u1.l1"
export const nodeIds = u => NODES.map(n => u.id + '.' + n.n);
export const done = id => !!state.done[id];
export const nodeOf = id => { const n = id.split('.')[1]; return [...NODES, CHARS].find(x => x.n === n); };
export const after = id => { if (id.endsWith('.c')) return nextId(); const u = D.unit[id.split('.')[0]], ids = nodeIds(u), i = ids.indexOf(id); return ids[i + 1] || (D.units[u.i + 1] ? D.units[u.i + 1].id + '.l1' : null); };
export const nextId = () => { for (const u of D.units) for (const id of nodeIds(u)) if (!done(id)) return id; return null; };
export const nodeTitle = (u, n) => n.type === 'talk' ? u.talks[+n.n[1] - 1] : n.type === 'story' ? u.story : n.t;
export const dueCards = () => { const now = Date.now(); return Object.entries(state.cards).filter(([k, c]) => D.byKey[k] && c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([k]) => k); };

/* ---------- pieces of screen ---------- */
export const art = e => { const p = pics[code(e)]; return p ? 'data:image/webp;base64,' + p : ''; };
export const img = (e, cls = '') => `<img class="em ${cls}" src="${art(e)}" alt="" width="256" height="256" draggable="false">`;
export const picture = (p, alt) => sceneHTML(p, art, alt);
export const plain = s => s.t.join('');
export const say = (text, label = 'Play audio', cls = '') => `<button class="say ${cls}" data-say="${esc(text)}" aria-label="${label}">${icon('sound')}</button>`;
export const slow = text => `<button class="say slow" data-say="${esc(text)}" data-slow="1" aria-label="Play slowly">${icon('slow')}</button>`;
export const starred = k => !!state.stars[k]?.on;
export const starBtn = k => `<button class="star" data-star="${esc(k)}" aria-pressed="${starred(k)}" aria-label="Star this word">${icon('star')}</button>`;

// What sits above each word: its pinyin, or only the tone marks. The body class decides what shows.
const MARKS = [['āēīōūǖ', 'ˉ'], ['áéíóúǘ', 'ˊ'], ['ǎěǐǒǔǚ', 'ˇ'], ['àèìòùǜ', 'ˋ']];
export function tones(p, n) {
  const syl = p.toLowerCase().normalize('NFC').match(/[bcdfghjklmnpqrstwxyz]*[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+(?:ng(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|n(?![aeiouügāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|n(?=g[aeiou]))?r?/g) || [];
  const of = s => { for (const c of s) for (const [set, m] of MARKS) if (set.includes(c)) return m; return '·'; };
  const out = syl.map(of); while (out.length < n) out.push(' ');
  return out.slice(0, n);
}
const memoT = {};
const toneRow = (t, p) => memoT[t + p] ||= tones(p, [...t].length).map(m => `<i>${m}</i>`).join('');
// One token: pinyin above characters.
export const token = (t, p, cls = 'tok') => `<span class="${cls}" data-t="${esc(t)}" data-p="${esc(p)}">${p ? `<small>${esc(p)}</small><em>${toneRow(t, p)}</em>` : ''}<b>${esc(t)}</b></span>`;
// Punctuation never starts a line: closing marks stay with the word before, opening marks with the word after.
export function glue(ts, html) {
  const out = []; let open = '';
  html.forEach((h, i) => {
    if (!h) return;
    if (/^[“‘《（【]+$/.test(ts[i])) open += h;
    else if (isPunct(ts[i]) && out.length && !open) out[out.length - 1] += h;
    else { out.push(open + h); open = ''; }
  });
  return [...out, open].filter(Boolean).map(h => `<span class="nb">${h}</span>`).join('');
}
export function line(s, { hide = -1, mark = s.i ?? -1, fill = '' } = {}) {
  return `<span class="zh" lang="zh-CN">${glue(s.t, s.t.map((t, i) => i === hide ? `<span class="gap">${esc(fill) || ''}</span>`
    : isPunct(t) ? `<span class="pu${/^[“‘《（【「『〈]+$/.test(t) ? ' o' : /^[，。、；：）》】」』〉”’]+$/.test(t) ? '' : ' m'}">${esc(t)}</span>` : token(t, s.p[i], i === mark ? 'tok mark' : 'tok')))}</span>`;
}
export const sentence = (s, o = {}) => `<div class="sent">${o.quiet ? '' : `<div class="says">${say(plain(s))}${o.slow ? slow(plain(s)) : ''}</div>`}<div>${line(s, o)}${o.en === false ? '' : `<p class="en">${esc(s.e)}</p>`}</div></div>`;

/* ---------- word for word ---------- */
const stash = [];
export const literalBtn = s => { stash.push(s); if (stash.length > 60) stash[stash.length - 61] = null; return `<button class="lit" data-lit="${stash.length - 1}">${icon('literal')}View literal translation${icon('right')}</button>`; };
const short = t => (D.byWord[t]?.g || D.dict[t] || '').split(/; | · /).slice(0, 2).join('; ');
export function literal(s) {
  // two columns: the word as it is written, and what it means on its own; tap a row to hear the word
  openSheet(`<h1 class="mid">Literal translation</h1><div class="lt">${s.t.map((t, i) => isPunct(t) ? '' : `<button data-say="${esc(t)}"><span class="zh s full" lang="zh-CN">${token(t, s.p[i], i === s.i ? 'tok mark' : 'tok')}</span><span>${esc(short(t)) || '…'}</span></button>`).join('')}</div><h3>Natural translation</h3><p class="lnat">${esc(s.e)}</p>`, 'litsheet');
}

/* ---------- a row of choices whose highlight glides to the one you pick ---------- */
export const seg = (label, key, opts, now) => `<div class="seg" role="group" aria-label="${label}" data-o="${key}" style="--n:${opts.length};--i:${Math.max(0, opts.findIndex(([v]) => v === now))}">${opts.map(([v, t]) => `<button data-v="${v}" aria-pressed="${v === now}">${t}</button>`).join('')}</div>`;
// The thumb of a .seg or of the tab bar: --i says where it is, data-dir which edge leads (base.css stretches it that way).
const tabs = $('#tabs'), was = new WeakMap(), at = g => was.get(g) ?? (+g.style.getPropertyValue('--i') || 0);
export function glide(g, i) { const o = at(g); if (i !== o) g.dataset.dir = i > o ? 'f' : 'b'; was.set(g, i); if (+g.style.getPropertyValue('--i') !== i) g.style.setProperty('--i', i); }
const choose = b => { const g = b.parentNode, all = [...g.children]; glide(g, all.indexOf(b)); all.forEach(x => x.setAttribute('aria-pressed', x === b)); };
document.addEventListener('click', e => { const b = e.target.closest('.seg button'); if (b) choose(b); }, true);
new MutationObserver(() => glide(tabs, +tabs.style.getPropertyValue('--i') || 0)).observe(tabs, { attributes: true, attributeFilter: ['style'] });
// Drag the thumb: it follows the finger from cell to cell and commits where you let go.
let drag = null;
addEventListener('pointerdown', e => { const g = e.target.closest('.seg,#tabs'); if (g && e.isPrimary && !e.button) drag = { g, x: e.clientX, from: at(g), on: false }; }, { passive: true });
addEventListener('pointermove', e => {
  if (!drag) return; const { g } = drag;
  if (!drag.on && Math.abs(e.clientX - drag.x) < 10) return;
  drag.on = true; g.dataset.drag = '';
  const all = [...g.children], i = all.findIndex(c => e.clientX < c.getBoundingClientRect().right);
  glide(g, i < 0 ? all.length - 1 : i); delete g.dataset.dir;
}, { passive: true });
const drop = e => {
  if (!drag) return; const { g, on, from } = drag; drag = null; if (!on) return;
  delete g.dataset.drag; const i = at(g), el = g.children[i];
  if (e.type === 'pointercancel') return glide(g, from);
  // the browser may or may not send its own click after a drag: swallow it and send exactly one
  const kill = c => { if (c.isTrusted) { c.stopPropagation(); c.preventDefault(); } };
  addEventListener('click', kill, true); setTimeout(() => removeEventListener('click', kill, true), 80);
  if (i !== from) el.click();
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

let toastT;
export function toast(text) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); }
  ($('dialog[open]') || document.body).append(t);
  t.innerHTML = icon('check') + esc(text); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1700);
}

/* ---------- sheets and word pop-up ---------- */
const sheet = $('#sheet'), pop = $('#pop');
export function openSheet(html, cls = '') {
  sheet.className = 'sheet ' + cls;
  sheet.innerHTML = `<div class="grab" aria-hidden="true"></div><button class="round x" aria-label="Close">${icon('x')}</button><div class="inner">${html}</div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  return sheet;
}
export const closeSheet = () => { if (sheet.open) sheet.close(); };
sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.x')) closeSheet(); });
// drag the sheet down to dismiss it
let y0 = null;
sheet.addEventListener('touchstart', e => { y0 = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; sheet.classList.toggle('drag', y0 != null); }, { passive: true });
sheet.addEventListener('touchmove', e => { if (y0 == null) return; const d = e.touches[0].clientY - y0; if (d > 0 && sheet.scrollTop <= 0) sheet.style.translate = `0 ${d}px`; }, { passive: true });
sheet.addEventListener('touchend', () => { sheet.classList.remove('drag'); const d = parseFloat(sheet.style.translate.split(' ')[1]) || 0; sheet.style.translate = ''; if (d > 110) closeSheet(); y0 = null; });

export function hidePop() { pop.hidden = true; }
function showPop(el) {
  const t = el.dataset.t, w = D.byWord[t], host = el.closest('dialog') || document.body;
  if (pop.parentNode !== host) host.append(pop);
  pop.innerHTML = `<div class="ph"><span class="pw"><small>${esc(el.dataset.p)}</small><b lang="zh-CN">${esc(t)}</b></span>${say(t)}${w ? starBtn(w.k) : ''}</div><p>${w && pos(w.pos) ? `<i>${esc(pos(w.pos))}</i> ` : ''}${esc(w ? w.g : D.dict[t] || 'No entry')}</p>`;
  pop.hidden = false; pop.style.left = pop.style.top = '0'; pop.style.animation = 'none';
  // inside a sheet "fixed" is measured from the sheet, so find where 0,0 really is; the bubble then grows out of the word
  const o = pop.getBoundingClientRect(), r = el.getBoundingClientRect(), W = document.documentElement.clientWidth, mid = r.left + r.width / 2;
  const x = Math.max(12, Math.min(W - o.width - 12, mid - o.width / 2)), up = r.top - o.height - 10 > 8;
  pop.style.left = x - o.left + 'px'; pop.style.top = (up ? r.top - o.height - 10 : r.bottom + 10) - o.top + 'px';
  pop.style.transformOrigin = `${mid - x}px ${up ? '100%' : '0'}`; pop.style.animation = '';
}
document.addEventListener('click', e => {
  const s = e.target.closest('[data-say]');
  if (s) { s.classList.add('on'); speak(s.dataset.say, !!s.dataset.slow).then(() => s.classList.remove('on')); return; }
  const st = e.target.closest('[data-star]');
  if (st) {
    const k = st.dataset.star, on = !starred(k);
    state.stars[k] = { on, t: Date.now() }; save(); toast(on ? 'Added to starred words' : 'Removed from starred words');
    $$('[data-star]').filter(b => b.dataset.star === k).forEach(b => b.setAttribute('aria-pressed', on));
    return;
  }
  const li = e.target.closest('[data-lit]'); if (li) return literal(stash[li.dataset.lit]);
  const tok = e.target.closest('.tok');
  if (tok && !tok.closest('button')) return showPop(tok);
  if (!e.target.closest('#pop')) hidePop();
});
addEventListener('scroll', hidePop, { passive: true, capture: true });
addEventListener('keydown', e => { if (e.key === 'Escape') hidePop(); });

export const xp = () => Object.entries(state.done).filter(([k]) => k.includes('.')).reduce((a, [, d]) => a + 10 + (d.g ? 5 : 0), 0);
export const medals = () => D.units.filter(u => nodeIds(u).every(done)).length;
export function streak() { let n = 0, t = Date.now(); if (!state.days[today(t)]) t -= 864e5; while (state.days[today(t)]) { n++; t -= 864e5; } return n; }

