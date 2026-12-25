"""Make a unit's recordings steadier and more natural: say a line several times and keep the take that is right, most natural (UTMOS) and
most like the rest of that voice (speaker embedding, pitch). The take in use competes too, so a line can only get better.

  python3 tools/voice_best.py CLIPS AUDITION clone|custom TAKES UNIT        (lines already good are left alone)
"""
import collections, json, os, sys
os.environ.setdefault('TH', '3'); clips, au, kind, takes, unit = sys.argv[1:6]
sys.argv = [sys.argv[0], clips, au, kind, unit]; here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [here, au]
exec(open(here + '/voice_cast.py').read().split('\nfor i, v in sorted(')[0])          # the models, the studio, the plan and say()
import librosa, mos, parselmouth, sherpa_onnx
spk = sherpa_onnx.SpeakerEmbeddingExtractor(sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=au + '/m/spk.onnx', num_threads=1))
def look(x):
    x = librosa.resample(np.asarray(x, np.float32), orig_sr=voice.HZ, target_sr=16000); s = spk.create_stream(); s.accept_waveform(16000, x); s.input_finished()
    e = np.array(spk.compute(s)); f = parselmouth.Sound(x.astype(float), 16000).to_pitch_ac(time_step=.01, pitch_floor=60, pitch_ceiling=500).selected_array['frequency']; f = f[f > 0]
    return e / np.linalg.norm(e), mos.utmos(x), float(np.median(f)) if len(f) else 0
mine = collections.defaultdict(dict)
for _, u, k, t, _ in voice.lines():
    if k in (0, 't') or u.split('_')[0] != unit or t not in plan or not voice.HAN.search(t): continue
    v = plan[t][1]; f = 'q_' + voice.name(t)[:-3] + 'flac'
    if v in voice.PACE or (v[0] == 'd') != (kind == 'clone') or not os.path.exists(f'{out}/{f}'): continue
    x, _sr = sf.read(f'{out}/{f}', dtype='float32'); mine[v][t] = (f, look(x))
for v, L in mine.items():
    c = np.mean([r[1][0] for r in L.values()], 0); c /= np.linalg.norm(c); p0 = np.median([r[1][2] for r in L.values()])
    mark = lambda r: r[1] + 3 * float(r[0] @ c) - .15 * max(0, abs(12 * np.log2(max(r[2], 1) / p0)) - 2)
    weak = [t for t, (f, r) in L.items() if r[1] < 3.6 or float(r[0] @ c) < .87 or abs(12 * np.log2(max(r[2], 1) / p0)) > 3]
    best = {t: (mark(L[t][1]), None, L[t][1]) for t in weak}; weak.sort(key=len)
    for a in range(0, len(weak), 8):
        part = weak[a:a + 8]
        for take in range(int(takes)):
            for t, x in zip(part, say(v, part, 5000 + 131 * take + a)):
                if len(x) < 2400 or st.judge(t, x, 0, v in ('d05', 'd07'))[0] < .999: continue
                r = look(x); q = mark(r)
                if q > best[t][0] + .05: best[t] = (q, x, r)
        for t in part:
            q, x, r = best[t]; f = L[t][0]; old = L[t][1]
            print(v, t, 'natural %.2f -> %.2f  same %.2f -> %.2f' % (old[1], r[1], old[0] @ c, r[0] @ c) if x is not None else 'kept', flush=True)
            if x is None: continue
            sf.write(f'{out}/{f}', x, voice.HZ, format='FLAC', subtype='PCM_16')
            y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{out}/{f}', '-af', 'rubberband=tempo=0.78:formant=preserved', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
            sf.write(f'{out}/{f.replace("q_", "qs_")}', y, voice.HZ, format='FLAC', subtype='PCM_16')
print('ALL DONE', flush=True)
