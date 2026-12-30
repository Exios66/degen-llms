# ruff: noqa: F821 (a part of build.py: runs there with exec and shares its names)
# -- New York-New York: every tower with its own stone, glass and floodlight, as in the photograph from the bridge; heights from the scan
def nytower(key,wall,st,top=None,z0=-6.,trim=None,crown=1.4,poly=None,fall=0.,flood0=None):
    p=clean(poly or outline(key),.3); t=top or scan_top(p,55); g=G('b_nyny'); s={**dict(wall=wall,trim=trim or wall,glass=0x23292e,bay=2.5,storey=2.63,fw=.52,fh=.60,sill=.24,deep=.26,metal=.3,lit=0.048,npane=1,ledge=0,flood=.30),**st}; n=max(1,round((t-z0)/s['storey'])); s['storey']=(t-z0)/n
    def f(r): r.fall=fall; (ribbon if s.get('curtain') else punched)(r,0,n,s)
    walls(g,p,z0,z0 if flood0 is None else flood0,f,1.,(s,t-z0))
    if crown: cornice(p,t-.6,1.5,.55,g,trim or wall,s['flood'],z0)
    finish_roof(g,p,t,1.2,trim or wall,z0,.2); kit(g,p,t,5,len(key)*7+int(t)); return p,t
NYK='nyny_1 nyny_empire nyny_2 nyny_3 nyny_4 nyny_5 nyny_6 nyny_8 nyny_chrysler nyny_7'.split()
zone(unary_union([outline(k) for k in NYK]),4)
def star(p,k): return affinity.scale(p,k,k)
g=G('b_nyny')
nytower('nyny_1',0x26403f,dict(curtain=1,glass=0x24504d,band=.16,metal=.88,bay=1.5,fin=.10,finout=.10,fincol=0x7f9b96,lit=0.015,flood=.05,mull=0),trim=0x3b5a58)
# dark red glass behind a cream lattice, two bays to a room, and a blank cream head
P2,T2=nytower('nyny_2',0xe6dcc4,dict(curtain=1,glass=0x4a1a14,band=.52,metal=.7,bay=2.9,fin=.55,finout=.34,fincol=0xe6dcc4,lit=0.036,flood=.55,mull=.12,frame=0xb9a98c),top=scan_top(clean(outline('nyny_2'),.3),55)-4.6,trim=0xe9e0cc)
block(g,P2.buffer(.3,join_style=2),T2,T2+4.6,0xe9e0cc,flood=.7,base=T2); finish_roof(g,P2,T2+4.6,1.,0xe9e0cc,0,.3)
# pink deco: flat piers, long ribs in the middle bays that run through the stepped head and curl over it
PNK=0xd2b4a4; P3=clean(outline('nyny_3'),.3); S3=dict(wall=PNK,trim=0xe6c9b8,glass=0x2a2f36,bay=3.,storey=2.63,fw=.62,fh=.48,sill=.26,deep=.24,metal=.3,lit=0.048,npane=2,ledge=0,flood=.42,pier=.10)
ES=None
def tier(p,z0,z1,st,fl=None,fall=.06,ledge=1.3,lean=.25):
    """One storey-block of a stepped tower, lit from its own foot."""
    fl=(st['flood'] if fl is None else fl)*(1.3 if st is not ES else 1.)
    n=max(1,round((z1-z0)/st['storey']))
    def f(r): r.fall=fall; punched(r,0,n,{**st,'storey':(z1-z0)/n,'flood':st['flood'] if fl is None else fl})
    walls(g,p,z0,z0,f,1.,(st,z1-z0)); cornice(p,z1-.5,ledge,lean,g,st['trim'],(st['flood'] if fl is None else fl)*.6,z0); finish_roof(g,p,z1,.9,st['trim'],z0,.3)
q3=P3.buffer(-3).buffer(3,join_style=2) if not P3.buffer(-3).is_empty else P3; tier(P3,-6,99.,S3,.40,.0); core=sbox(-45,1181,-29,1197); core=affinity.rotate(rect(-36.5,1188.5,19,19),45); tier(core,99.,112.,{**S3,'fw':.5},.75); tier(star(core,.78),112.,119.5,{**S3,'fw':.3},.8); block(g,star(core,.58),119.5,124.,PNK,flood=.7,base=119.5)
for a,b in edges(core):
    r=Run(g,a,b,60,60); m=r.L/2; [r.bar(m+u-.5,m+u+.5,0,h,-1.,o,WALL,(*hexc(0xe6c9b8),.45),(.5,.5,0,.01)) for u,h,o in((-3.4,60,.9),(-1.15,63,1.3),(1.15,63,1.3),(3.4,60,.9))]
