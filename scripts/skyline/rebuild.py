"""the proof of LAYERS.md: any time of day from the packed files alone (out/x.* and out/look.*), with no help from look.py
python rebuild.py out/x picture.png <sun height> <sun bearing> [am] [hour of the clock] [minute for the pyramid]   or   python rebuild.py out/x strip.png day"""
import sys,json,os,math,numpy as np
from PIL import Image
import cv2
src,dst=sys.argv[1:3]; J=json.load(open(src+'.json')); K=json.load(open(os.path.join(os.path.dirname(src),'look.json'))); s=K['sky']; SKY=np.fromfile(os.path.join(os.path.dirname(src),s['file']),'<f2').reshape(s['depth'],s['height'],s['width'],4)[...,:3].astype(np.float32)
img=lambda n:np.asarray(Image.open(f'{src}.{n}.webp').convert('RGB')).astype(np.float32)/255
def dec(n): m=J['layers'][n]; return (np.exp2(img(n)*np.log2(1+m['S']*m['k']))-1)/m['k']
LAY={n:dec(n) for n in J['layers']}; al=img('matte')[...,0]; h,w=al.shape
def rays():
    """height above the horizon and compass bearing of every pixel, degrees"""
    x=(np.arange(w)+.5)/w-.5; y=.5-(np.arange(h)+.5)/h; B=J['bearing']
    if J['pano']: X,Y=np.meshgrid(x*J['fov'],J['fov']*h/w*((y+.5)-J['below'])); return Y,X+B
    t=math.tan(math.radians(J['fov']/2))*2; X,Y=np.meshgrid(x*t,y*t*h/w); p=math.radians(J['pitch']); f=math.cos(p)-Y*math.sin(p); u=math.sin(p)+Y*math.cos(p); return np.degrees(np.arctan2(u,np.hypot(f,X))),np.degrees(np.arctan2(X,f))+B
U,B=rays()
def sky(el,az):
    k=float(np.interp(el,s['suns'],np.arange(s['depth']))); i=min(int(k),s['depth']-2); a=SKY[i]*(1-(k-i))+SKY[i+1]*(k-i); v=np.sqrt(np.clip(U,0,90)/90)*(s['height']-1); o=np.abs((B-az+180)%360-180)/180*(s['width']-1); o=np.where(o<1,o*o*(2-o),o); return cv2.remap(a,o.astype(np.float32),v.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def weights(el,morning):
    k=K['am' if morning else 'pm']; i=next((i for i in range(len(k)-1) if el<k[i+1][1]),len(k)-2); f=min(max((el-k[i][1])/(k[i+1][1]-k[i][1]),0),1); f=f*f*(3-2*f); return {k[i][0]:1-f,k[i+1][0]:f}
IN=np.array([[.842479062253094,.0423282422610123,.0423756549057051],[.0784335999999992,.878468636469772,.0784336],[.0792237451477643,.0791661274605434,.879142973793104]],np.float32); OUT=np.array([[1.19687900512017,-.0528968517574562,-.0529716355144438],[-.0980208811401368,1.15190312990417,-.0980434501171241],[-.0990297440797205,-.0989611768448433,1.15107367264116]],np.float32)
def tone(c):
    x=(np.clip(np.log2(np.maximum(np.maximum(c,1e-10)@IN,1e-10)),-12.47393,4.026069)+12.47393)/16.5; x=np.clip(((((((15.5*x-40.14)*x+31.96)*x-6.868)*x+.4298)*x+.1191)*x-.00232),0,1)**K['power']; l=(x@np.array([.2126,.7152,.0722],np.float32))[...,None]; return np.clip((l+(x-l)*K['saturation'])@OUT,0,1)
def share(g,el,hour):
    line=lambda q,x:float(np.interp(x,[a for a,_ in q],[b for _,b in q])); return line(K['lamps'][g],el)*(line(K['late'][g],hour if hour>=12 else hour+24) if g in K['late'] else 1)
def edge(minute): c=K['edges']; p=minute/20*len(c)%len(c); i=int(p); return np.array(c[i])*(1-p+i)+np.array(c[(i+1)%len(c)])*(p-i)      # the pyramid's corners: once round the colours in twenty minutes
def at(el,az,morning,hour=21.,minute=0):
    lin=sum(v*LAY['day_'+n] for n,v in weights(el,morning).items())+sky(el,az)*(1-al[...,None])
    for g in('windows','streets','floods','signs'):
        v=share(g,el,hour)
        if 'lamp_'+g in LAY and v>0: lin=lin+v*LAY['lamp_'+g]
    if 'lamp_thin' in LAY: q=LAY['lamp_thin']; lin=lin+(q@np.array([np.array(K['beam'])*share('beam',el,hour),edge(minute)*share('edges',el,hour),np.array(K['beacon'])*share('beacons',el,hour)])).astype(np.float32)
    return tone(lin)
if sys.argv[3]=='day':          # noon to noon: height, bearing, morning, hour of the clock, minute for the pyramid's colour
    c=6 if w/h>4 else 3; sun=((30.5,180,0,12,0),(14,224,0,15,0),(5,236.5,0,16,0),(0,241,0,16.7,0),(-4.5,245,0,17,0),(-8,248,0,17.3,3),(-14,253,0,18,6),(-40,300,0,22,10),(-60,60,1,3.5,13),(-6,110,1,6.3,16),(4,122,1,7.4,0),(16,139,1,9,0))
    rows=[cv2.resize(at(*q),None,fx=1800/w/c,fy=1800/w/c,interpolation=cv2.INTER_AREA) for q in sun]; o=np.vstack([np.hstack(rows[i:i+c]) for i in range(0,12,c)])
else: o=at(float(sys.argv[3]),float(sys.argv[4]),'am' in sys.argv[5:],*[float(v) for v in sys.argv[5:] if v!='am'])
Image.fromarray((o*255+np.random.default_rng(1).random((*o.shape[:2],1))).astype(np.uint8)).save(dst)
