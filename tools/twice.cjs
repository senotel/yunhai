// Nothing may be offered twice: on every page and with every fold opened, no two visible rows, options or buttons of one section say the same thing.
// node tools/twice.cjs (server on 8130)
const { chromium } = require('playwright');
const PAGES = 'learn discover cloud cloud.dictionary cloud.translate progress me settings cards courses streak xp'.split(' ');
const look = () => {
  const seen = new Map(), out = [], heads = [...document.querySelectorAll('main h3,main h2')].filter(x => x.checkVisibility());
  for (const e of document.querySelectorAll('main :is(li>button,li>a,.seg button,[role=radio]),dialog[open] li>button')) {
    if (!e.checkVisibility() || e.closest('.cal,.usec,.path')) continue;
    const t = e.innerText.trim().replace(/\s+/g, ' '); if (!/[A-Za-z]{3}/.test(t)) continue;
    const own = e.closest('ul,.seg,section') || e, k = heads.filter(x => x.compareDocumentPosition(e) & 4).pop();   // the last heading above it, or its own list where there is none
    let s = seen.get(k || own); if (!s) seen.set(k || own, s = new Set());
    if (s.has(t)) out.push(t); s.add(t);
  }
  return out;
};
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); let bad = 0;
  await Promise.all(PAGES.map(async h => {
    const p = await c.newPage(); await p.goto((process.env.AT || 'http://localhost:8130/') + '#' + h); await p.waitForSelector('main button, main a'); await p.waitForTimeout(1200);
    let r = await p.evaluate(look); const n = await p.locator('main [aria-expanded=false]').count();
    for (let i = 0; i < n; i++) { await p.locator('main [aria-expanded=false]').first().tap({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(500); r = r.concat(await p.evaluate(look)); }
    if (r.length) { bad++; console.log(h, 'says twice:', [...new Set(r)].join(' / ')); }
    await p.close();
  }));
  console.log(bad ? 'SAID TWICE' : 'nothing is said twice'); await b.close(); process.exitCode = bad ? 1 : 0;
})();
