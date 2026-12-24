# ---- streets, bridges, tram, the hotels up the road
ZONE.append((sbox(-180,725,60,945),16.))      # the whole castle hill is modelled above the casino roof
exec(open('near_newyork.py').read())
# Liberty, 46 m with her base, on the harbour corner where the scan has her
def liberty(x,y,z,face):
    g=G('b_liberty'); gr=0xa3c4b4; st=0xcab693; k=(.65,0,0,0); f=1.5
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
RAILRED=0xb2211d; TANST=0xd3c4a0
def coaster(pts,name='b_coaster',legs=True):
    """The red track: two rails and ties over a spine tube, on braced pale steel bents."""
    from scipy.interpolate import CubicSpline
    P=np.array(pts,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1)**.6)]; f=CubicSpline(s,P); q=f(np.linspace(0,s[-1],4000)); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; n=int(L[-1]/.9); u=np.linspace(0,L[-1],n+1); q=np.stack([np.interp(u,L,q[:,i]) for i in range(3)],-1); d=np.gradient(q,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); h=d[:,:2].copy(); flat=np.hypot(*h.T)<.35
    for i in range(1,len(h)):
        if flat[i]or h[i]@h[i-1]<0: h[i]=h[i-1]/max(np.hypot(*h[i-1]),1e-6)
    h/=np.linalg.norm(h,axis=1,keepdims=True); r=np.c_[h[:,1],-h[:,0],np.zeros(len(h))]; up=np.cross(r,d); g=G(name); T_=np.array([*hexc(RAILRED),.35]); K=(.4,.1,0,0); a,b=q-r*.62,q+r*.62; c_=q-up*.62
    for e in(a,b): rod(g,e[:-1],e[1:],.17,T_,METAL,K,5)
    rod(g,c_[:-1],c_[1:],.42,T_,METAL,K,6); rod(g,a,c_,.11,T_,METAL,K); rod(g,b,c_,.11,T_,METAL,K); rod(g,a[::1],b[::1],.10,T_,METAL,K)
    if legs:
        for i in range(4,len(q)-3,10):
            z0=float(gnd(*q[i][:2])); H=c_[i][2]-z0
            if H<3 or up[i][2]<.45: continue
            w=min(2.6,1.1+H*.05); A=np.array([c_[i]+r[i]*.5,c_[i]-r[i]*.5]); B=np.array([[*(q[i][:2]+r[i][:2]*w),z0],[*(q[i][:2]-r[i][:2]*w),z0]]); ST_=np.array([*hexc(TANST),.22]); rod(g,A,B,.34,ST_,METAL,(.6,.1,0,0),6); t=np.arange(1,int(H/6)+1)*6/H; t=t[t<.95][:,None]; L_=A[0]+(B[0]-A[0])*t; R_=A[1]+(B[1]-A[1])*t; len(t) and rod(g,L_,R_,.2,ST_,METAL,(.6,.1,0,0)); len(t)>1 and rod(g,L_[:-1],R_[1:],.13,ST_,METAL,(.6,.1,0,0))
