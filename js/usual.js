// The learner's own line is right, but the course teaches another one: which of the two is heard more, and why, in one short line.
// Worked out from what moved. No page here: tests/orders.test.js goes through every line of js/orders.js.
const bare = s => s.replace(/[^\p{L}\p{N}]/gu, '');
const TIME = /^(我们|他们)?((昨天|今天|明天|后天)(下午|早上|晚上|上午)?|下午|早上|晚上|一晚上|周末|(这|上|下)个周末|平时|刚才|以前|小时候|过年的时候|下班以后|比赛结束以后|每天(晚上)?|明年|去年|今年|现在)$/;
const CALL = /^(老师|妈妈|爸爸|外公|外婆|姥姥|姥爷|宝贝|大妈|林月|李小姐|王小姐|小姐|您好|你好)$/;
const LOOKS = /^(看上去|看起来|听上去|听起来|吃起来)$/;
const PLACE = /^(在.+)$/;
const T = {
  time: x => `Both are heard. With ${x} at the start, the time sets the scene; after the person, it is simply part of the story.`,
  call: x => `Both are heard. ${x} first gets the person’s attention; at the end it only softens the line.`,
  looks: x => `${x} mostly stands after the person or thing it describes. At the start it sounds like “It seems that…”`,
  pair: () => 'Both are equally common here. With 和 or 又…又 either one can go first.',
  you: () => 'With 由, the thing usually comes first and the one who does it second. Starting with 由 puts the weight on who does it.',
  youfirst: () => 'Starting with 由 puts the weight on who does it. The other order puts it on what is to be done.',
  topic: x => `The everyday order is who, then what they do, then the thing. ${x} at the front singles it out: “As for this…”`,
  scene: x => `Both are heard. ${x} at the start sets the scene; after the person, it belongs to the action.`,
  place: x => `Both are heard. ${x} usually comes right before what is done there.`,
  reason: () => 'Both are heard. The news or the reason usually comes first, then what you say about it.',
  react: () => 'Both are heard. The reaction usually comes first, then what is behind it.',
  hello: () => 'Both are understood. A greeting normally comes first, then your name.',
  toward: x => `The usual order is the person first, then 对 and who it is meant for.`,
  full: () => '你叫什么 is fine among friends. The full question suits a first meeting.',
  qing: () => 'Yours is even more polite: 请问 is “may I ask.” Among friends people leave it out.',
  nin2: () => 'Yours is even more polite: 您 is the respectful form of 你.',
  nihao: () => 'To a teacher, 老师好 or 您好 sounds more polite than 你好.',
  less: () => 'Both are right. The shorter one is what people say most.',
  how: () => 'Both are heard. How something is done usually comes right before the action.',
  le: () => 'Both are right. 了 after the action says it is done; at the end it says the situation is new.',
  ask: () => 'Both are heard. 怎么 at the very start shows more surprise.',
  any: () => 'Both are right and say the same thing. This is the one the chapter teaches.',
  nin: () => '您 is the polite form of 你. It is the usual choice for teachers and older people.',
  jiao: () => 'Both are heard. 我叫 gives your name; 我是 says who you are.',
  myname: () => 'Both are right. 我叫 is shorter, and what people usually say.',
  short: () => 'Both are fine. The longer one is a little warmer.',
  word: (a, b) => `${a} and ${b} mean the same thing here. ${b} is the word this chapter teaches.`,
};
// Lines where what moved does not say enough on its own.
const OWN = {
  我是老师我叫林月: 'Both are right. People usually give their name first, then what they do.',
  很高兴认识你: 'Both are just as common when people meet.', 很高兴认识您: 'Both are just as common when people meet.',
  买到去姥姥家的火车票了吗: 'The thing you are asking about usually goes first, so the question ends on 买到了吗.', 买到了去姥姥家的火车票吗: 'The thing you are asking about usually goes first, so the question ends on 买到了吗.',
  妈妈的父亲是外公小时候他教我打乒乓球: 'The word being explained usually goes first, then what it means.', 国际妇女节是三月八日妈妈收到了很多花: 'Both are right. The date goes first here because the sentence is about that day.',
  外公小时候在农村住: '住在 and then the place is the usual way to say where someone lives.', 小时候外公在农村住: '住在 and then the place is the usual way to say where someone lives.',
  南方很多人把妈妈的母亲叫作外婆: '很多南方人 is “many southerners”; 南方很多人 is “many people in the south.” Both work here.',
  他一个人在国外常常想家身边没有亲人: 'Both are right. The facts usually come first, then the feeling that follows from them.',
  让我先拥抱您一下: '先 can stand before 让 or right before the action. Both are heard.', 让我先拥抱您一下您怎么站在门口: '先 can stand before 让 or right before the action. Both are heard.',
  他们为了迎接客人把房间打扫得干干净净: 'Both are right. A purpose with 为了 usually opens the sentence.',
  他们的婚礼在一家酒店举行客人来了两百多位: 'Both are right. People who are new to the story usually come after the verb: 来了两百多位客人.',
  穿着黑色的衣服新郎紧张地站在门口: 'Both are right. The person is usually named first, then what he wears and does.', 穿着白色的长裙新娘拉着新郎的手走进来: 'Both are right. The person is usually named first, then what she wears and does.',
  新郎紧张地站在门口穿着黑色的衣服: 'Both are right. How someone looks usually comes before what he does.', 新娘拉着新郎的手穿着白色的长裙走进来: 'Both are right. How someone looks usually comes before what she does.',
  新郎是我大学的同学: '大学同学 is a fixed pair, like “college friend,” so 我的 usually stands in front of it.',
  同学们都称他小老师因为他什么都懂: 'Both are right. In Chinese the reason with 因为 usually comes first.',
  必须本人去办理护照不能请别人帮忙: 'Both are right. The matter at hand, 办理护照, usually goes first, then the rule about it.', 办理护照不能请别人帮忙必须本人去: 'Both are right. The rule usually comes first, then what it leaves out.',
  我们路上堵车好不容易才到姥姥家: 'Both are right. The cause usually comes first, then the people it held up.',
  好不容易宝贝睡着了你小声一点儿: '好不容易 usually comes right before what finally happened.',
  姥姥听到这个好消息高兴得不得了: 'Both are right. What happened usually comes first, then the person and the feeling.',
  外公一晚上高兴得没睡: 'After 得 comes the result, and 一晚上没睡 belongs together as that result.',
  外公身体看上去很好: 'Both are heard. The person usually comes first, then 看上去, then what you notice.', 你看上去今天很累: 'Both are heard. The day usually goes near the front, before 看上去.',
  姥爷我好不容易才见到: 'The everyday order is who, then what they do, then the person they meet. 姥爷 at the front singles him out.',
  新郎看起来很紧张新娘真漂亮: 'These are two separate remarks, so either one can go first.',
  老师好: 'Both are right. 您好 and 你好 are full greetings; 老师好 is the short one pupils use every day.',
  您叫什么名字请问: '请问 usually opens the question, like “May I ask…”', 外公辛苦您了让您等了这么久: 'Both are heard. The reason usually comes first, then the thanks.',
  恭喜你听说你找到了理想的工作: 'Both are heard. The news usually comes first, then the congratulations.',
  谢谢: '谢谢 on its own is fine too. 谢谢你 is a little warmer.',
};
const HUG = /拥抱一下您/;
const SAME = [['看起来', '看上去'], ['听起来', '听上去'], ['外婆', '姥姥'], ['外公', '姥爷'], ['父亲', '爸爸'], ['母亲', '妈妈'], ['电话', '手机'], ['叫做', '叫作']];
export function whyUsual(gotRaw, wantRaw) {
  const got = bare(gotRaw), want = bare(wantRaw); if (got === want) return '';
  if (OWN[got]) return OWN[got]; if (HUG.test(got)) return 'A short word like 您 or 你 usually comes before 一下: 拥抱您一下.';
  const sorted = s => [...s].sort().join('');
  if (sorted(got) !== sorted(want)) {
    for (const p of SAME) for (const [a, b] of [p, [...p].reverse()]) if (got.includes(a) && want.includes(b) && !got.includes(b)) return T.word(a, b);
    if (/请问/.test(got) && !/请问/.test(want)) return T.qing();
    if (/您/.test(got) && !/您/.test(want)) return T.nin2(); if (/您/.test(want) && !/您/.test(got)) return T.nin();
    if (/叫什么$/.test(got)) return T.full(); if (/名字叫/.test(got)) return T.myname();
    if (/老师/.test(got) && /你好/.test(got)) return T.nihao();
    if (/我[叫是]/.test(got) && /我[叫是]/.test(want)) return T.jiao();
    return got.length > want.length ? T.less() : got.length < want.length ? T.short() : T.any();
  }
  // whole clauses that changed places
  const cl = wantRaw.split(/[，。！？、；：…\s]+/u).map(bare).filter(Boolean);
  if (cl.length > 1) {
    const cut = (s, left) => { if (!left.length) return s ? null : []; for (const c of left) if (s.startsWith(c)) { const r = cut(s.slice(c.length), left.filter(x => x !== c)); if (r) return [c, ...r]; } return null; };
    const o = cut(got, cl); if (o) { const hi = /^[您你]好$/, c = cl.find((x, i) => CALL.test(x) && !hi.test(x) && o[i] !== x); return c ? T.call(c) : cl.some(x => hi.test(x)) ? T.hello() : /^(谢谢|恭喜|你问对人了|宝贝别怕|等等|听$|快进来|快让|您慢|先让我|请问|辛苦|让您)/.test(cl.find(x => !CALL.test(x))) ? T.react() : T.reason(); }
  }
  // what is left when the equal start and end are taken away: two pieces that changed places
  let a = 0; while (got[a] === want[a]) a++; let z = 0; while (z < want.length - a && got.at(-1 - z) === want.at(-1 - z)) z++;
  const w = want.slice(a, want.length - z), g = got.slice(a, got.length - z); let x = '', y = '';
  for (let i = 1; i < w.length; i++) if (w.slice(i) + w.slice(0, i) === g) { x = w.slice(0, i); y = w.slice(i); break; }
  const both = f => f(x) ? x : f(y) ? y : '';
  if (/^对/.test(x) || /^对/.test(y)) return T.toward();
  if (/^了|了$/.test(w) && /了/.test(g) && (x === '了' || y === '了')) return T.le();
  const look = both(v => LOOKS.test(v)); if (look) return T.looks(look);
  const head = [...want.matchAll(/看上去|看起来|听上去|听起来|吃起来/g)][0]?.[0]; if (head && got.startsWith(head) !== want.startsWith(head)) return T.looks(head);
  if (/由/.test(w) && /由/.test(g)) return want.startsWith('由') ? T.youfirst() : T.you();
  const time = both(v => TIME.test(v) || /的时候$/.test(v)); if (time) return T.time(time.replace(/^(我们|他们)/, ''));
  const call = both(v => CALL.test(v) && !/^[您你]好$/.test(v)); if (call) return T.call(call);
  if (/[和跟]|又.+又/.test(want.slice(Math.max(0, a - 4), want.length - z + 3)) && Math.abs(w.length - g.length) < 1 && w.length <= 9 && /[和跟]|又/.test(w + want.slice(Math.max(0, a - 1), a))) return T.pair();
  if (both(v => /^怎么$/.test(v))) return T.ask();
  const at = both(v => PLACE.test(v)); if (at) return want.startsWith(at) ? T.scene(at) : T.place(at);
  if (both(v => /^(热情地|好不容易|高兴得|先|能|一下)$/.test(v))) return T.how();
  if (a === 0 && x && y && y.length <= 8 && /[我你他她]/.test(x)) return T.topic(y);
  return T.any();
}
