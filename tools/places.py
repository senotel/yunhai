# HSK 1 places: tall crop (0.56) of each photo + its depth map
import os,sys,io,numpy as np,torch,urllib.request,subprocess
from PIL import Image,ImageFilter
from transformers import pipeline
P=pipeline('depth-estimation',model='depth-anything/Depth-Anything-V2-Small-hf',device='cpu');torch.set_num_threads(2)
# name: id, centre x, top cut, height kept, focus
C={'station':(17499171,.30,0,1),'valley':(36398286,.27,0,1),'tea':(7364044,.62,.1,.9),'market':(35536418,.5,0,1),'gate':(18709765,.5,0,1),'ink':(8627038,.42,0,1),'dusk':(11798482,.3,0,1),'moon':(17760037,.5,0,1),
'wall':(6564823,.62,0,1),'thread':(8369523,.5,.0,.9),'packer':(12552985,.42,.1,.9),'desk':(3771110,.42,0,1),'pins':(8828584,.55,0,1),'supper':(6017730,.55,.08,.92),'bunk':(19191287,.45,0,1),'bunks':(7969098,.55,0,1),'lamp':(28195575,.5,.12,.88),'sunny':(32891120,.6,0,1),'pinning':(7634437,.8,0,1),
'album':(10302632,.5,.02,.94),'stool':(4523934,.42,.04,.9),'board':(18506743,.74,0,1),'window':(4333582,.6,.1,.9),'mate':(5538577,.45,.02,.96),'notes':(4588368,.42,0,1),'loose':(296649,.22,0,1),'corner':(6034159,.42,.06,.9),'cups':(5709255,.62,.06,.92),'blank':(68562,.5,.06,.94),
'dinner':(9016525,.5,0,1),'back':(7209369,.74,0,1),'dawn':(14534329,.42,.12,.88),'morning':(37875997,.5,0,1),'rain':(2362085,.62,0,1),'tunnel':(3551210,.5,0,1),'noon':(543223,.42,0,1),'gold':(13742971,.5,0,1),'mist':(8549408,.5,0,1),'ridedusk':(27872103,.5,.12,.76),'cityline':(32660201,.55,0,1),'ridenight':(4978526,.45,.27,.73)}
for n,(i,cx,top,keep) in C.items():
    if len(sys.argv)>1 and n not in sys.argv[1:]: continue
    f=f'.cache/places/{i}.jpg'
    if not os.path.exists(f): subprocess.run(['curl','-s','-o',f,f'https://images.pexels.com/photos/{i}/pexels-photo-{i}.jpeg?auto=compress&cs=tinysrgb&h=2200&w=3300'],check=True)
    im=Image.open(f).convert('RGB');W,H=im.size;h=H*keep;w=h*.56
    if w>W: w=W;h=w/.56
    x=min(max(cx*W-w/2,0),W-w);y=min(top*H,H-h);c=im.crop((int(x),int(y),int(x+w),int(y+h))).resize((1008,1800),Image.LANCZOS)
    q=76
    while True:
        c.save(f'art/place/{n}.webp',quality=q,method=6);s=os.path.getsize(f'art/place/{n}.webp')
        if s<200000 or q<42: break
        q-=5
    d=P(c)['predicted_depth'].squeeze().float().numpy();lo,hi=np.percentile(d,1),np.percentile(d,99);d=np.clip((d-lo)/max(hi-lo,1e-6),0,1)**.8
    Image.fromarray((d*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).resize((224,400),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.3)).save(f'art/place/{n}.z.webp',quality=70)
    print(n,im.size,q,s,os.path.getsize(f'art/place/{n}.z.webp'),flush=True)
