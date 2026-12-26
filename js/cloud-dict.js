// Cloud's Dictionary: instant search, the levels to browse, and a page for every word.
// Routes: #cloud.dictionary, .dictionary.lv<N> (one level), .dictionary.starred / .known / .new (your words), .dictionary.<word>
// It reads js/dictionary.js; while that is not answering, js/cloud-dictfb.js gives the same answers from Cloud's own word list.
// Everything the old Words tab did lives here: search, stars, met and new words, your recent look-ups, a word's sentences and characters.
import * as DICT from './dictionary.js';
import { exact } from './find.js';
import { state, save } from './store.js';
import { stop, read1 } from './audio.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { waitLabel } from './srs.js';
import { liveSets, newSet, ownCards } from './sets.js';
import { $, $$, D, main, esc, say, slow, pos, toast, openSheet, glide } from './core.js';
import { C, flag, setFlag, looked } from './cloud-store.js';
import { loadLex, levelName } from './cloud-lex.js';
import { make } from './cloud-dictfb.js';
import { number, pieces } from './numbers.js';
import { zline, lv, lookup, starFor, isStar, isKnown, courseWord } from './cloud-ui.js';

let P = null;
const api = () => P ||= (async () => {
  if (typeof DICT.search === 'function') { try { await DICT.ready?.(); return DICT; } catch { /* its files are not here yet */ } }
  return make(await loadLex());
})().catch(e => { P = null; throw e; });
const href = w => '#cloud.dictionary.' + encodeURIComponent(w);
const row = h => `<li><a class="go" href="${href(h.w)}"><span class="wz"><span class="face" lang="zh-CN"><small>${esc(h.p)}</small><b>${esc(h.w)}</b></span></span><span class="g">${esc(h.g)}</span>${lv(h.level < 8 ? h.level : 0)}</a>${starFor(h.w)}</li>`;
const asHit = w => { const x = lookup(w); return { w, p: x.p, g: x.g, level: x.lv }; };
const fail = again => { const b = $('.dres') || $('.dbody'); if (!b) return; b.innerHTML = '<div class="card tfail"><p>The dictionary did not load. Check your connection.</p><button class="btn main small">Try again</button></div>'; $('button', b).onclick = again; };

// corrections: a tap puts one in the search field
const meant = fixes => `<p class="dfix"><span>Did you mean</span>${(fixes || []).filter(f => f.kind !== 'words').map(f => `<button class="btn small" data-fix="${esc(f.q)}">${esc(f.q)}</button>`).join('')}</p>`;

// a number, a price, a time: how it is said, above whatever else is found. Nothing to choose, it is simply recognized
const count = q => {
  const r = number(q); if (!r) return ''; const line = (zh, cls = '') => `<span class="nmz${cls}" lang="zh-CN">${pieces(zh).map(([t, p]) => `<span><small>${esc(p)}</small><b>${esc(t)}</b></span>`).join('')}</span>`;
  return `<section class="nmc" data-long="${[...r.zh].length > 60 ? 2 : [...r.zh].length > 11 ? 1 : 0}"><p class="nmn num">${esc(r.n)}</p>${line(r.zh)}${r.cut ? `<p class="nmk num">${r.cut.map(([d, u]) => `<span>${d}<b lang="zh-CN">${u}</b></span>`).join('')}</p>` : ''}<div class="says">${say('#' + r.zh)}${slow('#' + r.zh)}</div>${r.also.map(([t, z]) => `<div class="nma"><small>${esc(t)}</small>${line(z, ' s')}${say('#' + z)}</div>`).join('')}</section>`;
};

/* ---------- your words ---------- */
const MINE = {
  starred: ['Starred', 'star', 'No starred words yet', 'Tap the star beside any word to keep it here.', () => [...D.words.filter(w => state.stars[w.k]?.on).map(w => w.w), ...Object.keys(C.stars)]],
  known: ['Words you know', 'yes', 'No known words yet', 'Words join this list as you meet them in lessons, or when you mark one as known.', () => [...new Set([...Object.keys(C.known), ...D.words.filter(w => !w.own && state.cards[w.k]).map(w => w.w)])]],
  new: ['Course words to meet', 'learn', 'Every course word met', 'Cards will keep them fresh.', () => D.words.filter(w => !w.own && !state.cards[w.k]).map(w => w.w)]
};

