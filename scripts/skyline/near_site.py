# ruff: noqa: B007, F821 (a part of build.py: runs there with exec and shares its names; short number formats and loops stay as they are)
# ---- the ballpark on the old Tropicana lot as it stands now (December 2026): a grey concrete and rust-brown steel bowl, four bare arches of box truss over it,
# the fifth half up on its temporary towers; pale beaten earth, spoil heaps and lay-down yards round it, red cranes, cold white work lamps
HAS|={'ballpark'}; PITB=(180.,668.8,471.2,948.8); BPC=(408.,862.,-4.)       # near_ground.py leaves its own sheet out here
def site_h(x,y,edge=True):
    x,y=np.asarray(x,float),np.asarray(y,float); np.radians(28); n=lambda s,p:np.sin(x*s+p)*np.cos(y*s*1.13-p*1.7)+.5*np.sin(x*s*2.3-y*s*1.1+p); d=.22*n(.09,1.)+.09*n(.31,2.)+.05*n(.9,4.)
    for cx,cy,h,k in((222,742,5.2,1.),(236,735,4.2,1.),(212,754,3.6,1.),(251,744,2.8,1.),(216,700,3.2,1.),(226,925,4.4,1.),(247,934,5.2,1.),(210,918,3.4,1.),(208,820,2.4,1.),(300,690,2.6,1.),(330,706,3.6,1.),(344,698,2.4,1.)): e=np.hypot((x-cx)*(1+.12*math.sin(cx)),(y-cy)*(1+.12*math.cos(cy))); d+=np.maximum(0,h-e*.62*k)*(1+.12*np.sin(np.arctan2(y-cy,x-cx)*5))
    e=np.minimum(np.minimum(x-PITB[0],PITB[2]-x),np.minimum(y-PITB[1],PITB[3]-y)); d=d*np.clip(e/14,0,1); r=np.hypot(x-BPC[0],y-BPC[1]); k=np.clip((106-r)/9,0,1); return d*(1-k)+(BPC[2]-.3-gnd(x,y))*k
