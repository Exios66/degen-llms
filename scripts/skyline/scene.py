"""Real Las Vegas in Cycles. python scene.py '{"place":"foundation_room","hour":"dusk","w":1024,"h":512,"fov":80,"spp":64,"out":"x.png"}'"""
import os,bpy,bmesh,sys,json,math,pickle,random,numpy as np,shapely,time
from mathutils import Vector,Matrix
from mathutils.geometry import tessellate_polygon
from nodes import *
A=dict(place='foundation_room',hour='dusk',w=1024,h=512,fov=80,spp=64,pitch=-4,out='x.png',area='near'); A.update(json.loads(sys.argv[1])); t0=time.time()
D=json.load(open('data.json')); P={**D['P'][A['place']],**A.get('at',{})}; BY={b['key']:b for b in D['B']}
C=pickle.load(open(A['area']+'.pkl','rb'))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'
NIGHT={'day':0,'dawn':.35,'dusk':.75,'night':1}[A['hour']]
SKIN=json.load(open('skins.json'))
rnd=random.Random(4)
STUCCO=[0xc4ae8c,0xcbb99c,0xb79c7a,0xd0c4ae,0xa88e72,0xbdb09f,0xb09c84,0x9f9688]
def style(key,h,area,seed):
    s=SKIN.get(key or '')
    if s: return s
    r=random.Random(seed)
    if h>28: return dict(wall=r.choice([0xcfc0a6,0xbdae96,0xa8947a,0xd2ccc0,0x98a0a5]),glass=r.choice([0x35505c,0x2c3c48,0x4a5a60]),bay=r.choice([3.4,3.8,4.2]),storey=3.2,fw=r.uniform(.5,.75),fh=r.uniform(.45,.62),lit=.34,metal=.25)
    if h>9: return dict(wall=r.choice(STUCCO),glass=0x2c3a42,bay=4,storey=3.4,fw=.42,fh=.42,lit=.3,metal=.1)
    return dict(wall=r.choice(STUCCO),glass=0x2a343a,bay=6,storey=4.6,fw=.5,fh=.4,lit=.3,metal=.05)
# ---- one mesh for every wall and roof
V=[];F=[];UV=[];MI=[];W=[];G=[];Q1=[];Q2=[]
def face(pts,uv,mi,st,seed):
    n=len(V); V.extend(pts); F.append(tuple(range(n,n+len(pts)))); UV.extend(uv); MI.append(mi)
    W.append((*srgb(st['wall']),1)); G.append((*srgb(st['glass']),1)); Q1.append((st['bay']/10,st['storey']/10,st['fw'],st['fh'])); Q2.append((st['lit'],st['metal'],seed,st.get('floor0',0)))
def prism(p,a,b,z,st,seed,par=.9):
    lo=z+a; hi=z+b
    for r in [p.exterior,*p.interiors]:
        c=list(r.coords)[:-1]
        if (not r.is_ccw)==(r is p.exterior): c=c[::-1]
        u=0
        for i in range(len(c)):
            x0,y0=c[i][:2]; x1,y1=c[(i+1)%len(c)][:2]; d=math.hypot(x1-x0,y1-y0); k=max(1,round(d/st['bay']))*st['bay']; us=k if d>st['bay']*.6 else 0
            face([(x0,y0,lo),(x1,y1,lo),(x1,y1,hi+par),(x0,y0,hi+par)],[(u,a),(u+us,a),(u+us,b+par),(u,b+par)],0,st,seed); u+=us+st['bay']*7
    try: ts=shapely.constrained_delaunay_triangles(p).geoms
    except Exception: ts=[]
    for q in ts:
        c=list(q.exterior.coords)[:3]
        if not q.exterior.is_ccw: c=c[::-1]
        face([(x,y,hi) for x,y,*_ in c],[(x,y) for x,y,*_ in c],1,st,seed)
SKIP=set(A.get('skip',[]))|{'luxor_pyramid','luxor_sphinx','luxor_obelisk','allegiant','ballpark','sphere','eiffel','high_roller','strat','guitar'}
for i,(w,a,b,z,key,lev,src) in enumerate(C['solids']):
    if key in SKIP: continue
    p=shapely.from_wkb(w); st=style(key,b,p.area,hash(key) if key else i); seed=((hash(key or i)*7919)%1000)/1000
    if key==A.get('inside'): continue
    prism(p,a,b,z,st,seed)
