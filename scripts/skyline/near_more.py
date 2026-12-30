# ruff: noqa: B023, F821 (a part of build.py: runs there with exec and shares its names; helpers made in a loop are called in the same turn)
# ---- the sphinx, the obelisk, tram, bridges, arena, ballpark, aircraft
def loft(g,S,tint,mat=WALL,flood=0,k=(.5,.5,0,0),base=0,cap_=True,stripes=None):
    """Skin over a list of sections, each an array of points in the same order (outward by the left-hand rule along the list)."""
    S=[np.asarray(s,float) for s in S]
    for i,(a,b) in enumerate(zip(S,S[1:], strict=False)):
        P=np.stack([a[:-1],a[1:],b[1:],b[:-1]],1); uv=np.stack([P[...,0]+P[...,1],P[...,2]-base],-1); g.add(P,mat,(*hexc(tint if stripes is None else stripes[i%len(stripes)]),flood),k,uv=uv)
    if cap_:
        for s in(S[0],S[-1]): c=s.mean(0); g.add(np.stack([s[:-1],s[1:],np.broadcast_to(c,s[1:].shape)],1),mat,(*hexc(tint),flood),k)
HAS|={'sphinx','obelisk','arena','ballpark','tram'}
def sphinx(yc=441.):
    g=G('b_sphinx'); T_=0xcdbd9a; F=.5; z0=1.4; th=np.linspace(0,math.pi,29)
    def arc(x,w,zt,zb=z0,e=2.6,dy=0): c,s=np.cos(th),np.sin(th); return np.stack([np.full(29,x),yc+dy+w*np.sign(c)*np.abs(c)**(2/e),zb+(zt-zb)*np.abs(s)**(2/e)],-1)
    body=[(-18.6,9.5,7),(-16.6,11.2,14.6),(-14,12.2,16.6),(-10,12.7,18.0),(-5,12.9,19.3),(-1.4,12.7,20.4),(.6,11.4,19.5),(6,10.8,20.3),(12,10.9,21.6),(18,11.4,22.7),(23,11.5,23.2),(26.4,10.3,22.4),(28.6,8.8,19.8),(30.4,7.6,16.0),(31.6,6.8,12.0),(32.4,6.4,7.8)]; loft(g,[arc(x,w,zt) for x,w,zt in body],T_,flood=F,base=z0,k=(.5,.5,1.25,0))
    for s in(-1,1):
        loft(g,[arc(x,w,zt,dy=s*8.4,e=3) for x,w,zt in((23,4.6,15.2),(28,4.7,13.4),(33,4.65,11.6),(40,4.5,10.6),(48,4.45,9.7),(55,4.5,8.9),(58,4.4,8.3),(59.8,3.9,6.9),(60.6,3.0,4.6))],T_,flood=F,base=z0,k=(.5,.5,1.25,0))
        for t in(-1.5,-.5,.5,1.5): ball(g,59.2,yc+s*8.4+t*2.05,z0+2.6,2.2,1.0,2.4,T_,WALL,12,8,F)        # toes
        loft(g,[arc(x,w,zt,dy=s*10.4,e=2.4) for x,w,zt in((-17,2.4,8),(-13,3.9,12.8),(-7,4.6,14.4),(-1,4.4,13.8),(5,3.6,10.4),(10,2.6,6.8),(14,1.8,4.4))],T_,flood=F,base=z0,k=(.5,.5,1.25,0))
    # chest, headcloth, face
    hx=26.6; el=lambda z,wy,xf,xb,e=2.3:np.stack([hx+np.where(np.cos(ph)>0,xf,xb)*np.sign(np.cos(ph))*np.abs(np.cos(ph))**(2/e),yc+wy*np.sign(np.sin(ph))*np.abs(np.sin(ph))**(2/e),np.full(41,z)],-1); ph=np.linspace(0,2*math.pi,41); GL=T_; BU=0xbcab88
    zs=np.linspace(18.2,34.4,28); wy=np.interp(zs,[18.2,22,25,28,31,33.4,34.4],[6.4,8.6,9.7,8.3,6.6,5.0,2.6]); xb=np.interp(zs,[18.2,22,25,28,31,33.4,34.4],[5,8,9.6,8.4,6.9,5.4,2.8]); xf=np.interp(zs,[18.2,22,25,28,31,33.4,34.4],[2.4,1.6,1.5,2.0,3.4,4.0,2.2])
    loft(g,[el(z,a,b,c) for z,a,b,c in zip(zs,wy,xf,xb, strict=False)],T_,WALL,F,(.5,.5,1.25,0))
    X=hx+3.0; ball(g,X-.9,yc,28.3,3.9,3.55,4.7,T_,WALL,28,18,F); ball(g,X+.3,yc,25.4,2.6,2.4,2.0,T_,WALL,20,10,F)                    # skull, jaw
    turn(g,[(3.0,17.5),(2.7,20),(2.5,24)],X-1.6,yc,0,T_,WALL,20,F,base=z0)
    loft(g,[np.array([(X+2.75+a,yc+s*w,z) for a,s,w in((0,-1,.35+(30-z)*.07),(.45+(30-z)*.13,-1,.3+(30-z)*.05),(.62+(30-z)*.16,0,0),(.45+(30-z)*.13,1,.3+(30-z)*.05),(0,1,.35+(30-z)*.07))]) for z in(30.1,29.2,28.2,27.55,27.2)],T_,flood=F,base=z0,k=(.5,.5,1.25,0))   # nose
    for s in(-1,1):
        ball(g,X+2.35,yc+s*1.45,29.35,.62,.86,.40,0xd8cbab,WALL,14,8,F); ball(g,X+2.86,yc+s*1.42,29.35,.22,.34,.36,0x5d5342,WALL,10,6,0); ball(g,X+2.36,yc+s*1.5,29.98,.72,1.25,.17,0x6f6450,WALL,12,6,F); ball(g,X+2.2,yc+s*2.35,29.28,.5,.7,.12,0x6f6450,WALL,10,5,F); ball(g,X-.7,yc+s*3.75,28.6,.55,.32,1.05,T_,WALL,10,8,F); ball(g,X+2.0,yc+s*1.9,27.2,1.0,1.1,.9,T_,WALL,12,8,F)
        loft(g,[np.array([(hx+c0+dx,yc+s*(cy_+dy),z) for dx,dy in((-.8,-1.5),(.9,-1.5),(1.15,0),(.9,1.5),(-.8,1.5),(-.8,-1.5))]) for z,c0,cy_ in[(25.6-i*.62,1.6+i*.16,6.3-i*.10) for i in range(15)]],T_,WALL,F,(.5,.5,0,0),stripes=[BU,GL])   # lappets
    ball(g,X+2.55,yc,26.35,.42,1.15,.22,0xb7a582,WALL,14,6,F); ball(g,X+2.45,yc,25.9,.45,1.0,.24,0xb7a582,WALL,14,6,F); turn(g,[(.62,21.4),(.95,23.6),(1.0,24.7),(.5,25.0)],X+1.5,yc,0,BU,WALL,10,F,(.5,.5,0,0),z0); turn(g,[(3.95,31.2),(4.1,32.2),(3.9,32.4)],X-1.0,yc,0,BU,WALL,28,F,(.5,.5,0,0),z0); ball(g,X+3.1,yc,33.0,.35,.4,1.3,BU,WALL,8,8,F,(.5,.5,0,0))
    # the doors between the paws, and the hall that joins sphinx to pyramid
    for a,b in edges(sbox(27.5,yc-3.9,36,yc+3.9)): r=Run(g,a,b,z0-1,z0-1); r.front(0,r.L,6.6,8.4,0,WALL,(*hexc(0xcdbd9a),.6)); (glaze(r,A_(4)*r.L/4+.1,(A_(4)+1)*r.L/4-.1,.1,6.6,-.1,dict(glass=0x3a3028,metal=.1,lit=1.,blind=0),npane=2) if a[0]>30 and b[0]>30 else r.front(0,r.L,0,6.6,0,WALL,hexc(T_)))
    cap(g,sbox(27.5,yc-3.9,36,yc+3.9),z0+7.4,WALL,0xcdbd9a)
    for a,b in edges(sbox(-36,yc-12.5,-16,yc+12.5)): punched(Run(g,a,b,z0-1,z0-1),0,1,dict(wall=T_,glass=0x2a2620,bay=5,storey=9.5,fw=.4,fh=.7,sill=.05,deep=.6,metal=.3,lit=.9,npane=2,ledge=0,flood=.3))
    finish_roof(g,sbox(-36,yc-12.5,-16,yc+12.5),z0+8.5,1.1,T_,z0,.3)
