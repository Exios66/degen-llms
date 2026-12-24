# ---- the shapes no outline can give
def poly(name,v,f,m,smooth=False): return link(bpy.data.objects.new(name,mesh(name,v,f,m if isinstance(m,list) else [m],None,smooth)))
def lathe(name,prof,m,x,y,z,n=48,smooth=True):
    v=[];f=[]
    for r,h in prof: v+=[(x+r*math.cos(i*2*math.pi/n),y+r*math.sin(i*2*math.pi/n),z+h) for i in range(n)]
    for k in range(len(prof)-1): f+=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for i in range(n)]
    return poly(name,v,f,m,smooth)
BV=[];BF=[];BM=[]
def beam(a,b,w,k=0):
    a,b=Vector(a),Vector(b); d=b-a; u=d.orthogonal().normalized()*w/2; v=d.cross(u).normalized()*w/2; n=len(BV); BV.extend(tuple(p+q) for p in(a,b) for q in(u+v,v-u,-u-v,u-v)); BF.extend([(n+i,n+(i+1)%4,n+4+(i+1)%4,n+4+i) for i in range(4)]); BM.extend([k]*4)
S_=NIGHT
iron=simple('iron',0x6d5a45,.6,.3,0xffa640,(.32*S_)); white=simple('whitep',0xe9ebee,.4); steel=simple('steel',0x8a3b2c,.5,.4); stone=simple('stone',0xcdb48c,.85); copper=simple('copper',0x79a592,.6); red=simple('redt',0xb3231d,.45,0,0xff3020,.25*S_); blue=simple('bluet',0x1f3f9c,.45,0,0x2f60ff,.3*S_); gold=simple('goldt',0xd99a24,.35,.6,0xffb030,.3*S_)
def lum(name,col,es): return simple(name,0x101010,.4,0,col,es*.16*max(S_,.02))
def at(k): b=BY[k]; return b['x'],b['y'],b['ground'],b['height']
OUT=A.get('hide',[])
# Luxor: black glass, thirty floors, lights running up the corners, the lamp at the tip
if 'luxor_pyramid' not in OUT:
    x,y,z,h=at('luxor_pyramid'); s=92; m,t,b=mat('blackglass'); geo=t.new('ShaderNodeNewGeometry'); sp=t.new('ShaderNodeSeparateXYZ'); t.l.new(geo.outputs['Position'],sp.inputs[0]); px,py,pz=[E(t,o) for o in sp.outputs]; ns=t.new('ShaderNodeSeparateXYZ'); t.l.new(geo.outputs['True Normal'],ns.inputs[0]); fx=E(t,ns.outputs[0]).abs()>.5; u=fx*(py-y)+(1-fx)*(px-x)
    cu,cv=u/4,(pz-z)/3.4; line=(((cu.fract()-.5).abs()*2)>.965)+(((cv.fract()-.5).abs()*2)>.95); line=line.clamp(); cell=t.rand(cu.floor(),cv.floor(),fx)
    t.set(b.inputs['Base Color'],t.mix(line,t.mul((.045,.05,.055),cell*.7+.6),(.05,.046,.04))); t.set(b.inputs['Roughness'],line*.4+.06+cell*.05); b.inputs['Specular IOR Level'].default_value=1; b.inputs['Coat Weight'].default_value=.6; b.inputs['Coat Roughness'].default_value=.03
    on=(cell<(.05*NIGHT))*(1-line); t.set(b.inputs['Emission Color'],(1,.62,.32,1)); t.set(b.inputs['Emission Strength'],on*.5)
    poly('luxor',[(x-s,y-s,z),(x+s,y-s,z),(x+s,y+s,z),(x-s,y+s,z),(x,y,z+h)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],m)
    if S_>0:
        L=lum('corner',0xfff4e0,16)
        for a,c in((-1,-1),(1,-1),(1,1),(-1,1)):
            for k in range(1,46): f=k/46; q=s*(1-f); dot_=Vector((x+a*q,y+c*q,z+h*f)); beam(dot_,dot_+Vector((0,0,.7)),.7,0) if False else BEAD.append(tuple(dot_)) if False else None
        bm=simple('beam',0,1); bm.node_tree.nodes.clear(); T_=T(bm.node_tree); o=T_.new('ShaderNodeOutputMaterial'); e=T_.new('ShaderNodeEmission'); tr=T_.new('ShaderNodeBsdfTransparent'); ad=T_.new('ShaderNodeAddShader'); g=T_.new('ShaderNodeNewGeometry'); sp=T_.new('ShaderNodeSeparateXYZ'); T_.l.new(g.outputs['Position'],sp.inputs[0]); lw=T_.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5
        face_=(1-E(T_,lw.outputs['Facing'])).pow(2.2); T_.set(e.inputs[1],face_*(260/(E(T_,sp.outputs[2])-z+60)).pow(1.1)*.14*S_); e.inputs[0].default_value=(.8,.88,1,1); T_.l.new(e.outputs[0],ad.inputs[0]); T_.l.new(tr.outputs[0],ad.inputs[1]); T_.l.new(ad.outputs[0],o.inputs[0])
        lathe('beam',[(2.2,h-1),(5,2500)],bm,x,y,z,24); lathe('lamp',[(1.6,h-2),(1.6,h+.4),(0,h+.5)],lum('tip',0xeaf2ff,400),x,y,z,12)
