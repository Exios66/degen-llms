"""street, second part: what stands and rolls on the Boulevard"""
from reg import model
from kit import *
from cars import wheel,RUB,CHR,mirrorhouse
DK='#24272a'
@model('news_rack','newsRacks',out=True,note='four boxes in a row, 1.9 m')
def racks(g):
    for i,c in enumerate(('#7c1f22','#1f4a66','#2c5a3a','#b98a2a')):
        with g.at(-.72+i*.48,0,0,r=(0,0,g.rnd(-2.5,2.5))):
            g.box(.36,.34,.05,(0,.02,.0),base=True,m='concrete',c='#8f8c86',b=.008); g.box(.07,.07,.42,(0,.02,.04),base=True,m='paint',c=DK,b=.01)
            g.loft([[(x*.21,y,z) for x,y,z in((-1,-.20,.45),(1,-.20,.45),(1,.20,.45),(-1,.20,.45))],[(x*.21,y,z) for x,y,z in((-1,-.20,1.00),(1,-.20,1.00),(1,.20,1.06),(-1,.20,1.06))],[(x*.21,y,z) for x,y,z in((-1,-.08,1.17),(1,-.08,1.17),(1,.20,1.17),(-1,.20,1.17))]],m='gloss',c=c,a=20)
            g.box(.36,.012,.40,(0,-.204,.74),m='gloss',c=c,b=.006); g.box(.30,.008,.30,(0,-.210,.77),m='plastic',c='#0b0c0d',b=.003); g.quad(.225,.285,ART(f'paper{i+1}'),(0,-.2155,.77),m='print')
            for s in(-1,1): g.box(.018,.012,.32,(s*.155,-.214,.77),m='metal',c='#b8bcc0',b=.003)
            for s in(-1,1): g.box(.32,.012,.018,(0,-.214,.77+s*.155),m='metal',c='#b8bcc0',b=.003)
            g.tube([(-.07,-.205,.585),(-.07,-.24,.585),(.07,-.24,.585),(.07,-.205,.585)],.006,'chrome',CHR,n=14,seg=6); g.box(.09,.02,.055,(.11,-.208,.50),m='metal',c='#9a9ea2',b=.004); g.quad(.32,.12,ART(f'paper{i+1}'),(0,-.143,1.088),(45,0,0),m='print')
@model('hydrant','',out=True,note='fire hydrant, 0.8 m')
def hydrant(g):
    c='#8a1f1a'; g.lathe([(0,0),(.17,0),(.17,.03),(.12,.035),(.105,.05),(.10,.42),(.125,.43),(.125,.455),(.105,.46),(.105,.56),(.13,.57),(.13,.60),(.11,.605),(.10,.66),(.06,.71),(.035,.725),(.035,.77),(0,.77)],m='gloss',c=c,seg=24,a=30)
    for r,x in((-90,0),(90,0)): 
        with g.at(0,0,.50,r=(0,r,0)): g.lathe([(.055,.08),(.055,.135),(.07,.137),(.07,.17),(.045,.185),(.02,.187),(.02,.21),(0,.21)],m='gloss',c='#c9ccd0',seg=16,a=30)
    with g.at(0,0,.47,r=(90,0,0)): g.lathe([(.06,.08),(.06,.125),(.076,.127),(.076,.155),(.05,.172),(.02,.174),(.02,.20),(0,.20)],m='gloss',c='#c9ccd0',seg=20,a=30)
    for i in range(6): a=i*60; g.cyl(.011,.02,(.145*math.sin(math.radians(a)),.145*math.cos(math.radians(a)),.037),m='metal',c='#6d5a4a',seg=6)
