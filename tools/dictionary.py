"""Builds the dictionary: data/dict/ from open sources. docs/dictionary.md says what they are and under which licences.
  python3 tools/dictionary.py fetch DIR     download the sources (about 3.2 GB passes through, 400 MB is kept in DIR)
  python3 tools/dictionary.py build DIR     write data/dict/ and print the coverage figures
  python3 tools/dictionary.py gaps DIR L    list the meanings of level L that still need sentences, commonest first
Our own sentences live in content/dict-own.json, our own corrections to meanings in content/dict-senses.json; both are read by build.
The output is the same every time for the same sources."""
import json, re, sys, os, csv, gzip, collections, functools, unicodedata, shutil
import spoken
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import readings as RD
OUT = os.path.join(ROOT, 'data/dict')
R = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
CJK = re.compile(r'[\u3400-\u9fff\U00020000-\U0003ffff〇]')
APO = '’'

# ---------- pinyin ----------
MARK = {'a': 'āáǎà', 'e': 'ēéěè', 'i': 'īíǐì', 'o': 'ōóǒò', 'u': 'ūúǔù', 'ü': 'ǖǘǚǜ', 'n': 'n̄ńňǹ', 'm': 'm̄ḿm̌m̀'}
TONE = {c: (b, i + 1) for b, s in MARK.items() if b not in 'nm' for i, c in enumerate(s)} | {'ń': ('n', 2), 'ň': ('n', 3), 'ǹ': ('n', 4)}
def mark(s):
    """One numbered syllable with its tone mark: 'lu:4' -> 'lǜ'. 'r5' -> 'r'."""
    s = s.replace('u:', 'ü').replace('U:', 'Ü').replace('v', 'ü')
    m = re.fullmatch(r"([a-zA-ZüÜê]+)([1-5])", s)
    if not m: return s
    b, t = m[1], int(m[2])
    if t == 5: return b
    lo = b.lower()
    i = lo.find('a') if 'a' in lo else lo.find('e') if 'e' in lo else lo.find('ou') if 'ou' in lo else max((k for k, c in enumerate(lo) if c in 'iouü'), default=-1)
    if i < 0: return b
    c = MARK[lo[i]][t - 1]
    return b[:i] + (c.upper() if b[i].isupper() else c) + b[i + 1:]
def join(syls, breaks=()):
    out = ''
    for i, s in enumerate(syls):
        if i and (i in breaks or s[:1].isupper() or (syls[i - 1].isupper() and len(syls[i - 1]) == 1 and syls[i - 1].isascii()) or not s[:1].isalpha() or not syls[i - 1][-1:].isalpha()): out += ' '
        elif out and s and TONE.get(s[0].lower(), (s[0].lower(),))[0] in 'aoe' and s.lower() != 'r': out += APO
        out += s
    return out.strip()
def plain(p):
    """'Lǐ’ér' -> 'lier' with ü kept as v: for comparing and searching."""
    return ''.join(TONE.get(c, (c,))[0] for c in unicodedata.normalize('NFC', p.lower()) if c.isalpha()).replace('ü', 'v')
FULL = set('''a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lv lve ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nun nuo nv nve o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te tei teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo r m n ng hm hng'''.split())
@functools.lru_cache(None)
def cut(p, n=0):
    """'yǎnjīng' -> [('yan', 3), ('jing', 1)], or None. n: how many syllables there must be, when known."""
    s, brk, last = [], set(), ' '
    for c in unicodedata.normalize('NFC', p.lower()):
        b, t = TONE.get(c, (c, 0))
        if b.isalpha(): s.append(('v' if b == 'ü' else b, t))
        else: brk.add(len(s))
    L = len(s); sols = []
    def go(i, acc):
        if i == L: sols.append(acc); return
        for k in range(min(6, L - i), 0, -1):
            if any(i < b < i + k for b in brk): continue
            w = ''.join(c for c, _ in s[i:i + k])
            if w not in FULL or sum(t > 0 for _, t in s[i:i + k]) > 1: continue
            if w == 'r' and i == 0: continue
            go(i + k, acc + [(w, max(t for _, t in s[i:i + k]) or 5)])
            if len(sols) > 60: return
    go(0, [])
    if n: sols = [x for x in sols if len(x) == n]
    if not sols: return None
    # spelling rule: a syllable starting with a, o or e inside a word needs an apostrophe, so prefer cuts without one
    return min(sols, key=lambda x: (sum(w[0] in 'aoe' for w, _ in x[1:]), len(x)))
def syl(num): return ('r', 5) if num == 'r5' else (num[:-1].lower().replace('u:', 'v'), int(num[-1])) if num[-1:].isdigit() and len(num) > 1 else (num.lower(), 5)

# ---------- English ----------
UK = dict(x.split(':') for x in '''color:colour behavior:behaviour honor:honour favor:favour favorite:favourite neighbor:neighbour neighborhood:neighbourhood labor:labour harbor:harbour humor:humour rumor:rumour vapor:vapour flavor:flavour odor:odour armor:armour savior:saviour endeavor:endeavour valor:valour vigor:vigour splendor:splendour tumor:tumour parlor:parlour candor:candour rigor:rigour clamor:clamour fervor:fervour ardor:ardour rancor:rancour glamor:glamour demeanor:demeanour misdemeanor:misdemeanour
center:centre theater:theatre fiber:fibre liter:litre meter:metre kilometer:kilometre centimeter:centimetre millimeter:millimetre caliber:calibre somber:sombre specter:spectre luster:lustre scepter:sceptre meager:meagre saber:sabre maneuver:manoeuvre ocher:ochre sepulcher:sepulchre
defense:defence offense:offence pretense:pretence gray:grey plow:plough mold:mould molt:moult smolder:smoulder jewelry:jewellery aluminum:aluminium pajamas:pyjamas mom:mum mommy:mummy tire:tyre catalog:catalogue analog:analogue dialog:dialogue skeptical:sceptical skeptic:sceptic skepticism:scepticism fulfill:fulfil enroll:enrol enrollment:enrolment fulfillment:fulfilment skillful:skilful willful:wilful installment:instalment instill:instil appall:appal distill:distil
traveler:traveller traveling:travelling traveled:travelled canceled:cancelled canceling:cancelling labeled:labelled labeling:labelling modeling:modelling modeled:modelled counselor:counsellor signaling:signalling quarreling:quarrelling quarreled:quarrelled jeweler:jeweller marvelous:marvellous woolen:woollen leveled:levelled leveling:levelling channeling:channelling fueled:fuelled fueling:fuelling dueling:duelling libelous:libellous tranquility:tranquillity tranquilizer:tranquilliser swiveling:swivelling shoveling:shovelling unraveled:unravelled unraveling:unravelling groveling:grovelling chiseled:chiselled chili:chilli
encyclopedia:encyclopaedia anemia:anaemia anesthesia:anaesthesia anesthetic:anaesthetic leukemia:leukaemia hemorrhage:haemorrhage hemoglobin:haemoglobin hemorrhoids:haemorrhoids diarrhea:diarrhoea esophagus:oesophagus estrogen:oestrogen fetus:foetus feces:faeces pediatric:paediatric pediatrics:paediatrics pediatrician:paediatrician orthopedic:orthopaedic orthopedics:orthopaedics gynecology:gynaecology gynecologist:gynaecologist archeology:archaeology archeological:archaeological archeologist:archaeologist medieval:medieval edema:oedema hematology:haematology hemophilia:haemophilia ischemia:ischaemia septicemia:septicaemia
artifact:artefact cozy:cosy story-teller:storyteller draft:draft airplane:aeroplane airplanes:aeroplanes judgment:judgement acknowledgment:acknowledgement aging:ageing ax:axe program:programme programs:programmes check:check donut:doughnut omelet:omelette yogurt:yoghurt whiskey:whisky mustache:moustache pricey:pricey plowing:ploughing analyze:analyse analyzed:analysed analyzing:analysing analyzer:analyser paralyze:paralyse paralyzed:paralysed paralyzing:paralysing catalyze:catalyse hydrolyze:hydrolyse
sulfur:sulphur sulfuric:sulphuric sulfate:sulphate sulfide:sulphide colored:coloured colorful:colourful coloring:colouring colorless:colourless discolored:discoloured honorable:honourable honorary:honorary honored:honoured dishonor:dishonour dishonorable:dishonourable favorable:favourable unfavorable:unfavourable favored:favoured favoring:favouring favoritism:favouritism neighboring:neighbouring neighborly:neighbourly laborer:labourer laboring:labouring humorous:humorous centered:centred centering:centring self-centered:self-centred flavored:flavoured flavoring:flavouring flavorful:flavoursome armored:armoured odorless:odourless behavioral:behavioural misbehavior:misbehaviour molding:moulding moldy:mouldy molded:moulded grayish:greyish defenseless:defenceless offenses:offences pretenses:pretences theatergoer:theatregoer maneuvers:manoeuvres maneuvering:manoeuvring endeavors:endeavours rumored:rumoured vapors:vapours moms:mums'''.split())
del UK['tire']   # to tire is the verb far more often; the wheel is handled below
UK |= {k + 's': v + 's' for k, v in list(UK.items()) if not k.endswith('s') and k + 's' not in UK and v[-1] not in 'yes' or k in ('theater', 'meter', 'liter', 'kilometer', 'centimeter', 'millimeter', 'fiber', 'center')}
KEEPZ = set('size prize seize capsize maize baize assize downsize outsize resize oversize supersize undersize breeze freeze'.split())
def british(s):
    def one(m):
        w = m[0]; lo = w.lower()
        n = UK.get(lo)
        if lo in ('program', 'programs') and re.search(r'comput|softw|code|debug|script|install|\bapp\b|operating system|to program', s): n = None
        if lo in ('meter', 'meters') and re.search(r'gauge|electric|gas|water|parking|taxi|instrument|measuring|power|flow|light meter|reader', s): n = None
        if not n:
            k = re.fullmatch(r'([a-z-]{3,})(iz)(e|es|ed|er|ers|ing|ation|ations|ational)', lo)
            if k and (k[1] + 'ize') not in KEEPZ and k[1] not in ('s', 'pr', 'se', 'resi', 'downs', 'citi', 'deni', 'cit', 'den', 'bl', 'gl'): n = k[1] + 'is' + k[3]
        if not n or w[:1].isupper() and k_name(s, m): return w
        return n.capitalize() if w[:1].isupper() else n
    return re.sub(r"(?<![\w'’])[A-Za-z][A-Za-z-]*[A-Za-z]", one, s).replace('car tire', 'car tyre').replace('tires (', 'tyres (')
