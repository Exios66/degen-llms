"""python make.py [-f fast: no lightmap UV, no occlusion, no files] [-s out.png] [-a turn] [-p pitch] [-c cols] [-l also low] [-o] NAME...   (a module name with a dot at its end: all of its models)"""
import sys,os,math,time,importlib,json,glob,bpy
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,H+'/models']
import kit,reg
from mathutils import Vector
def modules():
    for f in sorted(glob.glob(H+'/models/*.py')): importlib.import_module(os.path.basename(f)[:-3])
def make(name,fast=False,levels=('hi','lo')):
    r=reg.REG[name]; obs=[]
    for l in levels:
        t=time.time(); g=kit.G(lo=l=='lo',seed=r['seed']); r['fn'](g); o=kit.build(g,name+('' if l=='hi' else '_lo')); obs.append(o)
        if not fast: kit.lightmap_uv(o,.004 if l=='hi' else .006); kit.bake_ao(o,not r['hang'])
        if r.get('patina') and not fast:   # hollows of old metal are darker
            import numpy as np; me=o.data; ao=np.empty(len(me.vertices),np.float32); me.attributes['_AO'].data.foreach_get('value',ao); lv=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',lv); a=me.color_attributes['Col'].data; c=np.empty(len(a)*4,np.float32); a.foreach_get('color',c); c=c.reshape(-1,4); w=np.clip((ao[lv]-.25)/.6,0,1)[:,None]; c[:,:3]*=(1-r['patina'])*np.array([[1,.88,.72]])+w*(1-(1-r['patina'])*np.array([[1,.88,.72]])); a.foreach_set('color',c.ravel())
        d=o.dimensions; bpy.context.view_layer.update(); d=o.dimensions
        print(f"{o.name:26s} {d.x:.2f} x {d.y:.2f} x {d.z:.2f} m  {kit.tris(o):6d} tris  {len(o.data.materials)} mats  {time.time()-t:.1f}s",flush=True)
    if not fast:
        kit.glb(f'{W_}/lib/{name}.glb',obs); bpy.data.libraries.write(f'{W_}/parts/{name}.blend',set(obs),fake_user=True,compress=False)
        m=json.load(open(W_+'/lib/list.json')) if os.path.exists(W_+'/lib/list.json') else {}
        lo=[min(v[i] for v in obs[0].bound_box) for i in range(3)]; hi=[max(v[i] for v in obs[0].bound_box) for i in range(3)]
        m[name]=dict(size=[round(hi[i]-lo[i],3) for i in(0,1,2)],min=[round(x,3) for x in lo],max=[round(x,3) for x in hi],tris=[kit.tris(o) for o in obs],mats=[x.name for x in obs[0].data.materials],replaces=r['replaces'],tint=r['tint'],hang=r['hang'],note=r['note'],module=r['fn'].__module__); json.dump(m,open(W_+'/lib/list.json','w'),indent=1)
    return obs
