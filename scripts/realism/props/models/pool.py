"""pool, beach and stage"""
from reg import model
from kit import *
from cars import RUB,CHR
from street2 import parasol
from lobby import BR,GOLD,WAL
WH='#eceae4'
@model('lounger','beachLoungers, hotelLoungeChair, lounger',tint='p_linen',out=True,note='white frame, beige mesh, back raised, 1.95 m')
def lou(g,up=32.):
    m='linen'; c='#b8a88c'; y0=.98; h=.34; yb=.22; L=.76; a=math.radians(up)
    for s in(-1,1):
        x=s*.30; g.tube([(x,-.95,h),(x,yb,h)],.016,'paint',WH,seg=9); g.tube([(x,yb,h),(x,yb+L*math.cos(a),h+L*math.sin(a))],.016,'paint',WH,seg=9)
        for y in(-.78,.42): g.tube([(x,y,h),(x*1.05,y-.02,.012)],.015,'paint',WH,seg=9)
        g.tube([(x*1.04,-.15,h),(x*1.10,-.12,h+.17),(x*1.10,.12,h+.18),(x*1.04,.30,h)],.012,'paint',WH,n=16,seg=8); g.box(.045,.30,.02,(x*1.10,.0,h+.185),m='plastic',c=WH,b=.008)
    for y,z in((-.95,h),(yb,h-.004),(-.35,h-.004),(yb+L*math.cos(a),h+L*math.sin(a))): g.tube([(-.30,y,z),(.30,y,z)],.014,'paint',WH,seg=8)
    f=lambda u,v:((u-.5)*.57,-.94+1.15*v,h+.004-.020*math.sin(pi*u)*math.sin(pi*v)**.4); g.grid(f,6,10,m=m,c=c,a=80,back=-.004); f=lambda u,v:((u-.5)*.57,yb+(.02+(L-.03)*v)*math.cos(a)+.018*math.sin(pi*u)*math.sin(a),h+.004+(.02+(L-.03)*v)*math.sin(a)-.018*math.sin(pi*u)); g.grid(f,6,8,m=m,c=c,a=80,back=-.004)
    g.tube([(-.28,yb+.42*math.cos(a),h+.42*math.sin(a)),(-.28,yb+.34,.012)],.010,'paint',WH,seg=7); g.tube([(.28,yb+.42*math.cos(a),h+.42*math.sin(a)),(.28,yb+.34,.012)],.010,'paint',WH,seg=7)
@model('lounger_flat','beachLoungers',tint='p_linen',out=True,note='the same laid nearly flat')
def louf(g): lou(g,8.)
@model('lounger_red','redParasol set, padded chair',tint='p_linen',out=True,note='padded red lounger of the paid rows')
def lred(g):
    lou(g,38.); c='#8e1c1c'; g.cushion(.60,1.16,.09,(0,-.37,.345),m='linen',c=c,corner=.06,puff=.2,pipe='#6a1212')
    with g.at(0,.20,.355,r=(38,0,0)): g.cushion(.60,.76,.09,(0,.38,.0),m='linen',c=c,corner=.06,puff=.2,pipe='#6a1212'); g.cushion(.44,.20,.10,(0,.64,.075),m='linen',c='#ece6d8',corner=.2,puff=.5)
