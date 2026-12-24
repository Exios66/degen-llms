import shapely.ops
# ---- the pool side of Mandalay Bay, after the owner's photographs 10 and 11: the convention center's classical front over the wave wall, the stage under its
# blue canopy, artificial rocks with great clay pots, a little stone temple, lamp masts, red parasols, white loungers. Heights from the scan
g=G('b_convention'); CV=0xdcd3c6; CV2=0xe8e1d5; GRN=0x2f5a58; PB=3.
def urn(g,x,y,z,s=1.,c=CV2): turn(g,[(.55*s,z),(.55*s,z+.5*s),(.25*s,z+.7*s),(.75*s,z+1.4*s),(.85*s,z+1.9*s),(.5*s,z+2.2*s),(.16*s,z+2.6*s),(.03,z+3.*s)],x,y,0,c,WALL,12,.1,base=z)
CVF=[(-247.5,-232.),(-247.5,-246.5),(-230.,-262.5),(-216.5,-280.5),(-195.5,-281.5),(-194.,-307.)]     # its broken front toward the pools
def front(pts,z0,zt,g,bay=8.2,name=None):
    """Three storeys of green glass between flat piers on plinths, capitals, a stepped parapet that swells at the corners."""
    for i,(a,b) in enumerate(zip(pts[1:],pts)):
        r=Run(g,a,b,z0,z0); H=zt-z0
        if r.L<3: r.front(0,r.L,0,H,.05,WALL,hexc(CV)); continue
        n=max(1,round(r.L/bay)); w=r.L/n; ns=max(1,round((H-2.4)/8.9)); s=(H-2.4)/ns; st=dict(wall=CV,trim=CV2,glass=GRN,bay=w,storey=s,fw=.62,fh=.56,sill=.2,deep=.5,metal=.82,lit=.25,npane=4,vs=.66,ledge=1,flood=.05,mull=.07,frame=0x5d6a64); r2=Run(g,r.pt(0,0,.35),r.pt(r.L,0,.35),z0,z0); punched(r2,0,ns,st); r2.front(0,r.L,ns*s,H,0,WALL,(*hexc(CV),.05)); u=A_(n+1)*w
        r2.bar(np.clip(u-.75,0,r.L-1.5),np.clip(u+.75,1.5,r.L),0,H-1.,0,.45,WALL,(*hexc(CV2),.06),under=False); r2.bar(np.clip(u-.95,0,r.L-1.9),np.clip(u+.95,1.9,r.L),ns*s-.6,ns*s+.3,0,.62,WALL,(*hexc(CV2),.06)); r2.bar(np.clip(u-.95,0,r.L-1.9),np.clip(u+.95,1.9,r.L),0,1.6,0,.62,WALL,(*hexc(CV2),.06))
        [r2.bar(0,r.L,v,v+h,0,o,WALL,(*hexc(CV2),.06),ends=False) for v,h,o in(*((q*s-.25,.4,.24) for q in range(1,ns)),(ns*s+.3,.4,.5),(H-.4,.45,.8))]
        for q in(0,r.L): x,y,_=r2.pt(np.clip(q,.9,r.L-.9),0,-.2); block(g,rect(x,y,2.7,2.7),z0+H-.2,z0+H+1.7,CV2,flood=.05,base=z0); block(g,rect(x,y,3.4,3.4),z0+H+1.7,z0+H+2.2,CV2,flood=.05,base=z0)
        [block(g,rect(*r2.pt(q,0,-.2)[:2],1.5,1.5),z0+H,z0+H+1.,CV2,flood=.05,base=z0) for q in u[1:-1]]
        if name and i==name[0]:
            m=r.L/2; block(g,shapely.geometry.polygon.orient(Polygon([tuple(r2.pt(q,0,o)[:2]) for q,o in((m-6.5,.6),(m+6.5,.6),(m+6.5,-1.2),(m-6.5,-1.2))])),z0+H-1.2,z0+H+2.4,CV2,flood=.08,base=z0); block(g,shapely.geometry.polygon.orient(Polygon([tuple(r2.pt(q,0,o)[:2]) for q,o in((m-4.,.7),(m+4.,.7),(m+4.,-1.2),(m-4.,-1.2))])),z0+H+2.4,z0+H+3.4,CV2,flood=.08,base=z0); [urn(g,*r2.pt(m+q,0,-.3)[:2],z0+H+2.2,1.) for q in(-7.6,7.6)]
            for k,t in enumerate(name[1]): sign(t,r2.pt(m-6,0,.6),r2.pt(m+6,0,.6),z0+H+.75-1.35*k,1.0,0x3d6f8e,0xcfe6ff,2.2,'serif',10.5,.12,.12)
