"""bars, clubs and stages after dark"""
from reg import model
from kit import *
from cars import RUB,CHR
from lobby import shade,BR,GOLD,WAL,CREAM
from bar import candle,bottle,GL
from casino import side
BRZ='#4a3323'; NAVY='#1d2f55'; OCHRE='#b98a34'; BLK='#0c0b0c'
# ---------------------------------------------------------------- the lounge at the top of the W
@model('sofa_long','skyfallSofa',tint='p_linen',note='low sofa 3.6 m of dark wool on a black plinth, one bolster lying across it')
def sofa_long(g):
    W=3.6; g.box(W-.18,.72,.13,base=True,m='gloss',c=BLK,b=.015); g.box(W-.06,.84,.12,(0,0,.12),base=True,m='linen',c=NAVY,b=.035,seg=3)
    for i in(0,1):
        x=(i-.5)*W/2; g.cushion(W/2-.012,.86,.20,(x,-.01,.225),m='linen',c=NAVY,puff=.16,corner=.07,pipe='#14223f',sag=.010)
        with g.at(x,.40,.40,r=(79,0,0)): g.cushion(W/2-.016,.44,.20,(0,.20,-.0),m='linen',c='#22365f',puff=.30,corner=.09,pipe='#14223f')
    with g.at(-.62,-.03,.545,r=(0,0,7)): g.lathe([(0,-.31),(.118,-.31),(.135,-.295),(.139,-.27),(.139,.27),(.135,.295),(.118,.31),(0,.31)],r=(90,0,0),m='boucle',c=OCHRE,seg=30,a=50); [g.ring(.136,.006,(0,s*.297,0),ax='y',m='linen',c='#8a6420',seg=30,tube=6) for s in(-1,1)]
    with g.at(1.38,.10,.43,r=(66,8,-9)): g.cushion(.46,.42,.14,(0,.20,-.0),m='linen',c='#c9b58c',puff=.72,corner=.09,pipe='#7a6a4e')
@model('candle_table','skyfallTable, candle table',note='low round black table, 0.92 m, candles standing in a glass bowl')
def candle_table(g):
    g.lathe([(0,0),(.25,0),(.26,.008),(.25,.02),(.09,.034),(.05,.06),(.045,.32),(.07,.385),(0,.385)],m='metal',c=BRZ,seg=36,a=50); g.lathe([(0,.385),(.44,.385),(.455,.393),(.46,.405),(.455,.425),(.445,.432),(0,.432)],m='gloss',c=BLK,seg=64,a=40); g.ring(.459,.005,(0,0,.407),m='metal',c=GOLD,seg=64,tube=6)
    with g.at(.06,-.03,.432): g.lathe([(0,0),(.07,0),(.09,.006),(.17,.05),(.205,.10),(.201,.102),(.165,.055),(.085,.013),(0,.010)],m='glass',c=(.75,.86,.92,.14),seg=40,a=60); [g.cyl(.046,h,(x,y,.012),base=True,m='soft',c=c,b=.007,seg=20) or g.cyl(.0018,.012,(x,y,.012+h),base=True,m='plain',c='#17110c',seg=5,b=0) or flames(g,(x,y,.012+h+.006),.055,.024,2,i*2) for i,(x,y,h,c) in enumerate(((-.055,.02,.085,'#c98a4a'),(.055,-.015,.135,'#b8641c')))]
