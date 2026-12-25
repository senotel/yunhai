// The six courses: what each is for, how far it goes, its stages and units, and the shape of its chapters. Skeletons: names and
// structure only, no lesson content. Only Summit's level 5 is made (stage.live); everything else is drawn from here and says so.
// docs/courses.md explains why each is built the way it is. The chosen course is state.opt.course; none chosen means summit.
//   course: { id, name, for: who it is for, from, to, words, time, how: one line on the method, shape, stages }
//   stage:  { name, can: what you can do at its end, words: words known by its end, units: [names], shape? , live? }
//   shape:  one chapter, stop by stop: [name, icon, what it is for]
import { state, setOption } from './store.js';

export const SHAPES = {
  // Summit levels 1 to 3. One real purpose a chapter, six to eight words, more time on sounds; the last stop but one is the purpose itself
  steps: [['The goal', 'target', 'See the moment you will be able to handle'], ['New words', 'learn', 'Three or four words, heard first'], ['Sounds', 'sound', 'Say them right from the start'], ['Listening', 'headphones', 'Know them by ear'],
    ['New words', 'learn', 'Three or four more'], ['Sentences', 'practice', 'One pattern, built piece by piece'], ['Writing', 'pencil', 'Two characters by hand'], ['Speaking', 'speaking', 'Say the whole thing'], ['The moment', 'flag', 'Do what the chapter promised'], ['Recall check', 'cards', 'Keep it']],
  // Summit levels 4 to 9, and levels 1 to 3 on the fast track: the finished blueprint of level 5
  core: [['New words', 'learn', 'Meet four to six words'], ['Listening', 'headphones', 'Know them by ear alone'], ['New words', 'learn', 'Meet the next ones'], ['Sentences', 'practice', 'Build whole sentences'], ['Teacher talk', 'talk', 'Tell apart what gets confused'], ['Writing', 'pencil', 'Characters by hand'],
    ['Replies', 'tip', 'Choose what to say back'], ['Pictures', 'pictures', 'Say what you see'], ['Dialogue', 'dialogue', 'Follow two people talking'], ['Speaking', 'speaking', 'Say it from memory'], ['Story', 'story', 'Read on your own'], ['Recall check', 'cards', 'Keep it']],
  // Summit Intensive: the test comes first, and only what it finds missing is taught
  test: [['Test first', 'target', 'Find what you don’t know yet'], ['Fill the gaps', 'learn', 'Learn only what you missed'], ['Against the clock', 'clock', 'Answer before you can translate'], ['Long listening', 'headphones', 'Exam length, exam speed'], ['Long reading', 'book', 'One text, no help'], ['Write', 'pencil', 'An exam answer, timed'], ['Test again', 'yes', 'The same skills, new questions'], ['Second review', 'cards', 'Again the same evening']],
  // Horizon: real speech first, words second
  talk: [['Hear it', 'headphones', 'Real talk at real speed'], ['Catch it', 'search', 'Find the phrases that carry it'], ['New words', 'learn', 'The words people really use'], ['Shadow', 'sound', 'Speak along, same rhythm'], ['Reply', 'tip', 'Answer without planning'], ['Conversation', 'dialogue', 'Keep it going'], ['Out there', 'flag', 'Use it once today'], ['Look back', 'cards', 'Keep it']],
  // Wayfinder: one place, one need
  place: [['The place', 'pictures', 'See where you are'], ['Key phrases', 'learn', 'Say this'], ['The answer', 'headphones', 'Understand what comes back'], ['Signs', 'book', 'Read what matters'], ['Ask', 'speaking', 'Say it out loud'], ['A problem', 'tip', 'When it goes differently'], ['Act it out', 'flag', 'The whole visit'], ['Pocket card', 'cards', 'Keep it at hand']],
  // Trade Winds: every chapter is a piece of work
  work: [['The brief', 'target', 'What has to be done'], ['Terms', 'learn', 'The words of the trade'], ['The document', 'book', 'Read it like a colleague'], ['The call', 'headphones', 'Figures and names by ear'], ['The meeting', 'dialogue', 'Say it with tact'], ['The email', 'pencil', 'Write it in the right tone'], ['Decision', 'flag', 'Close the matter'], ['Debrief', 'cards', 'Keep it']],
  // Trade Winds Intensive: do the work first, learn what was missing, do it again
  again: [['Into the meeting', 'dialogue', 'Straight in, no preparation'], ['What was missing', 'search', 'The words you needed'], ['Terms', 'learn', 'Learn exactly those'], ['Figures', 'headphones', 'Prices and dates at speed'], ['Write', 'pencil', 'Ten minutes, one email'], ['The meeting again', 'dialogue', 'Harder questions this time'], ['Debrief', 'cards', 'Keep it']]
};
const S = (name, can, words, units, more = {}) => ({ name, can, words, units, ...more });
export const COURSES = [
  { id: 'summit', name: 'Summit', for: 'Every HSK level', from: 'Zero', to: 'HSK 9', words: '11,000', time: '1–2 years', how: 'Words, grammar and all exam skills, level by level.', shape: 'core', stages: [
    S('HSK 1', 'Handle a first meeting', 300, ['Say hello', 'Say who you are', 'Numbers and time', 'Family', 'Order food', 'Buy something', 'Find your way', 'Make a plan'], { shape: 'steps' }),
    S('HSK 2', 'Get through a normal day', 500, ['Your day', 'Weather and clothes', 'Feeling unwell', 'What happened', 'Compare things', 'Invite a friend'], { shape: 'steps' }),
    S('HSK 3', 'Tell people about your life', 1000, ['At home', 'School and work', 'Free time', 'A train trip', 'Shopping', 'Tell a story', 'Feelings', 'Give a reason'], { shape: 'steps' }),
    S('HSK 4', 'Talk with strangers', 2000, ['Friends', 'City life', 'Health', 'Study', 'A first job', 'News and media', 'Nature', 'Customs', 'Opinions', 'The future']),
    S('HSK 5', 'Live and work in Chinese', 3600, [], { live: true }),
    S('HSK 6', 'Argue, explain, persuade', 5400, ['A changing society', 'Money', 'Science', 'The arts', 'History', 'The mind', 'The planet', 'Law', 'Style', 'Make a case']),
    S('HSK 7–9', 'Study at the highest level', 11000, ['Academic reading', 'Formal writing', 'Policy', 'Literature', 'Classical echoes', 'Speeches', 'Research', 'Translation', 'Ideas', 'Mastery']),
    S('Beyond', 'Read anything', 20000, ['Novels', 'Newspapers', 'Movies', 'Specialist fields'], { extra: true })] },
  { id: 'rush', name: 'Summit Intensive', for: 'Every HSK level, faster', from: 'Zero', to: 'HSK 9', words: '11,000', time: 'About 1 year', how: 'Test first. Learn only what you missed. Review twice a day.', shape: 'test', stages: [
    S('Base camp', 'HSK 1 to 3', 1000, ['Sounds in a week', 'The first 300', 'The first 1,000', 'Mock exam']),
    S('Camp one', 'HSK 4', 2000, ['Core words', 'Long listening', 'Fast reading', 'Mock exam']),
    S('Camp two', 'HSK 5', 3600, ['Core words', 'Look-alikes', 'Timed writing', 'Mock exam']),
    S('Camp three', 'HSK 6', 5400, ['Core words', 'Arguments', 'Summaries', 'Mock exam']),
    S('The top', 'HSK 7 to 9', 11000, ['Academic words', 'Translation', 'Speaking exam', 'Final mock exams'])] },
  { id: 'horizon', name: 'Horizon', for: 'Everyday fluency', from: 'Zero', to: 'Fluent', words: '20,000–30,000', time: 'Several years', how: 'Real conversations first. HSK words come along the way.', shape: 'talk', stages: [
    S('First words', 'Start a conversation', 500, ['Meet someone', 'Small talk', 'Food', 'Getting around', 'Plans', 'Messages']),
    S('Daily life', 'Get by without English', 2000, ['Neighbors', 'Shops and services', 'Work talk', 'Health', 'Phone calls', 'Weekends']),
    S('Real talk', 'Follow friends at full speed', 6000, ['Gossip', 'Feelings', 'Jokes', 'Disagreeing', 'Slang', 'Series and movies']),
    S('Your own voice', 'Say exactly what you mean', 12000, ['Stories', 'Opinions', 'Tact', 'Culture', 'Accents', 'Books']),
    S('At home', 'Live in Chinese', 25000, ['Humor', 'Literature', 'History', 'Ideas', 'Your field', 'Anything'])] },
  { id: 'way', name: 'Wayfinder', for: 'Travel', from: 'Zero', to: 'Travel on your own', words: '4,000', time: '5–12 months', how: 'One place at a time. No grammar lectures.', shape: 'place', stages: [
    S('Before you go', 'Say the essentials', 300, ['Hello and thank you', 'Numbers', 'Yes, no, please', 'I don’t understand']),
    S('Arrive', 'Get to your room', 900, ['Airport', 'Taxi', 'Hotel', 'Phone and money']),
    S('Eat and shop', 'Order and pay', 1800, ['Restaurant', 'Street food', 'What you can’t eat', 'Market', 'Prices']),
    S('Get around', 'Go anywhere', 2900, ['Metro', 'Train', 'Directions', 'Sights', 'Meeting people']),
    S('When things go wrong', 'Get help', 4000, ['Lost', 'Ill', 'Stolen', 'Late', 'Making it right'])] },
  { id: 'winds', name: 'Trade Winds', for: 'Business', from: 'Everyday Chinese', to: 'Professional', words: '10,000+', time: '1–2 years', how: 'Every chapter is a piece of real work.', shape: 'work', stages: [
    S('The office', 'Work with colleagues', 3000, ['Introductions', 'Your role', 'Schedules', 'Chat and email', 'Asking for help']),
    S('Meetings', 'Speak up', 4500, ['Open and close', 'Report progress', 'Disagree politely', 'Present', 'Minutes']),
    S('Clients', 'Win trust', 6000, ['First contact', 'Hosting', 'Calls', 'Complaints', 'Follow up']),
    S('Deals', 'Negotiate', 8000, ['Offers', 'Price', 'Contracts', 'Delivery', 'Sign']),
    S('Money and markets', 'Read the numbers', 10000, ['Accounts', 'Banking', 'Trade', 'The economy', 'Strategy'])] },
  { id: 'gale', name: 'Trade Winds Intensive', for: 'Business, faster', from: 'Everyday Chinese', to: 'Professional', words: '10,000+', time: '8–12 months', how: 'Do the meeting first. Learn what was missing. Do it again.', shape: 'again', stages: [
    S('Week one', 'Survive your first meeting', 3000, ['Join in', 'Buy time', 'Report', 'Ask']),
    S('The project', 'Run it', 5000, ['Kick-off', 'Deadlines', 'Problems', 'Hand over']),
    S('The client', 'Keep them', 7000, ['Pitch', 'Host', 'Complaint', 'Renew']),
    S('The deal', 'Close it', 10000, ['Offer', 'Price', 'Contract', 'Sign'])] }];

export const courseOf = id => COURSES.find(c => c.id === id);
export const current = () => courseOf(state.opt.course) || COURSES[0];
export const chosen = () => !!courseOf(state.opt.course);
export const choose = id => setOption('course', id);
export const made = c => c.stages.some(s => s.live);
// levels 1 to 3 of Summit go at a slower pace of their own, or, on the fast track, like level 5
export const fast = () => state.opt.fast === 1;
export const shapeOf = (c, s) => SHAPES[s.shape === 'steps' && fast() ? 'core' : s.shape || c.shape];
// what the pace changes, in numbers. EACH: new words a chapter (levels 4 and 5 teach about 17); a month is thirty chapters, one a day
const EACH = [7, 17];
export const chaptersOf = (c, i, f = fast()) => Math.ceil((c.stages[i].words - (c.stages[i - 1]?.words || 0)) / EACH[+f]);
export function paceOf(c, f = fast()) { const n = c.stages.reduce((a, s, i) => a + (s.shape === 'steps' ? chaptersOf(c, i, f) : 0), 0); return { each: EACH[+f], chapters: n, months: Math.round(n / 30) }; }
export const picture = c => `img/courses/${c.id}.webp`;
