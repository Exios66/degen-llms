"""Things from lib/library.blend for any Blender scene:
    import sys; sys.path.append('<this folder>'); import use
    ob = use.place('sofa_2', at=(x,y,z), turn=90, lo=False, tint='#22464a', k=1.0)
The mesh is shared by all places of the same name, level and tint. Front looks to -Y at turn 0; turn counts anticlockwise from above.
tint exchanges the vertex colour of the model's tint material (see LIST.md) for one colour; use.names() lists what there is."""
import bpy,os,json,math
import numpy as np
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); _M={}
def names(): return json.load(open(W_+'/lib/list.json'))
def lin(c):
    if not isinstance(c,str): return tuple(c)[:3]
    c=c.lstrip('#'); return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in (int(c[i:i+2],16)/255 for i in(0,2,4)))
def mesh(name,lo=False,tint=None):
    n=name+('_lo' if lo else ''); k=(n,tint)
    try: _M[k].name; return _M[k]
    except (KeyError,ReferenceError): pass
    if tint is None:
        with bpy.data.libraries.load(W_+'/lib/library.blend',link=False) as (a,b):
            if n not in a.objects: raise KeyError(f'{n} is not in the library')
            b.objects=[n]
        o=b.objects[0]; me=o.data; 
        for s in range(len(me.materials)):   # one copy of each shared material
            m=me.materials[s]; q=m.name.split('.')[0]; f=bpy.data.materials.get(q)
            if f and f is not m: me.materials[s]=f
        bpy.data.objects.remove(o); me.name=n
    else:
        d=names()[name]; me=mesh(name,lo).copy(); me.name=n+'_t'; t=d['tint']; ix=[i for i,m in enumerate(me.materials) if m.name.split('.')[0]==t]
        if ix:
            a=me.color_attributes['Col'].data; c=np.empty(len(a)*4,np.float32); a.foreach_get('color',c); c=c.reshape(-1,4); mi=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('material_index',mi); ln=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_total',ln); z=np.repeat(np.isin(mi,ix),ln); old=c[z,:3]; u,ct=np.unique(old.round(3),axis=0,return_counts=True); main=u[ct.argmax()]; close=np.abs(old-main).max(1)<.03; mean=json.load(open(W_+'/lib/materials.json'))[t].get('mean',1); q=np.where(z)[0][close]; c[q,:3]=np.clip(np.array(lin(tint))/mean,0,1); a.foreach_set('color',c.ravel())
    _M[k]=me; return me
def place(name,at=(0,0,0),turn=0,lo=False,tint=None,k=1.,col=None):
    o=bpy.data.objects.new(name,mesh(name,lo,tint)); o.location=at; o.rotation_euler=(0,0,math.radians(turn)); o.scale=(k,)*3; (col or bpy.context.scene.collection).objects.link(o); o['prop']=name; return o
