"""Give every Chinese line in the course a recorded voice: single words from a person's recordings where they exist, the rest from
Kokoro-82M v1.1-zh (Apache 2.0, runs on an ordinary computer).

  python3 tools/voice.py make  CLIPS [K/N]   record what's missing, at normal speed and spoken slowly. Safe to stop and restart;
                                             run N of them side by side as 0/N, 1/N, ... (one processor core each)
  python3 tools/voice.py check CLIPS         what the listener did not hear word for word, and short words with an unsteady pitch
  python3 tools/voice.py lacking [N]         what is still silent in themes 1 to N
  python3 tools/voice.py human SRC CLIPS     take single words from real recordings (a checkout of github.com/hugolpz/audio-cmn, CC BY-SA 4.0):
                                             each is checked by two recognisers and its pitch, trimmed and set to the common loudness
  python3 tools/voice.py pack  CLIPS [OLD]   join the clips into voice/*.mp3 and write data/voice*.json; a person's word comes before a computer's

Needs ffmpeg and: pip install kokoro "misaki[zh]" onnx onnxruntime sherpa-onnx soundfile   (check also uses praat-parselmouth).
The first run of make writes the engine to CLIPS/kokoro.onnx (a few minutes, 330 MB).
Sentences are spoken by the twelve voices of tools/cast.py: see tools/voice_cast.py.
Every clip is listened to by a speech recogniser as it is made and recorded again when a syllable is missing, added or wrong.
A lone word is spoken inside a phrase ("请跟我读：…") and cut out at the pauses, which keeps it steady and at a normal pace.
"""
import collections, hashlib, json, os, re, subprocess, sys, time
import cast
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
clean = lambda t: t.replace(' ', '')
text = lambda s: clean(''.join(s['t']))
HAN = re.compile('[\u3400-\u9fff]')
word = lambda t: 'zf_002'   # one voice reads every lone word that no person has read
SAMPLE = '慢慢来，不着急。'

def aloud(x):
    """the Chinese an answer rests on: zhOf() in js/player.js"""
    zh = lambda s: max(re.findall('[\u4e00-\u9fff][\u4e00-\u9fff，。？！、]*', s or ''), key=len, default='')
    return x['o'][x['a']] if re.search('[\u4e00-\u9fff]', x['o'][x['a']]) else zh(x['q']) or zh(x.get('why')) or ''

def lines():
    """(theme, pack, kind, text, speaker) for everything that can be spoken; tiles come with kind 't'."""
    ws, GR = json.load(open(R + 'data/words.json')), json.load(open(R + 'data/grammar.json'))['points'] if os.path.exists(R + 'data/grammar.json') else []
    yield 0, 'common', 0, SAMPLE, 'zm_012'
    for w in ws: yield w['th'], f'w{w["th"]}', 0, clean(w['w']), word(clean(w['w']))
    for n in range(1, 17):
        more = json.load(open(f)).get('s', {}) if os.path.exists(f := f'{R}data/more{n}.json') else {}
        for u in json.load(open(f'{R}data/theme{n}.json'))['units']:
            tiles = []
            def one(k, s, v=None):
                tiles.extend(s['t']); return n, u['id'], k, text(s), v or cast.voice(text(s))
            for w in ws:
                if w['u'] == u['id']:
                    yield one(1, w['s']); tiles += w['x']
                    if (k := w.get('k', w['w'])) in more: yield one(1, more[k])                      # the word's second sentence
            for c in u['chats']:
                va, vb = cast.pair(text(c['a']), text(c['b'])); yield one(1, c['a'], va); yield one(1, c['b'], vb)
                for x in c.get('x', []): tiles.extend(x['t'])                         # a wrong reply is never read out, but its words can be tapped
            for c in u.get('chars', []): tiles += [c['c']] + [k['c'] for k in c.get('kin', []) if isinstance(k, dict) and k.get('c')]
            for c in u['notes']: yield one(1, c['s'])
            for c in u['says']: yield one(1, c['o'][0])
            # everything else a learner can touch or is shown as an answer: Chinese always says itself
            for c in u['notes']: yield one(4, c['q'])
            for c in u['says']:
                yield one(4, c['t'])
                for x in c['o'][1:]: yield one(4, x)
            for c in u['chats']:
                for x in c.get('x', []): yield one(4, x)
            for x in [t['q'] for t in u['talks']] + u['story']['qs'] + [x for g in u['dialogues'] for x in g['qs']]:
                for t in dict.fromkeys([x['q']] * (not re.search('[A-Za-z]', x['q'])) + x['o'] + [aloud(x)]):
                    if t and HAN.search(t): yield n, u['id'], 4, clean(t), cast.voice(clean(t))
            for g in GR:
                if g['u'] == u['id']:
                    for x in g.get('ex', []) + [g['d'][k]['s'] for k in ('old', 'new') if g.get('d') and g['d'][k].get('s')] + [x for b in g['x'] for x in b.get('ex', []) if x.get('ok')] + [x['s'] for x in g.get('steps', []) + g.get('more', [])]: yield one(1, x)
                    for x in g['steps'] + g['more']: tiles += [*(x.get('bad') or {}).get('t', []), *([o for o in x['o'] if HAN.search(o)] if x.get('o') else [])]
            for l in u['lessons']:
                for x in (l['grammar'] or {}).get('ex', []): yield one(1, x)
            for g in u['dialogues']:
                for x in g['l']:
                    yield one(3, x['s'], cast.who(x['w']))
                    for y in x.get('x', []): yield one(3, y, cast.who(x['w']))        # the replies a learner can choose wrongly
            for r in u['pics']:
                for x in r: yield one(4, x['s'])
            for t in u['talks']:
                for x in t['ex']: yield one(4, x['s'])
            for x in u['story']['p']: yield one(5, x, cast.NARRATOR)
            for t in dict.fromkeys(map(clean, tiles)): yield n, u['id'], 't', t, word(t)

