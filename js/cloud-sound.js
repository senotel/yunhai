// Pronunciation, the part that needs no page and no microphone: a word or line cut into syllables, each with the tone that is
// written and the tone that is said (and why they differ), how to make the sounds English speakers get wrong, near sounds to
// compare by ear, and the learner's own pitch line laid over the right one.
//   sounds(tokens, pinyins)   -> [{ c, p, base, ini, fin, cite, said, half, shape, saidP, why }] or null when text and pinyin do not fit
//   tipsFor(syllables)        -> [{ key, title, how, slip }]         written for Yunhai
//   neighbours(base, tone)    -> [{ base, tone, p, why }]            syllables that exist and are easily taken for this one
//   shapeOf(tone, half, prev) -> [[x, level]…]                       the tone as a line, levels 1 (low) to 5 (high)
//   wavSamples(buffer), voicedRuns(f0), overlay(f0, syllables) -> the learner's line, by syllable where the recording allows it
// The cutting into syllables and the rules for spoken tones are the speaking engine's own (js/speech-text.js), so that what is
// shown here and what the engine listens for cannot disagree.
import { target, parts, write, SYLLABLES } from './speech-text.js';

const TONE = ['', 'first', 'second', 'third', 'fourth', 'neutral'];
export const toneName = t => TONE[t] || '';
// 1 high and level, 2 rising, 3 low (with a rise only when nothing follows), 4 falling, 5 short and light
// the rise a third tone drops when another syllable follows: drawn dotted, so that it still looks like the third tone it is
export const DROPPED = [[.6, 1], [1, 4]];
export function shapeOf(tone, half = false, prev = 0) {
  if (tone === 1) return [[0, 5], [1, 5]];
  if (tone === 2) return [[0, 3], [1, 5]];
  if (tone === 3) return half ? [[0, 2.4], [.45, 1], [.6, 1]] : [[0, 2.4], [.45, 1], [1, 4]];
  if (tone === 4) return [[0, 5], [1, 1]];
  const y = { 1: 2, 2: 3, 3: 4, 4: 1 }[prev] || 2.5; return [[.35, y], [.65, y]];
}
const AFTER = { 1: 'a little below the middle', 2: 'in the middle', 3: 'fairly high, where the third tone would have risen to', 4: 'low' };

export function sounds(text, pinyin) {
  const want = target(text, pinyin); if (!want) return null;
  return want.map((x, i) => {
    const n = want[i + 1], prev = want[i - 1], [ini, fin] = x.r ? ['', 'er'] : parts(x.base);
    const cite = x.c === '一' && x.tone !== 5 ? 1 : x.c === '不' && x.tone !== 5 ? 4 : x.tone, said = x.say[0];
    const follows = !!n && !x.stop, half = said === 3 && follows;
    const before = want.slice(0, i).reverse().find(y => !y.r), pv = before ? before.say[0] : 0;   // the r of 哪儿 is not a syllable: 了 after it follows 哪
    let why = '';
    if (x.base === 'r') why = 'The r is not a syllable of its own. Curl the tongue back at the end of the syllable before it.';
    else if (x.c === '一' && said !== 1 && said !== 5) why = said === 2 ? '一 is yī when it stands alone or counts. Before a fourth tone it is said yí, rising.' : '一 is yī when it stands alone or counts. Before a first, second or third tone it is said yì, falling.';
    else if (x.c === '不' && said === 2) why = '不 is bù. Before another fourth tone it rises instead: bú.';
    else if (x.tone === 3 && said === 2) why = 'Two third tones in a row: the first one rises, like a second tone. It is still written with the third tone mark.';
    else if (half) why = 'Before another syllable the third tone stays low and does not come back up. The full dip and rise is kept for the end of a phrase.';
    else if (said === 5 && !x.r) why = `A neutral tone is short and light, with no shape of its own. After a ${toneName(pv) || 'full'} tone it lands ${AFTER[pv] || 'lightly'}.`;
    return { c: x.c, p: x.p, base: x.base, r: !!x.r, ini, fin, tone: x.tone, cite, said, half, stop: !!x.stop, shape: x.base === 'r' ? [] : shapeOf(said, half, pv), saidP: x.base === 'r' ? 'r' : write(x.base, said), differs: x.base !== 'r' && (said !== cite || half), why };
  });
}

