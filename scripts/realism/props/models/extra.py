"""decor of the walk: drapes, banners, bamboo, relics, signs, machines"""
from reg import model
from kit import *
from cars import RUB,CHR
from lobby import BR,GOLD,WAL
from casino import side,button
from plants import pot,card
@model('bamboo_pot','hotelBamboo, bambooWall',out=True,seed=4,note='seven canes in a lacquered trough, 2.9 m')
def bam(g):
    g.box(.95,.36,.44,base=True,m='concrete',c='#4c4843',b=.015); g.box(.88,.29,.02,(0,0,.425),m='gravel',c='#6b6358',b=0)
    for i in range(9):
        x,y=-.38+.095*i+g.rnd(-.02,.02),g.rnd(-.08,.08); h=g.rnd(2.1,2.85); lx,ly=g.rnd(-.18,.18),g.rnd(-.14,.14); n=int(h/.27); r=g.rnd(.014,.021); P=lambda t:(x+lx*t*t,y+ly*t*t,.42+h*t); c=('#8a9a4a','#7d9145','#a3a355')[i%3]
        g.tube([P(t) for t in np.linspace(0,1,5)],[r,r*.95,r*.85,r*.7,r*.4],'gloss',c,n=n*(2 if g.hi else 1),seg=10)
        for j in range(1,n): 
            t=j/n; p=P(t); g.ring(r*(1.03-.4*t*t),.0032,p,m='gloss',c='#c9c08a',seg=12,tube=5)
            if t<.30: continue
            for q in range(3 if g.hi else 2):
                a=g.rnd(0,360); s=g.rnd(.34,.55)*(1.1-.3*t)
                with g.at(*p,r=(0,0,a)): card(g,'flax',s*.75,s,(0,0,0),(g.rnd(48,88),0,g.rnd(-15,15)),c=(.85+.15*g.rnd(),1,.70),nu=2,nv=3,bend=lambda x,z:-.55*z*z)
def folds(g,w,h,at,m,c,n,amp=.055,gather=0,back=False,hem=None):
    """hanging cloth: folds that deepen downwards, no two alike; gather draws it to one side at 45 % of its height"""
    x0,y0,z0=at; ph=[g.rnd(0,tau) for _ in range(4)]
    def f(u,v):
        s=u*n*tau; d=amp*(.55+.45*v)*(math.sin(s+.5*math.sin(s*.31+ph[0]))+.28*math.sin(2.1*s+ph[1]+v*1.3))+.012*math.sin(v*9+u*7+ph[2]); X=(u-.5)*w+.35*amp*math.sin(2*s+ph[3])*(.4+.6*v)
        if gather: k=math.exp(-((v-.58)/.20)**2) if v<.58 else 1-.42*((v-.58)/.42)**.7*1.0; e=-w/2 if gather>0 else w/2; X=e+(X-e)*(1-.72*k); d*=1-.30*k
        return (x0+X,y0+d,z0-h*v)
    g.grid(f,int(n*(10 if g.hi else 10)),14,m=m,c=c,a=80,flip=True)
    if hem: g.tube([f(u,.985) for u in np.linspace(0,1,int(n*8))],.010,'metal',hem,seg=5)
@model('drape_velvet','velvetDrape, stripCurtain',tint='p_velvet',hang=False,seed=2,note='velvet stage curtain on a brass pole, 2 m wide, 3.2 high; pieces join')
def dv(g): folds(g,2.0,3.12,(0,0,3.14),'velvet','#6a1420',9,.060,hem=GOLD); g.tube([(-1.0,0,3.17),(1.0,0,3.17)],.022,'metal',GOLD,seg=10); [g.ring(.032,.004,(-.95+1.9*i/12,0,3.165),ax='x',m='metal',c=GOLD,seg=14,tube=5) for i in range(13)]
@model('drape_tied','hotelDrapes',tint='p_velvet',seed=3,note='pair of curtains tied back, 2.4 m opening, 3 m high')
def dt_(g):
    for s in(-1,1): folds(g,1.1,2.95,(s*.72,0,2.97),'velvet','#8a7a5a',6,.05,gather=-s); g.ring(.125,.016,(s*1.10,0,2.97-2.95*.58),r=(0,s*14,0),m='velvet',c='#c79a4e',seg=20,tube=8,k=(1,.75,1)); 
    g.tube([(-1.35,0,3.0),(1.35,0,3.0)],.024,'metal',GOLD,seg=10); [g.ball(.045,(s*1.38,0,3.0),12,m='metal',c=GOLD) for s in(-1,1)]
