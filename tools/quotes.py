#!/usr/bin/env python3
"""Real apostrophes and American quotation marks in every English text of the course: mother's -> mother’s, 'not now' -> “not now”.
Pinyin keeps its own mark (píng'ān). Only what is between the quotes of a JSON text is touched, so the files keep their form.
Run after tools that write English: python3 tools/quotes.py [--check]"""
import glob, json, re, sys
LIT = re.compile(r'"(?:[^"\\]|\\.)*"')
FILES = [f for f in glob.glob('data/*.json') + glob.glob('data/lib/*.json') + glob.glob('content/*.json') if not re.search(r'data/(voice|strokes|files|hsk)', f)]
def curl(s):
    if '\\"' in s:                                                    # said aloud: "Look!" -> “Look!”
        q = s.split('\\"')
        if len(q) % 2: s = ''.join(x + ('' if i == len(q) - 1 else '“' if i % 2 == 0 else '”') for i, x in enumerate(q))
        else: print('odd quotes:', s[:120], file=sys.stderr)
    if "'" not in s: return s
    out, open_, i = [], False, 0; dbl = '\\"' in s or '“' in s; lq, rq = ('‘', '’') if dbl else ('“', '”')
    while i < len(s):
        c = s[i]; a = s[i - 1] if i else ' '; b = s[i + 1] if i + 1 < len(s) else ' '
        if c != "'": out.append(c); i += 1; continue
        if a.isalnum() and b.isalpha(): out.append('’' if a.isascii() and b.isascii() and not PY.search(re.search(r'\S*$', s[:i])[0] + re.match(r'\S*', s[i:])[0]) else "'")
        elif not open_ and re.match(r"'(s|em|til|cause)\b", s[i:]) and not re.search(r"'(s|em|til|cause)\b[^']*'", s[i:]): out.append('’')
        elif open_ and a == 's' and b == ' ' and re.search(r"[.!?,…]'", s[i + 1:]): out.append('’')      # “citizens’ living conditions.”
        elif open_ and (not a.isspace()) and a not in '([—': out.append(rq); open_ = False
        elif not open_ and (a.isspace() or not a.isalnum() or not a.isascii()) and re.search(r"'(?![a-z])", s[i + 1:]): out.append(lq); open_ = True
        else: out.append('’')
        i += 1
    return ''.join(out)
PY = re.compile('[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]')
def file(t): return LIT.sub(lambda m: '"' + curl(m[0][1:-1]) + '"', t)
if __name__ == '__main__':
    n = 0
    for f in FILES:
        t = open(f, encoding='utf-8').read(); u = file(t)
        if u != t:
            json.loads(u); n += 1
            if '--check' in sys.argv: print('straight quotes in', f)
            elif '--show' in sys.argv:
                for x, y in zip(LIT.findall(t), LIT.findall(u)):
                    if x != y: print(y[1:-1])
            else: open(f, 'w', encoding='utf-8').write(u)
    if '--check' in sys.argv: sys.exit(n > 0)
    print(n, 'files', file=sys.stderr)
