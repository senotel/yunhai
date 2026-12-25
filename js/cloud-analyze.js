// The Sentence Analyzer's engine. Nothing here touches the page or the network: give it text and the word list
// (js/cloud-lex.js) and it answers with words, readings, levels and the grammar patterns it can prove are there.
//   segment(text, lex)  -> tokens   [{ w, p, lv, pos, g, kind }]   kind: 'word' | 'num' | 'punct' | 'other' | 'unknown'
//   analyze(text, lex)  -> { sentences: [{ text, tokens, patterns, clauses }], hardest, levels, words }
//   a pattern           -> { id, name, frame, note, at: [token index…], role: { index: what that word does here } }
// A pattern is only reported when its words are found in the right order inside one sentence. Where a rule would have to guess,
// it stays silent: better to show less than to teach something false.
const HAN = /[\u3400-\u9fff〇]/, NUM = /^[零〇一二两三四五六七八九十百千万亿半几]+$/, DIG = '零〇一二两三四五六七八九十百千万亿';
const END = /^[。！？!?…]+$/, STOP = /^[，,；;：:、]+$/, PUNCT = /^[\s，。！？；：、“”‘’（）《》【】…—·\-,.!?;:'"()「」『』]+$/;
const MEAS = '个句条张本只件位次块杯瓶双种些份封间家辆台口头片节座篇首段场顿碗盘包棵朵颗名门届批项笔套层堆群对副支根粒滴道面扇架艘匹天年岁';
export const isPunct = w => PUNCT.test(w);
const POS = { 名: 'noun', 动: 'verb', 形: 'adjective', 副: 'adverb', 量: 'measure word', 连: 'conjunction', 介: 'preposition', 代: 'pronoun', 数: 'number', 叹: 'interjection', 助: 'particle', 后缀: 'suffix', 前缀: 'prefix', 拟声: 'sound word' };
export const posName = p => (p || '').split('、').map(x => POS[x] || '').filter(Boolean);
const has = (t, ...ks) => !!t && ks.some(k => (t.pos || '').includes(k));

/* ---------- words ---------- */
// The cheapest way to cut a run of characters into words the list knows (the rarer a word, the dearer it is).
function cut(run, lex) {
  const n = run.length, best = new Array(n + 1).fill(Infinity), from = new Array(n + 1).fill(0), max = Math.min(lex.maxLen || 8, 8);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    if (best[i] === Infinity) continue;
    for (let l = 1; l <= max && i + l <= n; l++) {
      const w = run.slice(i, i + l), x = lex.get(w);
      if (!x && l > 1) continue;
      // a rare word that begins with a grammar word is more often that grammar word and a noun: 把门 is 把 + 门
      const c = best[i] + (x ? x.c + 4 + (l > 1 && x.lv === 8 && ('把被让给对从向往跟和在比连'.includes(w[0]) || (l === 2 && '一两几每这那哪'.includes(w[0]) && ((lex.get(w[1])?.pos || '').includes('量') || MEAS.includes(w[1]))) || (l === 3 && '不没'.includes(w[2]))) ? 95 : 0) : 260);
      if (c < best[i + l]) { best[i + l] = c; from[i + l] = i; }
    }
  }
  const out = []; for (let j = n; j > 0; j = from[j]) out.unshift(run.slice(from[j], j));
  return out;
}
const tok = (w, lex) => {
  const x = lex.get(w);
  if (x) return { w, p: x.p, lv: x.lv, pos: x.pos, g: x.g, kind: 'word' };
  return { w, p: [...w].map(c => lex.get(c)?.p || '').join(''), lv: 0, pos: '', g: '', kind: 'unknown' };
};
// A character with more than one reading, read by what stands beside it. Only the sure cases; otherwise the usual reading stays.
function reading(ts, i) {
  const t = ts[i], a = ts[i - 1], b = ts[i + 1], aw = a?.w || '', bw = b?.w || '';
  switch (t.w) {
    case '得': return !has(a, '动', '形') && /^(了|到|过|出|奖|分)$/.test(bw) ? 'dé' : has(a, '动', '形') && !isPunct(bw || '。') ? 'de' : (!a || isPunct(aw) || has(a, '代', '名', '副')) && has(b, '动') ? 'děi' : aw === '不' ? 'dé' : 'de';
    case '地': return a && !isPunct(aw) && (has(a, '形', '副') || /(.)\1/.test(aw)) && has(b, '动') ? 'de' : 'dì';
    case '着': return has(a, '动') || has(a, '形') ? 'zhe' : 'zháo';
    case '了': return (aw === '得' && a.p === 'de') || (aw === '不' && has(ts[i - 2], '动', '形') && isPunct(bw || '。')) ? 'liǎo' : 'le';
    case '还': return /^(给|钱|书|清|款)$/.test(bw) ? 'huán' : 'hái';
    case '长': return /^(大|得|成|高|出|满)$/.test(bw) ? 'zhǎng' : 'cháng';
    case '只': return NUM.test(aw) || /^[这那哪每]$/.test(aw) ? 'zhī' : 'zhǐ';
    case '种': return NUM.test(aw) || /^[这那哪每各]$/.test(aw) ? 'zhǒng' : 'zhòng';
    case '行': return NUM.test(aw) || /^[这那哪每]$/.test(aw) ? 'háng' : 'xíng';
    case '为': return /^(成|作|认|称|变)$/.test(aw) ? 'wéi' : 'wèi';
    case '都': return 'dōu';
    default: return t.p;
  }
}
// 一 and 不 are written the way they are said beside the next word: yí and bú before a fourth tone, yì before the others.
// 一 keeps yī in numbers, dates and at the end; between two of the same (看一看, 去不去) both are light. tools/spoken.py does the same to the course.
const TONE = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };
const toneAt = p => { const m = /^[a-zü\u0308]*?([\u0300\u0301\u0304\u030c])?(?=[^aeiouü\u0308\u0300\u0301\u0304\u030c]|$)/i.exec(String(p).normalize('NFD').toLowerCase().replace(/^[bpmfdtnlgkhjqxzcsryw]*/, '')); return m?.[1] ? TONE[m[1]] : 5; };
function said(ts) {
  for (let i = ts.length - 1; i >= 0; i--) {
    const w = ts[i].w; if (w !== '一' && w !== '不') continue;
    const a = ts[i - 1]?.w || '', b = ts[i + 1], next = b && HAN.test(b.w) && b.p ? toneAt(b.p) : 0, twin = a.length === 1 && b && b.w[0] === a && HAN.test(a);
    if (w === '不') ts[i].p = twin ? 'bu' : next === 4 && b.w !== '不' ? 'bú' : 'bù';
    else ts[i].p = !next || /[第零〇一二三四五六七八九十]$/.test(a) || b.kind === 'num' || /^([月号楼零〇一二三四五六七八九十]|等奖|流)/.test(b.w) ? 'yī' : twin ? 'yi' : next === 4 || next === 5 ? 'yí' : 'yì';
  }
}
export function segment(text, lex) {
  const out = [];
  for (const part of String(text || '').match(/[\u3400-\u9fff〇]+|[A-Za-z0-9][A-Za-z0-9.%-]*|\s+|[^\s]/g) || []) {
    if (/^\s+$/.test(part)) continue;
    if (!HAN.test(part)) { out.push({ w: part, p: '', lv: 0, pos: '', g: '', kind: PUNCT.test(part) ? 'punct' : 'other' }); continue; }
    // numbers written in characters are one word (七十八), unless the list knows the run as a word of its own (万一)
    for (const piece of part.split(new RegExp(`([${DIG}]{2,})`)).filter(Boolean)) {
      if (new RegExp(`^[${DIG}]{2,}$`).test(piece) && !(lex.get(piece)?.lv < 8)) { out.push({ ...tok(piece, lex), p: [...piece].map(c => lex.get(c)?.p || '').join(''), lv: 1, pos: '数', g: 'a number', kind: 'num' }); continue; }
      for (const w of cut(piece, lex)) out.push(tok(w, lex));
    }
  }
  // 一个人 is 一 + 个 + 人: after a number, 个人 is a measure word and a noun
  for (let i = out.length - 1; i > 0; i--) if (out[i].w === '个人' && (NUM.test(out[i - 1].w) || out[i - 1].kind === 'num' || /^[这那哪每]$/.test(out[i - 1].w))) out.splice(i, 1, tok('个', lex), tok('人', lex));
  out.forEach((t, i) => { if (t.kind === 'word' && t.w.length === 1) t.p = reading(out, i); });
  said(out);
  return out;
}