@model('hotdog_cart','stripCart',out=True,note='hot dog cart with its own parasol, 1.9 m long')
def cart(g):
    st='#c6c9cc'; W,D=1.70,.74
    g.box(W,D,.56,(0,0,.42),base=True,m='steel',c=st,b=.012,seg=2); g.box(W+.05,D+.06,.028,(0,0,.98),base=True,m='metal',c=st,b=.008)
    g.box(W-.16,.008,.44,(0,-D/2-.003,.48),base=True,m='gloss',c='#8e1f1c',b=.003); g.quad(.58,.40,ART('dog_side'),(-.46,-D/2-.0085,.70)); g.quad(.50,.375,ART('dog_menu'),(.52,-D/2-.0085,.70))
    for x in(-.12,.20): g.box(.006,.014,.44,(x,-D/2-.004,.48),base=True,m='metal',c=st,b=0)
    # lids over the hot wells, burner knobs, condiments
    for i in range(3):
        with g.at(-.56+i*.40,.06,1.008): g.box(.36,.46,.016,(0,0,0),base=True,m='metal',c=st,b=.005); g.grid(lambda u,v:((u-.5)*.33,(v-.5)*.43,.016+.075*(1-abs(2*u-1)**4)*(1-abs(2*v-1)**6)),10,8,m='metal',c=st) if i!=1 else [g.tube([(-.13+.04*k,-.18,.026),(-.13+.04*k+.004,0,.030),(-.13+.04*k,.18,.026)],[.010,.016,.016,.010],'skin','#8e3a20',n=8,seg=8) for k in range(7)]; g.box(.11,.018,.018,(0,-.2,.085),m='plastic',c=RUB,b=.006) if i!=1 else None
    for i,c in enumerate(('#b3211a','#d9a514','#5d7f2b')):
        with g.at(.60+i*.085,-.20,1.008): g.lathe([(0,0),(.030,0),(.032,.01),(.032,.13),(.026,.15),(.012,.158),(.005,.20),(0,.20)],m='plastic',c=c,seg=14)
    g.box(.26,.20,.13,(.68,.12,1.008),base=True,m='steel',c=st,b=.006); g.box(.22,.16,.05,(.68,.12,1.11),base=True,m='linen',c='#f2efe8',b=.01)
    # glass guard
    for x in(-.80,.42): g.tube([(x,-.30,1.0),(x,-.30,1.30),(x,-.20,1.40)],.009,'chrome',CHR,n=10,seg=6)
    g.quad(1.22,.27,(0,0,1,1),(-.19,-.30,1.165),m='glass',c=(.9,.95,.95,.08)); g.quad(1.22,.15,(0,0,1,1),(-.19,-.25,1.355),(45,0,0),m='glass',c=(.9,.95,.95,.08)); g.tube([(-.80,-.30,1.30),(.42,-.30,1.30)],.006,'chrome',CHR,seg=6)
    for x in(-.52,.52):
        for s in(-1,1): wheel(g,(x,s*(D/2+.02),.24),.24,.07,1,'multi',None,'#c9ccd0') if False else None
    for s in(-1,1):
        with g.at(.42,s*(D/2+.045),.26,r=(0,0,90)): wheel(g,(0,0,0),.26,.06,-s,'multi',None,'#c4c8cc')
    g.cyl(.018,D+.1,(.42,0,.26),ax='y',m='metal',c='#777'); [g.box(.045,.045,.42,(-.72,s*.28,0),base=True,m='paint',c=DK,b=.006) for s in(-1,1)]
    g.tube([(-.85,-.30,.90),(-1.06,-.30,.93),(-1.10,-.24,.93),(-1.10,.24,.93),(-1.06,.30,.93),(-.85,.30,.90)],.016,'chrome',CHR,n=24,seg=8)
    g.cyl(.10,.42,(.98,.16,.62),m='gloss',c='#d9dcde',b=.05,seg=16); g.box(.24,.24,.02,(.96,.16,.40),m='steel',c=st)
    with g.at(-.02,.24,1.0): parasol(g,1.15,1.55,('#8e1f1c','#f0e9da'),8,.30,.017)
