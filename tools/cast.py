"""Who speaks each line: twelve voices chosen by the owner by ear, each person in the course always the same one, picked the same way every time."""
import hashlib, re
# d..: designed voices (Qwen3-TTS, Apache 2.0, a voice made from a written description; no real person). zf_/zm_: Kokoro, for lone words nobody has read.
F = ('zf_002', 'zf_018'); M = ('zm_012', 'zm_011')                     # the word voices
WOMEN = ('d01', 'Vivian', 'd10', 'd06', 'd05'); MEN = ('d03', 'd11', 'd02', 'zm_012', 'd08', 'd04', 'd07')
AGES = {'d05': 1, 'd04': 2, 'd07': 1}                                  # the old voices turn up now and then, not every few lines; everyone else counts 4
NARRATOR = 'd10'
h = lambda s: int(hashlib.md5(s.encode()).hexdigest(), 16)
CAST = {'林晓雨': 'd01', '姥姥': 'd05', '周岚': 'd06', '王大爷': 'd04', '周明': 'd07', '赵总': 'd08', '马克': 'd03', '陈浩': 'd02', '小张': 'Vivian'}
woman = lambda v: v in WOMEN or v in F
def pick(vs, s):
    bag = [v for v in vs for _ in range(AGES.get(v, 4))]; v = bag[h('voice' + s) % len(bag)]
    return v if v != 'zm_012' or not set(vs) - set(F + M) else pick(tuple(x for x in vs if x != 'zm_012'), s + '*')   # turned down for sentences on 27 December 2026: too even, no feeling; its lines go to the others
def lean(t):
    if re.search('我(的)?(老公|丈夫|男朋友)|我们姐妹', t): return WOMEN[:4]
    if re.search('我(的)?(老婆|妻子|女朋友|太太)|我们兄弟', t): return MEN[:5]
# a line of the story said on its own is still said by the person whose line it is
SAID = {'我的宝贝回来了！快让我看看。': 'd05', '姥姥，我回来看望您了！': 'd01'}
def voice(t): return SAID.get(t) or pick(lean(t) or (WOMEN if h(t) % 2 else MEN), t)
def pair(a, b):
    a, b = a.replace(' ', ''), b.replace(' ', '')
    man = lambda g: g[0] in MEN
    ga = lean(a) or ((WOMEN if man(lean(b)) else MEN) if lean(b) else (WOMEN if h(a) % 2 else MEN)); gb = WOMEN if man(ga) else MEN
    return pick(ga, a), pick(gb, b)
def who(w):
    if w in CAST: return CAST[w]
    if re.search('奶奶|婆', w): return 'd05'
    if re.search('大爷|爷爷|外公', w): return 'd07'
    if re.search('妈|阿姨|姑', w): return 'd06'
    if re.search('爸|叔|伯|师傅|教授|经理|老板', w): return pick(('d08', 'd11'), w)
    if re.search('姐|妹|女|太太|护士|妻|安娜|美|丽', w): return pick(WOMEN[:3], w)
    if re.search('哥|弟|男|先生|丈夫|儿子|大伟|刚', w): return pick(('d03', 'd11', 'd02', 'zm_012'), w)
    return pick(('d01', 'Vivian', 'd10', 'd03', 'd11', 'd02', 'zm_012', 'd06'), w)
