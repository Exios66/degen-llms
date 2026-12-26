"""Egypt on the Strip: the sphinx, kings, guards and beasts, carved by melting simple bodies together (kit.sculpt)."""
from reg import model
from kit import *
SAND='#d6bd92'; DARK='#17181a'; GILT='#b98a35'
def body(g,m='rock',a=80):
    """E: an egg at p with half axes r, turned; T: a limb through points; both are parts for sculpt"""
    K=dict(m=m,a=a)
    def E(p,r,rt=(0,0,0),seg=22): return g.lathe([(math.sin(t),-math.cos(t)) for t in np.linspace(0,pi,13)],p,r=rt,k=r,seg=seg,**K)
    def T(P,r,n=14,seg=14): return g.tube(P,r,**K,n=n,seg=seg)
    return E,T
@contextlib.contextmanager
def carving(g,voxel,smooth,tris,m='rock',c=SAND,**k):
    """what is made inside melts into one skin; always from the fine parts, also for the low level"""
    n0=len(g.parts); lo=g.lo; hi=g.hi; g.lo=False; g.hi=True; yield; g.lo=lo; g.hi=hi; g.sculpt(g.parts[n0:],voxel,smooth,tris,m=m,c=c,**k)
def super_(w,d,n,e=2.4,yc=0,z=0,k=1.):
    t=np.arange(n)*tau/n; return [(w*k*np.sign(math.cos(a))*abs(math.cos(a))**(2/e),yc+d*k*np.sign(math.sin(a))*abs(math.sin(a))**(2/e),z) for a in t]
def face(g,E,T,at,k,young=True):
    """a calm Egyptian face to -Y; at: the middle of the chin; k: from chin to brow band"""
    x0,y0,z0=at; e=lambda p,r,rt=(0,0,0):E((x0+p[0]*k,y0+p[1]*k,z0+p[2]*k),(r[0]*k,r[1]*k,r[2]*k),rt); t=lambda P,r,n=14,seg=12:T([(x0+p[0]*k,y0+p[1]*k,z0+p[2]*k) for p in P],[q*k for q in r],n,seg)
    e((0,.30,.62),(.42,.42,.55)); e((0,.14,.32),(.335,.33,.30)); e((0,-.125,.085),(.135,.10,.085)); e((0,-.01,.16),(.24,.17,.13)); e((0,.0,.86),(.33,.17,.18))
    for s in(-1,1):
        e((s*.195,-.055,.44),(.150,.120,.125)); e((s*.21,-.0,.29),(.13,.13,.19))
        t([(s*.045,-.170,.745),(s*.13,-.200,.795),(s*.23,-.165,.800),(s*.335,-.045,.755)],[.026,.030,.028,.016])
        e((s*.165,-.100,.655),(.082,.050,.036)); t([(s*.075,-.140,.640),(s*.12,-.168,.688),(s*.19,-.160,.692),(s*.265,-.090,.655),(s*.36,-.010,.652)],[.010,.015,.016,.014,.009]); t([(s*.08,-.140,.635),(s*.15,-.150,.612),(s*.22,-.125,.622),(s*.265,-.090,.648)],[.009,.012,.012,.009])
        e((s*.058,-.225,.470),(.040,.050,.034)); e((s*.415,.10,.60),(.030,.085,.135),(0,0,s*-14)); e((s*.425,.07,.49),(.026,.05,.05)); e((s*.120,-.160,.306),(.030,.032,.020))
    t([(0,-.165,.80),(0,-.215,.66),(0,-.280,.53),(0,-.290,.490)],[.042,.040,.055,.050]); e((0,-.205,.60),(.055,.05,.12))
    t([(-.125,-.165,.318),(-.05,-.212,.338),(0,-.212,.328),(.05,-.212,.338),(.125,-.165,.318)],[.014,.030,.027,.030,.014],20); t([(-.105,-.165,.300),(-.045,-.205,.278),(.045,-.205,.278),(.105,-.165,.300)],[.012,.030,.030,.012],20); e((0,-.10,.30),(.17,.10,.10))
