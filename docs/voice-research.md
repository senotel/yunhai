# Voices: what sounds natural, how we check it, and what to record with

Written 24 Dec 2026 by the voice agent. Nobody working on this can hear. Every claim about our own audio is a measurement, and the limits of each measure are stated. The owner's ear is the only judge of "natural": the audition page exists for that.

## 1. What the owner heard, and what we found

- The complaint: tapped tiles for 是 and 的 sound wrong ("wayyy too weird").
- Two causes are measurable in the clips that were live:
  1. **Lone syllables from a sentence model.** Kokoro and Qwen3-TTS are trained on sentences. Asked for one syllable they have no context, so length, pitch and the ending are guesses. We had hidden this by saying the word inside a carrier phrase and cutting it out; the cut word still carries the phrase's melody, not a citation reading. A particle such as 的 has no tone of its own at all (section 3).
  2. **Dull sound.** Kokoro's output has about 9 dB less energy at 2 to 8 kHz, relative to the energy below 1 kHz, than a person's recording (median −21 dB against −12 dB for the human words and −11 dB for the old Qwen clips). That band carries the consonants (zh, ch, sh, s, x, q, j). The loss is in the model's own output: our FLAC masters show it before any MP3 is made, and the 32 kbps MP3 changes it by 0.3 dB. The sound-effects agent saw the same thing from the other side (almost no energy above 1 kHz).
- A third cause is likely but only an ear can confirm it: two different models (Kokoro and the older Qwen clips) were mixed inside one lesson, with different loudness curves, brightness and room sound.

## 2. What makes speech sound natural or wrong

From the speech-synthesis and phonetics literature, in the order that matters for a learner's app:

1. **Tones as contours, not labels.** Listeners judge Mandarin tones by the pitch movement over the syllable and by its relation to the neighbours. In running speech a tone is pulled towards the tones around it; a model that draws each tone in its dictionary shape sounds like a spelling machine.
2. **Tone sandhi.** Third tone before third tone becomes rising (你好 is ní hǎo); 一 and 不 change with the tone that follows (一个 yí gè, 一天 yì tiān, 不是 bú shì). A voice that misses these is wrong, not merely stiff. Our test lines contain each case.
3. **Neutral tone.** 的, 了, 吗, 们, 子 are short, weak, and take their pitch from the syllable before (lower after a high or falling tone, higher after a low tone). Said alone they have nothing to lean on.
4. **Timing.** Natural speech lengthens the last syllable of a phrase, shortens function words, and pauses at commas for 150 to 400 ms. Equal-length syllables are the most audible sign of a machine.
5. **Sentence melody.** Questions with 吗 keep a raised register to the end; statements drift downwards; an exclamation starts high. Flat melody over a long sentence reads as bored or robotic.
6. **Erhua and reduced forms** (一点儿, 那儿, 今儿): the r colours the vowel, it is not a separate syllable.
7. **Breath and room.** A real recording has small breaths, a noise floor and a room. Dead digital silence between phrases, or a different room in every clip, is noticed even by people who cannot say why.
8. **Brightness.** See section 1: missing energy at 2 to 8 kHz sounds muffled and makes the sibilant initials hard to tell apart, which matters more for a learner than for a native listener.
9. **One voice per role.** Research on vocabulary learning finds that hearing a word from several speakers helps later recognition, but a voice that changes inside one line, or a character whose voice changes between lessons, breaks trust. So: several voices across the course, one voice per character, one steady voice for single words.

## 3. Single words and neutral-tone particles