def plan():
    """text -> (order, speaker): headwords first, then theme by theme, so early lessons are complete first. Kind 0 is a headword, 2 a tile."""
    out = {}
    for n, _, k, t, s in sorted(lines(), key=lambda x: (0, 0) if x[2] == 0 else (x[0], 2 if x[2] == 't' else x[2])):
        if HAN.search(t) and t not in out: out[t] = ((0 if k == 0 else n, 2 if k == 't' else k), s)
    return out
name = lambda t: hashlib.md5(t.encode()).hexdigest()[:16] + '.mp3'
master = lambda t, slow=False: ('s_' if slow else '') + name(t)[:-3] + 'flac'
short = lambda t: len(HAN.findall(t)) <= 5          # said inside a carrier phrase

def odd(t, secs):
    """A take that runs on (stray sounds after the words) or stops short."""
    n, stops = len(HAN.findall(t)), len(re.findall('[，。？！；：]', t[:-1]))
    return secs > (.3 + .72 * n if n < 2 else .62 + .36 * n if n < 5 else .9 + .33 * n + .3 * stops) or secs < .12 * n + .1

# ---------------------------------------------------------------- the reading: the course's own pinyin, so 长 is cháng or zhǎng as the lesson says
def syllables(w, py):
    """A word and its pinyin -> one syllable per character, or None when they don't line up."""
    from pypinyin import pinyin, Style
    from pypinyin.contrib.tone_convert import to_normal
    han, py = HAN.findall(w), re.sub("[\\s'’·-]", '', py.lower())
    if not han or len(han) != len(w): return None
    cand = []
    for h in han:
        a = pinyin(h, heteronym=True, style=Style.TONE)[0]; more = []
        for x in a:
            n = to_normal(x); more.append(n)
            for v, marks in zip('aoeiuü', ('āáǎà', 'ōóǒò', 'ēéěè', 'īíǐì', 'ūúǔù', 'ǖǘǚǜ')):
                if v in n: more += [n.replace(v, m, 1) for m in marks]
        cand.append(sorted(dict.fromkeys(a + more), key=len, reverse=True))
    def go(i, rest):
        if i == len(han): return None if rest else []
        for c in cand[i]:
            if rest.startswith(c) and (r := go(i + 1, rest[len(c):])) is not None: return [c] + r
    return go(0, py)

def readings(count=None):
    """Chinese text (characters only) -> its syllables, from every line and word in data/. `count` (text -> Counter) is told every reading met."""
    out = {}
    def learn(node):
        if isinstance(node, dict):
            if isinstance(node.get('t'), list) and isinstance(node.get('p'), list) and len(node['t']) == len(node['p']):
                whole = []
                for t, p in zip(node['t'], node['p']):
                    n, r = len(HAN.findall(t)), syllables(t, p) if p else None; whole += r or [None] * n
                    if r and n == len(t):
                        out.setdefault(t, r)
                        if count is not None: count[t][tuple(r)] += 1
                out[''.join(HAN.findall(''.join(node['t'])))] = whole
            for v in node.values(): learn(v)
        elif isinstance(node, list):
            for v in node: learn(v)
    learn(json.load(open(f'{R}data/grammar.json')))
    for n in range(1, 17): learn(json.load(open(f'{R}data/theme{n}.json')))
    for w in json.load(open(R + 'data/words.json')):
        learn(w)
        if r := syllables(clean(w['w']), w['p']):
            out[clean(w['w'])] = r
            if count is not None: count[clean(w['w'])][tuple(r)] += 1
    return out

DIGIT = dict(zip('0123456789', '零一二三四五六七八九'))
def spoken(t):
    """Long numbers are read digit by digit (120 is 幺二零, room 502 is 五零二)."""
    return re.sub(r'\d{3,}', lambda m: ''.join(DIGIT[d] for d in m[0]).replace('一', '幺' if m[0] in ('110', '119', '120') else '一'), t)

# ---------------------------------------------------------------- the studio: speaks, cuts, and listens back
ENGINE, EAR = 'hexgrad/Kokoro-82M-v1.1-zh', 'csukuangfj/sherpa-onnx-paraformer-zh-small-2024-03-09'
PACE = {'zf_002': 1.1, 'zf_018': 1.08, 'zm_012': .98, 'zm_011': .95}      # so all four speak at about the same, normal speed
SLOW, SLOW_WORD, WORD = .74, .82, .97                                      # slow clips are spoken slowly, never stretched
TAKES = (1, .95, 1.05, .9)                                                  # a new take is said a little slower or faster
CARRY = ('请跟我读：', '我们再听一遍：', '这个词是：')
LEAD = '这个词是：'                                                         # a finished word is checked again at the end of this line
def voices(v):
    """Who tries a short word, take by take: its own speaker three times, the other of the same sex twice, then the other two."""
    same, rest = (cast.F, cast.M) if v in cast.F else (cast.M, cast.F); o = same[1 - same.index(v)]
    return (v, v, v, o, o, rest[0], rest[1], rest[0])
HZ = 24000

def export(f):
    """The engine as one ONNX file: a fifth quicker on a processor than the PyTorch model."""
    import torch
    from kokoro import KModel
    from kokoro.model import KModelForONNX
    m = KModelForONNX(KModel(repo_id=ENGINE, disable_complex=True).eval())
    torch.onnx.export(m, (torch.randint(1, 100, (1, 48)), torch.randn(1, 256), torch.tensor([1.])), f, input_names=['input_ids', 'style', 'speed'],
                      output_names=['waveform', 'duration'], opset_version=20, dynamic_axes={'input_ids': {1: 'input_ids_len'}, 'waveform': {0: 'num_samples'}}, dynamo=False)

