# pomron

A Mandarin course and flash cards for the 1,600 new words of **HSK 3.0 level 5** (the revised syllabus published in November 2025), for learners who have finished an HSK 4 course.

## What is in it

- **16 sections, 96 units of about 17 words, 96 pit stops.** Each word is taught exactly once.
- **A unit**, in order: 2 lessons, 2 practices, a picture practice, 2 lessons, 2 practices, a picture practice, 2 unit reviews, 3 Teacher Talks, a dialogue. Finishing it earns a medal; practices can be replayed for gold in pinyin only.
- **A pit stop:** a chapter of one running story (老茶馆), speaking, and a flash card review.
- **Learn characters:** from the third unit on, a side branch that takes characters apart into a meaning part and a sound part.
- **Exercises:** word cards, meaning, listening, gap-fill, pairs, sentence building with less help each time, word placement, dictation with tiles, sentences for funny pictures, stroke-by-stroke handwriting, speaking with per-character feedback. A tip button opens the word and its grammar. Missed items come back before the lesson ends.
- **Flash cards** scheduled with FSRS-5. Read Chinese first or recall it from English.
- Pinyin sits above the characters; 拼 at the top of any lesson hides it.

## How it relates to HelloChinese

The course follows the shape of HelloChinese's Main Course 2.0, its course for the new HSK standard, as described in its App Store release notes and by learners. The exact order of steps inside an Upper Intermediate lesson is not public, so that part is this project's own reading. All sentences, dialogues, stories and scenes are original; nothing is copied from HelloChinese, and this project is not affiliated with it.

## Run it

    npm start        # then open http://localhost:8000
    npm test
    npm run build    # after editing content/, needs: pip install -r tools/requirements.txt

It is a static site with no dependencies at run time. Progress is stored in the browser; Options has a backup.

## Layout

- `content/` source lessons, one JSON file per theme, with sentences split into words
- `content/units/` pictures, Teacher Talks and story chapters for each unit
- `data/`, `art/` compiled output (do not edit)
- `js/`, `css/`, `index.html` the app
- `tools/` build scripts; `python3 tools/build.py --review` lists guessed readings of characters with more than one

The build reads four unpacked packages from the folder in `POMRON_PACKS` (default `packs/`): `emo/` [@lobehub/fluent-emoji-3d](https://www.npmjs.com/package/@lobehub/fluent-emoji-3d), `hz/` [hanzi-writer-data](https://www.npmjs.com/package/hanzi-writer-data), `ph/` [@phosphor-icons/core](https://www.npmjs.com/package/@phosphor-icons/core) (each as `npm pack` unpacks it, in `package/`), and `mmh/dictionary.txt` from [Make Me a Hanzi](https://github.com/skishore/makemeahanzi).

## Accuracy

The lessons were written with AI and checked by script and by sampling, not by a teacher. Report anything that looks off by editing `content/themeN.json` and rebuilding.

## Sources

- Level 5 list: `content/hsk2026.tsv`, from [harukicoder/hsk30](https://github.com/harukicoder/hsk30) (MIT), cross-checked against [profesorm/hsk30](https://github.com/profesorm/hsk30) and [Punpuf/hsk-syllabus-vocabulary-parser](https://github.com/Punpuf/hsk-syllabus-vocabulary-parser).
- Tap dictionary and some readings (`content/gloss.json`, `content/readings.json`, `data/dict.json`): adapted from [CC-CEDICT](https://cc-cedict.org/), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Pictures (`art/`): Microsoft [Fluent Emoji](https://github.com/microsoft/fluentui-emoji), MIT, recompressed.
- Stroke data (`data/strokes*.json`): [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) by way of hanzi-writer-data, [Arphic Public License](tools/ARPHICPL.TXT). Drawn with [Hanzi Writer](https://hanziwriter.org), MIT.
- Character parts (in `data/theme*.json`): derived from Make Me a Hanzi's dictionary, LGPL 3 or later.
- Icons: [Phosphor](https://phosphoricons.com), MIT. Typeface: Geist, [OFL](fonts/LICENSE.txt). Mark: Senotel.
