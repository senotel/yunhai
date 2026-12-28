# Voices: where it stands

- **Single words**: about 3,170 are a real person's recordings (Yue Tan, Audio-CMN). The rest are Kokoro.
- **Sentences**: eleven voices, chosen by the owner on 24 December 2026; the flat one (zm_012) was taken out on 27 December and its 757 lines were recorded again. `tools/cast.py` says who speaks what: each person in the course always has the same voice, and other lines are shared out so that no voice dominates.
- **A line never changes.** It is recorded once and played from that file. Slow is the same take, stretched.
- **Every take is listened to by a speech recogniser**; one with a missing, added or wrong syllable is said again, up to four times. No native speaker has checked them by ear yet.
- **HSK 1, Chapter 1**: tones and single words are real people (Yue Tan, Chen Wang, Audio-CMN); sentences are slower and clearer than in HSK 5.
- **HSK 1 stories** (`data/stories.json`): 林月 is d01, 高兴 d03, 林森 d11, the storyteller d10. Each story is one small file, `voice/r1.mp3` to `r8.mp3`; made with `tools/stories.py`.
- **Lines with no clip** use the phone's own voice.
- **Still open**: the sentences are synthetic and the owner wants them more human. A stronger model (VoxCPM2) was tried on 27 December and was not better.

To record more: `tools/voice_cast.py` (its header has the command), then `tools/voice.py pack`. The designed voices' reference clips and the masters are not in the repository; they are kept in the working folder of the session that made them.
