# The six courses

Data: `js/paths.js`. Pages: `js/courses.js` (`#courses`, `#courses.<id>`, `#courses.<id>.<stage>`). Photographs: `tools/course_art.py`.
These are skeletons: names, stages, units and the shape of a chapter. Two stages of Summit have lessons: HSK 5 (`content/`), and HSK 1, called **Base Camp, an introduction to Chinese** (see below).
Words are what a learner knows at the end of a stage, counted from the start. Times are estimates, never promises.

| Course | For | From → to | Words | Time | Made |
|---|---|---|---|---|---|
| Horizon | Everyday fluency | Zero → fluent | 20,000–30,000 | Several years | no |
| Summit | Every HSK level | Zero → HSK 9 | about 11,000, open to 20,000 | 1–2 years | Base Camp: chapter 1 of 40; HSK 5 |
| Summit Intensive | The same, faster | Zero → HSK 9 | about 11,000 | About 1 year | no |
| Wayfinder | Travel | Zero → travel on your own | about 4,000 | 5–12 months | no |
| Trade Winds | Business | Everyday Chinese → professional | 10,000+ | 1–2 years | no |
| Trade Winds Intensive | The same, faster | the same | 10,000+ | 8–12 months | no |

## The shape of a chapter

The chapter is the unit of work in every course, but its stops differ, because the aims differ.

- **Summit, HSK 4 to 9 (`core`)**: the HSK 5 blueprint (`docs/course-blueprint.md`), shown here in twelve steps.
- **Summit, HSK 1 to 3 (`steps`)**: slower. A chapter opens with one thing a beginner really needs to do and ends by doing it. Six to eight new words instead of sixteen to twenty, sounds taught before meaning, one sentence pattern, two characters by hand. The Fast switch on Summit's page (`state.opt.fast`) gives these levels the `core` shape instead. They are written after HSK 5 is complete.
- **Summit Intensive (`test`)**: not Summit with more words a day. The learner is tested first and is taught only what the test finds missing; everything is timed; the same words come back the same evening, and every new lesson is built mostly from words taught before it, far more than in Summit (Summit goes slowly and brings back an older word now and then, never the base words); nobody is asked to say a word before they know what it means; every stage ends in a mock exam. Lesson count is lower, review and exam work higher.
- **Horizon (`talk`)**: real speech first, words second. Each chapter ends with something to use that day. HSK words are taken in when they are useful, not because they are on the list.
- **Wayfinder (`place`)**: one place, one need. Phrases before grammar, then what the other person will answer, the signs, and what to do when it goes wrong.
- **Trade Winds (`work`)**: every chapter is one matter at work: brief, terms, document, call, meeting, email, decision. It starts from everyday Chinese.
- **Trade Winds Intensive (`again`)**: the meeting comes first, unprepared; the learner then learns exactly the words that were missing and has the meeting again, harder.

## Base Camp (Summit, HSK 1)

`content/camp.json` holds the plan: 8 units, 40 chapters, each of the 300 words of HSK 1 in exactly one. `tools/camp.py` turns the chapters that are written into `data/camp.json` and `art/camp.json`, and `tools/camp.py voice CLIPS SYLLABLES` packs the voice (`voice/camp.mp3`, `data/voice17.json`). `js/camp.js` puts it on the road.

A chapter has ten stops: the goal, tones, new words, listening, new words, sentences, writing, speaking, the moment (what do you say?), recall check. What makes it different from HSK 5:

- It takes nothing as known. The first chapter shows what a character is, that characters join into words, what pinyin is and what a tone is, before the first word.
- A new idea is one picture and at most one short line. Sentences only use words already shown (`tests/camp.test.js`).
- Tone questions are recordings of one real person (audio-cmn, CC BY-SA), checked by their pitch.
- It ends by using the words in a situation, not by filling a gap.
- The introduction (`z0`) ends with one whole sentence (`js/sentence.js`, `wonders.want` and `wonders.tea`): 我想学中文 is heard before it means anything, opened piece by piece, put back together, changed into 我想喝茶, and heard again. Both orders of the sentence that people really say are right (`js/orders.js`) and recorded.

To write the next chapter: give its entry in `content/camp.json` its lines, shows, scenes and stops, run the two commands, run the tests.

## What holds for all six

- Retention before completion: every chapter ends in a recall check, and words come back on the memory schedule (`js/memory.js`), across courses, because cards belong to the word and not to the course.
- Units review the units before them. Exam courses follow the official word and grammar lists exactly; everyday courses follow how people speak.
- Every course says what it is for, how many words, where it leads and how long it takes. Nothing unmade can be started; it says "Not made yet".
- Changing course never loses anything: finished stops, cards and streak stay.
- **To make a stage**: write its chapters, give its units their own id prefix, set `live: true`. To add a course: one entry in `COURSES`, one in `COURSE` (`js/today.js`), one photograph.
- **Beyond 11,000**: Summit's last stage (`extra: true`) holds the road to 20,000. It opens after HSK 9.

## The day (`js/today.js`)

Three actions at most, two or three words each, each one thing that can be ticked. The nearest exam or trip in the calendar gives the first two; the course fills the rest from its own lean (Summit: all skills in turn; Wayfinder: speaking and listening; Trade Winds: reading, speaking, writing; the intensive ones: more lessons and reviews). Nothing is asked for that cannot be done that day.

## The Review Center

Cloud, Review Center (`js/review-center.js`, `#cloud.review`): the words tagged Fading or Relearn, those due, and the likeliest to slip next. Words are
chosen one by one or all at once. Then: a review lesson (the Memory lesson's plan), the flashcards, or one activity alone (listening, reading, writing,
pairs, speaking, typing, sentences, meanings), ten words to a lesson. Words added from the dictionary borrow the dictionary's sentence.

## The first lesson of each course

`js/first-lesson.js`, `#first.<course>`, about two minutes, open before choosing. Each lets the learner do what the course is for, so none is built like another: Wayfinder orders dinner with two words; Horizon answers a neighbor (你吃了吗？); Trade Winds receives a business card with tact; Trade Winds Intensive goes into a meeting unprepared, learns the two missing words and goes in again; Summit Intensive finds out what can be skipped. Summit's is Base Camp's `z0`: the film, the first sentence, then `js/ahead.js`: a slider from HSK 1 to HSK 9 that shows what each level is asked for, and a goal of one's own (why and when), held to commit, never forced ("Not now"). What a level opens is worded as "asks for", never as a promise; the official site is linked. Look the facts up again each autumn.

## Natural Speech

`js/natural.js`, `js/natural-steps.js`: a switch (off by default) on Learn and in every Settings panel. On, it adds (1) one everyday line under a right answer whose sentence or word has one, once a lesson; (2) Side Trails: one or two optional lessons of about two minutes that leave the road after the stop whose words they use. They never count toward finishing a chapter. The exam's line always comes first and is never called wrong; the reason says who says the other, and when. To add one: a pair in `PAIRS`, a trail in `TRAILS`, a recording in the pack `nat`, then the tests. The pairs have not yet been read by a native speaker.

## Parts and minutes

`js/minutes.js`: the chapter being learned shows its named parts and how long is left of the current one; every stop shows its minutes. The number is the stop's steps times this learner's own seconds per step, learned from the stops they finish.
