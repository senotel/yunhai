"""American English everywhere: spelling and everyday words. A finishing step beside tools/spoken.py.

  python3 tools/american.py          rewrites the English in content/ and data/ (never Chinese, pinyin, keys that are ids, or voices)
  python3 tools/american.py check    says what it would change, changes nothing
Order matters in WORDS: phrases first. Leave words both kinds of English use alone (autumn in Mid-Autumn, surname, cupboard)."""
import re, glob, json, sys, os, collections
OUR = 'ardour armour behaviour candour clamour colour demeanour discolour dishonour endeavour favour fervour flavour harbour honour humour labour misdemeanour misbehaviour neighbour odour parlour rancour rigour rumour saviour savour splendour tumour valour vapour vigour watercolour multicolour tricolour'.split()
NOT_ISE = set('advert adv rev superv dev improv telev surpr exerc comprom compr disgu desp prom prem pra ra r ar no po expert franch enterpr merchand parad prec conc otherw likew w exc chast circumc treat turquo torto porpo bru cru bra dem repr surm gu an mala mayonna cha appra appr inc imprec crossw clockw anticlockw counterclockw contrariw timew pairw lengthw overpra moonr sunr fundra cerise ir pen m vert adverti dis dreis bra equipo inadv adv unadv l el lou bla bel par pre mar marqu budw ka jobw dacquo chino gr angla ba bo f fr laborw street sidew edgew otherwis exorc mort gangd undisgu uncomprom unprom readv metropol'.split())
def ize(m):
    w, root, end = m[0], m[1], m[2]
    low = root.lower()
    if low in NOT_ISE or low.endswith('w') and low != 'w' and end in ('e',) or len(low) < 4: return w
    return root + 'iz' + end
