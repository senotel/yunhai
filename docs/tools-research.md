# Tools: what the best apps do, and what Yunhai took from them

Written 24 December 2026 for the rebuild of the Tools page. Short on purpose: only what was used.

How to read it: **Confirmed** means a public page said so today (store listing, the maker's site, or a review found by search).
**From memory** means the writer's general knowledge of the app, not checked today. Three hosts that would have confirmed more
were closed to this session: `www.fluentu.com`, `www.alllanguageresources.com`, `blog.duolingo.com`. Methods were studied;
no art, text or name was copied.

## the reference app outside its lessons

| Tool | How it works | Status |
|---|---|---|
| Stories | Graded stories sorted by level. A story is read aloud, any word can be tapped for its meaning, and a short quiz follows. The listing speaks of more than 1,000. | Confirmed (store listing, review summary) |
| Immersion lessons | Longer lessons built on real conversations. Learners complain they are too long ("should be 5 quick minutes") and limited per week when unpaid. | Confirmed (store reviews) |
| Training games | A separate set of short games, each for one skill: listening, speaking, reading, characters, tones. One review names a game centre with Matching and Word Recognition. They sit behind the paid plan. | Confirmed that they exist and are paid; the present list of games is not confirmed |
| Speaking | Speech recognition marks what you say inside exercises; a reviewer found it worked well. Record yourself and compare with the model. | Confirmed (recognition); compare by ear is from memory |
| Characters | Tracing stroke by stroke. A reviewer says writing is traced but not really reviewed afterwards. | Confirmed |
| Tones and pinyin | A pinyin course where you hear a sound and tell tones apart. | Confirmed |
| How a round runs | Pick a game, it starts at once, about ten to twenty items, right or wrong after each one, a score at the end, play again. | From memory |
| Level | Games draw on what you have studied, so a new learner has little to play with. | From memory. This is the fault the owner hit in Yunhai. |

What to learn: one skill per tool; start on the first tap; feedback after every item; keep it short; stories are the
tool people return to. What to avoid: tools that are empty until lessons are done, and long sessions.

## Three others, briefly

- **Du Chinese** (reading). You choose your level first and can change it at any time; the choice filters what you are shown.
  Tap a word for its meaning; every text is narrated by a person. Confirmed (maker's site, store listing).
  Sentence-by-sentence highlight while listening: from memory.
- **Duolingo's practice hub.** A tab of targeted sets: your mistakes, words, stories to reread, a set of ten listening items and a set
  of ten speaking items. A timed word-matching game sits beside the league table. Parts are paid. Confirmed by search summaries of
  the maker's own guide; the guide itself could not be opened.
- **Skritter** (handwriting). You write on an empty pad; each stroke is judged as you make it and snaps into place or is corrected;
  a hint comes after misses; grading is automatic with a manual override; reviews are spaced. Confirmed (reviews, maker's help page).
- **Pleco** (dictionary). Search by characters, pinyin without tones or English; every entry has examples; a reader where a tap
  on a word opens it. From memory: the search this session ran returned nothing on it.

## What Yunhai does with it

1. **Nothing is locked.** Every tool works for someone who has never opened a lesson. The level is a choice, not a reward.
2. **One level choice, kept, changed in one tap**: HSK 3, HSK 4, HSK 5, and "My words" once twelve words have been met.
   A topic (the course's sixteen sections) can narrow it; if a topic has too few sentences the tool says so and uses all.
3. **Honest grading.** A word's level is its level in the official HSK 3.0 list (`content/hsk2026.tsv`); a sentence is as hard as
   its hardest word (`tools/tools_index.py`). That gives 1,421 sentences at HSK 1 to 3 and 1,043 at HSK 4, with some in every
   topic; HSK 5 is the course's own 1,600 example sentences. The stories were all written for HSK 5, so they are not relabelled:
   each shows what share of its words is within the level (73 to 88 % at HSK 3, 80 to 93 % at HSK 4), the easiest first,
   and words above the level are underlined.
4. **One job each, a session of one to three minutes**, feedback on every answer, a result, "Again":
   - Listening: hear and choose the meaning; hear and build the sentence from its words; a hands-free playlist with a gap to repeat. Speed in one tap.
   - Speaking: read aloud, shadow (hear first, words hidden), answer a question. Scored by the on-device model (sounds and tones),
     or by the browser's recogniser (characters only), or recorded and played next to the model. The page says which.
   - Reading: all 96 stories, tap a word, listen along, three questions.
   - Characters: five at a time, trace then write from memory, stroke by stroke; any of 1,127 characters by search; watch, trace or memory.
   - Tones: hear a two-syllable word, pick its tone shapes out of four near misses.
   - Match: fifteen pairs against the clock, two seconds for a wrong pair, best time kept per level.
   - Patterns: a grammar pattern with its note, then build an example sentence around it.
   - Look up: characters, pinyin without tones or English; senses and sentences for each word.
5. **Sound plays what exists.** A device with a Chinese voice hears everything; one without hears only recorded lines, and is told.

## Not done, and why

- Typing by keyboard in Listening: building from word tiles tests the same thing on a phone without an input method.
- A story level below HSK 5: there is no such story in the data; writing them is course work, not a tool.
- Free conversation with a machine partner: it would need a paid service.
