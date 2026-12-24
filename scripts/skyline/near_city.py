# ---- streets, bridges, tram, the hotels up the road
ZONE.append((sbox(-180,725,60,945),16.))      # the whole castle hill is modelled above the casino roof
# -- New York-New York: each tower its own colour, window rhythm and crown; heights from the scan
def nytower(key,wall,st,top=None,z0=-6.,trim=None,crown=1.4,poly=None):
    p=clean(poly or outline(key),.3); t=top or scan_top(p,55); g=G('b_nyny'); s={**dict(wall=wall,trim=trim or wall,glass=0x2c3640,bay=2.5,storey=2.63,fw=.52,fh=.60,sill=.24,deep=.26,metal=.3,lit=.31,npane=1,ledge=0,flood=.12),**st}; n=round((t-z0)/s['storey']); s['storey']=(t-z0)/n
    walls(g,p,z0,z0,lambda r:(ribbon if s.get('curtain') else punched)(r,0,n,s),1.,(s,t-z0))
    if crown: cornice(p,t-.6,1.5,.55,g,trim or wall,.35,z0)
    finish_roof(g,p,t,1.2,trim or wall,z0,.2); kit(g,p,t,5,len(key)*7+int(t)); return p,t
zone(unary_union([outline(k) for k in 'nyny_1 nyny_empire nyny_2 nyny_3 nyny_4 nyny_5 nyny_6 nyny_8 nyny_chrysler nyny_7'.split()]),4)
nytower('nyny_1',0x9a5a3e,dict(belt=8),trim=0xd9c4a0); nytower('nyny_2',0xd9cdb4,dict(pier=.16,bay=3.),trim=0xe9e0cc); nytower('nyny_3',0x6f8390,dict(curtain=1,glass=0x32505f,band=.7,metal=.8,bay=2.2,fincol=0x9fb0b8)); nytower('nyny_4',0xc3a273,dict(belt=6),trim=0xe2cda6); nytower('nyny_5',0x84503f,dict(pier=.14),trim=0xcfae88); nytower('nyny_6',0xaea79c,dict(curtain=1,glass=0x23292e,band=.9,metal=.6,bay=2.6)); nytower('nyny_8',0xd6cbb6,{},trim=0xe9e0cc); nytower('nyny_7',0x9b5e44,dict(belt=7),trim=0xe0c9a4)
def star(p,k): return affinity.scale(p,k,k)
g=G('b_nyny'); EP=clean(outline('nyny_empire'),.3); ES=dict(wall=0xb9b3a8,trim=0xd4cfc4,glass=0x2b3138,bay=2.12,storey=2.63,fw=.5,fh=.66,sill=.2,deep=.3,metal=.3,lit=.3,npane=1,ledge=0,pier=.22,flood=.16)
def tier(p,z0,z1,st,fl=None): n=max(1,round((z1-z0)/st['storey'])); walls(g,p,z0,-6,lambda r:punched(r,0,n,{**st,'storey':(z1-z0)/n,'flood':st['flood'] if fl is None else fl}),1.,(st,z1-z0)); cornice(p,z1-.5,1.3,.25,g,st['trim'],.5 if fl is None else fl,-6); finish_roof(g,p,z1,.9,st['trim'],-6,.3)
tier(EP,-6,98.8,ES); tier(star(EP,.93),98.8,118.8,ES,.35); tier(star(EP,.72),118.8,125.7,ES,.6); tier(star(EP,.56),125.7,131.5,ES,.8); ex,ey=EP.centroid.coords[0]
turn(g,[(4.6,131.5),(4.6,134),(3.4,134.6),(3.2,143),(3.7,143.4),(3.7,144.4),(2.6,145.2),(1.7,147.6),(.7,149)],ex,ey,0,0xc9cdd0,METAL,16,1.1,(.35,.7,0,0),125); turn(g,[(.55,149),(.35,154),(.06,163)],ex,ey,0,0xd8dcdf,METAL,8,.8,(.3,.8,0,0),140)
for i in range(8): a=i*math.pi/4; R_=Run(g,(ex+3.32*math.cos(a)+.4*math.sin(a),ey+3.32*math.sin(a)-.4*math.cos(a)),(ex+3.32*math.cos(a)-.4*math.sin(a),ey+3.32*math.sin(a)+.4*math.cos(a)),135,125); led(R_,0,.8,0,7.4,.08,0xfff1d6,2.2)
CP=clean(outline('nyny_chrysler'),.3); CS=dict(wall=0xdcd7cb,trim=0xefeadf,glass=0x2f363c,bay=2.3,storey=2.62,fw=.5,fh=.6,sill=.25,deep=.26,metal=.3,lit=.3,npane=1,ledge=0,flood=.14); cx,cy=CP.centroid.coords[0]; tier(CP,-6,91.5,CS); core=rect(cx,cy,12.4,12.4); tier(core,91.5,98.6,CS,.4)
def spire(x,y,z,w,h):       # nested sunburst arches in steel, triangular lamps, needle
    N=26; f=lambda q:w*(1-q)**.62*(1-.18*q)+.12
    for k in range(N): turn(g,[(f(k/N)*1.414,z+h*k/N),(f((k+1)/N)*1.414,z+h*(k+1)/N)],x,y,0,0xc4ccd2 if k%4 else 0x8f989f,METAL,4,.9,(.22,.95,0,0),90,a0=math.pi/4,a1=2*math.pi+math.pi/4)
    for s_ in range(4):
        n=np.array([math.cos(s_*math.pi/2),math.sin(s_*math.pi/2)]); t=np.array([-n[1],n[0]])
        for k in range(5):
            q=.06+k*.15; R=f(q)*.92; zz=z+h*q; nb=max(2,7-k)
            for i in range(nb): a=math.pi*(i+.5)/nb; c,s2=math.cos(a),math.sin(a); o=n*(f(q)+.10); P=[(*(np.array([x,y])+o+t*(R*.62*c-.28*s2)),zz+R*.62*s2+.28*c),(*(np.array([x,y])+o+t*(R*.62*c+.28*s2)),zz+R*.62*s2-.28*c),(*(np.array([x,y])+n*(f(q)+.04)+t*R*.98*c),zz+R*.98*s2)]; g.add(np.array([P]),GLOW,0xfff3d0,(3.2,0,0,0))
    turn(g,[(.32,z+h-.6),(.16,z+h+7),(.03,z+h+16)],x,y,0,0xd6dce0,METAL,8,.9,(.2,.95,0,0),90)
