"""The score of the opening film (js/opening.js): original music, written here note by note and played by plucked strings, a bowed pad, a low drum
and wind, all made from arithmetic. The spoken lines are laid in at the film's own marks.   python3 tools/opening_score.py CLIPS   -> sfx/opening.mp3
CLIPS holds v0.flac .. v4.flac, one for each line of VOICES in js/opening.js."""
import sys, os, re, subprocess, numpy as np, soundfile as sf
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; SR = 44100; J = open(R + 'js/opening.js', encoding='utf-8').read()
AT = {k: float(v) for k, v in re.findall(r'(\w+): ([\d.]+)', re.search(r'export const AT = \{(.*?)\}', J)[1])}
CUES = [float(x) for x in re.findall(r"\[([\d.]+), '", re.search(r'export const VOICES = \[(.*?)\];', J)[1])]
END = AT['end'] + 7; N = int(END * SR); rnd = np.random.default_rng(8); dry = np.zeros((N, 2)); wet = np.zeros((N, 2)); t = lambda d: np.arange(int(d * SR)) / SR
M = lambda n: 440 * 2 ** ((n - 69) / 12)
def put(x, at, gain=1, pan=0, send=.35):
    i = int(at * SR); x = x[:max(0, N - i)]; s = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * gain * 1.414 if x.ndim == 1 else x * gain
    dry[i:i + len(s)] += s; wet[i:i + len(s)] += s * send
def lp(x, f):                                                      # a gentle one-pole low pass
    from scipy.signal import lfilter; a = np.exp(-2 * np.pi * f / SR); return lfilter([1 - a], [1, -a], x, axis=0)
def pluck(n, d=3.2, soft=.5, bend=0):
    """A silk string: Karplus-Strong with a softened attack, a body of two resonances, and the slide a player's left hand gives."""
    from scipy.signal import lfilter; f = M(n); P = SR / f; L = int(P); fr = P - L; k = int(d * SR); x = np.zeros(k); b = rnd.uniform(-1, 1, L); b = lp(b, 1500 + 5200 * (1 - soft)); b -= b.mean(); x[:L] = b
    g = .9985 - .0006 * max(0, n - 60) / 12; a = np.zeros(L + 3); a[0] = 1; a[L] = -g * (1 - fr) * .5; a[L + 1] = -g * .5; a[L + 2] = -g * fr * .5; y = lfilter([1], a, x)
    if bend: q = np.arange(k) + bend * np.sin(2 * np.pi * 5.2 * np.arange(k) / SR) * np.clip((np.arange(k) / SR - .25) * 2, 0, 1) * 9; y = np.interp(q, np.arange(k), y)
    y *= np.exp(-np.arange(k) / SR * .7) * np.minimum(1, np.arange(k) / 60); return y / (np.abs(y).max() + 1e-9)
def pad(ns, d, a=2.2, r=2.6, bright=900):
    """Many slightly different strings, bowed: slow to come, slow to go."""
    T = t(d + r); out = np.zeros((len(T), 2)); env = np.clip(T / a, 0, 1) ** 1.6 * np.clip((d + r - T) / r, 0, 1) ** 1.5
    for n in ns:
        for v in range(5):
            f = M(n) * 2 ** (rnd.normal(0, 5) / 1200); ph = 2 * np.pi * f * T + .5 * np.sin(2 * np.pi * (.1 + .08 * v) * T + v) + rnd.uniform(0, 6); w = sum(np.sin(ph * h) / h ** 1.7 for h in range(1, 7)); p = rnd.uniform(-.8, .8); out[:, 0] += w * (1 - p); out[:, 1] += w * (1 + p)
    return lp(out, bright) * env[:, None] / (len(ns) * 5)
