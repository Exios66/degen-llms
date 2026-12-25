# ruff: noqa: F401, F821, F841, UP031 (a part of build.py: runs there with exec and shares its names; short number formats and loops stay as they are)
"""The close neighbourhood, modelled: real reveals, ledges, mullions, rooms behind the glass.
Run by build.py (shares its names). Measures come from the 0.25 m laser scan of the facades:
storey heights, pilaster pitch, crown bands, coaster track. Metres, x east, y north, z above 655 m."""
import numpy as np, math, json, os, shapely
from shapely.geometry import Polygon,LineString,Point,box as sbox
from shapely.ops import unary_union
from shapely import affinity
from mathutils import Matrix,Vector
hexc=lambda h:np.array(srgb(h),np.float32)
rng=np.random.default_rng(11)
WALL,PANE,GLOW,METAL,ROOF,GROUND=range(6)
class Geo:
    """Faces with per-face colour and room data, gathered in arrays and written once."""
    def __init__(s,name): s.name=name; s.q=[]; s.t=[]
    def add(s,P,mat,tint,k=(.5,.5,0,0),k2=(.4,.3,.5,0),uv=None):
        P=np.asarray(P,np.float32); n,c=P.shape[0],P.shape[1]
        if n==0: return
        if isinstance(tint,(int,np.integer)): tint=hexc(int(tint))
        tint=np.asarray(tint,np.float32); tint=np.concatenate([tint,np.zeros((*tint.shape[:-1],1),np.float32)],-1) if tint.shape[-1]==3 else tint
        f=lambda a:np.broadcast_to(np.asarray(a,np.float32),(n,4))
        if uv is None: uv=np.stack([P[...,0]+P[...,1],P[...,2]],-1)
        (s.q if c==4 else s.t).append((P,np.full(n,mat,np.int32),f(tint),f(k),f(k2),np.broadcast_to(np.asarray(uv,np.float32),(n,c,2))))
    def write(s,mats,hide=False):
        parts=[(g,c) for g,c in((s.q,4),(s.t,3)) if g]
        if not parts: return None
        P=np.concatenate([a[0].reshape(-1,3) for g,c in parts for a in g]); U=np.concatenate([a[5].reshape(-1,2) for g,c in parts for a in g]); M,TI,K,K2=[np.concatenate([a[i] for g,c in parts for a in g]) for i in(1,2,3,4)]
        tot=np.concatenate([np.full(sum(len(a[0]) for a in g),c,np.int32) for g,c in parts]); me=bpy.data.meshes.new(s.name); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.ravel()); me.loops.add(len(P)); me.loops.foreach_set('vertex_index',np.arange(len(P),dtype=np.int32)); me.polygons.add(len(tot)); me.polygons.foreach_set('loop_start',np.concatenate([[0],np.cumsum(tot)[:-1]]).astype(np.int32)); me.polygons.foreach_set('material_index',M)
        me.uv_layers.new(name='m').data.foreach_set('uv',U.ravel())
        for nm,a in(('tint',TI),('k',K),('k2',K2)): me.attributes.new(nm,'FLOAT_COLOR','FACE').data.foreach_set('color',a.ravel())
        [me.materials.append(m) for m in mats]; me.update(); me.validate(); o=bpy.data.objects.new(s.name,me); sc.collection.objects.link(o); o['spot']=[float(v) for v in P[:,:2].mean(0)]; print(s.name,len(tot),'faces %.0fs'%(time.time()-t0),flush=True) if not s.name.startswith('b_loungers') else None; return o
