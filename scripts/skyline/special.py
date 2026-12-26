# ruff: noqa: B007, B008, F821, UP031 (a part of shot.py: runs there with exec and shares its names; short number formats and loops stay as they are)
# ---- the shapes no outline can give, the signs, the screens and every light that belongs to a landmark
def poly(name,v,f,m,smooth=False,mi=None): return link(bpy.data.objects.new(name,mesh(name,v,f,m if isinstance(m,list) else [m],mi,smooth)))
def lathe(name,prof,m,x,y,z,n=48,smooth=True,turn=0):
    v=[];f=[]
    for r,h in prof: v+=[(x+r*math.cos(i*2*math.pi/n+turn),y+r*math.sin(i*2*math.pi/n+turn),z+h) for i in range(n)]
    for k in range(len(prof)-1): f+=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for i in range(n)]
    return poly(name,v,f,m,smooth)
BV=[];BF=[];BM=[]
def beam(a,b,w,k=0):
    a,b=Vector(a),Vector(b); d=b-a; u=d.orthogonal().normalized()*w/2; v=d.cross(u).normalized()*w/2; n=len(BV); BV.extend(tuple(p+q) for p in(a,b) for q in(u+v,v-u,-u-v,u-v)); BF.extend([(n+i,n+(i+1)%4,n+4+(i+1)%4,n+4+i) for i in range(4)]); BM.extend([k]*4)
def lum(name,col,es,group='SIGNS',base=0x151515): return simple(name,base,.4,0,col,es,group)
def at(k): b=BY[k]; return b['x'],b['y'],b['ground'],b['height']
def rgb(c): return srgb(c)
def ghost(name,build,group='FLOODS'):
    """pure light in the air: adds to what is behind it and hides nothing"""
    m=bpy.data.materials.new(name); m.use_nodes=True; m.node_tree.nodes.clear(); t=T(m.node_tree); o=t.new('ShaderNodeOutputMaterial'); e=t.new('ShaderNodeEmission'); tr=t.new('ShaderNodeBsdfTransparent'); ad=t.new('ShaderNodeAddShader'); uv=t.new('ShaderNodeUVMap',uv_map='UVMap'); u,v,_=xyz(t,uv.outputs[0]); col,s=build(t,u,v); t.set(e.inputs[0],t.mix(grp(t,'MASK'),col,(1,0,0)) if group=='BEAM' else col if isinstance(col,E) or len(col)==4 else (*col,1)); t.set(e.inputs[1],s*grp(t,group)); t.l.new(e.outputs[0],ad.inputs[0]); t.l.new(tr.outputs[0],ad.inputs[1]); t.l.new(ad.outputs[0],o.inputs[0]); m.cycles.emission_sampling='NONE'; return m
def card(name,x,y,z0,z1,w0,w1,m,lean=0,norm=False):
    """an upright sheet that faces the viewer; u runs -1..1 across, v metres up (0..1 with norm)"""
    d=math.hypot(P['x']-x,P['y']-y); r=Vector(((P['y']-y)/d,-(P['x']-x)/d,0)); K=160; v=[];f=[];uv=[]
    for k in range(K+1): q=(k/K)**1.6; z=z0+(z1-z0)*q; w=w0+(w1-w0)*q; c=Vector((x,y,z))+r*lean*q; v+=[tuple(c-r*w),tuple(c+r*w)]; h_=(z-z0)/((z1-z0) if norm else 1); uv+=[(-1,h_),(1,h_)]
    f=[(k*2,k*2+1,k*2+3,k*2+2) for k in range(K)]; o=poly(name,v,f,m); l=o.data.uv_layers.new(name='UVMap')
    for p in o.data.polygons:
        for li_ in p.loop_indices: l.data[li_].uv=uv[o.data.loops[li_].vertex_index]
    o.visible_shadow=False; return o
BEACONS=[]; dot0=dot
def dot(x,y,z,r,col,power,group='STREETS',least=.40):
    if col[0]==1 and col[1]<=.05 and power>=24: BEACONS.append((x,y,z)); group='BEACONS'      # the game lets these blink
    dot0(x,y,z,r,col,power,group,least)
OUT=A.get('hide',[]); HAVE=NEAR_HAS          # shapes the near model (near*.py) brings itself
iron=simple('iron',0x7a6248,.55,.3); steel=simple('steel',0x8a3b2c,.5,.4); stone=simple('stone',0xd0b88f,.85); copper=simple('copper',0x7fb09a,.6,0,0xc9ffe6,.35); whitep=simple('whitep',0xe9ebee,.4)
def polyring(k,buf=0):
    b=BY[k]; o=b['outline']; return shapely.Polygon([(b['x']+o[i],b['y']+o[i+1]) for i in range(0,len(o),2)]).buffer(buf)
# ---- Luxor: black glass, thirty floors, white tubes up the corners, and the lamp in the tip
if 'luxor_pyramid' not in OUT and 'luxor' not in HAVE:
    x,y,z,h=at('luxor_pyramid'); s=92; m,t,b=mat('blackglass'); geo=t.new('ShaderNodeNewGeometry'); px,py,pz=xyz(t,geo.outputs['Position']); nx,ny,nz=xyz(t,geo.outputs['True Normal']); fx=nx.abs()>.5; u=fx*(py-y)+(1-fx)*(px-x); H=pz-z
    cu,cv=u/2.05,H/1.75; line=((((cu.fract()-.5).abs()*2)>.955)+(((cv.fract()-.5).abs()*2)>.94)).clamp(); cell=t.rand(cu.floor(),cv.floor(),fx*7+(nx+ny)*3); room=t.rand((cu*.5).floor(),(cv*.5).floor(),fx*7+(nx+ny)*3+1); dust=t.noise(geo.outputs['Position'],.05,4)
    t.set(b.inputs['Base Color'],t.mix(line,t.mul((.108,.080,.054),cell*.3+.85),(.045,.036,.028))); t.set(b.inputs['Roughness'],line*.22+.045+dust*.07); b.inputs['Metallic'].default_value=1; b.inputs['Specular Tint'].default_value=(.40,.31,.23,1)      # a bronze mirror, brown enough to turn the blue of the sky into black: what it shows is darker and browner than the thing itself
    t.set(b.inputs['Normal'],vadd(t,t.mul(vadd(t,t.rand(cu.floor(),cv.floor(),fx+3,'Color'),(-.5,-.5,-.5)),.010),E(t,geo.outputs['Normal'])))
    # a room is two panes wide and one floor high: seen through black glass, dim, on the grid
    fv=(cv*.5).fract(); fu=(cu*.5).fract(); on=(room<.006)*(((fv-.27).abs())<.21)*(((fu-.5).abs())<.455)*(((cu.fract()-.5).abs()*2)<.93)*(H<97); r4=t.rand((cu*.5).floor(),(cv*.5).floor(),4); lvl=t.m('EXPONENT',r4*2.4-2.5)*(t.m('EXPONENT',(fu-r4).pow(2)*(-5))*.8+.25); glow=t.mul(t.mix(t.rand((cu*.5).floor(),(cv*.5).floor(),6),(1,.46,.17),(1,.68,.38)),on*lvl*.8*grp(t,'WINDOWS')); base=t.mul(vmul(t,(.05,.045,.04),streetlight(t,px+nx*9,py+ny*9)),t.m('EXPONENT',H*(-.06))*grp(t,'STREETS')*2)
    t.set(b.inputs['Emission Color'],vadd(t,glow,base)); b.inputs['Emission Strength'].default_value=1; m.cycles.emission_sampling='NONE'
    # dust and frames: a wall seen along its face must not turn into a perfect mirror and vanish into the sky
    out_=next(n for n in m.node_tree.nodes if n.type=='OUTPUT_MATERIAL'); df=t.new('ShaderNodeBsdfDiffuse'); t.set(df.inputs[0],t.mix(line,(.022,.019,.016),(.036,.031,.026))); mx=t.new('ShaderNodeMixShader'); fr=t.new('ShaderNodeLayerWeight'); fr.inputs[0].default_value=.5; t.set(mx.inputs[0],E(t,fr.outputs['Facing']).pow(3)*.5+.05); t.l.new(b.outputs[0],mx.inputs[1]); t.l.new(df.outputs[0],mx.inputs[2]); t.l.new(mx.outputs[0],out_.inputs[0])
    poly('luxor',[(x-s,y-s,z),(x+s,y-s,z),(x+s,y+s,z),(x-s,y+s,z),(x,y,z+h)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],m)
    # thin lines of light up the corners, plain above, burning in the lower half; the game gives them their colour, which drifts from green to blue to violet
    edge_=lum('luxtube',0xffffff,1,'EDGES',0x2a2a2c); t=T(edge_.node_tree); b=next(n for n in edge_.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); geo=t.new('ShaderNodeNewGeometry'); H=xyz(t,geo.outputs['Position'])[2]-z; t.set(b.inputs['Emission Color'],t.mix(grp(t,'MASK'),look.EDGE,(0,1,0))); t.set(b.inputs['Emission Strength'],(((68-H)/16).clamp()*.92+.08)*grp(t,'EDGES')*1.5)
    CV=[];CF=[]
    for a,c in((-1,-1),(1,-1),(1,1),(-1,1)):
        p0,p1=Vector((x+a*(s+.2),y+c*(s+.2),z+1.2)),Vector((x+a*4.2,y+c*4.2,z+h-4.6)); k=[]; N_=8
        for q in range(N_): pa,pb=p0.lerp(p1,q/N_),p0.lerp(p1,(q+1)/N_); w_=lambda p:max(.13,PX*(p-Vector((P['x'],P['y'],EYE))).length*.30); rod(CV,CF,k,pa,pb,w_(pa),w_(pb),5,0)
    poly('luxedges',CV,CF,edge_)
    # the lamp room: a small cap of white light
    tip=lum('tip',0xf2f6ff,2.6,'STREETS',0x9a9a9a); poly('luxcap',[(x+a*4.3,y+c*4.3,z+h-4.9) for a,c in((-1,-1),(1,-1),(1,1),(-1,1))]+[(x,y,z+h+.4)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],tip)
    d=math.hypot(x-P['x'],y-P['y'],z+h-EYE)
    # the beam as the camera sees it: a slim, soft, deep blue shaft one degree wide, brightest at its foot, wider and fainter with every hundred metres; gone 60 degrees up
    top_=float(np.clip(d*2.2,900,3600)); w0=max(4.2,d*.0150); w1=w0+top_*.026
    def shaft_(t,u,v): q=(v/top_).clamp(); geo=t.new('ShaderNodeNewGeometry'); s_=u*5; return look.BEAM,(t.m('EXPONENT',(s_*s_)*(-3.2))+(t.m('EXPONENT',(u*u)*(-4))-.019).clamp()*.10)*(t.m('EXPONENT',v*(-1/(90+d*.42)))*.78+.30*(1-q))*(1-q).pow(1.6)*(t.noise(geo.outputs['Position'],.012,3)*.5+.75)
    card('beam',x,y,z+h-1,z+h+top_,w0*5,w1*5,ghost('beamair',shaft_,'BEAM'))
