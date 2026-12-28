# Voices: where it stands

Written 24 Dec 2026 by the agent doing the recording. Nothing here was checked by ear; every figure is a measurement. The research behind the choices is in `docs/voice-research.md`.

## What is in `voice/` now

- 14,612 clips in 113 files, 84 MB.
- **3,166 words and tiles are a real person's recordings** (Yue Tan, Audio-CMN, CC BY-SA 4.0). 1,244 headwords among them also have a copy slowed to 0.85 for the Slow button. A row in `data/voiceN.json` with a third element `1` is one of hers.
- Every other headword, and every line, tile and photo caption that chapters 1 to 7 (t1u1 to t2u1) speak, is Kokoro-82M v1.1-zh at both speeds.
- 1,352 older sentences and tiles are still Qwen3-TTS clips from the first recording.
- About 6,670 lines of units 2 to 16 have no clip; the phone's own voice reads them. They wait for the owner's choice of voices (see The audition).

## The human words

`python3 tools/voice.py human SRC CLIPS` reads a checkout of github.com/hugolpz/audio-cmn (`96k/hsk/cmn-词.mp3` and `64k/syllabs/`) and writes `h_<name>.flac` masters and `human.jsonl`, one decision per word. `again` as a last argument decides every word afresh. `slower CLIPS` makes the slowed copies. `pack` puts her clip before any computer clip for the same text.

Each clip is checked like this, and left out if it fails:

- Signal: clipping, noise against speech (25 dB at least; the median is 40). A 90 Hz high-pass removes room rumble; her voice does not go below 170 Hz.
- Trim: silence is cut at a level that follows the file's own room noise, and a breath or click that stands apart from the word is dropped, but only if the recogniser still hears the same word.
- Word: two recognisers (Paraformer, SenseVoice); one of them must hear the word.
- Tone, single characters only: pitch contour classified 1 to 4 or neutral. A character read in a tone that belongs to another reading of it is left out unless that is the reading the course uses most.
- Particles: she read 了 as liǎo, 地 as dì, 得 as děi and 着 with a full tone. 的, 着 and 得 are cut from the end of her words 别的 or 有的, 接着 and 觉得 (the cut is made at an energy dip and checked in the carrier 这个词是). 了 has no dip to cut at and keeps the computer clip. 吗 呢 吧 啊 are hers as recorded: short, level, mid.
- Slow copy: ffmpeg `atempo=0.85` (overlap-add). On 40 words the predicted quality (UTMOS) did not change and harmonics-to-noise rose 2 dB; a phase-vocoder stretch lost 1.1 points, which is the "tape" sound. A copy is kept only if the recogniser hears the same word.

Left out, and so still computer clips: 1,545 words she never recorded; 53 not heard right (among them 们, 坐, 外, 早, 定, 生日, 能力, 任何, 程度); 了; and 倒, 假, 划, 处, 待, 炸, 调, 转, 系, 还, 长, which she read in a reading the course uses less.

Limits: tone inside words of two or more syllables was not measured, only heard by recognisers. Clips are keyed by characters, so a tile of 得 says de where the sentence means děi, 了 says le where it means liǎo, and 系 says one reading for both.

Credit (required by the licence, and share-alike applies to her clips as we changed them): Audio-CMN (CC BY-SA 4.0, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez, https://github.com/hugolpz/audio-cmn.

## Packing rules

- MP3 only, `.mp3` names, 113 files. Words, tiles and normal-speed sentences at 32 kbps, 24 kHz; slow sentences at 24 kbps, 16 kHz, low-pass 7 kHz (`FINE` and `LEAN` in `tools/voice.py`).
- A pack holds normal clips first, then slow ones indexed as `~` + text. `js/audio.js` fetches only the normal part when a pack opens and fetches a slow clip when Slow is tapped. Slow on a person's word without a slowed copy replays it unchanged; a computer clip without a slow one plays at 0.75.
- **`pack` never drops a live clip.** It reads the published course from the last commit and keeps every clip that either it or the shared data speaks. Publish `voice/*.mp3` and the 17 index files together.
- `lines()` in `tools/voice.py` decides what is spoken: headwords, first and second sentences, unit lines, chat lines and the tiles of wrong replies, role-play choices, the Characters stop, photo captions. A text that is not there gets no clip.
- `$S/sh/cover.py <folder>` (main's) lists every spoken text without a clip.

## Where things are

Masters and working files exist only in this session's scratch folder, `S = /tmp/claude-0/s/058812868023/scratchpad`. If it is cleared, the recording has to be done again (the human words take 40 minutes; the Kokoro clips several hours).

- Masters (FLAC), notes, `human.jsonl`: `S/clips`. Old Qwen clips used as fallback: `S/tts/wav`.
- Audio-CMN checkout: `S/hum/a`. Record only what chosen chapters lack: `S/hum/only3.py CLIPS K N pack,pack` (worker K of N).
- Python with Kokoro, the recognisers and pitch tools: `S/v2/env`. With Qwen3-TTS: `S/tts/env`.
- Audition: scripts and raw takes in `S/au`, page in `/home/user/pomron-audition`.
- Hugging Face files must be fetched with `curl -L` on `/resolve/main/` links; the Python client hangs here.

## Commands (Kokoro recording)

```
S=/tmp/claude-0/s/058812868023/scratchpad

# restart the recorder: three workers, one core each; each restarts itself until it prints ALL DONE
for k in 0 1 2; do (setsid nohup $S/run.sh $k 3 > /dev/null 2>&1 &); done
# the same thing by hand, one worker:
cd /home/user/pomron/tools && nice -n 10 $S/v2/env/bin/python -u voice.py make $S/clips 0/3

# how much is left, by unit (0 = headwords)
python3 $S/left.py $S/clips 16

# what the recogniser did not hear right, and pitch outliers among short words
cd /home/user/pomron/tools && $S/v2/env/bin/python voice.py check $S/clips

# pack into voice/ and data/voice*.json (old clips as fallback for sentences and tiles), then test
cd /home/user/pomron/tools && python3 voice.py pack $S/clips $S/tts/wav
cd /home/user/pomron && npm test
```

- `make` is safe to stop and restart: it skips clips that exist and reads `data/` again each round, so changed lines are picked up.
- `pack` only rewrites files whose bytes change. The first full pack encodes every clip and takes several minutes; later ones are quick.

## Kokoro: what is wrong with it

- Its output has 9 dB less energy between 2 and 8 kHz than her recordings (median -21 against -12 dB relative to the band below 1 kHz). The FLAC masters show the same, so it is the model, not MP3 or our levelling.
- Single syllables: wrong or flat tones on short words; this is what the owner heard on 是 and 的.
- Slow male clips: a recogniser often writes an extra syllable at an edge (呢, 耶, 嗯).
- Not heard right even after every retry: 哦 (heard as 有), 因而 (heard as 婴儿).

## Not done

- Nothing was heard by ear.
- Real Safari and iOS were not tried.
- The backlog of units 2 to 16 waits for the owner's choice on the audition page.
- Refused hosts that would help: `upload.wikimedia.org` (Lingua Libre word recordings by other speakers for the 1,545 missing words; the Commons API also answered 429 after 1,000 titles, so the number it would cover is unknown), `www.openslr.org` (AISHELL-3, human sentences for comparison), `downloads.tatoeba.org` (the list of sentences that have human audio).
