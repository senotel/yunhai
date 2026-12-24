"""Trains the small pitch-to-tone network the speaking check uses beside its listening model, and writes js/speech-tone.js.

  python3 tools/speech_tone.py out.js words.json lines.json [...]

Each input holds the clips of tuning speakers only, with 17 pitch numbers per syllable as js/speech-dsp.js contour() gives them:
[{ key, s: [{ t: tone, m: [the listening model's five tone chances], x: [17 numbers] | null }] }].
Syllables whose labelled tone the listening model finds very unlikely are left out: most of those are labelling mistakes.
"""
import json, sys, warnings
import numpy as np
from sklearn.neural_network import MLPClassifier
warnings.filterwarnings('ignore')

X, y = [], []
for f in sys.argv[2:]:
    for r in json.load(open(f)):
        for s in r['s']:
            t = s['said']
            if s['x'] and s['m'][t - 1] > -1.2: X.append(s['x']); y.append(t)
X = np.array(X) / 5; y = np.array(y)
rng = np.random.default_rng(1)
# the line's middle pitch is a guess when a line is one or two syllables: move it about, so that shape counts for more than height
shift = rng.normal(0, .25, len(X)); X2 = X.copy(); X2[:, :10] += shift[:, None]
c = MLPClassifier((40,), alpha=.02, max_iter=250, early_stopping=True, n_iter_no_change=15, random_state=1).fit(np.vstack([X, X2]), np.concatenate([y, y]))
print(len(y), 'syllables; fitted', (c.predict(X) == y).mean().round(3))
row = lambda a: '[' + ','.join(f'{v:.3g}'.replace('0.', '.', 1) if abs(v) < 1 else f'{v:.3g}' for v in a) + ']'
(w1, w2), (b1, b2) = c.coefs_, c.intercepts_
open(sys.argv[1], 'w').write(f'''// Which tone a syllable's pitch looks like. A network of 40 small units, made by tools/speech_tone.py from people's recordings
// (AISHELL-3, Apache 2.0, and Shtooka words, CC BY-SA 4.0); the numbers are what it learned. See docs/speech.md.
const A = [{",".join(row(r) for r in w1.T)}], a = {row(b1)}, B = [{",".join(row(r) for r in w2.T)}], b = {row(b2)};
// the 17 numbers of contour() -> how likely tones 1 to 5 are (logarithms)
export function tones(x) {{
  const h = A.map((w, i) => Math.max(0, w.reduce((s, v, j) => s + v * x[j] / 5, a[i]))), o = B.map((w, i) => w.reduce((s, v, j) => s + v * h[j], b[i]));
  const m = Math.max(...o), z = o.reduce((s, v) => s + Math.exp(v - m), 0);
  return o.map(v => Math.log(Math.exp(v - m) / z + 1e-4));
}}
''')