# ---- one straight run of wall; u along it, v up it, o outward from it
class Run:
    def __init__(s,g,a,b,z,base=None): s.g=g; s.a=np.array(a[:2],float); s.L=math.hypot(b[0]-a[0],b[1]-a[1]); s.t=(np.array(b[:2],float)-s.a)/max(s.L,1e-6); s.n=np.array([s.t[1],-s.t[0]]); s.z=z; s.b=z if base is None else base; s.fall=0.
    def pt(s,u,v,o): u,v,o=np.broadcast_arrays(*[np.asarray(q,float) for q in(u,v,o)]); return np.stack([s.a[0]+s.t[0]*u+s.n[0]*o,s.a[1]+s.t[1]*u+s.n[1]*o,s.z+v],-1)
    def put(s,c,mat,tint,k,k2,uv):
        if s.fall and mat==WALL and np.ndim(k)==1: k=(*k[:3],s.fall)          # a wall lit from its foot
        P=np.stack([np.atleast_2d(q).reshape(-1,3) if q.ndim==1 else q.reshape(-1,3) for q in np.broadcast_arrays(*c)],1); len(P)
        fx=lambda a:a if a is None or np.ndim(a)<2 else np.asarray(a).reshape(-1,np.shape(a)[-1])
        if uv is None: rel=P[...,:2]-s.a; uv=np.stack([rel@s.t+rel@s.n,P[...,2]-s.b],-1)
        s.g.add(P,mat,fx(tint) if not isinstance(tint,int) else tint,fx(k),fx(k2),uv)
    def front(s,u0,u1,v0,v1,o,mat,tint,k=(.5,.5,0,0),k2=(.4,.3,.5,0),uv=None): s.put([s.pt(u0,v0,o),s.pt(u1,v0,o),s.pt(u1,v1,o),s.pt(u0,v1,o)],mat,tint,k,k2,uv)
    def flat(s,u0,u1,o0,o1,v,mat,tint,up=True,k=(.5,.5,0,0),k2=(.4,.3,.5,0)): c=[s.pt(u0,v,o1),s.pt(u1,v,o1),s.pt(u1,v,o0),s.pt(u0,v,o0)]; s.put(c if up else c[::-1],mat,tint,k,k2,None)
    def side(s,u,v0,v1,o0,o1,mat,tint,right=True,k=(.5,.5,0,0)): c=[s.pt(u,v0,o1),s.pt(u,v0,o0),s.pt(u,v1,o0),s.pt(u,v1,o1)]; s.put(c if right else c[::-1],mat,tint,k,(.4,.3,.5,0),None)
    def bar(s,u0,u1,v0,v1,o0,o1,mat,tint,k=(.5,.5,0,0),ends=True,under=True,top=True):
        """A box standing proud of the wall: ledge, pilaster, sill, mullion, canopy."""
        s.front(u0,u1,v0,v1,o1,mat,tint,k)
        if top: s.flat(u0,u1,o0,o1,v1,mat,tint,True,k)
        if under: s.flat(u0,u1,o0,o1,v0,mat,tint,False,k)
        if ends: s.side(u1,v0,v1,o0,o1,mat,tint,True,k); s.side(u0,v0,v1,o0,o1,mat,tint,False,k)
A_=lambda *a:np.arange(*a,dtype=float)
def rooms(I,J,lit,metal): return np.stack([rng.random(I.shape),rng.random(I.shape),np.broadcast_to(np.asarray(lit,float),I.shape),np.full(I.shape,float(metal))],-1)
def glaze(r,u0,u1,v0,v1,o,st,lit=None,npane=2,vs=0,room=None):
    """Glass split into panes, each a hair out of true; the room behind is drawn by the shader, so it moves with the eye."""
    u0,u1,v0,v1=[np.atleast_1d(np.asarray(q,float)) for q in np.broadcast_arrays(u0,u1,v0,v1)]; k=rooms(u0,v0,st['lit'] if lit is None else lit,st['metal']); w=u1-u0; h=v1-v0; seed=rng.random(u0.shape)
    for i in range(npane):
        a,b=u0+w*i/npane,u0+w*(i+1)/npane; kk=k.copy(); kk[...,1]=rng.random(u0.shape)
        uv=np.stack([np.stack([w*i/npane,h*0],-1),np.stack([w*(i+1)/npane,h*0],-1),np.stack([w*(i+1)/npane,h],-1),np.stack([w*i/npane,h],-1)],-2).reshape(-1,4,2)
        r.front(a,b,v0,v1,o,PANE,(*hexc(st['glass']),st.get('flood',0)),kk.reshape(-1,4),np.stack([w/10,h/10,seed,np.full(w.shape,st.get('blind',.35))],-1).reshape(-1,4),uv)
    m=st.get('mull',.07)
    if m:
        for i in range(1,npane): u=u0+w*i/npane; r.bar(u-m/2,u+m/2,v0,v1,o,o+.09,METAL,st.get('frame',0x3a3630),(.45,.3,0,0),top=False,under=False)
        if vs: r.bar(u0,u1,v0+h*vs-m/2,v0+h*vs+m/2,o,o+.08,METAL,st.get('frame',0x3a3630),(.45,.3,0,0),ends=False)
