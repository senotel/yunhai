# Sound: how to reward through sound alone, and the set built on it

24 December 2026. Written by the sound agent for round 3. The owner's words: the current effects "sound ai"; "extensive research on how to
reward people through sound alone and keep people hooked with just sound".

> **Status, later on 24 December 2026.** The owner listened to the set described in sections 3 to 6 (zither, kalimba, marimba) and rejected
> all of it. The research in section 2 stands; the set does not. Round 2 offers five ready-made interface sound sets to choose from by ear
> (SND01, SND02, SND03, Kenney Interface Sounds, UI SFX "soft"). Sections 3 to 6 are kept only as a record of what was tried.

Honest limits first. Nobody on the team can hear. Everything below about level, tuning, timing, clicks and masking was measured; whether
the set is *pleasant* is for the owner's ears, on the listening page. Sources marked (opened) were read or confirmed by search in this
session; the rest are cited from the literature as known and were not re-opened, so check them before quoting them anywhere public.

## 1. Why the old sounds read as "AI"

The old chime (js/audio.js) is a sine oscillator with a linear attack and an exponential fade. Measured against the new set:

| | old `yes` | new `right` |
|---|---|---|
| partials within 30 dB of the strongest | 2 (one per note: pure tones) | 13 |
| attack | 12 ms linear ramp, no noise | a real pluck: a few ms of string and nail noise, then pitch |
| decay | one exponential for everything | each partial dies at its own rate (high ones first) |
| takes | identical every time | 3 recorded takes, never the same twice running |
| `no` on a phone speaker | loses 7.6 dB (330 and 262 Hz are below what the speaker plays) | loses 2 dB |

That is the whole "cheap" impression in numbers. Listeners identify what an object is made of mostly from how its partials decay, not from
its pitch (Klatzky, Pai and Krotkov 2000; Giordano and McAdams 2006; Gaver 1993 on "everyday listening"): wood damps fast, metal rings,
a string has a noisy onset and harmonics that fade top-down. A sine has no onset noise, no partials and one decay, so the ear files it as
"no object at all": an electronic beep. Recordings also never repeat exactly; a sample-identical sound heard 200 times in a session is
noticed as a machine (game audio calls it the "machine-gun effect"; the standard cure is a few alternating takes, "round robin").

## 2. What the research says, and what we did with it

**Reward is prediction, and the cue becomes the reward.** Dopamine neurons fire to rewards that are better than expected and, once a cue
reliably predicts the reward, to the cue itself (Schultz, Dayan and Montague 1997). In music, dopamine is released both in anticipation
of a peak and at the peak (Salimpoor et al. 2011). So a sound "rewards" when (a) it reliably means "you got it" and (b) it resolves a
small expectation. *Used:* the right-answer sound is always the same two-note rising figure (reliable cue); the ring sound is seven
strings climbing while the ring sweeps and the top note landing as it closes (anticipation, then the peak, in under a second).

**Earcons: a small family, told apart by rhythm and timbre, not pitch alone.** Blattner, Sumikawa and Greenberg (1989) defined earcons;
Brewster, Wright and Edwards's guidelines (1993/1995, opened: dcs.gla.ac.uk/~stephen/earcon_guidelines.shtml) say: use real
instrument timbres, make members differ in rhythm and number of notes, don't rely on absolute pitch, keep them short. Google's guidance
adds that every earcon costs learning, so keep to a few that are easy to tell apart (opened). *Used:* one family, one key; events differ
by note count and contour (1 note = pair matched, 2 up = right, 2 down damped = wrong, 4 up = finished, 5 up + bell = perfect, bowl
first = medal or streak), never by pitch alone.

