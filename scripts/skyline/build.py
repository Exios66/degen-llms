"""Everything that does not depend on where one stands -> city.blend"""
import os,bpy,sys,json,math,pickle,random,numpy as np,shapely,time
from shapely import affinity
import pyarrow.parquet as pq
from mathutils import Vector
from nodes import *
NEARONLY=os.environ.get('NEARONLY'); OUTB=os.environ.get('CITY','city.blend')   # quick builds of the close models go to their own file
t0=time.time(); D=json.load(open('data.json')); BY={b['key']:b for b in D['B']}; SKIN=json.load(open('skins.json')); A={}
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; NIGHT=1; rnd=random.Random(4)
src=open('scene.py').read(); exec(src[src.index('STUCCO='):src.index('# ---- one mesh')])
CN=pickle.load(open('near.pkl','rb')); CF=pickle.load(open('far.pkl','rb')); [CN.setdefault(k+'_scan',CN[k]) for k in('trees','cars')]; CN['trees_scan']=CN.setdefault('trees_raw',CN['trees_scan'])      # near_street.py tidies trees and cars; the scan's own stay beside them
def night(t): n=t.new('ShaderNodeValue',label='NIGHT'); n.outputs[0].default_value=1; return E(t,n.outputs[0])
pro=src[src.index('V=[];F=[]'):src.index('SKIP=set')]; pro=pro.replace("st.get('floor0',0)","st.get('flood',0)"); matd=src[src.index('def mat(name)'):src.index("m,t,b=mat('facade')")]; fac=src[src.index("m,t,b=mat('facade')"):src.index("m,t,b=mat('roof')")]
exec(matd); SKIP={'luxor_pyramid','luxor_sphinx','luxor_obelisk','allegiant','ballpark','sphere','eiffel','high_roller','strat','guitar'}
fac=fac.replace('me.materials.append(m)','FAC=m').replace('*NIGHT*','*night(t)*').replace('(6.5 if NIGHT>.5 else 3)','1.15').replace("(1,.56,.24),(1,.82,.6)","(1,.42,.13),(1,.68,.36)").replace('(.45,.42,.37)','(.36,.33,.28)')
exec(fac)
GI=bpy.data.images.new('glow',1400,2000,float_buffer=True,alpha=False); gl=np.load('glow.npy'); px=np.ones((2000,1400,4),np.float32); px[...,:3]=gl; GI.pixels.foreach_set(px.ravel()); GI.pack(); GI.colorspace_settings.name='Linear Rec.709'
def glowof(t):
    geo=t.new('ShaderNodeNewGeometry'); s=t.new('ShaderNodeSeparateXYZ'); t.l.new(geo.outputs['Position'],s.inputs[0]); c=t.new('ShaderNodeCombineXYZ'); t.set(c.inputs[0],(E(t,s.outputs[0])+7000)/14000); t.set(c.inputs[1],(E(t,s.outputs[1])+7000)/20000); i=t.new('ShaderNodeTexImage',extension='CLIP'); i.image=GI; t.l.new(c.outputs[0],i.inputs[0]); return E(t,i.outputs[0]),E(t,s.outputs[2])
def mulc(t,a,b): n=t.new('ShaderNodeVectorMath',operation='MULTIPLY'); t.set(n.inputs[0],a); t.set(n.inputs[1],b); return E(t,n.outputs[0])
def addc(t,a,b): n=t.new('ShaderNodeVectorMath',operation='ADD'); t.set(n.inputs[0],a); t.set(n.inputs[1],b); return E(t,n.outputs[0])
# walls: rooms, plus street light fading upward, plus floodlight on the hotels that have it
t=T(FAC.node_tree); b=FAC.node_tree.nodes['Principled BSDF']; ec_=b.inputs['Emission Color'].links[0].from_socket; es_=b.inputs['Emission Strength'].links[0].from_socket; bc_=b.inputs['Base Color'].links[0].from_socket
gl_,zz=glowof(t); fl_=comp(t,'q2')[3]; uvn=t.new('ShaderNodeUVMap',uv_map='m'); us=t.new('ShaderNodeSeparateXYZ'); t.l.new(uvn.outputs[0],us.inputs[0]); hh_=E(t,us.outputs[1]); fade=t.m('EXPONENT',hh_*(-.045)); 
flood=t.mul(E(t,bc_),fl_*night(t)*(t.m('EXPONENT',hh_*(-.012))*.8+.2)); street=t.mul(mulc(t,E(t,bc_),gl_),fade*night(t)*.55)
t.set(b.inputs['Emission Color'],addc(t,addc(t,t.mul(E(t,ec_),E(t,es_)),flood),street)); [t.l.remove(l) for l in list(b.inputs['Emission Strength'].links)]; b.inputs['Emission Strength'].default_value=1
def roofmat(area,box):
    m,t,b=mat('roof_'+area); geo=t.new('ShaderNodeNewGeometry'); s=t.new('ShaderNodeSeparateXYZ'); t.l.new(geo.outputs['Position'],s.inputs[0]); c=t.new('ShaderNodeCombineXYZ'); t.set(c.inputs[0],(E(t,s.outputs[0])-box[0])/(box[1]-box[0])); t.set(c.inputs[1],(E(t,s.outputs[1])-box[2])/(box[3]-box[2]))
    i=t.new('ShaderNodeTexImage',extension='EXTEND'); i.image=bpy.data.images.load(os.path.abspath(area+('_g.png' if area!='sat' else '_near.png'))); t.l.new(c.outputs[0],i.inputs[0]); k=1.0 if area!='sat' else .8
    n=t.noise(geo.outputs['Position'],.9,2); t.set(b.inputs['Base Color'],t.mul(E(t,i.outputs[0]),(n*.3+.85)*k)); b.inputs['Roughness'].default_value=.82; gg,_=glowof(t); t.set(b.inputs['Emission Color'],t.mul(mulc(t,E(t,b.inputs['Base Color'].links[0].from_socket),gg),night(t)*.5)); b.inputs['Emission Strength'].default_value=1; return m
