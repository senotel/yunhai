# Course research: what the new Yunhai course is built on

Written 24 December 2026 for the course redesign. It extends `retention-research.md` and does not repeat it: where that file already settles a point (recall beats re-reading, spacing, sleep, FSRS, pinyin fading) this one gives a single line and a pointer.

**How the sources were checked.** This session could search the web but could open almost no pages. The hosts that were refused are listed in section 8. So every study below was confirmed from a search result showing its abstract, its publisher or library record, or a university press notice. "Second-hand" means I only saw another source describe it. A number I could not confirm is left out or marked. Nothing is cited from memory alone. Company figures (Duolingo's) are marked as company figures: they are A/B tests on their own users, not independent studies.

Ratings: **strong** (several large studies or a meta-analysis agree), **moderate** (a few good studies), **weak** (one small study, or studies that only show a link), **contested** (good studies disagree), **none found**.

## 1. Twelve findings and what each changes

1. **The official HSK 3.0 word list has no teaching order.** Inside level 5 it is sorted by pinyin. No official level 5 textbook was on sale when this was checked. So the course follows real situations, as the owner decided, and keeps the official list as the contract: exactly those 1,600 words, each new once.
2. **Alphabetical order would be the worst order available.** In the official order, 749 of 1,599 neighbouring words share their first character, and 282 of 320 five-word lessons would hold at least one pair sharing a character. Lists of look-alike words lower scores and raise mix-ups (moderate evidence).
3. **Grouping by situation is right; grouping near-twins in one sitting is not.** The present course puts 姥姥, 姥爷, 外公 and 外婆 in one lesson. The new plan keeps them in one chapter but in different stops (姥姥 with 外公, then 姥爷 with 外婆), and contrasts them only after each has been recalled on two days.
4. **A new word must be unmistakable the first time.** A plain English meaning at first sight beats guessing from context, and marking the word in its sentence reliably pulls the eye to it. Every sentence that carries a new word marks it and shows its meaning for this sentence.
5. **Four new words a stop, about sixteen a chapter, is a sound size.** No study gives a best number. What matters is spacing and the review load that follows: at 90% retention, each new word costs about six reviews in its first year.
6. **Short sessions are right, but for spacing and for showing up, not because short is magic.** The evidence favours often over long. Stops stay at 2 to 4 minutes; nothing shorter is claimed to teach better.
7. **Handwriting earns a small, fixed place.** It helps tie shape to meaning; typing pinyin helps tie shape to sound; and handwriting costs the most time of any activity. HSK 3.0 level 5 asks for 150 new characters by hand. So: the Characters stop in every chapter, one handwritten word per new-word stop, and no all-handwriting lessons.
8. **Curiosity is a real memory aid; story cliffhangers are a fair way to bring people back.** People remember what they were curious about, and things shown while they were curious. A cliffhanger is enjoyed as much as a happy ending. No study tests serial stories in a language app, so this is a reasoned bet.
9. **Streaks work, and a broken streak makes people quit.** Highlighting a broken streak lowers what people do next; letting them repair it removes most of the harm. Yunhai's streak forgives, repairs, and is never used to shame.
10. **Points and badges give small gains on average and can backfire.** Leaderboards and badges lowered motivation and exam scores in one 16-week course. The reward in Yunhai stays the result itself: words kept, a story continued, a thing you can now say.
11. **A long course looks shorter when it is cut into real parts and the nearer end is shown.** Progress given at the start raises persistence; early on, show what is done; near an end, show what is left. All honest: the total stays one tap away.
12. **What short-video feeds do cannot be copied wholesale, and should not be.** Their pull comes from endless supply, no stopping points and a personal feed, and heavy use is linked to worse attention. Yunhai takes the fair parts (instant start, one thing on screen, quick change, a reason to see the next one) and adds a stopping point every few minutes.

## 2. Remembering

Already settled in `retention-research.md`: recall over re-reading, spacing over cramming, growing gaps, three recalls on three days, deliberate practice over passing exposure, production needs its own practice, whole chunks for word partners, several voices, sleep between sessions. The points below are new or go further.

### 2.1 First meeting: make the meaning plain and the word visible

- In a meta-analysis of glossed reading, first-language glosses taught more words than second-language glosses; multiple-choice glosses did best, and a glossary at the end did worst (Yanagisawa, Webb and Uchihara, 2020). A later review repeats the finding and adds that a picture beside the gloss helps. Other single studies disagree, so the size is uncertain.
- Bold or coloured target words reliably draw the eye (eye-tracking, several studies). Learning gains are mixed and modest by themselves, but marking the word made a definition more useful in one study of phrasal verbs. In one study the extra looking faded with weeks of exposure.
- Learners with less of the language often infer the wrong meaning from context (second-hand, in the same literature). I could not open the study on wrong guesses sticking (Elgort, Beliaeva and Boers, 2020), so that risk is unconfirmed.
- From the earlier file: guessing before being told helps recognition a little and never hurts, as long as the answer follows at once.

Rating: moderate.

What it changes: (a) the new word is marked (`.tok.mark`) in every sentence where it is the thing being taught, in lessons, stories and dialogues; (b) its meaning for this sentence is on screen at first sight, and one tap away ever after; (c) a word with two senses is glossed with the sense used here (想 as "to miss", not "to think"), which means the sense is stored per sentence, not per word; (d) a new word never first appears inside a story or dialogue before its own new-word stop. Rule for builders: a sentence may hold at most one untaught item.

### 2.2 How many new words at once

- No study found gives a best number of new words per session. Splitting a list into small sets does not help by itself; spacing does (Nakata and Webb, 2016, from the earlier file).
- More recalls in one sitting have fast-falling returns (Nakata, 2017, earlier file). So a stop should touch each new word about three to five times and stop.
- The practical limit is the review load. By the app's own schedule a word needs about six reviews in its first year at 90%. Anki's manual warns that 20 new cards a day builds to about 200 reviews a day in the early weeks; that is a rule of thumb from a tool's documentation, not a study.
- the reference app's Learn stop taught 4 words in 14 items in 2 minutes 11 seconds (the owner's recording, `learn-vs-practice.md`).

