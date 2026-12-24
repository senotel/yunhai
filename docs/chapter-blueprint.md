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
