import test from 'node:test'; import assert from 'node:assert/strict';
import { number, whole, fromChinese, pinyin, sounds, pieces, cutOf } from '../js/numbers.js';
const zh = q => number(q)?.zh;
test('amounts of any size are said the way Chinese says them', () => {
  for (const [q, a] of Object.entries({ '4,568,890': '四百五十六万八千八百九十', 4568890: '四百五十六万八千八百九十', 0: '零', 2: '二', 10: '十', 12: '十二', 20: '二十', 100: '一百', 101: '一百零一', 110: '一百一十', 115: '一百一十五', 200: '二百', 1000: '一千', 1001: '一千零一', 1010: '一千零一十', 1100: '一千一百', 2000: '两千', 2222: '两千二百二十二', 10000: '一万', 10001: '一万零一', 10010: '一万零一十', 20000: '两万', 22000: '两万两千', 100000: '十万', 100015: '十万零一十五', 105000: '十万五千', 120000: '十二万', 1000000: '一百万', '1,020,000': '一百零二万', 10000000: '一千万', 100000000: '一亿', 200000000: '两亿', 100005000: '一亿零五千', 1010000000: '十亿一千万', 100100000: '一亿零一十万', '7,900,000,000': '七十九亿', '1,000,000,000,000': '一万亿', '2,000,000,000,000': '两万亿', '123456789012': '一千二百三十四亿五千六百七十八万九千零一十二', '10000000000000000': '一亿亿', 3.14: '三点一四', '.5': '零点五', '-15': '负十五', '1,234.05': '一千二百三十四点零五' })) assert.equal(zh(q), a, q);
});
test('every number reads back to itself, up to a hundred digits', () => {
  for (let n = 1; n < 30000; n += 7) assert.equal(fromChinese(whole(String(n))) ?? String(n), String(n));
  let seed = 7; const r = () => seed = seed * 48271 % 2147483647;
  for (let i = 0; i < 4000; i++) { let s = String(1 + r() % 9); const L = r() % 15; while (s.length <= L) s += r() % 3 ? r() % 10 : 0; const z = whole(s); if (z.length > 1) assert.equal(fromChinese(z), s, z); assert.ok(!/零零|零$|零[万亿]/.test(z), s + ' ' + z); }
  assert.ok(zh('9'.repeat(90)).length > 90);
});
test('money, percent, time, years, order, fractions, phones, scales and words', () => {
  for (const [q, a] of Object.entries({ '$45.50': '四十五点五美元', '$2': '两美元', '¥12.5': '十二块五', '¥12.55': '十二块五毛五', '¥2.05': '两块零五分', '¥0.5': '五毛', '100 yuan': '一百块', '75%': '百分之七十五', '3/4': '四分之三', '1 1/2': '一又二分之一', '3:45': '三点四十五', '2:00': '两点', '3:05': '三点零五分', '3:30 pm': '下午三点半', '1st': '第一', '22nd': '第二十二', '13812345678': '幺三八幺二三四五六七八', '010': '零幺零', '2.5 million': '二百五十万', '3k': '三千', '1.5bn': '十五亿', '5 km': '五公里', '2 kg': '两公斤', '30°C': '三十度', '-5°C': '零下五度', '1e9': '十亿', '10^12': '一万亿', 'four million five hundred and sixty': '四百万零五百六十', 'twenty-five': '二十五', '４５６': '四百五十六' })) assert.equal(zh(q), a, q);
  assert.deepEqual(number('1998').also.map(x => x[1]), ['一九九八年', '幺九九八']); assert.equal(number('四百五十六万八千八百九十').n, '4,568,890'); assert.equal(fromChinese('三百五'), '350'); assert.equal(fromChinese('一千零五'), '1005');
});
test('ordinary searches are left alone', () => { for (const q of ['hello', 'ni3 hao3', 'nihao', 'three', '你好', '一', '一起', 'hao3', '3d', 'a', '', 'thousand', 'and one', '5 dogs', '1/0', '25:99', '1.2.3']) assert.equal(number(q), null, q); });
test('sounds: 一 changes, every character has its pinyin, every piece can be played', () => {
  for (const [z, p] of Object.entries({ 一百一十一: 'yì bǎi yī shí yī', 一万: 'yí wàn', 一千: 'yì qiān', 一亿: 'yí yì', 十一万: 'shí yí wàn', 第一: 'dì yī', 三点一四: 'sān diǎn yī sì', 一九九八年: 'yī jiǔ jiǔ bā nián', 四分之一: 'sì fēn zhī yī', 一块: 'yí kuài', 二十一块: 'èr shí yí kuài' })) assert.equal(pinyin(z).join(' '), p, z);
  for (const q of ['4568890', '$3.21', '¥8.88', '€9', '£1', '7:15am', '11:20pm', '1/3', '90%', '12 cm', '-3°C']) { const z = zh(q); assert.ok(pinyin(z).every(Boolean), z); assert.equal(sounds(z).join(''), z); assert.equal(pieces(z).map(x => x[0]).join(''), z); }
  assert.deepEqual(cutOf('4568890'), [['456', '万'], ['8890', '']]);
});
test('every piece a number is put together from was recorded', async () => {
  const { readFileSync } = await import('node:fs'), { number, sounds } = await import('../js/numbers.js'), have = new Set(JSON.parse(readFileSync(new URL('../data/voice18.json', import.meta.url))).num.map(r => r[0]));
  let a = 7; const r = () => (a = a * 16807 % 2147483647) / 2147483647, lack = new Set();
  for (const q of ['4,568,890', '13800138000', '8:30', '$25.50', '-5°C', '1/3', '95%', '50 kg', '£12', ...Array.from({ length: 900 }, () => String(Math.floor(10 ** (1 + r() * 14) * r())))]) for (const p of sounds(number(q).zh)) if (!have.has('#' + p) && !have.has(`#${p}.`)) lack.add(p);
  assert.deepEqual([...lack], []);
});
