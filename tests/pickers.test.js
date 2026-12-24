// The arithmetic behind our own pickers, the list of exams, and the rules of the shared sheet drag. No page is needed for any of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { monthCells, lead, daysIn, shiftYm, moveKey, addMonths, clampKey, clampYm, wheelIndex, yearsBetween } from '../js/pick-logic.js';
import { EXAMS, OWN, examOf, examName, hskOf, hasMode, isHsk } from '../js/exams.js';
import { leaves, project, rubber, tracker } from '../js/sheet-drag.js';

test('a month is six weeks that start on Monday', () => {
  const dec = monthCells('2026-12');   // 1 December 2026 is a Tuesday
  assert.equal(dec.length, 42); assert.equal(dec[0], null); assert.equal(dec[1], '2026-12-01'); assert.equal(dec[31], '2026-12-31'); assert.equal(dec[32], null);
  assert.equal(lead('2027-02'), 0); assert.equal(monthCells('2027-02')[0], '2027-02-01');   // 1 February 2027 is a Monday
  assert.equal(lead('2026-11'), 6);   // 1 November 2026 is a Sunday: the last cell of the first week
  for (let i = 0; i < 400; i++) { const ym = shiftYm('2020-01', i), c = monthCells(ym).filter(Boolean); assert.equal(c.length, daysIn(ym)); assert.equal(c.at(-1).slice(8), String(daysIn(ym))); }
});
test('months roll over years both ways, and leap years are right', () => {
  assert.equal(shiftYm('2026-12', 1), '2027-01'); assert.equal(shiftYm('2027-01', -1), '2026-12'); assert.equal(shiftYm('2026-06', -18), '2024-12'); assert.equal(shiftYm('2026-06', 0), '2026-06');
  assert.equal(daysIn('2028-02'), 29); assert.equal(daysIn('2027-02'), 28); assert.equal(daysIn('2100-02'), 28);
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28'); assert.equal(addMonths('2028-02-29', 12), '2029-02-28'); assert.equal(addMonths('2027-03-15', -1), '2027-02-15');
});
test('keys walk the days and stay inside the range', () => {
  const o = { min: '2026-12-01', max: '2027-12-31' };
  assert.equal(moveKey('2026-12-24', 'ArrowRight', o), '2026-12-25'); assert.equal(moveKey('2026-12-31', 'ArrowRight', o), '2027-01-01');
  assert.equal(moveKey('2026-12-24', 'ArrowDown', o), '2026-12-31'); assert.equal(moveKey('2026-12-03', 'ArrowUp', o), '2026-12-01');   // clamped at the first day allowed
  assert.equal(moveKey('2026-12-24', 'Home', o), '2026-12-21'); assert.equal(moveKey('2026-12-24', 'End', o), '2026-12-27');             // Thursday: back to Monday, on to Sunday
  assert.equal(moveKey('2026-12-21', 'Home', o), '2026-12-21'); assert.equal(moveKey('2026-12-27', 'End', o), '2026-12-27');
  assert.equal(moveKey('2026-12-24', 'PageDown', o), '2027-01-24'); assert.equal(moveKey('2026-12-24', 'PageDown', { ...o, shift: true }), '2027-12-24');
  assert.equal(moveKey('2027-06-10', 'PageDown', { ...o, shift: true }), '2027-12-31'); assert.equal(moveKey('2026-12-24', 'a', o), null);
});
test('wheels and ranges', () => {
  assert.equal(wheelIndex(0, 44, 12), 0); assert.equal(wheelIndex(21, 44, 12), 0); assert.equal(wheelIndex(23, 44, 12), 1); assert.equal(wheelIndex(9999, 44, 12), 11); assert.equal(wheelIndex(-50, 44, 12), 0);
  assert.deepEqual(yearsBetween('2020-01-01', '2023-12-31'), [2020, 2021, 2022, 2023]);
  assert.equal(clampYm('2019-05', '2020-03-10', '2030-01-01'), '2020-03'); assert.equal(clampKey('2031-01-01', '2020-01-01', '2030-06-30'), '2030-06-30');
});
test('the exams: every id once, HSK 1 to 9 with 7 to 9 as one exam, HSKK in three levels', () => {
  const ids = EXAMS.flatMap(g => g.items.map(x => x.v)); assert.equal(new Set(ids).size, ids.length); assert.ok(!ids.includes(OWN));
  const hsk = EXAMS.find(g => g.id === 'hsk').items; assert.deepEqual(hsk.map(x => x.hsk), [1, 2, 3, 4, 5, 6, 7]); assert.equal(hsk.at(-1).t, 'HSK 7 to 9');
  assert.equal(EXAMS.find(g => g.id === 'hskk').items.length, 3);
  for (const g of ['yct', 'bct', 'mct', 'tocfl', 'school']) assert.ok(EXAMS.find(x => x.id === g).items.length, g);
  for (const g of EXAMS) for (const x of g.items) { assert.ok(x.t && !/—/.test(x.t + (x.sub || '') + g.note), x.v); assert.ok(x.t.length <= 28, x.t); }
  assert.ok(hasMode('hsk5') && hasMode('yct2') && hasMode('bcta') && !hasMode('hskk2') && !hasMode('tocflb') && !hasMode(OWN));
  assert.ok(isHsk('hsk79') && !isHsk('hskk1')); assert.equal(hskOf('hsk79'), 7); assert.equal(hskOf('hskk3'), 0);
});
test('dates saved before the list existed still name their exam', () => {
  assert.equal(examOf({ kind: 'exam', level: 5 }), 'hsk5'); assert.equal(examOf({ kind: 'exam', level: 7 }), 'hsk79'); assert.equal(examOf({ kind: 'exam', level: '4' }), 'hsk4');
  assert.equal(examOf({ kind: 'exam', level: 0, name: 'TOCFL' }), OWN); assert.equal(examOf({ kind: 'exam' }), 'hsk5');
  assert.equal(examOf({ kind: 'exam', level: 0, exam: 'tocflb' }), 'tocflb'); assert.equal(examOf({ kind: 'exam', exam: 'gone', level: 6 }), 'hsk6');
  assert.equal(examName('hsk79'), 'HSK 7 to 9'); assert.equal(examName('hskk2'), 'HSKK intermediate'); assert.equal(examName(OWN), '');
});
test('a sheet leaves when its own momentum would carry it past half way, never while it is being pushed back up', () => {
  const H = 500;
  assert.ok(!leaves(0, 0, H)); assert.ok(!leaves(60, 0, H)); assert.ok(leaves(260, 0, H));         // let go at rest: only past half way
  assert.ok(leaves(40, 1200, H)); assert.ok(leaves(120, 700, H)); assert.ok(!leaves(40, 200, H));  // a flick leaves from near the top, a nudge does not
  assert.ok(!leaves(300, -400, H)); assert.ok(!leaves(-10, 2000, H));                             // going up, or above its place: it stays
  assert.ok(project(1000) > 200 && project(1000) < 300); assert.equal(project(0), 0); assert.ok(project(-500) < 0);
});
test('past an edge it follows less and less, and speed is read from the last moments only', () => {
  assert.equal(rubber(0), 0); assert.ok(rubber(100) < 100 && rubber(100) > 20); assert.ok(rubber(400) - rubber(300) < rubber(100)); assert.ok(rubber(1e6, 120) < 120);
  const t = tracker(); assert.equal(t.v(0), 0);
  for (let i = 0; i <= 10; i++) t.add(i * 10, i * 16);          // 10 px every 16 ms
  assert.ok(Math.abs(t.v(161) - 625) < 5);
  assert.equal(t.v(400), 0);                                   // the finger stopped before it lifted: no speed
  t.add(0, 1000); t.add(50, 1010); t.add(100, 1020); assert.ok(t.v(1021) > 4000); t.clear(); assert.equal(t.v(1021), 0);
});
test('no page of the app uses a control of the browser', () => {
  const dir = new URL('../js/', import.meta.url), bad = /<select|type="?(date|time|datetime-local|month|week|range|color|checkbox|radio)\b|\b(alert|confirm)\(/;
  for (const f of readdirSync(dir)) { if (!f.endsWith('.js') || f === 'hanzi-writer.js') continue; const s = readFileSync(new URL(f, dir), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'); const m = s.match(bad); assert.equal(m, null, `${f}: ${m?.[0]}`); }
});
