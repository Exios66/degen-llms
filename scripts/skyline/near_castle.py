# ruff: noqa: B023, F821, UP031 (a part of build.py: runs there with exec and shares its names; helpers made in a loop are called in the same turn; short number formats and loops stay as they are)
# ---- Excalibur: two white L blocks of 28 storeys whose ends are castle gables, and between them the castle itself, floodlit from its own roofs
EXW=0xe8e1d2; EXT=0xe2d8c0; EX=dict(wall=EXW,trim=0xf5f1e8,glass=0x262b30,bay=3.62,storey=2.6,fw=.40,fh=.60,sill=.2,deep=.55,metal=.15,lit=.20,blind=.5,npane=1,arch=1,flood=.30,ledge=1,mull=0,frame=0xd8d2c4)
RD=0xc01e1c; BL=0x1f63b8; GD=0xc9a545; WH=0xf3efe6; BULB=0xfff2dc
def lathe(g,x,y,prof,tint,mat=WALL,n=28,fl=(.5,.5),k=(.5,.5,0,0),base=0,a0=0.):
    """Turned shape whose floodlight runs from fl[0] at the foot to fl[1] at the top."""
    m=len(prof)-1
    for i in range(m): turn(g,prof[i:i+2],x,y,0,tint,mat,n,fl[0]+(fl[1]-fl[0])*(i+.5)/m,k,base,a0=a0,a1=a0+2*math.pi)
def merlons(g,p,z,h,w,tint,flood,base,gap=None,th=.5):
    gap=gap or w
    for a,b in edges(p):
        r=Run(g,a,b,z,base); n=max(1,int(r.L/(w+gap))); u=(A_(n)+.5)*r.L/n-w/2; r.bar(u,u+w,0,h,-th,0,WALL,(*hexc(tint),flood),under=False); r.front(0,r.L,0,.02,0,WALL,(*hexc(tint),flood))
        c=[r.pt(u+w,0,-th),r.pt(u,0,-th),r.pt(u,h,-th),r.pt(u+w,h,-th)]; r.put(c,WALL,(*hexc(tint),flood),(.5,.5,0,0),(.4,.3,.5,0),None)
def ringpts(x,y,r,n,a0=0.): a=a0+2*math.pi*np.arange(n)/n; return np.stack([x+r*np.cos(a),y+r*np.sin(a)],-1),a
def bulbs(g,x,y,prof,ribs=8,step=1.9,e=7.):
    """White lamps in rows up the ribs of a cone."""
    P=np.array(prof,float); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; s=np.arange(.5,L[-1]-1.,step); r=np.interp(s,L,P[:,0])+.07; z=np.interp(s,L,P[:,1]); a=2*math.pi*np.arange(ribs)/ribs; A,I=[q.ravel() for q in np.meshgrid(a,np.arange(len(s)))]; c=np.stack([x+r[I]*np.cos(A),y+r[I]*np.sin(A),z[I]],-1); w=.075
    n=np.stack([np.cos(A),np.sin(A),np.full(len(A),.35)],-1); u=np.stack([-np.sin(A),np.cos(A),np.zeros(len(A))],-1); v=np.cross(n,u); g.add(np.stack([c-u*w-v*w,c+u*w-v*w,c+u*w+v*w,c-u*w+v*w],1),GLOW,0xffffff,(e,0,0,0))
def finial(g,x,y,z,s=1.): turn(g,[(.16*s,0),(.42*s,.5*s),(.16*s,1.*s),(.10*s,1.5*s),(.30*s,1.8*s),(.08*s,2.1*s),(.02,3.*s)],x,y,z,GD,METAL,8,.9,(.3,.7,0,0),z); rod(g,[(x-.6*s,y,z+1.75*s),(x,y-.6*s,z+1.75*s)],[(x+.6*s,y,z+1.75*s),(x,y+.6*s,z+1.75*s)],.16*s,GD,METAL,(.3,.7,0,0))
def coneroof(g,x,y,z,r,t,col,n=32,bell=1.,ribs=10,fl=(2.0,.75)):
    """A tall cone with a swept foot, its sheets, bulbs and gilt finial."""
    H=t-z-2.2; P=[(r,z),(r*.80,z+H*.07*bell),(r*.62,z+H*.18*bell),(r*.45,z+H*.38),(r*.30,z+H*.58),(r*.15,z+H*.80),(.14,z+H)]; lathe(g,x,y,P,col,METAL,n,fl,(.42,.12,0,0),z-2); lathe(g,x,y,[(np.interp(z+H*.86,[p[1] for p in P],[p[0] for p in P])+.05,z+H*.86),(.18,z+H+.05)],GD,METAL,16,(.9,.9),(.3,.7,0,0),z)
    for q in(.22,.40,.58,.74): rr=np.interp(z+H*q,[p[1] for p in P],[p[0] for p in P])+.03; turn(g,[(rr+.05,z+H*q),(rr,z+H*q+.16)],x,y,0,int(col) if col!=GD else 0x8a6c22,METAL,n,.4,(.5,.1,0,0),z)
    if ribs: bulbs(g,x,y,P[:-1],ribs)
    finial(g,x,y,z+H,min(1.,H/14)); return P
def corbelhead(g,x,y,zt,rs,rr,h,B,f,n=16,open_=False):
    """The flared head under a roof: a rim, and slim ribs that spring from the shaft and meet in arches under it."""
    s=np.linspace(0,1,7); prof=[(rs+(rr-rs)*q**2.1,zt-h+(h-1.1)*q) for q in s]; lathe(g,x,y,prof,0xd9d2c2,WALL,32,(f*1.3,f*.55),base=B); lathe(g,x,y,[(rr,zt-1.1),(rr+.28,zt-1.1),(rr+.28,zt-.1),(rr-.3,zt)],WH,WALL,36,(f*1.2,f*1.2),base=B); turn(g,[(rr-.3,zt),(.1,zt+.02)],x,y,0,0xb5afa2,WALL,24,.3,base=B)
    for a in 2*math.pi*np.arange(n)/n:
        c,s_=math.cos(a),math.sin(a); t=np.array([-s_,c]); o=.42; w=.24
        for (r0,z0),(r1,z1) in zip(prof,prof[1:], strict=False):
            q=lambda r,z,u,e:(x+(r+e)*c+t[0]*u,y+(r+e)*s_+t[1]*u,z); g.add(np.array([[q(r0,z0,-w,o),q(r0,z0,w,o),q(r1,z1,w,o),q(r1,z1,-w,o)],[q(r0,z0,w,o),q(r0,z0,w,0),q(r1,z1,w,0),q(r1,z1,w,o)],[q(r0,z0,-w,0),q(r0,z0,-w,o),q(r1,z1,-w,o),q(r1,z1,-w,0)]]),WALL,(*hexc(WH),f*1.1))
