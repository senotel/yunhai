// Cloud's Dictionary: instant search, the levels to browse, and a page for every word.
// Routes: #cloud.dictionary, .dictionary.lv<N> (one level), .dictionary.starred / .known / .new (your words), .dictionary.<word>
// It reads js/dictionary.js; while that is not answering, js/cloud-dictfb.js gives the same answers from Cloud's own word list.
// Everything the old Words tab did lives here: search, stars, met and new words, your recent look-ups, a word's sentences and characters.
import { course as road, allWords, campWords } from './camp.js';
import * as DICT from './dictionary.js';
import * as LANG from './langs.js';
import { pickLanguage, closePick, fitName, wholeName } from './lang-pick.js';
import { words } from './dict-words.js';
import { exact } from './find.js';
import { state, save } from './store.js';
import { stop, read1 } from './audio.js';
import { icon } from './icons.js';
import { top, tuck } from './ui.js';
import { waitLabel } from './srs.js';
import { dictSet, ownCards } from './sets.js';
import { tagChip } from './tag-chip.js';
import { $, $$, D, main, esc, say, slow, pos, toast, openSheet, glide } from './core.js';
import { C, knownWords, looked, keep } from './cloud-store.js';
import { loadLex, levelName } from './cloud-lex.js';
import { drawPad } from './draw-pad.js';
import { loadHand } from './draw-match.js';
import { make } from './cloud-dictfb.js';
import { number, pieces } from './numbers.js';
import { zline, lv, lookup, starFor, isStar, courseWord } from './cloud-ui.js';

let P = null;
const api = () => P ||= (async () => {
  if (typeof DICT.search === 'function') { try { await DICT.ready?.(); return DICT; } catch { /* its files are not here yet */ } }
  return make(await loadLex());
})().catch(e => { P = null; throw e; });
const href = w => '#cloud.dictionary.' + encodeURIComponent(w);
// In which language meanings are shown: English, until another is chosen. What was searched in Spanish is answered in Spanish
const TALK = { get c() { return ui.via ?? C.mean ?? ''; }, get t() { return this.c ? LANG.now(this.c) : null; } };
const tongue = async () => { const c = TALK.c; if (!c) return null; await LANG.list(); return LANG.load(c); };
const T = k => words(TALK.c, k);
// the meaning beside a word in a list, in that language; English where that language has none for it
const said = h => { const l = TALK.t?.says(h.id); if (!l?.length) return h.x || h.g; const own = [...new Set([...(h.x ? [h.x] : []), ...l.filter(x => x.s >= l[0].s * .5).map(x => x.x)])]; return own.slice(0, 3).join(', '); };
const langBtn = () => `<button class="btn small lgb" data-lang aria-haspopup="listbox" aria-expanded="false" aria-label="Language of the meanings">${TALK.c ? esc(LANG.nameNow(TALK.c) ? wholeName(LANG.nameNow(TALK.c)) : TALK.c) : 'English'}${icon('down')}</button>`;
const ENGLISH = { c: '', n: '', e: 'English' };
async function talkIn(from) {   // the switch: every meaning on the page turns into the language chosen
  const v = await pickLanguage(from, { value: TALK.c, first: [ENGLISH], recent: C.langs }); if (v === null) return false;
  ui.via = undefined; C.mean = v; if (v) used(v); keep(); if (v) await tongue().catch(() => toast('That language did not load. Check your connection.')); return true;
}
// the ways from one tool to the next, side by side and always named after the tool they open
export const duo = (l, cls = '') => `<div class="cduo ${cls}">${l.map(([to, ic, name]) => `<a class="btn" href="#cloud.${to}">${icon(ic)}<span>${name}</span></a>`).join('')}</div>`;
const MARKED = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/;   // written with its tones: pinyin, when a word is said like that
const used = c => { C.langs = [c, ...(C.langs || []).filter(x => x !== c)].slice(0, 6); keep(); };
const row = h => `<li><a class="go" href="${href(h.w)}"><span class="wz"><span class="face" lang="zh-CN"><small>${esc(h.p)}</small><b>${esc(h.w)}</b></span></span><span class="g">${esc(said(h))}</span>${lv(h.level < 8 ? h.level : 0)}</a>${starFor(h.w)}</li>`;
const asHit = w => { const x = lookup(w); return { id: DICT.numberOf?.(w) ?? -1, w, p: x.p, g: x.g, level: x.lv }; };
const fail = again => { const b = $('.dres') || $('.dbody'); if (!b) return; b.innerHTML = '<div class="card tfail"><p>The dictionary did not load. Check your connection.</p><button class="btn main small">Try again</button></div>'; $('button', b).onclick = again; };