def k_name(s, m):   # World Trade Center, Department of Labor: names keep their own spelling; the first word of a sentence does not
    return m.start() > 0 and s[m.start() - 2:m.start() - 1] not in '.!?“"'
STOP = set('to a an the of in on at for and or by with as is be it its from used etc sth sb one s that this which who into out up'.split())
def keys(g):
    """The parts of a gloss that can be compared or looked up: 'to give up; (fig.) to abandon' -> ['give up', 'abandon']"""
    g = re.sub(r'\([^()]*\)|\[[^\]]*\]|"[^"]*"|“[^”]*”', ' ', re.sub(r'\([^()]*\([^()]*\)[^()]*\)', ' ', g))
    out = []
    for p in re.split(r'[;,/!?:]|\s-\s|…|\.\.\.|\be\.g\.|\bi\.e\.', g):
        p = re.sub(r"[^\w\s'’-]|(?<!\w)['’-]|['’-](?!\w)", ' ', p.lower().replace('’', "'")).strip()
        p = re.sub(r'\s+', ' ', p)
        p = re.sub(r"^(?:to be|to|a|an|the|be|very|one's)\s+(?=\w)", '', p)
        p = re.sub(r"\b(?:sb|sth|somebody|something|someone)(?:'s)?\b", '', p); p = re.sub(r'\s+', ' ', p).strip()
        if p and CJK.search(p) is None and p not in out: out.append(p)
    return out
IRR = dict(x.split(':') for x in '''went:go gone:go goes:go did:do done:do does:do was:be were:be is:be are:be am:be been:be had:have has:have made:make came:come saw:see seen:see took:take taken:take got:get gotten:get gave:give given:give knew:know known:know thought:think told:tell said:say found:find left:leave felt:feel kept:keep held:hold brought:bring bought:buy caught:catch taught:teach sold:sell sent:send spent:spend lent:lend built:build lost:lose met:meet paid:pay ran:run sat:sit stood:stand understood:understand won:win wore:wear worn:wear wrote:write written:write ate:eat eaten:eat drank:drink drunk:drink drove:drive driven:drive broke:break broken:break chose:choose chosen:choose fell:fall fallen:fall flew:fly flown:fly forgot:forget forgotten:forget froze:freeze frozen:freeze grew:grow grown:grow hid:hide hidden:hide rode:ride ridden:ride rose:rise risen:rise sang:sing sung:sing slept:sleep spoke:speak spoken:speak stole:steal stolen:steal swam:swim threw:throw thrown:throw woke:wake children:child men:man women:woman people:person feet:foot teeth:tooth mice:mouse lives:life wives:wife knives:knife leaves:leaf better:good best:good worse:bad worst:bad lay:lie lain:lie shot:shoot fought:fight sought:seek hung:hang struck:strike stuck:stick swore:swear tore:tear torn:tear bit:bite bitten:bite blew:blow blown:blow drew:draw drawn:draw led:lead fed:feed bled:bleed fled:flee dealt:deal meant:mean dreamt:dream burnt:burn learnt:learn began:begin begun:begin shook:shake shaken:shake became:become heard:hear dug:dig lit:light died:die dying:die lying:lie tying:tie'''.split())
def stem(w):
    w = w.lower().replace('’', "'"); w = re.sub(r"'s$|s'$", '', w)
    if w in IRR: return IRR[w]
    if len(w) > 4 and w.endswith(('ies', 'ied')): return w[:-3] + 'y'
    if len(w) > 4 and re.search(r'(ss|sh|ch|x|zz)es$', w): return w[:-2]
    if len(w) > 3 and w.endswith('s') and not w.endswith(('ss', 'us', 'is')): w = w[:-1]
    for e in ('ing', 'ed'):
        if len(w) > len(e) + 2 and w.endswith(e) and re.search('[aeiouy]', w[:-len(e)]):
            b = w[:-len(e)]
            if len(b) > 2 and b[-1] == b[-2] and b[-1] not in 'lsz': b = b[:-1]
            return b.rstrip('e') if b.endswith('ee') is False else b
    return w[:-1] if len(w) > 3 and w.endswith('e') and not w.endswith('ee') else w
stem_ = functools.lru_cache(None)(stem)
WORDS_ = lambda s: re.findall(r"[a-zA-Z]+(?:['’][a-z]+)?", s)
def stems(s): return [stem_(stem_(w)) for w in WORDS_(s)]

# ---------- sources ----------
CED, LAN = 'cc-cedict-1.2.1', 'langle-zh-2026.1223.0'
def fetch(D):
    import subprocess, urllib.request, sqlite3
    os.makedirs(D, exist_ok=True)
    for pkg, name in (('cc-cedict@1.2.1', CED), ('@langle/zh@2026.1223.0', LAN)):
        d = os.path.join(D, 'npm/x', name); os.makedirs(d, exist_ok=True)
        subprocess.run(['npm', 'pack', pkg, '--pack-destination', os.path.join(D, 'npm')], check=True)
        subprocess.run(['tar', 'xzf', os.path.join(D, 'npm', name + '.tgz'), '-C', d], check=True)
    os.makedirs(D + '/tatoeba', exist_ok=True); os.makedirs(D + '/wikt', exist_ok=True)
    HF = 'https://huggingface.co/datasets/'
    urllib.request.urlretrieve(HF + 'spdenisov/tatoeba/resolve/main/tatoeba.sqlite3', D + '/tatoeba/t.sqlite3')
    c = sqlite3.connect(D + '/tatoeba/t.sqlite3')
    json.dump(c.execute("select s.id,s.sentence,e.sentence from sentences s join links l on l.id1=s.id join sentences e on e.id=l.id2 and e.language='eng' where s.language='cmn'").fetchall(), open(D + '/tatoeba/pairs.json', 'w'), ensure_ascii=False)
    os.remove(D + '/tatoeba/t.sqlite3')
    out = open(D + '/wikt/zh.min.jsonl', 'w', encoding='utf-8')
    for l in gzip.GzipFile(fileobj=urllib.request.urlopen(HF + 'sudonymously/raw-wiktionary-2026-10-20/resolve/main/raw-wiktextract-data.jsonl.gz')):
        if b'"lang_code": "zh"' in l:
            o = json.loads(l)
            if o.get('lang_code') == 'zh' and o['pos'] not in ('romanization', 'soft-redirect', 'symbol', 'punct', 'letter'): out.write(json.dumps(slim(o), ensure_ascii=False) + '\n')
