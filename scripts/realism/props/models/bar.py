"""bar, lounge and restaurant"""
from reg import model
from kit import *
from cars import RUB,CHR
from lobby import seating,tumbler,shade,BR,GOLD,WAL,CREAM
from casino import side,button
GL=(.92,.96,.96,.08)
def bottle(g,at,kind,label,k=1.):
    """seven shapes; drink inside darker glass, paper label, stopper"""
    S={0:([(0,0),(.036,0),(.038,.006),(.038,.19),(.034,.21),(.016,.235),(.014,.29),(.0155,.292),(.0155,.303)],'#6b3210',.55),1:([(0,0),(.034,0),(.036,.006),(.034,.17),(.028,.20),(.014,.225),(.013,.27),(.015,.272),(.015,.285)],'#dfeeea',.10),2:([(0,0),(.042,0),(.044,.006),(.044,.12),(.040,.15),(.016,.175),(.014,.215),(.017,.217),(.017,.23)],'#3b1a0c',.70),
       3:([(0,0),(.037,0),(.038,.006),(.038,.19),(.030,.225),(.0145,.25),(.0135,.31),(.0155,.312),(.0155,.325)],'#14301c',.86),4:([(0,0),(.043,0),(.045,.01),(.044,.10),(.036,.17),(.018,.225),(.0145,.29),(.017,.292),(.017,.31)],'#1f3a1e',.84),5:([(0,0),(.030,0),(.032,.006),(.032,.23),(.028,.25),(.013,.27),(.012,.31),(.0145,.312),(.0145,.322)],'#b9d6e2',.20),6:([(0,0),(.040,0),(.041,.006),(.036,.13),(.040,.16),(.030,.19),(.014,.21),(.013,.25),(.0155,.252),(.0155,.265)],'#c0621a',.5)}
    P,c,al=S[kind%7]
    with g.at(*at,k=k,r=(0,0,g.rnd(-25,25))):
        cl=lin(c)[:3]; h=P[-1][1]; r=P[3][0]; g.lathe(P+[(P[-1][0]*.75,h),(P[-1][0]*.75,h-.03)],m='glass',c=(*cl,al),seg=20,a=50)
        if al<.8 and g.hi: L=[(max(0,x-.003),z+(.004 if z==0 else 0)) for x,z in P[:5]]; g.lathe(L+[(0,L[-1][1])],m='plain',c=tuple(v*.9 for v in cl),seg=16,a=50)
        q=ART(f'label{label%8+1}'); z0,z1=P[3][1]*.22,P[3][1]*.85; g.grid(lambda u,v:((r+.0006)*math.sin((u-.5)*2.3),-(r+.0006)*math.cos((u-.5)*2.3),z0+(z1-z0)*v),8,1,m='print',uv=lambda u,v:(q[0]+(q[2]-q[0])*u,q[1]+(q[3]-q[1])*v),a=70); g.cyl(P[-1][0]*1.08,.022,(0,0,h+.006),m=('metal' if kind%2 else 'dark'),c=('#c79a4e' if kind%2 else '#3a2416'),b=.002,seg=12)
for i,(k,l) in enumerate(((0,0),(1,1),(2,2),(3,4),(4,7))): model(f'bottle_{i+1}','bottles',seed=i+1,note=('bourbon','gin','rum','red wine','champagne')[i])(lambda g,k=k,l=l:bottle(g,(0,0,0),k,l))
def wine(g,at,r=.040,h=.21,fill=None):
    with g.at(*at):
        g.lathe([(0,0),(.034,0),(.035,.002),(.008,.006),(.0035,.02),(.0035,h*.45),(.010,h*.47),(r*.8,h*.58),(r,h*.72),(r*.80,h),(r*.77,h),(r*.96,h*.72),(r*.76,h*.59),(0,h*.49)],m='glass',c=GL,seg=22,a=70)
        if fill: g.lathe([(0,h*.495),(r*.74,h*.59),(r*.93,h*.70),(0,h*.70)],m='plain',c=fill,seg=18,a=60)
def martini(g,at):
    with g.at(*at): g.lathe([(0,0),(.036,0),(.037,.002),(.006,.007),(.003,.02),(.003,.085),(.055,.150),(.0535,.150),(0,.089)],m='glass',c=GL,seg=24,a=60); g.lathe([(0,.090),(.045,.139),(0,.139)],m='glass',c=(.85,.9,.75,.30),seg=20); g.tube([(-.03,0,.135),(.035,0,.165)],.0012,'metal',CHR,seg=5); g.ball(.007,(.0,0,.148),10,m='plain',c='#6f7f2a')
