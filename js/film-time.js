// Where in a film something is: a time, with the episode in front when there are several. film: { eps: [{ name, to }] }
import { clock } from './film.js';
const ep = (f, e) => f.eps.length > 1 ? `Episode ${e + 1}` : '';
export const moment = (f, e, at) => [ep(f, e), at == null ? '' : clock(at)].filter(Boolean).join(' · ');
export function span(f, l) {
  const [a, x] = l.from, [b, y] = l.to; if (x == null || y == null) return a === b ? ep(f, a) || 'the script' : `Episodes ${a + 1} to ${b + 1}`;
  return a === b ? [ep(f, a), `${clock(x)} to ${clock(y)}`].filter(Boolean).join(' · ') : `${moment(f, a, x)} to ${moment(f, b, y)}`;
}
