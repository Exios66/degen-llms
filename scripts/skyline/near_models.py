# ---- the hotels themselves. Heights are absolute (z above 655 m) as the scan gives them
HAS={'castle','liberty','mandalay_tower','w_tower','excalibur_south_tower','excalibur_north_tower','mgm_grand','park_mgm'}; OBJ={}; NEAR_I=set(); ZONE=[]          # ZONE: (footprint, lowest z): scan solids inside are replaced by a model
def G(name): return OBJ.setdefault(name,Geo(name))
def outline(key,tol=.3): b=BY[key]; o=b['outline']; return Polygon([(b['x']+o[i],b['y']+o[i+1]) for i in range(0,len(o),2)]).buffer(0)
def zone(p,z): ZONE.append((p.buffer(5),z))
def walls(g,p,z,base,fn,minlen=1.6,plain_st=None):
    for a,b in edges(p):
        r=Run(g,a,b,z,base)
        if r.L<minlen and plain_st: plain(r,0,plain_st[1],plain_st[0])
        else: fn(r)
CREAM=0xe4d3ad; CREAM2=0xefe4c8; GOLDG=0xc9943c
def finish_roof(g,p,z,h,tint,base,flood=0): cap(g,p,z); parapet(g,p,z,h,tint,flood,base)
def kit(g,p,z,n,seed,tint=0x9c978c):
    """Plant on a flat roof: air handlers, ducts, stair heads."""
    r=np.random.default_rng(seed); x0,y0,x1,y1=p.bounds; k=0; q=p.buffer(-2.2)
    for _ in range(n*6):
        x,y=r.uniform(x0,x1),r.uniform(y0,y1); w,d,h=r.uniform(1.6,5),r.uniform(1.6,3.4),r.uniform(1.1,2.6); b_=ring_box(x,y,w,d,r.choice([0,90]))
        if not q.contains(b_): continue
        block(g,b_,z,z+h,tint if r.random()<.7 else 0xc9c5bb,METAL,k=(.6,.2,0,0),base=z-30); k+=1
        if k>=n: break
# -- Mandalay Bay: three wings of 22 m, chamfered ends, 41 m fillets at the hub; pilasters every 9.9 m, storeys of 2.85 m
def wingbox(cx,cy,be,L,w,ch):
    d=np.array([math.sin(be),math.cos(be)]); n=np.array([-d[1],d[0]]); c=np.array([cx,cy]); h=w/2; return Polygon([tuple(c+n*s*h+d*0-d*5) if i in(0,5) else tuple(c+n*s*(h if i in(1,4) else h-ch)+d*(L-ch if i in(1,4) else L)) for i,s in enumerate((-1,-1,-1,1,1,1))])
TOWER=dict(wall=0xe0c48c,glass=GOLDG,trim=CREAM2,bay=3.3,storey=2.852,band=.42,npane=2,metal=.96,lit=.30,flood=.07,pil=(9.9,2.3),pilcol=0xdcbb7c,pilout=.34,fin=.08,fincol=0xb08a45,led=0xffa838,ledk=2.2,mull=.05,frame=0x7a5a22)
def goldtower(name,p,z0,zl,ztop,zcrown,st,base):
    """Cream base storeys, gold shaft, two tall top storeys, and the deep band the name hangs on."""
    g=G('b_'+name); nb=max(1,round((zl-z0)/3.4)); walls(g,p,z0,base,lambda r:punched(r,0,nb,dict(wall=CREAM,trim=CREAM2,glass=0x51401f,bay=4.95,storey=(zl-z0)/nb,fw=.62,fh=.66,sill=.2,deep=.4,metal=.4,lit=.4,flood=.18,npane=2,ledge=0,pier=.12)))
    cornice(p,zl-.45,.9,.75,g,CREAM2,.15,base); ns=round((ztop-zl-.4)/st['storey']); s2={**st,'storey':(ztop-zl-.4)/ns}; walls(g,p,zl+.4,base,lambda r:ribbon(r,0,ns,s2)); cornice(p,ztop-.3,.75,.7,g,CREAM2,.12,base)
    up=round((zcrown-12-ztop)/3.35); s3={**st,'storey':(zcrown-11.9-ztop-.4)/up,'band':.9,'led':None}; walls(g,p,ztop+.4,base,lambda r:ribbon(r,0,up,s3)); cornice(p,zcrown-12.1,1.0,1.15,g,CREAM2,.2,base)
    q=p.buffer(-.25,join_style=2); walls(g,q,zcrown-11.1,base,lambda r:(plain(r,0,9.6,dict(wall=0xd9b56c,flood=.22,pilaster=9.9,trim=CREAM2)),)); cornice(q,zcrown-1.6,1.6,.95,g,CREAM2,.25,base); finish_roof(g,q,zcrown-3.2,3.2,CREAM2,base,.05); kit(g,q,zcrown-3.2,26,5); return q
