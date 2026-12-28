"""What an English word is in Chinese, best answer first: data/dict/w0.json and w1.json. With it a search for an English word starts with the word a teacher
would give, and an English word is known to be one (js/dictionary.js).
  {w: one line for each English word: the word, a tab, how common it is (one letter, a to z), "!" for a name or a word few would mean, then its Chinese words as numbers in base 36, best first;
  after "~" when they only come close (no Chinese word in the dictionary says exactly that)
   r: the rarer Chinese words these answers start with, whole}
The answers weigh three things: the dictionary's own meanings (where in the entry the word stands), the translation tables of the English
Wiktionary (CC BY-SA 4.0; a meaning that more languages translate counts more), and how common the Chinese word is. Forms go to their plain word
(lemmatization-lists, ODbL), words without an answer to a synonym (WordNet 3.1, its own free license). Frequency: wordfreq (CC BY-SA 4.0).
python3 tools/dict_en.py WORK   where WORK has wk_*.json (translation tables: {word: [[pos, [[languages, sense, [chinese]]]]]}), en.json (word lists), wn/"""
import glob, json, math, os, re, sys, collections
import wordfreq
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'dict'); X = sys.argv[1]
R = lambda f: json.load(open(f, encoding='utf-8'))
ix = R(D + '/index.json'); W = ix['words'].split('\n'); N = ix['n']; T2S = dict(zip(ix['trad'], ix['simp'])); C, CUT = ix['cut'][:2]; E, EC, F = ix['hsk']
ID = {}
for i, w in enumerate(W): ID.setdefault(w, i)
simp = lambda s: ''.join(T2S.get(c, c) for c in s)
B36 = lambda n: (B36(n // 36) if n > 35 else '') + '0123456789abcdefghijklmnopqrstuvwxyz'[n % 36]
Z = lambda w: wordfreq.zipf_frequency(w, 'en')
# ---- the dictionary's own meanings
gl = collections.defaultdict(dict); DULL = (1, .25, .3, .35, .15, .3, .15)
def norm(s):
    s = re.sub(r'\([^)]*\)', ' ', s.lower()).replace('’', "'"); s = re.sub(r'\s+', ' ', s).strip(" .!?'\"")
    return re.sub(r'^(to be|to|a|an|the|be) (?=\S)', '', s)
def put(w, i, v):
    if v > gl[w].get(i, 0): gl[w][i] = v
def entry(i, ss):
    far = 0
    for s in filter(None, ss):
        kind = s[1] if len(s) > 1 else 0; m = DULL[kind]
        if re.search(r'\((Tw|Taiwan|slang|dialect|archaic|literary|old|vulgar|Internet)', s[0]): m *= .55
        for k, seg in enumerate(re.split(r'[;,/]| or ', re.sub(r'\([^)]*\)', lambda x: x[0].replace(',', ' ').replace(';', ' '), s[0]))):
            x = norm(seg)
            if x and len(x) < 40: put(x, i, m / (1 + .3 * far + .1 * k))
        far += 1
for f in glob.glob(D + '/e[0-9]*.json') + glob.glob(D + '/f[0-9]*.json'):
    n = int(re.search(r'(\d+)\.json', f)[1]); base = n * E if '/e' in f[-9:] and os.path.basename(f)[0] == 'e' else EC + n * F
    for k, row in enumerate(R(f)): entry(base + k, row[0])
# ---- the translation tables
wk = collections.defaultdict(lambda: collections.defaultdict(float))
for f in sorted(glob.glob(X + '/wk_*.json')):
    for w, poss in R(f).items():
        tot = max(s[0] for p, S in poss for s in S)
        for pos, S in poss:
            for n, sense, zh in S:
                share = (n / tot) ** .6 * (.4 if re.search(r'slang|archaic|obsolete|heraldry|music|physics|nautical|chess|dated|vulgar', sense) else 1); seen = 0; had = set()
                for t in zh:
                    for form in dict.fromkeys(simp(x.strip()) for x in t.split('/')):
                        form = form if form in ID else re.sub('[的了…]+$', '', form); i = ID.get(form)
                        if i is None or i in had: continue
                        had.add(i); v = share / (1 + .22 * seen); seen += 1
                        a = wk[w.lower()]; a[i] = max(a[i], v) + .15 * min(a[i], v)
# ---- together
HAND = {'the': '这 那 该', 'a': '一 个', 'an': '一 个', 'is': '是 在', 'am': '是 我是', 'are': '是', 'was': '是', 'were': '是', 'be': '是 在 当', 'been': '是 去过 过', 'being': '是 存在', 'has': '有', 'had': '有', 'have': '有 吃', 'having': '有', 'my': '我的 我',
  'your': '你的 你们 您', 'his': '他的 他', 'her': '她 她的', 'its': '它 它的', 'our': '我们 我们的 咱们', 'their': '他们 他们的 她们', 'mine': '我的 矿 地雷', 'yours': '你的', 'hers': '她的 她', 'ours': '我们的 我们', 'theirs': '他们的 他们', 'hi': '你好 嗨 喂', 'hello': '你好 喂 您好 哈喽', 'hey': '嘿 喂 你好', 'not': '不 没 没有 别', "don't": '别 不要 不', 'dont': '别 不要 不', 'does': '做', 'did': '做 干', "can't": '不能 不会 不可以', 'cant': '不能 不会 不可以',
  'of': '的', 'to': '到 去 向 给 对', 'and': '和 跟 与 而且 又', 'or': '或者 还是 或', 'got': '得到 有 收到', 'gotten': '得到', 'gonna': '要 会 将要', 'wanna': '想 要 想要', 'gotta': '得 必须 要', 'ok': '好 行 可以', 'okay': '好 行 可以', 'yeah': '对 是 嗯', 'yep': '对 是 嗯', 'yes': '是 对 好 是的', 'no': '不 没有 不是 不行', 'nope': '不 不是 没有',
  'football': '足球 橄榄球', 'soccer': '足球', 'won': '赢 获得', 'subway': '地铁', 'bye': '再见 拜拜', 'thanks': '谢谢 感谢', 'please': '请 麻烦', 'sorry': '对不起 不好意思 抱歉', 'lol': '哈哈 呵呵', 'mom': '妈妈 妈', 'mum': '妈妈 妈', 'dad': '爸爸 爸', 'someone': '有人 某人', 'somebody': '有人 某人', 'something': '什么 东西 某事', 'anyone': '任何人 谁', 'anybody': '任何人 谁', 'everyone': '大家 每个人 人人', 'everybody': '大家 每个人', 'nobody': '没人 没有人', 'nothing': '没什么 没有', 'without': '没有 不', 'let': '让', 'lets': '吧 让 咱们', "let's": '吧 咱们', 'more': '更 多 更多', 'most': '最 大多数 大部分', 'very': '很 非常 十分', 'just': '就 刚 只 刚才 正好', 'would': '会 要', 'could': '能 可以', 'should': '应该 该', 'will': '会 要 将 遗嘱', 'can': '能 会 可以 罐头', 'may': '可以 可能 五月', 'might': '可能 也许', 'must': '必须 得 一定',
  'us': '我们 美国', 'me': '我', 'it': '它', 'they': '他们 她们 它们', 'them': '他们 她们 它们', 'this': '这 这个', 'that': '那 那个', 'these': '这些', 'those': '那些', 'here': '这里 这儿', 'there': '那里 那儿 有', 'when': '什么时候 时候 当', 'where': '哪里 哪儿', 'how': '怎么 怎么样 多么', 'why': '为什么 怎么', 'which': '哪 哪个', 'who': '谁', 'what': '什么', 'whose': '谁的 谁', 'gotcha': '明白 知道', 'cheers': '干杯 谢谢', 'left': '左 左边 离开 剩下', 'right': '对 右 右边 权利', 'women': '女人 妇女 女性', 'men': '男人 男性', 'mall': '商场 购物中心', 'wife': '妻子 老婆 太太', 'husband': '丈夫 老公 先生', 'boyfriend': '男朋友 男友', 'girlfriend': '女朋友 女友', 'lie': '躺 说谎 谎言', 'saw': '看见 看到 锯', 'spring': '春天 弹簧 春季 泉', 'fall': '秋天 掉 摔倒', 'well': '好 井', 'like': '喜欢 像 好像', 'love': '爱 喜欢 爱情', 'miss': '想 想念 错过 小姐', 'fine': '好 罚款', 'cool': '酷 凉快 凉', 'hot': '热 辣 烫', 'cold': '冷 感冒 凉', 'wifi': '无线网络 上网 网络', 'app': '应用 软件', 'phone': '手机 电话', 'cellphone': '手机', 'fun': '好玩 有意思 有趣', 'chicken': '鸡 鸡肉', 'duck': '鸭子 鸭', 'beef': '牛肉', 'pork': '猪肉', 'orange': '橙子 橘子 橙色', 'china': '中国 瓷器', 'chinese': '中文 汉语 中国人', 'english': '英语 英文', 'gas': '汽油 气体 煤气', 'check': '检查 支票 买单', 'bill': '账单 买单', 'date': '日期 约会', 'dates': '日期 枣', 'watch': '看 手表', 'letter': '信 字母', 'light': '灯 光 轻', 'kind': '种类 善良 种', 'mean': '意思 刻薄', 'means': '意思 办法 手段', 'second': '第二 秒', 'still': '还 仍然 还是', 'even': '甚至 连 都', 'lot': '很多 许多', 'lots': '很多 许多', 'bit': '一点儿 有点儿', 'rich': '有钱 丰富 富', 'pretty': '漂亮 好看 美丽', 'cute': '可爱', 'handsome': '帅', 'boring': '无聊 没意思', 'bored': '无聊', 'nice': '好 不错 友好', 'smart': '聪明 智能 机灵', 'smarter': '更聪明 聪明', 'ready': '准备好 准备好了 准备', 'anti': '反', 'himself': '自己 他自己 他', 'herself': '自己 她自己 她', 'itself': '本身 自己', 'myself': '自己 我自己 我', 'themselves': '自己 他们自己 他们', 'ourselves': '自己 我们自己 我们', 'yourself': '自己 你自己', 'yourselves': '自己 你们自己 你们', 'whom': '谁', 'upon': '在 上', 'yo': '嘿 喂', 'nah': '不 不是', 'yup': '对 是 嗯', 'congrats': '恭喜 祝贺', 'legit': '合法 真的 正规', 'whilst': '当 一边 同时', 'yum': '好吃 真香', 'yummy': '好吃 美味', 'duh': '当然', 'jeez': '天啊 哎呀', 'wow': '哇 天啊', 'dunno': '不知道', 'gimme': '给我', 'til': '直到 到', 'thru': '通过 穿过', 'credible': '可信 可靠', 'believable': '可信', 'residential': '住宅', 'presidential': '总统', 'hashtag': '标签 话题', 'blogging': '博客', 'addictive': '上瘾', 'mega': '超级', 'heck': '见鬼', 'unborn': '未出生', 'book': '书 预订 订', 'example': '例子 比如 例如 榜样', 'mad': '生气 疯', 'sick': '生病 病 恶心', 'cop': '警察', 'cops': '警察', 'guys': '大家 你们 小伙子', 'guy': '家伙 男人 小伙子', 'folks': '大家 人们', 'stuff': '东西', 'ones': '一', 'per': '每', 'info': '信息', 'photo': '照片', 'pic': '照片 图片', 'pics': '照片 图片', 'movie': '电影', 'soda': '汽水', 'fries': '薯条', 'grandma': '奶奶 外婆 姥姥', 'grandpa': '爷爷 外公 姥爷', 'pho': '河粉', 'dim sum': '点心', 'dumpling': '饺子 包子', 'dumplings': '饺子', 'toilet': '厕所 洗手间 马桶', 'restroom': '洗手间 卫生间 厕所', 'bathroom': '卫生间 浴室 洗手间', 'credit card': '信用卡', 'good night': '晚安', 'how much': '多少 多少钱', 'thank you': '谢谢', 'excuse me': '不好意思 对不起 请问', "you're welcome": '不客气', 'welcome': '欢迎 不客气', 'vibe': '气氛 氛围', 'cringe': '尴尬 畏缩', 'pretty much': '差不多', 'smartphone': '智能手机 手机', 'internet': '互联网 网络 上网', 'iphone': '苹果 手机', 'xmas': '圣诞节', 'veggie': '蔬菜 素', 'vegan': '素食 吃素', 'gym': '健身房 体育馆', 'jealous': '嫉妒 羡慕 吃醋', 'storytelling': '讲故事', 'kungfu': '功夫 武术', 'kung fu': '功夫 武术', 'favorite': '最喜欢 最爱 最喜爱 喜欢', 'favorites': '最爱 收藏', 'vpn': '翻墙', 'uber': '打车', 'shanghai': '上海', 'how are you': '你好吗 你怎么样', "how's it going": '怎么样 最近怎么样', "what's up": '怎么了 怎么样', 'spicy': '辣', 'salty': '咸', 'sour': '酸', 'sweet': '甜 可爱'}
UK = dict(x.split(':') for x in ix['us'].split(' ')); US = {}
for a, b in UK.items(): US.setdefault(b, a)      # colour -> color
LEM = collections.defaultdict(list)
for l in open(X + '/wn/lemmatization-en.txt', encoding='utf-8-sig'):
    p = l.strip().split('\t')
    if len(p) == 2: LEM[p[1].lower()].append(p[0].lower())
for l in ('woman women', 'man men', 'child children', 'foot feet', 'tooth teeth', 'person people'):
    a, b = l.split(); LEM[b] = [a]
def score(w):
    g, t = gl.get(w, {}), wk.get(w, {}); r = {}
    for i in set(g) | set(t):
        f = 1.05 - math.log10(i + 40) / 5.6; f = max(.08, f)
        r[i] = (g.get(i, 0) + 1.25 * t.get(i, 0) + (.35 if i in g and i in t else 0)) * (.12 + f)
    return r
def best(r, n=8):
    o = sorted(r.items(), key=lambda x: -x[1]); a = [i for i, v in o if v > o[0][1] * .2]; c = [i for i in a if i < C]
    return (c if len(c) > 2 else [i for i in a if i < 60000 or i in a[:2]])[:n]
SYN = collections.defaultdict(list)
for pos in ('adj', 'adv', 'verb', 'noun'):
    data = {}
    for l in open(f'{X}/wn/wordnet31/data.{pos}', encoding='latin-1'):
        if l[0] == ' ': continue
        a = l.split(' '); n = int(a[3], 16); data[a[0]] = ([re.sub(r'\(.*', '', a[4 + 2 * k]).lower().replace('_', ' ') for k in range(n)], [x for x in re.findall(r'& (\d{8}) ' + pos[0], l)])
    for l in open(f'{X}/wn/wordnet31/index.{pos}', encoding='latin-1'):
        if l[0] == ' ': continue
        a = l.split(); p = int(a[3]); off = a[6 + p:][:3]; w = a[0].replace('_', ' ')
        for o in off: SYN[w] += [x for x in data[o][0] if x != w]
        for o in off[:2]:
            for q in data[o][1][:4]: SYN[w] += data[q][0][:2] if q in data else []
PLUS = collections.defaultdict(list); ALL = {}
P1 = {'n': 'noun', 'v': 'verb', 'a': 'adj', 'r': 'adv', 's': 'adj'}
for pos in P1.values():
    for l in open(f'{X}/wn/wordnet31/data.{pos}', encoding='latin-1'):
        if l[0] != ' ': a = l.split(' '); n = int(a[3], 16); ALL[pos, a[0]] = ([re.sub(r'\(.*', '', a[4 + 2 * k]).lower().replace('_', ' ') for k in range(n)], re.findall(r'[+\\] (\d{8}) ([nvasr]) (\w\w)', l))
for (pos, o), (ws, to) in ALL.items():
    for off, p, nn in to:
        k = int(nn[:2], 16)
        if 0 < k <= len(ws) and (P1[p], off) in ALL: PLUS[ws[k - 1]] += ALL[P1[p], off][0][:2]
RUDE = set(re.search(r"RUDE = set\('([^']+)'", open(os.path.dirname(os.path.abspath(__file__)) + '/dict_fix.py').read())[1].split())
lists = {w: n for w, z, n in R(X + '/en.json')}
names = {w for w in list(gl) if re.fullmatch('[a-z]{2,}', w)} | {w for w in wk if re.fullmatch('[a-z]{2,}', w)}
keys = {w for w, n in lists.items() if Z(w) >= (2 if n <= 50 else 2.4 if n <= 60 else 2.8)} | {w for w in names if Z(w) >= 2.6 and (w in lists or w in wk)} | set(HAND)
keys |= {w for w in UK if re.fullmatch('[a-z]+', w)} | {w for w in US if re.fullmatch('[a-z]+', w)}
keys |= {w for w in wk if re.fullmatch("[a-z]+([ '-][a-z]+){1,3}", w) and Z(w) >= 2.2}
wk['wifi'] = wk.get('wi-fi', {})
for w in [k for k in keys if '-' in k]: keys.add(w.replace('-', ' ')); wk[w.replace('-', ' ')] = wk[w]
# a name that is far more often a slip of the finger (teh for the) is no word of its own
for w in [w for w in keys if re.fullmatch('[a-z]{3,6}', w) and lists.get(w, 99) > 50 and Z(w) < 3.6]:
    if any(Z(w[:k] + w[k + 1] + w[k] + w[k + 2:]) > Z(w) + 2.4 for k in range(len(w) - 1)): keys.discard(w)
out, near, empty = {}, set(), []
def forms(w):
    r = []
    for x in LEM.get(w, []): r.append(x)
    for a, b in (('ies', 'y'), ('es', ''), ('s', ''), ('ied', 'y'), ('ed', ''), ('ed', 'e'), ('ing', ''), ('ing', 'e'), ('er', ''), ('est', ''), ('ier', 'y'), ('iest', 'y'), ('ly', ''), ('ily', 'y'), ("'s", '')):
        if w.endswith(a) and len(w) - len(a) > 2 and (w[:-len(a)] + b) in keys: r.append(w[:-len(a)] + b)
    return list(dict.fromkeys(x for x in r if x != w))
for w in sorted(keys):
    if w in HAND: out[w] = [ID[c] for c in HAND[w].split() if c in ID] + [i for i in best(score(w), 6)]; out[w] = list(dict.fromkeys(out[w]))[:8]; continue
    r = score(w)
    for a in (US.get(w), UK.get(w)):
        if a:
            for i, v in score(a).items(): r[i] = max(r.get(i, 0), v * .98)
    weak = not r or max(r.values()) < .25
    for k, l in enumerate(forms(w)[:2]):
        m = .85 if weak or w not in wk else .35
        for i, v in score(l).items(): r[i] = max(r.get(i, 0), v * m)
    if not r:
        for k, s in enumerate(dict.fromkeys(SYN.get(w, []) + [y for l in forms(w)[:1] for y in SYN.get(l, [])] + PLUS.get(w, []) + [y for l in forms(w)[:1] for y in PLUS.get(l, [])])):
            if k > 7: break
            for i, v in score(s).items(): r[i] = max(r.get(i, 0), v * .4 / (1 + .2 * k))
        if r: near.add(w)
    b = best(r, 4 if w in near else 8)
    if b or w in lists: out[w] = b
    if not b: empty.append(w)
let = lambda z: chr(97 + max(0, min(25, round((z - 1.5) / 6 * 25))))
UK.update({w: re.sub('iz(?=(e|es|ed|er|ers|ing|ation|ations|ational)$)', 'is', w) for w in list(out) if re.fullmatch('[a-z]{3,}iz(e|es|ed|er|ers|ing|ation|ations|ational)', w) and not re.search('size|prize|seize|citiz|deniz', w)}); US.update({b: a for a, b in UK.items()})
for a, b in UK.items():   # either spelling gives the same
    if out.get(a): out[b] = out[a]
G = {}
def get(i):
    f = (i - C) // CUT
    if f not in G: G[f] = R(f'{D}/h/{f}.json')
    g, k = G[f], (i - C) % CUT; return f"{B36(i)}\t{W[i]}\t{g['t'].get(str(k), '')}\t{g['p'][k]}\t{g['g'][k]}"
have = set(); plain = lambda w: w in HAND or ' ' in w or lists.get(w, 99) <= 40 or lists.get(w, 99) <= 55 and Z(w) >= 3.5
for n, ws in enumerate(([w for w in out if Z(w) >= 4 or w in HAND], [w for w in out if Z(w) < 4 and w not in HAND])):   # the commonest words are on the phone first
    rare = sorted({i for w in ws for i in out[w][:1] if i >= C and Z(w) >= 3.2} - have); have |= set(rare)
    d = {'w': '\n'.join(f"{w}\t{let(Z(w))}{'' if plain(w) else '!'}{'~' if w in near else ''}{' '.join(map(B36, out[w]))}" for w in ws if out[w]), 'r': '\n'.join(get(i) for i in rare)}
    json.dump(d, open(f'{D}/w{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(n, len(ws), len(rare), os.path.getsize(f'{D}/w{n}.json') // 1024, 'KB')
# the words that mistakes are mended to (data/dict/fix.json, tools/dict_fix.py) hold all of these too
fx = R(D + '/fix.json'); zs = dict(zip(fx['w'].split(' '), fx['z'])); lo, hi = 1.0, 7.5
for w in out:
    if out[w] and re.fullmatch('[a-z]{2,20}', w) and w not in RUDE and w not in zs and w not in US and Z(w) >= 2.4: zs[w] = chr(97 + max(0, min(25, round((Z(w) - lo) / (hi - lo) * 25))))
fx['w'] = ' '.join(sorted(zs)); fx['z'] = ''.join(zs[w] for w in sorted(zs)); json.dump(fx, open(D + '/fix.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('to mend with', len(zs))
print(len(out), 'words', len(near), 'near', len(empty), 'empty')
if len(sys.argv) > 2:
    for w in sys.argv[2].split(','): print(w, '~' if w in near else '', ' '.join(W[i] for i in out.get(w, [])))
    print('EMPTY', *sorted((w for w in empty if w in lists), key=lambda w: -Z(w))[:120])
