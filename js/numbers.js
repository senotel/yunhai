// How any amount is said in Chinese. Type 4,568,890, $12.50, 3:45, 75%, 2.5 million or 四百五十六万 and the dictionary answers by itself.
// Everything works on the written digits, never on floating point, so a number of any length stays exact.
const PY = { 零: 'líng', 〇: 'líng', 一: 'yī', 二: 'èr', 两: 'liǎng', 三: 'sān', 四: 'sì', 五: 'wǔ', 六: 'liù', 七: 'qī', 八: 'bā', 九: 'jiǔ', 十: 'shí', 百: 'bǎi', 千: 'qiān', 万: 'wàn', 亿: 'yì', 点: 'diǎn', 负: 'fù', 幺: 'yāo', 分: 'fēn', 之: 'zhī', 又: 'yòu', 第: 'dì',
  年: 'nián', 块: 'kuài', 毛: 'máo', 元: 'yuán', 美: 'měi', 欧: 'ōu', 英: 'yīng', 镑: 'bàng', 日: 'rì', 韩: 'hán', 度: 'dù', 公: 'gōng', 里: 'lǐ', 斤: 'jīn', 米: 'mǐ', 厘: 'lí', 半: 'bàn', 刻: 'kè', 凌: 'líng', 晨: 'chén', 早: 'zǎo', 上: 'shàng', 午: 'wǔ', 中: 'zhōng', 下: 'xià', 晚: 'wǎn', 克: 'kè' };
const N = '零一二三四五六七八九', strip = s => s.replace(/^0+(?=\d)/, '');
// up to four digits. head: nothing was said before it, so 15 is 十五 and not 一十五
function four(s, head) {
  let out = '', gap = false; s = s.padStart(4, '0');
  for (let i = 0; i < 4; i++) { const d = +s[i], u = '千百十'[i] || ''; if (!d) { gap = out !== '' || gap && !head; continue; }
    if (gap && out) out += '零'; gap = false; out += (d === 1 && u === '十' && head && !out ? '' : d === 2 && u === '千' ? '两' : N[d]) + u; }
  return out;
}
// up to eight digits: so many 万, and the rest
function eight(s, head) {
  s = strip(s); if (s.length <= 4) return four(s, head); const a = s.slice(0, -4), b = strip(s.slice(-4));
  return (a === '2' ? '两' : four(a, head)) + '万' + (b === '0' ? '' : (b.length < 4 ? '零' : '') + four(b, false));
}
export function whole(s) {   // any length: so many 亿, and the rest; the 亿 of a longer number are counted the same way
  const say = (s, head) => { s = strip(s); if (s.length <= 8) return eight(s, head); const a = s.slice(0, -8), b = strip(s.slice(-8)); return (a === '2' ? '两' : say(a, head)) + '亿' + (b === '0' ? '' : (b.length < 8 ? '零' : '') + eight(b, false)); };
  s = strip(s); return s === '0' ? '零' : say(s, true);
}
export const digits = (s, phone) => [...s].map(d => d === '.' ? '点' : phone && d === '1' ? '幺' : N[d]).join('');
const amount = s => { const [a, b] = s.split('.'); return whole(a || '0') + (b ? '点' + digits(b) : ''); };
const measured = s => strip(s) === '2' ? '两' : amount(s);   // before a thing that is counted, 2 is 两

