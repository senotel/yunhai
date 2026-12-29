#!/usr/bin/env python3
"""Compile content/*.json into data/*.json: adds pinyin for every token and a tap dictionary."""
import csv, json, os, re, collections, unicodedata, io, base64, functools, concurrent.futures, urllib.request
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from readings import rule, tidy
from senses import senses, usual, WORDS, guessed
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

def sentence(raw, en, key=None, reading=None, lone=False):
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
    if lone: return s   # a list of words, not a sentence: nothing says which sense is meant
    # what each word means here (content/senses.json), and with it how it is read. m: only the words whose meaning is not the usual one
    said = {}
    for i, n in enumerate(senses(toks)):
        if not n: continue
        if (r := WORDS[toks[i]][n - 1][0]): out[i] = r
        if n != usual(toks[i], out[i]): said[i] = n
    if said: s['m'] = said
    return s

seg = lambda x: sentence(x['s'], x['e'])
here = set()
words, outline, art, strokes, seen = [], [], set(), {}, set()
PACKS = os.environ.get('POMRON_PACKS', 'packs')   # unpacked npm packages, see README
# Photographs come from Pexels (free licence). content/photos/theme{n}.json holds each photo's number and focal point, and the picture-practice sentences written for it.
SHOTS, PHOTOS = f'{PACKS}/shots/', 'content/photos'
os.makedirs(SHOTS, exist_ok=True)
urls = json.load(open(PHOTOS + '/sources.json', encoding='utf-8')) if os.path.exists(PHOTOS + '/sources.json') else {}
@functools.lru_cache(8)   # a decoded photo is 3 MB: keeping all of them took over 4 GB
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
def chosen(cs, ink):
    """The characters the plan names for a rebuilt chapter, in the plan's order. `taken` is left alone, so the chapters after it keep theirs.
    kin: characters a learner may already know that share the sound part (content/units/theme*.json, "chars": the plan's own list also names the
    part itself, which would give the answer away)."""
    out = []
    for c in cs:
        s, k = c.get('split') or split_char(c['c']), next(w for w, x in byk.items() if x == c['word'])
        assert s, f"{c['c']}: no meaning part and sound part; add \"split\" beside its kin"
        w = byk[k]; out.append({'c': c['c'], 'p': pinyin(w, style=Style.TONE)[w.index(c['c'])][0], 'k': k, 'w': w, **s, 'kin': c.get('kin', [])})
        if c['c'] not in ink: d = json.load(open(f"{PACKS}/hz/package/{c['c']}.json", encoding='utf-8')); ink[c['c']] = {'strokes': d['strokes'], 'medians': d['medians']}
    return out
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
# What every wrong reply and every question means, and why (content/answers.json): chapter, then the exact Chinese text,
# so a line that is changed can never carry the translation of the old one. A line with no entry is left without: tests say so.
answers = json.load(open('content/answers.json', encoding='utf-8'))
# quotation marks may be written either way in a source: they never decide whether an answer is found
marks = lambda x: re.sub('[\'"‘’“”]', '', x)
answers = {c: {k: {marks(q): a for q, a in v.items()} if isinstance(v, dict) else v for k, v in d.items()} if isinstance(d, dict) else d for c, d in answers.items()}
def wrong(ch, x):
    a = answers.get(ch, {}).get('x', {}).get(marks(x.replace(' ', '')), {})
    return {**seg({'s': x, 'e': a.get('e', '')}), **({'why': a['why']} if a.get('why') else {})}
def asked(ch, qs, kind='q'):
    out = []
    for q in qs:
        a = answers.get(ch, {}).get(kind, {}).get(marks('｜'.join([q['q'], *q['o']])))   # known by its text and its choices
        out.append({**q, **({'qe': a['qe'], 'oe': [next((v for w, v in a['o'].items() if marks(w) == marks(o)), '') for o in q['o']], 'why': a['why']} if a else {})})
    return out
# the reason behind a situation's wrong line ('s'), a heard question ('h': the two lines) and a true or false note ('n': text and claim)
def reason(ch, kind, *texts):
    y = answers.get(ch, {}).get(kind, {}).get(marks('｜'.join(t.replace(' ', '') for t in texts)))
    return {'why': y} if y else {}
