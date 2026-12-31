// Characters: write any character that has stroke data, five at a time or one you searched for.
// Match: pair words with meanings; the time is only a note beside it. Patterns: build a sentence around a grammar pattern.
import { stop, speak, read1 } from './audio.js';
import { sfx, sfxReset } from './sfx.js';
import { icon } from './icons.js';
import { isPunct } from './exercises.js';
import { $, $$, D, esc, seg, line, say, plain, loadTheme, loadStrokes } from './core.js';
import { T, keep, R, page, setRedraw, level, words, loading, failed, round, result, index, IX, known, plural, setKey, held, hold, byTopic } from './tools-kit.js';
import { onCamp, patterns } from './camp.js';
import { shuffle, draw, clock, lookUp } from './tools-level.js';
import { inkNow, followInk, HINT } from './ink.js';
import { build } from './tools-ear.js';

const seen = new Set();

/* ---------- characters ---------- */
const chars = () => {
  const lv = level(), all = Object.entries(IX.ch).map(([c, [n, l, p, w, wp]]) => ({ c, n, l, p, w, wp }));
  if (lv === 'me') { const mine = new Set(known().flatMap(w => [...w.w])), out = all.filter(x => mine.has(x.c)); if (out.length >= 5) return out; }
  const out = all.filter(x => lv === '3' ? x.l <= 3 : lv < 5 ? x.l === +lv : x.l >= 5);
  return out.length >= 5 ? out : all;
};
const about = x => `<p class="tchp">${esc(x.p)}</p><p class="tchw">${x.w === x.c ? '' : `as in <span lang="zh-CN">${esc(x.w)}</span>${D.dict[x.w] ? ', ' : ''}`}${esc((D.dict[x.w] || '').split('; ')[0])}</p>`;
const padHtml = '<div class="pad tpad"><svg class="grid" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0v100M0 50h100M0 0l100 100M100 0 0 100"/></svg><div class="tink"></div></div>';
// One pad. stage: 'watch' shows the strokes, 'trace' writes over the outline, 'memory' writes on an empty pad. Calls done(slips) when written.
async function pad(el, x, stage, done) {
  const t = R.n, box = $('.tink', el);
  const [{ default: HW }, ink] = await Promise.all([import('./hanzi-writer.js'), loadStrokes(x.n)]);
  if (t !== R.n || !box.isConnected) return null;
  const px = box.clientWidth; box.innerHTML = '';
  const hw = HW.create(box, x.c, { width: px, height: px, padding: px * .06, charDataLoader: (c, ok) => ok(ink[c]), showCharacter: false, showOutline: stage === 'trace', strokeColor: inkNow(), outlineColor: 'rgba(136,136,136,.3)', drawingColor: inkNow(), drawingWidth: 22, highlightColor: HINT, showHintAfterMisses: stage === 'trace' ? 1 : 2, markStrokeCorrectAfterMisses: 4, leniency: stage === 'trace' ? 2.1 : 1.8 });
  followInk(box, () => hw);
  const quiz = () => hw.quiz({ onComplete: d => done?.(d.totalMistakes) });
  const show = () => hw.animateCharacter({ onComplete: () => { if (stage !== 'watch' && box.isConnected) setTimeout(() => { if (box.isConnected) { hw.hideCharacter(); quiz(); } }, 500); } });
  if (stage === 'watch') show(); else quiz();
  return { show: () => { hw.cancelQuiz(); show(); }, again: () => { hw.cancelQuiz(); hw.hideCharacter({ duration: 0 }); if (stage === 'watch') show(); else quiz(); } };
}
const STAGES = [['watch', 'Watch'], ['trace', 'Trace'], ['memory', 'Memory']];
export async function writePage(id) {
  setRedraw(() => writePage(id));
  const c = id ? decodeURIComponent(id) : '';
  const box = page('twrite', 'Writing', '', c ? { back: '#tools.write', scope: false } : { right: `<button class="tseek" aria-label="Find a character" aria-expanded="false">${icon('search')}</button>` }), t = R.n; loading(box);
  try { await index(); } catch { if (t === R.n) failed(box, () => writePage(id)); return; }
  if (t !== R.n) return;
  if (c && IX.ch[c]) return oneChar(box, c);
  const pool = chars();
  box.innerHTML = `<label class="tfind"><span class="vh">Find a character</span>${icon('search')}<input type="search" id="tchq" placeholder="汉字, pinyin, English" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
    <div class="tfound" hidden></div><div class="tstage"></div>`;
  const entries = Object.entries(IX.ch).map(([w, v]) => ({ w, p: v[2], g: D.dict[w] || D.dict[v[3]] || '' }));
  $('#tchq', box).oninput = e => {
    const q = e.target.value, f = $('.tfound', box), hits = lookUp(q, entries, 24); f.hidden = !q.trim(); $('.tstage', box).hidden = !!q.trim();
    f.innerHTML = hits.length ? `<div class="tgridc">${hits.map(h => `<a href="#tools.write.${encodeURIComponent(h.w)}"><b lang="zh-CN">${esc(h.w)}</b><small>${esc(h.p)}</small></a>`).join('')}</div>` : `<p class="none">No character found.</p>`;
  };
  // the field is behind its icon in the title bar (css/tools.css)
  $('.tseek').onclick = e => { const b = e.currentTarget, on = b.getAttribute('aria-expanded') !== 'true', q = $('#tchq', box); b.setAttribute('aria-expanded', on); if (on) q.focus(); else if (q.value) { q.value = ''; q.dispatchEvent(new Event('input')); } };
  const stage = $('.tstage', box);
  const start = () => {
    const key = setKey('write'), qs = held(key)?.qs || draw(pool, 5, seen, x => 'c' + x.c); qs.forEach(x => seen.add('c' + x.c));
    stage.innerHTML = '<div class="tround"></div>';
    round($('.tround', stage), { tool: 'write', n: qs.length, set: { key, qs }, again: start, label: ok => ok ? 'Written' : 'Written, with help',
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
        draw1(); if (!i) speak(read1(x.c, x.p));
      } });
  };
  start();
}
function oneChar(box, c) {
  const [n, l, p, w, wp] = IX.ch[c], x = { c, n, l, p, w, wp }; let stage = T.mode.write || 'trace', ctl = null;
  box.innerHTML = `<div class="tchead"><b class="tchar" lang="zh-CN">${esc(c)}</b><div>${about(x)}<p class="tchw">${l <= 6 ? `HSK ${l}` : 'HSK 7 to 9'}</p></div>${say(read1(c, p))}</div>${seg('How to practice', 'tstg', STAGES, stage)}${padHtml}
    <div class="tpadrow"><button class="btn small tshowme">${icon('eye')}Show me</button><button class="btn small tredo">${icon('redo')}Again</button></div><p class="tres" aria-live="polite"></p>`;
  const go = async () => { $('.tres', box).textContent = ''; ctl = await pad(box, x, stage, slips => { sfx(slips < 4 ? 'right' : 'match'); $('.tres', box).textContent = slips ? `Written, with ${plural(slips, 'slip')}. Again makes it cleaner.` : 'Written without a slip.'; }); };
  $('[data-o=tstg]', box).onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.dataset.v === stage) return; stage = T.mode.write = b.dataset.v; keep(); go(); };
  $('.tshowme', box).onclick = () => ctl?.show(); $('.tredo', box).onclick = () => { $('.tres', box).textContent = ''; ctl?.again(); };
  go(); speak(read1(c, p));
}

