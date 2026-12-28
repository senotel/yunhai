// The whole app is in American English: no British spelling or word is served, and none is written in the code that people read.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const at = p => new URL('../' + p, import.meta.url), NAMES = /Honouré|Labour Party|Victoria Harbour|Herbert Hoover/g;
const UK = /\b(?:mums?|mum's|(?:un)?favou?rites?(?<!favorites?)|(?:multi|water)?colours?(?:ed|ful|ing|less)?|neighbours?(?:hood|ing)?|humour|rumours?|behaviours?|flavours?|honours?|labour(?:er|ers|ed)?|harbours?|odours?|vapour|tumours?|endeavours?|grey|centres?|theatres?|metres?|kilomet(?:re|res)|litres?|fibres?|defence|offence|licences?|travell(?:er|ers|ed|ing)|cancell(?:ed|ing)|jewellery|marvellous|skilful|fulfil|(?:organ|real|recogn|critic|apolog|memor|special|emphas|modern|summar)is(?:e|es|ed|ing|ation)|analys(?:e|ed|ing)|programmes?|practis(?:e|ed|es|ing)|maths|trousers|petrol|lorry|lorries|motorways?|pavements?|aeroplanes?|aluminium|moustaches?|pyjamas|tyres?|cosy|biscuits?|aubergines?|rubbish|car parks?|the cinema|at the weekend|per cent|learnt|headmaster|primary school|secondary school|takeaways?|queues?|queueing|flatmates?|grandad|granny|whilst|amongst|towards|mobile phones?|railway station|ageing|cheques?|plough|storeys?|yoghurt|catalogue|in hospital|speciality|diarrhoea|anaemia|foetus|kerb|draught|postcode|timetables?)\b/i;
const cheap = s => s.replace(NAMES, '');
test('no British English in anything that is served', () => {
  const bad = [], see = (f, x) => { if (typeof x === 'string') { const m = cheap(x).match(UK); if (m && x.includes(' ') | x.length < 30 && !/^[\w,;]+[,;]/.test(x)) bad.push(`${f}: ${m[0]} in “${x.slice(0, 90)}”`); } else if (x && typeof x === 'object') for (const v of Object.values(x)) see(f, v); };
  const list = d => fs.readdirSync(at(d)).filter(f => f.endsWith('.json')).map(f => d + f);
  for (const f of [...list('data/'), ...list('data/lib/'), ...list('data/dict/'), ...list('data/dict/h/')]) if (!/voice|strokes|topics|dict\/(index|order|fix|w[01])/.test(f)) see(f, JSON.parse(fs.readFileSync(at(f), 'utf8')));
  assert.deepEqual(bad.slice(0, 15), [], bad.length + ' texts');
});
test('no British English in the words on the buttons and pages', () => {
  const bad = [];
  for (const f of fs.readdirSync(at('js/'))) if (f.endsWith('.js') && !/hanzi-writer/.test(f)) fs.readFileSync(at('js/' + f), 'utf8').split('\n').forEach((l, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(l) || /ALIAS = |UK = /.test(l)) return;
    for (const s of l.replace(/\s\/\/ .*$/, '').match(/>[^<>`$]{3,}<|'[A-Z][^']{2,}'|"[A-Z][^"]{2,}"/g) || []) { const m = s.match(UK); if (m) bad.push(`js/${f}:${i + 1} ${m[0]}`); }
  });
  assert.deepEqual(bad, []);
});
test('either spelling finds the word in the dictionary', async () => {
  const D = await import('../js/dictionary.js'); D.useReader(async f => JSON.parse(fs.readFileSync(at('data/dict/' + f), 'utf8')));
  for (const [a, b] of [['colour', 'color'], ['mum', 'mom'], ['organise', 'organize'], ['theatre', 'theater'], ['neighbour', 'neighbor'], ['colour television', 'color television']]) {
    const x = (await D.search(a, { limit: 12, kind: "en" })).hits.map(h => h.w), y = (await D.search(b, { limit: 12, kind: "en" })).hits.map(h => h.w); assert.ok(y.length, b); assert.deepEqual(x, y, a);
  }
});

test('apostrophes and quotation marks are real ones in every text of the course (tools/quotes.py)', () => {
  for (const d of ['data', 'data/lib', 'content']) for (const f of fs.readdirSync(new URL(`../${d}/`, import.meta.url))) {
    if (!f.endsWith('.json') || /^(voice|strokes|files|hsk)/.test(f)) continue;
    const t = fs.readFileSync(new URL(`../${d}/${f}`, import.meta.url), 'utf8'), m = t.match(/[^"]{0,20}\b(?:n't|[a-z]+'(?:s|re|ll|ve|d|m))\b[^"]{0,20}/); assert.equal(m, null, `${d}/${f}: ${m?.[0]}`);
  }
});
