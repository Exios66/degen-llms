"""python pack.py x.layers.npz out/x [quality]: the linear layers as 8-bit WebP, with x.json that says how to read them"""
import sys,json,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import look
src,out=sys.argv[1:3]; q=int(sys.argv[3]) if len(sys.argv)>3 else 88; os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True); z=np.load(src); marks=json.load(open(src.replace('.layers.npz','.marks.json'))); J=dict(marks,layers={},version=1)
def enc(L,k,S): return np.clip(np.log2(1+np.maximum(L,0)*k)/np.log2(1+S*k),0,1)
def save(name,a,**o): f=f'{out}.{name}.webp'; Image.fromarray((a*255+.5).astype(np.uint8)).save(f,method=6,**o); return os.path.getsize(f)
tot=0
for n in z.files:
    if n in('al','dist'): continue
    L=z[n].astype(np.float32); L[~np.isfinite(L)]=0; k=24. if n.startswith('day_') else 48.; S=float(max(np.percentile(L.max(-1),99.97),.25)); S=min(S,40.)
    s=save(n,enc(L,k,S),quality=q if n!='lamp_beam' else 70); J['layers'][n]=dict(k=k,S=round(S,4)); tot+=s; print('%-14s S %6.2f  %4d KB'%(n,S,s//1024))
al=z['al'].astype(np.float32); d=np.where(al>.002,z['dist'],60000); far=np.log(1+d/50)/np.log(1+60000/50); s=save('matte',np.stack([al,np.clip(far,0,1),np.zeros_like(al)],-1),lossless=False,quality=94); tot+=s; print('matte %d KB'%(s//1024))
json.dump(J,open(out+'.json','w'),separators=(',',':')); print('all %d KB'%(tot//1024))
