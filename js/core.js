import { state, save, today, looked } from './store.js';
import { speak, loadVoice, everyVoice, warm, read1 } from './audio.js';
import { isPunct, NODES, CHARS, GRAM, nodesOf } from './exercises.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { tagChip } from './tag-chip.js';
import { trailAt } from './natural.js';
import { streaks } from './streak.js';
import { fades } from './learn-memory.js';
import { sheetDrag } from './sheet-drag.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const main = $('#main');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const POS = { 名: 'noun', 动: 'verb', 形: 'adjective', 副: 'adverb', 量: 'measure word', 连: 'conjunction', 介: 'preposition', 代: 'pronoun', 数: 'number', 叹: 'interjection', 助: 'particle', 后缀: 'suffix', 前缀: 'prefix' };
export const pos = p => p.replace(/[（）()]/g, '').split('、').map(x => POS[x] || x).filter(Boolean).join(', ');

/* ---------- course data ---------- */
export const D = { outline: [], words: [], dict: {}, senses: {}, names: {}, byKey: {}, byWord: {}, units: [], unit: {} };
const memo = {};
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }
const once = u => memo[u] ||= getJSON(u).catch(e => { delete memo[u]; throw e; });
export const loadTheme = n => { loadArt(n); return Promise.all([once(`data/theme${n}.json`), loadVoice(n)]).then(([t]) => t); };
// The sentence library (tools/library.py): sixteen files, one a unit. libOf(word) gives its sentences, easiest first: {t, p, e, i, g: 0 easy, 1 medium, 2 hard}
export const libOf = async w => { const L = await once(`data/lib/${w.th}.json`); return (L.w[w.k] || []).map(([n, g]) => { const [t, p, e] = L.s[n]; return { t, p, e, g, i: t.indexOf(w.w) }; }); };
export const loadMore = n => Promise.all([once(`data/more${n}.json`), loadVoice(n)]).then(([m]) => m);
// The lessons of one chapter (tools/design.mjs): {q: the steps of every stop, home: each word's own line}. Chapter 1's stand in its theme file
export const loadPlan = async (u, unit) => { if (!unit.design && u.nodes) unit.design = await once(`data/summit/${u.id}.json`); return unit; };
export const loadStrokes = n => once(`data/strokes${n}.json`);
export async function loadCourse() {
  [D.outline, D.words, D.senses] = await Promise.all(['outline', 'words', 'dict'].map(f => getJSON(`data/${f}.json`)));
  for (const t in D.senses) D.dict[t] = sensesOf(t)[0][1];   // the usual meaning as plain text
  loadArt('core');
  loadVoice(0).then(() => { warm('common'); (self.requestIdleCallback || (f => setTimeout(f, 1500)))(everyVoice); });
  D.words.forEach(w => { D.byKey[w.k] = w; D.byWord[w.w] ||= w; });
  D.outline.forEach(t => t.units.forEach(u => { u.th = t.n; u.i = D.units.length; D.units.push(u); D.unit[u.id] = u; }));
}
// every step of the course, in order: "t1u1.l1"
export const nodeIds = u => nodesOf(u).map(n => u.id + '.' + n.n);
export const done = id => !!state.done[id];
export const nodeOf = id => { const [uid, n] = id.split('.'), own = D.unit[uid]?.nodes, trail = trailAt(id); return trail || (own ? own.find(x => x.n === n) : n[0] === 'g' ? { ...GRAM, n } : [...NODES, CHARS].find(x => x.n === n)); };
export const after = id => { if (id.endsWith('.c')) return nextId(); if (trailAt(id)) return id[0] === 'b' ? nextOn(D.camp.units) : nextId(); const u = D.unit[id.split('.')[0]], ids = nodeIds(u), i = ids.indexOf(id); return ids[i + 1] || (u.camp ? D.camp.units[u.i + 1] ? D.camp.units[u.i + 1].id + '.z1' : null : D.units[u.i + 1] ? D.units[u.i + 1].id + '.l1' : null); };
// the next stop of a road: level 5, or Base Camp's own (js/camp.js)
// a learner who already knows more begins at the chapter HSK Navigator found (state.opt.from); what lies before it comes last
const fromHere = us => { const i = us.findIndex(u => u.id === state.opt.from); return i > 0 ? [...us.slice(i), ...us.slice(0, i)] : us; };
export const nextOn = units => { for (const u of fromHere(units)) for (const id of nodeIds(u)) if (!done(id)) return id; return null; };
export const nextId = () => { for (const u of fromHere(D.units)) for (const id of nodeIds(u)) if (!done(id)) return id; return null; };
// a stop is called after what happens in it, wherever the course has a name for that (names: { l1: 'The hutong door' })
export const nodeTitle = (u, n) => u.names?.[n.n] || (n.type === 'talk' ? u.talks[+n.n[1] - 1] : n.type === 'story' ? u.story : n.type === 'grammar' ? u.g.find(g => g.n === n.n)?.t || n.t : n.t);
// due now, leaving out words a lesson already went over today (card.r)
export const dueCards = () => { const now = Date.now(), day = today(now); return Object.entries(state.cards).filter(([k, c]) => D.byKey[k] && c.due <= now && !(c.r && today(c.r) === day)).sort((a, b) => a[1].due - b[1].due).map(([k]) => k); };

