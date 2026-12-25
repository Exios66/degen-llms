"""guest rooms, corridors, back of house"""
from reg import model
from kit import *
from cars import RUB,CHR
from lobby import BR,GOLD,WAL,CREAM,tlamp,seating
from casino import side
from bar import dch
LIN='#eeeae0'
@model('bed_king','hotelBed',seed=4,note='king bed 2.0 x 2.15 m, upholstered headboard, runner, six pillows')
def bed(g):
    W,L=1.95,2.05; g.box(W,L,.22,(0,0,.08),base=True,m='linen',c='#6d6250',b=.02); [g.box(.07,.07,.08,(x*(W/2-.10),y*(L/2-.1),0),base=True,m='dark',c=WAL,b=.005) for x in(-1,1) for y in(-1,1)]; g.cushion(W,L,.26,(0,0,.30),m='linen',c=LIN,corner=.03,puff=.06,pipe='#d8d2c4')
    n=26
    def duvet(u,v):
        x=(u-.5)*2; y=-L/2-.055+(.105*(v/.10)**3 if v<.10 else .105+(L*.72-.105)*(v-.10)/.90); X=x*1.10; d=max(0,abs(X)-.94); z=.585-.035*max(0,abs(X)-.80)**2*8; xx=np.sign(X)*min(abs(X),.94+.07*min(1,d/.16)**.6)*(W/2+.0)/.95; f=max(0,.10-v)/.10; ds,df=min(1,d/.16)**1.4*.30,.25*f**1.15; z-=max(ds,df)+.02*min(ds,df)/.3; w=.010*math.sin(9*x+4*v)*math.sin(7*v+3)+.007*math.sin(23*x+11*v)+.006*math.sin(31*v-9*x); return (xx+w*.6*(d>0),y-.0*f+.03*f,z+w)
    g.grid(duvet,40,30,m='linen',c=LIN,a=80,lo=.45); 
    def fold(u,v): x,y,z=duvet(u,.80+.18*v); return (x*1.004,y+.05,z+.008+.026*math.sin(pi*v)**.6)
    g.grid(fold,34,8,m='linen',c='#f6f3ec',a=80)
    def run(u,v): x,y,z=duvet(u,.14+.26*v); return (x*1.016,y,z+.013+.004*math.sin(pi*v))
    g.grid(run,34,8,m='velvet',c='#1f4a4d',a=80); 
    for x,y,z,r,w,h,c,m in((-.50,.735,.60,68,.74,.48,LIN,'linen'),(.50,.735,.60,68,.74,.48,LIN,'linen'),(-.47,.55,.61,54,.70,.46,'#f6f3ec','linen'),(.47,.55,.61,54,.70,.46,'#f6f3ec','linen'),(0,.38,.62,52,.60,.36,'#a4793a','velvet')):
        with g.at(x,y,z,r=(r,g.rnd(-3,3),g.rnd(-3,3))): g.cushion(w,h,.19,(0,h*.42,-.06),m=m,c=c,puff=.62,corner=.09,pipe=c)
    g.box(W+.30,.10,1.28,(0,L/2+.05,.10),base=True,m='dark',c=WAL,b=.008); k=9
    for i in range(k): w=(W+.24)/k; g.cushion(w-.006,1.06,.07,(-(W+.24)/2+w*(i+.5),L/2-.0,.80),r=(90,0,0),m='velvet',c='#8a7a62',corner=.05,puff=.35)
@model('nightstand','hotelNightstand',note='bedside table with lamp, clock and phone, 1.15 m with lamp')
def ns(g):
    g.box(.55,.42,.40,(0,0,.12),base=True,m='dark',c=WAL,b=.006); [g.box(.51,.012,.17,(0,-.214,.145+.185*i),base=True,m='dark',c='#5d3c26',b=.004) or g.box(.16,.018,.014,(0,-.224,.27+.185*i),m='metal',c=GOLD,b=.004) for i in range(2)]; g.box(.57,.44,.018,(0,0,.52),base=True,m='marble',c='#d9d0c0',b=.004); [g.cyl(.013,.12,(x*.23,y*.16,0),base=True,m='metal',c=GOLD,seg=10) for x in(-1,1) for y in(-1,1)]
    with g.at(.10,.06,.538): tlamp(g)
    with g.at(-.16,-.05,.538,r=(0,0,12)): g.box(.13,.07,.06,base=True,m='plastic',c='#17181a',b=.012,seg=3); g.quad(.11,.042,ART('phone'),(0,-.0355,.032),m='screen')
