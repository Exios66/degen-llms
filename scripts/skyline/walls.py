# ruff: noqa: F821 (a part of build.py: runs there with exec and shares its names)
# ---- the plain buildings: an outline and a height become walls with rows of windows, rooms behind some of them, and a roof. Run by build.py, shares its names
STUCCO=[0xc4ae8c,0xcbb99c,0xb79c7a,0xd0c4ae,0xa88e72,0xbdb09f,0xb09c84,0x9f9688]
def style(key,h,area,seed):
    s=SKIN.get(key or '')
    if s: return s
    r=random.Random(seed)
    if h>28: return dict(wall=r.choice([0xcfc0a6,0xbdae96,0xa8947a,0xd2ccc0,0x98a0a5]),glass=r.choice([0x35505c,0x2c3c48,0x4a5a60]),bay=r.choice([3.4,3.8,4.2]),storey=3.2,fw=r.uniform(.5,.75),fh=r.uniform(.45,.62),lit=.34,metal=.25)
    if h>9: return dict(wall=r.choice(STUCCO),glass=0x2c3a42,bay=4,storey=3.4,fw=.42,fh=.42,lit=.3,metal=.1)
    return dict(wall=r.choice(STUCCO),glass=0x2a343a,bay=6,storey=4.6,fw=.5,fh=.4,lit=.3,metal=.05)
# ---- one mesh for many walls and roofs
V=[];F=[];UV=[];MI=[];W=[];G=[];Q1=[];Q2=[]
def fresh():
    global V,F,UV,MI,W,G,Q1,Q2          # begin the next mesh
    V,F,UV,MI,W,G,Q1,Q2=([] for _ in range(8))
def face(pts,uv,mi,st,seed):
    n=len(V); V.extend(pts); F.append(tuple(range(n,n+len(pts)))); UV.extend(uv); MI.append(mi)
    W.append((*srgb(st['wall']),1)); G.append((*srgb(st['glass']),1)); Q1.append((st['bay']/10,st['storey']/10,st['fw'],st['fh'])); Q2.append((st['lit'],st['metal'],seed,st.get('flood',0)))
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
# ---- their material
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
blind=(t.rand(iu,iv,seed*977+7)<.35)*((fv-.52)/fh+.5>t.rand(iu,iv,55)); gc=t.mix(blind*(1-met)*.55,glassc,(.36,.33,.28))
t.set(b.inputs['Base Color'],t.mix(pane,wc,gc)); t.set(b.inputs['Roughness'],pane*(-.72)+.8); t.set(b.inputs['Metallic'],pane*met)
# every pane sits a hair out of true, so towers ripple as they reflect
nv=t.new('ShaderNodeVectorMath',operation='SUBTRACT'); t.set(nv.inputs[0],t.rand(iu,iv,seed*977+1,'Color')); nv.inputs[1].default_value=(.5,.5,.5)
na=t.new('ShaderNodeVectorMath',operation='ADD'); t.set(na.inputs[0],t.mul(E(t,nv.outputs[0]),pane*.022)); t.l.new(geo.outputs['Normal'],na.inputs[1]); t.l.new(na.outputs[0],b.inputs['Normal'])
on=(room<(lit*night(t)*(fl*.5+.75)))*pane; warm=t.mix(t.rand(iu,iv,seed*13+5),(1,.42,.13),(1,.68,.36)); cool=t.rand(iu,iv,77)>.9; ec=t.mix(cool,warm,(.72,.86,1))
drape=((fu*9).fract()-.5).abs()*.5+.75; glow=on*(cell*1.5+.25)*drape*((fv*.7)+.55)*1.15
t.set(b.inputs['Emission Color'],ec); t.set(b.inputs['Emission Strength'],glow); FAC=m