/* ---------- how to make the sounds ---------- */
const T = (title, how, slip = '') => ({ title, how, slip });
const INI = {
  zh: T('zh', 'Curl the tip of the tongue back until it touches the roof of the mouth just behind the ridge, then let go into the vowel. Close to the j of “jump”, but with the tongue tip up and back, and no puff of air.', 'Easily said as English j, or flattened into z.'),
  ch: T('ch', 'The same place as zh, tongue tip curled back, released with a strong puff of air. Hold a hand in front of the mouth: you should feel it.', 'Easily said as the ch of “cheese”, which is made further forward and is really q.'),
  sh: T('sh', 'Curl the tongue tip back toward the roof of the mouth without touching, and let air hiss over it. The lips stay relaxed. It sounds darker and hollower than English sh.', 'Easily said with the flat tongue of English sh, which a Chinese ear hears as x.'),
  r: T('r', 'Make sh, then add your voice: the tongue tip stays curled back and still, and the lips do not round. A soft buzz, between the s of “measure” and an English r.', 'Easily said as English r with pushed-out lips, or rolled.'),
  j: T('j', 'Put the tip of the tongue down behind the lower teeth and press the middle of the tongue flat against the roof of the mouth, lips spread as in a smile. Release with no puff of air. Close to the j of “jeep”.', 'Easily made with the tongue tip up, which turns it into zh.'),
  q: T('q', 'The same place as j, tongue tip down and lips spread, released with a strong puff of air. Close to the ch of “cheese”.', 'The letter suggests k or kw. It is never either.'),
  x: T('x', 'The same place as j: tongue tip down behind the lower teeth, middle of the tongue high, lips spread. A thin, bright hiss between s and sh.', 'Easily said as English sh with the tongue tip up, which is Chinese sh.'),
  z: T('z', 'The ds of “kids” at the start of a syllable: the tongue tip stops the air behind the upper teeth, then releases into a short hiss. No puff of air.', 'Easily said as English z, a buzz with no stop in front.'),
  c: T('c', 'The ts of “cats” at the start of a syllable, with a strong puff of air.', 'The letter suggests k or s. It is always ts.'),
  b: T('b', 'Not voiced as in English. Say the p of “spy”: lips closed, then open with no puff of air and no buzz before the vowel.', 'A fully voiced English b is understood, but sounds foreign.'),
  d: T('d', 'Say the t of “sty”: no puff of air, and no buzz before the vowel.', 'A fully voiced English d is understood, but sounds foreign.'),
  g: T('g', 'Say the k of “sky”: no puff of air, and no buzz before the vowel.', 'A fully voiced English g is understood, but sounds foreign.'),
  p: T('p', 'A p with a strong puff of air, stronger than in English. The puff is the whole difference between p and b.', 'With too little air it is heard as b.'),
  t: T('t', 'A t with a strong puff of air. The puff is the whole difference between t and d.', 'With too little air it is heard as d.'),
  k: T('k', 'A k with a strong puff of air. The puff is the whole difference between k and g.', 'With too little air it is heard as g.'),
  h: T('h', 'Made further back than English h: the back of the tongue comes close to the soft palate and the air scrapes lightly.', 'A breathy English h is understood, but too soft.')
};
const FIN = {
  'ï1': T('i after zh, ch, sh, r', 'This i is not “ee”. Keep the tongue exactly where the consonant put it, curled back, and let the voice go on as a buzz. The syllable is the consonant, held.', 'Said as “ee”, zhi becomes ji and shi becomes xi.'),
  'ï2': T('i after z, c, s', 'This i is not “ee”. Keep the tongue tip behind the teeth where the consonant put it and let the voice go on as a buzz, lips spread.', 'Said as “ee”, si sounds like xi.'),
  v: T('ü', 'Say “ee” and hold the tongue still. Now round the lips tightly, as for “oo”. The tongue says ee, the lips say oo.', 'Easily said as plain “oo”. After j, q, x and y the two dots are not written, but the sound is still ü.'),
  ve: T('üe', 'Start with ü, lips rounded, and open into the e of “yes”.', 'Easily started with “oo” in place of ü.'),
  van: T('üan', 'Start with ü and move into an. The a here is bright, near the e of “yes”.', 'Easily started with “oo”, or said with a dark a.'),
  vn: T('ün', 'ü, then close with the tongue tip behind the upper teeth.', 'Easily said as “oon”.'),
  e: T('e', 'Not the e of “bed”. Say “uh” with the tongue pulled back and the lips unrounded, a little like British “her” without the r.', 'Said as “eh” or “ee” it is not understood.'),
  an: T('an', 'The a is bright and made at the front of the mouth. End with the tongue tip touching behind the upper teeth.', 'If the tongue tip stays down, it is heard as ang.'),
  ang: T('ang', 'The a is dark and open, as in “father”. End at the back of the mouth, as in “song”: the tongue tip stays down.', 'If the tongue tip comes up, it is heard as an.'),
  en: T('en', '“uh” and n: the tongue tip rises to touch behind the upper teeth.', 'If the tongue tip stays down, it is heard as eng.'),
  eng: T('eng', '“uh” and ng: the back of the tongue rises, the tip stays down. Like “sung” without the s.', 'If the tongue tip comes up, it is heard as en.'),
  in: T('in', '“ee” and n, the tongue tip touching behind the upper teeth at the end.', 'If the tongue tip stays down, it is heard as ing.'),
  ing: T('ing', '“ee” and ng. Let the tongue slide back at the end and keep the tip down.', 'If the tongue tip comes up, it is heard as in.'),
  ian: T('ian', 'Sounds like “yen”: the a turns into the e of “yes”.', 'Said as “ee-ahn” it is heard as iang.'),
  iang: T('iang', '“ee” and ang: here the a stays dark and open, and the end is at the back of the mouth.', ''),
  uan: T('uan', '“oo” and an, the tongue tip coming up at the end.', 'If the tongue tip stays down, it is heard as uang.'),
  uang: T('uang', '“oo” and ang, the tongue tip staying down at the end.', ''),
  uei: T('ui', 'Written ui, said “way”: there is an e in the middle that the spelling leaves out.', 'Said as “oo-ee”, it loses the middle.'),
  iou: T('iu', 'Written iu, said like “yo” in “yoga”: there is an o in the middle that the spelling leaves out.', 'Said as “ee-oo”, it loses the middle.'),
  uen: T('un', 'Written un, said “wun” with a light “uh” in the middle.', 'Said as “oon”, it loses the middle.'),
  uo: T('uo', 'Start with the lips rounded for “oo” and open into “o” as in “more”. After b, p, m and f it is written o, and said the same way.', ''),
  ou: T('ou', 'The o of “go”. Never the ou of “out”.', 'The spelling suggests “ow”.'),
  ao: T('ao', 'The ow of “how”.', ''),
  ei: T('ei', 'The ay of “day”.', ''),
  ie: T('ie', 'The ye of “yes”.', 'The spelling suggests “eye” or “ee”.'),
  ueng: T('ong', 'The o is the oo of “book”, followed by ng. Not the o of “song”.', ''),
  veng: T('iong', 'ü and ong together: start with the lips rounded.', ''),
  er: T('er', 'Say “uh” and curl the tongue tip back as you say it. Close to an American “are”.', ''),
  u: T('u', 'The oo of “food”, with the lips pushed well forward and round.', 'With slack lips it sounds vague.')
};
export function tipsFor(syl) {
  const out = [], seen = new Set(), add = (key, t) => { if (t && !seen.has(key)) { seen.add(key); out.push({ key, ...t }); } };
  for (const s of syl) {
    if (s.r) { add('er', FIN.er); continue; }
    add('i:' + s.ini, INI[s.ini]);
    add('f:' + (s.fin === 'ï' ? (/^(zh|ch|sh|r)$/.test(s.ini) ? 'ï1' : 'ï2') : s.fin), FIN[s.fin === 'ï' ? (/^(zh|ch|sh|r)$/.test(s.ini) ? 'ï1' : 'ï2') : s.fin]);
  }
  // the hard ones first: what an English speaker gets wrong outright, before what merely sounds foreign
  const rank = k => /^i:(zh|ch|sh|r|j|q|x|z|c)$|^f:(ï1|ï2|v|ve|van|vn|e)$/.test(k) ? 0 : /^f:/.test(k) ? 1 : 2;
  return out.filter(t => t.slip || rank(t.key) === 0).sort((a, b) => rank(a.key) - rank(b.key));   // only where there is something to get wrong
}
export const TIPS = { INI, FIN };