def slim(o):
    man = lambda s: 'zh_pron' in s and 'Mandarin' in s.get('tags', []) and 'Pinyin' in s.get('tags', [])
    return {'w': o['word'], 'pos': o['pos'], 'f': [[f['form'], f.get('tags', [])] for f in o.get('forms', [])], 'py': [s['zh_pron'] for s in o.get('sounds', []) if man(s)],
            's': [{'g': s.get('glosses'), 't': s.get('tags', []), 'q': s.get('qualifier'), 'x': [[e['text'], e.get('roman'), e.get('english') or e.get('translation'), e.get('tags', [])] for e in s.get('examples', []) if e.get('type') != 'quotation' and 'text' in e]} for s in o['senses']]}

# ---------- meanings ----------
DIALECT = set('Cantonese Hokkien Min Hakka Wu Xiang Gan Jin Teochew Pinghua Hainanese Eastern-Min Northern-Min Southern-Min Taiwanese-Hokkien Singapore Malaysia Philippines Vietnam Hong-Kong Macau Xiamen Quanzhou Zhangzhou Zhangzhou-Hokkien Sichuanese Southwestern-Mandarin Northeastern-Mandarin Zhongyuan-Mandarin Jianghuai-Mandarin Liuzhou Wuhan Dungan dialectal regional Shanghainese Suzhounese Leizhou-Min Puxian-Min Eastern Southern Northern Penang-Hokkien Taiwanese-Hakka'.split())
OLD = set('obsolete archaic Classical dated Old historical-obsolete'.split())
RANK = {'': 0, 'measure': 1, 'name': 2, 'surname': 3, 'old': 4, 'variant': 5, 'note': 6}
def kind(g):
    b = re.sub(r'^(?:\([^)]*\)\s*)+', '', g)
    if re.match(r'(?:an? )?surname\b', b) or b.endswith('(surname)'): return 'surname'
    if re.match(r'(?:(?:archaic|old|early|erhua|Taiwan|Japanese|euphemistic|nonstandard|popular|ancient|graphic|Internet slang)\s+)*(?:variant|form|erhua form) of|also written|alternative (?:form|spelling)|abbr\. to|same as ', b): return 'variant'
    if re.match(r'(?:Taiwan|also|old|Tw|Beijing|coll\.) ?(?:pr\.|pronounced)|\(?(?:Tw|Taiwan) pr\.|used in |see |see also|cf\. |only used in|Kangxi radical|radical ', b): return 'note'
    if re.match(r'(?:classifier|measure word) ', b): return 'measure'
    if re.match(r'\((?:[^)]*\b)?(?:archaic|old|obsolete|old usage)\b', g): return 'old'
    return ''
PLAIN = [(re.compile(a), b) for a, b in ((r'\(bound form\)', '(in compounds)'), (r'\(coll\.\)', '(informal)'), (r'\bcoll\. ', 'informal '), (r'\(fig\.\)', '(figurative)'), (r'\(lit\.\)', '(literal)'), (r'\blit\. ', 'literally '), (r'\bfig\. ', 'figuratively '),
    (r'\(Tw\)', '(Taiwan)'), (r"\bsb's\b", "someone's"), (r'\bsb\b', 'someone'), (r'\bsth\b', 'something'), (r'\babbr\. (?:for|of)\b', 'short for'), (r'\(esp\.\) ?', 'especially '), (r'\besp\. ', 'especially '), (r'\babbr\. to\b', 'short form:'), (r'\betc\.?(?=[ ,;)]|$)', 'etc.'), (r'\bprep\. ', ''), (r'\((?:PRC)\)', '(mainland China)'), (r'\(derog\.\)', '(rude)'), (r'\(loanword\) ?', ''), (r'\(onom\.\)', '(sound)'), (r'\(euph\.\)', '(polite)'), (r'\s*\(loanword\)', ''), (r'\(math\.\)', '(maths)'), (r'(?i)\bchinese chess\b', 'Chinese chess'))]
SAY = [(re.compile(a), b) for a, b in ((r"\bdriver's license", 'driving licence'), (r'\bmovie theat(?:er|re)', 'cinema'), (r'\bmovies\b', 'films'), (r'\bmovie\b', 'film'), (r'\bsoccer\b', 'football'), (r'\bmath\b', 'maths'), (r'\banymore\b', 'any more'), (r'\bgotten\b', 'got'), (r'\bcell ?phone', 'mobile phone'), (r'\bsubway\b', 'underground'), (r'\belevator\b', 'lift'), (r'\btrash\b', 'rubbish'), (r'\bgarbage\b', 'rubbish'), (r'\bsidewalk\b', 'pavement'), (r'\bcandy\b', 'sweets'), (r'\bfall\b(?= (?:is|and winter))', 'autumn'), (r'\bapartment\b', 'flat'), (r'\ban flat\b', 'a flat'), (r'\bgas station\b', 'petrol station'), (r'\bdollars\b', 'dollars'))]
def sentence(e):
    for a, b in SAY: e = a.sub(b, e)
    return british(e)
def clean(g, t2s):
    """Traditional|simplified pairs keep the simplified form; numbered pinyin becomes marked; American spelling becomes British."""
    g = re.sub(r'([^\s|(,;"“]*[\u3400-\u9fff〇][^\s|(,;"“]*)[|／]([^\s\[(,;"“|／]*[\u3400-\u9fff][^\s\[(,;"“|／)]*)', r'\2', g)
    g = re.sub(r'([\u3400-\u9fff〇·，]+)', lambda m: t2s(m[1]), g)
    g = re.sub(r'u ?: ?(?=[1-5n])', 'ü', g)
    g = re.sub(r'\[([^\]]*\d[^\]]*)\]', lambda m: ' (' + join([mark(x) for x in m[1].split()]) + ')', g)
    g = re.sub(r'\s*\(Classifier:[^()]*(?:\([^()]*\)[^()]*)*\)', '', g)
    g = re.sub(r'\bpr\.\s*\(([^)]*)\)', r'pr. \1', re.sub(r'\s*\((?:CL|Classifier):[^()]*(?:\([^()]*\)[^()]*)*\)', '', g)).replace('classifier for', 'measure word for')
    g = g.replace('...', '…').replace(' (as in ', ' (as in ').replace("“", '"').replace("”", '"')
    for a, b in PLAIN: g = a.sub(b, g)
    return british(re.sub(r'\s+', ' ', g).strip(' ;,.'))
LABEL = re.compile(r'^\((?:in compounds|informal|literary|figurative|literal|dialect|slang|Taiwan|old|archaic|polite|courteous|derog\.)\)\s*')

class Syn:
    """Which short glosses mean the same: they stand side by side in one meaning somewhere in the two dictionaries."""
    def __init__(s): s.n = collections.Counter()
    def add(s, g):
        k = [x for x in keys(g) if len(x.split()) < 4][:6]
        for i, a in enumerate(k):
            for b in k[i + 1:]: s.n[min(a, b), max(a, b)] += 1
    def __call__(s, a, b): return s.n[min(a, b), max(a, b)]

def load(D):
    ced = json.load(open(f'{D}/npm/x/{CED}/package/data/dictionary.json', encoding='utf-8'))
    freq = {}
    for i, w in enumerate(json.load(open(f'{D}/npm/x/{LAN}/package/freq.json', encoding='utf-8'))): freq.setdefault(w, i)
    # one traditional character, one simplified: the commonest pairing in the headwords
    c = collections.defaultdict(collections.Counter); words = {}
    for e in ced['all']:
        if len(e[0]) == len(e[1]):
            for a, b in zip(e[0], e[1]): c[a][b] += 1
        words.setdefault(e[0], e[1])
    ch = {a: x.most_common(1)[0][0] for a, x in c.items()}
    ch.update({'著': '着', '乾': '干', '麼': '么', '於': '于', '裏': '里', '擡': '抬', '後': '后', '纔': '才', '僞': '伪', '溼': '湿', '衛': '卫', '綫': '线', '爲': '为', '說': '说', '臺': '台', '檯': '台', '喫': '吃'})
    seg = lambda s: ''.join(ch.get(x, x) for x in s)
    def t2s(s): return words[s] if s in words and len(s) > 1 else seg(s)
    wk = collections.defaultdict(list)
    for l in open(f'{D}/wikt/zh.min.jsonl', encoding='utf-8'):
        o = json.loads(l)
        simp = next((f for f, t in o['f'] if 'Simplified-Chinese' in t and not any('Second' in x or x in ('alternative', 'obsolete') for x in t)), None)
        o['simp'] = simp if simp and len(simp) == len(o['w']) else t2s(o['w'])
        wk[o['simp']].append(o)
    return ced, freq, ch, t2s, wk

