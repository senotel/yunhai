# step 2: scores, what stays, and the files the app reads. python make2.py OUT [codes]
import pickle,glob,os,sys,math,collections,json,re,unicodedata,langcodes
OUT=sys.argv[1];only=set(sys.argv[2:])
d=json.load(open('data/dict/index.json'));N=d['n'];CUT=16384;W=d['words'].split('\n')
B36='0123456789abcdefghijklmnopqrstuvwxyz'
def b36(n):
    s=''
    while True:
        n,r=divmod(n,36);s=B36[r]+s
        if not n: return s
def score(a,b,v):   # a: beside the Chinese word in the same table; b: by way of English; v: PanLex, sources that share the meaning
    s=3*min(a,1)+.7*min(max(a-1,0),2)+1.7*(1-math.exp(-b*1.4))+1.5*(1-math.exp(-v/1.6))
    n=(a>0)+(b>.25)+(v>.5);return s+(.6 if n>1 else 0)+(.5 if n>2 else 0)
def keep(rows):
    n=len({r[0] for r in rows});floor=1.05 if n>25000 else .85 if n>8000 else .62
    S=[(x.split('/')[0].strip() if len(x)>5 else x,z,score(a,b,v),k) for x,z,a,b,v,k in rows];bx=collections.defaultdict(float);bz=collections.defaultdict(float)
    for x,z,s,k in S: bx[x]=max(bx[x],s);bz[z]=max(bz[z],s)
    have={r[1] for r in S if r[2]>=floor and r[2]>=.36*bx[r[0]]}
    # a course word with nothing sure enough takes its best one or two whose English meaning is its own first meaning
    spare=collections.defaultdict(list)
    for r in S:
        if r[1]<10959 and r[1] not in have and r[3]==0 and r[2]>=.55: spare[r[1]].append(r)
    S=[r for r in S if r[2]>=floor and r[2]>=.36*bx[r[0]]]+[r for L in spare.values() for r in sorted(L,key=lambda r:-r[2])[:2]]
    X=collections.defaultdict(list);Z=collections.defaultdict(list)
    for r in S: X[r[0]].append(r)
    S=[]
    for x,L in X.items(): L.sort(key=lambda r:(-r[2]-.25*(r[1]<10959)-.15*(r[1]<5375),r[1]));S+=L[:10]
    for r in S: Z[r[1]].append(r)
    S=[]
    for z,L in Z.items():
        L.sort(key=lambda r:(-r[2],len(r[0])));seen=set();L=[r for r in L if not (r[0].lower() in seen or seen.add(r[0].lower()))];S+=[r for i,r in enumerate(L) if i<14 or r[2]>.7*bx[r[0]]][:40]
    return S
def write(c,S):
    Z=collections.defaultdict(list)
    for x,z,s,k in S: Z[z].append((x,k,s))
    parts=([],[])
    for h in(0,1):
        last=0
        for z in sorted(Z):
            if (z>=CUT)!=bool(h): continue
            t='|'.join(x.replace('|',' ')+(B36[min(k,34)] if k>=0 else '-')+B36[max(1,min(35,round(s*4)))] for x,k,s in Z[z]);parts[h].append(b36(z-last)+' '+t);last=z
    for h,p in enumerate(parts):
        if p: open(f'{OUT}/{c}{".2" if h else ""}.txt','w').write('\n'.join(p))
    return len(Z)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);st=[]
    for f in sorted(glob.glob('lang/w/*.pkl')):
        c=os.path.basename(f)[:-4]
        if only and c not in only: continue
        if c=='sr-Latn': continue
        R=pickle.load(open(f,'rb'))
        if c in('hr','bs','sr'):   # Wiktionary keeps the three as one, Serbo-Croatian
            m={}
            for x,z,a,b,v,k in R+pickle.load(open('lang/w/sr-Latn.pkl','rb')):
                x=unicodedata.normalize('NFC',''.join(q for q in unicodedata.normalize('NFD',x) if q not in '\u0300\u0301\u030f\u0311\u0304'))
                if c!='sr' and re.search('[а-я]',x.lower()): continue
                o=m.get((x,z),(0,0,0,-1));m[x,z]=(max(o[0],a),max(o[1],b),max(o[2],v),max(o[3],k))
            R=[(x,z,*t) for (x,z),t in m.items()]
        S=keep(R)
        if len(S)<40: continue
        n=write(c,S);st.append((c,len({r[0] for r in S}),n,sum(1 for z in {r[1] for r in S} if z<5375)))
    json.dump(st,open('lang/stats.json','w'));print(len(st),sorted(st,key=lambda x:-x[1])[:70])