LL = 'cancel channel chisel counsel dishevel duel equal fuel grovel jewel label level libel marshal marvel model pedal quarrel shovel shrivel signal swivel travel tranquil unravel unrival rival barrel dial refuel total tunnel funnel initial pencil spiral trial unequal councill'.split()
RE = 'centre metre litre fibre theatre calibre sombre sceptre spectre sabre lustre meagre ochre goitre reconnoitre sepulchre mitre'.split()
MON = 'January|February|March|April|May|June|July|August|September|October|November|December'
# plain exchanges: old -> new, whole words, the capital kept
PLAIN = {
 'mum': 'mom', 'mums': 'moms', 'maths': 'math', 'grey': 'gray', 'greys': 'grays', 'greyish': 'grayish', 'trousers': 'pants', 
 'petrol': 'gas', 'motorway': 'highway', 'motorways': 'highways', 'car park': 'parking lot', 'car parks': 'parking lots', 'lorry': 'truck', 'lorries': 'trucks', 'pavement': 'sidewalk', 'pavements': 'sidewalks',
 'footballer': 'soccer player', 'footballers': 'soccer players', 'flatmate': 'roommate', 'flatmates': 'roommates', 'rubbish bin': 'trash can', 'rubbish bins': 'trash cans', 'dustbin': 'trash can', 'rubbish': 'trash',
 'biscuit': 'cookie', 'biscuits': 'cookies', 'crisps': 'chips', 'aubergine': 'eggplant', 'aubergines': 'eggplants', 
 'at the weekend': 'on the weekend', 'at the weekends': 'on weekends', 'at weekends': 'on weekends', 'in hospital': 'in the hospital', 'to hospital': 'to the hospital', 'per cent': 'percent', 'licence': 'license', 'licences': 'licenses',
 'practise': 'practice', 'practises': 'practices', 'practised': 'practiced', 'practising': 'practicing', 'programme': 'program', 'programmes': 'programs', 'cheque': 'check', 'cheques': 'checks', 'storey': 'story', 'storeys': 'stories',
 'judgement': 'judgment', 'judgements': 'judgments', 'learnt': 'learned', 'misspelt': 'misspelled', 'spilt': 'spilled', 'dreamt': 'dreamed', 
 'cosy': 'cozy', 'cosier': 'cozier', 'parcel': 'package', 'parcels': 'packages', 'railway station': 'train station', 'headmaster': 'principal', 'headteacher': 'principal', 'primary school': 'elementary school', 'primary schools': 'elementary schools',
 'secondary school': 'middle school', 'secondary schools': 'middle schools', 'towards': 'toward', 'mobile phone': 'cell phone', 'mobile phones': 'cell phones', 'loo': 'bathroom', 'loos': 'bathrooms', 'full stop': 'period', 'nought': 'zero', 'noughts': 'zeros',
 'moustache': 'mustache', 'moustaches': 'mustaches', 'skilful': 'skillful', 'skilfully': 'skillfully', 'wilful': 'willful', 'instalment': 'installment', 'instalments': 'installments', 'fulfil': 'fulfill', 'fulfils': 'fulfills', 'enrol': 'enroll', 'enrols': 'enrolls',
 'ageing': 'aging', 'timetable': 'schedule', 'timetables': 'schedules', 'pyjamas': 'pajamas', 'jewellery': 'jewelry', 'aluminium': 'aluminum', 'aeroplane': 'airplane', 'aeroplanes': 'airplanes', 'tyre': 'tire', 'tyres': 'tires', 'plough': 'plow', 'ploughs': 'plows', 'ploughed': 'plowed',
 'sceptical': 'skeptical', 'sceptic': 'skeptic', 'scepticism': 'skepticism', 'mould': 'mold', 'moulds': 'molds', 'mouldy': 'moldy', 'defence': 'defense', 'defences': 'defenses', 'offence': 'offense', 'offences': 'offenses', 'pretence': 'pretense', 'draught': 'draft', 'draughty': 'drafty', 'kerb': 'curb',
 'manoeuvre': 'maneuver', 'manoeuvres': 'maneuvers', 'gran': 'grandma', 'granny': 'grandma', 'whilst': 'while', 'amongst': 'among', 'fortnight': 'two weeks', 'postman': 'mail carrier', 'postcode': 'zip code',
 'anticlockwise': 'counterclockwise', 'cornflour': 'cornstarch', 'catalogue': 'catalog', 'catalogues': 'catalogs', 'analyse': 'analyze', 'analysed': 'analyzed', 'analyses (': 'analyzes (', 'analysing': 'analyzing', 'paralyse': 'paralyze', 'paralysed': 'paralyzed', 'paralysing': 'paralyzing', 'catalyse': 'catalyze', 'catalysed': 'catalyzed',
 'speciality': 'specialty', 'specialities': 'specialties', 'tranquilliser': 'tranquilizer', 'tranquillisers': 'tranquilizers', 'yoghurt': 'yogurt', 'doughnut': 'donut', 'doughnuts': 'donuts', 'woollen': 'woolen', 'storeyed': 'storied', 'diarrhoea': 'diarrhea', 'anaesthetic': 'anesthetic', 'anaemia': 'anemia', 'foetus': 'fetus', 'oestrogen': 'estrogen', 'haemorrhage': 'hemorrhage', 'leukaemia': 'leukemia', 'orthopaedic': 'orthopedic', 'paediatric': 'pediatric', 'gynaecology': 'gynecology', 'encyclopaedia': 'encyclopedia', 'cheers, ': 'thanks, ', 'grandad': 'grandpa', 'granddad': 'grandpa', 'washing-up': 'dishes', 'washing powder': 'laundry detergent', 'nappy': 'diaper', 'nappies': 'diapers', 'pram': 'stroller', 'queueing': 'waiting in line', 'queuing': 'waiting in line',
 'greengrocer': 'produce store', 'greengrocers': 'produce stores', "greengrocer's": 'produce store', "hairdresser's": 'hair salon', "chemist's": 'pharmacy', 'car hire': 'car rental', 'number plate': 'license plate', 'driving licence': "driver's license", 'driving licences': "driver's licenses", 'zebra crossing': 'crosswalk', 'wellies': 'rain boots', 'dressing gown': 'bathrobe', 'spring onion': 'green onion', 'spring onions': 'green onions', 'minced meat': 'ground meat', 'coriander': 'cilantro',
}
NOUN = r'(?:a|an|the|this|that|your|my|his|her|our|their|new|old|small|tiny|rented|whole|each|every|no|any|which|empty|bigger|nice|friend\'s|own|two-bedroom|another|one|shared|spacious|cheap)'
WORDS = [
 (r'\b(Mrs?|Ms|Dr)\b(?=[ ",;:)?!]|$)', r'\1.'), (r'\baunty\b', 'auntie'), (r'\bAunty\b', 'Auntie'),
 (r"\bMummy\b(?! \()", 'Mommy'), (r"\b(your|my|his|her|their|hey|Hey|Look|look),? mummy\b", lambda m: m[0][:-5] + 'mommy'),
 (r'\b(a|his|her|my|your|the|this|that|our) takeaway\b(?= (?:box|food|menu|order|driver|rider|coffee|shop|meal|place|app|bag|container))', r'\1 takeout'), (r'\b(a|A) takeaway\b', 'takeout'), (r'\b([Tt])akeaways?\b', r'\1akeout'),
 (r'\b(many|these|those|some|few|more|two|three|four|five|all the|\d+) sweets\b', r'\1 candies'), (r'\bsweets (are|were|look|taste|have)\b', r'candies \1'), (r'\bsweets\b', 'candy'), (r'\bSweets\b', 'Candy'),
 (r'(?<!Olympic )(?<!the )(?<!to )(?<!^)\b([Tt])orch\b(?!(?: ginger| relay| bear|lit| light|-| song| in hand and))', lambda m: 'Flashlight' if m[1] == 'T' else 'flashlight'), (r'\b(turn|switch|shine|shone|shining|with|by) (on |off )?the torch\b', r'\1 \2the flashlight'),
 (r'\b([Jj])umper(s?)\b(?! cable)', lambda m: ('S' if m[1] == 'J' else 's') + 'weater' + m[2]),
 (r'\b(pair of|pairs of|Their|their|in|his|her|my|your|new|old|of|white|these|wearing) trainers\b', r'\1 sneakers'), (r'\btrainers,? sports shoes\b', 'sneakers'),
 (r'\b([Cc])inema tickets?\b', lambda m: ('M' if m[1] == 'C' else 'm') + 'ovie ticket' + ('s' if m[0][-1] == 's' else '')), (r'\bhome cinema\b', 'home theater'), (r'^cinema(?=$|;|,)', 'movie theater'), (r'\bQueues\b', 'Lines'),
 (r"\b(a|the|The|A|another|that|this|local|nearest|each|every|IMAX|new|old|to|near|small|big|open-air|outside|at|this) cinema(s?)\b(?! (?:of|history|art|studies|industry|world))", r"\1 movie theater\2"),
 (r'\b(\d{1,2}) (to|and|or|–) (\d{1,2}) (%s)\b' % MON, r'\4 \1 \2 \3'), (r'\b(it|It|he|He|she|She|I|they|room|food|house|kitchen) smelt\b', r'\1 smelled'), (r'\bspelt\b(?! \()', 'spelled'), (r'\bhoover', 'vacuum'), (r'\beach washing-up\b', 'each load of dishes'),
 (r'\b(\d{1,2}) (%s)(,? \d{4})?\b(?! \d{1,2}\b)' % MON, lambda m: f"{m[2]} {m[1]}" + (', ' + m[3].strip(', ') if m[3] else '')),
 (r"\bflat, apartment\b", 'apartment'), (r'\b([Ff])lat (number|\d+)', lambda m: ('A' if m[1] == 'F' else 'a') + 'partment ' + m[2]), (r'\b(blocks?) of flats\b', 'apartment building'), (r'\ba Flat\b', 'an Apartment'),
 (r"\b(a) flat\b(?!-|,? (?:colou?r|refusal|and|,)|,? ?(tyre|battery|cake|tire|bread|tone|area|part|ground|land|roof|surface|rate|fee|stone|pin|even|shape|nose|line|and|or|piece|top|land|area))", 'an apartment'), (r"\b(A) flat\b(?!-| (tyre|battery|cake|tire|bread|area|ground|land|surface|stone|piece))", 'An apartment'),
 (r"\b(%s) flat\b(?!-|,? ?(tyre|cake|tire|bread|tone|area|part|ground|land|roof|surface|pin|stone|tongue|piece))" % NOUN[3:-1].replace('a|an|', ''), r'\1 apartment'), (r'\b([Ff])lats\b(?! (?:out|of (?:the|his|her)))', lambda m: ('A' if m[1] == 'F' else 'a') + 'partments'),
 (r"\b(give|gave|giving|gives|get|got|need|offered|want|have)((?: (?!the )[\w']+){0,2}) a lift\b", r'\1\2 a ride'), (r'\b([Tt]he|[Aa]n?|[Nn]ew|[Tt]his|[Nn]o|[Bb]y|[Hh]ave|broken|old|glass) (lifts?)\b(?! (?:up|his|her|the|its|your|it|off|and))', lambda m: (m[1] + 'n' if m[1] in 'aA' else m[1]) + (' elevators' if m[2] == 'lifts' else ' elevator')),
 (r'\b([Jj])oin(ed|ing|s)? the queue\b', r'\1oin\2 the line'), (r'\bjump(ed|ing|s)? the queue\b', r'cut\1 in line'), (r'\b([Qq])ueue up\b', lambda m: 'Line up' if m[1] == 'Q' else 'line up'), (r'\bqueued(?: up)?\b', 'waited in line'), (r"\b(to|must|and|you|they|I|we|people|People|then|,|let's|Let's|don't|always|everyone|customers|fans) queue\b(?!s| (?:is|was|at the|of|in front))", r'\1 wait in line'), (r'\b([Nn]o|[Ll]ong|[Aa]) queue\b', r'\1 line'), (r'\bqueues\b', 'lines'), (r'\b([Qq])ueue\b', lambda m: 'Line' if m[1] == 'Q' else 'line'),
 (r'\bon (my |his |her |your |our |their |a )?holiday\b', lambda m: 'on ' + (m[1] or '') + 'vacation'), (r'\bon (my|his|her|your|our|their) holidays\b', r'on \1 vacation'), (r'\bgo(ing)? on holidays\b', r'go\1 on vacation'), (r'\bI sweets the\b', 'I sauté the'), (r'\b([Ss])ummer holidays?\b', r'\1ummer vacation'), (r'\b([Ww])inter holidays?\b', r'\1inter break'), (r'\b([Ss])chool holidays\b', r'\1chool break'),
 (r'\b([Aa])merican football\b', '\x00\\1'), (r"\b([Aa]|the|his|her|my|your|this|new|old|leather|flat) football\b(?!s| (?:\w+es|\w+s|match|game|team|player|fan|field|club|shirt|pitch|coach|season|star|result|ground|stadium|boot|kit|league|world|cup|referee|manager|tonight|on TV|highlights|lover|training|commentator|association))", r'\1 soccer ball'), (r'\b([Ff])ootball\b(?!s)', lambda m: ('S' if m[1] == 'F' else 's') + 'occer'), (r'\bfootballs\b', 'soccer balls'), ('\x00([Aa])', r'\1merican football'),
 (r"(?<!phone )(?<!bell )(?<!alarm )(?<!phones )(?<!clock )(?<!it )(?<!doorbell )(?<!telephone )(?<!voice )(?<!laughter )(?<!phones )(?<!doorbells )(?<!bells )\brang(?: up)?\b(?! (?:out|a |at the door|twice at|in |with|through|the (?:bell|door|alarm|gong)))", 'called'), (r"\b([Gg])iv(e|ing) (him|her|me|them|you|us|\w+) a ring\b", r'\1iv\2 \3 a call'), (r"\b([Rr])ing (?=(?:him|her|me|them|you|us|the (?:restaurant|shop|staff|store|school|hotel|office|company|bank|clinic|front|landlord|agent|police)|someone|[Gg]ran|[Mm]om|[Mm]um|____ to|ahead|back|your|my|Lao|Xiao)\b)", lambda m: 'Call ' if m[1] == 'R' else 'call '), (r'\bBefore Xiao Zhang can ring\b', 'Before Xiao Zhang can call'),
 (r'\b([Bb])y coach\b', r'\1y bus'), (r'\blong-distance coach\b', 'long-distance bus'), (r'\b([Aa]) tin of\b', r'\1 can of'), (r'\b([Tt])ins of\b', 'cans of'),
 (r'(?<!real )\bestate agent', 'real estate agent'), (r'(?<!Real )\bEstate agent', 'Real estate agent'), (r'\b([Yy])our chips need\b', r'\1our fries need'), (r'\border your chips\b', 'order your fries'), (r'\bbroken tap\b', 'broken faucet'), (r'\b([Tt])he tap (is|was|keeps|drips|leaks|in)\b', r'\1he faucet \2'), (r'\b([Tt])urn(ed|ing)? off the tap\b', r'\1urn\2 off the faucet'), (r'\b([Tt])he tap\b(?! (?:on|of a))', r'\1he faucet'),
 (r'\b(close|near|on|to|take|took|by|the) (the )?underground\b(?! (?:car|spring|water|river|city|passage|cave|mall|shop|palace|army))', lambda m: m[1] + ' ' + (m[2] or '') + 'subway'), (r'\b([Uu])nderground (station|line|card|ticket|train|map|exit|stop|ride|carriage)', lambda m: ('S' if m[1] == 'U' else 's') + 'ubway ' + m[2]),
 (r"\b([Aa])t the till\b", r'\1t the register'), (r'\bin autumn\b', 'in the fall'), (r'\b([Ii])n Autumn\b', r'\1n the Fall'), (r'\bresult, marks\b', 'result, grades'), (r"\bn't marks but\b", "n't grades but"), (r'\b(good|high|low|bad|poor|top|full|his|her|my|your|exam|geography|better|worse) marks\b', r'\1 grades'),
 (r"\b(posted) (?=(?:the \w+ )?to (?:you|your|me|him|her|them|us)\b)", 'mailed '), (r'\bposted (abroad|from)\b', r'mailed \1'), (r'\bposted the (cups|package|parcel|letter|books?)', r'mailed the \1'),
 (r"\b(show(?:s|ed|ing|n)? (?:\w+|[A-Z]\w+ \w+)) round\b", r'\1 around'), (r'\b(look|turn|walk|go|come|gather|pass|stand|sit|run|crowd|hang|wander|drive|wrap|sat|stood|went|ran|came|spin)(s|ed|ing)? round\b(?! (?:table|face|one|and))', r'\1\2 around'), (r'\b([Rr])ound (the (?:table|corner|lake|city|world|town|neck|house|park|block|track|village|clock|school|room|market|garden|yard|fire|teahouse|back|temple|island|museum|campus)|here|midnight|noon|his|her|my|your|their|its|to|about)\b', lambda m: ('A' if m[1] == 'R' else 'a') + 'round ' + m[2]), (r'\ball round\b', 'all around'), (r'\bthe other way round\b', 'the other way around'),
 (r'\b([Rr])evising\b(?= (?:for|until|all|with|at|together))', lambda m: ('R' if m[1] == 'R' else 'r') + 'eviewing'), (r'\bCV\b(?!-)', 'resume'), (r'\bCVs\b', 'resumes'), (r"\bGranny\b", 'Grandma'), (r"\b(is|was|been|are|fell|be|got|were|feel|felt|falls|fall|she's|he's|I'm|so|very|seriously|critically|terminally) ill\b(?!-| at| will| for)", r'\1 sick'), (r'\bfell sick\b', 'got sick'), (r'\bfall sick\b', 'get sick'), (r'\bfalls sick\b', 'gets sick'),
 (r'\b(at|by|until|till|about|around|from|before|after|past|It is|it is|It\'s|it\'s|already|only) half (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?! (?:of|hours|a))', r'\1 half past \2'),
]
KEEP = re.compile(r"\b(?:Honouré|Labour (?:Party|government|MP)|(?:Victoria|Sydney|Pearl|Causeway|Hong Kong|Kowloon) Harbour|Gethsemane)\b")
cap = lambda old, new: new[0].upper() + new[1:] if old[0].isupper() else new
_our = re.compile(r'\b((?:un|dis|re|mis)?(?:%s))ur(?=(?:s|ed|ing|ful|fully|ite|ites|itism|hood|hoods|less|able|ably|er|ers|ly|al|ally|ist|ists|y|ization|isation)?\b)' % '|'.join(w[:-2] for w in OUR), re.I)
_ise = re.compile(r"\b([A-Za-z]+)is(e|es|ed|ing|er|ers|ation|ations|able)\b")
_ll = re.compile(r'\b((?:un|re|dis)?(?:%s))l(ed|ing|er|ers|or|ors|ous|ously|ery)\b(?<!cancellous)' % '|'.join(x for x in LL if x != 'councill'), re.I)
_re = re.compile(r'\b((?:amphi|epi|(?:[a-z]*(?:centi|kilo|milli|nano|micro|mega|deci|pico|femto|deca|hecto|yotta|zetta|exa|peta|tera|zepto|yocto|atto)))?(?:%s))re(s|d)?\b' % '|'.join(w[:-2] for w in RE), re.I)
_plain = re.compile(r'\b(' + '|'.join(re.escape(w) for w in sorted(PLAIN, key=len, reverse=True) if w[-1].isalpha()) + r')\b', re.I)
def fix(s):
    if not re.search('[A-Za-z]{2}', s) or re.fullmatch(r'\S*[,;]\S+', s): return s   # no English, or a packed list of numbers
    kept = []
    def hold(m): kept.append(m[0]); return f'\x01{len(kept) - 1}\x02'
    s = KEEP.sub(hold, s)
    for p, r in WORDS: s = re.sub(p, r, s)
    s = _plain.sub(lambda m: cap(m[0], PLAIN[m[0].lower()]) if not m[0].isupper() else m[0], s)
    s = _our.sub(lambda m: m[1] + 'r', s)
    s = _ise.sub(ize, s)
    s = _ll.sub(lambda m: m[0] if m[2] == 'y' else m[1] + m[2], s)
    s = re.sub(r'\b([Cc]ouncil)lor', r'\1or', s)
    s = _re.sub(lambda m: m[1] + 'er' + ({'d': 'ed', 's': 's'}.get(m[2], '')) if m[2] != 'd' else m[1] + 'ered', s)
    s = re.sub(r'\b([Aa]) (?=(?:apartment|elevator|eggplant|aluminum|elementary)\b)', r'\1n ', s); s = re.sub(r'\b([Aa])n (?=(?:subway|package|vacation|soccer|movie|sweater|flashlight|parking|line|truck)\b)', r'\1 ', s)
    return re.sub('\x01(\\d+)\x02', lambda m: kept[int(m[1])], s)
