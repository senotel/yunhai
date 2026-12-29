// Every glass lens that is held must lie under the finger: slides a finger over each one and measures how far behind it is. node tools/finger.cjs (server on 8130)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); let bad = 0;
  p.on('pageerror', e => { bad++; console.log('PAGEERROR', e.message); });
  const c = await p.context().newCDPSession(p), touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const box = s => p.$eval(s, e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  // from, to: points; axis: which way; a fast slide, looked at after every move once the lens has been picked up
  async function slide(name, lens, from, to, axis, hold = 260) {
    await touch('touchStart', from.x, from.y); await p.waitForTimeout(hold); let worst = 0;
    for (let i = 1; i <= 24; i++) {
      const x = from.x + (to.x - from.x) * i / 24, y = from.y + (to.y - from.y) * i / 24; await touch('touchMove', x, y);
      await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); const q = await box(lens); if (i > 8) worst = Math.max(worst, Math.abs(axis === 'x' ? q.x - x : q.y - y));
    }
    if (axis === 'edge') { await p.waitForTimeout(1200); const q = await box(lens); worst = Math.abs(q.y - to.y); }
    await touch('touchEnd'); await p.waitForTimeout(500); const ok = worst <= 6 + (axis === 'edge' ? 22 : 0); if (!ok) bad++; console.log(name.padEnd(26), 'furthest from the finger', worst.toFixed(1), 'px', ok ? '' : ' LEFT BEHIND');
  }
  await p.goto('http://localhost:8130/'); await p.waitForSelector('#tabs a'); await p.waitForTimeout(900);
  const t = await p.$$eval('#tabs a', l => l.map(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  await slide('tab bar', '#tabs .tl', t[0], t.at(-1), 'x');
  await p.goto('about:blank'); await p.goto('http://localhost:8130/#cloud.dictionary'); await p.waitForSelector('#dfind'); await p.waitForTimeout(700); await p.tap('[data-part=xx]'); await p.waitForTimeout(900);
  let L = await box('.lgl'); await slide('language list', '.lgr .sl', { x: L.x, y: L.t + 30 }, { x: L.x, y: L.t + 190 }, 'y');
  await p.tap('[data-part=xx]'); await p.waitForTimeout(900); L = await box('.lgl'); await slide('language list, scrolling', '.lgr .sl', { x: L.x, y: L.t + 80 }, { x: L.x, y: L.t + L.h - 20 }, 'edge');
  await p.goto('http://localhost:8130/#cloud.translate'); await p.waitForSelector('.cdial', { state: 'attached' }); await p.waitForTimeout(700);
  if (await p.isHidden('.cdial')) console.log('translator style           not on the screen: nothing translates yet'); else {
  const d = await box('.cthumb'), D = await box('.cdial'); await slide('translator style', '.cthumb', { x: d.x, y: d.y }, { x: D.l + D.w * (d.x < D.x ? .8 : .3), y: d.y }, 'x'); }
  console.log(bad ? 'SOMETHING IS LEFT BEHIND' : 'everything stays under the finger'); await b.close(); process.exitCode = bad ? 1 : 0;
})();