_t=np.linspace(0,2*math.pi,14)[1:-1]
coaster([(-156,1101,34),(-149,1097,41),(-141,1092,45),(-132,1085.5,46),(-123,1083,44),(-114,1083,39),(-105,1083,30.7),(-96,1083,21.8),(-87,1083,12),(-78,1083,6.4),(-69,1083,4.),(-60,1083,3.8),(-51,1083,4.8),(-42,1083,7),(-33,1083,10.6),(-24,1083,15.6),(-15,1083,20.9),(-6,1083.5,25.9),(3,1083.5,31.2),(12,1084,35.9),(21,1086,38.8),(30,1088.7,40.3),(39,1092,40.2),(46,1097,37),(51,1106,31),(54,1117,23.5),(55.5,1129,17.),(56,1139,14.)]+[(56+1.8*k/6.28,1144+8.6*math.sin(k),27-12.9*math.cos(k)) for k in _t]+[(57.8,1149,14),(58,1158,15.5),(58.7,1170,19.5),(60,1183,25),(61,1196,30),(62,1210,33.6),(62,1219,35.4),(62,1225.5,33),(62.3,1229,27),(62.5,1231,19)])
coaster([(50,1166,31),(48.6,1155,33),(48,1140,31.6),(47.5,1125,30.2),(48.5,1114,29.3),(52,1106,29),(57.5,1103,29),(64,1105,29),(68.3,1111,28.6),(68.8,1120,26.5),(66,1132,21),(63,1147,15.6),(60.5,1163,14.4),(58,1178,15),(55.5,1192,14),(53,1207,13.4),(51.3,1220,16),(52,1231,21),(56,1239,23.5),(62,1241,24),(68,1239,23.8),(72.6,1232,21.6),(73.5,1220,16),(73.5,1205,13),(73.5,1190,17),(73.5,1175,18),(73.5,1160,14.4),(73.5,1145,12.6),(73.5,1130,14.6),(73,1120,14),(70,1112,12),(62,1108.5,11),(54,1113,11)])
# -- MGM Grand: a cross of emerald glass, west arm stepping up two storeys at a time, eight-metre crown band with the name
MG=dict(wall=0x1c4e3e,glass=0x154c3c,bay=4.05,storey=2.63,band=.55,npane=2,metal=.9,lit=.27,fin=.09,fincol=0x133a2e,mull=.05,frame=0x0a3025,flood=.32,deep=.14); MB_=-13.4
def mgm(p,z1,crown=True):
    g=G('b_mgm_grand'); p=clean(p,.2); zt=z1-7.4 if crown else z1-1.4; n=round((zt+10.5)/2.63); walls(g,p,-10.5,MB_,lambda r:ribbon(r,0,n,{**MG,'storey':(zt+10.5)/n})); cornice(p,zt-.1,.7,.5,g,0x3c8a72,.6,MB_); q=p.buffer(.25,join_style=2)
    walls(g,q,zt+.6,MB_,lambda r:plain(r,0,z1-zt-1.2,dict(wall=0x215c4a,flood=.7,trim=0x2b6a56,joint=2.2 if crown else 0))); cornice(p,z1-.7,.8,.55,g,0x4a9680,.7,MB_); finish_roof(g,p,zt+.6,z1-zt-.6,0x2a7d62,MB_,.3); kit(g,p,zt+.6,14,9); return q
cross=outline('mgm_grand'); mq=mgm(cross,81.); zone(cross,6); W_=[(228,322,30.6),(322,334,34.),(334,343.5,41.2),(343.5,351.5,46.4),(351.5,359.5,51.7),(359.5,367.5,57.),(367.5,375.5,62.2),(375.5,383.5,66.6),(383.5,391.5,71.8),(391.5,405,75.4)]; zone(sbox(228,1198,410,1223),4)
for a,b,h in W_: mgm(sbox(a,1201.4,b+.4,1219.6 if a<344 else 1221.6),h,False)
for (a,b),n in(((453,1200),180),):
    pass
for f,nr,w in((180,(430,1200),25),(180,(530,1201),62),(0,(530,1223),62),(270,(453,1145),70),(270,(453,1280),70),(90,(475,1145),70),(90,(475,1280),70),(180,(464,1092),0)):
    e=longest(cross,f,12,nr)
    if e and w: sign('MGM GRAND',*e,75.0,4.6 if w>30 else 3.6,0xf4ecd0,0xffe9a8,2.8,'wide',min(w,56),.7).name='b_mgm_grand.s%d_%d'%(f,nr[1])
