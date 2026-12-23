"""Who speaks each line: two women and two men, chosen the same way every time."""
import hashlib, re
F=('zf_002','zf_018');M=('zm_012','zm_011')
h=lambda s:int(hashlib.md5(s.encode()).hexdigest(),16)
CAST={'林晓雨':'zf_002','姥姥':'zf_018','周岚':'zf_018','王大爷':'zm_011','周明':'zm_011','赵总':'zm_011','马克':'zm_012','陈浩':'zm_012'}
def lean(t):
    if re.search('我(的)?(老公|丈夫|男朋友)|我们姐妹',t): return F
    if re.search('我(的)?(老婆|妻子|女朋友|太太)|我们兄弟',t): return M
def voice(t):
    g=lean(t) or (F if h(t)%2 else M); return g[0] if h(t)//7%3 else g[1]
def pair(a, b):
    a, b = a.replace(' ', ''), b.replace(' ', '')
    ga = lean(a) or ((M if lean(b) is F else F) if lean(b) else (F if h(a) % 2 else M)); gb = M if ga is F else F
    return ga[0] if h(a) // 7 % 3 else ga[1], gb[0] if h(b) // 7 % 3 else gb[1]
woman = lambda v: v in F
def who(w):
    if w in CAST: return CAST[w]
    if re.search('妈|阿姨|奶奶|姐|妹|女|太太|护士|婆|姑',w): return 'zf_018' if h(w)%2 else 'zf_002'
    if re.search('爸|叔|大爷|爷|哥|弟|男|先生|伯|师傅',w): return 'zm_011' if h(w)%2 else 'zm_012'
    return (F+M)[h(w)%4]
