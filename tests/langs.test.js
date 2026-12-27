// The dictionary in other languages: the list is whole, a word is found from its own side, and the meanings of a Chinese word come in that language
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync, readdirSync } from 'node:fs'; import { createHash } from 'node:crypto';
import * as L from '../js/langs.js'; import * as D from '../js/dictionary.js'; import { VERSION } from '../js/langs-version.js'; import { words } from '../js/dict-words.js';
const at = p => new URL('../data/' + p, import.meta.url);
L.useReader(async f => readFileSync(at('lang/' + f), 'utf8')); D.useReader(async f => JSON.parse(readFileSync(at('dict/' + f), 'utf8')));
await D.ready(); const all = await L.list();
const zh = async (c, q) => { const t = await L.load(c); await t.all; const r = t.find(q, 6); return (await D.hitsOf(r.hits.map(h => h.id))).map(h => h.w); };
test('every language has a name, a short name that fits the bar, and its words', () => {
  assert.ok(all.length > 1000, String(all.length)); assert.equal(new Set(all.map(l => l.c)).size, all.length);
  for (const l of all) { assert.ok(l.e && l.s, l.c); assert.ok([...l.s].length <= 6, l.c + ' ' + l.s); assert.ok(existsSync(at(`lang/${l.c}.txt`)) || l.two, l.c); }
});
test('everyday words find the everyday Chinese word first', async () => {
  const T = { es: ['gato 猫', 'agua 水', 'gracias 谢谢', 'libro 书', 'comer 吃', 'mañana 明天', 'perro 狗'], fr: ['merci 谢谢', 'chien 狗', 'eau 水', 'livre 书'], de: ['Hund 狗', 'Wasser 水', 'danke 谢谢'], ru: ['собака 狗', 'вода 水', 'спасибо 谢谢'], ja: ['ねこ 猫', '水 水', 'ありがとう 谢谢'], ko: ['물 水', '감사합니다 谢谢'], ar: ['ماء 水', 'شكرا 谢谢'], vi: ['nước 水', 'cảm ơn 谢谢'], sw: ['paka 猫', 'maji 水'], hi: ['पानी 水', 'कुत्ता 狗'], th: ['น้ำ 水', 'แมว 猫'], tr: ['su 水', 'kedi 猫'], id: ['kucing 猫', 'air 水'] };
  const bad = []; for (const [c, l] of Object.entries(T)) for (const x of l) { const i = x.lastIndexOf(' '), q = x.slice(0, i), w = x.slice(i + 1), r = await zh(c, q); if (!r.slice(0, 3).includes(w)) bad.push(`${c} ${q}: ${r}`); } assert.deepEqual(bad, []);
});
test('the same word is found without its marks, with an ending, and with a slip', async () => {
  assert.ok((await zh('es', 'manana')).includes('明天')); assert.ok((await zh('es', 'gatos')).includes('猫')); assert.ok((await zh('fr', 'mercii')).includes('谢谢'));
});
test('the language is recognized, and English stays English', async () => {
  for (const [q, c] of [['gracias', 'es'], ['merci', 'fr'], ['собака', 'ru'], ['고양이', 'ko'], ['ねこ', 'ja'], ['gatos', 'es'], ['house', 'en'], ['water', 'en'], ['teacher', 'en']]) assert.equal((await L.guess(q))[0]?.c, c, q);
});
test('the words of HSK 1 to 3 have a meaning in the most used languages', async () => {
  for (const c of ['es', 'fr', 'de', 'ru', 'pt', 'ja', 'ko', 'ar', 'vi']) { const t = await L.load(c); let n = 0; for (let i = 0; i < 995; i++) n += t.says(i).length > 0; assert.ok(n > 870, `${c} ${n}`); }
});
test('the labels of a word’s page come in full or stay English', () => { assert.equal(words('es', 'Meaning'), 'Significado'); assert.equal(words('xx', 'Meaning'), 'Meaning'); assert.equal(words('', 'note'), 'note'); });
test('the version in the address is the fingerprint of the files', () => {
  const h = createHash('sha256'); for (const f of ['list.json', 'es.txt', 'fr.txt', 'ru.2.txt', 'find/0.txt', 's/tr.txt']) h.update(readFileSync(at('lang/' + f))); assert.equal(h.digest('hex').slice(0, 8), VERSION); assert.equal(readdirSync(at('lang/find')).length, 1021);
});
