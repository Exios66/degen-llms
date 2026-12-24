# ---- streets and pavements: kerbs, lanes and crossings where the scan's own picture of the ground shows asphalt
import cv2,time as _t
GBOX=(-520.,560.,-720.,1740.); TS=5.6; I_=cv2.imread('near_i.png',0).astype(np.float32); ny_,nx_=I_.shape; BM=np.unpackbits(CN['bmask'])[:nx_*ny_].reshape(ny_,nx_); ig,jg=[int(round((v-o)/NR)) for v,o in((GBOX[0],NX0),(GBOX[2],NY0))]; wg,hg=int(round((GBOX[1]-GBOX[0])/NR)),int(round((GBOX[3]-GBOX[2])/NR)); sl=np.s_[jg:jg+hg,ig:ig+wg]; Ic=I_[sl]; hc=HD_[sl]; bm=BM[sl]
SEG=[]
for r_ in pq_.read_table('../sky/seg.parquet',columns=['geometry','class','subtype','names','bbox']).to_pylist():
    if r_['subtype']!='road': continue
    q=r_['bbox']; k1,k2=111320*math.cos(math.radians(36.1)),110950.
    if (q['xmax']+115.1745)*k1<GBOX[0]-50 or (q['xmin']+115.1745)*k1>GBOX[1]+50 or (q['ymax']-36.0915)*k2<GBOX[2]-50 or (q['ymin']-36.0915)*k2>GBOX[3]+50: continue
    c=np.array(shapely.from_wkb(r_['geometry']).coords)[:,:2]; SEG.append((r_['class'],((r_['names'] or {}).get('primary') or ''),LineString(np.c_[(c[:,0]+115.1745)*k1,(c[:,1]-36.0915)*k2])))
WID={'primary':12.,'secondary':6.4,'tertiary':6.,'service':3.6,'residential':5.,'unclassified':5.,'trunk':8.,'motorway':12.}
PX=lambda c:np.round((np.asarray(c)-[GBOX[0],GBOX[2]])/NR*16).astype(np.int32)
road=np.zeros((hg,wg),np.uint8)
for c,nm,l in SEG:
    if c in WID and 'Tunnel' not in nm: cv2.polylines(road,[PX(l.coords)],False,1,max(1,int(WID[c]/NR)),cv2.LINE_8,4)