def nemes(g,at,k,m='rock',c=SAND,c2=None,cobra=True,beard=True,lap=1.0,lay=(.10,.02,-.06)):
    """the king's striped cloth round a face of size k, with lappets on the breast, cobra and beard"""
    x0,y0,z0=at; N=56 if g.hi else 28; n=64 if g.hi else 22; Z=np.linspace(-.12,1.42,n+1); R=[]; C=[]
    W=lambda z:np.interp(z,[-.12,.05,.35,.62,.95,1.12,1.26,1.36,1.42],[.66,.74,.70,.60,.50,.47,.36,.20,.02]); D=lambda z:np.interp(z,[-.12,.35,.95,1.12,1.26,1.36,1.42],[.30,.30,.44,.44,.36,.21,.02]); Y=lambda z:np.interp(z,[-.12,.35,.62,.95,1.42],[.44,.42,.42,.30,.32])
    st=lambda z:(z*13)%1<.5
    for z in Z: q=1-(.0 if st(z) or z>1.36 else .022); R.append([(x0+x*k,y0+y*k,z0+zz*k) for x,y,zz in super_(W(z),D(z),N,2.5,Y(z),z,q)])
    f=(lambda x,y,z:c if st((z-z0)/k) else c2) if c2 else c; g.loft(R,m=m,c=hard(f) if c2 else c,a=32)
    g.loft([[(x0+x*k,y0+y*k,z0+z*k) for x,y,_ in super_(.505,.465,N,2.4,.30)] for z in (.905,.915,.985,.995)],m=m,c=c if not c2 else GILT,a=30,cap=(False,False))
    for s in(-1,1):      # lappets lie on the breast, banded across
        q=30 if g.hi else 10; P=[]
        for i in range(q+1): t=i/q; w=.150-.03*t; u=.0 if int(t*18)%2 else .012; yy=np.interp(t,[0,.25,1],lay); zz=.20-1.15*lap*t; x=s*(.46-.06*t); P.append([(x0+(x+a*(w-u))*k,y0+(yy+b*(.055-u*.6))*k,z0+zz*k) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))])
        g.loft(P[::-1],m=m,c=hard(lambda x,y,z:c if int((.20-(z-z0)/k)/(1.15*lap)*18)%2 else c2) if c2 else c,a=30)
    if beard: g.loft([[(x0+x*k,y0+(-.09-.05*t+y)*k,z0+(.03-.62*t)*k) for x,y,_ in super_((.070+.028*t)*(1 if int(t*14)%2 or not g.hi else .94),.062+.02*t,12,2.6)] for t in np.linspace(0,1,15 if g.hi else 4)][::-1],m=m,c=c if not c2 else '#1c3a6a',a=30)
    if cobra: g.tube([(x0,y0+(.02)*k,z0+1.20*k),(x0,y0-.17*k,z0+1.06*k),(x0,y0-.22*k,z0+.98*k),(x0,y0-.235*k,z0+1.12*k),(x0,y0-.225*k,z0+1.23*k),(x0,y0-.29*k,z0+1.27*k)],[.022*k,.028*k,.045*k,.062*k,.036*k,.018*k],m,c if not c2 else GILT,n=22,seg=10)
def shade(top,low,z1,z0=0): A,B=np.array(lin(top)[:3]),np.array(lin(low)[:3]); return lambda x,y,z:tuple(B+(A-B)*min(1,max(0,(z-z0)/(z1-z0)))**.7)

@model('luxor_sphinx','luxorSphinx',out=True,seed=21,note='great sphinx of plain sandstone, lying, 5.7 m long, 4.6 m high, on a low plinth (sculpted)')
def sphinx(g):
    E,T=body(g); z=.42; col=shade(SAND,'#a98d62',2.6,.2)
    with carving(g,.034,5,17000,c=col):
        E((0,-.75,z+1.02),(.98,.88,1.10)); E((0,-1.02,z+.92),(.80,.62,.92)); T([(0,-.8,z+1.12),(0,.3,z+1.10),(0,1.5,z+1.00)],[.98,.90,.92],10,20); E((0,1.70,z+.95),(.92,.88,.96)); T([(0,-.95,z+1.7),(0,-.88,z+2.35)],[.62,.44],6)
        for s in(-1,1):
            E((s*.70,1.55,z+.78),(.52,.98,.82)); E((s*.84,-.72,z+.80),(.40,.62,.86)); T([(s*.86,-.70,z+.42),(s*.84,-1.5,z+.32),(s*.82,-2.25,z+.29)],[.38,.31,.29],10); E((s*.82,-2.42,z+.24),(.33,.40,.255)); T([(s*1.02,1.45,z+.22),(s*1.06,.7,z+.18),(s*1.06,.25,z+.17)],[.26,.20,.20],8); E((s*1.06,.12,z+.16),(.23,.27,.17))
            for i in range(4): E((s*.82-.21+.14*i,-2.68,z+.17),(.085,.16,.165)); E((s*1.06-.15+.10*i,-.07,z+.12),(.058,.12,.115))
            for i in range(4): T([(s*(.80+.05*i),-.05+.30*i,z+1.72-.06*i),(s*(.985+.02*i),-.0+.30*i,z+1.20-.05*i),(s*(.93+.04*i),.08+.28*i,z+.62)],[.035,.045,.03],10,8)
        T([(.25,2.52,z+.95),(.75,2.50,z+.40),(1.12,2.1,z+.16),(1.20,1.4,z+.55),(1.05,1.05,z+.98)],[.12,.10,.09,.09,.13],24)
        E((0,-1.0,z+1.95),(.90,.66,.42))
    K=1.14; at=(0,-1.22,z+2.42)
    with carving(g,.017,4,9000,c=SAND): face(g,E,T,at,K)
    nemes(g,(0,-1.22,z+2.42),K,c=SAND,beard=False,lap=.85,lay=(-.06,-.34,-.45))
    g.box(.62,.16,1.05,(0,-1.86,z),base=True,m='rock',c='#b99a6c',b=.02); g.lathe([(0,0),(.31,0),(.31,.16),(0,.16)],(0,-1.78,z+1.05),ax='y',arc=360,m='rock',c='#b99a6c',seg=24)      # the stele between the paws
    for i in range(7 if g.hi else 0): g.box(.44,.02,.030,(0,-1.945,z+.18+.12*i),m='rock',c='#8a7048',b=0)
    g.box(2.95,5.66,.30,(0,-.10,0),base=True,m='rock',c='#bfa277',b=.03); g.box(2.70,5.44,.13,(0,-.10,.30),base=True,m='rock',c='#cbb084',b=.02)

