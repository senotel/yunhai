const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch();
  for (const file of ['index.html', 'standalone.html']) for (const w of [360, 393, 1280]) for (const scheme of ['dark', 'light']) {
    const c = await b.newContext({ viewport: { width: w, height: w > 900 ? 800 : 800 }, colorScheme: scheme, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
    await p.addInitScript(() => { window.__n = 0; const P = AudioBufferSourceNode.prototype, s = P.start; P.start = function () { window.__n++; return s.apply(this, arguments); }; });
    await p.goto('http://localhost:8361/' + file); await p.waitForFunction(() => /Ready|Loaded/.test(document.querySelector('#state').textContent));
    const state = await p.textContent('#state');
    const over = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll('button,select')].filter(e => e.getBoundingClientRect().height < 43.5).length]);
    if (file === 'index.html') await p.screenshot({ path: `shots/page_${w}_${scheme}.png`, fullPage: true });
    const btns = await p.$$('button:not(#copy)'); for (const x of btns) { await x.click(); await p.waitForTimeout(15); }
    await p.check('input[name=pick-right][value=b]'); await p.check('input[name=pick-tap][value=c]'); await p.selectOption('.row[data-id=medal] select', 'Too loud'); await p.fill('#notes', 'test note');
    await p.check('#withvoice'); await p.click('[data-p="a/right1a"]'); await p.waitForTimeout(300);
    await p.click('#copy'); await p.waitForTimeout(200);
    const res = await p.inputValue('#out'), clip = await p.evaluate(() => navigator.clipboard.readText().catch(e => 'ERR ' + e.message)), said = await p.textContent('#said'), n = await p.evaluate(() => window.__n);
    console.log(file, w, scheme, '|', state.slice(0, 6), '| scrollW/innerW/small', over.join('/'), '| buttons', btns.length, 'plays', n, '| copied', clip === res, '|', said.slice(0, 22), '| errs', errs.length ? errs : 0);
    if (w === 393 && scheme === 'dark' && file === 'index.html') console.log(res);
    await c.close();
  }
  await b.close();
})();
