// node tools/tabs.cjs   with the site on port 8130
// The glass in the tab bar lies on the open tab, always: after every way in, after a lesson hid the bar while the screen changed size,
// after the phone was turned, after a page changed under a finger that was still down. The same for every row of choices on the pages.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage(), out = []; let n = 0; p.on('pageerror', e => out.push('ERROR ' + e.message));
  const wait = t => p.waitForTimeout(t), go = async h => { await p.evaluate(h => { location.hash = h; }, h); await wait(750); };
  const see = async (how, want) => { n++; const r = await p.evaluate(() => { const L = document.querySelector('#tabs .tl').getBoundingClientRect(), on = document.querySelector('#tabs a[aria-current]'), a = on?.getBoundingClientRect(); return { tab: on?.dataset.i, off: a ? Math.hypot(L.left + L.width / 2 - a.left - a.width / 2, L.top + L.height / 2 - a.top - a.height / 2) : 999, w: a?.width, all: document.querySelectorAll('#tabs a[aria-current]').length }; });
    if (!r.w) out.push(`${how}: the bar is not there`); else if (r.all !== 1 || r.off > 1.5) out.push(`${how}: the glass is ${Math.round(r.off)} px from ${r.tab}`); if (want && r.tab !== want) out.push(`${how}: ${r.tab} is open, not ${want}`); };
  await p.goto('http://localhost:8130/'); await p.waitForSelector('#tabs a'); await wait(900); await see('at the start', 'learn');
  const T = { learn: 'learn', discover: 'discover', cloud: 'cloud', progress: 'progress', me: 'me', settings: 'me', 'cloud.translator': 'cloud', cards: 'cloud', courses: 'learn', week: 'progress' };
  for (const [h, t] of Object.entries(T)) { await go(h); await see('page ' + h, t); }
  // tapped, one after the other and in a hurry
  const tap = async i => { const r = await p.evaluate(i => { const q = document.querySelectorAll('#tabs a')[i].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, i); await p.touchscreen.tap(...r); };
  const names = ['learn', 'discover', 'cloud', 'progress', 'me']; for (const i of [2, 0, 4, 1, 3]) { await tap(i); await wait(800); await see('tap on ' + names[i], names[i]); } for (const i of [0, 3, 1, 4, 2]) { await tap(i); await wait(60); } await wait(900); await see('quick taps', 'cloud');
  // in a lesson the bar is hidden; the screen changes size meanwhile
  for (const h of ['b1.z1', 't1u1.l1', 'first.way']) { await go(h); await p.setViewportSize({ width: 393, height: 760 }); await wait(200); await p.setViewportSize({ width: 393, height: 852 }); await wait(200); await go('cloud'); await see('after ' + h, 'cloud'); await go('me'); await see('after ' + h + ', then Me', 'me'); }
  for (const w of [360, 700, 1100, 393]) { await p.setViewportSize({ width: w, height: 852 }); await wait(250); await see('at width ' + w, 'me'); }
  // the page changes under a finger that is still down on the bar
  await p.evaluate(() => { const a = document.querySelectorAll('#tabs a')[4], r = a.getBoundingClientRect(); a.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, pointerId: 7, clientX: r.left + 9, clientY: r.top + 9 })); }); await wait(60); await go('progress'); await see('with a finger down', 'progress');
  // hidden from the very first moment: a link straight into a lesson
  const q = await c.newPage(); await q.goto('http://localhost:8130/#b1.z1'); await q.waitForTimeout(1500); await q.close();
  // the rows of choices: what looks chosen is what is chosen
  for (const h of ['cloud.dictionary', 'cards', 'settings', 'me', 'cloud.translator', 'progress', 'courses']) { await go(h); const r = await p.evaluate(async () => { const bad = []; for (const s of document.querySelectorAll('.seg')) { if (!s.offsetWidth) continue; const bs = [...s.querySelectorAll('button')]; for (const b of bs) { b.click(); await new Promise(r => setTimeout(r, 480)); if (!s.isConnected || !b.isConnected) break; const k = bs.findIndex(x => x.getAttribute('aria-pressed') === 'true' || x.getAttribute('aria-checked') === 'true' || x.getAttribute('aria-selected') === 'true'), i = +(getComputedStyle(s).getPropertyValue('--i') || 0); if (k !== i) bad.push(`${b.textContent.trim()}: chosen ${k}, glass on ${i}`); } } return bad; }); n++; out.push(...r.map(x => h + ' ' + x)); }
  await b.close(); if (out.length) { console.log(out.join('\n')); console.log('THE GLASS IS ON THE WRONG TAB'); process.exit(1); } console.log(`the glass is on the open tab, ${n} looks`);
})();