ZB=-2.; hub=(-28.6,30.); MB=unary_union([wingbox(*hub,math.radians(b),L,22,5.6) for b,L in((0,108.5),(118,97.),(242,97.))]).buffer(41,quad_segs=5).buffer(-41,quad_segs=5).buffer(0); MB=clean(MB,.12)
MBC=goldtower('mandalay_tower',MB,-2,30.2,115.2,144.4,TOWER,ZB); zone(MB,13)
W_P=clean(outline('w_tower'),.4); wz=3.4; ce=W_P.buffer(-4).buffer(4,quad_segs=4); WC=goldtower('w_tower',clean(ce,.15),0,24.4,121.5,153.2,{**TOWER,'storey':2.76},.8); zone(W_P,13)
def longest(p,face,minl=20,near=None):
    """The wall of p that looks most nearly along the compass bearing `face`."""
    v=(math.sin(math.radians(face)),math.cos(math.radians(face))); best=None
    for a,b in edges(p):
        L=math.hypot(b[0]-a[0],b[1]-a[1]); n=((b[1]-a[1])/L,-(b[0]-a[0])/L); s=n[0]*v[0]+n[1]*v[1]
        if s>.8 and L>minl:
            q=L*s*(1 if near is None else math.exp(-math.hypot((a[0]+b[0])/2-near[0],(a[1]+b[1])/2-near[1])/40))
            if best is None or q>best[0]: best=(q,a,b)
    return best and best[1:]
for f,nr in((90,(-18,110)),(270,(-39,110)),(28,(30,5)),(208,(20,-15)),(332,(-85,15)),(152,(-80,-18))):
    e=longest(MBC,f,20,nr)
    if e: sign('MANDALAY BAY',*e,135.4,5.2,0xfff3d2,0xffdf9a,2.4,'serif',44,.75,stretch=1.12).name='b_mandalay_tower.sign%d'%f
for f,nr in((0,(-286,217)),(90,(-212,146)),(270,(-297,180)),(180,(-250,137))):
    e=longest(WC,f,8,nr)
    if e: sign('W',*e,143.4 if f in(0,90) else 142.6,8.2,0xffffff,0xffffff,2.6,'sans',13,.8).name='b_w_tower.sign%d'%f
