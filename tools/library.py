"""The sentence library: many example sentences for every course word, from easy to hard.
  python3 tools/library.py gather DIR   read every checked sentence (DIR: the dictionary's sources, tools/dictionary.py fetch) into DIR/library.pkl
  python3 tools/library.py build DIR    choose, add our own (content/library.json) and write data/lib/N.json, one file per unit
Sources: the course, our own, Wiktionary (CC BY-SA) and Tatoeba (CC BY), each sentence marked with where it is from.
A sentence is kept only if the word is read as the course reads it; from the open collections only those whose English shows the course's meaning."""
import json, os, pickle, sys, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dictionary as D
ROOT = D.ROOT; R = D.R; MOST = 16; SRC = {'course': 0, 'own': 1, 'wiktionary': 2, 'tatoeba': 3}
own = lambda: R('content/library.json') if os.path.exists(ROOT + '/content/library.json') else {}
def gather(d):
    I, _ = D.build(d); W = R('data/words.json'); at = collections.defaultdict(list); out = {}
    for s in I['sents']:
        for w in set(s.t): at[w].append(s)
    def entry(w):
        xs = I['by'].get(w['w'], ()); return next((x for x in xs if D.plain(x['p']) == D.plain(w['p'])), xs[0] if xs else None)
    for w in W:
        x = entry(w); got = []; st = frozenset(D.stems(w['g']))
        for s in at[w['w']]:
            if s.p is None: s.p = I['pinyin'](s.t, s.ro)
            if s.src == 'tatoeba' and x and not D.agree(s, w['w'], x): continue
            if any(D.CJK.search(a) and (not b or D.CJK.search(b)) for a, b in zip(s.t, s.p)): continue
            i = s.t.index(w['w'])
            if s.src in ('tatoeba', 'wiktionary') and D.plain(s.p[i]).replace(' ', '') != D.plain(w['p']).replace(' ', ''): continue
            rest = [min((y['lv'] for y in I['by'].get(a, ())), default=9) for a in s.t if D.CJK.search(a) and a != w['w']]
            got.append((s.t, s.p, s.e[0], s.src, sorted(rest, reverse=True), bool(st & frozenset(D.stems(s.e[0])))))
        out[w['k']] = got
    mine = {}
    for k, xs in own().items(): mine[k] = [seg(I, k, z, e) for z, e in xs]
    pickle.dump((out, mine), open(d + '/library.pkl', 'wb')); print(len(out), 'words', sum(map(len, out.values())), 'candidates', sum(map(len, mine.values())), 'ours')
def seg(I, k, z, e):
    w = next(x for x in R('data/words.json') if x['k'] == k); s = D.Sent(); s.t = []
    import re
    for q in re.findall(r'[，。！？；：、“”…—《》]|[^，。！？；：、“”…—《》]+', z): s.t += [q] if D.PUNCT.match(q) else I['segment'](q)
    D.retoken(s, w['w']); p = I['pinyin'](s.t); assert w['w'] in s.t, (k, z, s.t)
    p[s.t.index(w['w'])] = w['p']
    return (s.t, p, D.british(e), 'own', sorted((min((y['lv'] for y in I['by'].get(a, ())), default=9) for a in s.t if D.CJK.search(a) and a != w['w']), reverse=True), True)
