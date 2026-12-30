"""the casino floor"""
from reg import model
from kit import *
from cars import RUB,CHR
from bigcars import rsec
BLK='#101113'; GOLD='#c79a4e'; WAL='#4a2f1f'
def side(g,w,P,m,c,at=(0,0,0),b=.0,**k):
    """a body w wide with the outline P (y,z) seen from its right side; rounded edges by b"""
    g.extrude([(y,z) for y,z in P],w,b=b,at=(at[0]-w/2,at[1],at[2]),r=(90,0,90),m=m,c=c,**k)
def button(g,x,y,z,w,h,c,tilt=0): g.box(w,h,.016,(x,y,z),r=(tilt,0,0),m='chrome',c=CHR,b=.004); g.box(w-.010,h-.010,.018,(x,y,z+.003),r=(tilt,0,0),m='soft',c=c,b=.005)
def curved(g,w,h,at,tilt,rect,sag,m='slot',n=14):
    """a screen bowed towards or from the player, standing, leaned back by tilt"""
    q=ART(rect); g.grid(lambda u,v:((u-.5)*w,sag*((2*u-1)**2-1)*-1 if False else -sag*(2*u-1)**2,(v-.5)*h),n,2,at=at,r=(-tilt,0,0),m=m,uv=lambda u,v:(q[0]+(q[2]-q[0])*u,q[1]+(q[3]-q[1])*v))
def slot(screen,top,glow,body=BLK):
    def f(g):
        W=.70; P=[(-.30,0),(-.30,.06),(-.33,.10),(-.33,.66),(-.40,.70),(-.41,.755),(-.17,.865),(-.13,.90),(-.05,1.60),(-.10,1.62),(-.07,2.00),(-.03,2.05),(.30,2.05),(.36,2.0),(.38,.02),(.36,0)]
        side(g,W,P,'gloss',body,b=.012,a=30); g.box(W+.02,.66,.05,(0,.03,0),base=True,m='plastic',c=RUB,b=.01)
        for s in(-1,1): # shining edges, chrome
            E=[(s*(W/2+.004),-.334,.12),(s*(W/2+.004),-.334,.65),(s*(W/2+.004),-.404,.715),(s*(W/2+.004),-.40,.765),(s*(W/2+.004),-.165,.875),(s*(W/2+.004),-.125,.91),(s*(W/2+.004),-.045,1.60),(s*(W/2+.004),-.092,1.63),(s*(W/2+.004),-.063,2.00)]
            g.tube(E,1,'soft',glow,n=40,prof=[(-.006,-.0065),(.006,-.0065),(.006,.0065),(-.006,.0065)],up=(s,0,.001)); [g.tube([(x+s*o,y-(.003 if o<0 else -.016),z) for x,y,z in E],.0115 if o<0 else .010,'chrome',CHR,n=40,seg=7) for o in((-.016,.003) if g.hi else (-.016,))]
            g.lathe([(.040,0),(.043,.004),(.036,.006),(0,.003)],(s*.27,-.337,.58),r=(90,0,0),m='metal',c='#3a3c3f',seg=20)
        # belly: a lit panel with the machine's name
        g.box(.60,.020,.32,(0,-.332,.34),m='chrome',c=CHR,b=.008,seg=3); q=ART(top); g.quad(.555,.275,(q[0],q[1]+(q[3]-q[1])*.14,q[2],q[3]),(0,-.3435,.34),m='slot'); g.box(.30,.03,.09,(0,-.332,.135),m='plastic',c=RUB,b=.01)
        # the big screen sits a little inside its frame
        t=6.5; mz,my=1.25,-.095
        with g.at(0,my,mz,r=(-t,0,0)): 
            for s in(-1,1): g.box(.036,.075,.71,(s*.303,-.020,0),m='chrome',c=CHR,b=.013,seg=3)
            for s in(-1,1): g.tube([(.30*x,-.006-.036*x*x,s*.352) for x in(-1,-.5,0,.5,1)],1,'chrome',CHR,n=18,prof=[(-.012,-.02),(.012,-.02),(.012,.010),(.006,.016),(-.006,.016),(-.012,.010)],up=(0,0,1),a=50)
        curved(g,.57,.68,(0,my-.012,mz),t,screen,.036); 
        with g.at(0,-.088,1.815,r=(-4.5,0,0)): curved(g,.60,.355,(0,-.010,0),0,top,.012); [g.box(.66,.04,.022,(0,-.006,s*.188),m='chrome',c=CHR,b=.009,seg=3) for s in(-1,1)]
        # the deck
        tl=24.6
        for i,(x,w,c) in enumerate(((-.235,.075,'#c9ced6'),(-.145,.075,'#c9ced6'),(-.055,.075,'#c9ced6'),(.035,.075,'#c9ced6'),(.125,.075,'#e8b13a'))): button(g,x,-.325,.803,w,.050,c,tl)
        with g.at(.245,-.305,.812,r=(tl,0,0)): g.lathe([(.062,0),(.066,.010),(.056,.020),(.050,.020)],m='chrome',c=CHR,seg=28); g.lathe([(.050,.014),(.044,.028),(.02,.034),(0,.035)],m='soft',c='#e0281c',seg=26,a=70)
        with g.at(-.22,-.232,.842,r=(tl,0,0)): g.box(.16,.055,.012,m='plastic',c=RUB,b=.004); g.box(.09,.012,.006,(0,-.004,.006),m='soft',c='#36d06a',b=.002)
        with g.at(.04,-.232,.842,r=(tl,0,0)): g.box(.10,.05,.012,m='metal',c='#9a9da0',b=.004); g.box(.065,.006,.006,(0,0,.006),m='plain',c='#050505',b=0)
        g.box(.66,.03,.028,(0,-.408,.735),m='leather',c='#1a1a1b',b=.012,seg=3)
        # topper
        g.box(.50,.10,.05,(0,.10,2.05),base=True,m='plastic',c=RUB,b=.01); g.lathe([(.062,0),(.064,.015),(.062,.085)],(0,.10,2.10),m='soft',c=glow,seg=22,a=60); [g.lathe([(0,z-.002),(.070,z-.002),(.074,z+.004),(.070,z+.014),(0,z+.018)],(0,.10,2.10),m='chrome',c=CHR,seg=26) for z in(0,.085)]; g.box(.40,.012,.55,(0,.382,1.1),m='steel',c='#5a5d60',b=.004)
    return f