HD_=np.nan_to_num(np.load('near_hd.npy').astype(np.float32)); GM_=CN['gm']; GS_=CN['gs']; NX0,NX1,NY0,NY1,NR=CN['box']
def gnd(x,y): x,y=np.asarray(x,float),np.asarray(y,float); v=np.clip((y-NY0)/GS_-.5,0,GM_.shape[0]-1.001); u=np.clip((x-NX0)/GS_-.5,0,GM_.shape[1]-1.001); j,i=v.astype(int),u.astype(int); a,b=v-j,u-i; return (GM_[j,i]*(1-b)+GM_[j,i+1]*b)*(1-a)+(GM_[j+1,i]*(1-b)+GM_[j+1,i+1]*b)*a
def scan_top(p,pct=60): x0,y0,x1,y1=p.bounds; X,Y=np.meshgrid(np.arange(x0,x1,.7),np.arange(y0,y1,.7)); m=shapely.contains_xy(p.buffer(-1.2),X,Y); X,Y=X[m],Y[m]; return float(np.percentile(HD_[((Y-NY0)/NR).astype(int),((X-NX0)/NR).astype(int)]+gnd(X,Y),pct))
def rect(cx,cy,w,d): return sbox(cx-w/2,cy-d/2,cx+w/2,cy+d/2)
def led(r,u0,u1,v0,v1,o,c,k=3.,n=1): r.front(u0,u1,v0,v1,o,GLOW,c,(k,0,0,0))
SCRM={}
def screen(a,b,z,h,img):
    """An LED face with its picture, legible by day, brilliant by night."""
    if img not in SCRM:
        m,t,b_=mat('n_screen_'+img); i_=t.new('ShaderNodeTexImage',extension='EXTEND'); i_.image=bpy.data.images.load(os.path.abspath(f'far-and-light/dev/screens/{img}.png')); i_.image.pack(); uv=t.new('ShaderNodeUVMap',uv_map='m'); t.l.new(uv.outputs[0],i_.inputs[0]); t.set(b_.inputs['Base Color'],t.mul(E(t,i_.outputs[0]),.55)); b_.inputs['Roughness'].default_value=.5; t.l.new(i_.outputs[0],b_.inputs['Emission Color']); t.set(b_.inputs['Emission Strength'],grp(t,'SIGNS')*1.7+.25); SCRM[img]=m
    r=Run(None,a,b,z); P=np.stack([r.pt(0,0,.2),r.pt(r.L,0,.2),r.pt(r.L,h,.2),r.pt(0,h,.2)])[None]; g=Geo('b_screen'); g.add(P,0,0xffffff,uv=np.array([[(0,0),(1,0),(1,1),(0,1)]])); g.write([SCRM[img]])
# -- Luxor: two stepped towers, cross plan, ten-metre steps of 8.5 m, dark bronze glass in sand frames
LUX=dict(wall=0xb08d5a,glass=0x2a2620,bay=3.5,storey=2.85,band=.42,npane=2,metal=.86,lit=.32,fin=.12,fincol=0x7a6040,mull=.05,flood=.05,deep=.2); SAND=0xcaa566
def frame_wall(r,h,st):
    n=max(1,round(h/st['storey'])); r2=r; e=.9 if r.L>8 else 0
    ribbon(r,0,n,{**st,'storey':h/n}); r.bar(np.array([0,r.L-1.15]),np.array([1.15,r.L]),0,h,-.2,.28,WALL,(*hexc(SAND),.12),under=False) if r.L>5 else None; r.bar(0,r.L,h-1.5,h+.9,-.2,.42,WALL,(*hexc(SAND),.35),ends=True)
    q=A_(max(1,round(r.L/1.6)))*1.6+.4; q=q[q<r.L-1]
    if len(q): r.bar(q,q+.8,h-1.05,h+.25,.42,.47,WALL,(*hexc(0x2f5f8f),.35),ends=False)      # the painted Egyptian frieze
    if r.L>5: led(r,0,r.L,h+.92,h+1.05,.36,0xffb860,1.6)
