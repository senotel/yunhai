// From what the model heard to what the learner is told.
import { fit, free, contour } from './speech-dsp.js';
import { tones as byPitch } from './speech-tone.js';
import { write, SYLLABLES } from './speech-text.js';

// The model's 263 outputs: 0 is "nothing new", 3 to 71 are English sounds, the rest are pinyin, the finals once for each tone.
const NAMES = 'a ai an ang ao b c ch d e ei en eng er f g h hm i ia ian iang iao ie in ing iu ià iàn iàng iào iá ián iáng iáo iè ié iòng ióng iù iú iā iān iāng iāo iē iě iōng iū iǎ iǎn iǎng iǎo iǒng iǔ j k l m n o ong ou p q r s sh t u ua uai uan uang ue ui un uo uà uài uàn uàng uá uái uán uáng uè ué uì uí uò uó uā uāi uān uāng uē uě uī uō uǎ uǎi uǎn uǎng uǐ uǒ w x y z zh à ài àn àng ào á ái án áng áo è èi èn èng èr é éi én éng ér ì ìn ìng í ín íng ò òng òu ó óng óu ù ùn ú ún üè üě ā āi ān āng āo ē ēi ēn ēng ě ěi ěn ěng ěr ī īn īng ń ň ō ōng ōu ū ūn ǎ ǎi ǎn ǎng ǎo ǐ ǐn ǐng ǒ ǒng ǒu ǔ ǔn ǘ ǚ ǜ ǹ ḿ'.split(' ');
export const V = 263, NAME = i => i > 71 ? NAMES[i - 72] : '', ID = new Map(NAMES.map((n, i) => [n, i + 72]));
export const cutBase = base => { const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(.+)$/.exec(base); return [m[1] || '', m[2] === 'o' && /[bpmf]/.test(m[1] || '') ? 'uo' : m[2]]; };
const INITIALS = 'b p m f d t n l g k h j q x r zh ch sh z c s y w'.split(' ').map(n => ID.get(n));
const FINALS = [...new Set([...SYLLABLES].map(b => cutBase(b)[1]))];
export const finalIds = f => [1, 2, 3, 4, 5].map(t => ID.get(write(f, t))).map(x => x ?? -1);
const ALLF = FINALS.map(f => [f, finalIds(f)]), FIDS = [...new Set(ALLF.flatMap(x => x[1]).filter(x => x > 0))];
const PITCH = 1.2;   // on recordings with one tone known to be wrong: 83 to 88 in 100 are found, 4 in 100 right ones doubted; at .8 it was 75 to 87
const lse = a => { const m = Math.max(...a); return m < -1e8 ? m : m + Math.log(a.reduce((s, x) => s + Math.exp(x - m), 0)); };

// Evidence for every character: log odds-free chances (0 = certain) of the wanted initial and final, and the chance of each tone.
export function evidence(net, want) {
  const { logp, T } = net, slots = [], tries = [], where = [];
  want.forEach((w, i) => {
    if (w.r) return;
    const [ini, fin] = cutBase(w.base), at = { i, fin };
    if (ini) { at.a = slots.length; slots.push([ID.get(ini)]); tries.push(INITIALS); }
    at.b = slots.length; slots.push(finalIds(fin).filter(x => x > 0)); tries.push(FIDS); where.push(at);
  });
  if (slots.length * 1 > T) return null;
  const f = fit(logp, T, V, slots, tries), best = free(logp, T, V);
  const out = where.map(({ i, fin, a, b }) => {
    const fs = f.slots[b], ids = finalIds(fin), all = lse([...Object.values(fs.alt), fs.gone]), tones = ids.map(k => k > 0 ? fs.alt[k] : -1e9), whole = lse(tones);
    const r = { i, fin: whole - all, tones: tones.map(x => x - whole), at: fs.at, sure: fs.sure, ini: 0 };
    const top = (o, gone) => Object.entries(o).concat([[0, gone]]).reduce((x, y) => y[1] > x[1] ? y : x)[0];
    r.gotF = +top(fs.alt, fs.gone);
    if (a !== undefined) { const is = f.slots[a]; r.ini = is.alt[slots[a][0]] - lse([...Object.values(is.alt), is.gone]); r.gotI = +top(is.alt, is.gone); r.from = is.at; }
    return r;
  });
  // The model leans a little on which words are usual, so it can miss a wrong tone in a common word; the pitch itself does not. Both are asked.
  if (net.f0?.length) contour(net.f0, out.map(c => [c.from ?? c.at - 2, c.at])).forEach((x, i) => {
    if (!x) return;
    const p = byPitch(x), t = out[i].tones.map((v, k) => v + PITCH * p[k]), z = lse(t); out[i].tones = t.map(v => v - z); out[i].pitch = x;
  });
  return { chars: out, gap: (best.score - f.total) / Math.max(1, best.out.length), free: best.out };
}

