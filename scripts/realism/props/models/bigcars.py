"""bus and poster truck: bodies from lofted sections, front to -Y"""
from reg import model
from kit import *
from cars import wheel,RUB,CHR,mirrorhouse
def rsec(w,z0,z1,r,n=5,top=None):
    """rounded section in the xz plane, counterclockwise seen from the front (-Y)"""
    top=top or r; P=[]
    for cx,cz,a0,q in((w-r,z0+r,-90,r),(w-top,z1-top,0,top),(-w+top,z1-top,90,top),(-w+r,z0+r,180,r)):
        for i in range(n+1): a=math.radians(a0+90*i/n); P.append((cx+q*math.cos(a),cz+q*math.sin(a)))
    return P
def arch(g,p,ys,R,zc,x,cutx=.5):
    C=[g.cyl(R,cutx,(s*x,y,zc),ax='x',m='plain',c='#0b0b0c',b=0,seg=28) for y in ys for s in(-1,1)]; g.cut(p,*C)
    for y in ys:
        for s in(-1,1):
            with g.at(0,y,zc):
                A=np.linspace(-.1,pi+.1,13); O=[(s*x,R*math.cos(a),R*math.sin(a)) for a in A]; I=[(s*(x-.4),q[1],q[2]) for q in O]; g.loft([O,I],m='plain',c='#0c0c0d',closed=False,a=60,flip=s<0); g.loft([I,[(s*(x-.4),q[1]*.02,q[2]*.02) for q in O]],m='plain',c='#0c0c0d',closed=False,a=60,flip=s<0)
def glassy(g,x,y0,y1,z0,z1,m='dglass',c='#0c1013',w=.0):
    """a pane let into a side"""
    s=1 if x>0 else -1; g.box(.012,abs(y1-y0),z1-z0,(x,(y0+y1)/2,(z0+z1)/2),m=m,c=c,b=.004)
