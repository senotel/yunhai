#!/usr/bin/env python3
"""Compile content/*.json into data/*.json: adds pinyin for every token and a tap dictionary."""
import csv, glob, json, os, re, collections
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from readings import rule, tidy
from pypinyin import pinyin, Style

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
norm = lambda w: re.sub(r'[0-9（(].*$', '', w)
hsk = list(csv.DictReader(open('content/hsk2026.tsv', encoding='utf-8'), delimiter='\t'))
readings = collections.defaultdict(set)
for r in hsk:
    readings[norm(r['word'])].add(r['pinyin'].replace(' ', ''))
extra = json.load(open('content/extra.json', encoding='utf-8'))      # names and fixed readings
gloss = json.load(open('content/gloss.json', encoding='utf-8'))      # CC-CEDICT subset
cedict = json.load(open('content/readings.json', encoding='utf-8'))
han = re.compile(r'[\u3400-\u9fff]')
used = collections.Counter()
loose = collections.defaultdict(lambda: collections.defaultdict(list))  # guessed readings, for --review

def sentence(raw, en, key=None, reading=None):
    toks = raw.split()
    whole = pinyin([t for t in toks], style=Style.TONE, heteronym=False, errors=lambda x: list(x))
    out, pos = [], 0
    for t in toks:
        n = len(t)
        chars = [c[0] for c in whole[pos:pos + n]]
        pos += n
        if not han.search(t): out.append(''); continue
        used[t] += 1
        if t == key: out.append(reading)
        elif (fix := extra['context'].get(' '.join(toks[max(0, len(out) - 2):len(out) + 3]), {}).get(t)): out.append(fix)
        elif (r := rule(toks, len(out))): out.append(r); loose[t][r].append(' '.join(toks[max(0, len(out) - 4):len(out) + 3]))
        elif t in extra['pinyin']: out.append(extra['pinyin'][t])
        elif len(t) > 1 and len(readings.get(t, ())) == 1: out.append(next(iter(readings[t])))
        elif t in cedict: out.append(tidy(t, cedict[t]))
        else:
            i = len(out)
            out.append(tidy(t, ''.join(chars)))
            loose[t][out[-1]].append(' '.join(toks[max(0, i - 3):i + 3]))
    s = {'t': toks, 'p': out, 'e': en}
    if key: s['i'] = toks.index(key)
    return s

plain = lambda xs: [{'s': sentence(x['s'], x['e']), **({'w': x['w']} if 'w' in x else {})} for x in xs]
words, outline = [], []
os.makedirs('data', exist_ok=True)
for n in range(1, 17):
    src = json.load(open(f'content/theme{n}.json', encoding='utf-8'))
    keys = {w['k']: w for w in json.load(open('content/words.json', encoding='utf-8'))[str(n)]}
    units, out = [], []
    for ui, u in enumerate(src['units'], 1):
        ls, ol = [], []
        for li, l in enumerate(u['lessons'], 1):
            lid = f't{n}-u{ui}-l{li}'
            for w in l['words']:
                m = keys[w['k']]
                words.append({'k': w['k'], 'w': m['word'], 'p': m['pinyin'], 'pos': m['pos'], 'g': w['g'], 'x': w['x'],
                              's': sentence(w['s'], w['e'], m['word'], m['pinyin'].replace(' ', '')), 'l': lid, 'th': n})
            g = l['grammar']
            ls.append({'id': lid, 'en': l['en'], 'zh': l['zh'], 'words': [w['k'] for w in l['words']],
                       'grammar': {'p': g['p'], 'n': g['n'], 'ex': [x['s'] for x in plain(g['ex'])]},
                       'dialogue': plain(l['dialogue']), 'qs': l['qs']})
            ol.append({'id': lid, 'en': l['en'], 'zh': l['zh'], 'n': len(l['words'])})
        st = u['story']; sid = f't{n}-u{ui}-story'
        units.append({'en': u['en'], 'zh': u['zh'], 'lessons': ls,
                      'story': {'id': sid, 'en': st['en'], 'zh': st['zh'], 'p': [x['s'] for x in plain(st['p'])], 'qs': st['qs']}})
        out.append({'en': u['en'], 'zh': u['zh'], 'lessons': ol, 'story': {'id': sid, 'en': st['en'], 'zh': st['zh']}})
    names = json.load(open('content/themes.json', encoding='utf-8'))[n - 1]
    dump = lambda o, f: json.dump(o, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    dump({'units': units}, f'data/theme{n}.json')
    outline.append({'n': n, **names, 'units': out})
dump(words, 'data/words.json')
dump(outline, 'data/outline.json')
own = {w['w'] for w in words}
def look(t):
    if t in extra['gloss']: return extra['gloss'][t]
    if t in gloss: return gloss[t]
    # longest known pieces, so compounds and reduplications still explain themselves
    parts, i = [], 0
    while i < len(t):
        for j in range(len(t), i, -1):
            if j - i < len(t) and t[i:j] in gloss: parts.append(t[i:j] + ': ' + gloss[t[i:j]].split(';')[0]); i = j; break
        else: i += 1
    return ' · '.join(dict.fromkeys(parts))
d = {t: look(t) for t in used if t not in own}
dump(d, 'data/dict.json')
print(len(words), 'words;', len(d), 'dictionary entries; no gloss:', [t for t, g in d.items() if not g][:60])
assert len(words) == 1600 and len({w['k'] for w in words}) == 1600

if '--review' in sys.argv:
    for t, rs in sorted(loose.items()):
        for r, cs in rs.items(): print(t, r, len(cs), '|', ' / '.join(cs))
