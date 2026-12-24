// Cloud's Writing Check: write Chinese, see it put right with as little changed as possible, and why. The answer comes from the server
// (js/cloud-server.js); the words, readings and level marks around it are worked out on the device.
import { stop } from './audio.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { $, $$, main, esc, say, hidePop, openSheet, closeSheet } from './core.js';
import { loadLex } from './cloud-lex.js';
import { analyze } from './cloud-analyze.js';
import { zline, copyBtn } from './cloud-ui.js';
import { C, keep } from './cloud-store.js';
import { post, left, ONCE, marked } from './cloud-server.js';

const W = { text: '', res: null };
const len = s => [...s].length, num = n => n.toLocaleString('en-GB');
function result(r, lex) {
  if (!r.ok) return `<div class="csoon"><h2>${r.reason === 'limit' ? 'Done for today' : r.reason === 'offline' || r.reason === 'busy' ? 'No answer just now' : 'Not checked'}</h2><p>${esc(r.message)}</p></div>`;
  const T = lex ? analyze(r.better, lex, { max: 2400 }).sentences.flatMap(s => s.tokens) : [{ w: r.better, p: '' }], ws = T.map(t => t.w);
  const zh = zline(ws, T.map(t => t.p), { cls: 'l', dif: r.same || ws.join('') !== r.better ? [] : marked(r.text, r.better, ws) });
  return `<div class="cres kres"><p class="kstate">${icon(r.same ? 'check' : 'pencil')}<span>${r.same ? 'This is right as it is' : r.changes.length === 1 ? 'One change' : `${r.changes.length} changes`}</span></p>
    <div class="czh${C.py ? '' : ' nopy'}">${zh}</div><p class="ken">${esc(r.en)}</p>
    <div class="cacts">${say(r.better, 'Listen')}<button class="cpy" aria-pressed="${!!C.py}" aria-label="Pinyin">pīn</button>${copyBtn(r.better)}</div>
    ${r.same ? '' : `<ul class="kwhy">${r.changes.map(c => `<li><p class="kc">${c.from ? `<s lang="zh-CN">${esc(c.from)}</s>` : '<em>Add</em>'}${c.from && c.to ? icon('arrow') : ''}${c.to ? `<b lang="zh-CN">${esc(c.to)}</b>` : '<em>Leave out</em>'}</p><p>${esc(c.why)}</p></li>`).join('')}</ul>`}
    <ul class="nodes dlinks"><li><a href="#cloud.analyzer.${encodeURIComponent(r.better.slice(0, 400))}"><span><b>How is it built?</b></span>${icon('right')}</a></li></ul></div>`;
}
function recent(use) {
  const L = C.checks || [];
  openSheet(`<h1 class="mid">Checked before</h1>${L.length ? `<ul class="nodes chl">${L.map((r, i) => `<li><button data-i="${i}"><span><b lang="zh-CN" class="zhs">${esc(r.better)}</b><small>${esc(r.en)}</small></span></button></li>`).join('')}</ul><button class="btn soft wide cwipe">Clear</button>` : `<div class="blank">${icon('clock')}<h2>Nothing checked yet</h2><p>What you check stays on this device.</p></div>`}`, 'csheet chsheet');
  const sh = $('#sheet'); $$('.chl button', sh).forEach(b => { b.onclick = () => { closeSheet(); use(L[+b.dataset.i]); }; });
  if ($('.cwipe', sh)) $('.cwipe', sh).onclick = () => { C.checks = []; keep(); closeSheet(); };
}
export function checkPage() {
  stop();
  main.innerHTML = `<div class="page subp cl tin ctr kck">${top('Writing Check', { back: '#cloud', right: `<button class="ib chist" aria-label="Checked before">${icon('clock')}</button>` })}
    <div class="cin0"><label class="cfield"><span class="vh">Your Chinese</span><textarea id="kin" rows="3" lang="zh-CN" placeholder="Write something in Chinese" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(W.text)}</textarea></label><button class="ib cclr" aria-label="Clear" hidden>${icon('x')}</button></div>
    <p class="kq"><span class="kn num"></span><span class="kl num"></span></p>
    <div class="cout" aria-live="polite"></div>
    <div class="cbar"><button class="btn main wide kdo" disabled>Check</button></div></div>`;
  const input = $('#kin'), out = $('.cout'), go = $('.kdo'), clr = $('.cclr'), hint = '<p class="kpriv">Your writing is sent to be checked and is not kept there.</p>'; let busy = 0;
  const tidy = () => input.value.replace(/\s+/g, ' ').trim();
  const grow = () => {
    input.style.height = 'auto'; input.style.height = Math.min(260, input.scrollHeight) + 'px'; clr.hidden = !input.value;
    const n = len(tidy()), l = left('check'), done = !!W.res?.ok && W.res.text === tidy();
    $('.kn').textContent = `${num(n)} of ${ONCE.check} characters`; $('.kn').classList.toggle('over', n > ONCE.check); $('.kl').textContent = l === undefined ? '' : `${num(l)} left today`;
    go.disabled = busy || !n || n > ONCE.check || done; go.classList.toggle('rest', done);
  };
  const paint = async () => { const r = W.res; if (!r) { out.innerHTML = hint; return grow(); } const lex = await loadLex().catch(() => null); if (!out.isConnected || W.res !== r) return; out.innerHTML = `<div class="cin">${result(r, lex)}</div>`; grow(); };
  const run = async () => {
    const text = tidy(); if (!text || busy) return; hidePop(); input.blur(); busy = 1; go.textContent = 'Checking'; grow();
    const r = await post('check', { text }); busy = 0; W.res = { ...r, text }; W.text = input.isConnected ? input.value : W.text;
    if (r.ok) { C.checks = [{ text, same: r.same, better: r.better, en: r.en, changes: r.changes, ok: true }, ...(C.checks || []).filter(x => x.text !== text)].slice(0, 30); keep(); }
    if (!out.isConnected) return; go.textContent = 'Check'; paint();
  };
  input.addEventListener('input', () => { W.text = input.value; grow(); });
  clr.onclick = () => { input.value = W.text = ''; W.res = null; paint(); input.focus(); };
  go.onclick = run;
  $('.page').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.matches('.cpy')) { C.py = !C.py; keep(); $('.czh').classList.toggle('nopy', !C.py); b.setAttribute('aria-pressed', C.py); }
    else if (b.matches('.chist')) recent(r => { input.value = W.text = r.text; W.res = r; paint(); });
  });
  paint();
}
