#!/usr/bin/env python3
"""Proves what can be proven about the Summit (HSK 5) plan.

    python3 check.py            every chNNN-NNN.md beside this file
    python3 check.py -v         also lists the meetings of every word

Reads 00-rules.md (step kinds, hook ids, lesson kinds), 01-new-things.md (the 96 rows) and the chapter files,
and holds them against content/plan.json and content/hsk2026.tsv of the frozen copy. It never writes anything.
What it cannot prove (whether a line is natural, whether a hook works) is not claimed.
"""
import csv, glob, json, os, re, sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
REL = os.environ.get('YUNHAI_REL') or os.path.join(HERE, '..', '..')
V = '-v' in sys.argv

# ---- limits (00-rules.md, sections 1, 4, 6) ----
ZH_LINE, ZH_STORY, EN_QUOTE, EN_STEP = 26, 36, 12, 20
NEED = {1: (4, 1, 2), 2: (5, 2, 3), 3: (7, 3, 4)}          # weight: meetings, produced, lessons
MAX_W3, MAX_EXTRA = 6, 8
CODES = {'ABS', 'LOOK', 'SOUND', 'SYN', 'FF', 'READ', 'SEP', 'LIFE', 'EXAM'}
OPENS = {'trap', 'new-thing', 'cold-ear', 'job-first', 'own-data', 'bet', 'tale-first', 'real-object', 'choice', 'return'}
ENDS = {'tale-turn', 'real', 'then-now', 'voice', 'people', 'artifact', 'reveal', 'handoff', 'teach'}
PRACTICE = {'woven', 'between', 'in-thing', 'by-ear', 'by-voice', 'by-hand', 'end-job', 'rounds', 'front', 'split'}
# people, places and things of the story that every chapter may name
NAMES = ['林晓雨', '晓雨', '陈浩', '马克', '王大爷', '周明', '周岚', '赵总', '小张', '清风', '茶馆', '表姐', '胡同', '小马', '老王', '小林', '小周', '小刘', '小陈', '小高', '小李', '老李', '张', '李', '刘', '周', '高']
BANNED = re.compile(r'\b(mist|misted|misty|blur|blurred|blurry)\b', re.I)

errors, notes, dumps, tells = [], [], {}, {}
def err(where, msg): errors.append(f'{where}: {msg}')
def han(s): return [c for c in s if '\u4e00' <= c <= '\u9fff']
def cells(line): return [c.strip() for c in line.strip().strip('|').split('|')]

# ---- the frozen copy ----
plan = json.load(open(os.path.join(REL, 'content', 'plan.json'), encoding='utf-8'))
ORDER = [c['id'] for c in plan['chapters']]
NUM = {cid: i + 1 for i, cid in enumerate(ORDER)}
home = defaultdict(list)                    # written form -> [(chapter number, returns as numbers)]
for w in plan['words']:
    home[w['w']].append((NUM[w['chapter']], [NUM[r] for r in w['returns'] if r in NUM]))
for k in home: home[k].sort()
level = {}
for r in csv.DictReader(open(os.path.join(REL, 'content', 'hsk2026.tsv'), encoding='utf-8'), delimiter='\t'):
    m = re.match(r'\d+', r['level'] or '')
    if m: level[r['word']] = min(level.get(r['word'], 99), int(m.group()))
BASE_WORDS = {w for w, l in level.items() if l <= 4} | set(NAMES)

def owner(word, ch):
    """The chapter that taught this written form, seen from chapter ch: the latest one not after ch."""
    best = None
    for c, ret in home.get(word, []):
        if c <= ch: best = (c, ret)
    return best

# ---- 00-rules.md ----
rules = open(os.path.join(HERE, '00-rules.md'), encoding='utf-8').read()
KIND = {}                                   # kind -> (class, needs demo)
part = rules.split('**Step kinds**', 1)[1]
for line in part.splitlines():
    c = cells(line)
    if len(c) >= 4 and c[1] in ('T', 'D', 'G', 'R', 'P', 'I'):
        KIND[c[0]] = (c[1], c[2] == 'yes')