@model('wine_glass','glasses',note='with red wine')
def wg(g): wine(g,(0,0,0),fill='#4a0812')
@model('martini','glasses',note='martini with an olive')
def mg(g): martini(g,(0,0,0))
@model('drinks_tray','glasses, tray',note='round tray with five drinks')
def dt(g):
    g.lathe([(0,0),(.17,0),(.18,.004),(.18,.022),(.174,.022),(.172,.008),(0,.008)],m='metal',c='#c3c7ca',seg=40,a=40); wine(g,(.07,.05,.008),fill='#4a0812'); wine(g,(-.02,.09,.008),fill='#d8b84a'); martini(g,(-.09,.0,.008)); tumbler(g,(.05,-.07,.008)); g.lathe([(0,.012),(.028,.012),(.030,.055),(0,.055)],(.05,-.07,.008),m='plain',c='#a8581c',seg=16); tumbler(g,(-.05,-.08,.008))
def shelfrow(g,x0,x1,y,z,n):
    for i in range(n): x=x0+(x1-x0)*(i+.5)/n; bottle(g,(x+g.rnd(-.01,.01),y+g.rnd(-.02,.02),z),int(g.rnd(0,7)),int(g.rnd(0,8)))
@model('back_bar','nicheBackbar, bar shelves',seed=12,note='lit bottle wall 2.4 m wide, 2.4 high, three shelves')
def bb(g):
    W=2.4; g.box(W,.50,.92,(0,.0,0),base=True,m='dark',c=WAL,b=.008); g.box(W+.04,.54,.04,(0,-.01,.92),base=True,m='marble',c='#26241f',b=.006); [g.box(W/4-.05,.012,.74,(-W/2+W/4*(i+.5),-.253,.09),base=True,m='dark',c='#5d3c26',b=.004) or g.cyl(.007,.14,(-W/2+W/4*(i+.5)+(.22 if i%2==0 else -.22),-.275,.62),m='metal',c=GOLD,seg=8) for i in range(4)]
    g.box(W,.03,1.44,(0,.235,.96),base=True,m='dark',c=WAL,b=0); g.quad(W-.16,1.36,(0,0,W/1,1),(0,.218,1.66),m='soft',c='#8a5a26'); [g.box(.07,.34,1.48,(s*(W/2-.035),.08,.96),base=True,m='dark',c=WAL,b=.006) for s in(-1,0,1)]; g.box(W+.06,.40,.08,(0,.06,2.40),base=True,m='dark',c=WAL,b=.012); g.box(W+.08,.42,.012,(0,.06,2.395),base=True,m='metal',c=GOLD,b=.003)
    for z in(1.32,1.72,2.05): g.box(W-.14,.24,.014,(0,.09,z),m='glass',c=(.85,.95,.92,.18),b=0); g.box(W-.14,.006,.014,(0,-.031,z),m='soft',c='#ffd9a0',b=0)
    for z,n in((.96,10),(1.327,12),(1.727,12),(2.057,12)): 
        for s in(-1,1): xs=sorted((s*.06,s*(W/2-.09))); shelfrow(g,xs[0],xs[1],.09,z,n if g.hi else n//2)
@model('bar_counter','barCounter, tikiBar',note='counter 3 m, marble top, foot rail, lit under the edge')
def bc(g):
    W=3.; g.box(W,.52,1.02,(0,.10,0),base=True,m='dark',c=WAL,b=.006); g.box(W+.06,.76,.05,(0,0,1.05),base=True,m='marble',c='#d9d0c0',b=.012,seg=3); g.box(W,.60,.04,(0,.04,1.015),base=True,m='dark',c=WAL,b=.004); n=8
    for i in range(n): x=-W/2+W/n*(i+.5); g.box(W/n-.05,.014,.70,(x,-.163,.20),base=True,m='dark',c='#5d3c26',b=.005); g.box(W/n-.13,.016,.58,(x,-.170,.26),base=True,m='leather',c='#5b2618',b=.02,seg=3)
    g.box(W-.02,.02,.012,(0,-.20,1.008),m='soft',c='#ffc67a',b=0); g.box(W+.01,.54,.09,(0,.10,0),base=True,m='metal',c='#7a5c2e',b=.004); g.tube([(-W/2,-.32,.20),(W/2,-.32,.20)],.022,'metal',GOLD,seg=12); [g.tube([(x,-.16,.20),(x,-.32,.20)],.012,'metal',GOLD,seg=7) or g.ball(.030,(x,-.32,.20),12,m='metal',c=GOLD) for x in np.linspace(-W/2+.1,W/2-.1,4)]
@model('beer_tap','taps',note='three taps on a chrome arch')
def tap(g):
    for s in(-1,1): g.cyl(.022,.30,(s*.17,0,0),base=True,m='chrome',c=CHR,seg=16)
    g.tube([(-.21,0,.30),(.21,0,.30)],.030,'chrome',CHR,seg=14)
    for i,c in enumerate(('#7a1a1e','#1f4a4d','#1a1a1c')): x=-.13+.13*i; g.tube([(x,0,.30),(x,-.07,.30),(x,-.09,.27),(x,-.09,.235)],.011,'chrome',CHR,n=10,seg=8); g.lathe([(0,0),(.010,0),(.012,.03),(.020,.12),(.018,.15),(0,.155)],(x,-.045,.318),r=(12,0,0),m='gloss',c=c,seg=12)
@model('bar_stool','stool bar',tint='p_leather',note='leather bar stool with low back, 1.0 m')
def bs(g): from_casino(g)
def from_casino(g):
    import casino; casino.stool(g,h=.74,c='#3a2318')
@model('cocktail_table','cocktailTable',note='0.6 m, dark wood and brass, with a candle lamp')
def ctt(g):
    g.lathe([(0,.70),(.28,.70),(.30,.71),(.30,.735),(.29,.745),(0,.745)],m='dark',c=WAL,seg=40,a=30); g.ring(.301,.005,(0,0,.722),m='metal',c=GOLD,seg=40); g.lathe([(0,0),(.20,0),(.205,.01),(.18,.025),(.05,.045),(.026,.07),(.026,.62),(.07,.70),(0,.70)],m='metal',c=BR,seg=32,a=60); candle(g,(0,0,.745))
def candle(g,at,k=1.):
    with g.at(*at,k=k): g.lathe([(0,0),(.034,0),(.040,.01),(.042,.05),(.036,.10),(.034,.10),(.040,.05),(.036,.014),(0,.012)],m='glass',c=(1,.80,.55,.25),seg=20,a=70); g.cyl(.024,.045,(0,0,.013),base=True,m='soft',c='#ffcf8a',b=.004,seg=14); flames(g,(0,0,.056),.040,.018,2,3)
@model('candle_glass','hotelCandles, candleLanterns',note='tea light in a tinted glass')
def cg(g): candle(g,(0,0,0))
@model('candle_trio','hotelCandles',note='three pillar candles on a plate')
def c3(g):
    g.lathe([(0,0),(.13,0),(.14,.008),(.135,.014),(0,.010)],m='metal',c=BR,seg=32)
    for x,y,h in((-.045,.02,.18),(.05,.03,.12),(.01,-.055,.08)): g.lathe([(0,0),(.034,0),(.035,.004),(.035,h-.004),(.032,h),(.020,h-.006),(0,h-.008)],(x,y,.010),m='soft',c='#d9c49a',seg=20,a=40); flames(g,(x,y,h+.002),.046,.020,2,3)
@model('dining_table','hotelDiningTable, laid table',seed=3,note='round, 1.2 m, white cloth, laid for four')
def dtab(g):
    n=64
    def cloth(u,v):
        a=u*tau
        if v<.5: r=.60*v/.5; return (r*math.cos(a),r*math.sin(a),.76)
        t=(v-.5)/.5; w=.035*math.sin(a*11+math.sin(a*3))*t; r=.60+.012*t+.10*t*t*.6+w; return (r*math.cos(a),r*math.sin(a),.76-.50*t)
    g.grid(cloth,n,12,wu=True,m='linen',c='#f1ede3',a=80,lo=.6,flip=True); g.cyl(.045,.74,(0,0,0),base=True,m='dark',c=WAL,seg=12); g.lathe([(0,0),(.28,0),(.27,.03),(.05,.07),(0,.07)],m='dark',c=WAL,seg=24); candle(g,(0,0,.76),1.2)
    for i in range(4):
        with g.at(0,0,.761,r=(0,0,i*90)): place(g,(0,-.40,0))
def place(g,at):
    with g.at(*at):
        g.lathe([(0,.004),(.075,.004),(.085,.007),(.135,.020),(.136,.022),(.084,.011),(0,.008)],m='porcelain',c='#f4f1ea',seg=36,a=60); g.grid(lambda u,v:((u-.5)*.10,(v-.5)*.16,.026+.02*math.sin(pi*u)),5,2,m='linen',c='#7a1a24',back=-.002)
        for x,w in((-.17,.018),(.16,.014),(.185,.018)): g.box(w*.45,.12,.002,(x,-.03,.002),m='chrome',c=CHR,b=.0005,seg=1); g.box(w,.055,.003,(x,.055,.003),m='chrome',c=CHR,b=.001,seg=1)
        wine(g,(.12,.17,0)); tumbler(g,(.20,.15,0),.03,.085)
@model('dining_chair','chairRow, dining chair',tint='p_linen',note='upholstered, wooden legs, 0.92 m')
def dch(g):
    for x in(-1,1): g.tube([(x*.20,-.20,.44),(x*.21,-.22,0)],[.019,.013],'dark',WAL,seg=8); g.tube([(x*.20,.25,0),(x*.20,.20,.44),(x*.19,.25,.92)],[.014,.020,.013],'dark',WAL,n=12,seg=8)
    g.box(.45,.45,.06,(0,0,.40),base=True,m='dark',c=WAL,b=.008); g.cushion(.47,.46,.09,(0,-.005,.44),m='linen',c='#b9ab93',corner=.10,puff=.3,pipe='#8a7352')
    with g.at(0,.205,.53,r=(81,0,0)): g.cushion(.40,.38,.07,(0,.19,-.01),m='linen',c='#b9ab93',corner=.10,puff=.3,pipe='#8a7352')
@model('velvet_booth','velvetBooth',tint='p_velvet',note='curved booth 2.6 m, channelled back, 1.25 m high')
def booth(g):
    c='#6a1f2a'; m='velvet'; A=math.radians(100); n=44; R=1.05
    sec=lambda P,ns=n:[[(r*math.sin(a),r*math.cos(a),z) for r,z in P] for a in np.linspace(-A,A,ns+1)]
    g.loft(sec([(.46,.10),(.46,.30),(.47,.40),(.52,.455),(.62,.465),(.98,.45),(1.02,.43),(1.02,.10)]),m=m,c=c,a=60,flip=True); g.loft(sec([(.50,0),(.50,.10),(1.24,.10),(1.24,0)]),m='dark',c=WAL,a=30)
    k=26
    def back(u,v): a=-A+2*A*u; q=abs(math.sin(pi*k*u))**.6; r=1.00+.12*v-.05*q*math.sin(pi*min(1,v*.98+.02))**.4; return (r*math.sin(a),r*math.cos(a),.44+.79*v)
    g.grid(back,k*(6 if g.hi else 6),6,m=m,c=c,a=80,flip=True); g.loft(sec([(1.115,1.22),(1.13,1.255),(1.20,1.26),(1.24,1.23),(1.24,.10),(1.20,.10)]),m=m,c=c,a=60,flip=True); 
    for s in(-1,1):
        a=s*A; g.tube([(r*math.sin(a),r*math.cos(a),z) for r,z in((.48,.12),(.48,.42),(.62,.47),(.99,.47),(1.08,1.18),(1.16,1.26),(1.235,1.2),(1.235,.12))],.018,m,c,n=26,seg=7); g.add(Part([(r*math.sin(a),r*math.cos(a),z) for r,z in((.46,.1),(.47,.42),(.62,.46),(1.0,.46),(1.10,1.24),(1.24,1.23),(1.24,.1))],[[0,1,2,3,4,5,6] if s<0 else [6,5,4,3,2,1,0]]),m,c)
@model('host_podium','hostPodium',note='host stand with a lit book, 1.15 m')
def hp(g):
    g.box(.56,.42,.06,base=True,m='dark',c=WAL,b=.008); side(g,.50,[(-.16,.06),(-.16,1.02),(.18,1.14),(.18,.06)],'dark',WAL,b=.006); g.box(.42,.012,.72,(0,-.165,.16),base=True,m='dark',c='#5d3c26',b=.005); g.box(.52,.40,.02,(0,.01,1.09),r=(19.4,0,0),m='leather',c='#2a1812',b=.006); g.box(.52,.36,.014,(0,-.0,.062),base=True,m='metal',c=GOLD,b=.003)
    with g.at(0,.0,1.104,r=(19.4,0,0)): g.box(.36,.25,.012,m='linen',c='#1f4a4d',b=.002); [g.quad(.165,.235,ART('white'),(s*.085,0,.0085),(0,s*2,0),m='print',c='#efe9da') for s in(-1,1)]
    g.tube([(.19,.13,1.12),(.19,.15,1.30),(.12,.09,1.38),(.05,.03,1.36)],.006,'metal',GOLD,n=16,seg=7); g.lathe([(.012,.03),(.034,-.03),(.030,-.03),(.008,.026)],(.05,.03,1.35),m='metal',c=GOLD,seg=16); g.ball(.016,(.05,.03,1.33),10,m='glow',c='#ffd9a0')
@model('service_cart','rollBar, room service',seed=5,note='brass trolley with bottles, glasses and an ice bucket')
def rb(g):
    for z in(.24,.78): g.box(.80,.42,.012,(0,0,z),m='glass',c=(.8,.9,.88,.22),b=0); g.tube([(-.41,-.22,z),(.41,-.22,z),(.41,.22,z),(-.41,.22,z)],.009,'metal',GOLD,n=60,seg=7,closed=True)
    for x in(-.40,.40):
        for y in(-.21,.21): g.cyl(.010,.76,(x,y,.08),base=True,m='metal',c=GOLD,seg=10); g.cyl(.040,.022,(x,y,.04),ax='x',m='rubber',c='#2a2a2b',seg=18); g.box(.012,.026,.05,(x,y,.075),m='metal',c=GOLD,b=.003)
    g.tube([(-.41,-.21,.80),(-.50,-.21,.92),(-.50,.21,.92),(-.41,.21,.80)],.010,'metal',GOLD,n=22,seg=8); shelfrow(g,-.32,.02,.06,.787,5); shelfrow(g,-.3,.3,.04,.247,7)
    g.lathe([(0,0),(.075,0),(.10,.19),(.107,.20),(.100,.20),(.072,.01),(0,.01)],(.25,.05,.786),m='chrome',c=CHR,seg=30,a=50); [g.box(.035,.035,.035,(.25+.05*math.cos(i*2.1),.05+.05*math.sin(i*2.1),.955+.012*(i%3)),r=(i*40,i*23,i*61),m='glass',c=(.92,.97,1,.25),b=.004) for i in range(9)]; bottle(g,(.26,.07,.80),4,7); [tumbler(g,(-.05+.085*i,-.12,.787)) for i in range(3)]; martini(g,(.24,-.13,.787))
@model('billiard_table','pool table',note='nine-foot table, 2.85 x 1.58 m, balls racked')
def pool(g):
    W,D,H=1.58,2.85,.80; hole=[(sx*(.635+.02),sy*y) for sx in(-1,1) for sy,y in((-1,1.29),(1,1.29),(1,0))]; g.box(W-.10,D-.10,.16,(0,0,H-.24),base=True,m='dark',c=WAL,b=.01)
    for s in(-1,1): g.box(.14,D,.055,(s*(W/2-.07),0,H-.02),m='dark',c=WAL,b=.014,seg=3); g.box(W-.28,.14,.055,(0,s*(D/2-.07),H-.02),m='dark',c=WAL,b=.014,seg=3); 
    for s in(-1,1):
        for t in(-1,1): g.box(.055,1.17,.035,(s*(W/2-.165),t*.64,H-.022),m='felt',c='#0f5a44',b=.012); 
        g.box(1.14,.055,.035,(0,s*(D/2-.165),H-.022),m='felt',c='#0f5a44',b=.012)
    g.box(W-.28,D-.28,.012,(0,0,H-.05),m='felt',c='#13694f',b=0)
    for x,y in hole: g.lathe([(.062,0),(.062,-.10),(0,-.10)][::-1] if False else [(0,-.10),(.060,-.10),(.060,.002)],(x,y,H-.040),m='rubber',c='#060607',seg=18,flip=True); g.lathe([(.060,.0),(.075,.0),(.075,.012),(.062,.014)],(x,y,H-.006),m='metal',c=GOLD,seg=20)
    for x in(-1,1):
        for y in(-1,1): g.lathe([(0,0),(.06,0),(.065,.03),(.045,.08),(.05,.30),(.075,.42),(.08,.56),(0,.56)],(x*(W/2-.24),y*(D/2-.32),0),m='dark',c=WAL,seg=18,a=60)
    C=['#e0a818','#1c3f8f','#b0161c','#4a1f6a','#d8621a','#15653a','#6a1418','#101012']; k=0
    for r in range(5):
        for j_ in range(r+1): c=C[k%8]; g.ball(.0286,((j_-r/2)*.0575,.62+r*.0498,H-.016),16,m='porcelain',c=(lambda x,y,z,c=c:c if abs(z)<.016 else '#f2eee2') if k>8 else c); k+=1
    g.ball(.0286,(.06,-.66,H-.016),16,m='porcelain',c='#f4f0e6'); g.tube([(.16,-1.30,H+.03),(.075,-.72,H-.010)],[.014,.006],'wood','#b98a52',seg=9)