def drumshade(g,at,r,h,c='#e09a48',rib=BRZ,n=26):
    """pleated drum: lit cloth between thin upright wires"""
    with g.at(*at):
        g.lathe([(r,0),(r,h)],m='soft',c=lambda x,y,z:tuple(v*(.62+.55*math.sin(pi*min(1,max(0,z/h)))**1.0) for v in lin(c)[:3]),seg=n*2,a=80); g.lathe([(0,h-.006),(r-.002,h-.006)][::-1],m='soft',c='#ffdca0',seg=24); g.lathe([(0,.006),(r-.002,.006)],m='soft',c='#ffe2b0',seg=24)
        for i in range(n if g.hi else n//2): a=i*tau/(n if g.hi else n//2); g.box(.005,.005,h,(r*1.004*math.cos(a),r*1.004*math.sin(a),0),base=True,r=(0,0,math.degrees(a)),m='metal',c=rib,b=0)
        [g.ring(r+.003,.006,(0,0,z),m='metal',c=GOLD,seg=40,tube=6) for z in(.0,h)]
@model('drum_lamp','drum lamp',note='bar lamp 0.55 m, pleated drum on a brass stem')
def drum_lamp(g): g.lathe([(0,0),(.09,0),(.095,.006),(.09,.014),(.02,.024),(.009,.04),(.009,.33),(0,.33)],m='metal',c=GOLD,seg=28,a=50); drumshade(g,(0,0,.30),.14,.24)
@model('drum_sconce','wall drum lamp',hang=True,note='the same as a wall lamp, origin on the wall in the middle of the shade')
def drum_sconce(g): g.box(.09,.018,.26,(0,-.009,0),m='metal',c=BRZ,b=.005); g.tube([(0,-.01,-.02),(0,-.10,-.02)],.008,'metal',GOLD,seg=8); drumshade(g,(0,-.16,-.16),.105,.32,n=20)
@model('drum_pendant','hanging drum lamp',hang=True,note='drum 0.6 m across on a rod of 1.1 m, origin at the ceiling')
def drum_pendant(g): g.lathe([(0,0),(.06,0),(.06,-.02),(0,-.03)][::-1],m='metal',c=BRZ,seg=20); g.cyl(.007,1.1,(0,0,-1.1),base=True,m='metal',c=GOLD,seg=8); drumshade(g,(0,0,-1.42),.30,.34,n=44)
LIQ=('#c9781a','#a84f0e','#dba63c','#b88a24','#7d2f08','#d9c79a','#4d5a1c','#b8691a','#6e1a0c','#8fb0a4','#cf8f2a','#9c4410','#e0b45a','#d6d2c0')
def litbottle(g,at,i,back=1.):
    """a bottle with the light under and behind it: what is in it glows, most near its foot"""
    k=int(g.rnd(0,6.99)); c=LIQ[int(g.rnd(0,len(LIQ)-.01))]; P=((.037,.20,.245,.31),(.034,.17,.215,.28),(.043,.13,.165,.235),(.030,.24,.262,.325),(.041,.155,.19,.27),(.036,.215,.25,.32),(.045,.10,.20,.30))[k]; r,s,n,h=P; full=s*g.rnd(.45,1.0); nr=.0135; cl=lin(c)[:3]
    with g.at(*at,r=(0,0,g.rnd(0,360))):
        ns=(14 if g.hi else 8); g.lathe([(0,.004),(r-.003,.004),(r-.003,full*.5),(r-.003,full),(0,full)],m='soft',c=lambda x,y,z:tuple(v*back*(1.0-.72*min(1,z/.2)**.8) for v in cl),seg=ns,a=70)
        g.lathe([(0,0),(r-.002,0),(r,.005),(r,s),(r*.82,s+(n-s)*.35),(nr+.002,n),(nr,h),(nr*.7,h)],m='glass',c=(*[.35+.6*v for v in cl],.22),seg=ns,a=60); g.cyl(.0155,.026,(0,0,h-.004),base=True,m='dark' if k%2 else 'metal',c='#1a120c' if k%2 else GOLD,b=0,seg=8 if g.hi else 6)
        if g.rnd()<.75: q=ART(f'label{int(g.rnd(0,7.99))+1}'); z0,z1=s*.28,s*.80; g.grid(lambda u,v:((r+.0007)*math.sin((u-.5)*2.2),-(r+.0007)*math.cos((u-.5)*2.2),z0+(z1-z0)*v),6 if g.hi else 3,1,m='print',uv=lambda u,v:(q[0]+(q[2]-q[0])*u,q[1]+(q[3]-q[1])*v),c='#a89878',a=70)
for j in range(3):
    @model(f'lit_bottles_{j+1}','row of lit bottles',seed=31+j,note='one metre of bottles, two deep, lit from below and behind')
    def lit_bottles(g):
        for row,(y,n) in enumerate(((.065,9),(-.05,8))): [litbottle(g,((i+.5)/n-.5+g.rnd(-.012,.012),y+g.rnd(-.012,.012),0),i,(1.,.8)[row]) for i in range(n)]
@model('hurricane_trio','candleLanterns',note='three glass cylinders with candles on a bronze tray, 0.6 m high')
def hurricane(g):
    g.lathe([(0,0),(.29,0),(.30,.006),(.30,.022),(.288,.022),(.284,.010),(0,.010)],m='metal',c=BRZ,seg=44,a=40)
    for i,(x,y,r,h,ch) in enumerate(((-.10,.07,.095,.58,.30),(.13,.06,.082,.42,.20),(.02,-.14,.076,.30,.13))): g.lathe([(0,.010),(r,.010),(r,h),(r-.003,h),(r-.003,.016),(0,.016)],(x,y,0),m='glass',c=(.95,.97,.96,.07),seg=30,a=40); g.cyl(.036,ch,(x,y,.016),base=True,m='soft',c=lambda X,Y,Z,ch=ch:tuple(v*(.28+.8*max(0,Z/ch)**2) for v in lin('#e8b070')[:3]),b=.005,seg=18); flames(g,(x,y,.022+ch),.055,.024,2,i)
# ---------------------------------------------------------------- the music hall
TOLEX='#141315'; OAK='#7a4d28'
@model('amp_stack','ampStack',note='valve head on a cabinet with four loudspeakers, 1.5 m')
def amp_stack(g):
    g.box(.76,.36,.74,(0,0,.07),base=True,m='leather',c=TOLEX,b=.018); g.box(.68,.006,.62,(0,-.181,.12),base=True,m='boucle',c='#6e5a34',b=.002); [g.box(.70,.012,.012,(0,-.184,z),m='metal',c=GOLD,b=.003) for z in(.115,.745)]; [g.box(.012,.012,.64,(s*.347,-.184,.43),m='metal',c=GOLD,b=.003) for s in(-1,1)]
    [g.ring(.125,.004,(x,-.186,z),ax='y',m='boucle',c='#4a3a20',seg=30,tube=5) for x in(-.165,.165) for z in(.275,.585)]; [g.cyl(.028,.05,(x,y,.045),ax='x',m='rubber',c=RUB,seg=14) for x in(-.33,.33) for y in(-.12,.12)]; [g.box(.03,.05,.07,(x,-.02,.035),m='metal',c='#2a2a2c',b=.004) for x in(-.33,.33)]
    g.box(.72,.27,.27,(0,.02,.815),base=True,m='leather',c=TOLEX,b=.018); g.box(.64,.004,.095,(0,-.117,.975),m='metal',c='#b8a070',b=.002); g.box(.64,.005,.10,(0,-.117,.875),m='boucle',c='#6e5a34',b=.002); [g.lathe([(0,0),(.013,0),(.013,.010),(.009,.018),(0,.018)],(-.25+.062*i,-.119,.975),r=(90,0,0),m='plastic',c='#17120e',seg=14) for i in range(8)]; g.cyl(.008,.006,(.285,-.121,.975),ax='y',m='glow',c='#ff3a20',seg=10,b=0); g.text('HARDTACK',.036,.004,font='marc',at=(0,-.121,.875),r=(90,0,0),m='metal',c=GOLD); g.tube([(-.12,.02,1.085),(-.10,.02,1.112),(.10,.02,1.112),(.12,.02,1.085)],.011,'leather','#241c16',seg=8)
    [g.box(.05,.05,.05,(s*.362,y,z),m='metal',c='#3a3a3c',b=.012) for s in(-1,1) for y in(-.162,.162) for z in(.09,.79)] if g.hi else 0
    [g.tube([(-.24,-.12,.98),(-.27,-.20,.80),(-.36,-.26,.3),(-.44,-.30,.012),(-.7,-.42,.010),(-.55,-.70,.010),(-.2,-.62,.010)],.0045,'rubber','#111',n=26,seg=5)]
def saxophone(g):
    body=[(0,.0,.62),(0,.0,.30),(0,-.02,.13),(0,-.09,.07),(0,-.16,.13),(0,-.185,.24),(0,-.20,.36)]; P=spline(np.array(body),40); g.tube(P,[.012+.024*(i/39)**1.1+(.045*max(0,(i-33)/6)**2.0) for i in range(40)],'metal','#d9a441',seg=18); g.tube([(0,0,.62),(0,0,.665),(0,.03,.70),(0,.09,.705),(0,.13,.69)],[.0125,.012,.011,.009,.008],'metal','#d9a441',n=16,seg=12); g.tube([(0,.115,.697),(0,.155,.683),(0,.195,.668)],[.011,.011,.006],'plastic','#141214',seg=12); g.ring(.071,.004,(0,-.2015,.372),m='metal',c='#e8bc5a',seg=26,tube=6)
    for i in range(9): z=.18+.045*i; g.lathe([(0,0),(.017-.0006*i,0),(.0175-.0006*i,.004),(.012,.007),(0,.006)],(0,-.034+.002*i,z),r=(90,0,0),m='metal',c='#e6c070',seg=14); g.ball(.004,(.012,-.043+.002*i,z),m='porcelain',c='#efe8dc',seg=8)
    [g.tube([(s*.030,.0,.12),(s*.034,.0,.36),(s*.024,.0,.60)],.0028,'metal','#c8953a',seg=6) for s in(-1,1)]; [g.lathe([(0,0),(.022,0),(.022,.004),(0,.007)],(s*.034,-.10+.02*i,.10+.03*i),r=(0,90*s,0),m='metal',c='#e6c070',seg=14) for s,i in((1,0),(1,2),(-1,1))]
@model('held_sax','heldHorn',note='tenor saxophone where a standing player holds it (feet at the origin, facing -Y)')
def held_sax(g):
    with g.at(.05,-.21,.78,r=(-18,14,0)): saxophone(g)
@model('sax_stand','',note='saxophone on its stand')
def sax_stand(g):
    with g.at(0,0,.12,r=(-14,0,0)): saxophone(g)
    [g.tube([(0,.03,.20),(.20*math.sin(a),.03+.20*math.cos(a),.012)],.008,'rubber',RUB,seg=7) for a in(.6,-.6,3.14)]; g.tube([(0,.03,.20),(0,.07,.42),(-.05,.0,.44)],.007,'rubber',RUB,seg=7); g.tube([(0,.07,.42),(.05,.0,.44)],.007,'rubber',RUB,seg=7)
@model('held_trumpet','',note='trumpet at the lips of a standing player (feet at the origin, facing -Y)')
def held_trumpet(g):
    with g.at(0,-.11,1.60,r=(4,0,0)):
        c='#dcae4e'; g.tube([(0,0,0),(0,-.10,0),(0,-.33,0),(0,-.375,-.035),(0,-.33,-.075),(0,-.12,-.075),(0,-.075,-.04),(0,-.12,-.002),(.0,-.2,-.0)],.0058,'metal',c,n=40,seg=10); g.tube([(.012,-.12,-.012),(.012,-.34,-.012),(.012,-.44,-.012),(.012,-.50,-.012),(.012,-.525,-.012)],[.006,.009,.018,.038,.060],'metal',c,n=18,seg=20,cap=False); g.ring(.0605,.003,(.012,-.526,-.012),ax='y',m='metal',c='#e8c068',seg=26,tube=6); g.lathe([(.004,0),(.0045,.05),(.012,.07),(.0135,.075),(.009,.076),(.004,.070)],(0,-.07,0),r=(-90,0,0),m='chrome',c=CHR,seg=16)
        [(g.cyl(.0095,.115,(0,-.17-.026*i,-.10),base=True,m='metal',c=c,seg=14),g.cyl(.0035,.02,(0,-.17-.026*i,.015),base=True,m='chrome',c=CHR,seg=8),g.cyl(.008,.004,(0,-.17-.026*i,.035),base=True,m='porcelain',c='#efe8dc',seg=12)) for i in range(3)]
def eguitar(g,c='#7a1410'):
    O=[(-.02,.40),(-.10,.42),(-.155,.36),(-.12,.27),(-.13,.19),(-.175,.10),(-.13,.01),(0,-.02),(.13,.01),(.175,.10),(.13,.19),(.12,.27),(.15,.35),(.10,.40),(.03,.37)]; o=[tuple(p) for p in spline(np.array([(x,y,0) for x,y in O]),54,True)[:,:2]]; g.extrude(o,.042,b=.008,seg=3,m='car',c=lambda x,y,z:tuple(np.array(lin(c)[:3])*max(.10,1-max(0,(math.hypot(x*1.1,(y-.16)*.9)-.08)/.12))),a=50); g.box(.052,.56,.020,(0,.56,.048),m='wood',c='#4a2f1f',b=.006); g.box(.055,.03,.012,(0,.10,.050),m='chrome',c=CHR,b=.003); [g.box(.085,.022,.012,(0,y,.049),m='chrome',c='#c8b070',b=.004) for y in(.16,.28)]
    g.extrude([(-.026,.83),(.026,.83),(.040,.88),(.05,.99),(.0,1.03),(-.04,.97),(-.036,.88)],.016,b=.003,at=(0,0,.034),m='gloss',c='#17120f'); [g.cyl(.006,.022,(s*.034,.88+.035*i,.038),ax='x',m='chrome',c=CHR,seg=8) for s in(-1,1) for i in range(3)]
@model('held_guitar','heldGuitar',tint='p_car',note='electric guitar across a standing player (feet at the origin, facing -Y), with its strap')
def held_guitar(g):
    with g.at(-.10,-.19,1.02,r=(90,0,0)):
        with g.at(0,0,0,r=(0,0,-68)):
            with g.at(0,-.18,0): eguitar(g)
    g.tube([(-.25,-.17,1.06),(-.20,.06,1.28),(-.02,.12,1.47),(.13,.0,1.50),(.16,-.13,1.36),(.10,-.19,1.15)],.02,'leather','#2a1a12',n=26,seg=6,prof=[(-.022,-.0016),(.022,-.0016),(.022,.0016),(-.022,.0016)])
@model('double_bass','uprightBass',note='upright bass on its spike, 1.85 m, leaning back a little')
def double_bass(g):
    W=[(0,0),(.13,.004),(.245,.045),(.325,.135),(.338,.24),(.300,.36),(.225,.455),(.208,.53),(.222,.62),(.250,.72),(.240,.84),(.185,.955),(.105,1.04),(.045,1.10)]; P=spline(np.array([(x,y,0) for x,y in W]+[(-x,y,0) for x,y in W[::-1][:-1]]),90,True)[:,:2]; c=lambda x,y,z:tuple(np.array(lin('#8a3f14')[:3])*(.42+.62*math.exp(-((x/.19)**2+((y-.45)/.42)**2)))); C=np.array([0,.5])
    with g.at(0,0,.16,r=(82,0,0)):
        side_=[[(x,y,z) for x,y in P] for z in(-.10,.10)]; g.loft(side_,m='gloss',c='#5a260c',cap=(False,False),a=60)
        for s in(-1,1): g.loft([[((x)*k,C[1]+(y-C[1])*(1-(1-k)*.62),s*(.10+h)) for x,y in(P if s>0 else P[::-1])] for k,h in((1.03,-.004),(1.03,.004),(.93,.010),(.70,.030),(.40,.044),(.12,.050))],m='gloss',c=c,cap=(False,True),a=70)
        for s in(-1,1): g.tube([(s*.075,.62,.139),(s*.105,.58,.136),(s*.088,.50,.140),(s*.125,.42,.134),(s*.150,.38,.128)],.006,'plain','#0a0605',n=18,seg=5)
        g.box(.050,.95,.034,(0,1.42,.125),m='wood',c='#4a200c',b=.012); g.box(.060,.86,.014,(0,1.02,.160),r=(2.2,0,0),m='gloss',c='#0f0b0a',b=.006); g.box(.13,.012,.12,(0,.44,.200),m='wood',c='#c8a070',b=.003,taper=.4); g.extrude([(-.02,.03),(.02,.03),(.045,.33),(-.045,.33)],.018,b=.004,at=(0,0,.155),m='gloss',c='#0f0b0a')
        for i in range(4): x=-.018+.012*i; g.tube([(x*.6,.31,.178),(x*1.5,.44,.262),(x*.8,1.83,.150)],.0013,'steel','#c8c4b8',seg=4)
        g.tube([(0,1.86,.125),(0,1.96,.115),(0,2.02,.085),(0,2.03,.045),(0,1.995,.030),(0,1.975,.055)],[.026,.024,.022,.020,.016,.010],'wood','#4a200c',n=18,seg=10); [(g.tube([(0,1.89+.045*i,.12),(s*.075,1.89+.045*i,.105)],.005,'metal',GOLD,seg=7),g.box(.004,.028,.028,(s*.085,1.89+.045*i,.105),m='metal',c=GOLD,b=.004)) for s in(-1,1) for i in(0,1)]
        g.cyl(.006,.18,(0,-.10,0),ax='y',m='steel',c='#b0b0b0',seg=8)
@model('bottle_tree','bottleTree',seed=5,note='bare crepe myrtle in a half barrel, blue bottles on its twigs, 3 m')
def bottle_tree(g):
    g.lathe([(0,.0),(.50,0),(.56,.12),(.58,.26),(.56,.40),(.535,.40),(.53,.36),(0,.36)],m='wood',c=lambda x,y,z:tuple(v*(.75+.5*((math.floor(math.atan2(y,x)*20/tau)*37%11)/11)) for v in lin('#5f3d22')[:3]),seg=40,a=40); [g.lathe([(r,z),(r+.006,z+.004),(r+.006,z+.044),(r,z+.048)],m='metal',c='#3a3836',seg=40) for r,z in((.563,.07),(.575,.29))]; g.lathe([(0,.365),(.528,.365)],m='gravel',c='#4a3a2c',seg=24)
    T=[]; rng=g.rng
    def grow(p,d,l,r,k):
        q=[p]; 
        for i in range(4): d=d+rng.normal(size=3)*.13; d[2]+=.05; d/=np.linalg.norm(d); q.append(q[-1]+d*l/4)
        g.tube(q,[r,r*.92,r*.84,r*.76,r*.66],'plain',lambda x,y,z:tuple(v*(.8+.4*abs(math.sin(z*23+x*31))) for v in lin('#6a5442')[:3]),n=9 if g.hi else 5,seg=9 if r>.02 else 6)
        if k==0: T.append((q[-1],d)); return
        n=3 if k>1 else 2; a0=rng.random()*tau
        for i in range(n): a=a0+i*tau/n+rng.normal()*.3; u=np.cross(d,(0,0,1) if abs(d[2])<.95 else(1,0,0)); u/=np.linalg.norm(u); w=np.cross(d,u); e=d*.72+(u*math.cos(a)+w*math.sin(a))*.72; e/=np.linalg.norm(e); grow(q[-1]-d*.01,e,l*.72,r*.62,k-1)
    for a in(0,2.2,4.3): grow(np.array([.06*math.cos(a),.06*math.sin(a),.30]),np.array([.22*math.cos(a),.22*math.sin(a),1.]),.95,.042,2)
    COL=['#1238c8','#0f2fb0','#1c54e0','#0f8fa8','#c87a18']
    for i,(p,d) in enumerate(T):
        d=d/np.linalg.norm(d); q=Vector(d).to_track_quat('Z','Y').to_euler(); c=lin(COL[int(rng.random()*4.6)])[:3]
        with g.at(*(p-d*.05),r=[math.degrees(v) for v in q]): h=.27; g.lathe([(.013,0),(.0145,.02),(.013,.06),(.030,.11),(.036,.14),(.036,h-.012),(.030,h),(0,h-.004)],m='glass',c=(*[.15+.85*v for v in c],.62),seg=14 if g.hi else 8,a=60); g.lathe([(0,.06),(.011,.07),(.030,.13),(.031,h-.02),(0,h-.012)],m='soft',c=tuple(v*.42 for v in c),seg=8,a=60)
@model('crossroads_post','crossroadsPost',note='way post with four hand-painted boards, 2.75 m')
def crossroads_post(g):
    g.lathe([(0,0),(.40,0),(.39,.05),(.30,.13),(.14,.17),(0,.17)],m='gravel',c='#6a5c4c',seg=22); g.box(.115,.115,2.68,(0,0,.06),base=True,m='wood',c='#5a4632',b=.014,grain='z'); g.lathe([(0,.0),(.09,0),(.09,.02),(.03,.09),(0,.11)],(0,0,2.74),m='wood',c='#4a3826',seg=4)
    for t,s,c,z,a in(('HWY 61',1,'#7a1f1c',2.42,9),('HWY 49',-1,'#1c4a5e',2.05,-7),('GUMBO',1,'#a8681c',1.68,-6),('THE DEVIL',-1,'#1c1618',1.31,8)):
        with g.at(0,-.075,z,r=(0,-1.5*s,a)):
            g.extrude([(-.22*s,-.125),(.66*s,-.125),(.82*s,0),(.66*s,.125),(-.22*s,.125)][::s],.026,b=.004,at=(0,.013,0),r=(90,0,0),m='wood',c=lambda x,y,z,c=c:tuple(v*(.72+.5*abs(math.sin(x*9+z*31))) for v in lin(c)[:3])); g.text(t,.135 if len(t)<8 else .115,.004,font='oswald' if False else 'marc',at=(.24*s,-.0135,-.045),r=(90,0,0),m='plain',c='#e8dcc0'); [g.cyl(.009,.006,(x,-.015,zz),ax='y',m='steel',c='#8a8078',seg=8,b=0) for x in(-.03,.03) for zz in(-.07,.07)]
def saucebottle(g,at,c,h,k):
    with g.at(*at,r=(0,0,g.rnd(-25,25))):
        r=.024; g.lathe([(0,0),(r,0),(r,h*.60),(r*.42,h*.78),(r*.40,h*.92),(0,h*.92)],m='plastic',c=c,seg=10 if g.hi else 6,a=60); g.cyl(r*.55,h*.10,(0,0,h*.90),base=True,m='plastic',c=('#b0201a','#2a6a34','#d8a020','#17181a')[k%4],seg=8 if g.hi else 6,b=0); g.lathe([(r+.0006,h*.16),(r+.0006,h*.50)],m='card',c=('#e8dcc0','#e0b040','#c83a24','#f0e6d0','#1c1a1c')[k%5],seg=10 if g.hi else 6,a=60)
@model('sauce_shelf','hotSauceShelf',seed=9,note='wall of hot sauces 3.4 m, green on the left to black on the right, the last bottle in a padlocked cage')
def sauce_shelf(g):
    W=3.4; g.box(W,.03,2.62,(0,.0,.04),base=True,m='wood',c='#4a2c18',b=.004,grain='z') if False else [g.box(.198,.022,2.62,(-W/2+.1+.2*i,0,.04),base=True,m='wood',c=('#56351e','#4a2c18','#613d23')[i*7%3],b=.004,grain='z') for i in range(17)]; [g.box(.05,.34,2.66,(x,-.16,0),base=True,m='wood',c='#3e2413',b=.006,grain='z') for x in(-W/2,-W/6,W/6,W/2)]; g.box(W+.10,.38,.05,(0,-.165,2.66),base=True,m='wood',c='#3e2413',b=.008); H=['#3f7a2c','#8a9a24','#d09a1c','#d06a18','#b83216','#7e1512','#3a0a10']
    for r in range(6):
        z=.20+.40*r; g.box(W-.05,.30,.028,(0,-.15,z-.028),base=True,m='wood',c='#5a3820',b=.004)
        n=44
        for i in range(n):
            u=i/(n-1); x=-W/2+.07+u*(W-.14)
            if min(abs(x-e) for e in(-W/6,W/6))<.05 or(r==3 and u>.80): continue
            [saucebottle(g,(x+g.rnd(-.008,.008),y,z),H[min(6,int(u*6.2+g.rnd(0,.9)))],g.rnd(.155,.215),int(g.rnd(0,20))) for y in((-.21,-.12) if g.hi and i%3 else(-.20,))]
    with g.at(W/2-.34,-.16,1.40): [g.tube([(-.24+.04*i,-.14,0),(-.24+.04*i,-.14,.32)],.0035,'steel','#6a6660',seg=5) for i in range(13)]; [g.box(.50,.012,.014,(0,-.14,z),m='steel',c='#5a5650',b=.002) for z in(.0,.16,.32)]; saucebottle(g,(0,0,0),'#120406',.24,4); g.box(.05,.022,.045,(0,-.156,.13),m='metal',c=GOLD,b=.006); g.tube([(-.016,-.156,.15),(-.016,-.156,.185),(0,-.156,.20),(.016,-.156,.185),(.016,-.156,.15)],.004,'steel','#a8a49c',n=14,seg=6)
@model('gingham_table','supperTable',note='supper for two: check cloth, plates, cornbread, hot sauce, jar candle')
def gingham_table(g):
    g.lathe([(0,0),(.27,0),(.28,.01),(.26,.03),(.06,.06),(.045,.10),(.045,.70),(.12,.72),(0,.72)],m='metal',c='#211d1b',seg=26); R=.58; ck=.055; a,b,w=[np.array(lin(c)[:3]) for c in('#8c1418','#c87068','#e4dac6')]; col=lambda x,y,z:tuple((a,b,w)[2-((math.floor(x/ck)%2==0)+(math.floor(y/ck)%2==0))]); n=int(R/ck)+1
    q=[]
    for i in range(-n,n):
        for j in range(-n,n):
            x0,y0=i*ck,j*ck; p=[(x0,y0),(x0+ck,y0),(x0+ck,y0+ck),(x0,y0+ck)]; m=[(x*min(1,(R-.004)/max(1e-6,math.hypot(x,y))),y*min(1,(R-.004)/max(1e-6,math.hypot(x,y)))) for x,y in p]
            if min(math.hypot(*c) for c in p)<R-.012: g.add(Part([(x,y,.742) for x,y in m],[(0,1,2,3)]),m='linen',c=tuple(col(x0+ck/2,y0+ck/2,0)),a=80)
    g.lathe([(0,.715),(R-.01,.715),(R-.01,.742)],m='wood',c='#4a2c18',seg=48); N=72 if g.hi else 36; g.grid(lambda u,v:((R+(.012+.035*math.sin(u*tau*9+1.2*math.sin(u*tau*3)))*v**.8-.004)*math.cos(u*tau),(R+(.012+.035*math.sin(u*tau*9+1.2*math.sin(u*tau*3)))*v**.8-.004)*math.sin(u*tau),.742-.24*v),N,4,wu=True,m='linen',c=lambda x,y,z:tuple((a,b,w)[2-((math.floor(math.atan2(y,x)*R/ck)%2==0)+(math.floor(z/ck)%2==0))]),a=70,back=.002)
    for s in(-1,1):
        with g.at(s*.34,0,.744): g.lathe([(0,0),(.085,0),(.09,.004),(.135,.016),(.137,.019),(.09,.009),(0,.007)],m='porcelain',c='#e9e2d2',seg=30); g.box(.055,.05,.032,(-.02,.03,.008),r=(0,0,25),base=True,m='boucle',c='#d8a03a',b=.007); g.lathe([(0,.006),(.05,.008),(.058,.020),(.03,.032),(0,.034)],(.03,-.03,0),m='boucle',c='#7a2a12',seg=14); [g.box(.006,.17,.003,(k*.165,0,.002),m='steel',c='#c8c4bc',b=.001) for k in(-1,1)]
    saucebottle(g,(.05,.17,.744),'#a02414',.19,0); g.lathe([(0,0),(.036,0),(.042,.01),(.042,.075),(.034,.09),(.034,.10),(.032,.10),(.032,.088),(.039,.074),(.039,.012),(0,.008)],(-.05,-.14,.744),m='glass',c=(.95,.95,.9,.14),seg=20); g.cyl(.030,.04,(-.05,-.14,.753),base=True,m='soft',c='#e8a050',seg=14); flames(g,(-.05,-.14,.796),.035,.018,2,3)
    [(g.lathe([(0,0),(.028,0),(.036,.10),(.038,.13),(.036,.13),(.033,.10),(.026,.006),(0,.006)],(s*.20,-.22*s,.744),m='glass',c=(.9,.95,.95,.14),seg=18),g.cyl(.030,.075,(s*.20,-.22*s,.752),base=True,m='soft',c='#5e2408',seg=14)) for s in(-1,1)]
def tee(g,at,c,w=.60,mark=0):
    with g.at(*at):
        O=[(-.10,.70),(-.22,.68),(-.40,.50),(-.29,.41),(-.235,.47),(-.245,0),(.245,0),(.235,.47),(.29,.41),(.40,.50),(.22,.68),(.10,.70),(.05,.655),(-.05,.655)]; g.extrude([(x*w/.8,z*w/.8) for x,z in O[::-1]],.012,b=.005,seg=2,at=(0,0,0),r=(90,0,0),m='linen',c=c); k=w/.8; f=-.0135
        ink='#e8dcc0' if sum(lin(c)[:3])<.9 else '#1c1618'
        if mark==0: g.text("I'M WITH",.075*k,.001,font='marc',at=(0,f,.46*k),r=(90,0,0),m='plain',c=ink); g.text('KEVIN',.12*k,.001,font='marc',at=(0,f,.34*k),r=(90,0,0),m='plain',c=ink)
        if mark==1: g.extrude([(16*math.sin(t)**3*.0095*k,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))*.0095*k) for t in np.linspace(0,tau,34)[:-1]][::-1],.0012,at=(0,f,.40*k),r=(90,0,0),m='plain',c='#c8301c'); g.text('BLUES',.07*k,.001,font='marc',at=(0,f,.16*k),r=(90,0,0),m='plain',c=ink)
        if mark==2: [g.ring((.05+.035*i)*k,.005*k,(0,f,.36*k),ax='y',m='plain',c=ink,seg=26,tube=4) for i in range(3)]; g.text('TOUR 1 OF 1',.055*k,.001,font='marc',at=(0,f,.14*k),r=(90,0,0),m='plain',c=ink)
