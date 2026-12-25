// Cloud's Explorer: for a word, the words beside it. How near-synonyms differ in use (hand-written, with an example each),
// words close in meaning, opposites, and words built with the same character. What is not recorded is not shown.
import { stop, read1 } from './audio.js';
import { icon } from './icons.js';
import { top } from './ui.js';
import { $, main, esc, say, hidePop } from './core.js';
import { quick } from './dictionary.js';
import { loadLex, levelName } from './cloud-lex.js';
import { explore, find, groupsByLevel } from './cloud-explore.js';
import { zline, lv } from './cloud-ui.js';

let DATA = null, P = null;
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
export const load = () => DATA ? Promise.resolve(DATA) : P || (P = Promise.all([get('data/cloud-explorer.json'), get('data/cloud-rel.json').catch(() => ({ syn: {}, ant: {} })), loadLex().catch(() => null)])
  .then(([ex, rel, lex]) => DATA = { ex, rel, lex }, e => { P = null; throw e; }));
const href = w => '#cloud.explorer.' + encodeURIComponent(w);
const ui = { q: '' };
const fail = again => { $('.xres').innerHTML = '<div class="card tfail"><p>The Explorer did not load. Check your connection.</p><button class="btn main small">Try again</button></div>'; $('.xres button').onclick = again; };
const row = x => `<li><a class="go" href="${href(x.w)}"><span class="wz"><span class="face" lang="zh-CN"><small>${esc(x.p)}</small><b>${esc(x.w)}</b></span></span><span class="g">${esc(x.g)}</span>${lv(x.lv < 8 ? x.lv : 0)}</a></li>`;

function home() {
  main.innerHTML = `<div class="page subp cl tin cdict cex">${top('Word Explorer', { back: '#cloud' })}
    <label class="search">${icon('search')}<input id="xfind" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Characters, pinyin or English" aria-label="Explore a word" value="${esc(ui.q)}"><button class="clr ib" type="button" aria-label="Clear search" hidden>${icon('x')}</button></label>
    <div class="xres" aria-live="polite"></div></div>`;
  const input = $('#xfind'), res = $('.xres'); let turn = 0;
  const paint = async () => {
    const q = input.value.trim(), t = ++turn; ui.q = input.value; $('.clr').hidden = !q;
    if (q && !DATA) { const h = quick(q, 20); if (h?.length) res.innerHTML = `<ul class="nodes wl dhits">${h.map(x => row({ ...x, lv: x.level })).join('')}</ul>`; }   // the first seconds after a first visit
    let d; try { d = await load(); } catch { return fail(paint); }
    if (t !== turn || !res.isConnected) return;
    if (!q) {
      res.innerHTML = `<div class="ctry xtry"><span>Try</span><div class="ctryrow">${['高兴', '经验', '突然', '帮助', '简单'].map(w => `<a href="${href(w)}" lang="zh-CN">${w}</a>`).join('')}</div></div>
        
        <h2 class="xh2">Often confused</h2>
        ${groupsByLevel(d).map(([n, gs]) => `<h3>${levelName(n)}</h3><ul class="nodes xsets">${gs.map(g => `<li><a href="${href(g.w[0].w)}"><span lang="zh-CN">${g.w.map(x => `<b>${esc(x.w)}</b>`).join('')}</span><em>${esc(apart(g.w).join(' · '))}</em>${icon('right')}</a></li>`).join('')}</ul>`).join('')}`;
      return;
    }
    const hits = find(q, d);
    res.innerHTML = hits.length ? `<ul class="nodes wl dhits">${hits.map(row).join('')}</ul>`
      : `<div class="blank">${icon('search')}<h2>Nothing recorded for “${esc(q)}” yet</h2><p>The Explorer shows a word once it has neighbors to compare.</p><a class="btn" href="#cloud.dictionary">Look it up in the Dictionary</a></div>`;
  };
  input.addEventListener('input', paint);
  $('.clr').onclick = () => { input.value = ''; paint(); input.focus(); };
  paint();
}