@model('bus','car bus, stripTraffic bus',out=True,note='double-deck Strip bus, 12 m x 2.55 x 4.2, with adverts')
def bus(g):
    c='#e4e6e8'; dark='#0d1114'; W=1.275; Y0,Y1=-6.0,6.0; R=.50; ax=(-3.35,3.15)
    sec=lambda y,w,z0,z1,r,t,dy=0:[(x,y+dy*max(0,(z-1.2))/3,z) for x,z in rsec(w,z0,z1,r,5,t)]
    p=g.loft([sec(Y0,W-.16,.42,3.95,.10,.22,.42),sec(Y0+.05,W-.05,.34,4.08,.12,.25,.40),sec(Y0+.22,W,.30,4.16,.10,.26,.36),sec(Y0+.8,W,.30,4.18,.08,.26,0),sec(Y1-.20,W,.30,4.18,.08,.24),sec(Y1-.04,W-.04,.34,4.12,.10,.24),sec(Y1,W-.12,.42,4.02,.10,.2)],m='gloss',c=c,a=38); arch(g,p,ax,.60,.50,1.2)
    for y in ax:
        for s in(-1,1): wheel(g,(s*1.10,y,R),R,.30,s,'steel',None,'#b4b8bc')
    wheel(g,(1.10,ax[1]+1.32,R),R,.30,1,'steel',None,'#b4b8bc') if False else None
    for s in(-1,1):
        x=s*(W+.001)
        # window bands of both decks: one dark sheet with posts
        for z0,z1,ya,yb in((1.28,2.10,-4.55 if s>0 else -5.30,5.55),(2.86,3.70,-5.30,5.55)):
            glassy(g,x,ya,yb,z0,z1); n=round((yb-ya)/1.42)
            for i in range(1,n): y=ya+(yb-ya)*i/n; g.box(.016,.055,z1-z0-.02,(x,y,(z0+z1)/2),m='gloss',c='#050607',b=0)
            for i in range(n): y=ya+(yb-ya)*(i+.5)/n; g.box(.018,(yb-ya)/n-.12,.02,(x,y,z1-.20),m='plastic',c='#1a1d20',b=0)
        q=ART('bus_ad'); g.quad(8.6,.66,q,(x+s*.004,.55,2.48),(90,0,90*s),m='print')
        g.box(.012,11.2,.055,(x,0,.86),m='gloss',c='#114a55',b=0); g.box(.012,11.4,.18,(x,.05,1.06),m='gloss',c='#176675',b=0)
        for y in(-4.3,-1.6,-.2,1.2,4.6): g.box(.010,.10,.04,(x,y,.72),m='soft',c='#c26a14',b=.004)
        for y in(-2.2,-.9,.4,1.7): g.box(.008,.012,.50,(x,y,.58),m='plain',c='#8a8d90',b=0)
    for y,(a,b) in((-5.0,(-5.62,-4.70)),(.0,(-.65,.65))): # doors on the kerb side (+x)
        glassy(g,W+.004,a,b,.42,2.42,'gloss','#0b0d0f'); m_=(a+b)/2
        for u,v in((a+.03,m_-.02),(m_+.02,b-.03)): glassy(g,W+.010,u,v,.52,2.34); g.box(.02,.02,1.3,(W+.018,u+.04 if u>m_ else v-.04,1.25),m='metal',c='#c9ccd0',b=.004)
    f=lambda z:Y0+.42*max(0,z-1.2)/3-.004
    front=lambda z0,z1,w0,w1,m,c,off=.0,n=6:g.grid(lambda u,v:((2*u-1)*(w0+(w1-w0)*v),f(z0+(z1-z0)*v)-off+.075*abs(2*u-1)**3.2,z0+(z1-z0)*v),12,n,m=m,c=c,a=60)
    front(1.12,2.52,1.10,1.10,'dglass',dark,.012); front(2.90,3.82,1.10,1.02,'dglass',dark,.012); q=ART('bus_dest'); g.quad(1.7,.30,q,(0,f(2.70)-.02,2.70),(82,0,0),m='screen'); front(2.52,2.90,1.10,1.10,'gloss','#0a0c0e',.010)
    for s in(-1,1):
        g.tube([(s*.25,f(1.2)-.03,1.16),(s*.62,f(1.5)-.03,1.60),(s*.66,f(1.9)-.03,2.05)],.011,'plastic',RUB,n=8,seg=6); g.box(.40,.05,.17,(s*.86,Y0-.0,.78),m='gloss',c='#0c0e10',b=.03)
        for k in(0,1): g.lathe([(0,.01),(.045,.006),(.058,-.004)][::-1],(s*(.77+k*.16),Y0-.028,.78),r=(90,0,0),m='glow',c='#f0f4ff',seg=18)
        g.box(.10,.03,.05,(s*1.0,Y0+.0,.66),m='soft',c='#d8760c',b=.01)
        g.tube([(s*1.05,Y0+.45,3.0),(s*1.30,Y0+.05,2.98),(s*1.42,Y0-.12,2.85),(s*1.42,Y0-.12,2.62)],.018,'plastic',RUB,n=14,seg=7); g.box(.20,.08,.40,(s*1.42,Y0-.12,2.42),m='gloss',c=RUB,b=.03,seg=3)
        g.box(.13,.02,.62,(s*1.10,Y1+.0,1.35),m='gloss',c='#5a080c',b=.02); g.box(.09,.012,.20,(s*1.10,Y1+.012,1.5),m='glow',c='#ff1a14',b=.01); g.box(.09,.012,.10,(s*1.10,Y1+.012,1.25),m='soft',c='#c26a14',b=.01)
    g.box(2.0,.16,.22,(0,Y0+.03,.46),m='plastic',c='#1a1c1e',b=.05); g.box(2.2,.012,.80,(0,Y1-.0,3.30),m='dglass',c=dark,b=0); g.quad(1.9,.76,ART('board_slots'),(0,Y1+.012,2.42),(90,0,180),m='print'); g.box(1.6,.02,.85,(0,Y1+.002,1.45),m='plastic',c='#2a2d30',b=.01)
    for i in range(7): g.box(1.5,.012,.02,(0,Y1+.016,1.12+i*.11),m='plastic',c='#0c0d0e',b=0)
    g.quad(.30,.15,ART('plate2'),(0,Y1+.02,.72),(90,0,180)); g.box(1.5,2.2,.16,(0,3.4,4.24),m='gloss',c=c,b=.06); g.box(1.2,1.4,.12,(0,-2.4,4.22),m='gloss',c=c,b=.05)
