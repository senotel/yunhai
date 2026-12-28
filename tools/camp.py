"""Base Camp, Summit's HSK 1: content/camp.json -> data/camp.json, the strokes and pictures its made chapters need, and its recordings.

  python3 tools/camp.py                      the course (POMRON_PACKS: the unpacked packages, see README)
  python3 tools/camp.py lines                the sentences to record, one a line
  python3 tools/camp.py voice CLIPS SYLLABS  voice/camp.mp3 and data/voice17.json. CLIPS: q_*.flac (tools/voice_cast.py); SYLLABS: audio-cmn's syllables

A chapter's stops are lists of steps in a short form: "word 你", "listen 你 好" (the answer first, then what it is confused with), "order th"
(a line's name), "tone ma3 23" (the tones to choose from), "show one", "scene meet". Every word used must belong to this chapter or one before it.
"""
import csv, json, os, re, subprocess, sys, unicodedata
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
C = json.load(open(R + 'content/camp.json', encoding='utf-8')); HAN = re.compile('[\u4e00-\u9fff]+')
ROWS = {r['word']: r for r in csv.DictReader(open(R + 'content/hsk2026.tsv', encoding='utf-8'), delimiter='\t') if r['level'] == '1'}
MARK = {'a': 'āáǎà', 'e': 'ēéěè', 'i': 'īíǐì', 'o': 'ōóǒò', 'u': 'ūúǔù'}
def marked(s, n):
    """ma, 3 -> mǎ"""
    v = next((c for c in 'ae' if c in s), 'o' if 'ou' in s else [c for c in s if c in 'aeiou'][-1]); return s.replace(v, MARK[v][n - 1], 1)
tones = lambda c: sorted({(q.split()[1].rstrip('1234'), n) for t in c['stops'] for q in t[3] if q[:5] in ('tone ', 'tune ', 'duel ') for n in range(1, 5)} | {('ma', n) for n in range(1, 5)})   # all four of a syllable: they can be compared
made = [c for c in C['chapters'] if 'stops' in c]
listed = [w for c in C['chapters'] for w in c['words']]
assert sorted(listed) == sorted(ROWS), 'every HSK 1 word stands in exactly one chapter'
key = lambda w: 'b:' + w
NAMES = {'林月': 'Lín Yuè', '林森': 'Lín Sēn'}                       # people of the course: both characters of their names are in the introduction
G = {w: m for c in made for w, m in c['g'].items()}                    # meanings: a stop may call back any word met so far

def sentence(row, known, i=None):
    t = row[0].split(' '); bad = [x for x in t if HAN.search(x) and x not in known and x not in NAMES]; assert not bad, f'{row[0]}: {bad} not taught yet'
    return {'t': t, 'p': [ROWS[x]['pinyin'] if x in ROWS else NAMES.get(x, '') for x in t], 'e': row[1], **({'i': i} if i is not None else {})}