spire(cx,cy,98.6,5.2,15.5)
for s1 in(-1,1):
    for s2 in(-1,1): ball(g,cx+s1*7.4,cy+s2*7.4,93.4,1.2,.5,.6,0xc4ccd2,METAL,10,6,.6,(.2,.95,0,0),math.atan2(s2,s1))
# Liberty, 46 m with her base, on the harbour corner where the scan has her
def liberty(x,y,z,face):
    g=G('b_liberty'); gr=0x86b39c; st=0xcab693; k=(.65,0,0,0); f=.55
    for a,b,h0,h1 in((13,13,0,3),(9.4,9.4,3,6),(7.2,6.4,6,17.5),(8.0,8.0,17.5,18.6),(6.2,5.8,18.6,20.4)): turn(g,[(a*.707,z+h0),(b*.707,z+h1),(.1,z+h1)],x,y,0,st,WALL,4,.45,base=z,a0=math.pi/4+face,a1=2*math.pi+math.pi/4+face)
    c,s=math.cos(face),math.sin(face); X=lambda u,v:(x+u*c-v*s,y+u*s+v*c); zz=z+20.4
    prof=[(2.7,0),(2.75,2),(2.5,6),(2.25,10),(2.0,13),(2.1,15.2),(1.75,17),(.75,18.0)]; th=np.linspace(0,2*math.pi,41)          # folds of the robe
    for (r0,h0),(r1,h1) in zip(prof,prof[1:]):
        rr=lambda r,h:r*(1+.07*np.sin(th*9+h*.25)*(h<15)); a,b=rr(r0,h0),rr(r1,h1); g.add(np.stack([np.stack([x+a[:-1]*np.cos(th[:-1])*.86,y+a[:-1]*np.sin(th[:-1]),np.full(40,zz+h0)],-1),np.stack([x+a[1:]*np.cos(th[1:])*.86,y+a[1:]*np.sin(th[1:]),np.full(40,zz+h0)],-1),np.stack([x+b[1:]*np.cos(th[1:])*.86,y+b[1:]*np.sin(th[1:]),np.full(40,zz+h1)],-1),np.stack([x+b[:-1]*np.cos(th[:-1])*.86,y+b[:-1]*np.sin(th[:-1]),np.full(40,zz+h1)],-1)],1),METAL,(*hexc(gr),f),k)
    ball(g,x,y,zz+19.6,.95,.85,1.25,gr,METAL,14,9,f,k); u=X(.95,0); ball(g,*u,zz+19.5,.22,.16,.35,gr,METAL,8,6,f,k); turn(g,[(1.1,zz+20.2),(1.2,zz+20.6),(.9,zz+20.7)],x,y,0,gr,METAL,16,f,k,z)
    a=np.linspace(-1.35,1.35,7); rod(g,[(*X(1.0*math.cos(q)*.4+.2,1.0*math.sin(q)),zz+20.6) for q in a],[(*X(1.5*math.cos(q)*.5+.4,2.5*math.sin(q)),zz+20.7+2.0*math.cos(q)) for q in a],.2,gr,METAL,k)
    sh=X(.1,1.7); hd=X(.6,3.0); rod(g,[(*sh,zz+16.4),(*X(.4,2.5),zz+20.5)],[(*X(.4,2.5),zz+20.5),(*hd,zz+24.2)],[.95,.62],gr,METAL,k,8); turn(g,[(.18,zz+24),(.55,zz+24.9),(.62,zz+25.2),(.1,zz+25.2)],*hd,0,gr,METAL,10,f,k,z); turn(g,[(.42,zz+25.2),(.5,zz+25.8),(.04,zz+27.2)],*hd,0,0xffb84a,GLOW,10,0,(7,0,0,0),z)
    tb=X(1.35,-1.5); block(g,affinity.translate(affinity.rotate(sbox(-.25,-.9,.25,.9),math.degrees(face)),*tb),zz+12.2,zz+15.6,gr,METAL,f,k); rod(g,[(*X(.2,-1.7),zz+16.3)],[(*X(1.2,-1.7),zz+13)],[.85],gr,METAL,k,8)