RN=roofmat('near',CN['box']); RF_=roofmat('far',CF['box']); RS=roofmat('sat',(-7000,7000,-7000,13000))
def finish(name,mats):
    me=bpy.data.meshes.new(name); n=len(V); me.from_pydata(V,[],F); ul=me.uv_layers.new(name='m'); ul.data.foreach_set('uv',np.array(UV,np.float32).ravel()); me.polygons.foreach_set('material_index',MI)
    for nm,a in(('wall',W),('glass',G),('q1',Q1),('q2',Q2)): at=me.attributes.new(nm,'FLOAT_COLOR','FACE'); at.data.foreach_set('color',np.array(a,np.float32).ravel())
    [me.materials.append(m) for m in mats]; o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); print(name,len(F),'faces %.0fs'%(time.time()-t0),flush=True)
exec(pro)
sat=np.load('sat_near.npy').astype(np.float32)
exec(open('near.py').read()); pickle.dump(CN,open('near.tmp','wb')); os.replace('near.tmp','near.pkl')   # the close neighbourhood is modelled, not extruded
def seedof(s): return (sum(ord(c)*(i*7+13) for i,c in enumerate(str(s)))%997)/997
# buildings one may stand in get their own object, so a view from inside can hide them
for own in [None]:
    exec(pro.split('def face')[0]); 
    for i,(w,a,b,z,key,lev,s_) in enumerate(CN['solids']):
        if key in SKIP or i in NEAR_I: continue
        p=shapely.from_wkb(w); prism(p,a,b,z,style(key,b,p.area,key or i),seedof(key or i))
    finish('b_near',[FAC,RN])
exec(pro.split('def face')[0]); nb=CN['box']
for i,(w,a,b,z,key,lev,s_) in enumerate(CF['solids']):
    if key in SKIP or NEARONLY: continue
    p=shapely.from_wkb(w)
    if b<4.5 and p.area<120: continue
    prism(p.simplify(.8),a,b,z,style(key,b,p.area,key or i),seedof(key or i))
finish('b_far',[FAC,RF_])
# the rest of the valley from the open map: heights as mapped
dm=np.load('../sky/dem.npz'); DZ=dm['D'].astype(np.float32)-655; px0,py0=float(dm['x0']),float(dm['y0']); O=(-115.1745,36.0915); KX=111320*math.cos(math.radians(36.1)); KY=110950
def dem(x,y):
    lo=O[0]+x/KX; la=math.radians(O[1]+y/KY); n=256*2**10; i=(lo+180)/360*n-px0; j=(1-math.asinh(math.tan(la))/math.pi)/2*n-py0; i=min(max(i,0),1278); j=min(max(j,0),1278); a,b=int(j),int(i); u,v=j-a,i-b; return float((DZ[a,b]*(1-v)+DZ[a,b+1]*v)*(1-u)+(DZ[a+1,b]*(1-v)+DZ[a+1,b+1]*v)*u)
