#!/usr/bin/env python3
"""Writes content/plan.json. Run from the repo root after gen.py (which splits each chapter's words into stops)."""
import os, tempfile
import json, csv, re, sys, itertools, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from meta import META, UNITS, CAST, NARRATOR
from other import CALENDAR, OTHER, STOP_TYPES, SITTINGS, RULES, MAPPING, PACES, HELLO, CHARS_BY_HAND
S = json.load(open(os.path.join(tempfile.gettempdir(), 'yunhai-split.json')))
W = {w['k']: w for w in json.load(open('data/words.json'))}
rows = list(csv.DictReader(open('content/hsk2026.tsv'), delimiter='\t'))
old_chars = set(c for r in rows if r['level'] in '1234' for c in re.sub(r'[0-9（(].*$', '', r['word']))
O = json.load(open('data/outline.json'))
OVERRIDE = {'t1u1': [['姥姥', '外公', '看望', '亲切', '新人'], ['姥爷', '外婆', '亲人', '宝贝', '拥抱', '迎接'], ['婚礼', '新郎', '恭喜', '亲朋好友'], ['新娘', '热烈', '迎', '握手']]}
KEYS = ['l1', 'p1', 'l2', 'p2', 'r1', 't1', 'l3', 'p3', 'l4', 'p4', 'r2', 't2', 'x1', 'd', 'k', 's', 'v']
TYPE = dict(l1='new_words', l2='new_words', l3='new_words', l4='new_words', p1='listening', p2='sentences', p3='writing', p4='replies', r1='pit_stop', r2='pit_stop', t1='teacher_talk', t2='teacher_talk', x1='pictures', d='role_play', k='speaking', s='story', v='recall_check', c='characters')
join = lambda s: ''.join(s['t'])
seen = set(old_chars)
words, chapters = {}, []
data = {}
for t in range(1, 17):
    d = json.load(open(f'data/theme{t}.json')); m = json.load(open(f'data/more{t}.json'))
    for u in d['units']: data[u['id']] = (u, m)
ids = [c['id'] for c in S['chapters']]
for gi, c in enumerate(S['chapters']):
    cid = c['id']; u, more = data[cid]; meta = META[cid]; o = O[c['unit'] - 1]['units'][int(cid.split('u')[1]) - 1]
    groups = OVERRIDE.get(cid, c['groups'])
    assert sorted(k for g in groups for k in g) == sorted(k for g in c['groups'] for k in g), cid
    oldstop = {k: i for i, l in enumerate(u['lessons']) for k in l['words']}
    hands, moved = [], 0
    for i, g in enumerate(groups):
        fresh = {k: ''.join(ch for ch in dict.fromkeys(W[k]['w']) if ch not in seen) for k in g}
        hands.append(next((k for k in g if fresh[k]), g[0]))
        for k in g:
            seen.update(W[k]['w'])
            off = [r for r in rows if r['level'] == '5' and (r['entry'] == k or (r['word'] == W[k]['w'] and r['pinyin'].replace(' ', '') == W[k]['p'].replace(' ', '')))]
            off = [r for r in off if r['entry'] == k] or off
            assert len(off) == 1, (k, off)
            was = oldstop.get(k)
            if was != i: moved += 1
            words[k] = dict(k=k, w=W[k]['w'], pinyin=W[k]['p'], pos=W[k]['pos'], sense=W[k]['g'], official=int(off[0]['index']), chapter=cid, stop=f'{cid}.l{i + 1}',
                            was_stop=(f'{cid}.l{was + 1}' if was is not None else None), new_chars=fresh[k], returns=[ids[gi + n] if gi + n < 96 else 'finale' for n in (1, 3, 8)])
    grammar = [dict(pattern=l['grammar']['p'], note=l['grammar']['n']) for l in u['lessons'] if l.get('grammar')]
    ph = json.load(open(f"content/photos/theme{c['unit']}.json"))[cid]
    chars = [dict(c=x['c'], word=x['w'], parts=[x['a'], x['b']], kin=[y['c'] for y in x['kin']]) for x in u['chars']]
    if cid in CHARS_BY_HAND: chars = CHARS_BY_HAND[cid]
    stops = []
    for key in KEYS[:11] + ['c'] + KEYS[11:]:
        st = STOP_TYPES[TYPE[key]]
        s = dict(id=f'{cid}.{key}', key=key, type=TYPE[key], minutes=st['minutes'])
        if key[0] == 'l':
            n = int(key[1]) - 1
            s.update(words=groups[n], handwrite=hands[n], minutes=round(st['minutes'] + (len(groups[n]) - 4) * .5, 1))
        if key == 'c': s.update(characters=[x['c'] for x in chars], side_branch=True)
        stops.append(s)
    chapters.append(dict(
        id=cid, unit=c['unit'], n=gi + 1, en=meta['en'], zh=meta['zh'], was=dict(en=o['en'], zh=o['zh']), goal=meta['goal'], situation=meta['situation'],
        new_words=sum(len(g) for g in groups), grammar=grammar, minutes=round(sum(s['minutes'] for s in stops)), stops=stops, characters=chars,
        photos=dict(lead=ph['lead']['p'], story=ph['story']['p'], captions=[dict(photo=p['p'], zh=p['s'].replace(' ', ''), en=p['e'], hint=p['hint']) for a in ph['pics'] for p in a]),
        teacher_talks=[t['t'] for t in u['talks']], role_play=[dict(en=d['en'], zh=d['zh'], speakers=sorted({l['w'] for l in d['l']})) for d in u['dialogues']],
        story=dict(title=u['story']['en'], zh=u['story']['zh'], hook=meta['hook']), moved_words=moved))