@model('towel_flat','poolTowel',tint='p_linen',out=True,note='striped towel, 1.6 m, lies on sand or a lounger')
def tw(g): g.grid(lambda u,v:((u-.5)*.78+.01*math.sin(v*9),(v-.5)*1.6,.014+.008*math.sin(u*13+v*5)+.006*math.sin(v*23)),12,20,m='boucle',c=hard(lambda x,y,z:'#1f5a66' if int((y+.8)/.16)%2 else '#efe9dc'),a=80)
@model('towel_stack','poolTowel',tint='p_linen',note='six folded towels')
def tws(g): [g.box(.34,.24,.049,(g.rnd(-.008,.008),g.rnd(-.008,.008),i*.048),base=True,m='boucle',c='#efe9dc' if i%3 else '#1f5a66',b=.0225,seg=4) for i in range(6)]
@model('cabana','cabana, daybed',out=True,seed=3,note='canvas cabana 3 x 2.6 m with curtains, sofa bed, table, 2.7 m high')
def cab(g):
    W,D,H=3.0,2.6,2.35; cl='#e9dfc9'
    for x in(-1,1):
        for y in(-1,1): g.box(.09,.09,H,(x*(W/2-.05),y*(D/2-.05),0),base=True,m='wood',c='#6e4c30',b=.008)
    for y in(-1,1): g.box(W,.07,.12,(0,y*(D/2-.05),H-.12),base=True,m='wood',c='#6e4c30',b=.006)
    for x in(-1,1): g.box(.07,D,.12,(x*(W/2-.05),0,H-.12),base=True,m='wood',c='#6e4c30',b=.006)
    def roof(u,v): x,y=(u-.5)*(W+.24),(v-.5)*(D+.24); e=max(abs(2*u-1),abs(2*v-1)); return (x,y,H+.42*(1-e)**.85*1.0-.02*math.sin(pi*u*4)**2*e*0)
    g.grid(roof,20,20,m='linen',c='#a5211f',a=60,back=-.006)
    for k,(p,q) in enumerate((((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1)))): g.grid(lambda u,v,p=p,q=q:((p[0]+(q[0]-p[0])*u)*(W/2+.12),(p[1]+(q[1]-p[1])*u)*(D/2+.12),H+.004-v*(.20+.05*abs(math.sin(u*pi*9)))),36,2,m='linen',c='#a5211f',a=60,back=-.006,flip=True)
    def curtain(p,q,n):
        L=math.hypot(q[0]-p[0],q[1]-p[1]); dx,dy=(q[0]-p[0])/L,(q[1]-p[1])/L
        def f(u,v): w=.045*math.sin(u*n*tau)+.012*math.sin(u*n*5+v*4); pin=1-.55*math.exp(-((v-.55)/.18)**2) if n<8 else 1; t=u*L*(pin if n<8 else 1); return (p[0]+dx*t-dy*w,p[1]+dy*t+dx*w,.04+(H-.16)*(1-v))
        g.grid(f,n*8 if g.hi else n*8,10,m='linen',c=cl,a=80,back=.006)
    b=.12; curtain((-W/2+b,D/2-.10),(W/2-b,D/2-.10),16); curtain((-W/2+.10,-D/2+.10),(-W/2+.10,D/2-.1),13); curtain((W/2-.10,D/2-.1),(W/2-.10,-D/2+.1),13); curtain((-W/2+b,-D/2+.08),(-W/2+b+.42,-D/2+.08),5); curtain((W/2-b,-D/2+.08),(W/2-b-.42,-D/2+.08),5)
    g.box(2.2,.95,.30,(0,.62,0),base=True,m='wood',c='#6e4c30',b=.01); g.cushion(2.16,.92,.17,(0,.61,.30),m='linen',c='#ece6d8',corner=.05,puff=.12,pipe='#a5211f'); [g.cushion(.50,.42,.16,(x,.98,.44),r=(68,0,0),m='linen',c=c,puff=.6,corner=.1) for x,c in((-.75,'#a5211f'),(-.2,'#1f5a66'),(.35,'#ece6d8'),(.85,'#a5211f'))]; g.cyl(.26,.03,(.75,-.45,.44),m='wood',c='#6e4c30',b=.006,seg=30); g.cyl(.03,.42,(.75,-.45,0),base=True,m='metal',c='#c9ccd0',seg=10); g.cyl(.16,.02,(.75,-.45,.01),m='metal',c='#c9ccd0',seg=20)
@model('daybed_round','daybed, hotelDaybed',out=True,note='round daybed with folding hood, 1.9 m')
def day(g):
    g.lathe([(0,.0),(.86,0),(.92,.10),(.94,.28),(0,.28)],m='bark',c='#4a3826',seg=56,a=50); g.lathe([(0,.28),(.88,.28),(.92,.33),(.90,.42),(.80,.455),(0,.465)],m='linen',c='#ece6d8',seg=56,a=70); g.ring(.915,.008,(0,0,.355),m='linen',c='#a5211f',seg=60,tube=6)
    def hood(u,v): a=pi*u; t=math.radians(8+98*v); r=.95; p=np.array([r*math.cos(a),r*math.sin(a)*math.cos(t)*1.0,r*math.sin(a)*math.sin(t)]); return (p[0],p[1]+.04,.34+p[2]*(1+.02*math.sin(v*4*pi)))
    g.grid(hood,28,16,m='linen',c='#b8a88c',a=80,back=-.008)
    for v in(0,.25,.5,.75,1): g.tube([np.array(hood(u,v)) for u in np.linspace(0,1,13)],.011,'metal','#c9ccd0',n=28,seg=7)
    for i,c in enumerate(('#a5211f','#1f5a66','#ece6d8')): 
        with g.at(-.42+.42*i,.52,.46,r=(62,0,-20+20*i)): g.cushion(.44,.44,.16,(0,.2,0),m='linen',c=c,puff=.7,corner=.1)