nytower('nyny_4',0xe9e7e1,dict(curtain=1,glass=0x14171a,band=1.35,metal=.45,bay=3.4,lit=0.042,flood=.62,fin=.10,fincol=0x2a2c2e,npane=2,deep=.3),trim=0xefede8)
g4=affinity.rotate(rect(-24.5,1181.,10,11),45); nytower('nyny_4',0x1f5a4c,dict(curtain=1,glass=0x1f6a58,band=.16,metal=.86,bay=1.5,fin=.10,finout=.1,fincol=0x8db5a6,lit=0.015,flood=.16,mull=0),top=58.,poly=g4,trim=0x2b6a5a)
AMBR=0xdcc498; S5=dict(wall=AMBR,trim=0xeed4a4,glass=0x2b2a28,bay=2.7,storey=2.63,fw=.46,fh=.55,sill=.24,deep=.26,metal=.3,lit=0.054,npane=1,ledge=0,flood=.85); P5=clean(outline('nyny_5'),.3); x0,y0,x1,y1=P5.bounds; tier(P5,-6,103.,S5,.8,.0); tier(sbox(x0+3,y0,x1-6,y1-2),103.,109.,S5,.9); tier(sbox(x0+7,y0+2,x1-10,y1-4),109.,115.5,S5,.7)
[Run(g,(x0+w0,y0-.01),(x0+w1,y0-.01),-6,-6).bar(0,w1-w0,0,109,0,1.1,WALL,(*hexc(0xeed4a4),.6),(.5,.5,0,.0)) for w0,w1 in((6,8.4),(18,20.4))]
nytower('nyny_6',0xa67f46,dict(curtain=1,glass=0x2a1c10,band=1.15,metal=.8,bay=1.9,fin=.2,finout=.12,fincol=0x4a2f16,lit=0.03,flood=.95,mull=0),trim=0x6a4520)
nytower('nyny_7',0xe9e2d2,dict(fw=.18,fh=.4,bay=5.2,flood=.5),trim=0xf0eadb)
# the municipal tower in front: cream block, arcaded head, and a cupola in four drums under white floodlight
P8=clean(outline('nyny_8'),.3); S8=dict(wall=0xe2cfa6,trim=0xf0e4c8,glass=0x2b2a28,bay=2.4,storey=2.63,fw=.5,fh=.6,sill=.24,deep=.26,metal=.3,lit=0.06,npane=1,ledge=0,flood=.6); T8=52.; tier(P8,-6,T8,S8,.55,.0,1.6,.9); mx8,my8=P8.representative_point().coords[0]; 
WHT=0xf4f2ec; q8=affinity.rotate(rect(mx8,my8,12.5,12.5),45); tier(q8,T8,T8+3.,{**S8,'wall':WHT,'trim':WHT},1.1); zz=T8+3.
for rr,h in((5.2,5.6),(3.7,4.8),(2.5,3.6)):
    turn(g,[(rr*.82,zz),(rr*.82,zz+h)],mx8,my8,0,0xcfcabd,WALL,20,.8,(.5,.5,0,.16),zz); a=np.linspace(0,2*math.pi,int(rr*3.4)+1)[:-1]; c=np.stack([mx8+rr*np.cos(a),my8+rr*np.sin(a),np.full(len(a),zz)],-1); rod(g,c,c+[0,0,h],.5,np.array([*hexc(WHT),1.0]),WALL,(.5,.5,0,0),8); turn(g,[(rr+.1,zz+h),(rr+.55,zz+h+.25),(rr+.55,zz+h+.7),(rr*.7,zz+h+.75)],mx8,my8,0,WHT,WALL,24,.9,base=zz); zz+=h+.7
    for i in range(4): t=i*math.pi/2+math.pi/4; [turn(g,[(.55,zz-.1),(.55,zz+1.5),(.75,zz+1.6),(.05,zz+2.6)],mx8+rr*1.08*math.cos(t),my8+rr*1.08*math.sin(t),0,WHT,WALL,10,.8,base=zz-1)]