**Consonance and the pentatonic scale.** Roughness comes from partials that fall within a critical band of each other (Plomp and Levelt
1965); harmonic, consonant intervals are preferred across most listeners (McDermott, Lehr and Oxenham 2010; Bowling and Purves 2015).
A major pentatonic scale has no semitones and no tritone, so any two of its notes, even overlapping by accident (a tap over a tail, two
answers quickly), stay consonant. It is also the scale of the guzheng family, so the app sounds like where the language comes from
without quoting any tune. *Used:* everything is in B major pentatonic (B C# D# F# G#), tuned to within 3 cents.

**Rising means yes, falling means no.** Rising pitch reads as increase, success, a question answered; falling as closing or less
(Ohala's "frequency code" 1984; the pitch-height mapping in Eitan and Granot 2006; the same convention in every game and in Duolingo).
*Used:* right = F#4 up to B4 (a fourth, "so-do"); wrong = G#4 down to F#4.

**A ladder for a run of right answers.** Rising a step for each success in a row is one of the oldest tricks in games (combo pitch
ladders in match-three and platform games) because each step is a slightly better-than-last outcome: a small positive prediction
error each time, and a reason not to break the run. *Used:* five steps (F#4-B4, G#4-C#5, B4-D#5, C#5-F#5, D#5-G#5 with a B5 on top),
then it stays at the top; a wrong answer starts it again without comment. Matched pairs walk up the same scale as the board clears.

**Wrong must inform, not punish.** Negative feedback that feels like a threat pulls attention to the self and away from the task and
lowers performance (Kluger and DeNisi 1996); language anxiety is a known cause of dropping out. A buzzer is a punishment. *Used:* the
wrong sound is quieter than the right one (3 dB), lower, damped like a string stopped with the hand, low-passed at 2.4 kHz, consonant
(a whole tone, no dissonance), half a second. The double buzz of the phone carries the "no" so the sound does not have to.

**Loudness, and fatigue over hundreds of repeats.** The ear is most sensitive at 2 to 5 kHz (ISO 226), which is where harshness and
fatigue live; responses to any repeated stimulus fade (habituation, Rankin et al. 2009), faster for weak, frequent ones. Material
Design's sound guidance (opened: m2.material.io/design/sound) ranks sounds by how often they occur: the more frequent, the shorter and
quieter. *Used:* three levels. Touches 20 dB under the voice and under 125 ms; answers 6 to 11 dB under and about half a second of
audible tail; the big moments 2.5 to 9 dB under. Nothing is louder than speech. Rare sounds are allowed to be long (unit: 3.2 s).

**Variation against recognisability.** Vary what the ear treats as "the same object struck again" (take, strength, a few percent of
speed on unpitched sounds) and never the identity (interval, rhythm, instrument). *Used:* 3 takes of tap and of right, 2 of wrong, drop
and the top step; taps also vary 3% in speed and 1.5 dB; tuned sounds are never detuned.

**Sound and touch together.** A click felt and heard at once is judged as one stronger, more "physical" event; touch feedback on phones
improves accuracy and speed (Hoggan, Brewster and Johnston 2008). Android's haptics guidance (opened:
developer.android.com/develop/ui/views/haptics/haptics-principles) says: short clear pulses, in time with the sound, and little of it,
or hands go numb. `navigator.vibrate` works on Android Chrome, not on iPhone. *Used:* 6 to 10 ms single pulses for match, right and
finished; a double pulse for wrong; the ring's pulse is delayed 780 ms to land with its top note; taps have none.

**Never mask speech.** In a language app the voice is the lesson. Speech intelligibility is carried by roughly 200 Hz to 4 kHz, with
most weight at 1 to 4 kHz (the Speech Intelligibility Index, ANSI S3.5). WCAG 1.4.7 asks for background sound at least 20 dB under
speech; Mayer's coherence principle found that added sounds and music reduce learning when they compete with narration (Moreno and
Mayer 2000). Musical instruments cannot avoid that band (and a phone speaker plays little below 400 Hz), so separation has to be in
time and level. *Used:* touches are 20 dB under speech and may overlap it; everything else steps back a further 14 dB within about
30 ms whenever a voice plays (17 to 25 dB under) and returns over a third of a second; tiles that speak their word make no other sound.

**Silence is part of the set.** Apple's sound-design session (WWDC 2017, session 803, "Designing Sound", confirmed by search) and
Google's "Designing Sound and Silence" both say: ask of every sound whether it is needed; silence is the negative space. *Silent on
purpose:* pressing Check (the answer's sound follows within a frame, two sounds would smear), page and tab changes (navigation is
not an achievement; sound there turns into noise within a day), scrolling, sheets, typing, and any tile that speaks.

**How others build their sets** (what could be established; none of these companies publishes a full specification):
- *Apple*: sounds derived from real materials (glass, wood, metal), always paired with a haptic and an animation designed together,
  system-wide restraint (WWDC 2017 session 803; Human Interface Guidelines, "Playing audio" and "Playing haptics").
- *Duolingo*: a rising, bright correct chime; a soft descending tone for wrong; a short fanfare at lesson end; the same chime is reused
  in notifications, so the cue itself calls people back. Their design lead's line in Apple's "Behind the Design" (opened): "we're not an
  education company. We're a fun and motivation company." Third-party descriptions only; Duolingo has not published its sound design.
- *the reference app*: nothing published. From use: a small set (right, wrong, finish), voice always in front.
- *Headspace*: a dedicated audio team (Scott Sorenson, interviewed by Native Instruments, found by search); soft attacks, long tails, few
  sounds, a lot of silence. The lesson for us is the streak sound: calm, not triumphant.
- *Games*: several takes per frequent sound chosen at random without immediate repeats; a pitch ladder for combos; the biggest sound
  saved for the rarest event; everything in one key so that overlaps are musical.

**Coming back.** What brings people back is a cue that has been paired many times with a good moment (the Duolingo chime in
notifications). Ours is the two rising plucked notes. The honest boundary: slot machines use celebratory sound on losses to make
players overestimate how much they win (Dixon et al. 2014, University of Waterloo, opened); pairing those outcomes with a negative sound
corrects it. We do not celebrate what was not achieved: `perfect` plays only with no mistakes, `medal` only for a medal, and a wrong
answer always sounds like one.

**Accessibility.** Sound is never the only signal (WCAG 1.3.3, 1.4.1): every event also has its visible state and words. The Sound
effects switch turns all of it off (WCAG 1.4.2 is about sounds over 3 s; ours are shorter, but the switch is there anyway). No sudden
loud sounds (hyperacusis, autism, hearing aids): the loudest peak is -5 dBFS and no sound is louder than the voice. Vibration follows
its own setting (`opt.haptic`).

## 3. The set

Character: 云海, a sea of clouds. A plucked zither heard close and dry, a wood block, a small singing bowl, one hand bell, one drop of
water. Warm, short, no reverb (a phone speaker and a room add their own).

The zither is a **đàn tranh**, the Vietnamese 16-string zither, a close relative of the guzheng (same family, same movable bridges,
same pentatonic tuning; this one happens to be tuned B C# D# F# G#). It is used because it is the best recording that could be had
honestly: a CC0 multi-sample, lossless, several strengths per string. The only CC0 guzheng recordings reachable without an account
were one note and a 50 kbit/s MP3. If a real guzheng or guqin multi-sample with a clear licence turns up, the build takes it with no
other change.

| Event | Call | What it is | Length | Under the voice |
|---|---|---|---|---|
| Tap, pick up a tile, a key | `tap` | wood block, very soft; 3 takes | 0.09 s | 20 dB |
| Tile put down or sent back | `drop` | the same block a fifth lower, darker; 2 takes | 0.12 s | 20 dB |
| Check pressed | none | silence: the answer's sound follows at once | | |
| Right | `right` | F#4 then B4, plucked; 3 takes | 0.8 s (0.4 audible) | 7 dB |
| Right in a row | `right` again | climbs: G#4-C#5, B4-D#5, C#5-F#5, D#5-G#5+B5, stays there; wrong resets | 0.8 s | 6 to 7 dB |
| Wrong | `wrong` | G#4 then F#4, damped and dark; 2 takes | 0.5 s | 10 dB |
| Pair matched | `match` | one string with a wood knock; each pair a note higher (B4 C#5 D#5 F#5 G#5) | 0.6 s | 11 dB |
| All matched | `allmatched` | a run up the five strings to B5 | 1.0 s | 6 dB |
| New word shown | `reveal` | a drop of water and one soft B5 | 0.4 s | 15 dB |
| Star | `star`, step 1 to 3 | D#5, F#5, B5, each with a touch of finger cymbal | 0.6 s | 9 dB |
| Ring filling and closing | `ring` | seven strings climbing (fast, then slowing, like the ring), B5 + B4 + hand bell at 780 ms as it closes | 1.7 s | 5 dB |
| Stop finished | `done` | G#4 B4 D#5 F#5, ending on the fifth: open, "more to come" | 1.3 s | 4.5 dB |
| Perfect stop | `perfect` | the same, on up to B5 (home), chord under it, hand bell | 1.5 s | 3.5 dB |
| Chapter medal | `medal` | singing bowl, then a rolled chord B4 D#5 F#5 B5 and two notes after | 2.3 s | 3 dB |
| Unit finished | `unit` | the instrument's own sweep over all strings, chord, bowl, three notes up | 3.2 s | 2.5 dB |
| Streak day | `streak` | the bowl and two slow notes, F#5 then B5: calm | 1.9 s | 5 dB |
| Role-play turn | `turn` | two knocks on wood, the second a little higher | 0.26 s | 12 dB |
| Timer, last seconds | `tick` | one soft clave | 0.07 s | 20 dB |
| Page or tab change, sheets, scroll, typing, tiles that speak | none | silence | | |

Two alternatives exist for the five everyday sounds (tap, right, wrong, match, finished), same notes, different instrument:
**B** kalimba and claves, **C** marimba and bamboo. The owner chooses on the listening page; the choice is five letters in `PICK` at
the top of js/sfx.js.

## 4. Measurements

Method: every sound was run through a phone-speaker model (fourth-order high-pass at 450 Hz, roll-off above 9.5 kHz, a 3 dB bump at
3 kHz) and compared with eight real voice clips from the app (median loudness -18.0 LUFS over the loudest 400 ms; peaks -5 to -9 dBFS).
Loudness is K-weighted (the BS.1770 curve), the loudest 400 ms, or the loudest 100 ms less 4 dB for clicks.

| Class | Sounds | Under the voice | In the speech band (200 Hz to 4 kHz), under the voice | Change on the phone model | First / last sample | Largest jump between samples |
|---|---|---|---|---|---|---|
| touch | 6 | 20 dB | 20 to 21 dB | +0.1 to +0.9 dB | silent / under -98 dB | -28 dB |
| soft (reveal, turn) | 2 | 12 to 15 dB | 13 to 15 dB | -1.5 to +0.9 dB | silent / under -90 dB | -21 dB |
| answer | 15 | 6 to 11 dB | 7 to 12 dB | -2.0 to +0.6 dB | silent / under -88 dB | -17 dB |
| reward | 10 | 2.5 to 9 dB | 4 to 11 dB | -0.4 to +1.2 dB | silent / under -82 dB | -15 dB |

- No clicks: every sound starts from silence with a 0.3 ms fade and ends under -82 dB after a 25 ms fade; no DC.
- Nothing depends on bass: the worst loss on the phone model is 2 dB (the old `no` lost 7.6 dB).
- While a voice plays, answers and rewards drop a further 14 dB (17 to 25 dB under it); touches stay at 20 dB under.
- Tuning: every zither, kalimba and marimba note within 3 cents after correction; bowl partials within 9 cents of F#5 and B6.
- One file, sfx/yunhai.mp3: 384,521 bytes, 48 s, 64 kbit/s mono, 61 sounds (33 in the set, 14 each for B and C). Once the owner has
  chosen, the unused families can be left out (about 135 KB less).
- In Chromium the file decodes with the first sound 0.02 ms from where the list says; all 61 sounds sit where they should with silence
  on both sides. Safari and Firefox could not be run here; the player measures where the first sound really starts after decoding and
  shifts the whole list, which is what makes it safe if they decode with the usual MP3 offset.

Not checked, because it cannot be here: how it actually sounds; real phone speakers; latency on a real Android phone (Web Audio from
a decoded buffer is the fastest route a web page has, typically 10 to 40 ms on Chrome for Android); iPhone with the silent switch on
(Web Audio is muted by it, by Apple's design).

## 5. The player (js/sfx.js)

- One fetch when the page is idle, one decode (in an offline context, so no tap is needed first), every sound played from its place in
  that buffer through Web Audio.
- The audio context is made on the first touch and woken on every later one and when the page comes back to the front.
- `sfx(name)`; `sfx('star', { step })`; `chime('yes' | 'no' | 'tap' | 'done')` for the old call sites; `sfxReset()`; `voice(on)`.
- Respects `state.opt.sound` (the existing Sound effects switch). Also reads, if they are ever added: `opt.fx === 'off'` (effects off
  while the voice stays on), `opt.fxvol` (0 to 1) and `opt.haptic === 'off'`. No storage key is added or changed by this file.
- Notices the app's voice by itself (the `<audio>` element and the device's speech) and steps back under it; js/audio.js is unchanged.
- Never throws; with no sound output, a blocked context or a missing file it stays silent and returns false.

## 6. Sources of the recordings

All CC0 1.0. Zither, wood block, claves, hand bell, finger cymbals, kalimba, marimba: Versilian Community Sample Library, Versilian
Studios, github.com/sgossner/VCSL. Singing bowl: inoshirodesign, freesound.org/s/271370. Water drop: paespedro, freesound.org/s/174718.
Bamboo: michorvath, freesound.org/s/386888. Cut, tuned, filtered, layered and levelled; nothing synthesised, no reverb. The full table,
the masters and the build script are kept outside the repo (scratchpad, sfx/SOURCES.md).

## 7. References

Opened or confirmed by search in this session:
- Brewster, Wright, Edwards, earcon guidelines: https://www.dcs.gla.ac.uk/~stephen/earcon_guidelines.shtml ; CHI '93 paper: https://www.dcs.gla.ac.uk/~stephen/papers/CHI93.PDF
- Material Design, Sound: https://m2.material.io/design/sound/about-sound.html and https://m2.material.io/design/sound/applying-sound-to-ui.html
- Google, "Designing Sound and Silence": https://medium.com/google-design/designing-sound-and-silence-1b9674301ec1
- Google Assistant, Earcons: https://developers.google.com/assistant/conversation-design/earcons
- Android, Haptics design principles: https://developer.android.com/develop/ui/views/haptics/haptics-principles ; UX foundation: https://source.android.com/docs/core/interaction/haptics/haptics-ux-foundation
- Apple, WWDC 2017 session 803 "Designing Sound": https://developer.apple.com/videos/play/wwdc2017/803 ; "Behind the Design: Duolingo": https://developer.apple.com/news/?id=jhkvppla
- Native Instruments, interview with Scott Sorenson of Headspace: https://blog.native-instruments.com/headspaces-scott-sorenson-on-designing-sounds-for-the-soul/
- Dixon et al., slot machine sound: https://uwaterloo.ca/news/news/music-gamblers-ears ; https://link.springer.com/article/10.1007%2Fs10899-013-9391-8 ; negative sound for disguised losses: https://pmc.ncbi.nlm.nih.gov/articles/PMC8144080
- VCSL licence and README: https://github.com/sgossner/VCSL

Cited from the literature, not re-opened here:
- Schultz, Dayan, Montague (1997). A neural substrate of prediction and reward. Science 275.
- Salimpoor et al. (2011). Anatomically distinct dopamine release during anticipation and experience of peak emotion to music. Nature Neuroscience 14.
- Blattner, Sumikawa, Greenberg (1989). Earcons and icons. Human-Computer Interaction 4. Gaver (1986, 1993) on auditory icons and everyday listening.
- Plomp, Levelt (1965). Tonal consonance and critical bandwidth. JASA 38. McDermott, Lehr, Oxenham (2010). Current Biology 20. Bowling, Purves (2015). PNAS 112.
- Klatzky, Pai, Krotkov (2000). Perception of material from contact sounds. Presence 9. Giordano, McAdams (2006). JASA 119.
- Ohala (1984). An ethological perspective on common cross-language utilization of F0 of voice. Phonetica 41. Eitan, Granot (2006). Music Perception 23.
- Kluger, DeNisi (1996). The effects of feedback interventions on performance. Psychological Bulletin 119.
- Rankin et al. (2009). Habituation revisited. Neurobiology of Learning and Memory 92.
- Hoggan, Brewster, Johnston (2008). Investigating the effectiveness of tactile feedback for mobile touchscreens. CHI '08.
- Moreno, Mayer (2000). A coherence effect in multimedia learning. Journal of Educational Psychology 92.
- ISO 226:2003 equal-loudness contours; ANSI S3.5-1997 Speech Intelligibility Index; ITU-R BS.1770 loudness; WCAG 2.2 (1.3.3, 1.4.1, 1.4.2, 1.4.7).
