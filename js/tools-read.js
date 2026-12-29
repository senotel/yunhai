// Reading: eight short stories for HSK 1 (data/stories.json, voices in tools/stories.py) and the course's 96, open from the first day, easiest first for the chosen level. Tap a word, listen along, answer the questions.
// Going to China: the practical guide (content/guide.json, sources in docs/guide-sources.md).
import { state } from './store.js';
import { stop, loadVoice, warm } from './audio.js';
import { icon } from './icons.js';
import { isPunct } from './exercises.js';
import { $, $$, D, esc, line, say, plain, thumb, photo, loadTheme, seg, main } from './core.js';
import { T, keep, R, turn, wait, page, setRedraw, level, levels, hear, loading, failed, round, index, IX, held } from './tools-kit.js';
import { LEVELS } from './tools-level.js';

/* ---------- reading ---------- */
const COL = { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 }, mins = n => `${Math.max(1, Math.round(n / 110))} min`, FEW = 6; let whole = false;   // whole: every story is listed, until another level or topic is chosen
// HSK 1's own stories. In a line, `who` says it; a name written like a word (高兴) is told apart by its pinyin's capitals.
const VOICE = 19; let short = null;
const shorts = () => short ||= fetch('data/stories.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { for (const [w, [p, g]] of Object.entries(d.names)) D.names[w + p] = g; return d.stories; }).catch(e => { short = null; throw e; });
// The levels here always begin with HSK 1, also for someone further on, whose other tools begin at HSK 3: that choice is this page's own (T.rl).
const rung = () => T.rl && !levels().includes('1') ? '1' : level();
const rungs = () => { const ls = ['1', ...levels().filter(v => v !== '1')]; return `<div class="tscope">${seg('Level', 'trl', LEVELS.filter(([v]) => ls.includes(v)), rung())}</div>`; };
main.addEventListener('click', e => {
  const v = e.target.closest('[data-o=trl] [data-v]')?.dataset.v; if (!v || v === rung()) return;
  if (v === '1' && !levels().includes('1')) T.rl = '1'; else { T.rl = ''; T.lv = v; }
  whole = false; keep(); const t = R.n; setTimeout(() => { if (t === R.n) readPage(); }, 160);   // the thumb glides first
});
const item = (id, pic, title, small) => `<li><a href="#tools.read.${id}">${pic}<span><b>${esc(title)}</b>${small}</span>${T.read[id] != null ? `<em>${icon('check')}</em>` : icon('right')}</a></li>`;
export async function readPage(id) {
  if (id && D.unit[id]) return story(D.unit[id]);
  if (/^r\d+$/.test(id || '')) return story({ id, short: true, th: VOICE });
  setRedraw(readPage);
  const box = page('tread', 'Reading', '', { topic: true, scope: rungs() }), t = R.n; loading(box); let own;
  try { [own] = await Promise.all([shorts(), index()]); } catch { if (t === R.n) failed(box, readPage); return; }
  if (t !== R.n) return;
  const lv = rung(), col = COL[lv], mine = +T.topic ? D.units.filter(u => u.th === +T.topic) : D.units;
  const list = col == null ? [...mine] : [...mine].sort((a, b) => IX.st[b.id][col] - IX.st[a.id][col] || a.i - b.i);
  const rows = [...(lv === '1' && !+T.topic ? own.map((s, i) => ({ id: s.id, pic: `<i class="sq num">${i + 1}</i>`, name: s.en, zh: s.zh, fact: mins(s.p.reduce((a, p) => a + p.t.filter(w => !isPunct(w)).length, 0)) })) : []),
    ...list.map(u => ({ id: u.id, pic: thumb(u.pic), big: u, name: u.story, fact: `Chapter ${u.i + 1} · ${mins(IX.st[u.id][3])}` }))];
  // the first one not read yet stands on top with its button; the rest are a list, a few of them at first
  const next = rows.find(x => T.read[x.id] == null), rest = rows.filter(x => x !== next), line = x => item(x.id, x.pic, x.name, x.zh ? `<small lang="zh-CN">${esc(x.zh)}</small>` : `<small>${x.fact}</small>`);
  const draw = () => {
    $('.tlib', box).innerHTML = (whole ? rest : rest.slice(0, FEW)).map(line).join(''); $('.tpall', box).hidden = whole || rest.length <= FEW;
  };
  box.innerHTML = `${next ? `<section class="tpick">${next.big ? photo(next.big.pic) : ''}<h2>${esc(next.name)}</h2><p${next.zh ? ' lang="zh-CN"' : ''}>${next.zh ? esc(next.zh) : next.fact}</p><a class="btn main" href="#tools.read.${next.id}">Read</a></section>` : ''}<ul class="nodes tlib"></ul><button class="btn wide tpall">Show all ${rows.length}</button>`;
  { const u = next?.big; if (u?.th) loadTheme(u.th).catch(() => {}); }
  $('.tpall', box).onclick = () => { whole = true; draw(); }; draw();
}
async function story(u) {
  setRedraw(() => story(u));
  const box = page('tread tstory', 'Reading', '', { back: '#tools.read', scope: false }), t = R.n; loading(box, 'Opening the story');
  let st; try { st = u.short ? (await Promise.all([shorts(), loadVoice(VOICE)]))[0].find(x => x.id === u.id) : (await Promise.all([loadTheme(u.th), index()]))[0].units.find(x => x.id === u.id)?.story; } catch { if (t === R.n) failed(box, () => story(u)); return; }
  if (t !== R.n) return;
  if (!st?.p) { box.innerHTML = '<p class="none">This story is not available.</p>'; return; }
  if (u.short) warm(u.id);
  const said = p => plain(p) + (u.short ? '|' + (p.who || '') : '');   // who says it: 你好！ has a recording by each of them
  const n = st.p.reduce((a, p) => a + p.t.filter(w => !isPunct(w)).length, 0);
  box.innerHTML = `${st.pic ? photo(st.pic, '', 'tpic') : ''}<h2 class="ttitle">${esc(st.en)}<span lang="zh-CN">${esc(st.zh || '')}</span></h2><p class="tby">${u.short ? 'HSK 1' : `Chapter ${u.i + 1}`} · ${n} words · ${mins(n)}</p>
    <div class="trow tall"><button class="btn small tplayall">${icon('play')}<span>Listen along</span></button><button class="btn small ten" aria-pressed="false">English</button></div>
    <div class="tbody">${st.p.map((p, i) => `<div class="tp" data-i="${i}"><div>${p.who ? `<small class="twho" lang="zh-CN">${esc(p.who)}</small>` : ''}${line(p, { mark: -1 })}<p class="en" hidden>${esc(p.e)}</p></div>${say(said(p))}</div>`).join('')}</div>
    ${st.qs?.length ? `<h3>Did you follow it?</h3><div class="card tqs"><div class="tround"></div></div>` : ''}`;
  $('.ten', box).onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); $$('.tbody .en', box).forEach(x => { x.hidden = !on; }); };
  let going = 0;
  const idle = b => { going = 0; $('span', b).textContent = 'Listen along'; b.firstElementChild.outerHTML = icon('play'); $$('.tp.on', box).forEach(x => x.classList.remove('on')); };
  $('.tplayall', box).onclick = async e => {
    const b = e.currentTarget; if (going) { stop(); return idle(b); }
    const me = going = Date.now(); $('span', b).textContent = 'Stop'; b.firstElementChild.outerHTML = icon('pause');
    for (let i = 0; i < st.p.length && me === going && t === R.n; i++) {
      const el = $(`.tp[data-i="${i}"]`, box); if (!el) return; $$('.tp.on', box).forEach(x => x.classList.remove('on')); el.classList.add('on');
      el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
      await hear(said(st.p[i]), u.th); if (me === going) await wait(450);
    }
    if (me === going && b.isConnected) idle(b);
  };
  if (!st.qs?.length) { T.read[u.id] = 0; keep(); return; }
  const start = () => round($('.tround', box) || (() => { $('.tqs', box).innerHTML = '<div class="tround"></div>'; return $('.tround', box); })(), {
    tool: 'read', n: st.qs.length, set: { key: 'read|' + u.id }, again: start, still: true,
    done: marks => { T.read[u.id] = Math.max(T.read[u.id] || 0, marks.filter(Boolean).length); keep(); return `<a class="btn wide tmore" href="#tools.read" data-back>Another story</a>`; },
    ask: (i, el, answer) => {
      const q = st.qs[i];
      el.innerHTML = `<h2 class="task" lang="zh-CN">${esc(q.q)}</h2><div class="opts" role="radiogroup">${q.o.map((o, j) => `<button role="radio" aria-checked="false" lang="zh-CN" data-j="${j}">${esc(o)}</button>`).join('')}</div>`;
      $('.opts', el).onclick = e => {
        const b = e.target.closest('button'); if (!b || el.dataset.done) return; el.dataset.done = 1;
        $$('.opts button', el).forEach((o, j) => { o.disabled = true; if (j === q.a) o.classList.add('good'); else if (o === b) o.classList.add('bad'); });
        answer(+b.dataset.j === q.a, u.short ? `<p class="tfix">${esc(q.why)}</p>` : +b.dataset.j === q.a ? '' : `<p class="tfix">The story says: <span lang="zh-CN">${esc(q.o[q.a])}</span></p>`);
      };
    }
  });
  start();
}