def punched(r,v0,ns,st):
    """Masonry wall with windows set back in it."""
    nb=max(1,round(r.L/st['bay'])); bw=r.L/nb; sh=st['storey']; ww=bw*st['fw']; wh=sh*st['fh']; d=st.get('deep',.28); wt=(*hexc(st['wall']),st.get('flood',0)); sp=(*hexc(st.get('span',st['wall'])),st.get('flood',0)); sill=sh*st.get('sill',.3)
    if ns<1: return
    i=A_(nb); j=A_(ns); I,J=[q.ravel() for q in np.meshgrid(i,j)]; u0=I*bw+(bw-ww)/2; v=v0+J*sh+sill; H=v0+ns*sh; pier=st.get('pier',0); r.front(np.r_[0,i[:-1]*bw+bw-(bw-ww)/2+0,r.L-(bw-ww)/2] if nb>1 else np.array([0,r.L-(bw-ww)/2]),np.r_[(bw-ww)/2,i[1:]*bw+(bw-ww)/2,r.L] if nb>1 else np.array([(bw-ww)/2,r.L]),v0,H,pier,WALL,wt)
    if pier: e=np.r_[0,i*bw+bw-(bw-ww)/2]; f=np.r_[i*bw+(bw-ww)/2,r.L]; r.side(e[1:],v0,H,0,pier,WALL,wt,False); r.side(f[:-1],v0,H,0,pier,WALL,wt,True)
    r.front(u0,u0+ww,v+wh,v0+(J+1)*sh+np.where(J<ns-1,sill,0),0,WALL,sp); r.front(i*bw+(bw-ww)/2,i*bw+(bw+ww)/2,v0,v0+sill,0,WALL,sp)
    r.flat(u0,u0+ww,-d,0,v,WALL,wt,True); r.flat(u0,u0+ww,-d,0,v+wh,WALL,wt,False); r.side(u0,v,v+wh,-d,0,WALL,wt,True); r.side(u0+ww,v,v+wh,-d,0,WALL,wt,False)
    if st.get('arch'):
        q=ww*.3; a=wh*.16   # clipped upper corners read as an arched head
        for s_ in(0,1): x=u0 if s_==0 else u0+ww; y=u0+q if s_==0 else u0+ww-q; c=[r.pt(x,v+wh-a,-.02),r.pt((x+y)/2,v+wh-a*.28,-.02),r.pt(y,v+wh,-.02),r.pt(x,v+wh,-.02)]; r.put(c if s_==0 else c[::-1],WALL,wt,(.5,.5,0,0),(.4,.3,.5,0),None)
    glaze(r,u0,u0+ww,v,v+wh,-d,st,npane=st.get('npane',2),vs=st.get('vs',0))
    if st.get('ledge',1): r.bar(u0-.12,u0+ww+.12,v-.14,v,0,.13,WALL,st.get('trim',st['wall']) if isinstance(st.get('trim',st['wall']),int) else wt,ends=True)
    if st.get('hood'): r.bar(u0-.15,u0+ww+.15,v+wh+.05,v+wh+.3,0,.18,WALL,st.get('trim',st['wall']))
    if st.get('belt'): jj=A_(0,ns+1,st['belt']); r.bar(0,r.L,v0+jj*sh-.18,v0+jj*sh+.12,0,.22,WALL,st.get('trim',st['wall']),ends=False)
def ribbon(r,v0,ns,st):
    """Curtain wall: a ledge at every floor, glass between, mullions, and pilasters at the pitch the scan shows."""
    if ns<1: return
    sh=st['storey']; bh=st.get('band',.5); d=st.get('deep',.16); wt=(*hexc(st['wall']),st.get('flood',0)); nb=max(1,round(r.L/st['bay'])); bw=r.L/nb; j=A_(ns); i=A_(nb); I,J=[q.ravel() for q in np.meshgrid(i,j)]; H=v0+ns*sh
    r.front(0,r.L,v0+j*sh,v0+j*sh+bh,.0,WALL,wt); r.flat(0,r.L,-d,0,v0+j*sh+bh,WALL,wt,True); r.flat(0,r.L,-d,0,v0+j*sh,WALL,wt,False)
    glaze(r,I*bw,(I+1)*bw,v0+J*sh+bh,v0+(J+1)*sh,-d,st,npane=st.get('npane',2)); m=st.get('fin',.1)
    if m: r.bar(i[1:]*bw-m/2,i[1:]*bw+m/2,v0,H,-d,st.get('finout',.04),METAL,st.get('fincol',st['wall']),(.5,.2,0,0),top=False,under=False)
    pp,pw=st.get('pil',(0,0))
    if pp and r.L>pw*1.5:
        short=r.L<pp*1.2; n=max(1,round(r.L/pp)); u=A_(n+1)*r.L/n; pw=min(pw,.9) if short else pw; u=np.clip(u,pw/2,r.L-pw/2); r.bar(u-pw/2,u+pw/2,v0,H,-d,st.get('pilout',.32),WALL,(*hexc(st.get('pilcol',st['wall'])),st.get('flood',0)),top=True,under=False)
        if st.get('led') and not short: r.bar(u-.09,u+.09,v0+1,H-1,.32,.44,GLOW,st['led'],(st.get('ledk',5.),0,0,0),top=False,under=False)