def parasol(g,R,h,cols,n=8,drop=.32,rad=.02,open_=1.,vent=True):
    """a canopy of n panels with ribs, sagging a little between them, with a valance"""
    g.cyl(rad,h+.02,(0,0,0),base=True,m='metal',c='#d6d9dc',seg=12); q=6 if g.hi else 3
    def surf(u,v):  # u round, v from centre out
        a=u*tau; k=(u*n)%1; s=.5-abs(k-.5); f=(math.cos(pi/n)/math.cos((k-.5)*tau/n)); r=v*R*f; z=h-drop*(v**1.35)-.035*R*v*math.sin(pi*k)*(v>0); return (r*math.sin(a),-r*math.cos(a),z)
    for i in range(n):
        c=cols[i%len(cols)]; g.grid(lambda u,v,i=i:surf((i+min(.9999,max(.0001,u)))/n,.08+.92*v),q,7,m='linen',c=c,a=70,flip=True,back=.004)
        def val(u,v,i=i): x,y,z=surf((i+min(.9999,max(.0001,u)))/n,1); return (x*(1+.012*v),y*(1+.012*v),z-v*(.13+.03*abs(math.sin(pi*u))))
        g.grid(val,q,2,m='linen',c=c,a=70,flip=True,back=.004)
        a=i*tau/n; p=lambda v:surf(i/n+1e-5,v); g.tube([np.array(p(v))-[0,0,.010] for v in(.05,.35,.7,1.)],.006,'metal','#d6d9dc',n=6,seg=5)
        if g.hi: x=np.array(p(.5))-[0,0,.012]; g.tube([(0.03*math.sin(a),-.03*math.cos(a),h-drop-.12),x],.005,'metal','#d6d9dc',seg=5)
    if vent: g.lathe([(.02,h+.075),(.20*R,h+.012)],m='linen',c=cols[0],seg=n*2,a=70,flip=True)
    g.lathe([(0,h+.13),(.02,h+.12),(.028,h+.10),(.018,h+.07)][::-1],m='metal',c='#d6d9dc',seg=10); g.cyl(.035,.07,(0,0,h-drop-.12),m='metal',c='#c2c6ca',seg=12)
@model('parasol_red','parasol, beach umbrella',out=True,note='red canvas parasol on a steel pole with foot, 2.6 m')
def pr(g): g.lathe([(0,0),(.26,0),(.27,.02),(.26,.06),(.05,.085),(.034,.10),(.034,.30),(0,.30)],m='concrete',c='#9a968e',seg=24,a=30); g.box; parasol(g,1.35,2.35,('#a5211f',),8,.42,.021)
@model('parasol_cream','umbrella',out=True,note='the same in cream')
def pcream(g): g.lathe([(0,0),(.26,0),(.27,.02),(.26,.06),(.05,.085),(.034,.10),(.034,.30),(0,.30)],m='concrete',c='#9a968e',seg=24,a=30); parasol(g,1.35,2.35,('#e9dfc9',),8,.42,.021)
@model('parasol_closed','umbrella closed',out=True,note='red parasol tied up')
def pc(g):
    g.lathe([(0,0),(.26,0),(.27,.02),(.26,.06),(.05,.085),(.034,.10),(.034,.30),(0,.30)],m='concrete',c='#9a968e',seg=24,a=30); g.cyl(.021,2.5,base=True,m='metal',c='#d6d9dc',seg=12)
    def f(u,v): a=u*tau; r=(.035+.10*math.sin(min(1,v*1.5)*pi*.62)*(1-.35*v))*(1+.22*math.cos(8*a+v*2)); r*=(.62 if abs(v-.52)<.05 else 1); return (r*math.sin(a),-r*math.cos(a),2.46-1.30*v)
    g.grid(f,48,26,wu=True,m='linen',c='#a5211f',a=70); g.lathe([(0,2.60),(.02,2.58),(.03,2.55),(.018,2.45)][::-1],m='metal',c='#d6d9dc',seg=10)
