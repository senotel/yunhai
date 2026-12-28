// node tools/files.mjs   writes data/files.json: every file of the app with a mark of its content (the first 16 signs of its SHA-256).
//   core  what the app needs to start and to open any page: kept on the phone as one whole copy (sw.js)
//   packs lessons, pictures and sound, [mark, size]: kept on the phone as they are used, and ahead of time (js/offline.js)
// The service worker compares marks instead of asking about every file, so an update is one small question and only what changed is fetched.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { posix } from 'node:path';
process.chdir(new URL('..', import.meta.url).pathname);
const SEEDS = ['index.html', 'manifest.webmanifest', 'data/outline.json', 'data/words.json', 'data/dict.json', 'data/voice0.json', 'content/guide.json', 'data/above.json', 'data/trip.json', 'data/navigator.json', 'data/camp.json', 'data/stories.json', 'sfx/yunhai.mp3',
  'img/mark.svg', 'img/senotel.svg', 'img/icon-48.png', 'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png', 'img/icon-192-maskable.png', 'img/icon-512-maskable.png'];
const mark = b => createHash('sha256').update(b).digest('hex').slice(0, 16);
const core = {}, todo = [...SEEDS];
while (todo.length) {
  const f = todo.pop(); if (core[f]) continue; const b = readFileSync(f); core[f] = mark(b);
  const kind = /\.(html|css|js)$/.exec(f)?.[1]; if (!kind) continue; const text = b.toString(), found = [];
  if (kind === 'html') for (const m of text.matchAll(/(?:href|src)="([^"#:]+)"/g)) found.push(m[1]);
  if (kind === 'css') for (const m of text.matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!/^(data:|#)/.test(m[1])) found.push(m[1]);
  if (kind === 'js') for (const m of text.matchAll(/(?:from|import|new URL)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) found.push(m[1]);
  for (const x of found) { const n = posix.normalize(posix.join(posix.dirname(f), x.split('?')[0])); if (n !== '.' && n !== './' && !n.startsWith('..') && existsSync(n) && statSync(n).isFile()) todo.push(n); }
}
// data/dict and data/lang carry their own version in every address (js/dictionary.js, js/langs.js); the model that hears speech keeps itself (js/speech-own.js)
const packs = {}, walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const f = d + '/' + e.name; if (e.isDirectory()) { if (f !== 'data/dict' && f !== 'data/lang') walk(f); } else if (!core[f] && f !== 'data/files.json') { const b = readFileSync(f); packs[f] = [mark(b), b.length]; } } };
for (const d of ['data', 'art', 'voice', 'sfx', 'film']) if (existsSync(d)) walk(d);
packs['speech/readings.txt'] = [mark(readFileSync('speech/readings.txt')), statSync('speech/readings.txt').size];
const sort = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1)), all = { core: sort(core), packs: sort(packs) };
writeFileSync('data/files.json', JSON.stringify({ v: mark(JSON.stringify(all) + mark(readFileSync('sw.js'))), ...all }));
console.log(Object.keys(core).length, 'to start,', Object.keys(packs).length, 'packs');