zone(sbox(-40,424,62,458),-10); zone(sbox(-214,344,-23,535),-20); sphinx()
GLYPH={'ankh':[((0,0),(0,.95)),((-.42,.85),(.42,.85)),((0,.95),(-.27,1.3)),((-.27,1.3),(0,1.65)),((0,1.65),(.27,1.3)),((.27,1.3),(0,.95))],'water':[((-.6,.3),(-.4,.55)),((-.4,.55),(-.2,.3)),((-.2,.3),(0,.55)),((0,.55),(.2,.3)),((.2,.3),(.4,.55)),((.4,.55),(.6,.3))],
 'eye':[((-.6,.7),(0,1.05)),((0,1.05),(.6,.7)),((-.6,.7),(0,.42)),((0,.42),(.6,.7)),((0,.6),(0,.84)),((-.1,.42),(-.3,0))],'reed':[((0,0),(0,.7)),((0,.7),(-.22,1.3)),((-.22,1.3),(.05,1.7)),((.05,1.7),(.16,.8)),((.16,.8),(0,.7))],'bird':[((-.5,.2),(.1,.5)),((.1,.5),(.3,1.2)),((.3,1.2),(.62,1.1)),((.3,1.2),(0,1.05)),((0,1.05),(-.5,.2)),((.02,.5),(.02,0)),((.02,0),(.25,0))],
 'sun':[((-.4,.7),(-.28,.98)),((-.28,.98),(0,1.1)),((0,1.1),(.28,.98)),((.28,.98),(.4,.7)),((.4,.7),(.28,.42)),((.28,.42),(0,.3)),((0,.3),(-.28,.42)),((-.28,.42),(-.4,.7))],'snake':[((-.6,.2),(-.2,.45)),((-.2,.45),(.1,.2)),((.1,.2),(.45,.45)),((.45,.45),(.45,1.)),((.45,1.),(.7,1.1))],'house':[((-.5,0),(-.5,.8)),((-.5,.8),(.5,.8)),((.5,.8),(.5,0))],'feather':[((0,0),(0,1.5)),((0,1.5),(.35,1.6)),((.35,1.6),(.3,.7)),((.3,.7),(0,.5))]}
