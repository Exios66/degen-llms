
import OpenEXR,cv2
ch={k:v for p in OpenEXR.File(raw).parts for k,v in p.channels.items()}
def lay(n): 
    for k in ch:
        if '.'+n in k: return ch[k].pixels.astype(np.float32)
rgb=lay('Combined'); al=rgb[...,3:4]; rgb=rgb[...,:3]; mist=lay('Mist'); mist=mist[...,0] if mist.ndim==3 else mist
hr=A['hour']; dist=150+mist*14000
HZ={'day':((.62,.76,.95),17000),'dawn':((.85,.52,.36),8000),'gold':((.95,.62,.40),14000),'dusk':((.115,.085,.13),12000),'night':((.022,.016,.018),16000)}[hr]
k=(1-np.exp(-dist/HZ[1]))[...,None]*.85; k=np.where(mist[...,None]>=.999,.62 if hr in('day','gold','dawn') else .45,k); lin=rgb*(1-k)+np.array(HZ[0],np.float32)*k*al
# the lens: lamps bloom
if hr in('dusk','night','dawn'):
    br=np.clip(lin-.9,0,6); lin=lin+sum(cv2.GaussianBlur(br,(0,0),s)*w for s,w in((1.2,.35),(4,.22),(14,.12),(40,.05)))
sky=None
if not A.get('nosky'):
    # sky for the preview only: the game paints its own
    h,w=lin.shape[:2]; vv=np.linspace(1,0,h)[:,None]; hz=1-np.where(al[...,0]>.5)[0].min()/h if (al>.5).any() else .5; u=np.clip((vv-hz*.92)/(1-hz*.92),0,1)
    c0,c1={'day':((.78,.92,1.1),(.13,.33,.80)),'dawn':((1.0,.62,.38),(.25,.33,.55)),'gold':((1,.72,.45),(.22,.36,.62)),'dusk':((.62,.27,.22),(.055,.075,.21)),'night':((.035,.024,.028),(.004,.006,.014))}[hr]; s=np.array(c0)*(1-u[...,None]**.6)+np.array(c1)*u[...,None]**.6; lin=lin+(1-al)*np.broadcast_to(s,lin.shape)
ev=A.get('ev',{'day':1.0,'dawn':.8,'gold':.9,'dusk':1.1,'night':1.5}[hr])
i=bpy.data.images.new('g',lin.shape[1],lin.shape[0],float_buffer=True); px=np.ones((*lin.shape[:2],4),np.float32); px[...,:3]=lin[::-1]; i.pixels.foreach_set(px.ravel())
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Punchy' if hr in('day','gold','dawn') else 'AgX - Medium High Contrast'; sc.view_settings.exposure=ev
try: im.media_type='IMAGE'
except Exception: pass
im.file_format='PNG'; im.color_depth='8'; i.save_render(os.path.abspath(A['out']),scene=sc)
