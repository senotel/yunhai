# Yunhai sounds: where every recording comes from

All sources are CC0 1.0 (public domain dedication): use, change and ship in an app, no credit required. Credit is given anyway.
Checked on 24 Dec 2026: the VCSL repository's LICENSE file and README; each freesound page's own licence link.

| Used for | Source file | Author | Licence | Link |
|---|---|---|---|---|
| Every zither note (F#4 to B5, mf and f, and the vibrato takes) | VCSL: Chordophones/Zithers/Dan Tranh/Normal/{Fs3,Gs3,B3,Cs4,Ds4,Fs4,Gs4,B4}_{mf,f}_1.wav, Vibrato/{B3,Fs4,B4}_vib_mf_1.wav | Versilian Studios (Versilian Community Sample Library) | CC0 1.0 | https://github.com/sgossner/VCSL |
| The sweep over all strings in "unit" | VCSL: Dan Tranh/Gliss/Gliss_Up_Med_ff_1.wav | Versilian Studios | CC0 1.0 | https://github.com/sgossner/VCSL |
| tap, drop, turn, the knock under match and done | VCSL: Idiophones/Struck Idiophones/Woodblock/wood_click_{pp_rr1,pp_rr2,pp_rr3,mp}.wav, wood_click3_vl1.wav | Versilian Studios | CC0 1.0 | https://github.com/sgossner/VCSL |
| tick; family B taps | VCSL: Claves/Claves{1,2}_Hit_v1_rr1_Mid.wav | Versilian Studios | CC0 1.0 | https://github.com/sgossner/VCSL |
| The bell on ring and perfect | VCSL: Hand Bells, Nepalese/HB_1.wav | Versilian Studios | CC0 1.0 | https://github.com/sgossner/VCSL |
| The shimmer on the stars | VCSL: Finger Cymbals/Fing_Cymb.wav | Versilian Studios | CC0 1.0 | https://github.com/sgossner/VCSL |
| Family B notes | VCSL: Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_{Fs3_k10,Gs3_k11,B3_k12,Cs4_k2,Ds4_k13,Fs4_k14}_vl3_rr2.wav | Versilian Studios | CC0 1.0 | https://github.com/sgossner/VCSL |
| Family C notes | VCSL: Marimba/Marimba_hit_Outrigger_{F3,C4,G4,B4}_med_01.wav | Versilian Studios | CC0 1.0 | https://github.com/sgossner/VCSL |
| The singing bowl in medal, unit, streak | "singing bowl strike sound" (freesound 271370), HQ preview MP3 | inoshirodesign | CC0 1.0 | https://freesound.org/s/271370/ |
| The water drop in reveal | "Single Water Drop" (freesound 174718), HQ preview MP3 | paespedro | CC0 1.0 | https://freesound.org/s/174718/ |
| Family C taps | "Bamboo hit" (freesound 386888), HQ preview MP3 | michorvath | CC0 1.0 | https://freesound.org/s/386888/ |

Downloaded but not used in any shipped sound: freesound 411481, 879800 (bowls: too low for a phone speaker), 166325, 546279 (water), 646893 (bamboo),
847157 (one guzheng note), 396868 (24 minutes of guzheng at 50 kbit/s: too low in quality); VCSL gong, slit drum, glockenspiel, vibraphone, hand chimes, wine glasses, mark tree, ocean drum, Tanzania kalimba.

Freesound files are the site's own "HQ preview" MP3s (about 128 kbit/s), which need no account; the original WAV uploads need one. If someone with an account
fetches the three originals, put them in src/fs under the same names and rebuild.

What was done to them: cut, tuned by a few cents to equal temperament (the dan tranh and kalimba by up to 33 cents; marimba bars moved 1 to 4 semitones;
bowl up 0.95 semitone so its partials are F#5 and B6; bell up 0.17), high-passed (120 to 2500 Hz depending on the sound), tails shortened with an
exponential fade, layered, levelled. No synthesis, no reverb, no compressor.

Folders here: src/ the downloads as they came; masters/ 24-bit WAV of every finished sound and masters/yunhai.wav (the whole file the app uses);
mp3/ the encoded files and mp3/yunhai.json (where each sound starts); report.json every measurement; tools/au.py, tools/build.py (python3 -I tools/build.py
rebuilds everything in 20 s), tools/page.py (the listening page), tools/t_engine.cjs and tools/t_page.cjs (browser tests).
