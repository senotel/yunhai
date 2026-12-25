"""What the dictionary's search needs to mend typing mistakes (js/dict-fix.js): data/dict/fix.json.
  w  every English word that finds something in the dictionary, in alphabetical order      z  how common each is, one letter each: a (rare) to z
  s  characters that are easily mixed up by eye: each character followed by its parts
Word frequency: wordfreq by Robyn Speer (CC BY-SA 4.0), only needed here. Parts: Make Me a Hanzi.
python3 tools/dict_fix.py PACKS   (pip install wordfreq), then tools/dict_fast.py for the version"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wordfreq
from dictionary import stem
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'dict'); PACKS = sys.argv[1]
R = lambda f: json.load(open(f, encoding='utf-8'))
ix = R(D + '/index.json'); us = dict(x.split(':') for x in ix['us'].split(' ')); keys = {}
for f in glob.glob(D + '/en/*.json'):
    if f.endswith('list.json'): continue
    for k, v in R(f).items():
        if ' ' in k: continue
        # the commonest Chinese word it finds, best where the meaning is that very word
        best = min([int(a.split(',')[0], 36) * (1, 3, 9, 9)[min(j, 3)] + (0, 300, 2000, 2000)[min(j, 3)] for j, a in enumerate(v.split(';')) if a] or [10 ** 9]); keys[k] = best
RUDE = set('fuck fucks fucked fucker fuckers fucking fuckin motherfucker motherfucking shit shits shitty bullshit cunt cunts bitch bitches bitching dick dicks cock cocks pussy pussies whore whores slut sluts nigger niggers nigga niggas fag fags faggot faggots asshole assholes ass porn porno blowjob cum tits boobs dildo rape raped rapist jizz twat wank wanker'.split())
out = {}
for w in wordfreq.top_n_list('en', 160000):
    if not re.fullmatch('[a-z]{2,20}', w) or w in RUDE: continue
    k = keys.get(stem(stem(us.get(w, w))))
    if k is None: continue
    z = wordfreq.zipf_frequency(w, 'en')
    if z < 2: continue
    out[w] = z + (.3 if k < 6000 else 0 if k < 60000 else -.5)
ws = sorted(out); lo, hi = 1.0, 7.5
parts = {}
for l in open(PACKS + '/mmh/dictionary.txt', encoding='utf-8'):
    x = json.loads(l); parts[x['character']] = ''.join(dict.fromkeys(c for c in x.get('decomposition', '') if c not in '？' and not '⿰' <= c <= '⿻'))
common = set(''.join(ix['words'].split('\n')[:40000]))
# written almost alike, though they share no part
ALIKE = '己已巳 人入八 大太犬天夫 土士 未末 日曰目 干千于 王玉主 午牛 见贝 刀力 厂广 么公 令今 乌鸟 免兔 微徽 拨拔 折拆析 侯候 住往 很恨狠 买卖 师帅 找我 问间 处外 休体 手毛 甲由申田电 几儿九 万方 风凤 石右 又叉 白百自 办为 矢失 戌戍戊 辩辨辫 渴喝 晴睛 坐座 做作 在再 的得地 他她它 哪那 进近 已以 须需'
dump = {'w': ' '.join(ws), 'z': ''.join(chr(97 + max(0, min(25, round((out[w] - lo) / (hi - lo) * 25)))) for w in ws),
        's': ' '.join(c + p for c, p in sorted(parts.items()) if c in common and len(p) > 1), 'a': ALIKE}
open(D + '/fix.json', 'w', encoding='utf-8').write(json.dumps(dump, ensure_ascii=False, separators=(',', ':')))
print(len(ws), 'words;', os.path.getsize(D + '/fix.json') // 1024, 'KB')