@model('anubis_guard','stripAnubis',out=True,seed=22,note='standing jackal-headed guard, black granite with gilt, 2.9 m on its base (sculpted)')
def anubis(g):
    E,T=body(g,'paint'); z=.42; K=dict(m='metal',c=GILT)
    with carving(g,.0125,5,15000,m='paint',c=DARK):
        for s,y in((-1,-.17),(1,.10)):
            T([(s*.115,y+.0,z+.06),(s*.115,y+.03,z+.45),(s*.118,y*.5+.0,z+.70),(s*.115,0,z+1.08)],[.052,.078,.075,.115],16); E((s*.115,y+.045,z+.42),(.070,.085,.17)); E((s*.115,y*.62-.05,z+.63),(.055,.045,.065)); E((s*.118,y-.13,z+.035),(.062,.17,.045)); E((s*.115,y+.03,z+.05),(.055,.07,.06))
            T([(s*.27,0,z+1.70),(s*.345,.01,z+1.40),(s*.335,-.05,z+1.13)],[.088,.070,.052],14); E((s*.265,0,z+1.70),(.115,.105,.095)); E((s*.16,.0,z+1.74),(.13,.09,.07)); E((s*.345,.01,z+1.42),(.062,.066,.12)); E((s*.115,-.105,z+1.54),(.135,.075,.10))
        T([(.335,-.05,z+1.13),(.33,-.12,z+.92)],[.050,.040],6); E((.33,-.13,z+.86),(.045,.055,.07)); T([(-.335,-.05,z+1.13),(-.335,-.23,z+1.16)],[.050,.042],6); E((-.335,-.27,z+1.165),(.05,.058,.055))
        T([(0,0,z+1.0),(0,0,z+1.18),(0,.0,z+1.38),(0,.0,z+1.56)],[.175,.155,.175,.205],12,20); E((0,0,z+1.62),(.27,.150,.16)); E((0,-.03,z+1.30),(.13,.11,.16)); T([(0,0,z+1.70),(0,-.01,z+1.90)],[.085,.085],6)
        E((0,.02,z+2.00),(.112,.15,.118)); T([(0,-.06,z+2.01),(0,-.20,z+1.975),(0,-.33,z+1.945)],[.095,.058,.040],12); E((0,-.345,z+1.955),(.030,.026,.024)); T([(0,-.10,z+1.945),(0,-.28,z+1.915)],[.050,.026],8)
        for s in(-1,1): T([(s*.070,.03,z+2.06),(s*.088,.045,z+2.20),(s*.082,.03,z+2.42)],[.052,.045,.006],14,10); E((s*.068,-.10,z+2.02),(.020,.034,.017))
        for s in(-1,1): T([(s*.10,.07,z+2.06),(s*.17,.05,z+1.86),(s*.155,-.06,z+1.58)],[.075,.075,.058],12)
        T([(0,.12,z+2.0),(0,.14,z+1.62)],[.11,.12],6)
    q=40 if g.hi else 18; g.loft([[(a*w,b*d+o,z+h) for a,b,_ in super_(1,1,q,2.1)] for w,d,o,h in ((.24,.205,-.02,.60),(.225,.185,-.01,.80),(.185,.155,0,1.02),(.170,.145,0,1.08))],m='metal',c=hard(lambda x,y,z_:GILT if int(math.atan2(y,x)*q/tau*1.0+100)%2 else '#8a6626'),a=30); g.ring(.158,.022,(0,0,z+1.075),seg=30,**K)
    g.box(.10,.022,.46,(0,-.195,z+.83),r=(-7,0,0),m='metal',c=GILT,b=.008); [g.box(.092,.012,.022,(0,-.214+.006*i,z+.66+.075*i),m='paint',c='#1c3f73',b=.003) for i in range(5)]
    q=48 if g.hi else 20; J=[(.105,.085,1.86),(.150,.118,1.80),(.151,.119,1.798),(.195,.143,1.755),(.196,.144,1.753),(.240,.160,1.70),(.241,.161,1.698),(.278,.168,1.64),(.272,.160,1.632)]
    g.loft([[(a*w,b*d-.004,z+h-.055*max(0,-b)) for a,b,_ in super_(1,1,q,2.2)] for w,d,h in J],m='metal',c=hard(lambda x,y,z_:(GILT,'#1c3f73',GILT,'#7a2a1c')[min(3,int((z+1.86-z_-.055*max(0,-y/.17))/.056))]),a=40,cap=(False,False))
    for s in(-1,1): [g.ring(r,.013,(s*x,y,z+h),seg=18,tube=6,**K) for r,x,y,h in ((.064,.343,.012,1.44),(.060,.336,-.045,1.15))]; g.ball(.012,(s*.074,-.118,z+2.025),8,m='metal',c=GILT); g.ring(.056,.012,(s*.115,(-.17 if s<0 else .10)+.004,z+.09),seg=16,tube=6,**K)
    g.cyl(.013,1.95,(-.335,-.285,z+.99),**K,seg=10); g.tube([(-.335,-.285,z+1.95),(-.335,-.31,z+2.03),(-.335,-.42,z+2.02),(-.335,-.47,z+1.98)],[.016,.026,.018,.008],'metal',GILT,n=12,seg=8); [g.tube([(-.335,-.285,z+.06),(-.335+s*.035,-.285,z+.0)],.009,'metal',GILT,seg=6) for s in(-1,1)]
    g.box(.86,.86,.12,base=True,m='paint',c='#1a1b1e',b=.01); g.box(.76,.76,.30,(0,0,.12),base=True,m='paint',c='#202226',b=.012); g.box(.785,.785,.022,(0,0,.385),m='metal',c=GILT,b=.004)

