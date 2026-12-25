"""How the city is developed, the same sums here as in the shader of LAYERS.md: sky, haze, exposure, lights by the height of the sun, tone.
All light is linear and already exposed ("1.0" is a sunlit white wall at noon, near enough)."""
import numpy as np,os
_h=os.path.dirname(os.path.abspath(__file__)); _s=np.load(_h+'/sky.npz' if os.path.exists(_h+'/sky.npz') else 'sky.npz'); LUT=_s['lut']; SUNS=_s['suns']; WB=np.array([.90,1.0,1.16],np.float32)
# exposure against the height of the sun: the eye opens as the light goes
EXP=[(-18,7.5),(-11,5.5),(-7.5,3.6),(-4.5,2.1),(-2,.72),(0,.31),(2,.165),(5,.115),(11,.092),(16,.085),(31,.077)]
def exposure(el): return float(np.exp(np.interp(el,[a for a,_ in EXP],[np.log(b) for _,b in EXP])))
# the shade: how much of the sky's blue is taken out of the light it sheds, what colour is left, and how far the shadows are lifted (a camera at sunset is set for the ground, not for the sun)
SHADE=(1.05,1.0,.90); SUNWB=np.array([.93,1.0,1.10],np.float32)
def shade(el): return float(np.interp(el,[-9,-4.5,5,12,31],[.35,.55,.86,.86,.84])),float(np.interp(el,[-9,-4.5,0,5,12,31],[1.1,1.35,2.1,2.1,1.12,.78]))
def landlight(el): return float(np.interp(el,[0,5,16],[1.25,1.2,1]))
# screens that play in full sun (the Sphere, the big boards) keep this much of their picture by day; by night the lamp layer brings them
def dayscreen(el): return float(np.interp(el,[-4.5,0,5,31],[0,.22,.45,.55]))
# hour names used for single pictures: sun height, sun bearing
SUNAT={'night':(-40,300),'dawn':(4,122),'morning':(16,139),'day':(30.5,180),'noon':(30.5,180),'afternoon':(18,219),'gold':(5,236.5),'dusk':(-4.5,245)}
# the daylight pictures of a view: name -> sun height, sun bearing. `weights` crossfades them by the height of the sun; they are exposed already, so they add up straight
HOURS={'dawn':(4,122),'morning':(16,139),'noon':(30.5,180),'gold':(5,236.5),'dusk':(-4.5,245),'night':(-40,300)}
AM=(('night',-11),('dawn',4),('morning',16),('noon',30.5)); PM=(('night',-11),('dusk',-4.5),('gold',5),('noon',30.5))
def weights(el,morning):
    k=AM if morning else PM; w={n:0. for n,_ in k}
    if el<=k[0][1]: w[k[0][0]]=1.
    elif el>=k[-1][1]: w[k[-1][0]]=1.
    else:
        i=next(i for i in range(len(k)-1) if el<k[i+1][1]); f=(el-k[i][1])/(k[i+1][1]-k[i][1]); f=f*f*(3-2*f); w[k[i][0]]=1-f; w[k[i+1][0]]=f
    return w
# share of each group of lights that burns, against the height of the sun (evening; mornings run the same way back)
LAMPS={'windows':[(-40,1),(-9,1),(-4.5,.85),(-1,.45),(3,.14),(8,0)],'streets':[(-40,1),(-5,1),(-2.5,.8),(0,.25),(2,0)],'floods':[(-40,1),(-6,1),(-3.5,.8),(-1,.25),(1,0)],'signs':[(-40,1),(-6,1),(-3,.95),(0,.7),(4,.4),(10,.16),(31,.10)],
 'beam':[(-40,1),(-10,1),(-7.5,.75),(-4.5,.4),(-2.5,0)],'edges':[(-40,1),(-6,1),(-3.5,.7),(-1.5,0)],'beacons':[(-40,1),(-5,1),(0,.6),(3,0)]}
# and against the clock: after two at night most hotel fronts are dark and most rooms asleep, while signs, screens and the streets burn on. hour of the day -> share
LATE={'floods':[(12,1),(25,1),(26.5,.14),(30,.14),(36,1)],'windows':[(12,1),(24,1),(27,.45),(30,.5),(36,1)],'beam':[(12,1),(26,1),(26.6,0),(30,0),(36,1)],'streets':[(12,1),(25,1),(27,.62),(29,.62),(30,1),(36,1)]}
def lamps(el,hour=21.):
    h=hour if hour>=12 else hour+24; f=lambda t,x:float(np.interp(x,[a for a,_ in t],[b for _,b in t])); return {k:f(v,el)*(f(LATE[k],h) if k in LATE else 1) for k,v in LAMPS.items()}