@model('tiki_torch','tikiTorch, hotelTorchere',out=True,note='bamboo torch, 1.9 m, burning')
def tt(g):
    g.tube([(0,0,0),(0,0,1.60)],.020,'wood','#a57e4a',seg=10); [g.ring(.021,.004,(0,0,z),m='wood',c='#6e4c30',seg=14,tube=5) for z in(.35,.72,1.08,1.42)]; g.lathe([(.022,1.52),(.035,1.58),(.075,1.74),(.080,1.76),(.070,1.76),(.030,1.60),(0,1.59)],m='bark',c='#7a5630',seg=18,a=50); g.lathe([(0,1.66),(.05,1.66),(.055,1.77),(.03,1.80),(0,1.80)],m='metal',c='#6d6258',seg=16)
    flames(g,(0,0,1.77),.34,.17,3,1)
@model('fire_bowl','fireBowl',out=True,seed=4,note='concrete bowl with flames, 0.9 m')
def fb(g):
    g.lathe([(0,0),(.20,0),(.24,.04),(.40,.24),(.45,.36),(.44,.38),(.39,.38),(.35,.31),(0,.29)],m='concrete',c='#8f8a82',seg=44,a=50); [g.ball(.035*g.rnd(.7,1.2),(.30*g.rnd()**.5*math.cos(i*2.4),.30*g.rnd()**.5*math.sin(i*2.4),.32),7,m='rock',c='#2a2624') for i in range(46 if g.hi else 22)]
    for i in range(7 if g.hi else 4): a=i*2.4; r=.075*i**.55; flames(g,(r*math.cos(a),r*math.sin(a),.30),g.rnd(.42,.62)*(1-r*1.2),.30,2,i)
@model('beach_ball','beachBall',out=True,note='0.5 m')
def bb_(g): C=['#c4262a','#f0ece2','#d8a01c','#f0ece2','#1f5a9a','#f0ece2']; g.lathe([(.25*math.sin(pi*i/18),.25-.25*math.cos(pi*i/18)) for i in range(19)],m='gloss',c=hard(lambda x,y,z:C[int((math.atan2(y,x)/tau)%1*6)%6]),seg=36,a=80)
@model('swim_ring','poolFloat',out=True,note='swimming ring, 1 m')
def sr(g): g.ring(.36,.14,(0,0,.14),m='gloss',c=hard(lambda x,y,z:'#c4262a' if int((math.atan2(y,x)/tau)%1*8)%2 else '#f0ece2'),seg=48,tube=16)
@model('speaker_tower','poolSpeakers, ampStack',note='line array on a stand, 2.2 m')
def spk(g):
    g.box(.62,.60,.62,base=True,m='paint',c='#17181a',b=.015); g.box(.56,.01,.54,(0,-.302,.31),m='steel',c='#26282a',b=.004); g.lathe([(.24,0),(.21,-.03),(.07,-.08),(0,-.07)],(0,-.296,.31),r=(90,0,0),m='rubber',c='#0c0c0d',seg=28); g.cyl(.022,1.0,(0,0,.62),base=True,m='metal',c='#3a3c3f',seg=12)
    for i in range(4):
        with g.at(0,-.02-.012*i*i,2.10-.215*i,r=(-3.5*i+6,0,0)): g.box(.60,.36,.20,m='paint',c='#17181a',b=.015); g.box(.56,.012,.17,(0,-.182,0),m='steel',c='#2a2c2e',b=.004); [g.lathe([(.075,0),(.065,-.015),(.02,-.03),(0,-.026)],(s*.17,-.18,0),r=(90,0,0),m='rubber',c='#0c0c0d',seg=18) for s in(-1,1)]