Rating: weak for any exact number; strong that load, not set size, is the constraint.

What it changes: 4 or 5 new words in a new-word stop; four such stops a chapter; a suggested pace counted in sittings of three stops (about 9 minutes), four of every six sittings holding one new-word stop. One sitting a day is about 3 new words a day and 19 months; two is about 9 and a half months; three is about 6 and a half. The app states this plainly on the plan page and lets the learner pick the pace.

### 2.3 Words that look, sound or mean alike

- **Meaning.** Related words learned together cause more mix-ups; final scores are sometimes equal (Nakata and Suzuki, 2019; Tinkham, 1993 and 1997; Waring, 1997). A second strand holds that the early cost may pay off later. No recent meta-analysis was found.
- **Form.** Lists of words that look alike lowered accuracy and consistently raised confusion errors, in a design that crossed look-alike with related meaning (Kemp and McDonald, 2021, *Language Learning*). A big-data study in 2025 found that a clearly different meaning softens look-alike interference (*Journal of Memory and Language*). Sound-alike words hurt mainly on a delayed test (conference paper). Learners at every level confuse similar forms, which Laufer named "synforms" (1985 to 1990).
- **Contrast helps, later.** Setting look-alike words side by side on purpose gave more exact knowledge in one study (*Learning and Instruction*, 2022). Its authors say it is unclear when similarity helps and when it harms.
- **Alphabetical lists.** No study of alphabetical teaching order was found. But an alphabetical Chinese list is a look-alike and sound-alike list by construction: neighbours share a first character or a first syllable. In the official level 5 order, 47% of neighbouring pairs share their first character (成年, 成人, 成熟, 成长; 签, 签名, 签字, 签订).

Rating: moderate for harm from look-alikes in one sitting; contested for related meanings; none found for alphabetical order as such.

What it changes: a hard rule, checked by the plan's test. Two words that share a character, or have the same toneless pinyin, or overlap in English meaning are never new in the same stop. Where a chapter needs both (north and south words for grandma), they sit in different new-word stops, which fall in different sittings. They are set against each other only in the Teacher talk and the pit stop's matching round, and only once each has been recalled on two separate days. This is the present code's `twin` rule, now applied to the word plan and not only to wrong answers.

### 2.4 Number of meetings, and where they come from

From the earlier file: there is no magic number; 10 meetings in sentences still did not give use; two exercises beat six or seven meetings in a text. New here:

