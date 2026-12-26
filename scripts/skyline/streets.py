# ruff: noqa: B007, B020, F821 (a part of shot.py: runs there with exec and shares its names; short number formats and loops stay as they are)
# ---- the pavement at one's feet: north of the near model the ground is an air photograph, a smear at eye level. Where somebody stands on it, streets, lanes, kerbs and slabs
#      are painted from the open map, 8 cm to the pixel, and laid over the photograph (it drapes itself: only the colour changes)
def feet(half=120,res=.08):
    import cv2
    cx,cy=P['x'],P['y']; X0,Y0=cx-half,cy-half; n=int(half*2/res); g=np.random.default_rng(6); S_=lambda c:np.round((np.asarray(c)-[X0,Y0])/res*16).astype(np.int32)
    slab=np.empty((n,n,3),np.float32); slab[:]=(.265,.245,.215); k=int(1.5/res); tone=g.normal(1,.05,(n//k+2,n//k+2)); slab*=np.kron(tone,np.ones((k,k)))[:n,:n,None]; j=np.arange(n)%k<1; slab[j]*=.62; slab[:,j]*=.62
    roads=[]; W_={'motorway':24,'trunk':22,'primary':15,'secondary':14,'tertiary':12,'residential':9,'unclassified':9,'service':6.5,'living_street':7}
    for r in pq.read_table('map/seg.parquet',columns=['geometry','class','subtype','names']).to_pylist():
        if r['subtype']!='road' or r['class'] not in W_: continue
        c=np.array(shapely.from_wkb(r['geometry']).coords)[:,:2]; c=np.c_[(c[:,0]-O[0])*KX,(c[:,1]-O[1])*KY]
        if len(c)<2 or c[:,0].max()<X0-30 or c[:,0].min()>cx+half+30 or c[:,1].max()<Y0-30 or c[:,1].min()>cy+half+30: continue
        roads.append((shapely.LineString(c),W_[r['class']],r['class']))
    if not roads: return None
    u=shapely.unary_union([l.buffer(w/2,cap_style='flat' if l.length>30 else 'round') for l,w,_ in roads]).buffer(1.5).buffer(-1.5)
    def fill(img,p,v):
        for q in getattr(p,'geoms',[p]):
            if q.geom_type=='Polygon' and q.area>.5: cv2.fillPoly(img,[S_(q.exterior.coords)]+[S_(i.coords) for i in q.interiors],v,cv2.LINE_AA,4)
    m=np.zeros((n,n),np.float32); fill(m,u,1.); kerb=np.zeros((n,n),np.float32); fill(kerb,u.buffer(.32),1.); mz=m[...,None]; kz=kerb[...,None]
    n1=cv2.GaussianBlur(g.normal(0,1,(n,n)).astype(np.float32),(0,0),1.2)*2; n2=cv2.resize(g.normal(0,1,(n//40,n//40)).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC); asph=(.052+.006*n1+.006*n2)[...,None]*np.array([1,.97,.93],np.float32)
    # tyre tracks polish every lane; oil darkens its middle
    a=slab*(1-kz)+np.array([.40,.37,.32],np.float32)*kz; a=a*(1-mz)+np.maximum(asph,.02)*mz; line=np.zeros((n,n),np.float32); yel=np.zeros((n,n),np.float32)
    for l,w,c in roads:
        if w<9 or l.length<12: continue
        inner=l
        for o in np.arange(-w/2+.35,w/2,3.5):
            q=inner.parallel_offset(abs(o),'left' if o>0 else 'right') if abs(o)>.05 else inner
            if q.is_empty: continue
            for q in getattr(q,'geoms',[q]):
                edge=abs(o)>w/2-1; t_=yel if (edge and o>0 and w>=14) else line; s=0
                while s<q.length:
                    e=q.length if edge else min(s+3,q.length); pts=np.array([q.interpolate(v).coords[0] for v in np.linspace(s,e,2 if e-s<=3 else max(2,int((e-s)/3)))]); cv2.polylines(t_,[S_(pts)],False,.85,2,cv2.LINE_AA,4); s=e+.01 if edge else s+12
    line=cv2.GaussianBlur(line,(0,0),.7); yel=cv2.GaussianBlur(yel,(0,0),.7)
    wear=(n2*.12+.72).clip(.3,1)[...,None]*mz; line=line[...,None]*wear; yel=yel[...,None]*wear; a=a*(1-line)+np.array([.62,.60,.55],np.float32)*line; a=a*(1-yel)+np.array([.62,.40,.07],np.float32)*yel
    d=np.hypot(*np.meshgrid((np.arange(n)+.5)*res-half,(np.arange(n)+.5)*res-half)); al=np.clip((half-d)/40,0,1)[...,None].astype(np.float32)
    return fimage('feet',np.concatenate([a,al],2)),(X0,X0+n*res,Y0,Y0+n*res)
FEET=feet() if P['eye']<20 and P['y']>1550 else None
if FEET:
    for m in bpy.data.materials:
        if m.name.startswith(('roof','ground')) and m.node_tree:
            t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); l=b.inputs['Base Color'].links; old=E(t,l[0].from_socket) if l else tuple(b.inputs['Base Color'].default_value)[:3]
            geo=t.new('ShaderNodeNewGeometry'); x,y,_=xyz(t,geo.outputs['Position']); c,al=lookup(t,*FEET,x,y); t.set(b.inputs['Base Color'],t.mix(al*(t.attr('wall','Fac')<.001),old,c))
    print('streets %.0fs'%(time.time()-t0))