class Studio:
    def __init__(self, work):
        import numpy as np, onnxruntime as ort, sherpa_onnx, torch
        from huggingface_hub import hf_hub_download as get
        import misaki.zh_frontend as front
        from misaki import zh
        from pypinyin import lazy_pinyin, Style
        from pypinyin.contrib.tone_convert import to_initials, to_finals_tone3
        self.np, self.py, self.at, self.lead = np, readings(), {'han': '', 'syl': None, 'i': 0}, {}
        def lazy(w, neutral_tone_with_five=False, style=None, **kw):
            """the engine asks for each word's initials and finals: answer with the course's reading where there is one"""
            base, c = lazy_pinyin(w, neutral_tone_with_five=neutral_tone_with_five, style=style, **kw), self.at
            if c['syl'] and style in (Style.INITIALS, Style.FINALS_TONE3) and len(HAN.findall(w)) == len(w) == len(base) and (i := c['han'].find(w, c['i'])) >= 0:
                for j, ch in enumerate(w):
                    if (s := c['syl'][i + j]) and ch not in '儿嗯':
                        try: base[j] = to_initials(s, strict=True) if style == Style.INITIALS else to_finals_tone3(s, strict=True, neutral_tone_with_five=True).replace('ü', 'v')
                        except Exception: pass
                if style == Style.FINALS_TONE3: c['i'] = i + len(w)
            return base
        front.lazy_pinyin = lazy
        self.g2p, self.plain = zh.ZHG2P(version='1.1'), lazy_pinyin
        self.vocab = json.load(open(get(ENGINE, 'config.json')))['vocab']
        self.voices = {v: torch.load(get(ENGINE, f'voices/{v}.pt'), weights_only=True).numpy() for v in PACE}
        if not os.path.exists(f := f'{work}/kokoro.onnx'): export(f)
        o = ort.SessionOptions(); o.intra_op_num_threads = 1
        self.model = ort.InferenceSession(f, o)
        ear = [f'{work}/ear/{x}' if os.path.exists(f'{work}/ear/{x}') else get(EAR, x) for x in ('model.int8.onnx', 'tokens.txt')]
        self.ear = sherpa_onnx.OfflineRecognizer.from_paraformer(paraformer=ear[0], tokens=ear[1], num_threads=1)

    def target(self, t):
        """the syllables the course gives this text, without tones, when it gives all of them (系 is jì in one lesson, xì by default)"""
        from pypinyin.contrib.tone_convert import to_normal
        h = ''.join(HAN.findall(t)); s = self.py.get(h) if h == ''.join(HAN.findall(spoken(t))) else None
        if s and all(s): return [to_normal(x).replace('ü', 'v') for x, c in zip(s, h) if c != '儿']

    def any(self, c):
        """every reading of one character, without tones"""
        from pypinyin import pinyin, Style
        return {x.replace('ü', 'v') for x in pinyin(c, heteronym=True, style=Style.NORMAL)[0]}

    def sounds(self, t):
        """text -> the engine's phonemes"""
        h = ''.join(HAN.findall(t)); self.at.update(han=h, syl=self.py.get(h), i=0)
        try: return ''.join(c for c in self.g2p(spoken(t))[0] if c in self.vocab)
        finally: self.at['syl'] = None

    def run(self, ps, v, speed):
        """phonemes -> (sound, where each phoneme ends in it)"""
        np, ids = self.np, [0] + [self.vocab[c] for c in ps][:508] + [0]
        x, d = self.model.run(None, {'input_ids': np.array([ids]), 'style': self.voices[v][len(ids) - 3], 'speed': np.array([speed], np.float32)})
        return x.astype(np.float32), np.cumsum(d) * 600

    def level(self, x, quiet=.015):
        """trim the silence (what is below `quiet` times the loudest), set the loudness, soften both ends"""
        np = self.np; e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); on = np.where(e > quiet * max(e.max(), 1e-6))[0]
        if len(on): x = x[max(0, on[0] - 1000):on[-1] + 2000].copy()
        if not len(x): return x
        loud = np.sqrt(np.mean(x[np.abs(x) > .02 * np.abs(x).max()] ** 2))
        x = x * min(.125 / loud, .85 / np.abs(x).max()); a, b = min(200, len(x)), min(1200, len(x))
        x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 2; return x

    def sentence(self, t, v, slow, take=0):
        return self.level(self.run(self.sounds(t), v, PACE[v] * TAKES[take % 4] * (SLOW if slow else 1))[0]), 0

    def word(self, t, v, slow, take=0):
        """A short text said after a carrier phrase and cut out at the quietest point of the pause -> (sound, how loud it was at the cut)."""
        np, lead = self.np, self.sounds(CARRY[take % 3])
        x, d = self.run(lead + ' ' + self.sounds(t if t[-1] in '。？！' else t + '。'), v, PACE[v] * TAKES[take % 4] * (SLOW_WORD if slow else WORD))
        e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); a, b = int(d[len(lead) - 1]), min(len(x), int(d[len(lead) + 1]) + 720)
        cut = min(len(x) - 1, a + int(np.argmin(e[a:b]))) if b > a else min(a, len(x) - 1)
        return self.level(x[cut:]), float(e[cut] / max(e[cut:].max(), 1e-6))

    def hear(self, x):
        np = self.np; x = np.concatenate([np.zeros(7200, np.float32), x, np.zeros(7200 + -len(x) % 3, np.float32)]); n = len(x) * 2 // 3
        s = self.ear.create_stream(); s.accept_waveform(16000, (np.fft.irfft(np.fft.rfft(x)[:n // 2 + 1], n) * 2 / 3).astype(np.float32))   # the recogniser listens at 16 kHz
        self.ear.decode_stream(s); return s.result.text.replace(' ', '')

    def judge(self, t, x, edge, slow, v=None):
        """1 when every syllable was heard and the take is clean; lower otherwise -> (mark, what was heard, what was wrong)"""
        from difflib import SequenceMatcher
        np, heard, secs, wrong = self.np, self.hear(x).lower(), len(x) / HZ, []
        base = lambda s: self.plain(''.join(c for c in HAN.findall(spoken(s)) if c != '儿'))
        a, b = self.target(t) or base(t), base(heard); q = SequenceMatcher(None, a, b, autojunk=False).ratio() if a else 1
        if q < 1 and len(a) == len(b) and all(x in self.any(c) for x, c in zip(a, (c for c in HAN.findall(heard) if c != '儿'))): q = 1   # 行 heard as 行: háng or xíng, either is that character
        if re.search('[a-z]', heard):                # the recogniser sometimes answers in pinyin letters: compare letter by letter
            q = SequenceMatcher(None, ''.join(a), ''.join(self.plain(heard.replace('儿', ''))), autojunk=False).ratio()
        if q < 1 and v and short(t) and len(HAN.findall(heard)) <= len(a):   # nothing extra was heard after it. A lone syllable is hard to recognise even when said well: let it be heard at the end of a line
            if v not in self.lead: self.lead[v] = np.concatenate([self.sentence(LEAD, v, False)[0], np.zeros(2900, np.float32)])
            line = self.hear(np.concatenate([self.lead[v], x])).lower()
            said = [c for c in HAN.findall(line) if c != '儿'][-len(a):]
            if ''.join(self.plain(line.replace('儿', ''))) == ''.join(base(LEAD) + a) or (line[:4] == LEAD[:4] and len(HAN.findall(line)) == len(line) and len(said) == len(a) and all(x in self.any(c) for x, c in zip(a, said))): q, heard = 1, heard + ' (in a line: ' + line + ')'
        if q < 1: wrong.append('heard')
        if odd(t, secs / (1 if not slow else 1.2 if short(t) else 1.35) - .1): q -= .3; wrong.append('length')
        if short(t):
            if edge > .1: q -= .2; wrong.append('cut')           # the cut went through sound: a clipped start or a neighbour's tail
            e = np.convolve(np.abs(x), np.ones(240) / 240, 'same') < .02 * np.abs(x).max(); gap = run = 0
            for z in e[1200:-2400]: run = run + 1 if z else 0; gap = max(gap, run)
            if gap / HZ > (.36 if slow else .28) + .25 * len(re.findall('[，、；：]', t)): q -= .2; wrong.append('gap')   # a silence inside one word: something extra got in
        return q, heard, wrong

# ---------------------------------------------------------------- real recordings: single words read by a person
# audio-cmn (github.com/hugolpz/audio-cmn, CC BY-SA 4.0): words read by Yue Tan, syllables by Chen Wang. A clip is used when two recognisers
# and the pitch track agree it is the course's reading of the word; it is trimmed and set to the same loudness as the other clips, nothing else.
EAR2 = 'csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17'
LETTER = {'b': 'bi', 'p': 'pi', 't': 'ti', 'd': 'di', 'i': 'ai', 'e': 'yi', 'tea': 'ti', 'go': 'gou', 'why': 'wai', 'hi': 'hai'}   # a lone syllable heard as an English letter
PARTS = {'的': ('有的', '别的', '是的'), '着': ('接着', '随着'), '得': ('觉得', '记得', '认得')}      # a particle the speaker read with a full tone: taken from the end of a word instead
hfile = lambda t, slow=False: 'h_' + master(t, slow)
GENTLE = .85   # Slow for a person's word: stretched this much by overlap-add (ffmpeg atempo). Measured on 40 words: no loss in predicted quality or in
               # harmonics-to-noise at .8 or .85, where the phase-vocoder kind (rubberband) lost a third of its score

def contour(x, hz=HZ):
    """Pitch of the voiced part, in semitones above 200 Hz, every 10 ms; frames tracked an octave low (creak) are dropped -> (pitch, creak met)."""
    import numpy as np, parselmouth
    f = parselmouth.Sound(x.astype(float), hz).to_pitch_ac(time_step=.01, pitch_floor=90, pitch_ceiling=500).selected_array['frequency']
    st = 12 * np.log2(f[f > 0] / 200); return st[st > -7], bool((st <= -7).sum() > 2)

def apart(x):
    """Without a breath, click or lip sound that stands apart from the word: from the first to the last stretch of sound within 22 dB of the loudest."""
    import numpy as np
    e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); on = e > e.max() * .01
    idx = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0])); parts = []
    for a, b in zip(idx[::2], idx[1::2]):
        if parts and a - parts[-1][1] < .05 * HZ: parts[-1][1] = b        # a gap under 50 ms is inside the word (a stop's closure)
        else: parts.append([a, b])
    strong = [p for p in parts if e[p[0]:p[1]].max() >= e.max() * .08]
    return x[max(0, strong[0][0] - 1000):strong[-1][1] + 2000]