liberty(87,1087,float(gnd(87,1087)),-.75)
# the coaster: the scan's own points, joined where they line up
from scipy.spatial import cKDTree
from scipy import ndimage as nd
def tracework(f,box_,zmin,avoid,name,tint,ztint=None,lift=1.6,w=.3,flood=.3):
    P=np.load(f)[:,:3]; m=(P[:,0]>box_[0])&(P[:,0]<box_[1])&(P[:,1]>box_[2])&(P[:,1]<box_[3])&(P[:,2]>zmin); P=P[m]; R=.7; x0,y0=box_[0],box_[2]; nx,ny=int((box_[1]-x0)/R)+2,int((box_[3]-y0)/R)+2; H=np.full(nx*ny,-30.,np.float32); ix=((P[:,0]-x0)/R).astype(int); iy=((P[:,1]-y0)/R).astype(int); L=np.full(nx*ny,90.,np.float32); np.minimum.at(L,iy*nx+ix,P[:,2]); np.maximum.at(H,iy*nx+ix,P[:,2]); H=H.reshape(ny,nx); lo=nd.grey_opening(H,size=(9,9)); P=P[P[:,2]>lo[iy,ix]+lift]
    if avoid is not None: P=P[~shapely.contains_xy(avoid,P[:,0],P[:,1])]
    q=np.unique((P/.42).astype(int),axis=0,return_index=True)[1]; P=P[q]; T=cKDTree(P); d,i=T.query(P,k=9); N=P[i]; C_=N-N.mean(1,keepdims=True); ev,vc=np.linalg.eigh(np.einsum('nij,nik->njk',C_,C_)); ok=(ev[:,2]>3.2*ev[:,1])&(d[:,4]<2.4); P=P[ok]; vd_=vc[ok,:,2]
    if len(P)<10: return
    T=cKDTree(P); d,i=T.query(P,k=6); A=np.repeat(np.arange(len(P)),5); B=i[:,1:].ravel(); D=d[:,1:].ravel(); v=P[B]-P[A]; c=np.abs((v*vd_[A]).sum(1))/np.maximum(D,1e-6); k=(A<B)&(D<2.1)&(c>.74); steep=np.abs(v[k][:,2])/np.maximum(D[k],1e-6)>.86; g=G(name)
    for s_,t_ in((steep,ztint or tint),(~steep,tint)): rod(g,P[A[k][s_]],P[B[k][s_]],w,np.array([*hexc(t_),flood]),METAL,(.45,.1,0,0))
    print(name,'track pieces',int(k.sum()))
