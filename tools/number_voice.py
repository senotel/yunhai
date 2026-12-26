"""The pieces numbers are said with -> voice/num.mp3 and data/voice18.json. js/audio.js joins them, so any amount is said by one person.

  python3 tools/number_voice.py CLIPS    CLIPS/rows.json lists [key, file]: '#五十六' was spoken in the middle of a phrase, '#五十六.' at the end of one
"""
import json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
sys.path.insert(0, R + 'tools'); import voice as V
clips = sys.argv[1]; os.makedirs(clips + '/mp3-' + V.FINE[0], exist_ok=True)
rows = [(k, V.mp3(clips, f)) for k, f in json.load(open(clips + '/rows.json', encoding='utf-8'))]
open(R + 'voice/num.mp3', 'wb').write(b''.join(b for _, b in rows))
json.dump({'num': [[k, len(b)] for k, b in rows]}, open(R + 'data/voice18.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'pieces', os.path.getsize(R + 'voice/num.mp3') // 1024, 'KB')
