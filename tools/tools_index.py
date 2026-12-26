#!/usr/bin/env python3
"""data/tools.json, data/tools3.json, data/tools4.json: what the Tools page needs to work at a chosen HSK level without opening every chapter.

A word's level is its lowest level in the official HSK 3.0 list (content/hsk2026.tsv). A word the list does not have (很多, 七十八, a name)
takes the level of its hardest character (a word the course teaches counts as HSK 5), where a character's level is that of the easiest listed word it appears in; names and numbers count as known.
A sentence's level is that of its hardest word. Nothing is guessed beyond that, and the app says so.

tools.json   lv: the words of the course's sentences by level; st: for each chapter's story, the share of its words at or below HSK 3, 4 and 5;
             ch: every character that has stroke data: [strokes file, level, pinyin, a word it is in, that word's pinyin];
             w: listed words of HSK 1 to 4 that the dictionary explains: [word, pinyin, level]; g: grammar patterns: [chapter number, pattern, note];
             qa: questions within HSK 4 whose answer is within HSK 5: [section, level of the question, question words, pinyin, English, answer words, pinyin, English]
toolsN.json  the sentences whose hardest word is HSK N (3 also holds 1 and 2): [section, level, words, pinyin, English, senses]
Run from the repository root after the data is built: python3 tools/tools_index.py"""
import json, glob, re
SYL = re.compile(r"[bcdfghjklmnpqrstwxyz]*[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+(?:ng(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|n(?![aeiouügāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|n(?=g[aeiou]))?r?")
PUNCT = re.compile(r'^[^\w]+$')
NUM = set('零一二三四五六七八九十百千万两半第几多〇0123456789')
lv, py, clv = {}, {}, {}
for l in list(open('content/hsk2026.tsv', encoding='utf-8'))[1:]:
    r = l.rstrip('\n').split('\t'); n = 7 if r[1] == '7-9' else int(r[1]); w = r[4]
    if n < lv.get(w, 9): lv[w] = n; py[w] = r[5]
    for c in w:
        if '\u4e00' <= c <= '\u9fff': clv[c] = min(clv.get(c, 9), n)
def level(t, p=''):
    if t in lv: return lv[t]
    if p[:1].isupper() or all(c in NUM for c in t): return 0
    if len(t) > 2 and t in PAT: return 5   # a fixed phrase the course teaches as a pattern (好不容易)
    return max((clv.get(c, 7) for c in t if '\u4e00' <= c <= '\u9fff'), default=0)
J = lambda f: json.load(open(f, encoding='utf-8'))
dic = J('data/dict.json')
for w in J('data/words.json'): lv.setdefault(w['w'], 5)   # a word the course teaches is never easier than the course
PAT = ' '.join(f[0] for g in J('data/grammar.json')['points'] for f in g['f'] if f[1]) + ' ' + ' '.join(le['grammar']['p'] for n in range(1, 17) for u in J(f'data/theme{n}.json')['units'] for le in u['lessons'] if le.get('grammar'))
sents, seen = {}, {}
def walk(o, th):
    if isinstance(o, dict):
        t, p = o.get('t'), o.get('p')
        if isinstance(t, list) and isinstance(p, list) and len(t) == len(p) and all(isinstance(x, str) for x in t):
            for a, b in zip(t, p):
                if not PUNCT.match(a): seen.setdefault(a, level(a, b))
            if o.get('e'): sents.setdefault(''.join(t), (th, o))
        for v in o.values(): walk(v, th)
    elif isinstance(o, list):
        for v in o: walk(v, th)
stories, grammar, qa, ui = {}, [], [], 0
for n in range(1, 17):
    th = J(f'data/theme{n}.json'); walk(th, n); walk(J(f'data/more{n}.json'), n)
    for u in th['units']:
        ui += 1
        ts = [(a, b) for p in u['story']['p'] for a, b in zip(p['t'], p['p']) if not PUNCT.match(a)]
        stories[u['id']] = [round(100 * sum(level(a, b) <= k for a, b in ts) / len(ts)) for k in (3, 4, 5)] + [len(ts)]
        for c in u.get('chats') or []:   # a question within HSK 4 and an answer within HSK 5 (the answers carry the course's words)
            a, b = c.get('a'), c.get('b')
            if not (a and b and a.get('e') and b.get('e')): continue
            la, lb = (max(level(x, y) for x, y in zip(s2['t'], s2['p']) if not PUNCT.match(x)) for s2 in (a, b))
            if la <= 4 and lb <= 5 and len(''.join(b['t'])) <= 16: qa.append([n, max(la, 1)] + [v for s2 in (a, b) for v in ('|'.join(s2['t']), '|'.join(s2['p']), s2['e'])])
        for le in u['lessons']:
            g = le.get('grammar')
            if g and g.get('ex'): grammar.append([ui, g['p'], g['n']])
out = {3: [], 4: []}
for text, (th, s) in sents.items():
    ws = [(a, b) for a, b in zip(s['t'], s['p']) if not PUNCT.match(a)]
    L = max((level(a, b) for a, b in ws), default=9)
    if L > 4 or not 3 <= len(ws) <= 16 or any(not b for a, b in ws) or text[-1] in '：:': continue   # a line that only sets a scene ends in a colon
    row = [th, max(L, 1), '|'.join(s['t']), '|'.join(s['p']), s['e']]
    if s.get('m'): row.append(s['m'])
    out[3 if L <= 3 else 4].append(row)
chars = {}
by_char = {}
for w in sorted(py, key=lambda w: (lv[w], w not in dic, abs(len(w) - 2))):
    for c in w: by_char.setdefault(c, w)
for n in range(1, 17):
    for c in J(f'data/strokes{n}.json'):
        if c in chars or c not in by_char: continue
        w = by_char[c]; sy = SYL.findall(py[w].lower().replace("'", '').replace('’', ''))
        p = py[c] if c in py else sy[w.index(c)] if len(sy) == len(w) else ''
        if p: chars[c] = [n, clv[c], p, w, py[w]]
by = {}
for t, n in seen.items(): by.setdefault(str(min(n, 7)), []).append(t)
words = [[w, py[w], lv[w]] for w in lv if lv[w] <= 4 and w in py and w in dic and len(w) <= 4]
dump = lambda o, f: json.dump(o, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
dump({'lv': {k: ' '.join(sorted(v)) for k, v in sorted(by.items())}, 'st': stories, 'ch': chars, 'w': words, 'g': grammar, 'qa': qa, 'n': {'3': len(out[3]), '4': len(out[4])}}, 'data/tools.json')
for k in out: dump(out[k], f'data/tools{k}.json')
print(len(out[3]), 'sentences at HSK 1 to 3,', len(out[4]), 'at HSK 4;', len(chars), 'characters;', len(words), 'words;', len(grammar), 'patterns')
