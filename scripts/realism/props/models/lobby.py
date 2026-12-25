"""the registration lobby and what hotels are full of"""
from reg import model
from kit import *
import plants
from cars import RUB,CHR
BR='#b98d4a'; GOLD='#c79a4e'; WAL='#4a2f1f'; CREAM='#d9cdb8'
def foot(g,at,h=.10,r=.022,c=BR): g.lathe([(0,0),(r*.7,0),(r*.75,.012),(r*.62,.02),(r,h-.006),(r,h),(0,h)],at,m='metal',c=c,seg=12)
def arm(g,x,s,w,d,h0,h,m,c,pipe):
    """an upholstered arm with a rolled top, w thick"""
    P=[(-w/2,0),(w/2,0),(w/2,h-h0-w*.42)]+[(w*.56*math.cos(a),h-h0-w*.42+w*.44*math.sin(a)) for a in np.linspace(.0,pi,9)]+[(-w/2,h-h0-w*.42)]
    g.loft([[(x+px*k,y,h0+pz*(1 if k==1 else .985)+.0) for px,pz in P] for y,k in((-d/2,.90),(-d/2+.012,1),(-d/2+.05,1),(d/2-.05,1),(d/2,.94))],m=m,c=c,a=50); 
    if g.hi: g.tube([(x+px*1.0,-d/2+.004,h0+pz) for px,pz in P[2:-1]],.0055,m,pipe,n=26,seg=6)
def seating(g,W,n,m='linen',c=CREAM,pipe='#8a7352',D=.92,H=.84,sit=.44,cush=None,pil=(),wood='#33231a',tuft=False):
    aw=.17; g.box(W-.02,D-.06,.17,(0,.0,.20),m=m,c=c,b=.03,seg=3); g.box(W-.05,D-.10,.035,(0,0,.105),m='dark',c=wood,b=.006)
    for x in(-1,1):
        for y in(-1,1): foot(g,(x*(W/2-.09),y*(D/2-.10),0),.095,.024)
        arm(g,x*(W/2-aw/2),x,aw,D-.05,.12,.63,m,c,pipe)
    iw=W-2*aw; g.box(iw+.04,.20,H-.26,(0,D/2-.13,.24),base=True,r=(-7,0,0),m=m,c=c,b=.07,seg=4); w=iw/n
    for i in range(n):
        x=-iw/2+w*(i+.5); cc=cush or c; g.cushion(w-.008,D-.27,.17,(x,-.075,sit-.17),m=m,c=cc,puff=.24,corner=.10,pipe=pipe,sag=.012)
        with g.at(x,D/2-.245,sit-.01,r=(80,0,0)): g.cushion(w-.012,.42,.17,(0,.20,-.0),m=m,c=cc,puff=.42,corner=.15,pipe=pipe)
        if tuft and g.hi:
            for a in(-.25,.25):
                for b_ in(.14,.28): g.ball(.012,(x+a*w,D/2-.345-.07*0,sit+b_),8,m=m,c=pipe)
    for x,y,col,mm,rt in pil:
        with g.at(x,y-.16,sit+.01,r=(66,rt,rt*.4)): g.cushion(.42,.42,.15,(0,.21,-.02),m=mm,c=col,puff=.75,corner=.10,pipe=col)
@model('sofa_2','hotelSofa, sofas',tint='p_linen',note='two-seat sofa, 2.4 m, linen with piping, brass feet')
def sofa2(g): seating(g,2.4,2,pil=((-.78,.10,'#1f4a4d','velvet',-9),(.80,.09,'#a4793a','velvet',10)))
@model('sofa_3','sofas',tint='p_velvet',note='three-seat sofa in velvet, 2.7 m')
def sofa3(g): seating(g,2.7,3,m='velvet',c='#22464a',pipe='#14292c',cush='#26494d',pil=((-.95,.10,CREAM,'boucle',-9),(.95,.10,'#a4793a','velvet',12)))
@model('sofa_leather','sofas club',tint='p_leather',note='two-seat leather sofa, 1.9 m, buttoned')
def sofal(g): seating(g,1.9,2,m='leather',c='#5a2f1c',pipe='#3a1d11',tuft=True)
@model('lounge_chair','hotelChair, armchair',tint='p_velvet',note='tub chair, 0.8 m, velvet shell, brass ring')
def lounge(g):
    m,c='velvet','#2a5054'
    def shell(o,top):
        def f(u,v):
            a=(-1+2*u)*math.radians(128); k=math.cos(a*.5); r=.37+o+.02*v; h=.20+(.36+.27*max(0,math.cos(a*.62))**2.2)*v; return ((r+.02)*math.sin(a),r*math.cos(a)*.98,h)
        return f
    n=30; A=shell(.0,0); B=shell(-.085,0)
    def sk(u,v):  # outer up, round the top, inner down
        q=v*3
        if q<1.2: x=A(u,q/1.2)
        elif q<1.8: t=(q-1.2)/.6*pi; p1,p2=np.array(A(u,1)),np.array(B(u,1)); m_=(p1+p2)/2; x=m_+(p1-m_)*math.cos(t)+np.array([0,0,.042])*math.sin(t)
        else: x=B(u,1-(q-1.8)/1.2)
        return x
    g.grid(sk,n,24,m=m,c=c,a=80,flip=True)
    for e in(0,1): L=[sk(e,v) for v in np.linspace(0,1,17)]; g.loft([L[:9],L[:7:-1]],m=m,c=c,closed=False,a=60,flip=e==1) if False else g.tube([sk(e,v) for v in np.linspace(.0,.98,16)],.006,m,'#173235',n=26,seg=6)
    for e in(0,1):
        L=[np.array(sk(e,v)) for v in np.linspace(0,1,25)]; g.add(Part([sum(L)/len(L)]+L,[[0,i+1,i+2] for i in range(24)] if e==1 else [[0,i+2,i+1] for i in range(24)]),m,c)
    g.lathe([(0,.14),(.33,.14),(.355,.16),(.36,.28),(.34,.30),(0,.30)],m=m,c=c,seg=36,a=50); g.cushion(.58,.60,.17,(0,-.05,.27),m=m,c=c,corner=.32,puff=.3,pipe='#173235',sag=.01)
    with g.at(0,.20,.42,r=(74,0,0)): g.cushion(.44,.32,.13,(0,.15,-.05),m='boucle',c=CREAM,puff=.7,corner=.12)
    g.lathe([(.30,.10),(.345,.10),(.345,.135),(.30,.135)],m='metal',c=BR,seg=40,a=30); g.lathe([(0,.0),(.27,0),(.28,.01),(.27,.02),(.05,.03),(.04,.04),(.04,.10),(0,.10)],m='metal',c=BR,seg=36,a=30)
