"""The leaf atlas: leaves, fronds, petals and spines drawn leaflet by leaflet, with a normal map. python leaf.py -> lib/tex/leaf_{c,n,o}.webp, lib/leaf.json
Everything here is drawn by this script; no picture is used."""
import numpy as np, json, os, math
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); S=2048; Q=2; N=S*Q
rgb=np.zeros((N,N,3),np.float32); al=np.zeros((N,N),np.float32); ht=np.zeros((N,N),np.float32); R=np.random.default_rng(7); RECT={}
def hx(c): return np.array([int(c[i:i+2],16) for i in(1,3,5)],np.float32)/255
class Tile:
    def __init__(s,name,x,y,w,h): s.x,s.y,s.w,s.h=x*Q,y*Q,w*Q,h*Q; s.u=w*Q; RECT[name]=[x/S,1-(y+h)/S,(x+w)/S,1-y/S]; s.z=0.
    # coordinates: x to the right, y up, both in tile widths, origin at the lower left
    def leaf(s,x,y,ang,L,W,c0,c1=None,curve=0,shape='blade',fold=.35,rib=None,veins=0,z=None,lift=.004,shade=1.,tip=None):
        """one leaflet from (x,y) in direction ang (0 up, clockwise, degrees), L long, W half as wide; curve bends it sideways"""
        u=s.u; a=math.radians(ang); d=np.array([math.sin(a),math.cos(a)]); n=np.array([d[1],-d[0]]); c0=hx(c0) if isinstance(c0,str) else c0; c1=c0 if c1 is None else hx(c1) if isinstance(c1,str) else c1
        P=[np.array([x,y])+d*L*t+n*(curve*L*t*t+o*W) for t in(0,.25,.5,.75,1) for o in(-1,1)]; P=np.array(P); x0,y0=np.floor(P.min(0)*u-2).astype(int); x1,y1=np.ceil(P.max(0)*u+2).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,s.w-1),min(y1,s.h-1)
        if x1<=x0 or y1<=y0: return
        gy,gx=np.mgrid[y0:y1+1,x0:x1+1]; px=(gx+.5)/u-x; py=(gy+.5)/u-y; t=(px*d[0]+py*d[1])/L; o=px*n[0]+py*n[1]-curve*L*np.clip(t,0,1)**2; tc=np.clip(t,0,1)
        w={'blade':lambda:np.minimum(1,.35+tc*3)*(1-tc**2.2)**.8,'segment':lambda:np.minimum(1,(.12+tc*1.9))*np.minimum(1,((1-tc)*2.1))**1.0,'oval':lambda:np.sqrt(np.clip(1-(2*tc-1)**2,0,1))**.9*(1-.25*tc),'petal':lambda:np.clip(tc*1.5,0,1)**.7*np.sqrt(np.clip(1-tc**5,0,1)),'spine':lambda:1-tc,'grass':lambda:(1-tc**1.6),'strap':lambda:np.minimum(1,.6+tc)*(1-tc**6)}[shape]()*W+1e-6
        k=o/w; m=(t>=0)&(t<=1)&(np.abs(k)<=1); 
        if not m.any(): return
        g=1-fold*np.where(k>0,.55,-.1)*1.; col=(c0*(1-tc[...,None])+c1*tc[...,None])*(g*shade)[...,None]
        if veins: col*= (1-.10*(np.abs(((tc*veins+np.abs(k)*1.1)%1)-.5)<.09))[...,None]
        e=np.clip((np.abs(k)-.82)/.18,0,1); col*=(1-.18*e)[...,None]
        if rib is not None: r=hx(rib) if isinstance(rib,str) else rib; q=np.clip(1-np.abs(o)*u/(1.1*Q+.10*W*u),0,1)[...,None]; col=col*(1-q)+r*shade*q
        if tip is not None: q=np.clip((tc-.86)/.14,0,1)[...,None]; col=col*(1-q)+hx(tip)*q
        Y=s.y+s.h-1-gy[m]; X=s.x+gx[m]; s.z+=lift if z is None else 0; hh=(s.z if z is None else z)+W*u*.5*(1-np.abs(k[m]))
        rgb[Y,X]=col[m]; al[Y,X]=1; ht[Y,X]=hh
def j(a,b=None): return R.uniform(-a,a) if b is None else R.uniform(a,b)
def mix(a,b,t): return hx(a)*(1-t)+hx(b)*t

