// Lessons and courses people design in Discover: what they are made of, where they are kept, and the ones Yunhai made.
// A made lesson is only a list of course words and an order of exercises. Every course word already has a recorded word, sentence and picture,
// so making one costs nothing and works with no server. Kept in localStorage 'yunhai.made'; the one being made in 'yunhai.make'.
import { D } from './core.js';
import { state } from './store.js';

// the kinds of teaching: id, name, what the learner does, icon, seconds for each word
export const BLOCKS = [
  ['words', 'New words', 'Meet each word with its picture and sentence', 'lesson', 30],
  ['pairs', 'Word pairs', 'Match words, sounds and meanings', 'match', 8],
  ['check', 'Quick check', 'See the word, pick the meaning', 'target', 8],
  ['pic', 'Pictures', 'See the photo, pick the word', 'pictures', 6],
  ['listen', 'Listening', 'Hear it, pick the word', 'headphones', 9],
  ['fill', 'Fill the gap', 'Choose the word a sentence needs', 'gap', 11],
  ['read', 'Reading', 'Match a sentence to its meaning', 'book', 13],
  ['build', 'Sentence making', 'Put a sentence together', 'practice', 18],
  ['type', 'Typing', 'Write the word with keys', 'keys', 12],
  ['write', 'Handwriting', 'Draw the character by hand', 'pencil', 18],
  ['speak', 'Speaking', 'Say the sentence out loud', 'speaking', 16]
];
export const BLOCK = Object.fromEntries(BLOCKS.map(b => [b[0], b]));
export const TEMPLATES = [
  ['balanced', 'Balanced', 'A bit of everything', ['words', 'pairs', 'listen', 'fill', 'build', 'speak']],
  ['ears', 'Ears first', 'For understanding people', ['words', 'listen', 'pairs', 'type']],
  ['talk', 'Speak up', 'For saying it yourself', ['words', 'listen', 'speak', 'build']],
  ['sentences', 'Sentence maker', 'For using words, not just knowing them', ['words', 'fill', 'read', 'build']],
  ['hand', 'By hand', 'For remembering characters', ['words', 'pic', 'write', 'type']],
  ['quick', 'Quick review', 'For words you have met before', ['pairs', 'check', 'fill']]
];
const PER = 5;   // words in one lesson of a course
export const split = (ks, kind) => { if (kind === 'lesson') return [{ words: ks }]; const o = []; for (let i = 0; i < ks.length; i += PER) o.push({ words: ks.slice(i, i + PER) }); if (o.length > 1 && o.at(-1).length !== 0 && o.at(-1).words.length < 3) o.at(-2).words.push(...o.pop().words); return o; };
export const minutes = (n, flow) => Math.max(1, Math.round(flow.reduce((a, b) => a + (BLOCK[b]?.[4] || 0) * (['write', 'speak'].includes(b) ? Math.min(5, n) : n), 0) / 60));
export const wordsOf = it => it.lessons.flatMap(l => l.words).map(k => D.byKey[k]).filter(Boolean);
export const lessonDone = (it, n) => !!state.done[`z-${it.id}.z${n + 1}`];
// the picture of a lesson: the opening photo of the chapter most of its words come from
export const cover = it => { if (it.pic && D.unit[it.pic]) return D.unit[it.pic].pic; const c = {}; for (const w of wordsOf(it)) if (w.u) c[w.u] = (c[w.u] || 0) + 1; const u = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; return D.unit[u]?.pic ?? D.units[0].pic; };

/* ---------- kept on this device ---------- */
const KEY = 'yunhai.made', DRAFT = 'yunhai.make', get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be full or blocked */ } };
const M = Object.assign({ items: {}, liked: {}, film: {} }, get(KEY, {})), keep = () => put(KEY, M);
if (self.addEventListener) addEventListener('yh:made', () => { const m = get(KEY, {}); for (const k of ['items', 'liked', 'film']) Object.assign(M[k], m[k]); filmWords(); });   // a backup was restored
/* ---------- courses from films (js/film-page.js) ----------
   A film uses words this course does not teach. They are kept beside the courses and stand among the course's words under a key of
   their own ('≈' and the word), so a lesson and the flashcards treat them alike. M.film[word]: { p, g, pos, lv, s: its sentence } */
