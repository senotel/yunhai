// node tools/still.cjs [PORT]   (8130 without one)
// Nothing moves unless the action asks for it. A finger held on any control moves that control and nothing else; and in a lesson,
// giving the answer leaves the sentence, the bubble and the question where they stand.
const { chromium } = require('playwright'), U = `http://localhost:${process.argv[2] || 8130}/`;
const PAGES = 'learn discover cloud progress me settings cloud.dictionary cloud.review cloud.translator cards courses streak'.split(' ');
const HIT = 'button,a[href],summary,[role=switch],[role=radio],label';
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 393, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(), cdp = await c.newCDPSession(p), out = []; let n = 0;
  p.on('pageerror', e => out.push('ERROR ' + e.message)); const wait = t => p.waitForTimeout(t), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  for (const h of PAGES) {
    await p.goto('about:blank'); await p.goto(U + '#' + h); await wait(1500);
    const ids = await p.evaluate(H => { const s = new Map(); return [...document.querySelectorAll(H)].flatMap((e, i) => { const r = e.getBoundingClientRect(); if (r.width < 8 || e.disabled || e.closest('#tabs') || getComputedStyle(e).visibility === 'hidden') return []; const k = e.className + '/' + e.parentElement.className, m = (s.get(k) || 0) + 1; s.set(k, m); return m > 2 ? [] : [i]; }).slice(0, 26); }, HIT);
    for (const i of ids) {
      const at = await p.evaluate(([H, i]) => {
        const e = document.querySelectorAll(H)[i]; if (!e) return null; e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, 160), y = r.top + r.height / 2, o = document.elementFromPoint(x, y); if (!o || !(e.contains(o) || o.contains(e))) return null;
        window.__e = e; window.__s = [...document.querySelectorAll('main *')].filter(x => !x.closest('svg,canvas,[aria-hidden=true]') && !x.contains(e) && !e.contains(x)).map(x => [x, x.getBoundingClientRect()]).filter(([, q]) => q.width > 4 && q.height > 4 && q.bottom > 0 && q.top < innerHeight && !(q.left + q.width / 2 > r.left && q.left + q.width / 2 < r.right && q.top + q.height / 2 > r.top && q.top + q.height / 2 < r.bottom)); return { x, y, n: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 28) };
      }, [HIT, i]);
      if (!at) continue; await touch('touchStart', [{ x: at.x, y: at.y }]); await wait(190); n++;
      const bad = await p.evaluate(() => { for (const [x, a] of window.__s) { if (!x.isConnected || x.closest('.dnr')?.contains(window.__e) || x.closest('.fmg.shut')?.contains(window.__e)) continue;   // a row goes down as one
        const r = x.getBoundingClientRect(); if (r.width < 4) continue; if (Math.abs(r.left - a.left) > 2 || Math.abs(r.top - a.top) > 2 || Math.abs(r.width - a.width) > 2 || Math.abs(r.height - a.height) > 2) return `${x.className || x.tagName} “${x.textContent.trim().slice(0, 20)}”`; } return ''; });
      await touch('touchCancel', []); await wait(120); if (bad) out.push(`${h}: holding “${at.n}” moves ${bad}`);
    }
  }
  // in a lesson: [stop, step], what is touched, and what stays
  await p.setViewportSize({ width: 360, height: 640 });
  const box = s => p.evaluate(s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && [r.left, r.top, r.width, r.height].map(Math.round); }, s);
  for (const [id, type, tap, keep, size] of [['b1.z1', 'mist.pay', '.tch-o', '.tch-read'], ['b1.z1', 'wait', '.tch-line1', '.tch-slot', 1], ['b1.z1', 'speak', '.foot .skip2', '.sayit .qq']]) {
    const find = () => p.evaluate(([id, type]) => { for (const k of Object.keys(localStorage)) try { const o = JSON.parse(localStorage[k]); const i = o?.[id]?.q?.findIndex(s => s.type + (s.m ? '.' + s.m : '') === type); if (i >= 0) { o[id].i = o[id].top = i; localStorage[k] = JSON.stringify(o); return true; } } catch { /* something else */ } return false; }, [id, type]);
    await p.goto('about:blank'); await p.goto(U + '#' + id); await wait(3000); if (!await find()) { await p.locator('header button').first().click({ timeout: 3000 }).catch(() => {}); await wait(900); if (!await find()) { out.push(`${id}: no ${type} step to look at`); continue; } }
    await p.goto('about:blank'); await p.goto(U + '#' + id); await p.waitForSelector(tap); await wait(4500); const a = await box(keep), t = p.locator(tap); for (let q = 0; q < (type === 'mist.pay' ? 3 : 1); q++) { await t.nth(q).click({ timeout: 1500 }).catch(() => {}); await wait(250); } await wait(2600); const z = await box(keep); n++;
    if (!a || !z) out.push(`${id} ${type}: ${keep} is not there`); else if (a.some((v, i) => (!size || i > 1) && Math.abs(v - z[i]) > 2)) out.push(`${id} ${type}: ${keep} went from ${a} to ${z}`);
  }
  await b.close(); if (out.length) { console.log(out.join('\n')); process.exit(1); } console.log(`nothing moves that was not asked to, ${n} looks`);
})();