def chapter(c, n):
    known = {w for d in C['chapters'][:n + 1] for w in d['words']}; L = {k: sentence(v, known) for k, v in c['lines'].items()}; g = c['g']
    pic = lambda k: dict(zip('pc', C['pics'][k])); words, pics = [], []
    for w in c['words']:
        s = c['s'][w]; x = sentence(s, known, s[2]); assert x['t'][s[2]] == w
        words.append({'k': key(w), 'w': w, 'p': ROWS[w]['pinyin'], 'pos': ROWS[w]['pos'], 'g': g[w], 'x': [], 'xp': [], 's': x, 'u': f'b{n + 1}', 'own': True, 'camp': True})
        if len(s) > 3: pics.append({'pic': pic(s[3]), 's': x, 'hint': x['e'], 'w': w})
    def has(line): return next(key(x) for x in sorted((x for x in L[line]['t'] if x in g), key=lambda x: (-len(x), x == '你')))
    seen = []
    def step(q):
        a, *r = q.split(' ')
        if a in ('listen', 'gist', 'pairs', 'spell'): assert all(x in known for x in r), q
        if a == 'word': seen.append(r[0]); return {'type': 'word', 'k': key(r[0]), 'first': 1, 'bare': len(r[0]) == 1 and r[0] in '你好我'}
        if a == 'meaning':
            assert r[0] in known, q; o = [x for x in seen if x != r[0]][-3:] or [x for x in c['words'] if x != r[0]][:3]; o += [x for x in c['words'] if x != r[0] and x not in o][:3 - len(o)]
            return {'type': a, 'k': key(r[0]), 'opts': [G[x] for x in [r[0], *o]]}
        if a == 'listen': return {'type': a, 'k': key(r[0]), 'opts': r}
        if a == 'pairs': ks = [key(x) for x in r]; return {'type': a, 'ks': ks[:5], 'right': ks[:5], 'see': 0, 'more': [{'ks': (ks[5:] + ks)[:5] if len(ks) > 5 else ks, 'right': (ks[5:] + ks)[:5] if len(ks) > 5 else ks, 'mode': 'wm'}]}
        if a == 'order': s = L[r[0]]; t = [x for x in s['t'] if HAN.search(x)]; return {'type': a, 'k': has(r[0]), 's': s, 'tiles': t + [x for x in seen or c['words'] if x not in t and not any(x in y or y in x for y in t)][-2:]}
        if a in ('speak', 'speak2'): return {'type': 'speak', 'k': key(r[0]), 's': L[r[1]], 'pass': 2 if a == 'speak2' else 1}
        if a == 'write': return {'type': a, 'k': key(r[0]), 'c': r[0][0], 'all': 1, 'stage': 'word'} if r[1] == 'all' else {'type': a, 'k': key(r[0]), 'c': r[1], 'stage': 'first'} if r[-1] == 'once' else [{'type': a, 'k': key(r[0]), 'c': r[1], 'stage': s} for s in ('trace', 'fade', 'memory')]
        if a == 'spell': ks = list(r[0]); more = [x for w in c['words'] for x in w if x not in ks]; return {'type': a, 'k': key(r[0]), 'keys': ks + list(dict.fromkeys(more))[:7 - len(ks)]}
        if a == 'gist': return {'type': a, 'of': key(r[0]), 'k': key(r[0]), 'dir': 'en', 'opts': [key(x) for x in r]}
        if a == 'tone': return {'type': a, 's': marked(r[0][:-1], int(r[0][-1])), 'n': int(r[0][-1]), 'of': [int(x) for x in (r[1] if len(r) > 1 else '1234')], 'all': [marked(r[0][:-1], i) for i in range(1, 5)]}
        if a == 'duel': return {'type': a, 's': [marked(r[0], 2), marked(r[0], 3)]}
        if a == 'do': assert r[0] in c['acts'], q; return {'type': a, 'n': r[0]}
        if a in ('slot', 'name'): assert r[0] in c['slots'], q; return {'type': a, 'n': r[0]}
        if a in ('show', 'scene'): assert r[0] in c[a + 's'], q; return {'type': a, 'n': r[0]}
        if a in ('whole', 'snap', 'swap', 'after'):                       # the end of the introduction: one sentence (js/sentence.js)
            x = c['wonders'][r[0]]; return {'type': a, 'n': r[0], **({'tiles': [t[0] for t in x['t']]} if a == 'snap' else {'opts': x['o']} if a == 'after' else {})}
        if a in ('turn', 'two', 'fuse', 'same', 'sky'): assert r[0] in c['wonders'], q; return {'type': a, 'n': r[0], **({'opts': c['wonders'][r[0]]['o']} if a == 'two' else {})}
        if a in ('goal', 'begin'): return {'type': a}
        if a == 'arrive': assert r[0] in c['places'], q; return {'type': a, 'n': r[0]}
        if a == 'tune': return {'type': a, 's': marked(r[0][:-1], int(r[0][-1])), 'n': int(r[0][-1])}
        raise SystemExit('no such step: ' + q)
    stops = []
    for j, (t, ic, job, qs) in enumerate(c['stops']):
        q = [y for x in qs for y in (lambda s: s if isinstance(s, list) else [s])(step(x))]; stops.append({'n': f'z{j + bool(n)}', 'type': 'camp', 't': t, 'ic': ic, 'job': job, 'q': q})
    # 我 叫 _ 。: the place that is left open
    py = lambda x: '' if x == '_' or not HAN.search(x) else ROWS[x]['pinyin'] if x in ROWS else NAMES[x]
    rows = lambda s: [['' if x == '_' else x, py(x)] for x in s.split(' ')]
    slots = {k: {**v, 'q': rows(v['q']), 'a': rows(v['a']), 'qe': next(x['e'] for x in L.values() if x['t'] == v['q'].split(' ')), 'qs': v['q'].replace(' ', ''), 'o': [[w, py(w), L[l]['e'], ''.join(L[l]['t'])] for l, w in (o.split(' ') for o in v['o'])]} for k, v in c.get('slots', {}).items()}
    scenes = {k: {'q': v['q'], 'art': v['art'], 'a': L[v['a']] if 'a' in v else None, 'o': [L[x] if isinstance(x, str) else {**L[x[0]], 'why': x[1]} for x in v['o']]} for k, v in c['scenes'].items()}
    ink = {}
    for x in {s['c'] for t in stops for s in t['q'] if s['type'] == 'write'} | {x for t in stops for s in t['q'] if s['type'] == 'write' and s.get('all') for x in s['k'][2:]}:
        d = json.load(open(f"{os.environ.get('POMRON_PACKS', 'packs')}/hz/package/{x}.json", encoding='utf-8')); ink[x] = {'strokes': d['strokes'], 'medians': d['medians']}
    return {'zh': c['zh'], 'pic': pic(c['pic']), 'words': words, 'pics': [pics], 'shows': c['shows'], 'wonders': c['wonders'], 'places': c['places'], 'acts': c.get('acts', {}), 'slots': slots, 'scenes': scenes, 'stops': stops, 'ink': ink, 'lines': L}