HOOKS = set(re.findall(r'^\| (H\d+) \|', rules, re.M))
LETTERS = set(re.findall(r'^\| ([A-Z]) \| \w', rules.split('**Lesson kinds**', 1)[1].split('**Step kinds**', 1)[0], re.M))
if len(KIND) < 20 or len(HOOKS) < 10 or len(LETTERS) < 8: err('00-rules.md', 'could not read the kinds, hooks or lesson letters')
def klass(kind):
    if kind.startswith('x:'): return KIND.get('x:id', ('P', True))
    return KIND.get(kind)

# ---- 01-new-things.md ----
table = {}
for line in open(os.path.join(HERE, '01-new-things.md'), encoding='utf-8'):
    c = cells(line)
    m = re.match(r'(\d+) · (.+)', c[0]) if len(c) == 12 else None
    if m:
        table[int(m.group(1))] = dict(title=m.group(2), id=c[1].strip('`'), name=c[2], act=c[3], hook=c[4], fit=c[5], fallback=c[6],
                                      cost=c[7], n=int(c[8]), opens=c[9], practice=c[10], ends=c[11])
T = '01-new-things.md'
if sorted(table) != list(range(1, 97)): err(T, f'needs rows 1 to 96, has {len(table)}')
for field in ('id', 'name'):
    for v, k in Counter(r[field] for r in table.values()).items():
        if k > 1: err(T, f'{field} "{v}" is used {k} times')
def bag(s): return set(re.findall(r'[a-z]{4,}', s.lower())) | set(han(s))
for a in sorted(table):
    r = table[a]
    if r['title'] != plan['chapters'][a - 1]['en']: err(T, f'row {a}: title differs from plan.json')
    if r['cost'] not in ('S', 'M', 'L'): err(T, f'row {a}: cost must be S, M or L')
    if not 5 <= r['n'] <= 9: err(T, f'row {a}: 5 to 9 lessons')
    if r['opens'] not in OPENS or r['ends'] not in ENDS or r['practice'] not in PRACTICE: err(T, f'row {a}: opens, practice or ends is not a listed value')
    if not re.search(r'H\d+', r['hook']) or not set(re.findall(r'H\d+', r['hook'])) <= HOOKS: err(T, f'row {a}: names no known hook id')
    if not all(len(r[f]) >= 12 for f in ('act', 'hook', 'fit', 'fallback')): err(T, f'row {a}: a cell is nearly empty')
    if a > 1:
        p = table.get(a - 1)
        for f in ('n', 'opens', 'practice', 'ends'):
            if p and p[f] == r[f]: err(T, f'rows {a - 1} and {a}: same {f} ({r[f]})')
    for b in sorted(table):
        if b <= a: continue
        x, y = bag(r['act']), bag(table[b]['act'])
        if len(x & y) / max(1, len(x | y)) >= 0.5: err(T, f'rows {a} and {b}: the act reads nearly the same')

