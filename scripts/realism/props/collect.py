"""parts/*.blend -> lib/library.blend, lib/materials.json, LIST.md"""
import bpy,json,glob,os,sys
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); import kit
L=json.load(open(W_+'/lib/list.json')); bpy.ops.wm.read_factory_settings(use_empty=True); first={}
for n in L:
    with bpy.data.libraries.load(f'{W_}/parts/{n}.blend',link=False) as (a,b): b.objects=[o for o in a.objects if o in(n,n+'_lo')]
    for o in b.objects:
        for s in o.material_slots:
            m=s.material; k=m.name.split('.')[0]
            if k in first and first[k] is not m: s.material=first[k]
            else: first[k]=m
for m in list(bpy.data.materials):
    if m not in first.values(): bpy.data.materials.remove(m)
for k,m in first.items(): m.name=k
for i in list(bpy.data.images):
    if not i.users: bpy.data.images.remove(i)
bpy.data.libraries.write(W_+'/lib/library.tmp.blend',set(bpy.data.objects),fake_user=True,path_remap='ABSOLUTE',compress=True); os.replace(W_+'/lib/library.tmp.blend',W_+'/lib/library.blend')
M={}
det={'stone':('marble','concrete','stucco','terracotta','gravel','rock','bark'),'cloth':('linen','velvet','boucle','carpet','felt'),'leather':('leather',),'metal':('metal','chrome','steel')}
for k,d in kit.MATS.items():
    e=dict(rough=d['rough'],metal=d['metal'],color=[1,1,1]); t=d['tex']
    if t:
        for f,s in(('map','c'),('normal','n'),('orm','o')):
            if os.path.exists(f"{W_}/lib/tex/{t.lstrip('=')}_{s}.webp"): e[f]=f"{t.lstrip('=')}_{s}.webp"
        e['size']=d['size'] or 1
        if t[0]!='=': e['mean']=d['mean']
    if e.get('orm'): e['rough']=round(min(1.4,d['rough']/.8),3) # the picture's mean is .8
    if d.get('flame'): e.update(alpha='blend',double=True)
    if d.get('clear'): e['clearcoat']=d['clear']
    if d.get('sheen'): e['sheen']=d['sheen']
    if d.get('glass'): e['glass']=True; e['alpha']='blend'
    if d.get('leaf'): e['alpha']='mask'
    if d.get('screen'): e['color']=[.015]*3
    if d.get('glow'): e['emit']=[d['glow']]*3
    e['detail']=next((q for q,v in det.items() if k[2:] in v),'none'); M[k]=e
json.dump(M,open(W_+'/lib/materials.json','w'),indent=1)
G={}
for n,d in L.items(): G.setdefault(d['module'],[]).append((n,d))
T={'extra':'Decor and curtains','street':'Street furniture','street2':'Street, second part','plants':'Plants and flowers','cars':'Cars','bigcars':'Bus and truck','lobby':'Lobby and hotel','casino':'Casino','bar':'Bar','room':'Hotel room','pool':'Pool and beach'}
o=['# Library of things','','Metres, origin on the floor in the middle, front to -Y in Blender (+Z in the game). Every model has two levels, `name` and `name_lo`, in lib/library.blend and as lib/name.glb. Sizes are width x depth x height of the full level. "Replaces" names the props of docs/js/gfx/props and docs/rpg/js/world3d it stands in for. "Tint" is the material whose vertex colour may be exchanged.','']
for m,v in G.items():
    o+=['## '+T.get(m,m),'','| name | size m | triangles full / low | replaces | tint | what |','|---|---|---|---|---|---|']
    for n,d in sorted(v): o.append(f"| {n} | {d['size'][0]:.2f} x {d['size'][1]:.2f} x {d['size'][2]:.2f} | {d['tris'][0]} / {d['tris'][1]} | {d['replaces']} | {d['tint'] or ''} | {d['note']} |")
    o.append('')
open(W_+'/LIST.md','w').write('\n'.join(o)); print(len(L),'models',sum(d['tris'][0] for d in L.values()),'triangles', os.path.getsize(W_+'/lib/library.blend')//1024,'KB')