@model('sheer','hotelSheer',tint='p_linen',seed=5,note='white sheer, 1.5 m wide, 2.8 high')
def sh(g): folds(g,1.5,2.75,(0,0,2.77),'linen','#f3f0e8',9,.04); g.box(1.5,.05,.03,(0,0,2.785),m='paint',c='#f0eee8',b=.004)
@model('banner_herald','heraldBanner, rollBanner',tint='p_velvet',hang=True,seed=6,note='swallow-tailed banner 0.8 x 2.2 m on a rod; hangs from the origin')
def bh(g):
    f=lambda u,v:((u-.5)*.8,.025*math.sin(u*5+v*3)*v,-.03-(2.0-.30*(1-abs(2*u-1)))*v); g.grid(f,14,18,m='velvet',c='#5a1420',a=80,back=.006); g.tube([(-.46,0,-.02),(.46,0,-.02)],.018,'dark',WAL,seg=9); [g.ball(.032,(s*.48,0,-.02),12,m='metal',c=GOLD) for s in(-1,1)]
    e=lambda s:[tuple(np.array(f(.5+s*.465*1.0,v))+[0,-.006,0]) for v in np.linspace(0,.985,10)]; [g.tube(e(s),.007,'metal',GOLD,n=22,seg=5) for s in(-1,1)]
    g.lathe([(0,0),(.17,0),(.17,.006),(.155,.010),(0,.010)],(0,-.034,-.75),r=(90,0,0),m='metal',c='#c79a4e',seg=36,a=30); g.text('M',.24,.004,'marc',b=.001,at=(0,-.046,-.75),r=(90,0,0),m='velvet',c='#5a1420')
@model('giant_lamp','hotelGiantLamp',note='floor lamp of absurd size, linen shade, 2.7 m; the size is the joke, the make is not')
def gl_(g):
    g.lathe([(0,0),(.42,0),(.44,.02),(.42,.05),(.12,.09),(.05,.13),(.04,.20),(.04,1.70),(0,1.70)],m='metal',c=BR,seg=44,a=50); g.lathe([(.62,1.62),(.45,2.55)],m='soft',c='#f2d9a8',seg=56); g.lathe([(.45,2.55),(.61,1.62)],m='soft',c='#ffe9c4',seg=56,k=.995); [g.ring(r,.012,(0,0,z),m='linen',c='#a08a5a',seg=56) for r,z in((.62,1.62),(.45,2.55))]; [g.tube([(0,0,2.45),(.445*math.cos(a),.445*math.sin(a),2.52)],.006,'metal',BR,seg=6) for a in(.3,2.4,4.5)]; g.cyl(.02,.80,(0,0,1.68),base=True,m='metal',c=BR,seg=12); g.ball(.09,(0,0,1.95),16,m='glow',c='#ffdca6'); g.tube([(.28,0,1.62),(.28,0,1.15)],.004,'metal',GOLD,seg=5); g.ball(.022,(.28,0,1.14),10,m='metal',c=GOLD)