# the three thin lights are kept as masks; this is their colour. The pyramid's corners drift through EDGES, twenty minutes a round
BEAM=(.012,.090,.27); EDGES=[(.0,.62,.17),(.02,.42,.62),(.05,.14,1.),(.38,.07,1.),(.62,.06,.62),(.05,.14,1.),(.02,.42,.62)]; EDGE=EDGES[0]; BEACON=(1.,.04,.025)
def lerp(a,b,t): return a+(b-a)*t
NIGHT_LOW=np.array([.0165,.0145,.0180],np.float32); NIGHT_TOP=np.array([.0025,.0031,.0060],np.float32)
def night(up):
    """the sky over a lit town as a camera set for the lights sees it: near black, a little blue, one shade lighter over the roofs"""
    u=np.clip(up,0,90)[...,None]; return NIGHT_TOP*(1-np.exp(-u/14)*.4)+NIGHT_LOW*(np.exp(-u/6)*.55+np.exp(-u/20)*.45)
def sky(up,off,el,raw=False):
    """light of the open sky `up` degrees above the horizon, `off` degrees round from the sun, for a sun at height el"""
    e=np.clip(el,SUNS[0],SUNS[-1]); s=np.interp(e,SUNS,np.arange(len(SUNS))); s0=min(int(s),len(SUNS)-2); fs=s-s0
    u=np.sqrt(np.clip(up,0,90)/90)*47; a=np.abs((off+180)%360-180)/180*32; u0=np.minimum(u.astype(int),46); a0=np.minimum(a.astype(int),31); fu=(u-u0)[...,None]; fa=(a-a0)[...,None]
    def at(i): t=np.log(LUT[i]+1e-6); return lerp(lerp(t[u0,a0],t[u0,a0+1],fa),lerp(t[u0+1,a0],t[u0+1,a0+1],fa),fu)
    c=np.exp(lerp(at(s0),at(s0+1),fs))*WB
    # dust of the desert reddens the band over a sun that has just gone
    tw=float(np.exp(-((el+3.2)/3.4)**2)); toward=(np.cos(np.radians(off))*.5+.5)[...,None]**1.6; band=np.exp(-np.clip(up,0,90)/6.5)[...,None]; c=c*(1+tw*toward*band*np.array([1.5,.45,-.35],np.float32)); c=c*lerp(1,np.array([1.25,.90,.98],np.float32),tw*np.exp(-np.clip(up,0,90)/22)[...,None])
    g=(c@np.array([.2126,.7152,.0722],np.float32))[...,None]; c=lerp(c,g*np.array([.90,.99,1.16],np.float32),float(np.interp(el,[-9,-5,0,6],[.42,.50,.26,0])))      # the model's blue hour is deeper than any photograph's
    c=c*lerp(1,np.array([.80,.97,1.03],np.float32),float(np.interp(el,[6,14],[0,1])))      # the high sun's sky without the violet the tone curve gives it
    if raw: return c
    c=c*exposure(el)*float(np.interp(el,[-18,-12],[.35,1])); return c+night(up)*float(np.interp(el,[-9,-2],[1,0]))*(1 if el<-12 else .8)
def vivid(sky,up,off,el):
    """the open sky as the camera of photographs 10 and 11 gives it: the red goes out of the blue with height, and a sun near the horizon lays yellow along it"""
    d=float(np.interp(el,[-9,-4.5,0,6],[0,.7,.95,1])); k=(d*(1-np.exp(-np.clip(up-1,0,90)/11)))[...,None]; s=sky*(1+k*(np.array([.07,.86,1.32],np.float32)-1))
    w=float(np.interp(el,[-6,-2,3,9],[0,1,1,0])); t=(np.cos(np.radians(off))*.5+.5)**7*np.exp(-np.clip(up,0,90)/9)*w; return s*(1+t[...,None]*(np.array([1.9,1.42,.42],np.float32)-1))
# light of the high clouds by the height of the sun, for the sheet of clouds.py. Near a low sun they turn warm: skyline.js and rebuild.py do the same sum
VEIL=[(-14,(.006,.006,.008)),(-8,(.012,.010,.022)),(-4.5,(.20,.115,.125)),(-1,(.55,.40,.36)),(2,(.62,.66,.70)),(5,(.80,.84,.88)),(12,(1.36,1.47,1.62)),(31,(1.92,2.12,2.36))]
# clear desert air: blue is lost first. per metre
BETA=np.array([1.35e-5,1.75e-5,2.9e-5],np.float32)
# ---- high ice clouds, as over the pool in the photographs: a veil nine kilometres up in the south and west, combed by the wind; the north stays clear
_CF=None
def _field():
    """tiles of streaky noise: folded over themselves so that they fray"""
    global _CF
    if _CF is None:
        import cv2
        g=np.random.default_rng(12); n=1024
        def oct_(a,b): q=np.fft.rfft2(g.normal(size=(n,n))); fy=np.fft.fftfreq(n)[:,None]*n; fx=np.fft.rfftfreq(n)[None]*n; k=np.hypot(fx/a,fy/b); w=1/(1+k**2)**1.15; w[0,0]=0; r=np.fft.irfft2(q*w,s=(n,n)); return ((r-r.mean())/r.std()).astype(np.float32)
        _CF=(oct_(3,3),oct_(3,3),oct_(5,16),oct_(16,70),oct_(3.,4.))
    return _CF