if 'castle' not in HAVE and 'excalibur' not in OUT:
    tw=simple('tw',0xe9e2d4,.8,0,0xffe6c0,.42); cones={'blue':simple('cb',0x2e4f9a,.45,0,0x3f6cff,.40),'red':simple('cr',0xb8322b,.45,0,0xff4030,.36),'gold':simple('cg',0xd6a23a,.35,.5,0xffb840,.42)}
    for b in (q for q in D['B'] if q.get('shape')=='turret'): x,y,z,h=b['x'],b['y'],b['ground'],b['height']; r=6; lathe('tur',[(r,0),(r,h*.66),(r*1.18,h*.68),(r*1.18,h*.73),(r*.98,h*.73)],tw,x,y,z,24); lathe('cone',[(r*1.25,h*.73),(r*.5,h*.92),(.05,h*1.06)],cones.get(b.get('roof'),cones['gold']),x,y,z,24)
# ---- Eiffel, half size: four legs that bend into one, lattice all the way, gold after dark
thick=lambda w_,d_=math.hypot(BY['eiffel']['x']-P['x'],BY['eiffel']['y']-P['y']): max(w_,d_*PX*.42)      # iron finer than half a pixel would dissolve in the sky
x,y,z,h=at('eiffel'); w=lambda f:27*(1-f)**2.35+2.2*(1-f)+.7; NK=44
for k in range(NK):
    f0,f1=(k/NK)**.93*.90,((k+1)/NK)**.93*.90; a,c=w(f0),w(f1); th=max(.24,1.5*(1-f0)**1.3); Lg=lambda f:max(0,8.6*(1-f/.36)+1.2)
    for sx,sy in((1,1),(-1,1),(-1,-1),(1,-1)):
        if f0<.34:       # each leg is a box of its own
            q0,q1=max(a-Lg(f0),0),max(c-Lg(f1),0); P0=[(x+sx*a,y+sy*a),(x+sx*q0,y+sy*a),(x+sx*q0,y+sy*q0),(x+sx*a,y+sy*q0)]; P1=[(x+sx*c,y+sy*c),(x+sx*q1,y+sy*c),(x+sx*q1,y+sy*q1),(x+sx*c,y+sy*q1)]
            for i in range(4):
                j=(i+1)%4; A0,A1,B0,B1=(*P0[i],z+h*f0),(*P1[i],z+h*f1),(*P0[j],z+h*f0),(*P1[j],z+h*f1); beam(A0,A1,thick(th*.55)); beam(A0,B1,thick(.26)); beam(B0,A1,thick(.26)); beam(A0,B0,thick(.24))
        else: beam((x+sx*a,y+sy*a,z+h*f0),(x+sx*c,y+sy*c,z+h*f1),thick(th*.62))
    if f0>=.34:
        co_=[(1,1),(-1,1),(-1,-1),(1,-1)]
        for i in range(4): p,q=co_[i],co_[(i+1)%4]; beam((x+p[0]*a,y+p[1]*a,z+h*f0),(x+q[0]*c,y+q[1]*c,z+h*f1),thick(.24)); beam((x+q[0]*a,y+q[1]*a,z+h*f0),(x+p[0]*c,y+p[1]*c,z+h*f1),thick(.24)); beam((x+p[0]*a,y+p[1]*a,z+h*f0),(x+q[0]*a,y+q[1]*a,z+h*f0),thick(.22))
for sx,sy in((1,0),(-1,0),(0,1),(0,-1)):        # the arches between the feet
    pr=None
    for i in range(17): a=math.pi*i/16; r=w(.03)-7; p=(math.cos(a)*r,sy*0+0,math.sin(a)*h*.13+4); q=(x+(p[0] if sx==0 else sx*w(.1)),y+(p[0] if sy==0 else sy*w(.1)),z+p[2]); pr and beam(pr,q,.8); pr=q
def lattice(name,k):
    m,t,b=mat(name); geo=t.new('ShaderNodeNewGeometry'); n=xyz(t,geo.outputs['True Normal'])[2]; px,py,pz=xyz(t,geo.outputs['Position']); f=t.noise(geo.outputs['Position'],.22,3); b.inputs['Base Color'].default_value=(*srgb(0x7a6248),1); b.inputs['Roughness'].default_value=.55; b.inputs['Metallic'].default_value=.3; t.set(b.inputs['Emission Color'],t.mix(f,(1,.30,.045),(1,.47,.12))); t.set(b.inputs['Emission Strength'],((n*(-.42)+.40).clamp()+.05)*((f-.25).clamp()*2.6+.12)*grp(t,'FLOODS')*k); m.cycles.emission_sampling='NONE'; return m
irong=lattice('irong',1.6)
m,t,deck_=mat('deck'); geo=t.new('ShaderNodeNewGeometry'); px,py,pz=xyz(t,geo.outputs['Position']); n=xyz(t,geo.outputs['True Normal'])[2]; bar=((((px+py)*.55).fract()-.5).abs()*2)>.72; deck_.inputs['Base Color'].default_value=(*srgb(0x6e583f),1); deck_.inputs['Emission Color'].default_value=(1,.50,.16,1); t.set(deck_.inputs['Emission Strength'],((n.abs()<.5)*((1-bar)*.75+.12)+(n<-.5)*.55)*grp(t,'FLOODS')); m.cycles.emission_sampling='NONE'; deck=m
DV=[];DF=[]
def slab(cx,cy,q,z0,z1): 
    n=len(DV); DV.extend([(cx+a*q,cy+b*q,zz) for zz in(z0,z1) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]); DF.extend([(n+i,n+(i+1)%4,n+4+(i+1)%4,n+4+i) for i in range(4)]+[(n+3,n+2,n+1,n),(n+4,n+5,n+6,n+7)])
for f,t_,o_ in((.185,3.0,2.6),(.36,2.6,2.0),(.845,2.2,1.7),(.885,2.6,.4)): slab(x,y,w(f)+o_,z+h*f,z+h*f+t_)
poly('eiffdeck',DV,DF,deck); lathe('eifftop',[(1.7,h*.90),(1.5,h*.93),(.5,h*.94),(.3,h*1.0),(.02,h*1.0)],irong,x,y,z,10); EIF=len(BM)
for i in range(130):     # the white sparkle of the hourly show, caught mid-flash
    f=rnd.random()**1.3*.9; a=w(f); e=rnd.uniform(-1,1); s_=rnd.choice([(e,1),(e,-1),(1,e),(-1,e)]); 
    if P['key'] in A.get('sparkle',()): dot(x+s_[0]*a,y+s_[1]*a,z+h*f,.3,(1,1,1),22,'SIGNS')