def battle(g,x,y,z,r,B,f,h=3.,n=None,drop=2.6,arches=10,rs=None):
    """A crenellated head on round-arched corbels. z is the walk behind the merlons."""
    rs=rs or r-1.; n=n or max(8,int(2*math.pi*r/2.9)); lathe(g,x,y,[(rs,z-drop),(rs+.2,z-drop*.9),(r-.25,z-drop*.35),(r,z-drop*.35),(r,z+h*.42),(r-.6,z+h*.42),(r-.6,z)],WH,WALL,36,(f*.7,f),base=B); turn(g,[(r-.6,z),(.1,z+.02)],x,y,0,0xa9a397,WALL,24,.2,base=B)
    for i in range(n): a=2*math.pi*(i+.5)/n; block(g,affinity.translate(ring_box(0,0,.62,2*math.pi*r/n*.56,math.degrees(a)),x+(r-.3)*math.cos(a),y+(r-.3)*math.sin(a)),z+h*.42,z+h,WH,flood=f,base=B)
    for i in range(arches): a=2*math.pi*i/arches; w=2*math.pi*r/arches*.24; [block(g,affinity.translate(ring_box(0,0,r-rs+e,w*k_,math.degrees(a)),x+(rs+(r-rs+e)/2-.1)*math.cos(a),y+(rs+(r-rs+e)/2-.1)*math.sin(a)),z-drop-d1,z-drop*.35,WH,flood=f*.9,base=B) for e,k_,d1 in((0.,1.,0.),(-.55*(r-rs),1.,.8))]
def slits(g,x,y,r,z0,z1,n,m,seed,B,f,h=1.9,w=.9,lit=.45,a0=.2):
    for j in range(m):
        for i in range(n):
            a=2*math.pi*(i+(j%2)*.5)/n+a0; z=z0+(z1-z0)*(j+.5)/m; c=np.array([x+(r+.02)*math.cos(a),y+(r+.02)*math.sin(a)]); t=np.array([-math.sin(a),math.cos(a)]); R_=Run(g,c-t*w/2,c+t*w/2,z,B); R_.front(-.22,w+.22,-.22,h+.3,.05,WALL,(*hexc(EXT),f)); R_.front(0,w,0,h,.08,PANE,hexc(0x23262b),(random.Random(seed*31+i*7+j).random(),.5,lit,.1),(w/10,h/10,.4,.2),np.array([[(0,0),(w,0),(w,h),(0,h)]]))
def ogive(r,u,w,v0,h,o,mat,tint,k=(.5,.5,0,0),k2=(.4,.3,.5,.0),n=6):
    """A pointed arch field on a wall, w wide and h high."""
    q=np.linspace(0,1,n+1); hs=h-w*.9; [(-w/2,v0)]+[(-w/2*math.cos(a*math.pi/3)*1.+(1-1)*0-(w/2)*(math.cos(0)-1)*0,0) for a in ()]
    arc=[(-w/2+w*(1-math.cos(a*math.pi/3)),v0+hs+w*math.sin(a*math.pi/3)*1.04) for a in q]; P=[(-w/2,v0)]+arc; 
    for (a0,b0),(a1,b1) in zip(P,P[1:], strict=False):
        for s in(1,-1):
            c_=[r.pt(u+s*a0,b0,o),r.pt(u,b0,o),r.pt(u,b1,o),r.pt(u+s*a1,b1,o)]; r.put(c_ if s>0 else c_[::-1],mat,tint,k,k2,np.array([[(a0+w/2,b0-v0),(w/2,b0-v0),(w/2,b1-v0),(a1+w/2,b1-v0)]]))
def quoins(r,u,v0,v1,o,side):
    j=A_(int((v1-v0)/1.25)); w=np.where(j%2==0,1.15,.7); a=u if side>0 else u-w; r.bar(np.broadcast_to(a,j.shape) if side>0 else a,(u+w) if side>0 else np.full(j.shape,u),v0+j*1.25,v0+j*1.25+.62,o,o+.10,WALL,(*hexc(0xd9c9a4),.3))
def mansard(g,p,z0,z1,inset,B):
    """Blue sheet-metal cap with standing seams, a rail and lamps at the corners."""
    q=p.buffer(-inset,join_style=2); a_=list(rings(p))[0]; x0,y0=p.centroid.coords[0]; k=(math.sqrt(q.area/p.area)); f=lambda c:(x0+(c[0]-x0)*k,y0+(c[1]-y0)*k)
    block(g,p.buffer(.25,join_style=2),z0-.5,z0,BL,METAL,.7,(.62,0,0,0),base=z0-2)
    for a,b in a_:
        A0,B0=np.array([*a,z0]),np.array([*b,z0]); A1,B1=np.array([*f(a),z1]),np.array([*f(b),z1]); g.add(np.array([[A0,B0,B1,A1]]),METAL,(*hexc(BL),.75),(.62,.0,0,0)); n=max(2,int(math.dist(a,b)/.9)); t=np.linspace(0,1,n+1)[:,None]; rod(g,A0+(B0-A0)*t,A1+(B1-A1)*t,.13,np.array([*hexc(0x1f5aa0),.7]),METAL,(.45,.12,0,0)); rod(g,[A1+[0,0,.9],A1],[B1+[0,0,.9],A1+[0,0,.95]],.10,0x2b2f36)
        for e,q_ in((26.,.22),): ball(g,A1[0],A1[1],z1+.3,q_,q_,q_,0xffffff,GLOW,6,4,k=(e,0,0,0))
    cap(g,Polygon([f(a) for a,_ in a_]),z1,METAL,0x24486e)