// corrections: a tap puts one in the search field
// others: words of other languages it may be, each with its language: a tap goes there
const inLang = x => `<button class="btn small dalt" data-in="${x.c}" data-q="${esc(x.w)}">“${esc(x.w)}” in ${esc(LANG.nameNow(x.c)?.e || 'another language')}</button>`;
// under the results, never above them: what was typed is a word of another language as well
const alsoIn = l => l.length ? `<ul class="nodes dother">${l.map(x => `<li><button data-in="${x.c}" data-q="${esc(x.w)}"><span>“${esc(x.w)}” in ${esc(LANG.nameNow(x.c)?.e || 'another language')}</span>${icon('right')}</button></li>`).join('')}</ul>` : '';
// more than one word in characters: the whole of it can be taken apart and said, before its words one by one
const whole = (q, hits) => { const z = q.replace(/[^\u3400-\u9fff]/g, ''); return z.length > 1 && z.length < 200 && !hits.some(h => h.w.startsWith(z) || h.t?.startsWith(z)) ? duo([['analyzer.' + encodeURIComponent(q), 'puzzle', 'Take it apart'], ['pronunciation.' + encodeURIComponent(q), 'speaking', 'Say it']], 'dwhole') : ''; };
const meant = (fixes, others = []) => { const l = (fixes || []).filter(f => f.kind !== 'words').slice(0, others.length ? 3 : 4); return l.length + others.length ? `<p class="dfix"><span>Did you mean</span>${l.map(f => `<button class="btn small" data-fix="${esc(f.q)}">${esc(f.q)}</button>`).join('')}${others.map(inLang).join('')}</p>` : ''; };

// a number, a price, a time: how it is said, above whatever else is found. Nothing to choose, it is simply recognized
const count = q => {
  const r = number(q); if (!r) return ''; const line = (zh, cls = '') => `<span class="nmz${cls}" lang="zh-CN">${pieces(zh).map(([t, p]) => `<span><small>${esc(p)}</small><b>${esc(t)}</b></span>`).join('')}</span>`;
  return `<section class="nmc" data-long="${[...r.zh].length > 60 ? 2 : [...r.zh].length > 11 ? 1 : 0}"><p class="nmn num">${esc(r.n)}</p>${line(r.zh)}${r.cut ? `<p class="nmk num">${r.cut.map(([d, u]) => `<span>${d}<b lang="zh-CN">${u}</b></span>`).join('')}</p>` : ''}<div class="says">${say('#' + r.zh)}${slow('#' + r.zh)}</div>${r.also.map(([t, z]) => `<div class="nma"><small>${esc(t)}</small>${line(z, ' s')}${say('#' + z)}</div>`).join('')}</section>`;
};

/* ---------- your words ---------- */
const MINE = {
  starred: ['Starred', 'star', 'No starred words yet', 'Tap a star to keep a word here.', () => [...new Set([...D.words, ...campWords()].filter(w => state.stars[w.k]?.on).map(w => w.w).concat(Object.keys(C.stars)))]],
  known: ['Words you know', 'yes', 'No known words yet', 'Tag a word Strong and it lands here.', () => [...new Set([...knownWords(), ...allWords().filter(w => (state.cards[w.k]?.g || 0) >= 1).map(w => w.w)])]],
  new: ['New words', 'learn', 'Every course word met', 'Cards will keep them fresh.', () => road().words.filter(w => !state.cards[w.k]).map(w => w.w)]
};

