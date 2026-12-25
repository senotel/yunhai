"""A character with two readings (长 cháng or zhǎng) says the one that stands above it: one short clip for each full-toned reading the
course, the library and the dictionary use, as a person reads that syllable
(audio-cmn, Chen Wang, CC BY-SA 4.0), checked by its pitch and by the recogniser; the computer's voice where that has none.

  python3 tools/voice_two.py CLIPS SRC   writes CLIPS/r_*.flac and CLIPS/two.json; tools/voice.py pack joins them as voice/two.mp3 ("长|zhǎng")
"""
import collections, glob, json, os, re, sys
import subprocess
import cast, spoken, voice
import numpy as np, soundfile
out, src = sys.argv[1:3]; V = 'zf_002'

def readings():
    n = collections.defaultdict(collections.Counter)
    def note(t, p, q):
        for a, b in zip(t, q):
            if voice.HAN.fullmatch(a) and b and a not in '一不儿': n[a][b.lower()] += 1
    for f in ['data/words.json'] + [f for g in ('theme*', 'more*', 'lib/*', 'dict/[ef][0-9]*') for f in sorted(glob.glob(f'{voice.R}data/{g}.json'))]: spoken.walk(json.load(open(f if f[0] == '/' else voice.R + f)), note)
    plan = voice.plan()
    usual = collections.defaultdict(collections.Counter); voice.readings(usual)      # the word clip, read by a person, already is the usual reading
    same = lambda c, r: os.path.exists(f'{out}/{voice.hfile(c)}') and usual[c] and usual[c].most_common(1)[0][0] == (r,)
    return {(c, r) for c, v in n.items() if len(v) > 1 and c in plan for r in v if re.search('[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]', r) and voice.syllables(c, r) and not same(c, r) and c + r not in ('呀yā', '南nā')}

def person(r):
    """the syllable read by a person -> sound or None"""
    from pypinyin.contrib.tone_convert import to_tone3
    f = f"{src}/64k/syllabs/cmn-{to_tone3(r).replace('ü', 'v')}.mp3"
    if not os.path.exists(f): return None
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(voice.HZ), '-af', 'highpass=f=90', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)

def shape(x):
    """the tone a lone syllable has, from its pitch against this voice's usual range"""
    c, creak = voice.contour(x)
    if len(c) < 8: return 0, ''
    n = len(c); c = c[:max(8, int(n * .9))] if n > 12 else c                       # the last tenth is where the tracking jumps
    lo, hi, i, j = np.percentile(c, 8), np.percentile(c, 92), np.argmax(c[:max(4, int(len(c) * .65))]) / len(c), np.argmin(c) / len(c)
    s, e = np.median(c[:max(2, len(c) // 6)]), np.median(c[-max(2, len(c) // 6):]); note = f'{s:.1f} {e:.1f} lo{lo:.1f} hi{hi:.1f} min at{j:.2f}' + ' creak' * creak
    if s - e > 3 and hi > 7: return 4, note
    if hi - lo < 3.2 and lo > 3: return 1, note
    if hi > 5 and max(c[:int(len(c) * .65)]) - c[int(len(c) * .5):].min() > 3 and j > i: return 4, note
    if e - lo > 3 and j < .65 and hi > 4: return 2, note
    return 3 if lo < 2 else 0, note

if __name__ == '__main__':
    st = voice.Studio(out); from pypinyin.contrib.tone_convert import to_tone3
    made = json.load(open(f'{out}/two.json')) if os.path.exists(f'{out}/two.json') else {}
    todo = sorted(readings() | {('茄', 'qié'), ('血', 'xiě'), ('脏', 'zāng')});        # and three the computer's voice says badly alone
    made = {k: f for k, f in made.items() if tuple(k.split('|')) in todo}
    for c, r in todo:
        if f'{c}|{r}' in made: continue
        st.py[c] = [r]; want = int(to_tone3(r)[-1]); best = (-1,)
        y = person(r); who = 'computer'
        if y is not None and len(y) > 2400:
            y = st.level(voice.apart(st.level(y, .03))); q, heard, wrong = st.judge(c, y, 0, False, V); t, note = shape(y); best = (2 + (t == want), y, heard, wrong, t, note); who = 'person' if best[0] > 2.4 else 'computer'
            if who == 'computer' and f'{c}{r}' != '调tiáo': best = (-1,)              # that one rises to the very end, past where the pitch is measured
            else: who = 'person'
        for take in range(0 if who == 'person' else 6):
            x, edge = st.word(c, V, False, take); q, heard, wrong = st.judge(c, x, edge, False, V); t, note = shape(x)
            q += .5 * (t == want)
            if q > best[0]: best = (q, x, heard, wrong, t, note)
            if q > 1.49: break
        q, x, heard, wrong, t, note = best; f = 'r_' + voice.name(f'{c}|{r}')[:-3] + 'flac'
        soundfile.write(f'{out}/{f}', x, voice.HZ, format='FLAC', subtype='PCM_16'); made[f'{c}|{r}'] = f
        print(f'{c} {r} {who} {len(x) / voice.HZ:.2f}s {q:.2f} tone {want}->{t} ({note}) heard {heard} {wrong}', flush=True)
        json.dump(made, open(f'{out}/two.json', 'w'), ensure_ascii=False)
    json.dump(made, open(f'{out}/two.json', 'w'), ensure_ascii=False); print('done', len(made))
