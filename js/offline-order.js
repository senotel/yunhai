// What comes over first: what every page reads, then the lesson that is next, the ones after it, and on Wi-Fi the rest of the course.
const CHAPTER = /^data\/(theme|more|strokes|lib\/)\d+\.json$|^data\/summit\/|^art\/\d+\.json$|^voice\/t\d+u\d+\.mp3$/;
// packs: the list of data/files.json. at: the chapter the learner is in. far: how many chapters after it.
export function order(packs, { units, at = 0, camp = false, far = 2 }) {
  const all = Object.keys(packs), out = [], add = p => { if (packs[p] && !out.includes(p)) out.push(p); };
  const small = all.filter(p => !CHAPTER.test(p) && !/^film\//.test(p)).sort((a, b) => packs[a][1] - packs[b][1]);
  small.filter(p => packs[p][1] < 6e5).forEach(add);
  if (camp) { all.filter(p => /^film\/|^art\/(turn|place)\//.test(p)).forEach(add); ['art/camp.json', 'voice/camp.mp3', 'voice/common.mp3'].forEach(add); }
  const chapter = u => { for (const p of [`data/theme${u.th}.json`, `data/summit/${u.id}.json`, `data/more${u.th}.json`, `data/strokes${u.th}.json`, `art/${u.th}.json`, `voice/${u.id}.mp3`, `data/lib/${u.th}.json`]) add(p); };
  if (!camp) units.slice(at, at + 1 + far).forEach(chapter);
  small.forEach(add);
  if (camp && far > 2) units.slice(at, at + 2).forEach(chapter);
  if (!camp && far > 90) units.forEach(chapter);
  return out;
}