- A person asked to read 的 alone has two honest choices: a short, mid-pitched "de", or the full-tone reading of the character (dì, as in 目的). Dictionaries and good courses use the first. Our speaker chose the full-tone reading for 了 (liǎo), 得 (děi), 地 (dì) and a high level pitch for 着; those four clips are not used.
- What we do instead for a particle: take it from the end of a word the same person read, where it is a real neutral tone (的 from 有的, 着 from 接着, 得 from 觉得), cut at the silent closure of the consonant, and check it with the recogniser inside a line. 了 has no closure to cut at (l is voiced), so 了 keeps a model clip until the new voice is chosen.
- Slow for a single human word: a person's careful single-word reading is already about two syllables a second. We measured two ways of slowing it on 40 clips. Overlap-add stretching (WSOLA, ffmpeg `atempo`) at 0.8 and 0.85 changed the predicted quality by 0.0 and raised harmonics-to-noise; the phase-vocoder kind (Rubber Band R2, the only one in our ffmpeg; R3 is not available here) lost 1.1 of 3.0 points and 1 dB. So Slow plays a copy stretched to 0.85 by overlap-add, checked clip by clip, and plays the clip unchanged when the copy fails its check.

## 4. Measuring without ears

| Measure | What it catches | What it misses |
|---|---|---|
| Two recognisers (Paraformer-zh small, SenseVoice small), compared by pinyin | wrong or missing syllables, stray sounds | tones mostly (a recogniser guesses the character from context), anything about beauty. Lone syllables are hard for it: 99 of 3,152 human words failed one recogniser, 44 failed both; several of those are right (必 heard as the letter "b") |
| Pitch track against tone shapes (Praat, autocorrelation) | a lone syllable read in another tone (了 as liǎo), flat melody, pitch range | creaky third tones are tracked an octave low; a rising tone that dips first looks like a third tone; inside words it needs a syllable alignment we do not have |
| UTMOS22 (predicts a listener's 1 to 5 score) | buzz, robotic timbre, glitches, in sentences | trained on English and on sentences. Real human Mandarin single words score only 3.0, so its absolute value means little here; use it only to compare like with like |
| Spectral balance (2 to 8 kHz against below 1 kHz) | muffled or harsh output, a model that differs from the others | says nothing about prosody |
| Speaker embedding similarity (3D-Speaker ERes2Net) | a voice that drifts between lines; two "different" voices that are the same | accepts a steady but unpleasant voice |
| Speech rate, pause lengths, noise floor, peak, loudness | rushed or dragging lines, different rooms, clipping | whether the rhythm is right for the sentence |
| Dynamic time warping against a reference syllable | which of two readings was said (还 hái or huán) | unreliable across speakers unless the choice is between two known readings |

Rule we follow: a clip is dropped when a measure says it is wrong, but no measure can promote a voice to "natural". Only the owner's choice does.

## 5. Free models, as of December 2026

Machine: 4 processor cores, 15 GB, no graphics card. Licences read from each model's page on Hugging Face on 24 Dec 2026. The error rates are the makers' own figures on the Seed-TTS Chinese test (a person scores 1.26%); lower is better but all the leaders are below what a recogniser can tell apart.

| Model | Size | Licence (weights) | Chinese error | Voices without cloning | On our machine |
|---|---|---|---|---|---|
| Kokoro-82M v1.1-zh | 0.08 B | Apache 2.0 | not published | 100 built in | 0.8 s per second of speech on one core. Dull above 2 kHz (section 1) |
| Qwen3-TTS 0.6B CustomVoice | 0.6 B | Apache 2.0 | about 0.9% (0.6B Base) | 9 built in, 5 native Chinese (one Beijing, one Sichuan accent) | 0.7 s per second in batches of 64 with our speed-ups |
| Qwen3-TTS 1.7B VoiceDesign + 0.6B Base | 1.7 B + 0.6 B | Apache 2.0 | 0.77% (1.7B Base) | any voice from a written description, then kept steady by the Base model | design: 1 to 5 minutes per voice, once. Lines: as above |
| VoxCPM2 | 2 B | Apache 2.0 | 0.93% (0.5B) | voice from a description | not usable: 16 to 40 s per step on these cores |
| VoxCPM 1.5 / 0.5B | 0.5 to 0.8 B | Apache 2.0 | 0.93% | none built in (random voice per run, or cloning) | not measured |
| Fun-CosyVoice 3 (0.5B) | 0.5 B | Apache 2.0 | 0.81 to 1.21% | none: needs a reference recording. CosyVoice-300M-SFT has 2 Chinese voices | needs a long install (Conda, own text front end); not tried |
| MeloTTS-Chinese | small | MIT | not published | 1 woman | fast; older, flatter generation |
| IndexTTS-2 | 1.5 B | no licence on the model page; bilibili's own terms | 1.03% | none: reference recording | not for us without a clear licence |
| Fish Audio S2 Pro / OpenAudio S1 | | Fish Audio Research Licence (non-commercial) | | | not usable |
| F5-TTS | 0.3 B | CC BY-NC 4.0 | 1.52% | none | not usable (non-commercial) |
| Spark-TTS | 0.5 B | CC BY-NC-SA 4.0 | 1.2% | | not usable (non-commercial) |
| MOSS-TTS, Higgs Audio v2, Step-Audio-EditX | 1.5 to 3 B | Apache 2.0 or unclear | | | too large for these cores |

Outputs: Apache 2.0 and MIT place no condition on the audio a model makes. None of the usable models asks for credit in the app; we credit them anyway.

Cloning: we clone no real person. A designed voice (Qwen3-TTS VoiceDesign) is a voice the model invents from a description; keeping it steady by "cloning" its own first clip involves no one's recording. Corpora of real speakers (AISHELL-3, Common Voice) allow research and model training, but their speakers did not agree to have their own voice reproduced in a product, so we do not use them as reference voices.

Paid services, listed only for comparison and not used: Azure neural voices about $15 to $16 per million characters; MiniMax speech-2.8 about $60 (turbo) to $100 (HD) per million; ElevenLabs about $80 to $200 per million depending on model and plan; Higgsfield speech is priced in credits on the owner's plan. The course has about 8,000 sentences and 118,000 characters today (235,000 with a slow reading of each), so a full recording would cost roughly $2 to $4 (Azure) and $10 to $50 (ElevenLabs). These figures come from third-party comparison pages and differ between sources; check the providers' own pages before any decision.

## 6. Real human recordings with open licences

| Source | What | Licence | Use for us |
|---|---|---|---|
| audio-cmn (Shtooka, Yue Tan) | 8,596 single words, one woman, clean studio sound | CC BY-SA 4.0 | **In use**: 3,0xx of our words and tiles (section 7) |
| audio-cmn syllables (Chen Wang) | 1,707 syllables with tones | CC BY-SA 4.0 | reference syllables for our checks; a second voice for lone characters if wanted |
| Lingua Libre on Wikimedia Commons | single words by volunteers (the first 1,000 Mandarin files: CanonNi, Fake estate, Luilui6666, Jouketou and others) | CC BY-SA 4.0 or CC0 per file | could fill words audio-cmn lacks, with a second speaker. Blocked for now: the Commons API answers our address with "too many requests", and the files are on upload.wikimedia.org |
| Tatoeba | sentences read by volunteers | chosen by each speaker: CC BY, CC BY-NC, or none | few of our sentences exist there word for word; many clips are non-commercial. Useful as a reference for natural sentence melody, not as course audio |
| Common Voice zh-CN | read sentences, thousands of speakers | CC0 | phone and laptop microphones, uneven; reference for measures only |
| AISHELL-3 | 85 hours, 218 speakers, studio | Apache 2.0 | reference for spectral balance and speaking rate; www.openslr.org is not reachable from here |

What our sentences can take from them: nothing directly as audio (our sentences are our own), but they are the yardstick. The human words give us the target brightness (−12 dB) and loudness, and any candidate voice is scored against that.

## 7. Step 1: the human words (done)

See `docs/voice-status.md` for the counts and the list of what was left out and why.

## 8. Step 3: the audition

See the end of `docs/voice-status.md` for the table of candidates and measures. The page is `/home/user/pomron-audition/index.html`.
