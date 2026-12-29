// Natural Speech: a switch for the HSK courses. The course teaches the line the exam wants; this adds the line people say in that moment.
// Two places: a small card under a right or wrong answer (the exam's line always comes first), and Side Trails, short optional lessons that
// leave the road after the lesson whose words they use. Nothing here is ever called wrong: it says who says it, and when.
// The exam's form is always one the course has already taught. Every line has a recording (pack "nat").
import { state } from './store.js';
const S = (t, p, e) => { const a = t.split(' '), b = p.split(' '); let i = 0; return { t: a, p: a.map(x => /\p{Script=Han}/u.test(x) ? b[i++].replace(/_/g, ' ') : ''), e }; };

// x: the exam's line. n: what people say. key: the words of n to look at. why: one line. on: who and when. not: two wrong meanings
export const PAIRS = {
  hi: { x: S('你好 ！', 'nǐ_hǎo', 'Hello!'), n: S('嗨 ！', 'hāi', 'Hi!'), key: ['嗨'], on: 'A friend waves at you', why: '你好 suits someone you have just met. Friends say 嗨, or simply your name.', not: ['Goodbye!', 'Thank you!'] },
  sure: { x: S('不客气 ！', 'bú_kèqi', 'You’re welcome!'), n: S('没事 ！', 'méishì', 'No problem!'), key: ['没事'], on: 'You held the door for someone', why: 'For a small favor, 没事 is quicker and lighter.', not: ['Hi!', 'See you!'] },
  bye: { x: S('再见 ！', 'zàijiàn', 'Goodbye!'), n: S('拜拜 ！', 'báibái', 'Bye!'), key: ['拜拜'], on: 'You hang up the phone', why: '拜拜 comes from the English “bye-bye.” It is what most people say day to day; 再见 sounds more serious.', not: ['Hello!', 'No problem!'] },
  tmr: { x: S('再见 ！', 'zàijiàn', 'Goodbye!'), n: S('明天 见 ！', 'míngtiān jiàn', 'See you tomorrow!'), key: ['明天'], on: 'You leave class, and there is class tomorrow', why: 'When you know when you will meet again, put the time before 见.', not: ['Good morning!', 'You’re welcome!'] },
  name: { x: S('你 叫 什么 名字 ？', 'nǐ jiào shénme míngzi', 'What is your name?'), n: S('你 叫 什么 ？', 'nǐ jiào shénme', 'What’s your name?'), key: ['叫', '什么'], on: 'You meet someone your age', why: 'Between people of the same age, 名字 is often left out.', not: ['Who is he?', 'What is this?'] },
  call: { x: S('请问 ， 您 叫 什么 名字 ？', 'qǐngwèn nín jiào shénme míngzi', 'Excuse me, what is your name?'), n: S('怎么 称呼 ？', 'zěnme chēnghu', 'What should I call you?'), key: ['怎么', '称呼'], on: 'You meet a grown-up at work', why: 'It asks how to address someone, so they can answer with a surname or a title. Polite, and never too direct.', not: ['How are you?', 'Where are you from?'] },
  glad: { x: S('认识 你 很 高兴 ！', 'rènshi nǐ hěn gāoxìng', 'Nice to meet you!'), n: S('你好 你好 ！', 'nǐ_hǎo nǐ_hǎo', 'Hello, hello!'), key: ['你好'], on: 'Someone introduces you and holds out a hand', why: 'Said twice, 你好 turns warm. Many people greet a new face this way, with a smile or a handshake.', not: ['Goodbye, goodbye!', 'My name is…'] },
  yue: { x: S('我 叫 林月 。', 'wǒ jiào Lín_Yuè', 'My name is Lin Yue.'), n: S('叫 我 小月 吧 。', 'jiào wǒ Xiǎo_Yuè ba', 'Just call me Xiao Yue.'), key: ['叫', '我', '吧'], on: 'You want things to be less formal', why: '叫我… 吧 offers the name your friends use. 吧 makes it an easy invitation.', not: ['My name is not Xiao Yue.', 'Is your name Xiao Yue?'] },
  where: { x: S('你 是 哪 国 人 ？', 'nǐ shì nǎ guó rén', 'What country are you from?'), n: S('你 是 哪里 人 ？', 'nǐ shì nǎlǐ rén', 'Where are you from?'), key: ['哪里'], on: 'You both turn out to live in China', why: '哪里人 asks for the place you call home: a city, a province. People in China ask each other this one.', not: ['Where are you going?', 'Who is that person?'] },
  whence: { x: S('您 是 哪 国 人 ？', 'nín shì nǎ guó rén', 'What country are you from?'), n: S('您 从 哪儿 来 ？', 'nín cóng nǎr lái', 'Where do you come from?'), key: ['从', '哪儿', '来'], on: 'An older traveler sits down beside you', why: 'It asks about the journey, not the passport, so the answer can be a country, a city, or just “the station”.', not: ['Where are you going?', 'When did you come?'] },
  nope: { x: S('我 不 是 中国 人 。', 'wǒ bú shì zhōngguó rén', 'I’m not Chinese.'), n: S('不 是 不 是 ！', 'bú shì bú shì', 'No, no!'), key: ['不', '是'], on: 'The clerk hands you somebody else’s key', why: 'Said twice and quickly, 不是 is a light, friendly no. Said once and slowly, it can sound cross.', not: ['Yes, that’s mine!', 'Where is it?'] },
  same: { x: S('我 也 是 ！', 'wǒ yě shì', 'Me too!'), n: S('我 也 一样 ！', 'wǒ yě yíyàng', 'Same here!'), key: ['一样'], on: 'Someone says they never sleep on trains', why: '我也是 answers a line with 是. 我也一样 fits after almost anything, whatever the verb was.', not: ['One for me too!', 'I like it too!'] },
  visit: { x: S('周末 我 去 看望 姥姥 。', 'zhōumò wǒ qù kànwàng lǎolao', 'I’m going to visit Grandma this weekend.'), n: S('周末 我 去 看看 姥姥 。', 'zhōumò wǒ qù kànkan lǎolao', 'I’m going to see Grandma this weekend.'), key: ['看看'], add: ['昨天'], on: 'A friend asks about your weekend', why: '看望 is caring but a little formal: news, letters, a hospital visit. In the family it is just 看看.', not: ['Grandma is coming over this weekend.', 'I saw a photo of Grandma.'] },
  kind: { x: S('她 对 人 很 亲切 。', 'tā duì rén hěn qīnqiè', 'She is warm with people.'), n: S('她 人 特别 好 。', 'tā rén tèbié hǎo', 'She’s a really nice person.'), key: ['人', '特别', '好'], add: ['谁'], on: 'You tell a friend about your new teacher', why: '亲切 describes a warm manner, often in writing. Among friends you hear 人特别好 or 人很好.', not: ['She knows a lot of people.', 'She is a special guest.'] },
  fetch: { x: S('我 去 机场 迎接 他 。', 'wǒ qù jīchǎng yíngjiē tā', 'I’m going to the airport to welcome him.'), n: S('我 去 机场 接 他 。', 'wǒ qù jīchǎng jiē tā', 'I’m picking him up from the airport.'), key: ['接'], add: ['昨天'], on: 'Your friend lands at six', why: '迎接 is for guests of honor, a new year, a team coming home. For picking someone up, 接 is enough.', not: ['He is picking me up from the airport.', 'I’m taking him to the airport.'] },
  hug: { x: S('请 给 我 一 个 拥抱 。', 'qǐng gěi wǒ yí gè yōngbào', 'Please give me a hug.'), n: S('来 ， 抱 一 个 ！', 'lái bào yí gè', 'Come here, give me a hug!'), key: ['抱', '一', '个'], on: 'You see an old friend after two years', why: '拥抱 is the word for books and speeches. When you open your arms you say 抱一个 or 抱抱.', not: ['Come here, hold this!', 'Come on, let’s go!'] },
  wed: { x: S('恭喜 你们 结婚 ！', 'gōngxǐ nǐmen jiéhūn', 'Congratulations on getting married!'), n: S('新婚 快乐 ！', 'xīnhūn kuàilè', 'Happy wedding!'), key: ['新婚', '快乐'], on: 'You reach the couple’s table', why: 'Both are warm. 新婚快乐 is the set wish that fits a toast, a card and a red envelope.', not: ['Happy New Year!', 'Happy birthday!'] },
  all: { x: S('亲朋好友 都 来 了 。', 'qīnpéng-hǎoyǒu dōu lái le', 'Friends and family all came.'), n: S('亲戚 朋友 都 来 了 。', 'qīnqi péngyou dōu lái le', 'Relatives and friends all came.'), key: ['亲戚', '朋友'], add: ['谁'], on: 'You describe the wedding on the phone', why: '亲朋好友 belongs on invitations and in speeches. In a chat people say 亲戚朋友.', not: ['No relatives came.', 'My friends all went home.'] },
  come: { x: S('大家 热烈 欢迎 你 ！', 'dàjiā rèliè huānyíng nǐ', 'Everyone gives you a warm welcome!'), n: S('欢迎 欢迎 ！', 'huānyíng huānyíng', 'Welcome, come in!'), key: ['欢迎'], on: 'You open your front door to guests', why: '热烈欢迎 is on banners and in speeches. At the door, people say 欢迎 twice.', not: ['Thank you, thank you!', 'Coming, coming!'] },
  bride: { x: S('新娘 非常 美丽 。', 'xīnniáng fēicháng měilì', 'The bride is very beautiful.'), n: S('新娘 好 漂亮 啊 ！', 'xīnniáng hǎo piàoliang a', 'The bride is so pretty!'), key: ['好', '漂亮', '啊'], add: ['谁'], on: 'The doors open and you whisper to a friend', why: '美丽 is mostly written. Out loud people say 漂亮 or 好看, and 好…啊 lets the feeling through.', not: ['The bride is fine.', 'Is the bride here?'] }
};
// at: the stop it leaves from. two: the lines, in order. ask: which one fits a moment. sort: the two sides
const HEY = S('你好 ！', 'nǐ_hǎo', 'Hello!'), THX = S('谢谢 你 ！', 'xièxie nǐ', 'Thank you!'), BYE = S('再见 ！', 'zàijiàn', 'Goodbye!');
const T = (n, at, name, two, ask, sort, met) => ({ n, at, type: 'trail', t: 'Side Trail', ic: 'dialogue', job: name, two, ask, sort, met });
export const TRAILS = {
  b1: [T('n1', 'z2', 'Hello among friends', ['hi', 'sure'], 'sure', ['First meeting', 'With friends'], [HEY, THX]), T('n2', 'z7', 'Goodbye, day to day', ['bye', 'tmr'], 'tmr', ['More serious', 'Day to day'], [HEY, THX])],
  b2: [T('n1', 'z5', 'Ask a name like a local', ['name', 'call'], 'call', ['Textbook', 'In real life'], [THX, BYE]), T('n2', 'z9', 'Turn a stranger into a friend', ['glad', 'yue'], 'glad', ['Textbook', 'In real life'], [BYE, THX])],
  b3: [T('n1', 'z3', 'Where home is', ['where', 'whence'], 'whence', ['Textbook', 'In real life'], [HEY, BYE]), T('n2', 'z7', 'A softer yes and no', ['nope', 'same'], 'nope', ['Full sentence', 'Among friends'], [THX, BYE])],
  t1u1: [T('n1', 'l1', 'Family talk at home', ['visit', 'kind'], 'kind', ['More formal', 'With friends']), T('n2', 'l2', 'At the arrivals gate', ['fetch', 'hug'], 'hug', ['More formal', 'With friends']),
    T('n3', 'l3', 'At the wedding table', ['all', 'wed'], 'wed', ['Speech or card', 'In a chat']), T('n4', 'l4', 'Guests at the door', ['bride', 'come'], 'come', ['More formal', 'With friends'])]
};
// the wedding wish is right on a card and out loud: it is not sorted
const BOTH = new Set(['wed', 'call', 'tmr']), CLOSE = new Set(['bye', 'tmr', 'name']);
export const natural = () => state.opt.nat === true;
export const trailsOf = u => natural() ? TRAILS[u.id] || [] : [];
export const trailAt = id => { const [u, n] = id.split('.'); return TRAILS[u]?.find(t => t.n === n); };