front(CVF,PB,41.2,g,name=(2,('MANDALAY BAY','CONVENTION CENTER')))
# the long low wing to the right of it (Shark Reef's side): cream piers with stone finials over green arched windows, a pavilion in the middle
def lowfront(a,b,z0,zt,bay=8.4):
    r=Run(g,a,b,z0,z0); H=zt-z0; n=max(1,round(r.L/bay)); w=r.L/n; r2=Run(g,r.pt(0,0,.3),r.pt(r.L,0,.3),z0,z0); punched(r2,0,1,dict(wall=0xcfc0a0,trim=CV2,glass=GRN,bay=w,storey=H-3.,fw=.56,fh=.66,sill=.12,deep=.6,metal=.8,lit=.45,npane=4,vs=.6,ledge=1,flood=.10,mull=.08,frame=0x4f6a62)); r2.front(0,r.L,H-3.,H,0,WALL,(*hexc(0xcfc0a0),.10)); u=A_(n+1)*w
    r2.bar(np.clip(u-.7,0,r.L-1.4),np.clip(u+.7,1.4,r.L),0,H+.5,0,.5,WALL,(*hexc(CV2),.12),under=False); [r2.bar(0,r.L,v,v+h,0,o,WALL,(*hexc(CV2),.12),ends=False) for v,h,o in((H-3.,.45,.45),(H-.5,.5,.7))]; [r2.bar((k+.5)*w-w*.2,(k+.5)*w+w*.2,H-2.1,H-1.,0,.08,WALL,hexc(0xbfa97e)) for k in A_(n)]; [urn(g,*r2.pt(np.clip(q,.7,r.L-.7),0,.1)[:2],z0+H+.5,.95) for q in u]; led(r2,0,r.L,H-3.25,H-3.15,.3,0xffd9a0,.7)
lowfront((-218.9,-236.8),(-219.2,-181.2),PB,17.4); lowfront((-210.5,-172.2),(-210.7,-144.7),PB,18.6); lowfront((-219.1,-136.2),(-220.6,-48.6),PB,17.4)   # run south to north: they face east, to the water
# -- the wave wall: pale coursed stone on the deep side of the water, with the slots the waves come out of, a parapet and a railing behind
g=G('b_poolside'); WS=0xd9cfae; WD=0xc9bf9c
SHS=SHORE.simplify(.6); wlv=float(np.percentile([float(gnd(*q)) for q in SHORE.exterior.coords],20))
S_=SHORE; at0=lambda L:[np.array(q,float) for q in L]; wl=float(np.percentile(gnd(*np.array(S_.exterior.coords)[:,:2].T),80))+.15-.06      # the level near_ground.py fills to
def coursed(g,p,z0,z1,tint=WS,h=.85,flood=.12,cap_=None): 
    for a,b in edges(p): r=Run(g,a,b,z0,z0); r.front(0,r.L,0,z1-z0,0,WALL,(*hexc(tint),flood),(.5,.5,h,0))
    cap(g,p,z1,WALL,cap_ or tint)
def lane(L,w): return shapely.geometry.polygon.orient(clean(LineString(L).buffer(w,cap_style=2,join_style=2),.05))
def wavewall(L,h=1.9,w=.45,slots=True,rail=True):
    p=lane(L,w); coursed(g,p,wl-1.,wl+h); coursed(g,lane(L,w+.12),wl+h-.02,wl+h+.16,0xe6dfc6)
    for a,b in zip(L,L[1:]):
        for s in(-1,1):
            r=Run(g,a,b,wl,wl) if s>0 else Run(g,b,a,wl,wl); u=A_(max(1,int(r.L/1.6)))*1.6+.5; slots and r.front(u,u+.75,.10,.42,w+.03,WALL,hexc(0x2a2f2c))
        if rail: a_,b_=np.array(a),np.array(b); n=max(1,int(math.dist(a,b)/1.8)); t=np.linspace(0,1,n+1)[:,None]; P=a_+(b_-a_)*t; P=np.c_[P,np.full(n+1,wl+h+.16)]; rod(g,P,P+[0,0,1.05],.05,0xd8d8d4,METAL,(.3,.8,0,0)); [rod(g,P[:1]+[0,0,q],P[-1:]+[0,0,q],.045,0xd8d8d4,METAL,(.3,.8,0,0)) for q in(.35,.7,1.05)]