@model('writing_desk','hotelWritingDesk, desk',note='1.4 m desk with lamp, folder and phone')
def wd(g):
    g.box(1.4,.62,.035,(0,0,.735),base=True,m='dark',c=WAL,b=.005); g.box(1.34,.54,.10,(0,.02,.635),base=True,m='dark',c='#5d3c26',b=.004); [g.box(.42,.012,.075,(-.45+.45*i,-.255,.648),base=True,m='dark',c=WAL,b=.003) or g.box(.10,.016,.012,(-.45+.45*i,-.266,.685),m='metal',c=GOLD,b=.003) for i in range(3)]
    for x in(-1,1): [g.tube([(x*.63,y*.25,.64),(x*.65,y*.27,0)],[.020,.012],'metal',GOLD,seg=9) for y in(-1,1)]
    with g.at(.50,.14,.77): tlamp(g)
    with g.at(-.05,-.10,.771,r=(0,0,4)): g.box(.33,.24,.008,base=True,m='leather',c='#1f4a4d',b=.002); g.box(.20,.14,.002,(.02,0,.008),base=True,r=(0,0,-8),m='plain',c='#f2ede0',b=0); g.tube([(-.10,-.05,.013),(.02,-.03,.013)],.004,'metal',GOLD,seg=7)
    import lobby
    with g.at(-.48,.10,.77,r=(0,0,14)): lobby.ph(g)
@model('desk_chair','hotelDeskChair, office chair',tint='p_leather',note='swivel chair, 0.95 m')
def dc(g):
    for i in range(5): a=i*tau/5+pi/2; g.tube([(0,0,.10),(.14*math.cos(a),.14*math.sin(a),.085),(.29*math.cos(a),.29*math.sin(a),.065)],[.026,.020,.014],'chrome',CHR,n=6,seg=8); g.cyl(.028,.040,(.29*math.cos(a),.29*math.sin(a),.029),ax='x',m='rubber',c='#17171a',seg=14)
    g.cyl(.026,.32,(0,0,.09),base=True,m='chrome',c=CHR,seg=14); g.cushion(.50,.48,.10,(0,0,.42),m='leather',c='#2a1f1a',corner=.14,puff=.3,pipe='#17100d')
    with g.at(0,.215,.50,r=(79,0,0)): g.cushion(.46,.46,.09,(0,.24,-.02),m='leather',c='#2a1f1a',corner=.14,puff=.3,pipe='#17100d')
    g.box(.06,.03,.22,(0,.265,.44),r=(-8,0,0),m='chrome',c=CHR,b=.006); [g.tube([(s*.25,-.08,.47),(s*.285,-.06,.66),(s*.285,.14,.67),(s*.24,.24,.60)],.013,'chrome',CHR,n=18,seg=8) or g.box(.05,.22,.025,(s*.285,.03,.678),m='leather',c='#17100d',b=.010,seg=3) for s in(-1,1)]
@model('tv_console','hotelTv, television, minibar',note='65 inch television on a 2 m sideboard')
def tv(g):
    W=2.0; g.box(W,.46,.52,(0,0,.10),base=True,m='dark',c=WAL,b=.006); g.box(W+.03,.48,.022,(0,0,.62),base=True,m='marble',c='#26241f',b=.004); [g.box(W/4-.02,.012,.48,(-W/2+W/4*(i+.5),-.233,.12),base=True,m='dark',c='#5d3c26',b=.004) or g.box(.012,.02,.16,(-W/2+W/4*(i+.5)+(.17 if i%2==0 else -.17),-.245,.38),m='metal',c=GOLD,b=.004) for i in range(4)]; [g.cyl(.016,.10,(x*(W/2-.12),y*.16,0),base=True,m='metal',c=GOLD,seg=10) for x in(-1,1) for y in(-1,1)]
    g.box(1.46,.035,.84,(0,.06,.70),base=True,m='plastic',c='#0d0e0f',b=.005); g.quad(1.43,.805,ART('tv'),(0,.0418,1.122),m='screen'); g.box(.60,.22,.012,(0,.06,.642),base=True,m='metal',c='#2a2c2e',b=.004); g.box(.10,.03,.10,(0,.075,.645),base=True,m='metal',c='#2a2c2e',b=.004)
    import bar; bar.shelfrow(g,.72,.95,-.04,.642,3)