/* ---------- near sounds ---------- */
const SWAP = [['zh', 'z'], ['ch', 'c'], ['sh', 's'], ['zh', 'j'], ['ch', 'q'], ['sh', 'x'], ['r', 'l'], ['n', 'l'], ['b', 'p'], ['d', 't'], ['g', 'k'], ['z', 'c'], ['zh', 'ch'], ['j', 'q'], ['f', 'h']];
const iniOf = b => /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?/.exec(b)[0];
export function neighbours(base, tone) {
  if (base === 'r' || !SYLLABLES.has(base)) return [];
  const out = [], add = (b, t, why) => { if (SYLLABLES.has(b) && !(b === base && t === tone) && !out.some(o => o.base === b && o.tone === t)) out.push({ base: b, tone: t, p: write(b, t), why }); };
  const ini = iniOf(base), rest = base.slice(ini.length);
  for (const [a, b] of SWAP) for (const [x, y] of [[a, b], [b, a]]) if (ini === x) {
    // j, q, x are followed by i or ü only, the curled-back and flat sounds never: zhi and ji are the true pair, zha and jia
    const r2 = /^[jqx]$/.test(y) && rest === 'ou' ? 'iu' : /^[jqx]$/.test(x) && !/^[jqx]$/.test(y) && rest === 'iu' ? 'ou' : /^[jqx]$/.test(y) && !/^[iu]/.test(rest) ? 'i' + rest : /^[jqx]$/.test(x) && !/^[jqx]$/.test(y) && /^i[aeou]/.test(rest) ? rest.slice(1) : rest;
    add(y + r2, tone, `${x} against ${y}`);
  }
  if (/[aei]n$/.test(base)) add(base + 'g', tone, '-n against -ng'); else if (/[aei]ng$/.test(base)) add(base.slice(0, -1), tone, '-ng against -n');
  if (/^[nl]u$/.test(base)) add(base[0] + 'v', tone, 'u against ü'); else if (/^[nl]v$/.test(base)) add(base[0] + 'u', tone, 'ü against u');
  if (tone === 2) add(base, 3, 'second tone against third'); else if (tone === 3) add(base, 2, 'third tone against second');
  else if (tone === 1) add(base, 4, 'first tone against fourth'); else if (tone === 4) add(base, 1, 'fourth tone against first');
  return out.slice(0, 4);
}
// a common character for every syllable with its tone, from the word list (so that a near sound can be shown and played)
export function charTable(lex) {
  const m = new Map();
  for (const x of lex.values()) {
    if (x.w.length !== 1 || !x.p || x.lv === 8 && x.c > 130) continue;
    const s = target(x.w, x.p)?.[0]; if (!s || s.r) continue;
    const k = s.base + s.tone, old = m.get(k); if (!old || x.c < old.c) m.set(k, { w: x.w, c: x.c, g: x.g });
  }
  return m;
}

