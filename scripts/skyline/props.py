# ruff: noqa: B007, F821, UP031 (a part of shot.py: runs there with exec and shares its names; short number formats and loops stay as they are)
# ---- instanced things, all placed from the scan: palms, trees, hedges, cars, lamps
def link(o): sc.collection.objects.link(o); return o
def mesh(name,v,f,mats,mi=None,smooth=False):
    q=bpy.data.meshes.new(name); q.from_pydata([tuple(map(float,p)) for p in v],[],f); [q.materials.append(x) for x in mats]
    if mi: q.polygons.foreach_set('material_index',mi)
    if smooth: q.polygons.foreach_set('use_smooth',[True]*len(q.polygons))
    return q
def simple(name,col,rough=.7,metal=0,emit=None,es=0,group='FLOODS'):
    """plain paint; `emit` with strength `es` glows with its group of lights"""
    m,t,b=mat(name); b.inputs['Base Color'].default_value=(*srgb(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; m.cycles.emission_sampling='NONE'
    if emit is not None: b.inputs['Emission Color'].default_value=(*srgb(emit),1); t.set(b.inputs['Emission Strength'],grp(t,group)*es)
    return m
LOW=P['eye']<20; CLEAR=float(A.get('clear',60 if LOW else 0))       # nothing within 60 m of someone on the ground: the game's own set stands there
be_=math.radians(A.get('bearing',P['bearing'])); hf=math.radians(min(A['fov']/2+8,180)); PX=math.radians(A['fov'])/A['w']
def seen(x,y): return abs((math.atan2(x-P['x'],y-P['y'])-be_+math.pi)%(2*math.pi)-math.pi)<hf
def town(t,b,bc,k=1.0,up=0):
    """anything small that stands in a street takes the light of the street"""
    oi=t.new('ShaderNodeNewGeometry'); x,y,z=xyz(t,oi.outputs['Position']); t.set(b.inputs['Emission Color'],t.mul(vmul(t,bc,streetlight(t,x,y)),grp(t,'STREETS')*k)); b.inputs['Emission Strength'].default_value=1
def leafy(name,a,b_,dead=False,rough=.55):
    """a leaf lets a third of the sun through; lamp light is poor in green, so by night leaves go olive"""
    m=bpy.data.materials.new(name); m.use_nodes=True; t=T(m.node_tree); m.node_tree.nodes.clear(); o=t.new('ShaderNodeOutputMaterial'); oi=t.new('ShaderNodeObjectInfo'); geo=t.new('ShaderNodeNewGeometry'); v=t.noise(geo.outputs['Position'],1.3,1)
    c=t.mix((E(t,oi.outputs['Random'])*.7+v*.45).clamp(),a,b_); d=t.new('ShaderNodeBsdfDiffuse'); t.set(d.inputs[0],c); tr=t.new('ShaderNodeBsdfTranslucent'); t.set(tr.inputs[0],t.mul(vmul(t,c,(1.15,1.25,.6)),1)); g=t.new('ShaderNodeBsdfGlossy'); g.inputs[0].default_value=(1,1,1,1); g.inputs['Roughness'].default_value=.42
    s1=t.new('ShaderNodeMixShader'); s1.inputs[0].default_value=.12 if dead else .36; t.l.new(d.outputs[0],s1.inputs[1]); t.l.new(tr.outputs[0],s1.inputs[2]); s2=t.new('ShaderNodeMixShader'); s2.inputs[0].default_value=0 if dead else .045; t.l.new(s1.outputs[0],s2.inputs[1]); t.l.new(g.outputs[0],s2.inputs[2])
    x,y,z=xyz(t,geo.outputs['Position']); e=t.new('ShaderNodeEmission'); t.set(e.inputs[0],vmul(t,t.mix(.45,c,(.085,.080,.055)),streetlight(t,x,y))); t.set(e.inputs[1],grp(t,'STREETS')*.6); ad=t.new('ShaderNodeAddShader'); t.l.new(s2.outputs[0],ad.inputs[0]); t.l.new(e.outputs[0],ad.inputs[1]); t.l.new(ad.outputs[0],o.inputs[0]); m.cycles.emission_sampling='NONE'; return m
m,t,b=mat('trunk'); geo=t.new('ShaderNodeTexCoord'); x,y,z=xyz(t,geo.outputs['Object']); ring=((z*5.5).fract()-.5).abs(); bc=t.mul(t.mix(t.noise(geo.outputs['Object'],2.2,3),(.20,.155,.115),(.34,.285,.225)),ring*.5+.75); t.set(b.inputs['Base Color'],bc); b.inputs['Roughness'].default_value=.95; town(t,b,bc); m.cycles.emission_sampling='NONE'; trunk=m
fan_leaf=leafy('leaf_fan',(.040,.075,.018),(.085,.130,.034)); date_leaf=leafy('leaf_date',(.055,.085,.045),(.105,.135,.070)); dry_leaf=leafy('leaf_dry',(.20,.135,.075),(.30,.215,.125),True)
green=[leafy('leaf_mesquite',(.060,.085,.032),(.115,.140,.055)),leafy('leaf_pine',(.022,.042,.016),(.045,.070,.026)),leafy('leaf_olive',(.055,.070,.042),(.105,.120,.078)),leafy('leaf_ficus',(.030,.058,.014),(.060,.098,.026))]
def rod(v,f,mi,a,b,ra,rb,n,k):
    a,b=Vector(a),Vector(b); d=(b-a).normalized(); u=d.orthogonal().normalized(); w=d.cross(u); s=len(v)
    for p,r in((a,ra),(b,rb)): v+=[tuple(p+(u*math.cos(i*2*math.pi/n)+w*math.sin(i*2*math.pi/n))*r) for i in range(n)]
    f+=[(s+i,s+(i+1)%n,s+n+(i+1)%n,s+n+i) for i in range(n)]; mi+=[k]*n
def stem(kind,seed):
    """one metre of trunk, stretched to height by the instance: slim for the Mexican fan palm, stouter and rough for the date palm"""
    r=random.Random(seed); v=[];f=[];mi=[]; n=10; K=14; bend=r.uniform(.2,.7)
    for k in range(K+1):
        z=k/K; q=(.24 if kind=='fan' else .27)*(1-.28*z if kind=='fan' else 1); q+= .16*math.exp(-z*22) if kind=='fan' else .06*math.exp(-z*14); lx=bend*(z*z-z)
        for a in range(n): v.append(((q+r.uniform(-.012,.012))*math.cos(a*2*math.pi/n)+lx,(q+r.uniform(-.012,.012))*math.sin(a*2*math.pi/n),z))
    for k in range(K):
        for a in range(n): f.append((k*n+a,k*n+(a+1)%n,k*n+n+(a+1)%n,k*n+n+a)); mi.append(0)
    return mesh('stem',v,f,[trunk],mi,True)
def crown_fan(seed):
    """Washingtonia robusta: a tight ball of folded fans on thin stalks, the dead ones hanging under it as a skirt"""
    r=random.Random(seed); v=[];f=[];mi=[]
    def fan(a,up,stalk,R,k,fold):
        ca,sa=math.cos(a),math.sin(a); d=Vector((ca*math.cos(up),sa*math.cos(up),math.sin(up))); side=Vector((-sa,ca,0)); nrm=d.cross(side).normalized(); o=Vector((ca*.12,sa*.12,r.uniform(-.15,.25))); e=o+d*stalk+Vector((0,0,-stalk*stalk*.12))
        s=len(v); w=side*.018; v.extend([tuple(o-w),tuple(o+w),tuple(e+w),tuple(e-w)]); f.append((s,s+1,s+2,s+3)); mi.append(k)
        n=15; roll=r.uniform(-.35,.35); side=(side*math.cos(roll)+nrm*math.sin(roll)); nrm=d.cross(side).normalized()
        for i in range(n):
            q=(i/(n-1)-.5)*3.5; dd=(d*math.cos(q)+side*math.sin(q)); pp=(side*math.cos(q)-d*math.sin(q)); L=R*(.78+.22*math.cos(q*.8))*r.uniform(.9,1.05); droop=Vector((0,0,-1))*L*r.uniform(.16,.34)*(1.6 if k==2 else 1); mid=e+dd*L*.55+nrm*(fold*(.06 if i%2 else -.06)); tip=e+dd*L+droop; hw=R*.062; s=len(v)
            v.extend([tuple(e),tuple(mid-pp*hw),tuple(tip),tuple(mid+pp*hw)]); f.append((s,s+1,s+2,s+3)); mi.append(k)
    N=38
    for i in range(N): t_=i/N; fan(i*2.39996+r.uniform(-.2,.2),1.35-t_*1.95+r.uniform(-.12,.12),r.uniform(.75,1.15)*(1 if t_>.15 else .7),r.uniform(.62,.82),1,1)
    for i in range(16): fan(i*2.39996+r.uniform(-.3,.3),1.45-i/16*2.1,r.uniform(.12,.34),r.uniform(.46,.62),1,1)      # the heart: seen from below the crown is closed
    M=r.choice([10,26,40])
    for i in range(M): fan(i*2.39996+r.uniform(-.3,.3),-.95-.5*(i/M)+r.uniform(-.1,.1),r.uniform(.5,.9)+1.0*(i/M)*(M>20),r.uniform(.5,.7),2,.4)
    return mesh('crown_fan',v,f,[trunk,fan_leaf,dry_leaf],mi)
def crown_date(seed):
    """Phoenix dactylifera: long feathered fronds that rise and arch over, grey-green, ends drooping"""
    r=random.Random(seed); v=[];f=[];mi=[]; N=46
    for i in range(N):
        a=i*2.39996+r.uniform(-.15,.15); t_=i/N; up=1.42-t_*1.75+r.uniform(-.1,.1); L=r.uniform(3.2,4.1)*(1-.15*(t_<.1)); p=Vector((math.cos(a)*.15,math.sin(a)*.15,r.uniform(0,.35)-t_*.3)); S=9; prev=None; dry=1 if t_<.93 else 2
        for s in range(S+1):
            d=Vector((math.cos(a)*math.cos(up),math.sin(a)*math.cos(up),math.sin(up))); side=Vector((-math.sin(a),math.cos(a),0)); nrm=side.cross(d).normalized()
            if prev is not None: k=len(v); w=side*.022*(1.4-s/S); v.extend([tuple(prev-w),tuple(prev+w),tuple(p+w*.8),tuple(p-w*.8)]); f.append((k,k+1,k+2,k+3)); mi.append(dry)
            if s>0:
                for e in(-1,1):
                    for q in(0,.34,.67):
                        l=(.56*math.sin(min(1,(s+q)/S*1.25+.12)*math.pi*.80)+.10); o=p-d*(L/S)*q; dd=(d*.62+side*e*.78+nrm*.34).normalized(); tip=o+dd*l+Vector((0,0,-l*l*.28)); w=d*.030; k=len(v); v.extend([tuple(o-w),tuple(o+w),tuple(tip+w*.25),tuple(tip-w*.25)]); f.append((k,k+1,k+2,k+3)); mi.append(dry)
            prev=p.copy(); p=p+d*(L/S); up-=.11+.16*(s/S)
    for i in range(16): a=r.uniform(0,6.28); rod(v,f,mi,(.18*math.cos(a),.18*math.sin(a),-.05-r.random()*.7),(.42*math.cos(a),.42*math.sin(a),.25-r.random()*.6),.05,.03,3,2)    # cut stubs under the crown
    return mesh('crown_date',v,f,[trunk,date_leaf,dry_leaf],mi)
def tree(seed,kind):
    """a leafy tree one metre high: limbs, then clouds of small leaves hung on them. mesquite: wide and thin; pine: a dark cone; olive: grey and round; ficus: dense"""
    r=random.Random(seed); v=[];f=[];mi=[]; ends=[]
    def grow(p,d,L,R,lev):
        e=p+d*L; rod(v,f,mi,p,e,R,R*.62,5,0)
        if lev==0: ends.append(e); return
        for _i in range(3 if lev>1 else 4):
            a=r.uniform(0,6.28); s=r.uniform(.45,.95)*(1.25 if kind==0 else 1); q=d.orthogonal().normalized(); w=d.cross(q); grow(e,(d*math.cos(s)+(q*math.cos(a)+w*math.sin(a))*math.sin(s)+Vector((0,0,.18))).normalized(),L*r.uniform(.62,.85),R*.58,lev-1)
        ends.append(e)
    leaf=[]
    if kind==1:
        rod(v,f,mi,(0,0,0),(0,0,.95),.022,.006,6,0)
        for i in range(120): z=.14+.82*(i/120); R=.25*(1-(z-.14)/.86)**.75+.015; a=i*2.4; e=Vector((R*math.cos(a),R*math.sin(a),z-.03)); rod(v,f,mi,(0,0,z),e,.004,.002,3,0); leaf+=[(Vector((0,0,z)).lerp(e,q),.040) for q in(.4,.7,1)]
        per,size=11,.018
    else:
        grow(Vector((0,0,0)),Vector((r.uniform(-.1,.1),r.uniform(-.1,.1),1)).normalized(),.24,.026,3); leaf=[(e,(.085,0,.075,.080)[kind]) for e in ends if e.z>.28]; per,size=((26,0,34,46)[kind],(.017,0,.017,.021)[kind])
    for e,R in leaf:
        for i in range(per):
            g=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.8))); c=e+g*R*.62; n=(g.normalized()+Vector((r.uniform(-.8,.8),r.uniform(-.8,.8),r.uniform(0,1)))).normalized(); u=n.orthogonal().normalized(); a=r.uniform(0,6.28); w=n.cross(u); uu=(u*math.cos(a)+w*math.sin(a))*size*r.uniform(.7,1.3); ww=n.cross(uu)*(.55 if kind!=1 else .3); k=len(v); v.extend([tuple(c-uu),tuple(c-ww),tuple(c+uu),tuple(c+ww)]); f.append((k,k+1,k+2,k+3)); mi.append(1)
    zs=max(p[2] for p in v); v=[(p[0]/zs,p[1]/zs,p[2]/zs) for p in v]; return mesh('tree%d'%kind,v,f,[trunk,green[kind]],mi)
