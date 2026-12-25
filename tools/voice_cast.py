"""Record the course's sentences in the twelve chosen voices (tools/cast.py says who speaks what).

  python3 tools/voice_cast.py CLIPS AUDITION clone|custom UNIT...      e.g. t1u1 t1u2. Safe to stop and restart.
  LINES=file python3 tools/voice_cast.py ... UNIT...                   only the sentences in the file, one a line
  VOICE=d10 LINES=file ...                                             said by this voice, whatever the plan says (stand-in lines that came out wrong)

AUDITION holds m/ (the models), ref/dNN.wav (each designed voice saying text.json's reftext) and text.json. A voice is always made from
that one reference, so it stays the same person. Every take is listened to; one with a missing, added or wrong syllable is said again.
Each line is recorded once and played from the file, so it never sounds different the second time. The slow copy is the same take, stretched.
"""
import json, os, re, subprocess, sys, time
import numpy as np, soundfile as sf, torch
torch.set_num_threads(int(os.environ.get('TH', '3')))
out, au, kind, units = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.environ.get('QWEN', au + '/../tts')]
import voice
from qwen_tts import Qwen3TTSModel
m = Qwen3TTSModel.from_pretrained(f'{au}/m/Qwen3-TTS-12Hz-0.6B-Base' if kind == 'clone' else 'Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice', device_map='cpu', dtype=torch.bfloat16, attn_implementation='sdpa')
import pack; pack.pack(m.model.talker, 32); pack.quick(m.model.talker.code_predictor); torch.set_flush_denormal(True)
dec = m.model.speech_tokenizer.decode
def one(enc):
    r = [dec([e]) for e in enc]; return [w for x in r for w in x[0]], r[0][1]
m.model.speech_tokenizer.decode = one
st, refs = voice.Studio(out), json.load(open(f'{au}/text.json'))['reftext']
log = f'{out}/cast.jsonl'; had = {}
if os.path.exists(log):
    for l in open(log): r = json.loads(l); had[r[0]] = r
plan, jobs = voice.plan(), []
only = set(open(os.environ['LINES']).read().split('\n')) if 'LINES' in os.environ else None          # a file of sentences: just these
for _, u, k, t, _ in voice.lines():
    if k in (0, 't') or u.split('_')[0] not in units or not voice.HAN.search(t) or t not in plan or only and t not in only: continue
    v = os.environ.get('VOICE') or plan[t][1]; f = 'q_' + voice.name(t)[:-3] + 'flac'
    if v in voice.PACE or (v[0] == 'd') != (kind == 'clone'): continue
    if os.path.exists(f'{out}/{f}') and had.get(f, [0, 0, v])[2] == v: continue
    jobs.append((units.index(u), v, t, f))
jobs = list(dict.fromkeys(jobs)); print(len(jobs), 'lines to record', flush=True)
# characters with two readings, where the voices take the usual one: they are given another character that only has the sound that is meant (看孩子 is kān)
SAME, READ = {('看', 'kān'): '刊', ('当', 'dàng'): '荡', ('居', 'jū'): '拘', ('炸', 'zhá'): '闸', ('空', 'kòng'): '控', ('干', 'gān'): '甘', ('尽', 'jǐn'): '紧', ('糟', 'zāo'): '遭', ('吨', 'dūn'): '蹲'}, voice.readings()
def said(t):
    han = ''.join(voice.HAN.findall(t)); p = READ.get(han); x = voice.spoken(t)
    if not p or len(p) != len(han) or ''.join(voice.HAN.findall(x)) != han: return x
    it = iter(range(len(han))); return re.sub(voice.HAN.pattern, lambda m: ''.join(SAME.get((han[i], p[i]), han[i]) for i in (next(it) for _ in m[0])), x)
prompts, t0, secs, done = {}, time.time(), 0, 0
def say(v, ts, seed):
    torch.manual_seed(seed); kw = dict(text=[said(t) for t in ts], language=['Chinese'] * len(ts), max_new_tokens=int(max(map(len, ts)) * 7 + 40))
    if kind == 'custom': w, sr = m.generate_custom_voice(speaker=[v] * len(ts), **kw)
    else:
        p = prompts.setdefault(v, None) or prompts.update({v: m.create_voice_clone_prompt(ref_audio=f'{au}/ref/{v}.wav', ref_text=refs)}) or prompts[v]
        w, sr = m.generate_voice_clone(voice_clone_prompt=p * len(ts), **kw)
    assert sr == voice.HZ; return [st.level(np.asarray(x, np.float32)) for x in w]
for i, v in sorted({j[:2] for j in jobs}):
    todo = sorted([j[2:] for j in jobs if j[:2] == (i, v)], key=lambda x: len(x[0]))
    for a in range(0, len(todo), 16):
        left, best = todo[a:a + 16], {}
        for take in range(4):
            for (t, f), x in zip(left, say(v, [t for t, _ in left], int(os.environ.get('SEED', '11')) + a + 997 * take)):
                secs += len(x) / voice.HZ
                if len(x) < 2400: continue
                q, heard, wrong = st.judge(t, x, 0, v in ('d05', 'd07'))
                if t not in best or q > best[t][0]: best[t] = (q, x, heard, wrong, take)
            left = [(t, f) for t, f in left if t not in best or best[t][0] < .999]
            if not left: break
        with open(log, 'a') as L:
            for t, f in todo[a:a + 16]:
                if t not in best: continue
                q, x, heard, wrong, take = best[t]; sf.write(f'{out}/{f}', x, voice.HZ, format='FLAC', subtype='PCM_16')
                y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{out}/{f}', '-af', 'rubberband=tempo=0.78:formant=preserved', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
                sf.write(f'{out}/{f.replace("q_", "qs_")}', y, voice.HZ, format='FLAC', subtype='PCM_16')
                L.write(json.dumps([f, t, v, round(q, 2), heard, wrong, take, round(len(x) / voice.HZ, 2)], ensure_ascii=False) + '\n'); done += 1
        print(units[i], v, done, '/', len(jobs), round((time.time() - t0) / max(secs, 1), 2), 's per s', flush=True)
print('ALL DONE', flush=True)
