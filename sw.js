// Yunhai's service worker: lets the app be installed and start without a connection.
//
// The app itself (pages, styles, scripts, fonts, the word list) is kept as one whole copy, taken in a single pass,
// and is only ever replaced by another whole copy: a learner never runs half of an old version with half of a new one.
// The page asks for a check when it opens and when it comes back into view; if anything on the server has changed,
// a new copy is taken and the page is told, and it reloads itself between lessons. Saved progress is not touched here.
// Lessons, pictures and sound are fetched when they are needed and kept up to a limit, newest first.
const BASE = new URL('./', self.location).href;
const SEEDS = ['./', 'manifest.webmanifest', 'data/outline.json', 'data/words.json', 'data/dict.json', 'data/voice0.json', 'content/guide.json', 'data/above.json', 'data/trip.json', 'data/navigator.json', 'data/camp.json', 'sfx/yunhai.mp3',
  'img/mark.svg', 'img/senotel.svg', 'img/icon-48.png', 'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png', 'img/icon-192-maskable.png', 'img/icon-512-maskable.png'];
const META = 'yunhai-meta', PACKS = 'yunhai-packs', SOUND = 'yunhai-sound', DICT = 'yunhai-dict';
const KEEP = { [PACKS]: 60, [SOUND]: 40, [DICT]: 700 };   // files: lesson and picture packs (about 45 MB at most), sound (about 25 MB)

// What a server says about a file's version. Servers behind several machines (GitHub Pages is one) give the same file
// slightly different version marks from one request to the next: the mark is "time-size" and the machines' clocks for
// one publication differ by a few seconds. So two marks are the same version when the sizes match and the times are
// within two minutes. This only decides whether to look closer; what counts in the end is the content itself (below).
const tag = r => r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length') || '';
const parts = t => { const m = /^(?:W\/)?"([0-9a-f]{8})-([0-9a-f]+)"$/.exec(t); if (m) return [parseInt(m[1], 16), m[2]]; const d = Date.parse(t); return isNaN(d) ? null : [d / 1000, '']; };
const sameTag = (a, b) => { if (a === b) return true; const x = parts(a), y = parts(b); return !!x && !!y && x[1] === y[1] && Math.abs(x[0] - y[0]) <= 120; };
const digest = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
const inside = u => u.startsWith(BASE);

// Every file the app needs to start, found by reading the page, its styles and its scripts.
async function gather() {
  const got = new Map(), todo = SEEDS.map(s => new URL(s, BASE).href);
  while (todo.length) {
    const batch = todo.splice(0, 8).filter(u => !got.has(u));
    batch.forEach(u => got.set(u, null));
    await Promise.all(batch.map(async u => {
      const r = await fetch(u, { cache: 'no-cache' });
      if (!r.ok) throw new Error(u + ' ' + r.status);
      got.set(u, r.clone());
      const kind = u === BASE || u.endsWith('.html') ? 'html' : u.endsWith('.css') ? 'css' : u.endsWith('.js') ? 'js' : '';
      if (!kind) return;
      const text = await r.text(), found = [];
      if (kind === 'html') for (const m of text.matchAll(/(?:href|src)="([^"#:]+)"/g)) found.push(m[1]);
      if (kind === 'css') for (const m of text.matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!m[1].startsWith('data:') && !m[1].startsWith('#')) found.push(m[1]);
      if (kind === 'js') for (const m of text.matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) found.push(m[1]);
      for (const f of found) { const n = new URL(f, u).href.split('#')[0]; if (inside(n) && !got.has(n)) todo.push(n); }
    }));
  }
  return got;
}

const meta = async (k, v) => {
  const c = await caches.open(META);
  if (v === undefined) { const r = await c.match(k); return r ? r.json() : null; }
  await c.put(k, new Response(JSON.stringify(v)));
};
const current = async () => (await meta('current'))?.name;

// Take a whole new copy; it becomes the one in use only when every file has arrived.
// Answers whether its content differs from the copy before it (compared byte for byte, by digest).
async function take() {
  const before = await meta('current');
  const got = await gather(), name = 'yunhai-app-' + Date.now(), c = await caches.open(name), tags = {}, sums = {};
  try { await Promise.all([...got].map(async ([u, r]) => { tags[u] = tag(r); sums[u] = await digest(r); return c.put(u, r); })); }
  catch (e) { await caches.delete(name); throw e; }
  await meta('current', { name, tags, sums });
  for (const k of await caches.keys()) if (k.startsWith('yunhai-app-') && k !== name) await caches.delete(k);
  if (!before) return false;
  const keys = Object.keys(sums);
  return !before.sums || keys.length !== Object.keys(before.sums).length || keys.some(u => sums[u] !== before.sums[u]);
}
const tell = async () => { for (const cl of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) cl.postMessage('fresh'); };

// Has anything on the server changed since the copy in use was taken? Version marks are asked for first (cheap);
// only if one looks different is a new copy fetched, and the page is told only if the content really changed.
let checking = null;
function check() {
  return checking ||= (async () => {
    const m = await meta('current');
    if (!m) { await take(); return false; }
    const urls = Object.keys(m.tags);
    const same = await Promise.all(urls.map(u => fetch(u, { method: 'HEAD', cache: 'no-cache' }).then(r => r.ok && sameTag(tag(r), m.tags[u]))));
    if (same.every(Boolean)) return false;
    if (!await take()) return false;
    await tell();
    return true;
  })().catch(() => false).finally(() => { checking = null; });   // no connection: keep what we have
}

// A new worker (this file changed) takes its own copy; if that differs from what the open page runs, the page is told.
let changed = false;
self.addEventListener('install', e => e.waitUntil(take().then(c => { changed = c; return self.skipWaiting(); })));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim().then(() => changed && tell())));
self.addEventListener('message', e => { if (e.data === 'check') e.waitUntil(check()); });