def tone(c, creak):
    """1 to 4 from the shape of a lone syllable's pitch (this speaker: high is about 8, low about -1); 0 for short and level in the middle."""
    import numpy as np
    if len(c) < 8: return None
    k = max(2, len(c) // 4); s, e, lo, hi = c[:k].mean(), c[-k:].mean(), np.percentile(c, 5), np.percentile(c, 95)
    if hi >= 8 and hi - e >= 5 and np.argmax(c) < .6 * len(c): return 4
    if lo >= 5.5 and hi - lo <= 4.5: return 1
    if creak or lo <= -.5: return 3
    if e - s >= 1.5 or e - lo >= 3: return 2
    return 0

def human(src, out, *_):
    """SRC: a checkout of audio-cmn. Writes OUT/h_*.flac for every headword and tile it has that passes, and OUT/human.jsonl saying why each passed or not."""
    import numpy as np, sherpa_onnx, soundfile, librosa
    from huggingface_hub import hf_hub_download as get
    from pypinyin import pinyin, Style
    from pypinyin.contrib.tone_convert import to_tone3, to_normal
    st, count = Studio(out), collections.defaultdict(collections.Counter); readings(count)
    e2 = [f'{out}/ear2/{x}' if os.path.exists(f'{out}/ear2/{x}') else get(EAR2, x) for x in ('model.int8.onnx', 'tokens.txt')]
    ear2 = sherpa_onnx.OfflineRecognizer.from_sense_voice(model=e2[0], tokens=e2[1], num_threads=1, language='zh', use_itn=False)
    def dec(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(HZ), '-af', 'highpass=f=90', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)   # her voice never goes below 170 Hz; the room's rumble does
    def hear2(x):
        s = ear2.create_stream(); s.accept_waveform(HZ, np.concatenate([np.zeros(7200, np.float32), x, np.zeros(7200, np.float32)])); ear2.decode_stream(s)
        return re.sub('[^\u3400-\u9fffa-z]', '', s.result.text.lower())
    num = lambda r: [to_tone3(x, neutral_tone_with_five=True).replace('ü', 'v') for x in r]
    def same(t, heard):
        """the recogniser wrote characters that can be read the way the course reads this word"""
        want = st.target(t) or st.plain(''.join(HAN.findall(t))); got = [c for c in HAN.findall(heard) if c != '儿']
        return (len(got) == len(want) and all(w in st.any(c) for w, c in zip(want, got))) or (len(want) == 1 and LETTER.get(heard) == want[0])
    def feats(x): return librosa.feature.mfcc(y=x, sr=HZ, n_mfcc=13, hop_length=240)[1:]
    def far(a, b):
        d, _ = librosa.sequence.dtw(feats(a), feats(b), metric='euclidean'); return d[-1, -1] / (d.shape[0] + d.shape[1])
    def other(t, y, want, heard):
        """a lone character with a second reading made of other sounds (还 hái or huán): is the clip nearer to the other syllable, as Chen Wang reads it?"""
        base = {to_normal(r[0]) for r in count[t]}
        if len(base) < 2: return None
        ref = lambda s: st.level(dec(f)) if os.path.exists(f := f'{src}/64k/syllabs/cmn-{s}.mp3') else None
        mine = ref(want[0].replace('5', '1'))
        if mine is None: return None
        d0 = far(y, mine)
        for r in {num(r)[0] for r in count[t]}:                                        # only readings the course itself uses
            if to_normal(r) != to_normal(want[0]) and any(to_normal(r) in st.any(c) for c in HAN.findall(heard)) and (o := ref(r.replace('5', '1'))) is not None and far(y, o) < .9 * d0: return r
    def measure(x):
        fr = x[:len(x) // 480 * 480].reshape(-1, 480); db = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9); on = np.where(db > db.max() - 35)[0]
        quiet = np.r_[db[:on[0]], db[on[-1] + 1:]]
        return {'peak': round(float(np.abs(x).max()), 3), 'clipped': int((np.abs(x) > .985).sum()), 'snr': round(float(np.percentile(db[on[0]:on[-1] + 1], 90) - (np.median(quiet) if len(quiet) > 2 else -60)), 1)}
    def tail(t):
        """the last syllable of a word the speaker read, cut where the sound stops before it -> clip or None"""
        for w in PARTS.get(t, ()):
            if not os.path.exists(f := f'{src}/96k/hsk/cmn-{w}.mp3'): continue
            x = dec(f); e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); on = np.where(e > .03 * e.max())[0]; a, b = on[0], on[-1]
            lo = a + int(.35 * (b - a)); cut = lo + int(np.argmin(e[lo:a + int(.85 * (b - a))]))
            if e[cut] > .12 * min(e[a:cut].max(), e[cut:b].max()): continue            # no real stop between the syllables
            y = st.level(x[cut:]); c, creak = contour(y)
            if .12 < len(y) / HZ < .6 and tone(c, creak) in (0, 3, None) and same('这个词是' + t, st.hear(np.concatenate([st.sentence(LEAD, 'zf_002', False)[0], np.zeros(2900, np.float32), y]))): return y, w
        return None, None
    need = {t for t, (o, _) in plan().items() if o[1] in (0, 2) and len(HAN.findall(t)) == len(t)}
    old = {r['t']: r for r in map(json.loads, open(f'{out}/human.jsonl'))} if os.path.exists(f'{out}/human.jsonl') and 'again' not in sys.argv else {}
    log, kept, why = open(f'{out}/human.jsonl.new', 'w'), 0, collections.Counter()
    for t in sorted(need):
        f, r, y = f'{src}/96k/hsk/cmn-{t}.mp3', {'t': t}, None
        if t in old and ('no' in old[t]) != os.path.exists(f'{out}/{hfile(t)}'):       # decided on an earlier run (add `again` to decide afresh)
            r = old[t]; kept += 'no' not in r; why[r.get('no', '').split(',')[0][:30]] += 'no' in r; log.write(json.dumps(r, ensure_ascii=False) + '\n'); continue
        if os.path.exists(f) and len(x := dec(f)) > 2400:
            e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); bed = max(np.median(e[:2400]), np.median(e[-2400:])) / e.max()   # the room before and after the word
            r.update(measure(x)); y = st.level(x - x.mean(), min(.1, max(.015, 2.5 * bed))); z = st.level(apart(y))
            if len(z) < len(y) - 240 and st.hear(z) == st.hear(y): y, r['cut'] = z, round((len(y) - len(z)) / HZ, 2)     # nothing of the word went with it
            r['secs'] = round(len(y) / HZ, 2)
            q, r['heard'], wrong = st.judge(t, y, 0, False, 'zf_002'); r['heard2'] = hear2(y)
            usual = num(count[t].most_common(1)[0][0]) if count[t] else None
            fine = {int(num(a)[0][-1]) for a, n in count[t].items() if n == count[t].most_common(1)[0][1]} if len(t) == 1 else set()   # the tone of its usual reading
            if r['clipped'] > 3 or r['snr'] < 25: r['no'] = 'signal'
            elif 'heard' in wrong and not same(t, r['heard2']): r['no'] = 'not heard'
            elif len(t) == 1 and usual:
                c, creak = contour(y); k = r['tone'] = tone(c, creak); w = int(usual[0][-1]); r['voiced'] = round(len(c) / 100, 2)
                alt = {int(a[-1]): to_normal(a) for a in pinyin(t, heteronym=True, style=Style.TONE3, neutral_tone_with_five=True)[0]}
                alt.update({int(num(a)[0][-1]): to_normal(a[0]) for a in count[t]})
                if w == 5 and not (k == 0 and len(c) <= 36 and np.percentile(c, 95) <= 6.5) and alt.get(k) != to_normal(usual[0]): r['no'] = 'particle read with a full tone'
                elif w != 5 and k and k not in fine and k in alt and {k, w} != {2, 3}: r['no'] = f'read in tone {k}, the course mostly has {usual[0]}'   # 2 and 3: a rise that dips first and a low tone that rises last look alike here
                elif (o := [a for a in {to_normal(a[0]) for a in count[t]} - {to_normal(usual[0])} for c in HAN.findall(r['heard'].split(' (')[0] + r['heard2']) if a in st.any(c) and to_normal(usual[0]) not in st.any(c)]):
                    r['no'] = f'heard as {o[0]}, the course mostly has {usual[0]}'
                elif (o := other(t, y, usual, r['heard'].split(' (')[0] + r['heard2'])): r['no'] = f'nearer to {o} than to {usual[0]}'
        else: r['no'] = 'no recording'
        if r.get('no') and r['no'] != 'signal' and t in PARTS:
            y2, w = tail(t)
            if y2 is not None: y, r['from'], r['secs'] = y2, w, round(len(y2) / HZ, 2); del r['no']
        if 'no' in r:
            why[r['no'].split(',')[0][:30]] += 1
            if os.path.exists(f'{out}/{hfile(t)}'): os.remove(f'{out}/{hfile(t)}')
        else: soundfile.write(f'{out}/{hfile(t)}', y, HZ, format='FLAC', subtype='PCM_16'); kept += 1
        log.write(json.dumps(r, ensure_ascii=False) + '\n')
    log.close(); os.replace(f'{out}/human.jsonl.new', f'{out}/human.jsonl')
    print(kept, 'of', len(need), 'words and tiles have a real recording;', dict(why))
    slower(out, st)