# Excalibur: the castle's coloured spires
if 'excalibur' not in OUT:
    for i,b in enumerate(q for q in D['B'] if q.get('shape')=='turret'):
        x,y,z,h=b['x'],b['y'],b['ground'],b['height']; r=6; lathe('tur',[(r,0),(r,h*.66),(r*1.18,h*.68),(r*1.18,h*.73),(r*.98,h*.73)],simple('tw%d'%i,0xe9e2d4,.8),x,y,z,20); lathe('cone',[(r*1.25,h*.73),(r*.5,h*.92),(.05,h*1.06)],{'blue':blue,'red':red}.get(b.get('roof'),gold),x,y,z,20)
# Eiffel, half size: four legs that bend into one, lattice all the way
x,y,z,h=at('eiffel'); w=lambda f:32*(1-f)**2.1*.93+1.6
for k in range(26):
    f0,f1=k/26,(k+1)/26; a,c=w(f0),w(f1); lw_=max(.35,2.6*(1-f0)**1.4)
    for sx,sy in((1,1),(-1,1),(-1,-1),(1,-1)):
        in0,in1=max(a-7*(1-f0*2.4),0) if f0<.4 else 0,max(c-7*(1-f1*2.4),0) if f1<.4 else 0
        P0=[(x+sx*a,y+sy*a,z+h*f0)]; P1=[(x+sx*c,y+sy*c,z+h*f1)]
        if f0<.4: P0+=[(x+sx*in0,y+sy*a,z+h*f0),(x+sx*a,y+sy*in0,z+h*f0)]; P1+=[(x+sx*in1,y+sy*c,z+h*f1),(x+sx*c,y+sy*in1,z+h*f1)]
        for p,q in zip(P0,P1): beam(p,q,lw_*.45)
        for i in range(1,len(P0)): beam(P0[0],P1[i],.35); beam(P0[i],P1[0],.35)
        if f0>=.4: beam((x+sx*a,y+sy*a,z+h*f0),(x-sx*c,y+sy*c,z+h*f1),.3); beam((x+sx*a,y+sy*a,z+h*f0),(x+sx*c,y-sy*c,z+h*f1),.3); beam((x+sx*a,y+sy*a,z+h*f0),(x-sy*a,y+sx*a,z+h*f0),.3)
for f,t_ in((.19,3.2),(.38,2.6),(.86,1.6)):
    q=w(f)+1.6
    for a,b in(((-q,-q),(q,-q)),((q,-q),(q,q)),((q,q),(-q,q)),((-q,q),(-q,-q))): beam((x+a[0],y+a[1],z+h*f),(x+b[0],y+b[1],z+h*f),t_)