def glyph(g,c,t,r_,s):
    """One carved sign, as strokes cut darker into the stone."""
    q=np.array(list(GLYPH.values())[int(r_.integers(len(GLYPH)))])*s*[r_.choice([-1,1]),1.]; P=np.concatenate([c[:2]+q[...,:1]*t,c[2]+q[...,1:]],-1); rod(g,P[:,0],P[:,1],.085,0xa89b7e,WALL,(.5,.5,0,0))
def obelisk(x=107.8,y=441.3):
    g=G('b_obelisk'); z=float(gnd(x,y)); T_=0xcfc2a2; H=55.2; h0=8.; a,b=2.55,1.55; W=lambda q:a+(b-a)*q; zone(sbox(x-6,y-6,x+6,y+6),-10)
    block(g,sbox(x-5,y-5,x+5,y+5),z-1,z+1.6,0xb5a98c,base=z); block(g,sbox(x-3.9,y-3.9,x+3.9,y+3.9),z+1.6,z+h0,T_,flood=.5,base=z,k=(.5,.5,1.6,0)); block(g,sbox(x-4.3,y-4.3,x+4.3,y+4.3),z+h0-.7,z+h0,0xd9cdaf,flood=.5,base=z)
    turn(g,[(W(0)*1.414,h0),(W(1)*1.414,H-4.2),(.05,H)],x,y,z,T_,WALL,4,.6,base=z+h0-6,a0=math.pi/4,a1=2.25*math.pi); r_=np.random.default_rng(2)
    for s in range(4):
        n=np.array([math.cos(s*math.pi/2),math.sin(s*math.pi/2)]); t=np.array([-n[1],n[0]])
        for zz in np.arange(h0+1.6,H-6,1.15):
            q=(zz-h0)/(H-4.2-h0); R=W(q); 
            for u in(-.62,.62) if (s%2) else (-.72,.72): glyph(g,np.array([*(np.array([x,y])+n*(R+.05)+t*u*R),z+zz]),t,r_,.44)
        for i,ch in enumerate('LUXOR'):
            if s%2: continue
            zz=H-13-i*4.3; q=(zz-h0)/(H-4.2-h0); c=np.array([x,y])+n*(W(q)+.12); sign(ch,c-t*1.1,c+t*1.1,z+zz,2.9,0x4a4234,0xffd35c,2.4,'serif',2.1,.1,.16)