# ---- the chapter files ----
class Lesson: pass
class Chapter: pass
chapters = {}
for path in sorted(glob.glob(os.path.join(HERE, 'ch[0-9]*.md'))):
    name = os.path.basename(path); ch = les = None; mode = ''
    for ln, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.rstrip('\n'); at = f'{name}:{ln}'
        if BANNED.search(line) and not line.startswith('- replaces:'): err(at, 'a blurred or misted thing is not a hook; the word may only stand in a "- replaces:" line')
        m = re.match(r'# Chapter (\d+) · (\S+) · (.+)$', line)
        if m:
            ch = Chapter(); ch.n = int(m.group(1)); ch.id = m.group(2); ch.title = m.group(3).strip(); ch.at = at
            ch.head = {}; ch.words = {}; ch.lessons = []; ch.file = name; les = None; mode = 'head'
            if ch.n in chapters: err(at, f'chapter {ch.n} is written twice')
            chapters[ch.n] = ch; continue
        if ch is None: continue
        if line.startswith('## Words'): mode = 'words'; continue
        m = re.match(r'## L(\d+) · ([A-Z]) · (.+?) · (\d+) min · keys: (.*)$', line)
        if m:
            les = Lesson(); les.n = int(m.group(1)); les.kind = m.group(2); les.title = m.group(3); les.min = int(m.group(4))
            les.keys = [k.strip() for k in m.group(5).split(',') if k.strip() and k.strip() != '—']; les.f = {}; les.steps = []; les.at = at
            ch.lessons.append(les); mode = 'lesson'; continue
        if line.startswith('## '): err(at, 'a heading that is neither "## Words" nor a lesson'); continue
        m = re.match(r'- ([a-z]+): (.*)$', line)
        if m and mode == 'head': ch.head[m.group(1)] = m.group(2).strip(); continue
        if m and mode == 'lesson': les.f[m.group(1)] = m.group(2).strip(); continue
        if line.startswith('|') and not re.match(r'\|\s*(-+|#|word)\s*\|', line):
            c = cells(line)
            if mode == 'words':
                if len(c) != 9: err(at, f'a Words row has 9 cells, this has {len(c)}'); continue
                ch.words[c[0]] = dict(pinyin=c[1], sense=c[2], L=c[3], W=c[4], why=c[5], reg=c[6], say=c[7], accept=c[8], at=at)
            elif mode == 'lesson':
                if len(c) != 7: err(at, f'a step row has 7 cells, this has {len(c)}'); continue
                s = dict(n=c[0], kind=c[1], screen=c[2], does=c[3], happens=c[4], why=c[5], at=at, words=[], chars=[], g=[], how=[])
                for tok in c[6].split():
                    if tok == '—': continue
                    if tok.startswith('字:'): s['chars'].append(tok[2:])
                    elif tok.startswith('g:'): s['g'].append(tok[2:])
                    elif tok.startswith('how:'): s['how'].append(tok[4:])
                    else: s['words'].append(tok)
                if s['words'] and ('no record' in c[3] or 'slowest' in c[2]):
                    notes.append(f'{at}: a step that takes its words from the learner\'s own record differs per learner; its default words should not carry the counts (rules §5)')
                if c[1] in ('build', 'type', 'say', 'ear', 'read', 'story') and c[2].count('「') >= 3 and 'one conversation' not in c[2]:
                    dumps[name] = dumps.get(name, 0) + 1
                if c[1] == 'tell' and (len([w for w in s['words'] if not w.startswith('~')]) > 5 or (c[3].count('「') or c[2].count('「')) > 4 or re.search(r'\b(five|six|seven|eight) (cue )?(pictures|photos|lines)', c[2] + c[3])):
                    tells[name] = tells.get(name, 0) + 1
                les.steps.append(s)

seen_titles = {}; demoed = set(); stroked = set(); shaped = set(); weight = {}      # carried through the course in order
prev_seq = prev_hook = None; prev_where = ''
x_uses = defaultdict(list); back = defaultdict(list)

NUMS = set('一二两三四五六七八九十几每这那哪半多')
def spans(run):
    """Maximal runs of Chinese characters, with their start in the line."""
    out = []; cur = ''; st = 0
    for i, c in enumerate(run + ' '):
        if '\u4e00' <= c <= '\u9fff':
            if not cur: st = i
            cur += c
        elif cur: out.append((st, cur)); cur = ''
    return out