print(len(F),'faces %.0fs'%(time.time()-t0))
me=bpy.data.meshes.new('city'); me.from_pydata(V,[],F); ul=me.uv_layers.new(name='m'); ul.data.foreach_set('uv',np.array(UV,np.float32).ravel()); me.polygons.foreach_set('material_index',MI)
for n,a in(('wall',W),('glass',G),('q1',Q1),('q2',Q2)): at=me.attributes.new(n,'FLOAT_COLOR','FACE'); at.data.foreach_set('color',np.array(a,np.float32).ravel())
ob=bpy.data.objects.new('city',me); sc.collection.objects.link(ob)
# ---- materials
def mat(name): m=bpy.data.materials.new(name); m.use_nodes=True; t=T(m.node_tree); return m,t,m.node_tree.nodes['Principled BSDF']
def comp(t,name): n=t.new('ShaderNodeSeparateColor'); t.set(n.inputs[0],t.attr(name,'Color')); a=t.attr(name,'Alpha'); return [E(t,o) for o in n.outputs[:3]]+[a]
m,t,b=mat('facade'); uv=t.new('ShaderNodeUVMap',uv_map='m'); sp=t.new('ShaderNodeSeparateXYZ'); t.l.new(uv.outputs[0],sp.inputs[0]); u,v=E(t,sp.outputs[0]),E(t,sp.outputs[1])
bay,sto,fw,fh=comp(t,'q1'); bay=bay*10; sto=sto*10; lit,met,seed,fl0=comp(t,'q2')
cu=u/bay; cv=v/sto; iu=cu.floor(); iv=cv.floor(); fu=cu.fract(); fv=cv.fract()
inu=((fu-.5).abs()*2)<fw; inv=((fv-.52).abs()*2)<fh; pane=inu*inv*(v>(sto*.95))
mull=(((fu*2).fract()-.5).abs()*2)<.955; pane=pane*mull
cell=t.rand(iu,iv,seed*977); room=t.rand((iu*.5).floor(),iv,seed*977+3); fl=t.rand(iv,seed*311,9)
wallc=t.attr('wall','Color'); geo=t.new('ShaderNodeNewGeometry'); pos=geo.outputs['Position']
dirt=t.noise(pos,.05,4); band=1-(fv<.05)*.22; wc=t.mul(wallc,(dirt*.35+.8)*band)
glassc=t.mul(t.attr('glass','Color'),cell*.35+.8)
blind=(t.rand(iu,iv,seed*977+7)<.35)*((fv-.52)/fh+.5>t.rand(iu,iv,55)); gc=t.mix(blind*(1-met)*.55,glassc,(.45,.42,.37))
t.set(b.inputs['Base Color'],t.mix(pane,wc,gc)); t.set(b.inputs['Roughness'],pane*(-.72)+.8); t.set(b.inputs['Metallic'],pane*met)
# every pane sits a hair out of true, so towers ripple as they reflect
nv=t.new('ShaderNodeVectorMath',operation='SUBTRACT'); t.set(nv.inputs[0],t.rand(iu,iv,seed*977+1,'Color')); nv.inputs[1].default_value=(.5,.5,.5)
na=t.new('ShaderNodeVectorMath',operation='ADD'); t.set(na.inputs[0],t.mul(E(t,nv.outputs[0]),pane*.022)); t.l.new(geo.outputs['Normal'],na.inputs[1]); t.l.new(na.outputs[0],b.inputs['Normal'])
on=(room<(lit*NIGHT*(fl*.5+.75)))*pane; warm=t.mix(t.rand(iu,iv,seed*13+5),(1,.56,.24),(1,.82,.6)); cool=t.rand(iu,iv,77)>.9; ec=t.mix(cool,warm,(.72,.86,1))
drape=((fu*9).fract()-.5).abs()*.5+.75; glow=on*(cell*1.5+.25)*drape*((fv*.7)+.55)*(6.5 if NIGHT>.5 else 3)
t.set(b.inputs['Emission Color'],ec); t.set(b.inputs['Emission Strength'],glow); me.materials.append(m)
m,t,b=mat('roof'); geo=t.new('ShaderNodeNewGeometry'); img=t.new('ShaderNodeTexImage'); img.image=bpy.data.images.load('/tmp/claude-0/s/318315499489/scratchpad/render/'+A['area']+'_i.png'); X0,X1,Y0,Y1,R=C['box']
def ground_uv(t,geo):
    s=t.new('ShaderNodeSeparateXYZ'); t.l.new(geo.outputs['Position'],s.inputs[0]); c=t.new('ShaderNodeCombineXYZ'); t.set(c.inputs[0],(E(t,s.outputs[0])-X0)/(X1-X0)); t.set(c.inputs[1],1-(E(t,s.outputs[1])-Y0)/(Y1-Y0)); return c.outputs[0]
t.l.new(ground_uv(t,geo),img.inputs[0]); I=t.new('ShaderNodeRGBToBW'); t.l.new(img.outputs[0],I.inputs[0]); I=E(t,I.outputs[0])
t.set(b.inputs['Base Color'],t.mul(t.mix(.5,t.ramp(I,[(0,(.10,.095,.09)),(.5,(.34,.32,.29)),(1,(.62,.6,.56))]),t.attr('wall','Color')),t.noise(geo.outputs['Position'],.2)*.5+.6)); b.inputs['Roughness'].default_value=.85; me.materials.append(m)
# ---- ground
gm=C['gm']; gs=C['gs']; st=2; g=gm[::st,::st]; H,Wd=g.shape; xs=X0+(np.arange(Wd)*st+.5)*gs; ys=Y0+(np.arange(H)*st+.5)*gs; vv=np.stack([*np.meshgrid(xs,ys),g],-1).reshape(-1,3); idx=np.arange(H*Wd).reshape(H,Wd); q=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4)
gme=bpy.data.meshes.new('ground'); gme.from_pydata(vv.tolist(),[],q.tolist()); gme.polygons.foreach_set('use_smooth',[True]*len(q)); go=bpy.data.objects.new('ground',gme); sc.collection.objects.link(go)
m,t,b=mat('ground'); geo=t.new('ShaderNodeNewGeometry'); img=t.new('ShaderNodeTexImage'); img.image=bpy.data.images[0]; t.l.new(ground_uv(t,geo),img.inputs[0]); I=t.new('ShaderNodeRGBToBW'); t.l.new(img.outputs[0],I.inputs[0]); I=E(t,I.outputs[0])
t.set(b.inputs['Base Color'],t.mul(t.ramp(I,[(0,(.028,.028,.03)),(.22,(.06,.058,.057)),(.45,(.2,.17,.135)),(.75,(.36,.31,.25)),(1,(.6,.57,.52))]),t.noise(geo.outputs['Position'],.08)*.5+.7)); b.inputs['Roughness'].default_value=.75; gme.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=60000,location=(0,0,-14)); m,t,b=mat('desert'); b.inputs['Base Color'].default_value=(.2,.15,.11,1); bpy.context.object.data.materials.append(m)
exec(open('props.py').read())
exec(open('light.py').read())
