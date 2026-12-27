// Our own pickers. Nothing here is the browser's: a date is chosen on a month you swipe through (or on two wheels, month and year),
// a choice in a list whose highlight lifts and follows a held finger. Each opens as a sheet over whatever asked, returns a promise,
// and never brings up a keyboard. Weeks start on Monday; dates go in and come out as 'YYYY-MM-DD'.
import { icon } from './icons.js';
import { dayKey } from './streak.js';
import { sheetDrag, spring, project, rubber, tracker } from './sheet-drag.js';
import { KEY, ymOf, shiftYm, monthCells, clampKey, moveKey, wheelIndex, yearsBetween, clampYm } from './pick-logic.js';

if (!document.querySelector('link[href*="pickers.css"]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="css/pickers.css">');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const tick = (ms = 4) => { try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } };
const GB = (k, o) => new Date(k + 'T12:00').toLocaleDateString('en-US', o);
export const dateText = k => KEY.test(k || '') ? GB(k, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2024, i, 1)).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' }));

/* ---------- the sheet the pickers open in ---------- */
let dlg, answer, settle;
function host() {
  if (dlg) return dlg;
  dlg = document.createElement('dialog'); dlg.id = 'pick'; dlg.className = 'sheet pick'; document.body.append(dlg);
  sheetDrag(dlg);
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.x')) dlg.close(); });
  dlg.addEventListener('scroll', () => dlg.classList.toggle('scrolled', dlg.scrollTop > 6), { passive: true });
  dlg.addEventListener('close', () => { const f = settle; settle = null; f?.(answer); });
  return dlg;
}
function open(title, html, cls) {
  const d = host(); if (d.open) d.close();
  answer = null; d.className = 'sheet pick ' + cls;
  d.innerHTML = `<header class="shead titled"><div class="grab" aria-hidden="true"></div><h1 class="mid">${esc(title)}</h1><button class="round x" aria-label="Close">${icon('x')}</button></header><div class="inner">${html}</div>`;
  d.showModal(); d.scrollTop = 0;
  return new Promise(r => { settle = r; });
}
const done = v => { answer = v; dlg.close(); };

/* ---------- a list whose highlight follows a held finger ----------
   A tap chooses as always. Press and hold (or drag with a mouse) and the highlight lifts out as clear glass, follows the finger from row
   to row, the list moving on when the finger nears its edge, and letting go chooses. Used by the choice picker and the course menu. */