def once(s):
    """'lift; elevator' became 'elevator; elevator': say it once"""
    for cut in ('; ', ', ', '/'):
        p = s.split(cut)
        if len(p) > 1 and len(set(p)) < len(p) and all(p): s = cut.join(dict.fromkeys(p))
    return s
SKIP = re.compile(r'^(data/voice|data/topics|content/photos/|content/readings|content/hsk|data/strokes|data/dict/(index|order|fix|en/))')
IDS = {'id', 'k', 'pic', 'u', 'ic', 'type', 'n', 'url', 'by', 'src', 'f', 'job'}
def walk(o, C, key=None):
    if isinstance(o, str): r = fix(o); r = once(r) if r != o else o; (C.update([(o, r)]) if r != o else None); return r
    if isinstance(o, list): return [walk(x, C, key) for x in o]
    if isinstance(o, dict):
        for k in o:   # names made from English text ("question｜choice｜choice") change with the text
            if ' ' in k or key in ('o', 't', 'q'):
                if once(fix(k)) != k: C[(k, once(fix(k)))] += 1
        return {(once(fix(k)) if ' ' in k or key in ('o', 't', 'q') else k): (v if k in ('url', 'by', 'id', 'src', 'pic', 'ic') and isinstance(v, str) else walk(v, C, k)) for k, v in o.items()}
    return o
