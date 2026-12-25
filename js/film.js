// A film or a series, from its subtitle files to a course. Nothing here touches the screen or the network, and the files never leave the phone.
// read(bytes) -> text; cues(text) -> [{ at, to, zh, en }]; join(files) pairs Chinese files with English ones; study(eps, lex, knows) counts
// words; pick(study, n) chooses what to teach; build(...) makes the course: words in the order the film says them, five to a lesson.
import { segment } from './cloud-analyze.js';

const HAN = /[\u3400-\u9fff]/, HANS = /[\u3400-\u9fff]/g, COMMON = new Set('的一是不了在人有我他这中大来上个们到说你就那要下以生会着去之过家学对可她里后小么心多天而能好都然没日于起还发成事只作当想看文无开手十用主行方又如前所本见经头面公同三已老从动两长知民样现分将外但身些与高意进把法此实回二理美点月明其种声全工己话儿者向情部正名定女问力机给等几很业最间新什打便位因重被走电四第门相次东政海口使教西再平真听世气信北少关并内加化由却代军产入先山五太水万市眼体别处总才场师书比住员九笑性通目华报立马命张活难神数件安表原车白應該說這個們來時對會為過還沒開後麼樣話長問見覺得給讓嗎');
const share = t => { const h = t.match(HANS) || []; return h.length ? h.filter(c => COMMON.has(c)).length / h.length : 0; };
/** the text of a subtitle file, whatever it was saved as */
export function read(bytes) {
  const b = new Uint8Array(bytes), as = (enc, fatal) => new TextDecoder(enc, { fatal }).decode(b);
  if (b[0] === 0xff && b[1] === 0xfe) return as('utf-16le'); if (b[0] === 0xfe && b[1] === 0xff) return as('utf-16be');
  try { return as('utf-8', true); } catch { /* an older encoding: the one that gives everyday characters */ }
  const a = as('gb18030'), c = as('big5'); return share(c) > share(a) ? c : a;
}
const sec = s => { const m = /(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,](\d+))?/.exec(s); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +('0.' + (m[4] || 0)) : 0; };
export const clock = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, z = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${z}` : `${m}:${z}`; };
const CREDIT = /字幕|翻译[:：]|翻譯|校对|校對|时间轴|時間軸|压制|壓制|https?:|www\.|\.com/i;
const clean = s => s.replace(/\{[^}]*\}|<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[\u2669-\u266f#]+/g, '').replace(/[（(【\[][^）)】\]]*[）)】\]]/g, '').replace(/^\s*[-–—]+\s*/, '').replace(/\s+/g, ' ').trim();
function cue(at, to, body) {
  const zh = [], en = []; for (const l of body.map(clean)) if (l && !CREDIT.test(l)) (HAN.test(l) ? zh : /[a-z]/i.test(l) ? en : []).push(l);
  // the name of who speaks is no part of the line, and a gap stands for a comma in Chinese subtitles
  const z = zh.map(l => l.replace(/^[\u3400-\u9fff]{1,4}[:：]\s*/, '').replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g, '$1，')).filter(Boolean).join('，').replace(/([，。！？…])，/g, '$1');
  return { at, to, zh: z, en: en.join(' ') };
}
export function cues(text) {
  const ls = text.replace(/^\ufeff/, '').split(/\r\n|\r|\n/), out = [], add = c => { if (c.zh || c.en) out.push(c); };
  if (ls.some(l => /^Dialogue:/.test(l))) {   // .ass and .ssa: ten fields, the last one is the line
    for (const l of ls) { const m = /^Dialogue:\s*(.*)$/.exec(l); if (!m) continue; const f = m[1].split(','); add(cue(sec(f[1]), sec(f[2]), f.slice(9).join(',').split(/\\[Nn]/))); }
    const by = new Map(); for (const c of out) { const k = c.at.toFixed(1) + c.to.toFixed(1), o = by.get(k); if (o && (!o.zh || !c.zh)) { o.zh ||= c.zh; o.en ||= c.en; } else by.set(o ? k + out.indexOf(c) : k, c); }   // two languages, written as two lines with one time
    return [...by.values()].sort((a, b) => a.at - b.at);
  }
  if (ls.some(l => l.includes('-->'))) {
    for (let i = 0; i < ls.length; i++) {
      if (!ls[i].includes('-->')) continue; const [a, b] = ls[i].split('-->'), body = []; let j = i + 1;
      while (j < ls.length && !ls[j].includes('-->')) body.push(ls[j++]);
      if (j < ls.length) { while (body.length && !body.at(-1).trim()) body.pop(); if (/^\s*\d+\s*$/.test(body.at(-1) || '')) body.pop(); }   // the number of the next line
      add(cue(sec(a), sec(b), body)); i = j - 1;
    }
    return out;
  }
  // plain text, a script: one line is one line, with no times; a line of English under it is its translation
  for (const l of ls) { const c = cue(null, null, [l]); if (!c.zh && c.en && out.length && !out.at(-1).en) out.at(-1).en = c.en; else if (c.zh) out.push(c); }
  return out;
}
const stem = n => n.toLowerCase().replace(/\.(srt|vtt|ass|ssa|txt)$/, '').replace(/[._ -]*(zh|cn|chs|cht|chi|sc|tc|en|eng|english|chinese|hans|hant|简体|繁体|中文|英文|中英)([-_](cn|tw|hans|hant|us|gb))?$/g, ''), order = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
export const title = n => { const t = n.replace(/\.[^.]*$/, ''); const s = stem(n + '.srt').replace(/\.[^.]{2,4}$/, '').replace(/[._]+/g, ' ').replace(/\b(1080p|720p|2160p|4k|web-?dl|webrip|bluray|x26[45]|h26[45]|aac|hdtv)\b.*$/i, '').replace(/\bs?\d{0,2}e\d{1,3}\b.*$/i, '').trim(); return (s || t).replace(/\b[a-z]/g, c => c.toUpperCase()).slice(0, 60); };
/** files: [{ name, text }] -> episodes [{ name, cues }], each Chinese file with the English one that goes with it */
export function join(files) {
  const all = files.map(f => ({ name: f.name, cues: cues(f.text) })).sort(order), isZh = f => f.cues.filter(c => c.zh).length > f.cues.length * .3, zh = all.filter(f => f.cues.length && isZh(f)), en = all.filter(f => f.cues.length && !isZh(f));
  for (const f of zh) {
    const own = f.cues.filter(c => c.en).length > f.cues.length * .3, e = !own && (en.find(x => stem(x.name) === stem(f.name)) || (en.length === zh.length ? en[zh.indexOf(f)] : null));
    if (e) { let j = 0; for (const c of f.cues) if (c.at != null) { while (j < e.cues.length && e.cues[j].to < c.at) j++; const got = []; for (let k = j; k < e.cues.length && e.cues[k].at < c.to; k++) { const o = Math.min(c.to, e.cues[k].to) - Math.max(c.at, e.cues[k].at), l = Math.min(c.to - c.at, e.cues[k].to - e.cues[k].at); if (o > l * .5) got.push(e.cues[k].en); } c.en = got.join(' '); } }
    f.cues = f.cues.filter(c => c.zh);
  }
  return zh;
}
const word = t => t.kind === 'word' && t.lv > 0 && HAN.test(t.w);
/** knows(word, level) -> is it known. simple(text) gives simplified characters */
export function study(eps, lex, knows, simple = x => x) {
  const W = new Map(), lines = []; let all = 0, ok = 0;
  eps.forEach((ep, e) => { for (const c of ep.cues) {
    const ts = segment(simple(c.zh), lex), n = lines.length; lines.push({ e, at: c.at, to: c.to, en: c.en, ts });
    for (const t of ts) if (word(t)) { all++; if (knows(t.w, t.lv)) { ok++; continue; } const w = W.get(t.w) || W.set(t.w, { w: t.w, p: t.p, g: t.g, pos: t.pos, lv: t.lv, n: 0, first: n, lines: [] }).get(t.w); w.n++; if (w.lines.at(-1) !== n) w.lines.push(n); }
  } });
  // names, and rare words outside HSK that come once or twice, are left alone
  const words = [...W.values()].filter(w => w.g && !/surname|\(name\)/i.test(w.g) && (w.lv < 8 || w.n > 2 && w.w.length > 1)).sort((a, b) => b.n - a.n || a.lv - b.lv || a.first - b.first);
  return { words, lines, all, ok, eps: eps.map(x => ({ name: x.name, to: x.cues.at(-1)?.to ?? null })) };
}
/** how much of what is said is understood now, and after learning these words */
export const cover = (st, ws) => [st.ok, st.ok + ws.reduce((a, w) => a + w.n, 0)].map(n => Math.floor(100 * n / (st.all || 1)));
// the line that shows a word best: short, whole, translated, with little else in it that is new
const best = (st, w, news) => [...new Set(w.lines)].slice(0, 60).map(n => { const l = st.lines[n], ts = l.ts.filter(t => t.kind !== 'punct'), odd = ts.filter(t => t.w !== w.w && news.has(t.w)).length; return [(l.en ? 0 : 3) + odd * 2 + Math.abs(ts.length - 7) * .5 + (ts.length < 3 ? 3 : 0), l]; }).sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => x[1]);
export function build(st, ws, size = 5) {
  const news = new Set(st.words.map(w => w.w)), sorted = [...ws].sort((a, b) => a.first - b.first), groups = [], gloss = {};
  for (let i = 0; i < sorted.length; i += size) groups.push(sorted.slice(i, i + size)); if (groups.length > 1 && groups.at(-1).length < 3) groups.at(-2).push(...groups.pop());
  const line = (l, w) => { for (const t of l.ts) if (t.g && t.kind === 'word') gloss[t.w] = t.g; return { t: l.ts.map(t => t.w), p: l.ts.map(t => t.p || ''), e: l.en || '', i: l.ts.findIndex(t => t.w === w), at: l.at, ep: l.e }; };
  const words = sorted.map(w => ({ w: w.w, p: w.p, g: w.g, pos: w.pos, lv: w.lv, lines: best(st, w, news).map(l => line(l, w.w)) }));
  const at = w => { const l = st.lines[w.first]; return [l.e, l.at]; };
  // what can be watched after each lesson: from its first word to the next lesson's
  return { words, gloss, lessons: groups.map((g, i) => ({ words: g.map(w => w.w), from: i ? at(g[0]) : [0, st.lines[0].at == null ? null : 0], to: groups[i + 1] ? at(groups[i + 1][0]) : [st.eps.length - 1, st.eps.at(-1).to] })) };
}
