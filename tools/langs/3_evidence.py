# step 1: evidence of every kind, one pickle per language
import json,gzip,glob,re,collections,unicodedata,pickle,os,math,langcodes
import orjson
D='data/dict/';d=json.load(open(D+'index.json'));W=d['words'].split('\n');ID=collections.defaultdict(list)
for i,w in enumerate(W): ID[w].append(i)
S=dict(zip(d['trad'],d['simp']));E,cut,F=d['hsk']
rows=[]
for k in range(math.ceil(cut/E)): rows+=json.load(open(f'{D}e{k}.json'))[:min(E,cut-k*E)]
for k in range(math.ceil((d['n']-cut)/F)): rows+=json.load(open(f'{D}f{k}.json'))
assert len(rows)==d['n']
RUDE=re.compile(r'\b(vulgar|slang|offensive|derogatory|slur|sexual|coitus|penis|vagina|vulva|anus|anal|homosexual|gay|prostitut\w*|whore|testicles?|buttocks|breasts?|fellatio|masturbat\w*|semen|excrement|feces|shit|fuck\w*|bitch|cunt|dick)\b',re.I)
STOP={'to','a','an','the','be','of'}
def heads(g):
    g=re.sub(r'\([^)]*\)|\[[^]]*\]','',g.lower());out=[]
    for p in re.split(r'[;,/:]| or ',g):
        t=[x for x in re.findall(r"[a-z0-9'’-]+",p)];
        while t and t[0] in STOP and len(t)>1: t=t[1:]
        if t and len(t)<=4: out.append(' '.join(t))
    return out
G=[];REV=collections.defaultdict(dict)
for i,r in enumerate(rows):
    H=[];n=0
    for k,s in enumerate(r[0]):
        h=heads(s[0] if s else '');H.append(set(h))
        if len(s)>1 and s[1] in(1,2,3,5): continue
        for j,e in enumerate(h[:6]): w=(1 if n==0 else .6)*(1 if j==0 else .7);REV[e][i]=max(REV[e].get(i,0),w)
        n+=1
    G.append(H)
def sense(i,es):   # which meaning of the Chinese word an English word belongs to
    for e in es:
        for k,h in enumerate(G[i]):
            if e in h: return k
    for e in es:
        t=set(e.split())
        for k,h in enumerate(G[i]):
            if any(t&set(x.split()) for x in h): return k
    return -1
def zid(t):
    out=[]
    for p in re.split('[／/]',t):
        p=p.strip();out+=ID.get(p) or ID.get(''.join(S.get(c,c) for c in p)) or []
    return list(dict.fromkeys(out))
MAC=dict(arb='ar',ekk='et',als='sq',lvs='lv',zsm='ms',pes='fa',npi='ne',ory='or',swh='sw',uzn='uz',khk='mn',plt='mg',azj='az',kmr='ku',nob='no',nb='no',ydd='yi',gug='gn',quz='qu',ayr='ay',pbu='ps',fil='tl',cmn='zh')
MAC['pt-br']='pt';MEMO={}
def code(c):
    if c in MEMO: return MEMO[c]
    x=MAC.get(c)
    if not x:
        if not re.fullmatch('[a-z]{2,3}',c): x=None
        else: x=langcodes.standardize_tag(c);x=MAC.get(x,x)
    MEMO[c]=x;return x
AC='\u0301\u0300'
def clean(x,l):
    x=unicodedata.normalize('NFC',x).strip().strip('.!?¿¡')
    if l in('ru','uk','be','bg','rue','mk','sr','sh','cv','os'): x=unicodedata.normalize('NFC',''.join(c for c in unicodedata.normalize('NFD',x) if c not in AC))
    if l in('ar','fa','ur','ps','arz','ary','apc','acm','ckb','ug','ota','sd'): x=re.sub('[\u064b-\u0652\u0670\u0640]','',x)
    if l in('he','yi'): x=re.sub('[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]','',x)
    if l in('la','ang','lt'): x=unicodedata.normalize('NFC',''.join(c for c in unicodedata.normalize('NFD',x) if c not in('\u0304','\u0306') and (l!='lt' or c not in AC+'\u0303')))
    x=re.sub(r'\s*\([^)]*\)','',x).strip()
    return '' if not x or x[0]=='*' or len(x)>60 or re.search(r'[\[\]{}|<>=\n\t]',x) else x
