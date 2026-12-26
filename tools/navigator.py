"""The question bank of Navigator (data/navigator.json): real words and sentences of every HSK 3.0 level, picked from the app's own
word list and dictionary, with three wrong answers each. Everything is chosen by rule and the same way every time.

  w: [word, pinyin, right, wrong, wrong, wrong]               per level, words to read or hear
  s: [words|…, pinyin|…, English, wrong, wrong, wrong]         per level, sentences: the hardest word is of that level
  g: [words|…, pinyin|…, English, at, wrong, wrong, wrong]    per level, one word left out (at), wrong words of the same kind and level

Run after tools/spoken.py: python3 tools/navigator.py"""
import json, re, random, glob, collections
R = random.Random(30)
HAN = re.compile('[\u4e00-\u9fff]')
lex = {}
for r in open('data/cloud-lex.txt', encoding='utf-8'):
    f = r.rstrip('\n').split('\t')
    if len(f) >= 5: lex[f[0]] = dict(w=f[0], p=f[1], lv=int(f[2]), pos=re.split('[、，]', f[3])[0], pos_all=f[3], g=f[4])
recorded = set()
for f in glob.glob('data/voice*.json'):
    for rows in json.load(open(f, encoding='utf-8')).values(): recorded |= {x[0] for x in rows}
STOP = set('to a an the of be in on at for or and with as by from it is one ones something someone sb sth up out into that this not etc'.split())
stem = lambda x: re.sub(r'(ing|ed|es|s|er|ly|y|e)$', '', x)
keys = lambda g: {stem(x) for x in re.findall('[a-z]+', g.lower()) if x not in STOP}
def short(e):
    g = re.sub(r'\([^)]*\)|"', '', e['g']); g = re.split(r'[;/]', g)[0].strip(' ,.')
    bits = [b.strip() for b in g.split(',')]; g = bits[0] if len(bits[0]) > 3 else ', '.join(bits[:2])
    return g if 2 < len(g) <= 30 and not re.search(r'[\u4e00-\u9fff…]|variant|particle|measure|classifier|surname|abbr|used |prefix|suffix|erhua|dialect|old |Mrs|Mr\b|bound form', g + e['g']) else ''
POS = {'名', '动', '形'}
# sentences of the dictionary, every one with the level of its hardest word
idx = json.load(open('data/dict/index.json', encoding='utf-8')); sents = {}
for f in sorted(glob.glob('data/dict/e[0-9]*.json')):
    for row in json.load(open(f, encoding='utf-8')):
        for rd in row or []:
            for sense in (rd[0] if isinstance(rd, list) and rd and isinstance(rd[0], list) else []):
                for ex in (sense[3] if isinstance(sense, list) and len(sense) > 3 and isinstance(sense[3], list) else []):
                    if isinstance(ex, list) and len(ex) >= 3: sents.setdefault(ex[0], ex)
def walk(x):
    if isinstance(x, list):
        if len(x) >= 3 and all(isinstance(y, str) for y in x[:3]) and HAN.search(x[0]) and ' ' in x[0] and re.search('[a-z]{2}', x[2]): sents.setdefault(x[0], x); return
        for y in x: walk(y)
    elif isinstance(x, dict):
        for y in x.values(): walk(y)
if len(sents) < 500:
    for f in sorted(glob.glob('data/dict/e[0-9]*.json')): walk(json.load(open(f, encoding='utf-8')))
rows = []
for zh, ex in sents.items():
    t = zh.split(' '); p = ex[1].split(' '); hs = [x for x in t if HAN.search(x)]
    lv = [lex[x]['lv'] if x in lex else 9 for x in hs]
    if not hs or max(lv) > 7 or not 4 <= len(hs) <= 12 or not 14 <= len(ex[2]) <= 70 or len(p) != len(t) or re.search('Tom|Mary|God|kill|die|dead|sex|damn|hell|drunk|murder|suicide|gun|Hitler|war\\b|naked|stupid|Boston', ex[2]): continue
    rows.append(dict(t=t, p=p, e=ex[2], lv=max(lv), hard=[x for x in hs if lex[x]['lv'] == max(lv)]))