def studio(obs,out,turn=28,pitch=14,cols=0,w=1900,spp=48,outdoor=False,night=False,zoom=1.,scale=True,gap=1.12,look=None):
    """things side by side, each scaled to its cell (scale) or all at true size in a row"""
    sc=bpy.context.scene; n=len(obs); cols=cols or max(1,math.ceil(math.sqrt(n*1.5))); rows=math.ceil(n/cols); D=[]
    tr=math.radians(turn); ph=math.radians(pitch)
    for i,o in enumerate(obs):
        o.rotation_euler=(0,0,tr); m=o.rotation_euler.to_matrix(); P=[m@Vector(c) for c in o.bound_box]; lo=Vector([min(p[k] for p in P) for k in range(3)]); hi=Vector([max(p[k] for p in P) for k in range(3)])
        hh=(hi.z-lo.z)*math.cos(ph)+(hi.y-lo.y)*math.sin(ph); s=1/max(hi.x-lo.x,hh*1.15) if scale else 1; o.scale=(s,)*3; o.location=Vector((i%cols*gap,(-(i//cols))*gap/math.sin(ph) if rows>1 else 0,0))-Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))*s
    me=bpy.data.meshes.new('floor'); me.from_pydata([(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[],[(0,1,2,3)]); fl=bpy.data.objects.new('floor',me); sc.collection.objects.link(fl); mt=bpy.data.materials.new('floor'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; g=.32 if outdoor else .22; b.inputs[0].default_value=(g,g*.97,g*.93,1); b.inputs['Roughness'].default_value=.55; me.materials.append(mt)
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
    if rows>1 or scale: cam.type='ORTHO'; cam.ortho_scale=max(cols*gap,rows*gap*1.)/zoom if cols>=rows else rows*gap/zoom
    ar=rows/cols if rows>1 else 1/cols*1.02; W=w; Hh=int(w*ar); bpy.context.view_layer.update(); zc=max((o.matrix_world@Vector(c)).z for o in obs for c in o.bound_box)/2
    tgt=Vector(((cols-1)*gap/2,-(rows-1)*gap/math.sin(ph)/2 if rows>1 else 0,.47)) if look is None else Vector(look); cam.ortho_scale=cols*gap/zoom; dist=40; co.location=tgt+Vector((0,-math.cos(ph),math.sin(ph)))*dist; co.rotation_euler=(math.pi/2-ph,0,0); cam.clip_end=300
    if look is None and zoom==1 and cam.type=='ORTHO':   # the frame closes round what is there
        up=Vector((0,math.sin(ph),math.cos(ph))); P=[o.matrix_world@Vector(c) for o in obs for c in o.bound_box]; x0,x1=min(p.x for p in P)-.06,max(p.x for p in P)+.06; y0,y1=min(p.dot(up) for p in P)-.08,max(p.dot(up) for p in P)+.06
        q=Vector(((x0+x1)/2,0,0))+up*((y0+y1)/2); fw=Vector((0,math.cos(ph),-math.sin(ph))); co.location=q-fw*dist; Hh=int(W*(y1-y0)/(x1-x0)); cam.ortho_scale=max(x1-x0,y1-y0); tgt=q-fw*((q.z-.4)/-fw.z)*-1 if False else tgt
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; T=wd.node_tree; bg=T.nodes['Background']
    if outdoor:
        k=T.nodes.new('ShaderNodeTexSky'); k.sun_elevation=math.radians(38); k.sun_rotation=math.radians(215); k.sun_disc=True; T.links.new(k.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.062 if not night else .004
    else:
        env=T.nodes.new('ShaderNodeTexGradient'); tc=T.nodes.new('ShaderNodeTexCoord'); mp=T.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,math.radians(90),0); r=T.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.06,.055,.05,1); r.color_ramp.elements[1].color=(.5,.5,.52,1); T.links.new(tc.outputs[0],mp.inputs[0]); T.links.new(mp.outputs[0],env.inputs[0]); T.links.new(env.outputs[0],r.inputs[0]); T.links.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.7
        for (x,y,z,e,sz,c) in ((-3,-5,6,520,2.6,(1,.95,.88)),(5,-3,3.5,160,2,(.85,.92,1)),(1,5,6,380,3,(1,.97,.92))):
            l=bpy.data.lights.new('a','AREA'); l.energy=e*max(1,cols/2.5)**2*.6; l.size=sz*max(1,cols/2.5); l.color=c; q=bpy.data.objects.new('a',l); q.location=tgt+Vector((x,y,z))*max(1,cols/2.5); q.rotation_euler=(tgt-q.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(q)
    sc.render.engine='CYCLES'; sc.cycles.samples=spp; sc.cycles.time_limit=100; sc.cycles.use_denoising=True; sc.cycles.max_bounces=8; sc.cycles.transparent_max_bounces=24; sc.render.threads_mode='FIXED'; sc.render.threads=2; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.render.resolution_x=W; sc.render.resolution_y=Hh; sc.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    a=sys.argv[1:]; K=dict(turn=28,pitch=14,cols=0,w=1100,spp=20,zoom=1.); fast=False; shot=None; low=False; names=[]; night=False; outd=None
    while a:
        x=a.pop(0)
        if x=='-f': fast=True
        elif x=='-s': shot=a.pop(0)
        elif x=='-l': low=True
        elif x=='-n': night=True
        elif x=='-o': outd=True
        elif x in('-a','-p','-c','-w','-q','-z'): K[{'-a':'turn','-p':'pitch','-c':'cols','-w':'w','-q':'spp','-z':'zoom'}[x]]=(float if x in('-a','-p','-z') else int)(a.pop(0))
        elif x=='-x': K['look']=[float(v) for v in a.pop(0).split(',')]
        else: names.append(x)
    bpy.ops.wm.read_factory_settings(use_empty=True); modules(); L=[]
    for n in names: L+=[k for k,v in reg.REG.items() if v['fn'].__module__==n[:-1]] if n.endswith('.') else [n]
    obs=[]
    for n in L:
        o=make(n,fast,('hi','lo') if low or not fast else ('hi',)); obs+=o if low else o[:1]
        for x in o:
            if x not in obs: bpy.data.objects.remove(x)
    if shot: studio(obs,shot,outdoor=outd if outd is not None else reg.REG[L[0]]['out'],night=night,**K)