def style(raw):
    """how a file is laid out, so that only its words change"""
    m = re.search(r'\n( +)"|\n( +)[\[{]', raw); return dict(ensure_ascii=False, indent=len((m[1] or m[2])) if m else None, separators=None if m or '": ' in raw[:2000] else (',', ':'))
def index():
    """the dictionary's list by English word: colour and color find the same things, whichever is typed, inside phrases too"""
    import dictionary as DD
    one = lambda w: DD.stem(DD.stem(w)); P = {one(b): one(a) for b, a in json.load(open('tools/british.json')).items()}; P = {b: a for b, a in P.items() if a != b}; Q = {a: b for b, a in P.items()}
    D = {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in glob.glob('data/dict/en/*.json')}; shards = D.pop('list'); n = 0
    home = lambda k: (k + '_')[:2]
    def row(v):   # each list is kept as steps from one number to the next, so it is opened before two are joined
        out = []
        for p in (v or '').split(';'):
            at, q = 0, []
            for i in p.split(','):
                if i: at += int(i, 36); q.append(at)
            out.append(q)
        return out
    def join(x, y):
        t = row(x), row(y); had, out = set(), []
        for j in range(max(map(len, t))):
            r = sorted({i for q in t for i in (q[j] if j < len(q) else [])} - had); had |= set(r); out.append(DD.deltas(r))
        return ';'.join(out).rstrip(';')
    for M in (P, Q):
        for h in list(D):
            for k in list(D[h]):
                k2 = ' '.join(M.get(w, w) for w in k.split(' '))
                if k2 == k: continue
                if home(k2) not in D: continue
                d = D[home(k2)]; v = join(D[h][k], d.get(k2)) if M is P else join(d.get(k2), D[h][k])
                if d.get(k2) != v or D[h][k] != v: n += 1; d[k2] = D[h][k] = v
    for h, d in D.items(): open(f'data/dict/en/{h}.json', 'w', encoding='utf-8').write(json.dumps(dict(sorted(d.items())), ensure_ascii=False, separators=(',', ':')))
    # a mistyped word is mended to the American spelling: it counts as the commoner of the two
    f = 'data/dict/fix.json'; F = json.load(open(f, encoding='utf-8')); at = {w: i for i, w in enumerate(F['w'].split(' '))}; z = list(F['z'])
    for b, a in json.load(open('tools/british.json')).items():
        if b in at and a in at: x, y = sorted((z[at[b]], z[at[a]])); z[at[b]], z[at[a]] = x, y
    new = {a: z[at[b]] for b, a in json.load(open('tools/british.json')).items() if a not in at and b in at and a.isascii() and a.isalpha()}   # realize, where the list only had realise
    if new: ws = sorted([*zip(at, z), *new.items()]); F['w'] = ' '.join(w for w, _ in ws); z = [c for _, c in ws]
    F['z'] = ''.join(z); open(f, 'w', encoding='utf-8').write(json.dumps(F, ensure_ascii=False, separators=(',', ':')))
    print(n, 'entries found under both spellings')
def main(check=False, files=None):
    if not files:   # the files side by side
        from multiprocessing import Pool
        F = sorted(glob.glob('content/**/*.json', recursive=True) + glob.glob('data/**/*.json', recursive=True))
        with Pool(4) as p: return sum(p.starmap(main, [(check, F[i::12]) for i in range(12)]), collections.Counter())
    C = collections.Counter(); n = 0
    for f in files:
        if SKIP.match(f): continue
        raw = open(f, encoding='utf-8').read()
        c = collections.Counter()
        try: o = walk(json.loads(raw), c)
        except json.JSONDecodeError: continue
        if not c: continue
        n += 1; C += c
        if not check:
            # texts are swapped whole and in place, so that a file keeps its layout
            for a, b in sorted(c, key=lambda x: -len(x[0])):
                raw = raw.replace(json.dumps(a, ensure_ascii=False), json.dumps(b, ensure_ascii=False))
            open(f, 'w', encoding='utf-8').write(raw)
    return C
if __name__ == '__main__':
    a = sys.argv[1:]; print(len(main('check' in a, [f for f in a if f.endswith('.json')] or None)), 'texts made American')
    if not a: index()
