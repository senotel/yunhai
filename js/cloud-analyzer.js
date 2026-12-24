// Cloud's Sentence Analyzer: paste Chinese, see its words, readings, levels and grammar. All of it happens on the device
// (js/cloud-analyze.js on the word list of js/cloud-lex.js); the dictionary is only asked for words the list does not know.
import { stop } from './audio.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { $, main, esc, say, hidePop } from './core.js';
import { loadLex, levelName } from './cloud-lex.js';
import { analyze, posName, isPunct } from './cloud-analyze.js';
import { zline, lv } from './cloud-ui.js';
import { dictApi } from './cloud-dict.js';

const TRY = ['虽然这个问题很复杂，但是我们一定能把它解决。', '我把手机忘在出租车上了。', '他中文说得越来越流利了，连老师都夸他。'];
const A = { text: '' };
const href = w => '#cloud.dictionary.' + encodeURIComponent(w);
// what a word is doing here: of the kinds the list gives it, the one its neighbours allow
function kindOf(T, i, measures) {
  const t = T[i], ps = (t.pos || '').split('、').filter(Boolean), nx = T[i + 1], has = (x, k) => !!x && (x.pos || '').includes(k);
  if (t.kind === 'num') return 'number'; if (!ps.length) return '';
  let p = ps[0];
  if (measures.has(i) && ps.includes('量')) p = '量';
  else { const rest = ps.filter(x => x !== '量'); p = rest[0] || p;
    if (rest.includes('副') && nx && (has(nx, '动') || has(nx, '形') || has(nx, '副')) && !has(nx, '名')) p = '副';
    else if (rest.includes('介') && nx && (has(nx, '代') || has(nx, '名')) && T.slice(i + 2).some(x => has(x, '动') || has(x, '形'))) p = '介'; }
  return posName(p)[0] || '';
}
function sentenceHTML(s, n, many) {
  const marked = [...new Set(s.patterns.flatMap(p => p.at))], T = s.tokens, measures = new Set(s.patterns.filter(p => p.id === 'measure').map(p => p.at[1]));
  const blk = (t, i) => isPunct(t.w) ? '' : `<span class="ablk${marked.includes(i) ? ' on' : ''}"><small>${esc(t.p)}</small><b lang="zh-CN">${esc(t.w)}</b><i>${esc(kindOf(T, i, measures))}</i></span>`;
  const row = (t, i) => isPunct(t.w) || t.kind === 'other' ? '' : `<li><a class="go" href="${href(t.w)}"><span class="wz"><span class="face" lang="zh-CN"><small>${esc(t.p)}</small><b>${esc(t.w)}</b></span></span><span class="g" data-w="${esc(t.w)}">${s.role[i] ? `<em>${esc(s.role[i])}</em>` : ''}${esc(s.role[i] && /^marks/.test(t.g) ? '' : t.g || (t.kind === 'unknown' ? 'A name, or a word still on its way' : ''))}</span>${lv(t.lv < 8 ? t.lv : 0)}</a></li>`;
  return `<section class="asent">${many ? `<h3>Sentence ${n}</h3>` : ''}
    <div class="ahero"><div>${zline(T.map(t => t.w), T.map(t => t.p), { cls: 'l', mark: marked })}</div>${say(s.text, 'Listen')}</div>
    <h3>Patterns</h3>${s.patterns.length ? `<ul class="apats">${s.patterns.map(p => `<li><h4 lang="zh-CN">${esc(p.name)}</h4><p class="afr" lang="zh-CN">${esc(p.frame)}</p><p>${esc(p.note)}</p><p class="ahere"><span>Here</span><b lang="zh-CN">${p.at.map((i, k) => (k && p.at[k - 1] !== i - 1 ? ' … ' : '') + esc(T[i].w)).join('')}</b></p></li>`).join('')}</ul>` : '<p class="anone">No special pattern here: the words stand in the plain order of who, when, where, does what.</p>'}
    <h3>Structure</h3><div class="astrip">${s.clauses.map(([a, b]) => `<div class="acl">${T.slice(a, b).map((t, k) => blk(t, a + k)).join('')}</div>`).join('')}</div>
    <h3>Word by word</h3><ul class="nodes wl awords">${T.map(row).join('')}</ul>
    <ul class="nodes dlinks"><li><a href="#cloud.pronunciation.${encodeURIComponent(s.text)}"><span><b>How do I say it correctly?</b></span>${icon('right')}</a></li></ul></section>`;
}
function page(rest = '') {
  if (rest) { let t = rest; try { t = decodeURIComponent(rest); } catch { /* as it came */ } A.text = t.slice(0, 400); }
  stop();
  main.innerHTML = `<div class="page subp cl tin can">${top('Sentence Analyzer', { back: rest ? '#cloud.check' : '#cloud' })}
    <div class="cin0"><label class="cfield"><span class="vh">Chinese to analyze</span><textarea id="ain" rows="2" maxlength="400" lang="zh-CN" placeholder="Paste a Chinese sentence" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">${esc(A.text)}</textarea></label><button class="ib cclr" aria-label="Clear" hidden>${icon('x')}</button></div>
    <div class="ctry"><span>Try</span><div class="ctryrow">${TRY.map((t, i) => `<button data-try="${i}" lang="zh-CN">${esc(t.slice(0, 9))}…</button>`).join('')}</div></div>
    <div class="aout" aria-live="polite"></div>
    <div class="cbar"><button class="btn main wide ado" disabled>Analyze</button></div></div>`;
  const input = $('#ain'), out = $('.aout'), go = $('.ado'), clr = $('.cclr'); let shown = '';
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(220, input.scrollHeight) + 'px'; clr.hidden = !input.value; const v = input.value.trim(); go.disabled = !v || v === shown; go.classList.toggle('rest', !!v && v === shown); };
  const run = async () => {
    const text = input.value.trim(); hidePop(); if (!text) return;
    let lex; try { lex = await loadLex(); } catch { out.innerHTML = '<div class="card tfail"><p>The word list did not load. Check your connection.</p><button class="btn main small">Try again</button></div>'; $('button', out).onclick = run; return; }
    if (!out.isConnected) return;
    A.text = text; shown = text;
    if (!/[\u3400-\u9fff]/.test(text)) { out.innerHTML = `<div class="blank">${icon('search')}<h2>No Chinese here yet</h2><p>Paste or type a sentence in Chinese characters.</p></div>`; return grow(); }
    const r = analyze(text, lex), top3 = r.hardest.slice(0, 5), lvls = Object.entries(r.levels).filter(([k]) => +k).sort((a, b) => a[0] - b[0]);
    out.innerHTML = `<div class="cin">${r.sentences.map((s, i) => sentenceHTML(s, i + 1, r.sentences.length > 1)).join('')}
      <h3>Level</h3><div class="alv">${lvls.map(([k, n]) => `<span><b class="num">${n}</b>${levelName(+k)}</span>`).join('')}</div>
      ${top3.length ? `<h3>Hardest words</h3><ul class="nodes wl awords">${top3.map(t => `<li><a class="go" href="${href(t.w)}"><span class="wz"><span class="face" lang="zh-CN"><small>${esc(t.p)}</small><b>${esc(t.w)}</b></span></span><span class="g" data-w="${esc(t.w)}">${esc(t.g)}</span>${lv(t.lv)}</a></li>`).join('')}</ul>` : ''}
      <p class="fine afoot">Worked out on this device. Patterns are shown only where the words prove them.</p></div>`;
    grow();
    // words the list has no meaning for: ask the dictionary, quietly
    const missing = [...new Set(r.sentences.flatMap(s => s.tokens).filter(t => !t.g && !isPunct(t.w) && t.kind !== 'other' && t.kind !== 'num').map(t => t.w))].slice(0, 12);
    if (missing.length) dictApi().then(async d => { for (const w of missing) { const e = await d.entry(w).catch(() => null), g = e?.senses?.[0]?.g; if (g) out.querySelectorAll(`.g[data-w="${CSS.escape(w)}"]`).forEach(el => { el.textContent = g; }); } }, () => {});
  };
  input.addEventListener('input', () => { A.text = input.value; grow(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); input.blur(); run(); } });
  clr.onclick = () => { input.value = ''; A.text = ''; shown = ''; out.innerHTML = ''; grow(); input.focus(); };
  go.onclick = run;
  $('.ctryrow').onclick = e => { const b = e.target.closest('[data-try]'); if (b) { input.value = TRY[+b.dataset.try]; grow(); run(); } };
  loadLex().catch(() => {});
  grow(); if (A.text) run();
}
export const analyzerPage = page;
