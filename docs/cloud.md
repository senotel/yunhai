# Cloud: what it is built from

Cloud is the tab with the Cloud Translator, the Dictionary, the Explorer and the Sentence Analyzer.

## Files

| Part | Code | Data |
|---|---|---|
| Hub and translator | `js/cloud.js`, `js/cloud-model.js`, `js/cloud-ui.js`, `js/cloud-store.js` | `data/cloud-examples.json` (from `content/cloud-translator.json`) |
| Dictionary | `js/cloud-dict.js` on `js/dictionary.js`; `js/cloud-dictfb.js` stands in if that fails | `data/dict/*`, `data/cloud-lex.txt` |
| Sentence Analyzer | `js/cloud-analyze.js` (engine), `js/cloud-analyzer.js` (page) | `data/cloud-lex.txt` |
| Explorer | `js/cloud-explore.js` (engine), `js/cloud-explorer.js` (page) | `data/cloud-explorer.json` (from `content/cloud-explorer.json`), `data/cloud-rel.json` |

Styles are in `css/cloud.css`. Tests: `node --test tests/cloud.test.js`. What the learner saves is kept under the one key `pomron.cloud`.

## Building the data

`python3 tools/cloud.py text` rebuilds the translator examples and the Explorer comparisons from `content/` (a second or two).
`python3 tools/cloud.py lex DIR` also rebuilds the word list and the synonym data; `DIR` holds `cedict_ts.u8` and `zh.min.jsonl`
(the Wiktionary extract DICT makes). It never touches the course build.

## The translator's seam

`translate({ text, mode, from, to })` in `js/cloud-model.js` is the only door. Set `config.endpoint` to a URL and every request
that is not one of the worked examples is POSTed there as `{ text, mode, from, to }`; the answer is `{ t: [words], p: [pinyin], note }`.
With no endpoint, free text gets the line "Free translation opens soon" and the list of ready examples. Nothing is invented.

## Sources and licences

| What | Source | Licence |
|---|---|---|
| Word list, levels, parts of speech | HSK syllabus list in `content/hsk2026.tsv` | as recorded for that file by the course |
| Meanings and pinyin beyond the course, traditional forms | CC-CEDICT, by its contributors, published by MDBG | CC BY-SA 4.0 |
| Synonyms and antonyms (`data/cloud-rel.json`) | English Wiktionary, through the kaikki.org extract | CC BY-SA 4.0 |
| How common a word is (used only to split sentences) | the frequency list shipped with jieba | MIT |
| Translator examples, grammar patterns, Explorer comparisons | written for Yunhai | ours |

`data/cloud-lex.txt` and `data/cloud-rel.json` are adapted from CC BY-SA material and are shared under CC BY-SA 4.0.
The app names these sources at the foot of the Dictionary and of each Explorer page.

## How the borrowed synonyms are kept honest

Wiktionary lists dialect words beside standard ones, and some look like Mandarin words with another meaning. A synonym pair is
kept only when both words are in the HSK list, their parts of speech can agree, and our own first meanings of the two share a word.
An antonym pair is kept only when each word's page names the other. Pairs read and found wrong go in `DENY` in `tools/cloud.py`.
This favours fewer pairs over doubtful ones; a sample of the result was read, not all of it.

## The analyzer's rule

A pattern is reported only when its words are present in the right order. Where the words do not decide, nothing is said.
Every pattern has a sentence in the tests that must show it, and there are sentences that must not.

## Pronunciation

`#cloud.pronunciation` and `#cloud.pronunciation.<text>`: `js/cloud-sound.js` (engine) and `js/cloud-pron.js` (page).
Syllables and spoken tones come from the speaking engine's own `js/speech-text.js`, so the page and the listener agree.
The notes on how to make each sound, and the reasons given for tone changes, are written for Yunhai.
Recording uses `listen()` from `js/speech.js` with `how: 'own'` when the listening model is on the device and `how: 'record'`
otherwise. The browser's recogniser, which sends sound away, is never used here. The learner's tone line is drawn from the
recording with `pitch()` from `js/speech-dsp.js`; it is cut by syllable only when the recording falls into as many voiced
stretches as there are syllables, and shown whole otherwise.
