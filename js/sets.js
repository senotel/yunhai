// The learner's own card sets: words collected from the course and cards they write themselves.
// A set lives in state.sets (saved and synced with everything else); its cards use the same memory schedule as any other card.
import { state, save } from './store.js';
import { icon } from './icons.js';
import { top, ask, snack } from './ui.js';
import { startDeck, modeName, modeSheet } from './deck.js';
import { findWords, openWord } from './pages.js';
import { $, $$, D, main, esc, thumb, seg, openSheet, closeSheet, toast } from './core.js';

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const keyOf = it => typeof it === 'string' ? it : '~' + it.id;
export const liveSets = () => Object.entries(state.sets).filter(([, s]) => s && !s.gone).map(([id, s]) => ({ id, ...s })).sort((a, b) => (a.c || 0) - (b.c || 0));
const touch = s => { s.t = Date.now(); save(); ownCards(); };
// A card of the learner's own looks like a course word to the deck: { k, w front, p pinyin, g meaning }.
export function ownCards() {
  for (const k in D.byKey) if (k[0] === '~') delete D.byKey[k];
  for (const s of Object.values(state.sets)) if (s && !s.gone) for (const it of s.items || []) if (typeof it === 'object') D.byKey['~' + it.id] = { k: '~' + it.id, w: it.f, p: it.p || '', g: it.m || '', pos: '', th: 0, u: '', s: null, own: true };
}
const cardsOf = s => (s.items || []).map(keyOf).filter(k => D.byKey[k]);
const dueOf = s => { const now = Date.now(); return cardsOf(s).filter(k => state.cards[k] && state.cards[k].due <= now); };
const sub = s => { const n = cardsOf(s).length, d = dueOf(s).length; return n ? `${n} card${n === 1 ? '' : 's'}${d ? ` · ${d} due` : ''}` : 'No cards yet'; };
export function newSet(name = '', items = []) { const id = uid(), n = liveSets().length + 1; state.sets[id] = { name: name || `My set ${n}`, c: Date.now(), t: Date.now(), items }; save(); ownCards(); return id; }
export function toggleIn(id, k) { const s = state.sets[id]; if (!s) return false; const i = s.items.indexOf(k), on = i < 0; on ? s.items.push(k) : s.items.splice(i, 1); touch(s); return on; }

/* ---------- on the Cards tab ---------- */
export const setsBlock = () => {
  const ss = liveSets();
  return `<div class="hrow"><h3>Your sets</h3>${ss.length ? `<span class="num">${ss.length}</span>` : ''}</div><ul class="nodes sets">${ss.map(s => `<li><a href="#set.${s.id}"><i class="sq zhsq" lang="zh-CN">${esc([...(D.byKey[cardsOf(s)[0]]?.w || s.name)][0] || '')}</i><span><b>${esc(s.name)}</b><small class="num">${sub(s)}</small></span>${icon('right')}</a></li>`).join('')}
    <li><button class="newset"><i class="sq">${icon('plus')}</i><span><b>New set</b>${ss.length ? '' : '<small>Collect words, or write cards of your own.</small>'}</span></button></li></ul>`;
};
document.addEventListener('click', e => { if (e.target.closest('.newset')) { fresh = newSet(); location.hash = 'set.' + fresh; } });
let fresh = '';