@model('signpost','stripSignpost',out=True,seed=7,note='finger post with five arrows, 3.1 m')
def sp_(g):
    g.lathe([(0,0),(.16,0),(.16,.05),(.09,.10),(.055,.16),(.05,.24),(.05,2.95),(.065,2.97),(.065,3.0),(.03,3.03),(.05,3.08),(.03,3.13),(0,3.15)],m='paint',c='#1b2a2c',seg=26,a=45)
    for i,(t,a,s) in enumerate((('THE LOBBY',8,1),('YOUR CAR, IN THEORY',-24,-1),('MORE MANDALAY BAY',-38,1),('AN EXIT',22,-1),('THE SAME FOUNTAIN',52,1))):
        L=.34+.058*len(t)
        with g.at(0,0,2.78-.27*i,r=(0,0,a)): O=[(.04,-.10),(L,-.10),(L+.11,0),(L,.10),(.04,.10)]; O=[(s*x,y) for x,y in O][::s]; g.extrude(O,.03,b=.004,r=(90,0,0),at=(0,.015-.055,0),m='paint',c=('#1f5a5e','#7a1f1c')[i%2]); g.text(t,.098,.002,'figx',at=(s*(L/2+.03),-.0555,0),r=(90,0,0),m='plain',c='#f2ecd8'); g.text(t,.098,.002,'figx',at=(s*(L/2+.03),-.0245,0),r=(90,0,180),m='plain',c='#f2ecd8'); g.box(.05,.08,.12,(s*.045,-.02,0),m='metal',c='#6d6f70',b=.006)
@model('column_ruin','ruinColumn, stripRelic',out=True,seed=8,note='broken fluted column, 2.4 m, drum beside it')
def cr_(g):
    c='#c9b795'; n=20
    def shaft(z0,z1,at,r=(0,0,0),br=False,R=.30):
        def f(u,v): a=u*tau; q=(R-.03*v)*(1-.055*abs(math.sin(a*n/2))**.5); zt=z1+(.10*math.sin(a*2+1)+.06*math.sin(a*5)+.03*math.sin(a*11) if br else 0); return (q*math.cos(a),q*math.sin(a),z0+(zt-z0)*v)
        with g.at(*at,r=r): g.grid(f,n*(6 if g.hi else 3),6,wu=True,m='rock',c=c,a=50); q=[f(u,1) for u in np.arange(0,1,1/40)]; ctr=np.mean(q,0)+[0,0,-.05]; g.add(Part([tuple(ctr)]+q,[[0,i+1,(i+1)%40+1] for i in range(40)]),'rock','#d6c6a6'); q=[f(u,0) for u in np.arange(0,1,1/40)]; g.add(Part(q[::-1],[list(range(40))]),'rock',c)
    g.box(.86,.86,.14,base=True,m='rock',c=c,b=.025,seg=2); g.lathe([(0,.14),(.40,.14),(.43,.18),(.42,.23),(.36,.26),(.38,.30),(.36,.34),(.31,.36),(0,.36)],m='rock',c=c,seg=48,a=50); shaft(.35,2.25,(0,0,0),br=True); shaft(-.24,.24,(.78,-.28,.275),(90,0,38),R=.29); [g.ball(g.rnd(.04,.11),(g.rnd(-.8,.9),g.rnd(-.7,-.3),.04),6,m='rock',c='#d6c6a6',z=.6) for _ in range(7)]
@model('obelisk','obelisk',out=True,seed=9,note='sandstone obelisk with cut signs, 5 m, gilt tip')
def ob_(g):
    c='#c8a878'; g.box(1.3,1.3,.25,base=True,m='rock',c=c,b=.02); g.box(1.05,1.05,.35,(0,0,.25),base=True,m='rock',c=c,b=.02); q=lambda r,z:[(-r,-r,z),(r,-r,z),(r,r,z),(-r,r,z)]; g.loft([q(.38,.6),q(.26,4.45)],m='rock',c=c,a=20); g.loft([q(.262,4.45),q(.012,4.98)],m='metal',c='#c79a3e',a=20); R=np.random.default_rng(3)
    for s in range(4):
        with g.at(r=(0,0,90*s)):
            for i in range(13):
                z=.85+i*.265; y=-(.38-.12*(z-.6)/3.85)-.001; k=int(R.integers(0,6)); w=.16*(1-.2*i/13); col='#6e5230'; K=dict(m='rock',c=col,b=0); t=dict(r=(-1.8,0,0))
                if k==0: g.ring(w*.42,.012,(0,y,z),ax='y',m='rock',c=col,seg=16,tube=5); g.cyl(.018,.012,(0,y,z),ax='y',**K,seg=10)
                elif k==1: [g.box(w*1.5,.012,.018,(0,y,z-.05+.05*j),**K) for j in range(3)]
                elif k==2: g.box(.022,.012,.20,(0,y,z-.01),**K); g.ring(.035,.011,(0,y,z+.10),ax='y',m='rock',c=col,seg=14,tube=5); g.box(.12,.012,.020,(0,y,z+.045),**K)
                elif k==3: g.tube([(-w*.7+w*1.4*j/6,y,z+(.022 if j%2 else -.022)) for j in range(7)],.011,'rock',col,seg=5)
                elif k==4: g.extrude([(-.07,-.06),(.07,-.06),(0,.07)],.012,at=(0,y+.006,z),r=(90,0,0),**K)
                else: g.tube([(-w*.6,y,z-.05),(-w*.1,y,z+.02),(w*.3,y,z+.07),(w*.55,y,z+.05)],.016,'rock',col,n=8,seg=6); g.box(.02,.012,.07,(0,y,z-.05),**K)