/* ---------- home: search, your words, levels ---------- */
// Three parts: characters, pinyin, English, each named in what is typed there. Left alone, the lens goes to the part that fits what is being
// typed; a tap keeps to one part (a second tap lets go of it again). Characters are always looked up as characters.
const ui = { q: '', part: '' }, PARTS = [['zh', '<span lang="zh-CN">汉字</span>', '你好'], ['pinyin', 'pīnyīn', 'nihao'], ['en', 'English', 'hello']];
const ZH = /[\u3400-\u9fff]/, ANY = PARTS.map(p => p[2]).join(' · ');
function home() {
  main.innerHTML = `<div class="page subp cl tin cdict">${top('Dictionary', { back: '#cloud' })}
    <label class="search">${icon('search')}<input id="dfind" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${ANY}" aria-label="Search the dictionary" value="${esc(ui.q)}"><button class="clr ib" type="button" aria-label="Clear search" hidden>${icon('x')}</button></label>
    <div class="seg dparts" role="group" aria-label="Search in" style="--n:3;--i:0" data-none>${PARTS.map(([v, t]) => `<button data-part="${v}" aria-pressed="false">${t}</button>`).join('')}</div>
    <div class="dnum" aria-live="polite"></div><div class="dres" aria-live="polite"></div></div>`;
  const find = $('#dfind'), res = $('.dres'), fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const idle = d => {
    const rec = C.recent.slice(0, 8), n = k => MINE[k][4]().length;
    res.innerHTML = `${rec.length ? `<div class="starts"><span>Recent</span>${rec.map(w => `<a href="${href(w)}" lang="zh-CN">${esc(w)}</a>`).join('')}</div>` : ''}
      <h3>Your words</h3><ul class="nodes">${Object.entries(MINE).map(([k, [name, ic]]) => `<li><a href="#cloud.dictionary.${k}"><i class="sq">${icon(ic)}</i><span><b>${name}</b></span><em class="n">${n(k).toLocaleString()}</em>${icon('right')}</a></li>`).join('')}</ul>
      <h3>Browse by level</h3><ul class="nodes dlv">${d.LEVELS.map(l => `<li><a href="#cloud.dictionary.lv${l.n}"><span><b>${l.name}</b></span><em class="n">${l.count ? l.count.toLocaleString() + ' words' : ''}</em>${icon('right')}</a></li>`).join('')}</ul>
      ${(d.credits || []).length ? `<button class="dcred">${d.credits.length > 1 ? 'Sources: CC-CEDICT, Wiktionary, Tatoeba and the Yunhai course' : 'Sources: the HSK syllabus and CC-CEDICT'}</button>` : ''}`;
    const cr = $('.dcred', res); if (cr) cr.onclick = () => openSheet(`<h1 class="mid">Sources</h1>${d.credits.map(c => `<p class="fine dcredl">${esc(c)}</p>`).join('')}`, 'csheet');
  };
  let turn = 0;
  const box = $('.dparts'), light = p => { const i = PARTS.findIndex(x => x[0] === p); box.toggleAttribute('data-none', i < 0); if (i >= 0) glide(box, i); [...box.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
  const partOf = q => !q ? ui.part : ZH.test(q) ? 'zh' : ui.part && ui.part !== 'zh' ? ui.part : DICT.kinds?.(q)?.guess || '';
  // the same letters may be a word in the other part too: one tap away
  const other = (q, p, none) => { const o = { pinyin: 'en', en: 'pinyin' }[p], k = o && DICT.kinds?.(q)?.[o]; return k === 2 || none && k ? `<button class="btn small dalt" data-part="${o}">“${esc(q)}” in ${o === 'en' ? 'English' : 'pinyin'}</button>` : ''; };
  const paint = async () => {
    const q = find.value.trim(); ui.q = find.value; $('.clr').hidden = !q; const t = ++turn, part = partOf(q), kind = part === 'zh' ? undefined : part || undefined; light(part); find.placeholder = PARTS.find(p => p[0] === ui.part)?.[2] || ANY; const alt = other(q, part), lost = kind && DICT.kinds?.(q)?.[kind === 'en' ? 'pinyin' : 'en'] === 2;   // a word of the other part, not a mistake
    // the commonest words answer at once; the whole dictionary replaces them when it takes longer than a blink
    if (!q) { DICT.core().then(() => { if (t === turn && res.isConnected) idle(DICT); }).catch(() => {}); return void api().then(d => { if (d !== DICT && t === turn && res.isConnected) idle(d); }, () => { if (t === turn && res.isConnected) fail(paint); }); }
    const nm = count(q), nb = $('.dnum'); if (nb.innerHTML || nm) nb.innerHTML = nm; if (nm && !ZH.test(q)) { res.innerHTML = ''; light(''); return; }
    // while someone types, only the quick answer; the full one once the typing rests
    const full = new Promise(r => setTimeout(r, DICT.quick(q, 40, kind)?.length ? 120 : 0)).then(() => t === turn ? api().then(d => d.search(q, { limit: 40, kind })) : new Promise(() => {})); let done = false, up = []; full.then(() => { done = true; }, () => {});
    const soon = () => { if (done || t !== turn || !res.isConnected) return; const h = DICT.quick(q, 40, kind) || exact(q).slice(0, 40).map(w => ({ w: w.w, p: w.p, g: w.g, level: 5 })); if (!h?.length) return;
      // what fits on the screen now, the rest a moment later
      up = h.slice(0, 12); res.innerHTML = `<p class="tot num"><span>&nbsp;</span>${alt}</p><ul class="nodes wl">${up.map(row).join('')}</ul>`;
      if (h.length > 12) setTimeout(() => { if (t !== turn || done || !res.isConnected) return; up = h; $('.wl', res)?.insertAdjacentHTML('beforeend', h.slice(12).map(row).join('')); }, 60);
    };
    soon(); if (!DICT.quick(q, 1, kind)) DICT.core().then(soon, () => {});
    // nothing begins like this: what was probably meant is there just as fast, with the words it finds
    const mended = m => { res.innerHTML = `${nm ? '' : meant(m.fixes)}${other(q, part, true)}${m.hits.length ? `<ul class="nodes wl">${m.hits.slice(0, 40).map(row).join('')}</ul>` : ''}`; };
    if (!up.length && !lost && !DICT.spelt(q)) { const m = DICT.mend(q, 40, ui.part ? kind : undefined); if (m) mended(m); }
    let r; try { r = await full; } catch { if (t === turn && res.isConnected && !$('.wl', res)) fail(paint); return; }
    if (t !== turn || !res.isConnected) return;
    // a handful of words that only begin like this: under them, where nothing moves, what else may have been meant
    const more2 = () => { if (lost || r.hits.length > 12 || !DICT.spelt(q) || DICT.whole(q) || $('.dfix', res)) return; const f = DICT.mend(q, 1, ui.part ? kind : undefined)?.fixes; if (f?.length) res.insertAdjacentHTML('beforeend', meant(f)); };
    // what is already on the screen stays where it is, the rest joins below; only the very word that was typed may still go first
    if (up.length && r.hits.length) {
      const id = h => h.w + h.p, have = new Set(up.map(id)), more = r.hits.filter(h => !have.has(id(h))), first = more.filter(h => h.w === q || h.t === q), n = r.hits.length + r.more, ul = $('.wl', res);
      ul.insertAdjacentHTML('afterbegin', first.map(row).join('')); ul.insertAdjacentHTML('beforeend', more.filter(h => !first.includes(h)).map(row).join(''));
      $('.tot span', res).textContent = `${Math.max(n, up.length).toLocaleString()} ${n === 1 ? 'match' : 'matches'}`; more2(); return;
    }
    if (r.hits.length) { res.innerHTML = `${r.kind === 'en' && !DICT.spelt(q) ? meant(DICT.mend(q, 40, ui.part ? kind : undefined)?.fixes) : ''}<p class="tot num"><span>${(r.hits.length + r.more).toLocaleString()} ${r.hits.length + r.more === 1 ? 'match' : 'matches'}</span>${alt}</p><ul class="nodes wl">${r.hits.map(row).join('')}</ul>${r.more ? `<p class="fine dmore">Showing the best ${r.hits.length}. Type more to narrow it down.</p>` : ''}`; more2(); }
    else if (r.near?.length && !lost) mended(DICT.mend(q, 40, ui.part ? kind : undefined) || { fixes: r.fixes || [], hits: r.near });
    else if (nm) res.innerHTML = '';
    else res.innerHTML = `<div class="blank"><h2>No match for “${esc(q)}”</h2>${other(q, part, true)}<a class="btn small" href="#cloud.translate">Translate it</a></div>`;
  };
  // a part chosen by hand stays chosen; the lit one, tapped again, goes back to finding out by itself
  const keep = p => { ui.part = p; paint(); scrollTo(0, 0); };
  box.onclick = e => { const b = e.target.closest('[data-part]'); if (b) { keep(ui.part === b.dataset.part ? '' : b.dataset.part); if (!e.isTrusted || fine || !find.value) find.focus({ preventScroll: true }); } };
  res.onclick = e => { const b = e.target.closest('[data-fix]'), a = e.target.closest('[data-part]'); if (a) keep(a.dataset.part); if (b) { find.value = b.dataset.fix; paint(); scrollTo(0, 0); } };
  find.oninput = paint;
  find.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const a = $('.wl .go', res); if (a) a.click(); } else if (e.key === 'Escape' && find.value) { find.value = ''; paint(); } };
  $('.clr').onclick = () => { find.value = ''; paint(); find.focus(); };
  paint(); if (fine) find.focus({ preventScroll: true });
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
      if (mine) { await loadLex().catch(() => {}); words ||= mine[4](); total = words.length; hits = words.slice(from, from + 60).map(asHit); }
      else { const d = await api(), r = await d.browse(n, from, 60); total = r.total; hits = r.hits; }
      if (!body.isConnected) return;
      if (!from) body.innerHTML = total ? `<p class="tot num">${total.toLocaleString()} ${total === 1 ? 'word' : 'words'}${mine ? '' : n === 8 ? ', the most used first' : ', in pinyin order'}</p><ul class="nodes wl"></ul>` : `<div class="blank">${icon(mine[1])}<h2>${mine[2]}</h2><p>${mine[3]}</p></div>`;
      $('.wl', body)?.insertAdjacentHTML('beforeend', hits.map(row).join('')); from += hits.length || 60;
    } catch { if (!from) fail(more); } finally { busy = false; }
  };
  new IntersectionObserver(es => { if (es[0].isIntersecting) more(); }, { rootMargin: '700px' }).observe($('.tail'));
  more();
}