def line_check(at, z, n, kw, kc):
    """kw: the words a learner of chapter n knows. kc: their characters.
    1. A course word of a later chapter may not stand in the line (unless it is only an accident of two known words meeting, 明天|下午).
    2. Cheapest way to cut the line into words: a known word costs 0, a word above level 5 costs 10, a lone character that is no word 11, an unknown character 100.
       A level 6+ word or an unknown character on the cheapest cut is reported."""
    for st, run in spans(z):
        L = len(run)
        # known multi-character words and where they lie
        lie = [(a, b) for a in range(L) for b in range(a + 2, min(L, a + 6) + 1) if run[a:b] in kw]
        for a in range(L):
            for b in range(a + 2, min(L, a + 5) + 1):
                w = run[a:b]
                if w in home and w not in kw:
                    over = any((x < a < y) or (x < b < y) or (x <= a and y >= b) for x, y in lie)
                    if w == '个人' and a > 0 and run[a - 1] in NUMS: over = True
                    if not over: err(at, f'「{z}」 uses {w} before chapter {home[w][0][0]} teaches it')
        best = [0] + [None] * L; cut = [None] * (L + 1)
        for b in range(1, L + 1):
            for a in range(max(0, b - 6), b):
                w = run[a:b]
                if w in kw: c = 0
                elif len(w) == 1: c = 11 if w in kc else 100
                elif w in home: c = 12                      # a later course word: reported above
                elif level.get(w, 0) >= 6: c = 10
                else: continue
                if best[a] is not None and (best[b] is None or best[a] + c < best[b]): best[b] = best[a] + c; cut[b] = (a, w, c)
        b = L
        while b > 0:
            a, w, c = cut[b]
            if c == 10: err(at, f'「{z}」 uses {w}, a level {level[w]} word; reword it or list it under "- extra:"')
            if c == 100: err(at, f'「{z}」 has {w}, a character of no word taught so far')
            b = a

def text_check(ch, s, kw, kc):
    story = s['kind'] == 'story'
    for cell in (s['screen'], s['happens']):
        for z in re.findall(r'「([^」]*)」', cell):
            k = len(han(z))
            if k > (ZH_STORY if story else ZH_LINE): err(s['at'], f'{k} characters in one line (limit {ZH_STORY if story else ZH_LINE}): {z}')
            line_check(s['at'], z, ch.n, kw, kc)
    en = re.findall(r'“([^”]*)”', s['screen'])
    for q in en:
        if len(q.split()) > EN_QUOTE: err(s['at'], f'{len(q.split())} English words in one instruction (limit {EN_QUOTE}): {q}')
    if sum(len(q.split()) for q in en) > EN_STEP: err(s['at'], f'more than {EN_STEP} English words on one step')

