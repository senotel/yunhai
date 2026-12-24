// Characters: write any character that has stroke data, five at a time or one you searched for.
// Match: pair words with meanings against the clock. Patterns: build a sentence around a grammar pattern. Look up: find a word or a sentence.
import { state } from './store.js';
import { stop, speak } from './audio.js';
import { sfx, sfxReset } from './sfx.js';
import { icon } from './icons.js';
import { isPunct } from './exercises.js';
import { $, $$, D, esc, seg, line, say, plain, loadTheme, loadStrokes } from './core.js';
import { T, keep, R, page, setRedraw, level, words, loading, failed, round, result, index, IX, reveal, known, plural, gradedAll } from './tools-kit.js';
import { shuffle, draw, clock, lookUp } from './tools-level.js';
import { build } from './tools-ear.js';

const seen = new Set();

/* ---------- characters ---------- */
const chars = () => {
  const lv = level(), all = Object.entries(IX.ch).map(([c, [n, l, p, w, wp]]) => ({ c, n, l, p, w, wp }));
  if (lv === 'me') { const mine = new Set(known().flatMap(w => [...w.w])), out = all.filter(x => mine.has(x.c)); if (out.length >= 5) return out; }
  const out = all.filter(x => lv === '3' ? x.l <= 3 : lv === '4' ? x.l === 4 : x.l >= 5);
  return out.length >= 5 ? out : all;
};
const about = x => `<p class="tchp">${esc(x.p)}</p><p class="tchw">as in <span lang="zh-CN">${esc(x.w)}</span>${D.dict[x.w] ? `, ${esc(D.dict[x.w].split('; ')[0])}` : ''}</p>`;
const padHtml = '<div class="pad tpad"><svg class="grid" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0v100M0 50h100M0 0l100 100M100 0 0 100"/></svg><div class="tink"></div></div>';
// One pad. stage: 'watch' shows the strokes, 'trace' writes over the outline, 'memory' writes on an empty pad. Calls done(slips) when written.
async function pad(el, x, stage, done) {
  const t = R.n, box = $('.tink', el);
  const [{ default: HW }, ink] = await Promise.all([import('./hanzi-writer.js'), loadStrokes(x.n)]);
  if (t !== R.n || !box.isConnected) return null;
  const dark = getComputedStyle(document.body).color, px = box.clientWidth; box.innerHTML = '';
  const hw = HW.create(box, x.c, { width: px, height: px, padding: px * .06, charDataLoader: (c, ok) => ok(ink[c]), showCharacter: false, showOutline: stage === 'trace', strokeColor: dark, outlineColor: 'rgba(136,136,136,.3)', drawingColor: dark, drawingWidth: 22, highlightColor: '#ba163f', showHintAfterMisses: stage === 'trace' ? 1 : 3, leniency: stage === 'trace' ? 1.6 : 1.35 });
  const quiz = () => hw.quiz({ onComplete: d => done?.(d.totalMistakes) });
  const show = () => hw.animateCharacter({ onComplete: () => { if (stage !== 'watch' && box.isConnected) setTimeout(() => { if (box.isConnected) { hw.hideCharacter(); quiz(); } }, 500); } });
  if (stage === 'watch') show(); else quiz();
  return { show: () => { hw.cancelQuiz(); show(); }, again: () => { hw.cancelQuiz(); hw.hideCharacter({ duration: 0 }); if (stage === 'watch') show(); else quiz(); } };
}
const STAGES = [['watch', 'Watch'], ['trace', 'Trace'], ['memory', 'From memory']];
export async function writePage(id) {
  setRedraw(() => writePage(id));
  const c = id ? decodeURIComponent(id) : '';
  const box = page('twrite', 'Characters', '', c ? { back: '#tools.write', scope: false } : {}), t = R.n; loading(box);
  try { await index(); } catch { if (t === R.n) failed(box, () => writePage(id)); return; }
  if (t !== R.n) return;
  if (c && IX.ch[c]) return oneChar(box, c);
  const pool = chars();
  box.innerHTML = `<label class="tfind"><span class="vh">Find a character</span>${icon('search')}<input type="search" id="tchq" placeholder="Any character, pinyin or meaning" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
    <div class="tfound" hidden></div><div class="tstage"></div>`;
  const entries = Object.entries(IX.ch).map(([w, v]) => ({ w, p: v[2], g: D.dict[w] || D.dict[v[3]] || '' }));
  $('#tchq', box).oninput = e => {
    const q = e.target.value, f = $('.tfound', box), hits = lookUp(q, entries, 24); f.hidden = !q.trim(); $('.tstage', box).hidden = !!q.trim();
    f.innerHTML = hits.length ? `<div class="tgridc">${hits.map(h => `<a href="#tools.write.${encodeURIComponent(h.w)}"><b lang="zh-CN">${esc(h.w)}</b><small>${esc(h.p)}</small></a>`).join('')}</div>` : `<p class="none">No character with stroke data matches. ${plural(entries.length, 'character')} can be written here.</p>`;
  };
  const stage = $('.tstage', box);
  const start = () => {
    const N = 5, qs = draw(pool, N, seen, x => 'c' + x.c); qs.forEach(x => seen.add('c' + x.c));
    stage.innerHTML = '<div class="tround"></div>';
    round($('.tround', stage), { tool: 'write', n: N, again: start, label: ok => ok ? 'Written' : 'Written, with help',
      ask: (i, el, answer) => {
        const x = qs[i]; let ph = 0, ctl = null;
        const draw1 = async () => {
          el.innerHTML = `<h2 class="task">${ph ? 'Now from memory' : 'Trace it'}</h2><div class="tchead">${ph ? '' : `<b class="tchar" lang="zh-CN">${esc(x.c)}</b>`}<div>${about(x)}</div>${say(x.c)}</div>${padHtml}
            <div class="tpadrow"><button class="btn small tshowme">${icon('eye')}Show me</button><button class="btn small tredo">${icon('redo')}Start again</button></div>`;
          ctl = await pad(el, x, ph ? 'memory' : 'trace', slips => {
            if (!ph) { ph = 1; sfx('match'); return setTimeout(() => el.isConnected && draw1(), 500); }
            $('.tpadrow', el).hidden = true;
            answer(slips < 4, `<div class="trev"><div><p class="tword"><b lang="zh-CN">${esc(x.c)}</b><span>${esc(x.p)}</span></p><p class="en">${slips ? plural(slips, 'slip') : 'No slips'} from memory.</p></div><a class="btn small" href="#tools.write.${encodeURIComponent(x.c)}">More of this one</a></div>`);
          });
          $('.tshowme', el).onclick = () => ctl?.show(); $('.tredo', el).onclick = () => ctl?.again();
        };
        draw1(); if (!i) speak(x.c);
      } });
  };
  start();
}
function oneChar(box, c) {
  const [n, l, p, w, wp] = IX.ch[c], x = { c, n, l, p, w, wp }; let stage = T.mode.write || 'trace', ctl = null;
  box.innerHTML = `<div class="tchead"><b class="tchar" lang="zh-CN">${esc(c)}</b><div>${about(x)}<p class="tchw">${l <= 6 ? `HSK ${l}` : 'HSK 7 to 9'}</p></div>${say(c)}</div>${seg('How to practise', 'tstg', STAGES, stage)}${padHtml}
    <div class="tpadrow"><button class="btn small tshowme">${icon('eye')}Show me</button><button class="btn small tredo">${icon('redo')}Again</button></div><p class="tres" aria-live="polite"></p>`;
  const go = async () => { $('.tres', box).textContent = ''; ctl = await pad(box, x, stage, slips => { sfx(slips < 4 ? 'right' : 'match'); $('.tres', box).textContent = slips ? `Written, with ${plural(slips, 'slip')}. Again makes it cleaner.` : 'Written without a slip.'; }); };
  $('[data-o=tstg]', box).onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.dataset.v === stage) return; stage = T.mode.write = b.dataset.v; keep(); go(); };
  $('.tshowme', box).onclick = () => ctl?.show(); $('.tredo', box).onclick = () => { $('.tres', box).textContent = ''; ctl?.again(); };
  go(); speak(c);
}

