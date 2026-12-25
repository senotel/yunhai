# Which words are slipping: signals, formula, weekly report, refresher

**[M]** = measured by me. Data: the public Duolingo 2018 release (CC BY-NC mirror, [link](https://huggingface.co/datasets/bihungba1101/slam-en-es-knowledge-tracing)): Spanish speakers learning English, first 30 days, 2,593 learners, content words only, 264,943 meetings with a word at least half a day after the previous one, 15.5% missed. The app's own schedule (js/srs.js, default weights) was replayed on them. Scripts: `forgetting-scripts/`; the data itself was deleted.
**[P]** = primary page or paper read. **[2]** = second-hand: only a search summary seen, the page itself was blocked.
Limits of [M]: not Chinese, words sit inside sentences (time is per sentence), 30 days only, observational. The weights were fitted and compared on this same data (the fits held up in 5-fold tests on unseen learners; the rounded weights were not re-tested on fresh data).

## The five results that decide the design

1. **What the learner got wrong beats elapsed time.** Miss rate at the next meeting: last time right 12.5%, last time missed 33.6%, missed the last two times 47.2% [M].
2. **The schedule alone picks weak words poorly here.** Ranking within one learner: AUC 0.604 for 1 - recall, 0.632 with the signals below. Of the 20 words ranked worst, 26% were missed next time with the schedule and 34% with the signals; a random pick gives 17% [M].
3. **So even the best list is wrong about two words in three.** Never tell someone they "forgot" a word because a model says so. Say it only of an answer they really missed.
4. **Answer time adds almost nothing once history is known.** AUC +0.001 to +0.002 [M]. In the 10,000-learner Anki benchmark a network given answer time ties with one without it (log loss 0.3332 and 0.3328; different networks, so not a clean test) [[P]](https://github.com/open-spaced-repetition/srs-benchmark). Lab work does support it, so: collect it, weigh it lightly.
5. **Right answers after a miss matter, up to about three.** Miss rate next time after 0, 1, 2, 3, 4, 5+ later right answers in the same sitting: 37, 27, 24, 18, 16, 13% [M]. Not a trial: more practice may also mark keener learners.

## New signals tried, December 2026 [M]

Same data and meetings, script `signals2.py`. Base: gap, last miss, sittings with a miss, never produced, times seen, right answers after the miss, form now. Added one at a time, tested on unseen learners (AUC, and AUC within one learner, which is what choosing words needs).

| Signal | AUC | Within a learner | Missed next, low third to high third | Decision |
|---|---|---|---|---|
| Slow against own pace, same form | +0.0006 | +0.0011 | 11.0% to 12.7% | used, light (0.1) |
| the same, typed answers only | +0.0004 | +0.0008 | 10.1% to 12.5% | same weight |
| Slower than own earlier time on that word | 0 | 0 | 9.2% to 9.2% | not used |
| Uneven times on that word | 0 | 0 | 9.6% to 9.2% | not used |
| Long break from the app | +0.0001 | -0.0001 | 11.9% to 11.9% | not used; elapsed time has it |
| Many new words since | 0 | +0.0001 | 10.0% to 13.5% | not used |
| Last met in a sitting with many misses | +0.0058 | -0.0039 | 9.4% to 15.6% | tells learners apart, not words; the learner's shift has it |
| Last met late in a long sitting | 0 | -0.0003 | 11.1% to 12.4% | not used |

Looked up: a word already learned, tapped in a sentence for its meaning. No data set here has it. Look-ups are treated as a sign of an unknown word in reading research (CoNLL 2025, [2](https://preview.aclanthology.org/acl25-workshop-ingestion/2025.conll-1.32.pdf)); weight 0.4 is a **judgement**. It counts until the word is asked again, moves a word up the list, and never makes the app say a word was forgotten.
Recorded without weight, to be measured once there are real answers: replayed three times or more (flag 4), answer changed before checking (flag 8).
Times stand still while the app is hidden (`js/awake.js`). Written answers are timed for one character. The deck's fixed 8 s "hard" rule is gone: hard now means 2.5 times this learner's usual time and two standard deviations, after 20 answers; before that, 25 s.

## 1. Signals

| Signal | Evidence | Strength | Recorded now? | How to record |
|---|---|---|---|---|
| Missed at last meeting | 33.6% vs 12.5% [M] | Strong | Yes: `state.log` grade 1 | nothing |
| Number of sittings with a miss | Last time right: 0 earlier misses 8%, 1: 13.5%, 2: 16.6%, flat after [M] | Strong, cap at 3 | Yes (log). `card.l` also counts repeats within a sitting, so count sittings from the log | nothing |
| Right answers after the miss | Result 5 [M]; three spaced recalls 68% vs three massed 26% a week later (Rawson 2018) [[2]](https://journals.sagepub.com/doi/10.1177/09637214221100484) | Medium (same-sitting count), strong (spacing) | Deck: yes. Lessons: no, `mark()` runs only when `!st.again` | `judge()`: `if (ok && st.again) t.a++` on the tally entry |
| Never produced (only picked) | Schedule and misses equal, never typed: odds x1.6 to 1.7 [M]. Typed after tile practice missed 20.6%, after typing 11.4% [M]. Producing decays faster than recognising [[2]](https://discovery.ucl.ac.uk/id/eprint/10120239/) | Medium to strong | Yes: grade 3 in lessons, form `type`/`check` in cards | nothing |
| Elapsed time against strength | FSRS-5 AUC 0.701, log loss 0.356; defaults of FSRS-7 0.703; DASH 0.631; half-life regression 0.637 and 0.469; "always the average" 0.395 [[P]](https://github.com/open-spaced-repetition/srs-benchmark). In Duolingo's own paper half-life regression had MAE 0.128 vs Leitner 0.235 but AUC only 0.538 [[P]](https://s3.amazonaws.com/duolingo-papers/publications/settles.acl16.pdf) | Strong for cards, weak alone for lessons | Yes: `s`, `t` | nothing |
| Correct but slow | Fast to slow third of a learner's own range: 10.6% to 14.0% [M]. Rate of forgetting from answers plus time is stable per person (r > 0.6) [[2]](https://onlinelibrary.wiley.com/doi/full/10.1111/tops.12183) and predicted grades [[2]](https://www.frontiersin.org/articles/10.3389/frai.2021.780131/full) | Medium in the lab, weak in the field | Deck: whole seconds. Lessons: only the stop's **average**, useless per word | `judge()`: `(Date.now() - run.at) / 1000` into the tally entry, one decimal. Deck: `(el.t1 - el.t0) / 1000`, stop rounding in `logReview` |
| Answer form | Next miss: tiles 4%, typing 16%, dictation 23% [M]. A choice is easy to pass | Strong | Yes: `form`, but a lesson keeps only the last form | keep the form of the first miss, else the hardest form passed |
| The person | Adding their miss rate: AUC 0.659 to 0.702 across people [M] | Strong for the percentage, none for the order | No | store the predicted risk with each row; see section 2 |
| The word itself | Average miss rate of the word: 0.702 to 0.740 [M]. App has no pooled data. Length raised learning effort but not decay in 48 learners [[2]](https://benjamins.com/catalog/itl.20011.bar); more strokes, lower recall in one study [[2]](https://pmc.ncbi.nlm.nih.gov/articles/PMC7043142) | Strong if pooled, weak from features | No | do not guess from strokes or length; the word's own misses carry it |
| Which wrong word was picked | Sound and shape mix-ups are the main error source [[2]](https://sonar.rero.ch/documents/329353/files/chapuis-berthele-2024-teaching-methods-emphasizing-phonological-forms-enhance-l2-vocabulary-learning.pdf); words differing only in tone are hardest [[2]](https://www.frontiersin.org/journals/communication/articles/10.3389/fcomm.2021.689423/full) | Medium that it happens; effect on forgetting unknown | No; `pick` is thrown away | `choices()` callback has `pick`: save its word on a miss. Best use: choosing the exercise |
| Hint heard, meaning looked up, "Show me" | No study found linking it to later forgetting | Guess | `run.hint` blocks "made" only; "Show me" is already a miss | flags; lookup = tap on the tested `.tok` before `.foot.result` exists (listener beside `run.hint` in player.js) |
| Audio replayed 3+ times, pick changed | Changing an answer usually helps the score [[2]](https://pubmed.ncbi.nlm.nih.gov/15898871/); nothing on forgetting | Unknown | No | flags only, weight 0. In `QUICK` steps the first tap submits, so no change is possible |
| Step skipped | None; often means noise or no time | None | No | do not count |
| Self-rated "Remember" | In textbook definitions wholly wrong answers were self-scored partly or fully right 83% of the time [[2]](https://static.artofmemory.com/files/rawson-dunlosky-2012.pdf) | Medium | Yes: form `card` | treat as recognition, never as produced |
| Shown but never asked | Not a memory test | Strong by logic | **Logged as grade 2, form `lesson`: looks like a success** | skip those rows as evidence, or log grade 0 after checking `replayStats` and `memory.js` |

**Log row.** Extend `state.log` rows: `[key, time, grade, gap, form, sec, risk, flags, pick]`.
`risk` = predicted % just before the answer (0 to 99). `flags` = 1 hint, 2 looked up, 4 replayed 3+, 8 changed pick, 16 gave up, plus 64 x min(3, rights after the miss). `pick` only on a miss.
Old rows stay valid, `store.merge` already keeps whole rows. A row is about 41 bytes now, 47 with the new fields, about 60 on a miss. At the 20,000-row cap that is about 1 MB, inside the usual 5 MB; no new cap needed. Taps get no rows of their own.

**Pace.** `state.pace = { form: { n, m, sd } }` of ln(seconds), right first tries only, about 0.5 KB in all. Ignore over 60 s, hidden page, under 0.3 s. For typing divide seconds by the number of characters. For audio start the clock when the clip ends if that is known. Use only after 20 answers of that form. z = (ln sec - m) / max(sd, 0.35). No fixed limit in seconds: today's 8 s rule in deck.js compares a listening card with a reading card.

## 2. The score

Working reference with all cases: `forgetting-ref.mjs` (`node forgetting-ref.mjs`).

```
q    = clamp(1 - recall(card, now), 0.005, 0.95)         // js/srs.js, unchanged
L    = ln(q / (1 - q))
x    = -2.2 + 0.5 (L + 2.2)
     + 0.8 M + 0.2 F + 0.45 N - 0.5 ln(1 + A) + 0.1 z + 0.2 H + 0.2 C
risk = 1 / (1 + e^-(x + shift))
```

A *sitting* ends after 12 hours without the word. Rows of form `lesson` are ignored.

| Term | Meaning | Constant from |
|---|---|---|
| -2.2 | ln(0.1/0.9): a word due today with no log scores exactly 10%, as the schedule intends | definition |
| 0.5 | trust in elapsed time | fitted 0.15 to 0.32 on lessons [M]; 1 would be right for ideal cards. Anything from 0.35 to 1 ranks almost the same (AUC 0.627 to 0.624). **Judgement** |
| M 0.8 | any miss in the last sitting | fitted 0.80 [M] |
| F 0.2 | sittings with a miss, at most 3 | fitted 0.22 to 0.25 [M] |
| N 0.45 | asked, but never built, typed, written or said right | fitted 0.34 to 0.53 [M] |
| A 0.5 | right answers after the miss, at most 3, only if M | fitted 0.53 [M] |
| z 0.1 | slowness, -1.5 to 2, only if M = 0 | fitted 0.05 to 0.10 [M] |
| H 0.2 | hint or lookup at the last test | **guess** |
| C 0.2 | same wrong word picked twice | **guess** |
| shift | this learner against the default | below |

**Falls back cleanly.** No log rows: only `card` counts and the order is exactly the order of `recall()`. Each missing signal is 0.
Use the score to choose words for the report, the refresher and the month course, and as the tie-break in `dueList`. Do not let it move `due` dates: untested.

**Tuning on the device, in one step.** Take the last 200 tests with a gap of half a day or more that carry `risk`. O = misses seen, E = sum of predicted risk.
`shift = clamp(ln((O + 5) / (E + 5)), -1, 1)`, and 0 until there are 20.
On the Duolingo data this lowered log loss at every amount of history (for example 0.402 to 0.395 after 20 to 50 answers) [M]; 5 did as well as 2 and better than 10 to 40.
`risk` must be saved without the shift, or it corrects itself twice.
Do **not** refit the other weights per learner: with 400 answers each it improved the percentages a little (log loss 0.435 to 0.415) but not the order of words (AUC 0.647 to 0.649; only 24 learners) [M]. Refit them for everyone if learners ever agree to share logs.

**Test cases** (tolerance 0.001)

| # | Card | Log | risk |
|---|---|---|---|
| 1 | s 10, 10 days ago | none | 0.100 |
| 2 | s 20, 5 days ago | three good, typed | 0.054 |
| 3 | s 4, 4 days ago | right twice, only picked | 0.148 |
| 4 | s 1.5, 1 day ago | picked right, then missed yesterday | 0.280 |
| 5 | as 4 | then 3 right answers after the miss | 0.163 |
| 6 | s 2, 3 days ago | three sittings missed, same wrong word twice, looked up | 0.560 |
| 7 | as 2 | last answer slow, z = 2 | 0.065 |
| 8 | s 0.7, 3 days ago | shown, never asked | 0.177 |
| 9 | as 3, learner missed 12 where 6 were expected | shift 0.435 | 0.212 |

**Lists.**
- *Slipped*: risk 0.20 or more **and** a recorded miss in the last 30 days. Only these may be named as weak.
- *Due*: risk 0.20 or more, no recorded miss. Used to fill a refresher, never called forgotten.
- *Not asked yet* (case 8): goes to practice, not into the report.
- 0.20 is a judgement. With the shift on, words scored 0.2 to 0.3 were missed 18% of the time and those over 0.6 half the time [M]: treat it as a rank, not a promise.

## 3. Weekly report

Evidence is thin: I found no trial of weekly learning reports. Nearby: people learn less from failure feedback because it hurts ([2](https://escholarship.org/content/qt68j7q1t4/qt68j7q1t4.pdf)), though a 1,306-person paper found no harm when a short explanation follows ([2](https://pubmed.ncbi.nlm.nih.gov/39235891/)). Comparison with others is the least liked reference ([2](https://onlinelibrary.wiley.com/doi/10.1111/jcal.13042)). When Duolingo changed its fading strength bars, practice fell significantly; some had practised "just to keep the tree gold" [[P]](https://s3.amazonaws.com/duolingo-papers/publications/settles.acl16.pdf). So: facts first, the words, one action.

One screen, in this order:
1. **Your week** and seven dots, filled for active days.
2. One figure: **41 of 48 remembered**. First tries this week with a gap of a day or more. A count, never a percentage. Hide it under 20 tries.
3. **Worth another look**: at most 5 word tiles (character, pinyin, meaning, audio), highest risk first. More words appear only inside the refresher.
4. One main button: **Refresh 12 words**, with "8 min" beneath. Quiet second action: **Choose another way**.

The other ways, at most three, the first picked from the errors:

| Most misses are | Suggest first |
|---|---|
| same pair mixed up | Tell them apart |
| listening forms | Listen |
| never produced, or typed wrong | Type |
| anything else | Flash cards |

When to say what:

| State | Show |
|---|---|
| Fewer than 3 active days or 20 dated tries | dots and words met; no figure. If any word was really missed, show it with **Practise 4 words** |
| No slipped words | **All holding.** Offer due words if there are 4 or more, otherwise nothing |
| 1 to 3 slipped | fill up to 4 with due words |
| 4 to 12 | one refresher |
| 13 or more | two refreshers, best 12 each, on two days. Do not show the size of the rest |
| Nothing done all week | no report; the normal next step |

Open it on a fixed day, keep it until the next one, never as a blocking window. Words to avoid: forgot, failed, weak, lost, only, behind. No red, no down arrows, no week-on-week drop.

## 4. Refreshers

What the evidence supports: get to about three right answers, then return on other days. Rawson and Dunlosky advise three recalls at first, then three relearnings widely spaced [[2]](https://eric.ed.gov/?id=EJ934616). The effect of the first count fades after three relearning sessions [[2]](https://journals.sagepub.com/doi/10.1177/09637214221100484), so **days matter more than repeats**. A failed try helps when the answer follows at once [[2]](https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/07/Hays_Kornell_RBjork_inpress.pdf). The number of words has no direct evidence: 12 comes from the app's own 11 seconds a step.

**Weekly, 12 words at most, about 8 minutes**

1. *Flash cards, 2 min.* A slipped word opens **face up**: character, pinyin, sound, meaning, one sentence. Then the due words are asked. Then every slipped word is asked once. This keeps the rule that nothing is asked before it is explained.
2. *Lesson, 6 min, about 30 steps.* The cards decide what each word gets:

| In the cards | In the lesson |
|---|---|
| right | one production step |
| missed | short re-teach with a new sentence, or beside its twin if mixed up; then meaning, then listen or gap, then type or build |

   The three answers for a word lie at least 4 steps apart, easiest first, production last. If all 12 are missed, re-teach the worst 8 and leave 4 to the second refresher.
3. *After.* Do nothing special: `report()` brings a missed word back after half a day, and a success inside 12 hours does not inflate the schedule. If a second refresher exists, open it 2 to 4 days later, starting with a test of the first one's words.

A word missed in three weekly refreshers running stops being repeated the same way: twin contrast, character parts and the learner's own hint (already in deck.js).

**Month-end course, open 7 days**

Pool: words with a miss in two or more sittings that month, or still slipped on opening day. Rank by risk today and leave out words since recalled on two later days. At most 36, in groups of 12 with twins kept in the same group.

| Words | Stops | Order |
|---|---|---|
| under 4 | none | give them to the weekly refresher |
| 4 to 12 | 3 | A, A, final (days 1, 3, 6) |
| 13 to 24 | 5 | A, B, A, B, final |
| 25 to 36 | 7 | A, B, C, A, B, C, final |

- First stop of a group: re-teach, then three spread answers as above. Later stops: test first, typed or said, re-teach only what is missed.
- So every word is met on three days, one to three days apart, taking one stop a day. That pace is suggested, not locked; a second stop on the same day is allowed but its success does not count as another day.
- Final: one typed or spoken answer per word, then the count and the words that stay with the schedule. No pass mark.
- 7 to 10 minutes a stop. When the week ends the course goes, the words stay in the schedule; unfinished words go first into the next weekly refresher. Say so in four words: **Your words stay saved.**
- With a goal date, suggested courses come after this one. Without one, show only this.

## 5. What not to do

- Do not call a word forgotten on a prediction, or show a risk percentage.
- Do not show an accuracy figure from choices made minutes after teaching, or from fewer than 20 dated tries.
- Do not weigh answer time heavily, show a timer, or compare speeds between people or between forms.
- Do not count shown words as remembered, or a self-rated "Remember" as produced.
- Do not put more than 12 words in one refresher or repeat a word five times in a row.
- Do not guess difficulty from strokes, length or frequency yet.
- Do not log every tap, or use skipping as a sign of forgetting.
- Do not let the report be a list of everything that went wrong.

## 6. Doubts

- The weights come from Spanish speakers' first month of English in sentences. Order of importance should carry over; exact values may not. Check after a few hundred real rows: do words over 0.4 get missed at least twice as often as those under 0.1?
- FSRS-5 handles same-day repeats badly: with them its log loss is 0.457, worse than always guessing the average (0.382) [[P]](https://github.com/open-spaced-repetition/srs-benchmark). Lessons are protected by the 12-hour rule; the **deck** is not: `review()` multiplies strength by about 1.4 for each same-day "Remember". Worth a separate look.
- (Changed, see the top.) The deck turned a right answer over 8 s into "hard", which cuts the growth of its interval to 23%. That is a far stronger penalty than the data supports.
- No study tests recall after a refresher built like this, on Chinese, with these sizes.
- Not reachable, so unread: PMC, Frontiers, eScholarship, ACL Anthology, arXiv, UCL. The Anki review logs require accepting terms, so I did not use them.