for n in sorted(chapters):
    ch = chapters[n]; W = f'{ch.file} ch{n}'; row = table.get(n, {})
    if n > 96 or ORDER[n - 1] != ch.id: err(ch.at, 'chapter number and id do not match plan.json'); continue
    pc = plan['chapters'][n - 1]
    if ch.title != pc['en']: err(ch.at, f'title must be "{pc["en"]}"')
    h = ch.head
    for f in ('new', 'lessons', 'opens', 'ends', 'shape', 'minutes', 'grammar', 'practical', 'differs'):
        if f not in h: err(W, f'header line "- {f}:" is missing')
    if h.get('new') != row.get('id'): err(W, f'new: {h.get("new")} but the table says {row.get("id")}')
    if str(row.get('n')) != h.get('lessons') or len(ch.lessons) != row.get('n'): err(W, f'{len(ch.lessons)} lessons written, header says {h.get("lessons")}, the table {row.get("n")}')
    for f in ('opens', 'ends'):
        if h.get(f) != row.get(f): err(W, f'{f}: {h.get(f)} but the table says {row.get(f)}')
    shape = '-'.join(l.kind for l in ch.lessons)
    if h.get('shape') != shape: err(W, f'shape: {h.get("shape")} but the lessons are {shape}')
    if not set(shape.split('-')) <= LETTERS: err(W, 'a lesson kind letter that 00-rules.md does not list')
    for m in (n - 1, n + 1):
        if m in chapters and '-'.join(l.kind for l in chapters[m].lessons) == shape: err(W, f'same shape as chapter {m}: {shape}')
    if not h.get('practical', '').startswith('yes'): err(W, 'practical: must begin with yes; if it is no, change the chapter')
    if [l.n for l in ch.lessons] != list(range(1, len(ch.lessons) + 1)): err(W, 'lessons are not numbered 1, 2, 3 …')
    if h.get('minutes') != str(sum(l.min for l in ch.lessons)): err(W, f'minutes: {h.get("minutes")} but the lessons add up to {sum(l.min for l in ch.lessons)}')
    extras = [e for e in re.split(r'[\s,，、]+', h.get('extra', '')) if e and e != '—']
    if len(extras) > MAX_EXTRA: err(W, f'{len(extras)} extra words (limit {MAX_EXTRA})')
    gids = re.findall(r'g:([a-z0-9-]+)', h.get('grammar', ''))
    if len(gids) < len(pc.get('grammar', [])): err(W, f'plan.json has {len(pc["grammar"])} grammar patterns, the header names {len(gids)} ids')
    if not re.search(r'HSK\d (est\.|official)', h.get('grammar', '')): err(W, 'grammar: each pattern needs its level and "est." or "official"')

    # words: all of plan.json, each taught once
    mine = [w['w'] for w in plan['words'] if w['chapter'] == ch.id]
    for w in mine:
        if w not in ch.words: err(W, f'{w} is in plan.json and not in the Words table')
    for w in ch.words:
        if w not in mine: err(ch.words[w]['at'], f'{w} is not a word of this chapter in plan.json')
    taught = {}
    for l in ch.lessons:
        t = [x for x in re.split(r'[\s,，、]+', l.f.get('teaches', '')) if x and x != '—']
        if len(t) > 6 or (l.kind == 'S' and len(t) < 3): err(l.at, f'{len(t)} new words (a scene 3 to 6, any lesson at most 6)')
        cs = Counter(c for w in t for c in set(w))
        for c, k in cs.items():
            if k > 1: err(l.at, f'two new words of one lesson share {c}')
        for w in t:
            if w in taught: err(l.at, f'{w} is taught twice')
            taught[w] = l.n
            if w not in mine: err(l.at, f'teaches {w}, which plan.json does not give this chapter')
    for w in mine:
        if w not in taught: err(W, f'{w} is in no lesson\'s "teaches"')
    w3 = 0
    for w, r in ch.words.items():
        m = re.match(r'W([123])$', r['W'])
        if not m: err(r['at'], 'weight must be W1, W2 or W3'); continue
        weight[(n, w)] = int(m.group(1)); w3 += m.group(1) == '3'
        codes = set(re.findall(r'\b[A-Z]{2,6}\b', r['why'])) - {'HSK'}
        if not codes <= CODES: err(r['at'], f'unknown reason code {codes - CODES}')
        if int(m.group(1)) >= 2 and not codes: err(r['at'], 'W2 and W3 need a reason code')
        if int(m.group(1)) == 3 and len(codes) < 2 and 'LIFE' not in codes: err(r['at'], 'W3 needs two codes, or LIFE with a trap')
        if 'EXAM' in codes and not re.search(r'EXAM\((link|coll|write)\)', r['why']): err(r['at'], 'EXAM must name its basis: EXAM(link), EXAM(coll) or EXAM(write)')
        if r['reg'] not in ('口', '中', '书'): err(r['at'], 'reg must be 口, 中 or 书')
        if len(r['say']) < 2 or len(r['accept']) < 2: err(r['at'], '"people say" and "accept → prefer" may not be empty')
        if str(taught.get(w)) != r['L']: err(r['at'], f'L says {r["L"]}, but lesson {taught.get(w)} teaches it')
    if w3 > MAX_W3: err(W, f'{w3} words are W3 (limit {MAX_W3})')

    kw = set(BASE_WORDS) | set(extras) | {w for w in home if owner(w, n)}
    kc = {c for w in kw for c in w}
    met = set(); meetings = defaultdict(list); keys = []; x_here = False
    for l in ch.lessons:
        at = f'{ch.file} ch{n} L{l.n}'
        if l.title in seen_titles: err(l.at, f'the title "{l.title}" was used in {seen_titles[l.title]}')
        seen_titles[l.title] = at
        if not 2 <= l.min <= 7: err(l.at, 'a lesson takes 2 to 7 minutes')
        if not 5 <= len(l.steps) <= 12: err(l.at, f'{len(l.steps)} steps (5 to 12)')
        for f in ('teaches', 'hook', 'photo', 'voice', 'practical', 'differs'):
            if f not in l.f: err(l.at, f'"- {f}:" is missing')
        hk = re.match(r'(H\d+) — \S', l.f.get('hook', ''))
        if not hk or hk.group(1) not in HOOKS: err(l.at, 'hook: needs one id of 00-rules.md, a dash and a line')
        elif hk.group(1) == prev_hook: err(l.at, f'same hook mechanism as the lesson before ({prev_hook})')
        prev_hook = hk.group(1) if hk else None
        if 'job:' not in l.f.get('photo', '') and not l.f.get('photo', '').startswith('none —'): err(l.at, 'photo: needs "— job: …" or "none — why"')
        if not l.f.get('practical', '').startswith('yes — '): err(l.at, 'practical: must read "yes — because …"')
        if not re.search(r'·.*·', l.f.get('voice', '')): err(l.at, 'voice: who · mood · pace')
        keys += l.keys
        seq = [s['kind'] for s in l.steps]
        for i in range(1, len(seq)):
            if seq[i] == seq[i - 1]: err(l.steps[i]['at'], f'{seq[i]} twice in a row')
        if prev_seq is not None and (seq == prev_seq or seq[:2] == prev_seq[:2]): err(l.at, f'same step order or same first two steps as {prev_where}')
        prev_seq, prev_where = seq, at
        shown = set()
        for s in l.steps:
            k = klass(s['kind'])
            if not k: err(s['at'], f'unknown step kind {s["kind"]}'); continue
            cls, needs_demo = k
            if s['kind'].startswith('x:'):
                xid = s['kind'][2:]; x_uses[xid].append(n)
                if xid == h.get('new'): x_here = True
                else:
                    born = next((a for a, r in table.items() if r['id'] == xid), None)
                    if born is None or born >= n: err(s['at'], f'{s["kind"]} is not a new thing of an earlier chapter')
                    elif n - born <= 2: err(s['at'], f'{s["kind"]} comes back too soon (not in the two chapters after its own)')
            if s['kind'] == 'demo':
                if not s['how']: err(s['at'], 'a demo says what it shows: how:kind')
                shown |= set(s['how'])
            if needs_demo and s['kind'] not in demoed:
                if s['kind'] not in shown and s['kind'][2:] not in shown: err(s['at'], f'{s["kind"]} is used for the first time with no demo before it in this lesson')
                demoed.add(s['kind'])
            if s['kind'] == 'strokes':
                if not s['chars']: err(s['at'], 'strokes needs 字:X')
                stroked |= set(s['chars'])
            if s['kind'] == 'write':
                if not s['chars']: err(s['at'], 'write needs 字:X')
                for c in s['chars']:
                    if c not in stroked: err(s['at'], f'{c} is written before its strokes were shown')
            if s['kind'] == 'shape':
                if not s['g']: err(s['at'], 'shape needs g:id')
                shaped |= set(s['g'])
            if cls in 'RP':
                for g in s['g']:
                    if g not in shaped: err(s['at'], f'pattern {g} is asked before a shape step showed it')
            if cls == 'G' and 'pieces:' not in s['why']: err(s['at'], 'a guess or bet names the known pieces: "pieces: …" in its why cell')
            if s['kind'] == 'meet':
                if not 1 <= len(s['words']) <= 2: err(s['at'], 'a meet card introduces one word, or two that are set against each other')
                for w in s['words']:
                    if taught.get(w) != l.n: err(s['at'], f'meet card for {w}, which this lesson does not teach')
                    met.add(w)
            for w in s['words']:
                heard = w.startswith('~'); w = w.lstrip('~')          # ~word: heard or read in this step, not produced
                o = owner(w, n)
                if not o: err(s['at'], f'{w} is no HSK 5 word taught by chapter {n} (words cell lists HSK 5 words only)'); continue
                if o[0] == n and cls in 'RP' and w not in met: err(s['at'], f'{w} is asked before its meet card')
                if cls not in 'DI': meetings[w].append((l.n, 'R' if heard and cls == 'P' else cls))
            text_check(ch, s, kw, kc)
        for w in [x for x in taught if taught[x] == l.n]:
            if w not in met: err(l.at, f'{w} has no meet card in the lesson that teaches it')
    if not x_here: err(W, f'the new thing x:{h.get("new")} is used in no step')
    want = [s['key'] for s in pc['stops']]
    plain = [k for k in keys if not re.match(r'g\d', k)]
    if sorted(plain) != sorted(want): err(W, f'keys: missing {sorted(set(want) - set(plain))}, extra or double {sorted((Counter(plain) - Counter(want)).elements())}')
    for g in gids:
        if g not in shaped: err(W, f'grammar {g} has no shape step')

    # meetings of this chapter's words
    for w in mine:
        wt = weight.get((n, w), 1); ms = meetings.get(w, []); need = NEED[wt]
        prod = sum(1 for _, c in ms if c == 'P'); ls = len({a for a, _ in ms})
        if V: print(f'  ch{n} {w} W{wt}: {len(ms)} meetings, {prod} produced, {ls} lessons')
        if len(ms) < need[0] or prod < need[1] or ls < need[2]: err(W, f'{w} (W{wt}) has {len(ms)} meetings, {prod} produced, in {ls} lessons; needs {need[0]}, {need[1]}, {need[2]}')
    # words that come back here
    for w, hs in home.items():
        for c, ret in hs:
            if c >= n: continue
            wt = weight.get((c, w), 1)
            due = n in ret or (wt == 3 and n == c + 2)
            if not due or owner(w, n)[0] != c: continue
            ms = [x for x in meetings.get(w, []) if x[1] in 'RP']
            if not ms: err(W, f'{w} (chapter {c}, W{wt}) is due back here and is in no recognize or produce step')
            elif wt == 3 and n in ret and not any(x[1] == 'P' for x in ms) and c in chapters: err(W, f'{w} (chapter {c}, W3) comes back here and is not produced')
            if wt == 2 and n in ret: back[(c, w)].append(any(x[1] == 'P' for x in ms))
    ch.meetings = meetings