# ---- Paris: the balloon, the arch
x,y,z,h=at('paris_balloon'); m,t,b=mat('ballon'); geo=t.new('ShaderNodeNewGeometry'); px,py,pz=xyz(t,geo.outputs['Position']); an=t.m('ARCTAN2',py-y,px-x)*(12/6.2832); hh=(pz-z); rib=((an.fract()-.5).abs()*2)>.93; belt=(((hh-34).abs())<1.6)+(((hh-27).abs())<.35)+(((hh-41).abs())<.35); bc=t.mix((rib+belt).clamp(),(.016,.05,.30),(.62,.42,.10)); t.set(b.inputs['Base Color'],bc); b.inputs['Roughness'].default_value=.35; t.set(b.inputs['Emission Color'],t.mix((rib+belt).clamp(),(.03,.10,.75),(1,.62,.16))); t.set(b.inputs['Emission Strength'],((rib+belt).clamp()*1.6+.55)*grp(t,'SIGNS')); m.cycles.emission_sampling='NONE'
lathe('ballon',[(1.6,16),(5,20.5),(9.4,27),(11.3,34),(10.2,40),(6.5,44.4),(0,46)],m,x,y,z,48); lathe('basket',[(3.2,0),(2.6,6),(1.5,9),(1.8,12.5),(3.6,13),(3.6,16),(1.6,16)],simple('basket',0xb08a3a,.5,.2,0xffb040,.8),x,y,z,16)
# ---- High Roller: the wheel stands along the Strip, so from the south it is a thin upright ring
x,y,z,h=at('high_roller'); r=77; cz=z+h-r-4; pts=[(y+r*math.cos(i*math.pi/72),cz+r*math.sin(i*math.pi/72)) for i in range(144)]; HRV=[];HRF=[];d=math.hypot(x-P['x'],y-P['y'])
for i in range(144):
    p,q=pts[i],pts[(i+1)%144]
    for dx in(-2.1,2.1): beam((x+dx,*p),(x+dx,*q),.8,1)
    i%2==0 and beam((x-2.1,*p),(x+2.1,*p),.5,1); hue=(1,.10,.50) if (i//36)%2==0 else (.55,.18,1)
    for dx in(-2.6,2.6): dot(x+dx,p[0],p[1],.34,hue,5,'SIGNS',.36)
for i in range(0,144,4): beam((x+(3 if i%8 else -3),y,cz),(x,*pts[i]),.12,1)
pod=simple('pod',0x9db2bf,.12,.3,0xdfe9ff,.45)
for i in range(28): a=i*2*math.pi/28; lathe('pod',[(0,-3.3),(2.3,-2.3),(3.3,0),(2.3,2.3),(0,3.3)],pod,x+4.4,y+(r+3.4)*math.cos(a),cz+(r+3.4)*math.sin(a),14)
for s in(-1,1): beam((x+s*13,y-36,z),(x+s*3.2,y,cz),3.0,1); beam((x+s*13,y+36,z),(x+s*3.2,y,cz),3.0,1)
lathe('hub',[(0,-5),(4,-5),(4,5),(0,5)],whitep,0,0,0,24).matrix_world=Matrix.Translation((x,y,cz))@Matrix.Rotation(math.pi/2,4,'Y')
# ---- Sphere: an eye the size of a hill, turned to whoever looks
x,y,z,h=at('sphere'); m,t,b=mat('led'); geo=t.new('ShaderNodeNewGeometry'); g_=Vector((P['x']-x,P['y']-y,60)).normalized(); s1=Vector((-g_.y,g_.x,0)).normalized(); s2=g_.cross(s1); C0=(x,y,z+33.5)
def dt(t,v): n=t.new('ShaderNodeVectorMath',operation='DOT_PRODUCT'); r_=t.new('ShaderNodeVectorMath',operation='SUBTRACT'); t.l.new(geo.outputs['Position'],r_.inputs[0]); r_.inputs[1].default_value=C0; t.l.new(r_.outputs[0],n.inputs[0]); n.inputs[1].default_value=tuple(v); return E(t,n.outputs['Value'])/78.5
c_,a1,a2=dt(t,g_),dt(t,s1),dt(t,s2); th=t.m('ARCCOSINE',c_.clamp())/math.radians(82); rr=t.m('SQRT',a1*a1+a2*a2+1e-6); co=t.new('ShaderNodeCombineXYZ'); t.set(co.inputs[0],a1/rr*th*.5+.5); t.set(co.inputs[1],a2/rr*th*.5+.5); i_=t.new('ShaderNodeTexImage',extension='EXTEND'); i_.image=bpy.data.images.load(KIT+'/screens/eye.png'); t.l.new(co.outputs[0],i_.inputs[0])
b.inputs['Base Color'].default_value=(.022,.023,.027,1); b.inputs['Roughness'].default_value=.45; t.l.new(i_.outputs[0],b.inputs['Emission Color']); t.set(b.inputs['Emission Strength'],grp(t,'SIGNS')*1.9+grp(t,'DAYSCREEN')); m.cycles.emission_sampling='NONE'
lathe('sphere',[(78.5*math.cos(a),33.5+78.5*math.sin(a)) for a in np.linspace(-.44,1.5707,48)],m,x,y,z,120)
# ---- The Strat: three legs into one shaft, the pod with its rings, the mast
x,y,z,h=at('strat'); conc=simple('strc',0xe8e4da,.6,0,0xf4f2ff,.34); podg=simple('podg',0x3c4a55,.15,.5,0xffd9a0,.30); lathe('shaft',[(7.4,70),(5.6,110),(5.2,180),(5.8,232),(9,238),(17,243),(22,248)],conc,x,y,z,36); lathe('podw',[(22,248),(25.4,255),(25.4,257)],podg,x,y,z,48); lathe('podd',[(25.4,257),(26.2,258),(26.2,262),(23,263.5),(23,270),(20,271.5),(18,278),(10,281),(7,290),(3.2,292),(2.2,300),(2.2,318),(.9,319),(.6,h),(0,h)],conc,x,y,z,48)
for a_,r_,c1 in((255,25.7,0xff5ad0),(262.6,26.5,0xff5ad0),(271.6,23.2,0x8a6bff),(281.5,10.4,0xff5ad0)): lathe('ring',[(r_,a_),(r_,a_+1.0)],lum('ring%d'%a_,c1,4),x,y,z,48)
for i in range(3):
    a=i*2.094+.5; pr=None
    for k in range(13): f=k/12; r=25*(1-f)**1.9+4.6; p=(x+r*math.cos(a),y+r*math.sin(a),z+f*112); pr and beam(pr,p,7.6-3.2*f,4); pr=p
# ---- the guitar as it stands in December 2026: glass body up, neck a third built, cranes beside it, no strings of light yet
x,y,z,h=at('guitar'); prof=[(0,40),(.03,44),(.10,47.5),(.18,48),(.27,46),(.36,40),(.44,34.5),(.50,33),(.56,34),(.64,38),(.72,41),(.80,41),(.87,37),(.93,29),(.97,19),(1,8)]; n=len(prof); GV=[];GF=[];GU=[];GA=[[],[],[],[]]; H=165
def gface(p,u,q1,q2,w_,g__): k=len(GV); GV.extend(p); GF.append(tuple(range(k,k+len(p)))); GU.extend(u); [l.append(v) for l,v in zip(GA,((*w_,1),(*g__,1),q1,q2), strict=False)]
q1g=(.4,.33,.96,.88); deep,pale,fr=srgb(0x2f659c),srgb(0x86b8de),srgb(0x9fb4c4)
for k in range(n-1):
    (f0,w0),(f1,w1)=prof[k],prof[k+1]; z0,z1=z+f0*H,z+f1*H
    for sgn,yy in((-1,y-12),(1,y+12)):
        cols=[(-w0,-w1),(-6.5,-6.5),(6.5,6.5),(w0,w1)]
        for j in range(3): (a0,a1),(b0,b1)=cols[j],cols[j+1]; q=[(x+a0,yy,z0),(x+b0,yy,z0),(x+b1,yy,z1),(x+a1,yy,z1)]; uq=[(a0,f0*H),(b0,f0*H),(b1,f1*H),(a1,f1*H)]; q,uq=(q,uq) if sgn<0 else (q[::-1],uq[::-1]); gface(q,uq,q1g,(.08,.86,.31,0),fr,pale if j==1 else deep)
    for s_ in(-1,1): q=[(x+s_*w0,y-12,z0),(x+s_*w0,y+12,z0),(x+s_*w1,y+12,z1),(x+s_*w1,y-12,z1)]; uq=[(0,f0*H),(24,f0*H),(24,f1*H),(0,f1*H)]; q,uq=(q,uq) if s_>0 else (q[::-1],uq[::-1]); gface(q,uq,q1g,(.08,.86,.31,0),fr,deep)
me=bpy.data.meshes.new('guitar'); me.from_pydata(GV,[],GF); me.uv_layers.new(name='m').data.foreach_set('uv',np.array(GU,np.float32).ravel())
for n_,a_ in zip(('wall','glass','q1','q2'),GA, strict=False): me.attributes.new(n_,'FLOAT_COLOR','FACE').data.foreach_set('color',np.array(a_,np.float32).ravel())
me.materials.append(FARGLASS); link(bpy.data.objects.new('guitar',me))
for k in range(int(H/3.35)):         # floor edges
    zz=k*3.35/H; wd=np.interp(zz,[p[0] for p in prof],[p[1] for p in prof]); [beam((x-wd,yy,z+zz*H),(x+wd,yy,z+zz*H),.28,1) for yy in(y-12.1,y+12.1)]
for k in range(-6,7,2): beam((x+k,y-12.3,z+4),(x+k,y-12.3,z+H-6),.35,1)
for a,b_ in((-6,-5),(6,-5),(6,5),(-6,5)): beam((x+a,y+b_,z+H-4),(x+a,y+b_,z+184),.9,0)
for k in range(5): zz=z+H+k*4; [beam((x+p[0],y+p[1],zz),(x+q[0],y+q[1],zz+(4 if k%2 else 0)),.5,0) for p,q in(((-6,-5),(6,-5)),((6,-5),(6,5)),((6,5),(-6,5)),((-6,5),(-6,-5)))]
for cx,hh,az_ in((-58,215,.5),(60,196,2.4)):
    beam((x+cx,y+6,z),(x+cx,y+6,z+hh),1.7,5); u_=(math.cos(az_),math.sin(az_)); tip=(x+cx+u_[0]*52,y+6+u_[1]*52,z+hh+16); beam((x+cx,y+6,z+hh),tip,1.1,5); beam((x+cx,y+6,z+hh),(x+cx-u_[0]*15,y+6-u_[1]*15,z+hh+1),1.6,5); beam((x+cx,y+6,z+hh+9),tip,.25,5); beam((x+cx,y+6,z+hh),(x+cx,y+6,z+hh+9),.7,5); dot(tip[0],tip[1],tip[2]+1,.5,(1,.05,.03),26,'SIGNS')
for i in range(14): dot(x+rnd.uniform(-30,30),y-12.6,z+rnd.uniform(6,150),.3,(.92,.96,1),7,'SIGNS')
for i in range(5): dot(x+rnd.uniform(-6,6),y-6,z+H+rnd.uniform(2,19),.35,(.92,.96,1),16,'SIGNS')
# ---- Liberty on the corner of Tropicana, half size
if 'liberty' not in HAVE:
    x,y=87,1087; z=gz(x,y); lathe('ped',[(9,0),(9,6),(6,7),(5,20),(5.6,21)],stone,x,y,z,4,False,.785); lathe('lib',[(3.4,21),(3.1,28),(2.6,34),(2.9,37),(1.2,39.6),(1.5,41.6),(1.1,43),(.2,43.8)],copper,x,y,z,14); beam((x+1.6,y+1.6,z+37),(x+2.6,y+2.6,z+46),1.1,3); lathe('torch',[(.2,46),(1.1,47),(.1,49)],lum('tl',0xffb030,6),x+2.6,y+2.6,z,8)
# ---- Allegiant Stadium: black glass drum that leans out, sliced by ribbons of light, pale pillow roof
if 'allegiant' not in HAVE:
    b=BY['allegiant']; x,y,z=b['x'],b['y'],b['ground']; ol=b['outline']; ring=turnlist(shapely.Polygon([(ol[i],ol[i+1]) for i in range(0,len(ol),2)]).buffer(-6).buffer(6)); n=len(ring); AV=[];AF=[]; m,t,b_=mat('stad'); geo=t.new('ShaderNodeNewGeometry'); px,py,pz=xyz(t,geo.outputs['Position']); an=t.m('ARCTAN2',py-y,px-x); H_=pz-z; sw=t.m('SINE',an*2+.8)*9+t.m('SINE',an*3-1)*4; rib=sum((((H_-(c0+sw*k_)).abs()<.38) for c0,k_ in((20,.8),(30,1.0),(39,.7),(47,.35))),0*an).clamp()
    t.set(b_.inputs['Base Color'],t.mix(rib,(.010,.011,.013),(.55,.57,.6))); b_.inputs['Roughness'].default_value=.07; b_.inputs['Coat Weight'].default_value=.5; t.set(b_.inputs['Emission Color'],(.93,.96,1,1)); t.set(b_.inputs['Emission Strength'],rib*(H_<56)*2.4*grp(t,'SIGNS')); m.cycles.emission_sampling='NONE'
    for f,q in((-4,.93),(6,.95),(20,.99),(34,1.02),(48,1.03),(56,1.0)): AV+=[(x+a*q,y+c*q,z+f) for a,c in ring]
    for k in range(5): AF+=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for i in range(n)]
    poly('allegiant',AV,AF,m,True); AV=[];AF=[]
    for f,q in((55.6,1.0),(60,.93),(64,.75),(67,.5),(69,.2)): AV+=[(x+a*q,y+c*q,z+f) for a,c in ring]
    for k in range(4): AF+=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for i in range(n)]
    AF.append(tuple(4*n+i for i in range(n))); poly('allegroof',AV,AF,simple('pillow',0xc9ced3,.35,0,0xeef3ff,.10),True)