@model('coffee_table_round','coffeeTable',note='1.1 m, marble top on a brass drum of bars')
def ctr(g):
    g.lathe([(0,.40),(.53,.40),(.55,.41),(.552,.43),(.54,.442),(0,.442)],m='marble',c='#e8e1d4',seg=48,a=30); g.ring(.40,.012,(0,0,.388),m='metal',c=BR,seg=44); g.ring(.40,.014,(0,0,.014),m='metal',c=BR,seg=44); n=30 if g.hi else 16
    for i in range(n): a=tau*i/n; g.cyl(.006,.37,(.40*math.sin(a),.40*math.cos(a),.016),base=True,m='metal',c=BR,seg=8,b=0)
    g.lathe([(0,.012),(.36,.012),(.36,.03),(0,.03)],m='dark',c=WAL,seg=36)
    for i,(c,w,d,h,r) in enumerate((('#1f4a4d',.30,.23,.030,8),('#b9ab93',.27,.21,.026,-5))): g.box(w,d,h,(-.18,-.10,.443+i*.031),base=True,r=(0,0,r),m='linen',c=c,b=.002); g.box(w-.006,d-.004,h*.7,(-.18+.004,-.102,.443+i*.031+h*.15),base=True,r=(0,0,r),m='plain',c='#e9e2d2',b=0)
    with g.at(.20,.12,.442): g.lathe([(0,.0),(.055,0),(.07,.01),(.10,.05),(.115,.085),(.110,.085),(.095,.05),(.065,.018),(0,.016)],m='porcelain',c='#1d3a3d',seg=30); [g.ball(.026,(.045*math.cos(i*2.1),.045*math.sin(i*2.1),.045+.012*(i%2)),10,m='metal',c=('#c79a4e','#e2ddd2')[i%2]) for i in range(6)]
@model('side_table','side table',note='0.5 m, brass and marble')
def sidet(g): g.lathe([(0,.52),(.24,.52),(.25,.53),(.245,.545),(0,.545)],m='marble',c='#2b2a2c',seg=36,a=30); g.cyl(.016,.50,(0,0,.02),base=True,m='metal',c=BR,seg=12); g.lathe([(0,0),(.19,0),(.195,.01),(.17,.022),(.03,.03),(0,.03)],m='metal',c=BR,seg=32)
@model('borne','hotelBorne',tint='p_velvet',note='round upholstered seat, 2 m, with a kentia palm in the middle, 2.9 m high')
def borne(g):
    m,c='velvet','#7a2630'; g.lathe([(0,.0),(.90,0),(.90,.09),(0,.09)],m='dark',c=WAL,seg=64,a=30); g.ring(.905,.010,(0,0,.092),m='metal',c=BR,seg=60)
    g.lathe([(.42,.10),(.93,.10),(.965,.13),(.965,.30),(.99,.36),(.99,.42),(.95,.462),(.80,.478),(.50,.47),(.42,.46)],m=m,c=c,seg=72,a=60); g.ring(.985,.008,(0,0,.355),m=m,c='#d0ab66',seg=72,tube=6)
    n=16
    def back(u,v):
        a=u*tau; q=.5+.5*math.cos(a*n); r=.55-.16*v+(.035*(1-q)**.5*0+.030*q)*math.sin(pi*min(1,v*1.02))**.5+.05*math.sin(v*pi)**2*.4; return (r*math.sin(a),-r*math.cos(a),.455+.47*v)
    g.grid(back,n*6 if g.hi else n*4,10,wu=True,m=m,c=c,a=80,lo=1. if False else .5); g.lathe([(.44,.885),(.44,.93),(.41,.965),(.35,.97),(.32,.95),(.32,.90)],m='dark',c=WAL,seg=56,a=40); g.ring(.442,.008,(0,0,.905),m='metal',c=BR,seg=56)
    if g.hi:
        for i in range(n):
            for v in(.35,.7): x,y,z=back((i+.5)/n,v); g.ball(.011,(x,y,z),8,m=m,c='#5a1a22')
        for i in range(90): a=tau*i/90; g.tube([(.955*math.sin(a),-.955*math.cos(a),.125),(.958*math.sin(a),-.958*math.cos(a),.10)],.006,'velvet','#d0ab66',seg=4)
    g.lathe([(.325,.90),(0,.90)],m='gravel',c='#4a3a2c',seg=24)
    with g.at(0,0,.88): fronds(g,.05,11,1.75)
def fronds(g,z0,n,L,card_='kentia'):
    """an indoor palm's crown out of a pot"""
    plants.potpalm_crown(g,z0,n,L)
