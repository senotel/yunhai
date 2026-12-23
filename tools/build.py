#!/usr/bin/env python3
"""Compile content/*.json into data/*.json: adds pinyin for every token and a tap dictionary."""
import csv, json, os, re, collections, unicodedata, io, base64, functools, concurrent.futures, urllib.request
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from readings import rule, tidy
from PIL import Image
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

seg = lambda x: sentence(x['s'], x['e'])
here = set()
words, outline, art, strokes, seen = [], [], set(), {}, set()
PACKS = os.environ.get('POMRON_PACKS', 'packs')   # unpacked npm packages, see README
# Photographs come from Pexels (free licence). content/photos/theme{n}.json holds each photo's number and focal point, and the picture-practice sentences written for it.
SHOTS, PHOTOS = f'{PACKS}/shots/', os.environ.get('POMRON_PHOTOS', 'content/photos')
os.makedirs(SHOTS, exist_ok=True)
urls = json.load(open(PHOTOS + '/sources.json', encoding='utf-8')) if os.path.exists(PHOTOS + '/sources.json') else {}
@functools.lru_cache(None)
def photo(i):
    f = f'{SHOTS}{i}.jpg'
    if not os.path.exists(f):
        r = urllib.request.Request(urls[str(i)]['url'] + '?auto=compress&cs=tinysrgb&w=1200', headers={'User-Agent': 'Mozilla/5.0'})
        with open(f + '.part', 'wb') as o: o.write(urllib.request.urlopen(r, timeout=60).read())
        os.replace(f + '.part', f)
    return Image.open(f).convert('RGB')
def crop(im, focus, ratio):
    """The largest cut of the given shape, held around the focal point."""
    (w, h), (x, y) = im.size, (int(v) / 100 for v in focus.split())
    cw, ch = (w, w / ratio) if w / h < ratio else (h * ratio, h)
    l, t = min(max(w * x - cw / 2, 0), w - cw), min(max(h * y - ch / 2, 0), h - ch)
    return im.crop((round(l), round(t), round(l + cw), round(t + ch)))
def pack(im, w, h, q):
    b = io.BytesIO(); im.resize((w, h), Image.LANCZOS).save(b, 'WEBP', quality=q, method=5); return base64.b64encode(b.getvalue()).decode()
def shot(p):
    """A picture in a lesson: its number, and the colour that holds its place until it has loaded."""
    here.add((p['p'], p['f'])); art.add(p['p'])
    return {'p': p['p'], 'c': '#%02x%02x%02x' % crop(photo(p['p']), p['f'], 1.5).resize((1, 1), Image.BOX).getpixel((0, 0))}
# Learn characters: a meaning part plus a sound part, from Make Me a Hanzi
parts = {}
for l in open(f'{PACKS}/mmh/dictionary.txt', encoding='utf-8'):
    x = json.loads(l); parts[x['character']] = x
bare = lambda p: ''.join(c for c in unicodedata.normalize('NFD', p) if not unicodedata.combining(c))
final = lambda p: re.sub(r'^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])', '', bare(p))
def split_char(c):
    e = parts.get(c, {}).get('etymology') or {}
    a, b = e.get('semantic'), e.get('phonetic')
    if e.get('type') != 'pictophonetic' or not e.get('hint') or not a or not b or a == b or not parts.get(b, {}).get('pinyin'): return None
    # both parts must be visible in the simplified character, and be shapes a learner's font can show
    d = parts[c].get('decomposition', '')
    if a not in d or b not in d or len(d) != 3 or not os.path.exists(f'{PACKS}/hz/package/{b}.json'): return None
    return {'a': a, 'ag': e['hint'].split(',')[0].strip(), 'b': b, 'bp': parts[b]['pinyin'][0]}
taken, kin = set(), collections.defaultdict(list)
def characters(ks, ink):
    found = []
    for k in ks:
        w = byk[k]
        for ch, p in zip(w, pinyin(w, style=Style.TONE)):
            s = split_char(ch)
            if not s or ch in taken or ch in [f[1]['c'] for f in found] or not os.path.exists(f'{PACKS}/hz/package/{ch}.json'): continue
            # the closer the sound part is to the real reading, the more the pattern helps
            score = 2 * (final(p[0]) == final(s['bp'])) + (bare(p[0])[0] == bare(s['bp'])[0]) + (len(kin[s['b']]) > 1)
            if score == 0 or score == 1 and bare(p[0])[0] != bare(s['bp'])[0]: continue
            found.append((score, {'c': ch, 'p': p[0], 'k': k, 'w': w, **s,
                                  'kin': [x for x in kin[s['b']] if x['c'] != ch and final(x['p']) == final(p[0])][:4]}))
    best = [f[1] for f in sorted(found, key=lambda f: -f[0])[:4]]
    for x in best:
        taken.add(x['c'])
        if x['c'] not in ink: d = json.load(open(f"{PACKS}/hz/package/{x['c']}.json", encoding='utf-8')); ink[x['c']] = {'strokes': d['strokes'], 'medians': d['medians']}
    return best
