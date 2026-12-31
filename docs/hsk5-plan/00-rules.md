# Summit (HSK 5) · Rules for every chapter

Written 30 December 2026. The owner's words in `USER.txt` are the specification. `check.py` proves every line marked **[C]**; the rest is checked by reading and by using the built lesson on a phone.
Evidence: **strong** = meta-analysis or often replicated · **mixed** = some good studies, limits named · **own** = our reasoning, no direct study.
Links marked ✓ were confirmed by search on 30 Dec 2026 (abstract or record, not full text). Links marked † are from the published record as I know it and were not re-opened today: confirm before quoting them in public.

## 1. What a chapter must do

| # | Rule | Proof |
|---|---|---|
| 1 | It brings ONE new thing (row in `01-new-things.md`) that no other chapter brings. The new thing is used with this chapter's hardest words, not as a decoration. | [C] id unique, used in ≥ 1 step |
| 2 | Its shape differs from both neighbors: number of lessons, how it opens, where practice sits, how it ends, and the order of lesson kinds. | [C] |
| 3 | No two neighboring lessons have the same order of steps or the same first two steps; no step kind twice in a row. | [C] |
| 4 | No two neighboring lessons use the same hook mechanism (section 3). | [C] |
| 5 | Every word of `content/plan.json` for this chapter is taught here, in exactly one lesson. A scene teaches 3 to 6 new words, any lesson at most 6, and never two new words that share a character (姥姥 and 姥爷 go to different lessons). | [C] |
| 6 | Teach before asking (section 2). | [C] in part |
| 7 | 5 to 9 lessons, 2 to 7 minutes each, 5 to 12 steps each. Honest minutes on the button. Nobody is told to stop. | [C] |
| 8 | Text limits (section 6). No paragraph in an exercise, ever. | [C] |
| 9 | Every lesson answers "Is it practical?" with yes and a real situation (section 7). | [C] line present |
| 10 | Every lesson names its photo and the job the photo does (section 8). No blurred, hidden or misted photo or text as a hook, anywhere. | [C] line present; word "mist" fails |
| 11 | Words come back as section 5 says. | [C] |
| 12 | No generic praise, no points, no streak pressure, no fake people. A hook must still work after being explained to the learner. | reading |
| 13 | No pinyin in any exercise; pinyin only on the `meet` card. Example lines use only HSK 1 to 4 words, HSK 5 words already taught, names, and at most one marked extra. American English. | [C] lines are segmented against the word list |

## 2. Teach before asking

| What a step needs | Where it must have been taught | Proof |
|---|---|---|
| A word | a `meet` step earlier in this chapter (or an earlier chapter) | [C] |
| A character to write | a `strokes` step for that character: the app writes it once, the learner traces it once with the guide (about 8 seconds a character) | [C] `字:X` |
| A grammar pattern | a `shape` step with the same `g:id`: the frame, two spoken lines, nothing to read | [C] `g:id` |
| How an interaction works | a `demo` step right before its first use in the course: the app does it once, the learner does it once with a word they already know. 5 to 10 seconds, no text beyond 8 words | [C] `how:kind` |
| A fact about the world | told in the scene before it is asked | reading |

A guess before teaching is allowed only as a `guess` or `bet` step: it is openly a guess, nothing is marked wrong, nothing is lost, and the learner holds the pieces to reason with. The step names those pieces (`pieces:` in its why cell). **[C]**
Teaching is showing and doing, never a text. A demo longer than 10 seconds fails review.

## 3. Hooks: what really holds a learner, and what it rests on

A hook is declared per lesson as `hook: Hn — one line`. "Curious about a hidden line" is not a hook. Each mechanism below says what the learner must already have for it to work.

