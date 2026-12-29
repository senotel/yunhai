// The first lesson of a course: about two minutes that let the learner do the thing the course is for (#first.<course>).
// Each has its own purpose, so no two are built alike. Summit's is Base Camp's introduction (the film, the first sentence, js/ahead.js).
//   way      get dinner with two words          horizon  answer a real person
//   winds    a first meeting, done with tact    gale     into a meeting unprepared, then again
//   rush     find out what you can skip
import { $, $$, esc, say, line, plain } from './core.js';
import { speak } from './audio.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
const S = (t, p, e) => { const a = t.split(' '), b = p.split(' '); let i = 0; return { t: a, p: a.map(x => /\p{Script=Han}/u.test(x) ? b[i++].replace(/_/g, ' ') : ''), e }; };
export const L = {
  ate: S('你 吃 了 吗 ？', 'nǐ chī le ma', 'Have you eaten?'), yes: S('吃 了 ， 你 呢 ？', 'chī le nǐ ne', 'I have. And you?'),
  this: S('这个 ， 谢谢 。', 'zhège xièxie', 'This one, thank you.'), which: S('要 哪个 ？', 'yào nǎge', 'Which one would you like?'),
  card: S('您好 ， 这 是 我 的 名片 。', 'nín_hǎo zhè shì wǒ de míngpiàn', 'Hello, this is my business card.'), met: S('幸会 ！', 'xìnghuì', 'A pleasure to meet you!'),
  fri: S('合同 周五 能 签 吗 ？', 'hétong zhōuwǔ néng qiān ma', 'Can the contract be signed on Friday?'), next: S('合同 下周 能 签 吗 ？', 'hétong xiàzhōu néng qiān ma', 'Can the contract be signed next week?'), can: S('没 问题 ， 周五 可以 签 。', 'méi wèntí zhōuwǔ kěyǐ qiān', 'No problem, it can be signed on Friday.')
};
const scene = (h, p, b) => ({ type: 'open1', h, p, b }), meet = (n, key, why) => ({ type: 'meet1', n, key, why }), reply = (n, ask, opts, why, hear) => ({ type: 'reply1', n, ask, opts, why, hear });
export const FIRST = {
  horizon: { t: 'Answer a real person', end: 'You just had a conversation', q: sh => [scene('A neighbor looks up and says something', 'In a minute, you will answer.', 'Listen'), meet('ate', ['吃'], 'Between neighbors and family it often just means “Hi, how are you?”'), meet('yes', ['吃', '呢'], '你呢 hands the question back. That keeps a conversation going.'),
    { type: 'order', s: L.yes, tiles: sh(['吃', '了', '你', '呢', '吗']) }, reply('yes', 'Your neighbor asks. What do you say?', sh([L.yes, L.ate, L.this]), '吃了 answers, 你呢 asks back.', 'ate'), { type: 'speak', s: L.yes, pass: 1 }] },
  way: { t: 'Get dinner with two words', end: 'You just ordered dinner', q: sh => [scene('You are hungry, and the menu has no English', 'Two words are enough.', 'Go in'), meet('this', ['这个'], 'Point, and say it. It works in any shop.'), meet('which', ['哪个'], 'This is what you will hear back.'),
    { type: 'gist1', n: 'which', opts: sh([L.which.e, 'How much is it?', 'Do you want tea?']) }, reply('this', 'You point at the noodles. What do you say?', sh([L.this, L.which, L.ate]), '这个 is “this one.” With 谢谢 it is polite, too.', 'which'), { type: 'speak', s: L.this, pass: 1 }] },
  winds: { t: 'Make a good first impression', end: 'That is how a partnership starts', q: sh => [scene('A new client holds out a business card', 'What you do now says more than your title.', 'Step forward'), { type: 'tact', ask: 'What do you do with it?', opts: sh(['Take it with both hands and read it', 'Slip it straight into a pocket', 'Leave it on the table']), ok: 'Take it with both hands and read it', why: 'Both hands and a moment to read it show respect. Then you offer yours the same way.' },
    meet('card', ['您好', '名片'], '您 is the polite “you.” Use it with clients and anyone senior.'), meet('met', ['幸会'], 'More formal than 很高兴认识你, and made for a first business meeting.'), reply('met', 'The client introduces themselves. What do you say?', sh([L.met, L.ate, L.which]), '幸会 is short, warm and professional.', 'card'), { type: 'speak', s: L.card, pass: 1 }] },
  gale: { t: 'Into the meeting, unprepared', end: 'Same meeting. This time you were in it', q: sh => [scene('You are late, and the meeting has started', 'Someone turns to you with a question.', 'Sit down'), { type: 'cold', n: 'fri', ask: 'What do they want to know?', opts: sh(['Something about a contract', 'Something about lunch', 'No idea yet']) },
    meet('fri', ['合同', '签'], 'Two words carry it: 合同, contract, and 签, to sign.'), { type: 'gist1', n: 'next', opts: sh([L.next.e, L.fri.e, 'Can the meeting be moved to next week?']) }, meet('can', ['可以', '签'], 'Repeat their own words back and nobody can misunderstand you.'), reply('can', 'Back in the meeting. What do you say?', sh([L.can, L.met, L.ate]), '没问题 settles it, and 周五可以签 says exactly what.', 'fri'), { type: 'speak', s: L.can, pass: 1 }] },
  rush: { t: 'Find out what you can skip', end: '', q: sh => [scene('No lesson yet', 'First, five words. What you know, this course never makes you study.', 'Start'), ...[['谢谢', 'thank you', ['please', 'goodbye'], 1], ['便宜', 'cheap', ['tasty', 'near'], 2], ['决定', 'to decide', ['to forget', 'to agree'], 3], ['适合', 'to suit', ['to promise', 'to fit in a box'], 4], ['恭喜', 'congratulations', ['be careful', 'long time no see'], 5]].map(([w, e, no, lv]) => ({ type: 'know1', w, e, lv, opts: [...sh([e, ...no]), 'I don’t know'] })), { type: 'skips' }] }
};
const own = s => `${line(s, { mark: -1 })}<p class="en">${esc(s.e)}</p>`;
export const firstSteps = k => ({
  open1(st, _, el, foot) { const c = k.run().course; el.innerHTML = `<div class="fscene"><img src="img/courses/${c}.webp" alt=""><div><h1>${esc(st.h)}</h1><p>${esc(st.p)}</p></div></div>`; k.cont(foot, st.b); },
  meet1(st, _, el, foot) {
    const s = L[st.n]; el.innerHTML = `${k.ask(st.n === 'ate' || st.n === 'which' || st.n === 'fri' ? 'You hear' : 'You say')}<div class="nways"><div class="card nw2">${own(s)}${say(plain(s))}</div><p class="nwhy">${esc(st.why)}</p></div>`; k.cont(foot); speak(plain(s));
  },
  gist1(st, _, el, foot) { const s = L[st.n], v = plain(s); el.innerHTML = `${k.ask('What did they say?')}<div class="stim">${k.ears('')}</div>`; k.choices(el, foot, st.opts, s.e, (ok, pick) => k.judge(ok, foot, [{ s }], { voice: v, mine: { lab: 'You chose', html: `<p class="ans1">${esc(pick)}</p>` } }), esc, 'long'); k.voice(el, v); },
  reply1(st, _, el, foot) { const s = L[st.n], h = plain(L[st.hear]); el.innerHTML = `${k.ask(esc(st.ask))}<div class="stim">${k.ears('')}</div>`; k.choices(el, foot, st.opts.map(plain), plain(s), (ok, pick) => k.judge(ok, foot, [{ s }], { voice: plain(s), why: st.why, mine: { lab: 'You chose', html: own(st.opts.find(o => plain(o) === pick)) } }), t => line(st.opts.find(o => plain(o) === t), { mark: -1 }), 'long'); k.voice(el, h); },
  tact(st, _, el, foot) { el.innerHTML = k.ask(esc(st.ask)); k.choices(el, foot, st.opts, st.ok, (ok, pick) => k.judge(ok, foot, `<p class="ans1">${esc(st.ok)}</p>`, { why: st.why, mine: { lab: 'You chose', html: `<p class="ans1">${esc(pick)}</p>` } }), esc, 'long'); },
  // thrown in cold: any choice is fine, nothing is counted
  cold(st, _, el, foot) {
    const v = plain(L[st.n]); el.innerHTML = `${k.ask(esc(st.ask))}<div class="stim">${k.ears('')}</div><div class="opts long">${st.opts.map(o => `<button role="radio" aria-checked="false">${esc(o)}</button>`).join('')}</div>`; foot.innerHTML = ''; k.voice(el, v);
    $('.opts', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', b.parentNode).forEach(x => x.setAttribute('aria-checked', x === b)); sfx('tap'); $('.ask', el).textContent = 'Now get what you were missing'; k.cont(foot); };
  },
  know1(st, _, el, foot) {
    const r = k.run(); el.innerHTML = `${k.ask('What does it mean?')}<div class="stim knw"><b lang="zh-CN">${esc(st.w)}</b></div><div class="opts long">${st.opts.map(o => `<button role="radio" aria-checked="false">${esc(o)}</button>`).join('')}</div>`; foot.innerHTML = ''; let over = false;
    $('.opts', el).onclick = e => { const b = e.target.closest('button'); if (!b || over) return; over = true; b.setAttribute('aria-checked', true); (r.knows ||= {})[st.w] = b.textContent === st.e; sfx('tap'); setTimeout(() => { if (el.isConnected && !el.closest('.out')) k.next(); }, 260); };
  },
  skips(st, _, el, foot) {
    const r = k.run(), ws = r.q.filter(s => s.type === 'know1'), got = ws.filter(s => r.knows?.[s.w]);
    el.innerHTML = `${k.ask(got.length ? `You skip ${got.length} of 5` : 'All five are yours to learn')}<ul class="skl">${ws.map(s => { const y = r.knows?.[s.w]; return `<li class="${y ? 'skok' : ''}"><i>${icon(y ? 'check' : 'learn')}</i><b lang="zh-CN">${s.w}</b><span>${esc(s.e)}</span><small>${y ? 'Skipped' : 'HSK ' + s.lv}</small></li>`; }).join('')}</ul><p class="nwhy">The whole course works like this: a test first, then only what you missed, reviewed the same evening.</p>`; k.cont(foot);
  }
});