obelisk()
# -- the tram: twin guideways on portal columns, traced from the map, levels from the scan
TP=np.load('tiles/tram.npy')[:,:3]; TK=cKDTree(TP[:,:2])
def railpath(pts):
    L=LineString(pts); n=int(L.length/6); q=np.array([L.interpolate(i*L.length/n).coords[0] for i in range(n+1)]); z=[]
    for p in q: h=TP[TK.query_ball_point(p,1.5),2]; z.append(np.percentile(h,88) if len(h)>8 else np.nan)
    z=np.array(z); i=np.arange(len(z)); ok=~np.isnan(z); z=np.interp(i,i[ok],z[ok]); gz=gnd(q[:,0],q[:,1]); z=np.clip(z,gz+4.5,gz+9.); z=nd.median_filter(z,9,mode='nearest'); z=nd.gaussian_filter1d(z,2.2,mode='nearest'); return q,z
import pyarrow.parquet as pq_
RAIL=[]
for r_ in pq_.read_table('map/seg.parquet',columns=['geometry','names','subtype']).to_pylist():
    if r_['subtype']=='rail' and 'Mandalay Bay Tram' in ((r_['names'] or {}).get('primary') or ''): c=np.array(shapely.from_wkb(r_['geometry']).coords)[:,:2]; RAIL.append(np.c_[(c[:,0]+115.1745)*111320*math.cos(math.radians(36.1)),(c[:,1]-36.0915)*110950])
g=G('b_tram')
def follow(q,z,off,lo,hi,w,tint,mat=WALL,k=(.5,.5,0,0),flood=0):
    d=np.gradient(q,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); n=np.c_[d[:,1],-d[:,0]]; a=q+n*(off-w/2); b=q+n*(off+w/2); f=lambda p,h:np.c_[p,z+h]
    for P0,P1,h0,h1 in((a,b,hi,hi),(b,b,lo,hi),(a,a,hi,lo),(a,b,lo,lo)): A,B=f(P0,h0),f(P1,h1); g.add(np.stack([A[:-1],A[1:],B[1:],B[:-1]],1),mat,(*hexc(tint),flood),k,uv=np.zeros((len(A)-1,4,2))+8)