@model('mummy_figure','stripMascot mummy',out=True,seed=23,note='bandaged mummy on a foot, holding a rack of flyers, 1.85 m (sculpted)')
def mummy(g):
    c0=np.array(lin('#c9b78f')[:3]); z=.10; rng=np.random.default_rng(3)
    def limb(P,R,flat=1.,pitch=.052,lean=.35,seg=26,yaw=0):
        """a limb wound with bandages: each turn overlaps the one before, edges stand out a little"""
        P=spline(np.array(P,float),200); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; T_=np.gradient(P,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); q=g.seg(seg,.5,8); n=max(3,int(L[-1]/(pitch/4 if g.hi else pitch))); rings=[]; tone=[]
        turns=rng.uniform(-1,1,(int(L[-1]/pitch)+3,3))
        for i in range(n+1):
            s_=L[-1]*i/n; k=int(s_/pitch); f=s_/pitch-k; p=np.array([np.interp(s_,L,P[:,j]) for j in range(3)]); t=np.array([np.interp(s_,L,T_[:,j]) for j in range(3)]); t/=np.linalg.norm(t); r=np.interp(s_/L[-1],np.linspace(0,1,len(R)),R)*(1+(.045 if g.hi else 0)*(1-f)+.010*turns[k][0])
            u=np.cross(t,(0,1,0)); u/=np.linalg.norm(u)+1e-9; v=np.cross(u,t); a=lean*(1 if k%2 else -1)+.25*turns[k][1]; e=min(1,s_/.06,(L[-1]-s_)/.06); rings.append([p+r*(u*math.cos(h)+v*math.sin(h)*flat)+t*r*a*e*math.sin(h+turns[k][2]*3) for h in np.arange(q)*tau/q]); tone.append(.80+.20*f**.6+.10*turns[k][0])
        R_=np.array(rings).reshape(-1,3); tn=np.repeat(tone,q)
        from scipy.spatial import cKDTree; tr=cKDTree(R_); g.loft(rings,m='linen',c=lambda x,y,z_:tuple(c0*tn[tr.query((x,y,z_))[1]]),a=38)
    for s in(-1,1):
        limb([(s*.112,.03,z+.05),(s*.110,.025,z+.45),(s*.100,.0,z+.86)],[.058,.055,.080,.074,.105]); limb([(s*.112,.05,z+.055),(s*.116,-.06,z+.055),(s*.118,-.17,z+.040)],[.040,.056,.054,.046,.012],seg=20)
        limb([(s*.13,.01,z+1.425),(s*.205,.015,z+1.40),(s*.258,.03,z+1.26),(s*.262,.0,z+1.10),(s*.215,-.13,z+1.055),(s*.145,-.235,z+1.06)],[.020,.072,.062,.054,.048,.036],seg=20); limb([(s*.150,-.225,z+1.06),(s*.110,-.30,z+1.045)],[.034,.030,.010],.6,.03,seg=16)
    limb([(0,.01,z+.74),(0,.01,z+.83),(0,0,z+.95),(0,-.005,z+1.15),(0,0,z+1.30),(0,.005,z+1.42),(0,.0,z+1.49)],[.110,.160,.160,.152,.166,.188,.200,.180,.080],.70,.060,.16,40)
    limb([(0,.0,z+1.47),(0,-.01,z+1.55),(0,-.012,z+1.66),(0,-.008,z+1.755)],[.058,.064,.078,.086,.088,.074,.020],1.18,.032,.30,30)
    for s in(-1,1): g.ball(.011,(s*.032,-.112,z+1.665),8,m='gloss',c='#120f0c'); g.lathe([(0,0),(.021,0),(.021,.004),(0,.004)],(s*.032,-.103,z+1.665),ax='y',m='linen',c='#4a3d2a',seg=14)
    for x,y,z1,L,a in((.21,-.06,1.10,.42,8),(-.27,.02,1.08,.50,-6),(.05,.125,.95,.6,0),(-.05,-.10,1.52,.22,14)): g.grid(lambda u,v,x=x,y=y,z1=z1,L=L,a=a:(x+(u-.5)*.045+math.sin(v*3)*.02*a/8,y-.02*math.sin(v*2.4)*(1 if y<0 else -1),z+z1-L*v),1,8,m='linen',c='#b5a27a',back=.003,a=60)
    g.box(.34,.13,.045,(0,-.325,z+1.055),m='wood',c='#6a4a2a',b=.006); g.box(.34,.012,.16,(0,-.385,z+1.10),m='wood',c='#6a4a2a',b=.004); g.box(.34,.012,.24,(0,-.265,z+1.14),m='wood',c='#6a4a2a',b=.004)
    for i in range(3): [g.box(.092,.003,.17,(-.11+.11*i,-.285-.014*j,z+1.16+.006*(3-j)),r=(-6,0,0),m='paint',c=('#e6d6b0','#a84a2a','#2a5a86')[i],b=0) for j in range(4 if g.hi else 1)]
    g.lathe([(0,0),(.30,0),(.31,.02),(.31,.07),(.28,.10),(0,.10)],m='rock',c='#b99a6c',seg=32)