@model('cafe_table','cocktailTable outdoors',out=True,note='bistro table 0.7 m, steel')
def ctab(g):
    g.lathe([(0,.715),(.335,.715),(.35,.722),(.352,.738),(.342,.748),(0,.748)],m='metal',c='#c3c6c9',seg=36,a=30); g.cyl(.032,.70,(0,0,.02),base=True,m='paint',c=DK,seg=14)
    for i in range(4):
        with g.at(r=(0,0,45+i*90)): g.tube([(0,0,.10),(.10,0,.07),(.24,0,.03),(.29,0,.016)],[.022,.018,.014],'paint',DK,n=8,seg=7); g.cyl(.022,.012,(.285,0,.006),m='rubber',c=RUB,seg=10)
@model('cafe_chair','stool outdoors',out=True,note='slatted steel bistro chair')
def cch(g):
    c='#26302e'
    for s in(-1,1): g.tube([(s*.19,-.21,0),(s*.19,-.19,.44),(s*.19,-.17,.455),(s*.19,.16,.445),(s*.19,.19,.42),(s*.21,.25,0)],.011,'paint',c,n=26,seg=7); g.tube([(s*.19,.17,.44),(s*.185,.22,.65),(s*.17,.26,.86),(s*.10,.27,.885),(0,.275,.89)],.011,'paint',c,n=18,seg=7)
    for i in range(7): g.box(.39,.036,.010,(0,-.17+i*.054,.462-.002*i),m='paint',c=c,b=.004)
    for i in range(4): g.box(.35-.01*i,.008,.036,(0,.215+.015*i,.60+i*.068),r=(-10,0,0),m='paint',c=c,b=.003)
@model('cafe_stool','stool',out=True,note='bar stool, steel, 0.75 m')
def cst(g):
    g.cushion(.36,.36,.07,(0,0,.70),m='leather',c='#4a2a1e',corner=.4545,puff=.3); g.lathe([(0,.68),(.17,.68),(.175,.70),(0,.70)],m='metal',c='#c3c6c9',seg=24)
    for i in range(4):
        with g.at(r=(0,0,45+i*90)): g.tube([(.13,0,.69),(.17,0,.35),(.215,0,0)],.011,'paint',DK,n=6,seg=7)
    g.ring(.185,.009,(0,0,.24),m='metal',c='#c3c6c9',seg=28,tube=7)
@model('flagpole','stripFlag',out=True,note='6.5 m pole, waving resort flag')
def flagp(g):
    g.lathe([(0,0),(.17,0),(.17,.05),(.10,.09),(.06,.12),(.055,.14),(.028,6.35),(0,6.35)],m='metal',c='#c9ccd0',seg=16); g.ball(.065,(0,0,6.40),16,m='metal',c='#c9a14c')
    f=lambda u,v:(.04+1.75*u*(.97),.13*math.sin(u*7.2+.6*v)*u**.6+.05*math.sin(u*13+2*v)*u,5.05+1.10*v-.10*u**1.5-.04*math.sin(u*6)*u); q=ART('flag'); uv=lambda u,v:(q[0]+(q[2]-q[0])*u,q[1]+(q[3]-q[1])*v); uw=lambda u,v:(q[2]+(q[0]-q[2])*u,q[1]+(q[3]-q[1])*v)
    g.grid(f,30,10,m='print',uv=uv); 
    g.grid(lambda u,v:np.array(f(u,v))+[0,.004,0],30,10,m='print',uv=uv,flip=True); g.tube([(.05,0,6.25),(.05,0,1.1)],.004,'linen','#dddddd',seg=4)