- Extensive reading gives small to medium gains over ordinary classes across many studies (Nakanishi, 2015: 34 studies, 3,942 learners; Jeon and Day, 2016), and the size shrinks once selection bias is corrected (Hamada, 2020: from 0.55 to 0.37 for comprehension over a semester).
- Time on an app relates to gains only loosely; how often and how far through the course relate better (a 2024 study of 287 Duolingo learners; a small Oxford thesis found no link with time at all).

Rating: moderate.

What it changes: every word gets a planned life, written into `content/plan.json`: taught once; exercised in its own chapter about ten times in different forms; written into the dialogue, story or chat of three later chapters (the next one, one about three chapters on, one about eight chapters on); and from then on kept by the memory schedule. Volume reading and listening live in Tools (stories, listening), built only from words already taught, and are sold as what they are: speed and ease with known words, not a way to learn new ones.

### 2.5 Handwriting against typing

- A 2021 review of comparison studies (Lyu, Lai, Lin and Gong): handwriting helps recognising a character's shape and tying shape to meaning; typing pinyin helps sound and the link from sound to shape, and more so in Chinese than in English. Results for writing quality are mixed. This agrees with Guan and others (2011) in the earlier file.
- A randomised classroom study called its own finding in its title: "Save Your Strokes: Chinese handwriting practice makes for ineffective use of instructional time" (Lu, Ostrow and Heffernan, 2019, *AERA Open*; follow-up studies 2024). It compared learning words with and without handwriting practice, tested at once, a day and a week later. I could confirm the design and the title's conclusion, not the numbers.
- Typing helps later handwriting through sound-to-shape links, most for weaker learners (a conference abstract with 62 intermediate learners: preliminary).
- Handwritten and typed writing tests measure different things (Coss, 2025, 60 intermediate learners).
- The exam: HSK 3.0 level 5 lists 150 new characters to write by hand (550 in all up to level 5) against 431 new characters to recognise (1,527 in all). Sources agree on these figures; I could not open the official list.

Rating: moderate. No study follows learners past HSK 4 for months.

What it changes: see section 5.

### 2.6 Output

From the earlier file: build and type after the first meeting, never in it. Nothing new was found that changes this. The plan keeps the ladder choose, build, type, say, and adds one free production per chapter (the role-play), because exam writing and speaking ask for whole sentences.

## 3. Attention and coming back

### 3.1 Session length

- No study found compares session lengths in a language app. Studies that exist used fixed doses (10 minutes a day with Babbel: 83 students started, 54 finished).
- Frequency beats total time (the 287-learner study above). Notifications add many "quick" sessions on top of longer in-app ones (a 2017 study of vocabulary prompts).
- Duolingo reports that learners who binge are much more likely to leave than those who pace themselves (company figure, from its streak posts).
- A course with a natural break placed late lost more students at that break (a study of 20,134 MOOC students): where a stopping point falls affects who returns.

Rating: weak for any best length; moderate that regular beats long.

What it changes: a stop is 2 to 4 minutes and whole in itself. The app suggests stopping after about three stops (it already does, `learn-memory.js`), and the stopping point is placed after an open question in the story, not after a dull stretch.

### 3.2 Curiosity, open loops and stories

- People recalled trivia answers better when they had been more curious about them, a week or two later (Kang and others, 2009). Curiosity also improved memory for unrelated faces shown while people waited for the answer (Gruber, Gelman and Ranganath, 2014, *Neuron*). Loewenstein's account: curiosity is the gap between what you know and what you want to know.
- About 500 readers enjoyed a story ending on a cliffhanger as much as one with a good ending, and the authors present it as a way to bring readers back (University at Buffalo, 2023).
- Duolingo reports that adding Stories on Android raised active learners by 3% and time spent by 4.6% (company figure). The only independent study of Stories had two learners.

Rating: moderate for curiosity and memory (laboratory, trivia); weak for serial stories in learning.

What it changes: each stop opens with a question the stop answers (the "lead" line, and a guess before one word). Each chapter's story ends on an open question, and the next chapter's first screen answers it in one line. A recurring cast carries one long story across the course. The new word is taught before the curious moment, never hidden inside it.

### 3.3 Variety and pace inside a stop

- the reference app's stops never repeat an item type more than twice running and average about 9 seconds an item (the owner's recordings).
- Mixed question formats did best in the big review of practice testing (Adesope and others, 2017, earlier file).
- No controlled study of within-session variety in language apps was found.

