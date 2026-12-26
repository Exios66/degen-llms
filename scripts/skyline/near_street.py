# ruff: noqa: B007, B023, F821, UP031 (a part of build.py: runs there with exec and shares its names; helpers made in a loop are called in the same turn; short number formats and loops stay as they are)
# ---- what stands and is painted on the streets: bays and parked cars, stop lines, signals, bollards, fences, shelters. Places from the open map and the scan
fpts=lambda f,want:[(c,k,g_) for c,k,g_ in feats(f,want)]
# -- bays: the scan's picture tells which way the rows run and where each double row lies
HIGH=((hc>.8)&(hc<2.6)&(bm==0)).astype(np.float32); hp_=gc_-cv2.blur(gc_,(31,31)); FREE=ASPH.buffer(-.35); TREE=np.array([t_[:4] for t_ in CN['trees_scan'] if GBOX[0]<t_[0]<GBOX[1] and GBOX[2]<t_[1]<GBOX[3]]); CAR0=np.asarray(CN['cars_scan']); BAYS=[]; ISLE=[]; bays_=[]; r_=np.random.default_rng(21)
def lot(p,seed,fill=None):
    """Bays 2.75 by 5.5 m in double rows; returns their centres with the way a car stands in them."""
    p=clean(p,.5); m=raster(p)>0; best=None
    if m.sum()<900: return
    for ax in(0,1):              # ax 0: rows run north-south, their spacing is along x
        n=np.maximum(m.sum(ax),1); ok=m.sum(ax)>12; sc_=(((hp_*m).sum(ax)/n)/14+((HIGH*m).sum(ax)/n)*5)*ok; s0=np.flatnonzero(ok)[0]; q=sc_[s0:np.flatnonzero(ok)[-1]+1]; q=q-q.mean()
        for M in np.arange(17.2,20.6,.2):
            k=2*np.pi*np.arange(len(q))*NR/M; c=(q*np.exp(-1j*k)).sum()/max(len(q),1); v=abs(c)
            if best is None or v>best[0]: best=(v,ax,M,(np.angle(c)*-1)%(2*np.pi)/(2*np.pi)*M+s0*NR+GBOX[2*ax])
    _,ax,M,o0=best; x0,y0,x1,y1=p.bounds; lo,hi,a0,a1=(x0,x1,y0,y1) if ax==0 else (y0,y1,x0,x1); o=o0+math.floor((lo-o0)/M)*M; use=shapely.prepared.prep(p.buffer(-.3).intersection(FREE)); L=[]; n=0
    while o<hi+M:
        for s in np.arange(a0+1.2,a1-1.2,2.75):
            for d in(-1,1):
                b=sbox(min(o,o+d*5.5),s,max(o,o+d*5.5),s+2.75) if ax==0 else sbox(s,min(o,o+d*5.5),s+2.75,max(o,o+d*5.5))
                if not use.contains(b): continue
                L.append((o,s,d)); c=b.centroid; BAYS.append((c.x,c.y,(0 if d>0 else math.pi) if ax==0 else (math.pi/2 if d>0 else -math.pi/2),seed,fill)); n+=1
        o+=M
    if not L: return
    q=np.array(L); f=lambda u,v:np.stack([u,v],-1) if ax==0 else np.stack([v,u],-1); W=.055; o_,s_,d_=q.T
    for e in(0,2.75): u0,u1=np.minimum(o_,o_+d_*5.5),np.maximum(o_,o_+d_*5.5); P=np.stack([f(u0,s_+e-W),f(u1,s_+e-W),f(u1,s_+e+W),f(u0,s_+e+W)],1); lay_(P if ax==0 else P[:,::-1],2,0xd9d6cc,.013)
    P=np.stack([f(o_-W,s_),f(o_+W,s_),f(o_+W,s_+2.75),f(o_-W,s_+2.75)],1); lay_(P if ax==0 else P[:,::-1],2,0xd9d6cc,.0135); print('lot %d: %d bays, rows along %s, %.1f m'%(seed,n,'yx'[ax],M))
