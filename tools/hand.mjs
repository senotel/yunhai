// data/hand.bin: every character of the dictionary as strokes, for js/draw-match.js. node tools/hand.mjs FOLDER (the unpacked npm package hanzi-writer-data) FREQ.txt (characters, commonest first)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pack } from '../js/draw-match.js';
const [dir, freq] = process.argv.slice(2), rank = new Map([...readFileSync(freq, 'utf8').trim()].map((c, i) => [c, i])), chs = readdirSync(dir).filter(f => /^.\.json$/u.test(f) && f.length === 6).map(f => f[0]).filter(c => rank.has(c)).sort((a, b) => rank.get(a) - rank.get(b));
const all = chs.map(c => pack(JSON.parse(readFileSync(`${dir}/${c}.json`)).medians.map(s => s.map(([x, y]) => [x, 900 - y])))), n = chs.length, head = Buffer.alloc(4 + 3 * n); head.writeUInt32LE(n);
chs.forEach((c, i) => { head.writeUInt16LE(c.charCodeAt(0), 4 + 2 * i); head[4 + 2 * n + i] = all[i].length / 12; });
writeFileSync('data/hand.bin', Buffer.concat([head, ...all.map(f => Buffer.from(Array.from(f, v => Math.max(0, Math.min(255, Math.round(v * 255))))))])); console.log(n, 'characters');