# ---- Bellagio: cupola, lake, fountains
x,y,z,h=at('bellagio'); lathe('cupola',[(13,120),(13,127),(11,128),(11,137),(12.3,138),(12.3,139.5),(10.6,140),(8.6,146),(4.4,151),(1.8,152.5),(1.6,156),(.2,159)],simple('cup',0x86ac9c,.45,0,0xfff0c8,.36),-167,2398,TOWERS['bellagio']['roof']-122.5 if 'bellagio' in TOWERS else z,32)
wm=bpy.data.materials.new('water'); wm.use_nodes=True; t=T(wm.node_tree); b=wm.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.010,.026,.030,1); b.inputs['Roughness'].default_value=.04; b.inputs['IOR'].default_value=1.33; b.inputs['Specular IOR Level'].default_value=.7
geo=t.new('ShaderNodeNewGeometry'); mp=t.new('ShaderNodeTexNoise'); t.l.new(geo.outputs['Position'],mp.inputs['Vector']); mp.inputs['Scale'].default_value=.55; mp.inputs['Detail'].default_value=4; bp=t.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.30; bp.inputs['Distance'].default_value=.35; t.l.new(mp.outputs[0],bp.inputs['Height']); t.l.new(bp.outputs[0],b.inputs['Normal'])
def pond(g,z):
    p=g.simplify(.6); v=[];f=[]
    for tr_ in shapely.constrained_delaunay_triangles(p).geoms: c=list(tr_.exterior.coords)[:3]; c=c if tr_.exterior.is_ccw else c[::-1]; f.append((len(v),len(v)+1,len(v)+2)); v+=[(a,b_,z) for a,b_,*_ in c]
    poly('pond',v,f,wm)
LAKE=None
for r in pq.read_table('map/water.parquet').to_pylist():
    g=shapely.from_wkb(r['geometry']); 
    if g.geom_type not in('Polygon','MultiPolygon'): continue
    g=affinity.affine_transform(g,[KX,0,0,KY,-O[0]*KX,-O[1]*KY]); c=g.centroid
    if g.area<700 or not(-2700<c.x<3300 and 1500<c.y<9500): continue
    nm=(r.get('names') or {}).get('primary') or ''
    for q in getattr(g,'geoms',[g]):
        if q.area>300: xs=[gz(a,b_) for a,b_ in list(q.exterior.coords)[::4]]; zz=float(np.median(xs))+.35; pond(q.buffer(0),zz)
        if 'Bellagio' in nm: LAKE=(q,zz)
if LAKE and bpy.data.objects.get('g_near'):      # the scan has no return from water: its ground bulges over the shore. push it under
    me=bpy.data.objects['g_near'].data; V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); i_=shapely.contains_xy(LAKE[0].buffer(3),V[:,0],V[:,1]); V[i_,2]=np.minimum(V[i_,2],LAKE[1]-1.2); me.vertices.foreach_set('co',V.ravel()); me.update()
def promenade(lk,z):
    """the walk round Bellagio's lake: pale stone, a balustrade, globes on posts every thirteen metres"""
    walk=lk.buffer(8.5).difference(lk.buffer(.2)); m,t,b=mat('lakewalk'); geo=t.new('ShaderNodeNewGeometry'); px_,py_,pz_=xyz(t,geo.outputs['Position']); joint=((((px_/1.2).fract()-.5).abs()*2>.965)+(((py_/1.2).fract()-.5).abs()*2>.965)).clamp(); t.set(b.inputs['Base Color'],t.mul(t.mix(joint,(.46,.40,.33),(.24,.21,.18)),t.noise(geo.outputs['Position'],.5,3)*.35+.8)); b.inputs['Roughness'].default_value=.62; light_ground(m)
    bw_=t.new('ShaderNodeRGBToBW'); t.set(bw_.inputs[0],E(t,b.inputs['Emission Color'].links[0].from_socket)); t.set(b.inputs['Emission Color'],t.mul((1,.80,.56),E(t,bw_.outputs[0])*.17))          # the globes light it, not the neon across the road
    v=[];f=[]
    for tr_ in shapely.constrained_delaunay_triangles(walk.simplify(.4)).geoms: c=list(tr_.exterior.coords)[:3]; c=c if tr_.exterior.is_ccw else c[::-1]; f.append((len(v),len(v)+1,len(v)+2)); v+=[(a,b_,z) for a,b_,*_ in c]
    poly('lakewalk',v,f,m); st=simple('balustrade',0xd6cebf,.7,0,0xffd8a0,.07,'STREETS'); BV_=[];BF_=[]
    def bar(p,q,w,z0,z1):
        d=np.subtract(q,p); L_=np.hypot(*d); n_=np.array([-d[1],d[0]])/max(L_,1e-6)*w/2; o=len(BV_); r4=[np.add(p,n_),np.subtract(p,n_),np.subtract(q,n_),np.add(q,n_)]; BV_.extend([(*map(float,k),zz_) for zz_ in(z0,z1) for k in r4]); BF_.extend([(o+i,o+(i+1)%4,o+4+(i+1)%4,o+4+i) for i in range(4)]+[(o+4,o+5,o+6,o+7)])
    ring=shapely.LineString(lk.buffer(.55).simplify(.25).exterior.coords); me_=shapely.Point(P['x'],P['y']); c=list(ring.coords)
    for a,b_ in zip(c,c[1:], strict=False): bar(a,b_,.34,z,z+.20); bar(a,b_,.30,z+.86,z+1.02)
    for s in np.arange(0,ring.length,.38):
        p=ring.interpolate(s); d=p.distance(me_)
        if d<90 or (d<220 and int(s/.38)%3==0): q=ring.interpolate(s+.14); bar((p.x,p.y),(q.x,q.y),.14,z+.2,z+.86)
    out_=shapely.LineString(lk.buffer(7.4).simplify(.4).exterior.coords); post=simple('lakepost',0x23282a,.5,.6)
    PV_,PF_,PM_=[],[],[]
    for s in np.arange(0,out_.length,13):
        p=out_.interpolate(s); d=p.distance(me_)
        if d>5: rod(PV_,PF_,PM_,(p.x,p.y,z),(p.x,p.y,z+3.5),.07,.05,6,0); dot(p.x,p.y,z+3.7,.21,(1,.80,.50),7 if d<150 else 20,'STREETS')
    poly('balustrade',BV_,BF_,st); PV_ and poly('lakeposts',PV_,PF_,post)
