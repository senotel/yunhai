// fit.cjs : every hands-on step of the first chapters, on a narrow phone. No button and no line may leave the screen.
const { chromium } = require('playwright'), U = process.argv[2] || 'http://localhost:8130/';
const KINDS = ['wait', 'mist', 'wheel', 'doors', 'socket', 'pull', 'gq'];
(async () => {
  const b = await chromium.launch(), bad = []; let n = 0;
  const open = async () => { const c = await b.newContext({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(6000); await p.goto(U + '#learn'); await p.waitForTimeout(1500); return p; };
  const pages = await Promise.all([open(), open(), open()]);
  const ids = await pages[0].evaluate(async () => { const m = await import(new URL('js/core.js', location.href).href); return m.nodeIds(m.D.unit.t1u1); });
  await Promise.all(pages.map(async (p, part) => { for (const id of ids.filter((_, i) => i % pages.length === part)) {
    await p.goto('about:blank'); await p.goto(U + '#' + id); await p.waitForTimeout(1500); await p.locator('.sheet .btn.main').first().click({ timeout: 700 }).catch(() => {});
    const read = () => p.evaluate(id => { for (const k of Object.keys(localStorage)) { try { const o = JSON.parse(localStorage[k]); if (o?.[id]?.q) return [k, o[id].q]; } catch {} } return null; }, id);
    let f = await read(); if (!f) { await p.locator('.x').first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(400); f = await read(); } if (!f) continue;   // the chapter's last page keeps no steps
    for (let i = 0; i < f[1].length; i++) if (KINDS.includes(f[1][i].type)) {
      await p.goto(U + '404.html').catch(() => {}); await p.evaluate(([k, id, i, q]) => { const o = JSON.parse(localStorage[k]) || {}; o[id] = { ...(o[id] || {}), q, i, top: i }; localStorage[k] = JSON.stringify(o); }, [f[0], id, i, f[1]]);
      await p.goto(U + '#' + id); await p.waitForSelector('.pane:not(.out) .step', { timeout: 6000 }).catch(() => {}); await p.waitForTimeout(450); n++;
      const out = await p.evaluate(() => { const r = [], W = innerWidth; const pane = document.querySelector('.pane:not(.out)'); if (!pane) return ['empty'];
        for (const e of pane.querySelectorAll('button,.zh .tok,.ask,.tch-slot')) { const q = e.getBoundingClientRect(); if (!q.width || getComputedStyle(e).visibility === 'hidden') continue; if (q.left < -1 || q.right > W + 1) { r.push(`${e.className || e.tagName} "${e.textContent.trim().slice(0, 14)}" ${Math.round(q.left)}..${Math.round(q.right)}`); if (r.length > 2) break; } } return r; });
      if (out.length) bad.push(`${id} ${i} ${f[1][i].type}: ${out.join(' | ')}`);
    } } }));
  await b.close(); console.log(`${n} steps`, bad.length ? 'CUT\n' + bad.join('\n') : 'all fit'); process.exit(bad.length || n < 60 ? 1 : 0);
})();