/* ---------- match ---------- */
export async function matchPage() {
  setRedraw(matchPage);
  const box = page('tmatch', 'Match', '', { topic: byTopic }), t = R.n; loading(box);
  try { await index(); } catch { if (t === R.n) failed(box, matchPage); return; }
  if (t !== R.n) return;
  const pool = words().filter(w => w.g && [...w.w].length <= 4), BOARDS = 3, PAIRS = 5, key = 'match' + level();
  const start = () => {
    const at = setKey('match'), was = held(at), picked = was?.picked || []; if (!was) for (const w of draw(pool, pool.length, seen, w => 'm' + w.w)) { if (picked.length >= BOARDS * PAIRS) break; if (!picked.some(o => o.g === w.g || o.w === w.w)) picked.push({ w: w.w, g: w.g }); }
    picked.forEach(w => seen.add('m' + w.w));
    let b = was?.b || 0, t0 = 0, pen = was?.ms || 0, slips = was?.slips || 0, tick = 0;   // pen: seconds from before this visit to the page, and two for each slip
    const me = R.n; sfxReset('match');
    const now = () => pen + (t0 ? Date.now() - t0 : 0);
    const board = () => {
      const ws = picked.slice(b * PAIRS, b * PAIRS + PAIRS), left = shuffle(ws), right = shuffle(ws); let sel = null, open = ws.length;
      box.innerHTML = `<div class="tmhead"><p class="tcount num">Board ${b + 1} of ${BOARDS}</p><p class="tclock num" role="timer">${clock(now())}</p></div>
        <div class="tpairs"><div>${left.map(w => `<button class="tpl" lang="zh-CN" data-w="${esc(w.w)}">${esc(w.w)}</button>`).join('')}</div><div>${right.map(w => `<button class="tpr" data-w="${esc(w.w)}">${esc(w.g.split('; ')[0])}</button>`).join('')}</div></div>
        `;
      $('.tpairs', box).onclick = e => {
        const btn = e.target.closest('button'); if (!btn || btn.disabled) return;
        if (!t0) { t0 = Date.now(); clearInterval(tick); tick = setInterval(() => { const c = $('.tclock', box); if (me !== R.n || !c) return clearInterval(tick); c.textContent = clock(now()); }, 100); }
        if (!sel || sel.className === btn.className) { sel?.classList.remove('sel'); sel = btn; btn.classList.add('sel'); sfx('tap'); return; }
        const ok = sel.dataset.w === btn.dataset.w, a = sel, z = btn; sel = null; a.classList.remove('sel');
        if (ok) { [a, z].forEach(x => { x.disabled = true; x.classList.add('good'); }); sfx('match'); if (!--open) { b++; hold(at, { picked, b, slips, ms: now() }); setTimeout(() => { if (me !== R.n) return; if (b < BOARDS) board(); else end(); }, 350); } }
        else { pen += 2000; slips++; sfx('wrong'); [a, z].forEach(x => { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 420); }); }
      };
    };
    const end = () => {
      clearInterval(tick); hold(at); const ms = now(), old = T.best[key], best = !old || ms < old; if (best) { T.best[key] = ms; keep(); }
      result(box, { tool: 'match', right: BOARDS * PAIRS - Math.min(slips, BOARDS * PAIRS), total: BOARDS * PAIRS, again: start, big: `${BOARDS * PAIRS}<small>pairs</small>`, line: slips ? plural(slips, 'slip') : 'No slips', extra: `<p class="tavg num">${clock(ms)}${!old ? '' : best ? ', your fastest at this level' : `, your fastest is ${clock(old)}`}</p>` });
    };
    if (b < BOARDS) board(); else end();
  };
  if (pool.length < BOARDS * PAIRS) { box.innerHTML = '<p class="none">Too few words here for a game.</p>'; return; }
  start();
}

