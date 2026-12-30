// Cloud's Sentence Analyzer: paste Chinese, see its words, readings, levels and grammar. All of it happens on the device
// (js/cloud-analyze.js on the word list of js/cloud-lex.js); the dictionary is only asked for words the list does not know.
import { stop } from './audio.js';
import { icon } from './icons.js';
import { top, tuck } from './ui.js';
import { $, main, esc, say, hidePop } from './core.js';
import { loadLex } from './cloud-lex.js';
import { analyze, posName, isPunct } from './cloud-analyze.js';
import { zline, lv } from './cloud-ui.js';
import { dictApi, duo } from './cloud-dict.js';
import { open as online } from './cloud-server.js';

const SHOWN = '我把手机忘在出租车上了。';   // while the field is empty: what this page does, done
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
  if (p === '名' && i && /^[上下里外中前后]$/.test(t.w)) return 'place word';   // the word lists file it under nouns; beside "on, on top of" that reads as a mistake
  return posName(p)[0] || '';
}
function sentenceHTML(s, n, many) {
  const marked = [...new Set(s.patterns.flatMap(p => p.at))], T = s.tokens, measures = new Set(s.patterns.filter(p => p.id === 'measure').map(p => p.at[1]));
  // one row a word: what it does here, what it is, how hard it is. The sentence above answers a tap as well, so the list waits behind its button
  const row = (t, i) => isPunct(t.w) || t.kind === 'other' ? '' : `<li><a class="go" href="${href(t.w)}"><span class="wz"><span class="face" lang="zh-CN"><small>${esc(t.p)}</small><b>${esc(t.w)}</b></span></span><span class="g">${s.role[i] ? `<em>${esc(s.role[i])}</em>` : ''}<i data-w="${esc(t.w)}">${esc(s.role[i] && /^marks/.test(t.g) ? '' : t.g || (t.kind === 'unknown' ? 'A name, or a word still on its way' : ''))}</i><small>${esc(kindOf(T, i, measures))}</small></span>${lv(t.lv < 8 ? t.lv : 0)}</a></li>`;
  const list = `<ul class="nodes wl awords">${T.map(row).join('')}</ul>`;
  return `<section class="asent">${many ? `<h3>Sentence ${n}</h3>` : ''}
    <div class="ahero"><div>${zline(T.map(t => t.w), T.map(t => t.p), { cls: 'l', mark: marked })}</div>${say(s.text, 'Listen')}</div>
    ${s.patterns.length ? `<h3>${s.patterns.length === 1 ? 'Pattern' : 'Patterns'}</h3><ul class="apats">${s.patterns.map(p => `<li><h4 lang="zh-CN">${esc(p.name)}</h4><p class="afr" lang="zh-CN">${esc(p.frame)}</p><p>${esc(p.note)}</p>${p.at.length > 1 ? `<p class="ahere"><span>Here</span><b lang="zh-CN">${p.at.map((i, k) => (k && p.at[k - 1] !== i - 1 ? ' … ' : '') + esc(T[i].w)).join('')}</b></p>` : ''}</li>`).join('')}</ul>${tuck('Word by word', list, 'dmo')}` : `<h3>Word by word</h3>${list}`}
    ${duo([['pronunciation.' + encodeURIComponent(s.text), 'speaking', 'Say it']], 'last one')}</section>`;
}
function page(rest = '') {
  if (rest) { let t = rest; try { t = decodeURIComponent(rest); } catch { /* as it came */ } A.text = t.slice(0, 400); }
  stop();
  main.innerHTML = `<div class="page subp cl tin can">${top('Sentence Analyzer', { back: rest && online() ? '#cloud.check' : '#cloud' })}
    <div class="cin0"><label class="cfield"><span class="vh">Chinese to analyze</span><textarea id="ain" rows="1" maxlength="400" lang="zh-CN" placeholder="Paste a sentence" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">${esc(A.text)}</textarea></label><button class="ib cclr" aria-label="Clear" hidden>${icon('x')}</button></div>
    <div class="aout" aria-live="polite"></div></div>`;
  const input = $('#ain'), out = $('.aout'), clr = $('.cclr'); let shown = '';
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(220, input.scrollHeight) + 'px'; clr.hidden = !input.value; };
  let turn = 0;
  const run = async () => {
    const mine = input.value.trim(), text = mine || SHOWN, t = ++turn; hidePop();
    let lex; try { lex = await loadLex(); } catch { out.innerHTML = '<div class="card tfail"><p>The word list did not load. Check your connection.</p><button class="btn main small">Try again</button></div>'; $('button', out).onclick = run; return; }
    if (!out.isConnected || t !== turn) return;
    A.text = mine; shown = mine;
    if (!/[\u3400-\u9fff]/.test(text)) { out.innerHTML = `<div class="blank">${icon('search')}<h2>No Chinese here yet</h2><p>Paste or type a sentence in Chinese characters.</p></div>`; return grow(); }
    const r = analyze(text, lex);
    out.innerHTML = `<div class="cin">${mine ? '' : '<h3 class="cex0">Example</h3>'}${r.sentences.map((s, i) => sentenceHTML(s, i + 1, r.sentences.length > 1)).join('')}</div>`;
    grow();
    // words the list has no meaning for: ask the dictionary, quietly
    const missing = [...new Set(r.sentences.flatMap(s => s.tokens).filter(t => !t.g && !isPunct(t.w) && t.kind !== 'other' && t.kind !== 'num').map(t => t.w))].slice(0, 12);
    if (missing.length) dictApi().then(async d => { for (const w of missing) { const e = await d.entry(w).catch(() => null), g = e?.senses?.[0]?.g; if (g) out.querySelectorAll(`.g [data-w="${CSS.escape(w)}"]`).forEach(el => { el.textContent = g; }); } }, () => {});
  };
  // it answers while the learner types or pastes
  // letters may be pinyin on their way to characters: only when they stay is it said that this page reads characters
  let due = 0, latin = 0; input.addEventListener('input', () => { A.text = input.value; grow(); clearTimeout(due); clearTimeout(latin); due = setTimeout(() => { const v = input.value.trim(); if (/[\u3400-\u9fff]/.test(v)) { if (v !== shown) run(); } else if (!v) run(); else { shown = ''; latin = setTimeout(() => out.isConnected && run(), 900); } }, 40); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); input.blur(); run(); } });
  clr.onclick = () => { clearTimeout(due); clearTimeout(latin); input.value = ''; A.text = ''; grow(); run(); input.focus(); };
  grow(); run();
}
export const analyzerPage = page;
