# ---- instanced things, all placed from the scan: palms, trees, cars, lamps
def link(o): sc.collection.objects.link(o); return o
def mesh(name,v,f,mats,mi=None,smooth=False):
    q=bpy.data.meshes.new(name); q.from_pydata(v,[],f); [q.materials.append(x) for x in mats]
    if mi: q.polygons.foreach_set('material_index',mi)
    if smooth: q.polygons.foreach_set('use_smooth',[True]*len(q.polygons))
    return q
def simple(name,col,rough=.7,metal=0,emit=None,es=0):
    m,t,b=mat(name); b.inputs['Base Color'].default_value=(*srgb(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit is not None: b.inputs['Emission Color'].default_value=(*srgb(emit),1); b.inputs['Emission Strength'].default_value=es
    return m
trunk=simple('trunk',0x6f5a44); m,t,b=mat('leaf'); oi=t.new('ShaderNodeObjectInfo'); t.set(b.inputs['Base Color'],t.ramp(E(t,oi.outputs['Random']),[(0,(.035,.075,.02)),(1,(.09,.13,.04))])); b.inputs['Subsurface Weight'].default_value=.1; leaf=m
def palm(seed):
    r=random.Random(seed); v=[];f=[];mi=[]
    for k in range(5):
        for a in range(6): q=.022*(1.2-k*.12)+(.012 if k==0 else 0); v.append((q*math.cos(a*1.047)+.02*math.sin(k*.5+seed),q*math.sin(a*1.047),k*.21))
    for k in range(4):
        for a in range(6): f.append((k*6+a,k*6+(a+1)%6,k*6+6+(a+1)%6,k*6+6+a)); mi.append(0)
    for i in range(34):
        a=i*2.399+r.random(); up=1.1-(i/34)*1.9+r.uniform(-.1,.1); L=r.uniform(.2,.27); px,pz=0,.84; w=.016; prev=None
        for s in range(6):
            p=(px*math.cos(a)+.02,px*math.sin(a),pz); ww=w*(1.4 if 0<s<4 else .35); n=len(v); v+= [(p[0]-math.sin(a)*ww,p[1]+math.cos(a)*ww,p[2]-ww*.7),(p[0],p[1],p[2]),(p[0]+math.sin(a)*ww,p[1]-math.cos(a)*ww,p[2]-ww*.7)]
            if s: f+=[(n-3,n-2,n+1,n),(n-2,n-1,n+2,n+1)]; mi+=[1,1]
            px+=L/5*math.cos(up); pz+=L/5*math.sin(up); up-=.42
    return mesh('palm',v,f,[trunk,leaf],mi)
def tree(seed):
    r=random.Random(seed); v=[];f=[];mi=[]
    v+=[(.03,0,0),(-.02,.03,0),(-.02,-.03,0),(0,0,.5)]; f+=[(0,1,3),(1,2,3),(2,0,3)]; mi+=[0]*3
    for i in range(420):
        a=r.uniform(0,6.28); z=r.uniform(-1,1); q=r.random()**.35; s=math.sqrt(1-z*z); c=Vector((.42*q*s*math.cos(a),.42*q*s*math.sin(a),.66+.34*q*z)); n=Vector((r.uniform(-1,1),r.uniform(-1,1),r.uniform(-.4,1))).normalized(); u=n.orthogonal().normalized()*.05; w=n.cross(u); k=len(v); v+=[tuple(c-u-w),tuple(c+u-w),tuple(c+u+w),tuple(c-u+w)]; f.append((k,k+1,k+2,k+3)); mi.append(1)
    return mesh('tree',v,f,[trunk,leaf],mi)
palms=[palm(i) for i in range(4)]; trees=[tree(i) for i in range(3)]
cam_xy=np.array([P['x'],P['y']]); T0=C['trees']; dcam=np.hypot(T0[:,0]-cam_xy[0],T0[:,1]-cam_xy[1]); 
seen0=lambda x,y: abs((math.atan2(x-P['x'],y-P['y'])-math.radians(A.get('bearing',P['bearing']))+math.pi)%(2*math.pi)-math.pi)<math.radians(A['fov']/2+10)
for i in np.where((dcam<A.get('trees',2600))&(dcam>5))[0]:
    x,y,z,h=T0[i]
    if not seen0(x,y): continue
    is_palm=h>7.5 or rnd.random()<.35; o=link(bpy.data.objects.new('t',rnd.choice(palms if is_palm else trees))); o.location=(x,y,z); o.rotation_euler=(0,0,rnd.uniform(0,6.28)); k=h*1.12; w=max(k*.8,9) if is_palm else k*rnd.uniform(.9,1.2); o.scale=(w,w,k)
carv=[(-2.2,-.9,.3),(2.2,-.9,.3),(2.2,.9,.3),(-2.2,.9,.3),(-2.2,-.9,.9),(2.2,-.85,.8),(2.2,.85,.8),(-2.2,.9,.9),(-1.5,-.7,1.45),(.6,-.7,1.45),(.6,.7,1.45),(-1.5,.7,1.45),(-2.0,-.8,.95),(1.4,-.8,.9),(1.4,.8,.9),(-2,.8,.95)]
carf=[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(12,13,9,8),(13,14,10,9),(14,15,11,10),(15,12,8,11),(8,9,10,11)]
m,t,b=mat('paint'); oi=t.new('ShaderNodeObjectInfo'); t.set(b.inputs['Base Color'],t.ramp(E(t,oi.outputs['Random']),[(0,(.6,.6,.6)),(.3,(.02,.02,.025)),(.5,(.25,.26,.28)),(.7,(.75,.74,.72)),(.85,(.25,.02,.02)),(1,(.03,.07,.2))])); b.inputs['Roughness'].default_value=.25; b.inputs['Coat Weight'].default_value=.6; paint=m
for q in m.node_tree.nodes:
    if q.type=='VALTORGB': q.color_ramp.interpolation='CONSTANT'
glassm=simple('carglass',0x0c1013,.05); carm=mesh('car',carv,carf,[paint,glassm],[0]*5+[1]*4+[0])
for x,y,z,a in C['cars']:
    if math.hypot(x-P['x'],y-P['y'])<A.get('cars',1300) and seen0(x,y): o=link(bpy.data.objects.new('c',carm)); o.location=(x,y,z); o.rotation_euler=(0,0,a)
def gz(x,y):
    for c in (C,CFAR):
        X0,X1,Y0,Y1,R=c['box']
        if X0<x<X1 and Y0<y<Y1: gm=c['gm']; gs=c['gs']; return float(gm[min(int((y-Y0)/gs),gm.shape[0]-1),min(int((x-X0)/gs),gm.shape[1]-1)])
    return dem(x,y)-1
Lv=[];Lf=[];Lm=[]
def dot(x,y,z,r,k):
    n=len(Lv); Lv.extend([(x-r,y,z),(x+r,y,z),(x,y-r,z),(x,y+r,z),(x,y,z-r),(x,y,z+r)]); Lf.extend([(n+a,n+b,n+c) for a,b,c in((0,2,5),(2,1,5),(1,3,5),(3,0,5),(2,0,4),(1,2,4),(3,1,4),(0,3,4))]); Lm.extend([k]*8)
li=np.load('lights.npz'); L=li['L']; CR=li['CAR']; be_=math.radians(A.get('bearing',P['bearing'])); hf=math.radians(A['fov']/2+6)
def seen(x,y): return abs((math.atan2(x-P['x'],y-P['y'])-be_+math.pi)%(2*math.pi)-math.pi)<hf
PX=math.radians(A['fov'])/A['w']   # a lamp never shrinks below about a third of a pixel: it dims instead
if NIGHT>0:
    for x,y,h,s,cool in L:
        d=math.hypot(x-P['x'],y-P['y'])
        if 14<d<9000 and seen(x,y): r=max(.22,d*PX*.34); dot(float(x),float(y),gz(x,y)+float(h),r,3 if cool and int(x)%3==0 else 0)
for x,y,a,s in CR:
    d=math.hypot(x-P['x'],y-P['y'])
    if not(16<d<7000 and seen(x,y)): continue
    x,y,a=float(x),float(y),float(a); z=gz(x,y)
    if d<1800: o=link(bpy.data.objects.new('c',carm)); o.location=(x,y,z); o.rotation_euler=(0,0,a)
    if NIGHT>0:
        c_,s_=math.cos(a),math.sin(a); toward=((P['x']-x)*c_+(P['y']-y)*s_)>0; r=max(.13,d*PX*.33)
        for e in((-.62,.62) if d<900 else (0,)): dot(x+(2.35 if toward else -2.35)*c_-s_*e,y+(2.35 if toward else -2.35)*s_+c_*e,z+.75,r,1 if toward else 2)
n_=NIGHT; lamps=[simple('lamp',0xffffff,emit=0xffc27a,es=7*n_),simple('head',0xffffff,emit=0xfff1d6,es=9*n_),simple('tail',0xff2010,emit=0xff1a08,es=4*n_),simple('lampc',0xffffff,emit=0xdfe9ff,es=6*n_)]
if Lv: link(bpy.data.objects.new('dots',mesh('dots',Lv,Lf,lamps,Lm)))
print('props %.0fs'%(time.time()-t0),len(bpy.data.objects))
exec(open('special.py').read())
