// With "Pinyin on new words only", a question never shows pinyin: it stands over a word on the screen that introduces it, and nowhere else.
// And back and forward: every exercise seen is still there, as it was left, and the last one is where the learner was.
// node tools/plain.cjs   (the app on http://localhost:8130, or AT)
const { chromium } = require('playwright'), AT = process.env.AT || 'http://localhost:8130/';
(async () => {
  const b = await chromium.launch(), bad = new Set(), ids = (process.env.IDS || 't1u1.l1 t1u1.l2 t1u1.p1 t1u1.g1 b1.z2 b1.z5').split(' '); let k = 0, seen = 0;
  await Promise.all([0, 1, 2].map(async () => { for (;;) {
    const id = ids[k++]; if (!id) return; const c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(), T = Date.now(); p.setDefaultTimeout(8000); p.on('pageerror', e => bad.add(`${id}: ${e.message}`));
    await p.goto(AT); await p.waitForSelector('#tabs a[aria-current]'); await p.evaluate(async id => { const s = await import('/js/store.js').catch(() => import('./js/store.js')); s.state.opt.stage = 5; s.state.opt.rd = 1; s.save(); location.hash = id; }, id); await p.waitForSelector('.pane');
    while (Date.now() - T < 20000 && !await p.$('.play.end')) {
      await p.waitForTimeout(220); const r = await p.evaluate(() => {
        const f = document.querySelector('.pane:not(.out)'); if (!f) return null; const t = (f.className.match(/is-(\w+)/) || [])[1], shown = e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width > 1;
        return { t, py: /^(word|show|char)$/.test(t) || f.querySelector('.foot.result,.joined') ? [] : [...f.querySelectorAll('.step small')].filter(e => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(e.textContent) && shown(e)).map(e => e.textContent) }; }); if (!r) continue; seen++;
      if (r.py.length) bad.add(`${id} ${r.t}: ${r.py.slice(0, 5).join(' ')}`);
      const go = await p.$('.pane:not(.out) .foot .go:not([disabled]):visible'); if (go) { await go.tap().catch(() => {}); continue; }
      const o = await p.$$('.pane:not(.out) .step button:not(.say):not([disabled]):visible'); if (o.length) await o[seen % o.length].tap({ timeout: 800 }).catch(() => {});
    }
    if (!await p.$('.play.end')) { const now = async () => { await p.waitForSelector('.pane:not(.out)'); return p.evaluate(() => { const f = document.querySelector('.pane:not(.out)'); return f?.matches('.is-wait,.is-mist') ? f.innerText.split('\n')[0] : f?.innerText || ''; }); };   // a talk goes on by itself: there the exercise is compared, not what has been said so far
      await p.waitForTimeout(900); const was = await now(); let n = 0; for (; n < 4 && await p.$('.hb:not([disabled])'); n++) { await p.tap('.hb'); await p.waitForTimeout(160); if (process.env.SAY) console.log(id, 'back', (await now()).slice(0, 50).replace(/\n/g, '/')); } for (; n > 0 && await p.$('.hf:not([disabled])'); n--) { await p.tap('.hf'); await p.waitForTimeout(160); if (process.env.SAY) console.log(id, 'on', (await now()).slice(0, 50).replace(/\n/g, '/')); } if (process.env.SAY) console.log(id, 'was', was.slice(0, 50).replace(/\n/g, '/')); if (n || await now() !== was) bad.add(`${id}: back and forward did not return to the same exercise`); }
    await c.close(); } }));
  await b.close(); if (bad.size) { console.log([...bad].join('\n')); process.exit(1); } console.log(`no pinyin in ${seen} looks at questions; back and forward return to the same place`);
})();