stems={k:[stem(k,i) for i in range(4)] for k in('fan','date')}; crowns={'fan':[crown_fan(i) for i in range(6)],'date':[crown_date(i) for i in range(5)]}; leafs=[[tree(i*7+k,k) for i in range(3)] for k in range(4)]
PUT={}
def put(me,x,y,z,s,a,tilt=(0,0)): PUT.setdefault(me.name,[]).append((x,y,z,tilt[0],tilt[1],a,*s))
def strew():
    """all copies of one mesh hang on the points of one object: seventy thousand objects of their own would cost Blender a gigabyte"""
    for nm,r in PUT.items():
        r=np.array(r,np.float32); src=link(bpy.data.objects.new('src_'+nm,bpy.data.meshes[nm])); src.location=(0,0,-3000); src.hide_render=True; me=bpy.data.meshes.new('at_'+nm); me.vertices.add(len(r)); me.vertices.foreach_set('co',r[:,:3].ravel())
        for k,c in(('rot',3),('size',6)): me.attributes.new(k,'FLOAT_VECTOR','POINT').data.foreach_set('vector',r[:,c:c+3].ravel())
        ng=bpy.data.node_groups.new('strew','GeometryNodeTree'); ng.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); ng.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
        n=ng.nodes; l=ng.links; i=n.new('NodeGroupInput'); o=n.new('NodeGroupOutput'); q=n.new('GeometryNodeInstanceOnPoints'); w=n.new('GeometryNodeObjectInfo'); w.inputs['As Instance'].default_value=True; w.inputs['Object'].default_value=src; l.new(i.outputs[0],q.inputs['Points']); l.new(w.outputs['Geometry'],q.inputs['Instance']); l.new(q.outputs[0],o.inputs[0])
        for nm_,sock in(('rot','Rotation'),('size','Scale')): a=n.new('GeometryNodeInputNamedAttribute'); a.data_type='FLOAT_VECTOR'; a.inputs['Name'].default_value=nm_; l.new(next(k for k in a.outputs if k.enabled and k.name=='Attribute'),q.inputs[sock])
        link(bpy.data.objects.new('at_'+nm,me)).modifiers.new('strew','NODES').node_group=ng
