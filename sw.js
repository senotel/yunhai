// Yunhai's service worker: the app opens and works the same on a fast connection, a slow one and none.
//
// The rule: what is on the phone is used at once, always; the network is only for what is not there yet. data/files.json (made by
// tools/files.mjs) lists every file with a mark of its content, in two parts.
//   core   what the app needs to start and to open any page. Kept as one whole copy, and only ever replaced by another whole copy: a
//          page that is open keeps the copy it started with, so nobody runs half of an old version with half of a new one.
//   packs  lessons, pictures, sound and film. Each is kept under its mark, so a kept one is right by definition and is never asked for
//          again; when its content changes its mark does too. They are kept when used, and ahead of time in the order the page asks
//          for (js/offline.js).
// The page asks for a check when it opens and when it comes back into view: one small file is fetched and compared, then only what changed.
// Saved progress is not touched here.
const BASE = new URL('./', self.location).href, LIST = 'data/files.json';
const META = 'yunhai-marks', FILES = 'yunhai-files', DICT = 'yunhai-dict', LANG = 'yunhai-lang', APP = 'yunhai-copy-', BEFORE = ['yunhai-packs', 'yunhai-sound'];
// The worker before this one kept its copies under these names, and may still be finishing its own check while this one moves in: nothing is shared with it.
const former = async () => { let n = 0; for (const k of await caches.keys()) if (k === 'yunhai-meta' || k.startsWith('yunhai-app-')) { n++; await caches.delete(k); } return n; };

const mark = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
const meta = async (k, v) => {
  const c = await caches.open(META);
  if (v === undefined) { const r = await c.match(k); return r ? r.json() : null; }
  await c.put(k, new Response(JSON.stringify(v)));
};
const like = (r, body, status = 200, more = {}) => new Response(body, { status, headers: { 'Content-Type': r?.headers.get('content-type') || 'application/octet-stream', ...more } });

/* ---------- versions of the app ---------- */
let now = null; const mine = new Map();                                     // which copy each open page runs
const current = async () => now ||= await meta('current');
async function copyOf(e) {
  if (e.request.mode === 'navigate') { const v = await current(); if (v && e.resultingClientId) { mine.set(e.resultingClientId, v); meta('page-' + e.resultingClientId, v.name).catch(() => {}); } return v; }
  const id = e.clientId; if (!id) return current(); if (mine.has(id)) return mine.get(id);
  const name = await meta('page-' + id), v = (name && await meta('copy-' + name)) || await current(); if (v) mine.set(id, v); return v;
}
const addr = p => p === 'index.html' ? BASE : BASE + p;
// A file as the list says it is. The server's machines are not all up to date in the same second: one that hands out another version is asked again past its store.
async function exact(p, want) {
  for (const u of [addr(p), addr(p) + '?h=' + want]) {
    const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(p + ' ' + r.status);
    const b = await r.arrayBuffer(); if (await mark(b) === want) return like(r, b);
  }
  throw new Error(p + ' is another version');
}
// Take a new copy if there is one. What did not change comes from the copy before; what arrived before a connection was lost is not fetched twice.
async function take() {
  const r = await fetch(BASE + LIST, { cache: 'no-cache' }); if (!r.ok) throw new Error(LIST); const text = await r.text(), files = JSON.parse(text), was = await meta('current');
  if (was?.files.v === files.v && await caches.has(was.name)) return false;
  const name = APP + files.v, c = await caches.open(name), old = was && await caches.open(was.name), todo = Object.entries(files.core);
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let x; (x = todo.pop());) { const [p, h] = x; if (await c.match(addr(p))) continue; const o = was?.files.core[p] === h && await old.match(addr(p)); await c.put(addr(p), o || await exact(p, h)); }
  }));
  await c.put(BASE + LIST, new Response(text, { headers: { 'Content-Type': 'application/json' } }));
  now = { name, files }; await meta('copy-' + name, now); await meta('current', now);
  // pages still open keep the copy they run; the others go
  const open = new Set((await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).map(x => x.id)), hold = new Set([name]), m = await caches.open(META);
  if (was && open.size) hold.add(was.name);
  for (const k of await m.keys()) { const id = k.url.split('/').pop(); if (id.startsWith('page-') && !open.has(id.slice(5))) await m.delete(k); if (id.startsWith('copy-') && !hold.has(id.slice(5))) await m.delete(k); }
  for (const k of await caches.keys()) if (k.startsWith(APP) && !hold.has(k)) await caches.delete(k);
  return !!was;
}
const tell = async m => { for (const cl of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) cl.postMessage(m); };
let checking = null;
const check = () => checking ||= take().then(async n => { if (n) await tell('fresh'); await former(); }).catch(() => {}).finally(() => { checking = null; });   // no connection: keep what we have

let changed = false;
self.addEventListener('install', e => e.waitUntil(take().then(async c => { changed = c || await caches.has('yunhai-meta'); return self.skipWaiting(); })));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim().then(former).then(() => changed && tell('fresh'))));
self.addEventListener('message', e => { if (e.data === 'check') e.waitUntil(check()); if (e.data?.fill) { want = e.data.fill; e.waitUntil(fill()); } });

