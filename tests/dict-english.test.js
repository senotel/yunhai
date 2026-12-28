// English first: an English word is never taken for another language, its best Chinese word stands first, a slip is mended to the word that was meant,
// and in every language what is half typed or mistyped has a way on
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as D from '../js/dictionary.js'; import * as L from '../js/langs.js';
const at = p => new URL('../data/' + p, import.meta.url);
D.useReader(async f => JSON.parse(readFileSync(at('dict/' + f), 'utf8'))); L.useReader(async f => readFileSync(at('lang/' + f), 'utf8'));
await D.ready(); await D.mender(); await L.list(); const first = q => D.quick(q, 3).map(h => h.w);
test('everyday English words get the everyday Chinese word first, at once', () => {
  const T = 'mall 商场,work 工作,water 水,gate 门,women 女人,he 他,phone 手机,shanghai 上海,wifi 无线网络,teacher 老师,happy 高兴,smart 聪明,subway 地铁,toilet 厕所,taxi 出租车,pizza 比萨,sushi 寿司,umbrella 伞,bored 无聊,hungry 饿,train 火车,ticket 票,hospital 医院,chat 聊天,gift 礼物,die 死,long 长,sun 太阳,boring 无聊,hello 你好,thanks 谢谢,good morning 早,thank you 谢谢,i love you 我爱你,ice cream 冰激凌,went 去,bought 买,children 孩子,colour 颜色,color 颜色';
  const bad = []; for (const x of T.split(',')) { const i = x.lastIndexOf(' '), q = x.slice(0, i), w = x.slice(i + 1), r = first(q); if (!r.includes(w)) bad.push(`${q}: ${r}`); if (D.which(q).part !== 'en' || !D.which(q).sure) bad.push(`${q} is not English`); } assert.deepEqual(bad, []);
});
test('none of the commonest English words can turn into another language', () => {
  const fix = JSON.parse(readFileSync(at('dict/fix.json'), 'utf8')), ws = fix.w.split(' ').filter((w, i) => fix.z[i] >= 'n'), bad = ws.filter(w => { const e = D.english(w); return e?.plain && e.z > 3.2 && !D.which(w).sure; }); assert.ok(ws.length > 3000, String(ws.length)); assert.deepEqual(bad, []);
});
test('a slip is English with a letter wrong, not a rare word of another language', async () => {
  const bad = []; for (const x of 'wrok work,teh the,hapy happy,peopel people,recieve receive,resturant restaurant,tomorow tomorrow,definately definitely,womne women,thier their,freind friend,becuase because,strawbery strawberry,watre water,shcool school'.split(',')) {
    const [q, w] = x.split(' '), e = D.which(q), a = (await L.around(q))[0], f = D.mend(q, 1)?.fixes[0]?.q; if (e.part !== 'en' || f !== w || D.spelt(q) || a && a.how === 'is' && a.z >= 3 && a.v > e.v + .3) bad.push(`${q}: ${f} ${a?.c}`); } assert.deepEqual(bad, []);
});
test('words of other languages are recognized when English has no such word', async () => {
  const bad = []; for (const x of 'gato es,gracias es,perro es,hola es,casa pt,merci fr,bonjour fr,danke de,obrigado pt,terima ms,собака ru,고양이 ko,ありがとう ja,kedi tr'.split(',')) { const [q, c] = x.split(' '), e = D.which(q), a = (await L.around(q))[0]; if (e.sure || a?.how !== 'is' || a.v <= e.v + .3 || !(await L.around(q)).slice(0, 3).some(y => y.c === c)) bad.push(q + ' ' + JSON.stringify([e, a])); } assert.deepEqual(bad, []);
});
test('half typed or mistyped, a word of any language is still found', async () => {
  for (const [q, c, w] of [['grcias', 'es', 'gracias'], ['graicas', 'es', 'gracias'], ['mercii', 'fr', 'merci'], ['bonjuor', 'fr', 'bonjour'], ['dnake', 'de', 'danke'], ['schmetterlin', 'de', 'schmetterling'], ['ありが', 'ja', 'ありがとう'], ['привт', 'ru', 'привет'], ['obrigad', 'pt', 'obrigada']]) { const x = (await L.around(q)).slice(0, 3).find(y => y.c === c); assert.equal(x?.w, w, q); }
});
test('a sentence that is no entry gives its words', () => { assert.ok(first('i want water').includes('水')); assert.ok(first('where is the toilet').includes('厕所')); });