VILLAGE=(173,243,346,632); k_=0
for p in LOTS:
    q=p.intersection(sbox(GBOX[0]+8,GBOX[2]+8,GBOX[1]-8,GBOX[3]-8)).difference(unary_union([BUILT,sbox(166.2,-260,172,600)]))
    b=p.bounds; vil=abs(b[0]-VILLAGE[0])<3 and abs(b[1]-VILLAGE[1])<3; cells=[q] if not vil else [q.intersection(sbox(0,0,297,900)),q.intersection(sbox(297,0,900,900))]
    for c in cells:
        for g_ in shapely.get_parts(c).tolist():
            if g_.geom_type=='Polygon' and g_.area>500: k_+=1; lot(g_,k_,0. if vil or b[0]>160 else (.34 if b[1]<-200 and b[0]<120 else None))
# -- cars: those of the scan, put straight into their bays; on the road they face along it; nothing on pavements
BAYA=np.array([(b[0],b[1],b[2]) for b in BAYS]); T1=cKDTree(BAYA[:,:2]); used={}; CARS=[]; ROADC={}; LN=[l for c,nm,l in SEG if c in('primary','secondary','tertiary','service','unclassified','residential')]; LT=shapely.STRtree(LN)
for x,y,z_,a in CAR0.tolist():
    if not(GBOX[0]+6<x<GBOX[1]-6 and GBOX[2]+6<y<GBOX[3]-6): CARS.append((x,y,z_,a)); continue
    d,i=T1.query((x,y))
    if d<2.7:
        if i not in used: used[i]=1; r_.random()<(.16 if -70<x<112 and 215<y<345 else .56) and CARS.append((*BAYA[i][:2],float(gnd(*BAYA[i][:2])),BAYA[i][2]+(math.pi if r_.random()<.3 else 0)))
        continue
    if not inside(x,y,1.0): continue
    l=LN[LT.nearest(Point(x,y))]
    if l.distance(Point(x,y))<9: s=l.project(Point(x,y)); p0,p1=l.interpolate(max(0,s-2)),l.interpolate(min(l.length,s+2)); a=math.atan2(p1.y-p0.y,p1.x-p0.x)
    k_=(int(x//7),int(y//7)); nb=[c for i_ in(-1,0,1) for j_ in(-1,0,1) for c in ROADC.get((k_[0]+i_,k_[1]+j_),())]       # no two cars in one another
    if all(math.hypot(x-c[0],y-c[1])>6.4 or (abs((x-c[0])*math.sin(a)-(y-c[1])*math.cos(a))>2.6 and math.hypot(x-c[0],y-c[1])>2.8) for c in nb): CARS.append((x,y,z_,a)); ROADC.setdefault(k_,[]).append((x,y))
import collections; full=collections.Counter(BAYS[i][3] for i in used); size=collections.Counter(b[3] for b in BAYS); BAYS=[(*b[:4],b[4] if b[4] is not None else max(0,.26-full[b[3]]/size[b[3]])) for b in BAYS]
for i,b in enumerate(BAYS):          # lots the scan caught empty fill from the end nearer the doors
    if i in used or not b[4]: continue
    if r_.random()<b[4]*(1.5 if math.sin(b[0]*.021)+math.sin(b[1]*.05+b[0]*.013)>0 else .45): CARS.append((*b[:2],float(gnd(*b[:2])),b[2]+(math.pi if r_.random()<.3 else 0))); used[i]=1
# -- roofs of the garages: bays, parked cars, light masts
DECK=0
for w_,a_,b_,z_,key,_lev,s_ in CN['solids']:
    if key not in('mandalay_garage','luxor_garage','excalibur_garage','nyny_garage') : continue
    p=shapely.from_wkb(w_)
    if p.area<3000: continue
    q=p.buffer(-3.); up=unary_union([shapely.from_wkb(o_[0]).buffer(1.) for o_ in CN['solids'] if o_[3]+o_[2]>z_+b_+1 and shapely.from_wkb(o_[0]).intersects(p)] or [Point(0,0)]); q=q.difference(up); x0,y0,x1,y1=q.bounds; ax=0 if (x1-x0)>(y1-y0) else 1; use=shapely.prepared.prep(q); zt=z_+b_+.03; lo,hi,a0,a1=(x0,x1,y0,y1) if ax==0 else (y0,y1,x0,x1); P=[]
    for o in np.arange(lo+5.5,hi-5,18.3):
        for s in np.arange(a0+6,a1-8,2.75):
            for d in(-1,1):
                b=sbox(min(o,o+d*5.5),s,max(o,o+d*5.5),s+2.75) if ax==0 else sbox(s,min(o,o+d*5.5),s+2.75,max(o,o+d*5.5))
                if not use.contains(b): continue
                x,y=b.centroid.coords[0]; e=b.bounds; P.append([(e[0],e[1],zt),(e[0]+(.12 if ax else 5.5),e[1],zt),(e[0]+(.12 if ax else 5.5),e[1]+(5.5 if ax else .12),zt),(e[0],e[1]+(5.5 if ax else .12),zt)]); DECK+=1
                if r_.random()<.30*(1.7 if math.sin(x*.03+y*.017)>-.1 else .3): CARS.append((x,y,zt,(0 if d>0 else math.pi) if ax==0 else (math.pi/2 if d>0 else -math.pi/2)))
        for s in np.arange(a0+18,a1-10,36.): x,y=(o,s) if ax==0 else (s,o); use.contains(Point(x,y)) and (rod(gg,[(x,y,zt),(x-.9,y,zt+6.9)],[(x,y,zt+7),(x+.9,y,zt+6.9)],[.16,.12],0x8a8d8f,4,(.5,.6,0,0),6))
    if P: gg.add(np.array(P),2,0xd9d6cc,uv=np.zeros((len(P),4,2)))
CN['cars']=np.array(CARS); print(len(BAYS),'bays,',DECK,'on roofs,',len(CARS),'cars (scan',len(CAR0),')')
# -- trees: none in a carriageway; a tree in a car park stands on an island; what the scan sees knee to head high beside the road is shrubs
MED=[(x+float(r_.normal(0,.5)),y+float(r_.normal(0,1.)),float(gnd(x,y))+KH,float(r_.uniform(7.5,11.5))) for x in(139.4,146.8) for y in np.arange(262,730,8.2) if not inside(x,y,-.0) and r_.random()<.9]; print(len(MED),'date palms in the median'); CN['dates']=CN.get('dates',[])+[(round(float(m[0]),1),round(float(m[1]),1)) for m in MED]; TR=[]; sq=[]
for x,y,z_,h in np.asarray(CN['trees_scan']).tolist()+MED:
    if GBOX[0]+6<x<GBOX[1]-6 and GBOX[2]+6<y<GBOX[3]-6 and inside(x,y,.3):
        i,j=int((x-GBOX[0])/NR),int((y-GBOX[2])/NR)
        if h<3.2 or h>7.4 and dist[j,i]>3 and not LOTM[j,i]: continue          # lamps and signs over the road
        if LOTM[j,i]: sq.append((x,y))
        elif dist[j,i]>1.6: continue
    TR.append((x,y,z_,h))
low_=((hc>.45)&(hc<2.4)&(bm==0)&(raster(unary_union([BED,TURF]).buffer(.6))>0)).astype(np.uint8); jj,ii=np.where(low_>0); k=(ii%2==0)&(jj%2==0)&(r_.random(len(ii))<.62); jj,ii=jj[k],ii[k]; x=GBOX[0]+(ii+r_.random(len(ii)))*NR; y=GBOX[2]+(jj+r_.random(len(ii)))*NR; far_=cKDTree(TREE[:,:2]).query(np.c_[x,y])[0]>.9; far_&=np.hypot(x+140,y+170)>95
SHR=np.c_[x,y,gnd(x,y)+KH,np.clip(hc[jj,ii],.5,1.55)][far_]; CN['trees']=np.concatenate([np.array(TR),SHR]); print(len(TR),'trees of',len(CN['trees_scan']),'and',len(SHR),'shrubs')
for x,y in sq: b=ring_box(x,y,1.7,1.7,45); block(gg,b,float(gnd(x,y))-.1,float(gnd(x,y))+.15,0xb8b0a0,3); 
# -- stop lines where a footway crosses a carriageway, solid lines beside the kerb
ST=[l for c,nm,l in SEG if c in('primary','secondary')]
for c,_nm,l in SEG:
    if c!='footway' or not 8<l.length<70: continue
    for r in ST:
        if not l.intersects(r): continue
        q=l.intersection(r)
        if q.geom_type!='Point': continue
        s=r.project(q); 
        if s<9: continue
        a,b=r.interpolate(s-6.2),r.interpolate(s-5.7); d=np.array([b.x-a.x,b.y-a.y])/.5; n=np.array([d[1],-d[0]]); w=[o for o in np.arange(-9.5,9.6,.5) if inside(a.x+n[0]*o,a.y+n[1]*o,.9)]
        if len(w)>6: o0,o1=min(w),max(w); A=np.array([a.x,a.y]); lay_(np.array([[A+n*o0,A+n*o1,A+n*o1+d*.6,A+n*o0+d*.6]])[:,::-1],2,WHT,.015)
# -- traffic signals: brown mast arms reaching over the lanes, as the county builds them
g=G('b_street'); BR=0x4a3a2c; PRI=unary_union(ST); nsig=0
for _,k,p in fpts('infra',('traffic_signals',)):
    if p.geom_type!='Point' or not(p.y<1700): continue
    r=min(ST,key=lambda r:r.distance(p)); s=r.project(p); a,b=r.interpolate(max(0,s-3)),r.interpolate(min(r.length,s+3)); d=np.array([b.x-a.x,b.y-a.y]); d/=max(np.hypot(*d),1e-6); n=np.array([d[1],-d[0]]); c=np.array([p.x,p.y]); o=next((o for o in np.arange(0,16,.35) if not inside(*(c+n*o),.0)),None)
    if o is None: continue
    c=c+n*(o+.9); z=float(gnd(*c))+KH; L=float(np.clip(o+3.5,5,13)); rod(g,[(*c,z)],[(*c,z+7.2)],.26,BR,n=8); rod(g,[(*c,z+6.3)],[(*(c-n*L),z+6.9)],.15,BR,n=6); rod(g,[(*c,z+7.2)],[(*(c-n*2.2),z+9.4)],.10,BR,n=6); block(g,ring_box(*(c-n*2.4),.7,.35,math.degrees(math.atan2(n[1],n[0]))),z+9.35,z+9.5,0x777777,METAL); nsig+=1
    for o,h in((L-.4,6.05),(L*.58,5.95),(0,3.2)):
        q=c-n*(o if o else -.3); R=Run(g,q-n*.0+n*.19,q-n*.19,z+h,z); f_=-d; f2=np.array([f_[1],-f_[0]]); R=Run(g,q-f2*.21,q+f2*.21,z+h-.3,z); 
        if (R.n@f_)<0: R=Run(g,q+f2*.21,q-f2*.21,z+h-.3,z)
        block(g,ring_box(*(q-f_*.12),.42,.24,math.degrees(math.atan2(f2[1],f2[0]))),z+h-.3,z+h+.95,0x17181a,METAL); R.front(-.14,.56,-.14,1.4,.0,METAL,0x101113,(.6,0,0,0))
        for i,(col,on) in enumerate(((0x18c060,0),(0xffb020,0),(0xff2a1c,1))): th=np.linspace(0,2*np.pi,11); u=.21+.13*np.cos(th); v=.21+i*.40+.13*np.sin(th); P=R.pt(u,v,.03); g.add(np.stack([P[:-1],P[1:],np.broadcast_to(R.pt(.21,.21+i*.4,.03),(10,3))],1),GLOW if on else METAL,col if on else 0x15201a,(5.,0,0,0) if on else (.3,.1,0,0))
# -- bollards where the map has them, no others
B_=[p for _,k,p in fpts('infra',('bollard',)) if k.get('barrier')=='bollard']; b_=[]
for p in B_: b_+=[(p.x,p.y)] if p.geom_type=='Point' else [p.interpolate(s).coords[0] for s in np.arange(0,p.length,1.6)] if p.geom_type=='LineString' else []
b_=np.array([q[:2] for q in b_ if not inside(q[0],q[1],1.2) or True]); zb_=gnd(b_[:,0],b_[:,1])+KH*(~inside(b_[:,0],b_[:,1],0)); A=np.c_[b_,zb_-.1]; rod(gg,A,A+[0,0,1.1],.15,0x8f9395,4,(.38,.75,0,0),12); [ball(gg,*q,.10,.10,.035,0x9b9fa1,4,10,4,k=(.38,.75,0,0)) for q in(A+[0,0,1.1])]
# -- fences and low walls of the map: chain link on posts, railings, block walls
for c,k,p in fpts('infra',('fence','wall','retaining_wall')):
    if p.geom_type!='LineString' or p.length<6: continue
    q=shapely.get_coordinates(shapely.line_interpolate_point(p,np.linspace(0,p.length,max(2,int(p.length/3)+1)))); m=~(inside(q[:-1,0],q[:-1,1],2.5)&inside(q[1:,0],q[1:,1],2.5)); a,b=q[:-1][m],q[1:][m]
    if not len(a): continue
    za,zb=gnd(a[:,0],a[:,1]),gnd(b[:,0],b[:,1]); A,B=np.c_[a,za],np.c_[b,zb]; up=np.array([0,0,1.])
    if c!='fence':
        h=1.0; n=np.c_[(b-a)[:,1],-(b-a)[:,0]]/np.maximum(np.linalg.norm(b-a,axis=1,keepdims=True),1e-6)*.11; n=np.c_[n,np.zeros(len(n))]; [g.add(np.stack([p0,p1,p1+up*h,p0+up*h],1),WALL,0xc3b496,uv=np.zeros((len(A),4,2))+3) for p0,p1 in((A+n,B+n),(B-n,A-n))]; g.add(np.stack([A+n,B+n,B-n,A-n],1)+up*h,WALL,0xcdbf9f); continue
    h=2.0 if k.get('fence_type')!='railing' else 1.1; rod(g,A,A+up*(h+.05),.07,0x8f9496); rod(g,A+up*h,B+up*h,.05,0x8f9496); rod(g,A+up*.1,B+up*.1,.03,0x8f9496)
    if h<1.5: w=np.arange(0,1,.05); I=np.repeat(np.arange(len(A)),len(w)); t_=np.tile(w,len(A))[:,None]; Q=A[I]+(B-A)[I]*t_; rod(g,Q+up*.1,Q+up*h,.022,0x3a3c3e)
    else: gg.add(np.stack([A+up*.05,B+up*.05,B+up*h,A+up*h],1),8,0x9a9fa1,uv=np.zeros((len(A),4,2)))
# -- bus shelters, benches and bins at the stops
for _,k,p in fpts('infra',('bus_stop',)):
    if p.geom_type!='Point' or p.y>1650: continue
    r=min(LN,key=lambda r:r.distance(p)); s=r.project(p); a,b=r.interpolate(max(0,s-2)),r.interpolate(min(r.length,s+2)); d=np.array([b.x-a.x,b.y-a.y]); d/=max(np.hypot(*d),1e-6); c=np.array([p.x,p.y]); n=c-np.array(r.interpolate(s).coords[0][:2]); n/=max(np.hypot(*n),1e-6); c=next((c+n*o for o in np.arange(0,14,.5) if not inside(*(c+n*o),-.0)),c)+n*2.2; z=float(gnd(*c))+KH; ang=math.degrees(math.atan2(d[1],d[0])); B0=lambda u,v,w,e:affinity.translate(ring_box(0,0,w,e,ang),*(c+d*u+n*v))
    if BUILT.intersects(B0(0,0,5,2)): continue
    [block(g,B0(u,v,.09,.09),z,z+2.45,0x55606a,METAL) for u in(-2.2,2.2) for v in(-.6,.7)]; block(g,B0(0,0,5.2,1.9),z+2.45,z+2.6,0xd6d9da,METAL); block(g,B0(0,.35,3.2,.42),z+.42,z+.5,0x6b7176,METAL); [glaze(Run(g,c+d*2.15*q+n*.72,c-d*2.15*q+n*.72,z,z),0,4.3,.25,2.2,0,dict(glass=0x6f8a90,metal=.1,lit=0,blind=0),npane=3) for q in(1,)]
for c,k,p in fpts('infra',('fire_hydrant','waste_basket')):
    if p.geom_type=='Point' and not inside(p.x,p.y,.3): z=float(gnd(p.x,p.y))+KH; turn(g,[(.16,0),(.15,.55),(.2,.6),(.1,.8),(0.01,.84)] if c=='fire_hydrant' else [(.28,0),(.3,.85),(.33,.9),(.2,1.),(.01,1.)],p.x,p.y,z,0xd8a21e if c=='fire_hydrant' else 0x4a4f52,METAL,10,base=z)
print('signals',nsig,'bollards',len(b_))