/* ---------- packs ---------- */
const kept = (c, p, h) => c.match(BASE + p + '?h=' + h), any = (c, p) => c.match(BASE + p, { ignoreSearch: true });
const coming = new Map(); let busy = 0;
// Bring a whole pack over and keep it. Asked for twice, fetched once.
function bring(p, h) {
  if (!coming.has(p)) coming.set(p, (async () => {
    const c = await caches.open(FILES), url = BASE + p; let r = null, b = null;
    for (const n of BEFORE) if (!b && await caches.has(n)) { const o = await (await caches.open(n)).match(url); if (o) { const x = await o.arrayBuffer(); if (await mark(x) === h) { r = o; b = x; } } }
    if (!b) { r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(p + ' ' + r.status); b = await r.arrayBuffer(); if (await mark(b) !== h) return like(r, b); }   // newer than this copy of the app knows: used, not kept
    await c.put(url + '?h=' + h, like(r, b));
    for (const k of await c.keys(url, { ignoreSearch: true })) if (!k.url.endsWith(h)) await c.delete(k);
    return like(r, b);
  })().finally(() => coming.delete(p)));
  return coming.get(p).then(r => r.clone());
}
// A lesson, a list, a set of pictures: the kept one at once. If only an earlier one is kept, the new one gets three seconds to arrive.
async function pack(p, h) {
  const c = await caches.open(FILES), hit = await kept(c, p, h); if (hit) return hit;
  busy++;
  try {
    const net = bring(p, h), old = await any(c, p); if (!old) return await net;
    return await Promise.race([net.catch(() => old), new Promise(f => setTimeout(f, 3000, old))]);
  } finally { busy--; }
}
const cut = (r, blob, range) => {
  const n = blob.size, m = /bytes=(\d*)-(\d*)/.exec(range) || [], from = m[1] ? +m[1] : m[2] ? Math.max(0, n - +m[2]) : 0, to = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  return like(r, blob.slice(from, to + 1), 206, { 'Content-Range': `bytes ${from}-${to}/${n}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' });
};
// Sound and film are asked for in pieces: cut from the kept file, or straight from the server while the file is not here yet; then it is next in line.
async function piece(req, p, h) {
  const c = await caches.open(FILES), hit = await kept(c, p, h); if (hit) return cut(hit, await hit.blob(), req.headers.get('range'));
  busy++;
  try { const r = await fetch(req); want = [p, ...want.filter(x => x !== p)]; return r; }
  catch (e) { const old = await any(c, p); if (old) return cut(old, await old.blob(), req.headers.get('range')); throw e; }
  finally { busy--; }
}
// Ahead of time, one after the other, and never while the page itself is waiting for something. The page asks again now and then, so it
// goes on where it stopped when the browser put this worker to sleep.
let want = [], filling = null, full = false;
const fill = () => filling ||= (async () => {
  const v = await current(), c = await caches.open(FILES); if (!v || full) return;
  while (want.length) {
    const p = want.shift(), h = v.files.packs[p]?.[0]; if (!h || await kept(c, p, h)) continue;
    while (busy) await new Promise(f => setTimeout(f, 400));
    try { await bring(p, h); } catch (e) { if (e.name === 'QuotaExceededError') full = true; return; }   // no connection, or no room: later, or not at all
  }
  for (const n of BEFORE) await caches.delete(n);
  await tell('ready');
})().finally(() => { filling = null; });

// The dictionary's files carry their version in the address, so a kept one is always right and is used at once.
async function word(req, at = DICT, first = '/index.json') {
  const c = await caches.open(at), hit = await c.match(req.url); if (hit) return hit;
  busy++; let r; try { r = await fetch(req); } finally { busy--; }
  if (r.status === 200) c.put(req.url, r.clone()).then(async () => { const u = new URL(req.url); if (u.pathname.endsWith(first)) for (const k of await c.keys()) if (new URL(k.url).search !== u.search) await c.delete(k); }).catch(() => {});
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request, url = req.url.split('#')[0];
  if (req.method !== 'GET' || !url.startsWith(BASE)) return;
  const p = decodeURI(url.slice(BASE.length).split('?')[0]);
  if (p.startsWith('data/dict/')) return e.respondWith(word(req));
  if (p.startsWith('data/lang/')) return e.respondWith(word(req, LANG, '/list.json'));
  e.respondWith((async () => {
    const v = await copyOf(e); if (!v) return fetch(req);
    const hit = await (await caches.open(v.name)).match(req.mode === 'navigate' ? BASE : BASE + p); if (hit) return hit;
    const core = v.files.core[p || 'index.html']; if (core) return exact(p || 'index.html', core).then(async r => { await (await caches.open(v.name)).put(addr(p || 'index.html'), r.clone()); return r; }, () => fetch(req, { cache: 'no-cache' }));   // lost from the copy: brought back
    const h = v.files.packs[p]?.[0]; if (!h) return fetch(req);
    return req.headers.has('range') ? piece(req, p, h) : pack(p, h);
  })());
});