def slower(out, st=None):
    """A gently slowed copy of each person-read headword (tiles are never played slowly), kept only if it is heard the same and stays as clean."""
    import numpy as np, parselmouth, soundfile
    st = st or Studio(out); made = 0
    hnr = lambda x: (lambda h: float(h[h > -100].mean()) if (h > -100).any() else 0)(parselmouth.Sound(x.astype(float), HZ).to_harmonicity().values)
    for t, (o, _) in plan().items():
        f, g = f'{out}/{hfile(t)}', f'{out}/{hfile(t, True)}'
        if o[1] or not os.path.exists(f): os.path.exists(g) and os.remove(g); continue
        x = soundfile.read(f, dtype='float32')[0]
        y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', f'atempo={GENTLE}', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
        if abs(len(y) / len(x) * GENTLE - 1) < .05 and st.hear(y) == st.hear(x) and hnr(y) > hnr(x) - 1.5: soundfile.write(g, y, HZ, format='FLAC', subtype='PCM_16'); made += 1
        elif os.path.exists(g): os.remove(g)
    print(made, 'of them also have a gently slowed copy')

FIRST = int(os.environ.get('FIRST', 1))   # units up to this one are recorded whole, at both speeds, before any later one
STAND = 'STAND' in os.environ              # record the lines of the designed voices too, for now, in the nearest of the four voices here; normal speed only
stand = lambda v: cast.F[0] if v in cast.WOMEN else cast.M[0]
def todo(out, k=0, of=1):
    """What still has to be recorded, in order: (order, slow, speaker, text)."""
    jobs = []; only = set(open(os.environ['LINES']).read().split('\n')) if 'LINES' in os.environ else None      # a file of sentences: just these
    for t, (o, v) in plan().items():
        if cast.h(t) % of != k or only and t not in only: continue
        if v not in PACE and STAND and not os.path.exists(f'{out}/q_{name(t)[:-3]}flac'): v = stand(v)   # until its own voice has said it, so that nothing is silent
        for slow in (0, 1)[:1 if o[1] == 2 or STAND else 2]:               # tiles are only ever played at normal speed
            if v not in PACE: continue                                    # a designed voice says it: tools/voice_cast.py
            if not os.path.exists(f'{out}/{master(t, slow)}'): jobs.append(((0 if o[0] <= FIRST else 1 + slow, o[0], o[1] + slow / 2), slow, v, t))
    return sorted(jobs)                                           # headwords and unit 1 in both speeds, then every line at normal speed, then slowly