for i,(gl,b) in enumerate((('#ff7a2a',BLK),('#25c7d6','#0f1a1e'),('#8f6bff','#14101f'),('#39d36a','#0e1712'))): model(f'slot_{i+1}','slot machine, slotBank',seed=i+1,note=f'video slot, 2.2 m, screen art {i+1} of 4')(slot(f'slot{i+1}',f'top{i+1}',gl,b))
@model('video_poker','videoPoker, bar poker',note='upright video poker machine, 1.75 m')
def vp(g):
    W=.62; P=[(-.28,0),(-.28,.05),(-.31,.09),(-.31,.66),(-.37,.70),(-.38,.745),(-.17,.83),(-.06,1.36),(-.10,1.39),(-.08,1.72),(-.04,1.76),(.28,1.76),(.32,1.72),(.33,.02),(.31,0)]; side(g,W,P,'gloss','#15110f',b=.012,a=30); g.box(W+.02,.60,.05,(0,.02,0),base=True,m='plastic',c=RUB,b=.01)
    for s in(-1,1): g.box(.022,.50,.60,(s*(W/2+.004),.0,.36),m='dark',c=WAL,b=.004); g.tube([(s*(W/2-.01),-.176,.845),(s*(W/2-.01),-.066,1.36)],.008,'chrome',CHR,seg=7)
    t=11.7
    with g.at(0,-.122,1.095,r=(-t,0,0)): g.box(.56,.03,.47,(0,.004,0),m='plastic',c=RUB,b=.012); curved(g,.52,.42,(0,-.018,0),0,'vpoker',.010)
    with g.at(0,-.093,1.555,r=(-3.5,0,0)): g.quad(.56,.21,ART('vptop'),(0,-.006,0),m='slot'); [g.box(.60,.026,.014,(0,-.004,s*.118),m='chrome',c=GOLD,b=.005) for s in(-1,1)]
    tl=22
    for i in range(5): button(g,-.215+i*.080,-.262,.795,.066,.042,'#efe7cf',tl)
    for i,c in enumerate(('#d8a02a','#c9ced6','#c9ced6')): button(g,-.205+i*.085,-.325,.768,.066,.036,c,tl)
    button(g,.215,-.295,.783,.085,.075,'#d8321f',tl); g.box(.58,.028,.026,(0,-.378,.725),m='leather',c='#1a1a1b',b=.011,seg=3); g.box(.46,.012,.26,(0,-.312,.36),m='chrome',c=GOLD,b=.004); q=ART('vptop'); g.quad(.44,.24,(q[0],q[1]+(q[3]-q[1])*.1,q[2],q[3]),(0,-.319,.36),m='slot'); g.box(.12,.02,.05,(.18,-.312,.60),m='metal',c='#9a9da0',b=.004)