@model('camel_resting','stripCamel',out=True,seed=24,note='dromedary lying down with saddle, rug and bridle, 2.5 m long, 1.9 m high (sculpted)')
def camel(g):
    E,T=body(g,'boucle'); A,B=np.array(lin('#b58a58')[:3]),np.array(lin('#6e4a2a')[:3])
    def col(x,y,z): k=min(1,max(0,.35+.5*z/1.1+.12*math.sin(x*9+z*7)*math.sin(y*8))); w=.5+.5*math.sin(37*x+11*math.sin(9*z))*math.sin(29*y+13*z); return tuple((B*(1-k)+A*k)*(.86+.14*w))
    with carving(g,.017,5,16000,m='boucle',c=col):
        T([(0,-.62,.60),(0,-.1,.62),(0,.55,.58),(0,.95,.50)],[.31,.385,.36,.25],16,20); E((0,.05,.40),(.36,.80,.32)); E((0,.12,1.02),(.20,.42,.34)); E((0,.16,1.20),(.12,.25,.17)); E((0,-.66,.52),(.27,.32,.36)); E((0,.92,.50),(.29,.28,.32))
        T([(0,-.80,.58),(0,-1.10,.50),(0,-1.32,.74),(0,-1.36,1.10),(0,-1.34,1.42),(0,-1.36,1.60)],[.225,.165,.135,.115,.100,.105],26); T([(0,-1.0,.44),(0,-1.24,.52),(0,-1.42,.78)],[.09,.075,.05],10)
        E((0,-1.38,1.66),(.105,.155,.105),(10,0,0)); T([(0,-1.44,1.66),(0,-1.62,1.59),(0,-1.74,1.545)],[.092,.072,.064],10); E((0,-1.765,1.565),(.062,.060,.040)); E((0,-1.745,1.500),(.046,.060,.030)); E((0,-1.55,1.545),(.052,.13,.045))
        for s in(-1,1):
            E((s*.072,-1.795,1.575),(.022,.018,.012)); T([(s*.072,-1.450,1.708),(s*.084,-1.50,1.712),(s*.078,-1.545,1.694)],[.014,.020,.012],8,8); E((s*.076,-1.503,1.686),(.022,.034,.022)); E((s*.098,-1.262,1.722),(.020,.034,.050),(-38,s*38,0))
            E((s*.30,.72,.44),(.17,.42,.34)); T([(s*.36,.98,.36),(s*.41,.55,.16),(s*.42,.30,.12)],[.15,.105,.085],10); T([(s*.42,.32,.10),(s*.40,.72,.075),(s*.38,1.05,.07)],[.072,.056,.060],10); E((s*.37,1.16,.06),(.075,.12,.055)); E((s*.42,.24,.115),(.092,.10,.095)); E((s*.30,-1.02,.11),(.090,.085,.088))
            E((s*.24,-.62,.38),(.13,.24,.28)); T([(s*.27,-.60,.24),(s*.30,-.84,.13),(s*.30,-.98,.11)],[.10,.085,.085],8); T([(s*.30,-.95,.09),(s*.31,-.62,.07),(s*.31,-.36,.065)],[.066,.052,.055],8); E((s*.31,-.27,.055),(.070,.11,.052))
        T([(0,1.12,.66),(0,1.24,.50),(.03,1.27,.26)],[.05,.030,.026],10); T([(0,-1.22,1.66),(0,-1.24,1.52),(0,-1.25,1.30),(0,-1.24,1.05)],[.055,.05,.045,.03],10)
    for s in(-1,1): g.ball(.0175,(s*.0865,-1.506,1.690),10,m='gloss',c='#140c07')
    # rug, saddle, bridle
    def top(x,y): return .62+.392*math.sqrt(max(0,1-(x/.405)**2))
    def rug(u,v):
        a=(u-.5)*2; y=-.42+1.02*v; w=.40+.02; hump=.44*math.exp(-((y-.13)/.30)**2); th=a*2.12; x=w*math.sin(th); zz=.60+(.42+hump*max(0,math.cos(th))**1.5)*math.cos(th); return ((x if abs(th)<pi/2 else math.copysign(w,a)*1.01),y,zz if abs(th)<pi/2 else .60-(abs(th)-pi/2)*.42)
    band=lambda x,y,z:(('#6a2420','#a8803c','#27364c','#c9b893')[[0,0,1,2,0,3,0,2,1,0][int((y+.42)/1.02*9.99)]] if abs((y+.42)/1.02-.5)<.499 else '#7a1f22')
    g.grid(rug,40,20,m='carpet',c=hard(band),back=.012,a=70)
    for s in(-1,1):
        for i in range(26 if g.hi else 8): y=-.41+1.0*i/(25 if g.hi else 7); g.tube([(s*.425,y,.375),(s*.432,y+.004,.315),(s*.428,y-.003,.275)],[.006,.011,.007],'boucle','#a8803c' if i%2 else '#6a2420',n=4,seg=5)
        g.tube([(s*.02,-1.80,1.60),(s*.080,-1.68,1.575),(s*.106,-1.50,1.60),(s*.095,-1.33,1.70)],.008,'leather','#7a1f22',n=12,seg=6); g.tube([(s*.100,-1.62,1.63),(s*.106,-1.61,1.55),(s*.06,-1.60,1.495),(0,-1.60,1.485)],.008,'leather','#7a1f22',n=12,seg=6)
        g.lathe([(0,0),(.018,.01),(.030,.05),(.022,.09),(0,.10)],(s*.11,-1.40,1.50),m='boucle',c='#c89a3a',seg=10)
    for y in(-.23,.50): g.tube([(-.26,y,1.02 if y<0 else .98),(-.13,y,1.22),(0,y-.0,1.32 if y<0 else 1.27),(.13,y,1.22),(.26,y,1.02 if y<0 else .98)],.028,'wood','#5a3a20',n=20,seg=8); g.lathe([(0,0),(.034,.0),(.040,.04),(.022,.09),(.034,.12),(0,.15)],(0,y,1.31 if y<0 else 1.26),m='wood',c='#5a3a20',seg=14)
    for s in(-1,1): g.tube([(s*.235,-.27,1.05),(s*.28,.12,1.12),(s*.235,.54,1.01)],.022,'wood','#5a3a20',n=12,seg=8)
    g.cushion(.40,.60,.11,(0,.13,1.315),m='velvet',c='#5e2320',corner=.3,puff=.5,pipe='#a8803c'); g.tube([(0,-1.70,1.50),(.10,-1.55,1.20),(.22,-1.2,.62),(.20,-.8,1.0),(.05,-.28,1.40)],.007,'leather','#c89a3a',n=24,seg=5)
    g.box(.09,.004,.13,(.05,-1.30,1.18),r=(4,0,-8),m='paint',c='#e8dcc0',b=0); g.box(.06,.005,.02,(.05,-1.303,1.20),r=(4,0,-8),m='paint',c='#8c1a22',b=0)