def redcone(g,x,y,z0,B,r=1.55,h=8.6,ztop=None,square=0,ang=0.,foot=22.):
    """The slim turret on a corner of the blocks: a stack of drums, battlements, a red hat."""
    zt=ztop or 74.; n=4 if square else 16; q=math.sqrt(2) if square else 1.; a0=math.pi/4+ang if square else 0.
    zs=np.linspace(foot,zt,9); 
    for i,(a,b) in enumerate(zip(zs,zs[1:], strict=False)): e=(.0 if not square else (4-i//2)*.12); lathe(g,x,y,[((r+e)*q,a),((r+e)*q,b-.35),((r+e+.16)*q,b-.35),((r+e+.16)*q,b)],EXW,WALL,n,(.32,.32),base=B,a0=a0)
    lathe(g,x,y,[((r+.1)*q,zt),((r+.5)*q,zt+.9),((r+.5)*q,zt+2.6),((r+.1)*q,zt+2.6)],EXW,WALL,n,(.4,.4),base=B,a0=a0); lathe(g,x,y,[((r+.55)*q,zt+2.6),((r*.62)*q,zt+2.6+h*.33),((r*.3)*q,zt+2.6+h*.66),(.05,zt+2.6+h)],RD,METAL,n,(.8,.5),(.45,.1,0,0),zt,a0=a0); finial(g,x,y,zt+2.4+h,.5)
def gable(key,cx,cy,az,w,cap_,flip=1):
    """The windowless end of a block: a buttress bay under corbel arches and a blue mansard, a round turret at one corner, a square one at the other."""
    g=G('b_excalibur_blocks'); B=-5.7; n=np.array([math.sin(math.radians(az)),math.cos(math.radians(az))]); t=np.array([-n[1],n[0]]); c=np.array([cx,cy]); at=lambda u,o:tuple(c+t*u+n*o); O=shapely.geometry.polygon.orient; box_=lambda u0,u1,o0,o1:O(Polygon([at(u0,o0),at(u1,o0),at(u1,o1),at(u0,o1)])); fl=.32; wb=4.9
    block(g,box_(-w/2,w/2,-2,.7),-4.4,71.4,EXW,flood=fl,base=B)                     # the plain end wall itself
    block(g,box_(-w/2-.3,w/2+.3,-2,1.6),-4.4,22.6,EXW,flood=fl,base=B); merlons(g,box_(-w/2-.3,w/2+.3,-2,1.6),22.6,1.3,1.3,EXW,fl,B)
    block(g,box_(-wb,wb,-1,2.6),22,61.5,EXW,flood=fl,base=B); r=Run(g,at(-wb,2.6),at(wb,2.6),0,B); r=Run(g,at(wb,2.6),at(-wb,2.6),0,B) if r.n@n<0 else r
    quoins(r,0.,24.,61.,0.,1); quoins(r,r.L,24.,61.,0.,-1)
    for i,(z0,z1,o) in enumerate(((60.,61.8,3.0),(61.8,64.,3.7),(64.,67.4,4.4))): block(g,box_(-wb-.3-.45*i,wb+.3+.45*i,-1,o-.55),z0,z1,EXW,flood=fl,base=B)
    rr=Run(g,at(-wb-1.2,4.4),at(wb+1.2,4.4),0,B); rr=Run(g,at(wb+1.2,4.4),at(-wb-1.2,4.4),0,B) if rr.n@n<0 else rr
    for u in(np.arange(4)*(rr.L/3)): u=float(np.clip(u,.5,rr.L-.5)); rr.bar(u-.42,u+.42,60.2,67.4,-1.4,.0,WALL,(*hexc(EXT),fl))
    for i in range(3): ogive(rr,(i+.5)*rr.L/3,rr.L/3-1.,60.8,5.6,-.50,WALL,(*hexc(0xcdbf9f),fl*.7))
    top=box_(-wb-1.2,wb+1.2,-3.,4.4); block(g,top,67.4,72.6,EXW,flood=fl,base=B); merlons(g,top,72.6,1.5,1.4,EXW,fl*1.1,B)
    m=np.array(cap_)-c; o0=m@n; mansard(g,box_(-wb+.2,wb-.2,min(o0,-2.)-3.6,2.6),72.4,80.6,1.5,B)
    for u in(-w/2+3.,w/2-3.): r2=Run(g,at(u-.4,.7),at(u+.4,.7),0,B); r2=Run(g,at(u+.4,.7),at(u-.4,.7),0,B) if r2.n@n<0 else r2; v=np.arange(26,66,5.2); r2.front(0,.8,v,v+1.5,.05,PANE,hexc(0x1d2024),(.4,.5,.3,.1),(.08,.15,.5,.4))
    redcone(g,*at(flip*(w/2-.2),.6),0,B,1.6,8.8); redcone(g,*at(-flip*(w/2-1.4),.2),0,B,1.75,5.6,72.,1,-math.radians(az))
for key in('excalibur_north_tower','excalibur_south_tower'):
    p=clean(outline(key),.6); g=G('b_excalibur_blocks'); zone(p,8); z0=-4.4; za=22.4; zt=68.2; base=-5.7; zone(p.buffer(4.5),17)
    walls(g,p,z0,base,lambda r:punched(r,0,round((za-z0)/3.8),{**EX,'storey':(za-z0)/round((za-z0)/3.8),'arch':0,'fw':.34,'fh':.5,'deep':.3})); cornice(p,za-.3,.7,.45,g,0xf5f1e8,.3,base)
    def slab(r):
        punched(r,0,17,{**EX,'storey':(zt-za-.4)/17}); nb=max(1,round(r.L/EX['bay'])); bw=r.L/nb; sh=(zt-za-.4)/17; I,J=[q.ravel() for q in np.meshgrid(A_(nb),A_(17))]; u=I*bw+bw/2; v=J*sh+.2*sh+.6*sh
        if r.L>8:          # every window has a pointed hood that throws a slanting shadow
            for s in(-1,1): c=[r.pt(u+s*1.05,v-.35,0.),r.pt(u,v+.55,0.),r.pt(u,v+.55,.55),r.pt(u+s*1.05,v-.35,.28)]; r.put(c if s>0 else c[::-1],WALL,(*hexc(0xf5f1e8),.3),(.5,.5,0,0),(.4,.3,.5,0),None); c=[r.pt(u+s*1.05,v-.52,0.),r.pt(u,v+.3,0.),r.pt(u,v+.3,.55),r.pt(u+s*1.05,v-.52,.28)]; r.put(c[::-1] if s>0 else c,WALL,(*hexc(EXT),.1),(.5,.5,0,0),(.4,.3,.5,0),None)
    walls(g,p,za+.4,base,slab); cornice(p,zt-.2,.8,.7,g,0xf5f1e8,.3,base); q=p.buffer(.35,join_style=2)
    walls(g,q,zt+.6,base,lambda r:plain(r,0,3.3,dict(wall=EXW,flood=.35,trim=0xf5f1e8))); cap(g,p,71.); merlons(g,q,zt+3.9,1.7,1.5,EXW,.35,base); kit(g,p.buffer(-3),71.,14,3)
for a in(('s',2.5,833.5,0,21,(4,834),1),('s',4.,743.,180,20,(9,749),1),('s',-4.5,737.,90,20,(-9,731),-1),('s',-98.5,737.,270,22,(-94.5,742.5),1),('n',-75.,910.,90,22,(-74.5,910.5),1),('n',-166.5,911.,270,20,(-160,915.5),-1),('n',-172.,905.5,0,20,(-177,897.5),1),('n',-171.,801.,180,21,(-165,812),1)): gable(*a)
for key,f in(('excalibur_south_tower',180),('excalibur_south_tower',90),('excalibur_north_tower',0),('excalibur_north_tower',270)):
    e=longest(clean(outline(key),.6),f,30); sign('EXCALIBUR',*e,61.5,4.6,0xc33a2e,0xff5a3c,2.4,'deja',40,.75,gap=1.1).name='b_excalibur_blocks.s%s%d'%(key[10],f) if e else None
# -- the castle. Places and tops from the scan, colours and shapes from the photograph out of the north-east; the far group is the near one turned round
CB=-5.7; CF_=1.25
def octo(x,y,r,z0,z1,g,f=1.1,ang=0.,n=8,merl=1): p=Polygon([(x+r*math.cos(a),y+r*math.sin(a)) for a in ang+2*math.pi*(np.arange(n)+.5)/n]); block(g,p,z0,z1,WH,flood=f,base=z0-3); cornice(p,z1-1.,.6,.3,g,0xf5f1e8,f,z0); merl and merlons(g,p.buffer(.3,join_style=2),z1,1.4,1.2,WH,f,z0); return p
def castle(x,y,kind,top,col,seed):
    g=G('b_castle'); B=CB; f=CF_
    if kind=='K':          # the highest: slim shaft, trumpet head, tall cone
        octo(x,y,6.3,8,33,g,f*.9); lathe(g,x,y,[(4.6,33),(4.4,50)],WH,WALL,28,(f*1.6,f),base=28); slits(g,x,y,4.5,35,48,6,2,seed,B,f); corbelhead(g,x,y,55.4,4.1,6.6,6.,46,f); coneroof(g,x,y,55.4,6.0,top,col)
    if kind=='B':          # gilt needle over a small panelled drum
        octo(x,y,6.2,8,38,g,f*.9); slits(g,x,y,6.0,14,36,8,3,seed,B,f); lathe(g,x,y,[(4.6,38),(4.6,42)],WH,WALL,28,(f*1.6,f*1.3),base=34); battle(g,x,y,43.5,5.7,36,f,2.4); lathe(g,x,y,[(3.4,43.6),(3.4,49.4)],WH,WALL,24,(f*1.7,f),base=42); slits(g,x,y,3.45,44.6,48.2,8,1,seed,B,f,2.2,1.1); corbelhead(g,x,y,51.6,3.3,3.9,1.8,44,f,12); coneroof(g,x,y,51.6,3.35,top,col,8,ribs=8)
        q,_=ringpts(x,y,3.8,4,.4); [finial(g,*c,51.6,1.1) for c in q]
    if kind=='A':          # low red hat over an open belvedere on a double trumpet
        lathe(g,x,y,[(4.6,6),(4.4,40)],WH,WALL,28,(f,f*.8),base=B); slits(g,x,y,4.5,14,38,6,3,seed,B,f); corbelhead(g,x,y,47.,4.2,6.0,6.5,38,f); lathe(g,x,y,[(3.5,47),(3.5,51.6)],0xd9cba8,WALL,20,(f*1.8,f),base=45); 
        for a in 2*math.pi*np.arange(8)/8: c=np.array([x+3.55*math.cos(a),y+3.55*math.sin(a)]); t=np.array([-math.sin(a),math.cos(a)]); R_=Run(g,c-t*.8,c+t*.8,47.4,B); ogive(R_,.8,1.6,0,3.8,.05,PANE,hexc(0x2a2a2c),(.3,.5,1.,.1),(.16,.38,.4,.0))
        corbelhead(g,x,y,54.4,3.7,6.1,3.4,46,f,14); coneroof(g,x,y,54.4,5.7,top+1.8,col,20,bell=1.6,ribs=10)
    if kind=='D':          # the broad blue bells on their fluted trumpets
        octo(x,y,6.6,6,20.5,g,f); lathe(g,x,y,[(5.6,20.5),(5.4,26)],WH,WALL,28,(f*1.6,f*1.2),base=18); slits(g,x,y,5.5,21.4,25.4,8,1,seed,B,f); corbelhead(g,x,y,32.4,5.3,8.3,6.4,20,f*1.1,20); coneroof(g,x,y,32.4,7.5,top+.6,col,36,ribs=12)
    if kind=='H':          # the red witch's hat over a white lantern room
        p=octo(x,y,5.4,8,25.6,g,f*1.2,merl=0)
        for a,b in edges(p): R_=Run(g,a,b,17.6,B); ogive(R_,R_.L/2,2.6,0,5.4,.06,PANE,hexc(0x1c2230),(.6,.5,.4,.3),(.26,.5,.4,.0)); R_.bar(R_.L/2-1.7,R_.L/2+1.7,-.5,-.1,0,.3,WALL,(*hexc(EXT),f))
        coneroof(g,x,y,25.6,6.6,top+1.6,col,8,bell=1.5,ribs=0); P=ringpts(x,y,6.3,16)[0]; [ball(g,*c,25.7,.16,.16,.16,0xffffff,GLOW,6,4,k=(18.,0,0,0)) for c in P]
    if kind=='E':          # small tower with battlements and a little hat
        lathe(g,x,y,[(4.6,-4),(4.4,22)],WH,WALL,28,(f*.9,f*.7),base=B); slits(g,x,y,4.5,6,20,6,2,seed,B,f); battle(g,x,y,25.,5.8,14,f); coneroof(g,x,y,26.2,2.9,top,col,8,ribs=0)
    if kind=='F':          # the great round corner towers: raking buttresses, a deep battlemented head, red hat with a white dormer
        c0=0xd3c6ba; f2=.24; lathe(g,x,y,[(4.0,-6),(3.75,12.4)],c0,WALL,36,(f2,f2*.8),base=B); battle(g,x,y,15.2,5.05,B,f2,3.3,10,5.2,8,3.7); lathe(g,x,y,[(6.9,-7),(6.9,-5.0),(6.3,-5.0)],c0,WALL,36,(f2,f2),base=B)
        for a in 2*math.pi*np.arange(8)/8:         # buttresses
            c,s=math.cos(a),math.sin(a); t=np.array([-s,c]); q=lambda r,u,z:(x+r*c+t[0]*u,y+r*s+t[1]*u,z); w=.62; P=[(3.6,-5.4),(6.1,-5.4),(5.6,-3.),(4.3,2.8),(3.7,3.4)]; g.add(np.array([[q(a_[0],-w*.8,a_[1]),q(a_[0],w*.8,a_[1]),q(b_[0],w*.8,b_[1]),q(b_[0],-w*.8,b_[1])] for a_,b_ in zip(P[1:],P[2:], strict=False)]),WALL,(*hexc(c0),f2)); [g.add(np.array([[q(3.6,o*w*.8,-5.4),q(6.1,o*w*.8,-5.4),q(5.6,o*w*.8,-3.),q(4.3,o*w*.8,2.8)],[q(3.6,o*w*.8,-5.4),q(4.3,o*w*.8,2.8),q(3.7,o*w*.8,3.4),q(3.6,o*w*.8,3.4)]])[:,::(-o)],WALL,(*hexc(c0),f2)) for o in(-1,1)]
        lathe(g,x,y,[(3.1,15.3),(3.1,17.4)],WH,WALL,8,(1.2,1.2),base=14); coneroof(g,x,y,17.4,3.3,top+1.2,col,8,bell=1.2,ribs=0,fl=(1.1,.7))
        a=math.radians(40); c=np.array([x+2.5*math.cos(a),y+2.5*math.sin(a)]); t=np.array([-math.sin(a),math.cos(a)]); R_=Run(g,c-t*.75,c+t*.75,17.2,14); R_.front(0,1.5,0,2.6,.2,WALL,(*hexc(WH),1.2)); ogive(R_,.75,.8,.5,1.6,.24,PANE,hexc(0x1c1c20),(.2,.5,1.,.1),(.08,.16,.4,.0)); g.add(np.array([[R_.pt(-.15,2.5,.25),R_.pt(1.65,2.5,.25),R_.pt(.75,3.9,.25)]]),WALL,(*hexc(WH),1.2))
    if kind=='T':          # square keep tower with tall pointed windows under a round battlemented drum
        for h0,h1,s in((8,31,6.3),(31,33,6.8),(33,42,7.3)): p=affinity.rotate(rect(x,y,2*s,2*s),45); block(g,p,h0,h1,WH,flood=f*.9,base=h0-4)
        for a,b in edges(p): R_=Run(g,a,b,33.6,B); [ogive(R_,R_.L*q,2.7,0,6.6,.06,PANE,hexc(0x3a4650),(.7,.5,.3,.3),(.27,.66,.4,.0)) or R_.bar(R_.L*q-.06,R_.L*q+.06,0,6,.06,.14,WALL,(*hexc(EXT),f)) for q in(.27,.73)]; [ogive(R_,R_.L*q,4.6,-.5,8.,.03,WALL,(*hexc(EXT),f*.7)) for q in(.27,.73)]; R_.bar(np.array([0,R_.L/2-.5,R_.L-1.]),np.array([1.,R_.L/2+.5,R_.L]),-3.,7.4,0,.4,WALL,(*hexc(WH),f*.9))
        cap(g,p,42.,WALL,WH); merlons(g,p,42.,1.6,1.6,WH,f,38); lathe(g,x,y,[(4.6,42),(4.6,46.4)],WH,WALL,28,(f*1.5,f),base=39); slits(g,x,y,4.65,42.6,46.,8,1,seed,B,f); battle(g,x,y,49.,6.5,40,f,3.6,10,2.8,10)
NE_=[(-21.8,837.6,'T',0,RD),(-13.2,869.2,'D',54.6,BL),(-30.8,856.8,'B',69.2,GD),(-54.2,856.2,'K',78.6,RD),(-27.8,880.2,'H',46.1,RD),(-71.2,857.8,'B',66.4,GD),(-38.8,894.8,'D',54.7,BL),(-70.8,885.2,'A',61.,RD),(24.8,909.2,'F',26.2,RD),(.2,933.2,'F',26.2,RD),(-1.8,882.2,'E',28.2,RD),(-26.2,906.8,'E',28.1,RD),(-59.2,895.2,'E',28.,RD)]
SW_=[(-149.6,808.8,'T',0,RD),(-129.8,754.2,'E',35.7,BL),(-139.2,788.2,'B',66.,GD),(-120.2,770.2,'K',72.,RD),(-139.8,766.8,'H',46.1,RD),(-98.8,786.2,'B',66.5,GD),(-152.2,776.8,'E',35.8,BL),(-100.2,758.2,'A',61.,RD)]
for i,c in enumerate(NE_+SW_): castle(*c,i)
for key in('excalibur_keep_ne','excalibur_keep_sw'):
    p=clean(outline(key),.6); g=G('b_castle'); zone(p,9); walls(g,p,8,2,lambda r:punched(r,0,2,{**EX,'bay':6.,'storey':7.4,'fw':.3,'fh':.6,'lit':.5,'flood':.9,'wall':WH})); cornice(p,22.4,.6,.6,g,0xf5f1e8,.9,2); q=p.buffer(.4,join_style=2); walls(g,q,23.,18,lambda r:plain(r,0,1.1,dict(wall=WH,flood=.9,trim=WH))); merlons(g,q,24.1,1.5,1.5,WH,.9,18); cap(g,p,23.2)
def curtain(a,b,z0,z1,f=.8,arches=3.6,th=1.4,B=CB,win=1):
    """Curtain wall between two towers, blind pointed arches on both faces, battlements on top."""
    g=G('b_castle'); a,b=np.array(a,float),np.array(b,float); u=(b-a)/np.hypot(*(b-a)); n=np.array([-u[1],u[0]])*th/2; p=shapely.geometry.polygon.orient(Polygon([tuple(a+n),tuple(b+n),tuple(b-n),tuple(a-n)])); block(g,p,z0,z1,WH,flood=f,base=z0); merlons(g,p.buffer(.25,join_style=2),z1,1.4,1.4,WH,f,z0)
    for q0,q1 in edges(p):
        r=Run(g,q0,q1,0,z0)
        if r.L<4: continue
        k=max(1,int(r.L/arches)); [ogive(r,(i+.5)*r.L/k,r.L/k-1.1,z1-7.4,6.2,.04,WALL,(*hexc(0xd8ccb0),f*.65)) for i in range(k)]; r.bar(0,r.L,z1-.9,z1-.3,0,.3,WALL,(*hexc(0xf5f1e8),f),ends=False)
P_=lambda i,L=NE_:L[i][:2]
for a,b,z in((0,1,25.),(1,10,21.),(10,8,17.4),(9,11,17.4),(11,6,21.),(6,12,21.),(12,7,22.)): curtain(P_(a),P_(b),6 if z>18 else -5,z)
for a,b,z in((0,6,24.),(6,4,24.),(4,1,24.),(1,7,24.)): curtain(SW_[a][:2],SW_[b][:2],2,z)
# -- the gatehouse toward the Boulevard's corner: one broad flat-pointed opening, its portcullis drawn up, three columns, lamps on the floor inside
def gate():
    g=G('b_castle'); a,b=np.array([.2,933.2]),np.array([24.8,909.2]); L=np.hypot(*(b-a)); u=(b-a)/L; n=np.array([-u[1],u[0]]); n=n if n[0]+n[1]>0 else -n; at=lambda s,o:tuple(a+u*s+n*o); O=shapely.geometry.polygon.orient; bx=lambda s0,s1,o0,o1:O(Polygon([at(s0,o0),at(s1,o0),at(s1,o1),at(s0,o1)])); c1=0xded4c8; f=.26; zone(bx(0,L,-9.5,2.),-30); r=Run(g,at(0,1.),at(L,1.),0,CB); r=Run(g,at(L,1.),at(0,1.),0,CB) if r.n@n<0 else r; s0,s1=8.,28.6; zf=-1.4; flp=r.t@u<0; U=(lambda q:L-q) if flp else (lambda q:q)
    block(g,bx(0,L,-.6,1.),-6.,zf,c1,flood=f,base=CB); block(g,bx(0,s0,-.6,1.),zf,13.2,c1,flood=f,base=CB); block(g,bx(s1,L,-.6,1.),zf,13.2,c1,flood=f,base=CB); block(g,bx(s0,s1,-.6,1.),6.9,13.2,c1,flood=f,base=CB); merlons(g,bx(0,L,-.6,1.3),13.2,1.7,2.2,c1,f,CB,2.); block(g,bx(0,L,-.6,1.3),12.2,13.2,c1,flood=f,base=CB)
    m=(s0+s1)/2          # the flat gable of the arch, in steps of stone
    for i in range(10): q0,q1=s0+(s1-s0)*i/10,s0+(s1-s0)*(i+1)/10; h=lambda s:6.9-2.6*abs(s-m)/(m-s0); A,B_,C_,D_=[r.pt(U(s),v,0.02) for s,v in((q0,h(q0)),(q1,h(q1)),(q1,6.95),(q0,6.95))]; g.add(np.array([[A,B_,C_,D_]] if not flp else [[B_,A,D_,C_]]),WALL,(*hexc(c1),f)); rod(g,[r.pt(U(q0),h(q0),.12)],[r.pt(U(q1),h(q1),.12)],.55,np.array([*hexc(0xf5f1e8),f*1.4]),WALL,(.5,.5,0,0))
    for q in np.arange(s0+1,s1-.5,.95): h=6.9-2.6*abs(q-m)/(m-s0); block(g,bx(q-.22,q+.22,-.5,-.1),h-1.5,h+.3,0xd8c9a8,flood=.9,base=0)
    for i in range(9): ogive(r,L*(i+.5)/9,1.5,8.9,2.6,.03,WALL,(*hexc(0xb7a78e),f*.4))
    for s,e in((s0,1),(s1,-1)): quoins(r,U(s),zf,6.5,0.,-e if not flp else e)
    # inside: a lit hall with its own arcade
    block(g,bx(0,L,-9.5,-8.9),-6,13,0xd9b894,flood=.5,base=-4); cap(g,bx(0,L,-9.5,.9),zf,WALL,0xb89e86); cap(g,bx(0,L,-9.5,-.5),7.4,WALL,0xd9c4a4,down=True)
    ri=Run(g,at(0,-8.85),at(L,-8.85),0,CB); ri=Run(g,at(L,-8.85),at(0,-8.85),0,CB) if ri.n@n<0 else ri; [ogive(ri,L*(i+.5)/6,3.4,zf,5.4,.05,PANE,hexc(0x4a2c18),(.3,.5,1.,.1),(.34,.54,.2,.0)) for i in range(6)]
    for s in(12.5,18.3,24.1): X,Y=at(s,.2); lathe(g,X,Y,[(1.25,-6),(1.25,-4.6),(.62,-4.3),(.6,4.2),(1.2,5.6),(1.2,6.4)],WH,WALL,20,(1.3,.5),base=-5); X,Y=at(s,2.4); ball(g,X,Y,-5.0,.22,.22,.22,0xffffff,GLOW,8,6,k=(60.,1,0,0))
    for s in np.arange(s0+.5,s1,.8): block(g,bx(s-.14,s+.14,.55,.85),zf,zf+1.05,0xe9e1d3,flood=.7,base=CB)
    block(g,bx(s0,s1,.45,.95),zf+1.05,zf+1.25,0xf0e9dc,flood=.7,base=CB)
    for i in range(4): ogive(r,U(s0+(s1-s0)*(i+.5)/4),3.2,-6,3.2,.05,PANE,hexc(0x2a1710),(.3,.5,.5,.1),(.32,.32,.2,.0))
    for k in range(7): x,y=at(3+k*4.8,-4.5); g.add(np.array([[(x-.5,y-.5,7.3),(x-.5,y+.5,7.3),(x+.5,y+.5,7.3),(x+.5,y-.5,7.3)]]),GLOW,0xffd7a4,(9.,0,0,0))
gate()
# -- the round keep at the corner of the Boulevard, with its four little turrets
def cornerkeep(x=90.6,y=958.5):
    g=G('b_castle'); zone(Point(x,y).buffer(11.5),-30); f=.55; lathe(g,x,y,[(11.4,-6),(11.0,12.6)],WH,WALL,8,(f,f*.8),base=-6,a0=math.pi/8); p=Polygon([(x+12.*math.cos(a),y+12.*math.sin(a)) for a in math.pi/8+np.arange(8)*math.pi/4]); lathe(g,x,y,[(11.0,12.6),(12.,14.6),(12.,18.4)],WH,WALL,8,(f,f),base=-6,a0=math.pi/8); cap(g,p,17.,WALL,0xb5afa2); merlons(g,p,18.4,1.7,1.7,WH,f*1.2,-6)
    for a,b in edges(p): r=Run(g,a,b,0,-6); [r.bar(q-.35,q+.35,10.8,14.6,-1.1,-.02,WALL,(*hexc(WH),f)) for q in np.linspace(.5,r.L-.5,5)]; ogive(r,r.L/2,2.4,1.5,5.2,-.92,PANE,hexc(0x2b3034),(.4,.5,.6,.1),(.24,.52,.4,.0)); r.bar(0,r.L,-.4,.2,-1.0,-.5,WALL,(*hexc(EXT),f),ends=False)
    for a in math.pi/4*np.array([1,3,5,7])+math.pi/8: X,Y=x+8.6*math.cos(a),y+8.6*math.sin(a); lathe(g,X,Y,[(1.5,17),(1.5,21.6),(1.9,22.2),(1.9,23.4)],WH,WALL,12,(f*1.6,f),base=16); coneroof(g,X,Y,23.4,1.75,30.5,RD,12,ribs=0,fl=(1.,.6))
cornerkeep()
def excsign(x=92.5,y=845.):
    """Excalibur's marquee: stone piers and an arched foot, three pictures, the name between two white turrets."""
    g=G('b_signs'); z=float(gnd(x,y)); zone(sbox(x-13,y-4,x+13,y+4),-30); block(g,sbox(x-11.5,y-2.2,x-3.6,y+2.2),z-1,z+8,0xcfc4ae,flood=.3,base=z); block(g,sbox(x+3.6,y-2.2,x+11.5,y+2.2),z-1,z+8,0xcfc4ae,flood=.3,base=z); block(g,sbox(x-11.5,y-2.2,x+11.5,y+2.2),z+8,z+33.5,0x33302c,METAL,.1,base=z)
    for s in(-1,1):
        r=Run(g,(x-s*11.5,y-s*2.2),(x+s*11.5,y-s*2.2),z,z); r.front(np.array([0.]),np.array([r.L]),8.,33.5,.02,METAL,0x2b2926)
        for _i,(v0,h,im) in enumerate(((9.2,6.4,'show2'),(16.2,4.6,'wide1'),(21.4,11.6,'show4'))): screen(r.pt(1.4,0,.1),r.pt(r.L-1.4,0,.1),z+v0,h,im)
        r.bar(-.8,r.L+.8,33.4,38.6,-.4,1.,METAL,(*hexc(0x4a1614),.8),(.5,.1,0,0)); sign('EXCALIBUR',r.pt(0,0,0),r.pt(r.L,0,0),z+34.3,3.4,0xe8d9ae,0xffc65a,4.,'deja',21,1.25,.35,gap=1.05); led(r,-.8,r.L+.8,33.1,33.4,1.02,0xff3524,6.,1.); led(r,-.8,r.L+.8,38.6,38.9,1.02,0xff3524,6.,1.)
    for s in(-1,1): X=x+s*10.2; lathe(g,X,y,[(1.5,z+33),(1.5,z+40),(2.,z+40.6),(2.,z+42)],WH,WALL,12,(.9,.6),base=z+32); coneroof(g,X,y,z+42,1.9,z+49.5,0xf0ece2,12,ribs=0,fl=(1.,.6))
excsign()
for q in(sbox(-16,888,4,928),sbox(-150,745,-90,800)): ZONE.append((q,17.))

# cypresses along the wall under the keep, where the scan has them, and the low red tile roofs over the plinth of the southern block
def cypress(x,y,z,h,s):
    g=G('b_castle_trees'); r_=np.random.default_rng(s); n,m=14,16; th=np.linspace(0,2*math.pi,n+1); q=np.linspace(0,1,m+1); R=np.interp(q,[0,.06,.25,.6,.88,1],[.25,.75,1.,.8,.34,.02])*h*.085; R=R[:,None]*(1+r_.normal(0,.10,(m+1,n+1))); R[:,-1]=R[:,0]; T_,Q=np.meshgrid(th+s,q); P=np.stack([x+R*np.cos(T_),y+R*np.sin(T_),z+.3+(h-.3)*Q],-1); a=np.stack([P[:-1,:-1],P[:-1,1:],P[1:,1:],P[1:,:-1]],2).reshape(-1,4,3); tr=np.concatenate([a[:,[0,1,2]],a[:,[0,2,3]]]); k=r_.uniform(.6,1.25,(len(tr),1)); g.add(tr,WALL,np.c_[np.array([[*hexc(0x25381f)]])*k,np.full(len(tr),.05)])
CYP=[(7.9,890.2,13.7),(12.8,893.7,14.7),(17.8,899.4,13.1),(21.2,901.4,12.6),(24.,898.6,14.5),(26.8,895.8,13.4),(28.9,893.7,12.8),(31.8,890.9,14.4)]
[cypress(x,y,float(gnd(x,y))+.1,h,i) for i,(x,y,h) in enumerate(CYP)]
NOTREE=[(x,y,1.4) for x,y,_ in CYP]+[(25.4,903.6,3.),(19.1,921.7,3),(22.6,925.2,3),(28.9,931.6,3),(35.2,937.8,3),(38.,941.4,3),(70.2,918.2,3)]
CN['trees_scan']=np.array([t for t in np.asarray(CN['trees_scan']).tolist() if all(math.hypot(t[0]-x,t[1]-y)>r for x,y,r in NOTREE)]); CN['trees_scan'][np.hypot(CN['trees_scan'][:,0]-54.8,CN['trees_scan'][:,1]-927.4)<2,3]=7.
def redroof(x,y,az,w=4.2):
    g=G('b_excalibur_blocks'); at=frame_(x,y,az); O=shapely.geometry.polygon.orient; p=O(Polygon([at(-.5,-w/2),at(-.5,w/2),at(2.,w/2),at(2.,-w/2)])); block(g,p,9.,21.6,EXW,flood=.3,base=-5.7); merlons(g,p,21.6,1.1,1.,EXW,.3,-5.7); q=[(*at(-.6,-w/2-.2),22.6),(*at(-.6,w/2+.2),22.6),(*at(2.3,w/2+.2),22.6),(*at(2.3,-w/2-.2),22.6)]; t=(*at(.6,0),27.); g.add(np.array([[q[i],q[(i+1)%4],t] for i in range(4)])[:,::-1],METAL,(*hexc(RD),.6),(.45,.1,0,0)); g.add(np.array([[q[i],q[(i+1)%4],t] for i in range(4)]),METAL,(*hexc(RD),.6),(.45,.1,0,0))
def frame_(x,y,az): a=math.radians(az); f=np.array([math.sin(a),math.cos(a)]); r=np.array([f[1],-f[0]]); return lambda u,v:(x+f[0]*u+r[0]*v,y+f[1]*u+r[1]*v)
[redroof(14.3,y,90) for y in(757,771,785,799,813)]
# -- the walkway wall of photograph 02, where the footbridge from New York-New York comes down to the castle: battlements, turrets on corbels, a flat-pointed opening onto the lit walk
def walkwall(x=66.4,y=945.7,brg=345.2):
    g=G('b_walkwall'); a=math.radians(brg); f=np.array([math.sin(a),math.cos(a)]); r=np.array([f[1],-f[0]]); at=lambda u,d:np.array([x,y])+f*d+r*u; O=shapely.geometry.polygon.orient; bx=lambda u0,u1,d0,d1:O(Polygon([tuple(at(u0,d0)),tuple(at(u1,d0)),tuple(at(u1,d1)),tuple(at(u0,d1))])); zone(O(Polygon([tuple(at(*q)) for q in((-10,3),(9,3),(15,14),(15,24.5),(-11,24.5))])),-30)
    ST=0xcfc8bc; WARM=0xeed8b8; fl=.075; z0=-6.; B0=-6.; D0,D1=17.,17.7; TOP=9.15
    def wall(u0,u1,uo0,uo1,apex,sh,sill,d0,d1,f0,f1,t):          # a wall with a flat-pointed hole, both faces and the reveal
        um=(uo0+uo1)/2; P=lambda u,z,d:np.array([*at(u,d),z]); prof=[(uo0,sh),(um,apex),(uo1,sh)]
        for d,s,k in((d0,1,f0),(d1,-1,f1)):
            q=[[(u0,z0),(uo0,z0),(uo0,TOP),(u0,TOP)],[(uo1,z0),(u1,z0),(u1,TOP),(uo1,TOP)],[(uo0,z0),(uo1,z0),(uo1,sill),(uo0,sill)]]+[[a_,b_,(b_[0],TOP),(a_[0],TOP)] for a_,b_ in zip(prof,prof[1:], strict=False)]
            g.add(np.array([[P(*c,d) for c in(v if s>0 else v[::-1])] for v in q]),WALL,(*hexc(t),k),(.5,.5,.62,0))
        ring=[(uo0,sill),(uo0,sh),(um,apex),(uo1,sh),(uo1,sill),(uo0,sill)]; g.add(np.array([[P(*a_,d0),P(*b_,d0),P(*b_,d1),P(*a_,d1)] for a_,b_ in zip(ring,ring[1:], strict=False)]),WALL,(*hexc(t),f1))
        for a_,b_ in zip(ring[:4],ring[1:4], strict=False):                      # the moulding round it
            v=np.array(b_)-np.array(a_); v=v/np.hypot(*v); n=np.array([-v[1],v[0]])*.34; c=[a_,b_,tuple(np.array(b_)+n),tuple(np.array(a_)+n)]; g.add(np.array([[P(*q,d0-.16) for q in c[::-1]],[P(*a_,d0-.16),P(*b_,d0-.16),P(*b_,d0),P(*a_,d0)],[P(*c[3],d0),P(*c[2],d0),P(*c[2],d0-.16),P(*c[3],d0-.16)]]),WALL,(*hexc(0xd8d1c4),f0*1.1))
        for s,uo in((-1,uo0),(1,uo1)):                               # long and short stones beside it, stepped courses over it
            for i in range(5): w=.95 if i%2 else .55; block(g,bx(*sorted((uo+s*.36,uo+s*(.36+w))),d0-.13,d0),sill+i*.42,sill+i*.42+.34,t,flood=f0,base=B0)
        for i,w in enumerate((8.4,6.4,3.6)): block(g,bx(um-w/2,um+w/2,d0-.13,d0),apex+.36+i*.44-(0.35 if i==0 else .2),apex+.36+i*.44+.14,t,flood=f0,base=B0)
    wall(-7.6,2.0,-5.9,1.05,7.55,6.3,4.75,D0,D1,fl,.22,ST); wall(2.0,10.6,3.6,9.4,7.55,6.3,4.75,D0+.4,D1+.4,fl*.7,.20,ST); wall(10.6,16.,11.8,15.2,7.4,6.2,4.75,D0+.8,D1+.8,fl*.6,.18,ST)
    for u0,u1,d in((-7.6,2.,0),(2.,10.6,.4),(10.6,16.,.8)):
        block(g,bx(u0,u1,D0+d-.22,D1+d+.1),TOP-.32,TOP,0xd8d1c4,flood=fl,base=B0); n=round((u1-u0)/1.75); [block(g,bx(u0+(i+.22)*(u1-u0)/n,u0+(i+.78)*(u1-u0)/n,D0+d-.22,D1+d+.1),TOP,TOP+.5,0xd8d1c4,flood=fl,base=B0) for i in range(n)]
        block(g,bx(u0,u1,D0+d-.34,D0+d),4.3,4.6,0xd8d1c4,flood=fl,base=B0); n=round((u1-u0)/.95); [block(g,bx(u0+(i+.2)*(u1-u0)/n,u0+(i+.8)*(u1-u0)/n,D0+d-.3,D0+d-.02),4.6,4.85,0xd8d1c4,flood=fl,base=B0) for i in range(n)]; n=round((u1-u0)/1.15); R=Run(g,at(u0,D0+d-.02),at(u1,D0+d-.02),0,B0); R=Run(g,at(u1,D0+d-.02),at(u0,D0+d-.02),0,B0) if R.n@f>0 else R; [ogive(R,(i+.5)*R.L/n,.92,2.2,1.75,.10,WALL,(*hexc(0xd8d1c4),fl)) or ogive(R,(i+.5)*R.L/n,.66,2.2,1.5,.13,WALL,(*hexc(0x8f8572),fl*.5)) for i in range(n)]
    for u,d,r_ in((2.27,17.,.95),(10.6,17.8,.95)): c=at(u,d); lathe(g,*c,[(r_*.78,z0),(r_*.78,TOP-.5)],ST,WALL,20,(fl,fl),base=B0); battle(g,*c,TOP+.25,r_*1.12,B0,fl*.9,h=.85,n=8,drop=1.1,arches=8,rs=r_*.78)
    # the bigger tower at the near end, square with canted corners, arches under a battlement
    c=at(-5.9,8.6); cant=lambda h_,k_:O(Polygon([tuple(c+f*v+r*u) for u,v in((-h_,-h_+k_),(-h_+k_,-h_),(h_-k_,-h_),(h_,-h_+k_),(h_,h_-k_),(h_-k_,h_),(-h_+k_,h_),(-h_,h_-k_))])); shaft,head=cant(1.95,.5),cant(2.4,.62)
    block(g,shaft,z0,9.,ST,flood=fl,base=B0); block(g,head,9.,10.9,ST,flood=fl,base=B0); block(g,cant(2.52,.66),10.55,10.9,0xd8d1c4,flood=fl,base=B0); merlons(g,head,10.9,1.05,.78,ST,fl,B0,.62,.45)
    for a_,b_ in edges(head):           # pointed arches carry the head
        Q=Run(g,np.array(a_),np.array(b_),0,B0); n=max(1,round(Q.L/1.75)); w=Q.L/n
        for i in range(n+1): h_=.16 if 0<i<n else .12; Q.bar(max(0,i*w-h_),min(Q.L,i*w+h_),7.3,9.,-.42,0,WALL,(*hexc(ST),fl))
        [ogive(Q,(i+.5)*w,w*.98,7.65,1.35,-.3,WALL,(*hexc(0x8f8572),fl*.4)) for i in range(n)]
    # behind: the walk itself, its cream walls lit warm, a bench, planting
    block(g,bx(-8,16,D1+.8,22.4),-6.,3.9,0xb9ad98,flood=.25,base=B0); block(g,bx(-8,16,22.4,22.9),-6.,5.6,WARM,flood=.5,base=B0); n=16; [block(g,bx(-8+i*1.5+.3,-8+i*1.5+1.15,22.35,22.95),5.6,5.95,WARM,flood=.4,base=B0) for i in range(n)]; block(g,bx(-1.,2.2,21.4,22.4),3.9,9.1,WARM,flood=.5,base=B0); block(g,bx(7.,9.6,21.4,22.4),3.9,9.1,WARM,flood=.5,base=B0)
    at(-2.4,20.); rod(g,[(*at(-3.1+i*.0,20.+i*.12),4.35) for i in range(5)],[(*at(-1.5,20.+i*.12),4.35) for i in range(5)],.05,0x1c1c1c,METAL); rod(g,[(*at(-3.1,20.6),4.4+i*.11) for i in range(5)],[(*at(-1.5,20.6),4.4+i*.11) for i in range(5)],.05,0x1c1c1c,METAL)
    for L_ in(g.q,g.t): L_[:]=[(*e[:5],np.asarray(e[5])+np.array([0,30.],np.float32)) for e in L_]      # it stands in the garden's dark: a wall counted 30 m up gets hardly any light of the street
walkwall()