@model('traffic_signal','trafficLight',out=True,note='mast 5.4 m with arm 4 m over the road (+x), two heads, pedestrian light')
def sig(g):
    c='#5b5e61'; g.lathe([(0,0),(.24,0),(.24,.04),(.13,.10),(.10,.16),(.075,5.4),(0,5.42)],m='metal',c=c,seg=16); g.tube([(0,0,5.0),(1.2,0,5.32),(4.0,0,5.55)],[.055,.045,.032],'metal',c,n=12,seg=8)
    def head(x,z):
        with g.at(x,-.02,z):
            g.box(.36,.20,1.05,(0,0,0),m='paint',c='#1d2022',b=.03); g.box(.60,.012,1.28,(0,.06,0),m='paint',c='#15171a',b=.004)
            for i,(q,on) in enumerate((('#ff2a1a',1),('#5a3c08',0),('#0a3a22',0))):
                y=.33-.33*i; g.lathe([(0,.022),(.07,.016),(.125,0),(.135,0)][::-1],(0,-.10,y),r=(90,0,0),m='glow' if on else 'dglass',c=q,seg=20); g.lathe([(.14,0),(.146,.20),(.136,.20),(.13,0)],(0,-.10,y),r=(90,0,0),arc=250,m='paint',c='#1d2022',seg=20) if g.hi else None
    head(2.0,5.0); head(3.85,5.05); g.box(.30,.16,.30,(.0,-.17,2.7),m='paint',c='#1d2022',b=.03); g.box(.20,.01,.20,(0,-.252,2.7),m='glow',c='#ff7a20',b=0); g.cyl(.04,.05,(0,-.1,1.05),ax='y',m='metal',c='#d8b13a',seg=14)
@model('stone_elephant','stoneElephant',out=True,note='seated temple elephant with trunk raised, 2.2 m, sandstone')
def eleph(g):
    n0=len(g.parts); lo=g.lo; g.lo=False; K=dict(m='rock',a=80); E=lambda p,r,rt=(0,0,0):g.lathe([(math.sin(t),-math.cos(t)) for t in np.linspace(0,pi,13)],p,r=rt,k=r,seg=22,**K); T=lambda P,r,n=14:g.tube(P,r,**K,n=n,seg=16)
    E((0,.42,.72),(.56,.70,.62)); E((0,.05,.98),(.50,.58,.58),(38,0,0)); E((0,.70,.42),(.60,.50,.42)); E((0,-.16,1.10),(.40,.36,.44))
    for s in(-1,1):
        E((s*.46,.52,.34),(.26,.46,.34)); T([(s*.44,.40,.20),(s*.50,.05,.16),(s*.50,-.26,.15)],[.21,.18,.165,.16]); T([(s*.30,-.10,1.10),(s*.31,-.33,.74),(s*.30,-.38,.38),(s*.30,-.39,.02)],[.23,.19,.165,.165,.19],18)
        for i in range(4): a=math.radians(-60+i*40); E((s*.30+.165*math.sin(a),-.39-.165*math.cos(a),.055),(.046,.036,.055)); E((s*.50+.13*math.sin(a),-.29-.14*math.cos(a),.055),(.04,.034,.05))
        def ear(u,v,s=s,o=0): 
            w=(1-.42*u)*(.30+.30*math.sin(pi*min(1,u*1.18))); z=(v-.60)*w*1.9; fold=.035*math.sin(8*v+3*u)*u+.06*u*math.sin(pi*v); return (s*(.22+u*.60),-.30+.26*u+fold+o,1.74+z-.12*u)
        F1=[ear(i/9,0) for i in range(10)]
        for i in range(9): # thick slabs that melt together
            q=(i+.5)/9; T([ear(q,v) for v in np.linspace(0,1,9)],lambda t:.034+.020*(1-q),12); T([ear(q-.055,v) for v in np.linspace(0,1,9)],lambda t:.034+.020*(1-q),12)
        T([ear(.97,v) for v in np.linspace(.0,1,9)],.030,12)
        T([(s*.19,-.66,1.47),(s*.21,-.74,1.44)],[.095,.080],4); E((s*.235,-.62,1.80),(.060,.055,.032),(0,s*20,0)); E((s*.18,-.66,1.60),(.12,.12,.16)); E((s*.155,-.36,2.00),(.20,.25,.18))
    E((0,-.36,1.70),(.37,.42,.42)); E((0,-.62,1.72),(.20,.16,.26))
    T([(0,-.60,1.66),(0,-.84,1.44),(0,-.96,1.18),(0,-1.10,1.00),(0,-1.30,1.02),(0,-1.40,1.24),(0,-1.33,1.44),(0,-1.24,1.50)],lambda t:(.20*(1-t)**.8+.066)*(1+.05*math.sin(t*88)),76); E((0,-.70,1.30),(.11,.10,.09))
    P=[(.47*math.sin(a),-.10-.44*math.cos(a),1.30-.22*math.cos(a)) for a in np.linspace(-2.0,2.0,22)]; T(P,.040,44); [E(tuple(np.array(q)-[0,.015,.075]),(.052,.05,.062)) for q in P[4:-4:2]]
    T([(-.30,-.52,1.93),(-.12,-.70,2.02),(0,-.735,2.03),(.12,-.70,2.02),(.30,-.52,1.93)],.026,24); E((0,-.755,1.93),(.05,.03,.075))
    col=lambda x,y,z:tuple(np.array(lin('#a08a6c')[:3])*(.60+.40*min(1,max(0,z/1.2))))
    g.lo=lo; g.sculpt(g.parts[n0:],.0165,3,15000,'rock',col)
    for s in(-1,1): g.tube([(s*.20,-.70,1.46),(s*.24,-.88,1.40),(s*.245,-1.06,1.47),(s*.21,-1.17,1.62)],[.058,.052,.040,.012],'rock','#cfc3a8',n=12,seg=10); g.ball(.026,(s*.232,-.655,1.745),10,m='rock',c='#5d4c38')
    g.box(1.45,2.20,.12,(0,-.04,-.10),base=True,m='rock',c='#8a755a',b=.02)