async function trim(name) {
  const c = await caches.open(name), keys = await c.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - KEEP[name]))) await c.delete(k);
}
async function keep(name, url, res) {
  const c = await caches.open(name);
  await c.delete(url); await c.put(url, res); await trim(name);   // newest last, oldest dropped first
}

// Lesson and picture packs: the server's copy when there is a connection, the kept one when there isn't.
async function pack(req, name = PACKS) {
  const net = fetch(req, { signal: AbortSignal.timeout?.(30000) }).then(r => { if (r.ok && r.status === 200) keep(name, req.url, r.clone()).catch(() => {}); return r; });
  try {
    // a connection that hangs never leaves a page waiting: after three seconds the kept copy is used, and with none the page is told
    const slow = new Promise(f => setTimeout(f, 3000)).then(async () => await (await caches.open(name)).match(req.url) || net);
    return await Promise.race([net, slow]);
  } catch (e) {
    const hit = await (await caches.open(name)).match(req.url);
    if (hit) return hit;
    throw e;
  }
}

// The dictionary's files carry their version in the address, so a kept one is always right and is used at once.
async function word(req) {
  const c = await caches.open(DICT), hit = await c.match(req.url); if (hit) return hit;
  const r = await fetch(req); if (r.status === 200) c.put(req.url, r.clone()).then(async () => { const u = new URL(req.url); if (u.pathname.endsWith('/index.json')) for (const k of await c.keys()) if (new URL(k.url).search !== u.search) await c.delete(k); }).catch(() => {});
  return r;
}

// Sound is asked for in pieces. With a connection the piece comes from the server, and the whole file is fetched
// once in the background so that the chapter can be heard again without one.
const filling = new Set();
async function sound(req) {
  const range = req.headers.get('range'), c = await caches.open(SOUND);
  const whole = async () => {
    if (filling.has(req.url) || await c.match(req.url)) return;
    filling.add(req.url);
    try { const r = await fetch(req.url); if (r.status === 200) await keep(SOUND, req.url, r); } catch { /* next time */ } finally { filling.delete(req.url); }
  };
  try {
    const r = await fetch(req);
    if (r.ok) whole();
    return r;
  } catch (e) {
    const hit = await c.match(req.url);
    if (!hit) throw e;
    if (!range) return hit;
    const buf = await hit.arrayBuffer(), m = /bytes=(\d+)-(\d*)/.exec(range) || [], from = +m[1] || 0, to = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
    return new Response(buf.slice(from, to + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${buf.byteLength}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } });
  }
}

self.addEventListener('fetch', e => {
  const req = e.request, url = req.url.split('#')[0];
  if (req.method !== 'GET' || !inside(url)) return;
  const path = url.slice(BASE.length).split('?')[0];
  if (path.startsWith('voice/')) return e.respondWith(sound(req));
  e.respondWith((async () => {
    const name = await current();
    if (name) {
      const c = await caches.open(name), hit = await c.match(req.mode === 'navigate' ? BASE : url, { ignoreSearch: req.mode === 'navigate' });
      if (hit) return hit;
    }
    return /^(data|art)\//.test(path) ? path.startsWith('data/dict/') ? word(req) : pack(req) : fetch(req);
  })());
});