# High Roller
x,y,z,h=at('high_roller'); r=79; cz=z+h-r-3; pts=[(x,y+r*math.cos(i*math.pi/56),cz+r*math.sin(i*math.pi/56)) for i in range(112)]
for i in range(112): beam(pts[i],pts[(i+1)%112],2.4,1)
for i in range(0,112,2): beam((x+(3 if i%4 else -3),y,cz),pts[i],.22,1)
for i in range(0,112,4): p=pts[i]; lathe('pod',[(0,-3.2),(2.5,-2),(3.2,0),(2.5,2),(0,3.2)],glassm,p[0]+4,p[1],p[2],12)
for s in(-1,1): beam((x+s*12,y-34,z),(x+s*3,y,cz),3,3); beam((x+s*12,y+34,z),(x+s*3,y,cz),3,3)
# Sphere: a lit skin you can read from the freeway
x,y,z,h=at('sphere'); m,t,b=mat('led'); geo=t.new('ShaderNodeNewGeometry'); n=t.noise(geo.outputs['Position'],.022,2); t.set(b.inputs['Emission Color'],t.ramp(n,[(0,(.02,.05,.5)),(.42,(.05,.35,1)),(.55,(.5,.1,.9)),(.7,(1,.35,.12)),(1,(1,.8,.3))])); b.inputs['Emission Strength'].default_value=.25+.75*S_; b.inputs['Base Color'].default_value=(.02,.02,.025,1)
lathe('sphere',[(78.5*math.cos(a),33.5+78.5*math.sin(a)) for a in np.linspace(-.44,1.5707,28)],m,x,y,z,72)
# The Strat
x,y,z,h=at('strat'); lathe('strat',[(9,60),(7,180),(6,245),(8,250),(20,262),(26,268),(27,274),(22,282),(17,286),(9,292),(4,300)],simple('strc',0xdedbd2,.6,0,0xfff0d8,.10*S_),x,y,z,36); beam((x,y,z+298),(x,y,z+350),2.2,2)
for i in range(3): a=i*2.094; beam((x+27*math.cos(a),y+27*math.sin(a),z),(x+6*math.cos(a),y+6*math.sin(a),z+110),6,3)
lathe('stratr',[(27.3,270),(27.3,272)],lum('stratl',0xff5a8a,12),x,y,z,36)
# Hard Rock guitar: two mirrored bodies back to back, strings of light above
x,y,z,h=at('guitar'); prof=[(0,49),(.12,50),(.25,46),(.36,38),(.45,35),(.55,38),(.66,43),(.76,42),(.84,33),(.9,20)]
gst=dict(wall=0x86a5bd,glass=0x2d5d84,bay=4,storey=3.4,fw=.96,fh=.86,lit=.3,metal=.9); GV=[];GF=[]
for s in(-1,1):
    for f,wd in prof: GV+=[(x+s*3,y-11,z+f*180),(x+s*wd,y-9,z+f*180),(x+s*wd,y+9,z+f*180),(x+s*3,y+11,z+f*180)]
    o=0 if s<0 else len(prof)*4
    for k in range(len(prof)-1): GF+=[(o+k*4+i,o+k*4+(i+1)%4,o+k*4+4+(i+1)%4,o+k*4+4+i) for i in range(4)]
    GF.append(tuple(o+(len(prof)-1)*4+i for i in range(4)))