export function slideList(root, { rows = '[role=option]', scroller = root } = {}) {
  root.insertAdjacentHTML('afterbegin', '<i class="sl" aria-hidden="true"><i></i></i>');
  const lens = $('.sl', root), skin = lens.firstChild;
  let R = [], hold = null, y = 0, v = 0, ty = 0, h = 0, L = 0, lv = 0, over = -1, raf = 0, last = 0, top0 = 0, st = 0, st0 = 0, gap = 0, vh = 0, fy = 0, placed = false, anim = null;
  const all = () => $$(rows, root).filter(r => !r.disabled && r.offsetParent);
  const put = (sy = 1) => { lens.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; skin.style.transform = `scale(${(1 + .025 * L).toFixed(4)},${(sy * (1 + .08 * L)).toFixed(4)})`; };
  function measure() {
    const b = root.getBoundingClientRect(), sb = scroller.getBoundingClientRect(); st = st0 = scroller.scrollTop; top0 = b.top; vh = sb.height;
    const off = scroller === root ? st : 0;
    R = all().map(el => { const r = el.getBoundingClientRect(); return { el, t: r.top - b.top + off, h: r.height, l: r.left - b.left, w: r.width }; });
    measure.sTop = sb.top; measure.max = scroller.scrollHeight - scroller.clientHeight;
  }
  const size = r => { if (h !== r.h || lens.dataset.w !== r.w + '/' + r.l) { h = r.h; lens.dataset.w = r.w + '/' + r.l; lens.style.height = r.h + 'px'; lens.style.left = r.l + 'px'; lens.style.width = r.w + 'px'; } };
  // the quiet resting place: behind the row that is chosen now
  function place(el, animate = false) {
    measure(); const r = R.find(x => x.el === el); anim?.cancel(); anim = null;
    root.removeAttribute('data-hold'); R.forEach(x => x.el.removeAttribute('data-over'));
    if (!r) { lens.hidden = true; placed = false; return; }
    const from = y, s0 = skin.style.transform; lens.hidden = false; size(r); y = ty = r.t; v = lv = L = 0; put();
    if (animate && placed && !calm()) {
      anim = lens.animate([{ transform: `translate3d(0,${from}px,0)` }, { transform: `translate3d(0,${y}px,0)` }], { duration: 320, easing: 'cubic-bezier(.25,1.2,.35,1)' });
      skin.animate([{ transform: s0 || 'none' }, { transform: 'scale(1,1)' }], { duration: 320, easing: 'cubic-bezier(.3,1.35,.5,1)' });
    }
    placed = true;
  }
  // where the finger is inside the list, however far the list has moved on since it was measured
  const inside = cy => cy - top0 + scroller.scrollTop - (scroller === root ? 0 : st0);
  const at = cy => { const c = inside(cy); let best = 0, d = 1e9; R.forEach((r, i) => { const k = c < r.t ? r.t - c : c > r.t + r.h ? c - r.t - r.h : 0; if (k < d) { d = k; best = i; } }); return best; };
  function aim(cy) {
    fy = cy; if (!R.length) return;
    const i = at(cy), r = R[i], c = inside(cy);
    ty = Math.max(R[0].t, Math.min(R.at(-1).t, c - r.h / 2));
    if (i !== over) { if (over >= 0) tick(5); over = i; R.forEach((x, j) => x.el.toggleAttribute('data-over', j === i)); size(r); }
    if (calm()) { y = r.t; put(); }
  }
  function frame(t) {
    raf = 0; if (!hold?.on) return;
    let dt = Math.min(.034, (t - last) / 1000 || .016); const span = dt; last = t;
    // near an edge the list moves on under the finger
    const edge = 44, up = measure.sTop + edge - fy, dn = fy - (measure.sTop + vh - edge), step = up > 0 ? -Math.min(14, up / 4) : dn > 0 ? Math.min(14, dn / 4) : 0;
    if (step && measure.max > 0) { const n = Math.max(0, Math.min(measure.max, st + step)); if (n !== st) { st = n; scroller.scrollTop = n; aim(fy); } }
    for (; dt > 0; dt -= .004) { const s = Math.min(.004, dt); gap *= Math.exp(-34 * s); lv += (-(L - 1) * 420 - lv * 34) * s; L += lv * s; }
    // under the finger itself, never behind it: only the first grab closes a gap, in a blink
    const was = y; y = ty + gap; v += ((y - was) / span - v) * .3; put(1 + Math.min(.22, Math.abs(v) / 2600)); raf = requestAnimationFrame(frame);
  }
  function lift() {
    if (!hold || hold.on) return; hold.on = true; clearTimeout(hold.timer); anim?.cancel(); measure(); if (!R.length) { hold = null; return; }
    try { root.setPointerCapture(hold.id); } catch { /* the gesture still works inside the list */ }
    const i = at(hold.e.clientY); if (lens.hidden || !placed) { lens.hidden = false; size(R[i]); y = R[i].t; v = 0; placed = true; }
    root.setAttribute('data-hold', ''); over = -1; aim(hold.e.clientY); gap = y - ty; v = 0; tick(6);
    if (!calm()) { last = performance.now(); raf ||= requestAnimationFrame(frame); }
  }
  root.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button || !e.target.closest(rows)) return;
    hold = { id: e.pointerId, x0: e.clientX, y0: e.clientY, e, on: false, mouse: e.pointerType === 'mouse', timer: setTimeout(lift, 170) };
  });
  root.addEventListener('pointermove', e => {
    if (!hold || e.pointerId !== hold.id) return; hold.e = e;
    const far = Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0);
    if (!hold.on && far > 8) { if (hold.mouse) lift(); else { clearTimeout(hold.timer); hold = null; return; } }   // a finger that moves at once is scrolling
    if (hold?.on) aim(e.clientY);
  });
  // once the highlight is held, the list no longer scrolls under the finger by itself
  root.addEventListener('touchmove', e => { if (hold?.on && e.cancelable) e.preventDefault(); }, { passive: false });
  const end = e => {
    if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null; clearTimeout(was.timer); cancelAnimationFrame(raf); raf = 0;
    if (!was.on) return;
    const r = R[over], cur = $(rows + '[aria-selected=true],' + rows + '[aria-current]', root);
    if (e.type === 'pointercancel' || !r) return place(cur, true);
    place(r.el, true);
    // the browser may or may not send its own click after a hold: swallow it and send exactly one
    const kill = c => { if (c.isTrusted) { c.stopPropagation(); c.preventDefault(); } };
    addEventListener('click', kill, true); setTimeout(() => removeEventListener('click', kill, true), 80);
    r.el.click();
  };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  root.addEventListener('contextmenu', e => { if (hold) e.preventDefault(); });
  root.addEventListener('keydown', e => {
    const list = all(), i = list.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (i < 0 || to == null) return; e.preventDefault(); list[Math.max(0, Math.min(list.length - 1, to))].focus();
  });
  return { place, get held() { return !!hold?.on; } };
}