if LAKE and math.hypot(LAKE[0].centroid.x-P['x'],LAKE[0].centroid.y-P['y'])<1500: promenade(LAKE[0],LAKE[1]+.42)
if LAKE and A.get('fountains',True):
    # a jet leaves the nozzle as a rod, opens as it climbs, rounds off at the top and falls back as spray
    def water_(t,u,v):
        top=((1-v)/.42).clamp(); w_=v*.55+.16; e=(1-u*u).clamp(); geo=t.new('ShaderNodeNewGeometry'); mp=t.new('ShaderNodeMapping'); t.l.new(geo.outputs['Position'],mp.inputs[0]); mp.inputs['Scale'].default_value=(2.6,2.6,.30); n=t.noise(mp.outputs[0],1,5); n2=t.noise(geo.outputs['Position'],.35,3)
        core=t.m('EXPONENT',(u/w_).pow(2)*(-2.6)); return (1,.94,.84),core*e*e*top*(2-top)*(n*1.5-.12).clamp()*(n2*.8+.45)*(1.05-v*.62)*1.5
    jet=ghost('jet',water_); mist_=ghost('jetmist',lambda t,u,v:((1,.93,.82),(1-u*u).clamp().pow(2)*(1-v).clamp().pow(2)*t.noise(t.new('ShaderNodeNewGeometry').outputs['Position'],.06,3)*.07)); lk,lz=LAKE; lx,ly=lk.centroid.x+14,lk.centroid.y
    jets=lambda px,py,H_,w_=1.5: shapely.contains_xy(lk,px,py) and card('jet',px,py,lz,lz+H_,w_,w_,jet,norm=True)
    for i in range(58): a=math.pi*(i/57); jets(lx-52+92*math.sin(a),ly+122*math.cos(a),11+9*math.sin(i*.33)**2,1.3)
    for a in np.linspace(0,2*math.pi,26,endpoint=False): jets(lx+30*math.cos(a),ly+34*math.sin(a),24+4*math.sin(a*4),1.9)
    for k,H_ in((-62,46),(-22,40),(0,84),(22,40),(62,46)): jets(lx,ly+k,H_,3.0 if k else 4.2)
    [card('jm',lx,ly+k*50,lz,lz+46,60,60,mist_,norm=True) for k in(-1,0,1)]
# ---- Caesars pediments, Venetian campanile, the pink dome, Fremont Street's roof
ped_=simple('pediment',0xf1ece2,.7,0,0x8fd0ff,.7)
def pediment(key,az,wd,ht,off=1.6):
    q=TOWERS.get(key)
    if not q: return
    r=wallrun(q['ring'],az,wd,40)
    if not r: return
    cx,cy,ux,uy,nx_,ny_=r; z0=q['roof']-1; a=Vector((ux,uy,0)); n_=Vector((nx_,ny_,0)); c=Vector((cx,cy,z0)); v=[c-a*wd/2+n_*off,c+a*wd/2+n_*off,c+n_*off+Vector((0,0,ht)),c-a*wd/2-n_*9,c+a*wd/2-n_*9,c-n_*9+Vector((0,0,ht))]; poly('ped',[tuple(p) for p in v],[(0,1,2),(1,4,5,2),(3,0,2,5),(4,3,5),(0,3,4,1)],ped_)
def wallrun(ring,az,ln,tol=30):
    """where a sign of length `ln` fits on the side of a building that faces compass `az`: middle, direction it reads in, and outward normal"""
    n=np.array([math.sin(math.radians(az)),math.cos(math.radians(az))]); u=np.array([-n[1],n[0]]); shapely.Polygon(ring); us=ring@u; s=np.arange(us.min()+.5,us.max()-.5,1.0); w=np.full(len(s),-1e9); ring@n
    for i in range(len(ring)):
        a,b_=ring[i],ring[(i+1)%len(ring)]; ua,ub=a@u,b_@u
        if abs(ub-ua)<.05: continue
        t_=(s-ua)/(ub-ua); ok=(t_>=0)&(t_<=1); w=np.where(ok,np.maximum(w,a@n+(b_@n-a@n)*t_),w)
    k=int(ln)
    if len(s)<k+1: return None
    best=None
    # the straightest stretch wins; the angle is that of the wall itself there
    for i in range(0,len(s)-k):
        q=w[i:i+k+1]; rough=q.max()-q.min(); sc_=-rough*4+q.mean()*.35-abs((s[i]+k/2)-(us.min()+us.max())/2)*.03
        if best is None or sc_>best[0]: best=(sc_,i,rough)
    i=best[1]; q=w[i:i+k+1]; g=np.polyfit(s[i:i+k+1],q,1)[0]; ang=math.degrees(math.atan(g)); g=0 if abs(ang)>tol else g; res=(q-(q.mean()+g*(s[i:i+k+1]-s[i:i+k+1].mean()))).max()
    if best[2]-abs(g)*k>7: return None
    m_=u*(s[i]+k/2)+n*(q.mean()); uu=u+n*g; uu/=np.hypot(*uu); nn=np.array([uu[1],-uu[0]]); m_=m_+nn*max(res,0); return m_[0],m_[1],uu[0],uu[1],nn[0],nn[1]
for k,a,w_,h_ in(('caesars_augustus',182,62,13),('caesars_augustus',92,30,9),('caesars_octavius',182,48,11),('caesars_palace',182,52,12),('caesars_palace',92,26,8),('caesars_forum_tower',150,26,8)): pediment(k,a,w_,h_)
x,y,z,h=at('campanile'); lathe('camp',[(6.6,0),(6.6,54),(7.4,54.5),(7.4,56)],simple('brick',0xb4714f,.8,0,0xffdca0,.40),x,y,z,4,False,.785); lathe('belf',[(6.8,56),(6.8,68),(7.6,68.5),(7.6,70),(6.4,70),(6.4,75),(7.0,75.4)],simple('belf',0xefe6d2,.7,0,0xffe6b8,.8),x,y,z,4,False,.785); lathe('camr',[(7.0,75.4),(.3,92),(.3,96),(.02,96)],simple('camr',0x4f8f78,.5,0,0xc0ffd8,.35),x,y,z,4,False,.785)
x,y,z,h=at('adventuredome'); lathe('dome',[(76*math.cos(a),38*math.sin(a)) for a in np.linspace(0,1.5707,14)],simple('dome',0xd9668f,.15,.3,0xff6fae,.30),x,y,z,28,False)
if math.hypot(P['x']-2600,P['y']-8830)<2500 or P['eye']>20:      # the canopy over Fremont Street: a barrel of screens four blocks long
    a_,b_=Vector((2622,8836,0)),Vector((2945,8662,0)); d_v=(b_-a_).normalized(); s_v=Vector((-d_v.y,d_v.x,0)); FV=[];FF=[];FU=[]; K1,K2=60,14
    for i in range(K1+1):
        for j in range(K2+1): q=math.pi*j/K2; p=a_+(b_-a_)*(i/K1)+s_v*14*math.cos(q); FV.append((p.x,p.y,gz(p.x,p.y)*0+BY['circa']['ground']+12+15*math.sin(q))); FU.append((i/K1*4,j/K2))
    FF=[(i*(K2+1)+j,i*(K2+1)+j+1,(i+1)*(K2+1)+j+1,(i+1)*(K2+1)+j) for i in range(K1) for j in range(K2)]; m,t,b=mat('canopy'); b.inputs['Base Color'].default_value=(.35,.36,.38,1); i_=t.new('ShaderNodeTexImage'); i_.image=bpy.data.images.load(KIT+'/screens/lights.png'); t.l.new(i_.outputs[0],b.inputs['Emission Color']); t.set(b.inputs['Emission Strength'],grp(t,'SIGNS')*2.2); m.cycles.emission_sampling='NONE'
    o=poly('canopy',FV,FF,m,True); l=o.data.uv_layers.new(name='UVMap'); [setattr(l.data[k],'uv',FU[o.data.loops[k].vertex_index]) for k in range(len(o.data.loops))]
