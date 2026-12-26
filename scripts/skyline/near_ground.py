# ruff: noqa: B007, B020, F821 (a part of build.py: runs there with exec and shares its names; short number formats and loops stay as they are)
# ---- streets and pavements: kerbs, lanes and crossings where the scan's own picture of the ground shows asphalt
import cv2
GBOX=(-520.,560.,-720.,1740.); TS=5.6; I_=cv2.imread('near_i.png',0).astype(np.float32); ny_,nx_=I_.shape; BM=np.unpackbits(CN['bmask'])[:nx_*ny_].reshape(ny_,nx_); ig,jg=[int(round((v-o)/NR)) for v,o in((GBOX[0],NX0),(GBOX[2],NY0))]; wg,hg=int(round((GBOX[1]-GBOX[0])/NR)),int(round((GBOX[3]-GBOX[2])/NR)); sl=np.s_[jg:jg+hg,ig:ig+wg]; Ic=I_[sl]; hc=HD_[sl]; bm=BM[sl]
SEG=[]
for r_ in pq_.read_table('map/seg.parquet',columns=['geometry','class','subtype','names','bbox']).to_pylist():
    if r_['subtype']!='road': continue
    q=r_['bbox']; k1,k2=111320*math.cos(math.radians(36.1)),110950.
    if (q['xmax']+115.1745)*k1<GBOX[0]-50 or (q['xmin']+115.1745)*k1>GBOX[1]+50 or (q['ymax']-36.0915)*k2<GBOX[2]-50 or (q['ymin']-36.0915)*k2>GBOX[3]+50: continue
    c=np.array(shapely.from_wkb(r_['geometry']).coords)[:,:2]; SEG.append((r_['class'],((r_['names'] or {}).get('primary') or ''),LineString(np.c_[(c[:,0]+115.1745)*k1,(c[:,1]-36.0915)*k2])))
def feats(f,want):
    """Outlines and points of the open map near the hotels, in metres: (class, tags, shape)."""
    out=[]
    for r_ in pq_.read_table(f'map/{f}.parquet').to_pylist():
        if r_['class'] not in want: continue
        q=affinity.affine_transform(shapely.from_wkb(r_['geometry']),[111320*math.cos(math.radians(36.1)),0,0,110950.,115.1745*111320*math.cos(math.radians(36.1)),-36.0915*110950.])
        if q.intersects(sbox(GBOX[0],GBOX[2],GBOX[1],GBOX[3])): out+=[(r_['class'],dict(r_.get('source_tags') or []),g_) for g_ in getattr(q,'geoms',[q])]
    return out
GARDEN=unary_union([g_.buffer(0) for c,_,g_ in feats('landuse',('garden',))]); TURF=unary_union([g_.buffer(0) for c,_,g_ in feats('landuse',('grass',))])
LOTS=[g_.buffer(0) for c,k,g_ in feats('infra',('parking',)) if k.get('parking')=='surface' or not(k.get('parking') or k.get('building'))]; MAPWATER=[g_.buffer(0) for c,_,g_ in feats('water',('swimming_pool','water')) if g_.geom_type=='Polygon' and g_.area>40]
DRY=[q_ for q_ in MAPWATER if q_.distance(Point(48,922))<14]; MAPWATER=[q_ for q_ in MAPWATER if not any(q_ is d_ for d_ in DRY)]
WID={'primary':12.,'secondary':6.4,'tertiary':6.,'service':3.6,'residential':5.,'unclassified':5.,'trunk':8.,'motorway':12.}
PX=lambda c:np.round((np.asarray(c)-[GBOX[0],GBOX[2]])/NR*16).astype(np.int32)
road=np.zeros((hg,wg),np.uint8)
for c,nm,l in SEG:
    if c in WID and 'Tunnel' not in nm: cv2.polylines(road,[PX(l.coords)],False,1,max(1,int(WID[c]/NR)),cv2.LINE_8,4)
