// The study plan behind a date: what each day asks for, worked out from the days that are left. Nothing here touches the page or
// the saved state, so all of it is tested in node (tests/goals.test.js). js/plan-page.js draws it and keeps the ticks.
//
// The shape, for every kind of plan: new things first, then a last stretch with nothing new in which everything learned comes back at
// least once. Memory fades in days, so the end of a plan is review, never more new words. Each morning the day's list is worked out again from what
// is really left, so a missed day spreads itself over the rest; during the day the list stays as it is.
import { dayNum } from './streak.js';

// an exam plan is a share of the words, the most used first; what a day asks for follows from the days that are left
export const SHARE = { light: .4, steady: .7, full: 1 }, MOST = 150;   // MOST: new words in one day
export const PACES = { trip: { light: 8, steady: 14, full: 20 }, fest: { light: 3, steady: 5, full: 8 } };
export const STEPS = [1, 4, 11, 27, 62];   // days after which a new word comes back when it is remembered each time (js/srs.js)
export const kindOf = e => e.kind === 'exam' ? 'exam' : e.kind === 'trip' ? 'trip' : e.kind === 'holiday' ? 'fest' : '';

/* ---------- the stretch before the day ---------- */
export const finalDays = days => days >= 60 ? 14 : days >= 21 ? 7 : days >= 8 ? 2 : days >= 3 ? 1 : 0;
const checksIn = (kind, whole, learn) => kind === 'exam' && whole >= 28 ? Math.floor(learn / 7) : 0;   // a short plan has no day to spare for a check
export const goalOf = (total, pace) => Math.ceil(total * (SHARE[pace] || 1));
// new words only: every seventh day of an exam plan is a check of the week instead
export function shape({ kind, days, left, met = 0, pace = 'steady' }) {
  const final = finalDays(days), learn = Math.max(0, days - final), checks = checksIn(kind, days, learn), work = Math.max(0, learn - checks);
  const want = kind === 'exam' ? Math.max(0, goalOf(left + met, pace) - met) : left, perDay = kind === 'exam' ? Math.min(MOST, work ? Math.ceil(want / work) : 0) : Math.min(PACES[kind][pace], left), covers = Math.min(want, perDay * work);
  let rv = 0; for (let i = 0; i < work && perDay; i++) rv += Math.max(0, Math.min(perDay, covers - perDay * i)) * STEPS.filter(s => s <= days - 1 - i).length;
  const reviews = days > 0 ? Math.round((rv + covers) / days) : 0;
  return { days, final, learn, work, perDay, covers, left, all: covers >= left, reviews, minutes: Math.max(5, 5 * Math.round((perDay * .5 + reviews * .15 + (kind === 'exam' ? 10 : 3)) / 5)) };
}
// the pace to suggest: for an exam always all of the words
export const suggest = kind => kind === 'exam' ? 'full' : 'steady';

/* ---------- exams ---------- */
// The HSK level whose words come closest to an exam that is not an HSK level. The learner sees it and can change it.
const NEAR = { hskk1: 2, hskk2: 4, hskk3: 5, yct1: 1, yct2: 1, yct3: 2, yct4: 3, ycts1: 1, ycts2: 3, bcta: 3, bctb: 5, bcts: 4, mct: 4, tocfl0: 1, tocfla: 2, tocflb: 4, tocflc: 6, cccc: 2, ap: 4, ib: 4, gcse: 3, alevel: 4, interview: 5 };
export const nearLevel = id => /^hsk[1-6]$/.test(id) ? +id[3] : id === 'hsk79' ? 7 : NEAR[id] || 4;
const SPOKEN = /^(hskk|ycts|bcts|interview)/;
// one skill a day, in turn; the listening and reading tools begin at HSK 3, so below that the learner's own words are used
export const skills = (id, lv) => lv <= 2 ? ['ear', 'say', 'tones'] : SPOKEN.test(id) ? ['speak', 'listen', 'tones', 'speak', 'say'] : ['listen', 'read', 'grammar', 'speak', 'listen', 'read', 'write'];

/* ---------- trips and festivals ---------- */
const PLACES = [['beijing', /bei\s?jing|peking|北京/i], ['shanghai', /shang\s?hai|上海/i], ['xian', /xi.?an\b|西安/i], ['chengdu', /cheng\s?du|si\s?chuan|成都|四川/i], ['chongqing', /chong\s?qing|重庆/i],
  ['guangdong', /guang\s?(zhou|dong)|canton|shen\s?zhen|广州|广东|深圳/i], ['hongkong', /hong\s?kong|香港|macau|macao|澳门/i], ['taiwan', /tai\s?(wan|pei|chung|nan)|kaohsiung|台湾|台北|臺/i], ['singapore', /singapore|新加坡/i],
  ['malaysia', /malaysia|kuala|penang|马来西亚|吉隆坡/i], ['harbin', /har\s?bin|哈尔滨/i], ['yunnan', /yun\s?nan|kun\s?ming|li\s?jiang|\bdali\b|shangri|云南|昆明|丽江|大理/i], ['hangzhou', /hang\s?zhou|su\s?zhou|杭州|苏州/i]];