/* ---------- patterns ---------- */
export async function grammarPage() {
  setRedraw(grammarPage);
  const box = page('tgram', 'Patterns', '', { scope: false }), t = R.n; loading(box);
  const start = async () => {
    const me = R.n; loading(box); const key = onCamp() ? 'grammar|camp' : 'grammar'; let qs = held(key)?.qs || [];
    if (!qs.length) try {
      await index();
      if (onCamp()) qs = draw(patterns(), 6, seen, q => 'g' + q.g.p + q.s.e);
      else for (const n of shuffle(D.outline.map(o => o.n)).slice(0, 2)) {
        const th = await loadTheme(n), all = [];
        for (const u of th.units) for (const le of u.lessons) { const g = le.grammar; if (g?.ex?.length) { const ex = g.ex.filter(s => s.e && s.t.filter(w => !isPunct(w)).length <= 12); if (ex.length) all.push({ th: n, g, s: ex[Math.floor(Math.random() * ex.length)] }); } }
        qs.push(...draw(all, 3, seen, q => 'g' + q.g.p));
      }
    } catch { if (me === R.n) failed(box, grammarPage); return; }
    if (me !== R.n) return; qs.forEach(q => seen.add('g' + q.g.p + (onCamp() ? q.s.e : ''))); qs = held(key)?.qs || shuffle(qs).map(({ th, g, s }) => ({ th, g: { p: g.p, n: g.n }, s }));
    box.innerHTML = '<div class="tround"></div>';
    round($('.tround', box), { tool: 'grammar', n: qs.length, set: { key, qs }, again: start, ask: (i, el, answer) => {
      const q = qs[i];
      el.innerHTML = `<div class="tpat"><h2${/[a-z]{3}/.test(q.g.p) ? '' : ' lang="zh-CN"'}>${esc(q.g.p)}</h2><p>${esc(q.g.n)}</p><button class="tpmore">More</button></div><div class="tbuild"></div>`;
      const p = $('.tpat p', el), more = $('.tpmore', el); more.hidden = p.scrollHeight <= p.clientHeight + 1; more.onclick = () => { p.classList.add('whole'); more.hidden = true; };
      build(q, [], $('.tbuild', el), answer, { heard: false, task: 'Build it with the pattern' });
    } });
  };
  if (t === R.n) start();
}
