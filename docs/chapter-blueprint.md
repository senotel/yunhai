# The chapter blueprint

Two chapters are the models: HSK 5 Chapter 1 (`t1u1`) for HSK 4 to 9, and Base Camp Chapter 1 (`b1`) for HSK 1 to 3. The rules under "Both courses" hold for every chapter; every other chapter is brought to them before a new one is started.

## The promise
A chapter teaches 12 to 22 words in the official HSK 5 order and one real thing to do ("Greet family at a wedding").
It has one open question from start to finish, and it always keeps its promises: every question asked is answered.

## Three loops of curiosity, one inside the other
| Loop | Opens | Closes | Where it is written |
|---|---|---|---|
| Chapter | the question on the cover | the story stop | `js/hooks.js` |
| Stop | a question and one line nobody can read yet (`hook`) | the same line, now readable (`payoff`) | `open` in `content/chats/themeN.json` |
| Step | an exercise | the answer, its meaning and why | the exercises themselves |

The last page of a stop shows the chapter's question again while it is still open.

## The road: 17 stops, each with one job
1. **Learn** (`l1`) hook, meet 4 to 6 words, match, build, write one by hand, payoff
2. **Hear** (`p1`) the same words by ear, with typing spread among the listening
3. **Learn** (`l2`), 4. **Build** whole sentences (`p2`), 5. **Pit stop** (`r1`), 6. **Teacher talk** (`t1`)
7. **Learn** (`l3`), 8. **Write** (`p3`), 9. **Learn** (`l4`), 10. **Reply** (`p4`), 11. **Pit stop** (`r2`), 12. **Teacher talk** (`t2`)
13. **Pictures**, 14. **Dialogue**, 15. **Speaking**, 16. **Story** (the answer), 17. **Recall check**

## Rhythm
- A stop takes 2 to 5 minutes and has at most 26 steps.
- Something new at least every second step; the same kind of exercise is not repeated in a row where it can be avoided.
- Cover text: one or two short sentences. No page asks for more than about 30 words of English reading before a tap.
- Celebration is slow, everything else is instant, and nothing on the page moves that was not touched.

## What to write for each stop's hook
- `q`: a question a person would really wonder about, under 14 words, answerable from the line.
- `s`, `e`: a line from the chapter's own dialogue or story, so it is already recorded, using at least one word of this stop.
- `x`: two wrong readings that differ in one fact each (who, or what happened). Never silly.
- `so`: one or two short sentences that settle the question and add a smile.
- `g`, `a`: three short guesses and which one is right. The learner may guess before learning; it is never marked, and the payoff remembers it.
- `pic`: a photograph of the chapter that shows the scene without giving the answer away.

## Before a chapter counts as done
Every line recorded, every picture shows what its caption says, every wrong answer explained, all tests green,
every stop walked right and wrong at 360 px in light and dark, and the open question really is answered in the story.

## Grammar stops

A chapter teaches two or three structures, each in a stop of its own on the road (`content/grammar.json`, `js/grammar.js`), not as a card inside a New words stop.

- **Show:** the shape of the structure, what it says, two lines that use it. The full explanation (when to use it, word order, what it is mixed up with) opens only when it is asked for, there and on every answer.
- **A new use of a known word** (上去: go up, then 看上去 looks) stands beside the use the learner knows, with the sign that tells the two apart. The first questions only ask which use a line has.
- **Use:** six to nine questions of several kinds: what the line means, fill the gap against look-alikes, build it, find the line that is right. Every answer says why.
- **Come back:** the next pit stops and the review bring each point back, then other stops after 1, 3, 7, 16, 35 and 90 days, each time in a sentence not seen before. A miss brings it back sooner.
- Each point has at least four questions kept for later. Sentences only use words already taught or below the level.

## Both courses

**Attention**
- A stop opens on one full-screen picture that is alive (depth, light or movement) and one sentence. A tap starts it: nothing to read first.
- One thing to look at per screen. When a word is on it, the picture behind goes out of focus.
- Never the same kind of step twice in a row, and something new at least every second step.
- A stop takes 2 to 5 minutes. Nobody is ever told to stop.

**Teaching**
- Taught before asked, always: the word with its sound, its picture and one sentence at or below the level.
- Three choices where a wrong choice can be explained; each wrong choice is a mistake somebody really makes.
- Every answer shows the Chinese, its sound, its meaning and why. Every sensible word order counts as right.
- Only the words the learner should use are marked.

**Keeping the words**
| When | What happens |
|---|---|
| In the stop | met, picked out by sight, picked out by ear, then produced (built, typed, written or said) |
| Two stops later | a pit stop asks again, in another form |
| End of the chapter | the second pit stop recalls up to four words not seen since the first; the story asks for the weakest |
| Next chapters and reviews | due words come back when the learner is about to lose them, in a sentence not seen before |

- A word gets 9 to 21 recalls spread over at least three stops, at least three of them produced and not only recognized.
- Tones fade first, so they are asked by themselves (`tones`): the word is heard, the letters are the same in every choice, only the tone marks differ. Two choices that sound the same in real speech (a third tone before a third) are never offered together.
- One count of known words everywhere, and a word only counts after it has been recalled.

**Fit**
- Everything a question needs stands above its button from 320 x 568 up (`fitStep` in `js/player.js` draws it tighter, notch by notch, before it is seen).
- Nothing on the page moves unless it was touched; at reduced motion the result is shown at once.
- The same without a connection as with one.

## HSK 1 to 3 on top of that
- The chapter is a journey: one place per stop, in order, from the arrival to the goodbye. The place is the reason for the words ("Someone pours your tea": thank you).
- At most three new words before something is done with them; pinyin on new words, characters always there.
- A thing turns into its character under the finger (`turn`); characters are put together from characters already known (`fuse`).
- Tones are traced, sung along with and told apart before any grammar.
- Grammar is a thing you do (a slot to fill, a line to turn into a question), never a table.

## HSK 4 to 9 on top of that
- One open question for the whole chapter, answered in the story.
- Grammar stops and teacher talks between the word stops, look-alikes set against each other, characters written by hand.

## The last check of a chapter
1. All tests green. 2. Every stop played right and wrong at 320 x 568, 360 x 640 and 393 x 852, light and dark: nothing under a button, nothing cut.
3. At least 100 simulated learners over the chapter (careful, hasty, clumsy, forgetful) without a complaint that is real.
4. Every recording heard back by the listening check. 5. Every word's recalls counted (9 to 21, three stops).