@model('casino_stool','slot stool, stool',tint='p_leather',note='slot stool with back, 1.05 m, chrome foot')
def stool(g,h=.62,c='#5b1a20',back=True):
    g.lathe([(0,0),(.21,0),(.215,.008),(.20,.022),(.05,.040),(.032,.05),(.032,h-.10),(.05,h-.08),(.10,h-.03),(.10,h-.01),(0,h-.01)],m='chrome',c=CHR,seg=32); g.ring(.15,.011,(0,0,.24),m='chrome',c=CHR,seg=32); [g.cyl(.008,.12,(.09*math.cos(a),.09*math.sin(a),.24),r=(0,90,math.degrees(a)),m='chrome',c=CHR,seg=8) for a in(0,tau/3,2*tau/3)]
    g.cushion(.44,.42,.11,(0,0,h-.02),m='leather',c=c,corner=.32,puff=.35,pipe='#2c0c10')
    if back:
        def f(u,v): a=(-1+2*u)*.95; k=math.sin(pi*u)**.35; z=h+.13+(.12+.21*k)*v; return ((.225+.02*v)*math.sin(a)*1.02,.20*math.cos(a*.9)+.02+.06*v,z)
        for o,fl in((0,False),(-.045,True)): g.grid(lambda u,v,o=o:np.array(f(u,v))+np.array([0,o,0])*(math.sin(pi*min(1,max(0,u)))**.5*math.sin(pi*min(1,max(0,v)))**.4),14,8,m='leather',c=c,a=80,flip=fl)
        g.tube([f(u,1) for u in np.linspace(0,1,9)],.009,'leather','#2c0c10',n=20,seg=6); g.tube([f(u,0) for u in np.linspace(0,1,9)],.009,'leather','#2c0c10',n=20,seg=6); [g.tube([(s*.09,.12,h-.02),(s*.09,.215,h+.02),(s*.09,.225,h+.20)],.011,'chrome',CHR,n=10,seg=7) for s in(-1,1)]
@model('table_chair','table stool',tint='p_leather',note='chair for the tables, wooden legs, 1.12 m')
def tch(g):
    h=.66; g.cushion(.46,.44,.10,(0,0,h),m='leather',c='#23383a',corner=.12,puff=.3,pipe='#101c1d'); g.box(.45,.43,.05,(0,0,h-.045),base=True,m='dark',c=WAL,b=.008)
    for x in(-1,1): g.tube([(x*.20,-.18,h-.03),(x*.215,-.205,0)],[.020,.014],'dark',WAL,seg=8); g.tube([(x*.20,.23,0),(x*.20,.185,h-.05),(x*.195,.20,h+.15),(x*.18,.27,h+.46)],[.015,.021,.019,.015],'dark',WAL,n=18,seg=8); g.tube([(x*.207,-.196,.24),(x*.20,.215,.24)],.010,'dark',WAL,seg=7)
    g.tube([(-.21,-.198,.24),(.21,-.198,.24)],.012,'metal',GOLD,seg=8)
    with g.at(0,.213,h+.14,r=(80,0,0)): g.cushion(.36,.33,.07,(0,.165,-.02),m='leather',c='#23383a',corner=.14,puff=.4,pipe='#101c1d')