turn(g,[(1.9,zz),(1.7,zz+1.),(1.,zz+1.9),(.25,zz+2.3),(.2,zz+4),(.02,zz+6)],mx8,my8,0,0xd9c67c,METAL,16,1.2,(.35,.7,0,0),zz)
# the Empire State: limestone strips between dark windows, each setback lit white from its ledge, a winged mast
EP=clean(outline('nyny_empire'),.3); ES=dict(wall=0xdedbd3,trim=0xefece6,glass=0x23272d,span=0x9a9a98,bay=2.12,storey=2.63,fw=.52,fh=.62,sill=.2,deep=.3,metal=.3,lit=0.035,npane=1,ledge=0,pier=.34,flood=.42); ex,ey=EP.centroid.coords[0]
tier(EP,-6,98.8,ES,.72,.0); tier(star(EP,.93),98.8,118.8,ES,2.9,.13); tier(star(EP,.76),118.8,125.7,ES,2.6,.2); tier(star(EP,.60),125.7,131.5,ES,2.6,.2)
for a,b in edges(EP):      # broad corner piers and the recess in the middle of each face
    r=Run(g,a,b,-6,-6)
    if r.L>12: r.bar(np.array([0,r.L-2.2]),np.array([2.2,r.L]),0,104.8,0,.55,WALL,(*hexc(0xe6e3dc),.42)); u=np.array([r.L*.5-6.4,r.L*.5+5.2]); r.bar(u,u+1.2,0,104.8,0,.7,WALL,(*hexc(0xe6e3dc),.42))
turn(g,[(4.7,131.5),(4.7,134.2),(3.5,134.8),(3.1,143.2),(3.7,143.6),(3.7,144.6),(2.6,145.4),(1.7,147.6),(.7,149)],ex,ey,0,WHT,WALL,16,1.25,(.5,.5,0,.05),131.5); turn(g,[(.5,149),(.3,154),(.06,163)],ex,ey,0,0xb9bec2,METAL,8,.5,(.3,.8,0,0),140); turn(g,[(1.2,147.9),(1.2,148.5),(.5,149.)],ex,ey,0,0xff2a18,GLOW,12,0,(6,0,0,0))
for i in range(4):
    t=np.array([math.cos(i*math.pi/2+math.pi/4),math.sin(i*math.pi/2+math.pi/4)]); n=np.array([-t[1],t[0]]); [block(g,shapely.geometry.polygon.orient(Polygon([tuple(np.array([ex,ey])+t*3+n*.45),tuple(np.array([ex,ey])+t*3-n*.45),tuple(np.array([ex,ey])+t*o-n*.45),tuple(np.array([ex,ey])+t*o+n*.45)])),131.4,h,WHT,flood=1.1,base=131.4) for o,h in((6.3,135.),(5.3,138.4),(4.3,142.))]
for i in range(8): a=i*math.pi/4; R_=Run(g,(ex+3.36*math.cos(a)+.3*math.sin(a),ey+3.36*math.sin(a)-.3*math.cos(a)),(ex+3.36*math.cos(a)-.3*math.sin(a),ey+3.36*math.sin(a)+.3*math.cos(a)),135,125); R_.front(0,.6,0,7.6,.02,PANE,hexc(0x3a3d40),(.6,.5,.3,.3),(.06,.76,.4,.0))
CP=clean(outline('nyny_chrysler'),.3); CS=dict(wall=0xdcd7cb,trim=0xefeadf,glass=0x262b30,span=0x9b958a,bay=2.3,storey=2.62,fw=.5,fh=.6,sill=.25,deep=.26,metal=.3,lit=0.042,npane=1,ledge=0,flood=.36,pier=.16); cx,cy=CP.centroid.coords[0]; tier(CP,-6,91.5,CS,.34,.0); core=rect(cx,cy,12.4,12.4); tier(core,91.5,98.6,CS,1.5,.2)
def spire(x,y,z,w,h):       # nested sunburst arches in steel, triangular lamps, needle
    N=26; f=lambda q:w*(1-q)**.62*(1-.18*q)+.12
    for k in range(N): turn(g,[(f(k/N)*1.414,z+h*k/N),(f((k+1)/N)*1.414,z+h*(k+1)/N)],x,y,0,0xd4dade if k%4 else 0x8f989f,METAL,4,1.1,(.22,.95,0,0),90,a0=math.pi/4,a1=2*math.pi+math.pi/4)
    for s_ in range(4):
        n=np.array([math.cos(s_*math.pi/2),math.sin(s_*math.pi/2)]); t=np.array([-n[1],n[0]])
        for k in range(5):
            q=.06+k*.15; R=f(q)*.92; zz=z+h*q; nb=max(2,7-k)
            for i in range(nb): a=math.pi*(i+.5)/nb; c,s2=math.cos(a),math.sin(a); o=n*(f(q)+.10); P=[(*(np.array([x,y])+o+t*(R*.62*c-.28*s2)),zz+R*.62*s2+.28*c),(*(np.array([x,y])+o+t*(R*.62*c+.28*s2)),zz+R*.62*s2-.28*c),(*(np.array([x,y])+n*(f(q)+.04)+t*R*.98*c),zz+R*.98*s2)]; g.add(np.array([P]),GLOW,0xfff3d0,(5.,0,0,0))
    turn(g,[(.32,z+h-.6),(.16,z+h+7),(.03,z+h+16)],x,y,0,0xd6dce0,METAL,8,.9,(.2,.95,0,0),90)
