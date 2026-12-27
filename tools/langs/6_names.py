# step 3: the names of the languages and the list of which language has which word. python make3.py OUT
import json, math, os, sys, re, glob, collections, unicodedata, langcodes, pycountry, wordfreq
OUT = sys.argv[1]
st = {c: (x, z, h) for c, x, z, h in json.load(open('lang/stats.json'))}
LONE = {'ß': 'ss', 'ł': 'l', 'ø': 'o', 'đ': 'd', 'ð': 'd', 'ı': 'i', 'æ': 'ae', 'œ': 'oe', 'þ': 'th', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ي': 'ي', 'ی': 'ي', 'ک': 'ك', 'ё': 'е', 'ʻ': "'", '’': "'", 'ʼ': "'"}


def fold(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = re.sub('[\u0300-\u036f\u0591-\u05c7\u064b-\u065f\u0670\u0640]', '', s)
    s = ''.join(LONE.get(c, c) for c in unicodedata.normalize('NFC', s))
    return re.sub(r'[-\s]+', ' ', s).strip()


# by how many people speak or learn them
TOP = 'es fr ar pt ru de ja ko hi id vi th tr it fa ur bn pl uk nl ms tl sw ta te mr pa gu ml kn ro el hu cs sv he no da fi sr hr bs bg sk ca lt lv et sl sq mk hy ka az kk uz ky tg tk mn ne si km lo my am ha yo ig zu xh af so rw mg ps ku sd ug bo be is ga cy eu gl mt eo la yue nan wuu hak'.split()
SHORT = dict(es='esp', fr='fra', de='deu', pt='port', ru='рус', it='ita', ar='عربي', ja='日本語', ko='한국어', hi='हिन्दी', id='indo', ms='melayu', vi='việt', th='ไทย', tr='türk', fa='فارسی', ur='اردو', bn='বাংলা', pl='pol', uk='укр', nl='ned', tl='tag', sw='swa', ta='தமிழ்', te='తెలుగు', mr='मराठी', pa='ਪੰਜਾਬੀ', gu='ગુજ', ml='മല', kn='ಕನ್ನಡ', ro='rom', el='ελλ', hu='mag', cs='čes', sv='sve', he='עברית', no='nor', da='dan', fi='suo', sr='срп', hr='hrv', bs='bos', bg='бъл', sk='slo', ca='cat', lt='liet', lv='latv', et='eesti', sl='slov', sq='shqip', mk='мак', hy='հայ', ka='ქარ', az='azər', kk='қаз', uz='ozb', ky='кыр', tg='тоҷ', mn='мон', ne='नेपाली', si='සිංහල', km='ខ្មែរ', lo='ລາວ', my='မြန်မာ', am='አማርኛ', yue='粵語', nan='閩南', wuu='吴语', hak='客家', eo='esp-o', la='lat', cy='cym', ga='gae', eu='eus', gl='gal', af='afr', be='бел', ms_='mel')
SHORT['ms'] = 'mel'; SHORT['eo'] = ' epo'.strip(); SHORT['is'] = 'ísl'
NATIVE = dict(sr='српски', tl='Tagalog', no='norsk', ku='Kurdî', yue='粵語', nan='閩南語', wuu='吴语', hak='客家話', cdo='閩東語', hr='hrvatski', bs='bosanski', pa='ਪੰਜਾਬੀ', la='Latina', ug='ئۇيغۇرچە', bo='བོད་སྐད་', tk='Türkmençe', ht='Kreyòl ayisyen', gn="Avañe'ẽ", ay='Aymar aru', haw='ʻŌlelo Hawaiʻi', mi='te reo Māori', sm='Gagana Samoa', nah='Nāhuatl', sa='संस्कृतम्', yi='ייִדיש', oc='occitan', nv='Diné bizaad', chr='ᏣᎳᎩ', sh='srpskohrvatski')
ENG = dict(yue='Cantonese', nan='Min Nan (Taiwanese)', wuu='Wu (Shanghainese)', hak='Hakka', tl='Filipino (Tagalog)', no='Norwegian', fa='Persian (Farsi)', ku='Kurdish', sh='Serbo-Croatian', el='Greek', my='Burmese', km='Khmer', ug='Uyghur')


def names(c):
    e = ENG.get(c)
    if not e:
        e = langcodes.Language.get(c).display_name('en')
        if e == c or e.startswith('Unknown'):
            l = pycountry.languages.get(alpha_3=c) if len(c) == 3 else pycountry.languages.get(alpha_2=c)
            e = getattr(l, 'inverted_name', None) and l.name or (l.name if l else '')
    n = NATIVE.get(c)
    if not n:
        n = langcodes.Language.get(c).autonym()
        if n == c or n.startswith('Unknown') or (n == e and c not in ('af',)): n = ''
    if n: n = n[0].upper() + n[1:]
    return n, e


def short(c, n, e):
    if c in SHORT: return SHORT[c]
    b = (n or e).split(' ')[0].split('-')[0].lower()
    b = re.sub(r"[^\w]", '', b)
    if re.match(r'[a-zà-ɏа-ӿα-ω]', b): return b if len(b) <= 4 else b[:3]
    return b if len(b) <= 5 else (re.sub(r"[^a-z]", '', e.lower())[:3] or c)


rows = []; dropped = []
HAN = {'ja', 'yue', 'nan', 'wuu', 'hak', 'cdo', 'gan', 'hsn', 'lzh', 'cjy', 'cpx', 'mnp', 'czh', 'ltc', 'och', 'za', 'vi', 'ko', 'okn', 'ryu', 'dng'}
SKIP = {'mul', 'und', 'zxx', 'mis', 'art', 'zh', 'en', 'cmn', 'ltc', 'och', 'vot-x'}
for c in st:
    if c in SKIP: continue
    n, e = names(c)
    if 'Sign Language' in e: continue   # they are signed, nobody types them
    if not e: dropped.append(c); continue
    rows.append((c, n, e, short(c, n, e), st[c][0], int(os.path.exists(f'{OUT}/{c}.2.txt')), 'Hani' if c in HAN else '', int(os.path.exists(f'{OUT}/s/{c}.txt'))))
order = {c: i for i, c in enumerate(TOP)}
rows.sort(key=lambda r: (order.get(r[0], 999), -r[4] if r[4] > 9000 else 0, r[2]))
json.dump(rows, open(f'{OUT}/list.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'languages; no name:', dropped[:40], len(dropped))
WF = set(wordfreq.available_languages('best')); MAP = {'no': 'nb', 'tl': 'fil', 'hr': 'sh', 'sr': 'sh', 'bs': 'sh'}
FIND = collections.defaultdict(dict)
for r in rows:
    c = r[0]; wf = MAP.get(c, c); wf = wordfreq.get_frequency_dict(wf, 'best') if wf in WF else None; base = (2.6 if wf else 3.5) if c in order else .4
    for f in (f'{OUT}/{c}.txt', f'{OUT}/{c}.2.txt'):
        if not os.path.exists(f): continue
        for l in open(f, encoding='utf8'):
            for w in l.rstrip('\n').split(' ', 1)[1].split('|'):
                x = w[:-2]; k = fold(x)
                if not k: continue
                z = max(0, math.log10(wf[x.lower()]) + 9) if wf and x.lower() in wf else 0
                v = max(z, base) if (wf and z) or not wf else 1.2
                if k != x.lower() and k.isascii(): v = max(.3, v - 1.3)   # typed without marks, it is first a word that has none
                if v > FIND[k].get(c, 0): FIND[k][c] = v
for c in list(order):
    wf = MAP.get(c, c)
    if wf not in WF or c in ('ja', 'hr', 'bs', 'sr'): continue
    for w, f in sorted(wordfreq.get_frequency_dict(wf, 'best').items(), key=lambda t: -t[1])[:26000]:
        k = fold(w); z = math.log10(f) + 9
        if k != w and k.isascii(): z -= 1.3
        if len(k) > 2 and not re.search(r"[\d.,']", k) and z > FIND[k].get(c, 0): FIND[k][c] = max(FIND[k].get(c, 0), z - 1)
# English too, so that an English word is not taken for something else
for w in wordfreq.top_n_list('en', 60000):
    k = fold(w)
    if k in FIND: FIND[k]['en'] = max(FIND[k].get('en', 0), wordfreq.zipf_frequency(w, 'en'))


def shard(k):
    h = 0
    for c in k[:3]: h = (h * 131 + ord(c)) % 1021
    return h


SH = collections.defaultdict(list)
for k, d in FIND.items(): SH[shard(k)].append(k + '\t' + ' '.join(f'{c}{round(v * 10)}' for c, v in sorted(d.items(), key=lambda t: -t[1])[:14]))
os.makedirs(f'{OUT}/find', exist_ok=True)
for h in range(1021): open(f'{OUT}/find/{h}.txt', 'w', encoding='utf8').write('\n'.join(sorted(SH.get(h, []))))
sz = sorted((os.path.getsize(f'{OUT}/find/{h}.txt') for h in range(1021)), reverse=True)
print(len(FIND), 'words; find', sum(sz) // 10**6, 'MB, largest', [s // 1000 for s in sz[:6]], 'KB')