// each word in a few words; where two would read the same (or, or), the part that tells them apart is shown (or (in a question), or (in a statement))
const apart = ws => { const part = ws.map(x => x.g.split(/[,;](?![^(]*\))/).map(y => y.trim())), one = part.map(p => p[0].replace(/\s*\(.*/, '')); return one.map((o, i) => one.indexOf(o) === one.lastIndexOf(o) ? o : part[i][0] !== o ? part[i][0] : part[i][1] || o); };

function word(w) {
  stop(); hidePop();
  main.innerHTML = `<div class="page subp cl tin cdict cex">${top('Word Explorer', { back: '#cloud.explorer' })}<div class="xres"></div></div>`;
  const res = $('.xres');
  const paint = async () => {
    let d; try { d = await load(); } catch { return fail(paint); }
    if (!res.isConnected) return;
    const r = explore(w, d), sec = (title, note, list) => list.length ? `<h3>${title}</h3><ul class="nodes wl">${list.map(row).join('')}</ul>${note ? `<p class="fine xnote">${note}</p>` : ''}` : '';
    const group = g => `<section class="xgroup"><h3>How they differ</h3><p class="xtip">${esc(g.tip)}</p>
      ${g.w.map(x => `<article class="xw${x.w === r.w ? ' on' : ''}"><header><span class="face" lang="zh-CN"><small>${esc(x.p)}</small><b>${esc(x.w)}</b></span><span class="xg">${esc(x.g)}</span>${x.w === r.w ? '' : `<a class="ib" href="${href(x.w)}" aria-label="Explore ${esc(x.w)}">${icon('right')}</a>`}</header>
        <p class="xu">${esc(x.u)}</p><div class="dsent"><div>${zline(x.x.t, x.x.p, { cls: 'm', mark: x.x.i >= 0 ? [x.x.i] : [] })}<p class="en">${esc(x.x.e)}</p></div>${say(x.x.t.join(''), 'Listen')}</div></article>`).join('')}</section>`;
    const nothing = !r.groups.length && !r.syn.length && !r.ant.length;
    const mates = [...new Map(r.groups.flatMap(g => g.w).filter(x => x.w !== r.w).map(x => [x.w, { w: x.w, p: x.p, g: x.g, lv: d.lex?.get(x.w)?.lv || 0 }])).values()], same = [...mates, ...r.syn];
    res.innerHTML = `<div class="cin"><header class="dhead xhead"><p class="py">${esc(r.p)}</p><h1 lang="zh-CN">${esc(r.w)}</h1><p class="xmean">${esc(r.g)}</p><div class="dmeta">${lv(r.lv)}${say(read1(r.w, r.p), 'Listen')}</div></header>
      ${sec('The same idea', same.length && r.groups.length ? 'How they differ is set out below.' : r.syn.length ? 'Close, and each with its own use. Open one to see what is recorded for it.' : '', same)}
      ${sec('The opposite', '', r.ant)}
      ${sec('Built with the same character', '', r.family)}
      ${nothing ? `<p class="xnone">${r.family.length ? 'No word of the same idea and no opposite is recorded for this word yet.' : 'Nothing is recorded for this word yet.'}</p>` : ''}
      ${r.groups.map(group).join('')}
      <ul class="nodes dlinks"><li><a href="#cloud.pronunciation.${encodeURIComponent(r.w)}"><span><b>How do I say it correctly?</b></span>${icon('right')}</a></li></ul>
      <a class="btn wide xdict" href="#cloud.dictionary.${encodeURIComponent(r.w)}">Open ${esc(r.w)} in the Dictionary</a>
      </div>`;
  };
  paint();
}
export function explorerPage(rest = '') { let w = Array.isArray(rest) ? rest[0] || '' : String(rest || ''); try { w = decodeURIComponent(w); } catch {} return w ? word(w) : home(); }
