# How right is it? (1) the words people put beside a Chinese word themselves are hidden, and the rest of the evidence has to find them again;
# (2) how much of the HSK list has a meaning in each language
import pickle,sys,random,collections,json
sys.argv=['x','lang/out']+sys.argv[1:]
exec(open('tools/langs/5_words.py').read().split("if __name__")[0])
C=[c for c in sys.argv[2:]]
for c in C:
    R=pickle.load(open(f'lang/w/{c}.pkl','rb'))
    gold=collections.defaultdict(set)
    for x,z,a,b,v,k in R:
        if a>=.5: gold[x].add(z)
    blind=[(x,z,0,b,v,k) for x,z,a,b,v,k in R if x in gold]
    S=keep(blind);top={}
    for x,z,s,k in S:
        if x not in top or s>top[x][1]: top[x]=(z,s)
    B=collections.defaultdict(list)
    for x,(z,s) in top.items(): B[min(4,int(s))].append(z in gold[x])
    n=len(top);full=keep(R);zs={z for x,z,s,k in full if z<10959}
    src=collections.Counter('A' if a>0 else 'BC' if b>.25 and v>.5 else 'B' if b>.25 else 'C' for (x,z,a,b,v,k) in R if 1)
    print(c,'words',len({r[0] for r in full}),'| blind found',round(n/max(1,len(gold)),2),'first answer right',round(sum(map(sum,B.values()))/max(1,n),3),{k:(len(v),round(sum(v)/len(v),2)) for k,v in sorted(B.items())},'| HSK covered',round(len(zs)/10959,3),'HSK1-5',round(sum(z<3583 for z in zs)/3583,3))
