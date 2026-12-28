// node tools/tap.cjs   with the site on port 8130
// A real, very short touch (20 ms) on buttons that leave the page or close a sheet: is each one seen going down before it does its work, and does it work?
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), bad = [];
  const one = async (name, hash, before, sel, gone) => {
    const c = await b.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage(), cdp = await c.newCDPSession(p); p.on('pageerror', e => bad.push(name + ' ' + e.message));
    await p.addInitScript(() => { if (!localStorage['pomron.v1']) localStorage['pomron.v1'] = JSON.stringify({ done: {}, cards: {}, stars: {}, days: {}, opt: { t: 5, rd: 1, sn: 1, show: 'new' } }); });
    await p.goto("http://localhost:8130/"); await p.waitForSelector("#tabs a"); await p.waitForTimeout(500); await p.evaluate(h => { location.hash = h; }, hash); await p.waitForTimeout(1300); if (before) await before(p); await p.waitForSelector(sel, { timeout: 6000 }).catch(() => bad.push(name + ': never shown')); await p.waitForTimeout(450);
    // a finger goes to where the button stands: wait until the sheet has stopped moving, however busy the computer is
    const box = () => p.locator(sel).first().boundingBox({ timeout: 9000 }).catch(() => null); let q = await box(); for (let i = 0; q && i < 20; i++) { await p.waitForTimeout(200); const r = await box(), still = r && Math.abs(r.y - q.y) < .5 && Math.abs(r.x - q.x) < .5; q = r; if (still) break; } if (!q) { bad.push(name + ': not there'); return c.close(); }
    await p.evaluate(s => { const x = document.querySelector(s); window.__t = { min: 1, first: 0, dn: 0, hash: location.hash }; const t = window.__t; addEventListener('pointerdown', () => { const t0 = performance.now(); (function f() { const n = performance.now() - t0; if (x.isConnected && x.offsetWidth) { const k = +getComputedStyle(x).scale || 1; if (k < t.min) t.min = k; if (k < .985 && !t.first) t.first = n; if (x.classList.contains('dn')) t.dn = n; } if (!t.left && (location.hash !== t.hash || !x.offsetWidth)) t.left = n; if (n < 700) requestAnimationFrame(f); })(); }, { capture: true, once: true }); }, sel);
    const at = { x: q.x + q.width / 2, y: q.y + q.height / 2 }; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await p.waitForTimeout(20); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(900); const t = await p.evaluate(() => window.__t), ok = await p.evaluate(gone);
    console.log(name.padEnd(22), 'smallest', t.min.toFixed(3), '| seen after', Math.round(t.first), 'ms | left after', Math.round(t.left || 0), 'ms |', ok ? 'works' : 'DID NOT WORK'); if (t.min > .972 || !t.first || t.left && t.left < 45 || !ok) bad.push(name + ' does not go down, or does not work'); await c.close(); };
  const sheet = async p => { await p.evaluate(() => document.querySelector('.foot .btn.go,.foot .btn')?.click()); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('.foot .btn.go,.foot .btn')?.click()); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('.quit')?.click()); };
  await Promise.all([
    one('Leave for now', '#t1u1.l1', sheet, '.sheet a.btn.soft', () => !/^#t1u1.l1/.test(location.hash)),
    one('Keep going', '#t1u1.l1', sheet, '.sheet .stay', () => !document.querySelector('.sheet .stay')?.offsetWidth && /^#t1u1.l1/.test(location.hash)),
    one('Course pill', '#learn', null, '.badge', () => /^#courses/.test(location.hash)),
    one('All courses', '#courses.summit', null, '.cobar .btn', () => location.hash === '#courses'),
    one('Back', '#settings', null, '.ib[data-back],header .ib', () => location.hash !== '#settings') ]);
  await b.close(); console.log(bad.length ? 'NOT RIGHT: ' + bad.join('; ') : 'every quick tap is seen and works'); process.exit(bad.length ? 1 : 0); })().catch(e => { console.log('ERR', e.message.slice(0, 300)); process.exit(1); });
