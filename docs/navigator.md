# HSK Navigator

The test starts at once from the questions in `js/navigator-first.js`, with or without a connection; `data/navigator.json` joins in when it has arrived.

What it is for: where a learner stands, where to start, which course fits, and the day they arrive.

- **Three questions** (why, how much, characters or pinyin) only set the first guess. Someone who says "nothing yet" is not tested.
- **The test** (js/navigator-mind.js) moves a curve of likely levels after every answer and asks next from the level that would tell the most. It stops after 14 to 28 questions, or after 8 for a beginner. Four kinds of question take turns: read a word, hear a word or sentence, fill a gap, read a sentence. "I don't know" counts as an honest no.
- **Items**: data/navigator.json, made by tools/navigator.py from this course's own word lists, dictionary and sentences. Wrong answers come from the same level and the same kind of word.
- **How good it is**: tests/navigator.test.js places 1,000 made-up learners. That measures the method, not real people: the item levels are the HSK levels of the words, not difficulties measured on learners. Once real answers can be collected, set each item's difficulty from them.
- **Hours**: there is no official table of hours for HSK 3.0. The curve in HOURS lies between published estimates and the 2,200 class hours the US Foreign Service Institute gives for Mandarin. It is an estimate and the page says "about".
- **Nothing is invented as a saving**: an intensive course is not claimed to need fewer hours. It is sooner because it asks for more hours a day.