def patch(x,y,s,k): return ((int(x//s)*73856093)^(int(y//s)*19349663)^k)%1000/1000      # rows and groups are planted alike
DATES={(round(a,1),round(b,1)) for a,b in C.get('dates',())}          # where a photograph shows a date palm, whatever grows beside it
def plant(x,y,z,h):
    """the scan gives the place and the height; the kind follows from the height and from what grows beside it"""
    a=rnd.uniform(0,6.28); q=patch(x,y,90,11); rnd.random()
    if h>7.2 or (h>5 and q>.72):
        kind='date' if (h<16 and q>.45) or (round(x,1),round(y,1)) in DATES else 'fan'; top=1.4 if kind=='fan' else 2.6; tall=max(h-top,1.6); w=rnd.uniform(.88,1.12); lean=(rnd.uniform(-.018,.018),rnd.uniform(-.018,.018)); i=rnd.randrange(4)
        put(stems[kind][i],x,y,z-.1,(w,w,tall+.1),a,lean); s=rnd.uniform(.9,1.1)*(1 if kind=='fan' else min(1,.55+h/18)); put(rnd.choice(crowns[kind]),x+tall*math.sin(lean[1]),y-tall*math.sin(lean[0]),z+tall,(s,s,s*rnd.uniform(.92,1.05)),a)
    elif h<1.6: s=h*1.1; put(leafs[3][rnd.randrange(3)],x,y,z-h*.42,(s*1.5,s*1.5,s*1.35),a)
    else:
        k=0 if q<.34 else 2 if q<.55 else 3 if q<.62 else 1 if h>5.5 else 0; s=h*1.06; w=s*(.98,.92,.95,1.0)[k]*rnd.uniform(.88,1.12); put(leafs[k][rnd.randrange(3)],x,y,z-.05,(w,w,s),a)
GONE=lambda x,y: 165<x<482 and 655<y<962      # the Tropicana came down in 2024; the scan still has its garden
reach=A.get('trees',2600 if LOW else 3600); n_=0
for src in (C,CFAR):
    T0=src['trees']; dc=np.hypot(T0[:,0]-P['x'],T0[:,1]-P['y'])
    for i in np.where((dc<reach)&(dc>CLEAR))[0]:
        x,y,z,h=map(float,T0[i])
        if not seen(x,y) or GONE(x,y): continue
        plant(x,y,z,h); n_+=1
        if h<7 and dc[i]<700 and rnd.random()<.8:          # low planting at the foot of the trees
            for _ in range(3): a=rnd.uniform(0,6.28); d=rnd.uniform(.8,3); xx,yy=x+d*math.cos(a),y+d*math.sin(a); math.hypot(xx-P['x'],yy-P['y'])>CLEAR and plant(xx,yy,gz(xx,yy),rnd.uniform(.5,1.2))
print(n_,'trees %.0fs'%(time.time()-t0))
# ---- cars: a body drawn as one skin over eleven ribs, with wheels, glass and lamps
def carmesh(kind):
    #  x, sill, belt, roof, half width at belt, half width at roof
    R=dict(sedan=[(-2.35,.42,.72,.72,.72,.72),(-2.25,.30,.92,.92,.84,.82),(-1.75,.24,1.00,1.02,.90,.76),(-1.15,.22,.98,1.36,.91,.62),(-.35,.22,.95,1.44,.92,.62),(.35,.22,.93,1.40,.92,.62),(1.05,.22,.92,.98,.91,.74),(1.70,.24,.84,.85,.88,.80),(2.20,.32,.72,.72,.80,.76),(2.36,.42,.60,.60,.66,.64)],
     suv=[(-2.35,.48,.98,.98,.80,.78),(-2.30,.36,1.08,1.45,.92,.70),(-2.00,.30,1.10,1.70,.94,.72),(-1.0,.28,1.08,1.76,.95,.73),(.1,.28,1.05,1.74,.95,.73),(.60,.28,1.04,1.62,.95,.72),(1.15,.28,1.04,1.10,.94,.80),(1.80,.32,.98,1.00,.92,.84),(2.25,.40,.84,.84,.84,.80),(2.38,.48,.70,.70,.72,.70)],
     truck=[(-2.90,.62,1.05,1.05,.92,.92),(-2.86,.55,1.12,1.12,.95,.95),(-1.9,.42,1.12,1.12,.96,.96),(-.62,.36,1.12,1.14,.96,.94),(-.55,.36,1.12,1.82,.96,.74),(.45,.36,1.10,1.84,.96,.74),(.85,.36,1.10,1.66,.96,.74),(1.40,.38,1.10,1.18,.95,.84),(2.45,.44,1.02,1.04,.93,.86),(2.75,.55,.80,.80,.84,.82)],
     bus=[(-5.9,.45,1.2,3.0,1.2,1.18),(-5.8,.40,1.2,3.1,1.25,1.2),(-3,.38,1.2,3.12,1.26,1.2),(0,.38,1.2,3.12,1.26,1.2),(3,.38,1.2,3.12,1.26,1.2),(5.6,.40,1.2,3.05,1.25,1.2),(5.9,.45,1.2,2.8,1.2,1.12)])[kind]
    v=[];f=[];mi=[]; n=8
    for x,s,b,t_,w,q in R: v+=[(x,-w*.94,s),(x,-w,(s+b)/2),(x,-w*.985,b),(x,-q,t_),(x,q,t_),(x,w*.985,b),(x,w,(s+b)/2),(x,w*.94,s)]
    for i in range(len(R)-1):
        for j in range(n):
            k=(j+1)%n; ga=R[i][3]-R[i][2]>.12 or R[i+1][3]-R[i+1][2]>.12; glass=ga and j in(2,4) and min(R[i][3]-R[i][2],R[i+1][3]-R[i+1][2])>.02; scr=(j==3) and abs(R[i+1][3]-R[i][3])>.22
            f.append((i*n+j,i*n+n+j,i*n+n+k,i*n+k)); mi.append(1 if glass or scr else 0)
    f.append(tuple(range(n))); mi.append(0); f.append(tuple(range((len(R)-1)*n+n-1,(len(R)-1)*n-1,-1))); mi.append(0)
    wx=dict(sedan=1.38,suv=1.42,truck=1.75,bus=3.9)[kind]; wr=dict(sedan=.33,suv=.38,truck=.41,bus=.5)[kind]; hw=R[len(R)//2][4]
    for x in(-wx,wx):
        for s in(-1,1): rod(v,f,mi,(x,s*(hw-.20),wr),(x,s*(hw+.015),wr),wr,wr,14,2); k=len(v)-14; f.append(tuple(range(k,k+14)) if s>0 else tuple(range(k+13,k-1,-1))); mi.append(2); rod(v,f,mi,(x,s*(hw+.0),wr),(x,s*(hw+.025),wr),wr*.62,wr*.55,10,3); k=len(v)-10; f.append(tuple(range(k,k+10)) if s>0 else tuple(range(k+9,k-1,-1))); mi.append(3)
    e=R[-1][0]-.10; g=R[0][0]+.03; hz=R[-1][1]+.24 if kind!='bus' else .8
    for s in(-1,1):
        yy=s*R[-2][4]*.72; k=len(v); v+=[(e+.06,yy-.16,hz-.06),(e+.06,yy+.16,hz-.06),(e+.0,yy+.16,hz+.08),(e+.0,yy-.16,hz+.08)]; f.append((k,k+1,k+2,k+3)); mi.append(4)
        yy=s*R[1][4]*.80; z=R[1][2]-.14; k=len(v); v+=[(g-.05,yy-.14,z-.08),(g-.05,yy+.14,z-.08),(g-.05,yy+.14,z+.08),(g-.05,yy-.14,z+.08)]; f.append((k+3,k+2,k+1,k)); mi.append(5)
    return mesh('car_'+kind,v,f,[paint if kind!='bus' else busp,glassm,tyre,simple('rim_w',0xb8bcc0,.3,.8),lampf,lampr],mi)
m,t,b=mat('paint'); oi=t.new('ShaderNodeObjectInfo'); bc=t.ramp(E(t,oi.outputs['Random']),[(0,(.72,.72,.71)),(.28,(.014,.014,.016)),(.46,(.17,.175,.185)),(.62,(.42,.43,.44)),(.76,(.28,.012,.012)),(.86,(.015,.045,.14)),(.94,(.25,.20,.13))]); t.set(b.inputs['Base Color'],bc); b.inputs['Roughness'].default_value=.28; b.inputs['Coat Weight'].default_value=.8; b.inputs['Coat Roughness'].default_value=.03; town(t,b,bc,1.2); m.cycles.emission_sampling='NONE'; paint=m
for q in m.node_tree.nodes:
    if q.type=='VALTORGB': q.color_ramp.interpolation='CONSTANT'
busp=simple('buspaint',0xf0efe9,.35); glassm=simple('carglass',0x0b0f12,.06); tyre=simple('tyre',0x15151a,.9); lampf=simple('lampf',0xdfe6ea,.1); lampr=simple('lampr',0x7a0c0c,.2)
fleet=[carmesh(k) for k in('sedan','suv','truck')]; bus=carmesh('bus')
def drive(x,y,a,r,deck=None): k=fleet[0 if r<.42 else 1 if r<.82 else 2]; s=.94+.1*((r*37)%1); put(k,x,y,(gz(x,y) if deck is None or deck<gz(x,y)+2 else deck)+.02,(s,s,s),a)       # deck: the roof of a garage
near_c=A.get('cars',1900)
for src in(C,CFAR):
    for x,y,z,a in src['cars']:
        if patch(x,y,7,11)<.42: continue          # many bays are empty
        d=math.hypot(x-P['x'],y-P['y'])
        if CLEAR<d<near_c and seen(x,y) and not GONE(x,y): drive(float(x),float(y),float(a)+(math.pi if patch(x,y,3,5)>.5 else 0),patch(x,y,2,3),float(z))
# ---- lamps. a point of light never shrinks below 0.4 of a pixel; past that it dims with the square of the distance, as a real one does
DOT={k:([],[],[]) for k in('STREETS','SIGNS','BEACONS')}; OCT=((0,2,5),(2,1,5),(1,3,5),(3,0,5),(2,0,4),(1,2,4),(3,1,4),(0,3,4))
_b=bmesh.new(); bmesh.ops.create_icosphere(_b,subdivisions=2,radius=1); BALL=([tuple(v.co) for v in _b.verts],[tuple(v.index for v in f.verts) for f in _b.faces]); _b.free()
def dot(x,y,z,r,col,power,group='STREETS',least=.40):
    """a round lamp of radius r that shines with `power` times white"""
    V_,F_,K_=DOT[group]; d=math.sqrt((x-P['x'])**2+(y-P['y'])**2+(z-EYE)**2); R=max(r,d*PX*least); power*=(r/R)**1.5; n=len(V_)
    if d<900: V_.extend([(x+a*R,y+b*R,z+c*R) for a,b,c in BALL[0]]); F_.extend([tuple(n+i for i in f) for f in BALL[1]]); K_.extend([(col[0]*power,col[1]*power,col[2]*power,1)]*len(BALL[1])); return      # near enough to see that it is round
    V_.extend([(x-R,y,z),(x+R,y,z),(x,y-R,z),(x,y+R,z),(x,y,z-R),(x,y,z+R)]); F_.extend([(n+a,n+b,n+c) for a,b,c in OCT]); K_.extend([(col[0]*power,col[1]*power,col[2]*power,1)]*8)
EYE=(P['ground']+P['eye']) if P['eye']>20 else gz(P['x'],P['y'])+max(P['eye'],1.8)
li=np.load(KIT+'/lamps.npz'); L=li['L']; CR=li['CAR']; pole=simple('pole',0x6d7276,.5,.6); PV=[];PF=[];PM=[]
d_=np.hypot(L[:,0]-P['x'],L[:,1]-P['y'])
for i in np.where((d_>A.get('posts',14))&(d_<26000))[0]:
    x,y,h,s,r_,g_,b_=map(float,L[i])
    if not seen(x,y): continue
    d=d_[i]
    if d>7000:         # the far grid: half the lamps, twice the light, each off its line, or the rows beat against the pixels
        if (i*2654435761)%1000<500: continue
        x+=rnd.uniform(-38,38); y+=rnd.uniform(-38,38); s*=2*rnd.uniform(.5,1.6)
    z=gz(x,y); dot(x,y,z+h,.15,(r_,g_,b_),55*s,'STREETS',.40 if d<1500 else .52)
    if 14<d<900 and h<16: rod(PV,PF,PM,(x,y,z),(x,y,z+h),.11,.07,5,0); rod(PV,PF,PM,(x-.5,y-.5,z+h),(x+.5,y+.5,z+h+.05),.09,.09,4,0)
if PV: link(bpy.data.objects.new('poles',mesh('poles',PV,PF,[pole],PM)))
for i,(x,y,a,s) in enumerate(CR.tolist()):
    d=math.hypot(x-P['x'],y-P['y'])
    if not(max(CLEAR,16)<d<9000 and seen(x,y)): continue
    z=gz(x,y); c_,s_=math.cos(a),math.sin(a); big=(i%61==0 and s>1.3)
    if d<2600: put(bus,x,y,z,(1,1,1),a) if big else drive(x,y,a,(i*.618)%1)
    face=((P['x']-x)*c_+(P['y']-y)*s_)/max(d,1); half=(2.4,5.95)[big]
    for e in((-.62,.62) if d<1100 else (0,)):
        if face>.05: dot(x+half*c_-s_*e,y+half*s_+c_*e,z+.72,.11,(1,.94,.82),(26+190*face**6)*(1 if d<1100 else 1.7))
        elif face<-.05: dot(x-half*c_-s_*e,y-half*s_+c_*e,z+.85,.10,(1,.035,.02),13*(1 if d<1100 else 1.7))
if A.get('grove'): exec(compile(open(KIT+'/grove.py').read(),'grove.py','exec'))
print('props %.0fs'%(time.time()-t0),len(bpy.data.objects))
strew()