Rating: weak, with a strong working example.

What it changes: no two items of one kind in a row (already enforced by `settle()`); each stop has one job but at least three item kinds; a first answer within ten seconds of opening.

### 3.4 Difficulty

- A mathematical result on learning by small corrections puts the best error rate near 15% (Wilson and others, 2019, *Nature Communications*). It is derived for simple two-choice tasks and machine learning models; its authors warn against stretching it to schooling.
- From the earlier file: harder successful recalls are worth more.

Rating: weak for people learning words; useful as a target.

What it changes: aim for about 85 to 90% right first time inside a stop. A stop running under 70% offers an easier form of the same items; a stop at 100% twice running offers the harder form (type instead of build). The memory schedule's own target stays 90%.

### 3.5 Rewards, points and streaks

- Gamification in learning: small positive effects on learning (g = .49, 19 studies) and motivation (g = .36, 16 studies); only the learning effect held in the more careful studies (Sailer and Homner, 2020).
- A 16-week course with badges and a leaderboard ended with lower motivation, satisfaction and exam scores than the same course without (Hanus and Fox, 2015, about 71 to 80 students).
- Streaks: across seven studies, showing an unbroken streak raised what people did next and showing a broken one lowered it, whatever they had really done. The effect was worse when people blamed themselves and nearly vanished when they could repair the streak (Silverman and Barasch, 2023, *Journal of Consumer Research*).
- Duolingo (company figures): a week-long streak commitment offered after a lesson raised return after 7 days by 14%; separating the daily goal from the streak raised 14-day return by 3.3%; a weekend pass and a doubled streak freeze are kept because they help. Its reminder system is tuned by an algorithm that picks which message to send and avoids repeating one (Yancey and Settles, 2020); it reports "substantial" gains without a figure I could confirm.
- A study of Duolingo forum posts and interviews documents learners gaming the system and feeling harmed by it (Mogavi and others, 2022). I confirmed the study and its questions, not its detailed findings.
- Short videos: reviews link heavy use to weaker sustained attention and self-control, almost all from one-time surveys, so cause is unproven. The design features named are a personal feed, endless scroll and speed. One review points to flow as the hook. No experiment was found that isolates variable rewards.

Rating: moderate for streaks; moderate for small average gains from game elements; weak and correlational for short video.

What it changes, and where the line is:

| Use | Do not use |
|---|---|
| A streak that counts any day with a review or a stop | A streak that dies at midnight with no way back |
| Two rest days a week kept automatically; a missed day can be repaired by doing today's reviews | "You broke your streak" messages, sad faces, guilt |
| Small surprises that are content: a joke line, a cultural aside, a new voice, a picture caption with a twist | Random prizes, loot, coins, anything won by luck |
| One reminder a day at most, at the hour the learner chose, saying what is waiting ("12 words are due, about 3 minutes") | Reminders that invent urgency, fake messages from characters, more than one a day |
| A clear stopping point every 2 to 4 minutes, and "good place to stop" after three stops | Autoplay into the next stop, hiding the exit, endless feeds |
| The learner's own record against itself | Leaderboards, leagues, public comparison |
| Honest counts: words met, words kept, minutes | Counts made to look bigger (XP inflation), "97% of people finish today" claims with no data |

The test for any hook: would the learner thank us for it a month later, and does it still work if we tell them exactly how it works? Cliffhangers, curiosity and visible progress pass. Loss threats and luck do not.

### 3.6 Choice

- Choice raises motivation across 41 studies, with a smaller effect for adults than children; a few choices in a row work better than one, and the gain fades after about five (Patall, Cooper and Robinson, 2008; the "five" is second-hand).

Rating: moderate.

What it changes: small real choices, few of them: the pace (one, two or three sittings a day), which voice reads, whether to do the Characters stop now or later, which of two side stories to open. The order of chapters is not a choice: later stories rely on earlier words.

### 3.7 Social proof

Nothing reliable was found for language apps beyond company claims, and the one classroom study of leaderboards found harm. No social features are planned for the course. A study partner could be tested later.

### 3.8 What other apps have published

- Duolingo: as above (streaks, notifications, Stories, a personal difficulty model called Birdbrain with no published engagement result I could confirm, and a memory model in the earlier file).
- the reference app: no published research was found. What is known comes from the owner's two recordings (`learn-vs-practice.md`).
- Babbel and Busuu: efficacy studies exist; none found on attention or session design.

