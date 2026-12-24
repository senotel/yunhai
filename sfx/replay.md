# sfx/replay.mp3: the score of the Yunhai Replay film

Original music, written for the film and made by code. It was built and checked by measurement
and by spectrogram, then heard and approved before release.

## What is in it
- Every note is synthesised (numpy): a plucked string (a sum of decaying partials with a soft pick noise and a small
  pitch bend, the colour of a zither without quoting any tune), bells (five inharmonic partials), a warm pad (three
  detuned voices), a low drum (a falling sine), noise rushes, and a hall made from shaped noise. No recorded room.
- One recorded sound: `confirmation_001` from Kenney "Interface Sounds" (CC0 1.0), the app's own right-answer sound,
  played once, quietly and far off in the hall, at 3 s of the last scene. The close also plays its four notes
  (G4 D5 G5 D6) on the plucked string.
- Nothing else: no samples, no loops, no paid service, no melody taken from an existing piece.

## Shape
120 beats a minute, every scene a whole number of beats. E minor pentatonic under the clouds, G major pentatonic above.
title 7 s, words 7, stream 6, best 6, avg 5, skills 6, hard 6, level 7, kept 5, streak 6, end 8 (69 s).
The file holds one section per scene (scene length plus a 2.5 s tail that rings over the next scene), three 8 s beds
that loop exactly (night drone, day pad, air), a rush for skipped scenes, and a short mark used to line up decoders.
The second before `level` is air only; the break lands 0.5 s into `level`.

## Measured (the film as Chromium renders it through js/replay-score.js)
- Whole film: -16.0 LUFS integrated, loudness range 11 LU, true peak -1.7 dBTP.
- Film without stream, skills, hard, level: -17.0 LUFS, true peak -2.4 dBTP.
- Air before the break is 35 dB under the break.
- 76 % of the energy is above 200 Hz; a phone-speaker model (450 Hz to 9.5 kHz) keeps all but 3.4 dB.
- No join, loop point, or cut by a tap ahead or back is sharper than the plucked notes themselves.
- 1,209,731 bytes, 80 kbit/s joint stereo MP3, 121 s.

## Rebuild
The build scripts are not in the repository (score.py, master.py, pack.py, au.py). Ask for them before editing the music.
