// node tools/look.cjs [http://localhost:8130/]: opens every page and the first lesson at three widths and looks for sloppy drawing:
// a coin outside its ring, two controls or two pieces of text on top of each other, words cut off or off the screen. Exits 1 when it finds any.
const { chromium } = require('playwright');
const at = process.argv[2] || 'http://localhost:8130/', only = process.argv[3];
const PAGES = ['learn', 'discover', 'discover.film', 'discover.item.ytech', 'navigator', 'plan', 'week', 'month.preview', 'cloud', 'cloud.translate', 'cloud.dictionary', 'cloud.pronunciation.你好', 'cloud.explorer', 'cloud.analyzer', 'cards', 'progress', 'progress.known', 'me', 'settings', 'courses', 'courses.summit', 'courses.summit.1', 'courses.summit.5', 'courses.way', 'streak', 'xp', 'tools', 'tools.listen', 'tools.speak', 'tools.read', 'tools.match', 'word.姥姥'];
const look = () => {
  const out = [], W = innerWidth, H = innerHeight, name = e => (e.className?.baseVal ?? e.className ?? '').toString().split(' ').slice(0, 2).join('.') + '“' + (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 22) + '”';
  const seen = e => { if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const floats = e => { for (let x = e; x && x !== document.body; x = x.parentElement) { const p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') return x; } return null; };
  // what a scrolled strip or a cut box lets through
  const shown = e => { let { left: l, top: t, right: r, bottom: b } = e.getBoundingClientRect(); for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (/hidden|auto|scroll|clip/.test(c.overflowX + c.overflowY)) { const q = x.getBoundingClientRect(); l = Math.max(l, q.left); r = Math.min(r, q.right); t = Math.max(t, q.top); b = Math.min(b, q.bottom); } } return { l, t, r, b, w: r - l, h: b - t }; };
  // 1. every ring goes round its whole coin, face and wall, and the dish goes round the ring
  for (const s of document.querySelectorAll('.stop')) {
    const g = s.querySelector('.rg .tk'); if (!g) continue; const f = s.querySelector('.sc').getBoundingClientRect(), w = s.querySelector('.sw').getBoundingClientRect(), k = g.getBoundingClientRect(), th = parseFloat(getComputedStyle(g).strokeWidth) * k.width / 92 / 2, R = k.width / 2 - th, cx = k.left + k.width / 2, cy = k.top + k.height / 2;
    for (const c of [f, w]) { const d = Math.hypot(c.left + c.width / 2 - cx, c.top + c.height / 2 - cy) + c.width / 2; if (d > R - 1) { out.push(`coin ${s.dataset.id} reaches ${(d - R).toFixed(1)}px into its ring`); break; } }
  }
  const here = document.querySelector('.stop.here'), dish = document.querySelector('.ymark');
  if (here && dish) { const a = dish.getBoundingClientRect(), g = (here.querySelector('.rg .tk') || here.querySelector('.sw')).getBoundingClientRect(), d = Math.hypot(a.left + a.width / 2 - g.left - g.width / 2, a.top + a.height / 2 - g.top - g.height / 2) + g.width / 2; if (d > a.width / 2 - 2) out.push(`ring reaches the edge of the dish by ${(d - a.width / 2).toFixed(1)}px`); }
  // 2. controls on controls
  const cs = [...document.querySelectorAll('button,a[href],input,textarea,[role=switch]')].filter(seen).filter(e => !e.closest('[aria-hidden=true],[inert],svg'));
  const box = cs.map(e => [e, shown(e), floats(e)]).filter(x => x[1].w > 4 && x[1].h > 4);
  const hit = (a, b) => Math.min(Math.min(a.r, b.r) - Math.max(a.l, b.l), Math.min(a.b, b.b) - Math.max(a.t, b.t));
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const [a, ra, fa] = box[i], [b, rb, fb] = box[j]; if (fa !== fb || a.contains(b) || b.contains(a) || a.closest('.stop') || b.closest('.stop') || a.matches('input,textarea') || b.matches('input,textarea')) continue; const d = hit(ra, rb); if (d > 2) out.push(`${name(a)} and ${name(b)} overlap by ${Math.round(d)}px`); }
  // a button's label sits in its middle, and a button with nothing beside it sits in the middle of what holds it
  for (const e of document.querySelectorAll('.btn')) {
    if (!seen(e) || e.closest('[aria-hidden=true]')) continue; const r = e.getBoundingClientRect(); let l = 1e9, q = -1e9, t = 1e9, b = -1e9; const add = x => { if (x.width > 1) { l = Math.min(l, x.left); q = Math.max(q, x.right); t = Math.min(t, x.top); b = Math.max(b, x.bottom); } };
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.data.trim()) { const g = document.createRange(); g.selectNodeContents(w.currentNode); [...g.getClientRects()].forEach(add); } e.querySelectorAll('svg').forEach(x => add(x.getBoundingClientRect()));
    if (q > 0 && (Math.abs((l + q - r.left - r.right) / 2) > 2 || Math.abs((t + b - r.top - r.bottom) / 2) > 3)) out.push(`the label of ${name(e)} is off its middle by ${((l + q - r.left - r.right) / 2).toFixed(1)}, ${((t + b - r.top - r.bottom) / 2).toFixed(1)}px`);
    const p = e.parentElement.getBoundingClientRect(), row = [...e.parentElement.children].some(x => { if (x === e || !seen(x)) return false; const y = x.getBoundingClientRect(); return y.top < r.bottom - 4 && y.bottom > r.top + 4; }); if (!row && Math.abs(r.left + r.right - p.left - p.right) / 2 > 4) out.push(`${name(e)} stands ${Math.round((r.left + r.right - p.left - p.right) / 2)}px off the middle`);
  }
  // 3. text on text, cut or off the screen
  const T = []; const it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (it.nextNode()) { const n = it.currentNode, e = n.parentElement; if (!/[\p{L}\p{N}]/u.test(n.data) || !seen(e) || e.closest('svg,[aria-hidden=true],script,style,noscript,.stop')) continue; const g = document.createRange(); g.selectNodeContents(n); const c = shown(e); for (const r of g.getClientRects()) { if (r.width < 2) continue; const x = { l: Math.max(r.left, c.l), r: Math.min(r.right, c.r), t: r.top + r.height * .2, b: r.bottom - r.height * .2 }; if (x.r - x.l > 2 && x.t < c.b) T.push([e, x, floats(e)]); if (r.right > W + 2 && c.r > W + 2 || r.left < -2 && c.l < -2) out.push(`${name(e)} runs off the screen`); } }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < Math.min(T.length, i + 60); j++) { const [a, ra, fa] = T[i], [b, rb, fb] = T[j]; if (a === b || fa !== fb || a.contains(b) || b.contains(a)) continue; const d = hit(ra, rb); if (d > 2) out.push(`text ${name(a)} and ${name(b)} overlap by ${Math.round(d)}px`); }
  for (const e of document.querySelectorAll('button,.btn,h1,h2,h3,p,small,b,span')) { if (!seen(e) || e.closest('[aria-hidden=true],svg') || e.scrollWidth <= e.clientWidth + 2 || !e.clientWidth || !e.innerText?.trim()) continue; const c = getComputedStyle(e); if (/hidden|clip/.test(c.overflowX) && c.textOverflow !== 'ellipsis' && !e.children.length) out.push(`${name(e)} is cut off`); }
  for (const e of document.querySelectorAll('.card,.glass,section,li,.nodes,.trio')) { const r = e.getBoundingClientRect(); if (!seen(e) || r.height < 200) continue; let lo = 1e9, hi = -1e9; const g = []; for (const x of e.querySelectorAll('*')) { if (x.children.length && !x.matches('svg,img,button,a')) continue; const q = x.getBoundingClientRect(); if (q.height > 1 && seen(x)) g.push([q.top, q.bottom]); } g.sort((a, b) => a[0] - b[0]); let y = r.top; for (const [a, b] of g) { if (a - y > 150) hi = Math.max(hi, a - y); y = Math.max(y, b); } hi = Math.max(hi, r.bottom - y); if (g.length && hi > 150) out.push(`${name(e)} has ${Math.round(hi)}px of nothing in it`); }
  if (document.documentElement.scrollWidth > W + 1) out.push('the page is wider than the screen');
  return [...new Set(out)];
};
(async () => {
  const b = await chromium.launch(), bad = [], errs = [];
  const run = async (w, h, scheme, who) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message));
    const see = async tag => { for (const x of await p.evaluate(look)) bad.push(`${w} ${who} ${tag}: ${x}`); };
    await p.goto(at); await p.waitForSelector('#tabs a');
    // someone in the middle of chapter 1, with the stop they are at half done
    if (who !== 'new') await p.evaluate(async who => { const s = await import('./js/store.js'), core = await import('./js/core.js'), act = await import('./js/activity.js'), DAY = 864e5, now = Date.now(); s.state.opt.rd = 1; if (who === 'beginner') { core.D.words.slice(0, 8).forEach(w => { s.state.cards[w.k] = { n: 1, s: 1, d: now + DAY, i: 1, e: 2.4, t: now - 36e5, g: 1 }; }); s.state.done['t1u1.l1'] = { t: now, s: 90, n: 1 }; s.state.days[s.today(now)] = 20; for (let i = 0; i < 14; i++) act.noteAnswer('listen', i % 4 > 0, 'listening'); for (let i = 0; i < 30; i++) act.noteAnswer('meaning', i % 5 > 0); act.keepActivity(true); return s.save(); } core.D.words.slice(0, 30).forEach((w, i) => { s.state.cards[w.k] = { n: 2, s: 2, g: 1, d: now - DAY, i: 2, e: 2.4, t: now - 3 * DAY }; }); for (const n of ['l1', 'p1', 'l2']) s.state.done['t1u1.' + n] = { t: now - DAY, s: 90, n: 1 }; for (let i = 0; i < 4; i++) s.state.days[s.today(now - i * DAY)] = 12; s.save(); }, who);
    if (!only || only === 'pages') for (const r of PAGES) { await p.evaluate(x => { location.hash = x; }, r); await p.waitForTimeout(420); await p.waitForFunction(() => { const e = document.querySelector('.cden'); return !e || e.textContent; }, null, { timeout: 4000 }); for (let y = 0; y < (r === 'learn' ? 3 : 2); y++) { await p.evaluate(y => scrollTo(0, y * innerHeight * .8), y); await p.waitForTimeout(90); await see(r + (y ? '+' + y : '')); } }
    if (!only || only === 'lesson') { await p.evaluate(() => { location.hash = 't1u1.l1'; }); await p.waitForSelector('.pane'); let last = '';
      for (let i = 0; i < 60; i++) { await p.waitForTimeout(150); const t = await p.evaluate(() => { const P = document.querySelector('.pane:not(.out)'); return P ? P.className + !!P.querySelector('.foot.result') : ''; }); if (t !== last) { last = t; await p.waitForTimeout(260); await see('lesson ' + t.replace(/pane|play|\s/g, '')); }
        if (!await p.evaluate(() => { const P = document.querySelector('.pane:not(.out)'); if (!P) return false; const q = s => [...P.querySelectorAll(s)].find(x => !x.disabled), x = q('.foot.result .go') || q('.go') || q('.opts button:not(.on)') || q('.giveup') || q('.tiles .tile'); x?.click(); return true; })) break; } }
    await c.close();
  };
  await Promise.all([run(393, 852, 'dark', 'middle'), run(360, 640, 'light', 'middle'), run(1280, 900, 'light', 'middle'), ...(only === 'lesson' ? [] : [run(393, 852, 'dark', 'beginner'), run(360, 640, 'light', 'new')])]);
  const uniq = [...new Set(bad)]; console.log(uniq.join('\n') || 'nothing overlaps'); console.log(uniq.length, 'faults; errors', JSON.stringify(errs)); await b.close(); process.exit(uniq.length || errs.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