def good_tags(s):
    t = set(s['t']); q = (s.get('q') or '')
    if t & DIALECT and not t & {'Standard-Chinese', 'Mainland-China'} or 'no-gloss' in t or re.search('dialect|Cantonese|Hokkien|Min\\b|Hakka|Wu\\b|Teochew|Singapore', q): return False
    return bool(s['g'])
def wpy(o):
    out = []
    for p in o['py']:
        p = re.sub(r'\s*\(.*?\)', '', p).split(' → ')[0].replace("'", APO).strip()
        if re.search('[¹²³⁴⁵]', p) or not p: continue
        for x in re.split(r'[,/]\s*', p):
            x = x.strip()
            if x not in out: out.append(x)
    return out

def group(items, syn, own):
    """Dictionary items that are one meaning said twice ('back', 'behind', 'rear') go together."""
    out = []
    for g in items:
        k, verb = keys(g), bool(re.match(r'(?:\([^)]*\)\s*)*to ', g))
        short = len(g) < 34 and not LABEL.match(g) and not kind(g) and '(' not in g and len(k) == 1
        if short and out and out[-1]['m'] and out[-1]['v'] == verb and len(out[-1]['k']) < 6 and any(syn(a, b) or (a, b) in own or (b, a) in own for a in out[-1]['k'] for b in k):
            out[-1]['g'] += '; ' + g; out[-1]['k'] += k
        else: out.append({'g': g, 'k': list(k), 'm': short, 'v': verb})
    return out

VERB = lambda g: bool(re.match(r'(?:\([^)]*\)\s*)*to ', g))
def alike(q, g, k, syn, n=3):
    """The same meaning in other words, going by how the two dictionaries group words elsewhere."""
    return VERB(q['g']) == VERB(g) and any(syn(a, b) >= n for a in q['k'] for b in k)
def near(a, b):
    """Do two meanings overlap? By a shared part, or by most of their words."""
    if set(a) & set(b): return True
    for x in a:
        for y in b:
            p, q = {s for s in stems(x) if s not in STOP}, {s for s in stems(y) if s not in STOP}
            if p and q and (p == q or len(p & q) >= 2 and len(p & q) / min(len(p), len(q)) > .74): return True
    return False

SIMPLE = lambda k: [(w, 5) if t == 5 else (w, t) for w, t in k]
def same(a, b, word):
    """The same reading, allowing for a neutral tone and for the tone changes of 一 and 不."""
    if len(a) != len(b): return 0
    n = 1
    for i, ((x, s), (y, t)) in enumerate(zip(a, b)):
        if x != y: return 0
        if s != t:
            if 5 in (s, t): n -= .1
            elif i < len(word) and word[i] in '一不': n -= .01
            else: return 0
    return n

def inventory(D):
    ced, freq, ch, t2s, wk = load(D)
    syn = Syn()
    for e in ced['all']:
        for g in ([e[3]] if isinstance(e[3], str) else e[3]): syn.add(g)
    for os_ in wk.values():
        for o in os_:
            for s in o['s']:
                if s['g']: syn.add(s['g'][-1])
    cl = ced['classifierLookup']
    E = {}   # (word, syllables) -> entry
    def make(w, k): return E.setdefault((w, k), {'w': w, 'k': k, 'p': '', 'tr': [], 'raw': [], 'mw': [], 'lv': 8, 'also': '', 'pos': '', 'wk': [], 'hsk': False})
    for e in ced['all']:
        syls = e[2].split(); k = tuple(syl(x) for x in syls)
        x = make(e[1], k); marks = [mark(s) for s in syls]
        p = join(marks); caps = e[2][:1].isupper()
        if not x['p'] or x.get('caps') and not caps: x['p'], x['caps'], x['m'] = p, caps, marks
        x['raw'].append((e[0], caps, [e[3]] if isinstance(e[3], str) else e[3]))
        for i in (e[5] if len(e) > 5 and e[5] else []):
            m = (cl[i][1], join([mark(s) for s in cl[i][2].split()]))
            if m not in x['mw']: x['mw'].append(m)
    by = collections.defaultdict(list)
    for (w, k), x in E.items(): by[w].append(x)
    # Wiktionary: its meanings join an entry with the same reading, or make a new one
    for w, os_ in wk.items():
        if not all(CJK.match(c) or c in '，·' for c in w) or len(w) > 16: continue
        for o in os_:
            ss = [s for s in o['s'] if good_tags(s)]
            if not ss: continue
            for p in wpy(o)[:1 if len(by.get(w, [])) > 1 else 4]:
                k = cut(p, len(w.replace('，', '').replace('·', '')))
                if not k: continue
                hit = max(by.get(w, []), key=lambda x: same(x['k'], k, w), default=None)
                if hit and same(hit['k'], k, w): hit['wk'].append((o, ss)); hit.setdefault('wp', p); continue
                if o['pos'] == 'character' or by.get(w) and len(w) == 1 or p != wpy(o)[0]: continue
                if all(set(s['t']) & (OLD | {'alt-of', 'rare', 'form-of', 'dated', 'Internet', 'vulgar'}) or kind(s['g'][-1]) in ('variant', 'note') for s in ss): continue
                if by.get(w): continue   # an odd second reading of a known word
                x = make(w, tuple(k)); x['p'] = x['wp'] = p; x['raw'].append((o['w'], p[:1].isupper(), [])); x['wk'].append((o, ss)); by[w].append(x)
    # the official list: levels, spelling, part of speech
    miss = []; G = R('content/gloss.json')
    for r in csv.DictReader(open(os.path.join(ROOT, 'content/hsk2026.tsv'), encoding='utf-8'), delimiter='\t', quoting=csv.QUOTE_NONE):
        w, lv = r['word'], 7 if r['level'].startswith('7') else int(r['level'])
        for n, p in enumerate(r['pinyin'].split('/')):
            k = cut(p, len(w)) or cut(p)
            x = max(by.get(w, []), key=lambda x: (same(x['k'], k, w), not x.get('caps')), default=None) if k else None
            if (not x or not same(x['k'], k, w)) and not n and k:   # the same syllables under other tones: the list's reading leads
                y = next((y for y in by.get(w, []) if [a for a, _ in y['k']] == [a for a, _ in k] and len(w) > 1), None)
                if y: E.pop((w, y['k'])); y['alt'], y['k'] = y['p'], tuple(k); E[w, y['k']] = x = y
            if not x or not same(x['k'], k, w):
                if n: continue
                x = make(w, tuple(k or [(p, 5)])); by[w].append(x); miss.append((w, p))
                if not x['raw']:
                    y = by[w][0] if by[w][0] is not x else None
                    x['raw'] = list(y['raw']) if y else [(w, False, [])]; x['wk'] = list(y['wk']) if y else []
            if n: x.setdefault('alt', x['p']); continue
            if x['hsk'] and x['p'] != p: pass
            x['p'] = p if '/' not in r['pinyin'] else r['pinyin'].split('/')[0]; x['hsk'] = True
            a = {x['lv'], lv} - {8}; x['also'] = ','.join(sorted((set(x['also'].split(',')) | {str(v) for v in a} | set(r['also'].replace('7-9', '7').split(','))) - {'', str(min(a))}))
            x['lv'] = min(a); x['pos'] = x['pos'] or r['pos']
    # the course's own words that no dictionary lists whole (火车票)
    S = R('content/senses.json')['words']; RDS = R('content/readings.json'); names = set(R('content/extra.json')['pinyin'])
    for w, g in S.items():
        if by.get(w) or w in names or len(w) < 2 or not all(CJK.match(c) for c in w): continue
        k = cut(RDS.get(w, ''), len(w))
        if k: x = make(w, tuple(k)); x['p'] = RDS[w]; x['raw'].append((w, False, [])); by[w].append(x)
    course = collections.defaultdict(list)
    for w, g in S.items():
        for n, s in enumerate([g] if isinstance(g, str) else g, 1): course[w].append((n, *((None, s) if isinstance(s, str) else s)))
    return dict(E=E, by=by, freq=freq, ch=ch, t2s=t2s, syn=syn, course=course, miss=miss, G=G)