NYT=unary_union([outline(k) for k in 'nyny_1 nyny_empire nyny_2 nyny_3 nyny_4 nyny_5 nyny_6 nyny_8 nyny_chrysler nyny_7'.split()]).buffer(2.2)
tracework('near-model/hi/p_nyny.npy',(-160,105,1078,1300),7.5,unary_union([NYT,sbox(78,1078,130,1100),sbox(62,1268,86,1300),sbox(-230,1078,-151,1300)]),'b_coaster',0xc5342b,0xb03028)
# -- MGM Grand: a cross of emerald glass, west arm stepping up two storeys at a time, eight-metre crown band with the name
MG=dict(wall=0x2a6f58,glass=0x1f7058,bay=4.05,storey=2.63,band=.55,npane=2,metal=.9,lit=.27,fin=.09,fincol=0x1c4f3f,mull=.05,frame=0x0f4634,flood=.32,deep=.14); MB_=-13.4
def mgm(p,z1,crown=True):
    g=G('b_mgm_grand'); p=clean(p,.2); zt=z1-7.4 if crown else z1-1.4; n=round((zt+10.5)/2.63); walls(g,p,-10.5,MB_,lambda r:ribbon(r,0,n,{**MG,'storey':(zt+10.5)/n})); cornice(p,zt-.1,.7,.5,g,0x3c8a72,.6,MB_); q=p.buffer(.25,join_style=2)
    walls(g,q,zt+.6,MB_,lambda r:plain(r,0,z1-zt-1.2,dict(wall=0x2f7d64,flood=.55,trim=0x3c8a72,joint=2.2 if crown else 0))); cornice(p,z1-.7,.8,.55,g,0x4a9680,.7,MB_); finish_roof(g,p,zt+.6,z1-zt-.6,0x2a7d62,MB_,.3); kit(g,p,zt+.6,14,9); return q
cross=outline('mgm_grand'); mq=mgm(cross,81.); zone(cross,6); W_=[(228,322,30.6),(322,334,34.),(334,343.5,41.2),(343.5,351.5,46.4),(351.5,359.5,51.7),(359.5,367.5,57.),(367.5,375.5,62.2),(375.5,383.5,66.6),(383.5,391.5,71.8),(391.5,405,75.4)]; zone(sbox(228,1198,410,1223),4)
for a,b,h in W_: mgm(sbox(a,1201.4,b+.4,1219.6 if a<344 else 1221.6),h,False)
for (a,b),n in(((453,1200),180),):
    pass
for f,nr,w in((180,(430,1200),34),(180,(530,1201),62),(0,(530,1223),62),(270,(453,1145),70),(270,(453,1280),70),(90,(475,1145),70),(90,(475,1280),70),(180,(464,1092),0)):
    e=longest(cross,f,12,nr)
    if e and w: sign('MGM GRAND',*e,75.0,4.6,0xf4ecd0,0xffe9a8,2.8,'wide',min(w,56),.7).name='b_mgm_grand.s%d_%d'%(f,nr[1])
# -- Park MGM: pale Y tower, windows in pairs, deep crown with the name
PK=clean(outline('park_mgm'),.5); PT=dict(wall=0xe4ded0,trim=0xf3efe4,glass=0x37444b,bay=4.4,storey=2.64,fw=.66,fh=.58,sill=.24,deep=.3,metal=.3,lit=.34,npane=2,ledge=1,flood=.12); g=G('b_park_mgm'); zone(PK,14); walls(g,PK,-6.3,-6.3,lambda r:punched(r,0,31,{**PT,'storey':(76.3+6.3)/31}),1.5,(PT,82.6)); cornice(PK,76.,.8,.6,g,0xf3efe4,.4,-6.3); walls(g,PK,76.8,-6.3,lambda r:punched(r,0,2,{**PT,'storey':5.9,'bay':8.8,'fw':.7,'fh':.7})); cornice(PK,88.4,.9,.9,g,0xf3efe4,.5,-6.3); PQ=PK.buffer(.3,join_style=2); walls(g,PQ,89.3,-6.3,lambda r:plain(r,0,5.6,dict(wall=0xe4ded0,flood=.55,trim=0xf3efe4))); cornice(PK,94.9,1.1,.9,g,0xf3efe4,.6,-6.3); finish_roof(g,PK,93.,3.,0xf3efe4,-6.3); kit(g,PK,93.,18,8)
for f,nr in((65,(-105,1510)),(115,(-105,1420)),(0,(-200,1476)),(300,(-120,1515)),(240,(-125,1412))):
    e=longest(PQ,f,22,nr)
    if e: sign('PARK MGM',*e,90.3,3.5,0xffffff,0xeaffea,2.6,'sans',34,.6,gap=1.15).name='b_park_mgm.s%d'%f
