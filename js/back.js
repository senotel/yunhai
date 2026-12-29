// One rule for Back (the Android edge swipe, the Back button, the browser's arrow, and the arrow at the top of a page), everywhere:
//   it closes the top sheet or popup; in a lesson or a deck it asks before leaving; from any page it returns to the page you were on
//   before, as you left it; from Learn, with nowhere left to return to, it leaves the app like any page.
//
// The way you came is kept in `trail`. A page is in it once: going to it again moves it to the end, so Back never goes round in circles.
//
// How: the app keeps just two history entries. E0 is Learn with an empty trail. E1 is "somewhere in the app": every other page, a
// lesson, an open sheet. Moving between pages rewrites E1 in place, so the stack never grows and Back always lands on E0, where
// this file decides what Back means and, when the learner is to stay, steps forward onto E1 again. Stepping forward adds
// no entry, which matters: Chrome skips, on Back, entries that a page added without a touch, and inside a frame that
// would throw the learner out of the app altogether. E1 is only ever added during a tap.
const ROOT = h => !h || h === 'learn';
const clean = h => { try { return decodeURIComponent(String(h || '').replace(/^#/, '')); } catch { return ''; } };
const url = h => location.pathname + location.search + (ROOT(h) ? '' : '#' + h);
let idx = 0, cur = 'learn', route = () => {}, back = () => 'learn', passing = () => false, layered = () => false, wait = null, traversing = false, busy = false;
const jobs = [];
let trail = [];
const atRoot = () => ROOT(cur) && !trail.length;
export const here = () => cur;
// history work is done in order; a step through history only finishes when its popstate arrives
function work(job) { jobs.push(job); if (!busy) drain(); }
function drain() {
  busy = true;
  while (jobs.length) {
    const r = jobs.shift()();
    if (r && r.then) { r.then(drain, drain); return; }
  }
  busy = false;
}
const hop = n => () => n ? new Promise(done => {
  wait = done; try { history.go(n); } catch { wait = null; return done(); }
  setTimeout(() => { if (wait === done) { wait = null; done(); } }, 700);
}) : null;
const set = (i, h, push) => () => { try { history[push ? 'pushState' : 'replaceState']({ yh: i }, '', url(h)); } catch { /* a sandbox may refuse: Back then behaves as the browser decides */ } };
const mute = () => { traversing = true; setTimeout(() => { traversing = false; }, 0); };
const keep = () => { try { sessionStorage.setItem('pomron.at', cur); sessionStorage.setItem('pomron.trail', JSON.stringify(trail)); } catch { /* storage may be blocked */ } };
// the old page hears that it is being left before the new one opens
const show = (how = {}) => { keep(); dispatchEvent(new Event('yh:nav')); route(how); };

// The page being left joins the trail, unless it was only passed through (a finished lesson). how.back: this is a way back, not on:
// to a page of the trail if it is there. how.fresh: a new start, nothing to return to.
function leave(h, how) {
  if (how.fresh) trail = [];
  else if (how.back) { const i = trail.lastIndexOf(h); if (i >= 0) trail.length = i; }
  else if (h !== cur) { const was = cur; trail = trail.filter(x => x !== h && x !== was); if (!passing(was)) trail.push(was); if (trail.length > 30) trail.shift(); }
  cur = h;
}
// Where Back leads from here; `up` when the page was opened by a link and nothing came before it
const before = up => { const h = up?.[0] === '=' ? up.slice(1) : trail.pop() ?? up; cur = clean(h) || 'learn'; };
// While Back is being answered, history already stands on E0: a page opened by the answer itself (the X of a lesson's first screen) is only
// noted here, and set in place once the answer is known. Stepping back a second time would leave the app.
let answering = false, moved = false;
const place = () => { if (answering) { moved = true; return; } if (atRoot()) { if (idx > 0) work(hop(-idx)); work(set(0, 'learn')); idx = 0; } else if (idx === 0) { work(set(0, 'learn')); work(set(1, cur, true)); idx = 1; } else work(set(idx, cur)); };

// Go to a page of the app. Learn with nothing before it is E0; anything else lives in E1.
export function go(h, how = {}) { leave(clean(h) || 'learn', how); place(); show(how); }
// The arrow at the top of a page: the same as Back
export function goBack(up = 'learn') { before(up); place(); show({ back: true }); }
// A sheet or popup opened on Learn needs E1 under it, and gives it back when it closes.
function arm() {
  if (history.state?.yh == null) return;   // a page set through location.hash is on its way: its own hashchange, a moment later, puts the entries in order
  if (idx === 0 && (!atRoot() || layered())) { work(set(0, 'learn')); work(set(1, cur, true)); idx = 1; }
  else if (idx > 0 && atRoot() && !layered()) { work(hop(-idx)); idx = 0; }
}
export const settle = () => setTimeout(arm, 0);

export function start(h0, onRoute, onBack, isLayered, isPassing) {
  route = onRoute; back = onBack; layered = isLayered; passing = isPassing;
  const at = history.state?.yh;
  if (at >= 1) { idx = at; cur = clean(location.hash) || 'learn'; try { trail = JSON.parse(sessionStorage.getItem('pomron.trail')) || []; } catch { trail = []; } if (ROOT(cur)) work(set(idx, 'learn')); }
  else { idx = 0; cur = clean(h0) || 'learn'; try { history.replaceState({ yh: 0 }, '', location.href); } catch { /* as above */ } }

  addEventListener('popstate', e => {
    if (e.state?.yh == null && !wait) return;   // a fragment set by other code: a new entry, dealt with at hashchange below
    mute();
    if (wait) { const done = wait; wait = null; done(); return; }
    const to = e.state?.yh ?? 0;
    if (to > idx) { idx = to; leave(clean(location.hash) || 'learn', {}); return show(); }   // the browser's Forward
    const was = idx; answering = true; moved = false; let act; try { act = back(); } finally { answering = false; }
    const land = () => { if (atRoot()) { work(hop(-to)); work(set(0, 'learn')); idx = 0; } else { work(hop(was - to)); work(set(was, cur)); } };
    if (moved) land();
    else if (act === 'stay') work(hop(was - to));
    else { before(act); land(); show({ back: true }); }
  });
  // code that sets location.hash itself (tabs, sets) makes an entry of its own: fold it into the two
  addEventListener('hashchange', () => {
    if (traversing || wait || history.state?.yh != null) return;
    leave(clean(location.hash) || 'learn', {});
    if (atRoot()) { work(hop(-(idx + 1))); work(set(0, 'learn')); idx = 0; }
    else if (idx === 0) { work(set(0, 'learn')); work(set(1, cur)); idx = 1; }
    else { const i = idx; work(hop(-1)); work(set(i, cur)); }
    show();
  });
  // links inside the app
  document.addEventListener('click', e => {
    const a = !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0 && e.target.closest?.('a[href^="#"]');
    if (a) { e.preventDefault(); a.hasAttribute('data-back') ? goBack(a.getAttribute('href')) : go(a.getAttribute('href')); }
    settle();
  });
  addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') settle(); });
  document.getElementById('sheet')?.addEventListener('close', settle);
  keep();
}