@model('ram_sphinx','ramSphinx',out=True,seed=10,note='lying ram-headed sphinx in sandstone on a plinth, 2.4 m long, 1.7 high (sculpted)')
def rs(g):
    c='#c9ab7c'; n0=len(g.parts); K=dict(m='rock',a=80); lo=g.lo; g.lo=False; E=lambda p,r,rt=(0,0,0):g.lathe([(math.sin(t),-math.cos(t)) for t in np.linspace(0,pi,13)],p,r=rt,k=r,seg=22,**K); T=lambda P,r,n=14:g.tube(P,r,**K,n=n,seg=14); z=.35
    E((0,.35,z+.40),(.32,.78,.34)); E((0,.85,z+.38),(.35,.38,.38)); E((0,-.30,z+.46),(.31,.38,.42)); 
    for s in(-1,1): E((s*.30,.80,z+.27),(.17,.40,.27)); T([(s*.36,.92,z+.09),(s*.38,.55,z+.08),(s*.38,.35,z+.08)],[.11,.09,.09]); E((s*.38,.28,z+.07),(.10,.14,.07)); T([(s*.20,-.35,z+.22),(s*.20,-.75,z+.10),(s*.20,-1.05,z+.09)],[.13,.11,.10]); E((s*.20,-1.12,z+.08),(.11,.14,.08)); [E((s*.20-.06+.04*i,-1.23,z+.06),(.028,.045,.045)) for i in range(4)]
    T([(0,-.35,z+.60),(0,-.46,z+.95),(0,-.50,z+1.10)],[.26,.20,.17]); E((0,-.56,z+1.12),(.155,.24,.165),(18,0,0)); T([(0,-.60,z+1.12),(0,-.78,z+1.00),(0,-.88,z+.93)],[.125,.095,.075]); E((0,-.885,z+.925),(.075,.055,.06)); g.loft([[(x,y,z+zz) for x,y in((-.23,-.42),(.23,-.42),(.20,-.18),(-.20,-.18))] for zz in(.40,.80,1.12)],**K)
    for s in(-1,1):
        T([(s*.10,-.50,z+1.24),(s*.20,-.36,z+1.28),(s*.27,-.26,z+1.14),(s*.28,-.33,z+.97),(s*.27,-.50,z+.90),(s*.26,-.62,z+.97),(s*.27,-.63,z+1.05)],[.060,.062,.058,.050,.042,.032,.014],30); E((s*.155,-.66,z+1.11),(.018,.045,.028)); E((s*.20,-.44,z+1.09),(.06,.08,.03),(0,s*30,0))
    T([(.10,1.15,z+.30),(.42,1.08,z+.12),(.52,.70,z+.07),(.50,.50,z+.08)],[.045,.04,.04,.055],16); P=g.parts[n0:]; g.lo=lo; g.sculpt(P,.014,5,13000,m='rock',c=c); g.box(1.06,2.55,.28,base=True,m='rock',c=c,b=.02); g.box(.96,2.45,.08,(0,0,.28),base=True,m='rock',c=c,b=.015); g.cyl(.035,.03,(0,-.70,0),m='rock',c=c) if False else None