/* ---------- patterns ---------- */
const P = (id, name, frame, note) => ({ id, name, frame, note });
export const PATTERNS = [
  P('ba', '把', 'Subject + 把 + object + verb + result', 'Puts the object before the verb to say what is done to it. The verb never stands bare: a result, a place or 了 follows it.'),
  P('bei', '被', 'Receiver + 被 (+ doer) + verb', 'The passive: the thing or person affected comes first. The doer may follow 被 or be left out.'),
  P('shide', '是…的', '是 + when, where, how or who + verb + 的', 'Stresses a detail of something that has already happened: when, where, how or by whom.'),
  P('suiran', '虽然…但是', '虽然 A，但是 B', 'Although A, B. Chinese keeps both halves marked: 虽然 opens, and 但是, 可是 or 却 turns.'),
  P('yinwei', '因为…所以', '因为 A，所以 B', 'Because A, so B. Both words are often said, where English uses only one.'),
  P('ruguo', '如果…就', '如果 A，(那么) 就 B', 'If A, then B. 的话 may close the if-half; 就 or 那么 opens the result.'),
  P('budan', '不但…而且', '不但 A，而且 B', 'Not only A but also B. The second half adds something stronger.'),
  P('yijiu', '一…就', '一 + verb A，就 + verb B', 'As soon as A happens, B follows.'),
  P('yueyue', '越…越', '越 A 越 B', 'The more A, the more B.'),
  P('yuelaiyue', '越来越', '越来越 + adjective', 'More and more: a change that keeps growing.'),
  P('lian', '连…都', '连 + the extreme case + 都 / 也', 'Even: 连 names the least likely case, and 都 or 也 confirms that it too is true.'),
  P('bi', '比', 'A 比 B + adjective', 'Comparison: A is more … than B. No 很 before the adjective; 更, 还 or a measured amount may be added.'),
  P('meiyou', '没有…那么', 'A 没有 B (那么 / 这么) + adjective', 'A is not as … as B.'),
  P('yiyang', '跟…一样', 'A 跟 / 和 / 像 B 一样 (+ adjective)', 'A is the same as B, or as … as B.'),
  P('degree', '得 after a verb', 'verb / adjective + 得 + how', 'What follows 得 says how the action is done or how far the state goes.'),
  P('potential', 'Can or cannot reach the result', 'verb + 得 / 不 + result', 'Between a verb and its result, 得 means the result can be reached and 不 that it cannot: 听不懂, cannot understand by listening.'),
  P('result', 'Result after the verb', 'verb + 完 / 好 / 到 / 见 / 懂 / 错 …', 'A second word right after the verb says how the action ended: finished, reached, understood, wrong.'),
  P('direction', 'Direction after the verb', 'verb + 上 / 下 / 进 / 出 / 回 / 过 / 起 + 来 / 去', 'Says which way the action moves. 来 is toward the speaker, 去 is away. 起来 can also mean starting to.'),
  P('le_done', '了 after the verb', 'verb (+ result) + 了', 'The action is completed. It is not a past tense: it also works for the future, once one thing is done.'),
  P('le_change', '了 for a change', 'adjective / amount / new state + 了', 'Something has changed: a new situation, or one the speaker has just noticed.'),
  P('le_news', '了 closing an action', 'verb (+ object) + 了。', 'Here 了 does two jobs at once: the action is done, and that is the news.'),
  P('le_both', 'Two 了', 'verb + 了 + amount + 了', 'So far, and still going: the action has reached this amount up to now.'),
  P('tai', '太…了', '太 + adjective + 了', 'Too, or so very. With a good word it is praise; with a bad one, a complaint.'),
  P('yaole', '要…了', '快 / 快要 / 就要 / 要 + verb + 了', 'About to happen.'),
  P('biele', '别…了', '别 + verb + 了', 'Stop doing that, or do not do it any more.'),
  P('bule', '不…了', '不 + verb + 了', 'Not any more: a change of plan or of habit.'),
  P('guo', '过', 'verb + 过', 'Has done it at least once: experience, not a single finished event.'),
  P('zhe', '着', 'verb + 着', 'A state that continues, often the background to another action.'),
  P('zai', '在 / 正在', '(正) 在 + verb', 'The action is in progress right now.'),
  P('ma', '吗', 'statement + 吗', 'Turns a statement into a yes or no question.'),
  P('ne', '呢', '… 呢', 'And what about …? Or a soft, wondering tone on a question.'),
  P('ba_p', '吧', '… 吧', 'A suggestion (let us), or a guess that expects agreement.'),
  P('anota', 'Verb 不 verb', 'verb + 不 + verb', 'A yes or no question made by offering both answers: 是不是, 好不好.'),
  P('haishi', '还是', 'A 还是 B？', 'Or, when asking someone to choose. In statements, or is 或者.'),
  P('measure', 'Measure word', 'number / 这 / 那 / 几 + measure word + noun', 'A noun is counted or pointed at through its measure word.'),
  P('de_adv', '地', 'how + 地 + verb', 'Turns a describing word into the way an action is done, like -ly.'),
  P('chule', '除了…以外', '除了 A (以外)，都 / 还 / 也 B', 'With 都: except for A. With 还 or 也: besides A.'),
  P('zhiyao', '只要…就', '只要 A，就 B', 'As long as A, B. A is all that is needed.'),
  P('zhiyou', '只有…才', '只有 A，才 B', 'Only if A, B. A is the one condition that works.'),
  P('jiran', '既然…就', '既然 A，就 B', 'Since A is the case, B follows.'),
  P('jiyou', '既…又', '既 A 又 / 也 B', 'Both A and B, of one thing.'),
  P('youyou', '又…又', '又 A 又 B', 'Both A and B: two qualities together.'),
  P('yibian', '一边…一边', '一边 A，一边 B', 'Doing A and B at the same time.'),
  P('bushi_er', '不是…而是', '不是 A，而是 B', 'Not A, but B.'),
  P('bushi_jiu', '不是…就是', '不是 A，就是 B', 'Either A or B: if it is not one, it is the other.'),
  P('jishi', '即使…也', '即使 / 就算 / 哪怕 A，也 B', 'Even if A, still B.'),
  P('wulun', '无论…都', '无论 / 不管 A，都 / 也 B', 'No matter A, B.'),
  P('jinguan', '尽管…还是', '尽管 A，还是 / 但 B', 'Even though A, B all the same.'),
  P('dui', '对…来说', '对 + someone + 来说', 'As far as someone is concerned; for someone.'),
  P('weile', '为了', '为了 + purpose', 'In order to, or for the sake of. The purpose comes first.'),
  P('rang', '让 / 叫 / 使', 'A 让 B + verb', 'A makes, lets or tells B do something.'),
  P('youdian', '有点儿', '有点儿 + adjective', 'A bit, about something the speaker would rather were otherwise.'),
  P('yidian', '一点儿 after an adjective', 'adjective + 一点儿', 'A little more: a comparison or a request.'),
  P('congdao', '从…到', '从 A 到 B', 'From A to B, in place or in time.'),
  P('li', '离', 'A 离 B + 远 / 近 / distance', 'How far A is from B.'),
  P('xian', '先…再', '先 A，再 / 然后 B', 'First A, then B.'),
  P('cai', '才', '… 才 + verb', 'Only then: later, or with more effort, than expected.'),
  P('dei', '得 (děi)', '得 + verb', 'Must, have to: the everyday word for need.'),
  P('yixia', 'Verb + 一下', 'verb + 一下', 'Do it briefly, or just have a go. It softens a request.'),
  P('redup', 'Verb said twice', 'verb + verb', 'A light, quick go at the action: 看看, have a look.'),
  P('yidianye', '一点儿也不', '一点儿 / 一 + measure word + 也 / 都 + 不 / 没', 'Not at all, not even one: the smallest amount is named, and even that is denied.'),
  P('anyq', 'Question word + 都 / 也', '谁 / 什么 / 哪儿 / 怎么 + 都 / 也', 'With 都 or 也, a question word stops asking and means everyone, anything, anywhere, or no one and nothing after 不 or 没.'),
  P('ningke', '宁可…也', '宁可 A，也 (不) B', 'Would rather A, even so B: a choice made at a cost.'),
  P('yuqi', '与其…不如', '与其 A，不如 B', 'Rather than A, better B.'),
  P('yaome', '要么…要么', '要么 A，要么 B', 'Either A or B: one of the two, nothing else.'),
  P('huozhe', '或者', 'A 或者 B', 'Or, in a statement. In a question that asks for a choice, or is 还是.'),
  P('budebu', '不得不', '不得不 + verb', 'Have no choice but to.'),
  P('chadianr', '差点儿', '差点儿 + verb', 'Nearly: it came close but did not happen.'),
  P('nandao', '难道', '难道 … (吗)？', 'A question that expects no answer. The speaker is sure the opposite is true.'),
  P('bushima', '不是…吗', '不是 … 吗？', 'Is it not so? The speaker thinks it is, and reminds the listener.'),
  P('zhisuoyi', '之所以…是因为', '之所以 A，是因为 B', 'The reason for A is B: the result comes first, to stress the reason.'),
  P('yiwei', '以…为', '以 A 为 B', 'To take A as B. A written pattern.'),
  P('kanlai', '在…看来', '在 + someone + 看来', 'In someone\'s view.'),
  P('suizhe', '随着', '随着 A，B', 'As A changes, B changes along with it.'),
  P('zicong', '自从', '自从 A (以后 / 以来)', 'Ever since A.'),
  P('yifangmian', '一方面…另一方面', '一方面 A，另一方面 B', 'On the one hand A, on the other B.'),
  P('shouxian', '首先…其次', '首先 A，其次 B', 'First A, next B: for listing points in order.'),
  P('buru', '不如', 'A 不如 B', 'A is not as good as B, or it would be better to do B.'),
  P('haoxiang', '好像', '好像 …', 'It seems: the speaker is not certain.'),
  P('duoa', '多…啊', '多 / 多么 + adjective + 啊', 'How … it is: an exclamation.'),
  P('zaiye', '再…也', '再 + adjective，也 …', 'However … it is, still: no amount of it changes the result.'),
  P('fouze', '否则', 'A，否则 / 不然 B', 'Otherwise: what follows happens if A does not.'),
  P('bing', '并不 / 并没有', '并 + 不 / 没 (有)', 'Not … at all, against what one might think. 并 gives the denial more weight.'),
  P('conglai', '从来不 / 从来没', '从来 + 不 / 没 (有)', 'Never: 从来不 for habit, 从来没…过 for experience.'),
  P('haimei', '还没…呢', '还没 (有) … (呢)', 'Not yet: it is still expected to happen.'),
  P('laibuji', '来不及 / 来得及', '来不及 / 来得及 + verb', 'There is no time left to do it, or there still is.'),
  P('genju', '根据 / 按照', '根据 / 按照 + basis', 'According to, or on the basis of.'),
  P('guanyu', '关于 / 对于', '关于 / 对于 + topic', 'About, or with regard to: sets the topic.'),
  P('shihou', '…的时候', 'A 的时候，B', 'When A, B. The time clause comes first.'),
  P('yihou', '以前 / 以后', 'A 以前 / 以后，B', 'Before A or after A, B. The word follows the event it measures from.'),
  P('huide', '会…的', '会 + verb … 的', 'It surely will: a promise or a confident guess.')
];
const BY = Object.fromEntries(PATTERNS.map(p => [p.id, p]));
const RESULT = ['完', '好', '到', '见', '懂', '错', '光', '住', '掉', '成', '会', '清楚', '干净', '明白', '着', '开', '走', '给', '在'];
const DIRS = ['上来', '下来', '进来', '出来', '回来', '过来', '起来', '上去', '下去', '进去', '出去', '回去', '过去', '开来'], DIR1 = ['上', '下', '进', '出', '回', '过', '起', '开'];
const POT = ['完', '好', '到', '见', '懂', '错', '光', '住', '掉', '成', '清楚', '干净', '明白', '开', '走', '了', '起', '下', '动', '上', '出', '着'];
const QEND = ['吗', '呢', '吧', '啊', '呀', '啦', '嘛'];
const pointer = w => NUM.test(w) || /^[这那哪每各某]$/.test(w) || ['这些', '那些'].includes(w);

