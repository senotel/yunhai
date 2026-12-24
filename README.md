# Yunhai 云海

A Mandarin course and flash cards for the 1,600 new words of **HSK 3.0 level 5** (the revised syllabus published in November 2025), for learners who have finished an HSK 4 course.

## What is in it

- **16 sections, 96 units of about 17 words.** Each word is taught exactly once.
- **A unit** is 17 stops on one winding road: 4 lessons, 4 practices, 2 comprehensive practices, a picture practice, 3 Teacher Talks, a dialogue, a story chapter (老茶馆) and speaking with a card review. Finishing it earns a medal. From the third unit on, a side stop takes characters apart.
- **Exercises:** new word pages, translate with word tiles or the keyboard, complete the chat, pick the reply, listen and answer, matching pairs, true or false, typing on a small character keypad, gap-fill, picture sentences, handwriting, speaking. Every answer shows the full sentence with pinyin, a translation and a literal word-by-word view. Mistakes come back at the end.
- **Flash cards** scheduled with FSRS-5: Forgot or Remember, with two sentences and character breakdowns on the back.
- **Word search** by characters, pinyin or English.
- **Display:** pinyin, characters, both, or characters with tone marks; voice speed; text size.
- **Voice:** single words are a real person's recordings; sentences are spoken by four computer voices, at normal speed and again slowly.

## Run it

    npm start        # then open http://localhost:8000
    npm test
    npm run build    # after editing content/, needs: pip install -r tools/requirements.txt

It is a static site with no dependencies at run time. Progress is stored in the browser; Me has a backup.

## Layout

- `content/` source lessons, one JSON file per theme, with sentences split into words
- `content/units/` pictures, Teacher Talks and story chapters for each unit
- `content/photos/` which photograph goes with which sentence, and how it is cropped (`sources.json` has the addresses)
- `content/chats/` conversations, reading notes and listening questions
- `voice/` recorded lines, one file per chapter (normal speed first, then the slow readings); `python3 tools/voice.py` explains how to make them again after changing Chinese text
- `data/`, `art/` compiled output (do not edit)
- `js/`, `css/`, `index.html` the app
- `tools/` build scripts; `python3 tools/build.py --review` lists guessed readings of characters with more than one

The build reads three unpacked packages from the folder in `POMRON_PACKS` (default `packs/`): `hz/` [hanzi-writer-data](https://www.npmjs.com/package/hanzi-writer-data), `ph/` [@phosphor-icons/core](https://www.npmjs.com/package/@phosphor-icons/core) (each as `npm pack` unpacks it, in `package/`), and `mmh/dictionary.txt` from [Make Me a Hanzi](https://github.com/skishore/makemeahanzi). Photographs are downloaded into `shots/` in the same folder the first time.

## Corrections

To correct a line, edit `content/themeN.json` and rebuild.

## Sources

- Level 5 list: `content/hsk2026.tsv`, from [harukicoder/hsk30](https://github.com/harukicoder/hsk30) (MIT), cross-checked against [profesorm/hsk30](https://github.com/profesorm/hsk30) and [Punpuf/hsk-syllabus-vocabulary-parser](https://github.com/Punpuf/hsk-syllabus-vocabulary-parser).
- Cloud dictionary (`data/dict/`): adapted from [CC-CEDICT](https://cc-cedict.org/) and [Wiktionary](https://www.wiktionary.org/), CC BY-SA 4.0 (the adapted data stays under the same licence); example sentences from [Tatoeba](https://tatoeba.org/), CC BY 2.0. Made by `tools/dictionary.py`.
- Tap dictionary and some readings (`content/gloss.json`, `content/readings.json`, `data/dict.json`): adapted from [CC-CEDICT](https://cc-cedict.org/), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Photographs (`art/`): [Pexels](https://www.pexels.com), under the [Pexels licence](https://www.pexels.com/license/), cropped and recompressed. There is no emoji or drawn picture anywhere in the app.
- Stroke data (`data/strokes*.json`): [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) by way of hanzi-writer-data, [Arphic Public License](tools/ARPHICPL.TXT). Drawn with [Hanzi Writer](https://hanziwriter.org), MIT.
- Character parts (in `data/theme*.json`): derived from Make Me a Hanzi's dictionary, LGPL 3 or later.
- Sentence library (`data/lib/`, built by `tools/library.py`): our own sentences and the course's, plus sentences from [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR) and Wiktionary (CC BY-SA), each marked with its source.
- AI server (`server/`): Writing Check and the translator, not open yet. `server/exam.mjs` is the test a model must pass first.
- Voices (`voice/`): about 3,170 single words are recordings by Yue Tan from [Audio-CMN](https://github.com/hugolpz/audio-cmn) (CC BY-SA 4.0, 2015: Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez). We trimmed and levelled them, re-encoded them as MP3, made a copy slowed to 0.85 for Slow, and cut 的, 着 and 得 from her words 有的, 接着 and 觉得. These clips as changed remain under CC BY-SA 4.0: reuse them with the same credit and licence. Sentences are being recorded chapter by chapter in twelve chosen voices (`tools/cast.py`, `tools/voice_cast.py`), eleven of them made with [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS), Apache 2.0: its own speakers, and voices designed from a written description, not copied from any person. The twelfth, and the chapters not recorded yet, are [Kokoro-82M v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh), Apache 2.0. Every clip was checked by speech recognisers ([Paraformer](https://github.com/k2-fsa/sherpa-onnx), SenseVoice).
- Icons: [Phosphor](https://phosphoricons.com), MIT. Typeface: Geist, [OFL](fonts/LICENSE.txt). Logo: the character 云 drawn as a cloud, made for Yunhai (`img/mark.svg`, `img/icon.svg`). Yunhai is by Senotel (`img/senotel.svg`).