/* ---------- home: search, your words, levels ---------- */
// Four parts: characters, pinyin, English, others, each named in what is typed there. Left alone, the lens goes to the part that fits what is being
// typed; a tap keeps to one part (a second tap lets go of it again). Characters are always looked up as characters.
// The fourth part is every other language: it opens the list of them, and takes the short name of the one chosen or recognized.
const ui = { q: '', part: '', lang: '', seen: '', via: undefined }, PARTS = [['zh', '<span lang="zh-CN">汉字</span>', '你好'], ['pinyin', 'pīn', 'nihao'], ['en', 'eng', 'hello'], ['xx', 'others', '']];
const ZH = /[\u3400-\u9fff]/, ANY = 'Search in any language';
export const seek = q => { ui.q = q; ui.part = ui.lang = ''; };   // another tool sends a word here to be looked up
let focus = false;   // the search field is what the learner came for
function home() {
  main.innerHTML = `<div class="page subp cl tin cdict">${top('Dictionary', { back: '#cloud' })}
    <label class="search">${icon('search')}<input id="dfind" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${ANY}" aria-label="Search the dictionary" value="${esc(ui.q)}"><button class="clr ib" type="button" aria-label="Clear search" hidden>${icon('x')}</button><button class="clr ib ddraw" type="button" aria-label="Draw a character" aria-expanded="false">${icon('pencil')}</button></label>
    <div class="seg dparts" role="group" aria-label="Search in" style="--n:4;--i:0" data-none>${PARTS.map(([v, t]) => `<button data-part="${v}" aria-pressed="false"${v === 'xx' ? ' aria-haspopup="listbox" aria-expanded="false"' : ''}>${v === 'xx' ? `<span class="xxn">${t}</span>${icon('down')}` : t}</button>`).join('')}</div>
    <div class="dnum" aria-live="polite"></div><div class="dres" aria-live="polite"></div></div>`;
  const find = $('#dfind'), res = $('.dres'), fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const idle = d => {
    const rec = C.recent.slice(0, 8), n = k => MINE[k][4]().length;
    res.innerHTML = `${rec.length ? `<div class="starts"><span>Recent</span>${rec.map(w => `<a href="${href(w)}" lang="zh-CN">${esc(w)}</a>`).join('')}</div>` : ''}
      <h3>Your words</h3><ul class="nodes">${Object.entries(MINE).map(([k, [name, ic]]) => `<li><a href="#cloud.dictionary.${k}"><i class="sq">${icon(ic)}</i><span><b>${name}</b></span>${n(k) ? `<em class="n">${n(k).toLocaleString()}</em>` : ''}${icon('right')}</a></li>`).join('')}</ul>
      <h3>Browse by level</h3><ul class="nodes dlv">${d.LEVELS.map(l => `<li><a href="#cloud.dictionary.lv${l.n}"><span><b>${l.name}</b></span><em class="n">${l.count ? l.count.toLocaleString() + ' words' : ''}</em>${icon('right')}</a></li>`).join('')}</ul>`;
  };
  let turn = 0;
  // after a search with no match: what to try, and buttons that lead on.
  const wayOn = more => `<p>Check the spelling, or search in another language.</p></div><p class="dfix mid">${more}<button class="btn small" data-part="xx">Choose a language</button></p>`;
  const box = $('.dparts'), name = $('.xxn', box), call = c => { const l = c && LANG.nameNow(c); if (name.dataset.c === (l ? c : '')) return; name.dataset.c = l ? c : ''; if (l) fitName(name, l, name.parentElement.clientWidth - 25); else { name.removeAttribute('lang'); name.style.fontSize = ''; name.textContent = 'others'; } },
    light = (p, c = own()) => { call(c); const i = PARTS.findIndex(x => x[0] === p); box.toggleAttribute('data-none', i < 0); if (i >= 0) box.toggleAttribute('data-wide', i === 3); if (i >= 0) glide(box, i); [...box.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
  const own = () => ui.part === 'xx' ? ui.lang : '', han = () => LANG.nameNow(own())?.sc === 'Hani';
  const partOf = q => !q ? ui.part : own() && (!ZH.test(q) || han()) ? 'xx' : ZH.test(q) && !/[ぁ-ヿ]/.test(q) ? 'zh' : ui.part && ui.part !== 'zh' ? ui.part : DICT.kinds?.(q)?.guess || '';
  // the same letters may be a word in the other part too: one tap away
  let also = [];   // words of other languages it may be as well
  const other = (q, p, none) => { const o = { pinyin: 'en', en: 'pinyin' }[p], k = o && DICT.kinds?.(q)?.[o]; return k === 2 || none && k ? `<button class="btn small dalt" data-part="${o}">“${esc(q)}” in ${o === 'en' ? 'English' : 'pinyin'}</button>` : p === 'zh' || p === 'pinyin' ? langBtn() : ''; };
  // Nothing chosen: which language is it? An English word is English, whatever else it is elsewhere, and so is one that only needs a letter mended.
  // Letters that are a slip in English are not also offered as a slip in a less likely language.
  // Another language is answered when it knows the word and English does not; what else it may be is one tap away
  const heard = async (q, w) => {
    also = []; await LANG.list(); const l = await LANG.around(q, C.langs || []), latin = /[a-z]/i.test(q.normalize('NFD')), b = l[0]; if (!b) return '';
    const to = w.sure || latin && !(b.how === 'is' ? b.z >= 3 && b.v > w.v + .3 || !w.v : b.v > w.v + 1.2 && b.v > 2) ? '' : b.c;
    also = l.filter(x => x.c !== to && (x.how === 'is' || x.v > w.v && !DICT.english?.(x.w)) && (w.sure ? x.how === 'is' && x.z >= 4.2 : x.v > (to ? b.v - 1.6 : 1.4) && (!to || x.how === 'is'))).slice(0, w.sure || to ? 1 : 2).map(x => ({ c: x.c, w: x.how === 'is' ? q : x.w })); return to;
  };
  const inTongue = async (q, t, c) => {
    light('xx', c); ui.seen = c; const gone = () => t !== turn || !res.isConnected;
    if (!LANG.now(c)) { try { await LANG.list(); await LANG.load(c); } catch { if (!gone()) fail(paint); return; } if (gone()) return; light('xx', c); }
    const L = LANG.now(c), draw = async () => {
      const r = L.find(q, 40), h = await DICT.hitsOf(r.hits.map(x => x.id)); if (gone()) return; ui.via = c;
      const l = LANG.nameNow(c), rows = h.map((x, i) => row({ ...x, x: r.hits[i].g })), en = r.exact ? [] : DICT.spelt(q) && DICT.english?.(q) ? [{ q, kind: 'en' }] : (DICT.mend(q, 1)?.fixes || []).slice(0, 2);
      // a word this language does not have: what it may be in English, in pinyin or in any other language. Never a page without a way on
      if (!h.length && !also.length) { const o = await LANG.around(q, C.langs || []).catch(() => []); if (gone()) return; also = o.filter(x => x.c !== c && x.v > 1.4).slice(0, 3).map(x => ({ c: x.c, w: x.how === 'is' ? q : x.w })); }
      const out = en.map(f => `<button class="btn small dalt" data-part="${f.kind === 'pinyin' ? 'pinyin' : 'en'}" data-q="${esc(f.q)}">“${esc(f.q)}” in ${f.kind === 'pinyin' ? 'pinyin' : 'English'}</button>`).join('');
      res.innerHTML = !h.length ? `<div class="blank"><h2>No match for “${esc(q)}”</h2>${wayOn(out + also.map(inLang).join(''))}`
        : `${r.fixes.length ? meant(r.fixes.map(f => ({ q: f }))).replace('</p>', out + '</p>') : `<p class="tot num"><span>${r.total.toLocaleString()} ${r.total === 1 ? 'match' : 'matches'}</span></p>`}<ul class="nodes wl">${rows.join('')}</ul>${!ui.part ? alsoIn(also.slice(0, 1)) : ''}`;
    };
    await draw(); L.all?.then(() => { if (!gone() && L.grown !== true) { L.grown = true; draw(); } });
  };
  const paint = async () => {
    const q = find.value.trim(); ui.q = find.value; $('.clr:not(.ddraw)').hidden = !q; const t = ++turn; let part = partOf(q); ui.seen = ''; ui.via = part === 'en' ? '' : undefined;
    if (C.mean && part !== 'en' && !LANG.now(C.mean)) tongue().then(() => { if (t === turn && res.isConnected) paint(); }, () => {});
    if (q && part === 'xx') { $('.dnum').innerHTML = ''; return void inTongue(q, t, ui.lang); }
    // right after opening, the commonest words come first of all: without them English would be taken for a foreign language
    if (q && part !== 'zh') { await DICT.core?.().catch(() => {}); if (t !== turn || !res.isConnected) return; part = partOf(q); }
    if (!ui.part && q && part !== 'zh' && !/^[\d.,:%$¥€£ ]+$/.test(q)) {
      const w = DICT.which?.(q) || { part, sure: false, v: 0 }, h = heard(q, w).catch(() => ''), first = !w.sure ? await Promise.race([h, new Promise(f => setTimeout(f, 700, ''))]) : '';
      if (t !== turn || !res.isConnected) return; if (first && !number(q)) return void inTongue(q, t, first);
      // it joins the line that is there; nothing on the page moves
      if (!first) h.then(c => { if (t !== turn || !res.isConnected || number(q)) return; if (c) inTongue(q, ++turn, c); else if (also.length && !$('[data-in]', res)) { const f = $('.dfix', res); if (f) f.insertAdjacentHTML('beforeend', also.map(inLang).join('')); else $('.wl', res)?.insertAdjacentHTML('afterend', alsoIn(also.slice(0, 1))); } });
      if (part === 'en') ui.via = '';
    } else also = [];
    const kind = part === 'zh' ? undefined : part || undefined; light(part); find.placeholder = ui.part === 'xx' ? LANG.nameNow(ui.lang)?.n || LANG.nameNow(ui.lang)?.e || ANY : PARTS.find(p => p[0] === ui.part)?.[2] || ANY; const alt = other(q, part), lost = kind && DICT.kinds?.(q)?.[kind === 'en' ? 'pinyin' : 'en'] === 2;   // a word of the other part, not a mistake
    // the commonest words answer at once; the whole dictionary replaces them when it takes longer than a blink
    if (!q) { DICT.core().then(() => { if (t === turn && res.isConnected) idle(DICT); }).catch(() => {}); return void api().then(d => { if (d !== DICT && t === turn && res.isConnected) idle(d); }, () => { if (t === turn && res.isConnected) fail(paint); }); }
    const nm = count(q), nb = $('.dnum'); if (nb.innerHTML || nm) nb.innerHTML = nm; if (nm && !ZH.test(q)) { res.innerHTML = ''; light(''); return; }
    // while someone types, only the quick answer; the full one once the typing rests
    const full = new Promise(r => setTimeout(r, DICT.quick(q, 40, kind)?.length ? 120 : 0)).then(() => t === turn ? api().then(d => d.search(q, { limit: 40, kind })) : new Promise(() => {})); let done = false, up = []; full.then(() => { done = true; }, () => {});
    const soon = () => { if (done || t !== turn || !res.isConnected) return; const h = DICT.quick(q, 40, kind) || exact(q).slice(0, 40).map(w => ({ w: w.w, p: w.p, g: w.g, level: 5 })); if (!h?.length) return;
      // what fits on the screen now, the rest a moment later
      up = h.slice(0, 12); res.innerHTML = `${part === 'zh' ? whole(q, h) : ''}<p class="tot num"><span>&nbsp;</span>${alt}</p><ul class="nodes wl">${up.map(row).join('')}</ul>`;
      if (h.length > 12) setTimeout(() => { if (t !== turn || done || !res.isConnected) return; up = h; $('.wl', res)?.insertAdjacentHTML('beforeend', h.slice(12).map(row).join('')); }, 60);
    };
    soon(); if (!DICT.quick(q, 1, kind)) DICT.core().then(soon, () => {});
    // nothing begins like this: what was probably meant is there just as fast, with the words it finds
    const mended = m => { if (part !== 'zh' && !m.hits.length) { res.innerHTML = `<div class="blank"><h2>No match for “${esc(q)}”</h2>${wayOn((m.fixes || []).filter(f => f.kind !== 'words').slice(0, 3).map(f => `<button class="btn small" data-fix="${esc(f.q)}">${esc(f.q)}</button>`).join('') + other(q, part, true) + also.map(inLang).join(''))}`; return; } const one = part === 'zh' ? whole(q, m.hits) : ''; res.innerHTML = `${one}${nm || one ? '' : meant(m.fixes, also)}${part === 'zh' ? `<p class="tot">${one ? '<span>Word by word</span>' : ''}${langBtn()}</p>` : other(q, part, true)}${m.hits.length && !one ? `<ul class="nodes wl">${m.hits.slice(0, 40).map(row).join('')}</ul>` : ''}`; };
    if (!up.length && !lost && !DICT.spelt(q)) { const m = DICT.mend(q, 40, ui.part ? kind : undefined); if (m) mended(m); }
    let r; try { r = await full; } catch { if (t === turn && res.isConnected && !$('.wl', res)) fail(paint); return; }
    if (t !== turn || !res.isConnected) return;
    // a sentence: its words, in their order
    const line = part === 'zh' ? whole(q, r.hits) : '';
    if (line) try { const ids = [...new Set((await DICT.segment(q)).map(x => x.id).filter(i => i >= 0))], hits = await DICT.hitsOf(ids); if (t !== turn || !res.isConnected) return; if (hits.length) { r = { ...r, hits, more: 0, near: [] }; up = []; } } catch { /* what was found stays */ }
    // a handful of words that only begin like this, or none a learner would look for: under them, where nothing moves, what else may have been meant
    const more2 = () => { const rare = !r.hits.some(h => h.level < 8); if (lost || r.hits.length > 12 || !rare && (!DICT.spelt(q) || DICT.whole(q)) || ZH.test(q) || $('.dfix', res)) return; const f = DICT.mend(q, 1, ui.part ? kind : undefined)?.fixes; if (f?.length) res.insertAdjacentHTML('beforeend', meant(f)); };
    // what is already on the screen stays where it is, the rest joins below; only the very word that was typed may still go first
    if (up.length && r.hits.length) {
      const id = h => h.w + h.p, have = new Set(up.map(id)), more = r.hits.filter(h => !have.has(id(h))), first = up.some(h => h.w === q || h.t === q) ? [] : more.filter(h => h.w === q || h.t === q), n = r.hits.length + r.more, ul = $('.wl', res);
      ul.insertAdjacentHTML('afterbegin', first.map(row).join('')); ul.insertAdjacentHTML('beforeend', more.filter(h => !first.includes(h)).map(row).join(''));
      $('.tot span', res).textContent = `${Math.max(n, up.length).toLocaleString()} ${n === 1 ? 'match' : 'matches'}`; more2(); return;
    }
    if (r.hits.length) { res.innerHTML = `${r.kind === 'en' && !DICT.spelt(q) ? meant(DICT.mend(q, 40, ui.part ? kind : undefined)?.fixes) : line}<p class="tot num"><span>${line ? 'Word by word' : `${(r.hits.length + r.more).toLocaleString()} ${r.hits.length + r.more === 1 ? 'match' : 'matches'}`}</span>${alt}</p><ul class="nodes wl">${r.hits.map(row).join('')}</ul>${$('[data-in]', res) || !also.length || ui.part ? '' : alsoIn(also.slice(0, 1))}${r.more ? `<p class="fine dmore">Showing the best ${r.hits.length}. Type more to narrow it down.</p>` : ''}`; more2(); }
    else if (r.near?.length && !lost) mended(DICT.mend(q, 40, ui.part ? kind : undefined) || { fixes: r.fixes || [], hits: r.near });
    else if (nm) res.innerHTML = '';
    else res.innerHTML = `<div class="blank"><h2>No match for “${esc(q)}”</h2>${wayOn(other(q, part, true) + also.map(inLang).join(''))}`;
  };
  // a part chosen by hand stays chosen; the lit one, tapped again, goes back to finding out by itself
  const pin = (p, c = '') => { ui.part = p; ui.lang = c; if (c) used(c); paint(); scrollTo(0, 0); };
  // others: the list of languages opens under it; the first row lets go again and every language is searched
  const languages = async () => { const v = await pickLanguage(box.lastElementChild, { value: ui.lang || ui.seen, first: [{ c: '', n: '', e: 'Any language' }], recent: C.langs }); if (v !== null && box.isConnected) pin(v ? 'xx' : '', v); };
  box.onclick = e => { const b = e.target.closest('[data-part]'); if (b?.dataset.part === 'xx') { e.stopPropagation(); return void languages(); } if (b) { closePick(null); pin(ui.part === b.dataset.part ? '' : b.dataset.part); if (!e.isTrusted || fine || !find.value) find.focus({ preventScroll: true }); } };
  res.onclick = e => { const b = e.target.closest('[data-fix]'), a = e.target.closest('[data-part]'), i = e.target.closest('[data-in]'), l = e.target.closest('[data-lang]'); if (l) return void talkIn(l).then(ok => ok && paint()); if (a?.dataset.part === 'xx') { e.stopPropagation(); scrollTo(0, 0); return void languages(); } const word = (i || a)?.dataset.q; if (word) find.value = word; if (i) return pin('xx', i.dataset.in); if (a) pin(a.dataset.part); if (b) { find.value = b.dataset.fix; paint(); scrollTo(0, 0); } };
  find.oninput = paint;
  find.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const a = $('.wl .go', res); if (a) a.click(); } else if (e.key === 'Escape' && find.value) { find.value = ''; paint(); } };
  $('.clr:not(.ddraw)').onclick = () => { find.value = ''; paint(); find.focus(); };
  // drawn instead of typed: the characters go where typing would put them, and the results stand above the pad
  $('.ddraw').onclick = () => { closePick(null); find.blur(); drawPad($('.ddraw'), c => { find.value = (ZH.test(find.value) ? find.value : '') + c; paint(); scrollTo(0, 0); }); };
  loadHand().catch(() => {}); paint(); if (fine || focus) find.focus({ preventScroll: true }); focus = false;
}

