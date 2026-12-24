# ---- the lion, the ballpark, porte-cocheres, the bridge of shops, the airport's aircraft
HAS|={'lion'}
def frame(x,y,az):
    """Local axes: f forward along the compass bearing, r to its right."""
    a=math.radians(az); f=np.array([math.sin(a),math.cos(a)]); r=np.array([f[1],-f[0]]); return lambda u,v:(x+f[0]*u+r[0]*v,y+f[1]*u+r[1]*v)
def lion(x=190.8,y=1082.6,z=.1):
    g=G('b_lion'); B=0xb07a2c; M=(.34,.85,0,0); F=.55; at=frame(x,y,225); rot=math.radians(90-225); zone(Point(189,1084.4).buffer(8.8),-20)
    turn(g,[(8.6,-5.8),(8.6,-.3),(8.9,-.3),(8.9,0),(0,0)],189,1084.4,z,0xb9b2a4,WALL,48,.25,base=z-5.6); block(g,Polygon([at(4.6,-3.3),at(4.6,3.3),at(-3.6,3.3),at(-3.6,-3.3)]),z,z+4.2,0x9c958a,flood=.3,base=z); block(g,Polygon([at(4.9,-3.6),at(4.9,3.6),at(-3.9,3.6),at(-3.9,-3.6)]),z+4.2,z+4.8,0xc4bcae,flood=.3,base=z); z+=4.8
    def b(u,v,h,ru,rv,rh,n=16,m=10,tilt=None): X,Y=at(u,v); ball(g,X,Y,z+h,ru,rv,rh,B,METAL,n,m,F,M,rot,tilt)
    T_=lambda d:[[math.cos(math.radians(d)),0,-math.sin(math.radians(d))],[0,1,0],[math.sin(math.radians(d)),0,math.cos(math.radians(d))]]
    b(-1.1,0,2.4,2.0,1.65,2.3,tilt=T_(25)); b(.6,0,3.7,1.35,1.45,2.2,tilt=T_(12)); b(1.0,0,4.1,1.15,1.25,1.7)
    for s in(-1,1):
        b(-1.2,s*1.65,1.25,1.65,.85,1.25,tilt=T_(10)); b(.6,s*2.0,.35,1.35,.62,.36); b(1.5,s*.95,2.0,.55,.55,2.1); b(2.1,s*.98,.38,.95,.62,.38); [b(2.85,s*.98+t,.3,.25,.17,.25,8,6) for t in(-.33,0,.33)]; b(1.35,s*1.2,3.7,.8,.6,1.1)
    # mane in locks round the face
    b(.9,0,6.15,1.35,1.55,1.75,22,12)
    for k,(n,R,H,l,dep) in enumerate(((17,1.42,6.35,.62,1.35),(19,1.72,6.1,.75,.8),(19,1.9,5.7,.9,.15))):
        for i in range(n): a=math.pi*2*i/n+k*.17; b(dep,math.sin(a)*R*.93,H+math.cos(a)*R*.95,.42,.28,l,8,6,tilt=None)
    b(1.75,0,6.45,.85,.95,1.1,20,12); b(2.55,0,6.05,.62,.55,.48); b(2.35,0,5.62,.45,.42,.25); b(3.05,0,6.28,.16,.27,.16,10,6)
    for s in(-1,1): b(2.62,s*.3,5.95,.48,.32,.3,12,8); b(2.42,s*.42,6.82,.16,.2,.12,10,6); b(2.35,s*.45,7.02,.32,.36,.12,10,6); b(1.2,s*1.0,7.55,.22,.36,.42,10,8)
    p=np.array([[*at(-2.6-.5*math.sin(t*1.6),1.0+t*1.1),z+.35+.25*t*t*.4] for t in np.linspace(0,2.2,12)]); rod(g,p[:-1],p[1:],.42,B,METAL,M,8); X,Y=at(-3.1,3.3); ball(g,X,Y,z+.95,.5,.4,.5,B,METAL,10,8,F,M)