free=(hc<.35)&(bm==0); med=cv2.medianBlur(np.clip(Ic,0,255).astype(np.uint8),5); dark=((med<52)&free).astype(np.uint8); rough=cv2.blur(np.abs(Ic-cv2.blur(Ic,(5,5))),(9,9)); dark[(rough>17)&(road==0)]=0; bx_,by_=np.meshgrid(GBOX[0]+(np.arange(wg)+.5)*NR,GBOX[2]+(np.arange(hg)+.5)*NR); WALK=(bx_>166.2)&(bx_<172)&(by_>-260)&(by_<600)      # the pavement runs on across the drives
asph=((dark>0)|((road>0)&(med<75))|((hc>=.35)&(hc<3.2)&(cv2.blur(dark.astype(np.float32),(15,15))>.55))).astype(np.uint8); el_=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n)); asph=cv2.morphologyEx(cv2.morphologyEx(asph,cv2.MORPH_CLOSE,el_(7)),cv2.MORPH_OPEN,el_(7))
site=(bx_>172)&(bx_<520)&(by_>655)&(by_<975)&(np.hypot(bx_-408,by_-862)<185); asph[(site&(bx_>182))|WALK]=0
LOTM=np.zeros((hg,wg),np.uint8); [cv2.fillPoly(LOTM,[PX(q_.exterior.coords)],1,cv2.LINE_8,4) for q_ in LOTS]; asph[(LOTM>0)&(bm==0)&(hc<6)&~WALK]=1      # car parks are paved from edge to edge
# the beach: the laser gets nothing back from water, so the pools draw themselves
SHORE=max((g_ for g_ in MAPWATER if g_.distance(Point(-140,-170))<5),key=lambda g_:g_.area) if MAPWATER else Polygon([(-164,-137),(-155,-138),(-140,-143),(-122,-153),(-107,-167),(-98,-178),(-94,-190),(-94,-200),(-102,-203),(-108,-200),(-118,-190),(-128,-188),(-140,-190),(-150,-197),(-158,-205),(-166,-212),(-172,-215),(-190,-199),(-180,-190),(-172,-178),(-167,-163),(-164,-150)]); BEACH=Polygon([(-206,-62),(-20,-60),(-24,-150),(-42,-205),(-60,-236),(-215,-232)])
def raster_(p):
    m=np.zeros((hg,wg),np.uint8); [cv2.fillPoly(m,[PX(q.exterior.coords)],1,cv2.LINE_8,4) for q in shapely.get_parts(p).tolist()]; return m
def fillp(p): m=np.zeros((hg,wg),np.uint8); cv2.fillPoly(m,[PX(p.exterior.coords)],1,cv2.LINE_8,4); return m>0
beach=fillp(BEACH); asph[beach]=0; wav=fillp(SHORE.buffer(-1)); water=(beach&(((med<27)&(rough<15)&(hc<1.2)&(bm==0))|wav)).astype(np.uint8); water=cv2.morphologyEx(cv2.morphologyEx(water,cv2.MORPH_OPEN,el_(5)),cv2.MORPH_CLOSE,el_(9)); sand=fillp(SHORE.buffer(17))&(bx_+by_*.0>-168)&((by_-(-137)>-(bx_+164)*1.15-0)|(bx_>-100))&~(water>0)      # the ballpark's building site
POOLSAND=SHORE.buffer(26).intersection(Polygon([(-163,-131),(-146,-116),(-120,-112),(-97,-122),(-78,-146),(-74,-172),(-78,-206),(-92,-206),(-90,-190),(-140,-141)])); sand=(raster_(POOLSAND)>0)&~(water>0)
def vectors(mask,amin=700,hmin=70,blur=2.4,tol=.28):
    """Smooth outlines of a mask, in metres."""
    big=cv2.GaussianBlur(cv2.resize(mask*255,None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR),(0,0),blur); cs,hi=cv2.findContours((big>127).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); polys=[]; w_=lambda c:(c[:,0,:]+.5)*NR/2+[GBOX[0],GBOX[2]]
    for i,c in enumerate(cs):
        if hi[0][i][3]>=0 or cv2.contourArea(c)<amin: continue
        ho=[]; j=hi[0][i][2]
        while j>=0:
            if cv2.contourArea(cs[j])>hmin: ho.append(w_(cs[j]))
            j=hi[0][j][0]
        q=Polygon(w_(c),ho).simplify(tol).buffer(0); polys+=list(q.geoms) if hasattr(q,'geoms') else [q]
    return polys
def regular(p,tol=.95,r=1.5):
    """The scan's ragged edge as a kerb is really laid: straight runs, round corners."""
    q=p.simplify(tol).buffer(r,join_style=2).buffer(-2*r,join_style=2).buffer(r,join_style=2).simplify(.3); out=[]
    for g_ in shapely.get_parts(q).tolist(): out.append(Polygon(sweep(g_.exterior),[sweep(i) for i in g_.interiors]).buffer(0))
    return unary_union(out)
