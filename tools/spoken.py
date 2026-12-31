"""The pinyin above every sentence, corrected as the last step of making the data.

  python3 tools/spoken.py            goes through data/ (lessons, library, dictionary examples) and writes what changes
  python3 tools/spoken.py check      only says what would change (nothing should, in published data)

Three things happen, in this order:
  1 READ   a character with several readings gets the one its sentence asks for. Each rule was decided by hand after two independent
           sources (pypinyin with its phrase dictionary, and the g2pW model) were compared with ours over every sentence.
  2 WORDS  a word has one spelling everywhere: the one on its card.
  3 SANDHI 一 and 不 are written as they are said: yí and bú before a fourth tone, yì before the others; yī in numbers, dates and at the end.
The text itself is never touched.
"""
import glob, json, os, re, sys, unicodedata
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', '')
HAN = re.compile('[\u3400-\u9fff〇]'); LAT = re.compile('[a-zāáǎàēéěèōóǒòī]', re.I)

# word: spelling, wherever it stands as a word of its own
WORDS = {'查查': 'chácha', '谁': 'shéi', '老婆': 'lǎopo', '网上': 'wǎngshang', '口袋': 'kǒudai', '队伍': 'duìwu', '值得': 'zhídé', '熟悉': 'shúxi', '留下': 'liúxia', '费用': 'fèiyong', '玫瑰': 'méigui',
         '月饼': 'yuèbing', '等等': 'děngdeng', '谈谈': 'tántan', '聊聊': 'liáoliao', '想想': 'xiǎngxiang', '安娜': 'Ānnà', '招呼': 'zhāohu', '那里': 'nàlǐ', '城里': 'chénglǐ', '这': 'zhè', '脏': 'zāng',
         '十二': 'shí’èr', '十二点': 'shí’èr diǎn', '十二月': 'shí’èryuè', '第二': 'dì’èr', '第二天': 'dì’èr tiān', '西安': 'Xī’ān', '星期二': 'xīngqī’èr', '一路平安': 'yílù píng’ān', '便宜': 'piányi', '大夫': 'dàifu', '熊猫': 'xióngmāo', '人家': 'rénjia', '东边': 'dōngbian', '大方': 'dàfang', '媳妇': 'xífu', '结实': 'jiēshi',
         '出息': 'chūxi', '每个': 'měigè', '看不见': 'kànbujiàn', '地道': 'dìdao', '举一反三': 'jǔyīfǎnsān', '独一无二': 'dúyīwú’èr', '数一数二': 'shǔyī-shǔ’èr', '一一': 'yīyī', '吊儿郎当': 'diào’erlángdāng'}