/* ---------- what the learner is told ---------- */
// Set on 50 speakers of AISHELL-3 and one man's joined syllables, then checked on 50 other speakers (docs/speech.md).
// Natural logarithms of chances. Being told "wrong" when right is the worse mistake, so the lines are far to that side.
export const LINE = { ini: -4.2, fin: -4.2, toneBad: -2.2, toneSure: -.55, toneGood: -1.1, neutral: -4 };

// How near a syllable is, from the same evidence: 1 for what native speakers do nine times in ten, less and less towards the line where it
// counts as another sound or another tone. Someone who is nearly there sees it in the number before being told anything is wrong.
const curve = pts => v => { if (v >= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (v >= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return q + (p - q) * (v - b) / (a - b); } return pts.at(-1)[1]; };
export const nearSound = curve([[-.7, 1], [-1.5, .94], [-2.5, .8], [-4.2, .62], [-7, .5]]), nearTone = curve([[-.35, 1], [-1.1, .92], [-1.6, .8], [-2.2, .68], [-4, .58]]);

// what was said, as syllables: [{ base, tone, t }]
export function syllables(out) {
  const res = []; let ini = null;
  for (const o of out) {
    const n = NAME(o.k); if (!n) continue;
    if (INITIALS.includes(o.k)) { ini = [n, o.t]; continue; }
    const f = ALLF.find(x => x[1].includes(o.k)); if (!f) continue;
    const near = ini && o.t - ini[1] < 12 ? ini[0] : '', base = near + f[0].replace(/^uo$/, /^[bpmf]$/.test(near) ? 'o' : 'uo');
    ini = null; if (o.p > -1.6 || near) res.push({ base: SYLLABLES.has(base) ? base : near && !SYLLABLES.has(near + f[0]) ? base : f[0], tone: f[1].indexOf(o.k) + 1, t: o.t });
  }
  return res;
}
export function verdict(net, want, match, L = LINE) {
  const said = syllables(free(net.logp, net.T, V).out); if (!said.length) return null;        // only noise
  const ev = evidence(net, want), by = new Map(ev?.chars.map(c => [c.i, c]));
  const m = match(want.filter(w => !w.r).map(w => w.base), said.map(s => [s.base])), seen = []; { let k = 0; want.forEach((w, i) => { if (!w.r) seen[i] = m.out[k++]; }); }
  const chars = want.map((w, i) => {
    const e = by.get(i); if (!e) return null;
    const got = seen[i].at >= 0 ? said[seen[i].at] : null, exact = seen[i].off === 0;
    const sound = exact || e.ini > L.ini && e.fin > L.fin;
    let tone = null, clear = 1;
    if (sound) {
      // the model was taught written tones, so it calls the rising tone of 你 in 你好 a third tone: there both are taken
      const say = w.tone === 3 && !w.say.includes(3) ? [...w.say, 3] : w.say, p = lse(say.map(t => e.tones[t - 1])), top = e.tones.indexOf(Math.max(...e.tones)) + 1, sure = e.tones[top - 1]; clear = nearTone(p);
      if (p > L.toneGood) tone = { said: w.say.includes(top) ? top : w.say[0], want: w.say.includes(top) ? top : w.say[0], ok: true };
      else if (p < (w.say[0] === 5 || top === 5 ? L.neutral : L.toneBad) && sure > L.toneSure) tone = { said: top, want: w.say[0], ok: false };
    }
    const part = sound ? nearSound(exact ? Math.max(-4.2, Math.min(e.ini, e.fin)) : Math.min(e.ini, e.fin)) : got ? .5 * (1 - seen[i].off) : 0;
    return { sound, tone, got, val: part * (tone && !tone.ok ? .42 : clear) };
  });
  want.forEach((w, i) => { if (w.r) chars[i] = { ...(chars[i - 1] || { sound: true, val: 1 }), tone: null }; });       // the r of 这儿 belongs to the syllable before it
  const used = new Set(seen.filter(Boolean).map(s => s.at)), extra = said.length - said.filter((_, j) => used.has(j)).length;
  const words = []; said.forEach((s, j) => { const i = seen.findIndex(x => x && x.at === j), c = i >= 0 && chars[i]; words.push(c && c.sound ? write(want[i].base, c.tone ? c.tone.said : want[i].tone) : write(s.base, s.tone)); });
  const mean = chars.reduce((s, c) => s + c.val, 0) / chars.length, over = Math.max(0, extra - Math.ceil(want.length / 6)) / (want.length + extra);
  const right = chars.every(c => c.sound) && !over;
  return {
    heard: right ? want.map(w => w.c).join('') : words.join(' '), pinyin: right ? want.map((w, i) => w.r ? w.p : write(w.base, chars[i].tone && !chars[i].tone.ok ? chars[i].tone.said : w.tone)).join(' ') : words.join(' '),
    score: Math.round(100 * mean * (1 - over)),
    chars: want.map((w, i) => ({ c: w.c, p: w.p, ok: chars[i].sound && chars[i].tone?.ok !== false, tone: chars[i].tone, sound: chars[i].sound, val: chars[i].val }))
  };
}