@model('photo_board','pharaohCutout',out=True,seed=25,note='painted board of a king with a hole for a face, 1.4 m wide, 1.95 high')
def board(g):
    F=lambda pts,c,z,h=.004:g.extrude(pts,h,m='paint',c=c,at=(0,-z,0),r=(90,0,0)); ov=lambda cx,cy,rx,ry,n=28,a0=0,a1=tau:[(cx+rx*math.cos(a),cy+ry*math.sin(a)) for a in np.linspace(a0,a1,n,endpoint=a1-a0<tau-.01)]
    hole=ov(0,1.50,.115,.150,32); R=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    g.extrude(R(-.70,.12,.70,1.95),.022,[hole],m='paint',c='#c98a3c',at=(0,.011,0),r=(90,0,0)); 
    for i,(r,c) in enumerate(((.56,'#d9a548'),(.44,'#e3bb62'),(.33,'#ecd08a'))): F([(x,min(y,1.93)) for x,y in ov(0,1.50,r,r,44)],c,.0115+.0008*i,.002) if False else g.extrude([(x,min(y,1.93)) for x,y in ov(0,1.50,r,r,44)],.002,[hole],m='paint',c=c,at=(0,-.0115-.002*i,0),r=(90,0,0))
    F([(-.70,.12),(.70,.12),(.70,.36),(.20,.46),(-.30,.40),(-.70,.50)],'#a8662c',.012,.002); [F([(x-w,.40),(x+w,.40),(x,.40+h)],c,.0125,.002) for x,w,h,c in ((-.44,.24,.34,'#7c4a22'),(.46,.19,.27,'#8a5226'))]
    nem=[(-.13,1.68),(-.21,1.60),(-.31,1.24),(-.20,1.22),(-.20,.98),(-.09,.98),(-.09,1.34),(0,1.31),(.09,1.34),(.09,.98),(.20,.98),(.20,1.22),(.31,1.24),(.21,1.60),(.13,1.68),(.06,1.72),(-.06,1.72)]
    F([(-.30,.12),(.30,.12),(.34,.62),(.40,1.02),(.44,1.20),(.30,1.30),(-.30,1.30),(-.44,1.20),(-.40,1.02),(-.34,.62)],'#a86a3e',.014,.004); F([(-.31,.12),(.31,.12),(.34,.60),(.29,.70),(-.29,.70),(-.34,.60)],'#ece2cc',.018,.003); F([(-.07,.12),(.07,.12),(.05,.66),(-.05,.66)],'#1f4a86',.021,.002)
    [F(R(-.055,.18+.11*i,.055,.21+.11*i),'#d9a02e',.023,.002) for i in range(5)]; F(R(-.30,.66,.30,.73),'#d9a02e',.022,.003)
    for i,(r,c) in enumerate(((.30,'#1f4a86'),(.25,'#d9a02e'),(.20,'#b03a22'))): F(ov(0,1.30,r*1.15,r,24,pi,tau),c,.0185+.002*i,.002)
    g.extrude(nem,.004,[ov(0,1.50,.118,.152,32)],m='paint',c='#d9a02e',at=(0,-.0245,0),r=(90,0,0))
    for s in(-1,1):
        for i in range(6): y=1.04+.045*i; F(R(s*.20 if s<0 else .095,y,-.095 if s<0 else .20,y+.022),'#1f4a86',.027,.0015)
        for i in range(5): y=1.27+.065*i; w0=.135+.0*i; w1=.295-.022*i; F([(s*w0,y),(s*w1,y),(s*(w1-.012),y+.030),(s*w0,y+.030)][::s],'#1f4a86',.027,.0015)
        F([(s*.40,1.00),(s*.44,1.19),(s*.36,1.24),(s*.30,1.10),(s*.10,.86),(s*.06,.80),(s*.12,.76)][::s],'#a86a3e',.0255,.003); F([(s*.10,.86),(s*.06,.80),(s*.12,.76),(s*.17,.83)][::s],'#d9a02e',.029,.002)
    F([(-.06,1.70),(.06,1.70),(.035,1.80),(0,1.86),(-.035,1.80)],'#b03a22',.0265,.002); g.box(1.48,.04,.05,(0,0,1.965),m='wood',c='#5a3a20'); g.box(1.48,.04,.05,(0,0,.10),m='wood',c='#5a3a20'); [g.box(.05,.04,1.92,(s*.72,0,1.02),m='wood',c='#5a3a20') for s in(-1,1)]
    for s in(-1,1): g.tube([(s*.6,.03,1.6),(s*.6,.32,.02)],.016,'wood','#5a3a20',seg=6); g.box(.06,.34,.04,(s*.6,.16,.02),m='wood',c='#5a3a20'); g.box(.05,.04,.10,(s*.72,0,.05),m='wood',c='#5a3a20')
    g.text('KING FOR A DAY',.115,.006,'marc',m='paint',c='#fbf0d2',at=(0,-.030,.235),r=(90,0,0)); 

