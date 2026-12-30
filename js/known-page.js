// "Words I already know" (#progress.known): two ways to add them. Search: type Chinese, pinyin or English, tap as many words as you like,
// add them together. Paste: any list in any layout is sorted into words while you look (js/wordlist.js); every word can be tapped off, and
// what was not understood is shown, never dropped.
import { K, isKnown, setKnown, setLevel, keepKnown } from './activity.js';
import { icon } from './icons.js';
import { top, snack, hideSnack } from './ui.js';
import { $, $$, D, main, esc } from './core.js';
import { sortWords } from './wordlist.js';
import { search, quick, ready, isWord, plain } from './dictionary.js';
import { exact } from './find.js';

const plural = n => `${n.toLocaleString()} word${n === 1 ? '' : 's'}`;
let way = 's';
/** @param {{ LV: string[][], hsk: () => Promise<any>, vocab: () => {total: number} }} from the Progress tab */
export function knownPage({ LV, hsk, vocab }) {
  let H = null, q = '', turn = 0, hits = [], text = '', found = null, dict = false;
  const pick = new Map(), off = new Set(), on = w => isKnown(K, w, H?.level), lv = w => H?.level.get(w) || '';
  main.innerHTML = `<div class="page subp pkp">${top('Words I already know', { back: '#progress' })}
    <p class="pk-sum num" aria-live="polite"></p>
    <div class="seg pk-way" role="group" aria-label="How to add" style="--n:2;--i:${way === 's' ? 0 : 1}"><button data-v="s" aria-pressed="${way === 's'}">${icon('search')}Search</button><button data-v="p" aria-pressed="${way === 'p'}">${icon('copy')}Paste a list</button></div>
    <section class="pk-s"${way === 's' ? '' : ' hidden'}><label class="search pk-find">${icon('search')}<input type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Chinese, pinyin or English" aria-label="Find words"><button class="clr ib" type="button" aria-label="Clear search" hidden>${icon('x')}</button></label>
      <ul class="nodes pk-res" hidden></ul><div class="pk-all"><h3>A whole level</h3><ul class="nodes pk-lv"></ul></div></section>
    <section class="pk-p"${way === 'p' ? '' : ' hidden'}><div class="card pk-paste"><textarea rows="5" placeholder="Paste your Chinese words here" aria-label="Paste your list" lang="zh-CN" spellcheck="false"></textarea></div><div class="pk-out" aria-live="polite"></div></section>
    <footer class="pk-bar" hidden><div class="pk-chips"></div><button class="btn main wide"></button></footer></div>`;
  const root = $('.pkp'), res = $('.pk-res'), bar = $('.pk-bar'), go = $('.pk-bar>.btn'), out = $('.pk-out'), ta = $('.pk-paste textarea'), inp = $('.pk-find input');
  const sum = () => { if (!root.isConnected) return; /* left before the word list came */ $('.pk-sum').innerHTML = `<b>${vocab().total.toLocaleString()}</b> known`; };
  const levels = () => { if (!root.isConnected) return; const per = vocab().per; $('.pk-lv').innerHTML = H ? LV.map(([l, name], i) => { const { n, of } = per[i]; return `<li><button data-lv="${l}" role="switch" aria-checked="${(K.lv[l] || 0) > 0}"><span><b>${name}</b><small class="num">${n && n < of ? `${n.toLocaleString()} of ` : ''}${plural(of)}</small></span><i class="switch"></i></button></li>`; }).join('') : ''; };
  const chosen = () => way === 's' ? [...pick.keys()] : found ? [...found.words, ...found.own].filter(w => !off.has(w) && !on(w)) : [];
  // the bar: what is chosen, and the one button that adds it
  const chip = (w, x) => `<button class="pk-chip" data-c="${esc(w)}" lang="zh-CN" aria-label="Leave out ${esc(w)}">${esc(w)}${x ? icon('x') : ''}</button>`;
  const paintBar = () => { const n = chosen().length; bar.hidden = !n; root.classList.toggle('has', !!n); if (!n) return; hideSnack(); go.textContent = `Add ${plural(n)}`; const c = $('.pk-chips'); c.hidden = way !== 's'; if (way === 's') { c.innerHTML = [...pick.keys()].map(w => chip(w, true)).join(''); c.scrollLeft = c.scrollWidth; } };
  /* search */
  const rowOf = r => { const k = on(r.w), l = lv(r.w); return `<li><button data-w="${esc(r.w)}" role="checkbox" aria-checked="${pick.has(r.w)}"${k ? ' class="had"' : ''}><span class="face"><small>${esc(r.p)}</small><b lang="zh-CN">${esc(r.w)}</b></span><em>${esc(r.g || '')}</em><small class="pk-l num">${k ? 'Known' : l ? 'HSK ' + l.replace('-', ' to ') : ''}</small><i class="pk-tick">${icon('check')}</i></button></li>`; };
  const paintRes = () => { res.hidden = !q.trim(); $('.pk-all').hidden = !!q.trim(); res.innerHTML = hits.length ? hits.map(rowOf).join('') : '<li class="none">No match</li>'; };
  const find = async () => {
    const mine = ++turn, s = q.trim(); if (!s) { hits = []; return paintRes(); }
    // several words typed or pasted here belong in the list view
    // the course's words answer at once, the whole dictionary a moment later the first time
    const up = quick(s, 30) || exact(s).slice(0, 30).map(w => ({ w: w.w, p: w.p, g: w.g })); if (up.length) { hits = up; paintRes(); res.scrollTop = 0; }
    const r = await search(s, { limit: 40 }).catch(() => null); if (mine !== turn || !res.isConnected) return;
    const seen = new Set(); hits = [...up, ...(r?.hits.length ? r.hits : up.length ? [] : r?.near || [])].filter(h => !seen.has(h.w) && seen.add(h.w));
    if (/^[\u3400-\u9fff]{1,8}$/.test(s) && !hits.some(h => h.w === plain(s))) hits.unshift({ w: s, p: '', g: '' });
    paintRes(); if (!up.length) res.scrollTop = 0;
  };
  const clr = $('.pk-find .clr'); inp.oninput = () => { q = inp.value; clr.hidden = !q; find(); }; clr.onclick = () => { inp.value = q = ''; clr.hidden = true; find(); inp.focus(); };
  res.onclick = e => {
    const b = e.target.closest('[data-w]'); if (!b) return; const w = b.dataset.w;
    if (on(w)) return snack(`${w} is in your list`, () => { setKnown(K, w, false); save(); paintRes(); }, 'Take out');
    pick.has(w) ? pick.delete(w) : pick.set(w, 1); b.setAttribute('aria-checked', pick.has(w)); navigator.vibrate?.(8); paintBar();
  };
  $('.pk-chips').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; pick.delete(b.dataset.c); $$('[data-w]', res).find(x => x.dataset.w === b.dataset.c)?.setAttribute('aria-checked', false); paintBar(); };
  /* paste */
  const part = (name, ws) => ws.length ? `<h3>${name}<small class="num">${ws.length.toLocaleString()}</small></h3><div class="pk-set">${ws.map(w => `<button class="pk-w" data-t="${esc(w)}" aria-pressed="${!off.has(w)}" lang="zh-CN">${esc(w)}</button>`).join('')}</div>` : '';
  const sort = () => {
    text = ta.value; if (!text.trim()) { found = null; out.innerHTML = ''; return paintBar(); }
    const has = w => !!H?.level.has(w) || !!D.byWord[w], wide = w => has(w) || dict && isWord(w), r = sortWords(text, wide, dict ? plain : undefined, has);
    // a word on no list stays out until it is tapped: it may be a typing slip
    for (const w of r.own) if (!found?.own.includes(w)) off.add(w); found = r;
    const cut = new Set(r.cut), had = r.words.filter(on), fresh = r.words.filter(w => !on(w));
    out.innerHTML = part('Found', fresh.filter(w => !cut.has(w))) + part('Written together, please check', fresh.filter(w => cut.has(w))) + part('Not in the dictionary, tap to keep', r.own.filter(w => !on(w)))
      + (r.lost.length ? `<h3>Not read</h3><p class="pk-lost">${r.lost.slice(0, 60).map(esc).join('  ')}${r.lost.length > 60 ? ' …' : ''}</p>` : '') + (had.length ? `<h3>Already known<small class="num">${had.length.toLocaleString()}</small></h3>` : '');
    paintBar();
  };
  let due = 0; ta.oninput = () => { clearTimeout(due); due = setTimeout(sort, 40); };
  out.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; const w = b.dataset.t; off.has(w) ? off.delete(w) : off.add(w); b.setAttribute('aria-pressed', !off.has(w)); paintBar(); };
  /* both */
  const save = () => { keepKnown(); sum(); levels(); };
  go.onclick = () => {
    const ws = chosen(), now = Date.now(), was = new Map(ws.map(w => [w, K.w[w]])); for (const w of ws) setKnown(K, w, true, now);
    const old = ta.value; pick.clear(); if (way === 'p') { ta.value = ''; off.clear(); found = null; out.innerHTML = ''; }
    save(); paintRes(); paintBar();
    snack(`${plural(ws.length)} added`, () => { for (const w of ws) setKnown(K, w, false); if (way === 'p') { ta.value = old; sort(); } save(); paintRes(); paintBar(); });
  };
  $('.pk-way').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; way = b.dataset.v; $('.pk-s').hidden = way !== 's'; $('.pk-p').hidden = way !== 'p'; paintBar(); };
  $('.pk-lv').onclick = e => {
    const b = e.target.closest('[data-lv]'); if (!b || !H) return; const l = b.dataset.lv, to = !((K.lv[l] || 0) > 0), was = JSON.stringify(K);
    setLevel(K, l, to, H.by[l]); save(); navigator.vibrate?.(8);
    snack(to ? `${plural(H.by[l].length)} added` : `${LV.find(x => x[0] === l)[1]} taken out`, () => { const o = JSON.parse(was); K.w = o.w; K.lv = o.lv; K.lv[l] = (to ? -1 : 1) * Date.now(); save(); });
  };
  sum(); hsk().then(h => { H = h; if (!root.isConnected) return; sum(); levels(); if (text) sort(); paintRes(); }, () => { if (root.isConnected) $('.pk-lv').innerHTML = '<li class="none">The word list did not load. Open this page again.</li>'; });
  ready().then(() => { dict = true; if (root.isConnected && text) sort(); }).catch(() => {});
}