# -- Park MGM: pale Y tower, windows in pairs, deep crown with the name
PK=clean(outline('park_mgm'),.5); PT=dict(wall=0xe4ded0,trim=0xf3efe4,glass=0x37444b,bay=4.4,storey=2.64,fw=.66,fh=.58,sill=.24,deep=.3,metal=.3,lit=.34,npane=2,ledge=1,flood=.12); g=G('b_park_mgm'); zone(PK,14); walls(g,PK,-6.3,-6.3,lambda r:punched(r,0,31,{**PT,'storey':(76.3+6.3)/31}),1.5,(PT,82.6)); cornice(PK,76.,.8,.6,g,0xf3efe4,.4,-6.3); walls(g,PK,76.8,-6.3,lambda r:punched(r,0,2,{**PT,'storey':5.9,'bay':8.8,'fw':.7,'fh':.7})); cornice(PK,88.4,.9,.9,g,0xf3efe4,.5,-6.3); PQ=PK.buffer(.3,join_style=2); walls(g,PQ,89.3,-6.3,lambda r:plain(r,0,5.6,dict(wall=0xe4ded0,flood=.55,trim=0xf3efe4))); cornice(PK,94.9,1.1,.9,g,0xf3efe4,.6,-6.3); finish_roof(g,PK,93.,3.,0xf3efe4,-6.3); kit(g,PK,93.,18,8)
for f,nr in((65,(-105,1510)),(115,(-105,1420)),(0,(-200,1476)),(300,(-120,1515)),(240,(-125,1412))):
    e=longest(PQ,f,22,nr)
    if e: sign('PARK MGM',*e,90.3,3.5,0xffffff,0xeaffea,2.6,'sans',34,.6,gap=1.15).name='b_park_mgm.s%d'%f
# -- the big roadside signs, at the places and heights the scan gives
def pylon(name,x,y,w,d,h,col,text,tc,img,ang=0,scr=(.30,.88),font='serif',cap_=1,th=None):
    """Two piers, a screen each way, the name above: h metres over the pavement."""
    z=float(gnd(x,y)); zone(ring_box(x,y,w-2,d-2,math.degrees(ang)),-20); g=G(name); R=lambda u,v:(x+u*math.cos(ang)-v*math.sin(ang),y+u*math.sin(ang)+v*math.cos(ang)); B=lambda u0,v0,u1,v1:Polygon([R(u0,v0),R(u1,v0),R(u1,v1),R(u0,v1)]); a=w/2; b=d/2
    for s in(-1,1): u=s*(a-1.1); block(g,B(u-1.1,-b,u+1.1,b),z-1,z+h*.955,col,WALL,.3,base=z); [block(g,B(u-1.22,-b-.12,u+1.22,b+.12),z+q-.16,z+q+.16,0xefe4c8,WALL,.35,base=z) for q in np.arange(7,h*.93,6.)]; [block(g,B(u-1.16,v-.5,u+1.16,v+.5),z+4,z+h*.95,0xefe4c8,WALL,.35,base=z) for v in(-b+1.1,b-1.1)]
    block(g,B(-a+2.2,-b+.7,a-2.2,b-.7),z+h*scr[0]-.8,z+h*.95,0x24262a,METAL,base=z); block(g,B(-a-.4,-b-.4,a+.4,b+.4),z+h*.955,z+h*.975,col,WALL,.5,base=z); block(g,B(-a+.8,-b+.4,a-.8,b-.4),z+h*.975,z+h,col,WALL,.5,base=z); block(g,B(-a-.3,-b-.3,a+.3,b+.3),z-1,z+3.2,0xb3a88f,WALL,.1,base=z)
    for s in(-1,1): p0,p1=R(-s*(a-2.4),-s*(b-.7)),R(s*(a-2.4),-s*(b-.7)); screen(p0,p1,z+h*scr[0],h*(scr[1]-scr[0]),img); sign(text,p0,p1,z+h*scr[1]+h*.012,(h*th if th else h*.05 if len(text)>9 else h*.055),tc,tc,2.6,font,(w-5.2),.55)
