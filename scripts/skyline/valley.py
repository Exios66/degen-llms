# ruff: noqa: F821 (a part of shot.py: runs there with exec and shares its names)
# ---- the wide valley: roofs and trees out to the foot of the hills. The open map ends six kilometres to each side; past it the town goes on as it does there, a grid of mile roads with homes between
def quads(name,v,f,col,m):
    """a big mesh of quads straight from arrays, with one colour a face"""
    me=bpy.data.meshes.new(name); n=len(f); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype(np.float32).ravel()); me.loops.add(n*4); me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(n,dtype=np.int32)*4); me.polygons.foreach_set('loop_total',np.full(n,4,np.int32))
    me.attributes.new('tint','FLOAT_COLOR','FACE').data.foreach_set('color',np.c_[col,np.ones(n)].astype(np.float32).ravel()); me.materials.append(m); me.update(); return link(bpy.data.objects.new(name,me))
def demv(x,y):
    lo=O[0]+x/KX; la=np.radians(O[1]+y/KY); n=256*2**10; i=np.clip((lo+180)/360*n-px0,0,1277.9); j=np.clip((1-np.arcsinh(np.tan(la))/np.pi)/2*n-py0,0,1277.9); a,b=j.astype(int),i.astype(int); u,v=j-a,i-b
    return (DZ[a,b]*(1-v)+DZ[a,b+1]*v)*(1-u)+(DZ[a+1,b]*(1-v)+DZ[a+1,b+1]*v)*u
def inview(x,y,lo,hi): d=np.hypot(x-P['x'],y-P['y']); return (d>lo)&(d<hi)&(np.abs((np.arctan2(x-P['x'],y-P['y'])-be_+np.pi)%(2*np.pi)-np.pi)<hf)
def urban(x,y):
    """where there is town: flat, low, and not the odd square mile still left as desert"""
    h=demv(x,y); e=np.abs(demv(x+300,y)-demv(x-300,y))+np.abs(demv(x,y+300)-demv(x,y-300)); n=np.sin(x/1900+1.3)*np.cos(y/2300-.6)+np.sin((x+y)/3100)
    return (e<34)&(h<330)&(h>-190)&(y<20500+1500*np.sin(x/3000))&(y>-14000)&(x>-15500)&(x<16500-np.clip(y,0,9e9)*.35)&(n>-1.15)