@model('road_case','roadCase, csCase, caseTower',note='flight case 1.1 x 0.6 x 0.75 m on castors')
def rc(g):
    c='#1b1c1f'; W,D,H=1.1,.6,.62; g.box(W,D,H,(0,0,.12),base=True,m='plastic',c=c,b=.006); a='#b4b8bc'
    for y in(-1,1):
        for z in(.12,.12+H): g.box(W+.008,.028,.028,(0,y*D/2,z),m='metal',c=a,b=.005)
        for x in(-1,1): g.box(.028,.028,H,(x*W/2,y*D/2,.12),base=True,m='metal',c=a,b=.005)
    for x in(-1,1):
        for z in(.12,.12+H): g.box(.028,D,.028,(x*W/2,0,z),m='metal',c=a,b=.005)
        for y in(-1,1):
            for z in(.13,.11+H): g.ball(.040,(x*(W/2-.004),y*(D/2-.004),z),10,m='metal',c='#c9ccd0')
            g.cyl(.05,.035,(x*(W/2-.12),y*(D/2-.10),.05),ax='x',m='rubber',c='#17171a',seg=18); g.box(.06,.07,.05,(x*(W/2-.12),y*(D/2-.10),.095),m='metal',c='#8d9195',b=.006)
    g.box(W+.010,.012,.022,(0,-D/2-.001,.12+H*.68),m='metal',c=a,b=.003); g.box(W+.010,D+.010,.022,(0,0,.12+H*.68),m='metal',c=a,b=.003)
    for x in(-.32,.32): g.box(.11,.014,.12,(x,-D/2-.006,.12+H*.68),m='steel',c='#9a9ea2',b=.004); g.lathe([(.024,0),(.026,.005),(0,.006)],(x,-D/2-.013,.12+H*.68),r=(90,0,0),m='metal',c='#c9ccd0',seg=14)
    g.text('THIS SIDE BROKE',.085,.002,'figx',at=(0,-D/2-.0035,.33),r=(90,0,0),m='plain',c='#d8d4c8')
@model('mic_stand','micStand',note='1.55 m')
def mic(g): 
    [g.tube([(0,0,.07),(.24*math.cos(a),.24*math.sin(a),.008)],.009,'metal','#2a2c2e',seg=8) for a in(pi/2,pi/2+tau/3,pi/2-tau/3)]; g.cyl(.010,1.35,(0,0,.06),base=True,m='metal',c='#3a3c3f',seg=10); g.cyl(.017,.75,(0,0,.06),base=True,m='metal',c='#1b1c1e',seg=12)
    with g.at(0,-.03,1.45,r=(35,0,0)): g.cyl(.013,.13,(0,0,-.03),r2=.020,m='metal',c='#1b1c1e',seg=14); g.ball(.027,(0,0,.055),16,m='steel',c='#a8acb0'); g.ring(.0265,.003,(0,0,.050),m='metal',c='#2a2c2e',seg=20,tube=5)
    g.tube([(0,-.02,1.38),(.03,.06,1.2),(.02,.03,.7),(-.02,.04,.2),(.05,.12,.01),(.3,.3,.008)],.0035,'rubber','#0c0c0d',n=26,seg=5)
@model('drum_kit','drumKit',note='five drums, three cymbals, 1.9 m wide')
def drum(g):
    c='#6a1418'
    def dr(at,r,h,rt=(0,0,0),head='#ece8dd'):
        with g.at(*at,r=rt):
            g.lathe([(r,0),(r,h)],m='car',c=c,seg=36); g.lathe([(r*.985,h-.002),(0,h+.002)],m='plastic',c=head,seg=36); g.lathe([(0,.002),(r*.985,.002)],m='plastic',c=head,seg=36); [g.ring(r+.004,.007,(0,0,z),m='chrome',c=CHR,seg=36,tube=7) for z in(.004,h-.004)]
            for i in range(8): a=i*tau/8; g.box(.014,.018,h*.5 if h<.3 else .10,((r+.009)*math.cos(a),(r+.009)*math.sin(a),h/2),r=(0,0,math.degrees(a)),m='chrome',c=CHR,b=.004); g.cyl(.003,h,((r+.012)*math.cos(a),(r+.012)*math.sin(a),h/2),m='chrome',c=CHR,seg=5,b=0)
    dr((0,-.12,.29),.28,.42,(90,0,0),'#17181a'); g.text('THE CEILING',.075,.002,'marc',at=(0,-.548,.30),r=(90,0,0),m='plain',c='#e8d9b0'); dr((-.20,.0,.66),.15,.19,(14,-8,0)); dr((.20,.0,.66),.16,.20,(14,8,0)); dr((.52,.36,.24),.20,.38); dr((-.46,.38,.56),.178,.14)
    for x,y in((.52,.36),): [g.cyl(.007,.50,(x+.215*math.cos(a),y+.215*math.sin(a),.0),base=True,m='chrome',c=CHR,seg=7) for a in(.4,2.5,4.6)]
    def stand(x,y,h): g.cyl(.010,h,(x,y,0),base=True,m='chrome',c=CHR,seg=9); [g.tube([(x,y,.28),(x+.22*math.cos(a),y+.22*math.sin(a),.008)],.007,'chrome',CHR,seg=6) for a in(.5,2.6,4.7)]
    stand(-.46,.38,.54)
    for x,y,h,r,t in((-.62,.02,1.22,.21,14),(.66,-.02,1.30,.25,-12),(-.78,.42,.84,.18,0),(-.78,.42,.875,.18,0)): 
        stand(x,y,h) if h!=.875 else None
        with g.at(x,y,h,r=(8 if t else 0,t,0)): g.lathe([(r,-.014),(r*.5,.004),(r*.24,.010),(r*.2,.028),(.006,.036),(0,.036)],m='metal',c='#c79a3e',seg=40,a=60); g.lathe([(r,-.0155),(r*.5,.002),(0,.02)][::-1],m='metal',c='#a8802e',seg=40,a=60,flip=False)
    g.cushion(.34,.34,.08,(.02,.74,.44),m='leather',c='#17181a',corner=.45,puff=.3); g.cyl(.018,.44,(.02,.74,0),base=True,m='chrome',c=CHR,seg=10); [g.tube([(.02,.74,.2),(.02+.2*math.cos(a),.74+.2*math.sin(a),.008)],.009,'chrome',CHR,seg=7) for a in(.5,2.6,4.7)]