/* ---------- one set ---------- */
const order = s => { const now = Date.now(), ks = cardsOf(s), due = ks.filter(k => state.cards[k]?.due <= now), unseen = ks.filter(k => !state.cards[k]); return [...due, ...unseen, ...ks.filter(k => !due.includes(k) && state.cards[k])]; };
export function setPage(id) {
  const s = state.sets[id];
  if (!s || s.gone) { main.innerHTML = `<div class="page subp">${top('Set', { back: '#cards' })}<div class="blank">${icon('cards')}<h2>This set is gone</h2><p>It may have been deleted on another device.</p><a class="btn small" href="#cards">Back to Cards</a></div></div>`; return; }
  let edit = fresh === id; fresh = '';
  const row = (it, i) => {
    const k = keyOf(it), w = D.byKey[k]; if (!w) return '';
    return `<li data-i="${i}"${w.own && [...w.w].length > 5 ? ' class="longf"' : ''}><button class="rm" aria-label="Remove ${esc(w.w)}">${icon('minus')}</button><button class="go" data-k="${esc(k)}"><span class="wz"><span class="face" lang="zh-CN"><small>${esc(w.p)}</small><b>${esc(w.w)}</b></span></span><span class="g">${esc(w.g)}${w.own ? '<em>Yours</em>' : ''}</span></button><button class="grip" aria-label="Move ${esc(w.w)}. Use the up and down arrow keys.">${icon('grip')}</button></li>`;
  };
  const paint = () => {
    const n = cardsOf(s).length, d = dueOf(s).length, mode = modeName();
    main.innerHTML = `<div class="page subp aset${edit ? ' edit' : ''}">${top(s.name, { back: '#cards', cls: 'bare', right: `<button class="txt tedit">${edit ? 'Done' : 'Edit'}</button>` })}
      ${edit ? `<label class="sname"><span>Name</span><input id="sname" type="text" maxlength="40" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${esc(s.name)}" aria-label="Set name"></label>` : `<h1 class="big">${esc(s.name)}</h1>`}
      ${n ? `<p class="scount num">${sub(s)}</p>` : ''}
      ${edit ? '' : `<div class="sgo"><button class="btn main study" ${n ? '' : 'disabled'}>${d && d < n ? `Review ${d} due` : 'Study'}</button><div>${d && d < n ? `<button class="btn small studyall">Study all ${n}</button>` : ''}<button class="drop smode" aria-label="Mode"><em>${mode}</em>${icon('down')}</button></div></div>`}
      ${n ? `<ul class="nodes wl slist">${s.items.map(row).join('')}</ul>` : `<div class="blank">${icon('cards')}<h2>No cards yet</h2><p>Add words from the course, a whole chapter, or write a card of your own.</p></div>`}
      <button class="btn wide sadd">${icon('plus')}Add cards</button>
      ${edit ? `<button class="btn soft wide sdel">Delete set</button>` : ''}</div>`;
    bind();
  };
  const rename = () => { const el = $('#sname'); if (!el) return; const v = el.value.trim(); if (v && v !== s.name) { s.name = v; touch(s); } };
  const bind = () => {
    $('.tedit').onclick = () => { rename(); edit = !edit; paint(); };
    if ($('#sname')) { const el = $('#sname'); el.onblur = rename; el.onkeydown = e => { if (e.key === 'Enter') { rename(); edit = false; paint(); } }; }
    if ($('.study')) $('.study').onclick = () => { const d = dueOf(s); play(d.length && d.length < cardsOf(s).length ? d : order(s)); };
    if ($('.studyall')) $('.studyall').onclick = () => play(order(s));
    if ($('.smode')) $('.smode').onclick = () => modeSheet(paint);
    $('.sadd').onclick = () => addSheet(id, paint);
    if ($('.sdel')) $('.sdel').onclick = async () => {
      if (!await ask({ title: `Delete “${s.name}”?`, text: 'The set goes. What you remember of its words stays.', yes: 'Delete', danger: true })) return;
      s.gone = true; touch(s); location.hash = 'cards';
      snack('Set deleted', () => { s.gone = false; touch(s); location.hash = 'set.' + id; });
    };
    const list = $('.slist'); if (!list) return;
    list.onclick = e => {
      const li = e.target.closest('li'); if (!li) return; const i = +li.dataset.i, it = s.items[i];
      if (e.target.closest('.rm')) { s.items.splice(i, 1); touch(s); paint(); snack('Card removed', () => { s.items.splice(Math.min(i, s.items.length), 0, it); touch(s); paint(); }); }
      else if (e.target.closest('.go') && !edit) typeof it === 'object' ? ownSheet(id, it, paint) : openWord(it, '', cardsOf(s).filter(k => k[0] !== '~'));
      else if (e.target.closest('.go') && typeof it === 'object') ownSheet(id, it, paint);
    };
    // reorder: drag the grip, or focus it and use the arrow keys
    list.onkeydown = e => {
      const g = e.target.closest('.grip'), d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!g || !d) return; e.preventDefault();
      const i = +g.parentNode.dataset.i, j = i + d; if (j < 0 || j >= s.items.length) return;
      s.items.splice(j, 0, s.items.splice(i, 1)[0]); touch(s); paint(); $(`.slist li[data-i="${j}"] .grip`)?.focus();
    };
    list.onpointerdown = e => {
      const g = e.target.closest('.grip'), li = g?.parentNode; if (!g || !e.isPrimary || e.button) return; e.preventDefault();
      const rows = $$('li', list), from = rows.indexOf(li), h = li.offsetHeight, y0 = e.clientY, tops = rows.map(r => r.offsetTop); let to = from, sy0 = scrollY;
      g.setPointerCapture(e.pointerId); li.classList.add('lift'); list.classList.add('sorting');
      const move = ev => {
        const dy = ev.clientY - y0 + (scrollY - sy0), mid = tops[from] + h / 2 + dy;
        li.style.transform = `translate3d(0,${dy}px,0)`;
        to = rows.reduce((a, r, i) => i !== from && ((i < from && mid < tops[i] + r.offsetHeight / 2) || (i > from && mid > tops[i] + r.offsetHeight / 2)) ? (i < from ? Math.min(a, i) : Math.max(a, i)) : a, from);
        rows.forEach((r, i) => { if (i !== from) r.style.transform = i >= to && i < from ? `translate3d(0,${h}px,0)` : i <= to && i > from ? `translate3d(0,${-h}px,0)` : ''; });
        if (ev.clientY < 90) scrollBy(0, -8); else if (ev.clientY > innerHeight - 110) scrollBy(0, 8);
      };
      const up = ev => {
        g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
        if (ev.type === 'pointerup' && to !== from) { const a = +rows[from].dataset.i, b = +rows[to].dataset.i; s.items.splice(b, 0, s.items.splice(a, 1)[0]); touch(s); }
        paint();
      };
      g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    };
  };
  const play = ks => startDeck(ks, { again: () => play(order(s)) });
  paint();
  if (edit) { const el = $('#sname'); el.focus(); el.select(); }
}

/* ---------- a card of your own ---------- */
function ownSheet(id, it, after) {
  const s = state.sets[id], isNew = !it;
  const sh = openSheet(`<h1 class="mid">${isNew ? 'Your own card' : 'Edit card'}</h1><form class="own" novalidate>
    <label><span>Front</span><input name="f" lang="zh-CN" maxlength="60" autocomplete="off" spellcheck="false" placeholder="The word or phrase" value="${esc(it?.f || '')}"></label>
    <label><span>Pinyin</span><input name="p" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Optional" value="${esc(it?.p || '')}"></label>
    <label><span>Meaning</span><input name="m" maxlength="140" autocomplete="off" placeholder="What it means" value="${esc(it?.m || '')}"></label>
    <button class="btn main wide" disabled>${isNew ? 'Add card' : 'Save'}</button>${isNew ? '' : '<button type="button" class="btn soft wide odel">Delete card</button>'}</form>`, 'ownsheet');
  const f = $('form', sh), ok = () => { $('.btn.main', f).disabled = !(f.f.value.trim() && f.m.value.trim()); }; ok(); f.oninput = ok;
  f.onsubmit = e => {
    e.preventDefault(); if ($('.btn.main', f).disabled) return;
    const v = { f: f.f.value.trim(), p: f.p.value.trim(), m: f.m.value.trim() };
    if (isNew) { s.items.push({ id: uid(), ...v }); touch(s); f.reset(); ok(); f.f.focus(); toast('Card added'); after(); }
    else { Object.assign(it, v); touch(s); closeSheet(); after(); }
  };
  if (!isNew) $('.odel', f).onclick = () => { const i = s.items.indexOf(it); s.items.splice(i, 1); touch(s); closeSheet(); after(); snack('Card deleted', () => { s.items.splice(Math.min(i, s.items.length), 0, it); touch(s); after(); }); };
  if (isNew) f.f.focus();
}

/* ---------- add cards: search the course, take a chapter, or write one ---------- */
let addTab = 'find';
function addSheet(id, after) {
  const s = state.sets[id], has = k => s.items.includes(k);
  const sh = openSheet(`<h1 class="mid">Add cards</h1>${seg('Add from', 'addtab', [['find', 'Search'], ['chap', 'Chapters'], ['own', 'Your own']], addTab)}<div class="addb"></div>`, 'addsheet');
  const body = $('.addb', sh);
  const wrow = w => `<li><button class="go tog" data-k="${esc(w.k)}" aria-pressed="${has(w.k)}"><span class="wz"><span class="face" lang="zh-CN"><small>${esc(w.p)}</small><b>${esc(w.w)}</b></span></span><span class="g">${esc(w.g)}</span><i class="ckm">${icon('check')}</i></button></li>`;
  const show = () => {
    if (addTab === 'own') { body.innerHTML = `<p class="lead2">Write a card for anything the course does not have: a name, a phrase you heard, a word from another book.</p><button class="btn main wide mkown">Write a card</button>`; $('.mkown', body).onclick = () => ownSheet(id, null, after); return; }
    if (addTab === 'chap') {
      body.innerHTML = D.outline.map(o => `<h3>Unit ${o.n} · ${esc(o.en)}</h3><ul class="nodes chaps">${o.units.map(u => { const ws = D.words.filter(w => w.u === u.id), n = ws.filter(w => has(w.k)).length; return `<li><button data-u="${u.id}" aria-pressed="${n === ws.length}">${thumb(u.pic)}<span><b>${esc(u.en)}</b><small class="num">Chapter ${u.i + 1} · ${ws.length} words${n && n < ws.length ? ` · ${n} in the set` : ''}</small></span><i class="ckm">${icon('check')}</i></button></li>`; }).join('')}</ul>`).join('');
      return;
    }
    body.innerHTML = `<label class="search">${icon('search')}<input id="afind" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Character, pinyin or English" aria-label="Search words"></label><ul class="nodes wl ares"></ul><p class="fine ahint"></p>`;
    const find = $('#afind', body), res = $('.ares', body), hint = $('.ahint', body);
    const paint = () => { const q = find.value.trim(), ws = q ? findWords(q).slice(0, 40) : []; res.innerHTML = ws.map(wrow).join(''); res.hidden = !ws.length; hint.textContent = !q ? 'Search all 1,600 words of the course. Tap a word to add it.' : ws.length ? '' : 'No word matches that.'; };
    find.oninput = paint; paint();
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) find.focus();
  };
  show();
  $('.seg', sh).onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== addTab) { addTab = b.dataset.v; show(); } };
  body.onclick = e => {
    const t = e.target.closest('.tog'), c = e.target.closest('[data-u]');
    if (t) { t.setAttribute('aria-pressed', toggleIn(id, t.dataset.k)); after(); }
    if (c) {
      const ks = D.words.filter(w => w.u === c.dataset.u).map(w => w.k), all = ks.every(has);
      if (all) s.items = s.items.filter(it => !ks.includes(it)); else ks.forEach(k => { if (!has(k)) s.items.push(k); });
      touch(s); c.setAttribute('aria-pressed', !all); toast(all ? `${ks.length} words removed` : `${ks.length} words added`); after();
    }
  };
}