# where each word comes back, and what of that the present texts already do
bring = {cid: dict(sentences=[], talk=[], story=[]) for cid in ids}; fin = []
for k, w in words.items():
    for slot, r in zip(('sentences', 'talk', 'story'), w['returns']):
        (bring[r][slot] if r != 'finale' else fin).append(k)
total = have = 0
for ch in chapters:
    u, more = data[ch['id']]
    text = ''.join([join(W[k]['s']) for g in u['lessons'] for k in g['words']] + [join(s) for s in more['s'].values()] + [join(p) for p in u['story']['p']] + [join(l['s']) for d in u['dialogues'] for l in d['l']]
                   + [join(c['a']) + join(c['b']) for c in u['chats']] + [join(n['s']) for n in u['notes']] + [join(p['s']) for a in u['pics'] for p in a])
    b = bring[ch['id']]; ch['brings_back'] = b
    need = [k for slot in b.values() for k in slot]; miss = [k for k in need if words[k]['w'] not in text]
    total += len(need); have += len(need) - len(miss)
    nomore = [k for g in u['lessons'] for k in g['words'] if k not in more['s']]
    todo = []
    if ch['moved_words']: todo.append(f"{ch['moved_words']} words changed stop: check that each exercise sentence, chat and note uses only words taught by then")
    if miss: todo.append(f"{len(miss)} of {len(need)} returning words are not yet in this chapter's texts")
    if nomore: todo.append(f"{len(nomore)} words have no second sentence")
    if len(ch['characters']) < 4: todo.append(f"Characters stop needs {4 - len(ch['characters'])} more characters")
    if ch['id'] in CHARS_BY_HAND: todo.append('Characters stop is new: data for 4 characters')
    todo.append('role-play: turn dialogue 1 into a role-play with cues; story: mark this chapter\'s words, end on the hook')
    ch['to_build'] = todo; ch['returning_missing'] = miss
print('returning words already present in texts:', have, 'of', total, file=sys.stderr)
units = [dict(n=i + 1, en=en, zh=zh, was=O[i]['en'], goal=goal, story=story, chapters=ids[i * 6:i * 6 + 6], new_words=sum(c['new_words'] for c in chapters[i * 6:i * 6 + 6]), minutes=sum(c['minutes'] for c in chapters[i * 6:i * 6 + 6])) for i, (en, zh, goal, story) in enumerate(UNITS)]
plan = dict(
    version=1, written='2026-12-24',
    about='The plan of the Yunhai main course (HSK 3.0 level 5) and its sister courses. Human-readable companion: docs/course-blueprint.md. Checked by tests/plan.test.js.',
    course=dict(id='main', name='HSK 3.0, level 5', words=len(words), units=16, chapters=96, stops_per_chapter=18, minutes=sum(c['minutes'] for c in chapters),
                order='by real situations; the official list is alphabetical and no official level 5 textbook was published by 17 December 2026 (docs/course-research.md, section 6). Each word carries its official number so the course can be compared with a textbook order later.',
                head_start=dict(known=2000, total=3600, reason='You already know 2,000 of the 3,600 words up to level 5.'),
                finale=dict(id='finale', en='The last cup', purpose='Three review sittings and the last scene of the story; brings back the words of the last eight chapters.', brings_back=fin)),
    rules=RULES, paces=PACES, stop_types=STOP_TYPES, sittings=SITTINGS, reference-app=HELLO, cast=CAST, narrator=NARRATOR,
    units=units, chapters=chapters, words=sorted(words.values(), key=lambda w: w['official']),
    calendar=CALENDAR, other_courses=OTHER, progress=MAPPING)
json.dump(plan, open('content/plan.json', 'w'), ensure_ascii=False, indent=1)
print(len(words), 'words', len(chapters), 'chapters', plan['course']['minutes'], 'minutes', file=sys.stderr)
