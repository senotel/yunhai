// Yunhai loading. start(root) takes over the loader that index.html paints inline (#yl) and returns
// { to(fraction), done() }. Progress only moves forward, eases between values and, while it waits,
// creeps a little toward the next value without ever claiming to be finished.
const STROKES = ['M22.5 12H41.5', 'M6 26H58', 'M31 26L16.9 46.9Q13.5 52 18.5 52H47.3A8.2 8.2 0 1 0 43.77 36.4A12.5 12.5 0 0 0 41.1 26'];   // img/mark.svg, stroke by stroke
export const MARKUP = '<i class="yl-g"></i><i class="yl-s"></i><i class="yl-s"></i><div class="yl-c">' + STROKES.map((d, i) => `<svg class="yl-m yl-${i + 1}" viewBox="0 0 64 64" aria-hidden="true"><path d="${d}"/><path pathLength="100" d="${d}"/></svg>`).reverse().join('') + '<i class="yl-x"><i class="yl-d"></i></i></div>';
const CAP = .96, FILL = 220, LEAVE = 320, now = () => performance.now();

export function start(root) {
  let el = root && root.classList && root.classList.contains('yl') ? root : document.getElementById('yl');
  if (!el) {   // no inline loader on this page: make one
    el = document.createElement('div'); el.id = 'yl'; el.className = 'yl'; el.innerHTML = MARKUP;
    el.setAttribute('role', 'progressbar'); el.setAttribute('aria-label', 'Loading Yunhai'); el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', 100);
    (root || document.body).append(el);
  }
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches || 'calm' in document.documentElement.dataset;
  let shown = Math.min(.6, parseFloat(getComputedStyle(el).getPropertyValue('--yl-p')) || 0);   // where the crawl before the script got to
  let goal = 0, since = now(), last = since, raf = 0, ending = null, said = -1;
  const paint = () => {
    el.style.setProperty('--yl-p', shown.toFixed(4));
    const v = Math.round(goal * 100); if (v !== said) el.setAttribute('aria-valuenow', said = v);
  };
  el.classList.add('yl-on'); el.style.transition = 'none'; paint();
  const frame = t => {
    const dt = Math.max(0, Math.min(64, t - last)); last = t;
    const reach = goal + (CAP - goal) * .5 * (1 - Math.exp(-(t - since) / 9000));   // waiting: drift toward half of what is left
    shown = Math.max(shown, shown + (Math.min(CAP, reach) - shown) * (1 - Math.exp(-dt / 170)));
    paint(); raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  function to(f) { f = Math.min(1, Math.max(0, +f || 0)); if (!ending && f > goal) { goal = f; since = now(); } }

  function done() {
    if (ending) return ending;
    cancelAnimationFrame(raf); goal = 1;
    const gone = () => { if (gone.home) gone.home.style.opacity = ''; el.remove(); };
    if (+getComputedStyle(el).opacity < .03) { gone(); return ending = Promise.resolve(); }   // ready before it ever showed: no flash
    return ending = new Promise(res => {
      let over = false;
      const end = () => { if (over) return; over = true; clearTimeout(guard); cancelAnimationFrame(raf); gone(); res(); };
      const guard = setTimeout(end, FILL + LEAVE + 40);   // a hidden tab gets no frames
      const from = shown, t0 = now();
      el.style.pointerEvents = 'none';
      // the logo comes to rest and flies to its own place on the page; where the page shows no logo it fades
      const c = el.querySelector('.yl-c'), o = +getComputedStyle(el).opacity, E = 'cubic-bezier(.5,0,.15,1)', opt = { delay: FILL, duration: LEAVE, easing: E, fill: 'both' };
      const home = !calm && o > .6 && [...document.querySelectorAll('.learn .hm svg,.brand .ymk')].find(x => { const r = x.getBoundingClientRect(); return r.width > 8 && r.top >= 0 && r.bottom < innerHeight; });
      el.style.animation = 'none'; el.style.opacity = o;
      if (!calm) for (const m of c.querySelectorAll('.yl-m')) { const t = getComputedStyle(m).transform; m.style.animation = 'none'; m.animate([{ transform: t }, { transform: 'none' }], { duration: FILL, easing: 'cubic-bezier(.3,1.6,.5,1)' }); }
      c.querySelector('.yl-x').animate([{ scale: 1, opacity: 1 }, { scale: 0, opacity: 0 }], { duration: FILL + 60, easing: 'ease-in', fill: 'both' });
      if (home) {
        const r = home.getBoundingClientRect(), q = c.getBoundingClientRect();
        c.style.transformOrigin = '0 0'; home.style.opacity = 0;
        c.animate([{ transform: 'none' }, { transform: `translate(${r.left - q.left}px,${r.top - q.top}px) scale(${r.width / q.width})` }], opt);
        gone.home = home;
      } else c.animate([{ opacity: 1 }, { opacity: 0 }], { ...opt, duration: LEAVE * .5 });
      el.querySelectorAll('.yl-s').forEach((s, i) => { s.animate([{ opacity: 1 }, { opacity: 0 }], opt); if (!calm) s.animate([{ translate: '0 0' }, { translate: `0 ${i ? 14 : 9}%` }], opt); });
      el.querySelector('.yl-g').animate([{ opacity: 1 }, { opacity: 0 }], opt).finished.then(end, end);
      const fill = t => {
        const k = Math.max(0, Math.min(1, (t - t0) / FILL)), e = 1 - (1 - k) ** 3;
        shown = from + (1 - from) * e; paint();
        if (k < 1) raf = requestAnimationFrame(fill);
      };
      raf = requestAnimationFrame(fill);
    });
  }
  return { to, done, el };
}

// The small bar for inside a page. bar(host) shows it waiting; to(f) gives it a known amount; done() takes it away.
export function bar(host) {
  const el = document.createElement('i'); el.className = 'ybar'; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-label', 'Loading');
  host.append(el); let p = 0;
  return {
    el,
    to(f) { p = Math.max(p, Math.min(1, +f || 0)); el.classList.add('ybar-set'); el.style.setProperty('--p', p); el.setAttribute('aria-valuenow', Math.round(p * 100)); },
    done() { this.to(1); el.classList.add('ybar-out'); return new Promise(r => setTimeout(() => { el.remove(); r(); }, 200)); }
  };
}