def sweep(ring,cut=5.):
    """Every corner becomes a curve that starts up to `cut` metres before it."""
    c=np.array(ring.coords)[:-1,:2]; p,n=np.roll(c,1,0),np.roll(c,-1,0); a,b=p-c,n-c; la,lb=np.linalg.norm(a,axis=1,keepdims=True),np.linalg.norm(b,axis=1,keepdims=True); s0=c+a*np.minimum(.5,cut/np.maximum(la,1e-6)); s1=c+b*np.minimum(.5,cut/np.maximum(lb,1e-6)); t=np.linspace(0,1,6)[None,:,None]; q=(1-t)**2*s0[:,None]+2*t*(1-t)*c[:,None]+t*t*s1[:,None]; return q.reshape(-1,2)
polys=[q for p in vectors(asph,500,420,2.4,.4) for q in shapely.get_parts(regular(p)).tolist() if q.area>40]; NOROAD=unary_union([GARDEN,TURF]); ASPH=unary_union(polys).difference(NOROAD.buffer(.25))
ASPH=unary_union([p for p in shapely.get_parts(ASPH).tolist() if p.area>25 and not p.buffer(-1.2).is_empty]); print(f'asphalt {ASPH.area:.0f} m2',flush=True)
def raster(p,s_=1):
    m=np.zeros((hg,wg),np.uint8)
    for q in shapely.get_parts(p).tolist(): cv2.fillPoly(m,[PX(q.exterior.coords),*[PX(i.coords) for i in q.interiors]],1,cv2.LINE_8,4)
    return m
asph=raster(ASPH)
# what lies beside the road: beds of gravel and shrubs with an edging, lawns, bare lots, paving
sm=lambda m,s:cv2.GaussianBlur(m.astype(np.float32),(0,0),s); lit_=cv2.medianBlur(np.clip(Ic,0,255).astype(np.uint8),9).astype(np.float32); near_road=cv2.dilate(asph,el_(13))>0; soil=(lit_>150)&(rough<14)&~near_road; soil[site]=1; walk_=cv2.distanceTransform((asph==0).astype(np.uint8),cv2.DIST_L2,5)*NR<5.2      # a pavement runs beside every road, also past a building site
for q in shapely.get_parts(unary_union([g_.buffer(0) for c,_,g_ in feats('landuse',('brownfield','greenfield','construction'))])).tolist(): soil|=(raster(q)>0)&(asph==0)
soil&=~walk_
plant=((hc>.35)&(hc<20)|(rough>15)|((lit_>38)&(lit_<92)&(rough>9)))&(bm==0)&(asph==0)&~soil&~beach&~WALK; plant=cv2.morphologyEx(cv2.morphologyEx(plant.astype(np.uint8),cv2.MORPH_CLOSE,el_(9)),cv2.MORPH_OPEN,el_(9))
BED=unary_union([GARDEN,*[q for p in vectors(plant,320,500,3.,.5) for q in shapely.get_parts(regular(p,1.1,1.3)).tolist() if q.area>25]]); FOOT=unary_union([l.buffer(1.5) for c,nm,l in SEG if c in('footway','pedestrian','steps','cycleway')]); BUILT=unary_union([shapely.from_wkb(w_[0]) for w_ in CN['solids'] if w_[5]==0]).buffer(.4)
BED=BED.difference(unary_union([ASPH.buffer(.17),TURF,FOOT,BUILT,*MAPWATER])); BED=unary_union([p.simplify(.08) for p in shapely.get_parts(BED).tolist() if p.area>9 and not p.buffer(-.9).is_empty]); TURF=TURF.difference(ASPH.buffer(.17))
BED=unary_union([BED,*[d_.buffer(0) for d_ in DRY]]).difference(POOLSAND); KM=np.zeros((hg,wg,4),np.float32); KM[...,1]=sm(soil,.7); KM[...,2]=np.clip(lit_/210,0,1); KM[...,3]=sm(sand,1.4)
gc_=np.clip(Ic,0,255).astype(np.float32); q_=cv2.medianBlur(gc_.astype(np.uint8),5).astype(np.float32); gc_=np.where((hc>.35)|(gc_>150),q_,gc_); KM[...,0]=np.clip(gc_/110,0,1)           # the scan's own picture of the asphalt: seams, patches, faded bays
def cimg(nm,a): i=bpy.data.images.new(nm,a.shape[1],a.shape[0],float_buffer=True,alpha=True); i.colorspace_settings.name='Non-Color'; i.alpha_mode='CHANNEL_PACKED'; i.pixels.foreach_set(a.astype(np.float32).ravel()); i.pack(); return i
KI=cimg('ground_kinds',KM); dist=cv2.distanceTransform((asph>0).astype(np.uint8),cv2.DIST_L2,5)*NR
inside=lambda x,y,m:dist[np.clip(((np.asarray(y)-GBOX[2])/NR).astype(int),0,hg-1),np.clip(((np.asarray(x)-GBOX[0])/NR).astype(int),0,wg-1)]>m
def kinds(t,P):
    x,y,_=vec(t,P); i=t.new('ShaderNodeTexImage',extension='EXTEND',interpolation='Cubic'); i.image=KI; c=join(t,(x-GBOX[0])/(GBOX[1]-GBOX[0]),(y-GBOX[2])/(GBOX[3]-GBOX[2]),0); t.set(i.inputs[0],c); s=t.new('ShaderNodeSeparateColor'); t.l.new(i.outputs[0],s.inputs[0]); return [E(t,o) for o in s.outputs[:3]]+[x,y,E(t,i.outputs[1])]