export const placeOf = s => PLACES.find(([, r]) => r.test(s || ''))?.[0] || '';
const AWAY = new Set(['hongkong', 'taiwan', 'singapore', 'malaysia']);
export const mainland = e => !AWAY.has(placeOf(e.place));
// which festival a holiday is: by its name first, then by the public holiday that falls on its days (names: [English names of those days])
export function festOf(T, e, names = []) {
  const n = ` ${(e.name || '').toLowerCase()} `, hit = Object.entries(T.fest).find(([, f]) => f.names.some(x => n.includes(x))) || Object.entries(T.fest).find(([, f]) => names.some(x => x.includes(f.t)));
  return hit ? hit[0] : '';
}
// the customs for a place: its own ones and the general ones, in turn, the place first
export function tipsFor(T, e, fest = '') {
  const at = placeOf(e.place), wide = T.tips.filter(t => t.at === 'zh' || (t.at === 'cn' && !AWAY.has(at))), own = fest ? T.fest[fest].tips : T.tips.filter(t => at && t.at === at), out = [];
  for (let i = 0; i < Math.max(own.length, wide.length); i++) { if (own[i]) out.push(own[i]); if (wide[i]) out.push(wide[i]); }
  return out;
}
export const phrasesFor = (T, fest, from) => [...(fest ? [...T.fest[fest].phrases, ...T.guest] : []), ...T.phrases.filter(p => !(p.e && from >= 2))];

/* ---------- one day ---------- */
const DAY = 864e5;
const oldest = (cards, ks) => ks.sort((a, b) => cards[a].t - cards[b].t);
// today's list. pool: [key] in the order they are learned; cards: the memory of every card; due: keys due today; met: keys of the plan's words with a card
//   e, plan: the date and its plan; now: 'YYYY-MM-DD'; tips, todo: what there is; canType: which words can be typed
export function dayGoals({ e, plan, now, pool, cards, due = [], tips = [], todo = [], canType = () => true, dayStart = 0 }) {
  const kind = kindOf(e), days = dayNum(e.d) - dayNum(now), out = []; if (days <= 0) return out;
  const start = Math.max(0, dayNum(now) - dayNum(plan.t0)), met = pool.filter(k => cards[k]), left = pool.filter(k => !cards[k]), whole = dayNum(e.d) - dayNum(plan.t0), final = days <= finalDays(whole);
  const stretch = finalDays(whole), work = Math.max(1, days - stretch - checksIn(kind, whole, days - stretch));
  const check = kind === 'exam' && whole >= 28 && !final && start % 7 === 6, week = met.filter(k => cards[k].t >= dayStart - 7 * DAY && canType(k));
  // crucial first for a trip, nothing new at the end
  if (!final && left.length && !(check && week.length >= 8)) { const n = kind === 'exam' ? Math.min(MOST, left.length, Math.ceil(Math.max(0, goalOf(pool.length, plan.pace) - met.length) / work)) : Math.min(PACES[kind][plan.pace], left.length); if (n) out.push({ id: 'new', ks: left.slice(0, n), n, what: kind === 'exam' ? 'words' : 'phrases' }); }
  if (check && week.length >= 8) out.push({ id: 'check', ks: oldest(cards, [...week]).slice(0, 20), n: 1 });
  // reviews: what is due, and in the last stretch a share of everything learned, so that each word is seen once more before the day
  let rv = due.slice(0, kind === 'exam' ? 300 : 40);
  if (final && met.length) {
    const from = dayStart - (stretch - days) * DAY, rest = oldest(cards, met.filter(k => cards[k].t < from && !rv.includes(k)));
    rv = [...rv, ...rest.slice(0, Math.max(days === 1 ? 20 : 0, Math.ceil(rest.length / days)))].slice(0, 300);
    if (!rv.length) rv = oldest(cards, [...met]).slice(0, 20);
  }
  if (rv.length) out.push({ id: 'review', ks: rv, n: rv.length });
  const said = oldest(cards, met.filter(k => cards[k].t < dayStart)).slice(0, 10), deck = id => said.length >= 4 && out.push({ id, ks: said, n: 1 });
  if (kind === 'exam') {
    if (plan.lv === 5 && !final) out.push({ id: 'lesson', n: 1 });
    const list = skills(e.exam || '', plan.lv), sk = list[start % list.length];
    if (!((sk === 'ear' || sk === 'say') && deck(sk))) out.push({ id: 'skill', tool: sk === 'ear' || sk === 'say' ? 'tones' : sk, n: 1 });   // nothing learned yet to say back: tones
  } else {
    deck(start % 2 ? 'ear' : 'say');
    const tip = tips.filter(t => !(plan.tips || []).includes(t.id))[0]; if (tip) out.push({ id: 'tip', tip: tip.id, n: 1 });
    // what has to be ready: one thing at a time, more only when the days run short
    const open = todo.filter(t => !(plan.todo || []).includes(t.id)), ripe = open.filter(t => days <= t.by);
    for (const t of ripe.slice(0, Math.min(3, Math.max(1, Math.ceil(ripe.length / days))))) out.push({ id: 'do.' + t.id, todo: t.id, n: 1 });
  }
  return out;
}
// how far a goal is. ctx: cards, dayStart, ok (goals ticked by hand or by finishing their deck), plan, tool(name) sessions today, lessons today
export function doneIn(g, { cards, dayStart, ok = [], plan = {}, tool = () => 0, lessons = 0 }) {
  if (ok.includes(g.id)) return g.n;
  if (g.id === 'new') return g.ks.filter(k => cards[k]).length;
  if (g.id === 'review') return g.ks.filter(k => cards[k]?.t >= dayStart).length;
  if (g.id === 'lesson') return Math.min(1, lessons);
  if (g.id === 'skill') return Math.min(1, tool(g.tool, g.b || 0));
  if (g.tip) return (plan.tips || []).includes(g.tip) ? 1 : 0;
  if (g.todo) return (plan.todo || []).includes(g.todo) ? 1 : 0;
  return 0;
}
