# The dictionary

`js/dictionary.js` looks words up on the device; its API is at the top of the file. `tools/dictionary.py` builds its data, `data/dict/`, from the sources below. Nothing comes from Pleco or any other closed dictionary.

## Sources and licences

| What | Source | Licence |
|---|---|---|
| Words, traditional forms, readings, most meanings | CC-CEDICT, December 2026 release, by its contributors, published by MDBG, based on CEDICT by Paul Andrew Denisowski. Taken from npm `cc-cedict@1.2.1` (the package itself is MIT) | CC BY-SA 4.0 |
| Some further meanings and their example sentences | English Wiktionary, Chinese entries, by its contributors. Taken from the wiktextract dump of 2026-10-20 on Hugging Face (`sudonymously/raw-wiktionary-2026-10-20`). Only editors' own examples are used, never quotations from books | CC BY-SA 4.0 |
| Chinese and English sentence pairs | Tatoeba.org, by its contributors. Taken from Hugging Face `spdenisov/tatoeba` | CC BY 2.0 FR |
| How often a word is used | npm `@langle/zh@2026.1223.0`, `freq.json`, from FrequencyWords by Hermit Dave (CC BY-SA 4.0) and the Leipzig Corpora Collection (CC BY 4.0) | CC BY-SA 4.0 |
| Levels | The official HSK 3.0 list, `content/hsk2026.tsv` | already in the app |
| Course sentences and the course's own meanings | `data/theme*.json`, `data/words.json`, `content/senses.json` | ours |
| Added meanings and sentences for HSK 1 to 4 | `content/dict-senses.json`, `content/dict-own.json` | ours |

Tools used while building: jieba (MIT) and pypinyin (MIT).

Because CC-CEDICT and Wiktionary are share-alike, **`data/dict/` is shared under CC BY-SA 4.0**. That covers the data, not the app's code. The licences ask for a visible credit: show the lines in `credits` (exported by `js/dictionary.js`) on a Sources page. The Tatoeba package has no sentence authors, so the credit names the project and its contributors, not each author.

## What is in it

175,727 entries, 174,344 different words. An entry is one word with one reading. Every word of the HSK list is there at its level; everything else is "Beyond HSK".

A sentence counts for a meaning only if there is a reason to think it uses that meaning: the course marks it, Wiktionary prints it under that meaning, or the English says that meaning and none of the word's others. A meaning without such a sentence stays empty.

| Level | Entries | Meanings | 2 sentences | 1 | 0 | Entries with a sentence for at least one meaning |
|---|---|---|---|---|---|---|
| HSK 1 | 300 | 604 | 91% | 8% | 1% | 100% |
| HSK 2 | 198 | 420 | 84% | 14% | 3% | 100% |
| HSK 3 | 497 | 740 | 88% | 11% | 1% | 99% |
| HSK 4 | 997 | 1,379 | 85% | 14% | 1% | 100% |
| HSK 5 | 1,591 | 3,598 | 47% | 7% | 45% | 99.8% |
| HSK 6 | 1,792 | 3,984 | 20% | 13% | 67% | 64% |
| HSK 7 to 9 | 5,584 | 11,616 | 9% | 10% | 81% | 38% |
| Beyond HSK | 164,768 | 201,341 | 2% | 3% | 96% | not measured |

Surnames, names, variants, old uses and notes are not counted as meanings here.

Left out on purpose: about 11,700 rare single characters that only Wiktionary has, and Wiktionary meanings without a full example sentence. 宊 is the one entry without a meaning.

## Files

| Files in `data/dict/` | What | Raw, and gzipped |
|---|---|---|
| `index.json` | all words, readings and levels: loaded once, before the first search | 2,040 KB, 1,073 KB |
| `g0.json` … `g42.json` | short meanings, 4,096 entries each, commonest first | 10 MB in all, about 101 KB each sent |
| `en/*.json` | English word to entries, by first letters | 5.1 MB in all, about 5 KB each sent |
| `e*.json` | full entries of HSK words, 256 each | 3.2 MB in all, about 32 KB each sent |
| `f*.json` | full entries beyond HSK, 512 each | 10.1 MB in all, about 14 KB each sent |
| `order.json` | pinyin order for `browse` | |

928 files, 30.4 MB together. The first search loads `index.json` and `g0.json`, about 1.2 MB gzipped.

## Build it again

```
python3 tools/dictionary.py fetch DIR       # downloads the sources to DIR (outside the repository)
python3 tools/dictionary.py build DIR       # about two minutes; writes data/dict/ and prints the table above
python3 tools/dictionary.py gaps DIR 5      # meanings of HSK 5 that still need sentences, commonest first
python3 tools/dictionary.py look DIR 打 会   # what the build knows about a word
node --test tests/dictionary.test.js
```

## Add sentences and meanings

`content/dict-own.json`: `"word pinyin": { "meaning": [["Chinese", "English"], …] }`. The pinyin is the entry's, as the app shows it. The meaning is written exactly as the app shows it, or `*2` for the second of the course's own meanings. Our sentences come before all others. If the word ends up cut in the wrong place, put spaces between the words of the Chinese.

`content/dict-senses.json`:
- `senses`: `"word pinyin": ["meaning", "Li #surname", …]`, the meanings to keep after the course's own ones, in order. The course's own always stay and come first. An empty list keeps only those.
- `wrong`: sentences a word must not show, because they use another meaning or read badly.
- `noTatoeba`: meanings for which no Tatoeba sentence is looked for, as the English word misleads.

The build prints every key that matches no entry or meaning.

Rules: the sentence uses exactly that meaning, sounds like something a person would say, has a natural British English translation, and is never a template. If there is no good one, leave it empty.

## What was checked, and what was not

- HSK 1 to 4: Tatoeba and Wiktionary sentences were read one by one and the bad ones listed under `wrong`. The replacements the build then chose were read in three rounds; the few from the last round were not.
- HSK 5 to 9: Tatoeba sentences for single characters were read once. For longer words only a sample of 120 was read, and a few of those were wrong or odd. Wiktionary's were not read.
- Beyond HSK: nothing was read.
- A native speaker has not read the sentences in `content/dict-own.json`.

## Typing mistakes
`js/dict-fix.js` mends what was typed, `data/dict/fix.json` (`tools/dict_fix.py`) holds what it needs: 50,463 English words the dictionary can find with how common each is, and the parts of characters.
A word is chosen by two things together: how likely the slip is (keys side by side, double letters, letters swapped, sounds alike, zh for z, ng for n) and how common the word is.
Measured on 2,000 real English misspellings (codespell's list, used for the test only): the right word is first 90 times in 100, and among the first three 97 times.
Pinyin, on 700 made-up slips (no list of real ones was found): first 77, among three 92. Characters are mended by sound, by shape, by order, and by one too many or too few.
Word frequency: wordfreq by Robyn Speer (CC BY-SA 4.0). Order of work: `dictionary.py`, `dict_fix.py`, `dict_fast.py`.
