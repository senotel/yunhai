// What this learner seems to care about, from what they did on this phone: courses liked, made and finished, themes searched for in
// Discover, dates in the calendar. No page here: tested in node (tests/forget.test.js). Used for the course that comes with the Replay.
// -> [{ q: what to look words up by, why, name }], strongest first, one for each reason
const TRIP = 'travel hotel railway ticket luggage tourist', HOLIDAY = 'family holiday food celebrate';
export function interests({ dates = [], liked = [], own = [], done = [], searched = [], days = 0, next = [] }) {
  const out = [], seen = new Set(), add = (q, why, name) => { const k = q.toLowerCase(); if (q && !seen.has(k)) { seen.add(k); out.push({ q, why, name }); } };
  for (const e of dates) if (e.kind === 'trip') add(TRIP, e.place ? `You’re going to ${e.place}` : 'You have a trip coming', e.place ? `Ready for ${e.place}` : 'Ready to travel'); else if (e.kind === 'holiday') add(HOLIDAY, `${e.name || 'A holiday'} is coming`, 'Holiday table');
  for (const it of done) add(it.name, `You finished ${it.name}`, `More: ${it.name}`);
  for (const it of liked) add(it.name, `You liked ${it.name}`, `More: ${it.name}`);
  for (const s of searched) add(s, `You looked up ${s.toLowerCase()}`, s[0].toUpperCase() + s.slice(1));
  for (const it of own) add(it.name, `You made ${it.name}`, `More: ${it.name}`);
  for (const u of next) add(u, days < 30 ? 'Next on your road' : `${Math.floor(days / 30)} month${days < 60 ? '' : 's'} in: a step ahead`, u);
  return out;
}
// longer learners get a longer course
export const sizeFor = met => met < 100 ? 10 : met < 500 ? 15 : 20;