/* ---------- the learner's own line ---------- */
// a 16-bit mono wav, as js/speech.js writes it, back into samples
export function wavSamples(buf) {
  const v = new DataView(buf); if (v.byteLength < 46) return new Float32Array(0);
  const n = (v.byteLength - 44) >> 1, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = v.getInt16(44 + i * 2, true) / 32768;
  return x;
}
// stretches of clear voice in a pitch track (one value every 10 ms, 0 where there is none); holes of up to 30 ms are bridged
export function voicedRuns(f0, min = 7) {
  const runs = []; let cur = [], hole = 0;
  const close = () => { if (cur.length >= min) runs.push(cur); cur = []; };
  for (let t = 0; t < f0.length; t++) { if (f0[t]) { if (hole > 3) close(); cur.push([t, f0[t]]); hole = 0; } else hole++; }
  close(); return runs;
}
const resample = (run, n = 12) => Array.from({ length: n }, (_, j) => { const i = j * (run.length - 1) / (n - 1), a = Math.floor(i), b = Math.min(run.length - 1, a + 1); return run[a][1] + (run[b][1] - run[a][1]) * (i - a); });
const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);
// The learner's pitch over the model's. by: 'syllable' when the recording falls into as many voiced stretches as there are
// syllables (then each stretch is one syllable), 'whole' when it does not (the line is shown unbroken and nothing is claimed
// about which part is which), null when there is too little voice. Three semitones are taken as one of the five levels, and the
// learner's line is moved up or down as a whole until its average sits on the model's: the shape is compared, not the voice.
export function overlay(f0, syl) {
  const said = syl.filter(s => !s.r && s.shape.length), runs = voicedRuns(f0); if (!runs.length || !said.length) return null;
  const model = said.map(s => mean(s.shape.map(p => p[1])));
  const fit = (parts, target) => { const all = parts.flat(), off = target - mean(all) / 3; return parts.map(p => p.map(v => Math.max(.4, Math.min(5.6, v / 3 + off)))); };
  if (runs.length === said.length) return { by: 'syllable', lines: fit(runs.map(r => resample(r)), mean(model)) };
  if (said.length === 1) { const long = runs.reduce((a, b) => b.length > a.length ? b : a); return { by: 'syllable', lines: fit([resample(long)], model[0]) }; }
  const all = runs.flat(), t0 = all[0][0], t1 = all[all.length - 1][0] || 1;
  const pieces = fit(runs.map(r => r.map(p => p[1])), mean(model));
  return { by: 'whole', runs: runs.map((r, i) => r.map((p, j) => [(p[0] - t0) / (t1 - t0 || 1), pieces[i][j]])) };
}
// what can be said about one syllable from the engine's verdict; never more than it gave
export function verdictLine(ch) {
  if (!ch || ch.sound == null) return { kind: 'none', text: '' };
  if (!ch.sound) return { kind: 'miss', text: 'The sound was not clear.' };
  if (!ch.tone) return { kind: 'unsure', text: 'Sound clear. The tone could not be told for sure.' };
  if (ch.tone.ok) return { kind: 'ok', text: 'Sound and tone both came through.' };
  return { kind: 'tone', text: `Sound clear. The tone came out as ${toneName(ch.tone.said)}; it should be ${toneName(ch.tone.want)}.` };
}