CLOUD=[(-12,(.0,.0,.0)),(-8,(.012,.010,.022)),(-4.5,(.30,.115,.125)),(-1,(.75,.30,.20)),(2,(.80,.47,.30)),(5,(.78,.60,.43)),(12,(.92,.90,.86)),(31,(.92,.96,1.0))]
def cirrus(up,bearing,el,az):
    """what the clouds add to the sky behind them"""
    if el<=-11.9: return np.zeros((*np.shape(up),3),np.float32)
    import cv2
    U=np.radians(np.clip(up,1.2,90)); B=np.radians(bearing); d=np.minimum(9/np.tan(U),260.); a=np.radians(248); x=d*np.sin(B); y=d*np.cos(B); p=(x*np.sin(a)+y*np.cos(a)); q=(x*np.cos(a)-y*np.sin(a)); F=_field(); s=lambda f,px,py: cv2.remap(f,(px%1024).astype(np.float32),(py%1024).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    k=6.; w1,w2=s(F[0],p*k*.6,q*k*.6)*34,s(F[1],p*k*.6,q*k*.6)*34; body=s(F[4],p*k*.55+w1*.4+300,q*k*.55+w2*.4+90); comb=s(F[2],p*k+w1,q*k*1.2+w2); fine=s(F[3],p*k*2.2+w1*2,q*k*2.6+w2*2)
    side=np.clip(np.cos(B-np.radians(222))*.95+.42,0,1); c=np.clip(body*.42+comb*.30+fine*.12+.30-1.15*(1-side),0,2.2); c=1-np.exp(-c*c*.80); c=c*np.clip((np.asarray(up)-1.5)/7,0,1)
    col=np.array([np.interp(el,[e for e,_ in CLOUD],[v[i] for _,v in CLOUD]) for i in range(3)],np.float32); near=np.clip(np.cos(B-np.radians(az))*.5+.5,0,1)**3; g=lerp(1.,.55+1.0*near,float(np.interp(el,[-6,8,20],[1,.8,0]))); return (c*g*.80)[...,None].astype(np.float32)*col
def through(dist): return np.exp(-np.asarray(dist)[...,None]*BETA)
# at night the lit haze hides the hills; and how much brighter a camera shows the lamps than the lamps of the model are
NIGHTHAZE=3.5; DAYHAZE=.60
def haze(el): return NIGHTHAZE if el<-12 else DAYHAZE
def lampgain(eye): return 1.35 if eye>30 else 1.      # from a tower one looks at lit walls, from the street into the lamps
def air(off,el): 
    """what the haze itself sends to the eye, per bearing: the sky just above the horizon"""
    up=np.full(np.shape(off),2.2); return sky(up,off,el)*(.80 if el>-3 else .95)
# ---- tone: AgX (Troy Sobotka), the short form by Benjamin Wrensch, with a little more punch. In linear, out ready for the screen (sRGB)
_IN=np.array([[.842479062253094,.0423282422610123,.0423756549057051],[.0784335999999992,.878468636469772,.0784336],[.0792237451477643,.0791661274605434,.879142973793104]],np.float32)
_OUT=np.array([[1.19687900512017,-.0528968517574562,-.0529716355144438],[-.0980208811401368,1.15190312990417,-.0980434501171241],[-.0990297440797205,-.0989611768448433,1.15107367264116]],np.float32)
POWER=1.38; SAT=1.34
def tone(c,power=POWER,sat=SAT):
    c=np.maximum(c,1e-10)@_IN; x=(np.clip(np.log2(np.maximum(c,1e-10)),-12.47393,4.026069)+12.47393)/16.5
    x=np.clip(((((((15.5*x-40.14)*x+31.96)*x-6.868)*x+.4298)*x+.1191)*x-.00232),0,1)
    x=x**power; l=(x@np.array([.2126,.7152,.0722],np.float32))[...,None]; x=l+(x-l)*sat; return np.clip(x@_OUT,0,1)
def bloom(c,k=1.0):
    import cv2
    b=np.clip(c-.8,0,24); h=c.shape[0]/640; return c+k*sum(cv2.GaussianBlur(b,(0,0),s*h)*w for s,w in((1.1,.22),(4,.10),(14,.05),(46,.022)))