print('sentences', len(sents), collections.Counter(r['lv'] for r in rows))
out = {'w': {}, 's': {}, 'g': {}}
NW, NS, NG = 90, 45, 45
for lv in range(1, 8):
    pool = [e for e in lex.values() if e['lv'] == lv and e['pos'] in POS and short(e) and (len(e['w']) > 1 or lv < 3)]
    near = [e for e in lex.values() if abs(e['lv'] - lv) <= 1 and e['pos'] in POS and short(e)]
    words = [e for e in pool if e['w'] in recorded] if lv < 6 else pool
    R.shuffle(words); got = []
    for e in words:
        if len(got) >= NW: break
        g, k = short(e), keys(e['g']); c = [x for x in near if x['pos'] == e['pos'] and not keys(x['g']) & k and not set(x['w']) & set(e['w']) and abs(len(short(x)) - len(g)) < 12]
        R.shuffle(c); bad, seen = [], {g}
        for x in c:
            s = short(x)
            if s not in seen and all(not keys(s) & keys(b) for b in bad): bad.append(s); seen.add(s)
            if len(bad) == 3: break
        if len(bad) == 3: got.append([e['w'], e['p'], g, *bad])
    out['w'][lv] = got
    mine = [r for r in rows if r['lv'] == lv]; R.shuffle(mine); used, S, G = set(), [], []
    for r in mine:
        h = r['hard'][0]
        if h in used: continue
        L = len(r['e'])
        if len(S) < NS and len(S) <= len(G):
            c = [x for x in rows if abs(x['lv'] - lv) <= 1 and abs(len(x['e']) - L) < 9 and x['e'][-1] == r['e'][-1] and len(keys(x['e']) & keys(r['e'])) <= 1 and x['e'] != r['e']]
            # one wrong answer shares a word with the right one, so that catching a single word is not enough
            tight = [x for x in c if len(keys(x['e']) & keys(r['e'])) == 1]; R.shuffle(tight); R.shuffle(c); bad = []
            for x in tight[:1] + c:
                if x['e'] not in bad: bad.append(x['e'])
                if len(bad) == 3: break
            if len(bad) == 3: S.append(['|'.join(r['t']), '|'.join(r['p']), r['e'], *bad]); used.add(h)
        elif len(G) < NG:
            e = lex[h]
            if r['t'].count(h) != 1 or e['pos'] not in POS or len(h) < 2 and lv > 2: continue
            c = [x for x in lex.values() if x['lv'] == lv and x['pos_all'] == e['pos_all'] and len(x['w']) == len(h) and not set(x['w']) & set(h) and not keys(x['g']) & keys(e['g']) and x['w'] not in r['t']]
            if len(c) < 6: continue
            R.shuffle(c); G.append(['|'.join(r['t']), '|'.join(r['p']), r['e'], r['t'].index(h), *[x['w'] for x in c[:3]]]); used.add(h)
    out['s'][lv], out['g'][lv] = S, G
    print(lv, 'words', len(got), 'sentences', len(S), 'gaps', len(G), 'heard', sum(x[0] in recorded for x in got), sum(''.join(x[0].split('|')) in recorded for x in S))
out['a'] = sorted({x[0] for lv in out['w'] for x in out['w'][lv] if x[0] in recorded} | {''.join(x[0].split('|')) for lv in out['s'] for x in out['s'][lv] if ''.join(x[0].split('|')) in recorded})
json.dump(out, open('data/navigator.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
first = {k: R.sample([x for x in v if len(','.join(x)) < 95], min(14, len(v))) for k, v in out['w'].items()}
head = '// The first questions of the level test, inside the app, so that it starts at once with no connection at all. The rest is data/navigator.json.\n// Made from it by tools/navigator.py: for each level, [word, pinyin, meaning, three wrong ones].\n'
open('js/navigator-first.js', 'w', encoding='utf-8').write(head + 'export const FIRST = ' + json.dumps(first, ensure_ascii=False, separators=(',', ':')) + ';\n')
for lv in range(1, 8):
    print(lv, out['w'][lv][:4]); print('  ', out['s'][lv][:2]); print('  ', out['g'][lv][:3])