for cx in(-187.6,-49.4):
    g=G('b_luxor_towers'); z0=-3; core=sbox(cx-10.6,538.4,cx+10.6,633.); mid=sbox(cx-10.6,557,cx+10.6,615); zone(sbox(cx-62,537,cx+62,634),8)
    for a,b in edges(core): r=Run(g,a,b,z0,-2.2); frame_wall(r,66.5-z0,LUX)
    finish_roof(g,core.difference(mid),66.5,1.,SAND,-2.2)
    for a,b in edges(mid): r=Run(g,a,b,66.5,-2.2); frame_wall(r,5.4,{**LUX,'storey':2.7})
    finish_roof(g,mid,71.9,1.,SAND,-2.2); kit(g,mid,71.9,7,int(cx)%50)
    for k,h in enumerate((55.4,47.,38.5,30.,21.5,12.9)):
        for s in(-1,1):
            q=sbox(*sorted([cx+s*(10.6+k*10),cx+s*(20.6+k*10)])[:1],575.2,sorted([cx+s*(10.6+k*10),cx+s*(20.6+k*10)])[1],598.4)
            for a,b in edges(q):
                if abs(a[0]-b[0])<.1 and (a[0]-cx)*s<10.7+k*10: continue
                r=Run(g,a,b,z0,-2.2); lo=0
                if abs(a[0]-b[0])<.1 and k<5: lo=h-8.5-z0; r=Run(g,a,b,h-8.5,-2.2)
                frame_wall(r,h-(h-8.5 if lo else z0),LUX)
            finish_roof(g,q,h,.9,SAND,-2.2)
# -- Excalibur: two white L blocks of 28 storeys, arched windows every 4.1 m, 2.6 m storeys
EXW=0xe9e4d8; EX=dict(wall=EXW,trim=0xf5f1e8,glass=0x46525c,bay=4.1,storey=2.6,fw=.5,fh=.62,sill=.2,deep=.38,metal=.25,lit=.33,npane=2,arch=1,flood=.16,ledge=1,mull=.08,frame=0xd8d2c4)
def merlons(g,p,z,h,w,tint,flood,base,gap=None,th=.5):
    gap=gap or w
    for a,b in edges(p):
        r=Run(g,a,b,z,base); n=max(1,int(r.L/(w+gap))); u=(A_(n)+.5)*r.L/n-w/2; r.bar(u,u+w,0,h,-th,0,WALL,(*hexc(tint),flood),under=False); r.front(0,r.L,0,.02,0,WALL,(*hexc(tint),flood))
        c=[r.pt(u+w,0,-th),r.pt(u,0,-th),r.pt(u,h,-th),r.pt(u+w,h,-th)]; r.put(c,WALL,(*hexc(tint),flood),(.5,.5,0,0),(.4,.3,.5,0),None)
for key in('excalibur_north_tower','excalibur_south_tower'):
    p=clean(outline(key),.6); g=G('b_excalibur_blocks'); zone(p,8); z0=-4.4; za=22.4; zt=68.2; base=-5.7
    walls(g,p,z0,base,lambda r:punched(r,0,round((za-z0)/3.8),{**EX,'storey':(za-z0)/round((za-z0)/3.8)})); cornice(p,za-.3,.7,.45,g,0xf5f1e8,.2,base)
    walls(g,p,za+.4,base,lambda r:punched(r,0,17,{**EX,'storey':(zt-za-.4)/17})); cornice(p,zt-.2,.8,.7,g,0xf5f1e8,.2,base); q=p.buffer(.35,join_style=2)
    walls(g,q,zt+.6,base,lambda r:plain(r,0,3.3,dict(wall=EXW,flood=.25,trim=0xf5f1e8))); cap(g,p,71.); merlons(g,q,zt+3.9,1.7,1.5,EXW,.25,base); kit(g,p,71.,16,3)
    cs=[c for c in list(p.exterior.coords)[:-1]]
for (x,y) in((-2,739.5),(9,831),(-97,731),(-169,910),(-77,916),(-178,804)): # stair turrets on the block corners, as scanned
    g=G('b_excalibur_blocks'); turn(g,[(4.4,-4.4),(4.4,70),(5.3,72),(5.3,76),(4.9,76)],x,y,0,EXW,WALL,18,.2,base=-5.7); turn(g,[(5.0,75.6),(2.6,80.6),(.08,86.5)],x,y,0,0x2f55a4,METAL,18,.5,(.5,.15,0,0),-5.7)
