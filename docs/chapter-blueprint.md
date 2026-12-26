# The chapter blueprint

Chapter 1 (`t1u1`) is the model. Every other chapter is brought to this shape before a new one is started.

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
