// Today's three actions: short, each one thing that can be finished, chosen by the course and by what is coming up in the calendar.
//   actions({ course, plan, due, reviewed, stops, tools, day }) -> [{ id, t, n, at, ic, href? , plan? }], three at most. Pure: tests/today.test.js
// plan: the nearest dated plan's own goals for today, already labelled: [{ t, ic, n, at, i }]. They come first, then the course fills the rest.
// Nothing is asked for that cannot be done now: no reviews when none are due, no lesson in a course that has none yet.
export const DO = { listen: ['Listen', 'headphones'], speak: ['Speak', 'speaking'], read: ['Read', 'book'], write: ['Write', 'pencil'], tones: ['Say the tones', 'sound'], grammar: ['Learn one pattern', 'list'] };
// what each course asks for: lessons a day, the most reviews, and the skills it leans on, one after another through the week
export const COURSE = {
  summit: { stops: 1, cards: 30, skills: ['listen', 'write', 'read', 'speak', 'grammar', 'listen', 'read'] },
  rush: { stops: 3, cards: 80, skills: ['read', 'listen', 'write', 'grammar', 'read', 'listen', 'speak'] },
  horizon: { stops: 1, cards: 20, skills: ['speak', 'listen', 'speak', 'listen', 'tones', 'speak', 'listen'] },
  way: { stops: 1, cards: 15, skills: ['speak', 'listen', 'speak', 'tones', 'speak', 'listen', 'read'] },
  winds: { stops: 1, cards: 30, skills: ['read', 'speak', 'write', 'listen', 'read', 'speak', 'write'] },
  gale: { stops: 2, cards: 60, skills: ['speak', 'write', 'listen', 'read', 'speak', 'write', 'listen'] }
};
const many = (n, one, more) => n === 1 ? one : `${n} ${more}`;
export function actions({ course = 'summit', live = true, plan = [], due = 0, reviewed = 0, stops = 0, tools = {}, day = 0 }) {
  const c = COURSE[course] || COURSE.summit, out = plan.slice(0, 2).map(p => ({ ...p, id: 'plan' + p.i, plan: true }));
  const has = ic => out.some(x => x.ic === ic);
  if (live && !has('learn')) out.push({ id: 'stop', t: `Finish ${many(c.stops, '1 lesson', 'lessons')}`, ic: 'learn', n: c.stops, at: Math.min(c.stops, stops), href: '#next' });
  const n = Math.min(c.cards, due + reviewed); if (n && !has('cards')) out.push({ id: 'cards', t: `Review ${many(n, '1 word', 'words')}`, ic: 'cards', n, at: Math.min(n, reviewed), href: '#cards' });
  for (let k = 0; out.length < 3 && k < c.skills.length; k++) { const s = c.skills[(day + k) % c.skills.length], [t, ic] = DO[s]; if (has(ic)) continue; out.push({ id: s, t, ic, n: 1, at: Math.min(1, tools[s] || 0), href: '#tools.' + s }); }
  return out.slice(0, 3);
}
