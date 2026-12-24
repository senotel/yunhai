"""content/trip.txt -> data/trip.json: the phrases, customs, to-dos and festivals the study plans use (js/plan.js).
A phrase keeps its card for good, so its id is made from its characters, never from its place in the list."""
import hashlib, json, os, re
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
out = {'phrases': [], 'tips': [], 'todo': [], 'fest': {}, 'guest': []}
fest, guest = None, False
ident = lambda s: hashlib.sha1(s.encode()).hexdigest()[:7]
for n, row in enumerate(open('content/trip.txt', encoding='utf-8'), 1):
    row = row.rstrip('\n')
    if not row or row[0] == '#':
        continue
    f = row.split('|')
    if row[0] == 'F':
        fest = out['fest'].setdefault(f[0][2:], {'zh': f[1], 't': f[2], 'names': f[3].split(','), 'phrases': [], 'tips': []})
    elif row == 'G':
        fest, guest = None, True
    elif row[0] == 'P':
        assert len(f) == 4, (n, row)
        assert re.search(r'[一-鿿]', f[1]) and not re.search(r'[一-鿿]', f[2] + f[3]), (n, row)
        x = {'id': ident(f[1]), 'f': f[1], 'p': f[2], 'm': f[3], **({'e': 1} if f[0] == 'P1' else {})}
        (fest['phrases'] if fest else out['guest'] if guest else out['phrases']).append(x)
    elif row[0] == 'T':
        assert len(f) == 3, (n, row)
        x = {'id': ident(f[0] + f[1]), 'h': f[1], 'p': f[2]}
        fest['tips'].append({**x, 'id': ident(fest['t'] + f[1])}) if fest else out['tips'].append({**x, 'at': f[0][1:]})
    elif row[0] == 'D':
        out['todo'].append({'id': ident(f[1]), 'by': int(f[0][1:]), 't': f[1], **({'go': f[2]} if f[2] else {})})
    else:
        raise SystemExit(f'line {n}: {row}')
every = out['phrases'] + out['guest'] + [p for v in out['fest'].values() for p in v['phrases']]
assert len({p['id'] for p in every}) == len(every), 'a phrase stands twice'
json.dump(out, open('data/trip.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out['phrases']), 'phrases,', len(out['guest']), 'for guests,', len(out['tips']), 'customs,', len(out['todo']), 'to-dos,', len(out['fest']), 'festivals')
