"""Builds what the Cloud tab reads: data/cloud-*.json. docs/cloud.md says where each source comes from and its licence.
  python3 tools/cloud.py text            the translator's examples and the Explorer's groups (content/cloud-*.json -> data/)
  python3 tools/cloud.py lex DIR         the analyzer's word list and the open synonym data; DIR holds cedict_ts.u8 (CC-CEDICT)
                                         and, when there, zh.min.jsonl (Wiktionary through kaikki.org, cut down)
Light and quick (seconds); it never touches the course build."""
import json, re, sys, os, math, unicodedata, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
def W(p, o):
    s = json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(ROOT, p), 'w', encoding='utf-8').write(s); print(p, len(s.encode()) // 1024, 'KB')
HAN = re.compile(r'[\u3400-\u9fff〇]')
LV = {'1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7-9': 7}

# ---------- the HSK list: word -> (pinyin, level, part of speech) ----------
def hsk():
    out = {}
    for i, l in enumerate(open(os.path.join(ROOT, 'content/hsk2026.tsv'), encoding='utf-8')):
        if not i: continue
        _, lv, _, _, w, p, pos = l.rstrip('\n').split('\t')
        w = re.sub(r'（.*?）|\(.*?\)', '', w).split('｜')[0].split('|')[0].strip()
        p = re.sub(r"[ \-]", '', p.split('｜')[0].split('|')[0].split('/')[0]).strip()
        if w and HAN.search(w) and (w not in out or LV[lv] < out[w][1]): out[w] = (p, LV[lv], re.sub(r'[（）()]', '', pos))
    return out

# ---------- pinyin ----------
MARK = {'a': 'āáǎà', 'e': 'ēéěè', 'i': 'īíǐì', 'o': 'ōóǒò', 'u': 'ūúǔù', 'ü': 'ǖǘǚǜ'}
def mark(s):
    s = s.replace('u:', 'ü').replace('U:', 'Ü')
    m = re.fullmatch(r'([a-zA-ZüÜ]+)([1-5])', s)
    if not m: return s
    b, t = m[1], int(m[2])
    if t == 5: return b
    lo = b.lower()
    i = lo.find('a') if 'a' in lo else lo.find('e') if 'e' in lo else lo.find('ou') if 'ou' in lo else max((k for k, c in enumerate(lo) if c in 'iouü'), default=-1)
    return b if i < 0 else b[:i] + MARK[lo[i]][t - 1] + b[i + 1:]
def join(ns):
    """numbered syllables -> one word of pinyin, with an apostrophe before a syllable that starts with a, e or o"""
    out = ''
    for s in ns.split():
        m = mark(s).lower() if not s[0].isupper() else mark(s)
        if out and unicodedata.normalize('NFD', m)[0] in 'aeoAEO' and out[-1].isalpha(): out += '’'
        out += m
    return out
T4 = set('àèìòùǜ'); T123 = set('āēīōūǖáéíóúǘǎěǐǒǔǚ')
ORD = re.compile(r'^一[月号日流级等楼班期类些一二三四五六七八九十百千万亿]')
def sandhi(w, p):
    """CC-CEDICT writes 一 and 不 with their own tones; the course writes them as they are said inside a word."""
    if re.match(r'^(周|星期|礼拜)', w) or re.search(r'[一二三四五六七八九十]月$', w): p = p[0].lower() + p[1:]
    if len(w) > 1 and w[0] == '一' and p.startswith('yī') and not ORD.match(w):
        nxt = next((c for c in p[2:] if c in T4 or c in T123), '')
        p = ('yí' if nxt in T4 else 'yì' if nxt else 'yī') + p[2:]
    return p
SOLO = {'了': 'le', '着': 'zhe', '得': 'de', '的': 'de', '地': 'de', '个': 'gè', '不': 'bù', '一': 'yī', '啊': 'a', '吧': 'ba', '呢': 'ne', '吗': 'ma', '呗': 'bei', '啦': 'la', '嘛': 'ma', '还': 'hái', '都': 'dōu', '为': 'wèi', '长': 'cháng', '行': 'xíng', '要': 'yào', '好': 'hǎo', '把': 'bǎ', '被': 'bèi', '会': 'huì', '和': 'hé', '中': 'zhōng', '大': 'dà', '只': 'zhǐ', '种': 'zhǒng', '重': 'zhòng', '更': 'gèng', '当': 'dāng', '给': 'gěi', '看': 'kàn', '倒': 'dào', '差': 'chà', '少': 'shǎo', '便': 'biàn', '相': 'xiāng', '应': 'yīng', '转': 'zhuǎn', '难': 'nán', '教': 'jiāo', '数': 'shù', '乐': 'lè', '觉': 'jué', '过': 'guò', '没': 'méi', '那': 'nà', '哪': 'nǎ', '几': 'jǐ', '间': 'jiān', '处': 'chù', '空': 'kōng', '干': 'gàn', '发': 'fā', '分': 'fēn', '将': 'jiāng', '量': 'liàng', '调': 'tiáo', '累': 'lèi', '弄': 'nòng', '谁': 'shéi', '似': 'sì', '曾': 'céng', '朝': 'cháo', '系': 'xì', '藏': 'cáng', '率': 'lǜ', '传': 'chuán', '兴': 'xìng', '强': 'qiáng', '切': 'qiē', '挑': 'tiāo', '担': 'dān', '散': 'sàn', '背': 'bèi', '喝': 'hē', '划': 'huà', '假': 'jiǎ', '降': 'jiàng', '结': 'jié', '尽': 'jìn', '卷': 'juǎn', '卡': 'kǎ', '露': 'lù', '落': 'luò', '闷': 'mèn', '蒙': 'méng', '磨': 'mó', '宁': 'nìng', '铺': 'pū', '任': 'rèn', '塞': 'sāi', '扇': 'shàn', '省': 'shěng', '盛': 'shèng', '似乎': 'sìhū', '宿': 'sù', '挣': 'zhèng', '钻': 'zuān', '作': 'zuò', '此': 'cǐ', '谨': 'jǐn', '与': 'yǔ', '之': 'zhī', '于': 'yú', '须': 'xū', '该': 'gāi', '本': 'běn', '较': 'jiào', '盏': 'zhǎn', '燃': 'rán'}
_py = None
def guess(t):
    global _py
    if _py is None:
        from pypinyin import lazy_pinyin, Style
        _py = lambda s: ''.join(lazy_pinyin(s, style=Style.TONE, neutral_tone_with_five=False, errors='ignore'))
    return _py(t)
PUNCT = re.compile(r'^[，。！？；：、“”‘’（）《》…—\-,.!?;:\'"()\s]+$')
def tokens(text, H, C):
    """'我 得{děi} 走 。' -> (['我','得','走','。'], ['wǒ','děi','zǒu',''])"""
    ts, ps = [], []
    for raw in text.split():
        m = re.fullmatch(r'(.+?)\{(.+)\}', raw); t = m[1] if m else raw
        if PUNCT.match(t): p = ''
        elif m: p = m[2]
        elif len(t) == 1 and t in SOLO: p = SOLO[t]
        elif t in H: p = H[t][0]
        elif t in C: p = C[t][0]
        elif not HAN.search(t): p = ''
        else: p = guess(t)
        ts.append(t); ps.append(p)
    return ts, ps

# ---------- CC-CEDICT ----------
def cedict(d):
    """simplified -> (pinyin, [meanings]) for the first reading that is not only a name or a variant; and traditional -> simplified"""
    out, t2s, f = {}, {}, os.path.join(d, 'cedict_ts.u8')
    if not os.path.exists(f): return out, t2s
    for l in open(f, encoding='utf-8'):
        m = re.match(r'(\S+) (\S+) \[(.+?)\] /(.+)/', l)
        if not m: continue
        tr, s, p, g = m.groups()
        if tr != s: t2s.setdefault(tr, s)
        if not HAN.search(s): continue
        gs = [x for x in g.split('/') if x and not re.match(r'(CL:|variant of|old variant|surname |see |also written|abbr\. for|used in )', x)]
        weak = p[0].isupper() or not gs
        if not gs: gs = [x for x in g.split('/') if x and not x.startswith('CL:')]
        if s in out and (not out[s][2] or weak): continue
        out[s] = (sandhi(s, join(p)), gs, weak)
    return out, t2s
def short(gs, n=64):
    g = '; '.join(re.sub(r'\s*\((?:bound form|coll\.|literary|old|dialect|Tw|PRC|fig\.|lit\.|idiom|loanword|slang|Internet slang|archaic|polite|honorific)\)\s*', ' ', x).strip() for x in gs[:3])
    g = re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', '', re.sub(r'[\u3400-\u9fff]+\|', '', g))).strip()
    while len(g) > n and '; ' in g: g = g.rsplit('; ', 1)[0]
    return g[:n].strip()

def lex(d):
    H = hsk(); C, t2s = cedict(d); own = R('data/dict.json')
    freq = {}
    try:
        import jieba
        for l in open(os.path.join(os.path.dirname(jieba.__file__), 'dict.txt'), encoding='utf-8'):
            w, f, *_ = l.split(' '); freq[w] = int(f)
    except Exception as e: print('no frequency list:', e)
    gl = lambda w: (own[w] if isinstance(own.get(w), str) else own[w][0] if w in own else short(C[w][1]) if w in C else '')
    gl2 = lambda w: (lambda g: g[1] if isinstance(g, list) else g)(gl(w))
    rows = {}
    for w, (p, lv, pos) in H.items(): rows[w] = [SOLO.get(w, p) if len(w) == 1 else p, lv, pos, gl2(w), freq.get(w, 0)]
    # beyond the list: the commoner words and every character CC-CEDICT knows that people really write
    for w, (p, gs, weak) in C.items():
        if w in rows: continue
        f = freq.get(w, 0)
        if (len(w) == 1 and (f > 0 or not weak)) or (2 <= len(w) <= 4 and f >= 180 and not (weak and f < 2000)):
            rows[w] = [SOLO.get(w, p), 8, '', gl2(w), f]
    # everyday words the list writes only inside longer entries
    if rows.get('越来越', [0, 8])[1] == 8: rows['越来越'] = ['yuèláiyuè', 2, '副', 'more and more', 9000]
    rows['没'] = ['méi', 1, '副、动', 'not (did not, have not)', freq.get('没', 90000)]
    for dd, py, en in zip('一二三四五六日天', ['yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'rì', 'tiān'], ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Sunday']):
        for head, hp in (('周', 'zhōu'), ('星期', 'xīngqī')):
            if not (head == '周' and dd == '天') and rows.get(head + dd, [0, 8])[1] == 8: rows[head + dd] = [hp + py, 2, '名', en, 4000]
    tot = sum(r[4] for r in rows.values()) or 1
    for w, r in rows.items():
        f = r[4] or {1: 3000, 2: 1500, 3: 700, 4: 300, 5: 120, 6: 60, 7: 20, 8: 3}[r[1]]
        r[4] = max(1, round(-math.log(f / tot) * 10))   # cost: the rarer the word, the higher
    txt = '\n'.join('\t'.join([w, r[0], str(r[1]), r[2], r[3], str(r[4])]) for w, r in sorted(rows.items(), key=lambda x: (x[1][1], x[0])))
    open(os.path.join(ROOT, 'data/cloud-lex.txt'), 'w', encoding='utf-8').write(txt)
    print('data/cloud-lex.txt', len(rows), 'words', len(txt.encode()) // 1024, 'KB', collections.Counter(r[1] for r in rows.values()))
    rel(d, H, t2s, rows)

def rel(d, H, t2s, rows):
    """Synonyms and antonyms from Wiktionary, kept only when both words are in the HSK list (so both are standard Mandarin)."""
    f = os.path.join(d, 'zh.min.jsonl')
    if not os.path.exists(f): print('no Wiktionary extract: data/cloud-rel.json left as it is'); return
    simp = lambda w: t2s.get(w) or ''.join(t2s.get(c, c) for c in w)
    syn, ant = collections.defaultdict(list), collections.defaultdict(list)
    for l in open(f, encoding='utf-8'):
        if '"syn": []' in l and '"ant": []' in l and l.count('"syn": []') == l.count('"syn"') and l.count('"ant": []') == l.count('"ant"'): continue
        o = json.loads(l); w = simp(o['w'])
        if w not in H: continue
        for key, into in (('syn', syn), ('ant', ant)):
            for x in o.get(key, []) + [y for s in o['s'] for y in s.get(key, [])]:
                x = simp(x)
                if x in H and x != w and x not in into[w]: into[w].append(x)
    # Wiktionary lists dialect words beside standard ones, and a dialect word can look like a Mandarin word that means
    # something else (對手 is 'to help' in Min, 'opponent' in Mandarin). Keep a pair only when our own short meanings of
    # the two words share a word, or when they share a character and a part of speech. Fewer pairs, all of them sound.
    STOP = set('to a an the of be is or and in on at for with one not sth sb up out make do get have it by as from into than very more'.split())
    pos = lambda w: set(filter(None, H[w][2].split('、')))
    key = lambda w: {x[:5] for x in re.findall(r'[a-z]+', ' '.join(re.split(r'[,;(]', rows[w][3].lower())[:2])) if x not in STOP and len(x) > 2}   # the first two meanings only
    DENY = {frozenset(x) for x in (('桌子', '柜台'), ('弟弟', '兄弟'), ('退役', '退休'), ('冰棍儿', '冰'))}   # read and found wrong
    raw = {k: list(v) for k, v in syn.items()}
    for a in list(syn):
        syn[a] = [b for b in raw[a] if frozenset((a, b)) not in DENY and key(a) & key(b) and (not pos(a) or not pos(b) or pos(a) & pos(b))]
        if not syn[a]: del syn[a]
    raw = {k: list(v) for k, v in ant.items()}
    for a in list(ant):
        ant[a] = [b for b in raw[a] if not key(a) & key(b) and a in raw.get(b, ()) and len(a) == len(b)]   # each page names the other
        if not ant[a]: del ant[a]
    W('data/cloud-rel.json', {'syn': {k: v[:8] for k, v in sorted(syn.items())}, 'ant': {k: v[:6] for k, v in sorted(ant.items())}})
    print(len(syn), 'words with synonyms,', len(ant), 'with antonyms')

def text(d=None):
    H = hsk(); C = cedict(d)[0] if d else {}
    if not C:   # the pinyin of words outside the HSK list, from the word list already built
        p = os.path.join(ROOT, 'data/cloud-lex.txt')
        if os.path.exists(p):
            for l in open(p, encoding='utf-8'):
                w, py, *_ = l.split('\t'); C[w] = (py,)
    src = R('content/cloud-translator.json'); out = {'modes': src['modes'], 'examples': []}
    for e in src['examples']:
        def modes(src): return {k: dict(zip('tp', tokens(zh, H, C)), n=note) for k, (zh, note) in src.items()}
        o = {'id': e['id'], 'label': e['label'], 'en': e['en']}
        if 'senses' in e: o['senses'] = {'ask': e['senses']['ask'], 'list': [{'id': x['id'], 'label': x['label'], 'm': modes(x['m'])} for x in e['senses']['list']]}
        else: o['m'] = modes(e['m'])
        if 'alt' in e: o['alt'] = dict(zip('tp', tokens(e['alt'][1], H, C)), n=e['alt'][0])
        out['examples'].append(o)
    pass   # the translator left the app (31 December 2026); content/cloud-translator.json stays as it was written
    p = os.path.join(ROOT, 'content/cloud-explorer.json')
    if os.path.exists(p):
        src = R(p); gs = []
        for g in src['groups']:
            ws = []
            for w in g['w']:
                t, py = tokens(w['x'], H, C); word = re.sub(r'\{.*?\}', '', w['w'])
                wp = re.search(r'\{(.+)\}', w['w'])
                ws.append({'w': word, 'p': wp[1] if wp else tokens(word, H, C)[1][0], 'g': w['g'], 'u': w['u'], 'x': {'t': t, 'p': py, 'e': w['e'], 'i': t.index(word) if word in t else -1}})
            gs.append({'id': g['id'], 'k': g.get('k', 'syn'), 'lv': g['lv'], 'tip': g['tip'], 'w': ws})
        W('data/cloud-explorer.json', {'groups': gs, 'ant': src.get('ant', [])})

if __name__ == '__main__':
    a = sys.argv[1:] or ['text']
    if a[0] == 'lex': lex(a[1]); text(a[1])
    else: text(a[1] if len(a) > 1 else None)