@model('luggage_cart','hotelLuggageCart',note='brass bell cart, empty, 1.15 m')
def lcart(g,load=False):
    L,W=1.10,.62; g.box(L,W,.05,(0,0,.19),base=True,m='dark',c=WAL,b=.02,seg=3); g.box(L-.05,W-.05,.012,(0,0,.238),base=True,m='carpet',c='#5b1620',b=.004); q=[(x*(L/2-.02),y*(W/2-.02),.215) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]
    g.tube([(x*L/2*k,y*W/2*j,.215) for x,y,k,j in((-1,-1,.94,1.02),(1,-1,.94,1.02),(1,-1,1.02,.92),(1,1,1.02,.92),(1,1,.94,1.02),(-1,1,.94,1.02),(-1,1,1.02,.92),(-1,-1,1.02,.92))],.016,'rubber','#6d6a64',n=48,seg=8,closed=True)
    for s in(-1,1):
        P=[(-L/2+.07,s*(W/2-.05),.24),(-L/2+.07,s*(W/2-.05),1.25),(-L/2+.13,s*(W/2-.09),1.60),(-.22,s*.10,1.82),(0,0,1.86)]
        g.tube(P,.016,'metal',GOLD,n=26,seg=10); g.tube([(-x,y,z) for x,y,z in P],.016,'metal',GOLD,n=26,seg=10)
        for t in(-1,1):
            with g.at(t*(L/2-.12),s*(W/2-.10),0): g.box(.035,.05,.05,(0,0,.15),m='metal',c='#9a9da0',b=.006); g.cyl(.075,.036,(0,.0,.076),ax='y',m='rubber',c='#2a2a2b',b=.01,seg=20); g.cyl(.04,.042,(0,0,.076),ax='y',m='metal',c='#b9bcc0',seg=16); g.box(.03,.052,.09,(.012,0,.115),m='metal',c='#9a9da0',b=.004)
    g.ball(.035,(0,0,1.90),14,m='metal',c=GOLD); g.tube([(-L/2+.07,-(W/2-.05),1.02),(-L/2+.07,W/2-.05,1.02)],.013,'metal',GOLD,seg=8); g.tube([(L/2-.07,-(W/2-.05),1.02),(L/2-.07,W/2-.05,1.02)],.013,'metal',GOLD,seg=8); g.tube([(-L/2+.16,0,1.70),(L/2-.16,0,1.70)],.012,'metal',GOLD,seg=8)
    if load: 
        with g.at(-.20,.02,.252): case(g,.62,.26,.42,'#5b3520')
        with g.at(-.20,.02,.674): case(g,.55,.24,.17,'#a27b48',flat=True)
        with g.at(.33,.0,.252,r=(0,0,90)): trolley(g,.44,.26,.66,'#23474b')
        with g.at(-.22,.0,.85): duffel(g,.52,.26,'#2b2f38')
def case(g,w,d,h,c,strap='#c8a070',flat=False):
    """a leather suitcase, standing on its long side or lying"""
    m='leather'; b=.03; g.box(w,d,h,(0,0,0),base=True,m=m,c=c,b=b,seg=3); 
    for x in(-1,1): g.box(.045,d+.008,h+.008,(x*w*.29,0,-.004),base=True,m=m,c=strap,b=.004); g.box(.055,.010,.05,(x*w*.29,-d/2-.007,h*.70),m='metal',c=GOLD,b=.004)
    if flat: g.tube([(-.07,-d/2,h*.5),(-.06,-d/2-.035,h*.5),(.06,-d/2-.035,h*.5),(.07,-d/2,h*.5)],.011,m,strap,n=14,seg=7)
    else: g.tube([(-.08,0,h),(-.07,0,h+.04),(.07,0,h+.04),(.08,0,h)],.012,m,strap,n=14,seg=7)
    for x in(-1,1):
        for z in(0,1):
            for y in(-1,1): g.box(.045,.045,.045,(x*(w/2-.018),y*(d/2-.018),.018+z*(h-.036)),m=m,c=strap,b=.014,seg=2) if g.hi else None
def trolley(g,w,d,h,c):
    """a hard shell cabin case with ribs, wheels and a pulled handle"""
    n=9; P=lambda x:(.010*(abs((x*n)%1-.5)<.33))
    g.box(w,d,h-.07,(0,0,.07),base=True,m='gloss',c=c,b=.05,seg=4)
    for i in range(7): g.box(.028,d+.012,h-.17,(-w/2+.07+i*(w-.14)/6,0,.12),base=True,m='gloss',c=c,b=.008)
    g.box(w+.006,.012,h-.064,(0,0,.067),base=True,m='plastic',c='#1a1b1d',b=.004); g.tube([(-.10,-.02,h),(-.09,-.02,h+.035),(.09,-.02,h+.035),(.10,-.02,h)],.010,'plastic','#1a1b1d',n=12,seg=7)
    for s in(-1,1): g.cyl(.008,.40,(s*.11,d/2-.05,h),base=True,m='metal',c='#c6c9cc',seg=8)
    g.box(.27,.035,.035,(0,d/2-.05,h+.40),m='plastic',c='#1a1b1d',b=.012,seg=3)
    for x in(-1,1):
        for y in(-1,1): g.cyl(.026,.02,(x*(w/2-.06),y*(d/2-.055),.026),ax='x',m='rubber',c='#161617',seg=14); g.box(.03,.03,.04,(x*(w/2-.06),y*(d/2-.055),.06),m='plastic',c='#2a2b2d',b=.006)
