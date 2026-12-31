// The first time something is moved in a way nobody was shown, it shows it itself, in under two seconds: a fingertip takes the thing, brings it
// part of the way and lets go. No words, no page of its own, once for each learner (kept on this device under yunhai.shown). It begins only when
// nothing was touched, and any touch or key ends it at once: whoever knows what to do is never held up.
const KEY = 'yunhai.shown';
const read = () => { try { return (localStorage.getItem(KEY) || '').split(' ').filter(Boolean); } catch { return []; } };
export const seen = kind => read().includes(kind);
export const learned = kind => { if (!seen(kind)) try { localStorage.setItem(KEY, [...read(), kind].join(' ')); } catch { /* shown again next time */ } };
// The steps that are done with a movement, and the name their showing is kept under. tests/show-how.test.js holds the steps to this list
export const HOW = { wait: 'wait', pull: 'pull', flick: 'flick', wheel: 'wheel', doors: 'doors', socket: 'socket', hinge: 'hinge', gaps: 'slot', rank: 'slot', place: 'place', do: 'do-', chain: 'chain', slot: 'slot', add: 'add', order: 'tiles', chat: 'tiles', speak: 'speak', tune: 'tune' };
// how far the thing has been brought at the time t, both 0 to 1: pressed, carried, held for a moment, let go
const soft = t => t * t * (3 - 2 * t);
export const path = t => t < .2 ? 0 : t < .6 ? soft((t - .2) / .4) : t < .7 ? 1 : t < .95 ? 1 - soft((t - .7) / .25) : 0;
const mid = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };

// host: the step. at: the element the fingertip holds, or a function that gives its place on the screen. move(q, turn): brings the thing to q, 0 to 1,
// and is given 0 at the end, whatever happens. turns: how many ways there are to show (two doors, two roads). after: how long nothing was touched
export function showHow(kind, host, { at, move = () => {}, turns = 1, after = 700, ms = 1500 }) {
  if (seen(kind)) return; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, long = turns > 1 ? 1000 : ms; let hand = null, over = false, turn = 0;
  const gone = () => !host.isConnected || !!host.closest('.pane.out'), ends = ['pointerdown', 'keydown'];
  const end = done => { if (over) return; over = true; clearTimeout(wait); ends.forEach(e => removeEventListener(e, touched, true)); hand?.remove(); if (hand) move(0, turn); if (done) learned(kind); };
  const touched = e => { if (e.type === 'keydown' || host.contains(e.target)) end(true); };   // they are doing it already
  const wait = setTimeout(() => {
    if (gone()) return end(false); hand = document.createElement('i'); hand.className = 'sh-hand'; hand.setAttribute('aria-hidden', 'true'); document.body.append(hand); let t0 = performance.now(), free = null;
    const step = now => {
      if (over) return; if (gone()) return end(false); const t = Math.min(1, Math.max(0, now - t0) / long), q = calm ? 0 : path(t); move(q, turn);
      // let go: the fingertip stays where it opened, and the thing goes home without it
      if (t < .7 || !free) free = typeof at === 'function' ? at(q, turn) : mid(at);
      hand.style.transform = `translate(${free[0].toFixed(1)}px,${free[1].toFixed(1)}px) scale(${t < .2 ? 1.35 - 1.75 * t : t < .7 ? 1 : 1 + (t - .7)})`; hand.style.opacity = t < .15 ? t / .15 : t < .7 ? 1 : Math.max(0, 1 - (t - .7) * 6);
      if (t < 1) return requestAnimationFrame(step); if (++turn < turns) { t0 = now; return requestAnimationFrame(step); } turn--; end(true);
    }; requestAnimationFrame(step);
  }, after);
  ends.forEach(e => addEventListener(e, touched, true));
}
