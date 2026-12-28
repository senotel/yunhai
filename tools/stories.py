"""The recordings of HSK 1's short stories (data/stories.json): every person has one fixed voice of tools/cast.py, "voices" in that file.

  python3 tools/stories.py say CLIPS AUDITION EARS FROM TO [only.json]   takes FROM to TO of every line, or of the [voice, line] pairs in only.json.
      AUDITION: as for tools/voice_cast.py, with m/utmos22_strong.onnx (how natural it sounds); EARS: ear/ and ear2/, two speech recognisers
  python3 tools/stories.py pack CLIPS    the best take of every line -> voice/r1.mp3 ... and data/voice19.json, keyed "你好！|林月" (nobody's name: the storyteller)

A take counts only when a recogniser hears every syllable of it. Quick takes are drawn out, pitch kept, never by more than a third: these are beginners.
"""
import glob, hashlib, json, os, re, subprocess, sys, types
import numpy as np, soundfile as sf
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; sys.path.insert(0, R + 'tools')
import voice
D, HZ = json.load(open(R + 'data/stories.json', encoding='utf-8')), voice.HZ
who = lambda l: D['voices'][l.get('who', '')]; han = lambda t: ''.join(voice.HAN.findall(t)); said = lambda l: ''.join(l['t'])

def say(clips, au, ears, a0, a1, only=None):
    import torch, librosa, onnxruntime as ort, sherpa_onnx
    from pypinyin import lazy_pinyin
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(2); sys.path.insert(0, os.environ.get('QWEN', au + '/../tts'))
    m = Qwen3TTSModel.from_pretrained(f'{au}/m/Qwen3-TTS-12Hz-0.6B-Base', device_map='cpu', dtype=torch.bfloat16, attn_implementation='sdpa')
    import pack as fast; fast.pack(m.model.talker, 16); fast.quick(m.model.talker.code_predictor); torch.set_flush_denormal(True)
    E = sherpa_onnx.OfflineRecognizer
    ear = [E.from_sense_voice(model=f'{ears}/ear2/model.int8.onnx', tokens=f'{ears}/ear2/tokens.txt', num_threads=1, language='zh', use_itn=False), E.from_paraformer(paraformer=f'{ears}/ear/model.int8.onnx', tokens=f'{ears}/ear/tokens.txt', num_threads=1)]
    mos, refs = ort.InferenceSession(f'{au}/m/utmos22_strong.onnx'), json.load(open(f'{au}/text.json'))['reftext']; low = lambda x: librosa.resample(x, orig_sr=HZ, target_sr=16000)
    def hear(e, x): s = e.create_stream(); s.accept_waveform(16000, low(np.r_[np.zeros(4800, np.float32), x, np.zeros(4800, np.float32)])); e.decode_stream(s); return han(s.result.text)
    jobs = [tuple(x) for x in json.load(open(only))] if only else list(dict.fromkeys((who(l), said(l)) for s in D['stories'] for l in s['p'])); os.makedirs(clips, exist_ok=True); log = open(f'{clips}/takes.jsonl', 'a')
    for take in range(int(a0), int(a1)):
        for v in sorted({j[0] for j in jobs}):
            p, T = m.create_voice_clone_prompt(ref_audio=f'{au}/ref/{v}.wav', ref_text=refs), sorted((t for w, t in jobs if w == v), key=len)
            for a in range(0, len(T), 6):
                b = T[a:a + 6]; torch.manual_seed(5000 + take * 31 + a)
                for t, x in zip(b, m.generate_voice_clone(voice_clone_prompt=p * len(b), text=b, language=['Chinese'] * len(b), max_new_tokens=max(map(len, b)) * 6 + 30)[0]):
                    x = np.asarray(x, np.float32)
                    if len(x) < 2000 or np.abs(x).max() < .01: continue
                    e = np.convolve(np.abs(x), np.ones(480) / 480, 'same'); on = np.where(e > e.max() * .015)[0]; x = x[max(0, on[0] - 480):on[-1] + 1900]; x = x / np.abs(x).max() * .8
                    h = [hear(q, x) for q in ear]; f = f'{v}_{hashlib.md5(t.encode()).hexdigest()[:8]}_{take}.flac'; sf.write(f'{clips}/{f}', x, HZ, format='FLAC')
                    log.write(json.dumps([v, t, take, round(float(np.ravel(mos.run(None, {'wave': low(x)[None].astype(np.float32)})[0])[0]), 2), [lazy_pinyin(k) == lazy_pinyin(han(t)) for k in h], h, round(len(x) / HZ / len(han(t)), 2), f], ensure_ascii=False) + '\n'); log.flush()

PACE = .27                                                               # seconds a syllable, pauses aside
def pace(t, each): n = len(han(t)); return each - .2 * len(re.findall('[，。？！…]+', t[:-1])) / n
def best(clips):
    out = {}
    for r in map(json.loads, open(f'{clips}/takes.jsonl')):
        v, t, take, mos, ok, h, each, f = r; q = pace(t, each); s = mos + .5 * sum(ok) + .3 * sum(x == han(t) for x in h) - 2 * max(0, .2 - q) - 3 * max(0, q - .42)
        if any(ok) and (v, t) not in out or any(ok) and s > out[v, t][0]: out[v, t] = (s, q, f, ok, mos)
    return out
def pack(clips):
    B, ix, lack, c = best(clips), {}, [], f'{clips}/choice.json'; own = json.load(open(c)) if os.path.exists(c) else {}   # chosen after listening to the finished line: {"d03 林月？": [take, tempo]}
    for s in D['stories']:
        rows = {}
        for l in s['p']:
            t = said(l); b = B.get((who(l), t))
            if not b: lack.append([who(l), t]); continue
            src, tempo = own.get(who(l) + ' ' + t) or [b[2], min(1, max(.68, b[1] / PACE))]; f = 's_' + src   # atempo sounds far more natural here than rubberband (3.5 against 1.7 of 5)
            y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{clips}/{src}', '-af', f'atempo={tempo:.3f}', '-f', 'f32le', '-ac', '1', '-'], capture_output=True, check=True).stdout, np.float32)
            y = voice.Studio.level(types.SimpleNamespace(np=np), y.copy()); sf.write(f'{clips}/{f}', y, HZ, format='FLAC', subtype='PCM_16'); os.makedirs(f'{clips}/mp3-{voice.FINE[0]}', exist_ok=True)
            rows[t + '|' + l.get('who', '')] = voice.mp3(clips, f)
        ix[s['id']] = [[k, len(b)] for k, b in rows.items()]; open(f'{R}voice/{s["id"]}.mp3', 'wb').write(b''.join(rows.values()))
    json.dump(ix, open(R + 'data/voice19.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(sum(map(len, ix.values())), 'lines', sum(os.path.getsize(f'{R}voice/{k}.mp3') for k in ix) // 1024, 'KB; not recorded:', lack)

if __name__ == '__main__': {'say': say, 'pack': pack}[sys.argv[1]](*sys.argv[2:])
