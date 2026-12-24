// Sit the exam: node server/exam.mjs ACCOUNT_ID [model…]   (NODE_USE_ENV_PROXY=1 behind a proxy; the key is CF_TOKEN, or added by the proxy)
// A model may be opened to learners only if it passes every line under PASS. The report says which lines it got wrong.
import { readFileSync } from 'node:fs';
import { answer, MODEL } from './worker.js';
const [acct, ...models] = process.argv.slice(2), E = JSON.parse(readFileSync(new URL('./exam.json', import.meta.url), 'utf8'));
export const PASS = { left: .95, fixed: .85, harm: .05, translate: .9 };
const bare = s => String(s).replace(/[\s，。！？、,.!?]/g, '');
const ai = async (m, o) => { const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${acct}/ai/run/${m}`, { method: 'POST', headers: { authorization: 'Bearer ' + (process.env.CF_TOKEN || 'x'), 'content-type': 'application/json' }, body: JSON.stringify(o) }); const j = await r.json(); if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 200)); return j.result; };
export async function sit(ask, m) {
  const all = async (xs, f) => { const out = []; for (let i = 0; i < xs.length; i += 4) out.push(...await Promise.all(xs.slice(i, i + 4).map(f))); return out; }, miss = [];
  const right = await all(E.right, async t => { const r = await answer(ask, 'check', t, '', m), ok = r.ok && r.same; if (!ok) miss.push(['changed a right one', t, r.better || r.bad]); return ok ? 1 : r.ok ? 0 : null; });
  const wrong = await all(E.wrong, async ([t, good]) => { const r = await answer(ask, 'check', t, '', m), ok = r.ok && good.some(g => bare(g) === bare(r.better)); if (!ok) miss.push([r.ok ? r.same ? 'missed a mistake' : 'another answer, read it' : 'no answer', t, r.better || r.bad]); return ok ? 1 : r.ok ? 0 : null; });
  const tr = await all(E.translate, async ([t, need, no]) => { const r = await answer(ask, 'translate', t, 'natural', m), ok = r.ok && need.some(x => r.zh.includes(x)) && !no.some(x => r.zh.includes(x)); if (!ok) miss.push(['translation', t, r.zh || r.bad]); return ok ? 1 : 0; });
  const share = (xs, v) => xs.filter(x => x === v).length / xs.length, s = { left: share(right, 1), fixed: share(wrong, 1), harm: share([...right, ...wrong], 0), translate: share(tr, 1) };
  return { model: m, ...s, pass: s.left >= PASS.left && s.fixed >= PASS.fixed && s.harm <= PASS.harm && s.translate >= PASS.translate, miss };
}
if (acct) for (const m of models.length ? models : [MODEL, '@cf/google/gemma-4-26b-a4b-it', '@cf/zai-org/glm-4.7-flash']) {
  try { const r = await sit(ai, m); console.log(`\n${m}: ${r.pass ? 'PASS' : 'NOT YET'}  right ones left alone ${(r.left * 100).toFixed(0)}%, mistakes put right ${(r.fixed * 100).toFixed(0)}%, wrong advice ${(r.harm * 100).toFixed(0)}%, translations ${(r.translate * 100).toFixed(0)}%`); r.miss.forEach(x => console.log('  ' + x.join(' | '))); } catch (e) { console.log(m, 'could not be asked:', e.message); }
}
