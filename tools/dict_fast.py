"""Cuts the dictionary's lists for speed, after tools/dictionary.py: c0.json (HSK 1 to 6 with reading and meaning, there before the app
can be tapped), c1.json (on to the 16,384th commonest word), h/<k>.json (2,048 words each, for the rest), and the version in js/dictionary.js that lets a phone keep them.
python3 tools/dict_fast.py"""
import hashlib, json, os, re, glob
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'dict'); CORE, CUT = 16384, 2048   # far enough that the days of the week are in it
def dump(f, o): os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
def version(): 
    h = hashlib.sha1()
    for f in sorted(os.path.relpath(p, D).replace(os.sep, '/') for p in glob.glob(D + '/**/*.json', recursive=True)): h.update(f.encode()); h.update(open(os.path.join(D, f), 'rb').read())
    return h.hexdigest()[:8]
def main():
    ix = json.load(open(D + '/index.json', encoding='utf-8')); n = ix['n']; gs = sorted(glob.glob(D + '/g*.json'), key=lambda f: int(re.search(r'g(\d+)\.json', f)[1]))
    whole = bool(gs)
    if not gs and ix['cut'][0] != CORE: gs = [D + '/c0.json', D + '/c1.json'] + [f'{D}/h/{k}.json' for k in range(-(-(n - ix['cut'][0]) // CUT))]   # cut before, at another place: put together and cut again
    if gs:
        p, g, t = [], [], {}
        for f in gs:
            x = json.load(open(f, encoding='utf-8')); a = len(p); p += x['p']; g += x['g']; t.update({int(k) + a: v for k, v in x['t'].items()})
        assert len(p) == n
        cut = lambda a, b: {'p': p[a:b], 'g': g[a:b], 't': {str(k - a): t[k] for k in range(a, b) if k in t}}
        ws, a = ix['words'].split('\n'), ix['starts'][6]
        dump(D + '/c0.json', {'w': '\n'.join(ws[:a]), 'starts': ix['starts'], **cut(0, a)}); dump(D + '/c1.json', {'w': '\n'.join(ws[a:CORE]), **cut(a, CORE)})
        for i in range(CORE, n, CUT): dump(f'{D}/h/{(i - CORE) // CUT}.json', cut(i, min(n, i + CUT)))
        ix.pop('g', None); ix['cut'] = [CORE, CUT, a]; dump(D + '/index.json', ix)
        for f in gs if whole else glob.glob(D + '/h/*.json'):
            if whole or int(os.path.basename(f)[:-5]) >= -(-(n - CORE) // CUT): os.remove(f)
    js = os.path.join(D, '..', '..', 'js', 'dictionary.js'); s = open(js, encoding='utf-8').read(); s, k = re.subn(r"VERSION = '\w*'", f"VERSION = '{version()}'", s); assert k == 1; open(js, 'w', encoding='utf-8').write(s)
    print('version', version())
if __name__ == '__main__': main()
