// Pinyin for the speaking check: cutting it into syllables, the tones people really say, and comparing two lines by sound.
// Nothing here touches the page or the microphone, so it can be tested on its own (tests/speech.test.js).
const LIST = 'a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lv lve ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nv nve o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo';
export const SYLLABLES = new Set(LIST.split(' '));
const MARK = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };
const HAN = /[\u3400-\u9fff\u3007]/;
export const han = s => [...s].filter(c => HAN.test(c));

// "nǚ'ér" -> [['n',0],['v',3],['\'',0],['e',2],['r',0]]: plain letters, each with the tone written on it
function letters(p) {
  const out = [];
  for (const c of p.toLowerCase().normalize('NFD')) {
    if (MARK[c]) { if (out.length) out[out.length - 1][1] = MARK[c]; } else if (c === '\u0308') { if (out.length) out[out.length - 1][0] = 'v'; } else if (/[a-z]/.test(c)) out.push([c, 0]); else out.push(["'", 0]);
  }
  return out;
}
// Cut written pinyin into exactly n syllables (n is the number of characters it stands for). A cut that would leave a syllable
// starting with a, e or o without the mark ' that the spelling rules ask for is only taken when nothing else fits.
export function split(p, n) {
  const L = letters(p), N = L.length, memo = new Map();
  const go = (i, k) => {
    while (i < N && L[i][0] === "'") i++;
    if (i >= N) return k ? null : { cost: 0, s: [] };
    if (!k) return null;
    const key = i * 100 + k; if (memo.has(key)) return memo.get(key);
    let best = null, base = '', tone = 0, tones = 0;
    for (let j = i; j < N && j < i + 7 && L[j][0] !== "'"; j++) {
      base += L[j][0]; if (L[j][1]) { tone = L[j][1]; tones++; }
      if (tones > 1) break;
      const hum = /^(n|ng|m|hm|hng)$/.test(base), erhua = base === 'r', b = SYLLABLES.has(base) ? base : erhua ? 'r' : hum ? 'en' : null; if (!b) continue;
      const rest = go(j + 1, k - 1); if (!rest) continue;
      const cost = rest.cost + (i && L[i - 1][0] !== "'" && /[aeo]/.test(base[0]) ? 1 : 0) + (erhua ? .5 : 0) + (hum ? 3 : 0);
      if (!best || cost < best.cost) best = { cost, s: [{ base: b, tone: tone || 5, hum }, ...rest.s] };
    }
    memo.set(key, best); return best;
  };
  return go(0, n)?.s || null;
}
const VOWEL = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', v: 'ǖǘǚǜ' };
// { base: 'nv', tone: 3 } -> 'nǚ'
export function write(base, tone) {
  const at = /[ae]/.test(base) ? base.search(/[ae]/) : base.includes('ou') ? base.indexOf('o') : base.length - 1 - [...base].reverse().findIndex(c => VOWEL[c]);
  return [...base].map((c, i) => i === at && tone >= 1 && tone <= 4 && VOWEL[c] ? VOWEL[c][tone - 1] : c === 'v' ? 'ü' : c).join('');
}
// The parts that are heard: 'xue' -> x + ve, 'wei' -> '' + uei
export function parts(base) {
  let b = base;
  if (b === 'r') return ['', 'er'];
  if (b[0] === 'y') b = b[1] === 'u' ? 'v' + b.slice(2) : b[1] === 'i' ? b.slice(1) : 'i' + b.slice(1);
  else if (b[0] === 'w') b = b[1] === 'u' ? b.slice(1) : 'u' + b.slice(1);
  const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])?(.*)$/.exec(b), i = m[1] || ''; let f = m[2];
  if (/^[jqx]$/.test(i) && f[0] === 'u') f = 'v' + f.slice(1);
  if (/^(zh|ch|sh|r|z|c|s)$/.test(i) && f === 'i') f = 'ï';
  return [i, { ui: 'uei', iu: 'iou', un: 'uen', io: 'iou', ong: 'ueng', iong: 'veng' }[f] || f];
}

// The tones each syllable may be said with, best first: third tone before third tone rises, 一 and 不 change before the next tone.
// Where people differ (a chain of third tones, 一 as a digit) every usual way is accepted.
export function spoken(s) {
  return s.map((x, i) => {
    const n = s[i + 1], next = n ? n.tone : 0;
    if (x.r) return [5];
    if (x.c === '一') {
      const count = /[零一二三四五六七八九十百第]/.test(s[i - 1]?.c || '') || /[零一二三四五六七八九十]/.test(n?.c || '');
      const w = !n || x.stop ? [1] : next === 4 || (next === 5 && n.c === '个') ? [2, 1] : next === 5 ? [1, 4, 5] : [4, 1];
      return [...new Set([...(count ? [1] : []), ...(x.tone === 5 ? [5] : []), ...w, x.tone])];
    }
    if (x.c === '不') return x.tone === 5 ? [5, 4, 2] : next === 4 && !x.stop ? [2, 4] : [4, ...(x.tone === 2 ? [2] : [])];
    if (x.tone === 3 && next === 3 && !x.stop) return s[i + 2]?.tone === 3 && !n.stop ? [2, 3] : [2];
    if (x.tone === 3 && next === 5 && !x.stop) return [3, ...(n && n.full === 3 ? [2] : [])];
    return [x.tone];
  });
}