def glowfloor(t,b,c,k=.5): g_,_=glowof(t); t.set(b.inputs['Emission Color'],t.mul(mulc(t,c,g_),grp(t,'STREETS')*k)); b.inputs['Emission Strength'].default_value=1
def vor(t,P,s,out='Distance',f='F1'): n=t.new('ShaderNodeTexVoronoi',feature=f); t.set(n.inputs['Vector'],P) if isinstance(P,E) else t.l.new(P,n.inputs['Vector']); n.inputs['Scale'].default_value=s; return E(t,n.outputs[out])
def asphaltmat():
    m,t,b=mat('n_asphalt'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; own=kinds(t,P)[0]; agg=vor(t,P,42.); g1=t.noise(P,9.,4); wear=t.noise(P,.11,4); patch=t.noise(P,.9,3); wn=t.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value=.9; wn.inputs['Detail'].default_value=5; t.l.new(P,wn.inputs['Vector']); wv=t.new('ShaderNodeVectorMath',operation='MULTIPLY_ADD'); t.l.new(wn.outputs[1],wv.inputs[0]); wv.inputs[1].default_value=(2.6,2.6,0); t.l.new(P,wv.inputs[2]); cr=vor(t,E(t,wv.outputs[0]),.17,'Distance','DISTANCE_TO_EDGE'); crack=t.m('LESS_THAN',cr,.0028)*t.m('GREATER_THAN',t.noise(P,.13,2),.5); t.m('SMOOTH_MIN',t.noise(P,.55,2),.5)
    c=t.mix(wear,(.058,.058,.059),(.128,.124,.118)); c=t.mul(c,(agg*.55+.72)*(patch*.4+.8)*(g1*.3+.85)*(own*1.5+.42)); c=t.mix(crack*.6,c,(.024,.024,.025)); t.set(b.inputs['Base Color'],c); t.set(b.inputs['Roughness'],.96-wear*.10); b.inputs['Specular IOR Level'].default_value=.28; bump(t,b,agg*.7+g1*.5-crack*1.2,.006); glowfloor(t,b,c,1.25); return m
def pavemat():
    m,t,b=mat('n_pave'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; _,so,br,x,y,sa=kinds(t,P); fx=((x/1.5).fract()-.5).abs(); fy=((y/1.5).fract()-.5).abs(); jt=t.m('GREATER_THAN',t.m('MAXIMUM',fx,fy),.494); slab=t.rand((x/1.5).floor(),(y/1.5).floor(),2); g1=t.noise(P,14.,4); sp=t.noise(P,.5,5); gum=t.m('LESS_THAN',vor(t,P,1.7),.035)
    conc=t.mul(t.mix(br,(.30,.275,.24),(.47,.44,.385)),(slab*.13+.90)*(sp*.45+.74)*(g1*.18+.91)*(1-jt*.45)*(1-gum*.35)); dirt=t.mul(t.mix(sp,(.27,.205,.145),(.43,.345,.255)),(g1*.4+.8)*(vor(t,P,7.)*.35+.82))
    d=((so+t.noise(P,.4,4)*.5-.25-.35)*5).clamp(); c=t.mix(d,conc,dirt); c=t.mix((sa*4-1.5).clamp(),c,t.mul((.74,.665,.53),(g1*.2+.82)*(sp*.22+.86))); t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.88; sk=(sa*4-1.5).clamp(); feet=t.noise(P,2.3,2)*3.4+vor(t,P,2.6,'Distance','SMOOTH_F1')*2.6; bump(t,b,(g1*.35-jt*(1-d)*.9)*(1-sk)+feet*sk*2.2,.012); glowfloor(t,b,c,1.0); return m
def bedmat():
    """Desert planting: raked gravel, buff to brown, leaves and darker soil under the shrubs."""
    m,t,b=mat('n_bed'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; peb=vor(t,P,42.,'Color'); pk=vor(t,P,42.); s3=t.new('ShaderNodeSeparateColor'); t.set(s3.inputs[0],peb); peb=E(t,s3.outputs[0]); sp=t.noise(P,.35,5); c=t.mul(t.mix(peb,(.24,.175,.12),(.45,.355,.26)),(1-pk*.75)*(sp*.5+.72)); lit=t.m('GREATER_THAN',t.noise(P,3.1,4)+t.noise(P,.22,2)*.5,.93); c=t.mix(lit*.6,c,(.10,.085,.045)); t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.92; bump(t,b,(1-pk)*1.1,.006); glowfloor(t,b,c,1.0); return m
def netmat():
    """Chain link: at any distance a faint grey veil."""
    m,t,b=mat('n_net'); tr=t.new('ShaderNodeBsdfTransparent'); mx=t.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.20; b.inputs['Base Color'].default_value=(.42,.43,.44,1); b.inputs['Roughness'].default_value=.6; t.l.new(tr.outputs[0],mx.inputs[1]); t.l.new(b.outputs[0],mx.inputs[2]); t.l.new(mx.outputs[0],next(n for n in m.node_tree.nodes if n.type=='OUTPUT_MATERIAL').inputs[0]); return m
def turfmat():
    m,t,b=mat('n_turf'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; c=t.mul(t.mix(t.noise(P,28.,3),(.035,.075,.014),(.10,.165,.04)),t.noise(P,.5,4)*.5+.7); t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.9; bump(t,b,t.noise(P,40.,3),.03); glowfloor(t,b,c,1.0); return m
def watermat():
    m,t,b=mat('n_water'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; n1=t.noise(P,.55,3); n2=t.noise(P,2.6,3); wn=t.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value=1.7; wn.inputs['Detail'].default_value=3; t.l.new(P,wn.inputs['Vector']); wv=t.new('ShaderNodeVectorMath',operation='MULTIPLY_ADD'); t.l.new(wn.outputs[1],wv.inputs[0]); wv.inputs[1].default_value=(1.1,1.1,0); t.l.new(P,wv.inputs[2]); ca=vor(t,E(t,wv.outputs[0]),2.3,'Distance','DISTANCE_TO_EDGE'); c=t.mix(n1,(.035,.27,.33),(.08,.42,.47)); c=t.mix(t.m('EXPONENT',ca*(-16))*.30,c,(.34,.68,.70)); t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.04; b.inputs['IOR'].default_value=1.33; bump(t,b,n1*1.2+n2*.35,.10); t.set(b.inputs['Emission Color'],t.mul(c,grp(t,'STREETS')*(n1*.16+.10))); b.inputs['Emission Strength'].default_value=1; return m
def linemat():
    m,t,b=mat('n_paint'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; w=t.noise(P,17.,5)+t.noise(P,.8,2)*.25; c=t.mix(t.m('GREATER_THAN',w,.765),t.mul(t.attr('tint','Color'),t.noise(P,1.3,3)*.4+.7),(.09,.088,.085)); t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.6; glowfloor(t,b,c,1.25); return m
GM3=[asphaltmat(),pavemat(),linemat(),NMATS[WALL],NMATS[METAL],watermat(),bedmat(),turfmat(),netmat()]; gg=Geo('g_street')
def lay_(P,mat_,tint=0x808080,dz=0.): P=np.asarray(P,float); z=gnd(P[...,0],P[...,1])+dz; gg.add(np.stack([P[...,0],P[...,1],z],-1),mat_,tint,uv=np.zeros((*P.shape[:2],2)))
KH=.15; xs_=np.arange(GBOX[0],GBOX[1]-.1,TS); ys_=np.arange(GBOX[2],GBOX[3]-.1,TS); cellpx=int(TS/NR); A8=cv2.resize(asph,(wg//cellpx*cellpx,hg//cellpx*cellpx),interpolation=cv2.INTER_NEAREST) if False else asph[:hg//cellpx*cellpx,:wg//cellpx*cellpx]; WATER=[q for p in MAPWATER for q in shapely.get_parts(p.difference(BUILT)).tolist() if q.geom_type=='Polygon' and q.area>30]; WATER=[q for q in WATER if q.within(sbox(GBOX[0],GBOX[2],GBOX[1],GBOX[3]))]; POOL=unary_union(WATER); bedr=raster(unary_union([BED,TURF,POOL])); pad=cv2.dilate(asph|bedr,el_(5))[:A8.shape[0],:A8.shape[1]]; ero=cv2.erode(asph,el_(5))[:A8.shape[0],:A8.shape[1]]; bl=lambda a,f:f(a.reshape(a.shape[0]//cellpx,cellpx,a.shape[1]//cellpx,cellpx),axis=(1,3)); allA=bl(ero,np.min)>0; noA=bl(pad,np.max)==0
def tiles(m): j,i=np.where(m); x,y=GBOX[0]+i*TS,GBOX[2]+j*TS; return np.stack([np.stack([x,y],-1),np.stack([x+TS,y],-1),np.stack([x+TS,y+TS],-1),np.stack([x,y+TS],-1)],1)
pit_=(lambda j,i:(i>=PITB[0])&(i<PITB[2])&(j>=PITB[1])&(j<PITB[3]))(*np.meshgrid(ys_[:allA.shape[0]]+TS/2,xs_[:allA.shape[1]]+TS/2,indexing='ij')); allA&=~pit_; noA&=~pit_; mix=~allA&~noA&~pit_; lay_(tiles(allA),0); lay_(tiles(noA),1,dz=KH); T4=tiles(mix)[:,0]; bx4=shapely.box(T4[:,0],T4[:,1],T4[:,0]+TS,T4[:,1]+TS)
parts_=[]   # the sheet cut in 56 m blocks first, so that each small cut stays cheap
for X in np.arange(GBOX[0],GBOX[1],56.):
    for Y in np.arange(GBOX[2],GBOX[3],56.):
        q=shapely.clip_by_rect(ASPH,X-1,Y-1,X+57,Y+57); s_=(T4[:,0]>=X-.01)&(T4[:,0]<X+55.9)&(T4[:,1]>=Y-.01)&(T4[:,1]<Y+55.9)
        if s_.any(): b4=bx4[s_]; q=q if q.is_valid else q.buffer(0); rest=shapely.difference(shapely.difference(b4,q),shapely.make_valid(shapely.clip_by_rect(POOL,X-1,Y-1,X+57,Y+57))); bd=[shapely.make_valid(shapely.clip_by_rect(z_,X-1,Y-1,X+57,Y+57)) for z_ in(BED,TURF)]; parts_.append((shapely.intersection(b4,q),shapely.difference(rest,unary_union(bd)),shapely.intersection(rest,bd[0]),shapely.intersection(rest,bd[1])))
def tris(gs):
    gs=np.concatenate(gs); gs=shapely.get_parts(shapely.get_parts(gs[~shapely.is_empty(gs)])); gs=gs[shapely.get_type_id(gs)==3]; gs=gs[shapely.area(gs)>.004]; t=shapely.get_parts(shapely.constrained_delaunay_triangles(gs)); t=t[shapely.area(t)>1e-5]; c=shapely.get_coordinates(t).reshape(-1,4,2)[:,:3]; cr=(c[:,1,0]-c[:,0,0])*(c[:,2,1]-c[:,0,1])-(c[:,1,1]-c[:,0,1])*(c[:,2,0]-c[:,0,0]); c[cr<0]=c[cr<0][:,::-1]; return c
lay_(tiles(mix),1,dz=-.10);      # a second floor under every cut tile: through the hair cracks between kerb and slab one saw the sky below
lay_(tris([p[0] for p in parts_]),0); lay_(tris([p[1] for p in parts_]),1,dz=KH); lay_(tris([p[2] for p in parts_]),6,dz=KH+.02); lay_(tris([p[3] for p in parts_]),7,dz=KH+.04)
def longruns(k,L,least=9.):
    """Leaves out the stumps: pieces of kerb shorter than nine metres that a neighbouring road cut off."""
    g_=np.cumsum(np.r_[True,k[1:]!=k[:-1]])-1; return np.bincount(g_,L)[g_]>least
def strip(l0,o0,o1,d0,d1,mat_,tint,step=2.8,clear=0):
    """A ribbon beside every boundary line: kerb face, kerb top, gutter."""
    for c in l0:
        s=shapely.segmentize(LineString(c),step); c=np.array(s.coords); d=np.diff(c,axis=0); L=np.linalg.norm(d,axis=1); k=L>.02; k&=~(cv2dist(c[:-1]+d/2)<clear) if clear else k; k&=longruns(k,L) if clear else k; d=d/np.maximum(L,1e-6)[:,None]; n=np.r_[d,d[-1:]]; n[1:-1]=(d[:-1]+d[1:])/2; n/=np.maximum(np.linalg.norm(n,axis=1),.3)[:,None]; 
        if np.allclose(c[0],c[-1]): v=(d[0]+d[-1])/2; v/=max(np.linalg.norm(v),.3); n[0]=n[-1]=v
        n=np.c_[n[:,1],-n[:,0]]; a,b=c+n*o0,c+n*o1; za,zb=gnd(a[:,0],a[:,1])+d0,gnd(b[:,0],b[:,1])+d1; A,B=np.c_[a,za],np.c_[b,zb]; gg.add(np.stack([A[:-1],A[1:],B[1:],B[:-1]],1)[k],mat_,tint,uv=np.zeros((int(k.sum()),4,2))+4)
def ringsof(p): return [[k[:2] for k in r_.coords][::(1 if r_.is_ccw==(i==0) else -1)] for q in shapely.get_parts(p).tolist() for i,r_ in enumerate([q.exterior,*q.interiors])]
off_=cv2.distanceTransform((asph==0).astype(np.uint8),cv2.DIST_L2,5)*NR; cv2dist=lambda q:off_[np.clip(((q[:,1]-GBOX[2])/NR).astype(int),0,hg-1),np.clip(((q[:,0]-GBOX[0])/NR).astype(int),0,wg-1)]
RINGS=ringsof(ASPH); EDGE=ringsof(BED); strip(EDGE,-.14,0,KH+.075,KH+.075,3,0xb9ad98,clear=1.2); strip(EDGE,0,0,KH+.075,KH-.01,3,0xa89c88,clear=1.2); strip(EDGE,-.14,-.14,KH,KH+.075,3,0xa89c88,clear=1.2)
strip(RINGS,0,0,0,KH+.012,3,0xaaa59a); strip(RINGS,0,.17,KH+.012,KH+.012,3,0xb9b4a8); strip(RINGS,-.40,0,.012,.012,3,0x7d786f)
def level_strip(rs,o0,o1,z0,z1,tint):
    """A band of even height beside closed lines: the coping of a pool."""
    for c in rs:
        c=np.array(shapely.segmentize(LineString(c),2.).coords)[:,:2]; d=np.diff(c,axis=0); L=np.linalg.norm(d,axis=1); d=d/np.maximum(L,1e-6)[:,None]; n=np.r_[d,d[:1]]+np.r_[d[-1:],d]; n/=np.maximum(np.linalg.norm(n,axis=1),.6)[:,None]; n=np.c_[n[:,1],-n[:,0]]; A,B=np.c_[c+n*o0,np.full(len(c),z0)],np.c_[c+n*o1,np.full(len(c),z1)]; gg.add(np.stack([A[:-1],A[1:],B[1:],B[:-1]],1)[L>.02],3,tint,uv=np.zeros((int((L>.02).sum()),4,2))+4)
for q in WATER:          # still water is level: it stands at the height of its rim
    rs=ringsof(q); c=np.concatenate([np.array(r) for r in rs]); lv=float(np.percentile(gnd(c[:,0],c[:,1]),80))+KH; T_=tris([np.array([q])]); gg.add(np.dstack([T_,np.full(T_.shape[:2],lv-.06)]),5,0x808080,uv=np.zeros((len(T_),3,2)))
    big=q.area>2500; level_strip(rs if not big else rs[1:],0,.5,lv+.06,lv+.06,0xd9cdb4); level_strip(rs if not big else rs[1:],0,0,lv-.5,lv+.06,0xc9d6d2); level_strip(rs if not big else rs[1:],.5,.5,lv+.06,lv-1.2,0xbfb39a)
print(f'pools {sum(q.area for q in WATER):.0f} m2')
exec(open('near_pool.py').read())
# lane lines beside the mapped centre lines, only where there is asphalt to paint
PAINTED=[]
def paint(l,off,w,on,gap,col,m=1.,most=99.):
    c=l.offset_curve(-off) if off else l
    for c in(c.geoms if hasattr(c,'geoms') else [c]):
        if c.is_empty or c.length<3: continue
        n=int(c.length/(on+gap)); s=np.arange(n)*(on+gap); k=max(1,int(on/3.)); f=(s[:,None]+np.arange(k+1)*on/k); p=shapely.get_coordinates(shapely.line_interpolate_point(c,f.ravel())).reshape(*f.shape,2); a,b=p[:,:-1].reshape(-1,2),p[:,1:].reshape(-1,2); d=b-a; L=np.linalg.norm(d,axis=1,keepdims=True); ok=(L[:,0]>.1)&inside(a[:,0],a[:,1],m)&inside(b[:,0],b[:,1],m)&~inside(a[:,0],a[:,1],most); ok&=(LOTM[np.clip(((a[:,1]-GBOX[2])/NR).astype(int),0,hg-1),np.clip(((a[:,0]-GBOX[0])/NR).astype(int),0,wg-1)]==0)|(col!=YEL); d=d/np.maximum(L,1e-6)
        if PAINTED: ok&=cKDTree(np.concatenate(PAINTED)).query((a+b)/2)[0]>2.3
        PAINTED.append(((a+b)/2)[ok]) if ok.any() else None; nn=np.c_[d[:,1],-d[:,0]]*w/2; lay_(np.stack([a-nn,a+nn,b+nn,b-nn],1)[ok][:,::-1] if False else np.stack([a+nn,b+nn,b-nn,a-nn],1)[ok],2,col,.014)
WHT=0xe9e7df; YEL=0xe0a52a; CROSS=[l for c,nm,l in SEG if c in('primary','secondary','tertiary')]
for c,nm,l in SEG:
    if c=='primary': [paint(l,o,.13,3.,9.,WHT) for o in(-5.4,-1.8,1.8,5.4)]
    elif c in('secondary','tertiary','trunk'): [paint(l,o,.13,3.,9.,WHT) for o in(-3.6,0,3.6)]
    elif c in('service','unclassified','residential') and l.length>70: paint(l,0,.12,3.,.01,YEL,2.8,5.6)       # a centre line only where there is one lane each way
n_c=0; ALLR=[l for c,nm,l in SEG if c in('primary','secondary','tertiary','service','unclassified','residential')]; ALLT=shapely.STRtree(ALLR)
for c,nm,l in SEG:            # ladder crossings where a footway runs over the road
    if c!='footway' or l.length<4: continue
    q=[r_ for r_ in ALLR if r_.intersects(l)]
    if not q: continue
    u=np.diff(np.array(l.coords)[[0,-1]],axis=0)[0]; s0=q[0].project(l.intersection(q[0]).centroid); e0,e1=q[0].interpolate(max(0,s0-2)),q[0].interpolate(s0+2); v=np.array([e1.x-e0.x,e1.y-e0.y])
    if abs(u@v)>.72*np.hypot(*u)*max(np.hypot(*v),1e-6): continue      # it runs beside the road, not over it
    s=np.arange(.6,l.length,1.22); p=shapely.get_coordinates(shapely.line_interpolate_point(l,s)); q=shapely.get_coordinates(shapely.line_interpolate_point(l,s+.05)); d=(q-p)/.05; L=np.linalg.norm(d,axis=1,keepdims=True); ok=(L[:,0]>.5)&inside(p[:,0],p[:,1],.7)
    for i_ in np.flatnonzero(ok):                                  # rung by rung: none where the way runs along the nearest road
        P0=shapely.Point(*p[i_]); r_=ALLR[ALLT.nearest(P0)]; s0=r_.project(P0); e0,e1=r_.interpolate(max(0,s0-1.5)),r_.interpolate(min(r_.length,s0+1.5)); v=np.array([e1.x-e0.x,e1.y-e0.y]); ok[i_]=abs(d[i_]@v)<.72*L[i_,0]*max(np.hypot(*v),1e-6)
    if ok.sum()<6 or ok.mean()<.45: continue
    d/=np.maximum(L,1e-6); n=np.c_[d[:,1],-d[:,0]]*1.6; e=d*.3; lay_(np.stack([p-e-n,p-e+n,p+e+n,p+e-n],1)[ok][:,::-1],2,WHT,.016); n_c+=1
exec(open('near_street.py').read())
gg.write(GM3); HOLE=lambda x,y:(x>GBOX[0]+6)&(x<GBOX[1]-6)&(y>GBOX[2]+6)&(y<GBOX[3]-6)