# (sentence pattern with the character in brackets, its reading). The character must be a word of its own there.
READ = [(re.compile(a), b) for a, b in [
    ('去那儿(得)倒|开水(得)放|理论(得)联系|之前(得)分类', 'děi'), ('极(地)特有', 'dì'), ('买一个(还)你|按时(还)|没(还)我', 'huán'), ('[一二两三四五六七八九十几](行)(?:土豆|写|字|文字|树)', 'háng'),
    ('里(头)还', 'tou'), ('(空)着', 'kòng'), ('(咖啡吧)[。？，]', 'kāfēi ba'), ('(?:^|[。！？“])(啊)？', 'á'), ('(?:^|[。！？“：])(啊)[！，]', 'ā'), ('鼻子上(长)|不(长)刺|，(长)有|我(长)痘', 'zhǎng'),
    # sentences other people wrote (the dictionary): read by hand where a second reader disagreed
    ('(?<![积消])极(地)|低(地)法|海(地)的首|^此(地)为|(?:本|外)(地)人|繁殖(地)|斯山(地)|坐(地)铁', 'dì'), ('(?:宝气|疼爱|不舍)(地)', 'de'), ('(场)(?:大型|话剧|电影|比赛|球|棒球|关于|阅兵|好戏|音乐|演出|演唱)|棒球(场)', 'chǎng'), ('(教)', 'jiāo'), ('信什么(教)|说(教)|诸(教)|(教)学楼|私(教)', 'jiào'),
    ('不(得)有自|种瓜(得)|种豆(得)|筹(得)的|会(得)头|者(得)人|曾经(得)过|焉(得)虎|二(得)三|(得)破伤风|是习(得)性', 'dé'), ('，准(得)|必(得)缴', 'děi'), ('上(得)了|下(得)了|解(得)了', 'de'), ('(弹)', 'tán'), ('(待)(?:着|几天|在|两周|过|到|一夜)', 'dāi'),
    ('(?:是|品|百|患了|属)(种)', 'zhǒng'), ('(中)了|不(中)嘞', 'zhòng'), ('革命(中)|验(中)', 'zhōng'), ('刮(倒)|就不(倒)|发现(倒)在|(倒)下来|就(倒)了下', 'dǎo'), ('(铺)[上了满着]', 'pū'), ('(上铺)[满着]', 'shang pū'),
    ('于(干)|她(干)|事(干)|用(干)|(干)这', 'gàn'), ('(当)个|(当)天气', 'dāng'), ('(当)(?:饵|诱饵|抹布|柴火)', 'dàng'), ('(撒)了花|果酱(撒)|面(撒)', 'sǎ'), ('(切)', 'qiē'), ('(?:列|信|方)(佛)', 'fó'), ('(?:峻|紧|人)(哪)', 'na'), ('是(空)|(空)即', 'kōng'),
    ('书(还)回', 'huán'), ('(?:玛丽|诸国)(都)', 'dōu'), ('(柏)柏语|(柏)霖', 'bó'), ('半天(假)|诞节(假)', 'jià'), ('(重)刷|(重)见', 'chóng'), ('(?:^|[。！？“])(哇)[，！]', 'wā'), ('^(呀)，', 'yā'), ('分(行)', 'háng'), ('张(相)吧', 'xiàng'),
    ('有(难)，|于(难)', 'nàn'), ('在(削)|皮(削)', 'xiāo'), ('买了(只)|万(只)', 'zhī'), ('(刀把)蛋糕', 'dāo bǎ'), ('(?:何|呜|卫)(塞)', 'sài'), ('易(长)|们(长)得', 'zhǎng'), ('在(量)|斗(量)', 'liáng'), ('总重(量)', 'liàng'), ('魔(都)|帝(都)', 'dū'),
    ('幼(仔)', 'zǐ'), ('们(查)', 'chá'), ('一(曲)', 'qǔ'), ('天(挣)', 'zhèng'), ('脸(涨)', 'zhàng'), ('古典(乐)', 'yuè'), ('一(卷)', 'juǎn'), ('贝(贾)', 'jiǎ'), ('线(缝)', 'féng'), ('(几)近', 'jī'), ('啤酒(吧)', 'ba'), ('(晕)过去', 'yūn'),
    ('(拽)', 'zhuài'), ('(藉)机', 'jiè'), ('格(勒)', 'lè'), ('三(哩)', 'lǐ'), ('(屏)着', 'bǐng'), ('(彷)佛', 'fǎng'), ('(扎)了一个马尾', 'zā'), ('(盛)着', 'chéng'), ('比(耶)', 'yē'), ('(击中要害)', 'jīzhòng-yàohài'),
    ('(都)会', 'dōu'), ('镶嵌(着)|推(着)|带(着)|起(着)', 'zhe'), ('(给)体育', 'gěi'), ('(赚)得', 'zhuàn'), ('(炸)(?:薄|肉|一点|鸡)', 'zhá'), ('码(更)', 'gèng'), ('(划)了一根', 'huá'), ('，(别)扭扭', 'bié'),
    ('洗漱包(落)|钥匙(落)', 'là'), ('(哪)种', 'nǎ'), ('财宝(藏)', 'cáng'), ('我(数)着', 'shǔ'), ('要(看)护照', 'kàn'),
    ('有钱(人家)|许了(人家)', 'rénjiā'), ('(?:进|厅堂，下|上)(得了)', 'deliǎo'), ('没有?(精神)[。地]|^他(精神)很好', 'jīngshen'), ('没有(把手)', 'bǎshou'),
    ('感到(背)上', 'bèi'), ('一(场)(?:中式)?婚礼|一(场)小型音乐会', 'chǎng'),
    ('还没(倒)过来|房子(倒)了|迷(倒)了|会(倒)下来', 'dǎo'), ('度(假)', 'jià'), ('让他人(干)|那么(干)会', 'gàn'), ('烧(干)了', 'gān'),
    ('闹钟(调)到|(调)到六', 'tiáo'), ('走(调)了|跑(调)', 'diào'), ('决定(当)个工程师|(当)我还是个', 'dāng'), ('把我(当)自己人', 'dàng'),
    ('(教)阅读|(教)孩子|能(教)我|(教)统计', 'jiāo'), ('(切)得|土豆(切)|(切)不动|(切)到手', 'qiē'), ('拍照(片)', 'piàn'),
    ('(?:画画|调|盖|点|门|桃|耳眼|小眼|抽空|这团)(儿)', 'r'), ('(数)不过来|(数)到', 'shǔ'), ('围绕着太阳(转)', 'zhuàn'), ('生命(中)', 'zhōng'), ('说(中)了|选(中)了|猜(中)', 'zhòng'),
    ('热，她(扇)个', 'shān'), ('好评(哦)', 'o'), ('^(哦)[，！]|“(哦)，', 'ò'), ('(都)会赞成|(都)会迷路', 'dōu'), ('都(结)上', 'jiē'), ('刚(炸)好', 'zhá'), ('“(唉)，来了', 'āi'), ('(?<!“)(唉)，(?!来了)|“(唉)，(?!来了)', 'ài'),
    ('戴(着)手套|架(着)眼镜|支(着)头', 'zhe'), ('(好)学生', 'hǎo'), ('手机(呀)|快来(呀)|是你(呀)', 'ya'), ('抽了一点儿(血)|(血)', 'xiě'), ('[献用输验热鲜止心]的?(血)', 'xuè'),
    ('他(为)张师傅|自己(为)业余|选他(为)总统|选她(为)主席', 'wéi'), ('头发(长)回', 'zhǎng'), ('家(长)会', 'zhǎng'), ('现在(过)一次马路', 'guò'),
    ('怎么(地)，', 'dì'), ('睡不(着)', 'zháo'),
    # 过 after what was done or lived through is light; it keeps its tone when it means to pass, to cross, to spend
    ('(?:参加|碰见|恋爱|相处|闹|经历|骗|学|念|从事|去|见|读|吃|写|居住|试|听说|工作|住|爱|讲|出|回来|亲|听|哭|剪|尝试|喂|登|访问|卖|没有|亏|有|提起|骑|说)(过)(?!马路|生日|海关)|看(过)(?:大象|最|她|他|这封|第一)|想(过)(?:会|后果)|谁翻(过)我', 'guo')]]