def plain(r,v0,v1,st,o=0):
    wt=(*hexc(st['wall']),st.get('flood',0)); r.front(0,r.L,v0,v1,o,WALL,wt)
    if st.get('pilaster') and r.L>6: n=max(1,round(r.L/st['pilaster'])); u=np.clip(A_(n+1)*r.L/n,.6,r.L-.6); r.bar(u-.55,u+.55,v0,v1,o,o+.28,WALL,(*hexc(st.get('trim',st['wall'])),st.get('flood',0)),under=False)
    if st.get('joint'): j=A_(v0+st['joint'],v1,st['joint']); r.bar(0,r.L,j-.05,j+.05,o,o+.05,WALL,st.get('trim',st['wall']),ends=False)
def garage(r,v0,v1,st):
    """Open parking decks: a parapet per level and dark, lamp-lit decks behind."""
    ns=max(1,round((v1-v0)/3.4)); sh=(v1-v0)/ns; j=A_(ns); wt=hexc(st['wall']); r.front(0,r.L,v0+j*sh,v0+j*sh+1.15,0,WALL,wt); D=9.; r.flat(0,r.L,-.25,0,v0+j*sh+1.15,WALL,wt,True); r.front(0,r.L,v0+j*sh,v0+(j+1)*sh,-D,WALL,wt*.35)
    r.flat(0,r.L,-D,0,v0+(j+1)*sh-.45,WALL,wt*.7,False); r.front(0,r.L,v0+(j+1)*sh-.45,v0+(j+1)*sh,0,WALL,wt); r.flat(0,r.L,-D,0,v0+j*sh,WALL,wt*.5,True); n=max(1,round(r.L/8.6)); u=A_(n+1)*r.L/n; r.bar(np.clip(u-.3,0,None),np.clip(u+.3,None,r.L),v0,v1,-.6,.06,WALL,wt,top=False,under=False)
    U,J=[q.ravel() for q in np.meshgrid(A_(n)*r.L/n+4,j)]; r.flat(U-.6,U+.6,-4.2,-3.9,v0+(J+1)*sh-.5,GLOW,0xdfe9ff,False,(6,0,0,0))
def cornice(p,z,h,out,g,tint,flood=0,base=0):
    """A moulded band round a roof edge."""
    q=p.buffer(out,join_style=2)
    for rr in rings(q):
        for a,b in rr: r=Run(g,a,b,z,base); r.front(0,r.L,0,h,0,WALL,(*hexc(tint),flood)); r.flat(-out*0,r.L,-out-.4,0,h,WALL,(*hexc(tint),flood),True); r.flat(0,r.L,-out,0,0,WALL,(*hexc(tint),flood),False)
def rings(p):
    for g in(p.geoms if hasattr(p,'geoms') else [p]):
        for i,r in enumerate([g.exterior,*g.interiors]):
            c=[q[:2] for q in r.coords][:-1]
            if r.is_ccw!=(i==0): c=c[::-1]
            yield [(c[k],c[(k+1)%len(c)]) for k in range(len(c))]
def cap(g,p,z,mat=ROOF,tint=0xb8b2a6,down=False):
    for q in(p.geoms if hasattr(p,'geoms') else [p]):
        if q.is_empty or q.area<.05: continue
        ts=shapely.constrained_delaunay_triangles(q).geoms; T=[]
        for t_ in ts:
            c=list(t_.exterior.coords)[:3]; c=c if t_.exterior.is_ccw!=down else c[::-1]; T.append([(x,y,z) for x,y,*_ in c])
        g.add(np.array(T),mat,tint)