/* ---------- match ---------- */
export async function matchPage() {
  setRedraw(matchPage);
  const box = page('tmatch', 'Match', '', { topic: true }), t = R.n; loading(box);
  try { await index(); } catch { if (t === R.n) failed(box, matchPage); return; }
  if (t !== R.n) return;
  const pool = words().filter(w => w.g && [...w.w].length <= 4), BOARDS = 3, PAIRS = 5, key = 'match' + level();
  const start = () => {
    const picked = []; for (const w of draw(pool, pool.length, seen, w => 'm' + w.w)) { if (picked.length >= BOARDS * PAIRS) break; if (!picked.some(o => o.g === w.g || o.w === w.w)) picked.push(w); }
    picked.forEach(w => seen.add('m' + w.w));
    let b = 0, t0 = 0, pen = 0, slips = 0, tick = 0; const me = R.n; sfxReset('match');
    const now = () => t0 ? Date.now() - t0 + pen : 0;
    const board = () => {
      const ws = picked.slice(b * PAIRS, b * PAIRS + PAIRS), left = shuffle(ws), right = shuffle(ws); let sel = null, open = ws.length;
      box.innerHTML = `<div class="tmhead"><p class="tclock num" role="timer">${clock(now())}</p><p class="tcount num">Board ${b + 1} of ${BOARDS}${T.best[key] ? ` · best ${clock(T.best[key])}` : ''}</p></div>
        <div class="tpairs"><div>${left.map(w => `<button class="tpl" lang="zh-CN" data-w="${esc(w.w)}">${esc(w.w)}</button>`).join('')}</div><div>${right.map(w => `<button class="tpr" data-w="${esc(w.w)}">${esc(w.g.split('; ')[0])}</button>`).join('')}</div></div>
        <p class="fine tfoot">The clock starts with your first tap. A wrong pair costs two seconds.</p>`;
      $('.tpairs', box).onclick = e => {
        const btn = e.target.closest('button'); if (!btn || btn.disabled) return;
        if (!t0) { t0 = Date.now(); clearInterval(tick); tick = setInterval(() => { const c = $('.tclock', box); if (me !== R.n || !c) return clearInterval(tick); c.textContent = clock(now()); }, 100); }
        if (!sel || sel.className === btn.className) { sel?.classList.remove('sel'); sel = btn; btn.classList.add('sel'); sfx('tap'); return; }
        const ok = sel.dataset.w === btn.dataset.w, a = sel, z = btn; sel = null; a.classList.remove('sel');
        if (ok) { [a, z].forEach(x => { x.disabled = true; x.classList.add('good'); }); sfx('match'); if (!--open) { b++; setTimeout(() => { if (me !== R.n) return; if (b < BOARDS) board(); else end(); }, 350); } }
        else { pen += 2000; slips++; sfx('wrong'); [a, z].forEach(x => { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 420); }); }
      };
    };
    const end = () => {
      clearInterval(tick); const ms = now(), old = T.best[key], best = !old || ms < old; if (best) { T.best[key] = ms; keep(); }
      result(box, { tool: 'match', right: BOARDS * PAIRS - Math.min(slips, BOARDS * PAIRS), total: BOARDS * PAIRS, again: start, big: clock(ms), line: `${BOARDS * PAIRS} pairs${slips ? `, ${plural(slips, 'wrong pair')}` : ', none wrong'}. ${best ? (old ? 'Your best time at this level.' : 'That is the time to beat.') : `Your best is ${clock(old)}.`}` });
    };
    board();
  };
  if (pool.length < BOARDS * PAIRS) { box.innerHTML = '<p class="none">Too few words here for a game.</p>'; return; }
  start();
}