@model('chess_knight','hotelChessman',seed=11,note='chess knight taller than a guest, 1.75 m, lacquer (sculpted)')
def kn(g):
    c='#17120f'; g.lathe([(0,0),(.36,0),(.38,.03),(.38,.09),(.34,.12),(.35,.17),(.30,.22),(.24,.28),(.21,.36),(.23,.41),(.25,.43),(.25,.47),(.21,.50),(0,.50)],m='gloss',c=c,seg=52,a=50); n0=len(g.parts); K=dict(m='gloss',a=80); lo=g.lo; g.lo=False; E=lambda p,r,rt=(0,0,0):g.lathe([(math.sin(t),-math.cos(t)) for t in np.linspace(0,pi,13)],p,r=rt,k=r,seg=22,**K); T=lambda P,r,n=16:g.tube(P,r,**K,n=n,seg=16,k=(.72,1,1))
    T([(0,.02,.46),(0,.10,.72),(0,.09,1.0),(0,-.02,1.26),(0,-.12,1.40)],[.23,.25,.22,.17,.13],20); T([(0,-.02,1.40),(0,-.20,1.34),(0,-.36,1.18),(0,-.43,1.09)],[.155,.150,.105,.085]); E((0,-.445,1.085),(.062,.060,.070)); E((0,-.36,1.04),(.05,.10,.04),(30,0,0))
    for s in(-1,1): E((s*.045,-.02,1.56),(.030,.045,.105),(-14,s*8,0)); E((s*.095,-.17,1.40),(.028,.045,.035)); E((s*.085,-.13,1.24),(.05,.10,.10)); E((s*.045,-.485,1.10),(.014,.016,.020))
    for i in range(9): t=i/8; E((0,.10+.16*math.sin(pi*min(1,t*1.1+.05))**.8+.02,1.50-.88*t),(.035,.085,.080),(35-20*t,0,0))
    P=g.parts[n0:]; g.lo=lo; g.sculpt(P,.010,6,9000,m='gloss',c=c); g.ring(.381,.006,(0,0,.06),m='metal',c=GOLD,seg=56,tube=6)
@model('arcade_upright','arcadeUpright, hotelArcade, csGame',seed=12,note='upright arcade cabinet, 1.8 m')
def au(g):
    W=.64; P=[(-.36,0),(-.36,.80),(-.44,.92),(-.42,.96),(-.16,1.06),(-.05,1.48),(-.30,1.60),(-.30,1.80),(.34,1.80),(.36,0)]
    side(g,W-.04,[(y+.02,max(0,z-.012)) for y,z in P],'plastic','#141516',b=.004,a=30); [side(g,.022,P,'gloss','#1f3f6a',at=(s*(W/2-.011),0,0),b=.004,a=30) for s in(-1,1)]; q=ART('board_slots'); 
    with g.at(0,-.105,1.27,r=(-14.7,0,0)): g.box(.58,.02,.44,(0,.004,0),m='plastic',c=RUB,b=.006); g.quad(.50,.37,ART('odds'),(0,-.008,0),m='slot')
    g.quad(.58,.17,(q[0],q[1]+(q[3]-q[1])*.45,q[2],q[3]),(0,-.2815,1.70),m='screen')
    with g.at(0,-.29,1.02,r=(20.6,0,0)): [g.lathe([(0,0),(.018,0),(.018,.006),(.012,.012),(0,.012)],(-.02+.052*i,.012*((i+1)%2),.004),m='gloss',c=k,seg=16) for i,k in enumerate(('#c4262a','#d8a01c','#1f5a9a','#2f8a46'))]; g.cyl(.005,.07,(-.17,0,0),base=True,m='chrome',c=CHR,seg=8); g.ball(.018,(-.17,0,.078),14,m='gloss',c='#c4262a'); g.cyl(.03,.006,(-.17,0,.004),m='plastic',c=RUB,seg=20)
    g.box(.24,.012,.30,(0,-.342,.45),m='metal',c='#2a2c2e',b=.004); [g.box(.05,.012,.07,(s*.055,-.350,.52),m='soft',c='#c4262a',b=.004) for s in(-1,1)]