# ---- names on the walls, each on the sides where the real one hangs, always whole
BLACK='/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'; WIDE='/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf'; ROMAN='/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf'; HAND='/usr/share/fonts/truetype/crosextra/Caladea-BoldItalic.ttf'; FONTS={}
#     text, building, sides, letter height, font, spacing, by day, by night, strength, metres below the roof
SIGN=[('MANDALAY BAY','mandalay_tower',(0,118,242,60,180),5.0,ROMAN,1.1,0xfff4d8,0xffe7b4,1.6,6),('W','w_tower',(0,90,180),11,BLACK,1,0xffffff,0xffffff,1.6,13),('EXCALIBUR','excalibur_south_tower',(90,180),6,ROMAN,1.05,0xc33a2e,0xff5a3c,1.6,8),('EXCALIBUR','excalibur_north_tower',(0,270),6,ROMAN,1.05,0xc33a2e,0xff5a3c,1.6,8),
 ('MGM GRAND','mgm_grand',(270,180,90),8,BLACK,1.1,0xf0e6c0,0xffe9a8,2.0,10),('PARK MGM','park_mgm',(90,180,0),6,WIDE,1.15,0xffffff,0xeaffea,1.7,7),('ARIA','aria_main',(180,0),6.5,WIDE,1.35,0xffffff,0xffffff,2,9),('VDARA','vdara_1',(180,),5,WIDE,1.3,0xffffff,0xffffff,1.8,7),('W','waldorf',(200,60),7,WIDE,1.15,0xf2efe6,0xf4f8ff,2.2,8),
 ('COSMOPOLITAN','cosmo_boulevard',(90,180,0),4.8,WIDE,1.15,0xffffff,0xffffff,2.1,9),('PLANET HOLLYWOOD','planet_hollywood',(243,297),5.6,BLACK,1.05,0xe9e9f2,0xff2f62,2.2,8),('PARIS','paris',(180,270,0),6,ROMAN,1.2,0xe8d27a,0xffd45c,2,19),('BELLAGIO','bellagio',(90,65,115),6.4,ROMAN,1.1,0xf3e2b0,0xffe9b8,2,13),('CAESARS PALACE','caesars_augustus',(180,),6.4,ROMAN,1.1,0xd9a93f,0xffb03a,2,8),('CAESARS PALACE','caesars_palace',(92,0),6.4,ROMAN,1.1,0xd9a93f,0xffb03a,2,8),
 ('Hilton Grand Vacations','elara',(180,0),5.5,WIDE,1.05,0xffffff,0xffffff,2.2,8),('Flamingo','flamingo_1',(180,270),7,HAND,1,0xff7fb8,0xff4fa0,2.4,10),('Flamingo','flamingo_2',(0,90),7,HAND,1,0xff7fb8,0xff4fa0,2.4,10),('THE LINQ','linq',(180,270),5,WIDE,1.1,0xffffff,0xff5a3c,1.8,7),("Harrah's",'harrahs_1',(180,0,270),7,HAND,1,0xf2e6c0,0xffe08a,1.8,10),('HORSESHOE','horseshoe',(270,180),6,BLACK,1.05,0xd9a93f,0xffc64a,2,8),
 ('VENETIAN','venetian',(180,225,315,90),4.6,ROMAN,1.15,0xffffff,0xffffff,2,12),('PALAZZO','palazzo',(180,240,0),4.6,ROMAN,1.15,0xffffff,0xffffff,2,29),('ti','treasure_island',(180,225,315),10,WIDE,1,0xffffff,0xff8a3c,2,20),('TRUMP','trump',(180,0),6,BLACK,1.35,0xf7e7b0,0xfff6dc,2.2,9),('Wynn','wynn',(270,),13,HAND,1,0xfff3dc,0xfff3dc,2.2,24),('Encore','encore',(217,),11,HAND,1,0xfff3dc,0xfff3dc,2.2,22),
 ('RESORTS WORLD','resorts_world',(205,25),7.5,WIDE,1.15,0xffffff,0xffffff,2.2,11),('Fontainebleau','fontainebleau',(180,150),8.5,HAND,1,0xffffff,0xdff0ff,2.2,13),('SAHARA','sahara',(180,270),6,ROMAN,1.1,0xd9a93f,0xffb84a,2,8),('WESTGATE','westgate',(180,240,0),7,BLACK,1.1,0xffffff,0xffffff,2,9),('CIRCUS CIRCUS','circus_west',(180,270,90),5.4,BLACK,1.05,0xe23b6b,0xff4a7f,2.2,8),('RIO','rio_masquerade',(180,0,90),12,BLACK,1.2,0xffffff,0xffffff,2.2,15),('PALMS','palms_fantasy',(90,180,270),8,WIDE,1.2,0xffffff,0xffffff,2,10),
 ('CIRCA','circa',(118,298),11,BLACK,1.25,0xd9352b,0xff4a3a,2.6,14),('PLAZA','plaza_north',(118,180),8,BLACK,1.15,0xd9a93f,0xffcf5a,2.2,10),('GOLDEN NUGGET','golden_nugget_rush',(90,0,180),6,ROMAN,1.05,0xcaa24a,0xffcf5a,2.2,9),('the D','the_d',(270,180,0),11,HAND,1,0xd9352b,0xff4040,2.4,15),("BINION'S",'binions',(118,180,28),6.5,BLACK,1.05,0xd9352b,0xff5a3a,2.2,8),('FREMONT','fremont',(270,180,0),6,BLACK,1.1,0xd9a93f,0xffa04a,2.2,8),('FOUR QUEENS','four_queens_1',(0,90,270),4.6,ROMAN,1.05,0xd9a93f,0xffc070,2.2,7),('THE ORLEANS','orleans',(90,0,180),6,ROMAN,1.05,0x3f7f5f,0x6fff9f,2,9),('GOLD COAST','gold_coast',(90,180),5,BLACK,1.05,0xd9a93f,0xffc050,2,7)]
def ring_of(key):
    if key in TOWERS: q=TOWERS[key]; return q['ring']+np.array(q['slant'])*(q['roof']-q['ground']),q['roof']
    ov=globals().get('ROOFS',{}).get(key)          # the near model may say where a hotel's top wall runs: {key: (ring, height)}
    if ov: return np.array(ov[0]),ov[1]
    b=BY[key]; p=polyring(key); near_=[]
    for w_,_a,b_,z_,k_,l_,s_ in C['solids']:
        if b_>b['height']*.80: q=shapely.from_wkb(w_); q.area>250 and q.intersection(p).area>.4*q.area and near_.append((z_+b_,q))
    if not near_: return turnlist(p if p.geom_type=='Polygon' else p.geoms[0]),b['ground']+b['height']
    big=max(near_,key=lambda e:e[1].area); u=shapely.unary_union([q for t_,q in near_ if t_>big[0]-6 and q.distance(big[1])<3]+[big[1]]).buffer(1).buffer(-1); u=max(u.geoms,key=lambda g:g.area) if u.geom_type!='Polygon' else u; return turnlist(u.simplify(.8)),big[0]
def write(txt,cx,cy,cz,u,n,size,font,gap,mat_,depth=.35):
    cu=bpy.data.curves.new(txt,'FONT'); cu.body=txt; cu.font=FONTS.setdefault(font,bpy.data.fonts.load(font) if font not in FONTS else FONTS[font]); cu.size=size/.70; cu.space_character=gap; cu.align_x='CENTER'; cu.extrude=depth; o=link(bpy.data.objects.new(txt,cu)); cu.materials.append(mat_); o.matrix_world=Matrix(((u[0],0,n[0],cx+n[0]*(.9+depth)),(u[1],0,n[1],cy+n[1]*(.9+depth)),(0,1,0,cz),(0,0,0,1))); return o
def width(txt,size,font,gap):
    from PIL import ImageFont
    f=ImageFont.truetype(font,200); return sum(f.getlength(c) for c in txt)/200*size/.70*gap
SIGNED=[]
for txt,key,sides,sz,font,gap,day,nig,st_,down in SIGN:
    if key in OUT or key in HAVE or key not in BY or key in A.get('nosign',[]): continue
    ring,top=ring_of(key); m_=simple('s_'+txt+key,day,.45,0,nig,st_,'SIGNS')
    for az in sides:
        facing=math.cos(math.atan2(P['x']-BY[key]['x'],P['y']-BY[key]['y'])-math.radians(az))
        if facing<.05: continue
        for k in(1,.85,.7,.55,.45):
            ln=width(txt,sz*k,font,gap); r=wallrun(ring,az,ln+2)
            if r: break
        if not r: print('no wall for',txt,az); continue
        write(txt,r[0],r[1],top-down*(.55+.45*k),r[2:4],r[4:6],sz*k,font,gap,m_); SIGNED.append((txt,az,round(sz*k,1)))
