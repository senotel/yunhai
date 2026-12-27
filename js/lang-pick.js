// Choosing a language: a drop-down of clear glass under the button that asked. About five languages show, every other one is a flick or a few
// letters away. Hold, and a lens lifts off the list and slides under the finger; let go on a language and it is chosen (js/pickers.js slideList).
import { slideList } from './pickers.js';
import { list, fold } from './langs.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { esc, $, $$ } from './core.js';

// A language's name, always whole: the longest of its names that has room, a little smaller before a shorter one, and never cut
const bare = s => (s || '').replace(/\s*[(（].*$/, '').trim(), pen = globalThis.document?.createElement('canvas').getContext('2d');
export const wholeName = l => bare(l.n || l.e) || l.e;
export function fitName(el, l, room) {
  const f = getComputedStyle(el), wide = (t, z) => { el.style.fontSize = z + 'px'; el.textContent = t; return el.scrollWidth <= room && (!pen || (pen.font = `${f.fontWeight} ${z}px ${f.fontFamily}`, pen.measureText(t).width <= room)); };
  const n = bare(l.n), names = [n, n.split(' ').at(-1).length > 3 && /^bahasa /i.test(n) ? n.split(' ').at(-1) : '', bare(l.e), n.split(' ')[0], bare(l.e).split(' ')[0], l.s, l.c].filter(Boolean);
  el.lang = l.c; for (const t of names) for (const z of [15, 14, 13]) if (wide(t, z)) return t;
  wide(l.c, 13); return l.c;
}

let open = null;
export const closePick = v => open?.(v);
// first: [{ c, n, e }] rows above the languages (Any language, English). recent: codes used lately. Resolves to a code, or null
export function pickLanguage(from, { value = '', first = [], recent = [] } = {}) {
  if (open) { const same = open.from === from; open(null); if (same) return Promise.resolve(null); }
  return new Promise(resolve => {
    const box = document.createElement('div'); box.className = 'lgp'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Choose a language');
    box.innerHTML = `<label class="search lgs">${icon('search')}<input type="search" inputmode="search" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Search languages" aria-label="Search languages"></label><div class="lgl" role="listbox" aria-label="Languages"></div>`;
    from.closest('.page').append(box); from.setAttribute('aria-expanded', 'true');
    const place = () => { const p = box.offsetParent.getBoundingClientRect(), r = from.getBoundingClientRect(), g = (from.closest('.seg') || from).getBoundingClientRect(), w = Math.min(340, p.width - 32), right = Math.min(p.right - 16, g.right); box.style.width = w + 'px'; box.style.left = right - w - p.left + 'px'; box.style.top = g.bottom - p.top + 8 + 'px'; box.style.transformOrigin = `${r.left + r.width / 2 - (right - w)}px 0`; };
    const L = $('.lgl', box), find = $('input', box); let all = [], sl = null, more = 0;
    const row = l => `<button type="button" role="option" class="lgi" data-c="${esc(l.c)}" aria-selected="${l.c === value}"><b${l.n ? ` lang="${esc(l.c || 'en')}"` : ''}>${esc(l.n || l.e)}</b>${l.n && l.e && l.n.toLowerCase() !== l.e.toLowerCase() ? `<small>${esc(l.e)}</small>` : ''}</button>`;
    const draw = () => {
      const q = fold(find.value), hit = q ? all.map(l => [l, l.c === q ? 0 : (l.e && fold(l.e).startsWith(q)) || l.f.startsWith(q) ? 1 : l.f.includes(' ' + q) ? 2 : l.f.includes(q) && q.length > 2 ? 3 : 9]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1]).map(x => x[0]) : all;
      clearTimeout(more); L.innerHTML = `<div class="lgr">${hit.slice(0, 40).map(row).join('') || '<p class="lgn">No language by that name</p>'}</div>`; L.scrollTop = 0;
      const R = L.firstChild; sl = slideList(R, { rows: '.lgi', scroller: L }); sl.place($('[aria-selected=true]', L));
      if (hit.length > 40) more = setTimeout(() => R.insertAdjacentHTML('beforeend', hit.slice(40).map(row).join('')), 180);
    };
    const done = v => {
      if (!open) return; open = null; removeEventListener('pointerdown', away, true); removeEventListener('keydown', key, true); removeEventListener('resize', place); removeEventListener('hashchange', gone);
      from.setAttribute('aria-expanded', 'false'); clearTimeout(more); box.inert = true; box.classList.add('bye'); setTimeout(() => box.remove(), 180); resolve(v ?? null);
    };
    const away = e => { if (!box.contains(e.target) && !from.contains(e.target)) done(null); }, gone = () => done(null);
    const key = e => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(null); from.focus(); return; }
      if (e.key === 'ArrowDown' && document.activeElement === find) { e.preventDefault(); e.stopPropagation(); $('.lgi', L)?.focus(); }
    };
    open = done; open.from = from; box.shut = () => done(null);   // Back closes it (js/app.js)
    L.onclick = e => { const b = e.target.closest('.lgi'); if (!b) return; sl.place(b, true); $$('[aria-selected=true]', L).forEach(x => x.setAttribute('aria-selected', false)); b.setAttribute('aria-selected', true); setTimeout(done, 110, b.dataset.c); };
    find.oninput = draw; find.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (find.value.trim()) $('.lgi', L)?.click(); } };
    addEventListener('pointerdown', away, true); addEventListener('keydown', key, true); addEventListener('resize', place); addEventListener('hashchange', gone);
    // measured again once it has opened: while it grows, everything in it is smaller
    box.addEventListener('animationend', e => { if (e.target === box && open === done) sl?.place($('[aria-selected=true]', L)); });
    place(); sfx('tap');
    list().then(ls => {
      if (open !== done) return; const own = (navigator.languages || []).map(x => x.toLowerCase().split('-')[0]), top = [...new Set([value, ...recent, ...own])].map(c => ls.find(l => l.c === c)).filter(Boolean);
      all = [...first.map(x => ({ ...x, f: fold(`${x.n || ''} ${x.e}`) })), ...top, ...ls.filter(l => !top.includes(l))]; draw();
    }, () => { L.innerHTML = '<p class="lgn">The languages did not load. Check your connection.</p>'; });
  });
}
