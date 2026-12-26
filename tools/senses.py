"""Which meaning a word has in a sentence.
content/senses.json holds two things.
  words: {word: [sense, ...]}. A sense is a short gloss, or [reading, gloss] when the word is read differently in that sense.
         The place in the list is the sense's number, from 1: never reorder a list, add new senses at the end.
  in:    {sentence: "想3 在1"}: the sense of every word in it that has more than one, in order. The sentence is the key
         (its words with spaces between, as in content/), so it can move anywhere in the course and keep its senses.
A sentence that is not listed, or a word that has gained a second sense since, gets a guess: the sense the word has in the
listed sentences with the same neighbours. A guess is never silent: the build prints it, and tests/senses.test.js fails until
someone has read the sentence and written the answer down: `python3 tools/senses.py > open.txt` lists every open one with its
guesses, read and correct open.txt, then `python3 tools/senses.py save open.txt` puts it in the file. Build again afterwards."""
import json, collections, functools, sys
SRC = 'content/senses.json'
data = json.load(open(SRC, encoding='utf-8'))
WORDS = {w: [(None, s) if isinstance(s, str) else tuple(s) for s in ([ss] if isinstance(ss, str) else ss)] for w, ss in data['words'].items()}
flat = {k.replace(' ', ''): v for k, v in data['in'].items()}
split = lambda v: [(x.rstrip('0123456789'), int(x[len(x.rstrip('0123456789')):])) for x in v.split()]
guessed = {}

@functools.cache
def around():
    near = collections.defaultdict(collections.Counter)
    for k, v in data['in'].items():
        ts, ids = k.split(), collections.defaultdict(list)
        for w, n in split(v): ids[w].append(n)
        for i, t in enumerate(ts):
            if ids.get(t):
                n, a, b = ids[t].pop(0), ts[i - 1] if i else '', ts[i + 1] if i + 1 < len(ts) else ''
                for key in ((a, t, b), (a, t, None), (None, t, b), (None, t, None)): near[key][n] += 1
    return near

def guess(ts, i):
    a, b, t, near = ts[i - 1] if i else '', ts[i + 1] if i + 1 < len(ts) else '', ts[i], around()
    if (a, t, b) in near: return near[a, t, b].most_common(1)[0][0]
    both = near[a, t, None] + near[None, t, b] or near[None, t, None]
    return both.most_common(1)[0][0] if both else 1

def senses(ts):
    """The sense number of each word; 0 for punctuation and for words with one meaning."""
    text, known = ' '.join(ts), collections.defaultdict(list)
    for w, n in split(data['in'].get(text) or flat.get(text.replace(' ', ''), '')): known[w].append(n)
    out, open_ = [], False
    for i, t in enumerate(ts):
        if len(WORDS.get(t, ())) < 2: out.append(0); continue
        if known[t]: out.append(known[t].pop(0))
        else: out.append(guess(ts, i)); open_ = True
    if open_: guessed[text] = ' '.join(f'{t}{n}' for t, n in zip(ts, out) if n)
    return out

def usual(t, p):
    """The sense the app assumes when a sentence says nothing: the first one with this reading (js/core.js, senseOf())."""
    return next((n for n, (r, _) in enumerate(WORDS[t], 1) if r in (None, p)), 1)

def save(new):
    """Add or replace sentences; the file keeps one per line."""
    J = lambda o: json.dumps(o, ensure_ascii=False)
    for k, v in new.items():
        want = [t for t in k.split() if len(WORDS.get(t, ())) > 1]
        assert [t for t, _ in split(v)] == want and all(1 <= n <= len(WORDS[t]) for t, n in split(v)), (k, v, want)
        data['in'][k] = v
    with open(SRC, 'w', encoding='utf-8') as f:
        f.write('{"words": {\n' + ',\n'.join(J(k) + ': ' + J(v) for k, v in data['words'].items()) + '\n},\n"in": {\n' + ',\n'.join(J(k) + ': ' + J(v) for k, v in data['in'].items()) + '\n}}\n')

if __name__ == '__main__' and sys.argv[1:2] == ['save']:
    save({k: v for l in open(sys.argv[2], encoding='utf-8') if l.startswith('"') for k, v in json.loads('{' + l.strip().rstrip(',') + '}').items()})
elif __name__ == '__main__':
    import glob
    def walk(o):
        if isinstance(o, dict):
            if isinstance(o.get('t'), list) and isinstance(o.get('p'), list): senses(o['t'])
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    for f in glob.glob('data/theme*.json') + glob.glob('data/more*.json') + ['data/words.json', 'data/grammar.json']: walk(json.load(open(f, encoding='utf-8')))
    for k, v in guessed.items(): print(json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ',')
    print(len(guessed), 'sentences to read', file=sys.stderr)
