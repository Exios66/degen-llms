# ruff: noqa: F401, F403, F405, F811 (the parts it runs with exec use its names; nodes.py is a short hand for shader graphs)
"""One view of the real Las Vegas in Cycles. python shot.py '{"place":"foundation_room","hour":"dusk","w":1024,"h":512,"fov":80,"spp":64,"out":"x.png"}'
place   a viewpoint of data.json, `at` overrides parts of it, `bearing`, `pitch`, `fov`, `lift` turn and raise the camera, "pano":1 makes a strip in degrees (`below`: share under the horizon)
hour    night dawn morning day afternoon gold dusk (look.SUNAT), or "sun":[height,bearing]
hide    objects b_<key> to leave out (the building one stands in); clear: metres round the viewer without plants and cars (60 on the ground); trees, cars: how far they reach
layers  1: write <out>.layers.npz with every light on its own instead of a picture (LAYERS.md; pack.py turns it into WebP, rebuild.py proves it)"""
import os,bpy,bmesh,sys,json,math,pickle,random,numpy as np,shapely,time
KIT=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[KIT,os.getcwd()]
import pyarrow.parquet as pq
from shapely import affinity
from mathutils import Vector,Matrix
from nodes import *; import look
A=dict(place='foundation_room',hour='dusk',w=1024,h=512,fov=80,spp=64,pitch=-4,out='x.png',area='near'); A.update(json.loads(sys.argv[1])); t0=time.time()
if A.get('keep'): import subprocess; subprocess.Popen([sys.executable,KIT+'/hold.py',str(os.getpid()),str(A.get('gb',5.1))])          # several renders share this machine
D=json.load(open('data.json')); P={**D['P'][A['place']],**A.get('at',{}),'key':A['place']}; BY={b['key']:b for b in D['B']}
CFAR=pickle.load(open('far.pkl','rb')); C=pickle.load(open('near.pkl','rb')); SOL=C['solids']+CFAR['solids']
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(A.get('blend','city.blend'))); sc=bpy.context.scene; sc.render.engine='CYCLES'; rnd=random.Random(4)
NEAR_HAS=set(json.load(open('near_has.json'))) if bpy.data.materials.get('n_wall') else set()      # what the models of the near hotels bring themselves
for o in sc.objects:
    if any(o.name.split('.')[0]=='b_'+k for k in A.get('hide',[])): o.hide_render=True
    if 'obelisk' in A.get('hide',[]) and o.name.startswith('sign_') and math.dist(o.matrix_world.translation[:2],(107.8,441.3))<8: o.hide_render=True      # its letters hang on it as objects of their own
    if o.name.startswith('b_loungers') and P['eye']<20 and math.dist(o.get('spot',(9e9,0)),(P['x'],P['y']))<60: o.hide_render=True      # beach furniture at the viewer's feet is the game's own
def mat(name): m=bpy.data.materials.new(name); m.use_nodes=True; t=T(m.node_tree); return m,t,m.node_tree.nodes['Principled BSDF']
def comp(t,name): n=t.new('ShaderNodeSeparateColor'); t.set(n.inputs[0],t.attr(name,'Color')); a=t.attr(name,'Alpha'); return [E(t,o) for o in n.outputs[:3]]+[a]
dm=np.load('map/dem.npz'); DZ=dm['D'].astype(np.float32)-655; px0,py0=float(dm['x0']),float(dm['y0']); O=(-115.1745,36.0915); KX=111320*math.cos(math.radians(36.1)); KY=110950
def dem(x,y):
    lo=O[0]+x/KX; la=math.radians(O[1]+y/KY); n=256*2**10; i=(lo+180)/360*n-px0; j=(1-math.asinh(math.tan(la))/math.pi)/2*n-py0; i=min(max(i,0),1278); j=min(max(j,0),1278); a,b=int(j),int(i); u,v=j-a,i-b; return float((DZ[a,b]*(1-v)+DZ[a,b+1]*v)*(1-u)+(DZ[a+1,b]*(1-v)+DZ[a+1,b+1]*v)*u)
def gz(x,y):
    for c in (C,CFAR):
        X0,X1,Y0,Y1,R=c['box']
        if X0<x<X1 and Y0<y<Y1:
            gm=c['gm']; gs=c['gs']; i=min(max((x-X0)/gs-.5,0),gm.shape[1]-1.001); j=min(max((y-Y0)/gs-.5,0),gm.shape[0]-1.001); a,b=int(j),int(i); u,w=j-a,i-b; return float((gm[a,b]*(1-w)+gm[a,b+1]*w)*(1-u)+(gm[a+1,b]*(1-w)+gm[a+1,b+1]*w)*u)
    return dem(x,y)-1
for part in('relight','towers','props','valley','special','night','cull','light','grade'): exec(compile(open(f'{KIT}/{part}.py').read(),part+'.py','exec'))
import look
if A.get('layers'): exec(compile(open(KIT+'/layers.py').read(),'layers.py','exec'))
else:
    el,az=A.get('sun') or look.SUNAT[A['hour']]; k=look.lamps(el,A.get('clock',21)); switch(); daylight(el,az); base,al,dist=expose('sky',A['spp']); lights=0
    if max(k.values())>0: dark(); switch(**k); lights=expose('lamps',max(24,A['spp']//2),True)[0]
    np.savez(stem_+'.npz',base=base.astype(np.float16),al=al.astype(np.float16),dist=dist,lights=np.asarray(lights,np.float16),sun=(el,az)); develop(compose(base,al,dist,lights,el,az),A['out'])
if A.get('keep'): import shutil; shutil.rmtree(stem_+'.ck',ignore_errors=True)