wavewall([(-165,-134),(-165,-148),(-172,-174),(-192,-196)],1.5,rail=False); wavewall([(-192,-196),(-171,-216),(-147,-192),(-124,-184)],3.); wavewall([(-112,-180),(-114,-187),(-113,-195),(-100,-203),(-95,-200)],1.4,rail=False)
# the carved stone front over the middle of the wall: panels between low gabled stones
fr=shapely.geometry.polygon.orient(bandpoly((-174.,-215.8),(-150.,-191.8),3.2)); coursed(g,fr,wl,wl+7.4,0xb9b19a,1.4,.10); r=None
for a,b in edges(fr):
    r=Run(g,a,b,wl,wl)
    if r.L>20: r.bar(0,r.L,4.0,4.4,0,.3,WALL,(*hexc(0xcfc7ae),.1),ends=False); n=6; w=r.L/n; [r.bar(k*w+1.,(k+1)*w-1.,4.9,6.7,0,.14,WALL,(*hexc(0xc7bfa6),.1)) for k in range(n)]; [g.add(np.array([[r.pt(k*w+.6,7.4,.1),r.pt((k+1)*w-.6,7.4,.1),r.pt((k+.5)*w,9.3,.1)],[r.pt((k+1)*w-.6,7.4,-.6),r.pt(k*w+.6,7.4,-.6),r.pt((k+.5)*w,9.3,-.6)]]),WALL,(*hexc(0xb9b19a),.1)) for k in range(0,n,1)]
# artificial rock: lumps with facets, sandstone and grey
ROCK=np.random.default_rng(21)
def rock(x,y,z,s,h,tint=None):
    """A boulder of sprayed concrete: a squarish lump, ledges and clefts from three sizes of noise."""
    n,m=26,12; th=np.linspace(0,2*math.pi,n+1); ph=np.linspace(-.25,math.pi/2,m+1); T_,F=np.meshgrid(th,ph); f=ROCK.uniform(0,6.28,8); R=1+.13*np.sin(2*T_+f[0])*np.cos(2*F+f[1])+.10*np.sin(3*T_+f[2]+2*F)+.07*np.sin(5*T_+f[3]-4*F+f[4])+.05*np.sin(8*T_+f[5])*np.cos(7*F+f[6]); R*=1-.07*(np.sin(9*F+1.4*np.sin(2*T_+f[7]))>.55); R[:,-1]=R[:,0]; R[-1]=R[-1,0]; e=.7; c=lambda q:np.sign(np.cos(q))*np.abs(np.cos(q))**e; q_=lambda q:np.sign(np.sin(q))*np.abs(np.sin(q))**e; a0=f[0]; X_,Y_=s*R*c(F)*c(T_),s*R*c(F)*q_(T_)*.85; P=np.stack([x+X_*math.cos(a0)-Y_*math.sin(a0),y+X_*math.sin(a0)+Y_*math.cos(a0),z+h*R*q_(F)],-1); a=np.stack([P[:-1,:-1],P[:-1,1:],P[1:,1:],P[1:,:-1]],2).reshape(-1,4,3); tr=np.concatenate([a[:,[0,1,2]],a[:,[0,2,3]]]); base=np.array(hexc(tint or int(ROCK.choice([0xc6b39a,0xb7aa98,0xd2c5b0,0xa79d8f])))); k=ROCK.uniform(.93,1.05,(len(tr),1))*(.86+.14*np.clip((tr[...,2].mean(1)-z)/h,0,1))[:,None]; g.add(tr,WALL,np.c_[base[None]*k,np.full(len(tr),.10)])
def rockbank(L,w,n,s=(1.6,3.4),h=(1.6,4.2)):
    l=LineString(L)
    for i in range(n): q=l.interpolate(ROCK.uniform(0,l.length)); x,y=q.x+ROCK.normal(0,w),q.y+ROCK.normal(0,w); s_=ROCK.uniform(*s); S_.buffer(-1).distance(Point(x,y))>s_*.7 and rock(x,y,float(gnd(x,y))-.4,s_,ROCK.uniform(*h))
