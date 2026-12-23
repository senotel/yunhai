"""Give every Chinese line in the course a natural voice (Qwen3-TTS, Apache 2.0, runs on an ordinary computer).

  python3 tools/voice.py make  CLIPS [seconds]   record what's missing (pip install qwen-tts; needs ffmpeg). Safe to stop and restart.
  python3 tools/voice.py check CLIPS             listen back with Whisper and list clips that don't match (pip install faster-whisper)
  python3 tools/voice.py pack  CLIPS             join the clips into voice/*.mp3 and write data/voice*.json
"""
import collections, hashlib, json, os, re, subprocess, sys, time
import cast
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
clean = lambda t: t.replace(' ', '')
text = lambda s: clean(''.join(s['t']))
HAN = re.compile('[\u3400-\u9fff]')
word = lambda t: 'serena' if cast.h(t) % 2 else 'dylan'
SAMPLE = '这样听得清楚吗？'

def lines():
    """(theme, pack, kind, text, speaker) for everything that can be spoken; tiles come with kind 't'."""
    ws = json.load(open(R + 'data/words.json'))
    yield 0, 'common', 0, SAMPLE, 'serena'
    for w in ws: yield w['th'], f'w{w["th"]}', 0, clean(w['w']), word(clean(w['w']))
    for n in range(1, 17):
        for u in json.load(open(f'{R}data/theme{n}.json'))['units']:
            tiles = []
            def one(k, s, v=None):
                tiles.extend(s['t']); return n, u['id'], k, text(s), v or cast.voice(text(s))
            for w in ws:
                if w['u'] == u['id']: yield one(1, w['s']); tiles += w['x']
            for c in u['chats']:
                va, vb = cast.pair(text(c['a']), text(c['b'])); yield one(1, c['a'], va); yield one(1, c['b'], vb)
            for c in u['notes']: yield one(1, c['s'])
            for c in u['says']: yield one(1, c['o'][0])
            for l in u['lessons']:
                for x in (l['grammar'] or {}).get('ex', []): yield one(1, x)
            for g in u['dialogues']:
                for x in g['l']: yield one(3, x['s'], cast.who(x['w']))
            for r in u['pics']:
                for x in r: yield one(4, x['s'])
            for t in u['talks']:
                for x in t['ex']: yield one(4, x['s'])
            for x in u['story']['p']: yield one(5, x, 'serena')
            for t in dict.fromkeys(map(clean, tiles)): yield n, u['id'], 't', t, word(t)

def plan():
    """text -> (order, speaker): headwords first, then theme by theme, so early lessons are complete first."""
    out = {}
    for n, _, k, t, s in sorted(lines(), key=lambda x: (0, 0) if x[2] == 0 else (x[0], 2 if x[2] == 't' else x[2])):
        if HAN.search(t) and t not in out: out[t] = ((0 if k == 0 else n, 2 if k == 't' else k), s)
    return out
name = lambda t: hashlib.md5(t.encode()).hexdigest()[:16] + '.mp3'

def odd(t, secs):
    """A take that runs on (stray sounds after the words) or stops short."""
    n, stops = len(HAN.findall(t)), len(re.findall('[，。？！；：]', t[:-1]))
    return secs > (.3 + .72 * n if n < 2 else .62 + .36 * n if n < 5 else .9 + .33 * n + .3 * stops) or secs < .12 * n + .1

TRIM = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.12,areverse,loudnorm=I=-18:TP=-2:LRA=11'
def make(out, seconds=1e9):
    import numpy as np, torch
    from qwen_tts import Qwen3TTSModel
    m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice', device_map='cpu', dtype=torch.bfloat16, attn_implementation='sdpa')
    end, missing = time.time() + float(seconds), lambda: sorted((p, len(t), t, s) for t, (p, s) in plan().items() if not os.path.exists(f'{out}/{name(t)}'))
    tries = collections.Counter()
    while time.time() < end and (todo := missing()):
        some = [x for x in todo if x[0] == todo[0][0]][:64 if todo[0][1] < 22 else 48]
        said = [x[2] if x[2][-1] in '。？！' else x[2] + '。' for x in some]  # a lone word is read more steadily as a finished phrase
        torch.manual_seed(len(todo) + 1000 * max(tries[x[2]] for x in some))
        waves, rate = m.generate_custom_voice(text=said, speaker=[x[3] for x in some], language=['Chinese'] * len(some), max_new_tokens=max(map(len, said)) * 7 + 30)
        for x, a in zip(some, waves):
            f = f'{out}/{name(x[2])}'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', TRIM, '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k', '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', f + '.part'], input=np.asarray(a, np.float32).tobytes(), check=True)
            tries[x[2]] += 1
            if tries[x[2]] < 6 and odd(x[2], os.path.getsize(f + '.part') / 4000): continue   # another take next time round
            os.replace(f + '.part', f)
        print(len(todo) - len(some), 'left', flush=True)