def duffel(g,w,d,c):
    g.lathe([(0,-w/2),(d*.40,-w/2),(d*.48,-w/2+.03),(d*.5,-w/2+.10),(d*.5,w/2-.10),(d*.48,w/2-.03),(d*.40,w/2),(0,w/2)],(0,0,d*.46),ax='x',k=(.92,1,1),m='linen',c=c,seg=26,a=60)
    for x in(-.11,.11): g.lathe([(d*.505,-.018),(d*.51,0),(d*.505,.018)],(x*w*2,0,d*.46),ax='x',k=(.92,1,1),m='leather',c='#6b4426',seg=26)
    for s in(-1,1): g.tube([(-.11*w*2,s*.05,d*.92),(-.08,s*.055,d*1.18),(.08,s*.055,d*1.18),(.11*w*2,s*.05,d*.92)],.010,'leather','#6b4426',n=16,seg=6)
    g.tube([(-w*.40,0,d*.93),(w*.40,0,d*.93)],.006,'metal','#b9bcc0',seg=5)
@model('luggage_cart_loaded','hotelLuggageCart loaded',note='the same with cases')
def lcl(g): lcart(g,True)
@model('suitcase_leather','hotelLuggage',tint='p_leather')
def sl(g): case(g,.66,.24,.46,'#6b4021')
@model('suitcase_trolley','hotelLuggage',tint='p_gloss',note='hard shell cabin case')
def st(g): trolley(g,.42,.25,.62,'#23474b')
@model('luggage_pile','luggage hill',note='seven pieces heaped, 1.9 m wide')
def pile(g):
    with g.at(-.50,.10,0,r=(0,0,6)): case(g,.80,.30,.54,'#5b3520')
    with g.at(.38,.16,0,r=(0,0,-8)): case(g,.72,.28,.48,'#7c5630')
    with g.at(-.42,.10,.55,r=(0,0,-5)): case(g,.66,.32,.20,'#23474b',strap='#b08a58',flat=True)
    with g.at(.40,.15,.49,r=(0,0,9)): case(g,.60,.30,.18,'#8d2f2c',strap='#d8b888',flat=True)
    with g.at(-.40,.08,.755,r=(0,0,12)): duffel(g,.56,.28,'#2b2f38')
    with g.at(-.05,-.32,0,r=(0,0,14)): trolley(g,.44,.26,.64,'#b0b4b8')
    with g.at(.62,-.26,0,r=(0,0,-24)): duffel(g,.58,.30,'#7a5a34')
    with g.at(.42,.15,.675,r=(0,0,0)): g.lathe([(0,0),(.17,0),(.18,.01),(.18,.13),(.185,.135),(.185,.17),(.17,.18),(0,.18)],m='leather',c='#caa26a',seg=32,a=30); g.ring(.187,.004,(0,0,.135),m='metal',c=GOLD,seg=32)
@model('stanchion','rope',note='one brass post, 1 m')
def stan(g):
    g.lathe([(0,0),(.155,0),(.16,.008),(.155,.022),(.10,.045),(.045,.062),(.028,.075),(.024,.10),(.024,.90),(.034,.905),(.036,.925),(.026,.935),(.026,.95),(.040,.965),(.044,.985),(.036,1.008),(0,1.018)],m='metal',c=GOLD,seg=28,a=50); g.ring(.036,.005,(0,0,.915),m='metal',c=GOLD,seg=20)
@model('rope_140','rope',tint='p_velvet',hang=True,note='velvet rope for a gap of 1.4 m between two posts (hooks at x -0.7 and 0.7, height 0.915)')
def rope(g):
    c='#6d1620'; f=lambda t:(-.664+1.328*t,0,.905-.25*(1-(2*t-1)**2)); g.tube([f(t) for t in np.linspace(.03,.97,15)],.019,'velvet',c,n=36,seg=10)
    for s in(-1,1): p=f(.5+s*.47); e=(s*.664,0,.915); g.tube([p,((p[0]+e[0])/2,0,(p[2]+e[2])/2+.003),e],[.024,.022,.012],'metal',GOLD,n=8,seg=10); g.ring(.013,.004,(s*.668,0,.915),ax='y',m='metal',c=GOLD,seg=12,tube=6)
@model('kentia_brass','hotel palms, parlour palm',seed=4,note='kentia palm in a fluted brass pot, 2.6 m')
def kent(g):
    n=24
    def pot(u,v): a=u*tau; r=(.20+.07*math.sin(min(1,v*1.15)*pi*.55))*(1+.018*math.cos(n*a)*(.12<v<.85)); return (r*math.sin(a),-r*math.cos(a),.03+.44*v)
    g.grid(pot,n*(4 if g.hi else 2),10,wu=True,m='metal',c=BR,a=70,lo=1.); g.ring(.268,.014,(0,0,.475),m='metal',c=BR,seg=40); g.lathe([(0,0),(.20,0),(.205,.015),(.20,.035),(0,.035)],m='metal',c=BR,seg=36); g.lathe([(.262,.45),(0,.45)],m='gravel',c='#3d3026',seg=24); g.lathe([(.262,.45),(.255,.48)],m='metal',c=BR,seg=36)
    with g.at(0,0,.42): fronds(g,.05,12,1.95)
@model('orchid_bowl','orchids',seed=6,note='white orchids in a low black bowl, 0.7 m high')
def orch(g):
    g.lathe([(0,0),(.09,0),(.10,.012),(.17,.07),(.19,.13),(.182,.13),(.16,.075),(.10,.10),(0,.105)],m='porcelain',c='#17191b',seg=40); plants.orchids(g,5 if g.hi else 4,.10)