/* ---------- from a word's sheet: put it in a set ---------- */
export const addToSetBtn = k => `<div class="toset" data-k="${esc(k)}"><button class="btn small tsopen" aria-expanded="false">${icon('plus')}Add to a set</button><div class="tsets" hidden></div></div>`;
function paintSets(box) {
  const k = box.dataset.k, ss = liveSets();
  $('.tsets', box).innerHTML = `${ss.map(s => `<button class="chip2" data-set="${s.id}" aria-pressed="${s.items.includes(k)}">${icon('check')}${esc(s.name)}</button>`).join('')}<form class="tsnew"><input name="n" maxlength="40" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="New set" aria-label="Name of a new set"><button class="btn small" disabled>Create</button></form>`;
}
document.addEventListener('click', e => {
  const box = e.target.closest('.toset'); if (!box) return;
  if (e.target.closest('.tsopen')) { const el = $('.tsets', box), open = el.hidden; el.hidden = !open; $('.tsopen', box).setAttribute('aria-expanded', open); if (open) paintSets(box); return; }
  const c = e.target.closest('[data-set]'); if (c) { const on = toggleIn(c.dataset.set, box.dataset.k); c.setAttribute('aria-pressed', on); toast(on ? `Added to ${state.sets[c.dataset.set].name}` : `Removed from ${state.sets[c.dataset.set].name}`); }
});
document.addEventListener('input', e => { const f = e.target.closest('.tsnew'); if (f) $('button', f).disabled = !f.n.value.trim(); });
document.addEventListener('submit', e => {
  const f = e.target.closest('.tsnew'); if (!f) return; e.preventDefault(); const name = f.n.value.trim(); if (!name) return;
  const box = f.closest('.toset'); newSet(name, [box.dataset.k]); paintSets(box); toast(`Added to ${name}`);
});