def parapet(g,p,z,h,tint,flood=0,base=0,th=.35):
    """The upstand round a flat roof, with its inner face."""
    q=p.buffer(-th,join_style=2)
    if q.is_empty: return
    for rr in rings(q):
        for a,b in rr: r=Run(g,b,a,z,base); r.front(0,r.L,0,h,0,WALL,(*hexc(tint),flood))
    cap(g,p.difference(q),z+h,WALL,tint)
def clean(p,tol=.35): p=p.simplify(tol).buffer(0); return max(p.geoms,key=lambda q:q.area) if hasattr(p,'geoms') else p
def edges(p):
    for rr in rings(p): yield from rr
def ring_box(x,y,w,d,a=0): return affinity.rotate(sbox(x-w/2,y-d/2,x+w/2,y+d/2),a)
def block(g,p,z0,z1,tint,mat=WALL,flood=0,k=(.5,.5,0,0),roof=None,base=None):
    for a,b in edges(p): r=Run(g,a,b,z0,z0 if base is None else base); r.front(0,r.L,0,z1-z0,0,mat,(*hexc(tint),flood),k)
    cap(g,p,z1,mat if roof is None else roof,tint)
def turn(g,prof,x,y,z,tint,mat=WALL,n=24,flood=0,k=(.5,.5,0,0),base=None,squash=1,a0=0,a1=2*math.pi):
    """A lathed shape from (radius, height) pairs."""
    th=np.linspace(a0,a1,n+1); c,s=np.cos(th),np.sin(th)*squash
    for (r0,h0),(r1,h1) in zip(prof,prof[1:], strict=False):
        P=np.stack([np.stack([x+r0*c[:-1],y+r0*s[:-1],np.full(n,z+h0)],-1),np.stack([x+r0*c[1:],y+r0*s[1:],np.full(n,z+h0)],-1),np.stack([x+r1*c[1:],y+r1*s[1:],np.full(n,z+h1)],-1),np.stack([x+r1*c[:-1],y+r1*s[:-1],np.full(n,z+h1)],-1)],1); uv=np.stack([np.stack([th[:-1]*max(r0,.5),np.full(n,h0+z-(z if base is None else base))],-1)]*4,1); uv[:,1,0]=uv[:,2,0]=th[1:]*max(r0,.5); uv[:,2:,1]+=h1-h0; g.add(P,mat,(*hexc(tint),flood),k,uv=uv)
def rod(g,A,B,w,tint,mat=METAL,k=(.45,.5,0,0),n=4):
    """Bars between arrays of points: trusses, rails, masts, track."""
    A,B=[np.asarray(q,np.float32).reshape(-1,3) for q in(A,B)]; w=np.broadcast_to(np.asarray(w,np.float32),(len(A),)); d=B-A; L=np.linalg.norm(d,axis=1,keepdims=True); d=d/np.maximum(L,1e-6); ref=np.where(np.abs(d[:,2:3])>.9,np.array([[1.,0,0]]),np.array([[0.,0,1]])); u=np.cross(d,ref); u/=np.linalg.norm(u,axis=1,keepdims=True); v=np.cross(u,d)   # so faces look outward
    c=[(math.cos(2*math.pi*(i+.5)/n),math.sin(2*math.pi*(i+.5)/n)) for i in range(n)]; R=[(u*a+v*b)*w[:,None]*.5*1.3 for a,b in c]
    for i in range(n): j=(i+1)%n; g.add(np.stack([A+R[j],A+R[i],B+R[i],B+R[j]],1),mat,tint,k)
def ball(g,x,y,z,rx,ry,rz,tint,mat=WALL,n=18,m=10,flood=0,k=(.5,.5,0,0),rot=0,tilt=None):
    th=np.linspace(0,2*math.pi,n+1); ph=np.linspace(-math.pi/2,math.pi/2,m+1); T,F=np.meshgrid(th,ph); p=np.stack([rx*np.cos(F)*np.cos(T),ry*np.cos(F)*np.sin(T),rz*np.sin(F)],-1)
    if tilt is not None: p=p@np.array(tilt).T
    if rot: c,s=math.cos(rot),math.sin(rot); p=p@np.array([[c,s,0],[-s,c,0],[0,0,1]])
    p=p+np.array([x,y,z]); g.add(np.stack([p[:-1,:-1],p[:-1,1:],p[1:,1:],p[1:,:-1]],2).reshape(-1,4,3),mat,(*hexc(tint),flood),k)