/* ---------- pieces of screen ---------- */
/* ---------- photographs ----------
   Text never waits for pictures. art/core.json holds a small square of every unit's opening photo, art/N.json the lesson photos of section N.
   A frame shows the photo's own colour (and the small square, softened, when there is one) until its pack lands, then the photo fades over it. */
const PACK = { core: {} }, uri = b => 'data:image/webp;base64,' + b, small = id => PACK.core[id] || PACK.camp?.['s' + id], large = id => { for (const n in PACK) if (n !== 'core' && PACK[n][id]) return PACK[n][id]; };
const tag = (b, cls = '') => `<img${cls} src="${uri(b)}" alt="" draggable="false" decoding="async">`;
function develop() {
  $$('.photo[data-p]').forEach(el => {
    const b = el.matches('.th') ? small(el.dataset.p) : large(el.dataset.p); if (!b) return;
    el.removeAttribute('data-p'); const i = new Image(); i.alt = ''; i.draggable = false; i.src = uri(b);
    const show = () => { el.append(i); void i.offsetWidth; el.classList.add('in'); }; i.decode().then(show, show);
  });
}
// a pack that fails is asked for again a few times; until then the colour stays, and nothing is said
export function loadArt(n, tries = 0) { return once(`art/${n}.json`).then(o => { PACK[n] = o; develop(); }, () => { if (tries < 3) setTimeout(() => loadArt(n, tries + 1), 2500 * 3 ** tries); }); }
// pic: { p: id, c: average colour } or a bare id
export function photo(pic, alt = '', cls = '') {
  const id = pic?.p ?? pic, hi = large(id), lo = !hi && small(id);
  return `<span class="photo ${cls}${hi ? ' in' : ''}"${pic?.c ? ` style="--c:${pic.c}"` : ''}${hi ? '' : ` data-p="${id}"`}${alt ? ` role="img" aria-label="${esc(alt)}"` : ' aria-hidden="true"'}>${lo ? tag(lo, ' class="lo"') : ''}${hi ? tag(hi) : ''}</span>`;
}
export const thumb = (pic, cls = '') => { const id = pic?.p ?? pic, b = small(id); return `<span class="photo th ${cls}${b ? ' in' : ''}"${b ? '' : ` data-p="${id}"`} aria-hidden="true">${b ? tag(b) : ''}</span>`; };
// a person is a name, never a picture: the first character of the name on a quiet disc, as in a contacts list
export const monogram = name => `<i class="mono" lang="zh-CN" aria-hidden="true">${esc([...name][0] || '')}</i>`;
export const plain = s => s.t.join('');
export const say = (text, label = 'Play audio', cls = '') => `<button class="say ${cls}" data-say="${esc(text)}" aria-label="${label}">${icon('sound')}</button>`;
export const slow = text => `<button class="say slow" data-say="${esc(text)}" data-slow="1" aria-label="Play slowly">Slow</button>`;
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
// One token: pinyin above characters. m: the number of the sense it has in its sentence, 0 when the sentence only needs the usual one.
export const token = (t, p, cls = 'tok', m = null) => `<span class="${cls}" data-t="${esc(t)}" data-p="${esc(p)}"${m == null ? '' : ` data-m="${m}"`}>${p ? `<small>${esc(p)}</small><em>${toneRow(t, p)}</em>` : ''}<b>${esc(t)}</b></span>`;
/* ---------- what a word means here ----------
   data/dict.json: a word's meaning, or a list when it has several, each a text or [reading, text]. A sentence says in s.m which one it uses,
   { position: number from 1 }, and only where that is not the usual one: the first with the same reading (tools/senses.py). */