/* ---------- patterns ---------- */
export async function grammarPage() {
  setRedraw(grammarPage);
  const box = page('tgram', 'Patterns', '', { scope: false }), t = R.n; loading(box);
  const start = async () => {
    const me = R.n; loading(box);
    let qs = [];
    try {
      await index();
      for (const n of shuffle(D.outline.map(o => o.n)).slice(0, 2)) {
        const th = await loadTheme(n), all = [];
        for (const u of th.units) for (const le of u.lessons) { const g = le.grammar; if (g?.ex?.length) { const ex = g.ex.filter(s => s.e && s.t.filter(w => !isPunct(w)).length <= 12); if (ex.length) all.push({ th: n, g, s: ex[Math.floor(Math.random() * ex.length)] }); } }
        qs.push(...draw(all, 3, seen, q => 'g' + q.g.p));
      }
    } catch { if (me === R.n) failed(box, grammarPage); return; }
    if (me !== R.n) return; qs.forEach(q => seen.add('g' + q.g.p)); qs = shuffle(qs);
    box.innerHTML = '<div class="tround"></div>';
    round($('.tround', box), { tool: 'grammar', n: qs.length, again: start, ask: (i, el, answer) => {
      const q = qs[i];
      el.innerHTML = `<div class="tpat"><h2 lang="zh-CN">${esc(q.g.p)}</h2><p>${esc(q.g.n)}</p></div><div class="tbuild"></div>`;
      build(q, [], $('.tbuild', el), answer, { heard: false, task: 'Build it with the pattern' });
    } });
  };
  if (t === R.n) start();
}

