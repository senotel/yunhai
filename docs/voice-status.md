# Voice re-recording: where it stands

Written 23 Dec 2026, 17:30 UTC, by the agent doing the recording. Nothing here was checked by ear; every figure is a measurement.

## What is live (commit 495ff20)

- All 1,596 headwords at normal speed in the new voice (Kokoro-82M v1.1-zh).
- About 2,500 real slow readings (headwords and the first unit 1 lines).
- 3,936 sentences and tiles still in the old voice (Qwen3-TTS), used where a clip existed before and the new one is not recorded yet.
- About 7,000 pack entries with no clip in either voice (new or changed lines); these use the device voice.
- `voice/` is 55 MB in 113 files.

## What is recorded but not yet packed

Update 18:35 UTC: 5,312 masters exist. Every headword in both speeds and all of unit 1 except 27 clips are recorded; about 16,800 clips remain (units 2 to 16). The three workers were stopped once by the session's two-hour limit on background jobs and restarted detached with the command below. If `pgrep -f "voice.py make"` prints nothing, they have stopped again: restart them the same way. The figures in the next list are from 17:30.


- About 2,960 masters exist: every normal headword and about 1,360 of the 1,596 slow headwords.
- Still to record: about 19,200 clips. Order: the rest of the slow headwords, unit 1 in both speeds, then every line of units 2 to 16 at normal speed, then the same lines slowly.
- Speed with three workers: about 45 word clips a minute; sentences take about 0.8 s of processor time per second of speech. The whole course is about 19 hours of speech, so roughly 7 more hours.
- Expected final size at the chosen bitrates: about 255 MB, of which about 140 MB is normal speed.

## Where things are

The masters and the tools' working files exist only in this session's scratch folder. If that folder is cleared, the recording has to be done again.

- Masters (FLAC), notes and encoded clips: `/tmp/claude-0/s/058812868023/scratchpad/clips`
- Python environment with the engine: `/tmp/claude-0/s/058812868023/scratchpad/v2/env`
- Old clips used as fallback: `/tmp/claude-0/s/058812868023/scratchpad/tts/wav`
- Engine file: `clips/kokoro.onnx`; recogniser: `clips/ear/`. On a new machine `make` builds or downloads both (see the top of `tools/voice.py`).

## Commands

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
- Browser checks used so far: `$S/vtest.cjs` (plays texts at both speeds) and `$S/vtime.cjs` (tap-to-sound times at 4 Mbit/s); `$S/rangeserver.py` is a test server that honours byte ranges.

## Decisions already made

- MP3 only, `.mp3` names, 113 files. Words, tiles and normal-speed sentences at 32 kbps, 24 kHz; slow sentences at 24 kbps, 16 kHz, low-pass 7 kHz (`FINE` and `LEAN` in `tools/voice.py`).
- A pack holds normal clips first, then slow ones indexed as `~` + text. `js/audio.js` fetches only the normal part when a pack opens and fetches a slow clip when Slow is tapped.
- A short word gets up to 8 takes (own voice, then the other voice of the same sex, then the other two). A lone syllable the recogniser misses is tested again spliced after "这个词是：".
- A slow word that is still not heard right is left out of the pack; the normal clip then plays at 0.75.

## Unresolved words

Shipped as the best take, not heard right by the recogniser:

- 哦 (heard as 有) at both speeds; it failed seven carrier phrases and both women's voices.
- 因而 (heard as 婴儿) at normal speed; same retries failed.

Slow readings currently left out of the pack (trailing sound heard, or the cut passed through sound): 录, 某, 副, 升, 原, 如同, 富, 引进, 梨. All are voice zm_012.

Not yet tried for these: cutting the word out of a recorded sentence.

Known limit: 系 is listed in the course as both xì and jì, but clips are keyed by characters, so both share one clip, which says jì.

## Not done

- Playing in real Safari, or on the published host. Whether that host honours byte ranges is untested; if it does not, the first Slow tap in a chapter re-reads the whole pack once.
- README still says sentences not yet re-recorded use Qwen3-TTS; remove that sentence when everything is recorded.