def spoken():
    """Every sentence that is said, in the course's order."""
    out = {}
    for n, c in enumerate(C['chapters']):
        if 'stops' not in c: continue
        d = chapter(c, n)
        for s in [w['s'] for w in d['words']] + list(d['lines'].values()): out.setdefault(''.join(s['t']))
        for v in d['shows'].values():
            for z, *_ in v['i']:
                if z in ('您好', '老师好'): out.setdefault(z + '！')
    return list(out)

def build():
    ch = [{'en': c['en'], 'u': c['u'], 'n': len(c['words']), 'w': c['words'], **(chapter(c, i) if 'stops' in c else {})} for i, c in enumerate(C['chapters'])]
    json.dump({'units': C['units'], 'names': NAMES, 'chapters': ch}, open(R + 'data/camp.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    want, art = {str(C['pics'][k][0]) for c in made for k in [c['pic'], *[s[3] for s in c['s'].values() if len(s) > 3], ]}, {}
    for n in range(1, 17):                                                  # the photographs the rest of the course already carries
        for k, b in json.load(open(R + f'art/{n}.json')).items():
            if k in want and k not in art: art[k] = b
    assert not want - set(art), want - set(art)
    import base64, io
    from PIL import Image, ImageOps
    for k in list(art):
        o = io.BytesIO(); ImageOps.fit(Image.open(io.BytesIO(base64.b64decode(art[k]))).convert('RGB'), (96, 96)).save(o, 'WEBP', quality=60, method=6); art['s' + k] = base64.b64encode(o.getvalue()).decode()
    json.dump(art, open(R + 'art/camp.json', 'w'), separators=(',', ':'))
    print(len(ch), 'chapters,', len(made), 'made;', os.path.getsize(R + 'data/camp.json') // 1024, 'KB; pictures', os.path.getsize(R + 'art/camp.json') // 1024, 'KB')

def heard(c):
    """What the introduction says: its characters, what they join into, and one verb with everyone."""
    for v in c['wonders'].values():
        if 'c' in v: yield v['c']
        for x in v.get('add', []): yield x[2]
        for x in v.get('t', []): yield x[0]                               # the sentence at the end: its pieces, itself, and what can stand in it
        for x in v.get('of', []) if 'stay' in v else []: yield x[0]; yield x[2]
        if 's' in v: yield v['s']; yield from v.get('also', [])
        if 'v' in v: yield from (i[0] + v['v'][0] for i in v['i'])
    for v in c.get('slots', {}).values():
        if v.get('me'): yield v['a'].split('_')[0].replace(' ', '')

def words_said():
    """Every word, character and lone tone that a step can say on its own, in the course's order."""
    out = {}
    for n, c in enumerate(C['chapters']):
        if 'stops' not in c: continue
        d = chapter(c, n)
        for w in d['words']: out.setdefault(w['w'])
        for x in heard(c): out.setdefault(x)
        for v in d['shows'].values():
            for z, p, *_ in v['i']: out.setdefault(p if v.get('as') == 'tones' else z + '！' if z.endswith('好') and z != '好' else z)
        for x in sorted(tones(c)): out.setdefault(marked(*x))
    return list(out)

def voice(clips):
    """One pack, one person: CLIPS/rows.json lists [text, file, ...]; '~' + text is the slow copy. Everything a step can say must be there."""
    sys.path.insert(0, R + 'tools'); import voice as V
    rows = {r[0]: r[1] for r in json.load(open(f'{clips}/rows.json', encoding='utf-8'))}; gone = [t for t in [*spoken(), *words_said()] if t not in rows]; assert not gone, f'not recorded: {gone}'
    allr = [(t, V.mp3(clips, f)) for t, f in sorted(rows.items(), key=lambda r: r[0][0] == '~')]
    open(R + 'voice/camp.mp3', 'wb').write(b''.join(r[1] for r in allr))
    json.dump({'camp': [[t, len(b)] for t, b in allr]}, open(R + 'data/voice17.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(allr), 'clips', os.path.getsize(R + 'voice/camp.mp3') // 1024, 'KB')

if __name__ == '__main__': {'build': build, 'lines': lambda: print('\n'.join(spoken())), 'voice': voice}[sys.argv[1] if len(sys.argv) > 1 else 'build'](*sys.argv[2:])