const han = s => s.replace(/[^\p{Script=Han}]/gu, ''), text = s => s.t.join('');
export function trailSteps(tr, shuffle, quiet) {
  const [a, b] = tr.two, P = PAIRS, words = P[b].n.t.filter(t => han(t)).length > 2 ? b : P[a].n.t.filter(t => han(t)).length > 2 ? a : '';
  // the wrong lines of a moment: ones already met, and none that would do there too (拜拜 beside 明天见)
  const pick = k => { const mate = tr.two.find(x => x !== k), more = tr.met || Object.values(TRAILS.t1u1).flatMap(t => t.two).filter(x => !tr.two.includes(x)).map(x => P[x].n); return shuffle([P[k].n, ...[...(CLOSE.has(k) ? [] : [P[mate].n]), ...shuffle(more)].slice(0, 2)]); };
  const build = k => { const t = P[k].n.t.filter(x => han(x)); return { type: 'order', s: P[k].n, tiles: shuffle([...t, ...(P[k].add || [])]) }; };
  const side = tr.two.filter(k => !BOTH.has(k)).flatMap(k => [[text(P[k].x), 0], [text(P[k].n), 1]]);
  const fits = k => ({ type: 'moment', n: k, opts: pick(k) }), piles = side.length > 2 ? { type: 'sides', of: tr.sort, rows: shuffle(side) } : null, aloud = { type: 'speak', s: P[a].n, pass: 1 };
  if (quiet) return [{ type: 'ways', n: a }, fits(a), { type: 'ways', n: b }, words ? build(words) : piles, fits(b), words ? piles : null, aloud].filter(Boolean);
  return [
    { type: 'ways', n: a }, { type: 'overhear', n: a, opts: shuffle([P[a].n.e, ...P[a].not]) },
    { type: 'ways', n: b }, words ? build(words) : { type: 'overhear', n: b, opts: shuffle([P[b].n.e, ...P[b].not]) },
    fits(tr.ask), piles, aloud, piles ? null : fits(tr.two.find(k => k !== tr.ask))
  ].filter(Boolean);
}
// under an answer: the everyday line for a word or a sentence of the course. Whole lines first, then words.
const NOTE = { 你好: 'hi', 您好: 0, 不客气: 'sure', 再见: 'bye', 你叫什么名字: 'name', 请问您叫什么名字: 'call', 认识你很高兴: 'glad', 看望: 'visit', 亲切: 'kind', 迎接: 'fetch', 拥抱: 'hug', 亲朋好友: 'all', 恭喜: 'wed', 热烈: 'come' };
export const noteFor = said => natural() && PAIRS[NOTE[han(said || '')]] || null;
