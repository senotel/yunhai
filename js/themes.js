// Runs before the page paints (a plain script, not a module): the opening moment is shown once a session,
// and the look of the season is chosen from the date. Nothing here is needed for the course to work.
(function () {
  var r = document.documentElement, opt = {};
  try { opt = (JSON.parse(localStorage.getItem('pomron.v1') || 'null') || {}).opt || {}; } catch (e) { /* storage may be blocked */ }
  try { if (sessionStorage.getItem('yunhai.seen')) r.classList.add('seen'); else sessionStorage.setItem('yunhai.seen', '1'); } catch (e) { /* shown each time, which is fine */ }
  if (opt.calm) r.setAttribute('data-calm', '');
})();