/* ---------- a list: one level, or your words ---------- */
function list(key) {
  const mine = MINE[key], n = +key.slice(2), title = mine ? mine[0] : levelName(n);
  main.innerHTML = `<div class="page subp cl tin cdict">${top(title, { back: '#cloud.dictionary' })}<div class="dbody"><p class="none">Opening…</p></div><i class="tail" aria-hidden="true"></i></div>`;
  const body = $('.dbody'); let from = 0, total = 0, busy = false, words = null;
  const more = async () => {
    if (busy || (from && from >= total)) return; busy = true;
    try {
      let hits;
      await tongue().catch(() => {}); if (mine) { await loadLex().catch(() => {}); words ||= mine[4](); total = words.length; hits = words.slice(from, from + 60).map(asHit); }
      else { const d = await api(), r = await d.browse(n, from, 60); total = r.total; hits = r.hits; }
      if (!body.isConnected) return;
      if (!from) body.innerHTML = total ? `<p class="tot num">${total.toLocaleString()} ${total === 1 ? 'word' : 'words'}${mine ? '' : n === 8 ? ', the most used first' : ', in pinyin order'}</p><ul class="nodes wl"></ul>` : `<div class="blank">${icon(mine[1])}<h2>${mine[2]}</h2><p>${mine[3]}</p><a class="btn small dgo" href="#cloud.dictionary">Search the dictionary</a></div>`; $('.dgo', body)?.addEventListener('click', () => { focus = true; ui.q = ''; });
      $('.wl', body)?.insertAdjacentHTML('beforeend', hits.map(h => row(mine ? h : { ...h, level: 0 })).join(''));   // on a level's own page the level is the title
      from += hits.length || 60;
    } catch { if (!from) fail(more); } finally { busy = false; }
  };
  new IntersectionObserver(es => { if (es[0].isIntersecting) more(); }, { rootMargin: '700px' }).observe($('.tail'));
  more();
}