# --- a fan leaf of Washingtonia: sixty segments joined to half their length, tips split and thready
def fan(name,x,y,w,dead=False):
    t=Tile(name,x,y,w,w); cx,cy=.5,.40; n=58; A=146
    base=('#5f7f38','#87a04e','#a9ac62') if not dead else ('#a58a5c','#8c7146','#6f5838')
    for pas in(0,1):
        for i in range(n):
            a=-A+2*A*i/(n-1); q=j(.9,1.08); L=(.50-.13*(abs(a)/A)**2)*q; W=.0165*(1+.2*math.cos(math.radians(a)))
            c=mix(base[0],base[1],R.random())*j(.86,1.1); c1=mix(base[1],base[2],R.random()*.8)
            if pas==0: t.leaf(cx,cy,a+j(.5),L*.70,W*1.45,c*.95,c,shape='segment',fold=.45,rib=c*1.35)
            else:
                t.leaf(cx,cy,a+j(1.2),L,W,c,c1,curve=j(.035),shape='segment',fold=.42,rib=c*1.4,tip='#b79b63')
                if R.random()<.5:
                    b=math.radians(a); r=L*.72; t.leaf(cx+math.sin(b)*r,cy+math.cos(b)*r,a+j(16),.16*q,.0016,'#cdbb8c',curve=j(.5),shape='spine',fold=0)
    t.leaf(cx,cy-.40,0,.44,.016,mix(base[0],base[1],.6),shape='strap',fold=.25,rib=mix(base[1],'#e8e0a8',.4)); t.leaf(cx,cy-.02,0,.10,.022,mix(base[1],'#d8d49a',.4),shape='oval',fold=.1)
fan('fan',0,0,1024); fan('fandead',1024,0,512,True)
# --- a feather frond: date palm (stiff, grey green, in a V) and kentia (broad, soft)
def feather(name,x,y,w,h,n,ll,lw,cols,ang=(38,62),rach='#8f8f54',droop=.12):
    t=Tile(name,x,y,w,h); r=h/w
    for i in range(n):
        f=i/(n-1); yy=.03+f*(r-.12)
        for sd in(-1,1):
            L=ll*(math.sin(math.pi*min(1,.12+f*.8))**.6)*j(.9,1.06)*(1-.35*f**3); a=sd*(ang[1]+(ang[0]-ang[1])*f+j(5)); c=mix(cols[0],cols[1],R.random())*j(.85,1.1)
            t.leaf(.5,yy+j(.006),a,L,lw*j(.85,1.1),c*.9,c*1.05,curve=sd*droop*j(.4,1.3),shape='blade',fold=.4,rib=c*1.35,tip='#a89a62' if R.random()<.35 else None)
    t.leaf(.5,0,0,r-.06,.018,rach,mix(rach,cols[1],.5),shape='spine',fold=.3)
feather('date',1024,512,256,1024,56,.50,.0105,('#5c6f49','#84935f'))
feather('kentia',1280,512,384,1024,24,.52,.036,('#2f5a2a','#4f7d38'),ang=(32,70),rach='#6f8a44',droop=.28)
# --- twigs of a clipped hedge, and of a loose shrub
def twig(name,x,y,w,n,L,W,cols,seed,rib=True,spread=.42):
    t=Tile(name,x,y,w,w); global R; R=np.random.default_rng(seed)
    P=[(R.normal(0,spread*.46),R.normal(0,spread*.46)) for _ in range(n*3)]; P=[p for p in P if math.hypot(*p)<spread][:n]
    for i,(px,py) in enumerate(P):
        d=i/len(P); a=math.degrees(math.atan2(px,py))+j(55); c=mix(cols[0],cols[1],R.random()**1.4*(.3+.7*d))*(.42+.62*d)
        l=L*j(.75,1.15); b=math.radians(a); t.leaf(.5+px-math.sin(b)*l*.4,.5+py-math.cos(b)*l*.4,a,l,W*j(.85,1.15),c,c*1.12,curve=j(.12),shape='oval',fold=.3,rib=c*1.35 if rib else None,veins=5 if L>.12 else 0)
twig('box',0,1024,512,230,.082,.021,('#294a1c','#7d9a45'),3); twig('shrub',512,1024,512,120,.13,.034,('#2c4f22','#86a052'),5)
twig('ivy',1536,0,512,95,.16,.052,('#234a22','#6f9a4a'),9)
# --- blossoms, almost white: the vertex colour paints them
def blossom(t,cx,cy,r,n,wid,c,heart,layers=1,sh=1.):
    for k in range(layers):
        rr=r*(1-.62*k/max(1,layers)); a0=j(180)
        for i in range(n): cc=c*j(.86,1.)*(.74+.26*(k+1)/layers)*sh; t.leaf(cx,cy,a0+360*i/n+j(6),rr*j(.92,1.06),rr*wid,cc*.86,cc,shape='petal',fold=.16,rib=cc*.9,lift=.4)
    if heart is not None:
        for i in range(16): a=j(180); q=r*.16*R.random(); t.leaf(cx+math.sin(a)*q,cy+math.cos(a)*q,j(180),r*.1,r*.045,hx(heart)*j(.7,1.1),shape='oval',fold=.1,lift=.3)