// Text and its written pinyin -> [{ c, base, tone, p, say: [tones] }], one entry for each character said aloud.
// `pinyin` may be one string or the list the course keeps beside a line's words. Null when the two do not fit together.
export function target(text, pinyin) {
  const t = Array.isArray(text) ? text : null, line = t ? t.join('') : String(text), chars = han(line);
  if (!chars.length) return null;
  let out = null;
  if (t && Array.isArray(pinyin) && t.length === pinyin.length) {
    out = [];
    for (let i = 0; i < t.length; i++) { const h = han(t[i]); if (!h.length) continue; const s = split(pinyin[i] || '', h.length); if (!s) { out = null; break; } out.push(...s); }
  }
  if (!out && pinyin) out = split(Array.isArray(pinyin) ? pinyin.join(' ') : String(pinyin), chars.length);
  if (!out) return null;
  // where the line has a comma or a full stop, the tones on its two sides do not touch
  const stops = []; { let k = -1; for (const c of line) { if (HAN.test(c)) k++; else if (/[，。！？；：、…,.!?;:]/.test(c) && k >= 0) stops[k] = true; } }
  const s = out.map((x, i) => ({ ...x, c: chars[i], stop: !!stops[i], r: x.base === 'r' || x.hum }));       // r: the r of 这儿 and a hum like 嗯 are not judged
  const say = spoken(s);
  return s.map((x, i) => ({ c: x.c, base: x.base, tone: x.tone, r: x.r, stop: x.stop, p: x.base === 'r' ? 'r' : write(x.base, x.tone), say: say[i] }));
}

/* ---------- characters to readings, for what a browser's recogniser writes down ---------- */
// (the usual reading of every character comes first in the file, then the others)
export function readings(txt) {
  const R = new Map();
  for (const row of txt.trim().split(/[;|]/)) { const m = /^([a-z]+)([1-5])(.+)$/.exec(row); if (m) for (const c of m[3]) (R.get(c) || R.set(c, []).get(c)).push({ base: m[1], tone: +m[2] }); }
  return R;
}
const D = '零一二三四五六七八九';
const small = n => { let s = ''; const d = [...String(n)].map(Number), u = ['', '十', '百', '千']; d.forEach((x, i) => { const p = d.length - 1 - i; if (x) s += D[x] + u[p]; else if (s && !s.endsWith('零') && d.slice(i).some(Boolean)) s += '零'; }); return s.replace(/^一十/, '十') || '零'; };
// a recogniser writes 78 for 七十八: the ways a person may have said the figure
export function figures(s) {
  const m = /\d+/.exec(s); if (!m) return [s];
  const n = m[0], says = new Set([[...n].map(d => D[+d]).join('')]);
  if (n.length <= 4) says.add(small(+n)); else if (n.length <= 8) says.add(small(+n.slice(0, -4)) + '万' + (+n.slice(-4) ? (n.at(-4) === '0' ? '零' : '') + small(+n.slice(-4)) : ''));
  if (n === '2') says.add('两');
  return [...says].flatMap(x => figures(s.slice(0, m.index) + x + s.slice(m.index + n.length))).slice(0, 12);
}

/* ---------- comparing by sound ---------- */
// how far apart two syllables sound: 0 the same, 1 nothing in common
export function apart(a, b) {
  if (a === b) return 0;
  const [i, f] = parts(a), [j, g] = parts(b);
  const near = (x, y, sets) => x === y ? 0 : sets.some(s => s.includes(x) && s.includes(y)) ? .5 : 1;
  return .5 * near(i, j, [['zh', 'j', 'z'], ['ch', 'q', 'c'], ['sh', 'x', 's'], ['n', 'l'], ['r', 'l'], ['b', 'p'], ['d', 't'], ['g', 'k'], ['f', 'h']])
    + .5 * near(f, g, [['an', 'ang'], ['en', 'eng'], ['in', 'ing'], ['ian', 'iang'], ['uan', 'uang'], ['e', 'o', 'uo'], ['i', 'v'], ['i', 'ï'], ['ie', 've'], ['ai', 'ei'], ['uen', 'ueng'], ['ian', 'an']]);
}
// Line up what was wanted with what was heard. want: [base], got: [[bases]] (a character may have several readings, the usual one first;
// the others count only when they are exactly what was wanted).
// Answers, for each wanted syllable, how far off the best match was (1 when it was not there at all) and which one it was.
export function match(want, got) {
  const n = want.length, m = got.length, T = [], d = (i, j) => got[j].includes(want[i]) ? 0 : apart(want[i], got[j][0]);
  for (let i = 0; i <= n; i++) { T.push([]); for (let j = 0; j <= m; j++) T[i][j] = i && j ? Math.min(T[i - 1][j] + 1, T[i][j - 1] + .6, T[i - 1][j - 1] + d(i - 1, j - 1) * 1.2) : i + j * .6; }
  const out = Array.from({ length: n }, () => ({ off: 1, at: -1 }));
  for (let i = n, j = m; i > 0 && j > 0;) {
    const x = d(i - 1, j - 1);
    if (Math.abs(T[i][j] - T[i - 1][j - 1] - x * 1.2) < 1e-9) { out[i - 1] = { off: x, at: j - 1 }; i--; j--; } else if (Math.abs(T[i][j] - T[i - 1][j] - 1) < 1e-9) i--; else j--;
  }
  return { cost: T[n][m], out };
}
// what a recogniser wrote, one or more guesses, against the target
export function compare(want, guesses, R) {
  let best = null;
  guesses.forEach((g, k) => figures(g).forEach(text => {
    const cs = han(text), got = cs.map(c => (R.get(c) || []).map(r => r.base)).map(b => b.length ? b : ['?']);
    const r = match(want.map(x => x.base === 'r' ? 'er' : x.base), got), cost = r.cost + k * .01;
    if (!best || cost < best.cost) best = { cost, text: g, cs, out: r.out };
  }));
  return best;
}