/* ---------- going to China ---------- */
let guide = null;
const getGuide = () => guide ||= fetch('content/guide.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { guide = null; throw e; });
const sent = ([z, p, e, m]) => { const t = z.split(' '), py = p.split(' '); let j = 0; return { t, p: t.map(x => isPunct(x) ? '' : py[j++] || ''), e, m }; };
const GBd = k => new Date(k + 'T12:00').toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
export async function chinaPage(id) {
  setRedraw(() => chinaPage(id));
  const box = page('tguide', 'Going to China', '', { back: id ? '#tools.china' : '#cloud', scope: false }), t = R.n; loading(box, 'Opening the guide');
  let g; try { g = await getGuide(); } catch { if (t === R.n) failed(box, () => chinaPage(id)); return; }
  if (t !== R.n) return; const s = g.sections.find(x => x.id === id);
  if (!s) { box.innerHTML = `<ul class="nodes tlib">${g.sections.map((x, i) => `<li><a href="#tools.china.${x.id}"><i class="sq num">${i + 1}</i><span><b>${esc(x.t)}</b></span>${icon('right')}</a></li>`).join('')}</ul>
    <p class="fine tfoot">Checked ${GBd(g.checked)}. Entry, payment and phone rules change: confirm them before you book.</p>`; return; }
  const i = g.sections.indexOf(s), nx = g.sections[i + 1];
  box.innerHTML = `<h2 class="ttitle">${esc(s.t)}</h2><p class="tlead">${esc(s.lead)}</p>
    <div class="titems">${s.items.map(it => `<section class="card"><h3>${esc(it.h)}</h3><p>${esc(it.p)}</p>${it.often || it.checked ? `<p class="toften">${icon('clock')}${it.checked ? `Checked ${GBd(it.checked)}. ` : ''}${it.often ? 'Changes often. Check before you book.' : ''}</p>` : ''}</section>`).join('')}</div>
    ${s.say?.length ? `<h3>Useful to say</h3><div class="card tsays">${s.say.map(x => { const o = sent(x); return `<div class="tp"><div>${line(o, { mark: -1 })}<p class="en">${esc(o.e)}</p></div>${say(plain(o))}</div>`; }).join('')}</div>` : ''}
    ${nx ? `<a class="btn wide tnextsec" href="#tools.china.${nx.id}">Next: ${esc(nx.t)}${icon('right')}</a>` : ''}
    <p class="fine tfoot">Checked ${GBd(g.checked)}.</p>`;
}
