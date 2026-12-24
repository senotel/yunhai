# Voices: where it stands

- **Single words**: about 3,170 are a real person's recordings (Yue Tan, Audio-CMN). The rest are Kokoro.
- **Sentences**: twelve voices chosen by the owner on 24 December 2026. `tools/cast.py` says who speaks what: each person in the course always has the same voice, and other lines are shared out so that no voice dominates.
- **A line never changes.** It is recorded once and played from that file. Slow is the same take, stretched.
- **Every take is listened to by a speech recogniser**; one with a missing, added or wrong syllable is said again, up to four times. No native speaker has checked them by ear yet.
- **Recorded in the chosen voices**: see the units listed in the commit messages; the others still play the older Kokoro and Qwen clips, and lines with no clip use the phone's own voice.

To record more: `tools/voice_cast.py` (its header has the command), then `tools/voice.py pack`. The designed voices' reference clips and the masters are not in the repository; they are kept in the working folder of the session that made them.