# short conversations, situations and notes: the practice steps are built from these
def practice(n, i, halves):
    f = f'content/chats/theme{n}.json'
    if not os.path.exists(f): return {'chats': [], 'says': [], 'notes': []}
    u = json.load(open(f, encoding='utf-8'))['units'][i]
    uses = lambda *ss: [k for h in halves for k in h if any(byk[k] in s.split() for s in ss)]
    chats = []
    for j, c in enumerate(u['chats']):
        chats.append({'a': seg({'s': c['a'], 'e': c['ae']}), 'b': seg({'s': c['b'], 'e': c['be']}),
                      'x': [seg({'s': x, 'e': ''}) for x in c['x']], 'q': c['q'], 'o': c['o'], 'h': j // 4, 'w': uses(c['a'], c['b'])})
    return {'chats': chats,
            'says': [{'t': seg({'s': c['t'], 'e': c['e']}), 'o': [seg({'s': x, 'e': e}) for x, e in zip(c['o'], c['oe'])], 'h': j // 2, 'w': uses(c['t'], c['o'][0])} for j, c in enumerate(u['says'])],
            'notes': [{'s': seg(c), 'q': seg({'s': c['q'], 'e': c['qe']}), 'a': c['a'], 'h': j // 2, 'w': uses(c['s'], c['q'])} for j, c in enumerate(u['notes'])]}
# a character and the pieces it is built from, two at most
tidym = lambda d: '; '.join(x.strip() for x in re.split('[;,]', re.sub(r'\(.*?\)', '', d or '')) if x.strip())[:44].rsplit(';', 1)[0] if len(d or '') > 44 else (d or '')
def tree(ch):
    x = parts.get(ch)
    if not x: return None
    d, top = x.get('decomposition', ''), []
    def read(i):
        if i >= len(d): return i, None
        if d[i] in '⿲⿳': n = 3
        elif '⿰' <= d[i] <= '⿻': n = 2
        else: return i + 1, d[i]
        i += 1
        for _ in range(n): i, _x = read(i)
        return i, ''
    if d and '⿰' <= d[0] <= '⿻':
        i, n = 1, 3 if d[0] in '⿲⿳' else 2
        for _ in range(n): i, c = read(i); top.append(c)
    ok = top and all(c and c != '？' and parts.get(c, {}).get('definition') for c in top)
    return {'p': (x['pinyin'] or [''])[0], 'm': tidym(x.get('definition')), **({'b': [[c, (parts[c]['pinyin'] or [''])[0], tidym(parts[c]['definition'])] for c in top]} if ok else {})}
dump = lambda o, f: json.dump(o, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
os.makedirs('data', exist_ok=True); os.makedirs('art', exist_ok=True)
need, leads = {}, []
names = json.load(open('content/themes.json', encoding='utf-8'))
allkeys = json.load(open('content/words.json', encoding='utf-8'))
byk = {w['k']: w['word'] for ws in allkeys.values() for w in ws}
for w in dict.fromkeys(byk.values()):
    for ch in w:
        s = split_char(ch)
        if s and ch not in [x['c'] for x in kin[s['b']]]: kin[s['b']].append({'c': ch, 'w': w, 'p': ' '.join(x[0] for x in pinyin(ch, style=Style.TONE))})
for n in range(1, 17):
    src = json.load(open(f'content/theme{n}.json', encoding='utf-8'))['units']
    more = json.load(open(f'content/units/theme{n}.json', encoding='utf-8'))['units']
    keys = {w['k']: w for w in allkeys[str(n)]}
    units, out, ink = [], [], {}
    here.clear()
    shots = json.load(open(f'{PHOTOS}/theme{n}.json', encoding='utf-8'))
    for i, u in enumerate(more):
        uid, old = f't{n}u{i + 1}', src[i // 2]['lessons'][i % 2 * 2:i % 2 * 2 + 2]
        ls, dl = [], []
        for l in old:
            c = (len(l['words']) + 1) // 2
            for half, part in enumerate((l['words'][:c], l['words'][c:])):
                for w in part:
                    m = keys[w['k']]
                    words.append({'k': w['k'], 'w': m['word'], 'p': m['pinyin'], 'pos': m['pos'], 'g': w['g'], 'x': w['x'], 'xp': [' '.join(sentence(x, '')['p']) for x in w['x']],
                                  's': sentence(w['s'], w['e'], m['word'], m['pinyin'].replace(' ', '')), 'u': uid, 'th': n})
                    for ch in m['word']:
                        f = f'{PACKS}/hz/package/{ch}.json'
                        if ch not in seen and os.path.exists(f):
                            seen.add(ch); d = json.load(open(f, encoding='utf-8')); ink[ch] = {'strokes': d['strokes'], 'medians': d['medians']}
                g = l['grammar']
                ls.append({'words': [w['k'] for w in part], 'grammar': {'p': g['p'], 'n': g['n'], 'ex': [seg(x) for x in g['ex']]} if half else None})
            who = list(dict.fromkeys(x['w'] for x in l['dialogue']))
            dl.append({'en': l['en'], 'zh': l['zh'], 'l': [{'w': x['w'], 's': seg(x)} for x in l['dialogue']], 'qs': l['qs']})
        st = u['story']
        halves = [[w['k'] for w in l['words']] for l in old]
        pr = practice(n, i, halves)
        # these lessons branch off the path once the second pit stop is behind you
        chars = characters([w['k'] for l in old for w in l['words']], ink) if n > 1 or i > 1 else []
        ph = shots[uid]; leads.append(ph['lead'])
        units.append({'id': uid, 'lead': {'en': u['lead']['en'], 'pic': shot(ph['lead'])}, 'lessons': ls,
                      'pics': [[{'pic': shot(p), 's': seg(p), 'hint': p['hint']} for p in row] for row in ph['pics']],
                      'talks': [{'t': t['t'], 'b': t['b'], 'ex': [{'s': seg(x), 'ok': x['ok']} for x in t['ex']], 'q': t['q']} for t in u['talks']],
                      'dialogues': dl, **pr, 'chars': chars, 'story': {'en': st['en'], 'zh': st['zh'], 'pic': shot(ph['story']), 'p': [seg(x) for x in st['p']], 'qs': st['qs']}})
        out.append({'id': uid, 'en': u['en'], 'zh': u['zh'], 'pic': ph['lead']['p'], 'n': sum(len(l['words']) for l in ls),
                    'story': st['en'], 'c': ''.join(x['c'] for x in chars), 'talks': [t['t'] for t in u['talks']]})
    dump({'units': units}, f'data/theme{n}.json')
    # the back of each flash card: a second sentence and how its characters are built
    lines = [s for u in units for s in [x[y] for x in u['chats'] for y in 'ba'] + [x['s'] for x in u['notes']] + [x['s'] for d in u['dialogues'] for x in d['l']] + [s for l in u['lessons'] if l['grammar'] for s in l['grammar']['ex']] + u['story']['p']]
    second = {}
    for w in words:
        if w['th'] != n: continue
        s = next((s for s in lines if w['w'] in s['t'] and s['t'] != w['s']['t']), None)
        if s: j = s['t'].index(w['w']); second[w['k']] = {**s, 'i': j, 'p': s['p'][:j] + [w['s']['p'][w['s']['i']]] + s['p'][j + 1:]}
    dump({'s': second, 'c': {c: t for c in dict.fromkeys(''.join(w['w'] for w in words if w['th'] == n)) if (t := tree(c))}}, f'data/more{n}.json')
    need[n] = set(here)
    dump(ink, f'data/strokes{n}.json')
    outline.append({'n': n, 'pic': shots[shots['cover']]['lead']['p'], **names[n - 1], 'units': out})
# pictures travel in packs: small squares of each unit's opening photo for the home screen, and one pack per theme for its lessons
jobs = [(k, p, f) for k, fs in need.items() for p, f in sorted(fs)] + [('core', p['p'], p['f']) for p in leads]
def fit(j): k, p, f = j; return pack(crop(photo(p), f, 1), 192, 192, 78) if k == 'core' else pack(crop(photo(p), f, 1.5), 840, 560, 62)
with concurrent.futures.ThreadPoolExecutor(4) as ex: done = list(ex.map(fit, jobs))
for k in ['core', *need]: dump({str(p): d for (x, p, _), d in zip(jobs, done) if x == k}, f'art/{k}.json')
dump(words, 'data/words.json')
dump(outline, 'data/outline.json')
print(len(art), 'pictures;', len(seen), 'characters with strokes')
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