@model('busker_case','busker',out=True,note='open guitar case with coins and a card')
def bcase(g):
    def shape(o): 
        P=[(-.62,.0),(-.60,.13),(-.42,.19),(-.24,.155),(-.12,.14),(.05,.165),(.16,.10),(.24,.055),(.58,.055),(.62,.07),(.66,0)]; P=P+[(x,-y) for x,y in P[-2:0:-1]]; return [(x,y*(1+o)) for x,y in spline(np.array([(x,y,0) for x,y in P]),40,True)[:,:2]]
    o=shape(0); g.extrude(o,.012,m='leather',c='#1d1a18'); 
    for z0,lid in((0,False),(0,True)):
        with g.at(0,.0 if not lid else .178,.0 if not lid else .082,r=(0,0,0) if not lid else (74,0,0)), g.at(0,0 if not lid else .186,0):
            q=o if not lid else [(x,-y) for x,y in o][::-1]; ring=lambda z,k:[(x*k,y*k,z) for x,y in q]; h=.105 if not lid else .06
            g.loft([ring(.0,1),ring(h,1),ring(h,.965),ring(.012,.96)],m='leather',c='#1d1a18',cap=(True,False),flip=not lid); g.loft([ring(.013,.958),ring(h-.004,.963)][::-1],m='velvet',c='#5a1420',cap=(False,False),flip=not lid); g.extrude([(x*.96,y*.96) for x,y in q],.004,at=(0,0,.012),m='velvet',c='#5a1420')
    for i in range(26 if g.hi else 10): a=g.rnd(0,6.28); r=.13*g.rnd()**.5; g.cyl(.0125,.002,(-.36+r*math.cos(a)*1.3,r*math.sin(a),.018+.001*i%.004),m='metal',c=('#c9a14c','#c7cacd','#a8663c')[i%3],b=0,seg=10,r=(g.rnd(-20,20),g.rnd(-20,20),0))
    for i in range(3): g.grid(lambda u,v:((u-.5)*.155,(v-.5)*.066,.006*math.sin(5*u+i)),4,2,at=(-.05+i*.09,.02-.03*i,.026),r=(0,0,g.rnd(0,180)),m='print',c='#7d9478',uv=lambda u,v:(ART('white')[0]+.004,ART('white')[1]+.004))
