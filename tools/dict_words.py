"""Every word of a meaning finds its entry: adds to data/dict/en what the meanings say and the list does not know, as after a change of
wording (primary school became elementary school). Only meanings that differ from those of an earlier COMMIT are looked at.
python3 tools/dict_words.py COMMIT [check], then tools/dict_fast.py for the version"""
import collections, glob, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dictionary as DD
D = os.path.join(DD.ROOT, 'data', 'dict')
R = lambda f: json.load(open(f'{D}/{f}.json', encoding='utf-8'))
def opened(v):
    out = []
    for p in v.split(';'):
        a, q = 0, []
        for i in p.split(','):
            if i: a += int(i, 36); q.append(a)
        out.append(q)
    return out + [[] for _ in range(3 - len(out))]
def before(c, n):
    show = lambda f: json.loads(subprocess.run(['git', 'show', f'{c}:data/dict/{f}.json'], cwd=DD.ROOT, capture_output=True, check=True).stdout)
    C, cut = show('index')['cut'][:2]; return sum((show(f)['g'] for f in ['c0', 'c1'] + [f'h/{k}' for k in range(-(-(n - C) // cut))]), [])
def main(commit, check=False):
    ix = R('index'); n = ix['n']; g = []
    for f in ['c0', 'c1'] + [f'h/{k}' for k in range(len(glob.glob(D + '/h/*.json')))]: g += R(f)['g']
    old = before(commit, n); assert len(g) == n == len(old)
    list_ = R('en/list'); S = {s: R('en/' + s) for s in list_}; us = dict(x.split(':') for x in ix['us'].split(' '))
    has, need, lost = {}, collections.defaultdict(lambda: [set(), set(), set()]), collections.Counter()
    def known(k):
        if k not in has: has[k] = [set(x) for x in opened(S.get(DD.shard(k), {}).get(k, ''))]
        return has[k]
    for i, m in enumerate(g):
        if m == old[i]: continue
        for j, part in enumerate(re.split(r'[;,]', re.sub(r'\([^)]*\)', '', m))[:6]):
            st = DD.stems(part)
            if not st: continue
            if len(st) > 1:
                for a in st:
                    if a in DD.STOP or len(a) < 2: continue
                    k = known(a)
                    if not any(i in x for x in k) and (len(k[2]) < 500 or i < max(k[2])): need[a][2].add(i); lost[a] += 1
            if len(st) < 5:
                a = ' '.join(st); k = known(a)
                if i not in k[0] and i not in k[1] and len(k[0]) < 400: need[a][0 if j < 2 else 1].add(i); lost[a] += 1
    print(len(lost), 'words and phrases lacked an entry they stand in,', sum(lost.values()), 'times:', lost.most_common(12))
    if check: return len(lost)
    for k, add in need.items():
        if DD.shard(k) not in S: continue
        t = [set(x) | y for x, y in zip(known(k), add)]; t[1] -= t[0]; t[2] -= t[0] | t[1]
        S[DD.shard(k)][k] = ';'.join(DD.deltas(sorted(v)[:m]) for v, m in zip(t, (400, 300, 500))).rstrip(';')
    for s, d in S.items(): open(f'{D}/en/{s}.json', 'w', encoding='utf-8').write(json.dumps(dict(sorted(d.items())), ensure_ascii=False, separators=(',', ':')))
if __name__ == '__main__': main(sys.argv[1], 'check' in sys.argv)