@model('tripod_camera','tripodCamera',out=True,seed=26,note='photographer\'s camera with flash on a tripod, 1.65 m')
def tcam(g):
    B='#121314'
    for a in(90,210,330):
        c,s=math.cos(math.radians(a)),math.sin(math.radians(a)); P=lambda r,z:(c*r,s*r,z); g.tube([P(.045,1.25),P(.22,.68)],.0135,'paint',B,seg=8); g.tube([P(.215,.70),P(.385,.03)],.0095,'chrome','#c8c8c8',seg=8); g.cyl(.018,.05,P(.222,.67),m='plastic',c=B,seg=10); g.ball(.016,P(.388,.016),8,m='rubber',c=B); g.tube([P(.13,.98),P(.0,.93)],.006,'paint',B,seg=6)
    g.cyl(.022,.42,(0,0,1.10),m='paint',c=B,seg=14); g.cyl(.05,.04,(0,0,1.27),m='paint',c=B,seg=18); g.box(.06,.05,.09,(0,0,1.33),m='paint',c=B,b=.01); g.tube([(0,.03,1.33),(.03,.20,1.24),(.035,.27,1.21)],[.007,.007,.012],'plastic',B,seg=8)
    g.box(.145,.075,.10,(0,0,1.435),m='plastic',c=B,b=.016,seg=3); g.box(.06,.06,.045,(0,.004,1.50),m='plastic',c=B,b=.012); g.box(.045,.085,.095,(.065,-.012,1.432),m='rubber',c=B,b=.014); g.cyl(.040,.12,(-.012,-.09,1.432),ax='y',m='plastic',c=B,seg=26); g.cyl(.043,.022,(-.012,-.10,1.432),ax='y',m='rubber',c='#1b1b1c',seg=26); g.cyl(.047,.04,(-.012,-.165,1.432),ax='y',m='plastic',c=B,seg=26); g.cyl(.036,.004,(-.012,-.1865,1.432),ax='y',m='dglass',c='#1a2440',seg=26)
    g.box(.05,.035,.05,(0,.004,1.545),m='plastic',c=B,b=.006); g.box(.085,.055,.055,(0,-.008,1.60),r=(-14,0,0),m='plastic',c=B,b=.01); g.box(.072,.006,.040,(0,-.036,1.607),r=(-14,0,0),m='soft',c='#d8d8d8',b=0); g.tube([(.05,.03,1.42),(.16,.10,1.22),(.10,.02,1.05)],.006,'leather',B,n=14,seg=5)