BARE = set('to a an the be or and'.split())
def bare(g): return {re.sub(r'(?:ing|ed|s|e)$', '', w) for w in re.findall(r'[a-z]+', g.lower())} - BARE
def assemble(x, I):
    """The meanings of one entry, best first: the course's own words for them, then CC-CEDICT, then what only Wiktionary has."""
    t2s, syn = I['t2s'], I['syn']; own = set()
    for o, ss in x['wk']:
        for s in ss:
            k = keys(s['g'][-1]); own |= {(a, b) for a in k for b in k}
    out, low = [], any(not c for _, c, _ in x['raw'])
    trads = [t for t, _, its in x['raw'] if any(kind(g) not in ('variant', 'note') for g in its)] or [x['raw'][0][0]]
    for tr, caps, its in x['raw']:
        for g in group([clean(i, t2s) for i in its], syn, own):
            kd = kind(g['g']) or ('name' if caps and low else '')
            out.append({'g': g['g'], 'k': g['k'], 'kind': kd, 't': tr, 'x': []})
    char, extra = len(x['w']) == 1, 0
    for o, ss in x['wk']:
        for s in ss:
            g = clean(s['g'][-1], t2s); k = keys(g)
            if not g or out and re.match(r'(?:Used |Classifier|Particle|Indicat|A (?:verbal|light)|Referring|Sentence-final|Indefinite|Lenition|synonym of|Suffix|With object|used (?:to|with|before|after)|indicat)', g): continue
            old = bool(set(s['t']) & OLD); kd = kind(g) or ('old' if old else '')
            ex = []
            for zh, ro, en, tg in s['x']:
                if en and not set(tg) & DIALECT and 'Traditional-Chinese' not in tg: ex.append((zh, ro, en))
                elif en and not set(tg) & DIALECT and not any('Simplified-Chinese' in y[3] for y in s['x']): ex.append((t2s(zh), ro, en))
            hit = next((q for q in out if k and near(q['k'], k)), None) or next((q for q in out if q['kind'] == '' and alike(q, g, k, syn, 2)), None)
            if hit: hit['x'] += ex; hit['wn'] = True; continue
            if out and (kd in ('variant', 'note', 'old', 'surname') or set(s['t']) & {'literary', 'rare', 'alt-of', 'historical', 'Internet', 'vulgar', 'neologism'} and char): continue
            if out and (extra >= 4 or not any(z[-1] in ENDS and len(z) > 4 for z, _, _ in ex)): continue   # a further meaning needs a sentence to show for it
            extra += bool(out); out.append({'g': g, 'k': k, 'kind': kd, 't': o['w'], 'x': ex, 'wn': True, 'w': True})
    # the course's senses
    def home(r):   # the entry that has this reading
        k = cut(r, len(x['w'])) or cut(r); y = max(I['by'][x['w']], key=lambda y: same(y['k'], k or (), x['w']))
        return y if same(y['k'], k or (), x['w']) else None
    mine = [(n, g) for n, r, g in I['course'].get(x['w'], []) if (home(r) if r else I['main'][x['w']]) is x]
    first = []
    for n, g in mine:
        g = british(re.sub(r'\besp\. ', 'especially ', re.sub(r'\bsth\b\.?', 'something', re.sub(r'\bsb\b\.?', 'someone', g)))); q = {'g': g, 'k': keys(g), 'kind': '', 't': trads[0], 'x': [], 'n': n}
        if q['g'].startswith('measure word'): q['kind'] = 'measure'
        if kind(g) == 'surname': q['kind'] = 'surname'
        for y in [y for y in out if y['kind'] in ('', 'measure', 'old', 'surname') and (near(y['k'], q['k']) or q['kind'] in ('measure', 'surname') and y['kind'] == q['kind'] or y['kind'] == '' and alike(q, y['g'], y['k'], syn))]:
            out.remove(y); q['x'] += y['x']; q['wn'] = True
            if 't0' not in q: q['t'], q['t0'] = y['t'], 1
        first.append(q)
    out = first + sorted(out, key=lambda q: RANK[q['kind']])
    fix = I['fix'].get(x['w'] + ' ' + x['p'])
    if fix == [] and not first: fix = [out[0]['g'] + (' #' + out[0]['kind'] if out and out[0]['kind'] else '')] if out else None
    if fix is not None:   # our own choice of the further meanings; each takes over the examples of the ones it replaces
        rest = out[len(first):]; out = list(first)
        for f in fix:
            g, _, kd = f.partition(' #')
            same_ = next((q for q in first if bare(g) <= bare(q['g'])), None)   # the course already says this
            if same_: I['alias'][(x['w'] + ' ' + x['p'], g)] = same_['g']; continue
            k = keys(g); hit = [q for q in rest if near(q['k'], k) or alike(q, g, k, syn)]
            out.append({'g': g, 'k': k, 'kind': kd or kind(g), 't': hit[0]['t'] if hit else trads[0], 'x': sum((h['x'] for h in hit), []), 'fix': True})
            for h in hit: rest.remove(h)
        x['fixed'] = True
    elif first: out = [q for q in out if not re.fullmatch(r'\([^()]*(?:\([^()]*\)[^()]*)*\)', q['g'])]   # a remark in brackets says less than the course's own words
    if x['lv'] < 8 and any(q['kind'] in ('', 'measure') for q in out): out = [q for q in out if q['kind'] not in ('variant', 'note') or not (re.search(r'(?:variant|form) of ' + x['w'], q['g']) or q['g'].startswith('used in') or 'pr.' in q['g'])]
    if not out and I['G'].get(x['w']): out = [{'g': british(I['G'][x['w']]), 'k': keys(I['G'][x['w']]), 'kind': '', 't': x['raw'][0][0], 'x': []}]
    x['senses'] = out
    x['t'] = next((q['t'] for q in out if q['kind'] in ('', 'measure')), trads[0])
    return x

def order(I):
    """Entry numbers: HSK 1 first, then up, and within a level the commonest first. The number is the rank everywhere."""
    for w, xs in I['by'].items():
        xs.sort(key=lambda x: (x['lv'], not x['hsk'], bool(x.get('caps')), all(RANK[kind(g)] > 2 for _, _, its in x['raw'] for g in its) and not x['wk'], -len(x['wk']) - len(x['raw'][-1][2]) / 9))
        I['main'][w] = xs[0]
    inf = 10 ** 6
    def rank(x):
        first = I['main'][x['w']] is x; f = I['freq'].get(x['w'], inf)
        if not first: f += 40000
        if not x['hsk'] and not x['wk'] and all(kind(clean(g, I['t2s'])) in ('variant', 'note', 'surname') for _, _, its in x['raw'] for g in its): f += 3 * inf
        return x['lv'], f // (50 if x['lv'] < 8 else 1) if f < inf else f + len(x['w']), len(x['w']), x['p'].lower(), x['w']
    L = sorted(I['E'].values(), key=rank)
    for i, x in enumerate(L): x['id'] = i
    return L

# ---------- sentences ----------
ENDS = '。！？'
PUNCT = re.compile(r'^[^\w\s]+$')
BAD_ZH = re.compile('甚|鸡巴|射了|大麻|计画|着名|名子|髪|鉄|味口|瓦斯|义大利|结他|他妈|计程|脚踏车|电脑程式|罪|杀|尸|妓|强奸|性交|自杀|操你|他妈的|婊|屎|尿|屁|纳粹|希特勒|毒品|吸毒|做爱|裸|乳|阴茎|处女|堕胎|共产党|法轮|台独|西藏|恐怖|炸弹|枪|上帝|耶稣|真主|穆斯林|犹太|黑鬼|白痴|去死|该死|贱|奴隶|怀孕|避孕|世界语|战争|监狱|谋杀|血|傻瓜|笨蛋|胖子|丑|胸部|色情|同性恋|酒鬼|醉|离婚|癌|葬')
OTHER = re.compile('㗎|㨴|嗰|㖞|啩|而家|噉|呢[个块只]|仲系|真系|喇。|畀|揸|阻住|噇|日落雨|水喉|找返|𣬠|[侬勿伊嘅佢冇咗唔啲嚟睇俾喺咁乜嘢哋阮恁毋啥]')   # Cantonese, Wu and the like
BAD_EN = re.compile(r'\b(?:kill|murder|sex|suicide|rape|bitch|shit|fuck|damn|hell|naked|nazi|hitler|jew|muslim|god|jesus|gay|bomb|gun|corpse|penis|breasts?|idiot|stupid|dumb|esperanto|dead|virgin|ass|piss|slut|whore|drunk|sociopaths?|reactor|exploded?)\b|\b(?:fuck|shit|rape|kill|murder|sex)', re.I)
class Sent:
    __slots__ = 't p e src m st lv ro'.split()
