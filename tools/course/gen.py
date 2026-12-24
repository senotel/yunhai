#!/usr/bin/env python3
"""Builds content/plan.json from the present course data and meta.py. Run from the repo root."""
import os, tempfile
import json, csv, re, unicodedata, random, sys, itertools, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from meta import META, UNITS, CAST, NARRATOR
random.seed(5)
W = {w['k']: w for w in json.load(open('data/words.json'))}
rows = list(csv.DictReader(open('content/hsk2026.tsv'), delimiter='\t'))
l5 = [r for r in rows if r['level'] == '5']
old_chars = set(c for r in rows if r['level'] in '1234' for c in re.sub(r'[0-9（(].*$', '', r['word']))
# official number of each key: by entry, else by word + pinyin
byentry = {r['entry']: r for r in l5}
def official(w):
    if w['k'] in byentry: return int(byentry[w['k']]['index'])
    c = [r for r in l5 if r['word'] == w['w'] and r['pinyin'].replace(' ', '') == w['p'].replace(' ', '')]
    assert len(c) == 1, (w['k'], c)
    return int(c[0]['index'])
flat = lambda p: re.sub(r"[\u0300-\u036f\s’'·-]", '', unicodedata.normalize('NFD', p)).lower()
SMALL = set('to a an the of be in on at for and or with by as one sth sb so not is it up out from into that this very also usage sb sth somebody something'.split())
def bits(g):
    return {x for x in re.split(r"[^a-z']+", re.sub(r'\(.*?\)', '', g.lower())) if len(x) > 1 and x not in SMALL}
def alike(a, b):
    A, B = bits(a), bits(b)
    return a == b or len(A & B) > min(len(A), len(B)) / 2
def why(a, b):
    """Why two words must not be new in the same stop, or None."""
    if set(a['w']) & set(b['w']): return 'shared character'
    if flat(a['p']) == flat(b['p']): return 'same sound'
    if alike(a['g'], b['g']): return 'close meaning'
    return None

O = json.load(open('data/outline.json'))
chapters, order = [], []
for t in range(1, 17):
    d = json.load(open(f'data/theme{t}.json'))
    ph = json.load(open(f'content/photos/theme{t}.json'))
    for u in d['units']:
        chapters.append(dict(id=u['id'], unit=t, old=[list(l['words']) for l in u['lessons']], data=u, photos=ph[u['id']]))
# a word moved to a sibling chapter because its own has five words sharing one character
MOVES = {'代表': ('t15u2', 't15u5')}
for k, (a, b) in MOVES.items():
    for c in chapters:
        if c['id'] == a:
            for l in c['old']:
                if k in l: l.remove(k)
        if c['id'] == b: c['old'][3].append(k)

def split(ch):
    ws = [k for l in ch['old'] for k in l]; n = len(ws)
    conf = {(a, b): why(W[a], W[b]) for a in ws for b in ws if a != b}
    cur = {k: i for i, l in enumerate(ch['old']) for k in l}
    lo, hi = n // 4, -(-n // 4)
    def cost(asg):
        c = 0
        for a, b in itertools.combinations(ws, 2):
            if conf[a, b]:
                if asg[a] == asg[b]: c += 1000
        sizes = collections.Counter(asg.values())
        for i in range(4): c += 2 * max(0, lo - sizes[i], sizes[i] - hi) + 1000 * max(0, 3 - sizes[i], sizes[i] - 6)
        c += sum((6 if asg[k] // 2 != cur[k] // 2 else .5) for k in ws if asg[k] != cur[k])
        return c
    best, bc = dict(cur), cost(cur)
    for rs in range(8):
        asg = dict(cur) if rs == 0 else {k: random.randrange(4) for k in ws}
        c = cost(asg)
        for it in range(6000):
            a = random.choice(ws); old = asg[a]
            if random.random() < .5:
                b = random.choice(ws); asg[a], asg[b] = asg[b], asg[a]; c2 = cost(asg)
                if c2 <= c: c = c2
                else: asg[a], asg[b] = asg[b], asg[a]
            else:
                asg[a] = random.randrange(4); c2 = cost(asg)
                if c2 <= c: c = c2
                else: asg[a] = old
        if c < bc: best, bc = dict(asg), c
    groups = [[k for k in ws if best[k] == i] for i in range(4)]
    left = [(a, b, conf[a, b]) for g in groups for a, b in itertools.combinations(g, 2) if conf[a, b]]
    return groups, left, sum(1 for k in ws if best[k] != cur[k])

seen_chars = set(old_chars)
plan_ch, moved_total, leftover = [], 0, []
allwords = {}
for gi, ch in enumerate(chapters):
    groups, left, moved = split(ch); moved_total += moved
    if left: leftover.append((ch['id'], left))
    u = ch['data']; m = META[ch['id']]
    stops_words = []
    for i, g in enumerate(groups):
        new_for = {}
        for k in g:
            new_for[k] = [c for c in W[k]['w'] if c not in seen_chars]
        hand = next((k for k in g if new_for[k]), g[0])
        for k in g:
            seen_chars.update(W[k]['w'])
            allwords[k] = dict(k=k, w=W[k]['w'], pinyin=W[k]['p'], pos=W[k]['pos'], sense=W[k]['g'], official=official(W[k]), chapter=ch['id'], stop=f"{ch['id']}.l{i+1}", new_chars=''.join(new_for[k]))
        stops_words.append((g, hand))
    ch.update(groups=groups, hands=[h for _, h in stops_words], moved=moved, g=gi)

print('moved within chapters', moved_total, 'chapters with leftover same-stop twins', len(leftover), file=sys.stderr)
for x in leftover: print('  ', x, file=sys.stderr)
print('new characters in course', sum(len(w['new_chars']) for w in allwords.values()), file=sys.stderr)
json.dump(dict(chapters=[{k: c[k] for k in ('id', 'unit', 'groups', 'hands', 'moved', 'g')} for c in chapters], words=allwords), open(os.path.join(tempfile.gettempdir(), 'yunhai-split.json'), 'w'), ensure_ascii=False)