@model('tv_wall','television, casinoLed, screens',hang=True,note='television to hang, 1.45 m wide')
def tvw(g): g.box(1.46,.045,.84,(0,.024,0),m='plastic',c='#0d0e0f',b=.005); g.quad(1.43,.805,ART('tv'),(0,-.0002,0),m='screen')
for i in range(3): model(f'painting_{i+1}','hotelArt, casinoPainting',hang=True,note='framed painting 0.9 x 1.2 m')(lambda g,i=i:pic(g,f'painting{i+1}'))
def pic(g,n,w=.90,h=1.2):
    g.quad(w-.13,h-.13,ART(n),(0,-.010,0),m='print'); P=[(-.0,.0),(.0,-.022),(.012,-.030),(.030,-.026),(.045,-.034),(.060,-.028),(.065,-.0)]
    R=[[(sx*(w/2-.065+p),d,sz*(h/2-.065+p)) for p,d in P] for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1))]; g.loft(R,m='metal',c='#a8803c',closed=False,a=30); g.box(w-.02,.012,h-.02,(0,.006,0),m='dark',c=WAL,b=0)
@model('mirror_round','mirror',hang=True,note='0.9 m, brass rim')
def mir(g): g.lathe([(0,0),(.44,0)][::-1],r=(90,0,0),at=(0,-.012,0),m='chrome',c='#e6ebee',seg=56); g.ring(.445,.014,(0,-.010,0),ax='y',m='metal',c=GOLD,seg=56); g.cyl(.44,.012,(0,-.004,0),ax='y',m='dark',c=WAL,seg=40)
@model('kiosk','kiosk',note='touch kiosk, 1.65 m')
def kio(g):
    g.box(.52,.42,.03,base=True,m='metal',c='#9fa3a7',b=.006); g.box(.34,.14,.96,(0,.03,.03),base=True,m='gloss',c='#17181a',b=.03,seg=3); g.box(.10,.004,.34,(0,-.042,.40),m='soft',c='#c79a4e',b=0)
    with g.at(0,-.01,1.24,r=(-14,0,0)): g.box(.52,.07,.72,m='gloss',c='#17181a',b=.02,seg=3); g.quad(.47,.62,ART('notice'),(0,-.0355,.02),m='screen'); g.box(.12,.006,.02,(0,-.036,-.325),m='metal',c='#c79a4e',b=.002)
    g.box(.13,.10,.10,(.16,-.07,.80),m='plastic',c='#2a2c2e',b=.012); g.box(.08,.006,.008,(.16,-.1215,.82),m='soft',c='#36d06a',b=0)
@model('recliner','reclinerTier, race book seat',tint='p_leather',note='cinema chair of the race book, 1.05 m')
def rec(g):
    c='#2a1f1a'; p='#17100d'; g.box(.84,.80,.22,(0,0,.06),base=True,m='leather',c=c,b=.03,seg=3); g.cushion(.54,.60,.18,(0,-.09,.26),m='leather',c=c,corner=.09,puff=.3,pipe=p)
    with g.at(0,.20,.36,r=(72,0,0)): g.cushion(.54,.44,.18,(0,.18,-.04),m='leather',c=c,corner=.09,puff=.4,pipe=p); g.cushion(.50,.26,.17,(0,.485,-.025),m='leather',c=c,corner=.12,puff=.5,pipe=p)
    for s in(-1,1): g.box(.15,.78,.34,(s*.345,-.0,.26),base=True,m='leather',c=c,b=.05,seg=4); g.lathe([(.040,.0),(.044,.004),(.040,.008),(.036,.002),(.036,-.05),(0,-.05)],(s*.345,-.26,.598),m='chrome',c=CHR,seg=20)
    g.box(.54,.06,.20,(0,-.40,.10),base=True,m='leather',c=c,b=.025,seg=3)