FONT={'serif':'/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf','sans':'/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf','wide':'/usr/share/fonts/opentype/inter/InterDisplay-Black.otf','deja':'/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'}
SIGNMAT={}
def signmat(day,night_,es):
    key=(day,night_,es)
    if key not in SIGNMAT:
        m,t,b=mat('sign%d'%len(SIGNMAT)); b.inputs['Base Color'].default_value=(*srgb(day),1); b.inputs['Roughness'].default_value=.4; b.inputs['Emission Color'].default_value=(*srgb(night_),1); t.set(b.inputs['Emission Strength'],grp(t,'SIGNS')*es); SIGNMAT[key]=m
    return SIGNMAT[key]
def sign(txt,a,b,z,h,day,night_,es=1.6,font='serif',width=None,o=.45,deep=.3,parent=None,stretch=1,gap=1):
    """Channel letters on the wall that runs a to b (outward on its right), centred, h metres tall, never wider than the wall."""
    a,b=np.array(a[:2],float),np.array(b[:2],float); L=np.hypot(*(b-a)); t=(b-a)/L; n=np.array([t[1],-t[0]]); m=(a+b)/2+n*o; cu=bpy.data.curves.new(txt,'FONT'); cu.body=txt; cu.font=bpy.data.fonts.load(FONT[font],check_existing=True); cu.align_x='CENTER'; cu.size=h/.68; cu.extrude=deep/2; cu.space_character=gap; ob=bpy.data.objects.new('sign_'+txt,cu); sc.collection.objects.link(ob); bpy.context.view_layer.update(); w=ob.dimensions.x*stretch; k=min(1,(width or L*.9)/w); sx=stretch*k; ob.matrix_world=Matrix(((t[0]*sx,0,n[0],m[0]),(t[1]*sx,0,n[1],m[1]),(0,max(k,.55),0,z),(0,0,0,1))); cu.materials.append(signmat(day,night_,es)); return ob

# ---- materials. Three groups of light with their own switches: rooms, street light, signs and floods
def grp(t,name): n=t.new('ShaderNodeValue',label=name); n.outputs[0].default_value=1; return E(t,n.outputs[0])
def attrs(t): k=t.attr('k','Color'); n=t.new('ShaderNodeSeparateColor'); t.set(n.inputs[0],k); return [E(t,o) for o in n.outputs[:3]]+[t.attr('k','Alpha')]
def attr3(t,nm): n=t.new('ShaderNodeSeparateColor'); t.set(n.inputs[0],t.attr(nm,'Color')); return [E(t,o) for o in n.outputs[:3]]+[t.attr(nm,'Alpha')]
def vec(t,v): n=t.new('ShaderNodeSeparateXYZ'); t.set(n.inputs[0],v) if isinstance(v,E) else t.l.new(v,n.inputs[0]); return [E(t,o) for o in n.outputs]
def join(t,x,y,z): n=t.new('ShaderNodeCombineXYZ'); [t.set(n.inputs[i],v) for i,v in enumerate((x,y,z))]; return E(t,n.outputs[0])
def bump(t,b,h,dist): n=t.new('ShaderNodeBump'); n.inputs['Distance'].default_value=dist; n.inputs['Strength'].default_value=1; t.set(n.inputs['Height'],h); t.l.new(n.outputs[0],b.inputs['Normal'])
def lights(t,b,base,hh,flood,extra=None,rate=.014):
    """Street light fading up the wall, plus floodlight where the real building has it: from below, and stronger from two sides, so that round towers stay round."""
    gl_,_=glowof(t); st_=t.mul(mulc(t,base,gl_),t.m('EXPONENT',hh*(-.045))*grp(t,'STREETS')*.55); gn=t.new('ShaderNodeNewGeometry'); nx,ny,nz=vec(t,gn.outputs['Normal']); q=nx*.64+ny*.77; aim=(q*q*.5+.58)*(1-t.m('MAXIMUM',nz,0)*.6)*(1+t.m('MAXIMUM',nz*(-1.),0)*.35); fl=t.mul(base,flood*grp(t,'SIGNS')*(t.m('EXPONENT',hh*(-1.)*rate)*.88+.12)*aim); e=addc(t,st_,fl); e=e if extra is None else addc(t,e,extra); t.set(b.inputs['Emission Color'],e); b.inputs['Emission Strength'].default_value=1
