"""Real Las Vegas in Cycles. python shot.py '{"place":"foundation_room","hour":"dusk","w":1024,"h":512,"fov":80,"spp":64,"out":"x.png"}'"""
import os,bpy,bmesh,sys,json,math,pickle,random,numpy as np,shapely,time
from mathutils import Vector,Matrix
from mathutils.geometry import tessellate_polygon
from nodes import *
A=dict(place='foundation_room',hour='dusk',w=1024,h=512,fov=80,spp=64,pitch=-4,out='x.png',area='near'); A.update(json.loads(sys.argv[1])); t0=time.time()
D=json.load(open('data.json')); P={**D['P'][A['place']],**A.get('at',{})}; BY={b['key']:b for b in D['B']}
CFAR=pickle.load(open('far.pkl','rb')); C=pickle.load(open('near.pkl','rb')); SOL=C['solids']+CFAR['solids']
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(A.get('blend','city.blend'))); sc=bpy.context.scene; sc.render.engine='CYCLES'
NIGHT={'day':0,'dawn':.3,'gold':.12,'dusk':.8,'night':1}[A['hour']] if 'lamps' not in A else A['lamps']; rnd=random.Random(4)
for m in bpy.data.materials:
    if m.node_tree:
        for n in m.node_tree.nodes:
            if n.label=='NIGHT': n.outputs[0].default_value=NIGHT
for k in A.get('hide',[]):
    for o in bpy.data.objects:
        if o.name.split('.')[0]=='b_'+k: o.hide_render=True   # the tower and its signs
def mat(name): m=bpy.data.materials.new(name); m.use_nodes=True; t=T(m.node_tree); return m,t,m.node_tree.nodes['Principled BSDF']
def comp(t,name): n=t.new('ShaderNodeSeparateColor'); t.set(n.inputs[0],t.attr(name,'Color')); a=t.attr(name,'Alpha'); return [E(t,o) for o in n.outputs[:3]]+[a]
dm=np.load('../sky/dem.npz'); DZ=dm['D'].astype(np.float32)-655; px0,py0=float(dm['x0']),float(dm['y0']); O=(-115.1745,36.0915); KX=111320*math.cos(math.radians(36.1)); KY=110950
def dem(x,y):
    lo=O[0]+x/KX; la=math.radians(O[1]+y/KY); n=256*2**10; i=(lo+180)/360*n-px0; j=(1-math.asinh(math.tan(la))/math.pi)/2*n-py0; i=min(max(i,0),1278); j=min(max(j,0),1278); a,b=int(j),int(i); u,v=j-a,i-b; return float((DZ[a,b]*(1-v)+DZ[a,b+1]*v)*(1-u)+(DZ[a+1,b]*(1-v)+DZ[a+1,b+1]*v)*u)
exec(open('props.py').read())
exec(open('light.py').read())