def practice(n, i, halves):
    f = f'content/chats/theme{n}.json'
    if not os.path.exists(f): return {'chats': [], 'says': [], 'notes': []}
    u, ch = json.load(open(f, encoding='utf-8'))['units'][i], f't{n}u{i + 1}'
    uses = lambda *ss: [k for h in halves for k in h if any(byk[k] in s.split() for s in ss)]
    chats = []
    for j, c in enumerate(u['chats']):
        chats.append({'a': seg({'s': c['a'], 'e': c['ae']}), 'b': seg({'s': c['b'], 'e': c['be']}),
                      'x': [wrong(f't{n}u{i + 1}', x) for x in c['x']], 'q': c['q'], 'o': c['o'], 'h': c.get('h', j // 4), 'w': uses(c['a'], c['b']), **reason(ch, 'h', c['a'], c['b'])})
    # a hook for each new-words stop: a question, and one line of the story that can't be read yet and can be at the end
    hooks = [{'q': o['q'], 's': seg({'s': o['s'], 'e': o['e']}), 'x': o['x'], 'so': o['so'], 'pic': o['pic'], 'g': o['g'], 'a': o['a']} for o in u.get('open', [])]
    return {**({'open': hooks} if hooks else {}), 'chats': chats,
            'says': [{'t': seg({'s': c['t'], 'e': c['e']}), 'o': [{**seg({'s': x, 'e': e}), **(reason(ch, 's', c['t'], x) if k else {})} for k, (x, e) in enumerate(zip(c['o'], c['oe']))], 'h': j // 2, 'w': uses(c['t'], c['o'][0])} for j, c in enumerate(u['says'])],
            'notes': [{'s': seg(c), 'q': seg({'s': c['q'], 'e': c['qe']}), 'a': c['a'], 'h': j // 2, 'w': uses(c['s'], c['q']), **reason(ch, 'n', c['s'], c['q'])} for j, c in enumerate(u['notes'])]}
# a character and the pieces it is built from, two at most
tidym = lambda d: '; '.join(x.strip() for x in re.split('[;,]', re.sub(r'\(.*?\)', '', d or '')) if x.strip())[:44].rsplit(';', 1)[0] if len(d or '') > 44 else (d or '')
# What a character says inside a word: its own plain gloss and reading, content/chars.json
own = json.load(open('content/chars.json', encoding='utf-8'))
def syllables(w):
    out, p = [], w['p'].lower().replace(' ', '').replace('-', '').replace('’', '').replace("'", '')
    for i, c in enumerate(w['w']):
        ps = {x for h in pinyin(c, style=Style.TONE, heteronym=True) for x in h} | {bare(x) for h in pinyin(c, style=Style.TONE, heteronym=True) for x in h}
        if c == '儿': ps.add('r')
        if c == '一': ps |= {'yí', 'yì'}
        if c == '不': ps.add('bú')
        out.append(sorted(ps, key=len, reverse=True))
    def fit(i, rest):
        if i == len(out): return [] if not rest else None
        for x in out[i]:
            if rest.startswith(x) and (r := fit(i + 1, rest[len(x):])) is not None: return [x] + r
    r = fit(0, p)
    if r is None: print('no syllables for', w['w'], w['p'])
    return r or []
heard, backs = collections.defaultdict(collections.Counter), {}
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
    g = own['chars'][ch]
    say = lambda c: own['read'].get(c) or (heard[c].most_common(1)[0][0] if heard.get(c) else (parts[c]['pinyin'] or [''])[0])
    part = lambda c: own['parts'].get(c) or (lambda v: v if isinstance(v, str) else v[0])(own['chars'][c])
    return {'p': say(ch), 'm': g if isinstance(g, str) else g[0], **({'b': [[c, say(c), part(c)] for c in top]} if ok else {})}
def inword(w):
    # the characters that sound or mean something else in this word: {word key + character: tree}
    out = {}
    for c, p in zip(w['w'], syllables(w)):
        t = tree(c); g = own['chars'].get(c)
        if not t: continue
        m = next((x[0] for x in g[1:] if w['k'] in x[1] or len(w['w']) > 1 and w['w'] in x[1]), None) if isinstance(g, list) else None
        # a light or shifted syllable keeps the character's own tone; another reading is shown
        q = t['p'] if bare(p) == bare(t['p']) and (p == bare(p) or c in '一不') else p
        if m or q != t['p']: out[w['k'] + c] = {**t, 'p': q, 'm': m or t['m']}
    return out
dump = lambda o, f: json.dump(o, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
os.makedirs('data', exist_ok=True); os.makedirs('art', exist_ok=True)
need, leads, second2 = {}, [], {}
# Chapters rebuilt to content/plan.json: their four groups of new words, the word each group writes by hand and their characters come from
# the plan. Every other chapter still teaches its words in the old halves. Add an id here when the chapter's sentences have been checked
# against its new groups (docs/course-blueprint.md, section 12). A word that changes chapter needs both chapters added together.
PLANNED = ['t1u1', 't1u2', 't1u3', 't1u4', 't1u5', 't1u6', 't2u1', 't2u2', 't2u3', 't2u4', 't2u5', 't2u6']
course = json.load(open('content/plan.json', encoding='utf-8'))
plan = {c['id']: c for c in course['chapters'] if c['id'] in PLANNED}
# words whose stop is not the one they had: js/player.js teaches them at the next stop opened when that stop was finished before the change
moved = {c: [w['k'] for w in course['words'] if w['chapter'] == c and w['stop'] != w['was_stop']] for c in plan}
names = json.load(open('content/themes.json', encoding='utf-8'))
allkeys = json.load(open('content/words.json', encoding='utf-8'))
byk = {w['k']: w['word'] for ws in allkeys.values() for w in ws}
for w in dict.fromkeys(byk.values()):
    for ch in w:
        s = split_char(ch)
        if s and ch not in [x['c'] for x in kin[s['b']]]: kin[s['b']].append({'c': ch, 'w': w, 'p': ' '.join(x[0] for x in pinyin(ch, style=Style.TONE))})
# Grammar stops (content/grammar.json): the points of a chapter leave its New words stops and get stops of their own
POINTS = json.load(open('content/grammar.json', encoding='utf-8'))['points']
gramin = lambda uid: [p for p in POINTS if p['u'] == uid]
def gq(x):
    s = seg(x); return {**{k: v for k, v in x.items() if k not in ('s', 'e', 'i', 'bad')}, 's': {**s, 'i': s['t'].index(x['i'])} if x.get('i') else s, **({'op': ['de' if set(x['o']) == set('的得地') else sentence(o, '', lone=True)['p'][0] for o in x['o']]} if x['q'] == 'fill' else {}), **({'bad': sentence(x['bad'], '')} if x.get('bad') else {})}
def gpoint(p):
    exs = lambda l: [{**seg(x), **({'ok': x['ok']} if 'ok' in x else {})} for x in l]
    d = p.get('d'); side = lambda o: {**{k: v for k, v in o.items() if k not in ('s', 'e')}, 's': seg(o)}
    return {**p, **({'ex': exs(p['ex'])} if p.get('ex') else {}), **({'d': {'rule': d['rule'], 'old': side(d['old']), 'new': side(d['new'])}} if d else {}),
            'x': [{**x, **({'ex': exs(x['ex'])} if x.get('ex') else {})} for x in p['x']], 'steps': [gq(x) for x in p['steps']], 'more': [gq(x) for x in p['more']]}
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
        if uid in plan:
            whole = {w['k']: w for x in src for l in x['lessons'] for w in l['words']}
            stops = [s for s in plan[uid]['stops'] if s.get('words')]
            groups, hands = [[whole[k] for k in s['words']] for s in stops], [s['handwrite'] for s in stops]
        else: groups, hands = [p for l in old for c in [(len(l['words']) + 1) // 2] for p in (l['words'][:c], l['words'][c:])], [None] * 4
        for li, l in enumerate(old):
            for half, part in enumerate(groups[li * 2:li * 2 + 2]):
                for w in part:
                    m = keys[w['k']]
                    words.append({'k': w['k'], 'w': m['word'], 'p': m['pinyin'], 'pos': m['pos'], 'g': w['g'], 'x': w['x'], 'xp': [' '.join(sentence(x, '', lone=True)['p']) for x in w['x']],
                                  's': sentence(w['s'], w['e'], m['word'], m['pinyin'].replace(' ', '')), 'u': uid, 'th': n})
                    for ch in m['word']:
                        f = f'{PACKS}/hz/package/{ch}.json'
                        if ch not in seen and os.path.exists(f):
                            seen.add(ch); d = json.load(open(f, encoding='utf-8')); ink[ch] = {'strokes': d['strokes'], 'medians': d['medians']}
                    if w.get('s2'): second2[w['k']] = sentence(w['s2'], w['e2'], m['word'], m['pinyin'].replace(' ', ''))
                g = l['grammar']
                ls.append({'words': [w['k'] for w in part], 'grammar': {'p': g['p'], 'n': g['n'], 'ex': [seg(x) for x in g['ex']]} if half and not gramin(uid) else None, **({'hand': h} if (h := hands[len(ls)]) else {})})
            who = list(dict.fromkeys(x['w'] for x in l['dialogue']))
            # a role-play: `me` is the learner's part, and each of their turns has a cue in English and either two wrong lines (pick) or tiles (build)
            turn = lambda x: {'cue': x['cue'], 'how': x['how'], **({'x': [{**seg(y), **({'why': y['why']} if y.get('why') else {})} for y in x['x']]} if x['x'] else {})} if x.get('cue') else {}
            dl.append({'en': l['en'], 'zh': l['zh'], **({'me': l['me']} if l.get('me') else {}), 'l': [{'w': x['w'], 's': seg(x), **turn(x)} for x in l['dialogue']], 'qs': asked(uid, l['qs'])})
        st = u['story']
        halves = [[w['k'] for w in groups[j] + groups[j + 1]] for j in (0, 2)]
        pr = practice(n, i, halves)
        # these lessons branch off the path once the second pit stop is behind you
        chars = chosen([{**c, 'kin': [], **u.get('chars', {}).get(c['c'], {})} for c in plan[uid]['characters']], ink) if uid in plan else characters([k for h in halves for k in h], ink) if n > 1 or i > 1 else []
        ph = shots[uid]; cover = ph.get('cover', ph['lead']); shot(cover); leads.append(cover)   # the cover on Learn matches the chapter's title, the lead its opening line
        units.append({'id': uid, **({'moved': moved[uid]} if uid in plan else {}), 'lead': {'en': u['lead']['en'], **({'last': u['lead']['last']} if u['lead'].get('last') else {}), 'pic': shot(ph['lead'])}, 'lessons': ls,
                      'pics': [[{'pic': shot(p), 's': seg(p), 'hint': p['hint'], 'w': p['w'], **({'no': p['no']} if p.get('no') else {})} for p in row] for row in ph['pics']],
                      **({'words': {k: {'pic': shot(p), 'hint': p['hint']} for k, p in ph['words'].items()}} if ph.get('words') else {}),   # a photograph for a word that no picture sentence holds
                      'talks': [{'t': t['t'], 'b': t['b'], 'ex': [{'s': seg(x), 'ok': x['ok']} for x in t['ex']], 'q': asked(uid, [t['q']], 't')[0]} for t in u['talks']],
                      'dialogues': dl, **pr, 'chars': chars, 'story': {'en': st['en'], 'zh': st['zh'], 'pic': shot(ph['story']), 'p': [seg(x) for x in st['p']], 'qs': asked(uid, st['qs'])}})
        out.append({'id': uid, 'en': u['en'], 'zh': u['zh'], 'goal': u['goal'], 'pic': cover['p'], 'n': sum(len(l['words']) for l in ls),
                    'story': st['en'], 'c': ''.join(x['c'] for x in chars), 'talks': [t['t'] for t in u['talks']], **({'g': [{'n': p['n'], 'at': p['at'], 't': p['t'], 'en': p['en']} for p in gramin(uid)]} if gramin(uid) else {})})
    dump({'units': units}, f'data/theme{n}.json')
    # the back of each flash card: a second sentence and how its characters are built
    lines = [s for u in units for s in [x[y] for x in u['chats'] for y in 'ba'] + [x['s'] for x in u['notes']] + [x['s'] for d in u['dialogues'] for x in d['l']] + [s for l in u['lessons'] if l['grammar'] for s in l['grammar']['ex']] + [seg(e) for u in units for p in gramin(u['id']) for e in p.get('ex', [])] + u['story']['p']]
    second = {}
    for w in words:
        if w['th'] != n: continue
        # a line that uses the word as it is taught; the same sense when there is one, never another reading
        at, j = w['s']['i'], lambda s: s['t'].index(w['w'])
        fit = [s for s in lines if w['w'] in s['t'] and s['t'] != w['s']['t'] and s['p'][j(s)] == w['s']['p'][at]]
        s = next((s for s in fit if s.get('m', {}).get(j(s)) == w['s'].get('m', {}).get(at)), fit[0] if fit else None)
        if s: second[w['k']] = {**s, 'i': j(s)}
        if w['k'] in second2: second[w['k']] = second2[w['k']]   # written for the word: it comes before any line found
    backs[n] = second
    need[n] = set(here)
    dump(ink, f'data/strokes{n}.json')
    outline.append({'n': n, 'pic': (shots[shots['cover']].get('cover') or shots[shots['cover']]['lead'])['p'], **names[n - 1], 'units': out})
# pictures travel in packs: small squares of each unit's opening photo for the home screen, and one pack per theme for its lessons
jobs = [(k, p, f) for k, fs in need.items() for p, f in sorted(fs)] + [('core', p['p'], p['f']) for p in leads]
def fit(j): k, p, f = j; return pack(crop(photo(p), f, 1), 192, 192, 78) if k == 'core' else pack(crop(photo(p), f, 1.5), 840, 560, 62)
with concurrent.futures.ThreadPoolExecutor(4) as ex: done = list(ex.map(fit, jobs))
for k in ['core', *need]: dump({str(p): d for (x, p, _), d in zip(jobs, done) if x == k}, f'art/{k}.json')
for w in words:
    for c, p in zip(w['w'], syllables(w)):
        if p != bare(p) and not (c in '一不' and p not in ('yī', 'bù')): heard[c][p] += 1
for n, second in backs.items():
    dump({'s': second, 'c': {k: t for w in words if w['th'] == n for k, t in inword(w).items()} | {c: t for c in dict.fromkeys(''.join(w['w'] for w in words if w['th'] == n)) if (t := tree(c))}}, f'data/more{n}.json')
dump({'points': [gpoint(p) for p in POINTS]}, 'data/grammar.json')
dump(words, 'data/words.json')
dump(outline, 'data/outline.json')
print(len(art), 'pictures;', len(seen), 'characters with strokes')
# what a tap on a word says: its meaning, or the list of its meanings, [reading, meaning] where the reading differs
def look(t):
    if t in WORDS: ss = [m if r is None else [r, m] for r, m in WORDS[t]]; return ss if len(ss) > 1 else WORDS[t][0][1]
    return extra['gloss'].get(t) or gloss.get(t, '')   # not in the inventory yet: tests/senses.test.js asks for it
own = {w['w'] for w in words}
# the sentences of the travel guide say themselves which sense they mean (content/guide.json, fourth value of a sentence)
said = lambda o: [o] if isinstance(o, list) and len(o) > 2 and isinstance(o[0], str) and han.search(o[0]) else [y for x in (o if isinstance(o, list) else o.values() if isinstance(o, dict) else ()) for y in said(x)]
abroad = [t for x in said(json.load(open('content/guide.json', encoding='utf-8'))) for t in x[0].split(' ') if han.search(t)]
d = {t: look(t) for t in dict.fromkeys([*used, *abroad]) if t not in own or len(WORDS.get(t, ())) > 1}
dump(d, 'data/dict.json')
if guessed: print(len(guessed), 'sentences with a guessed sense: python3 tools/senses.py lists them; first:', next(iter(guessed)))
print(len(words), 'words;', len(d), 'dictionary entries; no gloss:', [t for t, g in d.items() if not g][:60])
assert len(words) == 1600 and len({w['k'] for w in words}) == 1600

if '--review' in sys.argv:
    for t, rs in sorted(loose.items()):
        for r, cs in rs.items(): print(t, r, len(cs), '|', ' / '.join(cs))
