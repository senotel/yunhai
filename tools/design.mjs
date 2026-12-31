// node tools/design.mjs          writes every designed chapter (content/design/*.json) into data/: its steps, its road, its new places for words
// node tools/design.mjs --list   also prints the lines nobody has recorded yet
// Run it after tools/build.py, which starts data/ from the beginning. Running it twice changes nothing.
// A designed chapter is written step by step by hand (js/exercises.js, planned). In the source a line stands plain when the course already has it: its
// pinyin, senses and English come from there. A new line is written word by word, with spaces, and its English after " = ". 走#2 names the second
// meaning in data/dict.json, 长|zhǎng a reading.
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
process.chdir(new URL('..', import.meta.url).pathname);
const R = f => JSON.parse(readFileSync(f)), put = (f, d) => { const s = JSON.stringify(d), old = readFileSync(f, 'utf8'), nl = old.endsWith('\n') ? '\n' : ''; if (s + nl !== old) { writeFileSync(f, s + nl); console.log('written', f); } };
const plain = s => s.t.join(''), isPunct = t => /^[^\p{L}\p{N}]+$/u.test(t), han = /[\u4e00-\u9fff]/;
export const sources = () => ['content/design', 'content/summit'].flatMap(d => existsSync(d) ? readdirSync(d).filter(f => f.endsWith('.json')).sort().map(f => R(d + '/' + f)) : []);