def sentences(I, D):
    import jieba, pypinyin, logging
    jieba.setLogLevel(logging.ERROR)
    by = I['by']; RDS = R('content/readings.json'); seen = collections.defaultdict(collections.Counter)
    out, texts = [], set()
    def add(t, e, src, p=None, m=None, ro=None):
        s = Sent(); s.t, s.p, s.e, s.src, s.m, s.ro = t, p, e, src, m, ro
        out.append(s); texts.add(''.join(t)); return s
    # the course: every sentence with its reading and English, except the answers that are there to be wrong
    def walk(o, key=''):
        if isinstance(o, dict):
            if isinstance(o.get('t'), list) and o.get('e') and 'p' in o:
                for a, b in zip(o['t'], o['p']):
                    if b: seen[a][b] += 1
                if 'why' not in o and not CJK.search(o['e']) and ''.join(o['t']) not in texts and o['t'][-1] in ENDS + '”' and sum(o['t'].count(c) for c in ENDS) == 1 and not set(o['t']) & {'“', '……', '：', '___'}: add(o['t'], o['e'], 'course', o['p'], o.get('m'))
            for k, v in o.items():
                if k not in ('talks', 'o', 'x', 'q'): walk(v, k)   # talks explain mistakes; o, x and q hold wrong answers
        elif isinstance(o, list):
            for v in o: walk(v, key)
    walk(R('data/words.json'))
    for n in range(1, 17):
        for f in ('theme', 'more'): walk(R(f'data/{f}{n}.json'))
    lv1 = lambda w: min((x['lv'] for x in by.get(w, ())), default=9)
    def segment(z):
        t = []
        for w in jieba.cut(z, HMM=False):
            if len(w) < 2 or w in by or PUNCT.match(w): t.append(w); continue
            i = 0
            while i < len(w):
                n = next((n for n in range(len(w) - i, 0, -1) if n == 1 or w[i:i + n] in by), 1); t.append(w[i:i + n]); i += n
        # everyday words over the odd long ones: 很多 stays, 一个 becomes 一 个 as in the course
        r = []
        for w in t: r += [w] if len(w) < 2 or lv1(w) < 8 or w in seen or not all(lv1(c) < 4 for c in w) or I['freq'].get(w, 10 ** 6) < 9000 and w[0] not in '一两三这那几' else list(w)
        return r
    ptext = lambda z: z.replace(',', '，').replace('?', '？').replace('!', '！').replace(' ', '').replace('...', '……').replace('．', '。').replace('.', '。').replace('什幺', '什么').replace('怎幺', '怎么').replace('这幺', '这么').replace('那幺', '那么').replace('多幺', '多么')
    def pinyin(t, ro=None):
        full = pypinyin.lazy_pinyin(''.join(t), style=pypinyin.Style.TONE, errors=lambda s: list(s)); k = 0; p = []
        for i, w in enumerate(t):
            here = full[k:k + len(w)]; k += len(w)
            if not CJK.search(w): p.append(''); continue
            if w == '的': p.append(['de'] if ro else 'de'); continue
            c = [x[0] for x in seen[w].most_common()] if w in seen else []
            if w in RDS and RDS[w] not in c: c.append(RDS[w])
            c += [x['p'] for x in by.get(w, ()) if not x.get('caps') and all(plain(x['p']) != plain(y) or cut(x['p']) != cut(y) and len(w) == 1 for y in c)]
            if not c: c = [x['p'] for x in by.get(w, ())]
            c = [x for n, x in enumerate(c) if x not in c[:n]]
            if len(c) > 1:
                r = (RD.rule(t, i) if len(w) == 1 and w not in RD.ALWAYS else None) or join(here)
                c.sort(key=lambda x: x != r)
            p.append(c if ro and c else c[0] if c else join(here))
        if not ro: return p
        # Wiktionary writes the reading of the whole sentence: take the readings that spell it
        goal = [ch for ch in unicodedata.normalize('NFC', ro.lower()) if ch.isalpha()]; sol = []
        def go(i, at):
            if i == len(p): return at == len(goal)
            for c in (p[i] if isinstance(p[i], list) else [p[i]]):
                l = [ch for ch in unicodedata.normalize('NFC', c.lower()) if ch.isalpha()]
                if [TONE.get(a, (a,))[0] for a in goal[at:at + len(l)]] == [TONE.get(a, (a,))[0] for a in l] and go(i + 1, at + len(l)): sol.append(c); return True
            return False
        return sol[::-1] if go(0, 0) else [c[0] if isinstance(c, list) and c else c or '' for c in p]
    I['pinyin'], I['segment'], I['ptext'] = pinyin, segment, ptext
    # ours
    ownp = os.path.join(ROOT, 'content/dict-own.json')
    I['own'] = {}
    for key, ms in (json.load(open(ownp, encoding='utf-8')) if os.path.exists(ownp) else {}).items():
        for g, xs in ms.items():
            for zh, en in xs:
                w, p = key.split(' ', 1); t = zh.split(' ') if ' ' in zh else []   # with spaces we say ourselves where the words end
                for z in [] if t else re.findall(r'[，。！？；：、“”…—《》]|[^，。！？；：、“”…—《》]+', zh): t += [z] if PUNCT.match(z) else segment(z)
                s = add(t, [british(en)], 'own'); retoken(s, w); s.p = pinyin(s.t)
                for i, a in enumerate(s.t):
                    if a == w and len({plain(y['p']) + str(y['k']) for y in by.get(w, ())}) > 1: s.p[i] = p.split(' ')[0] if len(w) == 1 else p
                if g[0] == '*':   # the n-th of the course's own meanings
                    x = next((x for x in by.get(w, ()) if x['p'] == p), None); c = [q['g'] for q in x['senses'] if 'n' in q] if x else []; g = c[int(g[1:]) - 1] if int(g[1:]) <= len(c) else g
                g = I['alias'].get((key, g), g); I['own'].setdefault((key, g), []).append(s); s.lv = []
    # Tatoeba
    en = collections.defaultdict(list); src = {}
    for i, z, e in json.load(open(D + '/tatoeba/pairs.json', encoding='utf-8')):
        z = ptext(I['t2s'](z.strip())) if len(z) < 40 else ''
        if not 5 <= len(z) <= 26 or z[-1] not in ENDS or sum(z.count(c) for c in ENDS) > 1 or not all(CJK.match(c) or c in '，。！？、' for c in z) or BAD_ZH.search(z) or OTHER.search(z) or spoken.DROP.search(z) or BAD_EN.search(e) or len(e) > 130: continue
        if e not in en[z]: en[z].append(e)
    for z in sorted(en):
        if z in texts: continue
        s = Sent(); s.t, s.p, s.e, s.src, s.m, s.ro = segment(z), None, [sentence(e) for e in en[z]], 'tatoeba', None, None; s.st = None; out.append(s)
    for s in out:
        s.lv = sorted((lv1(w) for w in s.t if CJK.search(w)), reverse=True)
        if isinstance(s.e, str): s.e = [s.e]
        s.st = [frozenset(stems(e)) for e in s.e]
    I['sents'] = out; I['seen'] = seen
    return out

CUE = lambda k: [frozenset(s for s in stems(p) if s not in STOP) for p in k if len(p.split()) < 4]
WEAK = {stem_(stem_(w)) for w in 'do go get come make have take be can will not no yes one two that it person people man very good well thing time place way day use look put give say like want some any all more most other others same new old big small use used work up down out off back again only just also then there here'.split()}
def says(s, sense, w, I, first=False):
    """Does the English say this very meaning, with no other word of the sentence to thank for it? The translation that does, or None."""
    for i, st in enumerate(s.st):
        for c in sense['cue']:
            if not c or not c <= st or not first and c <= WEAK: continue
            if all(any(a in I['cues'].get(t, ()) for t in s.t if t != w) for a in c): continue
            return i
    return None
