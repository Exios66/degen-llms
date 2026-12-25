# ruff: noqa: UP031 (short number formats and loops stay as they are)
"""python pack.py x.layers.npz out/x [quality 88] [width]: the linear layers as 8-bit WebP, with x.json that says how to read them. A width makes a small set for phones.
python pack.py look out/look : the sky of every hour (look.sky.bin), the weights and the shares of the lamps (look.json), once for all views"""
import sys,json,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import look,cv2
src,out=sys.argv[1:3]; os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True)
if src=='look':
    suns=[-18,-15,-13,-12,-11,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0,1,2,3.5,5,7.5,11,16,22,31]; up=(np.arange(48)/47)**2*90; off=np.arange(33)/32*180; U,B=np.meshgrid(up,off,indexing='ij'); a=np.stack([look.vivid(look.sky(U,B,e),U,B,e) for e in suns]); a=np.concatenate([a,np.ones((*a.shape[:3],1))],-1); a.astype('<f2').tofile(out+'.sky.bin')
    json.dump(dict(version=2,sky=dict(file=os.path.basename(out)+'.sky.bin',width=33,height=48,depth=len(suns),suns=suns),hours=look.HOURS,am=look.AM,pm=look.PM,lamps=look.LAMPS,veil=look.VEIL,late=look.LATE,beam=look.BEAM,beacon=look.BEACON,edges=look.EDGES,saturation=look.SAT,power=look.POWER),open(out+'.json','w'),separators=(',',':')); print(a.shape,os.path.getsize(out+'.sky.bin')//1024,'KB'); sys.exit()
q=int(sys.argv[3]) if len(sys.argv)>3 else 88; W=int(sys.argv[4]) if len(sys.argv)>4 else 0; z=np.load(src); marks=json.load(open(src.replace('.layers.npz','.marks.json'))); J=dict(marks,layers={},version=2)
def fit(a): return a if not W or W>=a.shape[1] else cv2.resize(a,(W,round(a.shape[0]*W/a.shape[1])),interpolation=cv2.INTER_AREA)
def enc(L,k,S): return np.clip(np.log2(1+np.maximum(L,0)*k)/np.log2(1+S*k),0,1)
def save(name,a,**o): f=f'{out}.{name}.webp'; Image.fromarray((a*255+.5).astype(np.uint8)).save(f,method=6,**o); return os.path.getsize(f)
tot=0; ring=bool(marks.get('pano')) and marks['fov']>=359.9
for n in z.files:
    if n in('al','dist'): continue
    L=z[n].astype(np.float32); L[~np.isfinite(L)]=0; h=L.shape[1]//8
    L=look.bloom(np.concatenate([L[:,-h:],L,L[:,:h]],1))[:,h:-h] if ring else look.bloom(L)          # the shine round bright lamps belongs to the layer: the game has nothing to add
    L=fit(L); k=120.; S=min(float(max(np.percentile(L.max(-1),99.97),.25)),8. if n.startswith('day_') else 40.)          # by day nothing above 8 is told from white, and a mirror of the sun would cost all the dark its steps
    s=save(n,enc(L,k,S),quality=q); J['layers'][n]=dict(k=k,S=round(S,4)); tot+=s; print('%-14s S %6.2f  %4d KB'%(n,S,s//1024))
al=z['al'].astype(np.float32); d=np.where(al>.002,z['dist'],60000); far=np.clip(np.log(1+d/50)/np.log(1+60000/50),0,1); m=fit(np.stack([al,far,np.zeros_like(al)],-1)); J['w'],J['h']=m.shape[1],m.shape[0]; m[...,0]=np.where(m[...,0]>.99,1,m[...,0]); m[...,1]=np.round(m[...,1]*85)/85; s=save('matte',m,lossless=True,quality=100)          # without loss: a ground that lets one part in 250 of a setting sun through shows it as orange tiles
tot+=s; print('matte %d KB'%(s//1024))
json.dump(J,open(out+'.json','w'),separators=(',',':')); print('all %d KB'%(tot//1024))
