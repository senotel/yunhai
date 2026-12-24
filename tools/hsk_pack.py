#!/usr/bin/env python3
"""Pack content/hsk2026.tsv for the Progress tab.
data/hsk.json   { level: "word word word" }   each word once, at its lowest level, in the list's order (the tab's bars)
data/hskp.json  { level: "pinyin|pinyin" }    the same order, loaded only when the learner searches by pinyin
Run from the repository root: python3 tools/hsk_pack.py"""
import csv, json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
seen, words, pins = set(), {}, {}
with open(root / 'content/hsk2026.tsv', encoding='utf-8') as f:
    for r in csv.DictReader(f, delimiter='\t'):
        w = r['word']
        if not w or w in seen: continue
        seen.add(w); words.setdefault(r['level'], []).append(w); pins.setdefault(r['level'], []).append(r['pinyin'])
dump = lambda name, d, sep: (root / 'data' / name).write_text(json.dumps({k: sep.join(v) for k, v in d.items()}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
dump('hsk.json', words, ' '); dump('hskp.json', pins, '|')
print({k: len(v) for k, v in words.items()}, sum(map(len, words.values())))