def make(out, share='0/1'):
    import soundfile
    k, of = map(int, share.split('/')); os.makedirs(out, exist_ok=True); st = Studio(out)
    notes, failed, t0, secs, count = open(f'{out}/notes_{k}.jsonl', 'a'), set(), time.time(), 0, 0
    redo = set(open(f'{out}/redo.txt').read().split()) if os.path.exists(f'{out}/redo.txt') else set()
    def keep(t, slow, v, best):
        nonlocal secs, count
        q, x, heard, wrong, take = best; f = f'{out}/{master(t, slow)}'
        part = f'{f}.{os.getpid()}'; soundfile.write(part, x, HZ, format='FLAC', subtype='PCM_16'); os.replace(part, f); secs += len(x) / HZ; count += 1
        notes.write(json.dumps([master(t, slow), t, v, round(q, 2), heard, wrong, take, round(len(x) / HZ, 2), int(time.time())], ensure_ascii=False) + '\n')
    while jobs := [j for j in todo(out, k, of) if j[1:] not in failed]:        # the plan is read again each round: lines may have changed meanwhile
        for o, slow, v, t in jobs:
            if os.path.exists(f'{out}/{master(t, slow)}'): continue          # another worker got there first
            best, quick = None, short(t)
            for take in range(1 if master(t, slow) in redo else 0, 8 if quick else 4):
                try: x, edge = st.word(t, voices(v)[take], slow, take) if quick else st.sentence(t, v, slow, take)
                except Exception as e: print('error', t, e, flush=True); continue
                if len(x) < 1200: continue
                q, heard, wrong = st.judge(t, x, edge, slow, voices(v)[take] if quick else v)
                if not best or q > best[0]: best = (q, x, heard, wrong, take)
                if q >= .999: break
            if best: keep(t, slow, v, best)
            else: failed.add((slow, v, t))
            if count % 20 == 0: notes.flush(); print(f'{o} {count}/{len(jobs)}, {secs / 60:.1f} min recorded at {(time.time() - t0) / max(secs, 1):.2f} s per s', flush=True)
        notes.flush()
    print('ALL DONE', len(failed), 'failed', flush=True)

