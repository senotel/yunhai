#!/usr/bin/env python3
"""Cut a small CC-CEDICT subset covering the words used in content/. Usage: make_gloss.py cedict.json
(cedict.json is the krmanik/cedict-json shape: {"data": {word: [{"p","pn","d"}]}})"""
import glob, json, re, sys, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
data = json.load(open(sys.argv[1], encoding='utf-8'))['data']
want = set()
def walk(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == 's' and isinstance(v, str): want.update(v.split())
            else: walk(v)
    elif isinstance(o, list): [walk(x) for x in o]
for f in glob.glob('content/theme*.json') + glob.glob('content/units/*.json'): walk(json.load(open(f, encoding='utf-8'))) if f != 'content/themes.json' else None
for t in list(want):
    if t not in data: want.update(t[i:j] for i in range(len(t)) for j in range(i + 1, len(t) + 1))
bad = re.compile(r'^(surname|variant of|old variant|used in|see |CL:|abbr\.|Kangxi|\(old\)|erhua variant)', re.I)
out = {}
for t in want:
    es = data.get(t)
    if not es: continue
    ds = [d for e in sorted(es, key=lambda e: e['p'][:1].isupper()) for d in e['d']]
    good = [d for d in ds if not bad.match(d)] or ds
    good = [re.sub(r'\[[^\]]*\]', '', re.sub(r'\S+\|', '', d)) for d in good]
    out[t] = '; '.join(good[:3])[:140]
json.dump(out, open('content/gloss.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
# readings for multi-character words that CC-CEDICT gives only one reading (ignoring proper nouns)
read = {}
for t in sorted(want):
    ps = {e['p'].replace(' ', '') for e in data.get(t, []) if not e['p'][:1].isupper()} or {e['p'].replace(' ', '') for e in data.get(t, [])}
    if len(t) > 1 and len(ps) == 1: read[t] = ps.pop()
json.dump(read, open('content/readings.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(out), len(read))
