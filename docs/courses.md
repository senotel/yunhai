# The six courses

Data: `js/paths.js`. Pages: `js/courses.js` (`#courses`, `#courses.<id>`, `#courses.<id>.<stage>`). Photographs: `tools/course_art.py`.
These are skeletons: names, stages, units and the shape of a chapter. No lesson content. Only Summit, HSK 5 is made, and it is the priority until it is finished.
Words are what a learner knows at the end of a stage, counted from the start. Times are estimates, never promises.

| Course | For | From → to | Words | Time | Made |
|---|---|---|---|---|---|
| Horizon | Everyday fluency | Zero → fluent | 20,000–30,000 | Several years | no |
| Summit | Every HSK level | Zero → HSK 9 | about 11,000, open to 20,000 | 1–2 years | HSK 5 |
| Summit Intensive | The same, faster | Zero → HSK 9 | about 11,000 | About 1 year | no |
| Wayfinder | Travel | Zero → travel on your own | about 4,000 | 4–7 months | no |
| Trade Winds | Business | Everyday Chinese → professional | 10,000+ | 6 months–2 years | no |
| Trade Winds Intensive | The same, faster | the same | 10,000+ | not decided | no |

## The shape of a chapter

The chapter is the unit of work in every course, but its stops differ, because the aims differ.

- **Summit, HSK 4 to 9 (`core`)**: the HSK 5 blueprint (`docs/course-blueprint.md`), shown here in twelve steps.
- **Summit, HSK 1 to 3 (`steps`)**: slower. A chapter opens with one thing a beginner really needs to do and ends by doing it. Six to eight new words instead of sixteen to twenty, sounds taught before meaning, one sentence pattern, two characters by hand. The Fast switch on Summit's page (`state.opt.fast`) gives these levels the `core` shape instead. They are written after HSK 5 is complete.
- **Summit Intensive (`test`)**: not Summit with more words a day. The learner is tested first and is taught only what the test finds missing; everything is timed; the same words come back the same evening; every stage ends in a mock exam. Lesson count is lower, review and exam work higher.
- **Horizon (`talk`)**: real speech first, words second. Each chapter ends with something to use that day. HSK words are taken in when they are useful, not because they are on the list.
- **Wayfinder (`place`)**: one place, one need. Phrases before grammar, then what the other person will answer, the signs, and what to do when it goes wrong.
- **Trade Winds (`work`)**: every chapter is one matter at work: brief, terms, document, call, meeting, email, decision. It starts from everyday Chinese.
- **Trade Winds Intensive (`again`)**: the meeting comes first, unprepared; the learner then learns exactly the words that were missing and has the meeting again, harder.

## What holds for all six

- Retention before completion: every chapter ends in a recall check, and words come back on the memory schedule (`js/memory.js`), across courses, because cards belong to the word and not to the course.
- Units review the units before them. Exam courses follow the official word and grammar lists exactly; everyday courses follow how people speak.
- Every course says what it is for, how many words, where it leads and how long it takes. Nothing unmade can be started; it says "Not made yet".
- Changing course never loses anything: finished stops, cards and streak stay.
- **To make a stage**: write its chapters, give its units their own id prefix, set `live: true`. To add a course: one entry in `COURSES`, one in `COURSE` (`js/today.js`), one photograph.
- **Beyond 11,000**: Summit's last stage (`extra: true`) holds the road to 20,000. It opens after HSK 9.

## The day (`js/today.js`)

Three actions at most, two or three words each, each one thing that can be ticked. The nearest exam or trip in the calendar gives the first two; the course fills the rest from its own lean (Summit: all skills in turn; Wayfinder: speaking and listening; Trade Winds: reading, speaking, writing; the intensive ones: more lessons and reviews). Nothing is asked for that cannot be done that day.