def match(I):
    """Two sentences for each meaning. A sentence counts for a meaning only when it is known to use it: the course marks it, Wiktionary
    prints it under that meaning, or the English says that meaning and none of the word's others. A word with one meaning needs no such proof."""
    where = collections.defaultdict(list)
    for n, s in enumerate(I['sents']):
        for w in dict.fromkeys(s.t):
            if CJK.search(w) and s.src != 'own': where[w].append(n)
    S = I['sents']; memo = {}; I['cues'] = {}
    for w, xs in I['by'].items():
        for x in xs:
            for q in x['senses']: q['cue'] = CUE(q['k']); q['n_use'] = 0
        I['cues'][w] = {a for x in xs[:1] for q in x['senses'][:4] for k in q['k'][:4] for a in stems(k)} - STOP
    def quality(s, x):
        n = sum(len(w) for w in s.t if CJK.search(w)); hard = s.lv[0] if s.lv else 0
        mx = max(x['lv'], 3); q = abs(n - 9) * (.25 if n > 9 else .6) + max(0, hard - mx) * 1.2 + sum(l > mx for l in s.lv) * .5
        e = s.e[0]
        if re.search(r'\b(Tom|Mary|John|Bill|Ken|Jim|Bob|Yumi|Boston)\b', e): q += 4
        if s.t[0] in ('他', '她', '我', '你'): q += .3
        if 'one\'s' in e: q += 3
        if len(s.t) > 2 and s.t[1] in '，！' or '，' in s.t and s.t.index('，') < 2: q += 2   # half of a conversation
        if not re.search(r'[.!?…"”]$', e): q += 2
        return q
    for w, xs in I['by'].items():
        real = [(x, q) for x in xs for q in x['senses'] if q['kind'] in ('', 'measure', 'old')]
        live = [(x, q) for x, q in real if q['kind'] != 'old'] or real
        alone = len(live) == 1 and len(w) > 1
        polyphone = len({x['k'] for x, q in live}) > 1
        multi = [x for x in xs if len(x['senses']) > 1]
        cand = collections.defaultdict(list)   # id of the sense -> [(source order, proof, quality, sentence, translation)]
        for j in where.get(w, ()):
            s = S[j]
            if s.src == 'course':
                i = s.t.index(w); p = s.p[i]
                xs_ = [x for x in xs if plain(x['p']) == plain(p) and same(x['k'], cut(p, len(w)) or (), w)] or (xs if len(xs) == 1 else [])
                if not xs_: continue
                x = xs_[0]; own = [q for q in x['senses'] if 'n' in q]; m = (s.m or {}).get(str(i))
                if own:
                    q = next((q for q in own if q['n'] == m), None) if m else own[0] if I['usual'](w, p) == own[0]['n'] or len(own) == 1 else next((q for q in own if q['n'] == I['usual'](w, p)), None)
                elif alone: q = live[0][1]
                else: h = [q for y, q in live if y is x and says(s, q, w, I, q is xs[0]['senses'][0]) is not None]; q = h[0] if len(h) == 1 else None
                if q and w + ' ' + ''.join(s.t) not in I['bad']: q['n_use'] += 1; cand[id(q)].append((0, 0, quality(s, x), j, 0))
                continue
            h = [(x, q, i) for x, q in live if w + ' ' + x['p'] + ' ' + q['g'] not in I['shy'] for i in [says(s, q, w, I, q is xs[0]['senses'][0])] if i is not None]
            if len(h) == 1:
                x, q, i = h[0]; q['n_use'] += 1
                if w + ' ' + ''.join(s.t) in I['bad']: continue
                cand[id(q)].append((2, 0, quality(s, x), j, i))
            elif not h and alone: x, q = live[0]; cand[id(q)].append((2, 1, quality(s, x) + 2, j, 0))
        for x in (x for x in multi if not x.get('fixed')):   # what the sentences show about how common the meanings are
            fixed = [q for q in x['senses'] if 'n' in q or 'fix' in q]
            rest = [q for q in x['senses'] if q not in fixed]
            if max((q['n_use'] for q in rest), default=0) >= 5: rest.sort(key=lambda q: (RANK[q['kind']], -(q['n_use'] + 1).bit_length()))
            if not fixed or any('fix' in q for q in fixed): x['senses'] = fixed + rest
            elif not x.get('fixed'): x['senses'] = fixed + rest
        for x in xs:
            for q in x['senses']:
                c = cand.get(id(q), [])
                for zh, ro, en in q['x']:
                    z = I['ptext'](zh)
                    if not 5 <= len(z) <= 26 or z[-1] not in ENDS or not all(CJK.match(a) or a in '，。！？、' for a in z) or BAD_ZH.search(z) or OTHER.search(z) or spoken.DROP.search(z) or BAD_EN.search(en) or w + ' ' + z in I['bad']: continue
                    en = re.sub(r'\s*(?:\((?!s\))[^()]*\)|\[[^\]]*\])', '', en).strip()   # an editor's remark, not part of the translation
                    if not en or re.search(r'\w[.!?]? ?/ ?\w', en): continue
                    if en[-1:].isalpha(): en += '.'
                    if z not in memo:
                        s = Sent(); s.t = I['segment'](z); s.p = None; s.e = [sentence(re.sub(r'\s*\[(?:lit|from)[^\]]*\]', '', en))]; s.src, s.m, s.ro = 'wiktionary', None, ro; s.st = []
                        s.lv = sorted((min((y['lv'] for y in I['by'].get(a, ())), default=9) for a in s.t if CJK.search(a)), reverse=True); S.append(s); memo[z] = len(S) - 1
                    s = S[memo[z]]
                    if w not in s.t: retoken(s, w)
                    if w in s.t: c.append((1, 0, quality(s, x), memo[z], 0))
                q['c'] = sorted(c)[:60]
    # choose: ours for that meaning, then the course, Wiktionary, Tatoeba; the second one different from the first
    for w, xs in I['by'].items():
        for x in xs:
            for q in x['senses']:
                ln = []; key = x['w'] + ' ' + x['p']
                pool = [(s, 0) for s in I['own'].get((key, q['g']), [])]
                pool += [(S[c[3]], c[4]) for c in q.pop('c', [])]
                for s, e in pool:
                    if len(ln) == 2: break
                    a = set(s.t); z = ''.join(s.t)
                    if ln and (len(a & set(ln[0][0].t)) / len(a | set(ln[0][0].t)) > .6 or s.e[e] == ln[0][0].e[ln[0][1]]): continue
                    if s.p is None: s.p = I['pinyin'](s.t, s.ro)
                    if any(CJK.search(a) and (not b or CJK.search(b)) for a, b in zip(s.t, s.p)): continue   # a character nobody can read out
                    if s.src == 'tatoeba' and not agree(s, w, x): continue
                    ln.append((s, e))
                # course sentences are easier company than a long one: shortest first
                q['ln'] = ln
def retoken(s, w):
    z = ''.join(s.t); i = z.find(w)
    if i < 0: return
    t, at = [], 0
    for a in s.t:
        b = at + len(a)
        if at < i + len(w) and b > i:
            if at < i: t.append(z[at:i])
            if at <= i: t.append(w)
            if b > i + len(w): t.append(z[i + len(w):b])
        else: t.append(a)
        at = b
    s.t = t; s.p = None
def agree(s, w, x):
    p = s.p[s.t.index(w)]
    k = cut(p, len(w))
    return not k or same(x['k'], k, w) > 0

# ---------- writing ----------
G_SIZE, E_HSK, E_FAR = 4096, 256, 512
KIND = ['', 'surname', 'name', 'variant', 'measure', 'old', 'note']
SRC = ['course', 'tatoeba', 'wiktionary', 'own']
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'
def b36(n):
    s = ''
    while True:
        n, r = divmod(n, 36); s = B36[r] + s
        if not n: return s
def deltas(ids):
    out, a = [], 0
    for i in ids: out.append(b36(i - a)); a = i
    return ','.join(out)
def dump(name, o):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f: json.dump(o, f, ensure_ascii=False, separators=(',', ':'))
def short(x):
    """One line for a list of results: the first meanings, without the asides."""
    qs = [q for q in x['senses'] if q['kind'] in ('', 'measure')] or x['senses']; out = ''
    for q in qs[:3]:
        g = re.sub(r'\s*\([^()]{18,}\)', '', q['g']).strip() or q['g']; g = re.sub(r'^\(in compounds\) ', '', g)
        if len(g) > 60: g = g[:60].rsplit(' ', 1)[0].rstrip(',;(') + '…'
        if out and len(out) + len(g) > 60: break
        out += ('; ' if out else '') + g
    return out