/* ---------- one word ---------- */
const KIND = { surname: 'surname', name: 'name', variant: 'another way to write', measure: 'measure word', old: 'older use', note: 'note' };
const cardKey = w => courseWord(w)?.k || null;
const inCards = w => { const s = dictSet(false), k = cardKey(w); return !!s && s.items.some(it => k ? it === k : typeof it === 'object' && it.f === w); };
function toggleCard(e) {
  const s = dictSet(true), k = cardKey(e.w), i = s.items.findIndex(it => k ? it === k : typeof it === 'object' && it.f === e.w), on = i < 0;
  if (on) s.items.push(k || { id: 'd' + Date.now().toString(36), f: e.w, p: e.p, m: e.senses.slice(0, 2).map(x => x.g).join('; ') }); else s.items.splice(i, 1);
  s.t = Date.now(); save(); ownCards(); return on;
}
const ownKey = w => { const it = dictSet(false)?.items.find(x => typeof x === 'object' && x.f === w); return it ? '~' + it.id : ''; };
async function word(w) {
  stop();
  main.innerHTML = `<div class="page subp cl tin cword">${top('Dictionary', { back: '#cloud.dictionary', right: starFor(w) })}<div class="dbody"><p class="none">Opening…</p></div></div>`;
  const body = $('.dbody'); let d, e;
  try { d = await api(); [e] = await Promise.all([d.entry(w), tongue().catch(() => {})]); await loadLex().catch(() => {}); } catch { return fail(() => word(w)); }
  if (!body.isConnected) return;
  if (!e) { body.innerHTML = `<div class="blank">${icon('search')}<h2 lang="zh-CN">${esc(w)}</h2><p>This word is not in the dictionary yet.</p><a class="btn small" href="#cloud.dictionary" data-back>Search again</a></div>`; return; }
  looked(e.w);
  const c = courseWord(e.w), card = c && state.cards[c.k], u = c && D.unit[c.u], chars = [...new Set(e.w)].filter(ch => /[\u3400-\u9fff]/.test(ch));
  // a course word also brings its own sentence when the dictionary has none for it
  const senses = e.senses.length ? e.senses : c ? [{ g: c.g, kind: '', t: '', x: [] }] : [];
  if (c?.s && !senses.some(s => s.x?.length)) senses[0] = { ...senses[0], x: [c.s] };
  const put = TALK.c ? await LANG.sentences(TALK.c).catch(() => () => '') : () => ''; if (!body.isConnected) return;
  // the meanings in the language chosen: each word stands with the meaning it belongs to, and one nobody has a word for stays in English
  const L = TALK.t, own = L && e.id >= 0 ? L.says(e.id) : [], mineOf = k => own.filter(x => x.k === k || x.k < 0 && k === 0).slice(0, 6).map(x => x.x).join(', ');
  const sent = s => `<div class="dsent">${say(s.t.join(''), 'Play the sentence')}<div>${zline(s.t, s.p, { cls: 's', mark: s.i >= 0 ? [s.i] : [] })}<p class="en"${put(s.t) ? ` lang="${esc(TALK.c)}" dir="auto"` : ''}>${esc(put(s.t) || s.e)}</p></div></div>`;
  // three meanings with a sentence each; everything else the dictionary has is behind one button
  const FEW = 3, item = (s, k, x) => `<li><p class="dg"${mineOf(k) ? ` lang="${esc(TALK.c)}" dir="auto"` : ''}>${esc(mineOf(k) || s.g)}${s.kind && KIND[s.kind] ? ` <i>${T(KIND[s.kind])}</i>` : ''}${s.t && s.t !== e.t ? ` <i lang="zh-Hant">${esc(s.t)}</i>` : ''}</p>${x.map(sent).join('')}</li>`;
  const later = senses.slice(FEW), spare = senses.slice(0, FEW).flatMap(s => (s.x || []).slice(1, 2)), en = !TALK.c;
  const rest = !later.length && !spare.length ? '' : tuck(!later.length ? en ? 'More sentences' : '+' + spare.length : en ? `${later.length} more ${later.length === 1 ? 'meaning' : 'meanings'}` : `${T('Meanings')} +${later.length}`,
    `${later.length ? `<ol class="dsenses" start="${FEW + 1}" style="counter-reset:s ${FEW}">${later.map((s, k) => item(s, k + FEW, (s.x || []).slice(0, 2))).join('')}</ol>` : ''}${spare.length ? `<div class="dsenses dspare">${spare.map(sent).join('')}</div>` : ''}`, 'dmo');
  body.innerHTML = `<header class="dhead"><p class="dpin">${esc(e.p)}</p><h2 lang="zh-CN" class="${[...e.w].length > 4 ? 'long' : ''}">${esc(e.w)}</h2>
      <div class="dmeta">${lv(e.level)}${e.pos && pos(e.pos) ? `<span>${esc(pos(e.pos))}</span>` : ''}${e.t ? `<span>${T('Traditional')} <b lang="zh-Hant">${esc(e.t)}</b></span>` : ''}</div>
      <div class="says">${say(read1(e.w, e.p))}${slow(read1(e.w, e.p))}${tagChip({ k: c?.k || ownKey(e.w), w: e.w, p: e.p, g: senses.slice(0, 2).map(x => x.g).join('; ') })}</div>
      ${duo([['explorer.' + encodeURIComponent(e.w), 'match', en ? 'Related' : T('What words are related to it?')], ['pronunciation.' + encodeURIComponent(e.w), 'speaking', en ? 'Say it' : T('How do I say it correctly?')]], en ? '' : 'long')}</header>
    <div class="dmh"><h3>${T(senses.length === 1 ? 'Meaning' : 'Meanings')}</h3>${langBtn()}</div>
    <ol class="dsenses${senses.length === 1 ? ' one' : ''}">${senses.slice(0, FEW).map((s, k) => item(s, k, (s.x || []).slice(0, 1))).join('') || '<li><p class="dg">Meaning on its way</p></li>'}</ol>${rest}
    ${e.also?.length ? `<p class="fine dalso">Comes back with a further use at ${e.also.map(levelName).join(', ')}.</p>` : ''}
    ${chars.length > 1 || (chars.length === 1 && e.w.length > 1) ? `<h3>${T('Characters')}</h3><ul class="nodes dchars">${chars.map(ch => { const x = lookup(ch); return `<li><a href="${href(ch)}"><b class="dch" lang="zh-CN">${esc(ch)}</b><span><small>${esc(x.p)}</small>${esc(said(asHit(ch)))}</span>${icon('right')}</a></li>`; }).join('')}</ul>` : ''}
    ${e.others?.length ? `<h3>${T('Also read')}</h3><ul class="nodes wl">${e.others.map(row).join('')}</ul>` : ''}
    ${c && u ? `<p class="fine dfrom">Chapter ${u.i + 1} · ${esc(u.en)}${card ? ` · ${card.due <= Date.now() ? 'due for review' : 'next review in ' + waitLabel(card.due - Date.now())}` : ''}</p>` : ''}`;
  $('[data-lang]', body).onclick = ev => talkIn(ev.currentTarget).then(ok => { if (ok && body.isConnected) word(w); });
  // the one thing to do here, always at the thumb. Once the word is kept the button says so and goes quiet; a tap takes the word out again
  body.insertAdjacentHTML('afterend', '<div class="cbar"><button class="btn wide dcard"></button></div>');
  const b = $('.cword .dcard'), kept = () => { const on = inCards(e.w); b.classList.toggle('main', !on); b.setAttribute('aria-pressed', on); b.innerHTML = `${icon(on ? 'check' : 'cards')}<span>${on ? T('In your flashcards') : T('Add to flashcards')}</span>`; };
  b.onclick = () => { toggleCard({ ...e, senses }); kept(); }; kept();
  addEventListener('yh:tag', function tagged() { if (b.isConnected) kept(); else removeEventListener('yh:tag', tagged); });   // a tag puts a word that is in no lesson among the flashcards
}

export function dictionaryPage(rest = '') {
  let w = rest; try { w = decodeURIComponent(rest); } catch { /* as typed */ }
  if (!w) return home();
  if (MINE[w] || /^lv[1-8]$/.test(w)) return list(w);
  word(w);
}
export const dictCredits = () => api().then(d => d.credits || [], () => []);
export { api as dictApi };