spire(cx,cy,98.6,5.2,15.5)
for s1 in(-1,1):
    for s2 in(-1,1): ball(g,cx+s1*7.4,cy+s2*7.4,93.4,1.2,.5,.6,0xc4ccd2,METAL,10,6,.6,(.2,.95,0,0),math.atan2(s2,s1))
# -- the harbour front: a white hall, a rotunda with a silver dome, the brick immigration hall under green copper domes
O_=shapely.geometry.polygon.orient; WH_=0xe9e5da
def bandpoly(a,b,d): a,b=np.array(a,float),np.array(b,float); u=(b-a)/np.hypot(*(b-a)); n=np.array([u[1],-u[0]]); return O_(Polygon([tuple(a),tuple(b),tuple(b-n*d),tuple(a-n*d)]))
hall=bandpoly((13.,1125.5),(39.5,1093.),9.); zone(hall,-20)
walls(g,hall,-1.,-1.,lambda r:(punched(r,0,1,dict(wall=WH_,trim=0xf4f1ea,glass=0x39424a,bay=4.4,storey=11.6,fw=.5,fh=.62,sill=.18,deep=.6,metal=.3,lit=.4,flood=.55,npane=2,vs=.6,arch=1,ledge=0,pier=.45)),punched(Run(g,r.pt(0,0,0),r.pt(r.L,0,0),11.4,-1.),0,1,dict(wall=WH_,trim=WH_,glass=0x39424a,bay=4.4,storey=4.6,fw=.6,fh=.42,sill=.3,deep=.3,metal=.3,lit=.3,flood=.5,npane=3,ledge=0)))); cornice(hall,10.4,1.1,.8,g,0xf4f1ea,.6,-1); cornice(hall,15.4,1.2,.8,g,0xf4f1ea,.6,-1); finish_roof(g,hall,15.6,1.1,0xf4f1ea,0)
x,y=46.,1082.; base_=affinity.rotate(rect(x,y,17,17),8); zone(base_.buffer(1),-20); walls(g,base_,-1.5,-1.5,lambda r:punched(r,0,1,dict(wall=WH_,trim=0xf4f1ea,glass=0x2f363c,bay=5.6,storey=10.5,fw=.44,fh=.66,sill=.1,deep=.7,metal=.3,lit=.5,flood=.5,npane=2,vs=.6,arch=1,ledge=0))); cornice(base_,8.4,1.2,.8,g,0xf4f1ea,.5,-1); finish_roof(g,base_,9.,.9,0xf4f1ea,0)
turn(g,[(5.6,9),(5.6,15.4)],x,y,0,0xcfc9bb,WALL,28,.8,(.5,.5,0,.05),9); a=np.arange(16)*math.pi/8; c=np.stack([x+6.5*np.cos(a),y+6.5*np.sin(a),np.full(16,9.)],-1); rod(g,c,c+[0,0,6.2],.7,np.array([*hexc(0xf4f1ea),.8]),WALL,(.5,.5,0,0),10)
turn(g,[(7.,15.2),(7.5,15.5),(7.5,16.4),(6.6,16.5),(6.6,17.4),(6.1,17.5),(6.1,18.2),(5.7,18.3)],x,y,0,0xf4f1ea,WALL,36,.7,base=12); th=np.linspace(0,math.pi/2,10); turn(g,[(5.6*math.cos(t)+.02,18.3+5.*math.sin(t)) for t in th],x,y,0,0xc3c8cc,METAL,32,.25,(.32,.75,0,0),16); rod(g,[(x+5.62*math.cos(t),y+5.62*math.sin(t),18.3) for t in a],[(x+4.*math.cos(t),y+4.*math.sin(t),21.9) for t in a],.14,0x8e969c); turn(g,[(.8,23.2),(.8,24.1),(.45,24.2),(.35,25.2),(.45,26.),(.28,26.6),(.2,26.8),(.24,27.1),(.02,27.4)],x,y,0,0x3b4038,METAL,10,0,(.5,.6,0,0),22)
BRK=0xa6634a; STN=0xe8dcc2; COP=0x4d8f7c
def ellis(a,b,d=15.):
    p=bandpoly(a,b,d); zone(p.buffer(1),-20); walls(g,p,-1.5,-1.5,lambda r:punched(r,0,1,dict(wall=BRK,trim=STN,glass=0x2d3a40,bay=8.6,storey=12.8,fw=.62,fh=.66,sill=.12,deep=.7,metal=.35,lit=.5,flood=.26,npane=4,vs=.6,arch=1,ledge=1,hood=1,pier=.25))); 
    for q0,q1 in edges(p): r=Run(g,q0,q1,-1.5,-1.5); [r.bar(0,r.L,v,v+.45,0,.32,WALL,(*hexc(STN),.4),ends=False) for v in(1.2,3.4,5.6,10.9)]; n=max(1,round(r.L/8.6)); [g.add(np.array([[r.pt(r.L*(i+.12)/n,12.4,.35),r.pt(r.L*(i+.88)/n,12.4,.35),r.pt(r.L*(i+.5)/n,16.2,.35)]]),WALL,(*hexc(STN),.45)) for i in range(n)]
    cornice(p,11.,.9,.6,g,STN,.45,-1); prev=p.buffer(.9,join_style=2); z=11.6
    for i in range(1,7): nx=p.buffer(.9-7.2*i/6,join_style=2); prev,z=(nx,z) if nx.is_empty else (block(g,prev,z,z+.75,COP,METAL,.25,(.55,.2,0,0),base=z) or nx,z+.75)
