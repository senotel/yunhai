// Nothing snaps open. The Reading row unfolds over the page (the page stands still, and the menu passes through sizes in between, opening and
// folding), in Settings and in a lesson; what opens in place opens at a pace. node tools/unfold.cjs [port]
const { chromium } = require('playwright'), AT = `http://localhost:${process.argv[2] || 8130}/`;
(async () => {
  const b = await chromium.launch(), bad = [], c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => bad.push(e.message));
  // how many sizes a thing passes through after a tap
  const sizes = (tap, what, shape) => p.evaluate(async ([tap, what, shape]) => { const seen = new Set(), t = performance.now(); document.querySelector(tap).click(); while (performance.now() - t < 900) { const e = document.querySelector(what); if (e) seen.add(shape ? getComputedStyle(e).clipPath : Math.round(e.getBoundingClientRect().height)); await new Promise(requestAnimationFrame); } return seen.size; }, [tap, what, shape]);
  const row = async where => {
    await p.waitForSelector('[data-read]'); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('[data-read]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
    const tops = () => p.evaluate(() => [...document.querySelectorAll('[data-panel] h3')].map(h => Math.round(h.getBoundingClientRect().top)).join()), was = await tops();
    if (await sizes('[data-read]', '.unf-cut', true) < 5) bad.push(`${where}: the choices snap open`); if (await tops() !== was) bad.push(`${where}: the page moved when the choices opened`);
    if (await sizes('.unf button:nth-child(3)', '.unf-cut', true) < 5) bad.push(`${where}: the choices snap shut`); if (await tops() !== was || await p.$('.unf')) bad.push(`${where}: not folded back as it was`);
    if (!/Characters only/.test(await p.innerText('[data-read]'))) bad.push(`${where}: the row does not show the choice`);
  };
  await p.goto(AT + '#settings'); await row('Settings');
  await p.evaluate(() => { location.hash = 'b2.z3'; }); await p.waitForSelector('.pane'); await p.waitForTimeout(900);
  await p.evaluate(() => [...document.querySelectorAll('.ptop button')].at(-1).click()); await p.waitForTimeout(600); await p.evaluate(() => document.querySelector('[data-lm=set]')?.click()); await row('In a lesson');

  await b.close(); if (bad.length) { console.log(bad.join('\n')); process.exit(1); } console.log('the choices unfold and fold, and the page stands still');
})();
