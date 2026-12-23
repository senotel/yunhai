// Progress lives in this browser, and also in the artifact's private per-person store when hosted there.
// Everything merges by "latest wins" per card and per lesson, so two devices never erase each other.
const KEY = 'pomron.v1';
const blank = () => ({ cards: {}, done: {}, stars: {}, days: {}, opt: { show: 'both', sound: 'on', speed: 1, size: 'm', count: 20, mode: 'read', t: 0 } });
export const state = blank();
let remote = null, timer = 0;
const sent = {};
export const sync = { mode: 'browser' };

export function merge(into, from) {
  if (!from || typeof from !== 'object') return into;
  for (const [k, c] of Object.entries(from.cards || {}))
    if (c && c.t > 0 && c.s > 0 && (!into.cards[k] || into.cards[k].t < c.t)) into.cards[k] = c;
  for (const [k, v] of Object.entries(from.done || {}))
    if (v && (!into.done[k] || into.done[k].t < v.t)) into.done[k] = v;
  for (const [k, v] of Object.entries(from.stars || {}))
    if (v && (!into.stars[k] || into.stars[k].t < v.t)) into.stars[k] = v;
  for (const [k, v] of Object.entries(from.days || {})) into.days[k] = Math.max(into.days[k] || 0, v | 0);
  if (from.opt && (from.opt.t || 0) > (into.opt.t || 0)) Object.assign(into.opt, from.opt);
  return into;
}

try { merge(state, JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { /* storage may be blocked */ }

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { sync.mode = remote ? sync.mode : 'none'; }
  clearTimeout(timer);
  if (remote) timer = setTimeout(push, 1500);
}

// settings saved by the first version
if (state.opt.pinyin) { if (state.opt.pinyin === 'off') state.opt.show = 'zh'; ['pinyin', 'rate', 'dir', 'fresh'].forEach(k => delete state.opt[k]); }

// One document per theme keeps each well under the size cap.
function docs() {
  const out = { meta: { days: state.days, opt: state.opt, stars: state.stars, done: state.done } };
  for (const [k, c] of Object.entries(state.cards)) {
    const id = 'cards' + (k.charCodeAt(0) % 16);
    (out[id] ||= { cards: {} }).cards[k] = c;
  }
  return out;
}

let pushing = false;
async function push() {
  if (pushing) { timer = setTimeout(push, 1000); return; }
  pushing = true;
  try {
    for (const [id, body] of Object.entries(docs())) {
      const json = JSON.stringify(body);
      if (sent[id] === json) continue;
      await remote.doc(id).set({ json });
      sent[id] = json;
    }
    sync.mode = 'account';
  } catch { sync.mode = 'browser'; }
  pushing = false;
}

export async function connect(onChange) {
  try {
    if (!self.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const col = db.collection('data/users/' + id);
    const snap = await col.get();
    for (const d of snap.docs) { try { merge(state, JSON.parse(d.data().json)); } catch { /* skip a bad document */ } }
    remote = col;
    sync.mode = 'account';
    save();
    onChange();
  } catch { /* stay on browser storage */ }
}
addEventListener('visibilitychange', () => { if (document.hidden && remote) { clearTimeout(timer); push(); } });

export const today = (t = Date.now()) => {
  const d = new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
export function countReview() { state.days[today()] = (state.days[today()] || 0) + 1; }
export function setOption(k, v) { state.opt[k] = v; state.opt.t = Date.now(); save(); }

export const exportCode = () => JSON.stringify(state);
export function importCode(text) {
  const data = JSON.parse(text);
  if (!data || typeof data.cards !== 'object' || typeof data.done !== 'object') throw new Error('not a Pomron backup');
  merge(state, data);
  save();
}