# -- the big roadside signs, at the places and heights the scan gives
def pylon(name,x,y,w,d,h,col,text,tc,img,ang=0,scr=(.30,.88),font='serif',cap_=1):
    """Two piers, a screen each way, the name above: h metres over the pavement."""
    z=float(gnd(x,y)); zone(ring_box(x,y,w-2,d-2,math.degrees(ang)),-20); g=G(name); R=lambda u,v:(x+u*math.cos(ang)-v*math.sin(ang),y+u*math.sin(ang)+v*math.cos(ang)); B=lambda u0,v0,u1,v1:Polygon([R(u0,v0),R(u1,v0),R(u1,v1),R(u0,v1)]); a=w/2; b=d/2
    for s in(-1,1): u=s*(a-1.1); block(g,B(u-1.1,-b,u+1.1,b),z-1,z+h*.955,col,WALL,.3,base=z); [block(g,B(u-1.22,-b-.12,u+1.22,b+.12),z+q-.16,z+q+.16,0xefe4c8,WALL,.35,base=z) for q in np.arange(7,h*.93,6.)]; [block(g,B(u-1.16,v-.5,u+1.16,v+.5),z+4,z+h*.95,0xefe4c8,WALL,.35,base=z) for v in(-b+1.1,b-1.1)]
    block(g,B(-a+2.2,-b+.7,a-2.2,b-.7),z+h*scr[0]-.8,z+h*.95,0x24262a,METAL,base=z); block(g,B(-a-.4,-b-.4,a+.4,b+.4),z+h*.955,z+h*.975,col,WALL,.5,base=z); block(g,B(-a+.8,-b+.4,a-.8,b-.4),z+h*.975,z+h,col,WALL,.5,base=z); block(g,B(-a-.3,-b-.3,a+.3,b+.3),z-1,z+3.2,0xb3a88f,WALL,.1,base=z)
    for s in(-1,1): p0,p1=R(-s*(a-2.4),-s*(b-.7)),R(s*(a-2.4),-s*(b-.7)); screen(p0,p1,z+h*scr[0],h*(scr[1]-scr[0]),img); sign(text,p0,p1,z+h*scr[1]+h*.012,h*.05 if len(text)>9 else h*.055,tc,tc,2.6,font,(w-5.2),.55)
pylon('b_signs',101.2,43,27.4,7.,64,0xdbc9a6,'MANDALAY BAY',0xffe2a0,'show3',0,(.36,.86)); pylon('b_signs',190,1159,29,9.5,76,0x2b8a69,'MGM GRAND',0xffe9a8,'show4',0,(.34,.88),'wide'); pylon('b_signs',90,1310,25,6,59,0x9a4a35,'NEW YORK NEW YORK',0xffcc4d,'show2'); pylon('b_signs',94,1518,20.5,6,43,0xdad6cc,'PARK MGM',0xffffff,'show5',font='sans'); pylon('b_signs',96,612,14.5,5,31,0xc9a062,'LUXOR',0xffd35c,'show1'); pylon('b_signs',-497,-221,33,8.6,56,0xd9bd83,'MANDALAY BAY',0xffe2a0,'wide1'); pylon('b_signs',-404,1072,22,6.5,31,0x2a2c30,'T-MOBILE ARENA',0xff1a8c,'wide2',font='sans')
# -- SkyVue: two bare columns, abandoned, right across the street
g=G('b_skyvue')
for x,y in((254,157),(249.5,178)):
    z=float(gnd(x,y)); turn(g,[(2.7,z-1),(2.7,z+72)],x,y,0,0xaaa59b,WALL,72,base=z); turn(g,[(2.7,z+72),(.1,z+72.05)],x,y,0,0x9c968c,WALL,48,base=z); [turn(g,[(2.71,z+k),(2.71,z+k+.05)],x,y,0,0x99938a,WALL,72,base=z) for k in np.arange(3.6,72,3.6)]
    for k in np.arange(1.8,72,3.6): a=np.arange(8)*math.pi/4+.2; c_=np.stack([x+2.69*np.cos(a),y+2.69*np.sin(a),np.full(8,z+k)],-1); rod(g,c_-[0,0,.07],c_+[0,0,.07],.13,0x5d5850,WALL,(.5,.5,0,0),5)      # tie holes of the formwork
    turn(g,[(.25,z+72),(.25,z+73.1),(.05,z+73.3)],x,y,0,0xff2a1c,GLOW,8,0,(16,0,0,0))