// ---------- what was typed ----------
const SCALE = { hundred: 2, thousand: 3, k: 3, million: 6, mil: 6, mn: 6, M: 6, billion: 9, bn: 9, B: 9, b: 9, trillion: 12, tn: 12, T: 12, quadrillion: 15, quintillion: 18, sextillion: 21, septillion: 24, octillion: 27, nonillion: 30, decillion: 33 };
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const shift = (s, n) => { const [a, b = ''] = s.split('.'), t = b.padEnd(n, '0'); const f = t.slice(n).replace(/0+$/, ''); return strip(a + t.slice(0, n)) + (f ? '.' + f : ''); };
function words(q) {   // "four million five hundred and sixty"
  const ws = q.toLowerCase().replace(/[-,]/g, ' ').split(/\s+/).filter(w => w && w !== 'and'); if (ws.length < 2) return null;
  let total = 0n, part = 0n, any = false;
  for (const w of ws) {
    const o = ONES.indexOf(w), t = TENS.indexOf(w);
    if (o >= 0) part += BigInt(o); else if (t > 1) part += BigInt(t * 10); else if (w === 'a' && !any) part = 1n;
    else if (w === 'hundred') part = (part || 1n) * 100n; else if (w in SCALE && w.length > 4) { total += (part || 1n) * 10n ** BigInt(SCALE[w]); part = 0n; } else return null; any = true;
  }
  return String(total + part);
}
const ZD = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }, ZU = { 十: 1n, 百: 2n, 千: 3n };
export function fromChinese(q) {   // 四百五十六万八千 -> 4568000; null when it is not a number
  if (!/^[零〇一二两三四五六七八九十百千万亿]{2,}$/.test(q)) return null;
  if (!/[十百千万亿]/.test(q)) return [...q].map(c => ZD[c]).join('');
  let sum = 0n, sect = 0n, d = null, last = 0n;
  for (const c of q) { if (c in ZD) { if (d !== null && d !== 0 && ZD[c]) return null; d = ZD[c]; if (!d) last = 1n; continue; }
    if (c in ZU) { sect += BigInt(d ?? 1) * 10n ** ZU[c]; last = 10n ** ZU[c]; } else { const u = c === '万' ? 10000n : 100000000n, h = sect + BigInt(d ?? 0); if (!h && !sum) return null; if (c === '亿') sum = (sum + h) * u; else sum += h * u; sect = 0n; last = u; } d = null; }
  return String(sum + sect + (d ? BigInt(d) * (last >= 100n ? last / 10n : 1n) : 0n));   // 三百五 is 350, 两万五 is 25,000
}
const MONEY = { $: '美元', US$: '美元', '¥': 'rmb', '￥': 'rmb', '€': '欧元', '£': '英镑', '₩': '韩元' }, WORD = { usd: '美元', dollar: '美元', dollars: '美元', bucks: '美元', yuan: 'rmb', rmb: 'rmb', cny: 'rmb', kuai: 'rmb', euro: '欧元', euros: '欧元', eur: '欧元', pound: '英镑', pounds: '英镑', gbp: '英镑', yen: '日元', jpy: '日元', won: '韩元' };
const UNIT = { km: '公里', kg: '公斤', m: '米', cm: '厘米', g: '克', '°': '度', '°c': '度', '°f': '度', '℃': '度', degrees: '度' };
const group = s => { const [a, b] = s.split('.'); return a.replace(/\B(?=(\d{3})+$)/g, ',') + (b !== undefined ? '.' + b : ''); };
function cash(s) {   // ¥12.55: 十二块五毛五, the way it is said at a counter
  const [a, b = ''] = s.split('.'), c = b.padEnd(2, '0'); if (b.length > 2) return amount(s) + '元'; const y = strip(a || '0'), j = +c[0], f = +c[1]; let out = y === '0' && (j || f) ? '' : measured(y) + '块';
  if (j) out += (out ? N[j] : j === 2 ? '两' : N[j]) + (f || !out ? '毛' : ''); if (f) out += (out && !j ? '零' : '') + (j ? N[f] : (f === 2 && !out ? '两' : N[f]) + '分'); return out;
}
const part = h => h < 5 ? '凌晨' : h < 9 ? '早上' : h < 12 ? '上午' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上';
function clock(h, m, half) {
  const H = +h, M = +m; if (H > 24 || M > 59) return null; const pre = half ? part(half === 'pm' ? H % 12 + 12 : H % 12) : '', hh = pre ? H % 12 || 12 : H, a = pre + (hh === 2 ? '两' : hh ? whole(String(hh)) : '零') + '点';
  const main = !M ? a : a + (M === 30 ? '半' : (M < 10 ? '零' : '') + whole(String(M)) + (M < 10 ? '分' : '')), also = M === 15 ? a + '一刻' : M === 45 ? a + '三刻' : M === 30 ? a + '三十' : ''; return [main, also];
}
// q -> null, or { n: the number as it was meant, zh, also: [[what it is, zh]], cut: how Chinese counts it }
export function number(q) {
  let s = String(q ?? '').normalize('NFKC').trim(); if (!s) return null; if (!/\d/.test(s)) {
    const z = fromChinese(s.replace(/\s/g, '')); if (z !== null) return { back: true, n: group(z), zh: s.replace(/\s/g, ''), also: [], cut: '' };
    const w = /^[a-z][a-z ,-]+$/i.test(s) && words(s); if (!w) return null; s = w;
  }
  let m; const res = (n, zh, also = [], cut = '') => ({ n, zh, also: also.filter(x => x[1] && x[1] !== zh), cut });
  if (m = /^(\d{1,2}):(\d{2})\s*([ap])?\.?m?\.?$/i.exec(s)) { const c = clock(m[1], m[2], m[3] && m[3].toLowerCase() + 'm'); return c && res(s, c[0], [['Also', c[1]]]); }
  if (m = /^(\d{1,2})\s*([ap])\.?m\.?$/i.exec(s)) { if (!+m[1] || +m[1] > 12) return null; return res(s, clock(m[1], 0, m[2].toLowerCase() + 'm')[0]); }
  let neg = false; if (/^[-−–]\s*(?=[\d.$])/.test(s)) { neg = true; s = s.replace(/^[-−–]\s*/, ''); } s = s.replace(/^\+\s*/, '+');
  const minus = r => { if (neg) { r.zh = (r.zh.startsWith('零下') ? '' : '负') + r.zh; r.n = '-' + r.n; r.also = []; } return r; };
  if (m = /^(?:(\d+)\s+)?(\d+)\s*[\/⁄]\s*(\d+)$/.exec(s)) { if (!+m[3]) return null; return minus(res(s.replace('⁄', '/'), (m[1] ? whole(m[1]) + '又' : '') + whole(m[3]) + '分之' + whole(m[2]))); }
  const bill = /^(US\$|[$¥€£₩])\s*/.exec(s); let cur = bill && MONEY[bill[1]]; if (bill) s = s.slice(bill[0].length);
  m = /^(\+?)([\d., _'’]*\d)\s*(.*)$/.exec(s) || /^(\+?)(\.\d+)\s*(.*)$/.exec(s); if (!m) return null;
  let [, plus, raw, tail] = m; const spaced = /[ ,_'’]/.test(raw); raw = raw.replace(/[ ,_'’]/g, ''); if (!/^\d*\.?\d+$/.test(raw)) return null; if (raw[0] === '.') raw = '0' + raw;
  if (m = /^e\+?(\d{1,3})$/i.exec(tail)) { raw = shift(raw, +m[1]); tail = ''; } else if (m = /^\^\s*(\d{1,3})$/.exec(tail)) { if (+raw > 1000 || raw.includes('.')) return null; raw = String(BigInt(raw) ** BigInt(m[1])); tail = ''; }
  const sc = /^([A-Za-z]+)\b\s*/.exec(tail); if (sc) { const k = Object.hasOwn(SCALE, sc[1]) ? sc[1] : sc[1].toLowerCase().replace(/^(.{5,})s$/, '$1'); if (Object.hasOwn(SCALE, k)) { raw = shift(raw, SCALE[k]); tail = tail.slice(sc[0].length); } }
  if (raw.length > 100) return null; tail = tail.trim(); const low = tail.toLowerCase(), int = !raw.includes('.');
  if (int && /^(st|nd|rd|th)$/.test(low)) return neg ? null : res(group(strip(raw)) + low, '第' + whole(raw));
  if (low === '%' || low === 'percent') return minus(res(group(raw) + '%', '百分之' + amount(raw)));
  if (Object.hasOwn(WORD, low)) { cur = WORD[low]; tail = ''; }
  if (cur) { if (tail) return null; if (raw.includes('.')) raw = raw.replace(/\.?0+$/, ''); const show = (bill ? bill[1] : '') + group(raw) + (bill ? '' : ' ' + low); return minus(cur === 'rmb' ? res(show, cash(raw), [['Written', amount(raw) + '元']], cutOf(raw)) : res(show, measured(raw) + cur, [], cutOf(raw))); }
  if (Object.hasOwn(UNIT, low)) { return minus(res(group(raw) + (low[0] === '°' || low === '℃' ? '' : ' ') + tail, (neg && UNIT[low] === '度' ? '零下' : '') + (UNIT[low] === '度' ? amount(raw) : measured(raw)) + UNIT[low]) , 0); }
  if (tail) return null;
  // a phone number: the digits one by one
  const bare = int && !spaced && !neg; if (plus || int && !neg && (/^0\d+$/.test(raw) && raw.length > 2 || /^1[3-9]\d{9}$/.test(raw) && !spaced)) return res((plus || '') + raw, digits(raw, true), raw[0] === '0' || plus ? [] : [['Amount', whole(raw)]]);
  const also = []; if (bare && /^(1\d|20)\d\d$/.test(raw)) also.push(['Year', digits(raw) + '年']); if (bare && raw.length > 2 && raw.length < 5) also.push(['Room or bus', digits(raw, true)]);
  if (/^2\d\d$/.test(raw)) also.push(['Also', whole(raw).replace(/^二/, '两')]); if (raw === '2') also.push(['Counting things', '两']);
  return minus(res(group(int ? strip(raw) : raw), amount(raw), also, cutOf(raw)));
}
// 4,568,890 counted the Chinese way: 456 万 8890
export function cutOf(raw) { const a = strip(raw.split('.')[0]), out = []; if (a.length < 5 || a.length > 16) return ''; const u = i => (i % 2 ? '万' : '') + '亿'.repeat(i >> 1); for (let e = a.length, i = 0; e > 0; e -= 4, i++) { const g = a.slice(Math.max(0, e - 4), e); if (+g) out.unshift([strip(g), u(i)]); } return out; }
// the sound of 一 follows what comes next; in digits, 十 and 第 it stays yī
const TONE4 = new Set('万亿块度半');
export function pinyin(zh) {
  const cs = [...zh], plainDigits = /^[负幺零一二三四五六七八九点]+年?$/.test(zh);
  return cs.map((c, i) => { if (c === '下' && cs[i - 1] === '零') return 'xià'; const n = cs[i + 1]; if (c !== '一' || !n || plainDigits || cs[i - 1] === '第' || cs[i - 1] === '十' && !'万亿块度'.includes(n) || i && cs.lastIndexOf('点', i) >= 0 && !/[分刻]/.test(zh) && !'万亿块度'.includes(n)) return PY[c] || ''; return TONE4.has(n) || n === '刻' ? 'yí' : '百千毛年分公米美欧英日韩厘元克'.includes(n) ? 'yì' : 'yī'; });
}
// the words of it, so that a line never breaks inside one: 四百五十六万 / 八千八百九十
export const pieces = zh => { const p = pinyin(zh), out = []; let a = 0; const cs = [...zh]; cs.forEach((c, i) => { if (i === cs.length - 1 || /[万亿点]/.test(c) && !/[万亿分]/.test(cs[i + 1]) || c === '负' || i - a > 7 && /[百千]/.test(c)) { out.push([cs.slice(a, i + 1).join(''), p.slice(a, i + 1).join(' ')]); a = i + 1; } }); return out; };
// what is played: the longest recorded pieces
export const sounds = zh => zh.match(/[一二三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九][千百]|凌晨|早上|上午|中午|下午|晚上|零下|百分之|分之|美元|欧元|英镑|日元|韩元|公里|公斤|厘米|./gu) || [];
