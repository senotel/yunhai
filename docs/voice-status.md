# Voices: where it stands

- **Single words**: about 3,170 are a real person's recordings (Yue Tan, Audio-CMN). The rest are Kokoro.
- **Sentences**: eleven voices, chosen by the owner on 24 December 2026; the flat one (zm_012) was taken out on 27 December and its 757 lines were recorded again. `tools/cast.py` says who speaks what: each person in the course always has the same voice, and other lines are shared out so that no voice dominates.
- **A line never changes.** It is recorded once and played from that file. Slow is the same take, stretched.
- **Every take is listened to by a speech recogniser**; one with a missing, added or wrong syllable is said again, up to four times. No native speaker has checked them by ear yet.
- **HSK 1**: tones and single words are real people (Yue Tan, Chen Wang, Audio-CMN), except 休, which both recognisers misheard in the real recording and d01 now says; sentences are slower and clearer than in HSK 5.
- **HSK 1, 30 December 2026** (measured, not heard by anyone): the second tones (má háo jiáo ní wó xié shí) were 0.3 seconds with a flat start and a late jump. They are now about 0.45 seconds and climb evenly by 7 semitones. The speaker is still Chen Wang, but length and pitch are edited (PSOLA); má, háo and ní start from the same speaker's first tone, because the raw second tones scored worse. Sentences were spoken at 6 to 8 syllables a second; they are now at 4 to 5, said again by the same voice after a slowed reference.
- **Slow copies** in HSK 1 and in HSK 5 Chapters 1 to 6 are now stretched by overlap-add from the normal take. The earlier ones (`rubberband`) lost about a third of their predicted naturalness: use `Lengthen (overlap-add)` in Praat, never `rubberband`. HSK 5 Chapters 7 to 16 still have the old slow copies.
- **HSK 1 stories** (`data/stories.json`): 林月 is d01, 高兴 d03, 林森 d11, the storyteller d10. Each story is one small file, `voice/r1.mp3` to `r8.mp3`; made with `tools/stories.py`.
- **Lines with no clip** use the phone's own voice.
- **Still open**: the sentences are synthetic and the owner wants them more human. A stronger model (VoxCPM2) was tried on 27 December and was not better.

To record more: `tools/voice_cast.py` (its header has the command), then `tools/voice.py pack`. The designed voices' reference clips and the masters are not in the repository; they are kept in the working folder of the session that made them.