/* ---------- a choice ----------
   groups: [{ t, zh, note, items: [{ v, t, sub }] }]. Resolves to the value chosen, or null when the sheet is closed without choosing. */
export function pickChoice({ title = 'Choose', groups, value = null, last = null }) {
  const row = x => `<button type="button" role="option" class="cp-i" data-v="${esc(x.v)}" aria-selected="${x.v === value}"><span><b>${esc(x.t)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span><em>${icon('check')}</em></button>`;
  const p = open(title, `<div class="cp" role="listbox" aria-label="${esc(title)}">${groups.map(g => `<section>${g.t ? `<h3>${esc(g.t)}${g.zh ? `<span lang="zh-CN">${esc(g.zh)}</span>` : ''}</h3>` : ''}<div class="cp-g">${g.items.map(row).join('')}</div>${g.note ? `<p class="fine">${esc(g.note)}</p>` : ''}</section>`).join('')}${last ? `<section><div class="cp-g">${row(last)}</div></section>` : ''}</div>`, 'pick-c');
  const box = $('.cp', dlg), sl = slideList(box, { scroller: dlg }), cur = $('[aria-selected=true]', box);
  box.onclick = e => { const b = e.target.closest('.cp-i'); if (b) done(b.dataset.v); };
  if (cur) { cur.scrollIntoView({ block: 'center' }); cur.focus({ preventScroll: true }); } else $('.cp-i', box)?.focus({ preventScroll: true });
  sl.place(cur);
  return p;
}