## 4. Showing 1,600 words without frightening anyone

- **Progress given at the start.** A loyalty card needing ten stamps with two already given was completed more often than one needing eight with none: the same work, framed as begun (Nunes and Drèze, 2006). The effect depends on a reason being given for the head start.
- **Effort rises near an end** (the goal-gradient effect; Kivetz, Urminsky and Zheng, 2006), and sags in the middle of a long goal (Bonezzi and others, 2011).
- **Show the smaller number.** Early on, attention to what is done motivates more; near the end, attention to what is left (Koo and Fishbach, 2012, second-hand).
- **Subgoals help** but can crowd out the main goal if they become the point (review literature, second-hand).

Rating: moderate, mostly from shopping and loyalty studies, not from learning.

What it changes:

1. **The path shows one chapter.** Three stops at a time, about 9 minutes; the chapter is six such sittings, a little under an hour in all. Other chapters are a list of names with medals, one tap away, not a road stretching out of sight.
2. **Every level of the course has a near end.** Stop (3 minutes), chapter (about 16 words, one thing you can now do), unit (six chapters, about 100 words, a named part of life), course (16 units). There is always an end within a few minutes and another within a week.
3. **An honest head start.** A learner who finished HSK 4 knows 2,000 of the 3,600 words up to level 5. The course ring starts at 2,000 of 3,600 with the reason stated: "You already know 2,000 of the 3,600 words up to level 5." That is true, and it is the reason the research says a head start needs.
4. **Count what is done while it is the smaller number, what is left once that is smaller.** Before halfway: "312 words kept". After halfway: "480 words to go". Both numbers are always in the plan page.
5. **Say the real size once, with a real plan.** On the plan page: 1,600 words, 96 chapters, about 84 hours of stops plus reviews, and what that means at the chosen pace ("at two sittings a day you finish in early October"). Nothing is hidden; it is just not the first thing on screen every day.
6. **No fake shortness.** No chapter is called short that is not; no percentage is rounded up; a unit is not marked done while its reviews are untouched (it shows "learned" and, later, "kept").

## 5. Writing: how much real handwriting, for whom, and where

The owner's point is fair: today's Writing stop is mostly choosing characters from a keypad, which is spelling. The evidence (2.5) says:

- handwriting helps shape and meaning, not sound;
- it is the slowest activity there is, and a classroom trial found the time was better spent otherwise for recognising words;
- the exam wants 150 new characters by hand at level 5 and two written tasks (a story from four pictures of at least 100 characters, an essay of at least 200), which on a computer-based sitting are typed.

So the plan is a fixed, small share, spent where it pays:

| Where | What | How much |
|---|---|---|
| Characters stop, **every chapter** (the owner's favourite, kept as it is and added to the chapters that lack it) | Four characters: how each is built, its parts, its relatives, then written by hand with stroke guidance fading over three tries | About 3 minutes; 4 characters a chapter, 384 in all, covering the handwriting list first |
| Each new-word stop | One word written whole by hand, last item of the stop, a word with a character new to the learner | 1 item of about 14 |
| Writing stop (p3) | Half typing by pinyin into a sentence (sound to shape), half handwriting whole words from meaning with no model (shape from memory) | 5 or 6 handwritten words of about 14 items |
| Pit stops | One handwritten word that was missed before | 1 item |
| Tools, "Write" | Free practice of any character, and exam-style typed writing tasks | Optional |

That makes handwriting roughly 10 to 12% of course time. It is never the first meeting with a word (production in the first meeting hurts, Barcroft 2006), and never a whole lesson. A setting lets a learner who sits a paper exam raise it ("More handwriting": two words per new-word stop) and one who will only type lower it to the Characters stop alone. Each handwritten answer is checked stroke by stroke as now.

For whom it is worth more: learners sitting the paper exam; learners who confuse look-alike characters (the Characters stop targets exactly those); learners who enjoy it. For whom less: those who only want to speak and read on a phone.

## 6. The official word order, the textbooks and the exam

### 6.1 Is there an official teaching order? No.

- The syllabus (《HSK考试大纲》, Center for Language Education and Cooperation) was released on 15 November 2025 and took effect on 18 November 2025. Its word list gives a serial number, level, word, pinyin and part of speech. A search result showing the official PDF's first rows confirms the list runs in pinyin order (爱 ài, 八 bā, 爸爸 bàba ...). I could not open the PDF itself (host refused).
- The repository's `content/hsk2026.tsv` matches: 11,000 rows, level 5 is rows 2001 to 3600, from 哎 āi to 作出 zuòchū, strictly by pinyin. It was taken from three public transcriptions of the official list (see README).
- So "the literal HSK order" inside a level is the alphabet. It is an index for looking words up, like a dictionary, not a teaching sequence. The only order the syllabus gives is the order of the levels, and the course keeps that: all 1,600 are level 5 words and nothing from level 6 is taught as new.
- Level 5 in numbers (several sources agree, Wikipedia cites the official pages): 1,600 new words (3,600 in all), 431 new characters to recognise (1,527), 150 new characters to write by hand (550), 70 new grammar points (409). The topic and task lists were reported differently by two guides (72 topics and 28 tasks; or 17 tasks), so I do not rely on either.

### 6.2 The official textbooks

- The official series is **New HSK Course (新HSK教程)**, Foreign Language Teaching and Research Press with the Center for Language Education and Cooperation, launched with the syllabus on 15 November 2025. 23 volumes are planned; levels 1 to 6 have a textbook and a workbook.
- Published so far, by booksellers' and encyclopedia listings: level 1 (January to March 2026, 15 lessons, 300 words), level 2 (February 2026, 15 lessons), level 3 (February 2026, 18 lessons), level 4 in two books, 4A (September 2026) and 4B (October 2026).
- **Level 5 (5A and 5B) is announced and not published.** A guide checked on 17 December 2026 found no bookseller carrying it and no date on the publisher's series page. One test centre expected it "around the end of 2026". I could not open the publisher's site to check again (host refused).
- The older BLCUP *HSK Standard Course 5* (36 lessons in two books) belongs to the old exam and a different word list. It is not a source for the new order.
- What a textbook order would be when it comes: the lower volumes are organised by lesson topic, each lesson with its own word list, so words come in topic order, which is the same principle as this course. I did not verify any level 5 table of contents and have not reconstructed one.

**Decision carried out (the owner's rule):** no verifiable level 5 textbook order exists today, so the course groups words by real situations. `content/plan.json` records for every word its official serial number, so the day 5A and 5B appear, a script can compare the two orders and the course can be re-sequenced chapter by chapter without touching saved progress (section 7 of the blueprint).

### 6.3 What research says about alphabetical teaching

See 2.3. In short: no direct study; strong reason to expect harm, because an alphabetical Chinese list puts look-alike and sound-alike words side by side, the condition that raised confusion errors in the best study of form similarity. Alphabetical order also separates words that belong to one situation (挂号 and 门诊 are 700 places apart), which removes the story, dialogue and picture that make a first meeting clear.

### 6.4 The level 5 exam under HSK 3.0

Reported by several guides and by Wikipedia, which cites the test body's structure document of December 2025. The official pages could not be opened, and two guides still print the old format, so treat this as "very likely" until checked on chinesetest.cn.

| Part | Items | Time | Notes |
|---|---|---|---|
| Listening | 35 (two parts: 19 and 16) | about 25 min, plus 5 to transfer answers on paper | |
| Reading | 35 (three parts: 10, 10, 15) | 35 min | |
| Writing | 2 | 40 min | a story from four pictures, at least 100 characters; an essay, at least 200 characters |
| Total | 72 | about 105 to 110 min | old format was 100 items in 125 min |
| Speaking (separate sitting) | 5: two listen-and-retell, one picture description, two answer-the-question | about 23 min including 10 to prepare | reported as required from level 3 up |

Not settled in what I could read: the pass mark (some guides say 180 of 300, others say none is stated), and whether translation is tested at level 5 (the standard lists translating as a skill from level 4; the exam table I saw shows it only for levels 7 to 9).

**Dates.** The first HSK 3.0 sitting was 13 December 2026. For 2027, the test body published its calendar on 27 October 2026 (one guide's report): 11 sittings for levels 1 to 6. Dates on which two independent sources agree: 9 January, 14 March, 10 April, 16 May, 26 June, 12 September, 16 October, 7 November, 11 December. One source adds 18 July and 21 August. Registration closes about five weeks before a paper sitting and one to three weeks before a computer one. The owner's example, "exam on January 9th", is a real sitting.

Where the calendar should take dates from: chinesetest.cn (the test body) is the source of record. The app should ship the list above as defaults marked "check with your test centre", let the learner type any date, and never claim a date is confirmed.

Festival dates for the holiday courses (2027, several calendars agree): New Year's Day 1 January; Laba 15 January; Spring Festival 6 February (eve 5 February); Lantern Festival 20 February; Qingming 5 April; Dragon Boat 9 June; Qixi 8 August; Mid-Autumn 15 September; National Day 1 October; Double Ninth 8 October; Christmas 25 December.

## 7. What could not be found or checked

- The official syllabus PDF, the test body's exam pages and the publisher's series page: hosts refused. The level 5 grammar list (70 points), topic list and handwriting list were therefore not read. The plan keeps the present grammar patterns and marks them "to be matched to the official 70".
- Any study of alphabetical teaching order, of session length in language apps, of serial stories in language apps, or of variable rewards in short video.
- Any research published by the reference app.
- Effect sizes for "Save Your Strokes", the Mogavi study's findings, and the Koo and Fishbach paper itself.
- Nearly all memory studies use students over days or weeks. Nothing here follows adults past HSK 4 for a year.
- The Chinese in the course has still not been checked by a teacher.

## 8. Hosts refused in this session

`hsk.cn-bj.ufileos.com` (official syllabus PDF), `www.chinesetest.cn` (exam structure and dates), `www.fltrp.com` (textbook series page), `studycli.org`, `www.uni2study.com`, `www.cchatty.com`, `www.thatsmandarin.com` (guides), `api.crossref.org` (checking citations). Wikipedia could be opened. Allowing the first three would let the grammar list, the handwriting list, the exam table and the textbook status be confirmed at the source.

## 9. Sources

Official list, textbooks, exam, dates
- Hanyu Shuiping Kaoshi, Wikipedia (opened): https://en.wikipedia.org/wiki/Hanyu_Shuiping_Kaoshi
- Syllabus PDF, Center for Language Education and Cooperation (seen in search results only): https://hsk.cn-bj.ufileos.com/3.0/新版HSK考试大纲（词汇、汉字、语法）.pdf
- Beijing municipal notice on HSK 3.0 registration: https://english.beijing.gov.cn/studyinginbeijing/news/202512/t20251222_4355931.html
- Shanghai education notices (mock tests, 2026 schedule): https://edu.sh.gov.cn/study_en_hsk/
- New HSK Course, Baidu Baike: https://baike.baidu.com/en/item/New%20HSK%20Course/5682892 ; publisher page: https://www.fltrp.com/en/hsk/
- Textbook status by level, checked 17 December 2026: https://hsk3prep.com/hsk-3-0-textbooks/ ; exam format: https://hsk3prep.com/hsk-3-0-exam-format/ ; handwriting list: https://hsk3prep.com/hsk-3-0-handwriting-characters/
- Exam format guides: https://tomyo.app/en/hsk/ekzamen ; https://hskuniversity.com/hsk-5/ ; https://nativepal.app/levels/hsk/hsk-5/ ; speaking test: https://www.saymei.app/guides/hskk-speaking-test
- 2027 dates: https://konfuzius-institut.uni-graz.at/en/certificates/ ; https://www.uni2study.com/articles/hsk-test-dates-fees-new-hsk ; https://studycli.org/hsk/the-new-hsk
- Festival dates 2027: https://www.officeholidays.com/countries/china/2027 ; https://www.china-briefing.com/news/china-public-holiday-schedule-2027-official-calendar-working-days/ ; https://www.travelchinaguide.com/essential/holidays/qixi.htm ; https://www.timeanddate.com/holidays/china/double-ninth-festival

Remembering
- Yanagisawa, Webb and Uchihara (2020), glossing meta-analysis, *Studies in Second Language Acquisition*: https://www.cambridge.org/core/product/38124150D59DF3039EE1FF5AE88FE922
- Typographic enhancement and definitions (phrasal verbs), *SSLA*: https://www.cambridge.org/core/product/128F4CAA5D71E7146B0F579E919AF794 ; enhanced captions: https://benjamins.com/catalog/lllt.61.03fin
- Nakata and Suzuki (2019), related and unrelated words, *SSLA*: https://www.cambridge.org/core/product/F58BA8D70385603B9C42E408BFCB8A10
- Tinkham (1994 dissertation): https://ideals.illinois.edu/items/19069 ; review of the debate in a 2022 paper: https://www.frontiersin.org/articles/10.3389/fpsyg.2022.997951/full
- Kemp and McDonald (2021), *Language Learning*: https://onlinelibrary.wiley.com/doi/10.1111/lang.12449
- Contrasting look-alike words (2022), *Learning and Instruction*: https://www.sciencedirect.com/science/article/pii/S0959475222000032
- Orthographic interference and meaning (2025), *Journal of Memory and Language*: https://www.sciencedirect.com/science/article/abs/pii/S0749596X25001007
- Laufer on synforms: https://cris.haifa.ac.il/en/publications/the-concept-of-synforms-similar-lexical-forms-in-vocabulary-acqui/
- Lyu, Lai, Lin and Gong (2021), typing and handwriting review: https://eld.bl.uk/catalog/100124824557_0x000001
- Lu, Ostrow and Heffernan (2019), "Save Your Strokes", *AERA Open*, doi 10.1177/2332858419890326: https://eric.ed.gov/?id=EJ1238487
- Coss (2025), typed and handwritten tests: https://scholarspace.manoa.hawaii.edu/items/89c70a77-0cc5-44d6-92b5-b3fe0077cef3
- Extensive reading: Nakanishi (2015) https://scholarshare.temple.edu/items/6a42a9ee-8c17-408d-b27f-aaa73550db1c ; Jeon and Day (2016) https://scholarspace.manoa.hawaii.edu/server/api/core/bitstreams/eebea128-afb4-47cd-8a16-453a7eff6ca1/content ; Hamada (2020) https://www.frontiersin.org/articles/10.3389/fpsyg.2020.00617/pdf
- Anki manual on new cards and review load: https://docs.ankiweb.net/faqs/anki-is-not-showing-me-all-my-cards

Attention and coming back
- Duolingo natural experiment (2024), *Journal of Second Language Studies*: https://benjamins.com/catalog/jsls.00021.plo ; Babbel study, Michigan State: https://cal.msu.edu/?p=948
- Kang and others (2009): https://www.cmu.edu/dietrich/sds/docs/loewenstein/WickCandleLearning.pdf ; Gruber, Gelman and Ranganath (2014), *Neuron*, doi 10.1016/j.neuron.2014.08.060
- Cliffhangers (2023): https://www.buffalo.edu/news/releases/2023/06/hahn-cliffhangers.html
- Duolingo Stories on Android (company): https://blog.duolingo.com/duolingo-stories-the-journey-to-android/
- Wilson and others (2019), *Nature Communications*: https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579
- Sailer and Homner (2020), *Educational Psychology Review*: https://eric.ed.gov/?id=EJ1245270
- Hanus and Fox (2015), *Computers & Education*: https://www.sciencedirect.com/science/article/abs/pii/S0360131514002000
- Silverman and Barasch (2023), *Journal of Consumer Research* 49(6): https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions
- Duolingo on streaks (company): https://blog.duolingo.com/how-duolingo-streak-builds-habit ; https://blog.duolingo.com/improving-the-streak
- Yancey and Settles (2020), notifications: https://research.duolingo.com/papers/yancey.kdd20.pdf
- Mogavi and others (2022), gamification misuse: https://arxiv.org/pdf/2203.16175.pdf
- Short video reviews: https://pmc.ncbi.nlm.nih.gov/articles/PMC12589815/ ; https://www.frontiersin.org/articles/10.3389/fpsyt.2024.1361497/full ; https://link.springer.com/article/10.1007/s00787-026-03083-7
- Patall, Cooper and Robinson (2008), *Psychological Bulletin*: https://pubmed.ncbi.nlm.nih.gov/18298272/
- MOOC chapter breaks and dropout: https://dash.harvard.edu/entities/publication/0bedc066-be41-4fe8-8e24-d495730d6f6b

Length and progress
- Nunes and Drèze (2006), *Journal of Consumer Research* 32(4): https://ideas.repec.org/a/oup/jconrs/v32y2006i4p504-512.html
- Bonezzi, Brendl and De Angelis (2011): https://pubmed.ncbi.nlm.nih.gov/21474842/
- Goal pursuit overview (Kivetz and others; Koo and Fishbach), Wikipedia: https://en.wikipedia.org/wiki/Goal_pursuit