def check(out, share='0/1'):
    import numpy as np
    from faster_whisper import WhisperModel
    from pypinyin import lazy_pinyin
    from difflib import SequenceMatcher
    k, of = map(int, share.split('/')); m = WhisperModel('Systran/faster-whisper-small', compute_type='int8', cpu_threads=4)
    seen_file = f'{out}/checked.json'; seen = json.load(open(seen_file)) if os.path.exists(seen_file) else {}
    sound = lambda t: ' '.join(lazy_pinyin(''.join(HAN.findall(t))))
    todo = [t for t in plan() if os.path.exists(f'{out}/{name(t)}') and t not in seen and cast.h(t) % of == k]
    end = time.time() + float(os.environ.get('SECONDS_MAX', 3000)); batch = 0
    # short clips are joined with pauses into half-minute stretches: Whisper is far quicker and steadier on those
    for t in todo:
        if time.time() > end: break
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', f'{out}/{name(t)}', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
        a = np.frombuffer(raw, np.float32); secs = len(a) / 16000
        s, _ = m.transcribe(np.pad(a, 4000), language='zh', beam_size=1, without_timestamps=True, condition_on_previous_text=False)
        heard = ''.join(x.text for x in s)
        seen[t] = [round(SequenceMatcher(None, sound(t), sound(heard)).ratio(), 2), round(secs / max(1, len(HAN.findall(t))), 2), heard]; batch += 1
        if batch % 100 == 0: json.dump(seen, open(seen_file, 'w'), ensure_ascii=False)
    json.dump(seen, open(seen_file, 'w'), ensure_ascii=False)
    print(len(seen), 'checked,', len(todo) - batch, 'to go')

def pack(out):
    os.makedirs(R + 'voice', exist_ok=True)
    rows, used, lacking = collections.defaultdict(dict), collections.defaultdict(set), set()
    all_ = [x for x in lines() if HAN.search(x[3])]
    first = {}
    for n, p, k, t, _ in all_:
        if k == 't': used[t].add(p)
        else: first.setdefault(t, (n, p))
    for t, us in used.items():
        if len(us) > 6 and t not in first: first[t] = (0, 'common')
    for n, p, k, t, _ in all_:
        if t not in first: rows[n, p][t] = 1                                  # a rarer tile travels with each unit that uses it
        elif first[t] == (0, 'common'): rows[0, 'common'][t] = 1
        elif k != 't' or first[t][0] != n: rows[(n, p)][t] = 1                # so no lesson has to fetch another theme's file
    index, size = collections.defaultdict(dict), 0
    for (n, p), ts in rows.items():
        ts = [t for t in ts if os.path.exists(f'{out}/{name(t)}') or lacking.add(t)]
        parts = [open(f'{out}/{name(t)}', 'rb').read() for t in ts]
        with open(f'{R}voice/{p}.mp3', 'wb') as f: f.write(b''.join(parts))
        index[n][p] = [[t, len(b)] for t, b in zip(ts, parts)]; size += sum(map(len, parts))
    for n in range(17): json.dump(index[n], open(f'{R}data/voice{n}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{sum(len(r) for x in index.values() for r in x.values())} clips in {len(rows)} files, {size / 1e6:.0f} MB; {len(lacking)} lines have no clip yet')

if __name__ == '__main__': {'make': make, 'check': check, 'pack': pack}[sys.argv[1]](*sys.argv[2:])
