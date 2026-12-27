# PanLex: words of every language that share a meaning with a Chinese word of our dictionary, with how many meanings (sources) say so
import json,urllib.request,gzip,os,collections,time,multiprocessing as mp,numpy as np,sys
B='https://huggingface.co/datasets/cointegrated/panlex-meanings/resolve/main/data/'
d=json.load(open('data/dict/index.json'));W=d['words'].split('\n');ID={}
for i,w in enumerate(W): ID.setdefault(w,i)
S=dict(zip(d['trad'],d['simp']))
def lines(f):
    for k in range(6):
        try:
            r=urllib.request.urlopen(B+f,timeout=60);buf=b'';L=[]
            while (c:=r.read(1<<20)): L.append(c)
            return b''.join(L).split(b'\n')[1:]
        except Exception as e: time.sleep(3*(k+1))
    print('LOST',f,flush=True);return []
def cmn():
    M=[];Z=[]
    r=urllib.request.urlopen(B+'cmn.tsv');buf=b'';n=0
    while True:
        c=r.read(1<<22);buf+=c;L=buf.split(b'\n');buf=L.pop()
        for l in L:
            p=l.split(b'\t')
            if len(p)<6: continue
            t=p[2].decode('utf8','ignore');i=ID.get(t)
            if i is None: i=ID.get(''.join(S.get(x,x) for x in t))
            if i is not None and p[4].isdigit(): M.append(int(p[4]));Z.append(i)
        if not c: break
    M=np.array(M,np.int64);Z=np.array(Z,np.int32);o=np.lexsort((Z,M));M,Z=M[o],Z[o];k=np.ones(len(M),bool);k[1:]=(M[1:]!=M[:-1])|(Z[1:]!=Z[:-1]);np.save('lang/px/m.npy',M[k]);np.save('lang/px/z.npy',Z[k]);print('cmn',k.sum(),len(np.unique(M)),flush=True)
def one(f):
    global M,Z
    try: M
    except NameError: M=np.load('lang/px/m.npy',mmap_mode='r');Z=np.load('lang/px/z.npy',mmap_mode='r')
    c=f.split('/')[-1][:-4];o=f'lang/px/{c}.gz'
    if os.path.exists(o): return
    T=[];Q=[]
    for l in lines(c+'.tsv'):
        p=l.split(b'\t')
        if len(p)<6 or len(p[2])>90 or not p[4].isdigit(): continue
        T.append(p[2]);Q.append(int(p[4]))
    N=collections.Counter()
    if Q:
        q=np.array(Q,np.int64);a=np.searchsorted(M,q,'left');b=np.searchsorted(M,q,'right')
        for t,x,y in zip(T,a.tolist(),b.tolist()):
            if x<y<=x+12:   # a meaning with many Chinese words is a loose one
                for z in Z[x:y].tolist(): N[t,z]+=1/(y-x)**.5
    with gzip.open(o+'~','wb',5) as g:
        for (t,z),n in N.items(): g.write(t+b'\t%d\t%.2f\n'%(z,n))
    os.rename(o+'~',o)
if __name__=='__main__':
    if not os.path.exists('lang/px/m.npy'): cmn()
    F=[x for x in json.load(open('lang/px/files.json')) if x[0][5:-4] not in('cmn','art','mul')];F.sort(key=lambda x:-x[1])
    with mp.Pool(3) as P:
        for k,_ in enumerate(P.imap_unordered(one,[f for f,_ in F],4)):
            if k%500==0: print(k,flush=True)
    print('done',flush=True)
