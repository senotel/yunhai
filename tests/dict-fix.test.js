// Typing mistakes in the dictionary: the right word is offered first
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as D from '../js/dictionary.js';
D.useReader(async f => JSON.parse(readFileSync('data/dict/' + f))); await D.core(true); await D.mender();
test('English and pinyin slips are mended at once', () => {
  for (const [q, w] of Object.entries({ frend: 'friend', becuase: 'because', hopsital: 'hospital', resturant: 'restaurant', definately: 'definitely', tomorow: 'tomorrow', goodmorning: 'good morning', 'happy brithday': 'happy birthday', 'taek a break': 'take a break', libary: 'library', pengyuo: 'pengyou', xeixei: 'xiexie', zhongou: 'zhongguo', ni1hao3: 'nihao', envirom: 'environment' })) {
    assert.equal(D.spelt(q) && q !== 'taek a break' && q !== 'ni1hao3', false, q); const m = D.mend(q); assert.equal(m?.fixes[0].q, w, q); }
  assert.equal(D.mend('wohenhao').hits.length, 3); assert.equal(D.mend('frend').hits[0].w, '朋友');
});
test('what is spelt right is left alone, and so is a word half typed', () => { for (const q of ['friend', 'fri', 'pengyou', 'peng', 'take a break', 'nǐ hǎo', 'mitochond']) assert.equal(D.spelt(q), true, q); });
test('characters mixed up by sound, by eye or in order', async () => {
  for (const [q, w] of Object.entries({ 己经: '已经', 在见: '再见', 银航: '银行', 电恼: '电脑', 友朋: '朋友', 图馆书: '图书馆', 新年快了: '新年快乐', 办公是: '办公室' })) assert.equal((await D.search(q)).near[0]?.w, w, q);
});
test('a phrase of real words that means nothing is held against what the dictionary has', () => {
  for (const [q, w, z] of [['gree tea', 'green tea', '绿茶'], ['want ot', 'want to', '想'], ['go up too meet', 'go up to meet', '迎'], ['wach tv', 'watch tv', '收视']]) { const m = D.mend(q); assert.equal(m?.fixes[0].q, w, q); assert.equal(m.hits[0].w, z, q); }
  assert.ok(D.mend('schoolbga').fixes.some(f => f.q === 'schoolbag'));
});
test('ü may be typed as ü, v or a plain u', () => { for (const [q, w] of [['honglüdeng', '红绿灯'], ['nver', '女儿'], ['nuer', '女儿'], ['lǜsè', '绿色'], ['lvse', '绿色'], ['luse', '绿色']]) { assert.equal(D.quick(q)[0]?.w, w, q); assert.equal(D.spelt(q), true, q); } });