const flatP = p => (p || '').replace(/ /g, '');
const sensesOf = t => { const d = D.senses[t]; return d == null ? [] : typeof d === 'string' ? [['', d]] : d.map(x => typeof x === 'string' ? ['', x] : x); };
const courseWord = (t, p) => { const w = D.byWord[t]; return w && flatP(w.p) !== flatP(p) && D.words.find(x => x.w === t && flatP(x.p) === flatP(p)) || w; };
// n: the number the sentence gives; null for a word on its own, which means what the course teaches
export function senseOf(t, p, n = null) {
  if (D.names[t + p]) return { w: null, g: D.names[t + p], main: true, more: [], name: true };   // a person called 高兴 is Gao Xing, not happy (data/stories.json)
  const all = sensesOf(t), w = courseWord(t, p), usual = q => 1 + Math.max(0, all.findIndex(([r]) => !r || r === flatP(q)));
  const taught = w && all.length ? w.s.m?.[w.s.i] || usual(w.p) : 0;
  if (all.length < 2 || n == null && w) return { w, g: w ? w.g : all[0]?.[1] || '', main: true, more: [] };
  const at = n || usual(p), [r, g] = all[at - 1] || all[0];
  return { w, g, main: at === taught, more: all.filter((_, i) => i !== at - 1).map(([q, m]) => [q && q !== flatP(p) && q !== r ? q : '', m]) };
}
export const senseIn = (s, i) => senseOf(s.t[i], s.p[i], s.t.length > 1 ? s.m?.[i] || 0 : null);

// Punctuation never starts a line: closing marks stay with the word before, opening marks with the word after.
export function glue(ts, html) {
  const out = []; let open = '';
  html.forEach((h, i) => {
    if (!h) return;
    if (/^[“‘《（【]+$/.test(ts[i])) open += h;
    else if ((isPunct(ts[i]) || /^[们着了过]$/.test(ts[i])) && out.length && !open) out[out.length - 1] += h;   // (and 们, 着, 了, 过 never leave their word)
    else { out.push(open + h); open = ''; }
  });
  return [...out, open].filter(Boolean).map(h => `<span class="nb">${h}</span>`).join('');
}
// fix / off: positions marked as "this was needed" and "this was wrong" after an answer. kn: a word recalled on two separate
// days, whose pinyin steps back (steps.css) unless the learner keeps it on; a tap on the word still shows it.
// fixc: { i, at }: only these characters of word i were needed.
export function line(s, { hide = -1, mark = s.i ?? -1, fill = '', fix = null, off = null, fixc = null } = {}) {
  const part = (t, i, h) => fixc?.i === i && fixc.at.length < [...t].length ? h.replace(/<b>.*<\/b>/, `<b>${[...t].map((c, j) => fixc.at.includes(j) ? `<i class="fix">${esc(c)}</i>` : esc(c)).join('')}</b>`) : h;
  return `<span class="zh" lang="zh-CN">${glue(s.t, s.t.map((t, i) => i === hide ? `<span class="gap">${esc(fill) || ''}</span>`
    : isPunct(t) ? `<span class="pu${/^[“‘《（【「『〈]+$/.test(t) ? ' o' : /^[，。、；：）》】」』〉”’]+$/.test(t) ? '' : ' m'}">${esc(t)}</span>` : part(t, i, token(t, s.p[i], 'tok' + (t === '们' ? ' suf' : '') + (i === mark ? ' mark' : '') + (fix?.includes(i) && !(fixc?.i === i && fixc.at.length < [...t].length) ? ' fix' : '') + (off?.includes(i) ? ' off' : '') + (fades(D.byWord[t]?.k) ? ' kn' : ''), s.t.length > 1 && Array.isArray(D.senses[t]) ? s.m?.[i] || 0 : null))))}</span>`;
}
export const sentence = (s, o = {}) => `<div class="sent">${o.quiet ? '' : `<div class="says">${say(plain(s))}${o.slow ? slow(plain(s)) : ''}</div>`}<div>${line(s, o)}${o.en === false ? '' : `<p class="en">${esc(s.e)}</p>`}</div></div>`;

