// How well a word is held, as a small tag wherever a word is opened: Strong, Fading or Relearn. A word is Strong once it is learned; the app
// turns it to Fading when it is due for review or was missed last time, and the learner can set it to anything at any time (js/tag.js). What the learner set is
// kept in state.tags[k] = { v, t, p }: v 0 to 2, t when, p the schedule from before, so that a slip of the finger can be taken back.
// Every later day on which the word is remembered lifts the tag one step.
import { state } from './store.js';
import { dayNo } from './srs.js';
import { icon } from './icons.js';
import { K } from './activity.js';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const TAGS = [['Strong', 'I remember it'], ['Fading', 'It is slipping away'], ['Relearn', 'I forgot it']];
// -1: not learned yet
export function tagOf(k) {
  if (!k || !state.cards[k]) return -1;
  const m = state.tags[k], rows = state.log.filter(r => r[0] === k && r[4] !== 'lesson' && (!m || r[1] > m.t));
  const low = rows.at(-1)?.[2] === 1 || state.cards[k].due <= Date.now() ? 1 : 0;
  return Math.max(low, (m?.v || 0) - (rows.at(-1)?.[2] === 1 ? 0 : 1) * new Set(rows.filter(r => r[2] > 1).map(r => dayNo(r[1]))).size);
}
// w: { k, w, p, g }. k is empty for a word that is in no lesson and in no set yet
// A word that has no card but is on the learner's list of known words (Progress, js/known-page.js) is Strong too
const tagFor = (k, w) => { const v = tagOf(k); return v < 0 && K.w[w] > 0 ? 0 : v; };
export const tagHtml = (k, w = '', v = tagFor(k, w)) => `<i class="tgd" data-v="${v}"></i>${v < 0 ? 'New' : TAGS[v][0]}${icon('down')}`;
export const tagChip = ({ k = '', w = '', p = '', g = '' }) => `<button class="tagc" data-k="${esc(k)}" data-w="${esc(w)}" data-p="${esc(p)}" data-g="${esc(g)}" aria-haspopup="listbox" aria-expanded="false" aria-label="How well you know this word">${tagHtml(k, w)}</button>`;