export const filmKey = w => D.byWord[w] && !D.byWord[w].own ? D.byWord[w].k : '≈' + w;
export function filmWords() {
  for (const [w, x] of Object.entries(M.film)) D.byKey['≈' + w] ||= { k: '≈' + w, w, x: [], xp: [], th: 0, u: '', own: true, film: true, ...x };
  for (const it of Object.values(M.items)) for (const [t, g] of Object.entries(it.gl || {})) if (D.senses[t] == null) { D.senses[t] = g; D.dict[t] = g; }
}
export function storeFilm(it, words) { for (const [w, x] of Object.entries(words)) M.film[w] = x; const id = store(it); filmWords(); return id; }
export const mine = () => Object.values(M.items).filter(x => !x.auto).sort((a, b) => b.t - a.t);
// themes looked up in Discover, latest first, kept on this phone (js/interest.js)
const ASKED = 'yunhai.asked';
export const searches = () => get(ASKED, []);
export const noteSearch = q => { const t = q.trim(); if (t.length > 2 && t.length < 31) put(ASKED, [t, ...searches().filter(x => x.toLowerCase() !== t.toLowerCase())].slice(0, 12)); };
export const likes = () => Object.values(M.liked).sort((a, b) => b.lt - a.lt);
export const isLiked = id => !!M.liked[id];
export function like(it) { if (M.liked[it.id]) delete M.liked[it.id]; else M.liked[it.id] = { ...it, lt: Date.now() }; keep(); return isLiked(it.id); }
// auto: made by the app for one week or one month (js/week.js), never listed with the learner's own; old ones are cleared away
export function store(it) { M.items[it.id] = { ...it, t: it.t || Date.now() }; for (const x of Object.values(M.items)) if (x.auto && Date.now() - x.t > 45 * 864e5) delete M.items[x.id]; keep(); return it.id; }
// a film's words that were met stay as flashcards; the others go with it
export function remove(id) {
  const it = M.items[id], gone = {}; delete M.items[id];
  if (it?.film) { const used = new Set(Object.values(M.items).flatMap(x => x.lessons.flatMap(l => l.words))); for (const k of it.lessons.flatMap(l => l.words)) if (k[0] === '≈' && !state.cards[k] && !used.has(k)) { gone[k.slice(1)] = M.film[k.slice(1)]; delete M.film[k.slice(1)]; delete D.byKey[k]; } }
  keep(); return () => { M.items[id] = it; Object.assign(M.film, gone); keep(); filmWords(); };
}
export const newId = () => Math.random().toString(36).slice(2, 9);
export const draft = () => get(DRAFT, null);
export const saveDraft = d => put(DRAFT, d);
export const dropDraft = () => { try { localStorage.removeItem(DRAFT); } catch { /* as above */ } };
export const find = id => M.items[id] || M.liked[id] || shelf().find(x => x.id === id) || visits[id] || null;

/* ---------- a link that carries the whole lesson, so it can be shared with no server ---------- */
const visits = {};
export const link = it => { const d = { k: it.kind[0], n: it.name, a: it.about || '', f: it.flow, w: it.lessons.map(l => l.words.map(k => D.byKey[k]?.w).filter(Boolean).join(' ')) };
  const s = Object.entries(it.say || {}).map(([k, z]) => [D.byKey[k]?.w, z]).filter(x => x[0]); if (s.length) d.s = s;
  return `${location.origin}${location.pathname}#get.${btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(d)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`; };