print('signs',SIGNED)
# ---- screens and marquees along the Boulevard: picture, place, size, side it faces, height of its foot
SCR={}
def screen(img,cx,cy,w_,h_,az,z0,power=1.5,frame=.6,both=False,post=0):
    if img not in SCR:
        m,t,b=mat('scr_'+img); b.inputs['Base Color'].default_value=(.02,.02,.022,1); b.inputs['Roughness'].default_value=.4; i_=t.new('ShaderNodeTexImage',extension='EXTEND'); i_.image=bpy.data.images.load(KIT+f'/screens/{img}.png'); uv=t.new('ShaderNodeUVMap',uv_map='UVMap'); t.l.new(uv.outputs[0],i_.inputs[0]); t.l.new(i_.outputs[0],b.inputs['Emission Color']); t.set(b.inputs['Emission Strength'],grp(t,'SIGNS')*power+grp(t,'DAYSCREEN')*.8); m.cycles.emission_sampling='NONE'; SCR[img]=m
    n=Vector((math.sin(math.radians(az)),math.cos(math.radians(az)),0)); u=Vector((-n.y,n.x,0)); g=gz(cx,cy)
    if math.hypot(cx-P['x'],cy-P['y'])<max(CLEAR*.6,12): return
    for s_ in((1,-1) if both else (1,)):
        c=Vector((cx,cy,g+z0))+n*s_*1.3; uu=u*s_; o=poly('scr',[tuple(c-uu*w_/2),tuple(c+uu*w_/2),tuple(c+uu*w_/2+Vector((0,0,h_))),tuple(c-uu*w_/2+Vector((0,0,h_)))],[(0,1,2,3)],SCR[img]); l=o.data.uv_layers.new(name='UVMap'); [setattr(l.data[i],'uv',q) for i,q in enumerate(((0,0),(1,0),(1,1),(0,1)))]
    c=Vector((cx,cy,g)); q=[c+u*a*(w_/2+frame)+n*b_*1.2 for a,b_ in((-1,-1),(1,-1),(1,1),(-1,1))]; v=[(p.x,p.y,g+z0-frame) for p in q]+[(p.x,p.y,g+z0+h_+frame) for p in q]; f=[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(3,2,1,0)]; poly('frame',v,f,frame_)
    if post: [beam((c.x+u.x*a*w_*.3,c.y+u.y*a*w_*.3,g),(c.x+u.x*a*w_*.3,c.y+u.y*a*w_*.3,g+z0),1.6,1) for a in(-1,1)]
frame_=simple('frame',0x2a2c30,.4,.5)
SB=shapely.LineString([(D['ROADS'][0]['line'][i],D['ROADS'][0]['line'][i+1]) for i in range(0,len(D['ROADS'][0]['line']),2)])
for img,x,y,w_,h_,az,z0,po in (('show1',206,1560,12,18,270,6,1),('white1',206,1800,54,22,186,22,0),('white3',176,1480,19,36,186,17,0),('white2',150,1612,20,26,186,6,0),('white4',214,1385,17,15,196,9,0),('white2',232,1330,15,12,196,8,0),('white3',238,1455,24,9,196,7,0),('white4',150,1720,15,24,186,8,0),('white1',192,1650,26,11,186,9,0),('white3',160,1880,16,30,186,10,0),('white2',215,1960,18,26,186,12,0),('silk_pink',170,1560,14,22,186,8,0),('silk_red',245,1760,16,30,188,14,0),('silk_pink',262,1905,30,14,188,16,0),('show2',300,2030,16,28,188,18,0),('white3',330,2140,28,14,190,14,0),('silk_blue',120,1960,14,30,184,16,0),('white2',98,2060,16,26,184,14,0),('silk_red',360,2260,20,26,190,16,0),('white4',140,1850,20,14,186,24,0),('silk_blue',62,1906,26,18,70,6,0),('silk_pink',86,2040,13,34,0,8,1),
 ('silk_red',226,2060,16,40,270,10,0),('wide1',226,2010,40,14,270,8,0),('show4',200,1985,11,19,0,8,1),('show2',214,2445,10,17,0,8,1),('silk_red',105,2560,18,47,0,15,1),('wide1',232,2600,34,5,270,11,0),('wide3',216,2588,30,5,180,11,0),('show5',222,2560,11,20,0,8,1),('wide2',196,2640,26,11,270,10,0),('silk_pink',216,2770,20,16,270,8,0),('show1',116,2900,10,18,0,9,1),('wide3',226,3010,28,12,270,8,0),('show2',246,3120,10,18,0,8,1),
 ('silk_blue',170,3420,10,22,0,9,1),('show4',262,3560,10,20,0,9,1),('show3',330,3720,11,26,0,10,1),('wide1',420,3960,60,16,120,10,0),('show5',560,3870,11,26,0,9,1),('show1',760,4430,10,20,0,9,1),('silk_red',900,4650,12,30,0,9,1),('show5',980,5060,11,30,0,9,1),('silk_blue',1230,5010,12,26,0,9,1),('show2',1480,5560,11,26,0,9,1)):
    q=SB.interpolate(SB.project(shapely.Point(x,y))); s_=1 if x>q.x else -1; x=q.x+s_*max(abs(x-q.x),27); a_=az
    if po: e=SB.interpolate(SB.project(shapely.Point(x,y))+20); a_=math.degrees(math.atan2(e.x-q.x,e.y-q.y))
    screen(img,x,y,w_,h_,a_,z0,2.6 if img.startswith('white') else 1.9,both=bool(po),post=po)
for img,key,az,w_,h_,z0 in(('silk_red','resorts_world',120,46,100,60),('silk_red','resorts_world',300,40,70,80),('silk_pink','palms',90,19,83,30),('silk_blue','the_d',270,14,40,30),('silk_red','circa',28,16,60,40)):
    if key in TOWERS: 
        q=TOWERS[key]; r=wallrun(q['ring'],az,w_,40)
        if r: n_=Vector((r[4],r[5],0)); u=Vector((r[2],r[3],0)); c=Vector((r[0],r[1],q['ground']+z0))+n_*1.4; screen(img,-9e3,0,1,1,0,0) if img not in SCR else None; o=poly('wallscreen',[tuple(c-u*w_/2),tuple(c+u*w_/2),tuple(c+u*w_/2+Vector((0,0,h_))),tuple(c-u*w_/2+Vector((0,0,h_)))],[(0,1,2,3)],SCR[img]); l=o.data.uv_layers.new(name='UVMap'); [setattr(l.data[i],'uv',p) for i,p in enumerate(((0,0),(1,0),(1,1),(0,1)))]
x,y=2020,4960; screen('show5',x,y,20,60,180,24,1.8,both=True,post=1)       # Westgate's tall sign
# ---- lines of light on walls: Rio's bands, Circa's floors, Fontainebleau's rim, Veer's leaning edges, the drifting blue stars of the Cosmopolitan
LV=[];LF=[];LK=[]
def strip_line(a,b_,r,col,p):
    len(LV); d=math.hypot((a[0]+b_[0])/2-P['x'],(a[1]+b_[1])/2-P['y']); R=max(r,d*PX*.28); p*=min(1,(r/R)**.9); rod(LV,LF,[],a,b_,R,R,4,0); LK.extend([(*[c*p for c in col],1)]*(len(LF)-len(LK)))
def rimline(key,below,col,p,step=0,n=1,r=.22):
    q=TOWERS.get(key)
    if not q: return
    for k in range(n):
        z_=q['roof']-below-k*step; c=grown(q['ring'],.75)+np.array(q['slant'])*(z_-q['ground']); [strip_line((*c[i],z_),(*c[(i+1)%len(c)],z_),r,col,p) for i in range(len(c))]
for k,b_,c_,p_,s_,n_ in(('fontainebleau',.2,rgb(0xffd8ff),4,0,1),('fontainebleau',34,rgb(0xe8f0ff),3,0,1),('allure',.2,rgb(0x7fd0ff),4,0,1),('sky_las_vegas',.2,rgb(0x9fd8ff),3,0,1),('waldorf',.2,(1,1,1),3,0,1),('circa',3,rgb(0xff4a3a),2.4,8,14),('rio_masquerade',1,rgb(0xff3fd0),4,17,7),('rio_ipanema',1,rgb(0x9a3fff),4,17,4),('palms_place',.2,rgb(0xbfe0ff),3,0,1),('resorts_world',.2,rgb(0xff5a40),4,0,1),('golden_nugget_rush',.2,rgb(0xffcf5a),4,0,1),('plaza_north',.2,rgb(0xffcf5a),4,0,1),('trump',.2,rgb(0xffdf9a),3,0,1),('encore',30,rgb(0xffd9a0),0,0,0)): rimline(k,b_,c_,p_,s_,n_)
def outline_(key,col,p,r=.22,rim=True,below=.4,every=1):
    """tubes of light up the corners of a tower and round its roof"""
    b=BY.get(key)
    if not b: return
    ring,top=ring_of(key); c=grown(np.array(ring),.7); L_=np.hypot(*(np.roll(c,-1,0)-c).T); c=c[(L_>7)&(np.roll(L_,1)>7)] if (L_>7).sum()>=4 else c
    for i in range(0,len(c),every): strip_line((*c[i],b['ground']+3),(*c[i],top-below),r,col,p)
    if rim: [strip_line((*c[i],top-below),(*c[(i+1)%len(c)],top-below),r,col,p) for i in range(len(c))]
outline_('polo_towers',rgb(0x7a30ff),9,.35); outline_('horseshoe',rgb(0xff3a20),3,.25); outline_('planet_hollywood',rgb(0xffb040),3.5,.3,True,.4,3); outline_('linq',rgb(0xff30a0),3,.3); outline_('harrahs_1',rgb(0xb040ff),4,.3); outline_('flamingo_1',rgb(0xff30a0),5,.35); [outline_('signature_%d'%i,rgb(0xffb040),3.2,.3,False,6) for i in(1,2,3)]; outline_('grand_chateau',rgb(0xffc850),0,.2,False)
c=ring_of('grand_chateau')[0]; [strip_line((*a,ring_of('grand_chateau')[1]+.4),(*b_,ring_of('grand_chateau')[1]+.4),.35,rgb(0xffc040),4) for a,b_ in zip(c,np.roll(c,-1,0), strict=False)]
c=BY['tmobile_arena']['outline']; b_=BY['tmobile_arena']; c=[(b_['x']+c[i],b_['y']+c[i+1]) for i in range(0,len(c),2)]; c=list(shapely.Polygon(c).convex_hull.buffer(-6).exterior.coords); [strip_line((*a[:2],b_['ground']+38.6),(*q[:2],b_['ground']+38.6),.3,rgb(0xff30b0),4) for a,q in zip(c,c[1:], strict=False)]
for k in('veer_west','veer_east'):
    q=TOWERS.get(k)
    if q: [strip_line((*c,q['ground']),(*(c+np.array(q['slant'])*(q['roof']-q['ground'])),q['roof']),.2,rgb(0xfff4d0),2.4) for c in grown(q['ring'],1.0)]