def wallmat():
    m,t,b=mat('n_wall'); geo=t.new('ShaderNodeNewGeometry'); P=geo.outputs['Position']; x,y,z=vec(t,P); uv=t.new('ShaderNodeUVMap',uv_map='m'); u,v,_=vec(t,uv.outputs[0]); tint=t.attr('tint','Color')
    patch=t.noise(P,.07,4); streak=t.noise(join(t,x*1.6,y*1.6,z*.07),1.,3); fine=t.noise(P,2.2,3); foot=t.m('EXPONENT',t.m('MAXIMUM',v,0)*(-.7)); _,_,cs,_=attr3(t,'k'); bed=(z/(cs+1e-3)); jl=t.m('GREATER_THAN',cs,.05)*t.m('MAXIMUM',t.m('LESS_THAN',bed.fract(),.05),t.m('LESS_THAN',((x+y)/(cs*1.9+1e-3)+(bed.floor()*.5)).fract(),.028)); tone_=t.m('GREATER_THAN',cs,.05)*(t.rand(bed.floor(),((x+y)/(cs*1.9+1e-3)+(bed.floor()*.5)).floor(),3)-.5)*.13+1; c=t.mul(tint,(patch*.28+.80)*(streak*.34+.80)*(fine*.10+.95)*(1-foot*.22)*(1-jl*.30)*tone_);      # k.z: height of the stone courses, 0 for plaster
    t.set(b.inputs['Base Color'],c); b.inputs['Roughness'].default_value=.82; bump(t,b,t.noise(P,7,3),.012); lights(t,b,c,v,t.attr('tint','Alpha'),None,t.attr('k','Alpha')+.014); return m