/* ---------- one word ---------- */
const KIND = { surname: 'surname', name: 'name', variant: 'another way to write', measure: 'measure word', old: 'older use', note: 'note' };
// flashcards: every word added from the dictionary goes to one set of the learner's own, made the first time it is needed
const dictSet = make => { const s = liveSets().find(x => x.src === 'cloud'); if (s || !make) return s ? state.sets[s.id] : null; const id = newSet('From the dictionary'); state.sets[id].src = 'cloud'; return state.sets[id]; };
const cardKey = w => courseWord(w)?.k || null;
const inCards = w => { const s = dictSet(false), k = cardKey(w); return !!s && s.items.some(it => k ? it === k : typeof it === 'object' && it.f === w); };
function toggleCard(e) {
  const s = dictSet(true), k = cardKey(e.w), i = s.items.findIndex(it => k ? it === k : typeof it === 'object' && it.f === e.w), on = i < 0;
  if (on) s.items.push(k || { id: 'd' + Date.now().toString(36), f: e.w, p: e.p, m: e.senses.slice(0, 2).map(x => x.g).join('; ') }); else s.items.splice(i, 1);
  s.t = Date.now(); save(); ownCards(); return on;
}
async function word(w) {
  stop();
  main.innerHTML = `<div class="page subp cl tin cword">${top('Dictionary', { back: '#cloud.dictionary', right: starFor(w) })}<div class="dbody"><p class="none">Opening…</p></div></div>`;
  const body = $('.dbody'); let d, e;
  try { d = await api(); e = await d.entry(w); await loadLex().catch(() => {}); } catch { return fail(() => word(w)); }
  if (!body.isConnected) return;
  if (!e) { body.innerHTML = `<div class="blank">${icon('search')}<h2 lang="zh-CN">${esc(w)}</h2><p>This word is not in the dictionary yet.</p><a class="btn small" href="#cloud.dictionary" data-back>Search again</a></div>`; return; }
  looked(e.w);
  const c = courseWord(e.w), card = c && state.cards[c.k], u = c && D.unit[c.u], known = isKnown(e.w), chars = [...new Set(e.w)].filter(ch => /[\u3400-\u9fff]/.test(ch));
  // a course word also brings its own sentence when the dictionary has none for it
  const senses = e.senses.length ? e.senses : c ? [{ g: c.g, kind: '', t: '', x: [] }] : [];
  if (c?.s && !senses.some(s => s.x?.length)) senses[0] = { ...senses[0], x: [c.s] };
  const sent = s => `<div class="dsent">${say(s.t.join(''), 'Play the sentence')}<div>${zline(s.t, s.p, { cls: 's', mark: s.i >= 0 ? [s.i] : [] })}<p class="en">${esc(s.e)}</p></div></div>`;
  body.innerHTML = `<header class="dhead"><p class="dpin">${esc(e.p)}</p><h2 lang="zh-CN" class="${[...e.w].length > 4 ? 'long' : ''}">${esc(e.w)}</h2>
      <div class="dmeta">${lv(e.level)}${e.pos && pos(e.pos) ? `<span>${esc(pos(e.pos))}</span>` : ''}${e.t ? `<span>Traditional <b lang="zh-Hant">${esc(e.t)}</b></span>` : ''}</div>
      <div class="says">${say(read1(e.w, e.p))}${slow(read1(e.w, e.p))}</div></header>
    <h3>${senses.length === 1 ? 'Meaning' : 'Meanings'}</h3>
    <ol class="dsenses${senses.length === 1 ? ' one' : ''}">${senses.map(s => `<li><p class="dg">${esc(s.g)}${s.kind && KIND[s.kind] ? ` <i>${KIND[s.kind]}</i>` : ''}${s.t && s.t !== e.t ? ` <i lang="zh-Hant">${esc(s.t)}</i>` : ''}</p>${(s.x || []).slice(0, 2).map(sent).join('')}</li>`).join('') || '<li><p class="dg">Meaning on its way</p></li>'}</ol>
    ${e.also?.length ? `<p class="fine dalso">Comes back with a further use at ${e.also.map(levelName).join(', ')}.</p>` : ''}
    <div class="dacts"><button class="btn small dcard" aria-pressed="${inCards(e.w)}">${icon('cards')}<span>${inCards(e.w) ? 'In your flashcards' : 'Add to flashcards'}</span></button>
      <button class="btn small dknow" aria-pressed="${known}" ${card ? 'disabled' : ''}>${icon('yes')}<span>${card ? 'Known from your lessons' : known ? 'You know this word' : 'I know this word'}</span></button></div>
    ${chars.length > 1 || (chars.length === 1 && e.w.length > 1) ? `<h3>Characters</h3><ul class="nodes dchars">${chars.map(ch => { const x = lookup(ch); return `<li><a href="${href(ch)}"><b class="dch" lang="zh-CN">${esc(ch)}</b><span><small>${esc(x.p)}</small>${esc(x.g || '')}</span>${icon('right')}</a></li>`; }).join('')}</ul>` : ''}
    ${e.others?.length ? `<h3>Also read</h3><ul class="nodes wl">${e.others.map(row).join('')}</ul>` : ''}
    <ul class="nodes dlinks"><li><a href="#cloud.explorer.${encodeURIComponent(e.w)}"><span><b>What words are related to it?</b></span>${icon('right')}</a></li><li><a href="#cloud.pronunciation.${encodeURIComponent(e.w)}"><span><b>How do I say it correctly?</b></span>${icon('right')}</a></li></ul>
    ${c && u ? `<p class="fine dfrom">Chapter ${u.i + 1} · ${esc(u.en)}${card ? ` · ${card.due <= Date.now() ? 'due for review' : 'next review in ' + waitLabel(card.due - Date.now())}` : ''}</p>` : ''}`;
  $('.dcard', body).onclick = ev => { const b = ev.currentTarget, on = toggleCard({ ...e, senses }); b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? 'In your flashcards' : 'Add to flashcards'; toast(on ? 'Added to your flashcards' : 'Removed from your flashcards'); };
  $('.dknow', body).onclick = ev => { const b = ev.currentTarget, on = !flag('known', e.w); setFlag('known', e.w, on); b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? 'You know this word' : 'I know this word'; toast(on ? 'Added to the words you know' : 'Removed from the words you know'); };
}

export function dictionaryPage(rest = '') {
  let w = rest; try { w = decodeURIComponent(rest); } catch { /* as typed */ }
  if (!w) return home();
  if (MINE[w] || /^lv[1-8]$/.test(w)) return list(w);
  word(w);
}
export const dictCredits = () => api().then(d => d.credits || [], () => []);
export { api as dictApi };