export function open(code) {
  try {
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))), text = (x, n) => String(x || '').slice(0, n);
    const lessons = d.w.slice(0, 20).map(s => ({ words: String(s).split(' ').map(w => D.byWord[w]).filter(w => w && !w.own).map(w => w.k).slice(0, 12) })).filter(l => l.words.length), flow = d.f.filter(b => BLOCK[b]).slice(0, 12);
    if (!lessons.length || !flow.length) return null;
    let h = 7; for (const c of code) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const it = { id: 's' + h.toString(36), kind: d.k === 'c' ? 'course' : 'lesson', name: text(d.n, 60) || 'A shared lesson', about: text(d.a, 200), by: 'Shared with you', flow, lessons, say: Object.fromEntries((Array.isArray(d.s) ? d.s : []).map(([w, z]) => [D.byWord[w]?.k, text(z, 60)]).filter(x => x[0])) }; visits[it.id] = it; return it;
  } catch { return null; }
}

/* ---------- made by Yunhai ---------- */
const B = TEMPLATES[0][3], S = TEMPLATES[3][3], T = TEMPLATES[2][3];
const SHELF = [
  ['tech', 'Computers and the internet', 'Talk about devices, apps and new inventions.', B, '计算机 软件 网络 系统 程序 键盘 鼠标 下载 平台 智能 机器人 高科技 硬件 充电 发明'],
  ['kitchen', 'In a Chinese kitchen', 'What you cook, how you cook it, and what goes wrong.', B, '炒 煮 锅 土豆 蔬菜 海鲜 大米 主食 美味 油条 烧烤 甜品 盒饭 粮食 西餐'],
  ['doctor', 'At the hospital', 'Explain what hurts and understand what you are told.', T, '急诊 流感 门诊 预约 诊断 治疗 手术 药品 病情 救护车 疼痛 胃 营养 病房 疾病'],
  ['trip', 'A long journey', 'Trains, routes and getting a little lost.', T, '列车 车厢 铁路 往返 长途 行程 路线 迷路 住宿 游览 一路顺风 旅行社 到达 返回 海关'],
  ['job', 'Starting a job', 'Offices, bosses, clients and pay.', S, '企业 员工 老板 客户 业务 行业 待遇 职场 就业 工程师 产品 品牌 勤奋 培训 总部'],
  ['money', 'What things cost', 'Prices, discounts and where the money goes.', S, '物价 售价 折扣 涨价 租金 花费 挣 欠 税 汇率 消费 省 商家 成本 利润'],
  ['family', 'Family and weddings', 'Who everyone is, and what to say to them.', B, '姥姥 姥爷 外公 外婆 亲人 新娘 新郎 婚礼 夫妇 老公 老婆 子女 周年 恋爱 离婚'],
  ['feel', 'How you really feel', 'Beyond happy and sad.', T, '情绪 痛苦 幸运 糟糕 敏感 真诚 善良 心态 乐趣 同情 不幸 热爱 傻 公平 丑'],
  ['weather', 'Weather and the outdoors', 'Rain, fog, mountains and wide skies.', B, '暴雨 雾 湿 温暖 天空 傍晚 户外 沙漠 湖 山区 树木 石头 昆虫 土地 雨水'],
  ['home', 'Finding an apartment', 'Rooms, furniture and the people who rent them to you.', S, '公寓 卧室 阳台 租金 中介 物业 面积 住房 柜子 书架 家电 台灯 床单 车库 家务'],
  ['film', 'Movies, music and shows', 'Say what you watched and what you thought.', S, '影片 纪录片 导演 歌曲 歌词 舞蹈 剧场 摄影 拍摄 直播 娱乐 媒体 画面 明星 经典'],
  ['study', 'University life', 'Lectures, papers and one late thesis.', B, '宿舍 论文 讲座 学年 学科 教材 证书 试卷 学历 实验室 书房 学术 初级 文学 评价'],
  ['sport', 'Winning and losing', 'Teams, training and the final.', T, '对手 冠军 决赛 团队 体力 训练 肌肉 武术 选手 跑道 伤 用力 腰 跳远 减肥']
];
let made = null;
export const shelf = () => made ||= SHELF.map(([id, name, about, flow, ws]) => ({ id: 'y' + id, kind: 'course', name, about, by: 'Yunhai', flow, lessons: split(ws.split(' ').map(w => D.byWord[w]?.k).filter(Boolean), 'course') }));
export const shelfWords = SHELF.map(s => [s[0], s[4].split(' ')]);   // for the test that every word exists