def dig():
    g=G('b_ballpark'); s=5.6/3; X,Y=np.meshgrid(np.linspace(PITB[0],PITB[2],157),np.linspace(PITB[1],PITB[3],151)); Z=gnd(X,Y)+KHS+site_h(X,Y); P=np.stack([X,Y,Z],-1); Q=np.stack([P[:-1,:-1],P[:-1,1:],P[1:,1:],P[1:,:-1]],2).reshape(-1,4,3); c=Q.mean(1); sl=np.abs(Q[...,2].max(1)-Q[...,2].min(1))/s; pale,cut,road=[np.array(hexc(q)) for q in(0xdccfae,0xb9a57f,0xc3b696)]
    k=np.clip(sl*1.5-.25,0,1)[:,None]; n=(np.sin(c[:,0]*.13+c[:,1]*.05)*np.sin(c[:,1]*.11)*.5+.5)[:,None]; t=pale*(1-k)+cut*k; t=t*(1-n*.12); tr=np.abs(np.sin((c[:,0]*.35+c[:,1]*.94+12*np.sin(c[:,0]*.03))*.045))<.05; t[tr&(k[:,0]<.3)]=road; t*=np.random.default_rng(3).uniform(.96,1.04,(len(t),1)); g.add(Q,WALL,np.c_[t,np.zeros(len(t))],uv=np.zeros((len(Q),4,2))+30)
    zz=lambda x,y:float(gnd(x,y))+KHS+float(site_h(x,y)); r_=np.random.default_rng(4); ST=(.5,.35,0,0)
    def crane(x,y,az,L,el,col=0xd9a11c):
        z=zz(x,y); a2=frame(x,y,az); e=math.radians(el); [block(g,Polygon([a2(4.4,s*3.2-.5),a2(4.4,s*3.2+.5),a2(-4.4,s*3.2+.5),a2(-4.4,s*3.2-.5)]),z,z+1.4,0x1d1d1f,base=z) for s in(-1,1)]; block(g,Polygon([a2(3,-2.4),a2(3,2.4),a2(-5.4,2.4),a2(-5.4,-2.4)]),z+1.6,z+4.1,col,METAL,k=(.4,.1,0,0),base=z); block(g,Polygon([a2(-4,-2.6),a2(-4,2.6),a2(-6.4,2.6),a2(-6.4,-2.6)]),z+1.4,z+3.6,0x2b2b2d,METAL,base=z)
        P0=np.array([*a2(2.6,0),z+2.8]); d=np.array([*(np.array(a2(1,0))-a2(0,0))*math.cos(e),math.sin(e)]); s=np.array([*(np.array(a2(0,1))-a2(0,0)),0]); u_=np.cross(d,s); k=int(L/2.4); t=np.linspace(0,L,k+1)[:,None]; w=np.clip(np.minimum(t/5,(L-t)/7),.25,1)*1.15; c=[P0+d*t+s*w*i+u_*w*j for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
        for i in range(4): j=(i+1)%4; rod(g,c[i][:-1],c[i][1:],.20,col); rod(g,c[i][:-1],c[j][1:],.10,col); rod(g,c[i],c[j],.10,col)
        tip=P0+d*L; back=np.array([*a2(-5,0),z+11]); M0=np.array([*a2(-2,0),z+4]); rod(g,[M0,back,back],[back,tip,[*a2(-5,0),z+4]],[.35,.07,.07],col); hook=tip-[0,0,L*.5]; rod(g,[tip],[hook],.10,0x222222); ball(g,*hook,.35,.35,.6,0x2a2a2a,METAL,8,6); turn(g,[(.25,tip[2]),(.25,tip[2]+.5),(.03,tip[2]+.6)],tip[0],tip[1],0,0xff2a1c,GLOW,6,0,(14,0,0,0))
    RD=0xc8352b; crane(342,806,250,84,71,RD); crane(330,882,330,92,74,RD); crane(408,755,205,88,68,RD); crane(296,846,60,70,66,RD); crane(462,745,250,74,72,0xe8e2d2); crane(276,752,120,46,55,0xd9a11c)
    def tower(x,y,az,H,L):                         # a tower crane: lattice mast, long jib, counterweight, cab
        z=zz(x,y); a2=frame(x,y,az); k=int(H/3); v=np.linspace(0,H,k+1)[:,None]*np.array([0,0,1.]); c=[np.array([x+i*1.0,y+j*1.0,z]) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]; C=RD; K=(.45,.2,0,0)
        for i in range(4): j=(i+1)%4; rod(g,c[i]+v[:-1],c[i]+v[1:],.24,C,METAL,K); rod(g,c[i]+v[:-1],c[j]+v[1:],.11,C,METAL,K); rod(g,c[i]+v,c[j]+v,.11,C,METAL,K)
        t=np.arange(-18,L+.1,2.); at3=lambda u,s,h:np.array([[*a2(q,s),z+H+h] for q in u]); lo_=[at3(t,s,1.) for s in(-.8,.8)]; hi_=at3(t,0,2.7); [rod(g,p[:-1],p[1:],.2,C,METAL,K) for p in(*lo_,hi_)]; [(rod(g,p[:-1],hi_[1:],.1,C,METAL,K),rod(g,hi_[:-1],p[1:],.1,C,METAL,K)) for p in lo_]; rod(g,lo_[0],lo_[1],.1,C,METAL,K); top=np.array([x,y,z+H+9.]); rod(g,[(x,y,z+H)],[top],.6,C,METAL,K); rod(g,[top,top],[hi_[-6],hi_[1]],.09,0x333333)
        bx=lambda u0,u1,v0,v1:shapely.geometry.polygon.orient(Polygon([a2(u0,v0),a2(u0,v1),a2(u1,v1),a2(u1,v0)])); block(g,bx(-17,-13,-1,1),z+H-2.4,z+H+1,0x9a958b,base=z); block(g,bx(.4,2.6,1.1,2.8),z+H-1.8,z+H+.8,0xe8e6de,METAL,k=(.3,.3,0,0),base=z); q=lo_[0][-8]; rod(g,[q],[q-[0,0,26]],.12,0x222222); block(g,ring_box(q[0],q[1],4,1.2,az),q[2]-27,q[2]-26.3,0x7a4a36,METAL,base=z)
        for p in(top,hi_[-1],hi_[0]): turn(g,[(.35,p[2]),(.35,p[2]+.6),(.03,p[2]+.7)],p[0],p[1],0,0xff2a1c,GLOW,6,0,(14,0,0,0))
    tower(452,940,235,66,58); tower(300,790,70,58,50)
    def digger(x,y,az,col=0xd9a11c):
        z=zz(x,y); at=frame(x,y,az); bx=lambda u0,u1,v0,v1:shapely.geometry.polygon.orient(Polygon([at(u0,v0),at(u0,v1),at(u1,v1),at(u1,v0)])); [block(g,bx(-2,2,s*1.2-.3,s*1.2+.3),z,z+.9,0x222222,base=z) for s in(-1,1)]; block(g,bx(-2.2,1.2,-1.3,1.3),z+1,z+2.5,col,METAL,k=(.4,.1,0,0),base=z); block(g,bx(-.2,1.2,-1.3,-.2),z+2.5,z+3.3,0x26313a,METAL,k=(.2,.5,0,0),base=z); rod(g,[(*at(1,.4),z+1.8),(*at(4.4,.4),z+4.6)],[(*at(4.4,.4),z+4.6),(*at(6.6,.4),z+1.2)],[.5,.36],col,METAL,(.4,.1,0,0)); block(g,bx(6.,7.,-.2,1.),z+.3,z+1.4,0x3a3a3a,METAL,base=z)
    [digger(*q) for q in((262,852,40),(248,756,200),(300,770,110,0xc7322a),(360,742,250),(250,880,300,0xe9e6de),(268,915,150))]
    for i in range(60): x,y=r_.uniform(200,460),r_.uniform(690,940); z=zz(x,y); q=r_.choice([28.,118.,75.]); math.hypot(x-408,y-862)>112 and abs(float(site_h(x+4,y))-float(site_h(x-4,y)))<.5 and block(g,ring_box(x,y,*((9,2.4) if i%2 else (6,1.4)),q),z,z+r_.uniform(.5,1.6),int(r_.choice([0x8a6d4a,0xa8a296,0x6b5a44,0x7c8084])),METAL,k=(.6,.1,0,0),base=z)
    for i in range(11): x,y=206+i*13.4,676.+(i%2)*3; z=zz(x,y); block(g,ring_box(x,y,12.2,2.6,0),z,z+2.7*(1+(i%3==0)),int((0xe9e6df,0x2f5fa8,0xd9d2c0,0xb9b3a6)[i%4]),METAL,k=(.5,.2,0,0),base=z)
    # the hoarding: a beige wall to the Boulevard and Reno, chain link on the other sides
    for L,h in(([(176,955),(176,662),(476,662)],2.6),):
        for a,b in zip(L,L[1:], strict=False):
            n=int(math.dist(a,b)/6); t=np.linspace(0,1,n+1)[:,None]; P=np.array(a)+(np.array(b)-a)*t; z=gnd(P[:,0],P[:,1]); A=np.c_[P,z]; Q=np.stack([A[:-1],A[1:],A[1:]+[0,0,h],A[:-1]+[0,0,h]],1); [g.add(Q[:,::d_],WALL,(*hexc(0xcdbf9d),0)) for d_ in(1,-1)]; rod(g,A,A+[0,0,h+.12],.22,0xb5a886,WALL,(.5,.5,0,0))
    for x,y in((205,700),(240,860),(290,810),(290,925),(262,780),(450,700),(300,690),(380,735),(200,900)):       # a few work lamps
        z=zz(x,y); rod(g,[(x,y,z)],[(x,y,z+9)],.14,0xc9b23a,METAL,ST); [g.add(np.array([[(x-.5,y+s*.12,z+8.6),(x+.5,y+s*.12,z+8.6),(x+.5,y+s*.12,z+9.2),(x-.5,y+s*.12,z+9.2)]])[:,::int(s)*-1],GLOW,0xf2f6ff,(22,1,0,0)) for s in(-1,1)]
def ballpark(cx=BPC[0],cy=BPC[1],z=BPC[2]):
    g=G('b_ballpark'); at=frame(cx,cy,118); C_=0xa9a59c; RU=0x6e4635; RK=(.55,.45,0,0); n=132; th=np.linspace(math.radians(40),math.radians(320),n+1)      # open toward the corner of the Boulevard
    ell=lambda a,k:np.array(at(-math.cos(a)*102*k,math.sin(a)*96*k)); pts=lambda k,h:np.array([[*ell(a,k),z+h] for a in th]); r_=np.random.default_rng(9)
    def ringq(p,q,t,flip=False,m=WALL,sel=slice(None)): P=np.stack([p[:-1],p[1:],q[1:],q[:-1]],1)[sel]; g.add(P if not flip else P[:,::-1],m,t,uv=np.zeros((len(P),4,2))+6)
    for h in(.3,7.5,13.5,19.5):                    # the finished decks, open slabs with an edge
        o,i=1.0,.80; ringq(pts(o,h-.55),pts(o,h),C_,True); ringq(pts(i,h-.55),pts(i,h),C_); ringq(pts(o,h),pts(i,h),0xbcb7ac,True); ringq(pts(i,h-.55),pts(o,h-.55),0x827e77,True)
        if h>1: e=pts(.995,h+1.05); rod(g,e[:-1],e[1:],.06,0xc97a2c,METAL,RK); e2=e-[0,0,.5]; rod(g,e2[:-1],e2[1:],.05,0xc97a2c,METAL,RK)
    for k in(.985,.885): b=pts(k,0)[::3]; rod(g,b,b+[0,0,19],.95,0xa39e94,WALL,(.5,.5,0,0),8)
    def steps(k0,h0,k1,h1,m,t=0xb1aca1):            # raked stand in real steps
        for i in range(m): u,v=k0+(k1-k0)*i/m,k0+(k1-k0)*(i+1)/m; w0,w1=h0+(h1-h0)*i/m,h0+(h1-h0)*(i+1)/m; ringq(pts(u,w0),pts(v,w0),t); ringq(pts(v,w0),pts(v,w1),0x8f8b82)
    steps(.50,1.,.66,8.,14); steps(.68,8.8,.80,17.,14); u=pts(.80,16.6); ringq(pts(.66,6.9),u,0x77736c,True)
    [ringq(pts(.665,8.),pts(.665,9.3),0x9d988e,d) for d in(0,1)]
    # the upper bowl: bare rust-brown frames, a raker and its posts every few metres, with only parts of the seating laid on them
    F=[np.array([*ell(a,1)-ell(a,0),0])/np.linalg.norm(ell(a,1)-ell(a,0)) for a in th[::3]]; A_1,B_1,C1,D1=[pts(k,h)[::3] for k,h in((.80,20.),(.985,34.),(.985,19.5),(1.04,37.5))]; M1=pts(.9,27.6)[::3]; M0=pts(.9,19.5)[::3]
    rod(g,A_1,B_1,.62,RU,METAL,RK,6); rod(g,C1,B_1,.6,RU,METAL,RK,6); rod(g,B_1,D1,.42,RU,METAL,RK,6); rod(g,M0,M1,.45,RU,METAL,RK,6); rod(g,M0,B_1,.28,RU,METAL,RK); rod(g,M0,A_1,.28,RU,METAL,RK)
    for k,h in((.985,34.),(.94,30.6),(.9,27.6),(.85,23.8),(1.04,37.5),(.985,26.8)): p=pts(k,h)[::3]; rod(g,p[:-1],p[1:],.34,RU,METAL,RK,5)
    p,q=pts(.985,19.5)[::3],pts(.985,34)[::3]; rod(g,p[:-1:3],q[1::3],.24,RU,METAL,RK); rod(g,q[:-1:3],p[1::3],.24,RU,METAL,RK)
    laid=np.repeat(np.arange(n//3)%7<4,3); m=9
    for i in range(m): u,v=.81+.165*i/m,.81+.165*(i+1)/m; w0,w1=20.9+13*i/m,20.9+13*(i+1)/m; ringq(pts(u,w0),pts(v,w0),0xb1aca1,sel=laid); ringq(pts(v,w0),pts(v,w1),0x8f8b82,sel=laid)
    ringq(pts(.81,20.4),pts(.975,33.4),0x77736c,True,sel=laid)
    for q in(0,n):
        for d in(1,-1): p=[ell(th[q],k) for k in(.50,.66,.80,1)]; g.add(np.array([[(*p[0],z),(*p[1],z),(*p[1],z+7.4),(*p[0],z+1)],[(*p[1],z),(*p[2],z),(*p[2],z+16.4),(*p[1],z+7.4)]])[:,::d],WALL,0x9a958b)
    f=np.linspace(0,2*math.pi,61); e=np.array([[*ell(a,.50),z+.25] for a in f]); g.add(np.stack([e[1:],e[:-1],np.broadcast_to([cx,cy,z+.25],(60,3))],1),WALL,0xbfa77e)
    for i in range(46): a,k=r_.uniform(0,6.28),r_.uniform(.05,.45); x,y=ell(a,k); block(g,ring_box(x,y,r_.uniform(3,9),r_.uniform(1.4,2.6),r_.choice([28,118])),z+.2,z+r_.uniform(.7,2.2),int(r_.choice([0x7a4a36,0x9a958b,0xd9d2c0,0x8a6d4a,0xc8352b])),METAL,k=(.6,.1,0,0),base=z)
    # the arches: a box of four chords with lacing, 6.6 m wide and as deep, standing on concrete footings; bare grey-white steel
    W=0xcfcbc1; WK=(.45,.35,0,0)
    def arch(u,span,H,lean,lo=0.,hi=1.,towers=()):
        k=int(44*(hi-lo)); a=math.pi*(1-np.linspace(lo,hi,k+1)); c=np.cos(a)*span; s=np.sin(a)**.80; dn=np.gradient(c),np.gradient(s*H); l=np.hypot(*dn); nx,nz=-dn[1]/l,dn[0]/l; dp=3.3; ch=[]
        for e,o in((-1,1),(1,1),(1,-1),(-1,-1)): cc,zz=c+nx*o*dp,s*H+nz*o*dp; P=np.array([at(u+lean*w+e*dp,q) for w,q in zip(s,cc, strict=False)]); ch.append(np.c_[P,z+3+zz])
        for i in range(4):
            j=(i+1)%4; p,q=ch[i],ch[j]; rod(g,p[:-1],p[1:],1.35,W,METAL,WK,6); rod(g,p,q,.62,W,METAL,WK); w=np.arange(k)%2==0; rod(g,p[:-1][w],q[1:][w],.55,W,METAL,WK); rod(g,q[:-1][~w],p[1:][~w],.55,W,METAL,WK)
        for t in((lo<=0)*[0]+(hi>=1)*[-1]): x,y=(ch[0][t,:2]+ch[2][t,:2])/2; block(g,ring_box(x,y,14,12,28),z-2,z+6.5,0xb1aca1,base=z)
        for t in towers: i=int(np.argmin(np.abs(np.linspace(lo,hi,k+1)-t))); x,y=(ch[0][i,:2]+ch[2][i,:2])/2; top=min(q[i,2] for q in ch); c4=[np.array([x+i_*2.2,y+j_*2.2,z]) for i_,j_ in((-1,-1),(1,-1),(1,1),(-1,1))]; m=max(1,int((top-z)/4.5)); v=np.linspace(0,top-z,m+1)[:,None]*np.array([0,0,1.]); [(rod(g,c4[i_]+v[:-1],c4[i_]+v[1:],.3,0xc8963a,METAL,RK),rod(g,c4[i_]+v,c4[(i_+1)%4]+v,.18,0xc8963a,METAL,RK),rod(g,c4[i_]+v[:-1],c4[(i_+1)%4]+v[1:],.15,0xc8963a,METAL,RK)) for i_ in range(4)]
        return ch
    arch(-78,74,54,-9); arch(-42,94,70,-6); T_=arch(-4,106,82.5,-1); arch(34,98,74,5); arch(68,84,57,9,0,.36,(.13,.24,.34)); arch(68,84,57,9,.72,1.,(.75,.88))
    k=len(T_[0])//2; x,y,h=(T_[0][k]+T_[1][k])/2; turn(g,[(.45,h+.4),(.45,h+1.2),(.05,h+1.4)],x,y,0,0xff2a1c,GLOW,8,0,(14,0,0,0))
    # cold work lamps in banks along the rim, turned into the bowl
    for i in range(3,len(B_1)-2,5):
        p=D1[i]; d=F[i]; s_=np.array([-d[1],d[0],0]); rod(g,[p],[p+[0,0,5]],.3,RU,METAL,RK)
        for v in(3.4,4.5):
            for u in(-1.6,-.55,.55,1.6): o=p+s_*u+[0,0,v]-d*.3; q=np.array([o-s_*.42-[0,0,.35]-d*.12,o+s_*.42-[0,0,.35]-d*.12,o+s_*.42+[0,0,.35],o-s_*.42+[0,0,.35]]); g.add(np.array([q,q[::-1]]),GLOW,0xeef4ff,(20,0,0,0))
KHS=.15; zone(sbox(*PITB),-60); dig(); ballpark()