for (c, w), got in back.items():            # W2: produced in at least one of its returns, judged once all three are written
    ret = [r for cc, r in home[w] if cc == c][0]
    if all(r in chapters for r in ret) and not any(got): err(f'ch{c}', f'{w} (W2) is produced in none of its returns ({ret})')

for xid, used in x_uses.items():
    later = sorted({u for u in used if table and u != next((a for a, r in table.items() if r['id'] == xid), None)})
    if len(later) > 6: err('course', f'x:{xid} comes back in {len(later)} chapters (limit 6)')

# ---- report ----
done = sorted(chapters)
print(f'Summit plan check · {len(table)} rows in the table · chapters written: {len(done)} of 96' + (f' ({done[0]} to {done[-1]})' if done else ''))
print(f'  step kinds {len(KIND)} · hooks {len(HOOKS)} · lessons {sum(len(c.lessons) for c in chapters.values())} · steps {sum(len(l.steps) for c in chapters.values() for l in c.lessons)}')
proved = ['every plan.json word taught once in its chapter', 'weights, meetings, produced meetings and lessons per word', 'returns of plan.json (+1, +3, +8) and W3 at +2',
          'no two chapters with the same new thing or nearly the same act', 'neighboring lessons: step order, first two steps, hook', 'neighboring chapters: lessons, opens, practice, ends, shape',
          'teach before ask: word, strokes, grammar shape, demo of each interaction, guesses name their pieces', 'text limits per line and step', 'every line built from words taught so far',
          'progress keys of plan.json all used once']
if dumps:
    notes.append('steps that hold three or more lines (rules §6: the same activity three times in a row) · ' + ' · '.join(f'{k} {v}' for k, v in sorted(dumps.items())) + f' · total {sum(dumps.values())}')
if tells:
    notes.append('tell steps over the cap (rules §6: at most 4 pictures and 5 words to bring back) · ' + ' · '.join(f'{k} {v}' for k, v in sorted(tells.items())) + f' · total {sum(tells.values())}')
if notes:
    print(f'\nnotes (not failures) · {len(notes)}')
    for n in notes: print('  ' + n)
if errors:
    print(f'\nFAIL · {len(errors)} problem(s)')
    for e in errors: print('  ' + e)
    sys.exit(1)
print('\nPASS · proved for what is written:')
for p in proved: print('  ' + p)