def notes(out):
    """The last note about each clip: file -> [file, text, speaker, mark, heard, wrong, take, seconds, when]."""
    seen = {}
    for f in sorted(os.listdir(out)):
        if f.startswith('notes_'):
            for l in open(f'{out}/{f}'):
                try: r = json.loads(l); r += [0] * (9 - len(r))
                except ValueError: continue
                if r[0] not in seen or r[8] >= seen[r[0]][8]: seen[r[0]] = r                 # the newest note wins
    return {f: r for f, r in seen.items() if os.path.exists(f'{out}/{f}')}

def check(out, fix=''):
    """List what was not heard word for word; with praat-parselmouth also short words whose pitch is unsteady. `check CLIPS redo` queues those for another take."""
    seen = notes(out); low = [r for r in seen.values() if r[3] < .999]; why = collections.Counter(w for r in low for w in r[5])
    print(len(seen), 'clips;', len(low), 'not perfect:', dict(why))
    for r in sorted(low, key=lambda r: r[3])[:400]: print(f'  {r[3]:.2f} {"slow" if r[0][0] == "s" else "    "} {r[1]} | {r[4]} | {" ".join(r[5])}')
    again = [r[0] for r in low if r[3] < .6 and short(r[1])]
    try: import parselmouth, soundfile
    except ImportError: parselmouth = None
    if parselmouth:
        rows = []
        for r in seen.values():
            if not short(r[1]): continue
            s = parselmouth.Sound(soundfile.read(f'{out}/{r[0]}')[0].astype(float), HZ)
            j = parselmouth.praat.call(parselmouth.praat.call(s, 'To PointProcess (periodic, cc)', 75, 500), 'Get jitter (local)', 0, 0, .0001, .02, 1.3) * 100
            h = s.to_harmonicity().values; rows.append((j, float(h[h > -100].mean()) if (h > -100).any() else 0, r))
        if rows:
            js = sorted(x[0] for x in rows if x[0] == x[0]); hs = sorted(x[1] for x in rows)
            print(f'{len(rows)} short clips: jitter median {js[len(js) // 2]:.2f}% 95th {js[len(js) * 95 // 100]:.2f}%; harmonics median {hs[len(hs) // 2]:.1f} dB 5th {hs[len(hs) // 20]:.1f} dB')
            rough = [x for x in rows if x[0] > UNSTEADY[0] and x[1] < UNSTEADY[1]]
            for j, h, r in sorted(rough, key=lambda x: -x[0])[:200]: print(f'  jitter {j:.1f}% harmonics {h:.1f} dB {r[1]}')
            again += [x[2][0] for x in rough]
    if fix == 'redo':
        done = set(open(f'{out}/redo.txt').read().split()) if os.path.exists(f'{out}/redo.txt') else set(); new = [f for f in dict.fromkeys(again) if f not in done]
        with open(f'{out}/redo.txt', 'a') as f: f.write(''.join(x + '\n' for x in new))
        for x in new: os.remove(f'{out}/{x}')
        print(len(new), 'queued for another take: run make again')
UNSTEADY = (4.0, 11.0)  # more jitter (%) than this together with fewer harmonics (dB) than this: creaky or wobbling (usual: 1.9%, 16 dB)

# Words and normal speed keep 32 kbps, which loses nothing we could measure below 7.5 kHz. Slow sentences, the larger half and the less played,
# are 24 kbps at 16 kHz with the low-pass at 7 kHz: about a quarter of the energy between 4 and 7 kHz is lost, the recogniser hears them the same.
FINE, LEAN = ('n32', ['-ar', '24000', '-b:a', '32k']), ('s24', ['-ar', '16000', '-cutoff', '7000', '-b:a', '24k'])
def mp3(out, f, lean=False):
    """A clip as MP3 frames that can be joined end to end; made once and kept beside the master. The same master always gives the same bytes."""
    tag, how = LEAN if lean else FINE; m = f'{out}/mp3-{tag}/{f[:-4]}mp3'
    if not os.path.exists(m) or os.path.getmtime(m) < os.path.getmtime(f'{out}/{f}'):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/{f}', '-ac', '1', '-c:a', 'libmp3lame', '-compression_level', '0', *how,
                        '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', '-fflags', '+bitexact', '-f', 'mp3', f'{m}.{os.getpid()}'], check=True)
        os.replace(f'{m}.{os.getpid()}', m)
    return open(m, 'rb').read()