white=hx('#ffffff')*1.22
R=np.random.default_rng(21); t=Tile('petunia',0,1536,256,256)
for i in range(16): a=i*2.4; q=.36*math.sqrt((15.5-i)/16); blossom(t,.5+math.sin(a)*q,.5+math.cos(a)*q,.145,5,.62,white,'#e9d27a',1,.72+.28*i/15)
t=Tile('marigold',256,1536,256,256)
for i in range(8): a=i*2.4; q=.33*math.sqrt((7.6-i)/8); blossom(t,.5+math.sin(a)*q,.5+math.cos(a)*q,.18,15,.2,white,None,5,.75+.25*i/7)
t=Tile('bougain',512,1536,256,256)
for i in range(46): a=i*2.4; q=.40*math.sqrt((45.5-i)/46); blossom(t,.5+math.sin(a)*q,.5+math.cos(a)*q,.085,3,.62,white,'#fff6d8' if i%2 else None,1,.6+.4*i/45)
t=Tile('rose',768,1536,256,256)
for k in range(6):
    for i in range(8-k): cc=white*(.62+.07*k+j(.04)); t.leaf(.5+j(.01),.5+j(.01),360*i/(8-k)+k*37+j(8),.46*(1-.16*k),.27*(1-.13*k),cc*.72,cc*1.03,shape='petal',fold=.1,lift=.6)
t=Tile('orchid',1024,1536,256,256)
for a,l,w in((0,.40,.15),(125,.38,.14),(-125,.38,.14),(68,.45,.25),(-68,.45,.25)): t.leaf(.5,.5,a,l,w,white*.93,white,shape='petal',fold=.10,rib=white*.88,veins=0,lift=.8)
for a in(150,-150,180): t.leaf(.5,.5,a,.17,.07,hx('#d9a8bd'),hx('#c25f8c'),shape='petal',fold=.2,lift=.8)
t.leaf(.5,.53,180,.09,.04,'#f0d77c',shape='oval',lift=.8)
# --- grass, spines, a palm's dry fibres
t=Tile('grass',1280,1536,256,256)
for i in range(70): c=mix('#6d8a3e','#b3ae68',R.random()); t.leaf(.5+j(.2),0,j(26),j(.55,.97),.011,c*.6,c,curve=j(.22),shape='grass',fold=.3)
t=Tile('spines',1536,1536,256,256)
for i in range(22): c=mix('#e8cf86','#c99a4a',R.random()); t.leaf(.5,.5,360*i/22+j(9),j(.3,.49),.013,c,c*1.15,curve=j(.12),shape='spine',fold=.3)
t=Tile('flax',1792,1536,256,512)
for i in range(60): c=mix('#5b6a3f','#93986a',R.random()); t.leaf(.5+j(.07),0,j(24),j(1.1,1.95),.022,c*.55,c,curve=j(.10),shape='grass',fold=.4,rib=c*1.2)
t=Tile('fiber',1536,1792,256,256)
for i in range(150): c=mix('#7c5f3c','#c0a272',R.random()); t.leaf(j(0,1),j(.5,1.),180+j(40),j(.3,.7),.004,c*.8,c,curve=j(.5),shape='spine',fold=0)
t=Tile('lily',1664,512,384,512)   # broad leaf of a peace lily or a banana-like pot plant
t.leaf(.5,.02,0,1.27,.36,'#2c5a28','#5a8c3c',shape='blade',fold=.22,rib='#b9cc86',veins=22)
t=Tile('monstera',1664,1024,384,512)
for sd in(-1,1):
    for i in range(7): f=i/6; t.leaf(.5,.30+f*.62,sd*(118-92*f),.47*(1-.42*f**2)*(.86+.14*math.sin(f*3.1)),.075,'#275a2b','#4f8a3e',curve=-sd*.10,shape='strap',fold=.12,rib='#8fae62')
    t.leaf(.5,.30,sd*12,.7,.10,'#275a2b','#3f7a36',shape='oval',fold=.1)
t.leaf(.5,0,0,1.0,.014,'#a9c07c',shape='spine')
# --- finish: bleed colours past the edge, normals from the heights, half size
i=edt(al==0,return_distances=False,return_indices=True); rgb=rgb[i[0],i[1]]
h=gf(ht,1.0)*al+gf(ht,1.0)*(1-al); dx=np.gradient(h,axis=1); dy=np.gradient(h,axis=0); n=np.stack([-dx*.9,dy*.9,np.ones_like(h)],-1); n[al==0]=(0,0,1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
dn=lambda a:a.reshape(S,Q,S,Q,-1).mean((1,3))
rgb=rgb*(1+.03*gf(R.normal(size=(N,N)),2.)[...,None]/ .14*.6)
C=np.dstack([dn(rgb),dn(al)]); Image.fromarray((np.clip(C,0,1)*255+.5).astype(np.uint8),'RGBA').save(W_+'/lib/tex/leaf_c.webp',quality=88,method=6,exact=True)
M=dn((n+1)/2); Image.fromarray((np.clip(M,0,1)*255+.5).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).save(W_+'/lib/tex/leaf_n.webp',quality=86,method=6)
json.dump(RECT,open(W_+'/lib/leaf.json','w')); 
bg=np.array([.55,.6,.66]); Image.fromarray((np.clip(C[...,:3]*C[...,3:]+bg*(1-C[...,3:]),0,1)*255).astype(np.uint8)).resize((1400,1400)).save(W_+'/pic/leaf.png'); print({f:os.path.getsize(W_+'/lib/tex/'+f)//1024 for f in('leaf_c.webp','leaf_n.webp')})
