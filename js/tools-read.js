// Reading: all 96 stories, open from the first day, easiest first for the chosen level. Tap a word, listen along, answer the questions.
// Going to China: the practical guide (content/guide.json, sources in docs/guide-sources.md).
import { state } from './store.js';
import { stop } from './audio.js';
import { icon } from './icons.js';
import { isPunct } from './exercises.js';
import { $, $$, D, esc, line, say, plain, thumb, photo, loadTheme } from './core.js';
import { T, keep, R, turn, wait, page, setRedraw, level, hear, loading, failed, round, index, IX, plural } from './tools-kit.js';

/* ---------- reading ---------- */
const COL = { 3: 0, 4: 1, 5: 2 }, UPTO = { 3: 'HSK 1 to 3', 4: 'HSK 1 to 4', 5: 'HSK 1 to 5' };
export async function readPage(id) {
  if (id && D.unit[id]) return story(D.unit[id]);
  setRedraw(readPage);
  const box = page('tread', 'Reading', '', { topic: true }), t = R.n; loading(box);
  try { await index(); } catch { if (t === R.n) failed(box, readPage); return; }
  if (t !== R.n) return;
  const lv = level(), col = COL[lv], mine = +T.topic ? D.units.filter(u => u.th === +T.topic) : D.units;
  const list = col == null ? [...mine] : [...mine].sort((a, b) => IX.st[b.id][col] - IX.st[a.id][col] || a.i - b.i);
  const fact = u => col == null ? `Chapter ${u.i + 1}` : `${IX.st[u.id][col]}% ${UPTO[lv]} words`;
  const nread = Object.keys(T.read).length;
  box.innerHTML = `<p class="tlead">${col == null ? 'Every story of the course, in its order.' : `${plural(list.length, 'story', 'stories')}, the easiest for you first. All were written for HSK 5, so each has new words: tap any word to see it.`}${nread ? ` You have read ${nread}.` : ''}</p>
    <ul class="nodes tlib">${list.map(u => `<li><a href="#tools.read.${u.id}">${thumb(u.pic)}<span><b>${esc(u.story)}</b><small>${fact(u)}</small></span>${T.read[u.id] != null ? `<em>${icon('check')}</em>` : icon('right')}</a></li>`).join('')}</ul>`;
}
async function story(u) {
  setRedraw(() => story(u));
  const box = page('tread tstory', 'Reading', '', { back: '#tools.read', scope: false }), t = R.n; loading(box, 'Opening the story');
  let th; try { [th] = await Promise.all([loadTheme(u.th), index()]); } catch { if (t === R.n) failed(box, () => story(u)); return; }
  if (t !== R.n) return;
  const st = th.units.find(x => x.id === u.id)?.story; if (!st?.p) { box.innerHTML = '<p class="none">This story is not available.</p>'; return; }
  const lv = level(), top = lv === 'me' ? 4 : +lv, isNew = w => lv === 'me' ? (IX.map[w] ?? 0) >= 5 && !state.cards[D.byWord[w]?.k] : (IX.map[w] ?? 0) > top;
  const n = st.p.reduce((a, p) => a + p.t.filter(w => !isPunct(w)).length, 0);
  box.innerHTML = `${st.pic ? photo(st.pic, '', 'tpic') : ''}<h2 class="ttitle">${esc(st.en)}<span lang="zh-CN">${esc(st.zh || '')}</span></h2><p class="tby">Chapter ${u.i + 1} · ${esc(u.en)} · ${n} words, about ${Math.max(1, Math.round(n / 110))} min</p>
    <div class="trow tall"><button class="btn small tplayall">${icon('play')}<span>Listen along</span></button><button class="btn small ten" aria-pressed="false">English</button></div>
    <div class="tbody">${st.p.map((p, i) => `<div class="tp" data-i="${i}"><div>${line(p, { mark: -1 })}<p class="en" hidden>${esc(p.e)}</p></div>${say(plain(p))}</div>`).join('')}</div>
    <p class="fine tfoot"><i class="tnewkey"></i>Underlined: ${lv === 'me' ? 'course words you have not met yet' : `words above ${UPTO[lv] || 'your level'}`}. Tap any word for its meaning.</p>
    ${st.qs?.length ? `<h3>Did you follow it?</h3><div class="card tqs"><div class="tround"></div></div>` : ''}`;
  $$('.tbody .tok', box).forEach(el => { if (isNew(el.dataset.t)) el.classList.add('tnew'); });
  $('.ten', box).onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); $$('.tbody .en', box).forEach(x => { x.hidden = !on; }); };
  let going = 0;
  const idle = b => { going = 0; $('span', b).textContent = 'Listen along'; b.firstElementChild.outerHTML = icon('play'); $$('.tp.on', box).forEach(x => x.classList.remove('on')); };
  $('.tplayall', box).onclick = async e => {
    const b = e.currentTarget; if (going) { stop(); return idle(b); }
    const me = going = Date.now(); $('span', b).textContent = 'Stop'; b.firstElementChild.outerHTML = icon('pause');
    for (let i = 0; i < st.p.length && me === going && t === R.n; i++) {
      const el = $(`.tp[data-i="${i}"]`, box); if (!el) return; $$('.tp.on', box).forEach(x => x.classList.remove('on')); el.classList.add('on');
      el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
      await hear(plain(st.p[i]), u.th); if (me === going) await wait(450);
    }
    if (me === going && b.isConnected) idle(b);
  };
  if (!st.qs?.length) { T.read[u.id] = 0; keep(); return; }
  const start = () => round($('.tround', box) || (() => { $('.tqs', box).innerHTML = '<div class="tround"></div>'; return $('.tround', box); })(), {
    tool: 'read', n: st.qs.length, again: start, still: true,
    done: marks => { T.read[u.id] = Math.max(T.read[u.id] || 0, marks.filter(Boolean).length); keep(); return `<a class="btn wide tmore" href="#tools.read" data-back>Another story</a>`; },
    ask: (i, el, answer) => {
      const q = st.qs[i];
      el.innerHTML = `<h2 class="task" lang="zh-CN">${esc(q.q)}</h2><div class="opts" role="radiogroup">${q.o.map((o, j) => `<button role="radio" aria-checked="false" lang="zh-CN" data-j="${j}">${esc(o)}</button>`).join('')}</div>`;
      $('.opts', el).onclick = e => {
        const b = e.target.closest('button'); if (!b || el.dataset.done) return; el.dataset.done = 1;
        $$('.opts button', el).forEach((o, j) => { o.disabled = true; if (j === q.a) o.classList.add('good'); else if (o === b) o.classList.add('bad'); });
        answer(+b.dataset.j === q.a, +b.dataset.j === q.a ? '' : `<p class="tfix">The story says: <span lang="zh-CN">${esc(q.o[q.a])}</span></p>`);
      };
    }
  });
  start();
}

