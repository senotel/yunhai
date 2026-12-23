import { state, save, setOption } from './store.js';
import { speak, canSpeak } from './audio.js';
import { isPunct, NODES, PIT, CHARS } from './exercises.js';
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
export const loadTheme = n => Promise.all([once(`data/theme${n}.json`), loadArt(n)]).then(([t]) => t);
export const loadStrokes = n => once(`data/strokes${n}.json`);
export async function loadCourse() {
  [D.outline, D.words, D.dict] = await Promise.all(['outline', 'words', 'dict'].map(f => getJSON(`data/${f}.json`)).concat(loadArt('core')));
  D.words.forEach(w => { D.byKey[w.k] = w; D.byWord[w.w] ||= w; });
  D.outline.forEach(t => t.units.forEach(u => { u.th = t.n; u.i = D.units.length; D.units.push(u); D.unit[u.id] = u; }));
}
// every step of the course, in order: "t1u1.l1"
export const nodeIds = u => NODES.map(n => u.id + '.' + n.n);
export const pitIds = u => PIT.map(n => u.id + '.' + n.n);
export const allIds = u => [...nodeIds(u), ...pitIds(u)];
export const done = id => !!state.done[id];
export const nodeOf = id => { const n = id.split('.')[1]; return [...NODES, ...PIT, CHARS].find(x => x.n === n); };
export const after = id => { if (id.endsWith('.c')) return nextId(); const u = D.unit[id.split('.')[0]], ids = allIds(u), i = ids.indexOf(id); return ids[i + 1] || (D.units[u.i + 1] ? D.units[u.i + 1].id + '.l1' : null); };
export const nextId = () => { for (const u of D.units) for (const id of allIds(u)) if (!done(id)) return id; return null; };
export const nodeTitle = (u, n) => n.type === 'talk' ? u.talks[+n.n[1] - 1] : n.type === 'story' ? u.story : n.t;
export const dueCards = () => { const now = Date.now(); return Object.entries(state.cards).filter(([k, c]) => D.byKey[k] && c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([k]) => k); };

/* ---------- pieces of screen ---------- */
export const art = e => { const p = pics[code(e)]; return p ? 'data:image/webp;base64,' + p : ''; };
export const img = (e, cls = '') => `<img class="em ${cls}" src="${art(e)}" alt="" width="256" height="256" draggable="false">`;
export const picture = (p, alt) => sceneHTML(p, art, alt);
export const plain = s => s.t.join('');
export const say = (text, label = 'Play audio') => canSpeak() ? `<button class="say" data-say="${esc(text)}" aria-label="${label}">${icon('sound')}</button>` : '';
export const slow = text => canSpeak() ? `<button class="say slow" data-say="${esc(text)}" data-slow="1" aria-label="Play slowly">0.6×</button>` : '';
export const starred = k => !!state.stars[k]?.on;
export const starBtn = k => `<button class="star" data-star="${esc(k)}" aria-pressed="${starred(k)}" aria-label="Star this word">${icon('star')}</button>`;

export const view = { gold: false };
const showPinyin = () => state.opt.pinyin !== 'off';
// One token, pinyin above characters. Gold rounds show the pinyin alone.
export const token = (t, p, cls = 'tok') => {
  if (view.gold && p) return `<span class="${cls} py" data-t="${esc(t)}" data-p="${esc(p)}">${esc(p)}</span>`;
  return `<span class="${cls}" data-t="${esc(t)}" data-p="${esc(p)}">${p ? `<small>${esc(p)}</small>` : ''}<b>${esc(t)}</b></span>`;
};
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
    : isPunct(t) ? `<span class="pu">${esc(t)}</span>` : token(t, s.p[i], i === mark ? 'tok mark' : 'tok')))}</span>`;
}
export const sentence = (s, o = {}) => `<div class="sent">${o.quiet ? '' : `<div class="says">${say(plain(s))}${o.slow ? slow(plain(s)) : ''}</div>`}<div>${line(s, o)}${o.en === false ? '' : `<p class="en">${esc(s.e)}</p>`}</div></div>`;

export function setPinyin(on) { setOption('pinyin', on ? 'on' : 'off'); paintPinyin(); }
export function paintPinyin() {
  document.body.classList.toggle('nopy', !showPinyin());
  $$('.pybtn').forEach(b => b.setAttribute('aria-pressed', showPinyin()));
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
sheet.addEventListener('touchstart', e => { y0 = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
sheet.addEventListener('touchmove', e => { if (y0 == null) return; const d = e.touches[0].clientY - y0; if (d > 0 && sheet.scrollTop <= 0) sheet.style.translate = `0 ${d}px`; }, { passive: true });
sheet.addEventListener('touchend', () => { const d = parseFloat(sheet.style.translate.split(' ')[1]) || 0; sheet.style.translate = ''; if (d > 110) closeSheet(); y0 = null; });

export function hidePop() { pop.hidden = true; }
function showPop(el) {
  const t = el.dataset.t, w = D.byWord[t], host = el.closest('dialog') || document.body;
  if (pop.parentNode !== host) host.append(pop);
  pop.innerHTML = `<div class="ph"><b lang="zh-CN">${esc(t)}</b><span>${esc(el.dataset.p)}</span>${say(t)}${w ? starBtn(w.k) : ''}</div><p>${esc(w ? w.g : D.dict[t] || 'No entry')}</p>`;
  pop.hidden = false;
  const r = el.getBoundingClientRect(), b = pop.getBoundingClientRect(), W = document.documentElement.clientWidth;
  pop.style.left = Math.max(12, Math.min(W - b.width - 12, r.left + r.width / 2 - b.width / 2)) + 'px';
  pop.style.top = (r.top - b.height - 10 > 8 ? r.top - b.height - 10 : r.bottom + 10) + 'px';
}
document.addEventListener('click', e => {
  const s = e.target.closest('[data-say]');
  if (s) { s.classList.add('on'); speak(s.dataset.say, !!s.dataset.slow).then(() => s.classList.remove('on')); return; }
  const st = e.target.closest('[data-star]');
  if (st) {
    const k = st.dataset.star, on = !starred(k);
    state.stars[k] = { on, t: Date.now() }; save();
    $$('[data-star]').filter(b => b.dataset.star === k).forEach(b => b.setAttribute('aria-pressed', on));
    return;
  }
  if (e.target.closest('.pybtn')) return setPinyin(!showPinyin());
  const tok = e.target.closest('.tok');
  if (tok && !tok.closest('button')) return showPop(tok);
  if (!e.target.closest('#pop')) hidePop();
});
addEventListener('scroll', hidePop, { passive: true, capture: true });
addEventListener('keydown', e => { if (e.key === 'Escape') hidePop(); });