@model('flower_urn','flower arrangement',seed=7,note='tall arrangement in a stone urn, 1.7 m')
def furn(g):
    g.box(.42,.42,.10,base=True,m='marble',c='#d8d0c2',b=.008); g.lathe([(0,.10),(.15,.10),(.155,.125),(.09,.15),(.065,.19),(.075,.215),(.09,.225),(.20,.36),(.245,.50),(.255,.60),(.235,.66),(.255,.69),(.29,.71),(.285,.725),(.24,.72),(.22,.70),(0,.69)],m='marble',c='#d8d0c2',seg=48,a=45)
    for s in(-1,1): g.tube([(s*.24,0,.62),(s*.33,0,.60),(s*.34,0,.48),(s*.26,0,.40),(s*.20,0,.37)],.014,'marble','#d8d0c2',n=18,seg=8)
    plants.bouquet(g,.70,.62,1.02)
@model('grand_piano','hotelPiano',note='black concert grand with bench, 2.1 m deep, keys to -Y')
def piano(g):
    c='#0c0c0d'; O=[(-.75,-.72),(.75,-.72),(.75,.10),(.73,.32),(.60,.55),(.42,.78),(.32,1.02),(.24,1.26),(.05,1.40),(-.30,1.42),(-.62,1.38),(-.75,1.22)]; o=[tuple(x) for x in np.vstack([[O[0]],[O[1]],spline(np.array([(x,y,0) for x,y in O[2:]]),40)[:,:2]])]
    ins=lambda k:[(x*k+(1-k)*-.05,y*k+(1-k)*.35) for x,y in o]
    hole=[(x,y) for x,y in ins(.955)]; hole=[(x,max(y,-.40)) for x,y in hole]; g.extrude(o,.285,holes=[hole],b=.006,at=(0,0,.69),m='gloss',c=c,a=40); g.extrude(o,.03,at=(0,0,.69),m='gloss',c=c); 
    # soundboard, iron frame, strings
    g.extrude([(x,max(y,-.40)) for x,y in ins(.95)],.01,at=(0,0,.86),m='metal',c='#b08c4c'); n=44 if g.hi else 0
    for i in range(n): t=i/(n-1); x=-.62+1.24*t; y1=np.interp(x,[-.62,-.3,.1,.3,.45,.62],[1.25,1.28,1.15,.86,.62,.36]); g.box(.0016,y1+.30,.0016,(x,(y1-.30)/2,.895),m='steel',c='#c9a878',b=0)
    for x in(-.35,.02,.36): y1=1.1 if x<.1 else .6; g.box(.03,y1+.30,.035,(x,(y1-.30)/2,.905),m='metal',c='#a8823f',b=.008)
    g.box(1.24,.10,.05,(0,-.32,.90),m='felt',c='#7a1a22',b=.01)
    # key bed
    g.box(1.50,.32,.05,(0,-.72,.65),base=True,m='gloss',c=c,b=.008); [g.box(.09,.34,.17,(s*.705,-.71,.69),base=True,m='gloss',c=c,b=.02,seg=3) for s in(-1,1)]; g.box(1.32,.02,.14,(0,-.565,.735),base=True,m='gloss',c=c,b=.004)
    kw=1.225/52
    for i in range(52): g.box(kw-.0012,.15,.02,(-.6125+kw*(i+.5),-.80,.722),m='porcelain',c='#f2ede0',b=.0015,seg=1)
    if g.hi:
        for i in range(51):
            if i%7 in(0,2,3,5,6): g.box(.0125,.095,.016,(-.6125+kw*(i+1),-.772,.739),m='gloss',c='#0a0a0b',b=.003,seg=1)
    # lid held open at the straight (left) side, prop, music desk
    with g.at(-.755,0,.978,r=(0,-38,0)): g.extrude([(x+.755,max(y,-.40)) for x,y in o],.018,b=.004,m='gloss',c=c)
    g.box(1.50,.36,.018,(0,-.40+.0,.985) if False else (0,-.54,.985),m='gloss',c=c,b=.005); g.tube([(.70,.15,.95),(.40,.15,1.84)],.008,'gloss',c,seg=8)
    with g.at(0,-.40,.995,r=(-18,0,0)): g.box(.66,.012,.22,(0,0,0),base=True,m='gloss',c=c,b=.004); [g.box(.21,.002,.28,(x,-.008,.01),base=True,m='plain',c='#efe9da',b=0,r=(0,r,0)) for x,r in((-.11,1),(.115,-1))]
    for x,y in((-.62,-.52),(.62,-.52),(-.25,1.12)): g.loft([[(x+sx*k,y+sy*k,z) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))] for z,k in((.09,.032),(.12,.034),(.30,.040),(.58,.062),(.60,.075),(.69,.075))],m='gloss',c=c,a=25); g.cyl(.032,.022,(x,y,.034),ax='x',m='metal',c=GOLD,seg=16); g.cyl(.018,.05,(x,y,.045),base=True,m='metal',c=GOLD,seg=12)
    g.box(.20,.05,.09,(0,-.42,.10),base=True,m='gloss',c=c,b=.01); [g.tube([(x,-.40,.17),(x*.8,-.36,.69)],.008,'metal',GOLD,seg=7) for x in(-.07,.07)]; [g.box(.022,.12,.010,(x,-.49,.10),m='metal',c=GOLD,b=.004) for x in(-.05,0,.05)]
    with g.at(0,-1.18,0):
        g.cushion(.74,.36,.07,(0,0,.43),m='leather',c='#141415',corner=.08,puff=.3,pipe='#141415'); g.box(.74,.35,.07,(0,0,.37),base=True,m='gloss',c=c,b=.006); [g.loft([[(x+sx*k,y+sy*k,z) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))] for z,k in((0,.016),(.37,.024))],m='gloss',c=c) for x in(-.33,.33) for y in(-.14,.14)]
