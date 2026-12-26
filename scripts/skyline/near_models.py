# ruff: noqa: F821 (a part of build.py: runs there with exec and shares its names)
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
CREAM=0xe4d3ad; CREAM2=0xefe4c8; GOLDG=0xdd9546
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
HD_=np.nan_to_num(np.load('near_hd.npy').astype(np.float32)); GM_=CN['gm']; GS_=CN['gs']; NX0,NX1,NY0,NY1,NR=CN['box']
def gnd(x,y): x,y=np.asarray(x,float),np.asarray(y,float); v=np.clip((y-NY0)/GS_-.5,0,GM_.shape[0]-1.001); u=np.clip((x-NX0)/GS_-.5,0,GM_.shape[1]-1.001); j,i=v.astype(int),u.astype(int); a,b=v-j,u-i; return (GM_[j,i]*(1-b)+GM_[j,i+1]*b)*(1-a)+(GM_[j+1,i]*(1-b)+GM_[j+1,i+1]*b)*a
def scan_top(p,pct=60): x0,y0,x1,y1=p.bounds; X,Y=np.meshgrid(np.arange(x0,x1,.7),np.arange(y0,y1,.7)); m=shapely.contains_xy(p.buffer(-1.2),X,Y); X,Y=X[m],Y[m]; return float(np.percentile(HD_[((Y-NY0)/NR).astype(int),((X-NX0)/NR).astype(int)]+gnd(X,Y),pct))
def rect(cx,cy,w,d): return sbox(cx-w/2,cy-d/2,cx+w/2,cy+d/2)
def led(r,u0,u1,v0,v1,o,c,k=3.,day=0.): r.front(u0,u1,v0,v1,o,GLOW,c,(k,day,0,0))       # day=1: a dull bronze strip until it burns
exec(open('near_towers.py').read())
SCRM={}
def screen(a,b,z,h,img):
    """An LED face with its picture, legible by day, brilliant by night."""
    if img not in SCRM:
        m,t,b_=mat('n_screen_'+img); i_=t.new('ShaderNodeTexImage',extension='EXTEND'); i_.image=bpy.data.images.load(os.path.abspath(f'screens/{img}.png')); i_.image.pack(); uv=t.new('ShaderNodeUVMap',uv_map='m'); t.l.new(uv.outputs[0],i_.inputs[0]); t.set(b_.inputs['Base Color'],t.mul(E(t,i_.outputs[0]),.55)); b_.inputs['Roughness'].default_value=.5; t.l.new(i_.outputs[0],b_.inputs['Emission Color']); t.set(b_.inputs['Emission Strength'],grp(t,'SIGNS')*1.7+.25); SCRM[img]=m
    r=Run(None,a,b,z); P=np.stack([r.pt(0,0,.2),r.pt(r.L,0,.2),r.pt(r.L,h,.2),r.pt(0,h,.2)])[None]; g=Geo('b_screen'); g.add(P,0,0xffffff,uv=np.array([[(0,0),(1,0),(1,1),(0,1)]])); g.write([SCRM[img]])
# -- Luxor: two stepped towers, cross plan, ten-metre steps of 8.5 m, dark bronze glass in sand frames
LUX=dict(wall=0x2b2119,glass=0x1c1714,bay=3.5,storey=2.85,band=.42,npane=2,metal=.86,lit=.32,fin=.12,fincol=0x3a2c20,mull=.05,flood=.05,deep=.2); SAND=0x3b2d21; LTOP=0xa7a297
def frame_wall(r,h,st):
    n=max(1,round(h/st['storey'])); 
    ribbon(r,0,n,{**st,'storey':h/n}); r.bar(np.array([0,r.L-1.15]),np.array([1.15,r.L]),0,h,-.2,.28,WALL,(*hexc(SAND),.0),under=False) if r.L>5 else None; r.bar(0,r.L,h-.5,h+.9,-.2,.12,WALL,(*hexc(LTOP),.05),ends=True)
for cx in(-187.6,-49.4):
    g=G('b_luxor_towers'); z0=-3; core=sbox(cx-10.6,538.4,cx+10.6,633.); mid=sbox(cx-10.6,557,cx+10.6,615); zone(sbox(cx-62,537,cx+62,634),8)
    for a,b in edges(core): r=Run(g,a,b,z0,-2.2); frame_wall(r,66.5-z0,LUX)
    finish_roof(g,core.difference(mid),66.5,1.,LTOP,-2.2)
    for a,b in edges(mid): r=Run(g,a,b,66.5,-2.2); frame_wall(r,5.4,{**LUX,'storey':2.7})
    finish_roof(g,mid,71.9,1.,LTOP,-2.2); kit(g,mid,71.9,7,int(cx)%50)
    for k,h in enumerate((55.4,47.,38.5,30.,21.5,12.9)):
        for s in(-1,1):
            q=sbox(*sorted([cx+s*(10.6+k*10),cx+s*(20.6+k*10)])[:1],575.2,sorted([cx+s*(10.6+k*10),cx+s*(20.6+k*10)])[1],598.4)
            for a,b in edges(q):
                if abs(a[0]-b[0])<.1 and (a[0]-cx)*s<10.7+k*10: continue
                r=Run(g,a,b,z0,-2.2); lo=0
                if abs(a[0]-b[0])<.1 and k<5: lo=h-8.5-z0; r=Run(g,a,b,h-8.5,-2.2)
                frame_wall(r,h-(h-8.5 if lo else z0),LUX)
            finish_roof(g,q,h,.9,LTOP,-2.2)
exec(open('near_castle.py').read())
exec(open('near_city.py').read())
exec(open('near_more.py').read())
exec(open('near_front.py').read())
exec(open('near_ground.py').read())
exec(open('near_low.py').read())
for g in OBJ.values(): g.write(NMATS)
json.dump(sorted(HAS),open('near_has.tmp','w')); os.replace('near_has.tmp','near_has.json')
