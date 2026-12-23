# pomron

A Mandarin course and flash cards for the 1,600 new words of **HSK 3.0 level 5** (the revised syllabus published in November 2025), for learners who have finished an HSK 4 course.

## What is in it

- **16 themes, 48 units, 192 lessons, 48 pit stops.** Each word is taught exactly once.
- **Lesson:** new words in small groups, each inside a sentence, then listening, meaning and gap-fill; a grammar point; sentence building and word placement; a dialogue with questions. Missed items come back before the lesson ends.
- **Pit stop** after every four lessons: a chapter of a running story (老茶馆), speaking practice, and a review of the older words you are closest to forgetting.
- **Flash cards** scheduled with FSRS-5. Read Chinese first or recall it from English.
- Pinyin is hidden by default. Tap any word for its reading and meaning.

## How it relates to HelloChinese

The course shape (themed units of a few lessons, words kept in their sentence, pit stops with story, speaking and review) follows what is publicly documented about HelloChinese. What happens step by step inside its Upper Intermediate lessons is not documented publicly, so the order of steps and the exercise mix here are this project's own choices. All sentences, dialogues and stories are original; nothing is copied from HelloChinese. This project is not affiliated with it.

## Run it

    npm start        # then open http://localhost:8000
    npm test
    npm run build    # after editing content/, needs: pip install pypinyin

It is a static site with no dependencies at run time. Progress is stored in the browser; Options has a backup.

## Layout

- `content/` source lessons, one JSON file per theme, with sentences split into words
- `data/` compiled output with pinyin and the tap dictionary (do not edit)
- `js/`, `css/`, `index.html` the app
- `tools/` build scripts; `python3 tools/build.py --review` lists guessed readings of characters with more than one

## Accuracy

The lessons were written with AI and checked by script and by sampling, not by a teacher. Report anything that looks off by editing `content/themeN.json` and rebuilding.

## Sources

- Level 5 list: `content/hsk2026.tsv`, from [harukicoder/hsk30](https://github.com/harukicoder/hsk30) (MIT), cross-checked against [profesorm/hsk30](https://github.com/profesorm/hsk30) and [Punpuf/hsk-syllabus-vocabulary-parser](https://github.com/Punpuf/hsk-syllabus-vocabulary-parser).
- Tap dictionary and some readings (`content/gloss.json`, `content/readings.json`, `data/dict.json`): adapted from [CC-CEDICT](https://cc-cedict.org/), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