@model('telescope','telescope',note='brass telescope on a tripod, 1.6 m')
def tel(g):
    for i in range(3): a=i*tau/3+pi/2; g.tube([(.04*math.cos(a),.04*math.sin(a),1.22),(.40*math.cos(a),.40*math.sin(a),0)],[.018,.013],'dark',WAL,seg=9); g.tube([(.21*math.cos(a),.21*math.sin(a),.63),(0,0,.60)],.006,'metal',GOLD,seg=6)
    g.lathe([(0,1.20),(.06,1.20),(.06,1.25),(.025,1.28),(.022,1.36),(0,1.36)],m='metal',c=GOLD,seg=20)
    with g.at(0,0,1.40,r=(102,0,0)): g.lathe([(0,.52),(.045,.52),(.050,.51),(.050,.42),(.042,.41),(.042,.0),(.045,-.01),(.034,-.02),(.034,-.24),(.037,-.25),(.026,-.26),(.026,-.42),(.034,-.43),(.034,-.46),(0,-.46)][::-1],m='metal',c=GOLD,seg=24,a=30); g.lathe([(.042,.35),(.0425,.05)][::-1],k=1.012,m='leather',c='#4a1c14',seg=24); g.lathe([(0,.523),(.044,.521)][::-1],m='dglass',c='#0a1418',seg=20)
@model('pinball','pinball',note='pinball machine, 1.9 m')
def pin(g):
    [g.cyl(.022,.62,(x*.25,y,0),base=True,m='chrome',c=CHR,seg=10) for x in(-1,1) for y in(-.60,.55)]; side(g,.56,[(-.66,.62),(-.66,.84),(.62,1.0),(.62,.56)],'gloss','#5a1418',b=.008,a=30); side(g,.68,[(.40,.98),(.40,1.72),(.62,1.76),(.62,.98)],'gloss','#17181a',b=.01,a=30)
    q=ART('board_slots'); g.quad(.62,.62,(q[0],q[1],q[2],q[3]),(0,.396,1.40),m='screen')
    with g.at(0,-.02,.925,r=(7.1,0,0)): q=ART('felt_poker'); g.quad(.50,1.16,(q[0],q[1],q[2],q[3]),(0,0,.012),(0,0,0),m='card',c='#c9a0d8'); [g.lathe([(0,0),(.034,0),(.030,.03),(.040,.034),(.040,.042),(0,.046)],(x,y,.014),m='gloss',c=c,seg=18) or g.ring(.034,.005,(x,y,.030),m='soft',c='#ffd27a',seg=18,tube=6) for x,y,c in((-.10,.22,'#c4262a'),(.10,.28,'#1f5a9a'),(.0,.10,'#d8a01c'))]; [g.box(.10,.018,.02,(s*.075,-.44,.024),r=(0,0,s*28),m='plastic',c='#e8d9b0',b=.008) for s in(-1,1)]; g.ball(.0135,(.21,-.30,.028),12,m='chrome',c=CHR)
    with g.at(0,-.02,.965,r=(7.1,0,0)): g.quad(.52,1.20,(0,0,1,1),(0,0,.018),(0,0,0),m='glass',c=(.9,.95,.95,.04)); [g.box(.03,1.24,.03,(s*.272,0,.006),m='chrome',c=CHR,b=.006) for s in(-1,1)]; g.box(.57,.04,.04,(0,-.62,.0),m='chrome',c=CHR,b=.008)
@model('fire_extinguisher','extinguisher',note='0.55 m')
def fx(g): g.lathe([(0,0),(.075,0),(.08,.012),(.08,.40),(.062,.445),(.025,.465),(.022,.48),(0,.48)],m='gloss',c='#a81c1a',seg=26,a=50); g.cyl(.018,.05,(0,0,.47),base=True,m='metal',c='#c9a14c',seg=12); g.box(.022,.13,.012,(0,-.03,.535),r=(8,0,0),m='metal',c='#2a2c2e',b=.004); g.tube([(0,.03,.50),(.05,.07,.46),(.092,.02,.34),(.090,0,.14)],.009,'rubber','#101112',n=14,seg=7); g.quad(.09,.14,ART('label3'),(0,-.0815,.24),m='print')
@model('folding_chair','chairRow',note='grey steel folding chair')
def fch(g):
    c='#5a5e62'; [g.tube([(s*.20,-.24,0),(s*.195,.10,.62),(s*.185,.19,.86)],.010,'paint',c,n=8,seg=7) or g.tube([(s*.18,.24,0),(s*.18,-.20,.45)],.010,'paint',c,seg=7) for s in(-1,1)]; g.tube([(-.185,.19,.86),(.185,.19,.86)],.010,'paint',c,seg=7); g.cushion(.38,.38,.035,(0,-.01,.435),m='paint',c=c,corner=.10,puff=.2); g.grid(lambda u,v:((u-.5)*.37,.135+.05*v+.025*math.sin(pi*u),.63+.21*v),10,4,m='paint',c=c,a=70,back=-.010)