// every pattern of one sentence; ts are its tokens
export function patterns(ts) {
  const found = [], w = ts.map(t => t.w), n = ts.length, text = w.join('');
  const add = (id, at, role = {}) => { at = [...new Set(at)].sort((a, b) => a - b); if (!found.some(f => f.id === id && f.at.join() === at.join())) found.push({ ...BY[id], at, role }); };
  const next = (list, from) => { for (let i = from; i < n; i++) if (list.includes(w[i])) return i; return -1; };
  const all = x => w.map((v, i) => v === x ? i : -1).filter(i => i >= 0);
  const pair = (id, heads, tails, gap = 1) => { for (let i = 0; i < n; i++) if (heads.includes(w[i])) { const j = next(tails, i + 1 + gap); if (j > 0) { add(id, [i, j]); return true; } } return false; };
  const clauseEnd = i => { let j = i; while (j < n && !isPunct(w[j])) j++; return j; };   // index of the punctuation closing i's clause
  const last = i => { let j = clauseEnd(i) - 1; while (j > i && QEND.includes(w[j])) j--; return j; };  // last word of i's clause before particles
  const verbish = t => has(t, '动') || (!!t && t.kind === 'unknown');
  const prev = i => ts[i - 1], nxt = i => ts[i + 1];
  const mainly = t => !!t && (t.pos || '').startsWith('动');   // a verb first of all, not an adjective that can also be one

  for (const i of all('把')) if (!(prev(i) && pointer(w[i - 1])) && i + 2 < clauseEnd(i)) add('ba', [i], { [i]: 'marks the object that is acted on' });
  for (const i of all('被')) if (i + 1 < clauseEnd(i)) add('bei', [i], { [i]: 'marks the passive: done by' });
  for (const i of all('是')) { const e = clauseEnd(i), j = last(i); if (w[j] === '的' && j > i + 2 && e - i > 3 && ts.slice(i + 1, j).some(verbish)) add('shide', [i, j], { [i]: 'opens the stress', [j]: 'closes the stress' }); }
  pair('suiran', ['虽然', '虽说', '虽'], ['但是', '可是', '不过', '但', '却', '还是', '然而']);
  if (!pair('yinwei', ['因为', '由于'], ['所以', '因此', '因而'])) for (const i of [...all('因为'), ...all('所以')]) if (!w.includes('之所以')) add('yinwei', [i], { [i]: w[i] === '所以' ? 'so' : 'because' });
  if (!pair('ruguo', ['如果', '要是', '假如', '假设', '倘若'], ['就', '那么', '那', '便'])) for (const i of [...all('如果'), ...all('要是'), ...all('假如')]) add('ruguo', [i], { [i]: 'if' });
  pair('budan', ['不但', '不仅', '不只', '不光'], ['而且', '并且', '还', '也', '甚至']);
  for (const i of all('一')) { const j = next(['就'], i + 2); if (has(nxt(i), '动') && !has(nxt(i), '量') && j > 0 && j - i < 12) add('yijiu', [i, j], { [i]: 'as soon as', [j]: 'then at once' }); }
  { const a = all('越'); if (a.length >= 2) add('yueyue', a.slice(0, 2)); }
  for (const i of all('越来越')) add('yuelaiyue', [i]);
  pair('lian', ['连'], ['都', '也']);
  for (const i of all('比')) if (i > 0 && !isPunct(w[i - 1]) && i + 2 < clauseEnd(i) + 1 && ts.slice(i + 1, clauseEnd(i)).some(t => has(t, '形') || has(t, '动'))) add('bi', [i], { [i]: 'than' });
  for (const i of all('没有')) { const j = next(['那么', '这么'], i + 1); if (i > 0 && j > 0 && j < clauseEnd(i)) add('meiyou', [i, j]); }
  for (const i of all('一样')) { let j = i - 1; while (j >= 0 && !isPunct(w[j]) && !['跟', '和', '像', '与', '同'].includes(w[j])) j--; if (j >= 0 && !isPunct(w[j]) && i - j > 1) add('yiyang', [j, i]); }
  for (const i of all('得')) {
    if (ts[i].p === 'děi') { add('dei', [i], { [i]: 'must' }); continue; }
    if (ts[i].p !== 'de' || !prev(i) || !(has(prev(i), '动', '形'))) continue;
    if (prev(i).w.length === 1 && nxt(i) && (POT.includes(w[i + 1]) || DIRS.includes(w[i + 1])) && !['好', '清楚', '干净', '明白', '错'].includes(w[i + 1])) add('potential', [i - 1, i, i + 1], { [i]: 'can' });
    else if (nxt(i) && !isPunct(w[i + 1])) add('degree', [i - 1, i], { [i]: 'links the verb to how it is done' });
  }
  for (let i = 1; i + 1 < n; i++) if (w[i] === '不' && has(prev(i), '动') && w[i - 1].length === 1 && w[i + 1] !== w[i - 1] && (POT.includes(w[i + 1]) || DIRS.includes(w[i + 1]))) add('potential', [i - 1, i, i + 1], { [i]: 'cannot' });
  for (const i of all('不了')) if (has(prev(i), '动') && isPunct(w[i + 1] || '。')) { ts[i].p = 'bùliǎo'; add('potential', [i - 1, i], { [i]: 'cannot manage to' }); }
  ts.forEach((t, i) => { const m = t.w.length === 3 && /^(.)[不得](.)$/.exec(t.w); if (m && (RESULT.includes(m[2]) || ['了', '起', '下', '动', '上', '出'].includes(m[2])) && m[1] !== m[2]) add('potential', [i], { [i]: t.w[1] === '不' ? 'cannot reach the result' : 'can reach the result' }); });
  for (let i = 1; i < n; i++) {
    const a = prev(i);
    if (mainly(a) && a.w.length <= 2 && RESULT.slice(0, 14).includes(w[i]) && !['会', '好', '成'].includes(w[i]) && !['得', '不'].includes(w[i - 1])) add('result', [i - 1, i], { [i]: 'the result of the action' });
    else if (mainly(a) && ['好', '成'].includes(w[i]) && (w[i + 1] === '了' || isPunct(w[i + 1] || '。'))) add('result', [i - 1, i], { [i]: 'the result of the action' });
    if ((has(a, '动') || has(a, '形')) && DIRS.includes(w[i])) add('direction', [i - 1, i], { [i]: w[i] === '起来' ? 'upward, or starting to' : 'the direction of the action' });
    else if (has(a, '动') && DIR1.includes(w[i]) && ['来', '去'].includes(w[i + 1])) add('direction', [i - 1, i, i + 1]);
    if (w[i] === '过' && has(a, '动') && !['来', '去'].includes(w[i + 1])) add('guo', [i - 1, i], { [i]: 'has done before' });
    if (w[i] === '着' && ts[i].p === 'zhe' && has(a, '动')) add('zhe', [i - 1, i], { [i]: 'a continuing state' });
    if (w[i] === '一下' && has(a, '动')) add('yixia', [i - 1, i], { [i]: 'briefly' });
    if (w[i] === w[i - 1] && has(a, '动') && w[i].length === 1) add('redup', [i - 1, i]);
    if (ts[i].w === '地' && ts[i].p === 'de') add('de_adv', [i - 1, i], { [i]: 'links how to the verb' });
    if (['一点儿', '一点', '点儿', '一些'].includes(w[i]) && has(a, '形') && !has(nxt(i), '名')) add('yidian', [i - 1, i]);
  }
  // a verb and its result that the word list keeps as one word: 找到, 看见, 做完
  ts.forEach((t, i) => { if (t.w.length === 2 && (has(t, '动') || t.lv === 8) && (/^(看见|听见|遇见|碰见|梦见|望见)$/.test(t.w) || ('完到懂掉'.includes(t.w[1]) && has(lexOf(t.w[0]), '动') && !/^(迟到|报到|签到|周到|用完)$/.test(t.w)))) add('result', [i], { [i]: `${t.w[0]} + ${t.w[1]}: the action and its result` }); });
  ts.forEach((t, i) => { if (t.w.length === 2 && t.w[0] === t.w[1] && has(lexOf(t.w[0]), '动') && !has(t, '名', '副', '形')) add('redup', [i]); });
  // 了: where it stands and what stands before it decide what it says. Where neither decides, nothing is said.
  { const les = all('了').filter(i => ts[i].p === 'le'), used = new Set();
    const STATE = ['是', '有', '会', '能', '可以', '想', '喜欢', '愿意', '敢', '应该', '知道', '明白', '懂', '认识', '像', '姓', '能够', '需要', '觉得', '同意', '习惯', '相信'];
    const WEATHER = ['下雨', '下雪', '刮风', '天亮', '天黑', '放假', '上课', '下课', '下班', '上班', '开学', '退休', '毕业', '结婚', '怀孕', '生病', '感冒', '发烧'];
    const verbT = t => mainly(t) || (!!t && !t.pos && t.kind === 'word' && t.w.length === 2 && mainly(lexOf(t.w[0])));
    const adjT = t => !!t && ((t.pos || '').startsWith('形') || '白黑红绿蓝黄'.includes(t.w));
    const tai = next(['太'], 0); if (tai >= 0) { const e = last(tai); if (w[e] === '了' || w[clauseEnd(tai) - 1] === '了') { const j = w[e] === '了' ? e : clauseEnd(tai) - 1; add('tai', [tai, j]); used.add(j); } }
    for (const i of les) {
      if (used.has(i) || i === 0) continue;
      const end = isPunct(w[i + 1] || '。') || QEND.includes(w[i + 1]); let c = i; while (c > 0 && !isPunct(w[c - 1])) c--;
      const head = w.slice(c, i), a = prev(i), b = ts[i - 2], after = QEND.includes(w[i + 1]) ? w[i + 2] || '。' : w[i + 1] || '。', comma = STOP.test(after);
      if (!end) {   // inside the clause
        if (verbT(a) || (has(a, '动') && !adjT(a) && w[i - 1].length === 1) || (RESULT.includes(a.w) && verbT(b))) add('le_done', [i - 1, i], { [i]: 'the action is completed' });
        else if (adjT(a) && (NUM.test(w[i + 1]) || ts[i + 1].kind === 'num' || /^\d/.test(w[i + 1]) || ['一点儿', '一点', '一些', '很多', '不少', '许多'].includes(w[i + 1]))) add('le_change', [i - 1, i], { [i]: 'changed, by this much' });
        continue;
      }
      const k = ['快要', '就要', '快', '要'].map(x => head.lastIndexOf(x)).find(x => x >= 0);
      if (k != null && k >= 0 && !head.includes('不') && !head.includes('了')) { add('yaole', [c + k, i], { [i]: 'closes "about to"' }); continue; }
      const bie = head.findIndex(x => x === '别' || x === '别说' || x === '不要');
      if (bie >= 0) { add('biele', [c + bie, i]); continue; }
      if (head.length === 1 && ['好', '对', '行', '算', '得', '完'].includes(a.w)) continue;   // 好了，对了，算了: set phrases that open or close a remark
      if (a.w === '多' && adjT(b)) continue;                                                    // 高多了: much more, one phrase
      if (head.includes('了')) { const f = head.indexOf('了'), amount = ts.slice(c + f + 1, i).some((t, x, arr) => has(t, '量') && x > 0 && (NUM.test(arr[x - 1].w) || arr[x - 1].kind === 'num' || ['几', '半', '多'].includes(arr[x - 1].w)));
        if (amount) add('le_both', [c + f, i], { [i]: 'up to now' }); else if (has(a, '名')) add('le_news', [i], { [i]: 'done, and that is the news' }); continue; }
      const NO = ['不', '不能', '不想', '不会', '不用', '不再', '不可以', '不必', '不敢', '不行'], nj = Math.max(...NO.map(x => head.lastIndexOf(x)));
      if (nj >= 0) { const j = nj; add('bule', [c + j, i], { [i]: 'not any more' }); continue; }
      if (head.includes('没') || head.includes('没有')) { add('le_change', [i], { [i]: 'a new situation: there is none now' }); continue; }
      const state = head.some(x => STATE.includes(x)), acts = ts.slice(c, i).some(verbT);
      if (adjT(a) && verbT(b) && !['是', '变', '变得'].includes(b.w) && b.w.length === 1 && !STATE.includes(b.w)) { add('le_news', [i - 2, i - 1, i], { [i]: 'done, and that is the news' }); continue; }   // verb + result + 了
      if (adjT(a)) { add('le_change', [i - 1, i], { [i]: 'a new situation' }); continue; }
      if (has(a, '量') && b && (NUM.test(b.w) || b.kind === 'num' || /^\d+$/.test(b.w) || ['几', '多', '半'].includes(b.w))) { add('le_change', [i - 2, i - 1, i], { [i]: 'this much by now' }); continue; }
      if (state) { add('le_change', [i], { [i]: 'a new situation' }); continue; }
      if (WEATHER.includes(a.w) && !comma) { add('le_change', [i - 1, i], { [i]: 'a new situation' }); continue; }
      if (verbT(a) || (RESULT.includes(a.w) && verbT(b))) {
        if (comma || w[i + 1] === '吗') add('le_done', [i - 1, i], { [i]: 'the action is completed' });
        else add('le_news', [i - 1, i], { [i]: 'done, and that is the news' });
        continue;
      }
      if (has(a, '名') || has(a, '代') || /^[A-Z]/.test(a.p)) { if (acts) add('le_news', [i], { [i]: 'done, and that is the news' }); else if (has(a, '名')) add('le_change', [i - 1, i], { [i]: 'a new situation' }); }
    } }
  for (const i of all('正在')) add('zai', [i], { [i]: 'in progress' });
  const act = t => !!t && (has(t, '动') ? !has(t, '名') : !t.pos && t.kind === 'word' && t.w.length > 1 && has(lexOf(t.w[0]), '动') && !has(lexOf(t.w[0]), '名', '介'));
  for (const i of all('在')) if (act(nxt(i)) && w[i - 1] !== '正') add('zai', [i], { [i]: 'in progress' }); else if (w[i - 1] === '正' && has(nxt(i), '动')) add('zai', [i - 1, i]);
  for (const [x, id, r] of [['吗', 'ma', 'makes a yes or no question'], ['呢', 'ne', 'and …? / wondering'], ['吧', 'ba_p', 'suggestion or guess']]) for (const i of all(x)) if (isPunct(w[i + 1] || '。')) add(id, [i], { [i]: r });
  for (let i = 0; i + 2 < n; i++) if (w[i + 1] === '不' && w[i] === w[i + 2] && !isPunct(w[i])) add('anota', [i, i + 1, i + 2]);
  ts.forEach((t, i) => { if (/^(.)不\1.?$/.test(t.w) || /^(.)没\1$/.test(t.w) || t.w === '有没有' || t.w === '是否') add('anota', [i]); });
  for (const i of all('还是')) if (/[？?]/.test(text) && i > 0 && !isPunct(w[i - 1]) && !['虽然', '尽管'].some(x => w.includes(x))) add('haishi', [i], { [i]: 'or (choose one)' });
  for (let i = 0; i + 1 < n; i++) if ((pointer(w[i]) || ts[i].kind === 'num' || /^\d+$/.test(w[i])) && has(ts[i + 1], '量') && !(w[i + 1] === '把' && has(ts[i + 2], '代'))) add('measure', [i, i + 1], { [i + 1]: 'measure word' });
  for (const i of all('除了')) { const j = next(['都', '还', '也'], i + 2), k = next(['以外', '之外', '外'], i + 1); add('chule', [i, ...(k > 0 ? [k] : []), ...(j > 0 ? [j] : [])], j > 0 ? { [j]: w[j] === '都' ? 'except for it, all' : 'besides it, also' } : {}); }
  pair('zhiyao', ['只要'], ['就', '便']); pair('zhiyou', ['只有'], ['才', '才能', '才会']); pair('jiran', ['既然'], ['就', '那', '那么']);
  pair('jiyou', ['既'], ['又', '也']);
  { const a = all('又'); if (a.length >= 2 && !w.includes('既') && a[1] - a[0] <= 4) add('youyou', a.slice(0, 2)); }
  { const a = w.map((v, i) => ['一边', '边'].includes(v) ? i : -1).filter(i => i >= 0); if (a.length >= 2) add('yibian', a.slice(0, 2)); }
  pair('bushi_er', ['不是'], ['而是']); if (!w.includes('而是')) pair('bushi_jiu', ['不是'], ['就是']);
  pair('jishi', ['即使', '就算', '哪怕', '即便'], ['也', '还', '都']); pair('wulun', ['无论', '不管', '不论'], ['都', '也']); pair('jinguan', ['尽管'], ['还是', '但是', '但', '可是', '却', '仍然']);
  for (const i of all('对')) { const j = next(['来说', '而言'], i + 1), k = w.findIndex((v, x) => x > i && v === '来' && w[x + 1] === '说' && isPunct(w[x + 2] || '。')); if (j > 0 && j - i <= 5) add('dui', [i, j]); else if (k > 0 && k - i <= 5) add('dui', [i, k, k + 1]); }
  for (const i of all('为了')) add('weile', [i], { [i]: 'in order to' });
  for (const i of [...all('让'), ...all('使'), ...all('令'), ...all('叫')]) if (i + 2 < n && (has(nxt(i), '代', '名') || nxt(i)?.kind === 'unknown') && ts.slice(i + 2, clauseEnd(i)).some(t => has(t, '动', '形')) && (w[i] !== '叫' || has(ts[i + 2], '动'))) add('rang', [i], { [i]: 'makes or lets (someone do it)' });
  for (const i of [...all('有点儿'), ...all('有点'), ...all('有些')]) if (has(nxt(i), '形', '动')) add('youdian', [i], { [i]: 'a bit (not welcome)' });
  for (const i of all('从')) { const j = next(['到'], i + 2); if (j > 0 && j < clauseEnd(i)) add('congdao', [i, j]); }
  for (const i of all('离')) if (i > 0 && !isPunct(w[i - 1]) && ts.slice(i + 1, clauseEnd(i)).some(t => ['远', '近'].includes(t.w) || /[米里]|公里|分钟|小时/.test(t.w))) add('li', [i], { [i]: 'away from' });
  pair('xian', ['先'], ['再', '然后', '接着']);
  for (const i of all('才')) if (has(nxt(i), '动', '形') && !['只有', '刚'].some(x => w.includes(x))) add('cai', [i], { [i]: 'only then' });
  for (const i of all('会')) { const j = last(i); if (w[j] === '的' && j > i + 1 && !w.slice(0, i).includes('是')) add('huide', [i, j]); }
  // not at all: the smallest amount, 也 / 都, and a denial
  for (let i = 0; i + 2 < n; i++) {
    const neg = j => ['不', '没', '没有', '不会', '不能', '不想'].includes(w[j]) || /^[不没]/.test(w[j] || '');
    if (['一点儿', '一点'].includes(w[i]) && ['也', '都'].includes(w[i + 1]) && neg(i + 2)) add('yidianye', [i, i + 1, i + 2], { [i + 1]: 'even (that little)' });
    else if (w[i] === '一' && has(ts[i + 1], '量')) { const e = Math.min(clauseEnd(i), i + 5); for (let j = i + 2; j + 1 <= e && j + 1 < n; j++) if (['也', '都'].includes(w[j]) && neg(j + 1)) { add('yidianye', [i, i + 1, j, j + 1], { [j]: 'even (one)' }); break; } }
  }
  for (let i = 0; i + 1 < n; i++) if (['谁', '什么', '哪儿', '哪里', '怎么', '什么时候', '哪', '多少'].includes(w[i])) { const e = Math.min(clauseEnd(i), i + 4); for (let j = i + 1; j < e; j++) if (['都', '也'].includes(w[j]) && (w[j] === '都' || /^[不没]/.test(w[j + 1] || ''))) { add('anyq', [i, j], { [i]: 'any, every (not a question here)' }); break; } }
  pair('ningke', ['宁可', '宁愿'], ['也', '也不', '也要']); pair('yuqi', ['与其'], ['不如', '还不如']);
  { const a = all('要么'); if (a.length >= 2) add('yaome', a.slice(0, 2)); }
  for (const i of all('或者')) if (!/[？?]/.test(text)) add('huozhe', [i], { [i]: 'or' });
  for (const i of all('不得不')) add('budebu', [i], { [i]: 'have no choice but to' });
  for (const i of [...all('差点儿'), ...all('差点'), ...all('差一点儿'), ...all('差一点')]) if (verbish(nxt(i)) || ['就', '没', '把', '被'].includes(w[i + 1])) add('chadianr', [i], { [i]: 'nearly' });
  for (const i of all('难道')) add('nandao', [i], { [i]: 'surely not?' });
  for (const i of all('不是')) { const e = clauseEnd(i); if (w[e - 1] === '吗' && e - i > 2 && i <= 3 + (w.lastIndexOf('，', i) + 1)) add('bushima', [i, e - 1]); }
  if (!pair('zhisuoyi', ['之所以'], ['是因为', '因为', '是由于'])) { const i = w.indexOf('之所以'), j = w.findIndex((v, x) => x > i && v === '是' && w[x + 1] === '因为'); if (i >= 0 && j > 0) add('zhisuoyi', [i, j, j + 1]); }
  for (const i of all('以')) { const j = next(['为'], i + 2); if (j > 0 && j - i <= 4 && j < clauseEnd(i)) add('yiwei', [i, j]); }
  for (const i of all('在')) { const j = next(['看来'], i + 1); if (j > 0 && j - i <= 4) add('kanlai', [i, j]); }
  for (const i of all('随着')) add('suizhe', [i], { [i]: 'along with, as' });
  for (const i of all('自从')) { const j = next(['以后', '以来', '之后'], i + 1); add('zicong', j > 0 ? [i, j] : [i], { [i]: 'ever since' }); }
  pair('yifangmian', ['一方面'], ['另一方面', '一方面'], 0); if (!found.some(f => f.id === 'yifangmian')) { const i = w.indexOf('一方面'), j = w.findIndex((v, x) => x > i && v === '另' && w[x + 1] === '一方面'); if (i >= 0 && j > 0) add('yifangmian', [i, j, j + 1]); }
  pair('shouxian', ['首先'], ['其次', '然后', '最后']);
  for (const i of all('不如')) if (!w.includes('与其') && i > 0 && !isPunct(w[i - 1]) || (!w.includes('与其') && i + 1 < n)) add('buru', [i], { [i]: i > 0 && !isPunct(w[i - 1]) ? 'not as good as' : 'it would be better to' });
  for (const i of [...all('好像'), ...all('似乎')]) add('haoxiang', [i], { [i]: 'it seems' });
  for (const i of [...all('多'), ...all('多么')]) { const e = clauseEnd(i); if (has(nxt(i), '形') && ['啊', '呀'].includes(w[e - 1])) add('duoa', [i, e - 1]); }
  for (const i of all('再')) { const j = next(['也', '都'], i + 2); if (has(nxt(i), '形') && j > 0 && j - i <= 6 && !w.includes('先')) add('zaiye', [i, j]); }
  for (const i of [...all('否则'), ...all('不然'), ...all('要不然')]) if (i > 0) add('fouze', [i], { [i]: 'otherwise' });
  for (const i of all('并')) if (/^[不没非未]/.test(w[i + 1] || '')) add('bing', [i, i + 1], { [i]: 'gives the denial weight' });
  for (const i of all('从来')) if (/^[不没]/.test(w[i + 1] || '')) add('conglai', [i, i + 1]);
  for (const i of all('还')) if (['没', '没有'].includes(w[i + 1]) && i + 2 < clauseEnd(i)) { const e = clauseEnd(i); add('haimei', w[e - 1] === '呢' ? [i, i + 1, e - 1] : [i, i + 1], { [i]: 'still (not yet)' }); }
  for (const i of [...all('来不及'), ...all('来得及')]) add('laibuji', [i]);
  for (const i of [...all('根据'), ...all('按照')]) if (i === 0 || isPunct(w[i - 1]) || !has(prev(i), '形')) add('genju', [i], { [i]: 'according to' });
  for (const i of [...all('关于'), ...all('对于')]) add('guanyu', [i], { [i]: 'about, regarding' });
  for (let i = 1; i < n; i++) { if ((w[i] === '的时候' || (w[i] === '时候' && w[i - 1] === '的')) && isPunct(w[i + 1] || '。') && w[i + 1] && STOP.test(w[i + 1])) add('shihou', w[i] === '时候' ? [i - 1, i] : [i]); if (['以前', '以后', '之前', '之后'].includes(w[i]) && !isPunct(w[i - 1]) && w[i + 1] && STOP.test(w[i + 1]) && !w.includes('自从')) add('yihou', [i], { [i]: /前/.test(w[i]) ? 'before that' : 'after that' }); }
  return found.sort((a, b) => a.at[0] - b.at[0]);
}
let LEX = null; const lexOf = c => LEX?.get(c);

