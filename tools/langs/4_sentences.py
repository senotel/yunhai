# the example sentences in other languages: what people on Tatoeba wrote for exactly this English sentence. python sent.py OUT
import json,glob,csv,gzip,sys,re,collections,urllib.request,os,io
sys.argv=[sys.argv[0]]+sys.argv[1:]
import importlib;code=importlib.import_module('3_evidence').code
OUT=sys.argv[1]
n=lambda t:re.sub(r'\s+',' ',t.replace('’',"'").strip().lower())
def h32(s):
    h=5381
    for c in s: h=(h*33+ord(c))&0xffffffff
    return h
E=collections.defaultdict(set)
for f in glob.glob('data/dict/[ef]*.json'):
    for r in json.load(open(f)):
        for q in r[0]:
            for x in (q[3] if len(q)>3 else []): E[n(x[2])].add(h32(x[0].replace(' ','')))
print(len(E),'sentences')
r=urllib.request.urlopen('https://huggingface.co/datasets/agentlans/tatoeba-english-translations/resolve/main/All.csv.gz')
L=collections.defaultdict(dict);m=0
for row in csv.reader(io.TextIOWrapper(gzip.GzipFile(fileobj=r),encoding='utf8')):
    m+=1
    k=E.get(n(row[1])) if len(row)>4 else None
    if not k: continue
    c=code(row[3])
    if not c or c in('zh','en'): continue
    t=row[4].strip().replace('\n',' ').replace('\t',' ')
    for i in k: L[c].setdefault(i,t)
os.makedirs(OUT+'/s',exist_ok=True)
for c,d in L.items(): open(f'{OUT}/s/{c}.txt','w').write('\n'.join(f'{k}\t{t}' for k,t in sorted(d.items())))
json.dump({c:len(d) for c,d in L.items()},open('lang/sent.json','w'))
print(m,'read;',sorted(((len(d),c) for c,d in L.items()),reverse=True)[:40])
