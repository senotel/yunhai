# one pass over the English Wiktionary extract: A) every translation table, B) every word of every other language with its English meanings
import sys,gzip,multiprocessing as mp,re
try: import orjson as J; L=J.loads; D=lambda o:J.dumps(o)
except ImportError: import json; L=json.loads; D=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')).encode()
def work(k,q):
    a=gzip.open(f'lang/a{k}.gz','wb',5);b=gzip.open(f'lang/b{k}.gz','wb',5);n=0
    while (ls:=q.get()) is not None:
        for l in ls:
            try:e=L(l)
            except Exception: continue
            c=e.get('lang_code');w=e.get('word')
            if not c or not w: continue
            p=e.get('pos','')
            if c in('en','mul') :
                T={}
                def add(t,s):
                    x=t.get('word');lc=t.get('lang_code') or t.get('code')
                    if x and lc and len(x)<80: T.setdefault(t.get('sense') or s or '',[]).append([lc,x]+([t['roman']] if t.get('roman') and lc in('cmn','zh') else [])+([{'t':t['tags']}] if t.get('tags') and any(z in('obsolete','archaic','dated','rare','nonstandard') for z in t['tags']) else []))
                for t in e.get('translations',[]): add(t,'')
                for s in e.get('senses',[]):
                    for t in s.get('translations',[]): add(t,(s.get('glosses') or [''])[-1])
                if T: a.write(D([w,p,T,[(s.get('glosses') or [''])[-1][:160] for s in e.get('senses',[])[:12]]])+b'\n')
            else:
                g=[]
                for s in e.get('senses',[]):
                    if s.get('form_of') or 'form-of' in s.get('tags',[]) : continue
                    x=(s.get('glosses') or [''])[-1]
                    if x and len(x)<240: g.append([x,[t for t in s.get('tags',[]) if t in('obsolete','archaic','dated','rare','vulgar','offensive','derogatory','slang')]] if s.get('tags') else [x])
                if g: b.write(D([c,w,p,g[:6]])+b'\n')
    a.close();b.close()
if __name__=='__main__':
    q=mp.Queue(12);P=[mp.Process(target=work,args=(k,q)) for k in range(3)];[p.start() for p in P];buf=[];n=0
    for l in sys.stdin.buffer:
        if b'"form_of"' in l and b'"translations"' not in l and l.count(b'"glosses"')==l.count(b'"form_of"'): n+=1;continue
        buf.append(l);n+=1
        if len(buf)==400: q.put(buf);buf=[]
        if n%500000==0: print(n,flush=True)
    q.put(buf);[q.put(None) for _ in P];[p.join() for p in P];print('done',n,flush=True)