ellis((62.5,1086.),(96.,1110.5))
def pavilion(x,y,w,zt,s=1.):
    p=affinity.rotate(rect(x,y,w,w),36); zone(p.buffer(1),-20); h=zt-10.4*s; walls(g,p,-1.5,-1.5,lambda r:punched(r,0,2,dict(wall=BRK,trim=STN,glass=0x2d3a40,bay=4.4,storey=(h+1.5)/2,fw=.42,fh=.62,sill=.16,deep=.5,metal=.35,lit=.5,flood=.4,npane=2,arch=1,ledge=1,hood=1))); [cornice(p,v,.5,.3,g,STN,.45,-1) for v in(2.,h*.5,h-.6)]
    for a,b in edges(p): r=Run(g,a,b,-1.5,-1.5); r.bar(np.array([0,r.L-1.3]),np.array([1.3,r.L]),0,h+1.5,0,.3,WALL,(*hexc(STN),.4))
    cornice(p,h-.1,1.1,1.,g,STN,.5,-1); k=w/2; turn(g,[(k*1.45,h+.9),(k*1.2,h+1.4*s),(k*1.0,h+2.2*s)],x,y,0,COP,METAL,4,.35,(.55,.2,0,0),h,a0=math.radians(81),a1=math.radians(441)); turn(g,[(k*.72,h+1.8*s),(k*.72,h+3.6*s),(k*.82,h+3.8*s)],x,y,0,STN,WALL,8,.7,base=h); turn(g,[(k*.8*math.cos(t)+.02,h+3.8*s+5.*s*math.sin(t)) for t in np.linspace(0,math.pi/2,9)],x,y,0,COP,METAL,24,.4,(.5,.25,0,0),h); turn(g,[(.5*s,h+8.6*s),(.5*s,h+9.6*s),(.1,h+10.*s),(.05,h+12.*s)],x,y,0,COP,METAL,8,.4,base=h)
pavilion(64.5,1090.5,8.,22.); pavilion(86.,1119.,15.,27.,1.25)
