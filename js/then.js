// Then and now. In the first stop of a chapter the learner may say its first line; the recording stays on this phone and goes nowhere. At the
// chapter's end, and again on Progress once thirty days have gone by, two clouds: Day 1 and Today. Touch one, hear it. No score, no verdict.
// The sound is in IndexedDB (yunhai-then); what there is, and since when, in localStorage (yunhai.then). A microphone that is refused once
// is never asked for again, and nothing about it is shown.
import { $, D, esc } from './core.js';
import { state } from './store.js';
import { icon } from './icons.js';
import { speak, stop } from './audio.js';
import { ready, record, wav } from './speech.js';
import { firstStop, lineOf } from './still.js';
import { partsOf } from './minutes.js';
import { veil } from './veil.js';
import { ask } from './ui.js';
export const KEY = 'yunhai.then', WAIT = 30 * 864e5;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* storage may be blocked */ } };
// what is kept of a chapter: { zh, e, a: when Day 1 was said, b: when Today was }. Older than an erase of the progress: gone
export const kept = (uid, m = read(), epoch = state.epoch) => { const r = m.u?.[uid]; return r?.a > epoch ? r : null; };
export const off = (m = read()) => !!m.off;
// on Progress: once the chapter's second one is there, or thirty days after the first
export const due = (r, now = Date.now()) => !!r && (!!r.b || now - r.a >= WAIT);
// what the second cloud says: Today only while it is
export const nowName = (r, now = Date.now()) => { const d = t => new Date(t).toDateString(); return !r.b || d(r.b) === d(now) ? 'Today' : new Date(r.b).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

/* ---------- the shelf ---------- */
let db = null;
const open = () => db ||= new Promise((ok, no) => { const q = indexedDB.open('yunhai-then', 1); q.onupgradeneeded = () => q.result.createObjectStore('v'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }).catch(e => { db = null; throw e; });
const box = async (mode, f) => { const s = (await open()).transaction('v', mode).objectStore('v'); return new Promise((ok, no) => { const q = f(s); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
const put = (id, buf) => box('readwrite', s => s.put(buf, id)), get = id => box('readonly', s => s.get(id)), del = id => box('readwrite', s => s.delete(id));
export async function forget(uid) { const m = read(); if (m.u) delete m.u[uid]; write(m); await Promise.all([del(uid + '.a'), del(uid + '.b')]).catch(() => {}); }
{ const m = read(), old = Object.keys(m.u || {}).filter(u => !kept(u, m)); if (old.length) setTimeout(() => old.forEach(forget), 4000); }

/* ---------- a cloud that holds a voice ---------- */
const cloud = (uid, s, r) => { const has = !!r?.[s]; return `<button class="thn" data-u="${uid}" data-s="${s}" aria-label="${s === 'a' ? 'Day 1' : nowName(r)}, ${has ? 'hear it' : 'record it'}"><i class="thn-c" aria-hidden="true"></i>${icon(has ? 'play' : 'speaking')}</button>`; };
const pair = (uid, r) => `<div class="thn-two"><div class="thn-one">${cloud(uid, 'a', r)}<span>Day 1</span></div><div class="thn-one">${cloud(uid, 'b', r)}<span>${nowName(r)}</span></div></div>`;
const player = typeof Audio === 'undefined' ? null : new Audio(); let url = '', busy = null;
async function play(b) {
  const id = b.dataset.u + '.' + b.dataset.s, buf = await get(id).catch(() => null); if (!buf) return; stop(); URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })); document.querySelectorAll('.thn-on').forEach(x => x.classList.remove('thn-on'));
  player.src = url; b.classList.add('thn-on'); player.onended = player.onpause = player.onerror = () => b.classList.remove('thn-on'); player.play().catch(() => b.classList.remove('thn-on'));
}
// Say the line. A second tap ends it; otherwise it ends by itself. Resolves true once it is kept, null when the microphone was refused
async function take(b, line) {
  if (busy) { busy.enough.abort(); return false; }
  const me = busy = { enough: new AbortController(), ctl: new AbortController() }, { u, s } = b.dataset, i = $('.thn-c', b); player.pause(); stop(); b.classList.add('thn-rec'); b.setAttribute('aria-label', 'Listening. Tap when you have said it');
  const gone = setInterval(() => { if (!b.isConnected) me.ctl.abort(); }, 300);
  try {
    const { x } = await record({ size: line.zh.length, signal: me.ctl.signal, done: me.enough.signal, onLevel: v => { i.style.scale = (1 + v * .28).toFixed(3); } }); await put(u + '.' + s, await wav(x).arrayBuffer());
    const m = read(); m.u ||= {}; const r = m.u[u] = kept(u, m) || { zh: line.zh, e: line.e }; r[s] = Date.now(); write(m); navigator.storage?.persist?.().catch(() => {}); return true;
  } catch (e) { if (e?.code === 'denied' || e?.code === 'unsupported') { write({ ...read(), off: 1 }); return null; } return false; }   // (nothing was heard: the cloud simply waits again)
  finally { clearInterval(gone); busy = null; i.style.scale = ''; b.classList.remove('thn-rec'); }
}
const can = () => !off() && !!ready().record && !!self.indexedDB;

/* ---------- 1. the first page a chapter ends on, in its first part: only for whoever wants to, and shown once ---------- */
export const inFirst = (u, id) => { const f = firstStop(u), p = partsOf(u)[0]; return id === f || !!p?.of.some(n => u.id + '.' + n.n === id); };
export async function offer(u, id) {
  const page = $('.play.end'), U = D.unit[u?.id]; if (!U || !page || !can() || kept(u.id) || read().seen?.includes(u.id) || !inFirst(U, id)) return; const l = await lineOf(firstStop(U)).catch(() => null); if (!l || !page.isConnected) return; const m = read(); write({ ...m, seen: [...(m.seen || []), u.id] });
  const el = document.createElement('section'); el.className = 'thn-off'; el.innerHTML = `${cloud(u.id, 'a')}<div><b lang="zh-CN">${esc(l.zh)}</b><small>Say it now, hear it again when the chapter ends. Kept only on this phone.</small></div>`; const list = $(':scope>.recap', page), by = $('.score', page) || $('h1', page); list ? list.before(el) : by ? by.after(el) : page.append(el);   // (before the list of new words, where there is one: it is long)
  const b = $('.thn', el), note = $('small', el);
  b.onclick = async () => {
    if (kept(u.id)) return play(b); note.textContent = 'Listening…'; const ok = await take(b, l); if (!el.isConnected || busy) return; if (ok === null) return el.remove();
    if (ok) { b.innerHTML = $('.thn-c', b).outerHTML + icon('play'); b.setAttribute('aria-label', 'Day 1, hear it'); note.innerHTML = 'Kept as Day 1. <button class="thn-del">Delete</button>'; $('.thn-del', el).onclick = () => { forget(u.id); el.remove(); }; } else note.textContent = 'Nothing was heard. Tap the cloud, then say it.';
  };
}

/* ---------- 2. the end of the chapter: a row on its page opens it ---------- */
export const hasThen = uid => { const r = kept(uid); return !!r && (can() || !!r.b); };
const wire = (host, uid, done) => { host.onclick = async e => { const b = e.target.closest('.thn'); if (!b) return; const r = kept(uid); if (r?.[b.dataset.s]) return play(b); const ok = await take(b, r); if (busy || !host.isConnected) return; done(ok); }; };
export async function thenScene(u) {
  const r = u && kept(u.id); if (!r || (!can() && !r.b)) return; const V = veil({ label: 'Then and now', cover: .62 });
  const draw = async () => { const now = kept(u.id), el = await V.set(`<h1>${now.b ? 'The same line, then and now' : 'Say it once more'}</h1><p class="thn-l" lang="zh-CN">${esc(now.zh)}</p>${pair(u.id, now)}`); wire(el, u.id, ok => ok === null ? V.close() : ok && draw()); V.go('Continue').then(V.close); };
  draw(); await V.gone;
}

/* ---------- 3. Progress ---------- */
export const thenCard = () => { const m = read(), list = Object.keys(m.u || {}).map(u => [u, kept(u, m)]).filter(([u, r]) => due(r) && D.unit[u]).sort((a, b) => b[1].a - a[1].a); return !list.length ? '' : `<h3>Then and now</h3>${list.slice(0, 3).map(([u, r]) => `<section class="card thn-card" data-u="${u}"><p class="thn-l" lang="zh-CN">${esc(r.zh)}</p>${pair(u, r)}<div class="thn-act">${r.b && can() ? '<button class="btn small thn-more">Say it again</button>' : ''}<button class="btn small soft thn-rid">Delete</button></div></section>`).join('')}`; };
if (typeof document !== 'undefined') document.addEventListener('click', async e => {
  const c = e.target.closest?.('.thn-card'), b = c && e.target.closest('button'); if (!b) return; const u = c.dataset.u, again = () => { if (!c.isConnected) return; const n = document.createElement('div'); n.innerHTML = thenCard(); const x = n.querySelector(`[data-u="${u}"]`); if (x) c.replaceWith(x); else { if (!c.parentNode.querySelector('.thn-card:nth-of-type(2)')) c.previousElementSibling?.matches('h3') && !c.nextElementSibling?.matches('.thn-card') && c.previousElementSibling.remove(); c.remove(); } };
  if (b.matches('.thn-rid')) { if (await ask({ title: 'Delete both recordings?', text: 'They exist only on this phone.', yes: 'Delete', danger: true })) { await forget(u); again(); } return; }
  const cl = b.matches('.thn') ? b : $('[data-s=b]', c), r = kept(u); if (b.matches('.thn') && r?.[b.dataset.s]) return play(b); const ok = await take(cl, r); if (!busy && ok !== false) again();
});
