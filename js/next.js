// The lesson that is next for this learner, as Learn, Progress, Me and the streak all name it: its chapter, its stop and the words on the button.
import { D, nodeIds, nodeOf, nodeTitle, done } from './core.js';
import { nextStop } from './camp.js';
import { hasPlace } from './learn-memory.js';
export function nextUp() {
  const id = nextStop(), u = id && D.unit[id.split('.')[0]]; if (!u) return null; const ids = nodeIds(u), n = nodeOf(id);
  return { id, u, title: n ? nodeTitle(u, n) : u.en, got: ids.filter(done).length, of: ids.length, word: hasPlace(id) || ids.some(done) ? 'Continue lesson' : 'Start lesson' };
}