@model('souvenir_stall','souvenirStand',out=True,seed=27,note='stall with a striped awning, 4.1 x .8 m, 2.6 high: small pyramids, cats, shirts, caps, cards')
def stall(g):
    W='#6d4a2a'; w,d=4.05,.78; C=('#c9a24a','#1f4a7a','#8c3a24','#e9dcc0','#3c6a58')
    g.box(w,.03,.86,(0,-d/2+.03,0),base=True,m='wood',c=W,b=.004); [g.box(.03,d-.04,.86,(s*(w/2-.015),0,0),base=True,m='wood',c=W,b=.004) for s in(-1,1)]; g.box(w+.06,d+.06,.045,(0,0,.88),m='wood',c='#8a6238',b=.01)
    for i in range(9 if g.hi else 5): g.box(.05,.02,.80,(-w/2+.05+(w-.10)*i/(8 if g.hi else 4),-d/2+.008,.02),base=True,m='wood',c='#54381e',b=.004)
    g.box(1.9,.012,.40,(0,-d/2-.006,.27),base=True,m='paint',c='#1b2f4a',b=.003); g.text('RELICS, NEARLY NEW',.155,.008,'marc',m='paint',c='#e8c878',at=(0,-d/2-.012,.47),r=(90,0,0))
    for x in(-w/2+.05,w/2-.05):
        for y in(-d/2+.05,d/2-.05): g.box(.055,.055,1.62,(x,y,.90),base=True,m='wood',c=W,b=.006)
    # awning in stripes with a scalloped hem
    n=22; aw=w+.34; f=lambda u,v:((u-.5)*aw,-d/2-.42+(d+.60)*v,2.36+.26*v-.04*math.sin(pi*v)-.012*math.cos(u*tau*11)*(1-v)); g.grid(f,n*2,6,m='linen',c=hard(lambda x,y,z:'#b98a34' if int((x/aw+.5)*n)%2 else '#efe6d0'),back=.006,a=60)
    for i in range(n): x=-aw/2+aw*(i+.5)/n; g.grid(lambda u,v,x=x:(x+(u-.5)*aw/n*(1 if v<.6 else math.sqrt(max(0,1-((v-.6)/.4)**2))),-d/2-.42,2.355-.17*v),3,5,m='linen',c='#b98a34' if i%2 else '#efe6d0',back=.004)
    [g.tube([(x,d/2-.05,2.50),(x,-d/2-.40,2.35)],.014,'steel','#8a8a88',seg=6) for x in(-w/2+.05,0,w/2-.05)]; g.tube([(-aw/2,-d/2-.41,2.35),(aw/2,-d/2-.41,2.35)],.014,'steel','#8a8a88',seg=6)
    # back shelves
    for z in(1.28,1.66): g.box(w-.12,.24,.022,(0,d/2-.15,z),m='wood',c='#8a6238',b=.004)
    g.box(w-.10,.016,1.44,(0,d/2-.02,.90),base=True,m='wood',c='#5e4226',b=0)
    pyr=lambda x,y,z,s,c,m='paint':g.loft([[(x+a*s*k,y+b*s*k,z+s*1.25*(1-k)) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))] for k in(1,.02)],m=m,c=c,a=20)
    def cat(x,y,z,s,c): g.lathe([(0,0),(.05*s,0),(.052*s,.03*s),(.040*s,.10*s),(.024*s,.155*s),(.0,.165*s)],(x,y,z),m='gloss',c=c,seg=12,smooth=9); g.ball(.024*s,(x,y-.008*s,z+.175*s),10,m='gloss',c=c); [g.cyl(.010*s,.028*s,(x+q*.014*s,y,z+.188*s),r2=.001,base=True,m='gloss',c=c,seg=6,b=0) for q in(-1,1)]; g.box(.02*s,.03*s,.09*s,(x,y-.04*s,z),base=True,m='gloss',c=c,b=.006*s)
    for i in range(11 if g.hi else 7): x=-w/2+.22+(w-.44)*i/(10 if g.hi else 6); pyr(x,d/2-.15,1.291,.062+.022*(i%3),C[i%2*3 if i%3 else 0]); 
    for i in range(12 if g.hi else 6): x=-w/2+.2+(w-.4)*i/(11 if g.hi else 5); cat(x,d/2-.15,1.671,1.0+.35*(i%3==0),'#17181a' if i%2 else GILT)
    # on the counter: trays, shirts, caps, cards
    for j,x in enumerate((-1.62,-1.12)):
        for k in range(5 if g.hi else 3): g.box(.40,.30,.024,(x,-.05,.915+.026*k),base=True,m='linen',c=C[(k+j*2)%5],b=.010)
    for i in range(4): x=-.62+.24*i; g.lathe([(.085,0),(.088,.03),(.075,.08),(.04,.105),(0,.112)],(x,.02,.905),m='linen',c=C[(i+1)%5],seg=18,smooth=9); g.grid(lambda u,v,x=x:(x+.075*math.cos(pi+pi*u)*(1+.12*v),.02-.055-.10*v*math.sin(pi*u)-.03,.912-.012*v),8,3,m='linen',c=C[(i+1)%5],back=.005)
    for i in range(6 if g.hi else 4): pyr(.50+.17*i,-.18+.13*(i%2),.904,.055,(GILT,'#17181a','#1f4a7a')[i%3],'metal' if i%3==0 else 'gloss')
    g.cyl(.012,.62,(1.72,.0,.90),base=True,m='chrome',c='#c8c8c8',seg=8)
    for k in range(3 if g.hi else 2):
        for a in range(6): g.box(.115,.004,.16,(1.72+.105*math.sin(a*pi/3),-.105*math.cos(a*pi/3),1.0+.19*k),base=True,r=(0,0,a*60),m='paint',c=('#d9b36a','#3a6ea0','#c0603a','#7ea6b8')[(a+k)%4],b=0)
    for i in range(5): x=-1.6+.8*i; g.tube([(x,d/2-.06,2.36),(x,d/2-.12,2.20)],.004,'steel','#888888',n=2,seg=4); sh_=[(-.20,0),(.20,0),(.19,.36),(.30,.30),(.34,.38),(.18,.50),(.07,.50),(0,.46),(-.07,.50),(-.18,.50),(-.34,.38),(-.30,.30),(-.19,.36)]; g.extrude([(a*.9,b*.95) for a,b in sh_],.012,m='linen',c=C[i%5],at=(x,d/2-.10,1.72),r=(90,0,0)); pyr(x,d/2-.118,1.92,.001,C[0])

@model('rocks_desert','sandstone boulders',out=True,seed=28,note='three weathered boulders of red sandstone, 1.3 m across')
def rocks(g):
    from scipy.spatial import ConvexHull
    for i,(x,y,s,q) in enumerate(((0,0,.55,.62),(.52,-.22,.30,.7),(-.46,-.30,.24,.6))):
        r=np.random.default_rng(28+i); P=r.normal(size=(26 if g.hi else 14,3)); P/=np.linalg.norm(P,axis=1,keepdims=True); P*=(s*np.array((1,.82,q)))*r.uniform(.82,1.08,(len(P),1)); P[:,2]=np.maximum(P[:,2]+s*q*.55,-.05); H=ConvexHull(P); f=[]
        for t,e in zip(H.simplices,H.equations): a,b,c=t; n=np.cross(P[b]-P[a],P[c]-P[a]); f.append([a,b,c] if np.dot(n,e[:3])>0 else [a,c,b])
        g.add(modify_(P,f,g),m='rock',c=lambda X,Y,Z:tuple(np.array(lin('#b8794c')[:3])*(.80+.25*math.sin(Z*38+2*math.sin(X*5)))),at=(x,y,0),a=38)
def modify_(P,f,g):
    bm=bmesh.new(); V=[bm.verts.new(p) for p in P]; [bm.faces.new([V[i] for i in t]) for t in f]; bmesh.ops.dissolve_limit(bm,angle_limit=.18,verts=bm.verts,edges=bm.edges); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.03,segments=2 if g.hi else 1,profile=.6,affect='EDGES',clamp_overlap=True); bmesh.ops.triangulate(bm,faces=[q for q in bm.faces if len(q.verts)>4]); return from_bm(bm)
