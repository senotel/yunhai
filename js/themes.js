// Runs before the page paints (a plain script, not a module): the opening moment is shown once a session,
// and the look of the season is chosen from the date. Nothing here is needed for the course to work.
//
// Seasonal looks. A look is a few fine accents, the light on the wall and one quiet movement (css/themes.css).
// Fixed dates are written as MM-DD. Dates that follow the lunar calendar are written out for each year, because
// they cannot be worked out reliably in a browser: 2027 and 2028 are here (see docs/themes.md for the check).
// Outside the listed years those festivals are simply not shown. The first match wins.
(function () {
  var r = document.documentElement, opt = {};
  try { opt = (JSON.parse(localStorage.getItem('pomron.v1') || 'null') || {}).opt || {}; } catch (e) { /* storage may be blocked */ }
  try { if (sessionStorage.getItem('yunhai.seen')) r.classList.add('seen'); else sessionStorage.setItem('yunhai.seen', '1'); } catch (e) { /* shown each time, which is fine */ }
  if (opt.calm) r.setAttribute('data-calm', '');

  var LOOKS = [
    ['newyear', 'New Year', ['12-24', '01-03']],
    ['lantern', 'Lantern Festival', ['2027-02-20', '2027-02-21'], ['2028-02-09', '2028-02-10']],
    ['springfestival', 'Spring Festival', ['2027-01-20', '2027-02-19'], ['2028-01-10', '2028-02-08']],
    ['qingming', 'Qingming', ['2027-04-04', '2027-04-06'], ['2028-04-03', '2028-04-05']],
    ['dragonboat', 'Dragon Boat Festival', ['2027-06-07', '2027-06-09'], ['2028-05-26', '2028-05-28']],
    ['qixi', 'Qixi', ['2027-08-07', '2027-08-08'], ['2028-08-25', '2028-08-26']],
    ['midautumn', 'Mid-Autumn Festival', ['2027-09-13', '2027-09-15'], ['2028-10-01', '2028-10-03']],
    ['national', 'National Day', ['10-01', '10-07']],
    ['spring', 'Spring', ['03-01', '05-31']], ['summer', 'Summer', ['06-01', '08-31']], ['autumn', 'Autumn', ['09-01', '11-30']], ['winter', 'Winter', ['12-01', '02-29']]
  ];
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function within(k, a, b) {
    if (a.length === 10) return a <= k && k <= b;
    var md = k.slice(5); return a <= b ? a <= md && md <= b : md >= a || md <= b;   // a range may run over the end of the year
  }
  function lookOn(k) {
    for (var i = 0; i < LOOKS.length; i++) for (var j = 2; j < LOOKS[i].length; j++) if (within(k, LOOKS[i][j][0], LOOKS[i][j][1])) return LOOKS[i];
    return null;
  }
  // ?season=name or ?date=2027-02-01 shows a look for checking it; neither is kept
  function wanted() {
    var q = /[?&](season|date)=([\w-]+)/.exec(location.search);
    if (q && q[1] === 'season') for (var i = 0; i < LOOKS.length; i++) if (LOOKS[i][0] === q[2]) return LOOKS[i];
    return lookOn(q && q[1] === 'date' ? q[2] : key(new Date()));
  }
  function apply(on) {
    var look = on === false ? null : wanted();
    if (look) r.setAttribute('data-season', look[0]); else r.removeAttribute('data-season');
    // the layer that carries what moves on the wall: made once, moved by transform only (css/themes.css)
    var fx = function () { var w = document.querySelector('.wall'); if (w && !w.querySelector('.fx')) w.appendChild(document.createElement('i')).className = 'fx'; };
    if (document.querySelector('.wall')) fx(); else document.addEventListener('DOMContentLoaded', fx);
    return look;
  }
  self.Yunhai = { looks: LOOKS, lookOn: lookOn, season: apply, name: function () { var l = wanted(); return l ? l[1] : ''; } };
  apply(opt.fest !== false);
})();
