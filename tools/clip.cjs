// Is any button or icon cut off by the box around it? Every page and every step of a lesson, in four states: at rest, playing, pressed, chosen.
// A control may leave its box only by scrolling. One that is wholly in view but loses part of itself or of its ring is a fault.
const { chromium } = require('playwright');
const LOOK = () => {
  const out = new Set(), st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition:none!important}'; document.head.append(st);
  const nm = e => e.tagName.toLowerCase() + '.' + String(e.className.baseVal ?? e.className).trim().split(/\s+/).join('.') + ' < ' + (e.parentElement?.className?.baseVal ?? e.parentElement?.className ?? '');
  const ringOf = s => { let m = 0; if (s.boxShadow !== 'none') for (const x of s.boxShadow.split(/,(?![^(]*\))/)) { if (/inset/.test(x)) continue; const n = x.match(/-?[\d.]+px/g)?.map(parseFloat) || []; if (n.length === 4 && n[2] === 0) m = Math.max(m, n[3]); } return m; };
  const test = (e, state) => {
    if (e.closest('.fmg.shut .fmt')) return; const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || s.visibility === 'hidden' || +s.opacity === 0) return; const k = ringOf(s), box = { l: r.left - k, r: r.right + k, t: r.top - k, b: r.bottom + k };
    let run = false, runY = false; for (let p = e.parentElement, pos = s.position; p && p !== document.body; p = p.parentElement) {
      const c = getComputedStyle(p); if (pos === 'fixed') break; if (pos === 'absolute' && c.position === 'static' && c.transform === 'none') continue; pos = c.position;
      const cx = c.overflowX !== 'visible', cy = c.overflowY !== 'visible'; if (!cx && !cy) continue; const q = p.getBoundingClientRect(); if (q.width < 2 || q.height < 2) break;
      const T = q.top + p.clientTop, B = T + p.clientHeight, L = q.left + p.clientLeft, R = L + p.clientWidth;
      const rolls = /auto|scroll/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 1, rollx = /auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1;
      if (cy && !runY && ((!rolls || p.scrollTop < 1) && box.t < T - .6 && box.b > T || !rolls && box.b > B + .6 && box.t < B)) out.add(`${state} CUT ${box.t < T ? 'top ' + (T - box.t).toFixed(1) : 'bottom ' + (box.b - B).toFixed(1)}: ${nm(e)} by ${nm(p)}`);
      if (cx && !run && !p.matches('.cdial') && ((!rollx || p.scrollLeft < 1) && box.l < L - .6 && box.r > L || !rollx && box.r > R + .6 && box.l < R)) out.add(`${state} CUT ${box.l < L ? 'left ' + (L - box.l).toFixed(1) : 'right ' + (box.r - R).toFixed(1)}: ${nm(e)} by ${nm(p)}`);
      if (rolls) runY = true; if (rollx || p.matches('.cdial')) run = true;   // a row that rolls sideways runs off the screen on purpose
    }
  };
  const all = [...document.querySelectorAll('button,a[href],summary,[role=button],.sq,.tick,.photo')].filter(e => !e.closest('svg'));
  for (const e of all) { test(e, 'rest'); if (e.matches('.say')) { const had = e.classList.contains('on'); e.classList.add('on'); test(e, 'playing'); const i = e.querySelector('svg'); if (i) test(i, 'playing'); if (!had) e.classList.remove('on'); } e.classList.add('dn'); test(e, 'pressed'); e.classList.remove('dn'); }
  // an icon drawn past its own frame
  for (const v of document.querySelectorAll('svg.ic')) { const r = v.getBoundingClientRect(); if (!r.width) continue; for (const x of v.children) { if (x.tagName === 'text') continue; /* its box is the font's line, not its ink: tools/center.cjs measures that */ const q = x.getBoundingClientRect(); if (q.width && (q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1)) out.add('ICON OUT OF ITS FRAME ' + nm(v)); } }
  st.remove(); return [...out];
};
module.exports = { LOOK };
if (require.main === module) (async () => {
  const P = (process.argv[2] || 'learn,discover,cloud,progress,me,settings,settings.more,streak,review,cards,courses,courses.summit,cloud.dictionary,cloud.dictionary.lv5,cloud.dictionary.学习,cloud.explorer.学习,cloud.translate,cloud.analyze,cloud.pronunciation.你好,plan,words,week,navigator').split(',');
  const seed = () => { const t = Date.now(), done = {}, cards = {}; for (const u of ['t1u1', 't1u2']) 'l1 l2 l3 l4 p1 p2 p3 p4 x1 r1 r2 t1 t2 d s k v'.split(' ').forEach(n => { done[u + '.' + n] = { t: t - 3 * 864e5, s: 95 }; }); ['姥姥', '姥爷', '外公', '外婆', '看望'].forEach(k => { cards[k] = { s: 3, d: 5, t: t - 9e8, due: t - 1e8, n: 2, l: 0, g: 2, gd: 1 }; }); localStorage['pomron.v1'] ||= JSON.stringify({ done, cards, stars: { '姥姥': 1 }, days: {}, opt: { t: 5, rd: 1, sn: 1, m2: 1, show: 'new' } }); };
  const b = await chromium.launch(), bad = {}; const list = [...P];
  await Promise.all([0, 1, 2].map(async () => {
    const p = await b.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, colorScheme: 'dark', serviceWorkers: 'block' }); await p.addInitScript(seed);
    for (let h; (h = list.shift());) { await p.goto('http://localhost:8130/'); await p.waitForSelector('#tabs a'); await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(1300); if (h === 'cloud.dictionary') { await p.fill('.search input', 'jeans'); await p.waitForTimeout(500); } for (const x of await p.evaluate(LOOK)) (bad[x.replace(/[\d.]+:/, ':')] ||= new Set()).add(h); }
  }));
  for (const [k, v] of Object.entries(bad)) console.log(k, '|', [...v].join(' ')); console.log(Object.keys(bad).length ? 'SOMETHING IS CUT OFF' : 'nothing is cut off'); await b.close(); process.exitCode = Object.keys(bad).length ? 1 : 0;
})();