def published():
    """What the published course (the last commit) speaks, and its clips: (texts, {theme: {pack: [(text, bytes), ...]}}). Lessons that are
    live keep their sound while the shared data is being rewritten: pack never drops a clip the published data still speaks."""
    import tempfile
    global R
    here, texts, clips = R, set(), {}
    show = lambda f: subprocess.run(['git', '-C', here, 'show', 'HEAD:' + f], capture_output=True, check=True)   # not R: it points at the copy below
    try:
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(f'git -C "{R}" archive HEAD data | tar -x -C "{d}"', shell=True, check=True); R = d + '/'
            texts = {t for *_, t, _ in lines()}; texts |= {'~' + t for t in texts}
            for n in range(17):
                for name, rows in json.load(open(f'{d}/data/voice{n}.json')).items():
                    raw, at = show(f'voice/{name}.mp3').stdout, 0
                    for r in rows:
                        if r[0] in texts and len(raw[at:at + r[1]]) == r[1] > 0: clips.setdefault(n, {}).setdefault(name, []).append((r, raw[at:at + r[1]]))
                        at += r[1]
    except Exception as e: print('no published course to compare with:', e)
    finally: R = here
    return texts, clips

def pack(out, old=''):
    """Each chapter's file holds its lines at normal speed, then the same lines spoken slowly (indexed as '~' + text).
    OLD: a folder of earlier clips, used for a sentence or a tile (never a headword) that has no new clip yet."""
    from concurrent.futures import ThreadPoolExecutor
    os.makedirs(R + 'voice', exist_ok=True)
    for tag, _ in (FINE, LEAN): os.makedirs(f'{out}/mp3-{tag}', exist_ok=True)
    rows, used, lacking, kind = collections.defaultdict(dict), collections.defaultdict(set), set(), {t: o[1] for t, (o, _) in plan().items()}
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
    have = set(os.listdir(out)) - {f for f, r in notes(out).items() if f[:2] == 's_' and short(r[1]) and r[3] < .999}   # a slow word that wasn't heard right is left out
    def write(f, b):
        if not os.path.exists(f) or open(f, 'rb').read() != b: open(f, 'wb').write(b)                                  # an unchanged file is not touched
    def clip(t, slow=False):
        if 'q_' + name(t)[:-3] + 'flac' in have and kind[t] not in (0, 2):              # one of the twelve chosen voices
            f = ('qs_' if slow else 'q_') + name(t)[:-3] + 'flac'; return mp3(out, f, slow) if f in have else None
        if hfile(t) in have: return mp3(out, hfile(t, slow)) if hfile(t, slow) in have else None   # read by a person; with no slowed copy the player repeats it as it is
        if master(t, slow) in have: return mp3(out, master(t, slow), slow and not short(t))
        if not slow and old and kind[t] and os.path.exists(f'{old}/{name(t)}'): borrowed.add(t); return open(f'{old}/{name(t)}', 'rb').read()   # never for a headword
    index, size, borrowed, slow = collections.defaultdict(dict), 0, set(), 0
    live, kept = published()[1], 0
    with ThreadPoolExecutor(3) as pool:
        for (n, p), ts in rows.items():
            a = [(t, b) for t, b in zip(ts, pool.map(clip, ts)) if b or lacking.add(t)]
            b = [('~' + t, b) for t, b in zip(ts, pool.map(lambda t: clip(t, True), ts)) if b]
            mine, flag = {t for t, _ in a + b}, {t: 1 for t in ts if hfile(t) in have}
            for r, x in live.get(n, {}).pop(p, []):                                   # still spoken by the published course, no longer by the shared data
                if r[0] not in mine: (b if r[0][0] == '~' else a).append((r[0], x)); flag[r[0]] = len(r) > 2; kept += 1
            write(f'{R}voice/{p}.mp3', b''.join(x[1] for x in a + b))
            index[n][p] = [[t, len(x)] + [1] * bool(flag.get(t)) for t, x in a + b]; size += sum(len(x) for _, x in a + b); slow += len(b)
    for n, ps in live.items():                                                        # a whole file the shared data no longer has
        for p, rs in ps.items():
            rs.sort(key=lambda z: z[0][0][0] == '~'); write(f'{R}voice/{p}.mp3', b''.join(x for _, x in rs)); index[n][p] = [r for r, _ in rs]; kept += len(rs)
    if os.path.exists(f := f'{out}/two.json'):                                       # characters with two readings: tools/voice_two.py
        two = [(k, mp3(out, g)) for k, g in sorted(json.load(open(f)).items())]
        write(f'{R}voice/two.mp3', b''.join(b for _, b in two)); index[0]['two'] = [[k, len(b), 1] for k, b in two]
    empty = [(p, r[0]) for x in index.values() for p, rs in x.items() for r in rs if r[1] < 500]
    if empty: raise SystemExit(f'{len(empty)} clips with nothing in them, nothing published: {empty[:9]}')
    for n in range(17): write(f'{R}data/voice{n}.json', json.dumps(index[n], ensure_ascii=False, separators=(',', ':')).encode())
    print(kept, 'clips kept for lines only the published course still speaks')
    big = max(os.path.getsize(f'{R}voice/{p}.mp3') for _, p in rows)
    people = len({r[0] for x in index.values() for rs in x.values() for r in rs if len(r) > 2})
    print(f'{sum(len(r) for x in index.values() for r in x.values())} clips ({slow} of them slow, {people} words read by a person) in {len(rows)} files, {size / 1e6:.0f} MB, largest {big / 1e6:.1f} MB; '
          f'{len(borrowed)} sentences and tiles still in the old voice; {len(lacking)} lines have no clip yet')

def lacking(upto='16'):
    """what the published index has no recording for, theme by theme, up to one"""
    have = {r[0] for n in range(17) for v in json.load(open(f'{R}data/voice{n}.json')).values() for r in v if r[1] > 500}; none = [t for t, (o, _) in plan().items() if o[0] <= int(upto) and t not in have]
    print(len(none), 'lines without a voice', none[:5])

if __name__ == '__main__': {'lacking': lacking, 'make': make, 'check': check, 'pack': pack, 'human': human, 'slower': slower}[sys.argv[1]](*sys.argv[2:])