exec(pro.split('def face')[0]); k=0
for r in pq.read_table('../sky/b.parquet',columns=['geometry','height','num_floors','bbox']).to_pylist():
    if NEARONLY: break
    x=((r['bbox']['xmin']+r['bbox']['xmax'])/2-O[0])*KX; y=((r['bbox']['ymin']+r['bbox']['ymax'])/2-O[1])*KY
    if (nb[0]<x<nb[1] and nb[2]<y<nb[3]) or (-2700<x<2900 and 3300<y<10300): continue
    g=shapely.from_wkb(r['geometry']); h=r['height'] or (r['num_floors'] or 0)*3.5 or 0; g=max(g.geoms,key=lambda q:q.area) if g.geom_type=='MultiPolygon' else g; g=affinity.affine_transform(g,[KX,0,0,KY,-O[0]*KX,-O[1]*KY]); ar=g.area
    dist=math.hypot(x,y); 
    if ar<90 or (dist>6500 and ar<170) or (dist>4500 and ar<120): continue
    if not h: h=4.5 if ar<500 else 7
    k+=1; stv=dict(style(None,h,ar,k)); stv['lit']*=.3 if h<9 else .7; prism(g.simplify(1.2).buffer(0) if g.simplify(1.2).is_valid else g.envelope,-4,h,dem(x,y),stv,(k%997)/997,.3) if g.simplify(1.2).geom_type=='Polygon' and g.simplify(1.2).buffer(0).geom_type=='Polygon' else None
finish('b_valley',[FAC,RS])
# ground: two scanned sheets, then the valley and its mountains
def sheet(name,xs,ys,zf,m,hole=None,skirt=0.):
    if skirt: xs=np.r_[xs[0],xs,xs[-1]]; ys=np.r_[ys[0],ys,ys[-1]]; zf=np.pad(np.asarray(zf,float),1,mode='edge'); zf[[0,-1]]-=skirt; zf[1:-1,[0,-1]]-=skirt      # a hem hanging down all round
    H,Wd=len(ys),len(xs); v=np.stack([*np.meshgrid(xs,ys),zf],-1).reshape(-1,3); ix=np.arange(H*Wd).reshape(H,Wd); q=np.stack([ix[:-1,:-1],ix[:-1,1:],ix[1:,1:],ix[1:,:-1]],-1).reshape(-1,4)
    if hole is not None: c=v[q].mean(1); q=q[~hole(c[:,0],c[:,1])]
    me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],q.tolist()); me.polygons.foreach_set('use_smooth',[True]*len(q)); me.materials.append(m); sc.collection.objects.link(bpy.data.objects.new(name,me)); print(name,len(q),'%.0fs'%(time.time()-t0),flush=True)
for C_,m,nm in((CN,RN,'near'),(CF,RF_,'far')):
    X0,X1,Y0,Y1,R=C_['box']; gs=C_['gs']; g=C_['gm'][::2,::2]; sheet('g_'+nm,X0+(np.arange(g.shape[1])*2+.5)*gs,Y0+(np.arange(g.shape[0])*2+.5)*gs,g,m,HOLE if nm=='near' else None,skirt=16.)
vd=np.vectorize(dem); xs=np.arange(-7000,7001,70.); ys=np.arange(-7000,13001,70.); under=lambda x,y,e=0.:((x>-1270+e)&(x<1470-e)&(y>-870+e)&(y<3290-e))|((x>-2660+e)&(x<2860-e)&(y>3310+e)&(y<10260-e))
gx_,gy_=np.meshgrid(xs,ys); sheet('g_valley',xs,ys,vd(gx_,gy_)-1.2-9*under(gx_,gy_),RS,lambda x,y:under(x,y,150.))      # it runs on for 150 m, lower, below the scanned sheets: no crack to the sky at their edges
m,t,b=mat('mount'); geo=t.new('ShaderNodeNewGeometry'); s=t.new('ShaderNodeSeparateXYZ'); t.l.new(geo.outputs['Position'],s.inputs[0]); c=t.new('ShaderNodeCombineXYZ'); t.set(c.inputs[0],(E(t,s.outputs[0])+60000)/120000); t.set(c.inputs[1],(E(t,s.outputs[1])+60000)/120000); i=t.new('ShaderNodeTexImage',extension='EXTEND'); i.image=bpy.data.images.load(os.path.abspath('sat_wide.png')); t.l.new(c.outputs[0],i.inputs[0]); t.set(b.inputs['Base Color'],t.mul(E(t,i.outputs[0]),.85)); b.inputs['Roughness'].default_value=.95
xs=np.arange(-60000,60001,150.); sheet('g_mount',xs,xs,vd(*np.meshgrid(xs,xs))-(np.hypot(*np.meshgrid(xs,xs))**2)/12742000*.86-6,m,lambda x,y:(x>-6900)&(x<6900)&(y>-6900)&(y<12900))
for m_ in bpy.data.materials: m_.cycles.emission_sampling='NONE'
# whole-valley street lights and traffic come from the real street map
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUTB),compress=False); print('saved %.0fs'%(time.time()-t0))