free=(hc<.35)&(bm==0); med=cv2.medianBlur(np.clip(Ic,0,255).astype(np.uint8),5); dark=((med<52)&free).astype(np.uint8); rough=cv2.blur(np.abs(Ic-cv2.blur(Ic,(5,5))),(9,9)); dark[(rough>17)&(road==0)]=0; bx_,by_=np.meshgrid(GBOX[0]+(np.arange(wg)+.5)*NR,GBOX[2]+(np.arange(hg)+.5)*NR); WALK=(bx_>166.2)&(bx_<172)&(by_>-260)&(by_<600)      # the pavement runs on across the drives
asph=((dark>0)|((road>0)&(med<75))|((hc>=.35)&(hc<3.2)&(cv2.blur(dark.astype(np.float32),(15,15))>.55))).astype(np.uint8); el_=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n)); asph=cv2.morphologyEx(cv2.morphologyEx(asph,cv2.MORPH_CLOSE,el_(7)),cv2.MORPH_OPEN,el_(7))
site=(bx_>172)&(bx_<520)&(by_>655)&(by_<975)&(np.hypot(bx_-408,by_-862)<185); asph[(site&(bx_>182))|WALK]=0
# the beach: the laser gets nothing back from water, so the pools draw themselves
SHORE=Polygon([(-164,-137),(-155,-138),(-140,-143),(-122,-153),(-107,-167),(-98,-178),(-94,-190),(-94,-200),(-102,-203),(-108,-200),(-118,-190),(-128,-188),(-140,-190),(-150,-197),(-158,-205),(-166,-212),(-172,-215),(-190,-199),(-180,-190),(-172,-178),(-167,-163),(-164,-150)]); BEACH=Polygon([(-206,-62),(-20,-60),(-24,-150),(-42,-205),(-60,-236),(-215,-232)])
def fillp(p): m=np.zeros((hg,wg),np.uint8); cv2.fillPoly(m,[PX(p.exterior.coords)],1,cv2.LINE_8,4); return m>0
beach=fillp(BEACH); asph[beach]=0; wav=fillp(SHORE.buffer(-1)); water=(beach&(((med<27)&(rough<15)&(hc<1.2)&(bm==0))|wav)).astype(np.uint8); water=cv2.morphologyEx(cv2.morphologyEx(water,cv2.MORPH_OPEN,el_(5)),cv2.MORPH_CLOSE,el_(9)); sand=fillp(SHORE.buffer(17))&(bx_+by_*.0>-168)&((by_-(-137)>-(bx_+164)*1.15-0)|(bx_>-100))&~(water>0)      # the ballpark's building site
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
polys=vectors(asph); ASPH=unary_union(polys); print('asphalt %.0f m2, %d parts'%(ASPH.area,len(polys)),flush=True)
# kinds of ground beside the road: pavement, planting, bare soil (blurred masks, read by the shader)
sm=lambda m,s:cv2.GaussianBlur(m.astype(np.float32),(0,0),s); lit_=cv2.medianBlur(np.clip(Ic,0,255).astype(np.uint8),9).astype(np.float32); plant=((hc>.35)&(hc<20)|(rough>15)|((lit_>38)&(lit_<92)&(rough>9)))&(bm==0); soil=(lit_>150)&(rough<14); near_road=cv2.dilate(asph,el_(13))>0; soil&=~near_road; plant&=~(near_road&(lit_>95)); soil[site]=1; plant[site]=0; KM=np.zeros((hg,wg,4),np.float32); KM[...,0]=sm(plant,1.1); KM[...,1]=sm(soil,1.6); KM[...,2]=np.clip(lit_/210,0,1); KM[...,3]=sm(sand,1.4); KM[...,0]*=1-KM[...,3]
def cimg(nm,a): i=bpy.data.images.new(nm,a.shape[1],a.shape[0],float_buffer=True,alpha=True); i.colorspace_settings.name='Non-Color'; i.alpha_mode='CHANNEL_PACKED'; i.pixels.foreach_set(a.astype(np.float32).ravel()); i.pack(); return i
KI=cimg('ground_kinds',KM); dist=cv2.distanceTransform((asph>0).astype(np.uint8),cv2.DIST_L2,5)*NR
inside=lambda x,y,m:dist[np.clip(((np.asarray(y)-GBOX[2])/NR).astype(int),0,hg-1),np.clip(((np.asarray(x)-GBOX[0])/NR).astype(int),0,wg-1)]>m
def kinds(t,P):
    x,y,_=vec(t,P); i=t.new('ShaderNodeTexImage',extension='EXTEND',interpolation='Cubic'); i.image=KI; c=join(t,(x-GBOX[0])/(GBOX[1]-GBOX[0]),(y-GBOX[2])/(GBOX[3]-GBOX[2]),0); t.set(i.inputs[0],c); s=t.new('ShaderNodeSeparateColor'); t.l.new(i.outputs[0],s.inputs[0]); return [E(t,o) for o in s.outputs[:3]]+[x,y,E(t,i.outputs[1])]
