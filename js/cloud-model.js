// The Cloud Translator's model. Everything the interface knows about translating goes through translate().
//
// TODAY   the answer comes from worked examples written by hand (data/cloud-examples.json): each English line in all eight modes,
//         with pinyin and a note on what changed and why. Anything else gets an honest "opens soon", never a made-up line.
// LATER   set config.endpoint to the server. translate() then POSTs { text, mode, from, to } and expects
//         { t: string[], p: string[], note: string, meaning?: { ask, options: [{ id, label, zh }], sense } | { alt, zh } }
//         (words, their pinyin with '' for punctuation, why this wording, and only where the line can mean more than one thing: what
//         else it may mean). One mode is asked for at a time, and only when it is chosen; `sense` carries the meaning the learner picked.
//         Nothing else in the app needs to change. The examples stay as the instant, offline answers.
export const config = { endpoint: '', timeout: 20000 };
export const MODES = [
  ['natural', 'Natural', 'The most fluent, native-sounding Chinese'],
  ['conversational', 'Conversational', 'Everyday spoken Chinese, how people really talk'],
  ['casual', 'Casual', 'Relaxed and informal, with common expressions'],
  ['formal', 'Formal', 'Polite, professional and well structured'],
  ['academic', 'Academic', 'Scholarly writing for essays, research and reports'],
  ['business', 'Business', 'Meetings, negotiations and proposals'],
  ['technical', 'Technical', 'Exact terms for science, technology and finance'],
  ['creative', 'Creative', 'Expressive language for stories and descriptions']
];
export const modeName = id => MODES.find(m => m[0] === id)?.[1] || '';
// ready[] can be chosen now; the rest are named so the control has its final shape
export const LANGS = { from: [['en', 'English']], to: [['zh', 'Chinese']] };

let P = null, EX = null;
export const examplesNow = () => EX;
export const loadExamples = (get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); })) =>
  P ||= get('data/cloud-examples.json').then(d => (EX = d.examples)).catch(e => { P = null; throw e; });

// the same line however it was typed: case, quotes, punctuation and spacing do not matter
export const norm = s => String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/i am\b/g, "i'm").replace(/it is\b/g, "it's").replace(/let us\b/g, "let's").replace(/do not\b/g, "don't").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
const SMALL = new Set('a an the i you we it is are was to of for my me this that so do can could with by in on and'.split(' '));
const content = s => norm(s).split(' ').filter(w => w.length > 2 && !SMALL.has(w));
// The example these words are, allowing a slip of the finger in a long line; null when it is something else.
export function match(text, examples) {
  const q = norm(text); if (!q) return null;
  return examples.find(e => norm(e.en) === q) || (q.length > 14 && examples.find(e => lev(norm(e.en), q) <= 2)) || null;
}
// examples that share a word with what was typed, best first: offered when free text cannot be answered yet
export function near(text, examples, n = 3) {
  const q = new Set(content(text));
  return examples.map(e => [content(e.en).filter(w => q.has(w)).length, e]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}
const shape = (text, mode, r, extra) => ({ ok: true, text, mode, t: r.t, p: r.p, zh: r.t.join(''), note: r.n ?? r.note ?? '', ...extra });

// -> { ok: true, text, mode, t, p, zh, note, source: 'example' | 'server', id }
//    { ok: false, reason: 'empty' | 'soon' | 'language' | 'offline', message, near: example[] }
export async function translate({ text, mode = 'natural', from = 'en', to = 'zh', sense = '' }, { examples, fetch: f = globalThis.fetch } = {}) {
  text = String(text || '').trim();
  if (!MODES.some(m => m[0] === mode)) mode = 'natural';
  if (!text) return { ok: false, reason: 'empty', message: '', near: [] };
  if (from !== 'en' || to !== 'zh') return { ok: false, reason: 'language', message: 'This pair opens soon. English to Chinese is ready now.', near: [] };
  const all = examples || EX || await loadExamples(), hit = match(text, all);
  if (hit) {
    const S = hit.senses, one = S && (S.list.find(x => x.id === sense) || S.list[0]);
    return shape(text, mode, (one || hit).m[mode], { source: 'example', id: hit.id, ...(one ? { sense: one.id, meaning: { ask: S.ask, options: S.list.map(x => ({ id: x.id, label: x.label, zh: x.m[mode].t.join('') })) } } : hit.alt ? { meaning: { alt: hit.alt.n, zh: hit.alt.t.join(''), t: hit.alt.t, p: hit.alt.p } } : {}) });
  }
  if (config.endpoint) {
    try {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), config.timeout);
      const r = await f(config.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, mode, from, to, ...(sense ? { sense } : {}) }), signal: ctl.signal });
      clearTimeout(timer);
      if (!r.ok) throw new Error('translate ' + r.status);
      const d = await r.json();
      if (!Array.isArray(d.t) || !Array.isArray(d.p) || d.t.length !== d.p.length) throw new Error('translate: bad answer');
      return shape(text, mode, d, { source: 'server', id: '' });
    } catch { return { ok: false, reason: 'offline', message: 'The translator did not answer. Check your connection and try again.', near: near(text, all) }; }
  }
  return { ok: false, reason: 'soon', message: 'Free translation opens soon. These lines are ready in all eight modes.', near: near(text, all) };
}
