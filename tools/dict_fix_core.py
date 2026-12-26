"""Words the meanings of the commonest entries use, but too rare in English for tools/dict_fix.py's list (schoolbag), join the correction
list: python3 tools/dict_fix_core.py, after dict_fix.py and before dict_fast.py. Safe to run twice."""
import json, re
F = 'data/dict/fix.json'; d = json.load(open(F)); ws = d['w'].split(' '); z = dict(zip(ws, d['z'])); new = {}
for f, v in (('data/dict/c0.json', 'j'), ('data/dict/c1.json', 'f')):
    for g in json.load(open(f))['g']:
        for w in re.findall(r"(?<![\w'’-])[a-z]{5,20}(?![\w'’-])", re.sub(r'\([^)]*\)|\[[^\]]*\]', '', g)):
            if w not in z and w not in new: new[w] = v
z.update(new); ws = sorted(z); d['w'] = ' '.join(ws); d['z'] = ''.join(z[w] for w in ws)
json.dump(d, open(F, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(new), 'added:', ' '.join(list(new)[:25]))