for key,f in(('excalibur_south_tower',180),('excalibur_south_tower',90),('excalibur_north_tower',0),('excalibur_north_tower',270)):
    e=longest(clean(outline(key),.6),f,30); sign('EXCALIBUR',*e,61.5,4.6,0xc33a2e,0xff5a3c,2.4,'deja',40,.35,gap=1.1).name='b_excalibur_blocks.s%s%d'%(key[10],f) if e else None
# -- the castle: every tower's profile is the scan's own, turned round its axis
RD=0xb52a22; BL=0x2c4fa6; GD=0xd19a30; WH=0xefeae0
def castle(x,y,kind,top,col,seed):
    g=G('b_castle'); B=-5.7; f=.42; K=(.45,.1,0,0); shaft=lambda z0,z1,r0,r1:turn(g,[(r0,z0),(r1,z1)],x,y,0,WH,WALL,28,f,base=B); wob=((x*7+y*3)%3)*.4
    def crown(z,r,h=2.6,n=16):       # corbels, parapet, merlons
        turn(g,[(r-1.0,z-1.9),(r,z-.2),(r,z+h*.45),(r-.45,z+h*.45),(r-.45,z)],x,y,0,WH,WALL,28,f,base=B); turn(g,[(r-.45,z),(.1,z+.02)],x,y,0,0x9b958a,WALL,20,0,base=B)
        for i in range(n): a=2*math.pi*(i+.5)/n; block(g,affinity.translate(ring_box(0,0,.55,2*math.pi*r/n*.52,math.degrees(a)),x+(r-.25)*math.cos(a),y+(r-.25)*math.sin(a)),z+h*.45,z+h,WH,flood=f,base=B)
        for i in range(n): a=2*math.pi*i/n; block(g,affinity.translate(ring_box(0,0,.7,.45,math.degrees(a)),x+(r-.55)*math.cos(a),y+(r-.55)*math.sin(a)),z-1.7,z-.3,0xd8d1c2,flood=f*.6,base=B)
    def cone(z,r,t,flare=1.):
        P=[(r,z),(r*.82,z+(t-z)*.10*flare),(r*.52,z+(t-z)*.34),(r*.24,z+(t-z)*.66),(.12,t-1.2)]; turn(g,P,x,y,0,col,METAL,28,.62,K,B); turn(g,[(r-.9,z+.02),(r,z)],x,y,0,0xcfc7b6,WALL,28,.4,base=B)
        for k in range(1,9): q=k/9; rr=np.interp(q,[(p[1]-z)/(t-z) for p in P],[p[0] for p in P])+.03; turn(g,[(rr+.05,z+(t-z)*q),(rr-.02,z+(t-z)*q+.28)],x,y,0,0x7a6a58 if col!=GD else 0x8a5f1c,METAL,28,.2,K,B)   # tile courses
        turn(g,[(.12,t-1.2),(.34,t-.8),(.12,t-.4),(.03,t+1.6)],x,y,0,GD,METAL,8,.5,(.3,.8,0,0),B); g.add(np.array([[(x,y,t+1.5),(x+1.7,y+.25,t+1.25),(x+1.7,y+.25,t+.95),(x,y,t+.7)]]),METAL,col,(.6,0,0,0))
    def slits(r,z0,z1,n,m,h=1.7):
        for j in range(m):
            for i in range(n):
                a=2*math.pi*(i+(j%2)*.5)/n+.2; z=z0+(z1-z0)*(j+.5)/m; c=np.array([x+(r+.02)*math.cos(a),y+(r+.02)*math.sin(a)]); t=np.array([-math.sin(a),math.cos(a)]); R_=Run(g,c-t*.45,c+t*.45,z,B); lit=.55; R_.front(-.22,1.12,-.22,h+.3,.03,WALL,(*hexc(0xcfc6b4),f)); R_.front(0,.9,0,h,.06,PANE,hexc(0x2a2d33),(random.Random(seed*31+i*7+j).random(),.5,lit,.1),(.2,.3,.4,.2),np.array([[(0,0),(.9,0),(.9,h),(0,h)]]))
    if kind=='A': shaft(6,45,5.9,5.9); crown(37,7.9,2.8); slits(5.9,12,34,7,3); slits(5.9,40,50,8,1,2.2); shaft(45,52.6,6.1,6.1); cone(52.6,7.2,top)
    if kind=='B': shaft(8,38,6.1,6.1); crown(39,7.2); slits(6.1,12,36,7,3); shaft(40,46,5.0,5.0); crown(47,6.3); slits(5.,41,45,6,1); shaft(47,52,3.0,3.0); cone(52,3.7,top)
    if kind=='K': shaft(8,46,6.0,6.0); crown(44.5,7.0); slits(6,14,42,8,4); shaft(46,55,5.2,5.2); slits(5.2,48,54,8,1,2.6); cone(55,7.0,top)
    if kind=='D': zc=31.2 if top>50 else 26.; shaft(6,zc,5.9,5.9); slits(5.9,10,zc-3,7,2); cone(zc,8.0,top); turn(g,[(6.6,zc-2),(6.6,zc-1.2),(5.9,zc-1.2)],x,y,0,WH,WALL,28,f,base=B)
    if kind=='E': shaft(-4,25,5.4,5.4) ; slits(5.4,8,22,7,2); crown(25.4,6.2); shaft(26,28.6,2.9,2.9); cone(28.4,3.5,top)
    if kind=='F': shaft(-6,16,4.4,4.4); slits(4.4,2,14,6,2); crown(17.3,5.2,2.4,12); shaft(18,20.6,2.,2.); cone(20.4,2.6,top)