@model('console_table','hotelConsole',note='1.6 m, walnut and brass, with bowl')
def console(g):
    W,D=1.6,.42; g.box(W,D,.03,(0,0,.82),base=True,m='marble',c='#e3dccf',b=.005); g.box(W-.06,D-.05,.11,(0,0,.71),base=True,m='dark',c=WAL,b=.004); [g.box(W/2-.07,.008,.085,(s*(W/4-.018),-D/2+.022,.722),base=True,m='dark',c='#56371f',b=.002) or g.ball(.012,(s*(W/4-.018),-D/2+.008,.765),10,m='metal',c=BR) for s in(-1,1)]
    for x in(-1,1):
        for y in(-1,1): g.tube([(x*(W/2-.06),y*(D/2-.06),.71),(x*(W/2-.06),y*(D/2-.06),0)],.014,'metal',BR,seg=10)
        g.tube([(x*(W/2-.06),-(D/2-.06),.14),(x*(W/2-.06),D/2-.06,.14)],.010,'metal',BR,seg=8)
    g.box(W-.12,D-.12,.015,(0,0,.135),base=True,m='marble',c='#e3dccf',b=.003)
@model('floor_lantern','arrivalLamp',note='lantern on a post, 1.7 m')
def lantern(g):
    g.lathe([(0,0),(.15,0),(.155,.012),(.14,.03),(.05,.05),(.022,.07),(.018,.10),(.016,1.18),(.03,1.20),(.05,1.215),(0,1.215)],m='metal',c=BR,seg=28); s=.115
    with g.at(0,0,1.21):
        g.box(.27,.27,.018,base=True,m='metal',c=BR,b=.004); g.box(.27,.27,.018,(0,0,.36),base=True,m='metal',c=BR,b=.004)
        for x in(-1,1):
            for y in(-1,1): g.box(.012,.012,.35,(x*s,y*s,.015),base=True,m='metal',c=BR,b=.002)
        for a in range(4):
            with g.at(r=(0,0,a*90)): g.quad(.222,.34,(0,0,1,1),(0,-s+.002,.19),m='glass',c=(1,.96,.88,.22))
        g.lathe([(.16,.378),(.06,.45),(.02,.46),(.02,.48),(0,.485)],m='metal',c=BR,seg=4,a=20,r=(0,0,45)); g.ring(.025,.005,(0,0,.505),ax='x',m='metal',c=BR,seg=14,tube=6); g.cyl(.034,.17,(0,0,.02),base=True,m='soft',c='#f6e2b8',b=.006,seg=16); g.lathe([(0,0),(.010,.012),(.008,.03),(0,.05)],(0,0,.195),m='glow',c='#ffc060',seg=10)
@model('floor_lamp','floor lamp',note='brass floor lamp with linen shade, 1.65 m')
def flamp(g): g.lathe([(0,0),(.15,0),(.155,.01),(.14,.022),(.03,.032),(.011,.045),(.011,1.42),(0,1.42)],m='metal',c=BR,seg=28); shade(g,(0,0,1.32),.23,.17,.30)
@model('table_lamp','table lamp',note='ceramic lamp with linen shade, 0.62 m')
def tlamp(g): g.lathe([(0,0),(.075,0),(.08,.01),(.07,.02),(.05,.03),(.09,.09),(.115,.16),(.10,.24),(.045,.30),(.022,.32),(.018,.36),(.010,.37),(.010,.46),(0,.46)],m='porcelain',c='#1f4a4d',seg=32,a=70); shade(g,(0,0,.38),.19,.14,.24)
def shade(g,at,r0,r1,h):
    """a lit linen shade: outside glows softly, open above and below"""
    with g.at(*at):
        g.lathe([(r0,0),(r1,h)],m='soft',c='#e2bd86',seg=40,a=80); g.lathe([(r1-.002,h),(r0-.002,0)],m='soft',c='#fff0cf',seg=40,a=80); g.ring(r0,.0035,m='metal',c=BR,seg=40,tube=5); g.ring(r1,.0035,(0,0,h),m='metal',c=BR,seg=40,tube=5); g.ball(.035,(0,0,h*.5),12,m='glow',c='#ffd9a0')
        for a in range(3): t=a*tau/3; g.tube([(0,0,h-.02),((r1-.003)*math.cos(t),(r1-.003)*math.sin(t),h-.005)],.0025,'metal',BR,seg=4)
@model('tea_urn','hotelTeaBar',note='glass urn with tap on a brass stand, 0.62 m')
def turn(g,fill='#b4551c'):
    for i in range(3): a=tau*i/3+.5; g.tube([(.10*math.cos(a),.10*math.sin(a),0),(.105*math.cos(a),.105*math.sin(a),.16)],.007,'metal',BR,seg=7)
    g.ring(.11,.007,(0,0,.16),m='metal',c=BR,seg=28); g.lathe([(0,.168),(.10,.168),(.105,.18),(.105,.40)],m='plain',c=fill,seg=32); g.lathe([(0,.40),(.105,.40)][::-1],m='plain',c='#c8702c',seg=32); g.lathe([(0,.160),(.112,.160),(.115,.17),(.115,.50),(.10,.525)],m='glass',c=(.95,.97,.96,.10),seg=32); g.lathe([(.108,.52),(.112,.535),(.06,.56),(.016,.57),(.016,.585),(.024,.60),(0,.62)],m='metal',c=BR,seg=28)
    g.tube([(0,-.11,.205),(0,-.16,.205),(0,-.175,.185),(0,-.175,.165)],.010,'metal',BR,n=10,seg=8); g.box(.045,.012,.012,(0,-.15,.225),m='metal',c=BR,b=.004)
    for i in range(4): a=i*1.7; g.lathe([(0,-.004),(.034,-.004),(.034,.004),(0,.004)],(.05*math.cos(a),.05*math.sin(a),.385),r=(25+20*i,10*i,0),m='plain',c='#e8b832',seg=14)