/* ---------- going to China ---------- */
let guide = null;
const getGuide = () => guide ||= fetch('content/guide.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { guide = null; throw e; });
const sent = ([z, p, e, m]) => { const t = z.split(' '), py = p.split(' '); let j = 0; return { t, p: t.map(x => isPunct(x) ? '' : py[j++] || ''), e, m }; };
const GBd = k => new Date(k + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
export async function chinaPage(id) {
  setRedraw(() => chinaPage(id));
  const box = page('tguide', 'Going to China', '', { back: id ? '#tools.china' : '#tools', scope: false }), t = R.n; loading(box, 'Opening the guide');
  let g; try { g = await getGuide(); } catch { if (t === R.n) failed(box, () => chinaPage(id)); return; }
  if (t !== R.n) return; const s = g.sections.find(x => x.id === id);
  if (!s) { box.innerHTML = `<p class="tlead">What to know before a first visit, in plain words, with sentences you can use.</p>
    <ul class="nodes tlib">${g.sections.map((x, i) => `<li><a href="#tools.china.${x.id}"><i class="sq num">${i + 1}</i><span><b>${esc(x.t)}</b><small>${esc(x.lead)}</small></span>${icon('right')}</a></li>`).join('')}</ul>
    <p class="fine tfoot">Checked ${GBd(g.checked)}. Entry, payment and phone rules change often: where an item says so, read the official source before you book. This is a guide, not legal advice.</p>`; return; }
  const i = g.sections.indexOf(s), nx = g.sections[i + 1];
  box.innerHTML = `<h2 class="ttitle">${esc(s.t)}</h2><p class="tlead">${esc(s.lead)}</p>
    <div class="titems">${s.items.map(it => `<section class="card"><h3>${esc(it.h)}</h3><p>${esc(it.p)}</p>${it.often || it.checked ? `<p class="toften">${icon('clock')}${it.checked ? `Checked ${GBd(it.checked)}. ` : ''}${it.often ? 'Changes often. Check before you book.' : ''}</p>` : ''}</section>`).join('')}</div>
    ${s.say?.length ? `<h3>Useful to say</h3><div class="card tsays">${s.say.map(x => { const o = sent(x); return `<div class="tp"><div>${line(o, { mark: -1 })}<p class="en">${esc(o.e)}</p></div>${say(plain(o))}</div>`; }).join('')}</div><p class="fine">These sentences are said by your device’s own Chinese voice, if it has one. They are not recordings.</p>` : ''}
    ${nx ? `<a class="btn wide tnextsec" href="#tools.china.${nx.id}">Next: ${esc(nx.t)}${icon('right')}</a>` : ''}
    <p class="fine tfoot">Checked ${GBd(g.checked)}.</p>`;
}