lion()
# -- the ballpark: a concrete bowl, four vaults up and the fifth rising, its cranes
def ballpark(cx=408.,cy=862.,z=-4.):
    g=G('b_ballpark'); at=frame(cx,cy,118); C_=0xb7b2a8; ST=(.5,.35,0,0); W=0xe6e4de; n=108; th=np.linspace(math.radians(40),math.radians(320),n+1)      # open toward the corner of the Boulevard
    ell=lambda a,k:np.array(at(-math.cos(a)*102*k,math.sin(a)*96*k)); pts=lambda k,h:np.array([[*ell(a,k),z+h] for a in th])
    def ringq(p,q,t,flip=False,m=WALL): P=np.stack([p[:-1],p[1:],q[1:],q[:-1]],1); g.add(P if not flip else P[:,::-1],m,t,uv=np.zeros((n,4,2))+6)
    for h in(0.3,7.5,13.5,19.5,26.,32.):                     # decks as open slabs
        o,i=1.0,.80 if h<20 else .86; ringq(pts(o,h-.55),pts(o,h),C_,True); ringq(pts(o,h),pts(i,h),0xc6c1b6,True); ringq(pts(i,h-.55),pts(o,h-.55),0x8d8981,True); ringq(pts(o,h),pts(o,h+1.05),0xd97f2a,True,GLOW) if False else None; e=pts(.995,h+1.05); rod(g,e[:-1],e[1:],.07,0xd9862a,METAL,ST)
    for k in(1.0,.9): b=pts(k*.985,0)[::3]; t_=b+[0,0,33.5 if k<1 else 32]; rod(g,b,t_,.95,0xa9a498,WALL,(.5,.5,0,0))
    for (k0,h0),(k1,h1) in zip(((.46,1),(.62,8),(.80,16.5)),((.62,8),(.80,16.5),(.80,16.5))): ringq(pts(k0,h0),pts(k1,h1),0xaaa59a,False) if h1>h0 else None      # the raked stands
    ringq(pts(.78,20.5),pts(.95,31),0xaaa59a,False); s_=pts(.95,31); 
    for q in(0,n): p=[ell(th[q],k) for k in(.46,.8,.8,1)]; [g.add(np.array([[(*p[0],z),(*p[3],z),(*p[3],z+19),(*p[0],z+1)]])[:,::d],WALL,0x9a958b) for d in(1,-1)]
    f=np.linspace(0,2*math.pi,61); e=np.array([[*ell(a,.455),z+.6] for a in f]); g.add(np.stack([e[1:],e[:-1],np.broadcast_to([cx,cy,z+.6],(60,3))],1),WALL,0xb08d62)
    # vaults: each a pair of arched trusses with purlins between; the shell plates already on the first two
    def vault(u0,u1,span,H,lean,part=1.,skin=0):
        a=np.linspace(math.pi,math.pi*(1-part),int(44*part)+1); arc=lambda u,k,l:np.stack([*np.array([at(u+l*math.sin(t),math.cos(t)*span*k) for t in a]).T,z+2+np.sin(a)**.82*H*k],-1); A=arc(u0,1,lean); B=arc(u1,1,lean*.5); A2=arc(u0+1.5,.955,lean); B2=arc(u1-1.5,.955,lean*.5)
        for p,q in((A,A2),(B,B2)): rod(g,p[:-1],p[1:],.85,W,METAL,ST,6); rod(g,q[:-1],q[1:],.6,W,METAL,ST,6); rod(g,p,q,.32,W,METAL,ST); rod(g,p[:-1],q[1:],.26,W,METAL,ST); 
        rod(g,A,B,.42,0xd8d5cd,METAL,ST); rod(g,A[:-1:2],B[1::2][:len(A[:-1:2])],.2,0xd8d5cd,METAL,ST); m_=(A+B)/2; rod(g,m_[:-1],m_[1:],.35,0xd8d5cd,METAL,ST)
        if skin: k=int(len(A)*skin); i0=(len(A)-k)//2; P=np.stack([A[i0:i0+k-1],A[i0+1:i0+k],B[i0+1:i0+k],B[i0:i0+k-1]],1)+[0,0,.5]; [g.add(P[:,::d]+[0,0,.12*(d<0)],METAL,0xeeece6,(.35,.25,0,0)) for d in(1,-1)]
    vault(-92,-62,70,52,-10,skin=.92); vault(-58,-26,88,68,-7,skin=.7); vault(-22,12,97,80,-3); vault(16,50,96,76,4); vault(54,84,84,62,9,part=.46)
    # crawler cranes: red lattice, black tracks
    def crane(u,v,az,L,el,jib=0):
        x,y=at(u,v); zg=float(gnd(x,y)); a2=frame(x,y,az); R_=0xb3261c; e=math.radians(el); q=Polygon([a2(4,-3.4),a2(4,3.4),a2(-6,3.4),a2(-6,-3.4)]); [block(g,Polygon([a2(5,s*4.4-.6),a2(5,s*4.4+.6),a2(-5,s*4.4+.6),a2(-5,s*4.4-.6)]),zg,zg+1.5,0x1d1d1f,base=zg) for s in(-1,1)]; block(g,q,zg+1.7,zg+4.6,R_,METAL,k=(.4,.1,0,0),base=zg)
        P0=np.array([*a2(3.4,0),zg+3]); d=np.array([*(np.array(a2(1,0))-a2(0,0))*math.cos(e),math.sin(e)]); s=np.array([*(np.array(a2(0,1))-a2(0,0)),0]); u_=np.cross(d,s); k=int(L/3); t=np.linspace(0,L,k+1)[:,None]; w=np.clip(np.minimum(t/5,(L-t)/7),.25,1)*1.25; c=[P0+d*t+s*w*i+u_*w*j for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
        for i in range(4): j=(i+1)%4; rod(g,c[i][:-1],c[i][1:],.26,R_); rod(g,c[i][:-1],c[j][1:],.13,R_); rod(g,c[i],c[j],.12,R_)
        tip=P0+d*L; back=np.array([*a2(-7,0),zg+17]); M0=np.array([*a2(-3,0),zg+4]); rod(g,[M0,back,back],[back,tip,[*a2(-6,0),zg+4]],[.5,.09,.09],R_); hook=tip-[0,0,L*.42]; rod(g,[tip],[hook],.2,0x222222); ball(g,*hook,.45,.45,.8,0xe0a520,METAL,8,6)
    crane(70,-62,250,96,71); crane(98,30,285,104,74); crane(20,118,205,92,68); crane(-70,-104,60,84,70)
    # sheds and a fence round the site
    r_=np.random.default_rng(4)
    for i in range(26): t=r_.uniform(0,6.28); x,y=cx+math.cos(t)*r_.uniform(112,150),cy+math.sin(t)*r_.uniform(108,140); (165<x<470 and 665<y<955) and block(g,ring_box(x,y,12.2,2.5,r_.choice([28,118])),float(gnd(x,y)),float(gnd(x,y))+2.6*r_.integers(1,3),int(r_.choice([0xe9e6df,0x2f5fa8,0xb5432e,0xd9d2c0])),METAL,k=(.5,.2,0,0))
    e=np.array([(176,662),(176,950),(470,950),(470,662),(176,662)],float); l=LineString(e); s=np.arange(0,l.length,3.); p=shapely.get_coordinates(shapely.line_interpolate_point(l,s)); q=np.roll(p,-1,0); zp,zq=gnd(p[:,0],p[:,1]),gnd(q[:,0],q[:,1]); P=np.stack([np.c_[p,zp],np.c_[q,zq],np.c_[q,zq+2.4],np.c_[p,zp+2.4]],1); [g.add(P[:,::d],WALL,0x2f6b4a) for d in(1,-1)]
ballpark()
# -- Mandalay Bay's porte-cochere: a hipped roof over the drive, on pairs of columns
def porte(p,ez,rz,name,wall=CREAM,roof=0xb79a6a,step=9.,inset=7.,eave=1.6,lamps=True):
    g=G(name); zone(p.buffer(.5),-20); q=p; h=ez-1.7
    for a,b in edges(q): r=Run(g,a,b,h,h); r.front(0,r.L,0,1.7,0,WALL,(*hexc(wall),.35)); r.bar(0,r.L,1.45,1.9,0,.45,WALL,(*hexc(CREAM2),.4),ends=False); r.bar(0,r.L,-.05,.25,0,.2,WALL,(*hexc(CREAM2),.4),ends=False); led(r,0,r.L,-.12,.0,.05,0xffd9a0,3.)
    cap(g,q,h,WALL,0xefe3c8,down=True); prev=q.buffer(eave,join_style=2); zp=ez; cap(g,prev.difference(q),ez,WALL,wall,down=True)
    for i in range(1,8):                      # hips by shrinking rings: narrow enough steps to read as tiles
        k=i/7; nx=q.buffer(eave-(inset+eave)*k,join_style=2); zn=ez+(rz-ez)*k
        if nx.is_empty: break
        cap(g,prev.difference(nx),zp+(zn-zp)*.5,WALL,roof); [Run(g,a,b,zp,zp).front(0,math.dist(a,b),-.05,(zn-zp)*.5,0,WALL,roof) for a,b in edges(prev)]; prev,zp=nx,zn
    cap(g,prev,zp-(rz-ez)/14,WALL,roof)
    for a,b in edges(q.buffer(-1.4,join_style=2)):
        L=math.dist(a,b); n=max(1,round(L/step))
        for i in range(n):
            x,y=a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n; zg=float(gnd(x,y)); turn(g,[(.95,zg-.2),(.95,zg+.9),(.62,zg+1.1),(.56,h-.9),(.85,h-.5),(.9,h)],x,y,0,CREAM2,WALL,16,.3,base=zg)
    if lamps:
        x0,y0,x1,y1=q.bounds; I=[(x,y) for x in np.arange(x0+3,x1,5.5) for y in np.arange(y0+3,y1,5.5) if q.buffer(-2).contains(Point(x,y))]
        for x,y in I: th=np.linspace(0,2*math.pi,13); c=np.stack([x+.28*np.cos(th),y+.28*np.sin(th),np.full(13,h-.02)],-1); g.add(np.stack([c[1:],c[:-1],np.broadcast_to([x,y,h-.02],(12,3))],1),GLOW,0xffdca8,(9,0,0,0))
porte(Polygon([(6.5,113),(43.6,113),(46,98),(61,75),(74,58),(58.7,27),(30,45),(13.5,56),(8,70)]),12.4,17,'b_mandalay_porte_cochere')
# -- Mandalay Place crosses the avenue: the road runs through under the shops
def shopbridge():
    p=sbox(-216,221,-107,257); g=G('b_mandalay_place'); zone(p,-10); z=float(gnd(-160,239)); 
    for a,b in edges(p):
        r=Run(g,a,b,z+6.2,z)
        if r.L>60: ribbon(r,0,2,dict(wall=CREAM,glass=0x6f6a50,bay=4.2,storey=4.4,band=1.1,metal=.55,lit=.9,npane=2,fin=.12,pil=(12.6,1.2),pilout=.4,pilcol=CREAM2,flood=.25,fincol=0x8a6b3a)); plain(r,8.8,10.2,dict(wall=CREAM2,flood=.3)); led(r,0,r.L,-.1,.05,.1,0xffd9a0,3.); sign('THE SHOPPES AT MANDALAY PLACE',r.pt(12,0,0),r.pt(r.L-12,0,0),z+6.2+4.55,.95,0x6b4a1c,0xffe2a0,2.4,'serif',60,.35,.2)
        else: plain(r,0,10.2,dict(wall=CREAM))
    cap(g,p,z+6.2,WALL,0xcfc3a6,down=True); finish_roof(g,p,z+16.4,.8,CREAM2,z,.1)
    for x in np.arange(-210,-108,17.): [turn(g,[(.9,z-.5),(.9,z+6.2)],x,y,0,CREAM,WALL,16,.15,base=z) for y in(223.5,254.5)]; [g.add(np.array([[(x+7,y-.3,z+6.15),(x+7,y+.3,z+6.15),(x+9.4,y+.3,z+6.15),(x+9.4,y-.3,z+6.15)]]),GLOW,0xffe9c8,(8,0,0,0)) for y in(230,239,248)]
shopbridge()
# -- aircraft parked at the airport where the scan saw them: tubes, swept wings, tails in their airlines' colours
def plane(g,x,y,az,L,zg,tail,belly=0xf2f2ef):
    at=frame(x,y,az); s=L/38.; R=1.95*(s if s<1.2 else s*.95); zc=zg+3.6*s; M=(.28,.15,0,0); th=np.linspace(0,2*math.pi,19); prof=[(.5,.02),(.488,.28),(.465,.62),(.43,.88),(.38,1),(-.22,1),(-.36,.72),(-.46,.33),(-.5,.10)]
    S=[np.array([[*at(u*L,math.cos(t)*R*k),zc+math.sin(t)*R*k+(max(0,-u-.22)*R*2.4)] for t in th]) for u,k in prof]
    for a,b in zip(S,S[1:]): g.add(np.stack([a[:-1],a[1:],b[1:],b[:-1]],1)[:,::-1],METAL,belly,M)
    def fin(c,t0,t1,mat_=0xd6d9db): P=np.array(c,float); up=np.array([0,0,1.])*t0; a=[*(P+up)]; b=[*(P-up)]; g.add(np.array([a,b[::-1]]),METAL,mat_,M); [g.add(np.array([[b[i],b[(i+1)%4],a[(i+1)%4],a[i]]]),METAL,mat_,M) for i in range(4)]
    for q in(-1,1):
        w=[(*at(.10*L,q*R*.8),zc-R*.55),(*at(-.13*L,q*L*.46),zc+R*.35),(*at(-.175*L,q*L*.46),zc+R*.35),(*at(-.09*L,q*R*.8),zc-R*.55)]; fin(w if q<0 else w[::-1],.16*s,0); w=[(*at(-.40*L,q*R*.4),zc+R*.75),(*at(-.485*L,q*L*.17),zc+R*.95),(*at(-.515*L,q*L*.17),zc+R*.95),(*at(-.475*L,q*R*.4),zc+R*.75)]; fin(w if q<0 else w[::-1],.1*s,0)
        e=[np.array([[*at(u*L,q*L*.16+math.cos(t)*r_*s),zc-R*.95+math.sin(t)*r_*s] for t in th]) for u,r_ in((.085,.95),(.07,1.1),(.0,1.0),(-.03,.6))]; [g.add(np.stack([a[:-1],a[1:],b[1:],b[:-1]],1)[:,::-1],METAL,belly if tail==0x1d4aa6 else tail,M) for a,b in zip(e,e[1:])]; f=e[0]; g.add(np.stack([f[:-1],f[1:],np.broadcast_to(f.mean(0),(18,3))],1),METAL,0x15171a)
        a=np.arange(-.30,.41,.0135); u=[np.stack([np.array(at(k*L,q*(R*.99)))for k in a+d]) for d in(0,.0055)]; P=np.stack([np.c_[u[0],np.full(len(a),zc+R*.18)],np.c_[u[1],np.full(len(a),zc+R*.18)],np.c_[u[1],np.full(len(a),zc+R*.36)],np.c_[u[0],np.full(len(a),zc+R*.36)]],1); [g.add(P[:,::d],METAL,0x20262c) for d in(1,-1)]; rod(g,[[*at(-.03*L,q*2.7*s),zg]],[[*at(-.03*L,q*2.7*s),zc]],1.0*s,0x2a2b2d)
    n=np.array(at(0,1))-at(0,0); T=np.array([(*at(-.335*L,0),zc+R*.8),(*at(-.455*L,0),zc+R+.155*L),(*at(-.50*L,0),zc+R+.155*L),(*at(-.468*L,0),zc+R*.7)]); a=T+[*n*.16*s,0]; b=T-[*n*.16*s,0]; g.add(np.array([a,b[::-1]]),METAL,tail,M); g.add(np.array([a[::-1],b]),METAL,tail,M); rod(g,[[*at(.38*L,0),zg]],[[*at(.38*L,0),zc]],.5*s,0x2a2b2d)
g=G('b_planes'); r_=random.Random(8)
for x,y,h_,L,_ in json.load(open('near-model/planes.json')):
    az=90-math.degrees(h_)
    if L>12: plane(g,x,y,az,min(L,70),float(gnd(x,y)),r_.choice([0x1d4aa6,0x1d4aa6,0xf0c020,0xc8102e,0x0b2a5b,0xe6641e,0x3a3f45]))