/* ---------- a wheel: a column that turns under the finger and comes to rest on a row ---------- */
const ROW = 44;
function wheel(el, items, index, onChange) {
  el.innerHTML = `<div class="wh-s">${items.map((t, i) => `<div class="wh-i" role="option" id="${el.id}-${i}" aria-selected="${i === index}">${esc(t)}</div>`).join('')}</div><i class="wh-band" aria-hidden="true"></i>`;
  el.setAttribute('role', 'listbox'); el.tabIndex = 0; el.dataset.nodrag = '';
  const s = el.firstChild, rows = [...s.children]; let at = index, told = index, idle = 0;
  const mark = i => { if (i === at) return; rows[at].setAttribute('aria-selected', false); rows[i].setAttribute('aria-selected', true); at = i; el.setAttribute('aria-activedescendant', rows[i].id); tick(3); };
  const tell = () => { if (at !== told) { told = at; onChange(at); } };
  el.setAttribute('aria-activedescendant', rows[index].id);
  const go = (i, smooth = !calm()) => { i = Math.max(0, Math.min(items.length - 1, i)); s.scrollTo({ top: i * ROW, behavior: smooth ? 'smooth' : 'instant' }); if (!smooth) { mark(i); tell(); } };
  s.scrollTop = index * ROW;
  s.addEventListener('scroll', () => { mark(wheelIndex(s.scrollTop, ROW, items.length)); clearTimeout(idle); idle = setTimeout(tell, 140); }, { passive: true });
  s.addEventListener('scrollend', () => { clearTimeout(idle); tell(); });
  s.addEventListener('click', e => { const r = e.target.closest('.wh-i'); if (r && !dragged) go(rows.indexOf(r)); });
  el.addEventListener('keydown', e => { const d = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5, Home: -1e4, End: 1e4 }[e.key]; if (d) { e.preventDefault(); go(at + d); } });
  // a mouse turns it by dragging, as a finger does
  let dragged = false;
  s.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button) return; let y0 = e.clientY, t0 = s.scrollTop; dragged = false; const tr = tracker();
    const mv = ev => { if (Math.abs(ev.clientY - y0) > 4) { dragged = true; s.style.scrollSnapType = 'none'; } if (dragged) { s.scrollTop = t0 - (ev.clientY - y0); tr.add(ev.clientY); } };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (dragged) { const to = wheelIndex(s.scrollTop - project(tr.v()) * .5, ROW, items.length); s.style.scrollSnapType = ''; go(to); setTimeout(() => { dragged = false; }, 0); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  return { set(i) { s.scrollTop = i * ROW; mark(i); told = i; }, get index() { return at; } };
}

/* ---------- a date ----------
   Resolves to 'YYYY-MM-DD', to '' when "No date" is chosen (clear: true), or to null when the sheet is closed without choosing. */