| id | Mechanism | How it is built | Needs | Evidence | Source |
|---|---|---|---|---|---|
| H1 | **Bet**: commit to a prediction, then see the outcome | The learner picks or drags an answer about a fact or a result before it is shown; the scene plays out the truth. Used on things they have an opinion about | prior knowledge of the topic | strong for facts where the learner has expectations; surprise only arises when a prediction was made | ✓ [Brod, Hasselhorn, Bunge 2018](https://doi.org/10.1016/j.learninstruc.2018.01.013) |
| H2 | **Gap in something they were sure of** | A word they "know" fails in front of them (grandma = 奶奶; 看 read kàn). Confident errors are corrected best, if the right answer follows at once | a confident wrong belief | strong, replicated | ✓ [Butterfield, Metcalfe 2001](https://doi.org/10.1037//0278-7393.27.6.1491) · theory: † [Loewenstein 1994](https://doi.org/10.1037/0033-2909.116.1.75) · curiosity and recall, correlational: ✓ [Kang et al. 2009](https://pubmed.ncbi.nlm.nih.gov/19619181/) |
| H3 | **A consequence they caused** | What the learner chose is acted out: the person answers that exact line, the dish burns, the deposit is lost | nothing | own (feedback as an event instead of a mark); the competence part rests on † [Ryan, Deci 2000](https://doi.org/10.1037/0003-066X.55.1.68) |
| H4 | **Self-reference** | Their own name, family, room, day, opinion or record is the material | they must be willing to type it; always a skip that uses Xiaoyu's | strong in the lab (mostly trait words); for second-language words own | ✓ [Symons, Johnson 1997](https://doi.org/10.1037/0033-2909.121.3.371) |
| H5 | **Make it before being told** | The learner builds the word, the rule or the line from known pieces first | the pieces | strong for the generation effect; guessing foreign words before feedback is mixed (helps recognition more than recall) | † [Bertsch et al. 2007](https://doi.org/10.3758/BF03193441) · ✓ [Potts, Shanks 2014](https://doi.org/10.1037/a0033194) |
| H6 | **Proof of ability** | A real thing (a quarrel through a wall, a phone call, their own old recording) is met twice: before, not understood; after, understood. The difference is measured, not praised | a true first measurement | theory strong, app form own | † [Ryan, Deci 2000](https://doi.org/10.1037/0003-066X.55.1.68) |
| H7 | **Their own unfinished job** | Something of theirs is left open on purpose and only they can close it: a sealed recording, a person waiting for a favor. People tend to resume an interrupted task (about two in three). We never claim they remember it better | they started it themselves | mixed: resumption holds, the memory claim does not | ✓ [Ghibellini, Meier 2025](https://doi.org/10.1057/s41599-025-05000-w) |
| H8 | **A choice that changes something** | 2 to 4 options; what follows is different for each and stays different | the difference must be real | strong, small effects; best with 2 to 4 options | ✓ [Patall, Cooper, Robinson 2008](https://doi.org/10.1037/0033-2909.134.2.270) |
| H9 | **A real person** | A real human near the learner, or a real message really sent. Never a faked one | consent of that person; always a solo route | mixed (task-based teaching: two-way gap tasks produce more negotiation) | † [Doughty, Pica 1986](https://doi.org/10.2307/3586546) |
| H10 | **A rule they discover** | 4 to 6 cases, sorted or probed; the rule appears only after the last one, in one line | guided, never free discovery | mixed: guided discovery helps, unguided does not | † [Alfieri et al. 2011](https://doi.org/10.1037/a0021017) |
| H11 | **Useful difficulty** | Recall instead of re-reading, spacing, mixing, noise, speed. Hard in a way that can be won | a success rate that stays high enough to win | strong | † [Roediger, Karpicke 2006](https://doi.org/10.1111/j.1467-9280.2006.01693.x) · † [Cepeda et al. 2006](https://doi.org/10.1037/0033-2909.132.3.354) |
| H12 | **The clock, only where life has one** | A train board, a live chat, a phone call, an exam, a retelling that gets shorter. Never on a first meeting with a word | the words must be known | mixed (fluency training) | † [de Jong, Perfetti 2011](https://doi.org/10.1111/j.1467-9922.2010.00620.x) |
| H13 | **The body does the meaning** | The finger holds for 忍, the voice drops for 悄悄, the phone turns over for 福倒了 | a movement that IS the meaning, not a button in costume | mixed (small studies, gestures) | ✓ [Macedonia 2014, review](https://pmc.ncbi.nlm.nih.gov/articles/PMC4260465) |
| H14 | **Explain it to someone** | The learner explains to a person who knows less (a visitor, a child, a real friend) | the content must be learned first | mixed | † [Nestojko et al. 2014](https://doi.org/10.3758/s13421-014-0416-z) |

Things we do NOT lean on: a hidden or blurred line; "unfinished tasks are remembered better"; streaks; random rewards; any number about attention spans.
Why something new every chapter: boredom goes with worse results (strong, correlational: † [Tze, Daniels, Klassen 2016](https://doi.org/10.1007/s10648-015-9301-y)); a new kind of task makes a repeat feel less like one (mixed; `docs/special-lessons.md`). New is not random: the table says why each thing belongs to its words.

## 4. Which words get more, and why it must be said

Every word has a weight in the chapter's `Words` table, with reason codes. No statistics are claimed that we do not have: "EXAM" always names its basis.

| Code | Meaning | Typical extra treatment |
|---|---|---|
| ABS | abstract, no picture possible | two spoken word-partners instead of a photo; a scene that needs the word |
| LOOK | a look-alike character or word (姥姥 / 姥爷) | taught in different lessons, then set side by side on a later day |
| SOUND | sounds like another word (新郎 / 新娘) | `ear` and `tone` steps against the twin, after both are known |
| SYN | near-synonym trap (看望 / 参观) | a `doors` step with 6 real cases, rule last |
| FF | false friend of an English word (grandma, visit) | opened with H2: the English habit fails in front of them |
| READ | rare reading or a second reading (看 kān) | heard before seen; a `tone` step |
| SEP | verb + object that separates (握手: 握了握手) | a `socket` or `build` step that moves the parts |
| LIFE | needed often in real life at this level | one more produced meeting, in a real situation |
| EXAM | likelier to decide an exam answer. Basis is always one of: `list` (official level 5 list, true of every word, so never enough alone), `link` (connects clauses: these decide gap-fill and sentence-order items), `coll` (meaning lives in fixed partners: these decide near-synonym gaps), `write` (usable in the short written task) | one more meeting in exam form (gap, order, short writing) |

| Weight | When | Meetings in its chapter [C] | Of these produced (class P) [C] | Lessons it appears in [C] | Returns |
|---|---|---|---|---|---|
| W1 | concrete, no trap | ≥ 4 | ≥ 1 | ≥ 2 | plan.json: chapters +1, +3, +8 |
| W2 | one code | ≥ 5 | ≥ 2 | ≥ 3 | the same, and it is produced in at least one of the three returns [C] |
| W3 | two codes or more, or LIFE with a trap | ≥ 7 | ≥ 3 | ≥ 4 | the same, produced in every one of them [C], plus chapter +2 [C], plus the unit's last chapter |

A meeting = one step that lists the word in its `words` cell. The numbers are own reasoning, set so that a chapter of 60 steps can hold them without long lines (lowered on 30 December from 5, 7, 9 after chapter 1 was written); what carries a word over months is the returns in section 5, not more meetings on day one. A chapter marks at most 6 words W3, and teaches them in its first half, so that four lessons can hold them.
A twin (LOOK, SOUND, SYN) is written into a step as a wrong answer, but the app holds it back until both words were recalled on two different days; until then the step shows its other wrong answer.

## 5. How a word comes back

| When | Where | Form |
|---|---|---|
| Same lesson | after `meet`: recognized once, then produced once | never the sentence of the `meet` card |
| Same chapter | at least two more lessons. A step may ask this learner's weakest words from their own record, but not at the same place and in the same form chapter after chapter, and its words differ per learner: it counts for no word (words cell `—`; `check.py` prints a note otherwise) | new sentence each time from the third meeting |
| Chapter +1 | inside the first two lessons | in that chapter's own scene, mixed with its new words |
| Chapter +3 and +8 (plan.json) | anywhere | produced if W3; W2 produced in at least one of its three returns |
| W3: chapter +2 and the unit's last chapter | set against its twin (LOOK, SOUND, SYN) | `doors`, `ear` or `tone` |
| Between chapters | review cards by the memory schedule (about 1, 3, 7, 16, 35, 90 days) | typed or spoken, never self-marked |

A returning word never gets a `meet` card again; it comes back inside a line. **[C]**: every word whose plan.json return falls in a written chapter is listed in a class R or P step there.

## 6. How much text one screen may hold

| Thing | Limit | Proof |
|---|---|---|
| A Chinese line the learner must act on (inside 「」) | ≤ 26 characters | [C] |
| A `story` screen | ≤ 36 characters, at most 2 sentences, and the next touch depends on it | [C] |
| Chinese lines visible at once | ≤ 2 (a `/` between lines means the next screen) | reading |
| Screens inside one `build`, `type`, `say`, `ear`, `read` or `story` step | ≤ 2. Three or more lines in one such step are the same activity three times in a row, whatever the step count says. A `socket` holds ≤ 4 gaps on one screen, `doors` ≤ 6 cases, a `tell` ≤ 4 lines that form one account. One real conversation heard as a whole may be longer if the step says “one conversation”. Chips, buttons and answer options are written without 「」 | [C] counted as a note per file since 30 Dec; to become a failure once chapters 7–18, 31–54 and 67–78 are rewritten |
| A `tell` step | ≤ 4 pictures (or 4 short lines of one account) and ≤ 5 words the learner must bring back. Whatever else is due in that lesson returns in its earlier scenes: by ear or eye if it only has to be met, in a `build`, `type`, `reply`, `socket` or `say` if it has to be produced. A wall of pictures behind fifteen words is a test nobody can pass aloud | [C] counted as a note per file since 30 Dec |
| An English instruction (inside “ ”) | ≤ 12 words; all English of one step ≤ 20 words | [C] |
| The "why" after an answer | one line, ≤ 16 words, shown only after a miss or a non-preferred answer; otherwise on tap | reading |
| A `meet` card | word, pinyin, ≤ 6 English words, one spoken line | reading |
| A demo | ≤ 8 words, ≤ 10 seconds | reading |
| Audio without a touch depending on it | never | reading |

## 7. "Is it practical?"

A lesson says `practical: yes — because …`. It counts as yes only if all four hold; otherwise the lesson is changed until it does.

| Test | Counts as yes | Does not count |
|---|---|---|
| A real situation | a moment a learner abroad or in China will meet within a year: a call, a counter, a message, a quarrel, an exam item | "useful vocabulary" |
| The real channel | practiced the way it arrives: phone lines by ear, notices by eye, replies under mild time pressure | everything as tiles |
| The words people use | the line is what a Chinese speaker would say there; the textbook word is tagged with its spoken twin | a correct sentence nobody says |
| The screen | the thing to act on and its button are visible together at 320 × 568 without scrolling; a control never covers what it controls; it works with one thumb, offline | a slider under the list it changes |

## 8. Photos

A decorative photo costs learning (strong: ✓ [Sundararajan, Adesope 2020](https://doi.org/10.1007/s10648-020-09522-4)). So a photo is only allowed with a job, written as `photo: what it shows — job: …`.

| Allowed job | What the learner DOES with the photo |
|---|---|
| answer | the answer is in the photo and nowhere else (who is 迎接-ing whom) |
| target | the learner touches, drags onto or speaks to something in it, and it reacts |
| evidence | it settles a bet |
| own | it is the learner's own photo or drawing |
| contrast | two photos differ in exactly the thing being taught |

One photo = one meaning. Photographs only, free license, source recorded. No face as a named character. A lesson with no honest job for a photo has none, and says `photo: none — …`.

## 9. Voices

| Rule | Detail |
|---|---|
| Who speaks | A story line is spoken by its own character, always the same voice (`tools/cast.py`). Word cards alternate a woman and a man, so every word is heard in two voices within its chapter. Voice variety helps tone learning generalize (mixed, small study: ✓ [Wang et al. 1999](https://doi.org/10.1121/1.428217)) |
| Direction written per lesson | `voice: who · mood · pace` (pace in characters per second: slow 2.5, clear 3.5, natural 4.5 to 5.5) |
| Single words and tones | citation form by a real speaker: full tone contour, 3rd tone with its dip and rise, 2nd tone rising from mid to high with no dip. A 2nd and a 3rd tone must be told apart by a native listener without context. Any take that fails is recorded again; it is never repaired by stretching |
| When a tone is the thing taught | the word is heard alone first, then in the line. Tone sandhi is said naturally and shown as it is said (不 before a 4th tone, two 3rd tones) |
| Lines | natural pace, with feeling that fits the scene; never one flat pace for a whole dialogue. Slow replay is a separate take, not the same file stretched |
| Checking | every take is heard by a native speaker before a chapter ships; the speech recognizer check stays as the first filter only |
| The learner's own voice | kept on the phone only; played back beside the model; never scored with a number we cannot stand behind |

## 10. Right, and preferred

| Case | What the app does |
|---|---|
| The preferred answer | accepted, no text |
| Another right answer | accepted as right; one line: the preferred one and why (register, region, fixed partner) |
| Right word, wrong register | accepted; the register mark shows (口 spoken · 中 neutral · 书 written) with the spoken twin |
| Wrong | the learner's line beside the right one, the difference lit, one reason. Never "Not quite" |

Every word in a `Words` table says what people really say (`people say`), why that is more colloquial, and which other answers are accepted (`accept → prefer`).
The usual reasons one word is more colloquial than another: one syllable instead of two (抱 / 拥抱); a doubled verb (看看); a word of the home instead of the office (孩子 / 子女); a softer way round a hard thing (走了 / 去世); a regional habit (姥姥 north, 外婆 south).

## 11. The file format (strict: `check.py` parses it)

One file per run of chapters, named `chNNN-NNN.md`. Order of everything is fixed.

```
# Chapter 7 · t2u1 · View a flat and ask about rent
- new: askorlose
- lessons: 6
- opens: bet
- ends: reveal
- shape: X-S-L-S-E-J
- minutes: 31
- grammar: 除非……，否则…… [g:chufei · HSK5 est.] ; 显得 + adj [g:xiande · HSK5 est.]
- extra: 中介费
- practical: yes — …
- differs: …

## Words
| word | pinyin | sense taught | L | W | why | reg | people say | accept → prefer |
|---|---|---|---|---|---|---|---|---|
| 押金 | yājīn | deposit | 2 | W2 | LIFE | 中 | itself | 定金 is a down payment, not accepted → 押金 |

## L1 · X · The viewing · 6 min · keys: l1, p1
- teaches: 公寓 中介 租金 住房
- hook: H1 — …
- photo: … — job: …
- voice: who · mood · pace
- practical: yes — …
- differs: …

| # | kind | screen | learner does | what happens | why | words |
|---|---|---|---|---|---|---|
| 1 | bet | “…” 「…」 | … | … | pieces: … | 租金 |
```

| Field | Rule |
|---|---|
| `new`, `lessons`, `opens`, `ends` | equal to the chapter's row in `01-new-things.md` |
| `shape` | one letter per lesson, in order, from the lesson-kind list below; equal to the lesson headings |
| `grammar` | each pattern with an id and its level. `est.` = estimated: the official grammar list could not be opened; `official` only after it was read |
| `extra` | words outside HSK 1 to 5 that a line needs (names of things in the story, spoken twins). At most 8 a chapter, at most one per line |
| lesson heading | `## Ln · kind · title · n min · keys: …`. A title names an event, never an activity type, and is never used twice |
| `keys` | the progress keys of plan.json this lesson stands for; all 18 keys of the chapter are used exactly once |
| `teaches` | the new words of this lesson, or `—` |
| `screen` | Chinese the learner sees inside 「」, English inside “ ”. Audio only: `♪「…」` |
| `words` | new and returning HSK 5 words the step exercises; `~word` = only heard or read there, not produced; `字:X` a character; `g:id` a pattern; `how:kind` what a demo shows |

**Lesson kinds** (the letters of `shape`)

| Letter | Kind | What it is |
|---|---|---|
| S | scene | new words inside one event of the story |
| X | new thing | the lesson built around the chapter's new thing |
| L | lab | one grammar pattern, by doing |
| D | duel | two words or readings that get mixed up, sorted apart |
| E | ear | listening carries the lesson |
| H | hand | characters: strokes, parts, writing |
| V | voice | speaking carries the lesson |
| J | job | the real-life task of the chapter, start to finish |
| T | tale | the story of the chapter |
| M | mix | older words in new places |

**Step kinds** (`check.py` reads this table: class T teach · D demo · G guess, never marked · R recognize · P produce · I information; `demo` = needs a demo before its first use in the course)

| kind | class | demo | What happens |
|---|---|---|---|
| meet | T | no | word card: word, pinyin, short meaning, one spoken line, register mark |
| pull | T | no | a word pulled apart into its characters; each says itself |
| shape | T | no | a grammar frame with two spoken lines; the long explanation only on tap |
| strokes | T | no | the app writes a character once; the learner traces it once on the guide |
| demo | D | no | the app does a new interaction once, the learner once with a known word |
| guess | G | no | an open guess from known pieces; nothing is marked |
| bet | G | no | a prediction the scene then resolves |
| pick | R | no | choose one of three |
| ear | R | no | hear a line with no text, then answer |
| match | R | no | pair words with photos or meanings |
| tone | R | no | hear a word; choose its tones |
| twin | R | no | hear one of two words that sound alike (新郎 / 新娘); choose which |
| doors | R | yes | sort cases through two doors; the rule stands behind them at the end |
| hinge | R | yes | turn the connecting word; the second half swings round |
| read | R | no | one short real-format text and one question |
| story | R | no | a story screen; a touch depends on it |
| build | P | yes | put the line together from tiles |
| type | P | yes | type the word or line with the pinyin keyboard |
| write | P | no | write a character from memory; lenient; needs `strokes` first |
| say | P | yes | hold to speak; the learner's take is played beside the model |
| reply | P | yes | carry a line into a stopped scene; the person answers that exact line |
| socket | P | yes | set a word into a line: it holds, or it is pushed out with the reason |
| tell | P | yes | tell it from pictures, by voice or tiles |
| real | P | no | something done outside the app, with a real person or thing |
| card | I | no | the last screen: one true fact from the learner's own record |
| x:id | P | yes | the new thing with that id (its row in `01-new-things.md`); after its chapter it may come back as a tool, not in the next two chapters, at most six times in the course |