def chips(g,at,n,c,turn=0): 
    """one stack of n chips; the picture lies on top"""
    q=ART(f'chip_{c}'); C={'1':'#ece8de','5':'#ac1a1e','25':'#14683e','100':'#18181c','500':'#5c2880','1000':'#d6961e'}[c]; E={'1':'#28468a','5':'#f0ece2','25':'#f0ece2','100':'#f0ece2','500':'#f0dc8c','1000':'#3c1414'}[c]; h=.0034
    with g.at(*at,r=(0,0,turn)):
        R=.0195; k=24 if g.hi else 20
        if g.hi and n<=12:
            for i in range(n): g.lathe([(0,i*h),(R-.0006,i*h),(R,i*h+.0006),(R,(i+1)*h-.0006),(R-.0006,(i+1)*h),(0,(i+1)*h)],m='porcelain',c=hard(lambda x,y,z,o=i//2*.5:E if (math.atan2(y,x)/tau*6+o)%1<.33 else C),seg=24,at=(.0006*math.sin(i*2.1),.0006*math.cos(i*1.7),0),a=30)
        else: g.lathe([(R,0),(R,n*h)],m='porcelain',c=hard(lambda x,y,z:E if (math.atan2(y,x)/tau*6)%1<.33 else C) if g.hi else C,seg=k)
        r=lambda u,v:(q[0]+(q[2]-q[0])*(.5+.5*v*math.cos(u*tau)),q[1]+(q[3]-q[1])*(.5+.5*v*math.sin(u*tau)))
        g.grid(lambda u,v:(R*.985*v*math.cos(u*tau),R*.985*v*math.sin(u*tau),n*h+.0002),k,1,wu=True,uv=r,m='card',flip=True)
def cards(g,names_,at,turn=0,dx=.018,fan=0,lift=.0006):
    with g.at(*at,r=(0,0,turn)):
        for i,n in enumerate(names_): g.quad(.0635,.0889,ART(n if n=='card_back' else 'card_'+n),(i*dx,i*dx*.35,.0008+i*lift),(0,0,-fan*(i-(len(names_)-1)/2)),m='card')
@model('chip_stacks','chips',note='seven stacks of chips for a table, scale of life (39 mm)')
def cst(g): [chips(g,(-.09+.045*(i%4)+(.02 if i>3 else 0),.02-.045*(i//4),0),n,c,i*31) for i,(n,c) in enumerate(((12,'5'),(9,'25'),(11,'100'),(4,'500'),(7,'1'),(10,'5'),(3,'1000')))]
@model('chip_stack_red','chips',note='one stack of 20')
def cs1(g): chips(g,(0,0,0),20,'5')
@model('card_hand','cards',note='two cards, ace and king')
def chand(g): cards(g,('As','Kh'),(0,0,0))
@model('dice_pair','dice',tint='p_car',note='two red dice, 19 mm')
def dpair(g):
    for x,y,t,(a,b,c) in((0,0,20,(5,3,1)),(.034,.012,-31,(6,2,4))):
        with g.at(x,y,.0095,r=(0,0,t)):
            s=.019; g.box(s,s,s,m='car',c='#a80d14',b=.0018,seg=2); q=s/2+.0001; L={1:[(0,0)],2:[(-1,-1),(1,1)],3:[(0,0),(-1,-1),(1,1)],4:[(-1,-1),(1,1),(-1,1),(1,-1)],5:[(0,0),(-1,-1),(1,1),(-1,1),(1,-1)],6:[(-1,-1),(1,1),(-1,1),(1,-1),(0,1),(0,-1)]}
            for u,v in L[a]: g.cyl(.0017,.0004,(u*.0048,v*.0048,q),m='plain',c='#ffffff',b=0,seg=10)
            for u,v in L[b]: g.cyl(.0017,.0004,(u*.0048,-q,v*.0048),ax='y',m='plain',c='#ffffff',b=0,seg=10)
            for u,v in L[c]: g.cyl(.0017,.0004,(q,u*.0048,v*.0048),ax='x',m='plain',c='#ffffff',b=0,seg=10)
def tray(g,at,w=.62):
    """the dealer's chip float"""
    with g.at(*at):
        g.box(w,.20,.012,(0,0,0),base=True,m='metal',c='#8d9195',b=.004); n=11; C=('1','5','5','25','25','100','100','500','25','5','1')
        for i in range(n):
            x=-w/2+.035+i*(w-.07)/(n-1); c={'1':'#ece8de','5':'#ac1a1e','25':'#14683e','100':'#18181c','500':'#5c2880'}[C[i]]; e={'500':'#f0dc8c','1':'#28468a'}.get(C[i],'#f0ece2'); l=g.rnd(.10,.17); g.lathe([(0,0),(.0195,0),(.0195,l),(0,l)],(x,.085-l,.026),ax='y',r=(-90,0,0),m='porcelain',c=hard(lambda px,py,pz,e=e,c=c:e if (math.atan2(py,px)/tau*6)%1<.33 else c) if g.hi else c,seg=18)
        for i in range(n+1): x=-w/2+.035+(i-.5)*(w-.07)/(n-1); g.box(.004,.19,.030,(x,0,.008),base=True,m='metal',c='#8d9195',b=0)
def shoe(g,at,turn=0):
    with g.at(*at,r=(0,0,turn)): side(g,.10,[(-.13,0),(-.13,.02),(-.05,.085),(.14,.10),(.14,0)],'gloss','#0d0e0f',b=.004); g.box(.11,.25,.006,(0,.01,0),base=True,m='metal',c=GOLD,b=.002); g.quad(.0635,.075,ART('card_back'),(0,-.094,.054),(35,0,0),m='card')
def arch_table(g,W,D,H,rect,felt_c,body=WAL,rail='#1b1512',seats=7,cup=True):
    """a half-round card table: the dealer stands at +y, guests round the arc at -y"""
    n=40; O=[(W/2,D*.42),(W/2,D*.18)]; k=.62
    arc=lambda s:[(x,y) for x,y in [((W/2-s)*math.cos(a),D*.10-(D*.60-s)*math.sin(a)) for a in np.linspace(0,pi,n)]]
    poly=lambda s:[(W/2-s,D*.42-s)]+arc(s)+[(-(W/2-s),D*.42-s)]
    P=poly(0); g.extrude(poly(.05)[::-1],.045,at=(0,0,H-.055),m='dark',c=body,b=.004)
    q=ART(rect); x0,y0,x1,y1=-W/2,D*.42-D*1.0,W/2,D*.42
    f=poly(.095)[::-1]; p=g.extrude(f,.006,at=(0,0,H-.012),m='layout'); 
    uv=[]
    for F in p.f: uv+=[(q[0]+(q[2]-q[0])*(p.v[i][0]+W/2)/W,q[1]+(q[3]-q[1])*(p.v[i][1]-y0)/(y1-y0)) for i in F]
    # (the scope adds no turn here, so v is already in place)
    p.uv=np.array(uv)
    A=arc(.055); g.tube([(W/2-.055,D*.42-.02,H+.0)]+[(x,y,H+.0) for x,y in A]+[(-(W/2-.055),D*.42-.02,H+.0)],1,'leather',rail,n=64,prof=[(.058*math.cos(t),.034*math.sin(t)+.004) for t in np.linspace(0,tau,14,endpoint=False)],up=(0,0,1),a=80)
    A=arc(.105); g.tube([(x,y,H-.002) for x,y in A],.0045,'metal',GOLD,n=60,seg=6)
    g.box(W-.11,.045,.05,(0,D*.42-.045,H-.018),m='dark',c=body,b=.012,seg=3)
    for i in range(seats): # cup holders in the rail
        a=math.radians(180/(seats+1)*(i+1)) if False else pi*(i+.62)/(seats+.24); x,y=(W/2-.055)*math.cos(a),D*.10-(D*.60-.055)*math.sin(a)
        if cup and i%2==0: g.lathe([(.040,.0),(.044,.004),(.040,.007),(.036,.002),(.036,-.02),(0,-.02)],(x,y,H+.034),m='chrome',c=GOLD,seg=22)
    for x in(-W*.22,W*.22):
        with g.at(x,D*.02,0): g.box(.40,.62*D/1.2,.06,base=True,m='dark',c=body,b=.012); g.box(.24,.40*D/1.2,H-.12,(0,0,.06),base=True,m='dark',c=body,b=.01); g.box(.246,.30*D/1.2,H-.30,(0,0,.14),base=True,m='dark',c='#5d3c26',b=.004); g.box(.41,.63*D/1.2,.012,(0,0,.052),base=True,m='metal',c=GOLD,b=.003)
    g.box(W*.62,.03,.34,(0,D*.02,H-.42),base=True,m='dark',c=body,b=.008)
@model('blackjack_table','blackjack table, cardTable',seed=2,note='seven seats, dealer at the back, 2.3 x 1.3 m, cards and chips on it')
def bj(g):
    W,D,H=2.3,1.28,.92; arch_table(g,W,D,H,'felt_blackjack',None); z=H-.005; tray(g,(0,D*.42-.20,z)); shoe(g,(.66,D*.42-.20,z),-24); g.box(.10,.14,.07,(-.68,D*.42-.18,z),base=True,m='gloss',c='#7a1a1e',b=.01)
    cards(g,('Kd','card_back'),(-.02,.13,z),0,.072); 
    for a,c,s in((52,('9c','7h'),'25'),(83,('As','Js'),'100'),(118,('5d','6s'),'5')): x,y=math.cos(math.radians(a)),math.sin(math.radians(a)); px,py=.80*x,D*.10-.50*y; cards(g,c,(px,py,z),90-a if False else a-90,.020); chips(g,(px*1.06+.03,py-.085 if y>.7 else py-.07,z),4,s,a); chips(g,(px*1.12-.04,py-.12,z),8,'5',a+20)
def wheel(g,at):
    """a roulette wheel 0.82 m across: bowl, deflectors, pockets, turret, ball"""
    with g.at(*at):
        g.lathe([(0,0),(.34,0),(.38,.03),(.412,.10),(.418,.135),(.410,.150),(.395,.152),(.385,.140),(.36,.120),(.31,.098),(.292,.092),(.288,.075),(0,.07)],m='dark',c=WAL,seg=72,a=45); g.ring(.399,.004,(0,0,.153),m='metal',c=GOLD,seg=64); g.ring(.293,.003,(0,0,.092),m='metal',c=GOLD,seg=64)
        for i in range(8): a=i*tau/8; g.loft([[(sx*.022,0,.004),(0,sy*.007,.004),(-sx*.022,0,.004),(0,-sy*.007,.004)] for sx,sy in((1,1),)]+[[(.001,0,.010),(0,.001,.010),(-.001,0,.010),(0,-.001,.010)]],at=(.335*math.cos(a),.335*math.sin(a),.106),r=(0,-18,math.degrees(a)+(90 if i%2 else 0)),m='chrome',c=CHR,a=10)
        q=ART('wheel_numbers'); r=lambda k,a:(q[0]+(q[2]-q[0])*(.5+.5*k*math.cos(a)),q[1]+(q[3]-q[1])*(.5+.5*k*math.sin(a))); n=76
        # number ring sloping in, then pockets with frets, then the cone
        def ringz(R0,z0,k0,R1,z1,k1): g.grid(lambda u,v:((R0+(R1-R0)*v)*math.cos(u*tau),(R0+(R1-R0)*v)*math.sin(u*tau),z0+(z1-z0)*v),n,1,wu=False,uv=lambda u,v:r(k0+(k1-k0)*v,u*tau),m='card',a=50)
        ringz(.284,.088,.99,.232,.076,.78); ringz(.232,.076,.775,.180,.062,.59)
        for i in range(38): a=(i+.5)*tau/38+pi/2; g.box(.052,.0022,.014,(.206*math.cos(a),.206*math.sin(a),.074),r=(0,-14,math.degrees(a)),m='chrome',c=GOLD,b=0)
        g.lathe([(.182,.058),(.178,.070),(.14,.086),(.08,.104),(.05,.112),(0,.113)],m='dark',c='#6b4327',seg=60,a=60); g.lathe([(.055,.108),(.052,.118),(.022,.13),(.018,.17),(.030,.185),(.030,.20),(.014,.215),(.010,.24),(0,.245)],m='chrome',c=GOLD,seg=28,a=60)
        for i in range(4): a=i*tau/4+.3; g.tube([(0,0,.193),(.085*math.cos(a),.085*math.sin(a),.193)],[.007,.005],'chrome',GOLD,seg=7); g.ball(.011,(.09*math.cos(a),.09*math.sin(a),.193),10,m='chrome',c=GOLD)
        g.ball(.0095,(.206*math.cos(1.0),.206*math.sin(1.0),.080),12,m='porcelain',c='#f6f3ea')
@model('roulette_wheel','rouletteWheel',note='0.84 m, for a table or a page')
def rw(g): wheel(g,(0,0,0))
@model('roulette_table','roulette table',seed=3,note='2.9 x 1.4 m, wheel at -x, layout, chips')
def rt(g):
    W,D,H=2.9,1.36,.86; o=[(-1.45,-.30),(-1.30,-.50),(-.95,-.56),(-.55,-.62),(-.30,-.68),(1.30,-.68),(1.43,-.62),(1.45,-.50),(1.45,.50),(1.43,.62),(1.30,.68),(-1.25,.68),(-1.42,.60),(-1.45,.40)]; ins=lambda s:[(x-s*np.sign(x) if abs(x)>1.2 else x,y-s*np.sign(y)) for x,y in o]; f=[tuple(q) for q in spline(np.array([(x,y,0) for x,y in o]),80,True)[:,:2]]; sm=lambda s:[(x*(1-s/1.45),y*(1-s/.68)) for x,y in f]
    g.extrude(sm(.03),.12,at=(0,0,H-.14),m='dark',c=WAL,b=.01); g.extrude(sm(.07),.008,at=(0,0,H-.024),m='felt',c='#10523e'); g.tube([(x,y,H-.004) for x,y in sm(.045)],1,'dark',WAL,n=80,closed=True,prof=[(-.045,-.016),(.045,-.016),(.045,.006),(.03,.016),(-.03,.016),(-.045,.006)],up=(0,0,1)); g.tube([(x,y,H-.010) for x,y in sm(.10)],.004,'metal',GOLD,n=80,closed=True,seg=6)
    g.quad(1.72,.86,ART('felt_roulette'),(.42,-.02,H-.0155),(0,0,0),m='layout'); wheel(g,(-.86,.10,H-.030)); z=H-.0150
    for x,y,n,c in((.15,.02,3,'5'),(.42,-.13,6,'25'),(.62,.12,2,'100'),(.90,.02,5,'5'),(1.02,-.30,8,'1'),(.05,-.33,4,'500')): chips(g,(x,y,z),n,c,x*400)
    for i in range(6): chips(g,(-.05+.045*i,.50,z),(18,12,20,15,9,11)[i],('1','5','25','100','500','5')[i],i*40)
    g.lathe([(0,0),(.016,0),(.018,.01),(.018,.05),(.010,.065),(.013,.08),(0,.088)],(.30,.10,z),m='glass',c=(.9,.95,1,.2),seg=16)
    for x in(-.85,.85):
        with g.at(x,0,0): g.box(.50,.80,.06,base=True,m='dark',c=WAL,b=.012); g.box(.30,.55,H-.16,(0,0,.05),base=True,m='dark',c=WAL,b=.01); g.box(.306,.42,H-.36,(0,0,.14),base=True,m='dark',c='#5d3c26',b=.004); g.box(.512,.812,.012,(0,0,.052),base=True,m='metal',c=GOLD,b=.003)
    g.box(1.5,.05,.12,(0,0,.28),m='dark',c=WAL,b=.01)
@model('craps_table','craps table',seed=4,note='3.7 x 1.6 m tub, rail with chip grooves, dice on the felt')
def cr(g):
    W,D,H=3.7,1.6,.98; r=.42
    def rr(s,n=10): return [(sx*(W/2-r)+(r-s)*math.cos(a),sy*(D/2-r)+(r-s)*math.sin(a)) for sx,sy,a0 in((1,-1,-90),(1,1,0),(-1,1,90),(-1,-1,180)) for a in np.radians(np.linspace(a0,a0+90,n))]
    ring=lambda s,z:[(x,y,z) for x,y in rr(s)]
    g.loft([ring(.04,.50),ring(.0,.62),ring(.0,H-.02),ring(.03,H)],m='dark',c=WAL,cap=(True,False),a=40); g.loft([ring(.145,H),ring(.15,H-.03),ring(.15,.705)],m='rubber',c='#15402f',cap=(False,False),a=50,flip=False)
    g.loft([ring(.03,H),ring(.035,H+.020),ring(.060,H+.030),ring(.085,H+.012),ring(.110,H+.012),ring(.125,H+.028),ring(.145,H+.022),ring(.145,H)],m='leather',c='#17120f',cap=(False,False),a=60); q=ART('felt_craps'); f=rr(.15); p=g.extrude(f,.004,at=(0,0,.700),m='layout'); p.uv=np.array([(q[0]+(q[2]-q[0])*(p.v[i][0]+(W/2-.15))/(W-.30),q[1]+(q[3]-q[1])*(p.v[i][1]+(D/2-.15))/(D-.30)) for F in p.f for i in F])
    g.loft([ring(-.004,.80),ring(-.008,.81),ring(-.008,.83),ring(-.004,.84)],m='metal',c=GOLD,cap=(False,False),a=30); z=.7045
    for s in(-1,1):
        for i in range(12): x=s*(.55+i*.0455); g.lathe([(0,0),(.0195,0),(.0195,.10+.05*math.sin(i*2.2)),(0,.10+.05*math.sin(i*2.2))],(x,-(D/2-.098),H+.0315),r=(0,90,0),m='porcelain',c=('#ac1a1e','#14683e','#18181c')[i//4],seg=12) if False else None
        L=[(('5','25','100')[k%3],k) for k in range(3)]
        for c,k in L: l=.16+.05*k; C={'5':'#ac1a1e','25':'#14683e','100':'#18181c'}[c]; g.lathe([(0,0),(.0195,0),(.0195,l),(0,l)],(s*(.45+.28*k),-(D/2-.098),H+.0315),ax='x',m='porcelain',c=hard(lambda x,y,z_,C=C:'#f0ece2' if (math.atan2(y,x)/tau*6)%1<.33 else C) if g.hi else C,seg=18)
    for x,y,n,c in((-1.15,-.42,5,'25'),(-.6,-.42,3,'5'),(.85,-.42,6,'100'),(1.2,.35,4,'25'),(-1.0,.33,4,'5')): chips(g,(x,y,z),n,c,x*300)
    with g.at(.62,.05,z): dpair(g)
    for i in range(8): chips(g,(-.17+.05*i,.56,z),14+i%3*3,('5','25','100','500')[i%4],i*33)
    g.tube([(-.35,.30,z+.012),(.55,.18,z+.012)],.008,'wood','#8a6238',seg=8); g.box(.14,.035,.008,(-.38,.304,z+.01),r=(0,0,75),m='wood',c='#8a6238',b=.003)
    for x in(-1.25,1.25):
        with g.at(x,0,0): g.box(.50,1.0,.06,base=True,m='dark',c=WAL,b=.012); g.box(.34,.80,.46,(0,0,.05),base=True,m='dark',c=WAL,b=.01); g.box(.346,.62,.32,(0,0,.12),base=True,m='dark',c='#5d3c26',b=.004); g.box(.512,1.012,.012,(0,0,.052),base=True,m='metal',c=GOLD,b=.003)
    for s in(-1,1): g.box(2.2,.02,.20,(0,s*(D/2-.0),.60) if False else (0,s*.38,.30),m='dark',c=WAL,b=.01)
@model('baccarat_table','baccarat table',seed=5,note='nine seats, 2.9 x 1.6 m, red felt')
def ba(g):
    W,D,H=2.9,1.55,.80; arch_table(g,W,D,H,'felt_baccarat',None,seats=9,rail='#2a0f12'); z=H-.005; tray(g,(0,D*.42-.20,z),.72); shoe(g,(.80,D*.42-.22,z),-24); cards(g,('8c','Ad'),(-.22,.12,z),0,.072); cards(g,('Qs','6h','2c'),(.10,.12,z),0,.072); [chips(g,(x,y,z),n,c,x*200) for x,y,n,c in((-.7,-.18,6,'500'),(-.62,-.21,3,'1000'),(.2,-.52,8,'100'),(.95,-.05,4,'500'))]
@model('poker_table','poker table',seed=6,note='oval, ten seats, 2.5 x 1.2 m')
def pk(g):
    W,D,H=2.5,1.2,.77; rr=lambda s,n=14:[(sx*(W/2-D/2)+(D/2-s)*math.cos(a),(D/2-s)*math.sin(a)) for sx,a0 in((1,-90),(-1,90)) for a in np.radians(np.linspace(a0,a0+180,n))]
    g.extrude(rr(.04),.05,at=(0,0,H-.06),m='dark',c=WAL,b=.006); q=ART('felt_poker'); p=g.extrude(rr(.115),.005,at=(0,0,H-.012),m='layout'); p.uv=np.array([(q[0]+(q[2]-q[0])*(p.v[i][0]/W+.5),q[1]+(q[3]-q[1])*(p.v[i][1]/D+.5)) for F in p.f for i in F]); g.tube([(x,y,H) for x,y in rr(.06)],1,'leather','#17120f',n=72,closed=True,prof=[(.062*math.cos(t),.036*math.sin(t)) for t in np.linspace(0,tau,14,endpoint=False)],up=(0,0,1),a=80); z=H-.0065
    cards(g,('10h','Jh','Qh','2c'),(-.13,-.165,z),0,.0734); chips(g,(.0,.05,z),6,'100'); chips(g,(.05,.03,z),9,'25'); chips(g,(.02,.10,z),4,'5'); chips(g,(-.05,.07,z),7,'500')
    for i in range(6): a=i*tau/6+.4; x,y=.92*math.cos(a),.36*math.sin(a); cards(g,('card_back','card_back'),(x*.94,y*.92,z),math.degrees(a)-90,.012,8); [chips(g,(x*1.0+.045*k*(1 if y<0 else -1),y*1.10,z),5+(i*k)%6,('5','25','100')[(i+k)%3],k*50) for k in(1,2)]
    for x in(-.62,.62): g.lathe([(0,0),(.32,0),(.325,.012),(.30,.04),(.10,.08),(.075,.12),(.075,H-.16),(.16,H-.07),(.16,H-.055),(0,H-.055)],(x,0,0),m='dark',c=WAL,seg=30,a=45); g.ring(.325,.006,(x,0,.014),m='metal',c=GOLD,seg=40)
@model('atm','atm, cash machine',note='cash machine, 1.55 m')
def atm(g):
    side(g,.56,[(-.26,0),(-.26,.92),(-.34,.96),(-.34,1.0),(-.20,1.08),(-.14,1.42),(-.20,1.44),(-.18,1.70),(.30,1.70),(.32,0)],'gloss','#1c3d42',b=.012,a=30)
    with g.at(0,-.178,1.25,r=(-10,0,0)): g.box(.42,.02,.30,m='plastic',c=RUB,b=.008); g.quad(.38,.26,ART('phone'),(0,-.0108,0),m='screen')
    g.quad(.50,.20,ART('white'),(0,-.198,1.575),(94,0,0),m='soft',c='#d9b46a'); g.text('CASH, AGAIN',.075,.004,'figx',at=(0,-.2,1.575),r=(94,0,0),m='plastic',c='#101214'); [g.box(.022,.018,.008,(-.03+.03*i,-.305+.024*j_,1.0+.012*j_+.010),r=(26,0,0),m='metal',c='#c6c9cc',b=.002,seg=1) for i in range(4) for j_ in range(4)]; g.box(.26,.02,.04,(0,-.262,.80),m='metal',c='#b8bcc0',b=.006); g.box(.24,.012,.012,(0,-.27,.80),m='plain',c='#050505',b=0)
@model('odds_board','sportsbook screen, big board',hang=True,note='screen 3.2 x 1.8 m for the race and sports book')
def ob(g): g.box(3.26,.08,1.86,(0,.045,.93),m='plastic',c=RUB,b=.01); g.quad(3.2,1.8,ART('odds'),(0,.003,.93),m='slot')