def choose(xs):
    """Up to MOST sentences, ours first, spread over three grades, no two alike."""
    def grade(lv): return 0 if not lv or lv[0] <= 3 else 1 if lv[0] <= 5 and sum(x > 3 for x in lv) <= 2 else 2
    pool = collections.defaultdict(list)
    for x in xs:
        t, p, e, src, lv, hit = x; n = sum(1 for a in t if D.CJK.search(a))
        if src != 'own' and (n < 4 or n > 18) or SRC[src] > 1 and not hit or src != 'course' and src != 'own' and (lv and lv[0] >= 9 or sum(v >= 7 for v in lv) > 1): continue
        pool[grade(lv)].append((SRC[src], abs(n - 9), ''.join(t), x))
    for g in pool: pool[g].sort(key=lambda z: z[:3])
    out, sets, ens = [], [], set()
    while len(out) < MOST and any(pool.values()):
        for g in (0, 1, 2):
            while pool[g]:
                x = pool[g].pop(0)[3]; a = {c for c in ''.join(x[0]) if D.CJK.search(c)}
                if x[2].lower() in ens or any(len(a & b) / len(a | b) > (.9 if x[3] == 'own' else .55) for b in sets): continue
                out.append((x, g)); sets.append(a); ens.add(x[2].lower()); break
            if len(out) >= MOST: break
    return sorted(out, key=lambda z: z[1])
def ease():
    """hard(words, the word taught): what else in the sentence the learner may not know: [words above level 5], [level 5 words the course has not reached yet]."""
    H, W, lv = R('data/hsk.json'), R('data/words.json'), {}
    for l in ('1', '2', '3', '4', '5', '6', '7-9'):
        for x in H[l].split(): lv.setdefault(x, int(l[0]))
    at = {}; [at.setdefault(w['w'], i) for i, w in enumerate(W)]
    seen = {c for w, l in lv.items() if l <= 4 for c in w}; known = lambda x: lv.get(x, 99) <= 4
    names = set(R('content/extra.json')['pinyin']) | set('于 成 铁 服 抽烟 挥手 着手 英文 北京 上海 广州 昆明 西安 成都 南京 杭州 苏州 重庆 天津 深圳 云南 四川 长城 王 李 张 刘 陈 春节 英语 法国 德国 日本 美国 英国 韩国 泰国'.split())
    def hard(t, w):
        up, new, i = [], [], at[w]
        for x in t:
            if x == w or not D.CJK.search(x) or known(x) or x in names or x in at and at[x] < i: continue
            if x in at: new.append(x)
            elif x in lv or not (all(c in seen for c in x) or any(known(x[:j]) and known(x[j:]) for j in range(1, len(x)))): up.append(x)
        return up, new
    return hard
def build(d):
    hard = ease()
    cand, mine = pickle.load(open(d + '/library.pkl', 'rb')); W = R('data/words.json'); os.makedirs(ROOT + '/data/lib', exist_ok=True); n = {}
    bad = set(R('content/library-out.json')) if os.path.exists(ROOT + '/content/library-out.json') else set()
    for th in range(1, 17):
        S, at, K = [], {}, {}
        for w in W:
            if w['th'] != th: continue
            K[w['k']] = r = []
            # the word taught is the one thing new in its sentences; where fewer than eight are so easy, one more word of this level is let in
            xs = [(x, hard(x[0], w['w'])) for x in mine.get(w['k'], []) + cand[w['k']] if ''.join(x[0]) not in bad]
            got = choose([x for x, h in xs if not h[0] and not h[1]])
            if len(got) < 8:
                ens = {x[2].lower() for x, _ in got}; got = sorted(got + [y for y in choose([x for x, h in xs if not h[0] and len(h[1]) == 1]) if y[0][2].lower() not in ens][:8 - len(got)], key=lambda z: z[1])
            for (t, p, e, src, _, _), g in got:
                z = ''.join(t)
                if z not in at: at[z] = len(S); S.append([t, p, e, SRC[src]])
                r.append([at[z], g])
            n[w['k']] = len(r)
        json.dump({'s': S, 'w': K}, open(f'{ROOT}/data/lib/{th}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    v = sorted(n.values()); print('sentences per word: least', v[0], 'middle', v[len(v) // 2], 'all', sum(v)); print({a: sum(x >= a for x in v) for a in (1, 2, 4, 6, 8, 10, 12, 16)})
    return n
if __name__ == '__main__': {'gather': gather, 'build': build}[sys.argv[1]](sys.argv[2])