NOT = re.compile('胜过我去$')

MARKS = {'\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4}
# other people's sentences that are not Mandarin, are spelt wrongly, or are politics: no place in a dictionary for learners
DROP = re.compile('[搿覅倷𫽋恘囥垟嗲囡趿袂著]|阿拉(?:上海|两|手)|呢件|今日铺头|予日|今朝晏|昨日我伯伯|足欢喜|能做咾|吾爱|少相|觉的有|觉的这|拧檬|你得处境|我上班带着笔|带着眼镜|剁骨刀|刘晓波|习近平|毛泽东|六四|共产|武统|主权|台湾(?!口音|最大|的(?:森林|货币|最大))|维吾尔|反动|无产者|红二代|草泥马')
def drop(n):
    """takes them out of the dictionary's lists of examples; returns how many"""
    if isinstance(n, dict): return sum(map(drop, n.values()))
    if not isinstance(n, list): return 0
    bad = [x for x in n if isinstance(x, list) and len(x) > 2 and all(isinstance(y, str) for y in x[:3]) and HAN.search(x[0]) and ' ' in x[0] and DROP.search(x[0].replace(' ', ''))]
    for x in bad: n.remove(x)
    return len(bad) + sum(map(drop, n))

def tone(p):
    """the tone of the first syllable of p: 1 to 4, 5 when it has none"""
    s = unicodedata.normalize('NFD', p)
    m = re.match("[^\u0300\u0301\u0304\u030c' ’-]*?[aeiouümn]\u0308?([\u0300\u0301\u0304\u030c])", s); v = re.search('[\u0300\u0301\u0304\u030c]', s)
    if not v: return 5
    first = re.match(r'[bpmfdtnlgkhjqxzcsryw]*h?(?:[aeiouv]\u0308?[\u0300\u0301\u0304\u030c]?)+(?:n(?!\W?[aeiou])g?(?![aeiou])|r(?![aeiou]))?', s.lower())
    t = first and re.search('[\u0300\u0301\u0304\u030c]', first[0]); return MARKS[t[0]] if t else 5
YI, BU = {4: 'yí', 1: 'yì', 2: 'yì', 3: 'yì'}, {4: 'bú'}
NUM = re.compile('[零〇一二三四五六七八九十百千万亿第]')

def sandhi(t, p):
    n = len(t); out = list(p)
    for i in range(n - 1, -1, -1):                                # from the end: what a character does depends on the one after it as it is said
        a, b = t[i], p[i]
        if not LAT.search(b): continue
        nxt = i + 1 < n and HAN.match(t[i + 1] or '') and p[i + 1]; before = t[i - 1] if i and HAN.search(t[i - 1]) else ''
        if a == '不':
            if before and nxt and t[i + 1][0] == before[-1] and len(before) == 1: out[i] = 'bu'           # 能不能
            elif nxt: out[i] = 'bú' if tone(out[i + 1]) == 4 and t[i + 1] != '不' else 'bù'
        elif a == '一':
            if not nxt: continue
            w = t[i + 1]
            if before[-1:] in tuple('第零〇一二三四五六七八九十月号') or re.match('[月号零〇一二三四五六七八九十]', w) and w not in ('月饼',) or w in ('日',) and before.endswith('月') or w in ('楼', '流', '等奖') or w == '等' and ''.join(t[i + 1:i + 3]) == '等奖' or w == '点' and re.search('夜|夜里|夜间|中午|下午|凌晨|上午', ''.join(t[max(0, i - 1):i])) or w == '层' and ''.join(t[i:i + 3]) in ('一层能', '一层扩大') or w in ('年级',): out[i] = 'yī'
            elif before and w[0] == before[-1] and len(before) == 1 and len(w) == 1: out[i] = 'yi'        # 看一看
            else: out[i] = YI.get(tone(out[i + 1]), 'yí')
        elif len(a) > 1 and ('一' in a or '不' in a): out[i] = inside(a, b)
    return out

# inside a longer word: the same, character by character
KEEP1 = re.compile('^一一|举一|独一|数一|第一|之一|[周期拜]一|一月|一号|一楼|一等奖|一流|一线|一九|十一|统一|唯一|单一|万一|同一$|一五|[一二三四五六七八九]十一|零一|一二|知一|其一|不一$')
SOFT = re.compile('^(?:(.)不\\1|.不[着了起及上来下到]|差不多)')           # 能不能, 睡不着, 受不了, 来不及: 不 between is light
SYL = re.compile(r"(?:zh|ch|sh|[bpmfdtnlgkhjqxzcsryw])?[aeiouü]+(?:ng(?![aeiouü])|n(?![aeiouü])|r(?![aeiouü]))?", re.I)
def syllables(p, n):
    """the n syllables of p as [start, end], or None where the spelling does not show them"""
    q, where = '', []
    for i, ch in enumerate(p):
        b = ''.join(x for x in unicodedata.normalize('NFD', ch) if x not in MARKS)
        q += unicodedata.normalize('NFC', b)[:1]; where.append(i)
    out = [m.span() for m in SYL.finditer(q)]
    if len(out) < n:                                             # xiān (one) and xī'ān are told apart by the marks: two marks are two syllables
        cut = []
        for a, b in out:
            marks = [k for k in range(a, b) if any(x in MARKS for x in unicodedata.normalize('NFD', p[k]))]
            cut += [(a, marks[1]), (marks[1], b)] if len(marks) > 1 else [(a, b)]
        out = cut
    return out if len(out) == n else None
def inside(a, b):
    z = [c for c in a if HAN.match(c)]; z = z[:-1] if len(z) > 1 and z[-1] == '儿' and b.endswith('r') else z; at = syllables(b, len(z))
    if not at: return b
    said = [b[x:y] for x, y in at]; out = list(said)
    for i, c in enumerate(z):
        nxt = i + 1 < len(z)
        if c == '不' and ''.join(z) in ('可不', '可不是') or c == '不' and i and (len(z) == 3 or ''.join(z) in ('活不下去', '站不住脚')) and (said[i].lower() == 'bu' or SOFT.match(''.join(z[i - 1:]))): new = 'bu'
        elif c == '不': new = 'bú' if nxt and tone(said[i + 1]) == 4 else 'bù'
        elif c == '一' and nxt and not KEEP1.search(''.join(z[max(0, i - 1):i + 3])): new = 'yi' if i and z[i - 1] == z[i + 1] and len(z) == 3 else YI.get(tone(said[i + 1]), 'yí')
        elif c == '一': new = 'yī'
        elif c == '着' and i and z[i - 1] == '不': new = 'zháo'
        else: continue
        out[i] = new[0].upper() + new[1:] if said[i][0].isupper() else new
    r, end = '', 0
    for (x, y), o in zip(at, out): r += b[end:x] + o; end = y
    return r + b[end:]

def fix(t, p):
    p = list(p); at, k = {}, 0
    for i, a in enumerate(t):
        at[k] = i; k += len(a)
        if a in WORDS and LAT.search(p[i]) and syllables(p[i], len(a)): p[i] = WORDS[a] if p[i][0].islower() or a in ('西安', '安娜') else WORDS[a][0].upper() + WORDS[a][1:]
    s = ''.join(t)
    for x, y in READ:
        for m in x.finditer(s):
            for g in range(1, (m.lastindex or 0) + 1):
                if m[g] and m.start(g) in at and t[at[m.start(g)]] == m[g] and not NOT.search(s[:m.start(g)]): p[at[m.start(g)]] = y
    return [x.replace("'", '’') for x in sandhi(t, p)]      # one apostrophe everywhere

# a character shown with one of its words, where its commonest reading is not the one the word has
CHAR = {'茄': {'番茄': 'qié'}, '吧': {'酒吧': 'bā'}}

def walk(n, note):
    """every {t: [...], p: [...]} and every pair of lists of words and pinyin"""
    if isinstance(n, dict):
        if isinstance(n.get('t'), list) and isinstance(n.get('p'), list) and len(n['t']) == len(n['p']): q = fix(n['t'], n['p']); note(n['t'], n['p'], q); n['p'] = q
        if isinstance(n.get('x'), list) and isinstance(n.get('xp'), list): q = [fix([a], [b])[0] for a, b in zip(n['x'], n['xp'])]; note(n['x'], n['xp'], q); n['xp'] = q
        if isinstance(n.get('c'), str) and n.get('c') in CHAR and n.get('w') in CHAR[n['c']]: q = CHAR[n['c']][n['w']]; note([n['c']], [n['p']], [q]); n['p'] = q
        w = next((n[k] for k in ('w', 'k', 'c') if isinstance(n.get(k), str) and HAN.search(n[k])), 0)
        if w and isinstance(n.get('p'), str) and ' ' not in n['p']: q = fix([w], [n['p']]); note([w], [n['p']], q); n['p'] = q[0]
        for v in n.values(): walk(v, note)
    elif isinstance(n, list):
        if len(n) > 1 and all(isinstance(x, list) and x and all(isinstance(y, str) for y in x) for x in n[:2]) and len(n[0]) == len(n[1]) and any(HAN.search(x) for x in n[0]) and not any(re.search('[a-z]{3}', x) and HAN.search(x) for x in n[0]) and any(re.search('[a-zāáǎàēéěèōóǒò]', x) for x in n[1]) and not any(HAN.search(x) for x in n[1]): q = fix(n[0], n[1]); note(n[0], n[1], q); n[1] = q
        elif len(n) > 2 and all(isinstance(x, str) for x in n[:3]) and HAN.search(n[0]) and not HAN.search(n[1]) and len(n[0].split(' ')) == len(n[1].split(' ')):      # the dictionary's examples: words and pinyin with a space between
            a, b = n[0].split(' '), [x.replace('_', ' ') for x in n[1].split(' ')]; q = fix(a, b); note(a, b, q); n[1] = ' '.join(x.replace(' ', '_') for x in q)
        else:
            for v in n: walk(v, note)

def main(mode=''):
    changed = {}
    def note(t, p, q):
        for i, (a, b, c) in enumerate(zip(t, p, q)):
            if b != c: changed.setdefault((a, b, c), []).append(''.join(t[:i]) + '[' + a + ']' + ''.join(t[i + 1:]))
    for f in sorted(glob.glob(R + 'theme*.json') + glob.glob(R + 'more*.json') + glob.glob(R + 'summit/*.json') + [R + x + '.json' for x in ('words', 'grammar', 'cloud-explorer')] + glob.glob(R + 'lib/*.json') + glob.glob(R + 'dict/[ef][0-9]*.json')):
        raw = open(f, encoding='utf-8').read(); d = json.loads(raw); gone = drop(d) if '/dict/' in f else 0; walk(d, note); new = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
        if mode != 'check' and json.loads(raw) != d: open(f, 'w', encoding='utf-8').write(new)
        if gone: changed.setdefault(('sentences', '', 'taken out'), []).extend([os.path.basename(f)] * gone)
    f = R + 'cloud-lex.txt'; raw = open(f, encoding='utf-8').read(); rows = [x.split('\t') for x in raw.split('\n')]
    for x in rows:
        if len(x) > 2 and HAN.search(x[0]) and LAT.search(x[1]) and len(x[0]) > 1 and ' ' not in x[1] and x[0] not in ('一级', '一等', '一类'): q = fix([x[0]], [x[1]]); note([x[0]], [x[1]], q); x[1] = q[0]
    new = '\n'.join('\t'.join(x) for x in rows)
    if mode != 'check' and new != raw: open(f, 'w', encoding='utf-8').write(new)
    return changed
if __name__ == '__main__':
    c = main(*sys.argv[1:2]); print(sum(map(len, c.values())), 'readings changed,', len(c), 'kinds')
    if '-v' in sys.argv or 'check' in sys.argv:
        for (a, b, d), v in sorted(c.items(), key=lambda x: -len(x[1])): print(a, b or '-', '->', d, len(v), ' | '.join(v[:int(os.environ.get('N', 2))])[:220])