/* ---------- look up ---------- */
let book = null;
function entries() {
  if (book) return book;
  const py = {}, lv = IX.map;
  for (const w of D.words) { py[w.w] ||= w.p; if (w.s) w.s.t.forEach((x, i) => { if (w.s.p[i]) py[x] ||= w.s.p[i]; }); }
  for (const [w, p] of IX.w) py[w] ||= p;
  for (const [c, v] of Object.entries(IX.ch)) py[c] ||= v[2];
  return book = Object.keys(D.senses).map(w => ({ w, p: py[w] || '', g: D.dict[w] || '', l: lv[w] ?? 0 }));
}
const tag = l => l ? `<em class="tlvl num">${l >= 7 ? 'HSK 7+' : 'HSK ' + l}</em>` : '';
export async function findPage() {
  setRedraw(findPage);
  const box = page('tfindp', 'Look up', '', { scope: false }), t = R.n; loading(box);
  try { await index(); } catch { if (t === R.n) failed(box, findPage); return; }
  if (t !== R.n) return;
  const all = entries();
  box.innerHTML = `<label class="tfind"><span class="vh">Look up</span>${icon('search')}<input type="search" id="tq" placeholder="Chinese, pinyin or English" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
    <div class="tfound"></div>`;
  const f = $('.tfound', box), q0 = T.q || '';
  const idle = () => { const ex = shuffle(D.words.filter(w => !w.own)).slice(0, 6); f.innerHTML = `<p class="tlead">${plural(all.length, 'word')} from the course and its sentences, each with a sentence that uses it. Try one:</p><div class="tchips">${ex.map(w => `<button class="tchip" lang="zh-CN" data-q="${esc(w.w)}">${esc(w.w)}</button>`).join('')}<button class="tchip" data-q="hug">hug</button><button class="tchip" data-q="yinyue">yinyue</button></div>`; };
  const show = q => {
    T.q = q; if (!q.trim()) return idle();
    const hits = lookUp(q, all, 30), zh = /[\u4e00-\u9fff]{2,}/.test(q.trim());
    const sents = zh ? D.words.filter(w => w.s && plain(w.s).includes(q.trim())).slice(0, 5) : [];
    f.innerHTML = (hits.length ? `<ul class="nodes tdict">${hits.map(h => `<li><button data-w="${esc(h.w)}" aria-expanded="false"><span><b lang="zh-CN">${esc(h.w)}</b> <i>${esc(h.p)}</i><small>${esc(h.g)}</small></span>${tag(h.l)}</button></li>`).join('')}</ul>` : '')
      + (sents.length ? `<h3>In sentences</h3><div class="card tsays">${sents.map(w => `<div class="tp">${reveal(w.s).replace('class="trev"', 'class="trev flat"')}</div>`).join('')}</div>` : '')
      || `<p class="none">Nothing found for “${esc(q.trim())}”. The look-up knows the course’s words and the words of its sentences, not every word of Chinese.</p>`;
  };
  $('#tq', box).value = q0; show(q0);
  $('#tq', box).oninput = e => show(e.target.value);
  f.onclick = e => {
    const chip = e.target.closest('.tchip'); if (chip) { $('#tq', box).value = chip.dataset.q; return show(chip.dataset.q); }
    const b = e.target.closest('.tdict button'); if (!b) return;
    const li = b.parentNode, w = b.dataset.w, was = b.getAttribute('aria-expanded') === 'true';
    $$('.tdict .tmore', f).forEach(x => x.remove()); $$('.tdict [aria-expanded=true]', f).forEach(x => x.setAttribute('aria-expanded', 'false'));
    if (was) return;
    b.setAttribute('aria-expanded', 'true'); speak(w);
    const d = D.senses[w], senses = typeof d === 'string' ? [d] : d.map(x => typeof x === 'string' ? x : `${x[1]} (${x[0]})`), cw = D.byWord[w];
    const ex = [cw?.s, ...D.words.filter(o => o.s && o !== cw && o.s.t.includes(w)).slice(0, 2).map(o => o.s)].filter(Boolean).slice(0, 3);
    li.insertAdjacentHTML('beforeend', `<div class="tmore">${senses.length > 1 ? `<ol>${senses.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}<div class="tex">${ex.map(s => reveal(s)).join('')}</div>${cw ? `<p class="fine">Taught in chapter ${D.unit[cw.u].i + 1}${state.cards[cw.k] ? ', and you have met it' : ''}.</p>` : ''}</div>`);
    // easier words live in the graded sentences: fetch them when the course's own have none
    if (!ex.length) gradedAll().then(all => { const box = $('.tex', li); if (!box) return; const got = all.filter(o => o.s.t.includes(w)).slice(0, 3); box.innerHTML = got.map(o => reveal(o.s)).join('') || '<p class="en">No sentence with this word here.</p>'; }, () => {});
  };
}