for i,c in enumerate([(-100.2,758.2,'A',61.,RD),(-70.8,885.2,'A',61.,RD),(-98.8,786.2,'B',66.5,GD),(-139.2,788.2,'B',66.,BL),(-30.8,856.8,'B',69.2,RD),(-71.2,857.8,'B',66.4,GD),(-54.2,856.2,'K',78.6,BL),(-120.2,770.2,'K',72.,RD),(-13.2,869.2,'D',54.6,RD),(-38.8,894.8,'D',54.7,BL),(-27.8,880.2,'D',46.1,GD),(-139.8,766.8,'D',46.1,GD),(-129.8,754.2,'E',35.7,BL),(-152.2,776.8,'E',35.8,RD),(-1.8,882.2,'F',26.2,BL),(-26.2,906.8,'F',26.1,RD),(24.8,909.2,'F',26.2,RD),(.2,933.2,'F',26.2,BL),(-59.2,895.2,'F',25.,GD)]): castle(*c,i)
for key in('excalibur_keep_ne','excalibur_keep_sw'):
    p=clean(outline(key),.6); g=G('b_castle'); zone(p,9); walls(g,p,8,-5.7,lambda r:punched(r,0,2,{**EX,'bay':6.,'storey':7.4,'fw':.3,'fh':.6,'lit':.6,'flood':.4,'wall':WH})); cornice(p,22.4,.6,.6,g,0xf5f1e8,.4,-5.7); q=p.buffer(.4,join_style=2); walls(g,q,23.,-5.7,lambda r:plain(r,0,1.1,dict(wall=WH,flood=.4,trim=WH))); merlons(g,q,24.1,1.5,1.5,WH,.4,-5.7); cap(g,p,23.2)
for q in(sbox(-16,888,4,928),sbox(-150,745,-90,800)): ZONE.append((q,17.))
exec(open('near_city.py').read())
exec(open('near_more.py').read())
exec(open('near_more2.py').read())
exec(open('near_ground.py').read())
exec(open('near_low.py').read())
for g in OBJ.values(): g.write(NMATS)
json.dump(sorted(HAS),open('near_has.json','w'))