@model('billboard_truck','car billboard, stripTraffic billboard',out=True,note='light truck carrying two lit boards back to back, 7.4 m')
def truck(g):
    c='#e9ebec'; W=.98; R=.40; Y0=-3.70
    cs=lambda y,w,z0,z1,r,t:[(x,y,z) for x,z in rsec(w,z0,z1,r,4,t)]
    # cab: a cab-over nose with raked screen
    prof=lambda z:Y0+(0 if z<1.05 else (z-1.05)*.36 if z<2.0 else .342+(z-2.0)*1.2)
    p=g.loft([[(x*(1-.0*z),y if k else prof(z)+.07*abs(x/W)**4,z) for x,z in rsec(W-(.04 if k==0 else 0),.42,2.22,.05,4,.16)] for k,y in((0,0),(1,-2.9),(1,-1.95),(1,-1.90))],m='gloss',c=c,a=40)
    ax=(-2.95,2.05); arch(g,p,(-2.95,),.50,.40,.9)
    from mathutils.bvhtree import BVHTree; TB=BVHTree.FromPolygons([tuple(q) for q in p.v],p.f)
    for s in(-1,1): wheel(g,(s*.85,ax[0],R),R,.22,s,'steel',None,'#d4d7da'); wheel(g,(s*.88,ax[1],R),R,.24,s,'steel',None,'#d4d7da'); wheel(g,(s*.62,ax[1],R),R,.22,s,'steel',None,'#5a5d60')
    fr=lambda z0,z1,w,m,c,o=.008:g.grid(lambda u,v:((2*u-1)*w,prof(z0+(z1-z0)*v)+.07*abs((2*u-1)*w/W)**4-o,z0+(z1-z0)*v),12,5,m=m,c=c,a=60)
    fr(1.13,1.98,.89,'rubber',RUB,.005); fr(1.16,1.95,.86,'dglass','#0c1013',.010 if g.hi else .018); fr(.645,1.06,.60,'plastic','#15171a',.006); fr(1.035,1.05,.93,'plain','#0a0a0b',.004); fr(2.06,2.075,.90,'plain','#0a0a0b',.004)
    for x0,x1 in((-.62,-.02),(.10,.70)): g.tube([(x0+(x1-x0)*t,prof(1.13+.05*t)-.03,1.13+.05*t) for t in(0,.5,1)],.007,'plastic',RUB,n=6,seg=5)
    g.box(1.60,.20,.10,(0,-3.02,2.24),r=(12,0,0),m='gloss',c=c,b=.035,seg=3); [g.box(.10,.05,.035,(x,-3.13,2.245),r=(12,0,0),m='soft',c='#c26a14',b=.008) for x in(-.60,-.2,.2,.60)]
    for i in range(6): g.box(1.14,.02,.020,(0,Y0-.012,.690+i*.066),m='chrome',c=CHR,b=.003)
    g.box(1.94,.18,.20,(0,Y0+.03,.50),m='plastic',c='#25282b',b=.05); g.quad(.30,.15,ART('plate'),(0,Y0-.064,.50))
    for s in(-1,1):
        g.box(.30,.05,.18,(s*.74,Y0+.005,.80),m='dglass',c='#22272b',b=.03,seg=3); g.lathe([(0,.012),(.05,.008),(.066,-.004)][::-1],(s*.74,Y0-.022,.80),r=(90,0,0),m='glow',c='#f0f4ff',seg=18); g.box(.10,.04,.12,(s*.92,Y0+.03,.80),m='soft',c='#c26a14',b=.02)
        sk=lambda y,z,o=.006 if g.hi else .016:(lambda q:(q[0].x+s*o,y,z) if q[0] is not None else (s*(W+o),y,z))(TB.ray_cast(Vector((s*3,y,z)),Vector((-s,0,0))))
        Q=[(-3.30,1.20),(-2.14,1.20),(-2.14,1.94),(-3.02,1.94)]; fn=lambda u,v:sk((1-v)*(Q[0][0]+(Q[1][0]-Q[0][0])*u)+v*(Q[3][0]+(Q[2][0]-Q[3][0])*u),1.20+.74*v); g.grid(fn,8,6,m='dglass',c='#0c1013',a=60,flip=s<0); g.tube([sk(Q[i][0]+(Q[(i+1)%4][0]-Q[i][0])*t,Q[i][1]+(Q[(i+1)%4][1]-Q[i][1])*t,.007 if g.hi else .015) for i in range(4) for t in((.06,.94) if g.lo else (.04,.10,.5,.90,.96))],.011,'rubber',RUB,n=8 if g.lo else 40,seg=6,closed=True)
        for L in([(-3.38,.98),(-3.375,1.08),(-3.36,1.17),(-3.345,1.22),(-3.21,1.61),(-3.09,1.96),(-3.06,2.01),(-3.0,2.03),(-2.5,2.03),(-2.06,2.03)],[(-2.06,2.03),(-2.06,.66)],[(-3.38,.98),(-3.42,.90)]): g.tube([sk(y,z,.0005) for y,z in L],.0045,'plain','#0a0a0b',n=30,seg=4) if g.hi else None
        with g.at(*sk(-2.22,1.06,.012)): g.box(.022,.17,.034,m='plastic',c=RUB,b=.009,seg=3)
        g.box(.05,.40,.035,(s*(W-.02),-2.38,.46),m='steel',c='#8d9194',b=.008); g.box(.012,.10,.035,sk(-3.46,1.08,.004),m='soft',c='#c26a14',b=.004)
        g.tube([(s*.96,-3.32,1.25),(s*1.16,-3.42,1.28),(s*1.18,-3.42,1.85),(s*.98,-3.18,1.95)],.012,'plastic',RUB,n=16,seg=6); g.box(.17,.07,.36,(s*1.19,-3.43,1.58),m='gloss',c=RUB,b=.03,seg=3)
        g.box(.10,5.5,.16,(s*.42,.80,.62),m='paint',c='#1b1d1f',b=.01); g.box(.42,.05,.16,(s*.70,3.60,.60),m='gloss',c='#5a080c',b=.02); g.box(.16,.02,.10,(s*.76,3.63,.60),m='glow',c='#ff1a14',b=.01)
        g.box(.03,1.3,.34,(s*.95,.35,.62),m='steel',c='#b9bdc0',b=.01) ; g.box(.36,.02,.40,(s*.76,2.62,.48),m='rubber',c=RUB,b=.004)
        # the board
        g.box(.08,5.2,2.42,(s*.44,.95,2.28),m='paint',c='#15171a',b=.02); q=ART('board_show' if s<0 else 'board_show'); g.quad(5.0,2.0,q,(s*.4845,.95,2.32),(90,0,90*s),m='screen'); g.box(.05,5.24,.06,(s*.47,.95,3.46),m='metal',c='#c6a04e',b=.01); g.box(.05,5.24,.06,(s*.47,.95,1.10),m='metal',c='#c6a04e',b=.01)
        for y in(-1.0,.0,1.0,2.0,3.0): g.tube([(s*.44,y-.05,3.48),(s*.66,y-.05,3.62),(s*.80,y-.05,3.56)],.012,'metal','#2a2d30',n=6,seg=6); g.box(.14,.22,.05,(s*.80,y-.05,3.54),r=(0,s*35,0),m='paint',c='#1b1d1f',b=.015); g.box(.09,.17,.006,(s*.783,y-.05,3.515),r=(0,s*35,0),m='glow',c='#fff0d8',b=0)
    g.box(1.92,5.55,.08,(0,.80,.76),m='steel',c='#8d9194',b=.01); g.box(.80,5.16,2.36,(0,.95,2.28),m='paint',c='#1b1d1f',b=.01); g.box(1.9,.10,.14,(0,3.58,.44),m='paint',c='#1b1d1f',b=.01); g.quad(.30,.15,ART('plate2'),(0,3.59,.62),(90,0,180)); g.quad(.86,1.9,ART('board_slots'),(0,3.545,2.25),(90,0,180),m='screen') if False else None