@model('glass_tumblers','hotelTeaBar',note='tray of nine tumblers')
def tumb(g):
    g.box(.42,.30,.012,base=True,m='metal',c=BR,b=.004)
    for i in range(12): tumbler(g,(-.15+.10*(i%4),-.09+.09*(i//4),.013))
def tumbler(g,at,r=.034,h=.095): g.lathe([(0,0),(r*.86,0),(r,h),(r-.002,h),(r*.84,.010),(0,.010)],at,m='glass',c=(.92,.96,.96,.10),seg=18)
@model('wedding_arch','wedding arch',seed=9,note='arch with roses and greenery, 2.6 m wide, 2.6 high')
def warch(g):
    P=[(-1.15,0,0),(-1.15,0,1.45)]+[(-1.15*math.cos(a),0,1.45+1.05*math.sin(a)) for a in np.linspace(.2,pi-.2,11)]+[(1.15,0,1.45),(1.15,0,0)]
    for y in(-.18,.18): g.tube([(x,y,z) for x,_,z in P],.016,'paint','#e9e4d8',n=60,seg=8)
    for q in np.linspace(0,1,14): c=spline(np.array(P),101)[int(q*100)]; g.tube([c+[0,-.18,0],c+[0,.18,0]],.008,'paint','#e9e4d8',seg=6)
    plants.garland(g,[(x,0,z) for x,_,z in P],.24,1.); 
    for s in(-1,1): g.box(.30,.55,.05,(s*1.15,0,0),base=True,m='paint',c='#e9e4d8',b=.01)
@model('balloon_bunch','balloons',seed=3,note='seven balloons on ribbons, 2.4 m',hang=False)
def ball(g):
    g.lathe([(0,0),(.06,0),(.065,.03),(.03,.06),(0,.065)],m='metal',c=GOLD,seg=16); C=('#c79a4e','#e8e0d0','#1f4a4d','#e8e0d0','#a4393f','#c79a4e','#e8e0d0')
    for i in range(7):
        a=i*2.399; r=.10+.075*i**.7; z=2.25-.13*(i%3)-.10*(i>3); x,y=r*math.cos(a),r*math.sin(a); g.lathe([(.0,-.185),(.012,-.18),(.007,-.165),(.045,-.135),(.105,-.06),(.128,.02),(.118,.085),(.075,.13),(.03,.146),(0,.148)],(x,y,z),m='gloss' if i%3 else 'metal',c=C[i],seg=24,smooth=18,a=80); g.tube([(0,0,.06),(x*.25,y*.25,.9),(x*.8,y*.8,z-.6),(x,y,z-.18)],.0022,'linen','#e8e0d0',n=12,seg=4)
@model('notice_stand','hotelStaffBoard, easel sign',note='programme board on a brass stand, 1.6 m')
def nst(g):
    g.lathe([(0,0),(.20,0),(.205,.01),(.19,.022),(.03,.035),(.016,.05),(.016,.80),(0,.80)],m='metal',c=BR,seg=30)
    with g.at(0,-.01,.76,r=(-6,0,0)): g.box(.64,.028,.84,base=True,m='metal',c=BR,b=.006); g.quad(.60,.80,ART('notice'),(0,-.0148,.42),m='print')
@model('monitor','hotelDesk computer, arrivalScreen',note='24 inch desk screen, picture to -Y')
def moni(g):
    g.box(.55,.022,.335,(0,0,.17),base=True,m='plastic',c='#121314',b=.006); g.quad(.532,.300,ART('desk_screen'),(0,-.0118,.342),m='screen'); g.box(.30,.03,.20,(0,.022,.24),base=True,m='plastic',c='#1b1c1e',b=.012); g.box(.05,.02,.24,(0,.04,.01),base=True,m='metal',c='#9fa3a7',b=.006); g.box(.24,.18,.012,(0,.03,0),base=True,m='metal',c='#9fa3a7',b=.005)
@model('keyboard','hotelDesk',note='keyboard and mouse')
def kb(g):
    g.box(.44,.13,.014,base=True,m='plastic',c='#1b1c1e',b=.004); g.box(.42,.112,.006,(0,.002,.013),base=True,m='plastic',c='#2a2c2e',b=.0) if g.lo else [g.box(.0245,.019,.007,(-.195+.0279*i,-.044+.022*j_,.013),base=True,m='plastic',c='#26282a',b=.002,seg=1) for i in range(15) for j_ in range(5)]
    g.lathe([(0,0),(.030,0),(.034,.012),(.028,.028),(0,.036)],(.30,0,0),k=(1,1.6,1),m='plastic',c='#1b1c1e',seg=20)
@model('phone','hotelPhone',note='desk phone')
def ph(g):
    with g.at(0,0,.012,r=(14,0,0)): g.box(.20,.20,.035,(0,.0,.02),m='plastic',c='#17181a',b=.01,seg=3); g.quad(.075,.052,ART('phone'),(.045,.055,.0385),(0,0,0),m='screen'); [g.box(.018,.013,.006,(.016+.024*i,-.055+.021*j_,.039),m='plastic',c='#4a4d50',b=.002,seg=1) for i in range(3) for j_ in range(4)]; g.tube([(-.062,-.085,.055),(-.062,-.05,.068),(-.062,.05,.068),(-.062,.085,.055)],[.022,.015,.015,.022],'plastic','#17181a',n=14,seg=10)
    g.tube([(-.07,-.09,.03),(-.12,-.11,.006),(-.13,.0,.006),(-.10,.09,.02)],.004,'plastic','#17181a',n=16,seg=5)
@model('desk_bell','hotelBell',note='brass counter bell')
def dbell(g): g.lathe([(0,0),(.042,0),(.044,.008),(.040,.014),(0,.014)],m='dark',c=WAL,seg=28); g.lathe([(.040,.018),(.042,.020),(.040,.034),(.028,.050),(.008,.058),(0,.058)],m='chrome',c='#e0b45c',seg=32,a=75); g.cyl(.004,.02,(0,0,.056),base=True,m='chrome',c='#e0b45c',seg=8); g.ball(.007,(0,0,.078),10,m='chrome',c='#e0b45c')
@model('gilt_lion','hotelLion',seed=2,patina=.72,note='seated lion in gilt bronze, 1.9 m, for a plinth of 1.4 m')
def lion(g):
    c='#e0c48c'; dk='#8a6c3c'; n0=len(g.parts); K=dict(m='metal',a=80); lo=g.lo; g.lo=False
    E=lambda p,r,rt=(0,0,0):g.lathe([(math.sin(t),-math.cos(t)) for t in np.linspace(0,pi,13)],p,r=rt,k=r,seg=22,**K); T=lambda P,r,n=14:g.tube(P,r,**K,n=n,seg=14)
    E((0,.40,.44),(.37,.44,.42)); E((0,.12,.76),(.31,.36,.54),(30,0,0)); E((0,-.13,1.02),(.28,.27,.38),(12,0,0)); E((0,-.24,.84),(.20,.18,.30))
    for s in(-1,1):
        E((s*.27,.30,.30),(.19,.38,.30)); E((s*.33,.14,.36),(.12,.24,.22),(-25,0,0)); T([(s*.33,.34,.10),(s*.36,.0,.085),(s*.36,-.22,.075)],[.12,.10,.085]); E((s*.36,-.30,.075),(.105,.16,.078)); E((s*.24,-.10,.98),(.13,.17,.27),(10,0,0))
        T([(s*.235,-.18,.98),(s*.235,-.31,.70),(s*.225,-.33,.42),(s*.225,-.36,.12)],[.145,.118,.090,.092],18); E((s*.225,-.43,.08),(.115,.165,.085)); E((s*.225,-.335,.44),(.095,.09,.08))
        for i in range(4): x=-.072+.048*i; E((s*.225+x,-.565+.02*abs(i-1.5),.060),(.034,.055,.045)); E((s*.36+x*.9,-.43+.02*abs(i-1.5),.055),(.031,.05,.042))
    # the head: skull, long muzzle, chin, cheeks, brows
    hy,hz=-.42,1.47; E((0,hy,hz+.02),(.205,.24,.22)); E((0,hy-.17,hz-.075),(.115,.165,.095)); E((0,hy-.24,hz-.055),(.085,.085,.060)); E((0,hy-.19,hz-.165),(.080,.10,.050)); T([(0,hy-.05,hz+.17),(0,hy-.17,hz+.055),(0,hy-.29,hz-.015)],[.075,.058,.050]); E((0,hy-.305,hz-.025),(.052,.030,.030))
    for s in(-1,1): E((s*.052,hy-.265,hz-.105),(.060,.070,.048)); E((s*.135,hy-.11,hz-.04),(.070,.10,.085)); T([(s*.03,hy-.205,hz+.075),(s*.085,hy-.215,hz+.100),(s*.150,hy-.150,hz+.085)],[.022,.032,.020],8); E((s*.20,hy+.09,hz+.19),(.062,.035,.070),(0,s*25,0))
    # the mane: a full ruff with locks lying on it
    MC=np.array([0,-.20,1.36]); MR=np.array([.375,.33,.46]); E(tuple(MC+[0,.05,-.02]),tuple(MR*.86)); E((0,-.02,1.10),(.33,.27,.36)); R=np.random.default_rng(5)
    for k,(t0,t1,n) in enumerate(((52,92,17),(72,118,21),(96,142,21),(118,165,15))):
        for i in range(n):
            a=tau*(i+.5*(k%2))/n+R.uniform(-.06,.06); w=R.uniform(.040,.052); b=R.uniform(-.16,.16); P=[]
            for j_ in range(6):
                t=math.radians(t0+(t1-t0)*j_/5*R.uniform(.96,1.04)); aa=a+b*math.sin(j_*1.25); q=np.array([math.sin(t)*math.sin(aa),-math.cos(t),math.sin(t)*math.cos(aa)]); hang=-.10*(j_/5)**2*(1 if k else .4); P.append(MC+q*MR*(.99+.055*math.sin(j_/5*pi)-.03*(j_==5))+[0,0,hang])
            T(P,[w*.75,w,w*.95,w*.7,.012],12)
    for i in range(16):   # chest
        x=R.uniform(-.2,.2); z=R.uniform(.80,1.10); y=-.42-.02*0+.75*x*x; T([(x,y+.02,z+.12),(x+.02,y-.015,z),(x-.01,y+.01,z-.13)],[.03,.044,.010],7)
    T([(.05,.78,.16),(.32,.88,.10),(.52,.62,.075),(.56,.28,.07),(.52,.06,.08)],[.05,.045,.038,.035,.035],20); E((.515,-.03,.085),(.075,.13,.072))
    g.lo=lo; parts=g.parts[n0:]; o=g.sculpt(parts,.0125,2,15000,'metal',lambda x,y,z:c)
    for s in(-1,1): E2=g.lathe([(math.sin(t),-math.cos(t)) for t in np.linspace(0,pi,9)],(s*.086,hy-.183,hz+.052),k=(.026,.020,.018),seg=14,m='gloss',c='#1a1208',a=80)
    E3=g.lathe([(math.sin(t),-math.cos(t)) for t in np.linspace(0,pi,9)],(0,hy-.318,hz-.018),k=(.036,.022,.020),seg=14,m='metal',c=dk,a=80); g.box(1.12,1.62,.06,(0,.14,-.055),base=True,m='metal',c='#b0925c',b=.012)