if P['eye']>20 or A.get('valley'):
    g=np.random.default_rng(8); m,t,b=mat('valleyp'); c=t.attr('tint','Color'); t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.85; town(t,b,c,.9); m.cycles.emission_sampling='NONE'; b.inputs['Specular IOR Level'].default_value=.2
    far_=lambda x,y:(x<-5450)|(x>7200)|(y<-6300)|(y>13800)
    # homes stand in rows along streets 62 m apart, back to back
    bx,by=np.meshgrid(np.arange(-15500,16500,31.),np.arange(-14000,21000,19.)); x=bx.ravel(); y=by.ravel(); turn=((np.floor(x/805).astype(int)*7+np.floor(y/805).astype(int)*3)%2)==0; x,y=np.where(turn,y+ -14000- -15500,x),np.where(turn,x- -15500-14000,y)
    # inside the map only the quarters whose houses nobody has drawn yet
    tb=pq.read_table('map/b.parquet',columns=['bbox'])['bbox'].combine_chunks(); q_=lambda k:tb.field(k).to_numpy(); from scipy.spatial import cKDTree
    homes_=shapely.union_all([affinity.affine_transform(s_,[KX,0,0,KY,-O[0]*KX,-O[1]*KY]) for s_ in (shapely.from_wkb(r['geometry']) for r in pq.read_table('map/landuse.parquet').to_pylist() if r.get('subtype')=='residential') if 'Poly' in s_.geom_type]); shapely.prepare(homes_)
    lone=np.zeros(len(x),bool); i_=np.where(~far_(x,y)&inview(x,y,1500,16500))[0]; i_=i_[shapely.contains_xy(homes_,x[i_],y[i_])]; dd,_=cKDTree(np.c_[((q_('xmin')+q_('xmax'))/2-O[0])*KX,((q_('ymin')+q_('ymax'))/2-O[1])*KY]).query(np.c_[x[i_],y[i_]],distance_upper_bound=60) if len(i_) else (np.zeros(0),0); lone[i_[dd>30]]=True
    ok=(far_(x,y)&inview(x,y,3000,16500))|lone; x,y,turn=x[ok],y[ok],turn[ok]; road=np.minimum(np.abs((x+402)%805-402),np.abs((y+402)%805-402)); u_=urban(x,y); keep=u_&(road>26)&(g.random(len(x))<np.where(road<95,.30,.62)); x,y,turn,road=x[keep],y[keep],turn[keep],road[keep]; n=len(x)
    if n:
        shop=(road<95); w=np.where(shop,g.uniform(24,70,n),g.uniform(12,17,n)); d=np.where(shop,g.uniform(20,45,n),g.uniform(13,19,n)); hh=np.where(shop,g.uniform(5.5,9,n),g.choice([3.4,3.4,6.0],n)); rf=np.where(shop,.4,g.uniform(1.8,2.8,n)); w,d=np.where(turn,w,d),np.where(turn,d,w); x=x+g.uniform(-3,3,n); y=y+g.uniform(-3,3,n); z=demv(x,y)-6*(np.hypot(x,y)>7000)-(np.hypot(x,y)**2)/12742000*.86*(np.hypot(x,y)>7000)
        C4=np.array([(-1,-1),(1,-1),(1,1),(-1,1)])/2; ring=lambda k,zz:np.stack([x[:,None]+C4[:,0]*w[:,None]*k,y[:,None]+C4[:,1]*d[:,None]*k,np.broadcast_to(zz[:,None],(n,4))],-1)
        v=np.concatenate([ring(1,z-2),ring(1,z+hh),ring(1.06,z+hh),ring(np.where(shop,1.0,.28)[:,None],z+hh+rf)],1).reshape(-1,3); q=[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]+[(8+i,8+(i+1)%4,12+(i+1)%4,12+i) for i in range(4)]+[(12,13,14,15)]; f=(np.arange(n)[:,None,None]*16+np.array(q)[None]).reshape(-1,4)
        wall=np.array([srgb(k) for k in(0xd8c5a4,0xcbb594,0xe2d6bf,0xc2a988,0xd9cdbb)])[g.integers(0,5,n)]; roof_=np.where(shop[:,None],np.array([srgb(k) for k in(0xdedad0,0xc9c2b4,0xe8e4da)])[g.integers(0,3,n)],np.array([srgb(k) for k in(0xa8795c,0x94806c,0xb39a7e,0x7f7468,0x9d6e55)])[g.integers(0,5,n)]); cc=np.stack([wall]*4+[roof_]*5,1).reshape(-1,3); quads('homes',v,f,cc,m)
    # trees: one or two to a house, in the mapped town too
    tb=pq.read_table('map/b.parquet',columns=['bbox'])['bbox'].combine_chunks(); q_=lambda k:tb.field(k).to_numpy(); hx=((q_('xmin')+q_('xmax'))/2-O[0])*KX; hy=((q_('ymin')+q_('ymax'))/2-O[1])*KY; far0=~(((hx>-1270)&(hx<1470)&(hy>-870)&(hy<3290))|((hx>-2700)&(hx<2900)&(hy>3300)&(hy<10300))); hx,hy=hx[far0],hy[far0]; hx=np.r_[hx,x]; hy=np.r_[hy,y]; i_=(g.random(len(L))<.55)&~(((L[:,0]>-1270)&(L[:,0]<1470)&(L[:,1]>-870)&(L[:,1]<3290))|((L[:,0]>-2700)&(L[:,0]<2900)&(L[:,1]>3300)&(L[:,1]<10300))); hx=np.r_[hx,L[i_,0]+g.normal(0,9,i_.sum())]; hy=np.r_[hy,L[i_,1]+g.normal(0,9,i_.sum())];          # and along every street
    hx=np.r_[hx,hx]; hy=np.r_[hy,hy]; k=len(hx); hx=hx+g.normal(0,13,k); hy=hy+g.normal(0,13,k); ok=inview(hx,hy,900,13000)&(g.random(k)<.62); hx,hy=hx[ok],hy[ok]; k=len(hx)
    r=g.uniform(1.7,3.9,k); palm=g.random(k)<.10; h=np.where(palm,g.uniform(9,16,k),r*g.uniform(1.6,2.6,k)); r=np.where(palm,1.7,r); z=demv(hx,hy); dd=np.hypot(hx,hy); z=z-1-(5+dd**2/12742000*.86)*(dd>7000); a=g.uniform(0,1.57,k); base=np.where(palm,h-3,.6)
    U=np.array([(-1,-1,.12),(1,-1,.12),(1,1,.12),(-1,1,.12),(-.62,-.62,1),(.62,-.62,1),(.62,.62,1),(-.62,.62,1)]); v=np.stack([hx[:,None]+(U[:,0]*np.cos(a)[:,None]-U[:,1]*np.sin(a)[:,None])*r[:,None]*.8,hy[:,None]+(U[:,0]*np.sin(a)[:,None]+U[:,1]*np.cos(a)[:,None])*r[:,None]*.8,z[:,None]+base[:,None]+(h-base)[:,None]*U[:,2]],-1).reshape(-1,3)
    q=np.array([(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(3,2,1,0)]); f=(np.arange(k)[:,None,None]*8+q[None]).reshape(-1,4); green_=np.array([srgb(c_) for c_ in(0x46552f,0x3c4a2c,0x5a6440,0x4d5a35,0x68693f)])[g.integers(0,5,k)]; quads('grove',v,f,np.repeat(green_,6,0),m); print('valley',n,'homes',k,'trees %.0fs'%(time.time()-t0))