for j,p in enumerate(RAIL):
    q,z=railpath(p); z=z-.5; GR=0x9aa19c; q2=np.stack([np.interp(np.arange(0,len(q)-1+.01,.25),np.arange(len(q)),q[:,c]) for c in(0,1)],-1); z2=np.interp(np.arange(0,len(q)-1+.01,.25),np.arange(len(q)),z); d2=np.gradient(q2,axis=0); d2/=np.linalg.norm(d2,axis=1,keepdims=True); n2=np.c_[d2[:,1],-d2[:,0]]; pt_=lambda o,h:np.c_[q2+n2*o,z2+h]      # two pale lattice girders with nothing between them but cross ties
    for o in(-1.15,1.15):
        for h,w_ in((-.12,.26),(-1.25,.22)): P=pt_(o,h); rod(g,P[:-1],P[1:],w_,GR,METAL,(.5,.25,0,0))
        A,B=pt_(o,-.12),pt_(o,-1.25); rod(g,A[::2],B[::2],.10,GR,METAL,(.5,.25,0,0)); rod(g,A[:-1:2],B[1::2],.10,GR,METAL,(.5,.25,0,0)); rod(g,B[1:-1:2],A[2::2],.10,GR,METAL,(.5,.25,0,0))
    rod(g,pt_(-1.15,-1.25)[::2],pt_(1.15,-1.25)[::2],.12,GR,METAL,(.5,.25,0,0)); A,B=pt_(-1.15,-1.25),pt_(1.15,-1.25); rod(g,A[:-2:2],B[2::2],.08,GR,METAL,(.5,.25,0,0)); follow(q,z,1.75,-.35,-.28,.8,0xb7bab4,METAL,(.6,.3,0,0)); follow(q,z,1.75+.42,-.3,.75,.04,0xb7bab4,METAL,(.6,.3,0,0))
    d=np.gradient(q,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)
    for e,s in((0,1),(-1,-1)): n=np.array([d[e][1],-d[e][0]])*.75*s; g.add(np.array([[(*(q[e]+n),z[e]-1.35),(*(q[e]-n),z[e]-1.35),(*(q[e]-n),z[e]-.55),(*(q[e]+n),z[e]-.55)]]),WALL,0xbdb5a6)
    for i in range(2,len(q),5):
        zg=float(gnd(*q[i]))
        if z[i]-zg<3 or 118<q[i][0]<172: continue
        turn(g,[(.62,zg-.5),(.62,z[i]-2.4),(1.5,z[i]-1.35)],q[i][0],q[i][1],0,0xc9c0ae,WALL,14,base=zg)
    i0=int(len(q)*(.33 if j==0 else .62)); s=0       # a five-car train standing on the curve
    for c in range(5):
        i=i0+c*2; a,b=q[i],q[i+1]; u=(b-a)/np.hypot(*(b-a)); L=np.hypot(*(b-a))*1.62; m=a+u*L/2; n=np.array([u[1],-u[0]]); B_=lambda l,w:Polygon([tuple(m-u*l/2-n*w/2),tuple(m+u*l/2-n*w/2),tuple(m+u*l/2+n*w/2),tuple(m-u*l/2+n*w/2)]); zz=z[i]
        block(g,B_(L-.5,2.6),zz-.1,zz+.95,0xe9e6df,METAL,k=(.3,.3,0,0)); block(g,B_(L-.5,2.6),zz+2.35,zz+3.0,0xe9e6df,METAL,k=(.3,.3,0,0)); block(g,B_(L-1.2,2.2),zz+3.0,zz+3.15,0xb9b5ab,METAL)
        for e0,e1 in edges(B_(L-.7,2.5)): r=Run(g,e0,e1,zz+.95,zz); glaze(r,0,r.L,0,1.4,0,dict(glass=0x20262a,metal=.15,lit=1,blind=0,mull=.08,frame=0xe9e6df),npane=max(1,int(r.L/1.6)))
# -- footbridges over the Boulevard and Tropicana, with their glass sides and stair towers
def footbridge(x0,y0,x1,y1,w=5.2,z=None,towers=(1,1)):
    g=G('b_bridges'); a,b=np.array([x0,y0],float),np.array([x1,y1],float); L=np.hypot(*(b-a)); u=(b-a)/L; n=np.array([u[1],-u[0]]); z=z if z is not None else float(gnd(*(a+b)/2))+6.6; C=lambda s,t,v:Polygon([tuple(a+u*s-n*v),tuple(a+u*t-n*v),tuple(a+u*t+n*v),tuple(a+u*s+n*v)])
    block(g,C(0,L,w/2),z-1.15,z,0xd2cabb,base=z-6,flood=.05); block(g,C(0,L,w/2+.25),z-.35,z-.05,0xb9b0a0,base=z-6)
    for s in(-1,1):
        p0,p1=a+n*s*(w/2),b+n*s*(w/2); p0,p1=(p0,p1) if s>0 else (p1,p0); r=Run(g,p0,p1,z,z); k=int(r.L/1.9); i=A_(k); r.front(i*r.L/k+.06,(i+1)*r.L/k-.06,.15,2.2,-.08,METAL,0x8fa8ac,(.08,.35,0,0)); r.bar(i*r.L/k-.05,i*r.L/k+.05,0,2.35,-.12,.0,METAL,0xe3dfd4,(.4,.4,0,0)); r.bar(0,r.L,2.3,2.42,-.14,.02,METAL,0xe3dfd4,(.4,.4,0,0)); led(r,0,r.L,-.6,-.48,.02,0xfff0d0,1.6)
    for s in np.linspace(.12,.88,max(2,int(L/26))): c=a+u*L*s; zg=float(gnd(*c)); turn(g,[(.75,zg-.5),(.75,z-2),(1.6,z-1.15)],*c,0,0xc9c0ae,WALL,14,base=zg)
    for e,f in zip((a,b),towers, strict=False):
        if not f: continue
        c=e+(e-(a+b)/2)/L*2*3.2; zg=float(gnd(*c)); q=affinity.rotate(rect(*c,7,7),math.degrees(math.atan2(u[1],u[0]))); block(g,q,zg-.5,zg+1,0xb9a98c,base=zg); [glaze(Run(g,p,o,zg+1,zg),A_(3)*7/3+.08,(A_(3)+1)*7/3-.08,0,z+2.2-zg-1,-.1,dict(glass=0x4a5f66,metal=.35,lit=1.,blind=0),npane=2,vs=.5) for p,o in edges(q)]; block(g,q.buffer(.5,join_style=2),z+2.2,z+3,0xe0d8c8,base=zg,flood=.2)
