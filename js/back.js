// One rule for Back (the Android edge swipe, the Back button, the browser's arrow), everywhere:
//   it closes the top sheet or popup; in a lesson or a deck it asks before leaving; from any other page it goes to Learn;
//   from Learn, with nothing open, it leaves the app like any page.
//
// How: the app keeps just two history entries. E0 is Learn. E1 is "somewhere in the app": every other page, a lesson, an
// open sheet. Moving between pages rewrites E1 in place, so the stack never grows and Back always lands on E0, where
// this file decides what Back means and, when the learner is to stay, steps forward onto E1 again. Stepping forward adds
// no entry, which matters: Chrome skips, on Back, entries that a page added without a touch, and inside a frame that
// would throw the learner out of the app altogether. E1 is only ever added during a tap.
const ROOT = h => !h || h === 'learn';
const clean = h => { try { return decodeURIComponent(String(h || '').replace(/^#/, '')); } catch { return ''; } };
const url = h => location.pathname + location.search + (ROOT(h) ? '' : '#' + h);
let idx = 0, cur = 'learn', route = () => {}, back = () => 'learn', layered = () => false, wait = null, traversing = false, busy = false;
const jobs = [];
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
const keep = () => { try { sessionStorage.setItem('pomron.at', cur); } catch { /* storage may be blocked */ } };
// the old page hears that it is being left before the new one opens
const show = (how = {}) => { keep(); dispatchEvent(new Event('yh:nav')); route(how); };

// Go to a page of the app. Learn is always E0; anything else lives in E1.
export function go(h, how = {}) {
  h = clean(h) || 'learn';
  if (ROOT(h)) { if (idx > 0) { work(hop(-idx)); work(set(0, 'learn')); } idx = 0; cur = 'learn'; }
  else if (idx === 0) { work(set(0, 'learn')); work(set(1, h, true)); idx = 1; cur = h; }
  else { work(set(idx, h)); cur = h; }
  show(how);
}
// A sheet or popup opened on Learn needs E1 under it, and gives it back when it closes.
function arm() {
  if (history.state?.yh == null) return;   // a page set through location.hash is on its way: its own hashchange, a moment later, puts the entries in order
  if (idx === 0 && (!ROOT(cur) || layered())) { work(set(0, 'learn')); work(set(1, cur, true)); idx = 1; }
  else if (idx > 0 && ROOT(cur) && !layered()) { work(hop(-idx)); idx = 0; }
}
export const settle = () => setTimeout(arm, 0);

export function start(h0, onRoute, onBack, isLayered) {
  route = onRoute; back = onBack; layered = isLayered;
  const at = history.state?.yh;
  if (at >= 1) { idx = at; cur = clean(location.hash) || 'learn'; if (ROOT(cur)) work(set(idx, 'learn')); }
  else { idx = 0; cur = clean(h0) || 'learn'; try { history.replaceState({ yh: 0 }, '', location.href); } catch { /* as above */ } }

  addEventListener('popstate', e => {
    if (e.state?.yh == null && !wait) return;   // a fragment set by other code: a new entry, dealt with at hashchange below
    mute();
    if (wait) { const done = wait; wait = null; done(); return; }
    const to = e.state?.yh ?? 0;
    if (to > idx) { idx = to; cur = clean(location.hash) || 'learn'; return show(); }   // the browser's Forward
    const was = idx, act = back();
    if (act === 'stay') work(hop(was - to));
    else if (ROOT(act)) { work(hop(-to)); work(set(0, 'learn')); idx = 0; cur = 'learn'; show({ back: true }); }
    else { work(hop(was - to)); work(set(was, act)); cur = act; show({ back: true }); }
  });
  // code that sets location.hash itself (tabs, sets) makes an entry of its own: fold it into the two
  addEventListener('hashchange', () => {
    if (traversing || wait || history.state?.yh != null) return;
    const h = clean(location.hash) || 'learn';
    if (ROOT(h)) { work(hop(-(idx + 1))); work(set(0, 'learn')); idx = 0; cur = 'learn'; }
    else if (idx === 0) { work(set(1, h)); idx = 1; cur = h; }
    else { const i = idx; work(hop(-1)); work(set(i, h)); cur = h; }
    show();
  });
  // links inside the app
  document.addEventListener('click', e => {
    const a = !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0 && e.target.closest?.('a[href^="#"]');
    if (a) { e.preventDefault(); go(a.getAttribute('href'), { back: a.hasAttribute('data-back') }); }
    settle();
  });
  addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') settle(); });
  document.getElementById('sheet')?.addEventListener('close', settle);
  keep();
}
