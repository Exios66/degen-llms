# ruff: noqa: F821 (a part of build.py: runs there with exec and shares its names)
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
exec(open('near_site.py').read())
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
    for a,b in zip(S,S[1:], strict=False): g.add(np.stack([a[:-1],a[1:],b[1:],b[:-1]],1)[:,::-1],METAL,belly,M)
    def fin(c,t0,t1,mat_=0xd6d9db): P=np.array(c,float); up=np.array([0,0,1.])*t0; a=[*(P+up)]; b=[*(P-up)]; g.add(np.array([a,b[::-1]]),METAL,mat_,M); [g.add(np.array([[b[i],b[(i+1)%4],a[(i+1)%4],a[i]]]),METAL,mat_,M) for i in range(4)]
    for q in(-1,1):
        w=[(*at(.10*L,q*R*.8),zc-R*.55),(*at(-.13*L,q*L*.46),zc+R*.35),(*at(-.175*L,q*L*.46),zc+R*.35),(*at(-.09*L,q*R*.8),zc-R*.55)]; fin(w if q<0 else w[::-1],.16*s,0); w=[(*at(-.40*L,q*R*.4),zc+R*.75),(*at(-.485*L,q*L*.17),zc+R*.95),(*at(-.515*L,q*L*.17),zc+R*.95),(*at(-.475*L,q*R*.4),zc+R*.75)]; fin(w if q<0 else w[::-1],.1*s,0)
        e=[np.array([[*at(u*L,q*L*.16+math.cos(t)*r_*s),zc-R*.95+math.sin(t)*r_*s] for t in th]) for u,r_ in((.085,.95),(.07,1.1),(.0,1.0),(-.03,.6))]; [g.add(np.stack([a[:-1],a[1:],b[1:],b[:-1]],1)[:,::-1],METAL,belly if tail==0x1d4aa6 else tail,M) for a,b in zip(e,e[1:], strict=False)]; f=e[0]; g.add(np.stack([f[:-1],f[1:],np.broadcast_to(f.mean(0),(18,3))],1),METAL,0x15171a)
        a=np.arange(-.30,.41,.0135); u=[np.stack([np.array(at(k*L,q*(R*.99)))for k in a+d]) for d in(0,.0055)]; P=np.stack([np.c_[u[0],np.full(len(a),zc+R*.18)],np.c_[u[1],np.full(len(a),zc+R*.18)],np.c_[u[1],np.full(len(a),zc+R*.36)],np.c_[u[0],np.full(len(a),zc+R*.36)]],1); g.add(P,METAL,0x20262c); rod(g,[[*at(-.03*L,q*2.7*s),zg]],[[*at(-.03*L,q*2.7*s),zc]],1.0*s,0x2a2b2d)
    n=np.array(at(0,1))-at(0,0); T=np.array([(*at(-.335*L,0),zc+R*.8),(*at(-.455*L,0),zc+R+.155*L),(*at(-.50*L,0),zc+R+.155*L),(*at(-.468*L,0),zc+R*.7)]); a=T+[*n*.16*s,0]; b=T-[*n*.16*s,0]; g.add(np.array([a,b]),METAL,tail,M); rod(g,[[*at(.38*L,0),zg]],[[*at(.38*L,0),zc]],.5*s,0x2a2b2d)
g=G('b_planes'); r_=random.Random(8)
for x,y,h_,L,_ in json.load(open('planes.json')):
    az=90-math.degrees(h_)
    if L>12: plane(g,x,y,az,min(L,70),float(gnd(x,y)),r_.choice([0x1d4aa6,0x1d4aa6,0xf0c020,0xc8102e,0x0b2a5b,0xe6641e,0x3a3f45]))