const themes = Array.from({ length: 16 }, (_, i) => R(`data/theme${i + 1}.json`)), more = Array.from({ length: 16 }, (_, i) => R(`data/more${i + 1}.json`)), words = R('data/words.json'), grammar = R('data/grammar.json'), dict = R('data/dict.json'), outline = R('data/outline.json');
// every line the course has, and how each word is read and meant in it
const have = {}, read = {};
const walk = (o, own) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(x => walk(x, own)); if (Array.isArray(o.t) && Array.isArray(o.p) && o.t.every(x => typeof x === 'string')) { if (o.e) have[plain(o)] ||= o; o.t.forEach((t, i) => { if (o.p[i]) { const k = o.p[i] + ' ' + (o.m?.[i] || 0); ((read[t] ||= {})[k] = (read[t][k] || 0) + 1); } }); } for (const [k, v] of Object.entries(o)) if (k !== 'design') walk(v, own); };
walk(themes); walk(words); walk(more); walk(grammar);
const byWord = {}; for (const w of Object.values(words)) byWord[w.w] ||= w;
const wOf = Object.fromEntries(Object.values(words).map(w => [w.k, w.w]));
const bad = [], fresh = new Set();
export function sentence(src, k) {
  if (typeof src !== 'string') return src; const [zh, e] = src.split(' = ').map(x => x.trim()); let s;
  if (!e) { s = have[zh]; if (!s) { bad.push('no such line: ' + zh); return null; } s = { t: s.t, p: s.p, e: s.e, ...(s.m ? { m: s.m } : {}) }; }
  else {
    const t = [], p = [], m = {}; zh.split(/\s+/).forEach((x, i) => { const [, z, , n, , r0] = /^([^#|]+)(#(\d+))?(\|(.+))?$/.exec(x), r = r0?.replace(/~/g, ' '); t.push(z); if (isPunct(z)) { p.push(''); return; }
      const best = Object.entries(read[z] || {}).filter(([y]) => !r || y.startsWith(r + ' ')).sort((a, b) => b[1] - a[1])[0], py = r || best?.[0].replace(/ \d$/, '') || byWord[z]?.p; if (!py) bad.push(`how is ${z} read? ${zh}`); p.push(py || '');
      if (n && n !== '1') m[i] = +n; });
    // 不 and 一 as they are said here; the 不 of 够不够 is light
    const tone = x => { const c = [...(x || '').normalize('NFC')].find(c => 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'.includes(c)); return c ? 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'.indexOf(c) % 4 + 1 : 0; };
    t.forEach((x, i) => { if (x === '不') p[i] = t[i - 1] === t[i + 1] ? 'bu' : tone(p[i + 1]) === 4 ? 'bú' : 'bù'; if (x === '啊' && !i) p[i] = t[1] === '？' ? 'á' : 'ā'; if (x === '一' && t[i + 1] && !isPunct(t[i + 1])) p[i] = tone(p[i + 1]) === 4 || t[i + 1] === '个' ? 'yí' : 'yì'; });
    fresh.add(t.join(' ')); s = { t, p, e, ...(Object.keys(m).length ? { m } : {}) };
  }
  if (k) { const i = s.t.indexOf(k); if (i >= 0) s.i = i; else if (k !== true) bad.push(`${k} is not a word of ${plain(s)}`); }
  return s;
}
// how a word is read most often in the course
const say = w => { const y = byWord[w]?.p || Object.entries(read[w] || {}).sort((a, b) => b[1] - a[1])[0]?.[0].replace(/ \d$/, ''); if (!y) bad.push('how is ' + w + ' read?'); return y; };
const step = st => {
  const o = { ...st }, S = x => sentence(x);
  if (typeof o.s === 'string') o.s = sentence(o.s, ['cloze', 'type', 'meaning', 'listen', 'spell', 'speak', 'word', 'write', 'order'].includes(o.type) ? wOf[o.k] || o.k : null);
  if (o.type === 'cloze' && o.opts && !o.xp) o.xp = Object.fromEntries(o.opts.filter(x => x !== o.k && !byWord[x]).map(x => [x, say(x)]));
  if (o.c && typeof o.c === 'object') o.c = { ...o.c, a: S(o.c.a), b: S(o.c.b) };
  if (o.hear) o.hear = S(o.hear);
  if (o.type === 'wait') o.o = o.o.map(x => ({ ...x, s: S(x.s), ...(x.r ? { r: S(x.r) } : {}) }));
  if (o.type === 'wheel') { const line = S; o.o = o.o.map(x => { const s = line(x.s), at = plain(s).indexOf(x.z); if (at < 0) bad.push(x.z + ' is not in ' + plain(s)); let c = 0; const p = s.t.map((t, i) => { const a = c; c += t.length; return a >= at && a < at + x.z.length ? s.p[i] : ''; }).filter(Boolean).join(' '); return { z: x.z, p, s }; }); }
  if (o.type === 'socket') { o.i = o.s.t.indexOf(st.i); if (o.i < 0) bad.push('socket: ' + st.i); o.x = o.x.map(x => { const s = S(x.s); return { ...x, p: s.p[s.t.indexOf(x.w)] || '', s }; }); }
  if (o.type === 'heard' || o.type === 'reads') o.s = o.s.map(x => ({ ...x, s: S(x.s) }));
  if (o.type === 'gaps') o.r = o.r.map(x => ({ s: sentence(x.s, x.w) }));
  if (o.type === 'hinge') { o.a = S(o.a); o.o = o.o.map(x => ({ ...x, b: S(x.b) })); }
  if (o.type === 'gq') {
    // a question the grammar point already has, by its sentence; or a new one, written out: fill the open place (i) from o
    const p = grammar.points.find(p => p.id === o.gid), x = o.o ? { q: 'fill', o: o.o, oe: o.oe, op: o.op || o.o.map(w => w === st.i ? o.s.p[o.s.t.indexOf(w)] : say(w)), why: o.why, s: { ...o.s, i: o.s.t.indexOf(st.i) } } : [...p.steps, ...p.more].find(x => plain(x.s) === plain(o.s) && x.q !== 'build'); if (!x) { bad.push('no such question: ' + plain(o.s)); return o; }
    if (x.s.i < 0) bad.push('gq: ' + st.i); return { type: 'gq', q: x.q, gid: o.gid, s: x.s, ...(x.bad ? { bad: x.bad } : {}), ...(x.ask ? { ask: x.ask } : {}), ...(x.o ? { o: x.o } : {}), ...(x.oe ? { oe: x.oe } : {}), ...(x.op ? { op: x.op } : {}), ...(x.q === 'fix' ? {} : { a: x.q === 'fill' ? x.o.indexOf(x.s.t[x.s.i]) : x.a }), why: x.why };
  }
  return o;
};

/* ---------- the chapters ---------- */
const said = new Set(); for (let i = 0; i < 20; i++) { const f = `data/voice${i}.json`; if (existsSync(f)) for (const [, l] of Object.entries(R(f))) if (Array.isArray(l)) for (const c of l) if (Array.isArray(c) && c[2] !== -1) said.add(c[0]); }
export const lines = steps => { const out = new Set(), add = s => s && out.add(plain(s)); for (const s of steps) { add(s.s?.t && s.s); add(s.hear); add(s.c?.a); add(s.c?.b); s.o?.forEach?.(x => { add(x.r); if (s.type === 'wait') add(x.s); if (s.type === 'wheel') add(x.s); if (s.type === 'hinge') out.add(plain(s.a) + x.w + plain(x.b)); }); if (s.type === 'socket') s.x.forEach(x => add(x.s)); if (s.type === 'heard' || s.type === 'reads') s.s.forEach(x => add(x.s)); if (s.type === 'gaps') s.r.forEach(x => add(x.s)); if (s.type === 'pull') { s.of.forEach(x => out.add(x.z)); out.add(s.w.w); } if (s.type === 'doors') { [s.a, s.b].forEach(x => out.add(x.w)); s.items.forEach(x => out.add(x.z)); } } return [...out].filter(x => han.test(x)); };
const all = [];
for (const src of sources()) {
  const unit = themes.flatMap(t => t.units).find(u => u.id === src.id), th = themes.findIndex(t => t.units.includes(unit)), ou = outline.flatMap(t => t.units).find(u => u.id === src.id);
  if (src.summit) {   // a chapter made from the plan (docs/hsk5-plan): its own stops, kept in a file of its own that is read when a lesson of it opens
    const q = Object.fromEntries(Object.entries(src.q).map(([n, l]) => [n, l.map(step)]));
    unit.lessons = src.lessons.map((ws, i) => ({ grammar: null, ...unit.lessons[i], words: ws })); for (const l of unit.lessons) delete l.hand; ou.names = src.names; ou.nodes = [...src.nodes, { n: 'v', type: 'cards', t: 'Recall check', job: 'Hand the chapter to your long-term memory', ic: 'cards', review: true }]; delete ou.g; delete ou.parts;
    const es = Object.entries(words), own = src.lessons.flat(), here = es.map(([, w], i) => w.u === src.id ? i : -1).filter(i => i >= 0), mine = own.map(k => es.find(([, w]) => w.k === k && w.u === src.id)); if (mine.some(x => !x) || mine.length !== here.length) bad.push('words of ' + src.id); else here.forEach((at, j) => { words[at] = mine[j][1]; });
    const out = { q, home: {} }; mkdirSync('data/summit', { recursive: true }); const f = `data/summit/${src.id}.json`; if (!existsSync(f)) writeFileSync(f, '{}'); put(f, out);
    const L = x => ({ ...x, ...(typeof x.s === 'string' ? { s: sentence(x.s, x.i) } : {}) }); grammar.points = grammar.points.filter(p => p.u !== src.id); for (const p of src.points) grammar.points.push({ ...p, ...(p.ex ? { ex: p.ex.map(x => sentence(x)) } : {}), ...(p.d ? { d: { ...p.d, new: { ...p.d.new, s: sentence(p.d.new.s) } } } : {}), steps: p.steps.map(L).map(({ i, ...x }) => ({ ...x, ...(x.q === 'fill' ? { a: 0 } : {}) })), more: p.more.map(L) });
    all.push([src.id, [...Object.values(q).flat(), ...src.points.flatMap(p => (p.ex || []).map(x => ({ s: sentence(x) })))]]); continue;
  }
  // which stop teaches a word: the order of data/words.json follows
  if (src.words) { src.words.forEach((ws, i) => { unit.lessons[i].words = ws; }); const own = src.words.flat(), es = Object.entries(words), at = es.findIndex(([, w]) => w.u === src.id), rest = es.filter(([, w]) => w.u !== src.id), mine = own.map(k => es.find(([, w]) => w.k === k && w.u === src.id)); if (mine.some(x => !x) || mine.length !== es.length - rest.length) bad.push('words of ' + src.id); else if (Array.isArray(words)) { words.splice(0, words.length, ...[...rest.slice(0, at), ...mine, ...rest.slice(at)].map(([, w]) => w)); } else { const next = Object.fromEntries([...rest.slice(0, at), ...mine, ...rest.slice(at)]); for (const k of Object.keys(words)) delete words[k]; Object.assign(words, next); } }
  const q = Object.fromEntries(Object.entries(src.q).map(([n, l]) => [n, l.map(step)]));
  unit.design = { q, ...(src.upto ? { upto: src.upto } : {}), ...(src.pic ? { pic: src.pic } : {}), home: Object.fromEntries(Object.entries(src.home || {}).map(([k, s]) => [k, sentence(s, k)])) };
  Object.assign(ou, { names: src.names, parts: src.parts, can: Object.fromEntries(Object.entries(src.can).map(([n, l]) => [n, l.map(([en, s]) => ({ s: sentence(s), en }))])), out: src.out, steps: Object.fromEntries(Object.entries(q).map(([n, l]) => [n, l.length])) });
  if (src.road) { ou.g = src.road.map(([n, at]) => ({ ...ou.g.find(g => g.n === n), at })); for (const [n, at] of src.road) grammar.points.find(p => p.u === src.id && p.n === n).at = at; const ps = grammar.points, i0 = ps.findIndex(p => p.u === src.id), mine = src.road.map(([n]) => ps.find(p => p.u === src.id && p.n === n)); ps.splice(i0, mine.length, ...mine); }
  const later = themes.flatMap(t => t.units), nx = later[later.findIndex(u => u.id === src.id) + 1]; if (!src.next && nx) delete nx.before;   // (what an earlier version left there)
  let extra = []; if (src.next) { const to = themes.flatMap(t => t.units).find(u => u.id === src.next.id), { id, ...ns } = src.next; to.before = Object.fromEntries(Object.entries(ns).map(([n, l]) => [n, l.map(step)])); extra = Object.values(to.before).flat(); }
  all.push([src.id, [...Object.values(q).flat(), ...extra, ...Object.values(unit.design.home).map(s => ({ s })), ...Object.values(ou.can).flat()]]);
}
if (bad.length) { console.error([...new Set(bad)].join('\n')); process.exit(1); }
// the meanings chosen here (#n, or the usual one) are kept with all the others a reader has decided (content/senses.json, tests/senses.test.js)
const senses = R('content/senses.json'); let added = 0;
for (const [, ss] of all) { const go = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o.t) && Array.isArray(o.p)) { const k = o.t.join(' '), flat = p => (p || '').replace(/ /g, ''), pick = o.t.map((t, i) => { const l = senses.words[t]; if (!Array.isArray(l) || l.length < 2) return ''; const d = dict[t], rs = Array.isArray(d) ? d.map(x => Array.isArray(x) ? x[0] : '') : []; return t + (o.m?.[i] || 1 + Math.max(0, rs.findIndex(r => !r || r === flat(o.p[i])))); }).filter(Boolean).join(' '); if (pick && senses.in[k] !== pick) { if (senses.in[k] && have[plain(o)] && !fresh.has(k)) return; senses.in[k] = pick; added++; } return; } Object.values(o).forEach(go); }; go(ss); }
if (added) { const f = 'content/senses.json', s = readFileSync(f, 'utf8'), at = s.lastIndexOf('\n}}'), was = R(f).in, line = ([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v); let out = s.slice(0, at); const news = []; for (const e of Object.entries(senses.in)) if (was[e[0]] == null) news.push(line(e)); else if (was[e[0]] !== e[1]) out = out.replace(line([e[0], was[e[0]]]), line(e)); writeFileSync(f, out + (news.length ? ',\n' + news.join(',\n') : '') + s.slice(at)); console.log(added, 'lines added to', f); }
{ const f = 'content/senses.json', news = sources().flatMap(d => Object.entries(d.dict || {})).filter(([t]) => senses.words[t] == null); if (news.length) { const head = '{"words": {\n'; writeFileSync(f, readFileSync(f, 'utf8').replace(head, head + news.map(([t, g]) => JSON.stringify(t) + ': ' + JSON.stringify(g) + ',\n').join(''))); } for (const [t, g] of sources().flatMap(d => Object.entries(d.dict || {}))) { senses.words[t] ??= g; dict[t] ??= g; } put('data/dict.json', dict); }
// a meaning the sources have and the dictionary of the app has not yet
{ let more1 = 0; for (const [t, l] of Object.entries(senses.words)) if (Array.isArray(l) && l.length > 1 && Array.isArray(dict[t]) && dict[t].length < l.length) { dict[t] = l; more1++; } if (more1) { put('data/dict.json', dict); console.log(more1, 'words with new meanings'); } }
// the search index (tools/topics.py) keeps one row a word, in the order of data/words.json: the rows move with the words
{ const tp = R('data/topics.json'), ks = Object.values(words).map(w => w.k); if (tp.k.join() !== ks.join()) { const f = 'data/topics.bin', bin = readFileSync(f), out = Buffer.from(bin), d = tp.dim, row = i => (tp.n[0] + i) * d, was = new Map(tp.k.map((k, i) => [k, i])); if (ks.length !== was.size || ks.some(k => !was.has(k))) throw Error('data/topics.json has other words: run tools/topics.py'); ks.forEach((k, i) => bin.copy(out, row(i), row(was.get(k)), row(was.get(k)) + d)); writeFileSync(f, out); tp.k = ks; put('data/topics.json', tp); } }
themes.forEach((t, i) => put(`data/theme${i + 1}.json`, t)); put('data/words.json', words); put('data/grammar.json', grammar); put('data/outline.json', outline);
for (const [id, ss] of all) { const miss = lines(ss).filter(x => !said.has(x)); console.log(id, lines(ss).length, 'lines,', miss.length, 'without a recording'); if (process.argv.includes('--list')) console.log(miss.join('\n')); }
if (process.argv.includes('--senses')) for (const [, ss] of all) { const seen = new Set(), show = s => s?.t && !have[plain(s)] && !seen.has(plain(s)) && (seen.add(plain(s)), console.log(plain(s), '|', s.t.map((t, i) => Array.isArray(dict[t]) ? `${t}=${[].concat(dict[t][(s.m?.[i] || 1) - 1]).at(-1)}` : dict[t] || isPunct(t) || byWord[t] ? '' : `${t}??`).filter(Boolean).join('; '), '|', s.p.join(' '))); const go = o => { if (!o || typeof o !== 'object') return; show(o); Object.values(o).forEach(go); }; go(ss); }