def drum(d=2.4, f=58): T = t(d); return np.sin(2 * np.pi * (f * T + 26 * (1 - np.exp(-T * 26)) / 26)) * np.exp(-T * 2.6) + lp(rnd.normal(0, 1, len(T)), 260) * np.exp(-T * 22) * .9
def wind(d, lo=300, hi=900): T = t(d); x = np.stack([lp(rnd.normal(0, 1, len(T)), hi) - lp(rnd.normal(0, 1, len(T)), lo) * .4 for _ in 'lr'], 1); return x * (np.sin(np.pi * T / d) ** 1.4 * (.75 + .25 * np.sin(2 * np.pi * .23 * T)))[:, None]
def bell(n, d=5): T = t(d); f = M(n); return sum(np.sin(2 * np.pi * f * h * T) * np.exp(-T * (1 + h * .8)) * a for h, a in ((1, 1), (2.01, .4), (3.02, .22), (5.4, .07))) * np.minimum(1, T * 300)
phrase = lambda at, step, ns, gain=.3, soft=.5, pan=0, **k: [put(pluck(n, soft=soft, **k), at + i * step, gain * (1 - .1 * (i % 2)), pan + .25 * np.sin(i), .5) for i, n in enumerate(ns) if n]
# D major with five notes: D E F# A B. The four notes of the film's theme are A B D F#: they ask in the first scene and are answered in the last.
h, c, tb, rd, ik, md, rs = (AT[k] for k in ('hello', 'city', 'table', 'road', 'ink', 'mind', 'rise'))
# hello: the dark, one low note, wind; the string answers the voice
put(pad([38, 45], 10, 3, 4, 380), 0, .55); put(wind(11, 200, 500), 0, .5, 0, .3); put(bell(81), .7, .035, .2, .9); phrase(3.1, .62, [69, 71, 74, 78], .26, .6, bend=.4)
# city: windows come on, one note each, faster and faster
put(pad([50, 57, 62, 66], 5.6, 2, 2.4, 800), c - .6, .55); put(pad([47, 54, 62, 66], 5.4, 1.6, 2.6, 900), c + 5.4, .55); at = c + 1.2; i = 0; line = [74, 78, 81, 76, 78, 86, 83, 81, 78, 74, 76, 81, 83, 86, 90, 88, 86, 83, 81, 78]
while at < c + 10.4: put(pluck(line[i % 20], 2, .25), at, .085 + .05 * (i % 4 == 0), .8 * np.sin(i * 2.1), .7); at += max(.2, .62 - i * .022); i += 1
phrase(c + 2.2, 1.24, [62, 66, 69, 71, 74, 71], .26, .55, -.15, bend=.3); put(wind(3.4, 500, 2600), tb - 3, .5, 0, .5)
# table: warm, close, unhurried; the tune people hum when they cook
put(drum(), tb + .1, .5, 0, .3); put(pad([43, 55, 59, 62], 5.6, 1.4, 2, 750), tb, .6); put(pad([45, 57, 61, 64], 5.4, 1.2, 2.4, 800), tb + 6, .58)
phrase(tb + 4.9, .46, [67, 71, 74, 71, 69, 67, 0, 64, 66, 67, 69, 0, 71, 69], .27, .62, .1, bend=.35); phrase(tb + .7, .92, [43, 50, 55, 59], .22, .8, -.3)
for q in range(12): put(pluck([55, 59, 62, 59][q % 4], 1.6, .8), tb + 5 + q * .46, .08, -.4, .4)
# road: a pulse under it like wheels, and room to breathe
put(pad([50, 57, 62, 69], 6, 1.4, 2, 1100), rd, .62); put(pad([47, 57, 62, 66], 5.6, 1.2, 2.4, 1200), rd + 6, .6); [put(drum(1.1, 62), rd + 1 + q * .92, .16 + .05 * (q % 2 == 0), 0, .2) for q in range(11)]
for q in range(44): put(pluck([50, 57, 62, 66, 69, 66, 62, 57][q % 8] + (0 if q < 24 else (-3 if q % 8 == 0 else 0)), 1.5, .55), rd + 1 + q * .23, .075 + .03 * (q % 4 == 0), .5 * np.sin(q), .4)
phrase(rd + 6.2, .69, [74, 78, 81, 83, 81, 78, 76, 74], .25, .45, .1, bend=.4); put(wind(12, 300, 1100), rd, .3, 0, .4)
# ink: almost nothing. A brush, a string, silence between
put(pad([50, 57], 10, 3, 3, 420), ik + .4, .42)
for z, n in zip((.3, 1.05, 1.8), (62, 69, 74)): put(wind(.75, 1600, 5200), ik + z, .16, .2, .2); put(pluck(n, 3.4, .7, .4), ik + z + .2, .28, 0, .7)
for z, n in zip((4.7, 5.2, 5.7), (69, 74, 78)): put(bell(n + 12, 4), ik + z + .6, .05, .3, 1); put(pluck(n, 3, .5), ik + z + .6, .2, -.1, .7)
# mind: the moon. The question again, one voice, high and slow
put(pad([43, 50, 59, 66], 9, 2.6, 2.4, 620), md + .4, .5); phrase(md + 1.6, .8, [69, 71, 74], .22, .7, 0, bend=.4); put(bell(90, 6), md + 4.7, .05, .2, 1); phrase(md + 6, .7, [78, 76, 74], .17, .7, .2)
# rise: wind, a breath, and the clouds open
put(wind(5.4, 260, 1500), rs - 1.2, 1.05, 0, .5); put(pad([45, 52, 57, 64], 3.2, 2.4, 1, 900), rs - .6, .55); o = rs + 2.9
put(drum(3.4, 50), o, .95, 0, .5); put(drum(3, 50), o + .01, .4, .3, .5); put(pad([38, 50, 57, 62, 66, 69, 74], 6.5, .5, 5.5, 2300), o, .95); put(bell(86, 7), o, .07, .3, 1); put(bell(93, 7), o + .06, .04, -.3, 1)
phrase(o + .1, .085, [50, 57, 62, 66, 69, 74, 78, 81, 86], .2, .3, 0); phrase(o + 1.2, .5, [69, 71, 74, 78, 81], .3, .4, 0, bend=.35); phrase(o + 4.6, .62, [74, 81, 86], .16, .5, .2)
# one large room for everything
from scipy.signal import fftconvolve
T = t(4.2); ir = np.stack([lp(rnd.normal(0, 1, len(T)), 4200) * np.exp(-T * 1.55) * np.clip(T / .025, 0, 1) for _ in 'lr'], 1); ir /= np.sqrt((ir ** 2).sum(0)); mixd = dry + .62 * np.stack([fftconvolve(wet[:, j], ir[:, j])[:N] for j in (0, 1)], 1)
# the voices stand in front: the music steps back for them, and they get a little of the same room
duck = np.ones(N); vs = np.zeros((N, 2))
for i, at in enumerate(CUES):
    x, hz = sf.read(f'{sys.argv[1]}/v{i}.flac'); x = np.interp(np.arange(int(len(x) * SR / hz)) * hz / SR, np.arange(len(x)), x); x = x / np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) * .15; a = int(at * SR); vs[a:a + len(x)] += x[:, None]; e = np.clip(np.minimum((np.arange(N) / SR - at + .35) / .3, (at + len(x) / SR + .6 - np.arange(N) / SR) / .6), 0, 1); duck *= 1 - .5 * e
vs += .16 * np.stack([fftconvolve(vs[:, j], ir[:, j])[:N] for j in (0, 1)], 1); mixd = mixd / np.sqrt(np.mean(mixd[int(o * SR):int((o + 3) * SR)] ** 2)) * .17; y = mixd * duck[:, None] + vs; y = np.tanh(y * 1.05); y[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))[:, None] ** 1.5; y *= .89 / np.abs(y).max()
sf.write('/tmp/opening.wav', y, SR); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '/tmp/opening.wav', '-c:a', 'libmp3lame', '-b:a', '112k', '-ar', '44100', R + 'sfx/opening.mp3'], check=True)
part = lambda a, b: 20 * np.log10(np.sqrt(np.mean(y[int(a * SR):int(b * SR)] ** 2)) + 1e-9); ks = list(AT); print({k: round(part(AT[k], AT[ks[i + 1]]), 1) for i, k in enumerate(ks[:-1])}, 'dB;', os.path.getsize(R + 'sfx/opening.mp3') // 1024, 'KB', 'peak', round(float(np.abs(y).max()), 2))
