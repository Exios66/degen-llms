"""Shared surface textures of the things: neutral colour (the part's own colour is a vertex colour), normal, and
occlusion/roughness/metal. Sources: Poly Haven scans (CC0) and noise made here. Writes lib/tex/*.webp and materials.py's table."""
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); P=os.environ.get('SCANS','scans')+'/'; O=W_+'/lib/tex/'
def lin(a): a=a/255.; return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def srgb(a): a=np.clip(a,0,1); return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)*255
def img(a,mode=None): return Image.fromarray(np.clip(a+.5,0,255).astype(np.uint8),mode)
def load(n,m,size,crop=None,rot=False):
    f=f'{P}{n}/{n}_{m}_2k.jpg'
    if not os.path.exists(f): return None
    i=Image.open(f).convert('RGB')
    if crop: w=i.width; i=i.crop([int(c*w) for c in crop])
    i=i.resize((size,size),Image.LANCZOS)
    if rot: i=i.rotate(90)
    a=np.asarray(i).astype(float)
    return a
def seam(a,b=.12):
    """make a crop tile: blend the borders with the opposite side"""
    h=a.shape[0]; n=int(h*b); r=np.roll(a,(h//2,h//2),(0,1)); y=np.minimum(np.arange(h),h-1-np.arange(h)); w=np.clip(y/n,0,1); w=w*w*(3-2*w)
    m=np.minimum.outer(w,w)[...,None]; return a*m+r*(1-m)
def save(name,c,n,rough,ao=None,metal=0,q=86):
    img(srgb(c)).save(f'{O}{name}_c.webp',quality=q,method=6)
    img(n).save(f'{O}{name}_n.webp',quality=90,method=6)
    if ao is None: ao=np.ones(rough.shape)
    img(np.stack([ao*255,rough*255,np.full(rough.shape,metal*255.)],-1)).save(f'{O}{name}_o.webp',quality=82,method=6)
def neutral(c,mean=.8,keep=1.,sat=1.):
    m=c.mean((0,1)); g=c/m; l=g.mean(-1,keepdims=True); g=l+(g-l)*sat; return np.clip(1+(g-1)*keep,0,1/mean)*mean
def scan(name,src,size=512,mean=.8,keep=1.,sat=1.,strength=1.,crop=None,rot=False,metal=0,rk=1.):
    c=load(src,'diff',size,crop,rot); n=load(src,'nor_gl',size,crop,rot); r=load(src,'rough',size,crop,rot); a=load(src,'ao',size,crop,rot)
    if c is None: c=np.full((size,size,3),200.)
    if crop: c,n,r=seam(c),seam(n),seam(r); a=seam(a) if a is not None else None
    if rot: x,y=n[...,0]-127.5,n[...,1]-127.5; n=np.stack([127.5-y,127.5+x,n[...,2]],-1)
    v=n/127.5-1; v[...,:2]*=strength; v/=np.linalg.norm(v,axis=-1,keepdims=True); r=lin(r)[...,0]*0+r[...,0]/255
    r=np.clip(.8*(1+(r/r.mean()-1)*rk),0,1); save(name,neutral(lin(c),mean,keep,sat),(v+1)*127.5,r,None if a is None else a[...,0]/255,metal)
def noise(size,sig,seed,an=(1,1)):
    g=np.random.default_rng(seed).normal(size=(size,size)); g=gf(g,(sig*an[0],sig*an[1]),mode='wrap'); return g/g.std()
def hn(h,k):
    """normal map from a height field in pixels"""
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=np.stack([-dx,dy,np.ones(h.shape)],-1); return (n/np.linalg.norm(n,axis=-1,keepdims=True)+1)*127.5
def flat(s): return np.tile([127.5,127.5,255.],(s,s,1))
if __name__=='__main__':
    scan('wood','oak_veneer_01',1024,.62,1.25,.5,.8); scan('dark','wood_table_001',1024,.5,1.,.6,.7)
    scan('leather','leather_white',512,.85,1.); scan('velvet','velour_velvet',512,.82,1.); scan('linen','rough_linen',512,.82,1.3)
    scan('boucle','curly_teddy_natural',512,.75,1.1); scan('bark','palm_tree_bark',1024,.5,1.1,1.); scan('concrete','brushed_concrete',512,.75,.9)
    scan('stucco','painted_plaster_wall',512,.82,.8); scan('gravel','gravel_floor',512,.6,1.,.6); scan('carpet','dirty_carpet',512,.7,.5,.3); scan('rock','rock_face',1024,.6,.9,.8)
    s=512
    # polished and brushed metals: fine smears and fingermarks in the roughness, hardly any relief
    sm=noise(s,9,1)*.5+noise(s,30,2)*.6; hair=noise(s,.6,3,(1,40)); r=np.clip(.8+.10*sm+.05*hair,.45,1)
    save('metal',np.clip(.93+.015*sm+.02*hair,0,1)[...,None]*np.ones(3),hn(hair*.25+sm,.05),r,metal=1)
    # paint: orange peel, dust and a few scratches
    pe=noise(s,2.2,5); du=noise(s,14,6)+noise(s,40,7); sc=np.zeros((s,s)); g=np.random.default_rng(4)
    for _ in range(26):
        x,y,a,l=g.random()*s,g.random()*s,g.random()*6.28,g.integers(20,110); t=np.arange(0,l,.5); sc[(y+np.sin(a)*t).astype(int)%s,(x+np.cos(a)*t).astype(int)%s]=1
    sc=gf(sc,.6,mode='wrap'); save('paint',np.clip(.9+.02*du+.15*sc,0,1)[...,None]*np.ones(3),hn(pe,.05),np.clip(.78+.07*du-.2*sc,.3,1))
    # felt: short wool, no direction
    fe=noise(s,.8,8)+.7*noise(s,2,9); save('felt',np.clip(.8+.05*fe+.02*noise(s,20,10),0,1)[...,None]*np.ones(3),hn(fe,.16),np.full((s,s),.95))
    # moulded plastic
    gr=noise(s,1.1,12); save('plastic',np.clip(.88+.02*noise(s,25,13),0,1)[...,None]*np.ones(3),hn(gr,.07),np.clip(.8+.06*noise(s,12,14),.5,1))
    # marble: warped veins
    y,x=np.mgrid[0:1024,0:1024]/1024.; w1=sum(noise(1024,q,20+i)*a for i,(q,a) in enumerate(((90,.10),(40,.05),(16,.02)))); f=lambda k,m,ph: np.abs(np.sin(np.pi*(k*x+m*y+w1*3.2+ph)))
    v=np.exp(-f(2,1,0)*16)*.8+np.exp(-f(1,-2,.3)*22)*.5+np.exp(-f(3,2,.7)*30)*.35; v*=np.clip(.6+.5*noise(1024,50,31),0,1.4); cl=noise(1024,60,30)*.02+noise(1024,18,32)*.012
    c=np.stack([.86+cl-.34*v,.85+cl-.36*v,.83+cl-.36*v],-1); save('marble',c,flat(1024),np.full((1024,1024),.8)-.05*np.clip(v,0,1))
    # terracotta: smears of the wheel, lime bloom
    b=noise(s,22,40)+.6*noise(s,7,41); ln=noise(s,1.2,42,(1,60)); save('terracotta',np.clip(np.stack([.80+.05*b,.80+.065*b,.80+.08*b],-1)+.02*ln[...,None],0,1),hn(ln*.5+noise(s,1.5,43)*.4,.12),np.clip(.88+.03*b,0,1))
    for f in sorted(os.listdir(O)): print(f,os.path.getsize(O+f)//1024,end=' | ')