pylon('b_signs',101.2,43,27.4,7.,64,0xd6cbb2,'MANDALAY BAY',0xffe2a0,'show3',0,(.36,.86)); pylon('b_signs',190,1159,29,9.5,76,0x12382b,'MGM',0xffc832,'show4',0,(.36,.76),'wide',th=.15); pylon('b_signs',90,1310,25,6,59,0x2c2b2d,'NEW YORK NEW YORK',0xf4f0e2,'show2'); pylon('b_signs',94,1518,20.5,6,43,0xdad6cc,'PARK MGM',0xffffff,'show5',font='sans'); pylon('b_signs',96,612,14.5,5,31,0xb7ab92,'LUXOR',0xffdf9a,'show1',0,(.48,.84)); pylon('b_signs',-497,-221,33,8.6,56,0xd9c9a3,'MANDALAY BAY',0xffe2a0,'wide1'); pylon('b_signs',-404,1072,22,6.5,31,0x2a2c30,'T-MOBILE ARENA',0xff1a8c,'wide2',font='sans')
def board(x,y,az,w,h,z0,img,col=0x2b2c2e,legs=1):
    """A plain roadside hoarding: steel post, dark frame, a picture on both faces."""
    g=G('b_signs'); z=float(gnd(x,y)); a=math.radians(az); f=np.array([math.sin(a),math.cos(a)]); r=np.array([f[1],-f[0]]); c=np.array([x,y]); O=shapely.geometry.polygon.orient; bx=lambda u0,u1,v0,v1:O(Polygon([tuple(c+r*u0+f*v0),tuple(c+r*u1+f*v0),tuple(c+r*u1+f*v1),tuple(c+r*u0+f*v1)])); [turn(g,[(.42,z-.5),(.42,z+z0+.3)],*(c+r*q),0,0x6a5a4c,METAL,12,k=(.6,.3,0,0),base=z) for q in(np.linspace(-w*.32,w*.32,legs) if legs>1 else (0,))]; block(g,bx(-w/2,w/2,-.6,.6),z+z0,z+z0+h,col,METAL,k=(.5,.2,0,0),base=z); block(g,bx(-w/2,w/2,-1.5,1.5),z+z0-.25,z+z0-.1,0x4a4a48,METAL,base=z)
    for s in(-1,1): p0,p1=c-r*s*(-w/2+.25)+f*s*.62,c+r*s*(-w/2+.25)+f*s*.62; r0=Run(g,p0,p1,z,z); p0,p1=(p0,p1) if r0.n@(f*s)>0 else (p1,p0); screen(p0,p1,z+z0+.25,h-.5,img)
board(182,634,195,15,5.4,8.,'wide1'); board(200,652,205,17,6.,7.,'wide2'); board(181.5,520,200,16,5.4,7.,'wide1'); board(109.5,284,190,9.6,6.2,5.4,'show5',0xcbbfa6,2)
g=G('b_signs'); [turn(g,[(.2,-2),(.2,25)],171.5+o,587.3,0,0xd8d8d4,METAL,8,k=(.4,.5,0,0)) for o in(-.5,.5)]; block(g,sbox(166.5,586.7,176.5,587.9),25,28.4,0x4b4e52,METAL,k=(.5,.2,0,0))
# -- SkyVue: two bare columns, abandoned, right across the street
g=G('b_skyvue')
for x,y in((254,157),(249.5,178)):
    z=float(gnd(x,y)); turn(g,[(2.7,z-1),(2.7,z+72)],x,y,0,0xaaa59b,WALL,72,base=z); turn(g,[(2.7,z+72),(.1,z+72.05)],x,y,0,0x9c968c,WALL,48,base=z); [turn(g,[(2.71,z+k),(2.71,z+k+.05)],x,y,0,0x99938a,WALL,72,base=z) for k in np.arange(3.6,72,3.6)]
    for k in np.arange(1.8,72,3.6): a=np.arange(8)*math.pi/4+.2; c_=np.stack([x+2.69*np.cos(a),y+2.69*np.sin(a),np.full(8,z+k)],-1); rod(g,c_-[0,0,.07],c_+[0,0,.07],.13,0x5d5850,WALL,(.5,.5,0,0),5)      # tie holes of the formwork
    turn(g,[(.25,z+72),(.25,z+73.1),(.05,z+73.3)],x,y,0,0xff2a1c,GLOW,8,0,(16,0,0,0))