/* ---------- word for word ---------- */
const stash = [];
export const literalBtn = s => { if (s.t.filter(t => /\p{L}/u.test(t)).length < 2) return ''; stash.push(s); if (stash.length > 60) stash[stash.length - 61] = null; return `<button class="lit" data-lit="${stash.length - 1}">${icon('literal')}Word by word</button>`; };
const short = (s, i) => senseIn(s, i).g.split('; ').slice(0, 2).join('; ');
export function literal(s) {
  // two columns: the word as it is written, and what it means in this sentence; tap a row to hear the word
  openSheet(`<h1 class="mid">Literal translation</h1><div class="lt">${s.t.map((t, i) => isPunct(t) ? '' : `<button data-say="${esc(read1(t, s.p[i]))}"><span class="zh s full" lang="zh-CN">${token(t, s.p[i], i === s.i ? 'tok mark' : 'tok')}</span><span>${esc(short(s, i)) || '…'}</span></button>`).join('')}</div><h3>Natural translation</h3><p class="lnat">${esc(s.e)}</p>`, 'litsheet');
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
addEventListener('pointerdown', e => { const g = e.target.closest('.seg'); if (g && e.isPrimary && !e.button) drag = { g, x: e.clientX, from: at(g), on: false }; }, { passive: true });
addEventListener('pointermove', e => {
  if (!drag) return; const { g } = drag;
  if (!drag.on && Math.abs(e.clientX - drag.x) < 10) return;
  drag.on = true; g.dataset.drag = '';
  const r = drag.r ||= g.getBoundingClientRect(), n = g.children.length, cell = (r.width - 8) / n, raw = (e.clientX - r.left - 4) / cell - .5, top = n - 1;
  drag.gap ??= drag.from - raw; drag.gap *= .72;   // the first grab closes its gap in a few moves, then the thumb is under the finger itself
  const p = raw + drag.gap, f = p < 0 ? p * .22 : p > top ? top + (p - top) * .22 : p, k = Math.max(0, Math.min(top, Math.round(f)));   // past either end it resists
  if (k !== at(g)) { sfx('tick'); was.set(g, k); } delete g.dataset.dir; g.style.setProperty('--i', f.toFixed(3));
}, { passive: true });
const drop = e => {
  if (!drag) return; const { g, on, from } = drag; drag = null; if (!on) return;
  delete g.dataset.drag; const i = at(g), el = g.children[i]; g.style.setProperty('--i', i);
  if (e.type === 'pointercancel') return glide(g, from);
  // the browser may or may not send its own click after a drag: swallow it and send exactly one
  const kill = c => { if (c.isTrusted) { c.stopPropagation(); c.preventDefault(); } };
  addEventListener('click', kill, true); setTimeout(() => removeEventListener('click', kill, true), 80);
  if (i !== from) { sfx('tap'); el.click(); }   // the press sound follows a real press only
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
// A solid head stays on top while the rest scrolls under it. A title written as the first thing in the sheet moves into it.
export function openSheet(html, cls = '') {
  const h = html.match(/^<h1 class="mid">[\s\S]*?<\/h1>/)?.[0] || '';
  sheet.className = 'sheet ' + cls;
  sheet.innerHTML = `<header class="shead${h ? ' titled' : ''}"><div class="grab" aria-hidden="true"></div>${h}<button class="round x" aria-label="Close">${icon('x')}</button></header><div class="inner">${html.slice(h.length)}</div>`;
  if (!sheet.open) sheet.showModal();
  // Chrome can go on drawing the sheet where the last one was scrolled to, though scrollTop says 0: a one-pixel nudge makes it look again
  sheet.scrollTop = 1; requestAnimationFrame(() => { sheet.scrollTop = 0; });
  return sheet;
}
sheet.addEventListener('scroll', () => sheet.classList.toggle('scrolled', sheet.scrollTop > 6), { passive: true });
export const closeSheet = () => { if (sheet.open) sheet.close(); };
sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.x')) closeSheet(); });
// every sheet is dragged the same way (js/sheet-drag.js): it follows the finger and leaves, or springs back, in one motion
sheetDrag(sheet, { close: closeSheet });

// the HSK level of a word, for its bubble; the list comes over while nothing else is going on
const LVL = new Map(); setTimeout(() => fetch('data/hsk.json').then(r => r.json()).then(d => { for (const [lv, ws] of Object.entries(d)) for (const w of ws.split(' ')) if (!LVL.has(w)) LVL.set(w, lv.replace('-', '–')); }).catch(() => {}), 900);
// a word with two readings has two levels: 好 hǎo is HSK 1, 好 hào the course teaches at HSK 5
const levelOf = (t, p) => { const w = courseWord(t, p); return w && !w.k.startsWith('b:') && flatP(w.p) === flatP(p) ? '5' : LVL.get(t); };
export function hidePop() { if (pop.hidden) return; pop.hidden = true; $$('.tok.sel').forEach(x => x.classList.remove('sel')); }
function showPop(el) {
  const t = el.dataset.t, { w, g, main: taught, more, name } = senseOf(t, el.dataset.p, el.dataset.m == null ? null : +el.dataset.m), host = el.closest('dialog') || document.body;
  // exactly this word is outlined while its bubble is open, and it is said at once
  $$('.tok.sel').forEach(x => x.classList.remove('sel')); el.classList.add('sel'); speak(read1(t, el.dataset.p));
  if (pop.parentNode !== host) host.append(pop);
  pop.innerHTML = `<div class="ph"><span class="pw"><small>${esc(el.dataset.p)}</small><b lang="zh-CN">${esc(t)}</b></span>${!name && levelOf(t, el.dataset.p) ? `<em class="plv num">HSK ${levelOf(t, el.dataset.p)}</em>` : ''}${say(read1(t, el.dataset.p))}${w ? starBtn(w.k) : ''}</div><p>${w && taught && pos(w.pos) ? `<i>${esc(pos(w.pos))}</i> ` : ''}${esc(g || 'No entry')}</p>${more.length ? `<div class="also"><b>It can also mean</b>${more.slice(0, 4).map(([r, m]) => `<span>${r ? `<i>${esc(r)}</i> ` : ''}${esc(m)}</span>`).join('')}</div>` : ''}${g && !name ? `<div class="ptag">${tagChip({ k: w?.k, w: t, p: el.dataset.p, g })}</div>` : ''}`;
  pop.hidden = false; pop.style.left = pop.style.top = '0'; pop.style.animation = 'none';
  // inside a sheet "fixed" is measured from the sheet, so find where 0,0 really is; the bubble then grows out of the word
  const o = pop.getBoundingClientRect(), r = el.getBoundingClientRect(), mid = r.left + r.width / 2;
  // it stays inside what holds it: a sheet cuts off whatever leaves it, a lesson has its top bar
  const box = host.matches('dialog') ? host.getBoundingClientRect() : { left: 0, right: document.documentElement.clientWidth, top: document.body.classList.contains('playing') ? 56 : 0, bottom: innerHeight };
  // the bubble never covers its word: above it when there is room, otherwise below
  const x = Math.max(box.left + 12, Math.min(box.right - o.width - 12, mid - o.width / 2)), up = r.top - o.height - 12 > box.top + 8 || r.bottom + o.height + 12 > box.bottom;
  pop.style.left = x - o.left + 'px'; pop.style.top = (up ? Math.max(box.top + 4, r.top - o.height - 12) : r.bottom + 12) - o.top + 'px';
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
  if (tok && !tok.closest('button')) { if (tok.closest('.zh,.zhq,.qline,.sent,.line')?.querySelectorAll('.tok').length > 1) { const w = senseOf(tok.dataset.t, tok.dataset.p, null).w; if (w) looked(w.k); } return showPop(tok); }
  if (!e.target.closest('#pop')) hidePop();
});
addEventListener('scroll', hidePop, { passive: true, capture: true });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#pop').hidden) { e.preventDefault(); hidePop(); } });

// A unit's medal: its opening photo set in a ring. Earned: colour and gold. Not yet: silver, with the stretch done so far drawn in ink.
export function medal(u, cls = '') {
  const ids = nodeIds(u), n = ids.filter(done).length, all = n === ids.length;
  return `<span class="medal ${all ? 'on ' : ''}${cls}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19"/>${n ? `<circle class="v" cx="20" cy="20" r="19" pathLength="100" stroke-dasharray="${all ? 100 : Math.round(n / ids.length * 100)} 100"/>` : ''}</svg>${thumb(u.pic)}</span>`;
}
export const xp = () => Object.entries(state.done).filter(([k]) => k.includes('.')).reduce((a, [, d]) => a + 10 + (d.g ? 5 : 0), 0);
export const medals = () => D.units.filter(u => nodeIds(u).every(done)).length;
export const streak = () => streaks(state.days).n; // js/streak.js: one missed day in a run is a rest day