export function pickDate({ value = '', min = '2020-01-01', max = '2099-12-31', title = 'Date', clear = false, today = dayKey(), marks = null } = {}) {
  let sel = KEY.test(value) ? clampKey(value, min, max) : '', focus = sel || clampKey(today, min, max), ym = ymOf(focus), W = 0, dx = 0, run = null, sw = null, wheels = false, moved = false;
  const cell = k => k == null ? '<i></i>' : `<button type="button" class="dp-c${k === today ? ' now' : ''}${marks?.(k) ? ' ev' : ''}" data-d="${k}" tabindex="${k === focus ? 0 : -1}" aria-pressed="${k === sel}"${k === today ? ' aria-current="date"' : ''}${k < min || k > max ? ' disabled' : ''} aria-label="${GB(k, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${k === today ? ', today' : ''}${marks?.(k) ? ', ' + esc(marks(k)) : ''}"><span class="num">${+k.slice(8)}</span></button>`;
  const month = m => `<div class="dp-m" role="group" aria-label="${GB(m + '-01', { month: 'long', year: 'numeric' })}"${m === ym ? '' : ' inert'}>${monthCells(m).map(cell).join('')}</div>`;
  const years = yearsBetween(min, max);
  const p = open(title, `<div class="dp">
    <div class="dp-h"><button type="button" class="dp-my" aria-expanded="false" aria-controls="dp-wh"><b></b>${icon('down')}</button><span></span><button type="button" class="ib dp-prev" aria-label="Previous month">${icon('left')}</button><button type="button" class="ib dp-next" aria-label="Next month">${icon('right')}</button></div>
    <div class="dp-b"><div class="dp-cal"><div class="dp-w" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span>${d[0]}</span>`).join('')}</div><div class="dp-v"><div class="dp-t"></div></div></div>
      <div class="dp-wh" id="dp-wh" hidden><div class="wh" id="whm" aria-label="Month"></div><div class="wh" id="why" aria-label="Year"></div></div></div>
    <p class="dp-say" aria-live="polite"></p>
    <div class="dp-f"><button type="button" class="btn soft small dp-today">Today</button>${clear ? '<button type="button" class="btn soft small dp-none">No date</button>' : ''}<button type="button" class="btn main small dp-ok">Done</button></div></div>`, 'pick-d');
  const box = $('.dp', dlg), track = $('.dp-t', box), view = $('.dp-v', box), say = $('.dp-say', box);
  const setX = () => { track.style.transform = `translate3d(${(dx).toFixed(1)}px,0,0)`; };
  const head = (m = ym) => {
    $('.dp-my b', box).textContent = GB(m + '-01', { month: 'long', year: 'numeric' });
    $('.dp-prev', box).disabled = m <= ymOf(min); $('.dp-next', box).disabled = m >= ymOf(max);
    $('.dp-today', box).hidden = today < min || today > max;
    say.textContent = sel ? GB(sel, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'No date chosen'; $('.dp-ok', box).disabled = !sel;
  };
  const draw = () => { run?.stop(); run = null; dx = 0; setX(); track.innerHTML = month(shiftYm(ym, -1)) + month(ym) + month(shiftYm(ym, 1)); head(); };
  const can = d => d < 0 ? ym > ymOf(min) : ym < ymOf(max);
  // the month slides to the next or the last one, starting at the speed the finger gave it
  function turn(d, v = 0) {
    if (!can(d)) return slideTo(0, v);
    if (calm() || !W) { ym = shiftYm(ym, d); focus = clampKey(`${ym}-${focus.slice(8) > '28' ? '28' : focus.slice(8)}`, min, max); return draw(); }
    head(shiftYm(ym, d));   // the name changes the moment the month is on its way
    slideTo(-d * W, v, () => { ym = shiftYm(ym, d); focus = clampKey(`${ym}-${focus.slice(8) > '28' ? '28' : focus.slice(8)}`, min, max); draw(); });
  }
  function slideTo(to, v, then) { run?.stop(); run = spring({ from: dx, to, v, k: 300, zeta: Math.abs(v) > 400 && !to ? .85 : 1, tick: x => { dx = x; setX(); }, done: () => { run = null; then?.(); } }); run.then = then; run.to = to; }
  const show = (k, grab = false) => { const m = ymOf(k); focus = k; if (m !== ym) { ym = m; } draw(); if (grab) $(`.dp-m:not([inert]) [data-d="${k}"]`, box)?.focus(); };
  const choose = k => { sel = k; focus = k; if (ymOf(k) !== ym) { ym = ymOf(k); draw(); } else { $$('.dp-c', track).forEach(b => { b.setAttribute('aria-pressed', b.dataset.d === k); b.tabIndex = b.dataset.d === k ? 0 : -1; }); head(); } tick(4); };
  draw();
  track.onclick = e => { const b = e.target.closest('.dp-c'); if (b && !moved) choose(b.dataset.d); };
  track.onkeydown = e => {
    const b = e.target.closest('.dp-c'); if (!b) return;
    const k = moveKey(b.dataset.d, e.key, { min, max, shift: e.shiftKey }); if (!k) return; e.preventDefault(); show(k, true);
  };
  $('.dp-prev', box).onclick = () => { W = view.offsetWidth; finish(); turn(-1); }; $('.dp-next', box).onclick = () => { W = view.offsetWidth; finish(); turn(1); };
  // a turn still under way is completed before the next begins, so quick taps count every month
  const finish = () => { if (run?.to) { const t = run.then; run.stop(); run = null; t?.(); } };
  $('.dp-today', box).onclick = () => { finish(); choose(today); };
  if (clear) $('.dp-none', box).onclick = () => done('');
  $('.dp-ok', box).onclick = () => done(sel);
  // swipe the month: it stays under the finger, and goes on to the month the swipe was heading for
  const tr = tracker();
  view.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button) return; W = view.offsetWidth; moved = false;
    sw = { id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, base: dx }; tr.clear(); tr.add(e.clientX);
    if (run) { run.stop(); run = null; sw.on = true; moved = true; try { view.setPointerCapture(e.pointerId); } catch { /* fine */ } }
  });
  view.addEventListener('pointermove', e => {
    if (!sw || e.pointerId !== sw.id) return; const mx = e.clientX - sw.x0, my = e.clientY - sw.y0;
    if (!sw.on) { if (Math.abs(mx) < 8 || Math.abs(mx) < Math.abs(my)) return; sw.on = true; moved = true; sw.x0 = e.clientX; try { view.setPointerCapture(e.pointerId); } catch { /* fine */ } return; }
    let x = sw.base + (e.clientX - sw.x0); if ((x > 0 && !can(-1)) || (x < 0 && !can(1))) x = Math.sign(x) * rubber(Math.abs(x), 90);
    dx = Math.max(-W, Math.min(W, x)); tr.add(e.clientX); setX();
  });
  const up = e => {
    if (!sw || e.pointerId !== sw.id) return; const was = sw; sw = null; if (!was.on) return;
    const v = e.type === 'pointercancel' ? 0 : tr.v(), end = dx + project(v) * .6;
    setTimeout(() => { moved = false; }, 0);
    if (end < -W / 2 && can(1)) turn(1, v); else if (end > W / 2 && can(-1)) turn(-1, v); else slideTo(0, v, head);
  };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('touchmove', e => { if (sw?.on && e.cancelable) e.preventDefault(); }, { passive: false });
  // month and year on two wheels
  const my = $('.dp-my', box), wh = $('.dp-wh', box); let wm, wy;
  const fromWheels = () => { const next = clampYm(`${years[wy.index]}-${String(wm.index + 1).padStart(2, '0')}`, min, max); if (next === ym) return; ym = next; focus = clampKey(`${ym}-01`, min, max); draw(); const [y, m] = ym.split('-').map(Number); if (years[wy.index] !== y) wy.set(years.indexOf(y)); if (wm.index !== m - 1) wm.set(m - 1); };
  my.onclick = () => {
    wheels = !wheels; my.setAttribute('aria-expanded', wheels); box.classList.toggle('wheels', wheels); wh.hidden = !wheels; $('.dp-cal', box).inert = wheels;
    $('.dp-prev', box).hidden = $('.dp-next', box).hidden = wheels;
    if (wheels) { const [y, m] = ym.split('-').map(Number); wm = wheel($('#whm', box), MONTHS, m - 1, fromWheels); wy = wheel($('#why', box), years.map(String), years.indexOf(y), fromWheels); $('#whm', box).focus({ preventScroll: true }); }
    else { wh.querySelectorAll('.wh').forEach(w => { w.innerHTML = ''; }); head(); }
  };
  $(`.dp-m:not([inert]) [data-d="${focus}"]`, box)?.focus({ preventScroll: true });
  return p;
}

/* ---------- a field that opens the date picker ----------
   A button that shows the date as text, and a hidden input of the same name that holds it as 'YYYY-MM-DD', so a form reads it as before. */
export const dateField = (name, label, value = '', { empty = 'Choose a date' } = {}) => `<div class="pkf" data-f="${name}"><span id="pf-${name}">${esc(label)}</span><button type="button" class="pkb" data-pick="${name}" aria-haspopup="dialog" aria-labelledby="pf-${name} pfv-${name}"><b id="pfv-${name}"${value ? '' : ' class="unset"'}>${esc(dateText(value) || empty)}</b></button><input type="hidden" name="${name}" value="${esc(value)}"></div>`;
export const choiceField = (name, label, value, text) => `<div class="pkf" data-f="${name}"><span id="pf-${name}">${esc(label)}</span><button type="button" class="pkb" data-pick="${name}" aria-haspopup="dialog" aria-labelledby="pf-${name} pfv-${name}"><b id="pfv-${name}">${esc(text)}</b>${icon('down')}</button><input type="hidden" name="${name}" value="${esc(value)}"></div>`;
export function setField(form, name, value, text) {
  const f = $(`.pkf[data-f="${name}"]`, form); if (!f) return; $('input', f).value = value; const b = $('.pkb b', f); b.textContent = text; b.classList.toggle('unset', !value);
  $('input', f).dispatchEvent(new Event('input', { bubbles: true }));
}
