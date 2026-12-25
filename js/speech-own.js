// The listening model on this device: fetched once, by itself, soon after the app opens (ahead), kept in a cache of its own, run in a worker.
const FILES = { code: ['ort.mjs', 76975], wasm: ['ort.wasm.gz', 3799557], model: ['ear.onnx.gz', 3442115] }, CACHE = 'yunhai-speech-1', FLAG = 'yunhai.speech';
export const MB = 7;
let worker = null, live = false, loading = null, id = 0; const wait = new Map();
export const can = () => !!(globalThis.Worker && globalThis.caches && globalThis.DecompressionStream && globalThis.WebAssembly && globalThis.AudioWorkletNode);
export const loaded = () => live;
export const saved = () => { try { return localStorage.getItem(FLAG) === CACHE; } catch { return false; } };
const send = (job, arg, move = []) => new Promise((ok, no) => { wait.set(++id, [ok, no]); worker.postMessage([id, job, arg], move); });
function die(e) { for (const [, no] of wait.values()) no(e); wait.clear(); worker?.terminate(); worker = null; live = false; }

async function bring(onProgress) {
  const c = await caches.open(CACHE), total = Object.values(FILES).reduce((s, f) => s + f[1], 0); let got = 0;
  for (const k of await caches.keys()) if (k.startsWith('yunhai-speech') && k !== CACHE) caches.delete(k);
  const out = {};
  for (const [name, [file, size]] of Object.entries(FILES)) {
    const url = new URL('../speech/' + file, import.meta.url).href; let r = await c.match(url), body = null;
    if (r) { body = await r.arrayBuffer(); if (body.byteLength !== size) body = null; }
    if (body) { got += size; onProgress(got / total); } else {
      try { r = await fetch(url, { cache: 'no-cache' }); } catch { throw Object.assign(new Error(file), { code: 'offline' }); }
      if (!r.ok) throw Object.assign(new Error(file + ' ' + r.status), { code: 'offline' });
      const parts = []; let n = 0;
      try { for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onProgress(Math.min(1, (got + n) / total)); } }
      catch { throw Object.assign(new Error(file), { code: 'offline' }); }
      if (n !== size) throw Object.assign(new Error(file + ' is ' + n), { code: 'offline' });     // cut short, or a new version is on its way
      body = await new Blob(parts).arrayBuffer(); got += size;
      await c.put(url, new Response(body)).catch(() => {});                                      // no room to keep it: it still works this time
    }
    out[name] = file.endsWith('.gz') ? await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : body;
  }
  return out;
}
// brings the files over quietly, without starting anything; what is already here is left alone
export async function ahead() { if (!can() || saved() || globalThis.navigator?.connection?.saveData) return; await bring(() => {}); try { localStorage.setItem(FLAG, CACHE); } catch { /* private window */ } }
export function load(onProgress = () => {}) {
  if (live) { onProgress(1); return Promise.resolve(); }
  return loading ||= (async () => {
    const f = await bring(onProgress);
    worker = new Worker(new URL('./speech-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: [n, r, e] }) => { const w = wait.get(n); wait.delete(n); if (w) e ? w[1](new Error(e)) : w[0](r); };
    worker.onerror = e => die(new Error(e.message || 'worker'));
    try { await send('load', f, [f.wasm, f.model]); } catch (e) { die(e); throw e; }
    live = true; try { localStorage.setItem(FLAG, CACHE); } catch { /* private window */ }
    navigator.storage?.persist?.().catch(() => {});
  })().finally(() => { loading = null; });
}
// Listening along: begin(), then hear(sound) as it comes, then judge(null, want). Or judge(sound, want) in one go.
export const begin = () => { if (live) send('reset').catch(() => {}); };
export const hear = x => { if (live) send('push', x, [x.buffer]).catch(() => {}); };
export const judge = (x, want) => send('judge', { x, want });
export async function forget() { die(new Error('gone')); try { localStorage.removeItem(FLAG); } catch { /* nothing kept */ } await caches.delete(CACHE); }