footbridge(42,1004,42,1070); footbridge(100,1118,172,1118); footbridge(252,1000,252,1068); footbridge(102,960,186,958); footbridge(107,1419,172,1417)
# -- T-Mobile Arena: bands of rust and gold shingles that lift toward the Strip, glass front under them
def arena():
    g=G('b_arena'); p=outline('tmobile_arena'); X,Y=np.array(clean(outline('tmobile_arena').convex_hull,1).exterior.coords).T; cx_,cy_=(X.min()+X.max())/2,(Y.min()+Y.max())/2; N=150; th=np.linspace(0,2*math.pi,N+1); zone(p.buffer(6),-20)
    def ring(R,z,tilt=0): a=math.radians(22); rx,ry=R*100,R*84; x=rx*np.cos(th); y=ry*np.sin(th); return np.stack([cx_+x*math.cos(a)-y*math.sin(a),cy_+x*math.sin(a)+y*math.cos(a),z+tilt*np.cos(th+a*.6)],-1)
    P=[0xc79d58,0xa77f45,0x6b4226,0xb98a4a,0x8a5a32,0xd2ad6c,0x7a4d2c,0x9b6f3c,0xb07a40]; PAL=np.array([hexc(c) for c in P]); B=-4.8; r_=np.random.default_rng(6)
    gl=[ring(.93,z) for z in(B-1,B+30)]; f=np.stack([gl[0][:-1],gl[0][1:],gl[1][1:],gl[1][:-1]],1); g.add(f,PANE,hexc(0x40505a),rooms(A_(N),0,.75,.45),np.stack([np.full(N,.4),np.full(N,.45),r_.random(N),np.zeros(N)],-1),np.broadcast_to(np.array([[(0,0),(4,0),(4,4.5),(0,4.5)]]),(N,4,2)))
    for z0,h,R0,R1,t in((B+4.5,5.4,.955,.985,1.2),(B+10.6,5.8,.965,1.0,2.2),(B+17.2,6.2,.975,1.02,3.4),(B+24.2,6.4,.985,1.035,4.6)):
        m=8
        for j in range(m):
            a,b=ring(R0+(R1-R0)*j/m,z0+h*j/m,t),ring(R0+(R1-R0)*(j+1)/m-.0015,z0+h*(j+1)/m-.03,t); c=PAL[r_.integers(0,9,N)]*r_.uniform(.8,1.15,(N,1)); g.add(np.stack([a[:-1],a[1:],b[1:],b[:-1]],1),METAL,np.concatenate([c,np.full((N,1),.35)],1),(.38,.75,0,0))
        a,b=ring(R0-.03,z0,t),ring(R0,z0,t); g.add(np.stack([a[:-1],a[1:],b[1:],b[:-1]],1),METAL,0x4a3320); a,b=ring(R1,z0+h-.03,t),ring(R1-.04,z0+h,t); g.add(np.stack([a[:-1],a[1:],b[1:],b[:-1]],1),METAL,0x5a4028)
    prev=None
    for R,z in((1.0,B+35.5),(.985,B+36.3),(.80,B+39.5),(.45,B+41.8),(.02,B+42.6)):
        q=ring(R,z,3.0*R); 
        if prev is not None: g.add(np.stack([prev[:-1],prev[1:],q[1:],q[:-1]],1),METAL,0xcfccc4,(.6,.2,0,0))
        prev=q
    c=ring(1.03,0)[int(.0*N)]; a0,a1=ring(1.02,0)[N//2-6 if False else -9],ring(1.02,0)[9]; screen(a0[:2],a1[:2],B+12,13,'wide2'); sign('T-Mobile Arena',a0,a1,B+27.5,4.2,0xe20074,0xff1a8c,2.6,'sans',34,2.2)
arena()
