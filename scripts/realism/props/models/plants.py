"""palms, desert plants, hedges and flowers"""
from reg import model
from kit import *
W_=os.environ.get('WORK','/tmp/things')
import json
LEAF=json.load(open(W_+'/lib/leaf.json'))
def card(g,name,w,h,at=(0,0,0),r=(0,0,0),c='#ffffff',nu=2,nv=2,bend=None,base=True,up=.65):
    """a leaf card, rooted at `at`, standing along z and looking to -y; bend(x,z)->y"""
    u0,v0,u1,v1=LEAF[name]; b=bend or (lambda x,z:0)
    # normals of foliage lean up and out so that a crown is lit like a volume, not like paper
    return g.grid(lambda u,v:((u-.5)*w,b((u-.5)*w,v*h),(v if base else v-.5)*h),nu,nv,uv=lambda u,v:(u0+(u1-u0)*u,v0+(v1-v0)*v),m='leaf',c=c,at=at,r=r,a=80,lo=.55)
def trunk(g,h,r0,r1,lean,c,rings=.0,flare=1.5,seg=16,m='bark',kink=.02):
    n=max(8,int(h*2.2)); n=n if g.hi else max(4,n//3); q=[g.rnd(-1,1) for _ in range(4)]
    def P(t): return np.array([lean*t**1.6*h+kink*h*.2*math.sin(t*5+q[0])*t,kink*h*.2*math.sin(t*4+q[1])*t,t*h])
    s=g.seg(seg,.5,6); R=[]
    for i in range(n+1):
        t=i/n; r=r0+(r1-r0)*t**.8; r*=1+(flare-1)*math.exp(-t*h*2.6); p=P(t); w=1+(.03 if g.hi else 0)*g.rnd(-1,1)
        R.append([(p[0]+r*w*math.cos(a),p[1]+r*w*math.sin(a),p[2]-(0.03 if i==0 else 0)) for a in np.arange(s)*tau/s])
    g.loft(R,m=m,c=c,a=80,cap=(False,True)); return P

def fancrown(g,P,h,n,size,skirt=20,green='#cfd6b0'):
    top=P(1); g.leafc=tuple(top-np.array([0,0,.9])); m=n if g.hi else int(n*.62)
    for i in range(m):
        f=(i+.5)/m; az=i*137.5+g.rnd(-14,14); el=82-f**.85*118+g.rnd(-7,7); s=size*(.72+.34*min(1,f*2.2))*g.rnd(.9,1.08); L=size*1.05*(.6+.5*f)
        with g.at(*top,r=(0,0,az)), g.at(0,0,g.rnd(-.12,.10)):
            # the stalk leaves at el and sags, the blade hangs on from its end
            e=math.radians(el); sag=.16+.2*f; pts=[(0,-L*t*math.cos(e),L*t*math.sin(e)-sag*L*t*t) for t in(0,.35,.7,1)]
            g.tube([(x,y,z) for x,y,z in pts],lambda t:.022-.010*t,m='plain',c='#6f7a3c' if g.rnd()>.25 else '#8a7a40',n=5,seg=4,cap=False)
            d=np.array(pts[-1])-np.array(pts[-2]); pitch=math.degrees(math.atan2(d[2],-d[1])); tone=lin(green); q=g.rnd(.55,1.0)*(1-.15*f); c=(tone[0]*q*(1+.12*f),tone[1]*q,tone[2]*q)
            fold=.55+.35*f
            def bend(x,z,s=s,fold=fold): rr=(z/s-.40); xx=x/s; return s*(-.75*fold*abs(xx)**1.25*.5+.62*max(0,rr)**2*(.8+f)+ .03*math.cos(xx*44)*(g.hi))
            with g.at(*pts[-1],r=(pitch-90+180,0,180)): 
                with g.at(0,0,-.40*s): card(g,'fan',s,s,c=c,nu=10,nv=7,bend=lambda x,z:-bend(x,z))
    k=skirt if g.hi else skirt//2
    for i in range(k):
        f=i/k; az=i*137.5; s=size*g.rnd(.75,1.); q=g.rnd(.55,.95)
        with g.at(top[0],top[1],top[2]-.05-f*.55,r=(0,0,az)), g.at(0,-.10,0,r=(180-(26-20*f)+g.rnd(-6,6),0,g.rnd(-20,20))): card(g,'fandead',s*.72,s*1.15,c=(q,q*.92,q*.8),nu=4,nv=4,bend=lambda x,z:-.55*abs(x)**1.2)
    # boots of old leaves under the crown
    if g.hi:
        for i in range(26):
            az=i*137.5; z=-.05-.95*(i/26)
            with g.at(top[0],top[1],top[2]+z,r=(0,0,az)): g.box(.075,.022,.24,(0,-.135+.012*z,.0),r=(-20,0,g.rnd(-8,8)),m='bark',c='#8a6a45',b=.004,seg=1,taper=.5)

def fanpalm(h,n,size,lean,seed):
    def f(g): P=trunk(g,h,.205+.004*h,.135,lean,'#96755a',flare=1.75); fancrown(g,P,h,n,size)
    return f
model('palm_fan_s','stripPalm FAN, fanPalm, palm',out=True,seed=3,note='Washingtonia 6 m')(fanpalm(5.6,34,1.25,.02,3))
model('palm_fan_m','stripPalm FAN, fanPalm',out=True,seed=5,note='Washingtonia 10 m')(fanpalm(9.6,36,1.3,.035,5))
model('palm_fan_l','stripPalm FAN, poolGrove',out=True,seed=8,note='Washingtonia 15 m, leaning')(fanpalm(14.5,38,1.35,.05,8))

def datepalm(h,n,L):
    def f(g):
        P=trunk(g,h,.25,.235,.015,'#8f7a60',flare=1.25,seg=18); top=P(1)
        # old leaf bases in spirals: the diamond pattern
        k=int(h*46) if g.hi else 0
        for i in range(k):
            t=(i+.5)/k*.93; p=P(t); r=.245+.02*math.sin(i)
            with g.at(p[0],p[1],p[2],r=(0,0,i*137.5)): g.box(.13,.07,.10,(0,-r,0),r=(-32,0,0),m='bark',c='#a08a6c' if i%3 else '#86705a',b=.006,seg=1,taper=.45)
        g.lathe([(.23,-.75),(.33,-.35),(.37,0),(.30,.25),(.1,.4),(0,.42)],(top[0],top[1],top[2]),m='bark',c='#8c6c48',seg=20,a=80)
        g.leafc=(top[0],top[1],top[2]-1.2); m=n if g.hi else int(n*.6)
        for i in range(m):
            f=(i+.5)/m; az=i*137.5+g.rnd(-8,8); el=math.radians(84-f**.8*104+g.rnd(-5,5)); l=L*g.rnd(.88,1.05)*(.82+.18*min(1,f*3)); w=l*.27; dr=(.36+.30*f)*l; q=g.rnd(.62,1.); c=(q*.95,q,q*.88)
            u0,v0,u1,v1=LEAF['date']; ce,se=math.cos(el),math.sin(el); tw=g.rnd(-25,25)
            def way(t): return np.array([0,-(l*t*ce+.10*l*t*t*se),l*t*se-dr*t**2.1])
            for sd in(-1,1):
                def fn(u,v,sd=sd):
                    p=way(v); x=sd*u*w*.5; up=.42*abs(x)-.35*abs(x)*u*(1-v*.4); a=math.radians(tw*v); return (x*math.cos(a)-up*math.sin(a),p[1]+up*se*.6,p[2]+up*max(.2,ce)+x*math.sin(a))
                with g.at(top[0],top[1],top[2]+.18,r=(0,0,az)): g.grid(fn,2,9,uv=lambda u,v,sd=sd:((u0+u1)/2+sd*u*(u1-u0)/2,v0+(v1-v0)*v),m='leaf',c=c,a=80,flip=sd>0,lo=.6)
            if g.hi:
                with g.at(top[0],top[1],top[2]+.18,r=(0,0,az)): g.tube([way(t) for t in(0,.12,.3,.5)],lambda t:.026*(1-t*.75),m='plain',c='#8e8a52',n=6,seg=5,cap=False)
        if g.hi:
            for i in range(5):  # stalks of dates
                with g.at(top[0],top[1],top[2]+.05,r=(0,0,72*i+20)): g.tube([(0,-.2,0),(0,-.55,.2),(0,-.85,-.1),(0,-.9,-.45)],.012,m='plain',c='#c98a35',n=8,seg=5); [g.ball(.022,(g.rnd(-.1,.1),-.9+g.rnd(-.09,.09),-.35-g.rnd(0,.35)),6,1.4,m='gloss',c='#8a4a1c') for _ in range(14)]
    return f
model('palm_date_s','stripPalm, palm',out=True,seed=4,note='date palm, trunk 3 m')(datepalm(3.0,44,3.1))
model('palm_date_m','stripPalm',out=True,seed=6,note='date palm, trunk 6.5 m')(datepalm(6.5,52,3.6))

def potpalm(g,n,L,base,name='kentia',z0=0,wd=.40,cc=1.):
    g.leafc=(0,0,z0-.1); m=n if g.hi else int(n*.65)
    for i in range(m):
        f=(i+.5)/m; az=i*137.5+g.rnd(-12,12); el=math.radians(88-f*30+g.rnd(-5,5)); l=L*g.rnd(.8,1.08); w=l*wd; q=g.rnd(.6,1.)*cc; st=l*(.42+.25*(1-f)); dr=l*(.34+.46*f); u0,v0,u1,v1=LEAF[name]; ce,se=math.cos(el),math.sin(el); T=st+l
        def way(t): s=t*T; return np.array([0,-(base*f+s*ce*(1+.35*t)),z0+s*se-dr*t**2.4])
        a0=st/T
        with g.at(r=(0,0,az)):
            g.tube([way(t) for t in(0,.15,a0,a0+.12)],lambda t:.011*(1-.5*t),m='plain',c='#6d8a45',n=8,seg=5,cap=False)
            for sd in(-1,1):
                def fn(u,v,sd=sd): p=way(a0+(1-a0)*v); x=sd*u*w*.5; up=.30*abs(x)-.9*x*x/w; return (x,p[1]+up*se*.7,p[2]+up*max(.3,ce))
                g.grid(fn,3,7,uv=lambda u,v,sd=sd:((u0+u1)/2+sd*u*(u1-u0)/2,v0+(v1-v0)*v),m='leaf',c=(q*.92,q,q*.85),a=80,flip=sd>0,lo=.6)
def pot(g,kind='urn',r=.3,h=.5,c='#2b2622',m='gloss'):
    if kind=='box':
        g.box(2*r,2*r,h,(0,0,0),m=m,c=c,b=.012,base=True); 
        for s in(0,90,180,270):
            with g.at(r=(0,0,s)): g.box(2*r-.09,.012,h-.12,(0,-r-.001,h/2),m=m,c=c,b=.005)
        g.box(2*r-.05,2*r-.05,.01,(0,0,h-.03),m='gravel',c='#3a2c22',b=0); g.box(2*r+.02,2*r+.02,.03,(0,0,h-.012),m='metal',c='#b98a4a',b=.006); g.box(2*r-.05,2*r-.05,.02,(0,0,h-.004),m='gravel',c='#3a2c22',b=0)
    else:
        prof={'urn':[(0,0),(.62*r,0),(.66*r,.02*h),(.8*r,.3*h),(.98*r,.75*h),(1.02*r,.9*h),(1.1*r,.93*h),(1.1*r,h),(.98*r,h),(.94*r,.9*h),(0,.9*h)],'bowl':[(0,0),(.5*r,0),(.55*r,.03*h),(.9*r,.45*h),(1.*r,.85*h),(1.04*r,h),(.96*r,h),(.92*r,.88*h),(0,.88*h)]}[kind]
        g.lathe(prof[:-1],m=m,c=c,seg=36,a=30); g.lathe([(prof[-2][0],prof[-1][1]),(0,prof[-1][1])],m='gravel',c='#3a2c22',seg=24)
@model('potted_palm','planter palm, arrivalPalm',seed=2,note='kentia palm in a dark lacquered pot, 2.4 m')
def pp(g): pot(g,'box',.26,.52,'#57524c','concrete'); 
@model('potted_palm_l','arrivalPalm',seed=7,note='kentia, 3.3 m')
def pp2(g): pot(g,'urn',.36,.6,'#2a2420'); potpalm(g,15,1.75,.09,z0=.52)
def _pp(g): pot(g,'box',.26,.52,'#5d574f','concrete'); potpalm(g,14,1.3,.07,z0=.5)
model('potted_palm','planter palm, arrivalPalm',seed=2,note='kentia palm in a square pot, 2.3 m')(_pp)
@model('potted_lily','planter fern',seed=9,note='broad-leaved plant in a bowl, 1.1 m')
def pl(g):
    pot(g,'bowl',.30,.36,'#e6e2da','porcelain'); n=26 if g.hi else 14
    for i in range(n):
        f=i/n; az=i*137.5; el=80-52*f+g.rnd(-6,6); l=g.rnd(.42,.6); q=g.rnd(.7,1.)
        with g.at(0,0,.30,r=(0,0,az)), g.at(0,-.03-.07*f,0,r=(90-el,0,0)): g.tube([(0,0,0),(0,0,.22)],.005,m='plain',c='#5d8242',n=2,seg=5,cap=False); card(g,'lily',l*.34,l,(0,0,.2),c=(q,q,q),nu=2,nv=5,bend=lambda x,z:-(z*z*.9)+.5*abs(x))
@model('potted_monstera','planter',seed=11,note='monstera in a terracotta pot, 1.4 m')
def pm(g):
    pot(g,'urn',.27,.42,'#b3694a','terracotta'); n=20 if g.hi else 12
    for i in range(n):
        f=i/n; az=i*137.5; el=82-45*f; L=.35+.4*g.rnd()*(1-f*.4); l=g.rnd(.34,.5); q=g.rnd(.65,1.)
        with g.at(0,0,.36,r=(0,0,az)), g.at(r=(90-el,0,0)):
            g.tube([(0,0,0),(0,.02,L*.5),(0,-.02,L)],.007,m='plain',c='#5d8242',n=5,seg=5,cap=False)
            with g.at(0,-.02,L,r=(50,0,0)): card(g,'monstera',l*.86,l*1.1,c=(q,q,q),nu=4,nv=5,bend=lambda x,z:-(z*z*.6)+.45*abs(x))

# --- desert
def flesh(a,b,tip,h,edge=.0): 
    A,B,T=map(np.array,(lin(a)[:3],lin(b)[:3],lin(tip)[:3])); return lambda x,y,z:tuple((A*(1-min(1,z/h))+B*min(1,z/h)) if z<h*.95 else T)
@model('agave','stripBed desert',out=True,seed=2,note='century plant, 1.3 m across')
def agave(g):
    n=34 if g.hi else 18
    for i in range(n):
        f=i/n; az=i*137.5; el=88-f**.9*74+g.rnd(-4,4); L=.66*(.62+.5*min(1,f*2))*g.rnd(.92,1.06); w=.085*(.7+.4*f)
        def sec(t): k=(.62+1.5*t*(1-t)*1.35)*(1-t**5) if t<1 else .0; return w*k
        def fn(u,v): x=(u*2-1); ww=sec(v)+.0015; th=.022*(1-v)+.004; return (x*ww,-(abs(x)**1.6*ww*.42)*1.+(th if False else 0),v*L)
        c0=lin('#6d8a78');c1=lin('#93ab97');tp=lin('#4a2a1c');yl=lin('#c9b777')
        def col(x,y,z): t=z/L; e=min(1,abs(x)/(sec(min(t,.999))+.0015)); b=tuple(p*(1-t)+q*t for p,q in zip(c0[:3],c1[:3])); q=.62+.38*min(1,t*3); return tp if t>.965 else tuple(q*(b_*(1-.75*(e>.93))+y_*.75*(e>.93)) for b_,y_ in zip(b,yl[:3]))
        with g.at(0,0,.02,r=(0,0,az)), g.at(0,-.03-.03*f,0,r=(90-el,0,g.rnd(-6,6))), g.warp(lambda p:np.stack([p[:,0],p[:,1]+.30*p[:,2]**2*(1 if f>.3 else .2),p[:,2]],-1)):
            g.grid(lambda u,v:fn(u,v),6,8,m='skin',c=col,a=80,lo=.6); g.grid(lambda u,v:(fn(u,v)[0],fn(u,v)[1]*.2-.016*(1-v)*(1-(2*u-1)**2)-.002,v*L),6,8,m='skin',c=col,a=80,flip=True,lo=.6)
def ribbed(g,fn_r,h,ribs,depth,c0,c1,nv,spine=.05,sp='#ffffff',round_=1,every=1,at=(0,0,0)):
    nu=ribs*4 if g.hi else ribs*2; A,B=np.array(lin(c0)[:3]),np.array(lin(c1)[:3]); nv=nv if g.hi else max(4,nv//2)
    def P(u,v): a=u*tau; r=fn_r(v); k=1-depth*(.5-.5*math.cos(a*ribs))**.8; return (r*k*math.cos(a),r*k*math.sin(a),v*h)
    def col(x,y,z): a=math.atan2(y,x)+0; k=(.5+.5*math.cos(a*ribs)); return tuple((A*(1-k)+B*k)*(.75+.25*min(1,z/h*3)))
    with g.at(*at):
        g.grid(P,nu,nv,wu=True,m='skin',c=col,a=80,lo=1.)
        m=int(nv*1.6)//every
        for i in range(ribs):
            for j_ in range(m):
                if not g.hi and (i+j_)%2: continue
                v=(j_+.5+.5*(i%2))/m
                if v>.985: continue
                x,y,z=P(i/ribs,v); s=spine*(1 if g.hi else 1.5)*g.rnd(.85,1.15); d=(fn_r(min(1,v+.02))-fn_r(max(0,v-.02)))/(.04*h+1e-6); 
                card(g,'spines',s*2,s*2,(x*1.02,y*1.02,z+.004),(math.degrees(math.atan(-d))*-1+0,g.rnd(0,360),i/ribs*360+90),c=sp,nu=1,nv=1,base=False,bend=lambda q,w,s=s:.12*s)
@model('cactus_barrel','stripBed desert',out=True,seed=3,note='golden barrel cactus, 0.5 m, with a small one')
def barrel(g):
    for (x,y,R_,h) in ((0,0,.24,.42),(.33,-.16,.13,.21),(.22,.24,.10,.15)): ribbed(g,lambda v,R_=R_:R_*max(.02,(1-(2*v-1)**2*(.92 if v<.5 else 1))**.5)*(1 if v>.12 else .8+v*1.6),h,22 if R_>.2 else 15,.16,'#2c4626','#5d7638',12 if R_>.2 else 8,.034 if R_>.2 else .024,'#fff0c0',at=(x,y,-.01))
@model('cactus_saguaro','stripBed desert',out=True,seed=5,note='saguaro, 3.4 m, two arms')
def saguaro(g):
    C0,C1='#2f3f2a','#63744c'; A,B=np.array(lin(C0)[:3]),np.array(lin(C1)[:3]); cork=np.array(lin('#6e5d47')[:3])
    R_=lambda r,h:lambda v:r*(.80+.20*math.sin(v*2.6)+.012*math.sin(v*31))*min(1,max(.02,(1-v)*h/r*1.4)**.5)
    ribbed(g,R_(.18,3.4),3.4,18,.24,C0,C1,34,.034,'#cfc3a4',every=1)
    for az,z,L,r in((15,1.32,1.32,.112),(195,1.78,.86,.100),(108,1.55,.62,.092)):
        with g.at(0,0,z,r=(0,0,az)):
            path=spline([(.10,0,.02),(.26,0,-.015),(.38,0,.05),(.43,0,.20),(.445,0,.42),(.45,0,L)],26); n=13; q=52 if g.hi else 26; RR=[]; N=len(path); own=[]
            T=np.gradient(path,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); k=np.linspace(0,1,N)
            for i,p in enumerate(path):
                t=k[i]; rr=r*min(1,max(.03,(1-t)*L/r*1.1)**.5)*(.66+.34*min(1,t*4)); s=np.array([0,1,0]); u=np.cross(s,T[i]); u/=np.linalg.norm(u)
                RR.append([p+rr*(1-.24*(.5-.5*math.cos(a*n))**.8)*(u*math.cos(a)+s*math.sin(a)) for a in np.arange(q)*tau/q]); own.append((p,u,s,rr))
            def col(x,y,z):
                w=np.array((x,y,z)); i=int(np.argmin([np.sum((o[0]-w)**2) for o in own])); p,u,s,rr=own[i]; d=min(1,np.linalg.norm(w-p)/(rr+1e-6)); e=min(1,max(0,(d-.76)/.24)); return tuple((A*(1-e)+B*e)*(1 if k[i]>.12 else .86))
            g.loft(RR,m='skin',c=col,a=80)
            for i in range(2,N-1,1 if g.hi else 3):
                p,u,s,rr=own[i]
                for j in range(0,n,1 if g.hi else 2):
                    a=(j+.0)*tau/n; e=u*math.cos(a)+s*math.sin(a); f=np.cross(T[i],e); c0=p+e*rr*1.01; h=.030*(1 if g.hi else 1.5)
                    u0,v0,u1,v1=LEAF['spines']; g.grid(lambda x,y,c0=c0,f=f,t=T[i],e=e,h=h:tuple(c0+f*h*(2*x-1)+t*h*(2*y-1)+e*.010*(1-abs(2*y-1))),1,1,uv=lambda x,y:(u0+(u1-u0)*x,v0+(v1-v0)*y),m='leaf',c='#cfc3a4',a=80)
@model('yucca','stripBed desert, lotusReeds',out=True,seed=6,note='tuft of narrow blades, 1.1 m')
def yucca(g):
    for i in range(9 if g.hi else 5): 
        with g.at(r=(0,0,i*40+g.rnd(-9,9))): card(g,'flax',.75,1.15*g.rnd(.8,1.05),(0,-.02,0),(g.rnd(4,34),0,0),c=(.95,1,.9),nu=3,nv=4,bend=lambda x,z:-.12*z*z)
@model('grass_tuft','edges of beds',out=True,seed=6,note='ornamental grass 0.5 m')
def tuft(g):
    for i in range(7 if g.hi else 4):
        with g.at(r=(0,0,i*51)): card(g,'grass',.5,.55*g.rnd(.8,1.05),(0,g.rnd(-.05,.05),0),(g.rnd(2,26),0,0),c=(.95,.95,.85),nu=2,nv=3,bend=lambda x,z:-.3*z*z)
# --- hedges, beds
def shell(g,w,d,h,card_,size,dens,tone=(.6,1.),inset=.035,core='#22331a'):
    """a clipped block of leaves: cards lie almost flat on the sides, a dark body behind them"""
    g.leafc=(0,0,h*.15); g.box(w-inset,d-2*inset,h-inset,(0,0,(h-inset)/2),m='plain',c=core,b=.04,seg=1); A=[(w*h,0),(w*h,1),(d*h,2),(d*h,3),(w*d*1.15,4)]; s=size*(1 if g.hi else 1.7); e=s*.30
    for a,k in A:
        W,Hh=(w,h) if k<2 else (d,h) if k<4 else (w,d); step=(1/(dens*(1 if g.hi else .36)))**.5; nx,ny=max(1,round(W/step)),max(1,round(Hh/step))
        for i in range(nx):
            for j_ in range(ny):
                u=-W/2+e*.6+(W-1.2*e)*(i+g.rnd(.1,.9))/nx; v=e*.6+(Hh-1.2*e)*(j_+g.rnd(.1,.9))/ny; q=g.rnd(*tone); o=g.rnd(-.028,.006); t1,t2=g.rnd(-16,16),g.rnd(-16,16); l=s*g.rnd(.85,1.12)
                if k<4: q*=.55+.45*(v/h); at,z={0:((u,-(d/2+o),v),0),1:((u,d/2+o,v),180),2:((-(w/2+o),u,v),-90),3:((w/2+o,u,v),90)}[k]
                else: at,z=(u,v-d/2,h+o-.012),0
                with g.at(*at,r=(0,0,z)), g.at(r=(t1-(90 if k==4 else 0),0,t2)): card(g,card_,l,l,r=(0,g.rnd(0,360),0),c=(q,q,q*.9),nu=1,nv=1,base=False)
model('hedge','stripHedge, shrubRow, castleGarden',out=True,seed=4,note='clipped box hedge, a piece 2 m long, 0.55 deep, 0.75 high; set end to end')(lambda g:shell(g,2.0,.55,.75,'box',.21,105))
model('hedge_low','edge of beds',out=True,seed=5,note='box edging 1 m x 0.28 x 0.3')(lambda g:shell(g,1.0,.28,.30,'box',.14,260))
@model('shrub_round','stripBed, planter',out=True,seed=8,note='rounded shrub, 0.9 m')
def shrub(g):
    g.leafc=(0,0,.3)
    g.ball(.36,(0,0,.34),14,.95,m='plain',c='#1c2a14'); n=230 if g.hi else 70
    for i in range(n):
        z=1-1.75*(i+.5)/n; a=i*2.39996; rr=math.sqrt(max(0,1-(z if z>0 else z*.72)**2)); s=.23*g.rnd(.8,1.2)*(1 if g.hi else 1.4); q=g.rnd(.6,1.)*(.62+.38*(z+.75)/1.75)
        with g.at(.42*rr*math.cos(a),.42*rr*math.sin(a),.34+.40*z,r=(0,0,math.degrees(a)+90)), g.at(r=(-math.degrees(math.asin(z))+g.rnd(-28,28),0,g.rnd(-25,25))): card(g,'shrub',s,s,r=(0,g.rnd(0,360),0),c=(q,q,q*.9),nu=2,nv=2,base=False,bend=lambda x,z,s=s:(x*x+z*z)/s*.7)
def flowers(g,w,d,n,cols,kind,h=.26,size=.15):
    g.leafc=(0,0,-.6)
    for i in range(int(n*(1 if g.hi else .5))):
        x,y=g.rnd(-.5,.5)*w,g.rnd(-.5,.5)*d; z=h*g.rnd(.75,1.1); s=size*g.rnd(.8,1.2)*(1 if g.hi else 1.35); c=np.array(lin(cols[int(g.rnd(0,len(cols)))])[:3])*g.rnd(.8,1.05)
        with g.at(x,y,z,r=(0,0,g.rnd(0,360))), g.at(r=(-90+g.rnd(10,46),0,0)): card(g,kind,s,s,r=(0,g.rnd(0,360),0),c=tuple(np.minimum(c,1)),nu=2,nv=2,base=False,bend=lambda x,z,s=s:(x*x+z*z)/s*.9)
    for i in range(int(n*1.1*(1 if g.hi else .5))):
        x,y=g.rnd(-.5,.5)*w,g.rnd(-.5,.5)*d; q=g.rnd(.5,.95); s=size*1.35
        with g.at(x,y,h*g.rnd(.25,.9),r=(0,0,g.rnd(0,360))), g.at(r=(-90+g.rnd(20,75),0,0)): card(g,'shrub',s,s,r=(0,g.rnd(0,360),0),c=(q,q,q*.85),nu=2,nv=2,base=False,bend=lambda x,z,s=s:(x*x+z*z)/s*.7)
def bed(kind,cols): return lambda g:flowers(g,1.0,.8,120,cols,kind)
model('flowerbed_petunia','stripBed flowers, planter flowers, tropicBed',out=True,seed=3,note='bedding plants, a mat 1 x 0.8 m; set side by side in a bed')(bed('petunia',['#c2185b','#8e1a6a','#f3eef0','#d9447f']))
model('flowerbed_marigold','stripBed flowers',out=True,seed=4,note='yellow and orange, 1 x 0.8 m')(bed('marigold',['#f09a18','#f6c02a','#dd6a12']))
model('flowerbed_red','stripBed flowers',out=True,seed=5,note='red and white, 1 x 0.8 m')(bed('petunia',['#b3141c','#c92a22','#f2ece6']))
@model('bougainvillea','stripBed, gardenWall, blooms',out=True,seed=6,note='bush in flower, 1.5 m')
def boug(g):
    g.leafc=(0,0,.5); n=520 if g.hi else 150; M=np.array(lin('#b81a6c')[:3]); lob=lambda a,z:1+.16*math.sin(2*a+1.2)+.11*math.sin(3*a+4*z)+.09*math.sin(5*a-3*z)
    def leafy(p,az,tilt,fl,s,q): 
        with g.at(*p,r=(0,0,az)), g.at(r=(tilt+g.rnd(-34,34),0,g.rnd(-30,30))): card(g,'bougain' if fl else 'shrub',s,s,r=(0,g.rnd(0,360),0),c=tuple(M*q+np.array([.10,.02,.06])*max(0,q-.85)) if fl else (q*.8,q*.8,q*.7),nu=2,nv=2,base=False,bend=lambda x,z,s=s:(x*x+z*z)/s*.45)
    for i in range(n):
        z=1-1.62*(i+.5)/n; a=i*2.39996; rr=math.sqrt(max(0,1-(z if z>0 else .8*z)**2)); fl=g.rnd()<.52+.25*z+.22*math.sin(3*a+5*z); rr*=lob(a,z)*(g.rnd(.98,1.13) if fl else g.rnd(.72,1.0)); s=(.125 if fl else .23)*(1 if g.hi else 1.75)*g.rnd(.75,1.25)
        leafy((.70*rr*math.cos(a),.62*rr*math.sin(a),.62+.62*z*(1+.12*math.sin(2*a))),math.degrees(a)+90,-math.degrees(math.asin(z)),fl,s,g.rnd(.55,1.05))
    for i in range(12 if g.hi else 6):   # long shoots that arch out of the bush
        a=i*2.1+g.rnd(-.3,.3); L=g.rnd(.72,.95); P=spline([(.2*math.cos(a),.2*math.sin(a),.8),(.55*L*math.cos(a),.5*L*math.sin(a),1.14*g.rnd(.92,1.06)),(.95*L*math.cos(a),.86*L*math.sin(a),1.0*g.rnd(.8,1.08)),(1.12*L*math.cos(a),1.0*L*math.sin(a),.66)],12)
        g.tube(P,lambda t:.008*(1-.6*t),m='bark',c='#6b5a40',seg=5)
        for j,p in enumerate(P[3:]): leafy(tuple(p),g.rnd(0,360),g.rnd(-60,20),j%3!=0,(.125 if j%3 else .19)*g.rnd(.8,1.2)*(1 if g.hi else 1.5),g.rnd(.7,1.05))
    for i in range(5): g.tube([(g.rnd(-.03,.03),g.rnd(-.03,.03),0),(g.rnd(-.15,.15),g.rnd(-.15,.15),.4),(g.rnd(-.4,.4),g.rnd(-.4,.4),1.)],lambda t:.022*(1-.6*t),m='bark',c='#7a6048',n=6,seg=6)
    g.ball(.42,(0,0,.58),10,1.05,m='plain',c='#141f0e')
@model('planter_trough','planterTrough, stripBed',out=True,seed=7,note='pale stone trough 2 x 0.6 x 0.5 with petunias')
def trough(g):
    st='#d8cbb4'
    for y in(-.27,.27): g.box(2.0,.06,.46,(0,y,.23),m='concrete',c=st,b=.012)
    for x in(-.97,.97): g.box(.06,.6,.46,(x,0,.23),m='concrete',c=st,b=.012)
    for y in(-.28,.28): g.box(2.08,.10,.05,(0,y,.475),m='concrete',c=st,b=.014)
    for x in(-.99,.99): g.box(.10,.64,.05,(x,0,.475),m='concrete',c=st,b=.014)
    g.box(2.04,.62,.05,(0,0,.025),m='concrete',c=st,b=.012); g.box(1.9,.5,.02,(0,0,.42),m='gravel',c='#4a372a',b=0)
    with g.at(0,0,.40): flowers(g,1.85,.48,150,['#c2185b','#f3eef0','#8e1a6a'],'petunia',.24,.15)
@model('cypress','cypress',out=True,seed=8,note='Italian cypress, 5 m')
def cyp(g):
    g.leafc=(0,0,1.6)
    H_=5.; R_=lambda t:.46*min(1,(t*7)**.6)*(1-t**2.2)**.75; g.loft([[(max(.01,R_(t)-.09)*math.cos(a),max(.01,R_(t)-.09)*math.sin(a),t*H_) for a in np.arange(10)*tau/10] for t in np.linspace(.03,.97,12)],m='plain',c='#18240f'); g.cyl(.07,.25,m='bark',c='#6b533c',base=True)
    n=560 if g.hi else 170
    for i in range(n):
        t=((i+.5)/n)**.9*.98+.01; a=i*2.39996; r=R_(t)*g.rnd(.92,1.06); s=.30*g.rnd(.8,1.2)*(1 if g.hi else 1.6); q=g.rnd(.42,.85)
        with g.at(r*math.cos(a),r*math.sin(a),t*H_,r=(0,0,math.degrees(a)+90)), g.at(r=(g.rnd(-24,6),0,g.rnd(-30,30))): card(g,'box',s*.62,s*1.35,r=(0,g.rnd(-24,24),0),c=(q*.8,q*.92,q*.8),nu=1,nv=2,base=False,bend=lambda x,z:x*x*1.4)
# ------------------------------------------------------------------ flowers for the house, used by lobby.py and room.py
def _centre(g,x,y,z): g.leafc=tuple(g.M[-1]@Vector((x,y,z)))
def potpalm_crown(g,z0,n,L): potpalm(g,n,L,.05,z0=z0); _centre(g,0,0,z0+.1)
def bloom(g,p,d,s,c,kind='rose',cup=.9):
    """one flower at p that looks along d: two crossed cups of petals"""
    d=Vector(d).normalized(); e=d.to_track_quat('Z','Y').to_euler(); 
    with g.at(*p,r=tuple(math.degrees(a) for a in e)):
        for k in range(2 if g.hi else 1):
            q=s*(1-.36*k)
            with g.at(0,0,.012*k+.004,r=(-90,0,0)): card(g,kind,q,q,r=(0,g.rnd(0,360),0),c=c,nu=2,nv=2,base=False,bend=lambda x,z,q=q,k=k:-(x*x+z*z)/q*cup*(1+k*.6))
def orchids(g,n,z0):
    """phalaenopsis: arching stems with a row of blossoms, broad leaves below"""
    _centre(g,0,0,z0)
    for i in range(n+2):
        a=i*137.5; l=g.rnd(.20,.28)
        with g.at(0,0,z0-.01,r=(0,0,a)):
            P=lambda u,v:((u-.5)*.075*math.sin(pi*min(1,.12+v*.9))**.6,-l*v*.95,.02+.13*math.sin(v*2.2)-.05*v+.030*abs(2*u-1)); g.grid(P,4,8,m='skin',c=lambda x,y,z:tuple(np.array(lin('#3c5a2c')[:3])*(.7+.5*min(1,abs(y)/l))),a=80,back=-.002)
    for i in range(n):
        a=i*360/n+g.rnd(-20,20); H_=g.rnd(.50,.64)
        with g.at(.03*math.cos(i),.03*math.sin(i),z0-.02,r=(0,0,a)):
            Q=spline([(0,0,0),(0,-.02,H_*.55),(0,-.10,H_*.92),(0,-.22,H_*.98),(0,-.32,H_*.84)],25); g.tube(Q,[.0042,.003,.0018],'plain','#4d6a34',n=22,seg=5)
            for k in range(8 if g.hi else 6):
                p=Q[12+int(k*12/8)]; s=.088*(1-.045*k)*g.rnd(.92,1.05); sd=(-1)**k; b=g.rnd(.92,1.); bloom(g,p+[sd*.020,-.004,-.012],(sd*.45,-1,.12),s,(b,b*.985,b*.98),'orchid',.35)
def bouquet(g,z0,W,H_):
    """a tall arrangement: branches, broad leaves, roses, orchids"""
    _centre(g,0,0,z0-.05); n=1. if g.hi else .5
    for i in range(int(34*n)):
        a=i*137.5+g.rnd(-9,9); f=(i+.5)/34/n; el=math.radians(80-62*f+g.rnd(-6,6)); l=H_*(.95-.35*f)*g.rnd(.8,1.05); ce,se=math.cos(el),math.sin(el); q=g.rnd(.55,.95)
        with g.at(0,0,z0-.04,r=(0,0,a)):
            P=[(0,0,0),(0,-l*ce*.45,l*se*.55),(0,-l*ce,l*se-.12*ce*l)]; g.tube(P,.003,'plain','#4d5c30',n=6,seg=4,cap=False)
            for k in range(4): t=.45+.17*k; p=spline(P,11)[min(10,int(t*10))]; card(g,'shrub' if i%3 else 'ivy',.24,.24,p,(g.rnd(-60,20),g.rnd(0,360),g.rnd(-40,40)),c=(q,q,q*.86),nu=2,nv=2,base=False,bend=lambda x,z:(x*x+z*z)*2.5)
    for i in range(int(46*n)):
        z=1-1.15*(i+.5)/46/n; rr=math.sqrt(max(0,1-z*z)); a=i*2.39996; d=np.array([rr*math.cos(a),rr*math.sin(a),z+.1]); p=(d[0]*W*.52,d[1]*W*.52,z0+.02+H_*.52*max(z+.12,-.05)); c=[(.93,.90,.86),(.95,.80,.74),(.72,.20,.24),(.93,.90,.86),(.86,.50,.46)][i%5]; bloom(g,p,d,g.rnd(.105,.14),c,'rose',.7)
    for i in range(int(9*n)):
        a=i*40+g.rnd(-8,8); 
        with g.at(0,0,z0,r=(0,0,a)):
            Q=spline([(0,0,0),(0,-.10,H_*.6),(0,-.26,H_*.88),(0,-.42,H_*.80)],20); g.tube(Q,.0028,'plain','#4d6a34',n=14,seg=4)
            for k in range(6): p=Q[9+int(k*10/6)]; bloom(g,p+[(-1)**k*.018,0,-.008],((-1)**k*.5,-1,.2),.078,(.96,.95,.95),'orchid',.35)
def garland(g,path,r,dens=1.):
    """leaves and roses round a path"""
    P=spline(np.array(path),121); L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum(); n=int(L*95*dens*(1 if g.hi else .42)); g.leafc=None
    for i in range(n):
        t=(i+.5)/n; k=min(119,int(t*120)); p=P[k]; T=P[k+1]-P[k]; T/=np.linalg.norm(T); u=np.cross(T,(0,1,0)); v=np.cross(T,u); a=i*2.39996; d=u*math.cos(a)+v*math.sin(a); th=r*(.62+.38*math.sin(t*37)**2); o=p+d*th*g.rnd(.35,.75); q=g.rnd(.55,.95); s=.21*(1 if g.hi else 1.45)
        e=Vector(d+T*g.rnd(-.6,.6)).to_track_quat('Z','Y').to_euler()
        with g.at(*o,r=tuple(math.degrees(x) for x in e)): 
            with g.at(r=(-90+g.rnd(-25,25),0,0)): card(g,'shrub' if i%3 else 'ivy',s,s,r=(0,g.rnd(0,360),0),c=(q,q,q*.86),nu=2,nv=2,base=False,bend=lambda x,z:(x*x+z*z)*2.2)
        if i%3==0: c=[(.95,.92,.88),(.95,.82,.77),(.88,.55,.52),(.95,.92,.88)][(i//3)%4]; bloom(g,p+d*th*g.rnd(.82,1.0),d+T*g.rnd(-.3,.3),g.rnd(.10,.145),c,'rose',.7)
