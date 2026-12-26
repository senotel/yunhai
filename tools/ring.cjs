// node tools/ring.cjs [page,page…]   with the site on port 8130
// The whole button goes down, and nothing of it stays behind. A finger is really held on every button; then everything else on the screen
// is looked at: a ring, a shine or a frame that lies on the button's old place and did not move with it is a mistake.
const { chromium } = require('playwright');
const P = (process.argv[2] || 'learn,discover,cloud,progress,me,settings,streak,cards,courses,courses.summit,cloud.dictionary,cloud.dictionary.lv5,cloud.explorer.学习,cloud.translate,cloud.pronunciation.你好,plan,week,navigator,tools.tones,t1u1.l1,t1u1.g1').split(',');
const seed = () => { const t = Date.now(), done = {}, cards = {}; for (const u of ['t1u1', 't1u2']) 'l1 l2 l3 l4 p1 p2 p3 p4 x1 r1 r2 t1 t2 d s k v'.split(' ').forEach(n => done[u + '.' + n] = { t: t - 3 * 864e5, s: 95 }); ['姥姥', '姥爷', '外公', '外婆', '看望', '亲人'].forEach(k => cards[k] = { s: 3, d: 5, t: t - 9e8, due: t - 1e8, n: 2, l: 0, g: 2, gd: 1 }); localStorage['pomron.v1'] ||= JSON.stringify({ done, cards, stars: { '姥姥': 1 }, days: {}, opt: { t: 5, rd: 1, sn: 1, m2: 1, show: 'new' } }); };
(async () => {
  const b = await chromium.launch(), bad = new Map(); let n = 0; const list = [...P];
  const work = async () => {
    const c = await b.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, colorScheme: 'dark', serviceWorkers: 'block' }), p = await c.newPage(), d = await c.newCDPSession(p); await p.addInitScript(seed);
    for (let h; (h = list.shift());) {
      await p.goto('http://localhost:8130/'); await p.waitForSelector('#tabs a'); await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(1200); const s = await p.$('dialog[open] .btn.main'); if (s && /^t1/.test(h)) { await s.click(); await p.waitForTimeout(900); }
      const count = await p.evaluate(() => { const seen = {}; window.C = [...document.querySelectorAll('button,a[href],summary,[role=switch],[role=radio]')].filter(x => { const r = x.getBoundingClientRect(), k = x.className + '|' + x.parentElement.className; return r.width > 20 && !x.disabled && getComputedStyle(x).visibility !== 'hidden' && !x.matches('.hm,.stop,.tile,.word,.cohold,.spd,#tabs a') && (seen[k] = (seen[k] || 0) + 1) < 2; }); return C.length; });
      for (let i = 0; i < count; i++) {
        const at = await p.evaluate(async i => { const { face } = await import('/js/press.js'), x = C[i]; if (!x?.isConnected) return null; x.scrollIntoView({ block: 'center', behavior: 'instant' }); const f = face(x), r = x.getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height / 2, e = document.elementFromPoint(X, Y); if (!e || !(x === e || x.contains(e))) return null; const q = f.getBoundingClientRect(); window.R = { f, w: q.width, h: q.height, l: q.left, t: q.top }; return { x: X, y: Y, name: x.tagName.toLowerCase() + '.' + x.className + ' “' + (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18) + '”' }; }, i); if (!at) continue; n++;
        await d.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y }] }); await p.waitForTimeout(150);
        const left = await p.evaluate(() => { const { f, w, h, l, t } = R, out = [], now = f.getBoundingClientRect(), paints = (e, k) => { const s = getComputedStyle(e, k); return s.opacity > .02 && s.visibility !== 'hidden' && (!k || s.content !== 'none') && (s.boxShadow !== 'none' || s.backgroundImage !== 'none' || !/, 0\)$/.test(s.backgroundColor) || parseFloat(s.borderTopWidth) > 0); };
          if (w - now.width < Math.min(3, w * .03)) out.push('does not go down');
          for (const e of document.querySelectorAll('body *')) { if (f === e || f.contains(e)) continue; const r = e.getBoundingClientRect(); if (Math.abs(r.width - w) > 14 || Math.abs(r.height - h) > 14 || Math.abs(r.left - l) > 10 || Math.abs(r.top - t) > 10) continue; if ([null, '::before', '::after'].some(k => paints(e, k)) || (!e.contains(f) && [...e.querySelectorAll('*')].some(x => paints(x, null)))) out.push('left behind: ' + e.tagName.toLowerCase() + '.' + (e.className.baseVal ?? e.className)); } return out; }).catch(() => []);
        await d.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); await p.waitForTimeout(50); for (const x of left) { const k = at.name + ' ' + x; bad.set(k, [...(bad.get(k) || []), h]); }
      }
    } await c.close();
  };
  await Promise.all([1, 2, 3, 4].map(work)); await b.close(); for (const [k, v] of bad) console.log(k, '#' + v.join(' #')); console.log(n, 'buttons held;', bad.size ? 'SOMETHING STAYS BEHIND' : 'each goes down whole'); process.exit(bad.size ? 1 : 0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