poly('guitar',GV,GF,simple('guitarg',0x4f86ad,.12,.85,0x4a78ff,.25*S_))
for i in range(6): beam((x-7.5+i*3,y-11.5,z+4),(x-7.5+i*3,y-11.5,z+h),.7,4)
# Statue of Liberty on the corner, half size
x,y=125,1086; z=gz(x,y); lathe('ped',[(9,0),(9,6),(6,7),(5,20),(5.6,21)],stone,x,y,z,4,False); lathe('lib',[(3.4,21),(3.1,28),(2.6,34),(2.9,37),(1.2,39.6),(1.5,41.6),(1.1,43),(.2,43.8)],copper,x,y,z,14); beam((x+1.6,y+1.6,z+37),(x+2.6,y+2.6,z+46),1.1,5); lathe('torch',[(.2,46),(1.1,47),(.1,49)],lum('tl',0xffb030,20),x+2.6,y+2.6,z,8)
# Allegiant Stadium
b=BY['allegiant']; x,y,z=b['x'],b['y'],b['ground']; ol=b['outline']; ring=[(ol[i],ol[i+1]) for i in range(0,len(ol),2)]; AV=[];AF=[]; n=len(ring)
for f,q in((0,.93),(20,1),(44,1.03),(58,.97),(66,.8),(69,.5)): AV+=[(x+a*q,y+c*q,z+f) for a,c in ring]
for k in range(5): AF+=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for i in range(n)]
AF.append(tuple(5*n+i for i in range(n))); poly('allegiant',AV,AF,simple('stad',0x0c0d10,.08,.3),True)
RB=lum('ribbon',0xf2f5ff,9)
for f in(21,30,45): poly('rib',[(x+a*1.035,y+c*1.035,z+f+q) for q in(0,1.1) for a,c in ring],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],RB)
link(bpy.data.objects.new('beams',mesh('beams',BV,BF,[iron,simple('rim',0xf2f2f4,.4,0,0xff3a5a,1.2*S_),simple('mast',0xc8432e,.5,0,0xff2a1c,.6*S_),white,lum('strings',0x59a0ff,14),copper],BM)))
# roof letters, only where the real roofs carry them
SIGN=[('MANDALAY BAY','mandalay_tower',6.5,0xffe7b4),('W','w_tower',11,0xffffff),('EXCALIBUR','excalibur_south_tower',7,0xff5a36),('MGM GRAND','mgm_grand',8,0xfff2c8),('PARK MGM','park_mgm',6,0xffffff),('ARIA','aria_main',9,0xffffff),('COSMOPOLITAN','cosmo_boulevard',7,0xffffff),('BELLAGIO','bellagio',7,0xffe7b4),('CAESARS PALACE','caesars_palace',7,0xffffff),('PLANET HOLLYWOOD','planet_hollywood',6.5,0xff3a4c),('PARIS','paris',7,0xffd27a),('TRUMP','trump',7,0xffd27a),('FLAMINGO','flamingo_1',6,0xff5aa8),('RESORTS WORLD','resorts_world',8,0xff4030),('CIRCA','circa',9,0xffffff),('WYNN','wynn',9,0xffffff),('ENCORE','encore',9,0xffffff)]
tops={}
for w_,a,b_,z_,key,lev,src in SOL:
    if key: q=shapely.from_wkb(w_); e=tops.setdefault(key,[]); e.append((b_,z_+b_,q))
for txt,key,sz,col in SIGN:
    if key not in tops or key in OUT: continue
    big=max(tops[key],key=lambda e:e[2].area*(e[0]>.8*max(q[0] for q in tops[key]))); hi=big[1]; hull=big[2]; hull=max(hull.geoms,key=lambda g:g.area) if hull.geom_type=='MultiPolygon' else hull; c=list(hull.exterior.coords); c=c[::-1] if not hull.exterior.is_ccw else c; best=None
    for a,b_ in zip(c,c[1:]):
        dx,dy=b_[0]-a[0],b_[1]-a[1]; d=math.hypot(dx,dy)
        if d<sz*.6*len(txt)*.75: continue
        mx,my=(a[0]+b_[0])/2,(a[1]+b_[1])/2; nx_,ny_=dy/d,-dx/d; to=math.hypot(P['x']-mx,P['y']-my); vis=((P['x']-mx)*nx_+(P['y']-my)*ny_)/to
        if vis>.12 and (best is None or vis*d>best[0]): best=(vis*d,mx,my,nx_,ny_,dx/d,dy/d)
    if not best: continue
    _,mx,my,nx_,ny_,ux,uy=best; cu=bpy.data.curves.new(txt,'FONT'); cu.body=txt; cu.size=sz*1.35; cu.align_x='CENTER'; cu.extrude=.35; cu.offset=.012*sz; o=link(bpy.data.objects.new(txt,cu)); o.matrix_world=Matrix(((ux,0,nx_,mx+nx_*.8),(uy,0,ny_,my+ny_*.8),(0,1,0,hi-sz*1.25),(0,0,0,1))); cu.materials.append(simple('s'+txt,0xf4efe4 if S_<.5 else 0x202020,.5,0,col,1.6*S_+.02))
# red lamps on the tall roofs
RL=[];RF=[]
Lv=[];Lf=[];Lm=[]
for key,e in tops.items():
    hh=max(e,key=lambda q:q[1])
    if hh[0]>75: p=hh[2].representative_point(); dot(p.x,p.y,hh[1]+2.4,.7,0)
link(bpy.data.objects.new('beacons',mesh('beacons',Lv,Lf,[lum('bea',0xff2010,60)],Lm)))
print('special %.0fs'%(time.time()-t0))
