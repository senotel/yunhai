#!/usr/bin/env python3
"""data/above.json: hard = the words in the course's sentences that are above HSK 4 and are not taught by the course itself;
old = course words the list also gives at HSK 1 to 4 in another sense.
The lesson player underlines them and gives their meaning the first time one is met (js/player.js, explain()).
Source of levels: content/hsk2026.tsv (the official HSK 3.0 list). Run from the repository root after the data is built."""
import json, glob, re
lv, low, easy = {}, set(), set()
for l in list(open('content/hsk2026.tsv', encoding='utf-8'))[1:]:
    r = l.rstrip('\n').split('\t'); lv.setdefault(r[4], r[1])
    if r[1] in ('1', '2', '3', '4'): low.add(r[4])
    if r[1] in ('1', '2', '3'): easy.update(c for c in r[4] if '\u4e00' <= c <= '\u9fff')
course = {w['w'] for w in json.load(open('data/words.json', encoding='utf-8'))}
seen = set()
def walk(o):
    if isinstance(o, dict):
        if isinstance(o.get('t'), list): seen.update(t for t in o['t'] if isinstance(t, str))
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
for f in sorted(glob.glob('data/theme*.json') + glob.glob('data/more*.json')) + ['data/words.json', 'data/grammar.json']: walk(json.load(open(f, encoding='utf-8')))
hard = sorted(t for t in seen if t not in course and lv.get(t) in ('5', '6', '7-9'))
# course words that the list also has at a lower level in another sense (才, 等): in a sentence they are not strangers
old = sorted(t for t in course if t in low)
# easy: the characters of HSK 1 to 3 words: the Writing stop spends its turns on newer ones first
json.dump({'hard': hard, 'old': old, 'easy': ''.join(sorted(easy))}, open('data/above.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(hard), 'words above HSK 4 outside the course;', len(old), 'course words also listed lower')
