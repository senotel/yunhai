// The one place that talks to Yunhai's AI server (server/worker.js). Until `at` holds its address, Writing Check is not shown
// and the translator answers only from its worked examples. The app never holds a key, and never says which plan a learner is on.
import { C, keep } from './cloud-store.js';
export const SERVER = { at: '', wait: 30000 };
export const open = () => !!SERVER.at;
export const ONCE = { check: 300, translate: 500 };
export const SORRY = {
  long: 'That is longer than one check can take. Try a part of it.', language: 'Write in Chinese characters and it can be checked.',
  limit: 'That is everything for today. It starts again tomorrow.', busy: 'The server is busy. Try again in a moment.',
  unsure: 'There is no sure answer for this one. Try a shorter sentence, or put it another way.', offline: 'No connection just now. Your writing is still here.' };
const today = () => new Date().toISOString().slice(0, 10);
export const left = kind => C.left?.day === today() ? C.left[kind] : undefined;
export async function post(kind, body, f = globalThis.fetch) {
  if (!C.id) { C.id = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); keep(); }
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), SERVER.wait); let r;
  try { r = await (await f(SERVER.at + '/' + kind, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, id: C.id }), signal: ctl.signal })).json(); if (typeof r?.ok !== 'boolean') throw 0; }
  catch { return { ok: false, reason: 'offline', message: SORRY.offline }; } finally { clearTimeout(timer); }
  if (Number.isFinite(r.left)) { C.left = { ...(C.left?.day === today() ? C.left : {}), day: today(), [kind]: r.left }; keep(); }
  return r.ok ? r : { ...r, message: SORRY[r.reason] || SORRY.busy };
}

/* ---------- what changed ---------- */
const len = s => [...s].length;
// Which characters of b are not in a, in order (longest common run of characters): these are what changed.
export function added(a, b) {
  const x = [...a], y = [...b], L = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = new Set(); let i = 0, j = 0;
  while (j < y.length) if (i < x.length && x[i] === y[j]) { i++; j++; } else if (i < x.length && L[i + 1][j] >= L[i][j + 1]) i++; else out.add(j++);
  return out;
}
// the words of the better text, the ones holding a change marked
export function marked(text, better, words) { const ch = added(text, better); let at = 0; return words.map((w, i) => { const a = at; at += len(w); return [...Array(at - a).keys()].some(k => ch.has(a + k)) ? i : -1; }).filter(i => i >= 0); }