@model('merch_stall','bluesMerch',seed=3,note='merchandise stand 3.4 m: shirts on a board wall, records and folded shirts on an oak counter, tin roof')
def merch_stall(g):
    W=3.4; [g.box(.166,.02,2.62,(-W/2+.085+.17*i,.74,0),base=True,m='wood',c=('#3e2817','#4b311d','#332012')[i*5%3],b=.004,grain='z') for i in range(20)]; [g.box(.08,.08,2.95 if y>0 else 2.60,(s*(W/2-.04),y,0),base=True,m='wood',c='#2e1c10',b=.008,grain='z') for s in(-1,1) for y in(.70,-.50)]
    C=['#1c1a1e','#7e1a1e','#d8ccb4','#1c4456','#b8741c','#1c1a1e','#5a1c2e','#d8ccb4']; k=0
    for r in range(2):
        for i in range(5): tee(g,(-W/2+.40+.65*i,.715,1.18+.72*r),C[(i*3+r*2)%8],.60,(i+r)%3); g.cyl(.006,.05,(-W/2+.40+.65*i,.72,1.18+.72*r+.52),ax='y',m='metal',c=GOLD,seg=8)
    with g.at(0,.12,2.66,r=(-15,0,0)): n=68 if g.hi else 34; g.grid(lambda u,v:((u-.5)*(W+.2),(v-.5)*1.30,.016*math.sin(u*n*pi/2*1.0)),n*2 if g.hi else n,1,m='steel',c=lambda x,y,z:tuple(v*(.55+.45*abs(math.sin(x*3+y*2))) for v in lin('#8a6a52')[:3]),a=70,back=.004)
    g.box(W,.50,.86,(0,-.32,0),base=True,m='wood',c='#4a2c18',b=.01,grain='z'); [g.box(W/6-.05,.02,.62,(-W/2+W/12+W/6*i,-.575,.14),base=True,m='wood',c=('#7e1a1e','#1c4456','#b8741c')[i%3],b=.006,grain='z') for i in range(6)]; g.box(W+.08,.64,.05,(0,-.34,.86),base=True,m='wood',c='#6a4224',b=.012,grain='x')
    for j in range(2):
        with g.at(-1.15+.62*j,-.33,.91): [g.box(.40,.012,.22,(0,s*.20,0),base=True,m='wood',c='#5a3a20',b=.003) for s in(-1,1)]; [g.box(.012,.40,.22,(s*.20,0,0),base=True,m='wood',c='#5a3a20',b=.003) for s in(-1,1)]; [g.box(.31,.004,.31,(0,-.16+.32*i/17,.01),r=(-14+g.rnd(-3,3),0,0),base=True,m='card',c=('#a83a1c','#1c4456','#d8a030','#e4dac6','#2a1c2e','#5e1a22')[int(g.rnd(0,5.9))],b=0) for i in range(18 if g.hi else 9)]
    for i in range(4): x=.10+.36*i; [g.box(.28,.34,.022,(x+g.rnd(-.008,.008),-.33+g.rnd(-.008,.008),.91+.024*j),r=(0,0,g.rnd(-3,3)),base=True,m='linen',c=C[(i*2+(j//3))%8],b=.009) for j in range(5+i%3)]
    g.box(.20,.02,.14,(1.52,-.50,.91),r=(-18,0,0),base=True,m='card',c='#e4dac6',b=.002); g.text('$40',.075,.001,font='marc',at=(1.52,-.514,.955),r=(72,0,0),m='plain',c='#7e1a1e')
@model('par_can','stage light with colour frame',hang=True,note='old theatre lamp on a yoke, hangs from its clamp at the origin, looks down and to -Y')
def par_can(g):
    g.tube([(0,0,0),(0,0,-.06)],.012,'steel','#7a7a7c',seg=8); g.box(.05,.06,.05,(0,0,-.0),m='steel',c='#55565a',b=.01); g.tube([(-.13,0,-.22),(-.13,0,-.07),(.13,0,-.07),(.13,0,-.22)],.008,'metal','#222224',seg=6)
    with g.at(0,0,-.22,r=(-42,0,0)): g.lathe([(0,.16),(.05,.15),(.10,.10),(.112,.04),(.112,-.16),(.118,-.165),(.118,-.18),(.105,-.18),(.10,-.02),(0,.02)],m='metal',c='#1a1a1c',seg=26,a=40); g.lathe([(0,-.155),(.106,-.155)][::1],m='glow',c='#ffffff',seg=22)