def glowfloor(t,b,c,k=.5): g_,_=glowof(t); t.set(b.inputs['Emission Color'],t.mul(mulc(t,c,g_),grp(t,'STREETS')*k)); b.inputs['Emission Strength'].default_value=1
def vor(t,P,s,out='Distance',f='F1'): n=t.new('ShaderNodeTexVoronoi',feature=f); t.set(n.inputs['Vector'],P) if isinstance(P,E) else t.l.new(P,n.inputs['Vector']); n.inputs['Scale'].default_value=s; return E(t,n.outputs[out])
def asphaltmat():
    m,t,b=mat('n_asphalt'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; agg=vor(t,P,42.); g1=t.noise(P,9.,4); wear=t.noise(P,.11,4); patch=t.noise(P,.9,3); wn=t.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value=.9; wn.inputs['Detail'].default_value=5; t.l.new(P,wn.inputs['Vector']); wv=t.new('ShaderNodeVectorMath',operation='MULTIPLY_ADD'); t.l.new(wn.outputs[1],wv.inputs[0]); wv.inputs[1].default_value=(2.6,2.6,0); t.l.new(P,wv.inputs[2]); cr=vor(t,E(t,wv.outputs[0]),.17,'Distance','DISTANCE_TO_EDGE'); crack=t.m('LESS_THAN',cr,.0028)*t.m('GREATER_THAN',t.noise(P,.13,2),.5); stain=t.m('SMOOTH_MIN',t.noise(P,.55,2),.5)
    c=t.mix(wear,(.028,.028,.030),(.074,.071,.068)); c=t.mul(c,(agg*.55+.72)*(patch*.4+.8)*(g1*.3+.85)); c=t.mix(crack*.6,c,(.012,.012,.013)); t.set(b.inputs['Base Color'],c); t.set(b.inputs['Roughness'],.86-wear*.18); bump(t,b,agg*.7+g1*.5-crack*1.2,.006); glowfloor(t,b,c,1.25); return m
def pavemat():
    m,t,b=mat('n_pave'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; pl,so,br,x,y,sa=kinds(t,P); fx=((x/1.5).fract()-.5).abs(); fy=((y/1.5).fract()-.5).abs(); jt=t.m('GREATER_THAN',t.m('MAXIMUM',fx,fy),.494); slab=t.rand((x/1.5).floor(),(y/1.5).floor(),2); g1=t.noise(P,14.,4); sp=t.noise(P,.5,5); gum=t.m('LESS_THAN',vor(t,P,1.7),.035)
    conc=t.mul(t.mix(br,(.30,.275,.24),(.47,.44,.385)),(slab*.13+.90)*(sp*.45+.74)*(g1*.18+.91)*(1-jt*.45)*(1-gum*.35)); peb=vor(t,P,16.,'Color'); pk=vor(t,P,16.); s3=t.new('ShaderNodeSeparateColor'); t.set(s3.inputs[0],peb); peb=E(t,s3.outputs[0]); grav=t.mul(t.mix(peb,(.17,.115,.075),(.38,.29,.205)),(1-pk*.8)*(sp*.5+.7)); dirt=t.mul(t.mix(sp,(.27,.205,.145),(.43,.345,.255)),(g1*.4+.8)*(vor(t,P,7.)*.35+.82))
    a=t.m('GREATER_THAN',pl+t.noise(P,1.6,4)*.24-.12,.42); d=((so+t.noise(P,.4,4)*.5-.25-.35)*5).clamp(); c=t.mix(d,conc,dirt); c=t.mix(a,c,grav); c=t.mix((sa*4-1.5).clamp(),c,t.mul((.66,.54,.38),(g1*.25+.8)*(sp*.25+.85))); t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.88; bump(t,b,(1-pk)*a*1.8+g1*.35-jt*(1-a)*(1-d)*.9,.012); glowfloor(t,b,c,1.0); return m
def watermat():
    m,t,b=mat('n_water'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; n1=t.noise(P,.55,3); n2=t.noise(P,2.6,3); ca=vor(t,P,1.1,'Distance','DISTANCE_TO_EDGE'); c=t.mix(n1,(.02,.23,.30),(.05,.40,.46)); c=t.mix(t.m('LESS_THAN',ca+n2*.12,.10)*.35,c,(.35,.72,.74)); t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.04; b.inputs['IOR'].default_value=1.33; bump(t,b,n1*1.2+n2*.35,.10); t.set(b.inputs['Emission Color'],t.mul(c,grp(t,'STREETS')*.8)); b.inputs['Emission Strength'].default_value=1; return m
def linemat():
    m,t,b=mat('n_paint'); P=t.new('ShaderNodeNewGeometry').outputs['Position']; w=t.noise(P,5.,5); c=t.mix(t.m('GREATER_THAN',w,.60),t.mul(t.attr('tint','Color'),t.noise(P,1.3,3)*.4+.7),(.09,.088,.085)); t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.6; glowfloor(t,b,c,1.25); return m
GM3=[asphaltmat(),pavemat(),linemat(),NMATS[WALL],NMATS[METAL],watermat()]; gg=Geo('g_street')
def lay_(P,mat_,tint=0x808080,dz=0.): P=np.asarray(P,float); z=gnd(P[...,0],P[...,1])+dz; gg.add(np.stack([P[...,0],P[...,1],z],-1),mat_,tint,uv=np.zeros((*P.shape[:2],2)))
KH=.15; xs_=np.arange(GBOX[0],GBOX[1]-.1,TS); ys_=np.arange(GBOX[2],GBOX[3]-.1,TS); cellpx=int(TS/NR); A8=cv2.resize(asph,(wg//cellpx*cellpx,hg//cellpx*cellpx),interpolation=cv2.INTER_NEAREST) if False else asph[:hg//cellpx*cellpx,:wg//cellpx*cellpx]; pad=cv2.dilate(asph,el_(5))[:A8.shape[0],:A8.shape[1]]; ero=cv2.erode(asph,el_(5))[:A8.shape[0],:A8.shape[1]]; bl=lambda a,f:f(a.reshape(a.shape[0]//cellpx,cellpx,a.shape[1]//cellpx,cellpx),axis=(1,3)); allA=bl(ero,np.min)>0; noA=bl(pad,np.max)==0
def tiles(m): j,i=np.where(m); x,y=GBOX[0]+i*TS,GBOX[2]+j*TS; return np.stack([np.stack([x,y],-1),np.stack([x+TS,y],-1),np.stack([x+TS,y+TS],-1),np.stack([x,y+TS],-1)],1)
lay_(tiles(allA),0); lay_(tiles(noA),1,dz=KH); mix=~allA&~noA; T4=tiles(mix)[:,0]; bx4=shapely.box(T4[:,0],T4[:,1],T4[:,0]+TS,T4[:,1]+TS)
parts_=[]   # the sheet cut in 56 m blocks first, so that each small cut stays cheap
for X in np.arange(GBOX[0],GBOX[1],56.):
    for Y in np.arange(GBOX[2],GBOX[3],56.):
        q=shapely.clip_by_rect(ASPH,X-1,Y-1,X+57,Y+57); s_=(T4[:,0]>=X-.01)&(T4[:,0]<X+55.9)&(T4[:,1]>=Y-.01)&(T4[:,1]<Y+55.9)
        if s_.any(): b4=bx4[s_]; q=q if q.is_valid else q.buffer(0); parts_.append((shapely.intersection(b4,q),shapely.difference(b4,q)))
def tris(gs):
    gs=np.concatenate(gs); gs=shapely.get_parts(gs[~shapely.is_empty(gs)]); gs=gs[shapely.area(gs)>.004]; t=shapely.get_parts(shapely.constrained_delaunay_triangles(gs)); t=t[shapely.area(t)>1e-5]; c=shapely.get_coordinates(t).reshape(-1,4,2)[:,:3]; cr=(c[:,1,0]-c[:,0,0])*(c[:,2,1]-c[:,0,1])-(c[:,1,1]-c[:,0,1])*(c[:,2,0]-c[:,0,0]); c[cr<0]=c[cr<0][:,::-1]; return c
lay_(tris([p[0] for p in parts_]),0); lay_(tris([p[1] for p in parts_]),1,dz=KH)
def strip(l0,o0,o1,d0,d1,mat_,tint,step=2.8):
    """A ribbon beside every boundary line: kerb face, kerb top, gutter."""
    for c in l0:
        s=shapely.segmentize(LineString(c),step); c=np.array(s.coords); d=np.diff(c,axis=0); L=np.linalg.norm(d,axis=1); k=L>.02; d=d/np.maximum(L,1e-6)[:,None]; n=np.r_[d,d[-1:]]; n[1:-1]=(d[:-1]+d[1:])/2; n/=np.maximum(np.linalg.norm(n,axis=1),.3)[:,None]; 
        if np.allclose(c[0],c[-1]): v=(d[0]+d[-1])/2; v/=max(np.linalg.norm(v),.3); n[0]=n[-1]=v
        n=np.c_[n[:,1],-n[:,0]]; a,b=c+n*o0,c+n*o1; za,zb=gnd(a[:,0],a[:,1])+d0,gnd(b[:,0],b[:,1])+d1; A,B=np.c_[a,za],np.c_[b,zb]; gg.add(np.stack([A[:-1],A[1:],B[1:],B[:-1]],1)[k],mat_,tint,uv=np.zeros((int(k.sum()),4,2))+4)
RINGS=[]
for q in(ASPH.geoms if hasattr(ASPH,'geoms') else [ASPH]):
    for i,r_ in enumerate([q.exterior,*q.interiors]): c=[p[:2] for p in r_.coords]; RINGS.append(c if r_.is_ccw==(i==0) else c[::-1])
strip(RINGS,0,0,0,KH+.012,3,0xb8aa92); strip(RINGS,0,.17,KH+.012,KH+.012,3,0xc9c1b2); strip(RINGS,-.42,0,.012,.012,3,0x8f8a81)
WATER=vectors(water,120,30,2.,.15); T_=tris([np.array(WATER)]); gg.add(np.concatenate([T_,np.full((*T_.shape[:2],1),float(gnd(-140,-170))+KH+.05)],-1) if False else np.dstack([T_,gnd(T_[...,0],T_[...,1])+KH+.05]),5,0x808080,uv=np.zeros((len(T_),3,2))); wr=[[p[:2] for p in r.coords][::(1 if r.is_ccw==(i==0) else -1)] for q in WATER for i,r in enumerate([q.exterior,*q.interiors]) ]
strip([c for c in wr if LineString(c).length<430],0,.55,KH+.10,KH+.10,3,0xd9cdb4); strip([c for c in wr if LineString(c).length<430],-.02,0,KH-.02,KH+.10,3,0xbfb39a); print('pools %.0f m2'%sum(q.area for q in WATER))
# loungers in rows and thatched shades on the sand
SH=SHORE.exterior; gl_=G('b_loungers'); r_=np.random.default_rng(5)
for off in(7.5,10.6,13.7):
    l=SHORE.buffer(off).exterior
    for s in np.arange(0,l.length,1.55):
        p=l.interpolate(s); q=l.interpolate(s+.2); x,y=p.x,p.y
        if not(-150<x and (y>-137-(x+164)*1.15+6 or x>-92)) or r_.random()<.16: continue
        i,j=int((x-GBOX[0])/NR),int((y-GBOX[2])/NR)
        if not sand[j,i] or bm[j,i]: continue
        f=math.atan2(q.y-y,q.x-x)-math.pi/2; at=lambda a,b:(x+a*math.cos(f)-b*math.sin(f),y+a*math.sin(f)+b*math.cos(f)); z=float(gnd(x,y))+KH; col=0x2f6fb0; B=lambda a0,a1:Polygon([at(a0,-.32),at(a1,-.32),at(a1,.32),at(a0,.32)]); block(gl_,B(-.55,.95),z+.26,z+.36,col); P=np.array([[(*at(-.55,-.32),z+.34),(*at(-.55,.32),z+.34),(*at(-1.05,.32),z+.86),(*at(-1.05,-.32),z+.86)]]); [gl_.add(P[:,::d],WALL,col) for d in(1,-1)]
        if int(s/1.55)%5==0: turn(gl_,[(.05,0),(.05,2.3)],*at(-.7,.8),z,0x7a5a38,WALL,6); turn(gl_,[(1.55,2.05),(1.5,2.1),(.05,2.85)],*at(-.7,.8),z,0xb08c55,WALL,14); turn(gl_,[(.05,2.6),(1.5,2.06)],*at(-.7,.8),z,0x6b5434,WALL,14)
# lane lines beside the mapped centre lines, only where there is asphalt to paint
PAINTED=[]
def paint(l,off,w,on,gap,col,m=1.):
    c=l.offset_curve(-off) if off else l
    for c in(c.geoms if hasattr(c,'geoms') else [c]):
        if c.is_empty or c.length<3: continue
        n=int(c.length/(on+gap)); s=np.arange(n)*(on+gap); k=max(1,int(on/3.)); f=(s[:,None]+np.arange(k+1)*on/k); p=shapely.get_coordinates(shapely.line_interpolate_point(c,f.ravel())).reshape(*f.shape,2); a,b=p[:,:-1].reshape(-1,2),p[:,1:].reshape(-1,2); d=b-a; L=np.linalg.norm(d,axis=1,keepdims=True); ok=(L[:,0]>.1)&inside(a[:,0],a[:,1],m)&inside(b[:,0],b[:,1],m); d=d/np.maximum(L,1e-6)
        if PAINTED: ok&=cKDTree(np.concatenate(PAINTED)).query((a+b)/2)[0]>2.3
        PAINTED.append(((a+b)/2)[ok]) if ok.any() else None; nn=np.c_[d[:,1],-d[:,0]]*w/2; lay_(np.stack([a-nn,a+nn,b+nn,b-nn],1)[ok][:,::-1] if False else np.stack([a+nn,b+nn,b-nn,a-nn],1)[ok],2,col,.014)
WHT=0xe9e7df; YEL=0xe0a52a; CROSS=[l for c,nm,l in SEG if c in('primary','secondary','tertiary')]
for c,nm,l in SEG:
    if c=='primary': [paint(l,o,.13,3.,9.,WHT) for o in(-5.4,-1.8,1.8,5.4)]
    elif c in('secondary','tertiary','trunk'): [paint(l,o,.13,3.,9.,WHT) for o in(-3.6,0,3.6)]
    elif c in('service','unclassified','residential') and l.length>45: paint(l,0,.12,3.,.01,YEL,2.6)
n_c=0
for c,nm,l in SEG:            # ladder crossings where a footway runs over the road
    if c!='footway' or l.length<4: continue
    s=np.arange(.6,l.length,1.22); p=shapely.get_coordinates(shapely.line_interpolate_point(l,s)); q=shapely.get_coordinates(shapely.line_interpolate_point(l,s+.05)); d=(q-p)/.05; L=np.linalg.norm(d,axis=1,keepdims=True); ok=(L[:,0]>.5)&inside(p[:,0],p[:,1],.7)
    if ok.sum()<6 or ok.mean()<.45: continue
    d/=np.maximum(L,1e-6); n=np.c_[d[:,1],-d[:,0]]*1.6; e=d*.3; lay_(np.stack([p-e-n,p-e+n,p+e+n,p+e-n],1)[ok][:,::-1],2,WHT,.016); n_c+=1
# steel bollards along the Boulevard's pavements
bl_=[]; SBL=unary_union([l for c,nm,l in SEG if c=='primary'])
for c in RINGS:
    l=LineString(c)
    if l.length<60: continue
    p=shapely.get_coordinates(shapely.line_interpolate_point(l,np.arange(0,l.length,1.55))); q=shapely.get_coordinates(shapely.line_interpolate_point(l,np.minimum(np.arange(0,l.length,1.55)+.2,l.length))); d=q-p; d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6); p=p+np.c_[d[:,1],-d[:,0]]*.62; k=(shapely.distance(SBL,shapely.points(p))>9.)&(shapely.distance(SBL,shapely.points(p))<14.5)&((p[:,0]<140)|(p[:,0]>158)); bl_.append(p[k])
bl_=np.concatenate(bl_) if bl_ else np.zeros((0,2)); zb_=gnd(bl_[:,0],bl_[:,1])+KH; A=np.c_[bl_,zb_]; rod(gg,A,A+[0,0,1.02],.13,0x9fa3a5,4,(.35,.8,0,0),8); print('bollards',len(bl_),'crossings',n_c)
gg.write(GM3); HOLE=lambda x,y:(x>GBOX[0]+6)&(x<GBOX[1]-6)&(y>GBOX[2]+6)&(y<GBOX[3]-6)