@model('guitar_stand','heldGuitar, guitar',tint='p_car',note='electric guitar on a stand, 1.05 m')
def gui(g):
    O=[(-.02,.40),(-.10,.42),(-.155,.36),(-.12,.27),(-.13,.19),(-.175,.10),(-.13,.01),(0,-.02),(.13,.01),(.175,.10),(.13,.19),(.12,.27),(.15,.35),(.10,.40),(.03,.37)]; o=[tuple(p) for p in spline(np.array([(x,y,0) for x,y in O]),60,True)[:,:2]]
    with g.at(0,-.02,.16,r=(82,0,0)):
        g.extrude(o,.042,b=.008,seg=3,m='car',c=lambda x,y,z:tuple(np.array(lin('#b0581a')[:3])*max(.10,1-max(0,(math.hypot(x*1.1,(y-.16)*.9)-.08)/.12))),a=50); g.box(.052,.56,.020,(0,.56,.048),m='wood',c='#4a2f1f',b=.006); g.box(.055,.03,.012,(0,.10,.050),m='chrome',c=CHR,b=.003); [g.box(.085,.022,.012,(0,y,.049),m='plastic',c='#17181a',b=.004) for y in(.16,.28)]
        g.extrude([(-.026,.83),(.026,.83),(.040,.88),(.05,.99),(.0,1.03),(-.04,.97),(-.036,.88)],.016,b=.003,at=(0,0,.034),m='gloss',c='#17120f'); [g.cyl(.006,.022,(s*.034,.88+.035*i,.038),ax='x',m='chrome',c=CHR,seg=8) for s in(-1,1) for i in range(3)]; [g.box(.0009,.76,.0009,(-.018+.0072*i,.475,.0615),m='steel',c='#d8d8d8',b=0) for i in range(6)] if g.hi else None; [g.box(.050,.0015,.0015,(0,.83-.76*(1-2**(-k/12)),.0585),m='metal',c='#c9ccd0',b=0) for k in range(1,18)] if g.hi else None; [g.cyl(.010,.012,(.085+.02*k,.10-.03*k,.050),m='metal',c=GOLD,seg=12) for k in range(3)]
    [g.tube([(s*.02,.06,.45),(s*.16,-.10,.10),(s*.17,-.16,.015)],.009,'rubber','#17181a',n=10,seg=7) for s in(-1,1)]; g.tube([(0,.06,.45),(0,.24,.012)],.009,'rubber','#17181a',seg=7); [g.tube([(s*.10,-.12,.13),(s*.10,-.02,.12)],.010,'rubber','#17181a',seg=7) for s in(-1,1)]
@model('spot_light','stage light, truss lamp',hang=True,note='moving head, hangs from its clamp at the origin')
def spot(g):
    g.box(.10,.05,.06,(0,0,-.03),m='metal',c='#3a3c3f',b=.008); g.box(.32,.24,.11,(0,0,-.13),m='plastic',c='#17181a',b=.02,seg=3); [g.box(.045,.13,.30,(s*.17,0,-.33),m='plastic',c='#17181a',b=.02,seg=3) for s in(-1,1)]
    with g.at(0,0,-.40,r=(-28,0,0)): g.lathe([(0,.17),(.09,.16),(.12,.10),(.125,-.10),(.115,-.17),(.105,-.17),(.10,-.15),(0,-.15)][::-1],m='plastic',c='#1b1c1f',seg=28,a=40); g.lathe([(.098,-.145),(.06,-.160),(0,-.165)][::-1],m='glow',c='#ffe6c0',seg=24)
