// The Chinese exams a learner can set a date for. Only exams that exist; what was checked, where and when is in docs/interaction-research.md.
// A saved date keeps the exam's id (e.exam); dates saved before this list existed keep only a number (e.level: 4, 5, 6, 7 or 0) and still read right.
// hsk: the HSK level the exam stands for (the plan counts words against it), 0 when it is not an HSK level.
// mode: the exam is sat on paper or on a computer, the candidate chooses when registering.
export const EXAMS = [
  { id: 'hsk', t: 'HSK', zh: '汉语水平考试', note: 'The written test of mainland China, nine levels in the new syllabus (HSK 3.0). From level 3 up it is sat together with a speaking test.', mode: true, items: [
    ...[1, 2, 3, 4, 5, 6].map(n => ({ v: 'hsk' + n, t: 'HSK ' + n, sub: n < 4 ? 'Elementary' : 'Intermediate', hsk: n })),
    { v: 'hsk79', t: 'HSK 7 to 9', sub: 'Advanced. One exam, the score decides the level', hsk: 7 }] },
  { id: 'hskk', t: 'HSKK', zh: '汉语水平口语考试', note: 'The speaking test that goes with the HSK. It is recorded, and booked as its own exam.', mode: false, items: [
    { v: 'hskk1', t: 'HSKK primary', sub: 'Speaking, 初级' }, { v: 'hskk2', t: 'HSKK intermediate', sub: 'Speaking, 中级' }, { v: 'hskk3', t: 'HSKK advanced', sub: 'Speaking, 高级' }] },
  { id: 'yct', t: 'YCT', zh: '中小学生中文考试', note: 'The Youth Chinese Test, for school pupils.', mode: true, items: [
    ...[1, 2, 3, 4].map(n => ({ v: 'yct' + n, t: 'YCT ' + n, sub: 'Written' })),
    { v: 'ycts1', t: 'YCT speaking, beginner', sub: 'Speaking' }, { v: 'ycts2', t: 'YCT speaking, intermediate', sub: 'Speaking' }] },
  { id: 'bct', t: 'BCT', zh: '商务中文考试', note: 'The Business Chinese Test, Chinese for work.', mode: true, items: [
    { v: 'bcta', t: 'BCT (A)', sub: 'Written, for beginners' }, { v: 'bctb', t: 'BCT (B)', sub: 'Written, intermediate and above' }, { v: 'bcts', t: 'BCT speaking', sub: 'Speaking' }] },
  { id: 'mct', t: 'MCT', zh: '医学中文水平考试', note: 'The Medical Chinese Test, for medical students and staff who work in Chinese.', mode: false, items: [
    { v: 'mct', t: 'MCT', sub: 'Medical Chinese Test' }] },
  { id: 'tocfl', t: 'TOCFL', zh: '華語文能力測驗', note: 'Taiwan’s test, set in traditional characters. Each band holds two levels.', mode: false, items: [
    { v: 'tocfl0', t: 'TOCFL Novice', sub: 'Novice 1 and 2' }, { v: 'tocfla', t: 'TOCFL Band A', sub: 'Levels 1 and 2' }, { v: 'tocflb', t: 'TOCFL Band B', sub: 'Levels 3 and 4' }, { v: 'tocflc', t: 'TOCFL Band C', sub: 'Levels 5 and 6' },
    { v: 'cccc', t: 'CCCC', sub: 'Taiwan’s test for children of 7 to 12' }] },
  { id: 'school', t: 'School and university', zh: '', note: '', mode: false, items: [
    { v: 'ap', t: 'AP Chinese', sub: 'AP Chinese Language and Culture' }, { v: 'ib', t: 'IB Mandarin', sub: 'International Baccalaureate, ab initio or Language B' },
    { v: 'gcse', t: 'GCSE Chinese', sub: 'Mandarin, at 16' }, { v: 'alevel', t: 'A level Chinese', sub: 'Mandarin, at 18' },
    { v: 'interview', t: 'Interview in Chinese', sub: 'For a university place or a scholarship' }] },
];
export const OWN = 'own';
const BY = {}; for (const g of EXAMS) for (const x of g.items) BY[x.v] = { ...x, g };
export const exam = id => BY[id] || null;
// which exam a saved date means, old records included
export const examOf = e => e.exam && (BY[e.exam] || e.exam === OWN) ? e.exam : +e.level === 7 ? 'hsk79' : [1, 2, 3, 4, 5, 6].includes(+e.level) ? 'hsk' + +e.level : e.level === 0 || e.name ? OWN : 'hsk5';
export const examName = id => BY[id]?.t || '';
export const hskOf = id => BY[id]?.hsk || 0;
export const hasMode = id => !!BY[id]?.g.mode;
export const isHsk = id => BY[id]?.g.id === 'hsk';
export const MODES = [['', 'Not sure'], ['paper', 'Paper'], ['net', 'Computer']];
