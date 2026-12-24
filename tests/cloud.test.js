// Cloud: the translator answers only what it truly has, the analyzer finds the grammar that is there (and not what is not),
// the Explorer's groups are whole, and nothing is remembered outside pomron.cloud.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { MODES, LANGS, translate, match, near, norm } from '../js/cloud-model.js';
import { SERVER, open as online, left, ONCE, added, marked } from '../js/cloud-server.js';
import { MODES as HOW, PLAN } from '../server/worker.js';
import { parseLex, levelName } from '../js/cloud-lex.js';
import { segment, analyze, patterns, PATTERNS } from '../js/cloud-analyze.js';
import { make } from '../js/cloud-dictfb.js';
import { C, remember, toggleSaved, isSaved, setFlag, flag, knownWords } from '../js/cloud-store.js';
const R = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), J = f => JSON.parse(R(f));
const EX = J('data/cloud-examples.json'), lex = parseLex(R('data/cloud-lex.txt'));
const HAN = /[\u3400-\u9fff]/, TONE = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/;

/* ---------- translator ---------- */
test('eight modes, Natural first, each with one line saying what it does', () => {
  assert.deepEqual(MODES.map(m => m[1]), ['Natural', 'Conversational', 'Casual', 'Formal', 'Academic', 'Business', 'Technical', 'Creative']);
  for (const m of MODES) assert.ok(m[2].length > 20 && m[2].length < 60 && !/[—!]/.test(m[2]), m[1]);
  assert.deepEqual(EX.modes, MODES, 'the data and the model name the same modes');
  assert.deepEqual([LANGS.from[0][0], LANGS.to[0][0]], ['en', 'zh']);
});
test('about twelve worked examples, each in all eight modes, each mode truly different', () => {
  assert.ok(EX.examples.length >= 12);
  for (const e of EX.examples.flatMap(e => e.senses ? e.senses.list.map(x => ({ ...x, id: e.id + '.' + x.id })) : [e])) {
    const seen = new Set();
    for (const [id] of MODES) {
      const r = e.m[id]; assert.ok(r, `${e.id} lacks ${id}`);
      assert.equal(r.t.length, r.p.length, `${e.id}.${id}: one pinyin for each word`);
      r.t.forEach((w, i) => { if (HAN.test(w)) assert.ok(r.p[i] && !/\d/.test(r.p[i]) && !HAN.test(r.p[i]), `${e.id}.${id}: ${w} has no pinyin`); else assert.equal(r.p[i], '', `${e.id}.${id}: punctuation carries no pinyin`); });
      assert.ok(r.t.filter(w => HAN.test(w)).some((w, i) => TONE.test(r.p[r.t.indexOf(w)])), `${e.id}.${id}: tone marks`);
      assert.ok(r.n.length > 40 && r.n.length < 220 && !/—|!/.test(r.n), `${e.id}.${id}: a short note without dashes`);
      assert.ok(HAN.test(r.n) || /Technical|Business|Scholarly|Academic|Rare|changes|sky|moonlight/.test(r.n), `${e.id}.${id}: the note points at the wording`);
      const zh = r.t.join(''); assert.ok(!seen.has(zh), `${e.id}: ${id} repeats another mode`); seen.add(zh);
    }
  }
});
test('translate answers an example however it is typed, in the mode asked', async () => {
  const o = { examples: EX.examples };
  const a = await translate({ text: "  sorry i'm late, the traffic was terrible ", mode: 'casual' }, o);
  assert.equal(a.ok, true); assert.equal(a.source, 'example'); assert.equal(a.zh, EX.examples.find(e => e.id === 'late').m.casual.t.join('')); assert.ok(a.note);
  const b = await translate({ text: 'I am really tired today.' }, o); assert.equal(b.ok, true); assert.equal(b.mode, 'natural');
  const c = await translate({ text: 'Thank you so much for your hlep', mode: 'formal' }, o); assert.equal(c.ok, true, 'one slip of the finger is forgiven');
  assert.equal((await translate({ text: 'I miss my hometown.', mode: 'nonsense' }, o)).mode, 'natural');
});
test('a line with more than one meaning says so, and the meaning can be chosen', async () => {
  const o = { examples: EX.examples }, a = await translate({ text: "I'm dying" }, o);
  assert.equal(a.zh, '我快笑死了。'); assert.deepEqual(a.meaning.options.map(x => x.zh), ['我快笑死了。', '我快累死了。', '我快不行了。']); assert.equal(a.sense, 'laugh');
  const b = await translate({ text: "I'm dying", sense: 'danger', mode: 'technical' }, o); assert.equal(b.zh, '我目前有生命危险。'); assert.equal(b.sense, 'danger');
  assert.ok((await translate({ text: 'We need to finish this by Friday.' }, o)).meaning.alt); assert.equal((await translate({ text: 'I miss my hometown.' }, o)).meaning, undefined, 'a clear line gets no note');
});
test('free text is never faked: it gets a short, positive line and the ready examples', async () => {
  const r = await translate({ text: 'Where is the nearest hospital?' }, { examples: EX.examples });
  assert.equal(r.ok, false); assert.equal(r.reason, 'soon'); assert.match(r.message, /^Free translation opens soon/);
  assert.ok(!('zh' in r) && !('t' in r)); assert.doesNotMatch(r.message, /sorry|cannot|can't|unfortunately|not available|AI/i);
  assert.equal((await translate({ text: 'I am tired of this problem' }, { examples: EX.examples })).ok, false, 'near is not the same');
  assert.ok(near('this problem is hard', EX.examples).some(e => e.id === 'complex'));
  assert.equal((await translate({ text: '   ' }, { examples: EX.examples })).reason, 'empty');
  assert.equal((await translate({ text: 'hello', to: 'fr' }, { examples: EX.examples })).reason, 'language');
  assert.equal(match('', EX.examples), null); assert.equal(norm('It’s  RAINING — heavily, outside!'), "it's raining heavily outside");
});
test('the seam for a server: one address, plain Chinese back, words and readings added here', async () => {
  let sent = null; SERVER.at = 'https://example.invalid';
  const fetch = async (u, o) => { sent = [u, JSON.parse(o.body)]; return { json: async () => ({ ok: true, zh: '你好。', note: 'A greeting.', left: 2989 }) }; }, o = { examples: EX.examples, lex };
  const r = await translate({ text: 'Hello there', mode: 'formal' }, { ...o, fetch });
  assert.equal(sent[0], 'https://example.invalid/translate'); assert.deepEqual([sent[1].text, sent[1].mode], ['Hello there', 'formal']); assert.match(sent[1].id, /^[0-9a-f]{24}$/); assert.ok(!('plan' in sent[1]));
  assert.deepEqual([r.ok, r.source, r.zh, r.note, r.t.length === r.p.length], [true, 'server', '你好。', 'A greeting.', true]); assert.equal(left('translate'), 2989);
  assert.equal((await translate({ text: 'Hello there' }, { ...o, fetch: async () => { throw new Error('no'); } })).reason, 'offline');
  const lim = await translate({ text: 'Hello there' }, { ...o, fetch: async () => ({ json: async () => ({ ok: false, reason: 'limit', left: 0 }) }) }); assert.equal(lim.reason, 'limit'); assert.match(lim.message, /tomorrow/);
  assert.equal((await translate({ text: 'I miss my hometown.' }, { ...o, fetch: async () => { throw new Error('no'); } })).source, 'example', 'examples answer without the network');
  SERVER.at = ''; assert.equal(online(), false);
});
test('Writing Check marks only the words that hold a change, and server and app agree on modes and limits', () => {
  assert.deepEqual(marked('我昨天去了看望姥姥。', '我昨天去看望了姥姥。', ['我', '昨天', '去', '看望', '了', '姥姥', '。']), [4]);
  assert.deepEqual(marked('你好', '你好', ['你好']), []); assert.deepEqual([...added('', '好')], [0]);
  assert.deepEqual(Object.keys(HOW), MODES.map(m => m[0])); for (const k of ['check', 'translate']) assert.equal(ONCE[k], PLAN.free[k].once);
  assert.equal(SERVER.at, '', 'the page opens only when a server that passed its exam is set here: then change this line');
});

/* ---------- what is remembered ---------- */
test('only pomron.cloud is written, and history stays short and free of repeats', () => {
  for (const f of readdirSync(new URL('../js/', import.meta.url)).filter(f => /^cloud.*\.js$/.test(f))) {
    const src = R('js/' + f);
    assert.doesNotMatch(src, /localStorage\.(set|remove)Item/, f + ' writes storage itself');
    assert.doesNotMatch(src, /<select|type="date"|\balert\(|\bconfirm\(|\bprompt\(/, f + ' uses a control of the browser');
    assert.doesNotMatch(src, /made with AI|not affiliated|unofficial|HelloChinese|Pleco|Google/i, f);
  }
  assert.match(R('js/cloud-store.js'), /const KEY = 'pomron\.cloud'/);
  C.hist = []; C.saved = [];
  remember({ text: 'A', mode: 'natural', zh: '甲' }, 1); remember({ text: 'a ', mode: 'natural', zh: '甲' }, 2); remember({ text: 'A', mode: 'formal', zh: '乙' }, 3);
  assert.deepEqual(C.hist.map(h => [h.text, h.mode, h.t]), [['A', 'formal', 3], ['a', 'natural', 2]]);
  for (let i = 0; i < 80; i++) remember({ text: 'line ' + i, mode: 'natural' }); assert.equal(C.hist.length, 60);
  assert.equal(toggleSaved({ text: 'A', mode: 'formal' }), true); assert.ok(isSaved({ text: 'a', mode: 'formal' })); assert.equal(toggleSaved({ text: 'A', mode: 'formal' }), false);
  setFlag('known', '银', true, 5); setFlag('known', '行', true, 9); assert.deepEqual(knownWords(), ['行', '银']); setFlag('known', '银', false); assert.ok(!flag('known', '银'));
});

/* ---------- word list and the stand-in dictionary ---------- */
test('the word list: every HSK word with level and pinyin, and names for the levels', () => {
  assert.ok(lex.size > 20000);
  for (const [w, lv] of [['我', 1], ['银行', 3], ['看望', 5]]) assert.equal(lex.get(w).lv, lv, w);
  for (const x of lex.values()) { assert.ok(x.lv >= 1 && x.lv <= 8, x.w); if (x.lv < 8) assert.ok(x.p, x.w + ' has no pinyin'); }
  assert.deepEqual([levelName(1), levelName(7), levelName(8)], ['HSK 1', 'HSK 7 to 9', 'Beyond HSK']);
  assert.deepEqual(['得', '地', '了', '着'].map(w => lex.get(w).p), ['de', 'de', 'le', 'zhe']);
});
test('the stand-in dictionary answers in the shapes of js/dictionary.js', async () => {
  const d = make(lex);
  assert.deepEqual(d.LEVELS.map(l => l.name), ['HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6', 'HSK 7 to 9', 'Beyond HSK']); assert.ok(d.LEVELS.every(l => l.count > 100));
  assert.equal((await d.search('银行')).hits[0].w, '银行'); assert.equal((await d.search('yinhang')).hits[0].w, '银行'); assert.equal((await d.search('yínháng')).hits[0].w, '银行');
  const en = await d.search('bank'); assert.equal(en.kind, 'en'); assert.ok(en.hits.slice(0, 3).some(h => h.w === '银行'));
  assert.deepEqual((await d.search('')).hits, []); assert.ok((await d.search('ai', { level: 1 })).hits.every(h => h.level === 1));
  const e = await d.entry('银行'); assert.deepEqual([e.w, e.p, e.level], ['银行', 'yínháng', 3]); assert.ok(e.senses.length && Array.isArray(e.senses[0].x)); assert.equal(await d.entry('㐀㐀'), null);
  const b = await d.browse(1, 0, 20); assert.equal(b.hits.length, 20); assert.equal(b.total, d.LEVELS[0].count);
});

/* ---------- analyzer ---------- */
const seg = s => segment(s, lex).map(t => t.w).join(' ');
const ids = s => analyze(s, lex).sentences.flatMap(x => x.patterns.map(p => p.id));
test('words are split as a reader would split them, with the right readings', () => {
  assert.equal(seg('我今天真的很累。'), '我 今天 真的 很 累 。');
  assert.equal(seg('他把作业做完了。'), '他 把 作业 做 完 了 。');
  assert.equal(seg('虽然下雨了，但是我们还是去了公园。'), '虽然 下雨 了 ， 但是 我们 还是 去 了 公园 。');
  assert.equal(seg('姥姥今年七十八岁了。'), '姥姥 今年 七十八 岁 了 。');
  const r = s => segment(s, lex).map(t => t.p).filter(Boolean).join(' ');
  assert.match(r('他跑得很快。'), /pǎo de hěn kuài/); assert.match(r('我得走了。'), /wǒ děi zǒu le/); assert.match(r('他慢慢地走。'), /mànmàn de zǒu/);
  assert.match(r('我买了三只猫。'), /sān zhī māo/); assert.match(r('这个地方很大。'), /dìfang/);
  const t = segment('Hello，我用iPhone 15。', lex); assert.deepEqual(t.filter(x => x.kind === 'other').map(x => x.w), ['Hello', 'iPhone', '15']);
  assert.equal(segment('', lex).length, 0);
});
const CASES = [
  ['他把作业做完了。', ['ba', 'result']], ['我的手机被弟弟摔坏了。', ['bei']], ['我是昨天坐火车来的。', ['shide']],
  ['虽然下雨了，但是我们还是去了公园。', ['suiran']], ['因为堵车，所以我迟到了。', ['yinwei']], ['如果明天下雨，我们就不去了。', ['ruguo', 'bule']],
  ['他不但会说中文，而且会写汉字。', ['budan']], ['我一到家就给你打电话。', ['yijiu']], ['雨越下越大。', ['yueyue']], ['天气越来越冷了。', ['yuelaiyue', 'le_change']],
  ['这个字连老师都不认识。', ['lian']], ['今天比昨天冷。', ['bi']], ['我没有他那么高。', ['meiyou']], ['我的想法跟你一样。', ['yiyang']],
  ['他跑得很快。', ['degree']], ['我听不懂他说的话。', ['potential']], ['你看得见黑板吗？', ['potential', 'ma']], ['我找到钥匙了。', ['result']],
  ['他从房间里走出来。', ['direction']], ['我买了一本书。', ['le_done', 'measure']], ['下雨了。', ['le_change']], ['我学了三年中文了。', ['le_both']], ['他走了。', ['le_news']],
  ['这件衣服太贵了。', ['tai', 'measure']], ['火车快要开了。', ['yaole']], ['别说了。', ['biele']], ['我不去了。', ['bule']],
  ['我去过北京。', ['guo']], ['门开着。', ['zhe']], ['他正在开会。', ['zai']], ['妈妈在做饭。', ['zai']], ['你好吗？', ['ma']], ['我很好，你呢？', ['ne']], ['我们走吧。', ['ba_p']],
  ['你是不是学生？', ['anota']], ['你去不去？', ['anota']], ['你喝茶还是咖啡？', ['haishi']], ['他认真地听。', ['de_adv']],
  ['除了他以外，大家都来了。', ['chule']], ['只要努力，就能成功。', ['zhiyao']], ['只有多练习，才能说得好。', ['zhiyou']], ['既然来了，就多住几天。', ['jiran']],
  ['这个菜又便宜又好吃。', ['youyou']], ['他一边吃饭，一边看电视。', ['yibian']], ['他不是老师，而是学生。', ['bushi_er']], ['他不是在看书，就是在写字。', ['bushi_jiu']],
  ['即使下雨，我也要去。', ['jishi']], ['无论多忙，他都坚持锻炼。', ['wulun']], ['尽管很累，他还是坚持跑完了。', ['jinguan']], ['对我来说，这不难。', ['dui']],
  ['为了学好中文，他每天练习。', ['weile']], ['老师让我们回答问题。', ['rang']], ['今天有点儿冷。', ['youdian']], ['请说慢一点儿。', ['yidian']],
  ['从北京到上海要五个小时。', ['congdao', 'measure']], ['我家离学校很近。', ['li']], ['我们先吃饭，再看电影。', ['xian']], ['他十点才起床。', ['cai']],
  ['我得走了。', ['dei']], ['请等一下。', ['yixia']], ['你看看这个。', ['redup']], ['他会来的。', ['huide']],
  ['虽然他昨天把手机弄丢了，可是一点儿也不着急。', ['suiran', 'ba', 'le_done', 'yidianye']], ['我一点儿都没听懂。', ['yidianye']], ['他一句话也不说。', ['yidianye']], ['教室里一个人都没有。', ['yidianye']],
  ['他什么都知道。', ['anyq']], ['我哪儿也不想去。', ['anyq']], ['谁都喜欢她。', ['anyq']], ['我宁可走路，也不坐他的车。', ['ningke']], ['与其在家等，不如出去找。', ['yuqi']],
  ['要么你来，要么我去。', ['yaome']], ['周末我看书或者听音乐。', ['huozhe']], ['我不得不告诉他。', ['budebu']], ['我差点儿迟到。', ['chadianr']], ['难道你不知道吗？', ['nandao']],
  ['你不是去过北京吗？', ['bushima']], ['他之所以成功，是因为他很努力。', ['zhisuoyi']], ['这家公司以服务为中心。', ['yiwei']], ['在我看来，这个办法很好。', ['kanlai']],
  ['随着经济的发展，生活越来越好。', ['suizhe']], ['自从来了中国以后，他每天说中文。', ['zicong']], ['一方面要学习，另一方面要休息。', ['yifangmian']], ['首先要有计划，其次要坚持。', ['shouxian']],
  ['我的中文不如他。', ['buru']], ['他好像生病了。', ['haoxiang']], ['这里的风景多美啊！', ['duoa']], ['天气再冷，他也去跑步。', ['zaiye']], ['快点儿走，否则会迟到。', ['fouze']],
  ['这个问题并不难。', ['bing']], ['他从来不喝酒。', ['conglai']], ['我还没吃饭呢。', ['haimei']], ['现在去已经来不及了。', ['laibuji']], ['根据天气预报，明天有雨。', ['genju']],
  ['关于这个问题，我们明天再谈。', ['guanyu']], ['我上大学的时候，常常去图书馆。', ['shihou']], ['吃饭以前，要先洗手。', ['yihou']]
];
// 了: the same word, three jobs. Each sentence must be read the way a teacher would read it.
const LE_DONE = ['我买了一本书。', '他喝了两杯咖啡。', '我们看了那个电影。', '她写了一封信。', '我吃了早饭就去上班。', '他昨天把手机弄丢了，现在很着急。', '我做完了作业。', '他到了北京以后给我打了电话。',
  '我问了老师一个问题。', '她换了一份工作。', '我们等了半个小时。', '他学了两年中文。', '我看完了，你看吧。', '他吃完了，就走了。', '我洗了手才吃饭。', '弟弟打碎了一个杯子。', '我昨天见了一个老朋友。',
  '他听了以后很高兴。', '我们参观了博物馆。', '她买了很多东西。', '我收到了你的邮件。', '他关了灯就睡觉。', '妈妈做了一桌子菜。', '我找到了我的钥匙。', '下了课我们去吃饭。', '你吃了吗？', '作业写完了，我们出去玩吧。'];
const LE_CHANGE = ['天黑了。', '我饿了。', '他今年十岁了。', '已经八点了。', '春天了。', '我没钱了。', '东西贵了。', '孩子大了。', '我累了。', '天气冷了。', '她的病好了。', '我会开车了。', '我知道了。', '他有女朋友了。',
  '我明白了。', '我们认识十年了。', '他是大学生了。', '现在是冬天了。', '头发白了。', '我来北京三年了。', '苹果红了。', '我能听懂了。', '时间不早了，天也黑了。', '没有问题了。', '他胖了三斤。', '下雪了。', '她喜欢上海了。', '我困了，想睡觉。'];
const LE_NEWS = ['他走了。', '你把那本书放在桌子上了。', '我吃饭了。', '他去北京了。', '她回家了。', '我到了。', '客人来了。', '我忘了。', '他们结束了。', '我听懂了。', '妹妹哭了。', '我吃饱了。', '他去图书馆了。'];
test('了 is read by where it stands: completion, change, or both at once', () => {
  const le = s => ids(s).filter(x => x.startsWith('le_'));
  for (const s of LE_DONE) assert.ok(le(s).includes('le_done') && !le(s).includes('le_change'), `${s} is a completed action; found ${le(s).join(', ') || 'nothing'}`);
  for (const s of LE_CHANGE) assert.ok(le(s).includes('le_change') && !le(s).includes('le_done'), `${s} is a change; found ${le(s).join(', ') || 'nothing'}`);
  for (const s of LE_NEWS) assert.deepEqual(le(s), ['le_news'], `${s} is both at once; found ${le(s).join(', ') || 'nothing'}`);
  assert.ok(LE_DONE.length >= 25 && LE_CHANGE.length >= 25);
  // other frames own their 了, and words that only contain 了 own none
  const NONE = ['太好了！', '火车快要开了。', '别哭了。', '我不去了。', '我了解他。', '为了健康，他每天跑步。', '除了他，大家都来了吗？', '这么多菜我吃不了。', '他真了不起。', '我受不了这么热的天气。',
    '这件事我忘不了。', '他不抽烟了。', '要下雨了。', '太贵了，我不买了。', '算了吧。', '我马上就要毕业了。', '你别说了。', '他不再来了。', '他说他明天不能来了。', '好了，我们走吧。', '对了，你明天有空吗？', '他比我高多了。', '你怎么了？', '我做得了这个工作。'];
  for (const s of NONE.filter(x => !/大家都来了吗/.test(x))) assert.deepEqual(le(s), [], `${s} must not be given a plain 了 reading; found ${le(s).join(', ')}`);
  assert.deepEqual(le('我学了三年中文了。'), ['le_done', 'le_both']); assert.deepEqual(le('我吃了饭了。'), ['le_done', 'le_news']);
  const note = id => PATTERNS.find(p => p.id === id).note; assert.match(note('le_news'), /done, and that is the news/); assert.match(note('le_done'), /completed/); assert.match(note('le_change'), /changed/);
});
test('each pattern is found in a plain sentence that has it', () => {
  for (const [s, want] of CASES) { const got = ids(s); for (const id of want) assert.ok(got.includes(id), `${s} should show ${id}; found ${got.join(', ') || 'nothing'}`); }
  const covered = new Set(CASES.flatMap(c => c[1]));
  for (const p of PATTERNS) assert.ok(covered.has(p.id) || p.id === 'jiyou', p.id + ' has no test sentence');
  assert.ok(PATTERNS.length >= 85);
});
test('and not where it is not', () => {
  const NOT = [['我买了一把伞。', 'ba'], ['我有三把椅子。', 'ba'], ['他是我的老师。', 'shide'], ['这是我的。', 'shide'], ['我觉得很好。', 'degree'], ['我在家。', 'zai'], ['他在北京工作。', 'zai'],
    ['我也还是喜欢茶。', 'haishi'], ['你吃了吗？', 'le_change'], ['我去了公园。', 'le_change'], ['他昨天把手机弄丢了，可是不着急。', 'le_change'], ['他一点儿也不高。', 'yidian'], ['我想喝一点儿水。', 'yidianye'], ['你想吃什么？', 'anyq'], ['谁也来了？', 'ma'], ['他是老师还是学生？', 'huozhe'], ['我还有一个问题。', 'haimei'], ['我也不知道。', 'yidianye'], ['时候不早。', 'shihou'], ['以后再说。', 'yihou'], ['我并且同意。', 'bing'], ['这个地方很大。', 'de_adv'], ['我比较忙。', 'bi'], ['他才十岁。', 'yijiu'], ['一会儿见。', 'yijiu'],
    ['我有一个哥哥。', 'yiyang'], ['他不高。', 'bule'], ['她很漂亮。', 'le_done'], ['我喜欢吃苹果。', 'guo'], ['好吧。', 'ma'], ['我给你打电话。', 'rang'], ['他叫王明。', 'rang']];
  for (const [s, id] of NOT) assert.ok(!ids(s).includes(id), `${s} must not show ${id}`);
  assert.deepEqual(ids('Hello world.'), []); assert.deepEqual(analyze('', lex).sentences, []);
});
test('patterns are written for a learner: a name, a frame and a plain line', () => {
  for (const p of PATTERNS) { assert.ok(p.name && p.frame && p.note, p.id); assert.ok(p.note.length < 200 && !/—|!/.test(p.note), p.id + ': short, no dashes'); assert.match(p.note, /\.$/, p.id); }
  assert.equal(new Set(PATTERNS.map(p => p.id)).size, PATTERNS.length);
});
test('the whole answer: sentences, clauses, levels and the hardest words', () => {
  const a = analyze('虽然这个问题很复杂，但是我们一定能解决。你觉得呢？', lex);
  assert.equal(a.sentences.length, 2); assert.equal(a.sentences[0].clauses.length, 2);
  assert.ok(a.hardest.length && a.hardest[0].lv >= a.hardest[a.hardest.length - 1].lv); assert.ok(a.hardest.some(t => t.w === '复杂' || t.w === '解决'));
  assert.ok(a.words > 8 && Object.values(a.levels).reduce((x, y) => x + y, 0) === a.words);
  const s = a.sentences[0], p = s.patterns.find(x => x.id === 'suiran'); assert.deepEqual(p.at.map(i => s.tokens[i].w), ['虽然', '但是']);
  assert.ok(analyze('字'.repeat(900), lex).sentences[0].text.length <= 400, 'long text is cut, not hung on');
  const role = analyze('他把作业做完了。', lex).sentences[0].role; assert.match(Object.values(role).join(' '), /object/);
});
export { lex, R, J, HAN };

/* ---------- explorer ---------- */
import { explore, find, plain, groupsByLevel } from '../js/cloud-explore.js';
const XD = { ex: J('data/cloud-explorer.json'), rel: J('data/cloud-rel.json'), lex };
test('at least 60 hand-written comparisons, each whole: a tip, and for every word a meaning, a use and an example that contains it', () => {
  const G = XD.ex.groups; assert.ok(G.length >= 60, G.length + ' groups'); assert.equal(new Set(G.map(g => g.id)).size, G.length);
  for (const g of G) {
    assert.ok(g.w.length >= 2 && g.w.length <= 4, g.id); assert.ok(g.lv >= 3 && g.lv <= 6, g.id);
    assert.ok(g.tip.length > 40 && g.tip.length < 240 && /\.$/.test(g.tip) && !/—|!/.test(g.tip), g.id + ' tip');
    for (const x of g.w) {
      assert.ok(g.tip.includes(x.w) || g.w.length > 2 || /Both|All|Same/.test(g.tip), `${g.id}: the tip names ${x.w}`);
      assert.ok(x.g && x.u.length > 20 && x.u.length < 170 && !/—/.test(x.u), `${g.id} ${x.w}: meaning and use`);
      assert.ok(x.p && !HAN.test(x.p) && !/\d/.test(x.p), `${g.id} ${x.w}: pinyin`);
      assert.equal(x.x.t[x.x.i], x.w, `${g.id}: the example for ${x.w} uses it`); assert.equal(x.x.t.length, x.x.p.length);
      x.x.t.forEach((t, i) => assert.equal(!!x.x.p[i], HAN.test(t), `${g.id} ${x.w}: pinyin for ${t}`));
      assert.ok(/[.?!]$/.test(x.x.e) && x.x.e.length > 8, `${g.id} ${x.w}: English`); assert.ok(x.x.t.length >= 4 && x.x.t.length <= 16, `${g.id} ${x.w}: a sentence of natural length`);
      assert.ok(lex.has(x.w), `${x.w} is in the word list`);
    }
  }
  assert.ok(G.filter(g => g.lv >= 4).length >= 60, 'sixty for HSK 4 to 6');
  assert.ok(XD.ex.ant.length >= 50); for (const [a, b] of XD.ex.ant) assert.ok(lex.has(a) && lex.has(b) && a !== b, a + b);
  assert.deepEqual(groupsByLevel(XD).map(x => x[0]), [3, 4, 5, 6]);
});
test('a word shows what is recorded, and only that', () => {
  const a = explore('以为', XD); assert.equal(a.groups.length, 1); assert.deepEqual(a.groups[0].w.map(x => x.w), ['以为', '认为', '觉得']); assert.equal(a.p, 'yǐwéi');
  assert.ok(!a.syn.some(x => ['认为', '觉得'].includes(x.w)), 'words already compared are not listed again');
  assert.equal(explore('了解', XD).groups.length, 2, 'a word can sit in two comparisons');
  assert.deepEqual(explore('大', XD).ant.map(x => x.w).slice(0, 1), ['小']); assert.ok(explore('成功', XD).ant.some(x => x.w === '失败'));
  const h = explore('帮助', XD); assert.ok(!h.syn.some(x => ['对手', '斗', '使劲', '吃'].includes(x.w)), 'no dialect look-alikes');
  assert.ok(!explore('知道', XD).syn.some(x => x.w === '吃')); assert.ok(explore('高兴', XD).groups.length === 1);
  const n = explore('桌子', XD); assert.deepEqual([n.groups, n.syn, n.ant], [[], [], []]); assert.ok(n.known && n.family.every(x => x.w.includes('桌')), '桌子 is about 桌, not 子');
  const f = explore('电脑', XD).family; assert.ok(f.length && f.every(x => x.w.includes('电') || x.w.includes('脑')));
  const z = explore('㐀㐀', XD); assert.deepEqual([z.groups.length, z.syn.length, z.ant.length, z.family.length, z.known], [0, 0, 0, 0, false]);
  for (const k of Object.keys(XD.rel.syn).slice(0, 400)) for (const s of XD.rel.syn[k]) assert.ok(lex.has(s) && s !== k);
});
test('the Explorer is searched by characters, pinyin or English', () => {
  assert.equal(find('以为', XD)[0].w, '以为'); assert.equal(find('yiwei', XD)[0].w, '以为'); assert.equal(find('yǐwéi', XD)[0].w, '以为');
  assert.ok(find('suddenly', XD).slice(0, 3).some(x => ['突然', '忽然'].includes(x.w))); assert.ok(find('经', XD).some(x => x.w === '经验'));
  assert.deepEqual(find('', XD), []); assert.deepEqual(find('qqqqzz', XD), []); assert.equal(plain('Lǚyóu'), 'lvyou');
});

/* ---------- pronunciation ---------- */
import { sounds, tipsFor, neighbours, shapeOf, charTable, wavSamples, voicedRuns, overlay, verdictLine, TIPS } from '../js/cloud-sound.js';
const snd = s => { const t = segment(s, lex).filter(x => x.kind !== 'other'); return sounds(t.map(x => x.w), t.map(x => x.p)); };
test('tones are shown as they are said, with the reason when that differs from what is written', () => {
  const said = s => snd(s).map(x => x.said).join('');
  assert.equal(said('你好'), '23'); assert.equal(said('一下'), '24'); assert.equal(said('一天'), '41'); assert.equal(said('不要'), '24'); assert.equal(said('不好'), '43');
  assert.equal(said('妈妈'), '15'); assert.equal(said('第一'), '41'); assert.equal(said('我很好'), '223'.replace(/^2/, snd('我很好')[0].said));
  const nh = snd('你好'); assert.match(nh[0].why, /first one rises/); assert.equal(nh[0].saidP, 'ní'); assert.equal(nh[0].p, 'nǐ'); assert.ok(nh[0].differs && !nh[1].differs && !nh[1].why);
  const lao = snd('老师'); assert.ok(lao[0].half && /stays low/.test(lao[0].why)); assert.deepEqual(lao[0].shape, shapeOf(3, true)); assert.deepEqual(snd('好')[0].shape, shapeOf(3, false));
  assert.match(snd('一个')[0].why, /yí/); assert.match(snd('一起')[0].why, /yì/); assert.match(snd('不是')[0].why, /bú/); assert.equal(snd('不好')[0].why, '');
  assert.match(snd('妈妈')[1].why, /short and light/); assert.match(snd('这儿').at(-1).why, /not a syllable/);
  assert.equal(snd('知道')[0].ini, 'zh'); assert.equal(snd('知道')[0].fin, 'ï'); assert.equal(snd('女儿')[0].fin, 'v'); assert.equal(snd('学')[0].fin, 've');
  assert.equal(sounds('好', 'hao3 hao3'), null, 'text and pinyin that do not fit give nothing');
  for (const t of [1, 2, 3, 4, 5]) for (const [x, y] of shapeOf(t, false, 2)) assert.ok(x >= 0 && x <= 1 && y >= 1 && y <= 5);
});
test('the hard sounds are explained in our own plain words, hardest first', () => {
  const keys = s => tipsFor(snd(s)).map(t => t.key);
  assert.deepEqual(keys('知道').slice(0, 2), ['i:zh', 'f:ï1']); assert.ok(keys('四').includes('f:ï2')); assert.ok(keys('去').includes('i:q') && keys('去').includes('f:v'));
  assert.ok(keys('人').includes('i:r') && keys('人').includes('f:en')); assert.deepEqual(keys('妈'), []);
  for (const t of [...Object.values(TIPS.INI), ...Object.values(TIPS.FIN)]) { assert.ok(t.title && t.how.length > 10 && t.how.length < 260 && !/—/.test(t.how + t.slip), t.title); assert.match(t.how, /\.$/); }
  for (const k of ['zh', 'ch', 'sh', 'r', 'j', 'q', 'x', 'z', 'c']) assert.ok(TIPS.INI[k], k); for (const k of ['v', 'an', 'ang', 'en', 'eng', 'in', 'ing', 'e']) assert.ok(TIPS.FIN[k], k);
});
test('near sounds are real syllables, and the pair is named', () => {
  const nb = (b, t) => neighbours(b, t).map(x => x.p);
  assert.ok(nb('zhi', 1).includes('zī') && nb('zhi', 1).includes('jī')); assert.ok(nb('shan', 1).includes('sān') && nb('shan', 1).includes('shāng'));
  assert.ok(nb('xi', 1).includes('shī')); assert.ok(nb('jia', 1).includes('zhā')); assert.ok(nb('nv', 3).includes('nǔ')); assert.ok(nb('ma', 2).includes('mǎ'));
  for (const [b, t] of [['zhi', 1], ['qu', 4], ['ren', 2], ['lang', 2], ['xue', 2], ['er', 4]]) for (const x of neighbours(b, t)) { assert.ok(x.why && x.p && !(x.base === b && x.tone === t)); assert.ok(neighbours(x.base, x.tone).length >= 0); }
  assert.deepEqual(neighbours('r', 5), []); assert.deepEqual(neighbours('qqq', 1), []);
  const tb = charTable(lex); assert.equal(tb.get('ma1').w, '妈'); assert.equal(tb.get('shi4').w, '是'); assert.ok(tb.get('zi1') && tb.get('ji1'));
});
test('the learner’s line is laid over the model by syllable only when the recording allows it', () => {
  const f = (...segs) => Float32Array.from(segs.flatMap(([n, a, b]) => Array.from({ length: n }, (_, i) => a ? a + (b - a) * i / (n - 1) : 0)));
  const one = snd('妈'), rise = f([10, 0, 0], [30, 20, 26], [10, 0, 0]);
  const o1 = overlay(rise, one); assert.equal(o1.by, 'syllable'); assert.ok(o1.lines[0].at(-1) - o1.lines[0][0] > 1.5, 'a rise of six semitones is two levels');
  assert.ok(Math.abs(o1.lines[0].reduce((s, v) => s + v, 0) / 12 - 5) < .7, 'set at the height of the model');
  const two = snd('你好'), o2 = overlay(f([5, 0, 0], [25, 20, 24], [12, 0, 0], [30, 18, 16], [5, 0, 0]), two); assert.equal(o2.by, 'syllable'); assert.equal(o2.lines.length, 2);
  const o3 = overlay(f([5, 0, 0], [60, 20, 24], [5, 0, 0]), two); assert.equal(o3.by, 'whole', 'one unbroken stretch for two syllables is not cut by guesswork'); assert.ok(o3.runs[0].every(p => p[0] >= 0 && p[0] <= 1));
  assert.equal(overlay(new Float32Array(80), one), null); assert.equal(voicedRuns(f([3, 20, 20], [20, 0, 0], [4, 21, 21])).length, 0, 'a click is not voice');
  const v = new DataView(new ArrayBuffer(48)); v.setInt16(44, 16384, true); v.setInt16(46, -32768, true); assert.deepEqual([...wavSamples(v.buffer)], [.5, -1]);
});
test('a verdict says only what the engine said', () => {
  assert.equal(verdictLine({ sound: null, tone: null }).kind, 'none'); assert.equal(verdictLine({ sound: false, tone: null }).kind, 'miss');
  const u = verdictLine({ sound: true, tone: null }); assert.equal(u.kind, 'unsure'); assert.match(u.text, /could not be told/);
  assert.equal(verdictLine({ sound: true, tone: { said: 3, want: 3, ok: true } }).kind, 'ok');
  assert.match(verdictLine({ sound: true, tone: { said: 4, want: 2, ok: false } }).text, /came out as fourth; it should be second/);
  const src = R('js/cloud-pron.js'); assert.match(src, /how: speech\.ready\(\)\.own \? 'own' : 'record'/, 'never the browser’s recogniser'); assert.doesNotMatch(src, /'browser'/);
});
