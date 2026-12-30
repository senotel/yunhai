// Cloud's Explorer: for a word, the words beside it. How near-synonyms differ in use (hand-written, with an example each),
// first of all; then words close in meaning, opposites, and words built with the same character. What is not recorded is not shown.
import { stop, read1 } from './audio.js';
import { icon } from './icons.js';
import { top, tuck } from './ui.js';
import { $, main, esc, say, hidePop } from './core.js';
import { quick } from './dictionary.js';
import { loadLex, levelName } from './cloud-lex.js';
import { explore, find, groupsByLevel } from './cloud-explore.js';
import { zline, lv } from './cloud-ui.js';
import { duo, seek } from './cloud-dict.js';
import { course } from './camp.js';

let DATA = null, P = null;
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
export const load = () => DATA ? Promise.resolve(DATA) : P || (P = Promise.all([get('data/cloud-explorer.json'), get('data/cloud-rel.json').catch(() => ({ syn: {}, ant: {} })), loadLex().catch(() => null)])
  .then(([ex, rel, lex]) => DATA = { ex, rel, lex }, e => { P = null; throw e; }));
const href = w => '#cloud.explorer.' + encodeURIComponent(w);
const ui = { q: '' };
const fail = again => { $('.xres').innerHTML = '<div class="card tfail"><p>The Explorer did not load. Check your connection.</p><button class="btn main small">Try again</button></div>'; $('.xres button').onclick = again; };
const row = x => `<li><a class="go" href="${href(x.w)}"><span class="wz"><span class="face" lang="zh-CN"><small>${esc(x.p)}</small><b>${esc(x.w)}</b></span></span><span class="g">${esc(x.g)}</span>${lv(x.lv < 8 ? x.lv : 0)}</a></li>`;

const sets = gs => `<ul class="nodes xsets">${gs.map(g => `<li><a href="${href(g.w[0].w)}"><span lang="zh-CN">${g.w.map(x => `<b>${esc(x.w)}</b>`).join('')}</span><em>${apart(g.w).map((x, i, a) => `<i>${esc(x)}${i < a.length - 1 ? ' ·&nbsp;' : ''}</i>`).join('')}</em>${icon('right')}</a></li>`).join('')}</ul>`;

// every comparison of one level
function level(n) {
  main.innerHTML = `<div class="page subp cl tin cdict cex">${top(levelName(n), { back: '#cloud.explorer' })}<div class="xres"></div></div>`;
  const paint = () => load().then(d => { const b = $('.xres'); if (b) b.innerHTML = sets(groupsByLevel(d).find(x => x[0] === n)?.[1] || []); }, () => $('.xres') && fail(paint));
  paint();
}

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
      // a few of the learner's own level (or the nearest there is); every level has its page behind its row
      const all = groupsByLevel(d), me = course().level, near = [...all].sort((a, b) => Math.abs(a[0] - me) - Math.abs(b[0] - me))[0];
      res.innerHTML = `<h3>Often confused</h3>${sets(near[1].slice(0, 5))}
        <h3>Browse by level</h3><ul class="nodes dlv">${all.map(([n, gs]) => `<li><a href="#cloud.explorer.lv${n}"><span><b>${levelName(n)}</b></span><em class="n">${gs.length}</em>${icon('right')}</a></li>`).join('')}</ul>`;
      return;
    }
    const hits = find(q, d);
    res.innerHTML = hits.length ? `<ul class="nodes wl dhits">${hits.map(row).join('')}</ul>`
      : `<div class="blank">${icon('search')}<h2>Nothing recorded for “${esc(q)}” yet</h2><p>The Explorer shows a word once it has neighbors to compare.</p><a class="btn" href="#cloud.dictionary">Look it up in the Dictionary</a></div>`;
    const up = $('.blank .btn', res); if (up) up.onclick = () => seek(q);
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
    const r = explore(w, d), rows = l => `<ul class="nodes wl">${l.map(row).join('')}</ul>`, few = l => l.length > 5 ? 4 : 5,   // never a button for a single word
      sec = (title, l) => l.length ? `<h3>${title}</h3>${rows(l.slice(0, few(l)))}${l.length > few(l) ? tuck(`${l.length - 4} more`, rows(l.slice(4)), 'dmo') : ''}` : '';
    const group = g => `<section class="xgroup"><h3>How they differ</h3><div class="xpane"><p class="xtip">${esc(g.tip)}</p>
      ${g.w.map(x => `<article class="xw${x.w === r.w ? ' on' : ''}"><header><span class="face" lang="zh-CN"><small>${esc(x.p)}</small><b>${esc(x.w)}</b></span><span class="xg">${esc(x.g)}</span>${x.w === r.w ? '' : `<a class="ib" href="${href(x.w)}" aria-label="Explore ${esc(x.w)}">${icon('right')}</a>`}</header>
        <p class="xu">${esc(x.u)}</p><div class="dsent"><div>${zline(x.x.t, x.x.p, { cls: 'm', mark: x.x.i >= 0 ? [x.x.i] : [] })}<p class="en">${esc(x.x.e)}</p></div>${say(x.x.t.join(''), 'Listen')}</div></article>`).join('')}</div></section>`;
    const nothing = !r.groups.length && !r.syn.length && !r.ant.length;
    res.innerHTML = `<div class="cin"><header class="dhead xhead"><p class="py">${esc(r.p)}</p><h1 lang="zh-CN">${esc(r.w)}</h1><p class="xmean">${esc(r.g)}</p><div class="dmeta">${lv(r.lv)}${say(read1(r.w, r.p), 'Listen')}</div></header>
      ${r.groups.map(group).join('')}
      ${sec('The same idea', r.syn)}
      ${sec('The opposite', r.ant)}
      ${sec('Built with the same character', r.family)}
      ${nothing && !r.family.length ? '<p class="xnone">Nothing is recorded for this word yet.</p>' : ''}
      ${duo([['dictionary.' + encodeURIComponent(r.w), 'book', 'Dictionary'], ['pronunciation.' + encodeURIComponent(r.w), 'speaking', 'Say it']], 'last')}
      </div>`;
  };
  paint();
}
export function explorerPage(rest = '') { let w = Array.isArray(rest) ? rest[0] || '' : String(rest || ''); try { w = decodeURIComponent(w); } catch {} return /^lv\d$/.test(w) ? level(+w[2]) : w ? word(w) : home(); }
