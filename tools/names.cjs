// No language name may be cut: every language in the dictionary's bar, in the list and on the button of a word page, at four widths and with big letters.
// node tools/names.cjs (server on 8130)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const L = JSON.parse(fs.readFileSync(__dirname + '/../data/lang/list.json')), b = await chromium.launch(); let bad = 0;
  await Promise.all([[320, 1], [360, 1], [393, 1.3], [430, 1]].map(async ([w, big]) => {
    const p = await b.newPage({ viewport: { width: w, height: 800 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await p.goto('http://localhost:8130/#cloud.dictionary'); await p.waitForSelector('#dfind'); await p.waitForTimeout(700);
    if (big > 1) await p.addStyleTag({ content: `html{font-size:${big * 100}%}` });
    const r = await p.evaluate(async L => {
      const { fitName, wholeName } = await import('./js/lang-pick.js'), n = document.querySelector('.xxn'), B = n.parentElement, out = [], used = {}; B.style.overflow = 'visible';
      for (const [c, own, e, s] of L) { const t = fitName(n, { c, n: own, e, s }, B.clientWidth - 25), a = n.getBoundingClientRect(), z = B.getBoundingClientRect(), i = B.querySelector('.ic').getBoundingClientRect(); if (a.left < z.left + 1 || i.right > z.right - 1 || a.right > i.left + 1 || n.scrollWidth > n.clientWidth + 1) out.push('bar ' + t); const k = t === s && t.length < 4 && t !== own ? 'short' : 'whole'; used[k] = (used[k] || 0) + 1; }
      const btn = document.createElement('div'); btn.className = 'dmh'; btn.innerHTML = '<h3>Significations</h3><button class="btn small lgb"></button>'; document.querySelector('.page').append(btn); const g = btn.lastChild;
      for (const [c, own, e, s] of L) { g.textContent = wholeName({ c, n: own, e, s }); const r = g.getBoundingClientRect(); if (g.scrollWidth > g.clientWidth + 1 || r.right > innerWidth - 15 || g.scrollHeight > g.clientHeight + 1) out.push('button ' + g.textContent); }
      return [out.length, out.slice(0, 8), used];
    }, L);
    await p.evaluate(() => { document.querySelector('.dmh')?.remove(); }); await p.reload(); await p.waitForSelector('#dfind'); await p.waitForTimeout(500); await p.tap('[data-part=xx]'); await p.waitForTimeout(1200);
    const q = await p.evaluate(() => { const l = [...document.querySelectorAll('.lgi')], P = document.querySelector('.lgl').getBoundingClientRect(); return [l.length, l.filter(e => { const R = e.getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || [...e.children].some(x => { const a = x.getBoundingClientRect(); return x.scrollWidth > x.clientWidth + 1 || a.right > R.right - 10 || a.top < R.top || a.bottom > R.bottom; }); }).map(e => e.innerText.replace(/\n/g, ' / ')).slice(0, 8)]; });
    bad += r[0] + q[1].length; console.log(w, 'px: cut in bar or button', JSON.stringify(r), '| list of', q[0], 'cut', JSON.stringify(q[1])); await p.close();
  })); console.log(bad ? 'NAMES ARE CUT' : 'every language name is whole'); await b.close(); process.exitCode = bad ? 1 : 0;
})();
