// node tools/back.cjs   with the site on port 8130
// Back returns to the page you were on before, as you left it (place and typed text), whichever way: the phone's Back or the arrow on
// the page. And the flash cards: a deck holds the number it says, a remembered card does not come back, a forgotten one does.
const { chromium } = require('playwright');
const seed = () => { if (localStorage['pomron.v1']) return; const t = Date.now(), done = {}, cards = {}; for (const u of ['t1u1', 't1u2']) 'l1 l2 l3 l4 p1 p2 p3 p4 x1 r1 r2 t1 t2 d s k v g1 g2'.split(' ').forEach(n => done[u + '.' + n] = { t: t - 3 * 864e5, s: 95 });
  fetch('data/words.json').then(r => r.json()).then(ws => { ws.slice(0, 30).forEach((w, i) => cards[w.k || w[0]] = { s: 3, d: 5, t: t - 9e8, due: i < 11 ? t - 1e8 : t + 5e8, n: 2, l: 0, g: 2, gd: 1 }); localStorage['pomron.v1'] = JSON.stringify({ done, cards, stars: {}, days: {}, opt: { t, rd: 1, sn: 1, m2: 1, show: 'new', src: ['due', 'weak', 'new'], mode: 'read' } }); }); };
(async () => {
  const b = await chromium.launch(), out = [], bad = m => out.push(m);
  const open = async (wait = true) => { const c = await b.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => bad('ERROR ' + e.message)); await p.addInitScript(seed); await p.goto('http://localhost:8130/'); await p.waitForFunction(() => localStorage['pomron.v1']); await p.reload(); await p.waitForSelector('#tabs a'); await p.waitForTimeout(700); return p; };
  const at = p => p.evaluate(async () => (await import('/js/back.js')).here()), y = p => p.evaluate(() => Math.round(scrollY)), wait = (p, t = 650) => p.waitForTimeout(t);
  const to = async (p, h) => { await p.evaluate(h => { const a = document.createElement('a'); a.href = '#' + h; document.body.append(a); a.click(); a.remove(); }, h); await wait(p, 800); };
  const back = async p => { await p.evaluate(() => history.back()); await wait(p); }, arrow = async p => { const a = await p.$('[data-back]'); if (a) await a.evaluate(e => e.click()); else await p.evaluate(() => history.back()); await wait(p); };
  const near = (a, b) => Math.abs(a - b) < 4;
  const WAYS = [['progress', 'xp'], ['cloud', 'settings'], ['discover', 'cards'], ['cloud.dictionary.lv5', 'cloud.explorer.学习'], ['me', 'navigator'], ['settings', 'settings.more'], ['settings.more', 'settings.licenses'], ['courses', 'courses.summit'], ['progress', 'streak'], ['cloud.explorer.学习', 'cloud.pronunciation.你好'], ['learn', 'cloud.dictionary'], ['progress', 'cards'], ['learn', 'progress'], ['cloud', 'navigator'], ['discover', 'learn']];
  const walk = part => async () => {
    const p = await open();
    for (const [from, on] of WAYS.filter((_, i) => i % 3 === part)) for (const how of [back, arrow]) {
      await to(p, from); const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight), want = Math.min(max, 260); await p.evaluate(w => scrollTo(0, w), want); await wait(p, 120); const was = await y(p);
      await to(p, on); if (await at(p) !== on) { bad(`${from} > ${on}: opened ${await at(p)}`); continue; } await how(p);
      const h = await at(p); if (h !== from) bad(`${from} > ${on} > ${how === back ? 'Back' : 'arrow'}: landed on ${h}`); else if (!near(await y(p), was)) bad(`${from} > ${on} > back: was at ${was}, now at ${await y(p)}`);
    }
    if (part) return p.close();
    // a long way in and all the way out again, and no going round in circles
    for (const h of ['learn', 'cloud', 'progress', 'cloud', 'me']) await to(p, h); const seen = []; for (let i = 0; i < 3; i++) { await back(p); seen.push(await at(p)); } if (seen.join() !== 'cloud,progress,learn') bad('the way out: ' + seen);
    await p.close();
  };
  // how much stands on the page once it has stopped filling: a busy machine shows the short list first
  const still = async p => { let was = -1; for (let i = 0; i < 12; i++) { const n = await p.evaluate(() => document.querySelector('main').innerText.length); if (n === was) return n; was = n; await wait(p, 500); } return was; };
  const typed = async () => { const p = await open(); await to(p, 'cloud.dictionary'); await p.fill('.search input', 'study'); await wait(p, 900); const n = await still(p); await to(p, 'settings'); await back(p); await wait(p, 600); const v = await p.inputValue('.search input'), m = await still(p); if (v !== 'study' || Math.abs(m - n) > 40) bad(`dictionary: typed “study”, came back to “${v}” (${n} > ${m})`);
    await to(p, 'progress'); await to(p, 't1u1.l1'); await wait(p, 1500); await back(p); if (await at(p) !== 'progress') bad('lesson from Progress, not begun, Back: ' + await at(p)); await p.close(); };
  const cards = async () => { const p = await open(); await to(p, 'cards'); const row = await p.evaluate(() => document.querySelector('[data-id=due] .un').innerText.match(/\d+/)?.[0]), btn = await p.textContent('.begin'); if (row !== '11' || btn.trim() !== 'Review 11') bad(`due says ${row}, button says “${btn}”`);
    await p.click('.begin'); await wait(p, 600); const met = {}; let n = 0; for (; n < 40 && await p.$('.fc:not(.gone)'); n++) { const w = await p.evaluate(() => document.querySelector('.fc:not(.gone)').w.k), c = await p.textContent('.deck .count'); if (!/\/11$/.test(c)) bad('counter ' + c); met[w] = (met[w] || 0) + 1; await p.evaluate(() => document.querySelector('.show').click()); await wait(p, 160); const g = n < 2 || n === 11 ? 1 : 3; await p.evaluate(g => document.querySelector(`.fr [data-g="${g}"]`).click(), g); await wait(p, 480); }
    const t = Object.values(met).sort().join(''); if (t !== '11111111123') bad('times each card was shown: ' + t); const end = await p.innerText('main'); if (!/9\s*of 11/.test(end)) bad('end page: ' + end.slice(0, 60)); await p.click('.bk1'); await wait(p); if (await at(p) !== 'cards') bad('Done goes to ' + await at(p)); if (await p.$('[data-id=due]')) bad('something is still due after all were remembered');
    await to(p, 'cards'); await p.click('.begin').catch(() => {}); await wait(p, 500); await back(p); if (await at(p) !== 'cards' || await p.$('.deck')) bad('Back from a deck: ' + await at(p)); await p.close(); };
  const run = f => f().catch(e => bad(f.name + ' ' + e.message.slice(0, 200))); await Promise.all([walk(0), walk(1), walk(2), typed, cards].map(run));
  await b.close(); console.log(out.length ? out.join('\n') + '\nBACK OR THE CARDS ARE WRONG' : 'back returns to where you were, and a deck holds what it says'); process.exit(out.length ? 1 : 0);
})();