/* ---------- the whole answer ---------- */
export function analyze(text, lex, { max = 400 } = {}) {
  LEX = lex; text = String(text || '').trim().slice(0, max);
  const ts = segment(text, lex), sentences = []; let cur = [];
  const flush = () => { if (cur.some(t => t.kind !== 'punct')) sentences.push(cur); else if (sentences.length) sentences[sentences.length - 1].push(...cur); cur = []; };
  ts.forEach((t, i) => { cur.push(t); if (END.test(t.w) && !/^[”’」』）)]+$/.test(ts[i + 1]?.w || '')) flush(); else if (/^[”’」』）)]+$/.test(t.w) && END.test(ts[i - 1]?.w || '')) flush(); });
  flush();
  const out = sentences.map(tokens => {
    const pats = patterns(tokens), clauses = []; let a = 0;
    tokens.forEach((t, i) => { if (STOP.test(t.w) || END.test(t.w)) { if (i > a) clauses.push([a, i]); a = i + 1; } });
    if (a < tokens.length && tokens.slice(a).some(t => t.kind !== 'punct')) clauses.push([a, tokens.length]);
    const role = {}; pats.forEach(p => Object.assign(role, p.role));
    return { text: tokens.map(t => t.w).join(''), tokens, patterns: pats, clauses, role };
  });
  const words = out.flatMap(s => s.tokens).filter(t => t.kind === 'word' || t.kind === 'unknown' || t.kind === 'num'), levels = {};
  const uniq = [...new Map(words.map(t => [t.w, t])).values()];
  uniq.forEach(t => { levels[t.lv] = (levels[t.lv] || 0) + 1; });
  const hardest = uniq.filter(t => t.lv >= 3 || t.kind === 'unknown').sort((x, y) => (y.lv || 9) - (x.lv || 9)).slice(0, 5);
  return { sentences: out, hardest, levels, words: uniq.length };
}
