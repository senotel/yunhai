// The line each stop is there for: Then and now records a chapter's first one, One minute names the next.
import { D, loadTheme, nodeOf, plain } from './core.js';
import { nodesOf } from './exercises.js';
// the line each stop of HSK 1 exists for
export const LINES = { b1: { z1: '你好！', z2: '谢谢你！', z5: '老师好！', z7: '老师再见！', z9: '您好，老师！' }, b2: { z1: '我叫林月。', z2: '你好，我叫林月。', z3: '你叫什么名字？', z5: '请问，您叫什么名字？', z6: '我是老师。', z8: '我认识你！', z9: '认识你很高兴！' } };
// { zh, e, q }: the line, what it means, and the question it answers in the story (HSK 5 only)
export async function lineOf(id) {
  const [uid, n] = id.split('.'), u = D.unit[uid], node = u && nodeOf(id); if (!node) return null;
  if (u.camp) {
    const of = v => Object.values(u.lines).find(l => plain(l) === v), l = of(LINES[uid]?.[n]) || node.q?.find(s => s.type === 'speak')?.s; return l ? { zh: plain(l), e: l.e.replace(/ \(.*/, ''), q: '' } : null;
  }
  if (n[0] !== 'l') return null; const o = (await loadTheme(u.th)).units.find(x => x.id === uid)?.open?.[+n.slice(1) - 1]; return o ? { zh: plain(o.s), e: o.s.e, q: o.q } : null;
}
const real = u => nodesOf(u).filter(n => n.q?.[0]?.type !== 'begin');   // (the introduction is not a stop with a line)
// the first line of a chapter, for its first stop and for Then and now
export const firstStop = u => u.id + '.' + real(u)[0].n;