rockbank([(-137,-196),(-128,-191),(-119,-189)],1.8,34,(1.8,3.4),(2.4,5.6)); rockbank([(-112,-200),(-100,-207),(-92,-203)],1.6,18); rockbank([(-143,-195.5),(-147,-196.5)],1.,8,(1.4,2.4),(3.,6.)); rockbank([(-190,-203),(-178,-216)],1.4,16,(1.4,3.),(1.6,4.)); rockbank([(-170,-148),(-177,-172),(-196,-196)],1.3,34,(1.,2.2),(1.,2.6))
def pot(x,y,z,s=1.6,c=0xa8573a): turn(g,[(.62*s,z),(.92*s,z+1.15*s),(.95*s,z+1.2*s),(1.06*s,z+1.22*s),(1.06*s,z+1.55*s),(.92*s,z+1.55*s),(.9*s,z+1.3*s),(.02,z+1.3*s)],x,y,0,c,WALL,24,.08,base=z); [turn(g,[(r_*s,z+h*s),(r_*s,z+(h+.05)*s)],x,y,0,0x8f4630,WALL,24,base=z) for r_,h in((.80,.6),(.88,.95))]; ball(g,x,y,z+1.5*s,.85*s,.85*s,.5*s,0x3f6b2a,WALL,14,8)
for x,y,s,h in((-129.5,-195.,2.3,6.2),(-144.5,-201.,1.9,6.4),(-121.5,-193.,1.3,5.),(-107,-206,1.7,3.4)): z=float(gnd(x,y)); [rock(x+ROCK.uniform(-1,1),y+ROCK.uniform(-1,1),z-.4,s*1.7,h*1.05) for _ in range(2)]; pot(x,y,z+h-.4,s)
# the stone temple among the palms on the left bank
def temple(x,y,az,s=1.):
    z=float(gnd(x,y))+1.2; at=lambda q,o:affinity.rotate(rect(x,y,q,o),az); C=0x9d8d73
    for q,h0,h1 in((9.5,-1.6,.6),(8.,.6,6.2),(9.4,6.2,6.8),(8.6,6.8,7.3),(7.4,7.3,8.),(6.,8.,8.8),(4.6,8.8,9.5),(3.4,9.5,10.4),(1.8,10.4,12.4),(2.3,12.4,12.8),(1.3,12.8,13.4)): coursed(g,at(q*s,q*s),z+h0*s,z+h1*s,C if q!=9.4 else 0xb5a58a,.9,.14)
    for a,b in edges(at(8.*s,8.*s)): r=Run(g,a,b,z,z); [ogive(r,r.L*q,1.5*s,.9*s,3.9*s,.04,PANE,hexc(0x1c1712),(.3,.5,1.,.1),(.15,.39,.2,.0)) for q in(.22,.5,.78)]
    for a,b in edges(at(1.8*s,1.8*s)): r=Run(g,a,b,z,z); ogive(r,r.L/2,.9*s,10.7*s,1.4*s,.04,PANE,hexc(0x1c1712),(.3,.5,1.,.1),(.09,.14,.2,.0))
temple(-115.5,-206.5,18.)
# the stage on its spit: a truss roof under deep blue canvas, black gauze, lamps
def stage(x=-117.5,y=-184.5,az=40.):
    at=frame(x,y,az); z=wl+3.0; NAVY=0x16308c; O=shapely.geometry.polygon.orient; bx=lambda u0,u1,v0,v1:O(Polygon([at(u0,v0),at(u0,v1),at(u1,v1),at(u1,v0)])); zone(bx(-9,7,-7,7),-20); coursed(g,bx(-8.5,5.5,-6.0,6.0),wl-1,z); block(g,bx(-8.2,5.2,-5.8,5.8),z,z+.12,0x2b2a2a,base=z)
    P=lambda u,v,h:(*at(u,v),z+h); H=3.5; R=5.2; f=[P(5.8,-5.8,H),P(5.8,5.8,H)]; quad=lambda *q:[g.add(np.array([q])[:,::d],WALL,(*hexc(NAVY),.18)) for d in(1,-1)]
    quad(P(6.4,-6.3,H-1.1),P(6.4,6.3,H-1.1),P(6.,6.3,H),P(6.,-6.3,H)); quad(P(6.,-6.3,H),P(6.,6.3,H),P(.5,3.6,R),P(.5,-3.6,R)); quad(P(-8.,6.3,H),P(-8.,-6.3,H),P(-3.,-3.6,R),P(-3.,3.6,R)); quad(P(.5,-3.6,R),P(.5,3.6,R),P(-3.,3.6,R),P(-3.,-3.6,R))
    for s in(-1,1): g.add(np.array([[P(6.,s*6.3,H),P(.5,s*3.6,R),P(-3.,s*3.6,R),P(-8.,s*6.3,H)]]),WALL,(*hexc(NAVY),.18)); g.add(np.array([[P(6.,s*6.3,H),P(.5,s*3.6,R),P(-3.,s*3.6,R),P(-8.,s*6.3,H)]])[:,::-1],WALL,(*hexc(NAVY),.18)); quad(P(6.4,s*6.3,H-1.1),P(-8.,s*6.3,H-1.1),P(-8.,s*6.3,H),P(6.,s*6.3,H)); g.add(np.array([[P(5.,s*5.9,0),P(-8.,s*5.9,0),P(-8.,s*5.9,H),P(5.,s*5.9,H)]])[:,::int(s)],WALL,hexc(0x0f0f12))
    g.add(np.array([[P(-7.8,-5.9,0),P(-7.8,5.9,0),P(-7.8,5.9,H),P(-7.8,-5.9,H)]]),WALL,hexc(0x101014)); g.add(np.array([[P(-7.8,-5.9,0),P(-7.8,5.9,0),P(-7.8,5.9,H),P(-7.8,-5.9,H)]])[:,::-1],WALL,hexc(0x101014))
    for u,v in((5.6,-5.9),(5.6,5.9),(-7.6,-5.9),(-7.6,5.9)): truss(P(u,v,0),P(u,v,H),.32)
    truss(P(5.6,-5.9,H-.5),P(5.6,5.9,H-.5),.32); u=np.linspace(-5,5,9); [ball(g,*at(5.2,q),z+H-1.1,.2,.2,.28,0x1a1a1c,METAL,8,6) for q in u]; [ball(g,*at(5.3,q),z+H-1.35,.12,.12,.08,c,GLOW,6,4,k=(10.,1,0,0)) for q,c in zip(u,(0xff4fd0,0x4f8cff,0xffb060)*3)]
    a,b=at(6.6,-6.3),at(6.6,6.3); r=Run(g,a,b,z,z); a,b=(a,b) if r.n@(np.array(at(1,0))-at(0,0))>0 else (b,a); sign('MANDALAY BAY',a,b,z+H-.78,.62,0xf2f4ff,0xdfe8ff,2.4,'serif',7,.12,.05)