for k in('cosmo_chelsea','cosmo_boulevard'):
    q=TOWERS.get(k)
    if q:
        c=grown(q['ring'],1.5); [dot(*(lambda i,f:(c[i]*(1-f)+c[(i+1)%len(c)]*f).tolist())(rnd.randrange(len(c)),rnd.random()),q['ground']+rnd.uniform(40,180),.3,rgb(0x4d7dff),7,'SIGNS') for _ in range(130)]
def glowmesh(name,V_,F_,K_,group,vertex=False):
    if not F_: return
    m=bpy.data.materials.new(name); m.use_nodes=True; m.node_tree.nodes.clear(); t=T(m.node_tree); o=t.new('ShaderNodeOutputMaterial'); e=t.new('ShaderNodeEmission'); c=t.attr('e','Color')
    if group=='BEACONS': c=t.mix(grp(t,'MASK'),c,t.mul((0,0,1),xyz(t,c)[0]))
    t.set(e.inputs[0],c); t.set(e.inputs[1],grp(t,group)); t.l.new(e.outputs[0],o.inputs[0]); m.cycles.emission_sampling='NONE'
    me=bpy.data.meshes.new(name); me.from_pydata(V_,[],F_); me.attributes.new('e','FLOAT_COLOR','FACE').data.foreach_set('color',np.array(K_,np.float32).ravel()); me.materials.append(m); ob=link(bpy.data.objects.new(name,me)); return ob
glowmesh('lines',LV,LF,LK,'SIGNS')
# ---- red lamps on the high roofs
for k,q in list(TOWERS.items()):
    if q['roof']-q['ground']>74 and not (NEAR_HAS and k.startswith('nyny')): c=q['ring']; i=int(np.argmax(c@np.array([1,.3]))); j=int(np.argmin(c@np.array([1,.3]))); s_=np.array(q['slant'])*(q['roof']-q['ground']); [dot(*(c[a]*.96+c.mean(0)*.04+s_).tolist(),q['roof']+2.2,.45,(1,.04,.025),24,'SIGNS',.55) for a in(i,j)]
for k in('mandalay_tower','w_tower','mgm_grand','park_mgm','nyny_empire','nyny_chrysler','luxor_east_tower','luxor_west_tower','excalibur_south_tower','excalibur_north_tower'):
    if k in BY and k not in OUT and not (NEAR_HAS and k.startswith('nyny')): r_,tp=ring_of(k); c=r_[int(np.argmin(r_@np.array([1,.2])))]; dot(float(c[0]),float(c[1]),tp+2.4,.45,(1,.04,.025),24,'SIGNS',.55)
x,y,z,h=at('strat'); dot(x,y,z+h+.5,.7,(1,.04,.025),60,'SIGNS',.6)
for a in(0,2,4): dot(x+26*math.cos(a),y+26*math.sin(a),z+264,.5,(1,.04,.025),24,'SIGNS',.5)
x,y,z,h=at('eiffel'); dot(x,y,z+h+.6,.5,(1,.04,.025),30,'SIGNS',.55); x,y,z,h=at('high_roller'); dot(x,y,z+h+1,.5,(1,.04,.025),24,'SIGNS',.55)
for mx_,my_,mz_ in((11300,-17700,860),(11900,-17600,850),(12600,-17300,800),(10700,-17900,780)): dot(mx_,my_,mz_-655+655*0+60,1.2,(1,.04,.025),900,'SIGNS',.5)      # masts on Black Mountain
# ---- the airport: control tower, runway and taxiway lamps, aircraft coming in from the east
x,y,z,h=at('airport_tower'); lathe('atct',[(7,0),(5.4,40),(5.4,82),(9.5,90),(9.5,93)],simple('atcc',0xd8d5cc,.7,0,0xfff0d8,.12),x,y,z,20); lathe('cab',[(9.5,93),(11.4,99)],simple('cab',0x2f4650,.08,.4,0x7fb7b0,.12),x,y,z,20); lathe('cabt',[(11.6,99),(11.6,100.4),(3,101.5),(.4,102),(.4,h),(0,h)],whitep,x,y,z,20); dot(x,y,z+h+.6,.6,(1,.04,.025),40,'SIGNS',.55)
for r in D['ROADS']:
    if r.get('name')!='Runway' or abs(r['line'][1])>4000: continue
    x0,y0,x1,y1=r['line'][:4]; ln=math.hypot(x1-x0,y1-y0); ux,uy=(x1-x0)/ln,(y1-y0)/ln
    for s in np.arange(0,ln,60):
        for e in(-24,24): xx,yy=x0+ux*s-uy*e,y0+uy*s+ux*e; seen(xx,yy) and dot(xx,yy,gz(xx,yy)+.6,.2,(1,.93,.75),16)
        for e in(-75,75): xx,yy=x0+ux*(s+30)-uy*e,y0+uy*(s+30)+ux*e; seen(xx,yy) and dot(xx,yy,gz(xx,yy)+.5,.18,(.10,.28,1),14)
    if x0>x1 or y1<-1900 or y0<-1600:
        xe=max(x0,x1); ye=y0 if x0>x1 else y1
        for s in range(0,430,30): [dot(xe+60+s,ye+e,gz(xe+60+s,ye)+1,.25,(1,1,1),40) for e in((-6,-2,2,6) if s%60==0 else (0,))]
PL=[]
def plane(x,y,z,az,lit=1,size=1.0,land=True):
    """a narrow-body on its way in: white tube, wings, fin, landing lights"""
    d=Vector((math.sin(az),math.cos(az),-.052 if land else 0)).normalized(); s=Vector((d.y,-d.x,0)).normalized(); u=s.cross(d); q=lambda a,b_,c:tuple(Vector((x,y,z))+(d*a+s*b_+u*c)*size); V_=[];F_=[]; k=10; pf=[(-19,.3,.9),(-15,1.3,.5),(-8,1.95,0),(10,1.95,0),(15,1.6,-.1),(18.5,.3,-.5)]
    for a,r_,c0 in pf: V_+=[q(a,r_*math.cos(i*2*math.pi/k),c0+r_*math.sin(i*2*math.pi/k)) for i in range(k)]
    for j in range(len(pf)-1): F_+=[(j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i) for i in range(k)]
    for e in(-1,1):
        n=len(V_); V_+=[q(4,e*1.5,-.9),(q(-3,e*17,.6)),q(-5,e*17,.6),q(-3,e*1.5,-.9)]; F_.append((n,n+1,n+2,n+3)); n=len(V_); V_+=[q(-15,e*.6,.7),q(-17.5,e*6,1),q(-18.8,e*6,1),q(-18,e*.6,.7)]; F_.append((n,n+1,n+2,n+3))
    n=len(V_); V_+=[q(-13,0,1.8),q(-18,0,8),q(-20,0,8),q(-18.5,0,1.5)]; F_.append((n,n+1,n+2,n+3)); poly('plane',V_,F_,jetw)
    if lit: 
        face=max(0,Vector((P['x']-x,P['y']-y,EYE-z)).normalized().dot(d)); [dot(*q(3,e*3,-1),.35,(1,.97,.9),40+600*face**4,'STREETS',.5) for e in(-1,1)]; dot(*q(-4,-17,.7),.16,(1,.05,.03),20,'STREETS'); dot(*q(-4,17,.7),.16,(.1,1,.3),20,'STREETS'); dot(*q(-19,0,8),.18,(1,1,1),30,'STREETS')
jetw=simple('jetw',0xe6e8ea,.3,.1)
for s in(1900,6200,10800,15800): plane(4377+s,-1980+(0 if s!=6200 else 300),-25+20+s*.0524,-math.pi/2)                    # 26L and 26R, three degrees
plane(1200,-2050,330,math.radians(262),land=False); plane(-3600,-3900,900,math.radians(200),land=False)                # two that have just left
for i in range(16): x_,y_=2300+i%8*62,-880-(i//8)*170; plane(x_,y_,gz(x_,y_)+3.4,math.radians(180 if i<8 else 0),lit=0,land=False)
# ---- all the beams in one mesh
o=link(bpy.data.objects.new('beams',mesh('beams',BV,BF,[irong,simple('rimw',0xeceef0,.4,0,0xff4fb0,.18),steel,copper,conc,simple('crane',0xe0b83a,.5)],BM)))
NIGHTONLY=[o for o in(glowmesh('dots_streets',*DOT['STREETS'],'STREETS'),glowmesh('dots_signs',*DOT['SIGNS'],'SIGNS'),glowmesh('dots_beacons',*DOT['BEACONS'],'BEACONS')) if o]      # lamps too small to see by day; print('special %.0fs'%(time.time()-t0))