@model('vending_machine','hotelVending',seed=13,note='glass-fronted vending machine, 1.83 m, shelves with goods')
def vm(g):
    g.box(.90,.66,.10,(0,.06,0),base=True,m='plastic',c=RUB,b=.006); g.box(.90,.06,1.73,(0,.36,.10),base=True,m='paint',c='#1d2f3a',b=.006); [g.box(.04,.74,1.73,(s*.43,.02,.10),base=True,m='paint',c='#1d2f3a',b=.008) for s in(-1,1)]; g.box(.90,.74,.06,(0,.02,1.77),base=True,m='paint',c='#1d2f3a',b=.008); g.box(.24,.68,1.67,(.31,.01,.10),base=True,m='paint',c='#1d2f3a',b=.006); g.box(.62,.68,.36,(-.10,.01,.10),base=True,m='paint',c='#1d2f3a',b=.006); g.quad(.58,1.28,ART('white'),(-.11,.325,1.12),m='soft',c='#cfd8dc'); g.box(.58,.05,.02,(-.11,-.30,1.755),m='soft',c='#f4f8ff',b=0); C=('#b0161c','#d8a01c','#1f5a9a','#2f8a46','#e8e2d0','#6a2a7a','#d8621a')
    for k in range(5):
        z=.50+k*.25; g.box(.58,.52,.012,(-.11,.03,z),m='steel',c='#c9ccd0',b=0)
        for i in range(6):
            x=-.36+i*.10; c=C[(i*3+k*2)%7]
            for d in range(2 if g.hi else 1):
                y=-.19+d*.11
                if (i+k)%3: g.box(.074,.030,.145,(x,y,z+.006),base=True,r=(0,0,g.rnd(-5,5)),m='gloss',c=c,b=.010); g.box(.055,.032,.04,(x,y,z+.065),base=True,m='gloss',c=C[(i+k+3)%7],b=.002)
                else: g.lathe([(0,0),(.028,0),(.030,.01),(.030,.115),(.024,.13),(0,.13)],(x,y,z+.006),m='gloss',c=c,seg=16)
    g.quad(.58,1.28,(0,0,1,1),(-.11,-.325,1.12),m='glass',c=(.92,.97,.97,.05)); g.box(.50,.02,.16,(-.11,-.332,.25),m='plastic',c=RUB,b=.01); g.box(.15,.012,.09,(.31,-.334,1.38),m='plastic',c=RUB,b=.004); g.quad(.13,.07,ART('phone'),(.31,-.3405,1.38),m='screen'); [g.box(.026,.010,.020,(.275+.035*(i%3),-.335,1.27-.032*(i//3)),m='metal',c='#c9ccd0',b=.003) for i in range(12)]; g.box(.10,.016,.10,(.31,-.334,1.05),m='metal',c='#9a9ea2',b=.004); g.text('SNACKS OF LAST RESORT',.034,.002,'figx',at=(-.02,-.3525,1.80),r=(90,0,0),m='soft',c='#ffe0a0')
@model('oak_barrel','oakBarrels',seed=14,note='oak barrel, 0.95 m, iron hoops')
def obr(g): R=lambda z:.295+.075*math.sin(pi*z/.95); n=22; g.grid(lambda u,v:((R(.95*v)*(1-.010*(abs(((u*n)%1)-.5)*2>.86)))*math.cos(u*tau),(R(.95*v)*(1-.010*(abs(((u*n)%1)-.5)*2>.86)))*math.sin(u*tau),.95*v),n*(6 if g.hi else 3),10,wu=True,uv=lambda u,v:(v*.95,u*2.1),m='wood',c=lambda x,y,z:('#8a6238','#7d5630','#97704a')[int((math.atan2(y,x)/tau)%1*n)%3],a=50); [g.lathe([(R(z-.022)+.001,z-.022),(R(z-.022)+.005,z-.021),(R(z+.022)+.005,z+.021),(R(z+.022)+.001,z+.022)],m='metal',c='#4a4846',seg=44) for z in(.05,.24,.71,.90)]; g.lathe([(.285,.935),(0,.935)][::1],m='wood',c='#8a6238',seg=40); g.lathe([(.296,.95),(.285,.935)][::1],m='wood',c='#7d5630',seg=40)
@model('linen_cart','linenCart, hotelTrolley',seed=15,note='housekeeping cart, 1.4 m long, loaded')
def lc(g):
    W,D,H=1.25,.52,1.05; [g.box(W,D,.02,(0,0,z),m='plastic',c='#8d8f8c',b=.004) for z in(.16,.48,.78,1.07)]; [g.box(.03,D,H-.02,(s*W/2,0,.14),base=True,m='plastic',c='#5d6360',b=.006) for s in(-1,0,1)]; g.box(W,.012,H-.05,(0,D/2,.15),base=True,m='plastic',c='#5d6360',b=0); [g.cyl(.06,.035,(x*.52,y*.18,.06),ax='x',m='rubber',c='#2a2a2b',seg=18) for x in(-1,1) for y in(-1,1)]
    for k,z in enumerate((.17,.49,.79)):
        for q in(-1,1):
            for i in range(2): x=q*.32-.15+.30*i; n=(4,5,3)[(k+i)%3]; [g.box(.26,.40,.052,(x+g.rnd(-.008,.008),-.03,z+.050*j),base=True,m='boucle',c='#f0ece2',b=.022,seg=3) for j in range(n)]
    g.grid(lambda u,v:(W/2+.17+.17*math.cos(u*tau)*(1-.12*v),.21*math.sin(u*tau)*(1-.12*v),.98-.72*v+.01*math.sin(u*30)),28,5,wu=True,m='linen',c='#7d8f94',a=80,back=.006,flip=True); g.ring(.17,.010,(W/2+.17,0,.985),m='metal',c='#b8bcc0',seg=30,k=(1,1.24,1)); g.box(.30,.20,.18,(-.40,0,1.08),base=True,m='plastic',c='#e0dccf',b=.015); [g.lathe([(0,0),(.026,0),(.028,.01),(.028,.13),(.012,.16),(.012,.19),(0,.19)],(.05+.09*i,.05*(i%2),1.08),m='plastic',c=c,seg=14) for i,c in enumerate(('#d8621a','#2f7a9a','#e8e2d0','#2f8a46'))]
@model('champagne_tower','champagneTower',seed=16,note='tower of coupes on a round table, 1.7 m')
def ct(g):
    def coupe(at,fill): 
        with g.at(*at): g.lathe([(0,0),(.034,0),(.034,.003),(.004,.008),(.004,.075),(.03,.09),(.048,.115),(.0465,.115),(.028,.092),(0,.080)],m='glass',c=(.95,.97,.95,.07),seg=16 if g.hi else 9,a=70); g.lathe([(0,.081),(.028,.093),(.041,.106),(0,.106)],m='glass',c=(.95,.78,.35,.55),seg=14 if g.hi else 8)
    n=64; cloth=lambda u,v:((.55*min(1,v*2)+.03*max(0,v-.5)*2+.03*math.sin(u*tau*12)*max(0,2*v-1))*math.cos(u*tau),(.55*min(1,v*2)+.03*max(0,v-.5)*2+.03*math.sin(u*tau*12)*max(0,2*v-1))*math.sin(u*tau),.80-.76*max(0,2*v-1)); g.grid(cloth,n,12,wu=True,m='linen',c='#f3efe5',a=80,flip=True)
    z=.80
    for k in(5,4,3,2,1):
        for i in range(k):
            for j in range(k-i): coupe((.094*(i+j/2-(k-1)/2),.0815*(j-(k-1)/3),z),1)
        z+=.1165
@model('upright_piano','uprightPiano',seed=17,note='walnut upright piano with stool, 1.5 m wide')
def up_(g):
    c='#3a2114'; g.box(1.48,.28,1.22,(0,.16,0),base=True,m='dark',c=c,b=.008); g.box(1.52,.34,.03,(0,.15,1.22),base=True,m='dark',c=c,b=.008); [g.box(.05,.62,.62,(s*.735,-.02,0),base=True,m='dark',c=c,b=.01) for s in(-1,1)]; g.box(1.44,.36,.05,(0,-.16,.61),base=True,m='dark',c=c,b=.006); [g.box(.13,.34,.10,(s*.67,-.17,.66),base=True,m='dark',c=c,b=.012) for s in(-1,1)]; g.box(1.30,.02,.38,(0,.012,.78),base=True,m='dark',c='#5d3c26',b=.006); g.box(1.38,.02,.42,(0,.012,.12),base=True,m='dark',c='#5d3c26',b=.006); kw=1.21/52
    for i in range(52): g.box(kw-.0012,.145,.018,(-.605+kw*(i+.5),-.265,.665),base=True,m='gloss',c='#f1ede1',b=.0015 if g.hi else 0,seg=1)
    [g.box(.012,.09,.012,(-.605+kw*(i+1),-.235,.683),base=True,m='gloss',c='#0c0c0d',b=.002 if g.hi else 0,seg=1) for i in range(51) if (i%7) not in(1,4)]; g.box(.52,.012,.02,(0,-.03,.92),m='dark',c=c,b=.002); [g.quad(.20,.27,ART('paper1'),(s*.105,-.028,1.05),(80,0,0),m='print') for s in(-1,1)]; [g.box(.05,.13,.012,(-.08+.08*i,-.06,.05),m='metal',c=GOLD,b=.005) for i in range(3)]
    with g.at(0,-.80,0): g.lathe([(0,0),(.20,.0),(.20,.03),(.04,.07),(.03,.10),(.03,.44),(.12,.46),(0,.46)],m='dark',c=c,seg=24,a=45); g.lathe([(0,.46),(.17,.46),(.185,.49),(.17,.53),(0,.545)],m='leather',c='#4a1418',seg=32,a=70)
@model('safe','ledgerSafe',seed=18,note='old steel safe, 1.2 m, brass wheel')
def sf(g):
    c='#1c2b26'; g.box(.80,.70,1.08,(0,.04,.08),base=True,m='paint',c=c,b=.02,seg=3); g.box(.68,.05,.94,(0,-.325,.15),base=True,m='paint',c=c,b=.012); [g.lathe([(0,0),(.05,0),(.05,.03),(0,.03)],(x*.33,y*.27+.04,0),m='metal',c='#4a4a48',seg=16) or g.box(.09,.09,.06,(x*.33,y*.27+.04,.025),base=True,m='metal',c='#4a4a48',b=.01) for x in(-1,1) for y in(-1,1)]; [g.cyl(.022,.13,(-.362,-.33,z),m='metal',c=GOLD,seg=12) for z in(.32,.92)]
    g.ring(.095,.010,(.14,-.42,.62),ax='y',m='chrome',c=GOLD,seg=32); [g.tube([(.14,-.42,.62),(.14+.125*math.cos(a),-.42,.62+.125*math.sin(a))],[.010,.008],'chrome',GOLD,seg=8) or g.ball(.014,(.14+.13*math.cos(a),-.42,.62+.13*math.sin(a)),10,m='chrome',c=GOLD) for a in np.arange(5)*tau/5]; g.cyl(.022,.08,(.14,-.385,.62),ax='y',m='metal',c=GOLD,seg=14); g.lathe([(0,0),(.045,0),(.045,.012),(.030,.016),(.028,.03),(0,.032)],(-.10,-.35,.62),r=(90,0,0),m='chrome',c=CHR,seg=26,a=30); P=[(-.30,.20),(.30,.20),(.30,1.04),(-.30,1.04)]; g.tube([(x,-.3515,z) for x,z in P],.0025,'metal',GOLD,n=4,closed=True,seg=4) if False else None; [g.box(w,.002,h,(x,-.351,z),m='metal',c=GOLD,b=0) for w,h,x,z in((.60,.005,0,.19),(.60,.005,0,1.05),(.005,.86,-.30,.62),(.005,.86,.30,.62))]; g.text('NOT YOURS',.07,.002,'marc',at=(0,-.3515,.93),r=(90,0,0),m='metal',c=GOLD)