if __name__=='__main__':
    import sys;K,NN=int(sys.argv[1]),int(sys.argv[2])
    def ok(c): return c and c not in('zh','en') and sum(map(ord,c))%NN==K
    AMB=collections.Counter();P=collections.defaultdict(lambda:collections.defaultdict(lambda:[0,0,0,None]))  # lang -> (x,z) -> A,B,C, english
    n=0
    for f in sorted(glob.glob('lang/a?.gz')):
        for l in gzip.open(f):
            w,pos,T,gl=orjson.loads(l);AMB[w.lower()]+=max(1,len(T));zz={}
            e=w.lower()
            for s,L in T.items():
                if RUDE.search(s) or RUDE.search(e): continue
                Z=[]
                for t in L:
                    if code(t[0])=='zh' and not (len(t)>2 and isinstance(t[-1],dict)): Z+=zid(t[1])
                Z=list(dict.fromkeys(Z))[:10]
                soft=0
                if not Z:
                    # no Chinese in this table: the meaning's own words choose among what the English word can be
                    c=REV.get(e,{})
                    if len(T)==1 or len(c)==1: Z=sorted(c,key=lambda i:(-c[i],i))[:4];soft=1
                    else:
                        t={x for x in re.findall('[a-z]+',s.lower()) if len(x)>3}
                        Z=sorted((i for i in c if any(t&{y for h in H for y in h.split()} for H in G[i])),key=lambda i:(-c[i],i))[:3];soft=1
                if not Z: continue
                q=(.35 if soft else 1)/len(Z)**.35
                for t in L:
                    c=code(t[0])
                    if not ok(c): continue
                    x=clean(t[1],c)
                    if not x: continue
                    old=.4 if len(t)>2 and isinstance(t[-1],dict) else 1
                    for z in Z:
                        r=P[c][x,z];r[1 if soft else 0]+=q*old;r[3]=r[3]|{e} if r[3] else frozenset((e,));n+=1
    print('A',n,len(P),flush=True)
    m=0
    for f in sorted(glob.glob('lang/b?.gz')):
        for l in gzip.open(f):
            c,w,pos,g=orjson.loads(l);c=code(c)
            if not ok(c): continue
            x=clean(w,c)
            if not x: continue
            got={}
            for k,s in enumerate(g[:4]):
                if len(s)>1 and any(t in('obsolete','archaic','vulgar','offensive','derogatory') for t in s[1]): continue
                h=heads(s[0])
                for j,e in enumerate(h[:5]):
                    r=REV.get(e)
                    if not r or len(r)>40: continue
                    amb=1/(1+AMB[e]/2.5)**.5*(1 if k==0 else .6)*(1 if j==0 else .75)/len(r)**.25
                    for i,v in r.items(): a=got.setdefault(i,[0,set()]);a[0]+=v*amb;a[1].add(e)
            for i,(v,es) in sorted(got.items(),key=lambda t:-t[1][0])[:14]: r=P[c][x,i];r[1]+=v;r[3]=(r[3] or frozenset())|es;m+=1
    print('B',m,len(P),flush=True)
    for f in glob.glob('lang/px/*.gz'):
        c=code(os.path.basename(f)[:-3])
        if not ok(c): continue
        q=P[c]
        for l in gzip.open(f,'rt',encoding='utf8',errors='ignore'):
            t,z,v=l.rstrip('\n').rsplit('\t',2);x=clean(t,c)
            if x: q[x,int(z)][2]+=float(v)
    print('C',sum(map(len,P.values())),flush=True)
    for c,q in P.items():
        out=[(x,z,round(a,3),round(b,3),round(v,3),sense(z,sorted(es or ()))) for (x,z),(a,b,v,es) in q.items()]
        pickle.dump(out,open(f'lang/w/{c}.pkl','wb'),5)
    print('saved',len(P))