def panemat():
    """A window: mirror or clear glass over a room whose walls, bed wall, ceiling and curtains are worked out per eye ray."""
    m,t,b=mat('n_pane'); geo=t.new('ShaderNodeNewGeometry'); uv=t.new('ShaderNodeUVMap',uv_map='m'); u,v,_=vec(t,uv.outputs[0]); r1,r2,lit,met=attr3(t,'k'); w,h,seed,bl=attr3(t,'k2'); w=w*10; h=h*10; nx_,ny_,_=vec(t,geo.outputs['True Normal']); ix,iy,iz=vec(t,geo.outputs['Incoming'])
    dn=t.m('MAXIMUM',(ix*nx_+iy*ny_).abs(),.06); dx=(ix*ny_-iy*nx_); dz=iz*(-1.)      # eye ray in the wall's own axes
    sx=t.m('SIGN',dx+1e-5); sz=t.m('SIGN',dz+1e-5); tx=((sx*.5+.5)*w-u)/(dx+sx*1e-4); tz=((sz*.5+.5)*h-v)/(dz+sz*1e-4); D=r1*2.+4.2; tn=D/dn; T_=t.m('MINIMUM',t.m('MINIMUM',tx,tz),tn); hx=u+dx*T_; hz=v+dz*T_; hy=dn*T_
    back=t.m('GREATER_THAN',t.m('MINIMUM',tx,tz),tn-1e-3); ceil=(1-back)*t.m('LESS_THAN',tz,tx)*(sz*.5+.5); floor_=(1-back)*t.m('LESS_THAN',tz,tx)*(.5-sz*.5)
    fx=hx/w; pic=back*(((fx-.5).abs())<.22)*(((hz/h)-.62).abs()<.14); head=back*((hz/h)<.36)*((fx-.45).abs()<.34); wallc=t.mix(seed,(.46,.36,.26),(.34,.33,.33)); room=t.mix(ceil,wallc,(.62,.58,.52)); room=t.mix(floor_,room,(.13,.085,.06)); room=t.mix(pic,room,(.12,.16,.2)); room=t.mix(head,room,(.16,.09,.055))
    lx=w*(r2*0+.2+seed*.6); d2=(hx-lx)*(hx-lx)+(hz-1.35)*(hz-1.35)+(hy-D*.72)*(hy-D*.72); lamp=1.15/(d2+.55)+.16
    uc=u+dx*(.22/dn); open_=t.m('MAXIMUM',.5-r1*.42,.06)*w; shut=t.m('GREATER_THAN',bl,t.rand(seed*91,r1*37,5)); curt=t.m('MAXIMUM',shut,((uc-w*.5).abs()>open_)); fold=(t.m('SINE',uc*21.+seed*40)*.5+.5)*.45+.55; cloth=t.mul(t.mix(t.rand(seed*17,3,1),(.72,.66,.56),(.5,.44,.38)),fold)
    inside=t.mix(curt,t.mul(room,lamp),t.mul(cloth,.62)); day=t.mix(curt,t.mul(room,t.m('EXPONENT',hy*(-.42))*.55),t.mul(cloth,.75))
    glass=t.attr('tint','Color'); base=t.mix(met,mulc(t,t.mul(glass,2.2),day),t.mul(glass,r2*.22+.86)); t.set(b.inputs['Base Color'],base); t.set(b.inputs['Metallic'],met); b.inputs['Roughness'].default_value=.03; b.inputs['Specular IOR Level'].default_value=.62
    wn=t.new('ShaderNodeVectorMath',operation='SUBTRACT'); t.set(wn.inputs[0],t.rand(r2*713,seed*211,r1*97,'Color')); wn.inputs[1].default_value=(.5,.5,.5); wob=t.new('ShaderNodeTexNoise'); t.l.new(geo.outputs['Position'],wob.inputs['Vector']); wob.inputs['Scale'].default_value=.45; ws=t.new('ShaderNodeVectorMath',operation='SUBTRACT'); t.l.new(wob.outputs[1],ws.inputs[0]); ws.inputs[1].default_value=(.5,.5,.5)
    nn=t.new('ShaderNodeVectorMath',operation='ADD'); t.set(nn.inputs[0],addc(t,t.mul(E(t,wn.outputs[0]),.009),t.mul(E(t,ws.outputs[0]),.014))); t.l.new(geo.outputs['Normal'],nn.inputs[1]); nz=t.new('ShaderNodeVectorMath',operation='NORMALIZE'); t.l.new(nn.outputs[0],nz.inputs[0]); t.l.new(nz.outputs[0],b.inputs['Normal'])
    # the metal film of gold glass also scatters: without it the panes only show blue sky through a yellow filter, which is green
    df=t.new('ShaderNodeBsdfDiffuse'); t.set(df.inputs[0],t.mul((.50,.33,.11),r2*.25+.75)); mx=t.new('ShaderNodeMixShader'); t.set(mx.inputs[0],t.m('GREATER_THAN',met,.95)*.12); t.l.new(b.outputs[0],mx.inputs[1]); t.l.new(df.outputs[0],mx.inputs[2]); t.l.new(mx.outputs[0],next(n for n in m.node_tree.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
    on=t.m('LESS_THAN',r1,lit)*grp(t,'WINDOWS'); tone=t.mix(t.rand(seed*13,r1*7,2),(1,.50,.20),(1,.74,.44)); tone=t.mix(t.m('GREATER_THAN',t.rand(seed*5,r1*3,8),.91),tone,(.62,.8,1)); tone=t.mix(t.m('GREATER_THAN',met,.95)*.7,tone,(.78,1,.80)); em=t.mul(mulc(t,inside,tone),on*(t.rand(seed*3,r1*51,9).pow(2.2)*1.5+.16)*(1-t.m('GREATER_THAN',met,.95)*.72)); lights(t,b,t.mul(glass,.5),v*0+20,t.attr('tint','Alpha')*.5,em); return m
def glowmat():
    m,t,b=mat('n_glow'); k1,k_,_,_=attr3(t,'k'); c=t.attr('tint','Color'); t.set(b.inputs['Base Color'],t.mix(t.m('SUBTRACT',k_,1.,clamp=True),t.mix(t.m('MINIMUM',k_,1.),t.mul(c,.5),(.17,.125,.07)),(.44,.385,.31))); t.set(b.inputs['Emission Color'],c); cam=E(t,t.new('ShaderNodeLightPath').outputs['Is Camera Ray']); hid=t.m('GREATER_THAN',k_,2.5); t.set(b.inputs['Emission Strength'],k1*grp(t,'SIGNS')*(1-cam*hid*.99)); return m      # k.y 3: a spot that lights the trees but does not dazzle
def metalmat():
    m,t,b=mat('n_metal'); r,me_,es,_=attr3(t,'k'); geo=t.new('ShaderNodeNewGeometry'); P=geo.outputs['Position']; c=t.mul(t.attr('tint','Color'),t.noise(P,.8,3)*.3+.85); t.set(b.inputs['Base Color'],c); t.set(b.inputs['Roughness'],r); t.set(b.inputs['Metallic'],me_); _,_,z=vec(t,P); lights(t,b,c,v:=z*0+3,t.attr('tint','Alpha')); return m
NMATS=[wallmat(),panemat(),glowmat(),metalmat(),RN]
exec(open('near_models.py').read())
