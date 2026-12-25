// What a Replay says: the numbers of one calendar month, worked out from the activity record and the saved state. No drawing here.
// A new Replay opens on the 1st about the month before, and waits (the Progress tab shines) until it is watched or the 7th has passed.
// true: every day counts as inside the opening week. The address with ?replay does that for whoever is trying the app out
export const PERIOD_ON = typeof location !== 'undefined' && /[?&]replay\b/.test(location.search);
const pad = n => String(n).padStart(2, '0'), MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const lastMonth = (d = new Date()) => { const m = new Date(d.getFullYear(), d.getMonth() - 1, 1); return m.getFullYear() + '-' + pad(m.getMonth() + 1); };
export function monthOf(ym) { const [y, m] = ym.split('-').map(Number), len = new Date(y, m, 0).getDate(); return { ym, len, name: MONTHS[m - 1], year: y, first: `${ym}-01`, last: `${ym}-${pad(len)}` }; }
export const nextOpens = (d = new Date()) => { const n = new Date(d.getFullYear(), d.getMonth() + 1, 1); return `1 ${MONTHS[n.getMonth()]}`; };
const RKEY = 'pomron.replay';
export const seenReplays = () => { try { return JSON.parse(localStorage.getItem(RKEY) || '{}').seen || {}; } catch { return {}; } };
export const markSeen = ym => { try { localStorage.setItem(RKEY, JSON.stringify({ v: 1, seen: { ...seenReplays(), [ym]: Date.now() } })); } catch { /* storage may be blocked */ } };
// the first five days of a month; after that it is gone until the next first
export const OPEN_DAYS = 5, monthOpen = (d = new Date()) => PERIOD_ON || d.getDate() <= OPEN_DAYS;
export function replayWaiting(d = new Date(), { seen = seenReplays(), always = PERIOD_ON } = {}) { return always || (d.getDate() <= OPEN_DAYS && !seen[lastMonth(d)]); }

const run = (keys) => { let best = 0, n = 0, last = -9; for (const k of keys) { const d = +k.slice(8); n = d - last === 1 ? n + 1 : 1; last = d; best = Math.max(best, n); } return best; };
const pct = (rows, k) => { const r = rows.reduce((a, d) => a + (d.sk?.[k]?.[0] || 0), 0), w = rows.reduce((a, d) => a + (d.sk?.[k]?.[1] || 0), 0); return r + w >= 10 ? Math.round(100 * r / (r + w)) : null; };
// rows: days() of js/activity.js. cards, log: from the saved state. words: the course's words. hsk: { before: [level, percent], after: [level, percent] }.
export function replayStats({ rows = [], ym, cards = {}, words = [], log = [], hsk = null }) {
  const M = monthOf(ym), mine = rows.filter(r => r.day >= M.first && r.day <= M.last), on = mine.filter(r => r.steps > 0 || r.s > 0 || r.st > 0 || r.nw > 0 || r.rv.some(Boolean));
  if (on.length < 3) return { ...sampleStats(ym), sample: true };
  const t0 = new Date(M.first + 'T00:00').getTime(), t1 = new Date(M.last + 'T23:59:59').getTime(), by = Object.fromEntries(words.map(w => [w.k, w]));
  const total = on.reduce((a, r) => a + r.nw, 0), best = [...on].sort((a, b) => b.steps - a.steps || b.nw - a.nw || b.st - a.st)[0];
  const rev = log.filter(r => r[1] >= t0 && r[1] <= t1), late = rev.filter(r => r[3] >= 1);
  const hard = Object.entries(cards).filter(([k, c]) => by[k] && c?.l > 0 && c.gd != null && c.t >= t0 && c.t <= t1).sort((a, b) => b[1].l - a[1].l || b[1].n - a[1].n)[0];
  const list = [...new Set(on.flatMap(r => r.w || []))].map(k => by[k]).filter(Boolean).map(w => ({ w: w.w, p: w.p, g: w.g }));
  return { sample: false, ym, month: M.name, year: M.year, len: M.len, words: total, list, days: on.length, per: mine.map(r => [+r.day.slice(8), r.steps || r.st + r.nw]),
    best: { day: best.day, steps: best.steps, nw: best.nw, st: best.st }, avg: Math.round(total / on.length), listen: pct(on, 'l'), read: pct(on, 'r'),
    hard: hard ? { w: by[hard[0]].w, p: by[hard[0]].p, g: by[hard[0]].g, l: hard[1].l } : null, hsk,
    kept: late.length >= 10 ? Math.round(100 * late.filter(r => r[2] > 1).length / late.length) : null, reviews: rev.length || on.reduce((a, r) => a + r.rv.reduce((x, y) => x + y, 0), 0),
    streak: run(on.filter(r => r.steps > 0 || r.st > 0 || r.rv.some(Boolean) || r.nw > 0).map(r => r.day)), minutes: Math.round(on.reduce((a, r) => a + r.s, 0) / 60), stops: on.reduce((a, r) => a + r.st, 0) };
}
// A month that nobody lived: shown, plainly marked "Sample", when there is too little to tell yet.
const LIST = '舍不得 shěbude to hate to part with|安慰 ānwèi to comfort|拥抱 yōngbào to hug|珍惜 zhēnxī to cherish|沟通 gōutōng to communicate|善良 shànliáng kind|惊喜 jīngxǐ a happy surprise|陪伴 péibàn to keep company|信任 xìnrèn to trust|成熟 chéngshú mature|迎接 yíngjiē to welcome|亲切 qīnqiè warm|真诚 zhēnchéng sincere|尊敬 zūnjìng to respect|舒适 shūshì comfortable|整齐 zhěngqí tidy|寻找 xúnzhǎo to look for|玻璃 bōli glass|宠物 chǒngwù pet|阳台 yángtái balcony|熬夜 áoyè to stay up late|傍晚 bàngwǎn dusk|秘密 mìmì secret|告别 gàobié to say goodbye|恭喜 gōngxǐ congratulations|热烈 rèliè warm, lively|握手 wòshǒu to shake hands|亲自 qīnzì in person|悄悄 qiāoqiāo quietly|恋爱 liàn’ài to be in love'
  .split('|').map(x => { const [w, p, ...g] = x.split(' '); return { w, p, g: g.join(' ') }; });
export function sampleStats(ym) {
  const M = monthOf(ym), wave = i => Math.round(34 + 22 * Math.sin(i * 1.7) + 16 * Math.sin(i * .6 + 1) + (i % 7 === 6 ? 30 : 0)), bestDay = Math.min(14, M.len);
  const per = [...Array(M.len)].map((_, i) => [i + 1, i + 1 === bestDay ? 212 : [9, 23].includes(i + 1) ? 0 : Math.max(8, wave(i))]);
  return { sample: true, ym, month: M.name, year: M.year, len: M.len, words: 560, list: LIST, days: 28, per, best: { day: `${ym}-${pad(bestDay)}`, steps: 212, nw: 64, st: 11 }, avg: 20, listen: 91, read: 87,
    hard: { ...LIST[0], l: 7 }, hsk: { before: [4, 100], after: [5, 35] }, kept: 89, reviews: 2140, streak: 23, minutes: 1260, stops: 96 };
}
