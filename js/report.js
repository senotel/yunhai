// "Something is wrong here": from the flag at the top of a lesson. A report keeps which exercise it was, so it can be found again.
// Kept on this device ('yunhai.reports', newest first) and listed in Settings, More, where they can be copied out or shared.
import { $, $$, D, main, esc, plain, openSheet, closeSheet, toast } from './core.js';
import { icon } from './icons.js';
import { top, ask } from './ui.js';

const KEY = 'yunhai.reports', MOST = 200;
export const reports = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const put = v => { try { localStorage.setItem(KEY, JSON.stringify(v.slice(0, MOST))); return true; } catch { return false; } };
export const WHY = [['sound', 'The sound is wrong', 'sound'], ['mean', 'The meaning or translation is wrong', 'book'], ['typo', 'The Chinese is wrong', 'pencil'], ['right', 'My answer should be right', 'check'], ['pic', 'The picture doesn’t fit', 'pictures'], ['broke', 'Something doesn’t work', 'gear']];
const label = id => WHY.find(w => w[0] === id)?.[1] || '';
// what was on the screen: the stop, the kind of exercise, its word and its sentence
export function place(run) {
  const st = run.q?.[run.i] || {}, w = D.byKey[st.k ?? st.of], s = st.s || w && st.type === 'word' && run.said?.[w.k] || w?.s;
  return { at: run.id, n: run.i + 1, kind: st.type || '', word: w?.w || '', text: s?.t ? plain(s) : '' };
}
export function openReport(run) {
  const here = place(run), on = new Set();
  const sh = openSheet(`<h1 class="mid">Report a problem</h1>${here.text || here.word ? `<p class="rpat" lang="zh-CN">${esc(here.text || here.word)}</p>` : ''}
    <ul class="nodes rpwhy">${WHY.map(([v, t, i]) => `<li><button data-why="${v}" aria-pressed="false"><i class="sq">${icon(i)}</i><span><b>${t}</b></span><i class="dot"></i></button></li>`).join('')}</ul>
    <textarea class="rpnote" rows="2" maxlength="500" placeholder="Anything to add" aria-label="Anything to add"></textarea><button class="btn main wide rpsend" disabled>Report</button>`);
  const note = $('.rpnote', sh), send = $('.rpsend', sh), able = () => { send.disabled = !on.size && !note.value.trim(); };
  $('.rpwhy', sh).onclick = e => { const b = e.target.closest('[data-why]'); if (!b) return; const v = b.dataset.why; on.has(v) ? on.delete(v) : on.add(v); b.setAttribute('aria-pressed', on.has(v)); able(); };
  note.oninput = able;
  send.onclick = () => { const ok = put([{ ...here, why: [...on], note: note.value.trim(), t: Date.now() }, ...reports()]); closeSheet(); toast(ok ? 'Report saved' : 'There is no room left to save this'); };
}
export const asText = rs => rs.map(r => [`${new Date(r.t).toISOString().slice(0, 16).replace('T', ' ')} · ${r.at} · step ${r.n} · ${r.kind}`, [r.word, r.text].filter(Boolean).join(' · '), [...r.why.map(label), r.note].filter(Boolean).join('. ')].filter(Boolean).join('\n')).join('\n\n');
export function reportsPage() {
  const rs = reports();
  main.innerHTML = `<div class="page subp">${top('Reports', { back: '#settings.more' })}${rs.length ? `<ul class="nodes rplist">${rs.map(r => `<li><div><span><b>${esc([...r.why.map(label), r.note].filter(Boolean).join('. '))}</b><small lang="zh-CN">${esc(r.text || r.word)}</small></span></div></li>`).join('')}</ul>
    <button class="btn main wide rpcopy">${icon('copy')}Copy all</button><button class="btn del wide rpdel">${icon('trash')}Delete all</button>` : `<div class="blank">${icon('flag')}<h2>No reports</h2><p>Tap the flag in a lesson.</p></div>`}</div>`;
  if (!rs.length) return;
  $('.rpcopy').onclick = async () => { const text = asText(rs); if (navigator.share) try { await navigator.share({ title: 'Yunhai reports', text }); return; } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('Copying is blocked in this browser'); } };
  $('.rpdel').onclick = async () => { if (await ask({ title: 'Delete all reports?', text: '', yes: 'Delete', danger: true })) { put([]); reportsPage(); } };
}