def write(L, I):
    """Run tools/dict_fast.py afterwards: it cuts these files the way js/dictionary.js reads them."""
    shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT + '/en')
    n = len(L); starts = [next((x['id'] for x in L if x['lv'] >= l), n) for l in range(1, 9)] + [n]
    # the usual reading of each character; only words that differ from it are written out
    cnt = collections.defaultdict(collections.Counter)
    for x in L:
        cs = list(x['w'])
        if len(cs) == len(x['k']):
            for c, (s, t) in zip(cs, x['k']): cnt[c][f'{s}{t}'] += 1 if x['lv'] == 8 else 4
    syls = sorted({a for c in cnt.values() for a in c} | {f'{s}{t}' for x in L for s, t in x['k']}); si = {a: i for i, a in enumerate(syls)}
    ch = sorted(cnt); usual = {c: cnt[c].most_common(1)[0][0] for c in ch}; ex, ei = [], []
    for x in L:
        k = [f'{s}{t}' for s, t in x['k']]
        if [usual.get(c) for c in x['w']] != k: ei.append(x['id']); ex.append(' '.join(b36(si[a]) for a in k))
    order_ = []
    for l in range(7): order_.append(deltas_([x['id'] - starts[l] for x in sorted(L[starts[l]:starts[l + 1]], key=lambda x: ([(s, t) for s, t in x['k']], x['id']))]))
    tr = {a: b for a, b in I['ch'].items() if a != b and (a not in cnt or b in cnt)}
    dump('index.json', {'n': n, 'starts': starts, 'g': G_SIZE, 'hsk': [E_HSK, starts[7], E_FAR], 'words': '\n'.join(x['w'] for x in L), 'syls': ' '.join(syls), 'chars': ''.join(ch), 'usual': [si[usual[c]] for c in ch],
        'xi': deltas(ei), 'xs': ','.join(ex), 'trad': ''.join(tr), 'simp': ''.join(tr.values()), 'us': ' '.join(f'{a}:{b}' for a, b in UK.items() if a != b), 'irr': ' '.join(f'{a}:{b}' for a, b in IRR.items())})
    dump('order.json', order_)
    for i in range(0, n, G_SIZE):
        part = L[i:i + G_SIZE]
        dump(f'g{i // G_SIZE}.json', {'p': [x['p'] for x in part], 'g': [short(x) for x in part], 't': {str(k): x['t'] for k, x in enumerate(part) if x['t'] != x['w']}})
    def line(s, e, w):
        r = [' '.join(s.t), ' '.join(p.replace(' ', '_') for p in s.p), s.e[e], SRC.index(s.src)]
        if s.m: r.append(s.m)
        return r
    def ent(x):
        ss = []
        for q in x['senses']:
            r = [q['g'], KIND.index(q['kind']), q['t'] if q['t'] != x['t'] else '', [line(s, e, x['w']) for s, e in q['ln']]]
            while r and r[-1] in ('', [], 0): r.pop()
            ss.append(r)
        r = [ss, x['also'], x['pos'], [list(m) for m in x['mw'][:4]], x.get('alt', '')]
        while len(r) > 1 and r[-1] in ('', []): r.pop()
        return r
    cuts = [(f'e{i // E_HSK}', i, min(i + E_HSK, starts[7])) for i in range(0, starts[7], E_HSK)] + [(f'f{(i - starts[7]) // E_FAR}', i, i + E_FAR) for i in range(starts[7], n, E_FAR)]
    for name, a, b in cuts: dump(name + '.json', [ent(x) for x in L[a:b]])
    # English: word or phrase -> entries, in three strengths
    A = [collections.defaultdict(set) for _ in range(3)]
    for x in L:
        for j, q in enumerate(x['senses']):
            if q['kind'] in ('note', 'variant'): continue
            for part in q['k'][:12]:
                st = stems(part)
                if not st: continue
                if len(st) < 5: A[0 if j < 2 and q['kind'] != 'old' else 1][' '.join(st)].add(x['id'])
                if len(st) > 1:
                    for a in st:
                        if a not in STOP and len(a) > 1: A[2][a].add(x['id'])
    shards = collections.defaultdict(dict)
    for k in set().union(*A):
        a = A[0].get(k, set()); b = A[1].get(k, set()) - a; c = A[2].get(k, set()) - a - b
        shards[shard(k)][k] = ';'.join(deltas(sorted(v)[:m]) for v, m in ((a, 400), (b, 300), (c, 500))).rstrip(';')
    for k, v in shards.items(): dump(f'en/{k}.json', dict(sorted(v.items())))
    json.dump(sorted(shards), open(os.path.join(OUT, 'en/list.json'), 'w'), separators=(',', ':'))
def deltas_(ids):   # numbers in any order
    return ','.join(b36(i) for i in ids)
def shard(k): a = re.sub('[^a-z]', '', k.split(' ')[0][:2]); return a.ljust(2, '_') if a else '__'

def report(L):
    print(f'{len(L)} entries, {len({x["w"] for x in L})} different words'); tot = [0] * 4
    print('level      words  meanings   2 sentences   1        0')
    for l in range(1, 9):
        q = [q for x in L if x['lv'] == l for q in x['senses'] if q['kind'] in ('', 'measure')]; c = collections.Counter(len(a['ln']) for a in q)
        print(f'{l:<9}{sum(x["lv"] == l for x in L):7}{len(q):9}   ' + '   '.join(f'{c[k]:6} {100 * c[k] / max(1, len(q)):3.0f}%' for k in (2, 1, 0)))
    c = collections.Counter(s.src for x in L for q in x['senses'] for s, _ in q['ln']); print('sentences shown:', dict(c)); print('no meaning at all:', [x['w'] for x in L if not x['senses']][:30], sum(not x['senses'] for x in L))
    size = lambda f: os.path.getsize(os.path.join(OUT, f)); gz = lambda f: len(gzip.compress(open(os.path.join(OUT, f), 'rb').read(), 6))
    fs = [os.path.relpath(os.path.join(d, f), OUT) for d, _, x in os.walk(OUT) for f in x]
    print(f'{len(fs)} files, {sum(map(size, fs)) / 1e6:.1f} MB; index {size("index.json") / 1e3:.0f} KB ({gz("index.json") / 1e3:.0f} KB sent)')
    for k in ('g', 'e', 'f', 'en/'):
        x = [f for f in fs if re.match(k + (r'\d' if k != 'en/' else ''), f)]; z = [gz(f) for f in x]; print(f'  {k}*: {len(x)} files, {sum(map(size, x)) / 1e6:.1f} MB, sent: mean {sum(z) / len(z) / 1e3:.0f} KB, largest {max(z) / 1e3:.0f} KB')

def build(D):
    I = inventory(D); I['main'] = {}
    cor = os.path.join(ROOT, 'content/dict-senses.json'); C = json.load(open(cor, encoding='utf-8')) if os.path.exists(cor) else {}
    I['alias'] = {}; I['shy'] = set(C.get('noTatoeba', [])); I['bad'] = {f'{w} {z}' for w, zs in C.get('wrong', {}).items() for z in zs}; I['fix'] = {k: [british(g) for g in v] for k, v in C.get('senses', {}).items()}
    W = I['course']
    def usual(t, p): return next((n for n, r, _ in W[t] if r in (None, p)), 1)
    I['usual'] = usual
    L = order(I)
    for x in L: assemble(x, I)
    sentences(I, D); match(I)
    have = {(x['w'] + ' ' + x['p'], q['g']) for x in L for q in x['senses']}; ks = {k for k, _ in have}
    lost = [k for k in I['fix'] if k not in ks] + [k for k in I['own'] if k not in have]
    if lost: print('written by us but matching no entry or meaning:', lost)
    return I, L
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'fetch': fetch(a[1])
    elif a[0] == 'build': I, L = build(a[1]); write(L, I); report(L)
    elif a[0] == 'look':   # some words as they come out
        I, L = build(a[1])
        for w in a[2:]:
            for x in I['by'].get(w, ()):
                print('==', x['w'], x['t'], x['p'], x['lv'], x['also'], x['id'])
                for q in x['senses']: print('  -', q['g'], '#' + q['kind'], q['n_use'], [''.join(s.t) + ' ' + ' '.join(p for p in s.p if p) + ' | ' + s.e[e] + ' ' + s.src for s, e in q['ln']])
    elif a[0] == 'gaps':
        I, L = build(a[1])
        if a[2] == 'lists':   # every entry up to HSK 6 with its meanings, to look through
            for x in L:
                if x['lv'] < 7: print(x['lv'], x['w'], x['p'], ' | '.join(q['g'] + ('#' + q['kind'] if q['kind'] else '') + ('*' if 'n' in q else '') + f"{{{len(q['ln'])}}}" for q in x['senses']), sep='\t')
        for x in L:
            if str(x['lv']) == a[2]:
                for q in x['senses']:
                    if q['kind'] in ('', 'measure') and len(q['ln']) < 2: print(f"{x['w']} {x['p']}\t{len(q['ln'])}\t{q['g']}")