def truss(A,B,w):
    A,B=np.array(A,float),np.array(B,float); L=np.linalg.norm(B-A); d=(B-A)/L; s=np.cross(d,[0,0,1] if abs(d[2])<.9 else [1,0,0]); s/=np.linalg.norm(s); u=np.cross(s,d); n=max(2,int(L/.7)); t=np.linspace(0,L,n+1)[:,None]; c=[A+d*t+s*w*i+u*w*j for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
    for i in range(4): j=(i+1)%4; rod(g,c[i][:1],c[i][-1:],.07,0xc9ccd0,METAL,(.3,.85,0,0)); rod(g,c[i][:-1],c[j][1:],.04,0xc9ccd0,METAL,(.3,.85,0,0))
stage()
def mast(x,y,h=13.,n=6):      # a lattice mast with a cluster of floodlights
    z=float(gnd(x,y)); truss((x,y,z),(x,y,z+h),.24); [block(g,ring_box(x+.45*math.cos(a),y+.45*math.sin(a),.5,.4,math.degrees(a)),z+h-1.1*k,z+h-1.1*k+.55,0x55585c,METAL,k=(.5,.4,0,0)) for k in range(3) for a in(.4,2.0)]
for q in((-131,-187.5),(-108.5,-190.5),(-139,-191),(-176,-150)): mast(*q)
for x,y in((-117.,-138.5),(-113.5,-136.)):      # the two poles strung with round lamps on the beach
    z=float(gnd(x,y)); rod(g,[(x,y,z)],[(x,y,z+10.5)],.13,0x5a5c60,METAL,(.4,.7,0,0),8); [ball(g,x+.42*(-1)**k,y,z+10.2-1.15*(k//2)-.55*(k%2),.32,.32,.32,0x3b3d40,METAL,10,7) for k in range(9)]; [ball(g,x+.42*(-1)**k,y+.16,z+10.2-1.15*(k//2)-.55*(k%2),.24,.2,.24,0xffe2b8,GLOW,8,6,k=(6.,1,0,0)) for k in range(9)]
# -- parasols, chairs, loungers on the sand, in groups of 14 m so that shot.py can leave out what stands at the viewer's feet
RED=0xc0141c; PS=np.random.default_rng(8)
def grp_(x,y): return G('b_loungers_%d_%d'%(x//14,y//14))
def parasol(x,y,open_,z=None,white=False):
    g_=grp_(x,y); z=float(gnd(x,y))+.15 if z is None else z; turn(g_,[(.03,z),(.03,z+2.6)],x,y,0,0xd8d4cc,METAL,6,0,(.4,.6,0,0),z); a0=PS.uniform(0,1.5)
    if open_:
        for k in range(8): a,b=a0+k*math.pi/4,a0+(k+1)*math.pi/4; c=RED if not white or k%2 else 0xf4f1ea; A,B=(x+1.45*math.cos(a),y+1.45*math.sin(a),z+2.15),(x+1.45*math.cos(b),y+1.45*math.sin(b),z+2.15); T=(x,y,z+2.8); g_.add(np.array([[A,B,T],[B,A,T]]),WALL,(*hexc(c),.02)); A2,B2=(*A[:2],z+1.97),(*B[:2],z+1.97); g_.add(np.array([[A2,B2,B,A],[B2,A2,A,B]]),WALL,(*hexc(c),.02))
    else: turn(g_,[(.05,z+.95),(.21,z+1.05),(.23,z+1.35),(.15,z+1.62),(.19,z+1.75),(.16,z+2.2),(.07,z+2.62),(.01,z+2.75)],x,y,0,RED,WALL,8,0,(.5,.5,0,0),z,a0=a0,a1=a0+2*math.pi)
def lounger(x,y,f,red=False,up=.0):
    g_=grp_(x,y); z=float(gnd(x,y))+.15; c,s=math.cos(f),math.sin(f); at=lambda a,b,h:(x+a*c-b*s,y+a*s+b*c,z+h); FR,ME=(0x25262a,RED) if red else (0xefede6,0xc9bb9f); w=.31; L0,L1=(-.35,.45) if red else (-.45,1.15); h=.36
    def slab(P): P=np.array(P); g_.add(np.array([P,P[::-1]-[0,0,.025]]),WALL,hexc(ME))
    bk=[at(L0,-w,h),at(L0,w,h),at(L0-.62*math.cos(up),w,h+.72*math.sin(up)),at(L0-.62*math.cos(up),-w,h+.72*math.sin(up))]; slab([at(L0,-w,h),at(L1,-w,h),at(L1,w,h),at(L0,w,h)]); slab(bk)
    for s_ in(-1,1): e=[at(L1,s_*w,h),at(L0,s_*w,h),bk[2] if s_>0 else bk[3]]; rod(g_,e[:-1],e[1:],.055,FR,METAL,(.45,.05,0,0)); rod(g_,[at(L1-.15,s_*w,h),at(L0+.05,s_*w,h)],[at(L1-.02,s_*w,0),at(L0-.2,s_*w,0)],.05,FR,METAL,(.45,.05,0,0))
    rod(g_,[at(L1,-w,h),bk[2]],[at(L1,w,h),bk[3]],.05,FR,METAL,(.45,.05,0,0))
ARC=[q for q in S_.exterior.coords]; BUSY=unary_union([shapely.from_wkb(w_[0]) for w_ in CN['solids'] if shapely.from_wkb(w_[0]).distance(Point(-120,-150))<90]).buffer(.8); SANDP=Polygon([(-160,-131),(-146,-120),(-120,-118),(-97,-130),(-84,-150),(-80,-172),(-82,-198),(-93,-204),(-95,-200),(-60,-180),(-60,-100),(-170,-100)])
def onsand(x,y): return BEACH.contains(Point(x,y)) and (y>-138-(x+146)*.35 or x>-96) and x>-152 and y>-203 and not BUSY.contains(Point(x,y)) and S_.distance(Point(x,y))>2.5
for off,step,red in((4.6,1.25,True),(8.2,1.05,False),(10.6,1.05,False),(13.0,1.05,False),(17.6,1.05,False),(20.,1.05,False)):
    l=S_.buffer(off).exterior; k=0
    for s in np.arange(0,l.length,step):
        k+=1; p=l.interpolate(s); q=l.interpolate(s+.2); x,y=p.x,p.y; aisle=(k%(9 if red else 14))>=(7 if red else 12)
        if aisle or not onsand(x,y) or PS.random()<.05: continue
        w_=shapely.ops.nearest_points(S_,Point(x,y))[0]; f=math.atan2(w_.y-y,w_.x-x)
        lounger(x,y,f+PS.normal(0,.03),red,.95 if red else (.75 if PS.random()<.35 else .0))
l=S_.buffer(6.3).exterior
for i,s in enumerate(np.arange(0,l.length,3.6)): p=l.interpolate(s); x,y=p.x+PS.normal(0,.3),p.y+PS.normal(0,.3); onsand(x,y) and parasol(x,y,PS.random()<.22)
l=S_.buffer(15.6).exterior
for s in np.arange(0,l.length,6.4): p=l.interpolate(s); x,y=p.x+PS.normal(0,.5),p.y+PS.normal(0,.5); onsand(x,y) and parasol(x,y,PS.random()<.45,white=PS.random()<.12)
for x,y in((-139,-190.5),(-134.5,-188.4),(-121.5,-181.)): parasol(x,y,True,wl+2.0,x>-136)

# the bank behind the wall is a thicket: date palms, broad leaves, shrubs between the trees the scan could tell apart
BK=Polygon([(-172,-224),(-147,-199),(-126,-196),(-112,-203),(-96,-210),(-90,-226),(-150,-240),(-205,-234),(-196,-206),(-180,-214)]); XT=[]
while len(XT)<290:
    x,y=PS.uniform(-205,-90),PS.uniform(-240,-196)
    if BK.contains(Point(x,y)) and not fr.buffer(1.5).contains(Point(x,y)) and Point(x,y).distance(Point(-115.5,-206.5))>7.5 and not BUSY.contains(Point(x,y)): XT.append((x,y,float(gnd(x,y))+.1,float(PS.choice([1.4,2.6,3.8,5.2,6.8,8.4],p=[.14,.18,.2,.2,.15,.13]))))
CN['trees_scan']=np.concatenate([np.asarray(CN['trees_scan'])[:,:4],np.array(XT)]); TREE=np.concatenate([TREE,np.array(XT)]) if 'TREE' in globals() else None

# the garden drive under Mandalay's tower, photograph 12: a cream wall with cabanas behind it, tall fan palms, stout date palms lit from the planting, columns of green
def garden(E=(-92.,-56.5),brg=81.5):
    g=G('b_garden'); a=math.radians(brg); f=np.array([math.sin(a),math.cos(a)]); r=np.array([f[1],-f[0]]); at=lambda d,l:np.array(E)+f*d+r*l; O=shapely.geometry.polygon.orient; bx=lambda d0,d1,l0,l1:O(Polygon([tuple(at(d0,l0)),tuple(at(d0,l1)),tuple(at(d1,l1)),tuple(at(d1,l0))])); zg=lambda d,l:float(gnd(*at(d,l))); W=0xe9dcc2; XT=[]
    def wall(p0,p1,h,fl,t=W):
        a_,b_=at(*p0),at(*p1); q=O(LineString([tuple(a_),tuple(b_)]).buffer(.18,cap_style=2)); z=min(zg(*p0),zg(*p1)); block(g,q,z-.6,z+h,t,flood=fl,base=z); block(g,O(LineString([tuple(a_),tuple(b_)]).buffer(.26,cap_style=2)),z+h,z+h+.12,0xf1e7d2,flood=fl*.6,base=z)
    wall((18.8,-1.6),(17.2,2.6),1.75,.16); wall((17.2,2.6),(16.6,6.2),1.85,.34); wall((16.6,6.2),(16.2,10.5),2.3,.75); wall((16.2,10.5),(19.,16.),2.3,.4); wall((24.,-9.),(18.8,-1.6),1.3,.10)
    for d,l,w in((21.,2.6,4.6),(20.6,7.9,4.2),(20.4,13.2,4.4)):          # cabanas: louvred boxes in near black under pale canvas hips
        z=max(zg(d,l),0.)+.6; p=O(affinity.rotate(rect(*at(d,l),3.6,w),90-brg)); block(g,p,z-1.2,z+.1,W,flood=.1,base=z)
        for q0,q1 in edges(p):
            R=Run(g,q0,q1,z+.1,z); R.front(0,R.L,0,2.0,-.06,WALL,hexc(0x14110e)); j=A_(9); R.bar(0,R.L,j*.22+.03,j*.22+.13,-.05,.02,METAL,0x2a241e,(.6,.2,0,0)); [R.bar(u,u+.1,0,2.1,-.05,.05,METAL,0x2a241e,(.6,.2,0,0)) for u in(0,R.L/2,R.L-.1)]
        q=p.buffer(.35,join_style=2); c=np.array(q.centroid.coords[0]); [g.add(np.array([[(*a_,z+2.1),(*b_,z+2.1),(*(c+(np.array(b_)-c)*.35),z+2.95),(*(c+(np.array(a_)-c)*.35),z+2.95)]]),WALL,(*hexc(0xe6ddc8),.10)) for a_,b_ in edges(q)]; cap(g,O(affinity.scale(q,.35,.35)),z+2.95,WALL,0xe6ddc8)
    def lamp(d,l,e=70.,s=.26):          # a small spot in the bed, throwing upward
        x,y=at(d,l); z=zg(d,l)+.25; t=np.linspace(0,2*math.pi,9); P=np.array([[x+s*math.cos(q),y+s*math.sin(q),z] for q in t]); g.add(np.stack([P[:-1],P[1:],np.broadcast_to([x,y,z],(8,3))],1),GLOW,0xffe2a8,(e*7,3,0,0)); turn(g,[(.03,z-.3),(.05,z-.25),(s+.05,z-.02),(s+.05,z+.03)],x,y,0,0x1a1a1a,METAL,8,base=z)
    for d,l,h in((16.,1.9,8.4),(10.4,4.9,8.8),(25.,-5.2,8.2),(28.,6.8,8.),(27.,10.5,8.4)): XT.append((d,l,h)); [lamp(d-1.3,l+o) for o in(-.9,.9)] if d<20 else lamp(d-1.5,l,40.)
    for d,l,h in((19.,-1.5,15.),(18.6,-.3,16.),(26.,-3.7,13.),(24.6,-4.6,12.),(28.,-6.,12.5),(30.,-3.2,14.),(31.,-7.5,13.),(9.,-7.6,13.5),(33.,-1.5,12.5),(22.,-8.6,11.8)): XT.append((d,l,h)); d<20 and l>-4 and lamp(d-1.,l,45.)
    for d,l,h in((14.8,4.4,2.6),(14.4,5.1,1.9),(14.6,6.2,2.3),(20.,-2.6,2.4),(21.,-3.6,2.8),(20.5,-4.4,2.2),(8.6,-5.4,4.4),(6.5,-5.6,3.2),(5.6,-7.,3.6),(12.,-7.4,4.4),(13.,-9.,5.)): XT.append((d,l,h))
    for q in np.linspace(0,1,15): XT.append((17.6-1.9*q,-1.4+11*q,float(PS.uniform(.5,.75))))
    for q in range(20): XT.append((float(PS.uniform(3.8,9.)),float(PS.uniform(-8.5,-2.9)),float(PS.uniform(.6,1.4))))
    for d,l in((15.4,-.05),(16.4,.45),(15.6,3.2)):          # slim cypresses trained as columns
        x,y=at(d,l); z=zg(d,l); th=np.linspace(0,2*math.pi,56); hh=np.linspace(0,1,150); T,H=np.meshgrid(th,hh); R_=(.36*np.clip(1.15-H**3,0,1))*(1+.18*np.sin(T*7+H*60)+.14*np.sin(T*11-H*83)+.16*np.sin(T*23+H*310)*np.sin(T*17-H*190)); P=np.stack([x+R_*np.cos(T),y+R_*np.sin(T),z+H*4.4],-1); q=np.stack([P[:-1,:-1],P[:-1,1:],P[1:,1:],P[1:,:-1]],2).reshape(-1,4,3); c=np.array(hexc(0x2a3a22))*np.random.default_rng(3).uniform(.6,1.3,(len(q),1)); g.add(q,WALL,np.c_[c,np.full(len(q),.10)])
    lamp(15.,1.,22.); lamp(15.,7.6,60.); lamp(15.2,9.4,60.); lamp(20.2,-3.4,60.)
    return np.array([(*at(d,l),zg(d,l)+.05,h) for d,l,h in XT])
_x=garden(); _t=np.asarray(CN['trees_scan']); _d=(_t[:,:2]-np.array([-92.,-56.5]))@np.array([math.sin(math.radians(81.5)),math.cos(math.radians(81.5))]); _l=(_t[:,:2]-np.array([-92.,-56.5]))@np.array([math.cos(math.radians(81.5)),-math.sin(math.radians(81.5))]); CN['trees_scan']=_t[~((_d>-3)&(_d<17)&(np.abs(_l)<8))]; CN['dates']=[(round(float(a),1),round(float(b),1)) for a,b,z,h in _x[:5]]; CN['trees_scan']=np.concatenate([np.asarray(CN['trees_scan'])[:,:4],_x])
if 'TREE' in globals() and TREE is not None: TREE=np.concatenate([TREE,_x])
def palmlamps(eye=(-95.,-133.),most=24):
    """Small spots in the beds round the wave pool, thrown up into the crowns of the tall palms: at night they are the bank's own light."""
    g=G('b_garden'); t=np.asarray(CN['trees_scan'])[:,:4]; t=t[(t[:,0]>-240)&(t[:,0]<-55)&(t[:,1]>-292)&(t[:,1]<-148)&(t[:,3]>9)]; t=t[np.argsort(np.hypot(t[:,0]-eye[0],t[:,1]-eye[1]))]; got=[]
    for x,y,z,h in t:
        if len(got)>=most or any(math.hypot(x-a,y-b)<11 for a,b in got): continue
        got.append((x,y)); d=np.array([eye[0]-x,eye[1]-y]); d/=np.hypot(*d); x_,y_=x+d[0]*1.5,y+d[1]*1.5; z_=float(gnd(x_,y_))+.45; q=np.linspace(0,2*math.pi,9); P=np.array([[x_+.24*math.cos(a),y_+.24*math.sin(a),z_] for a in q]); g.add(np.stack([P[:-1],P[1:],np.broadcast_to([x_,y_,z_],(8,3))],1),GLOW,0xffe2b0,(520.,3,0,0)); turn(g,[(.04,z_-.45),(.05,z_-.3),(.29,z_-.03),(.29,z_+.02)],x_,y_,0,0x1a1a1a,METAL,8,base=z_)
    print('palm lamps',len(got))
palmlamps()
