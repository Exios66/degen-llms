"""Modelling kit of the things: parts are numpy meshes in metres, gathered in one object per model and level.
Blender axes: Z up, the front of a thing looks to -Y (that is +Z in the game). Colours are hex or linear tuples and end in COLOR_0."""
import bpy, bmesh, math, os, json, struct, contextlib
import numpy as np
from mathutils import Matrix, Vector, Euler
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); pi=math.pi; tau=2*pi

# ---------------------------------------------------------------- materials
# tex: texture set in lib/tex; size: metres a tile; r: roughness as seen; mean: how bright the neutral colour picture is
def _m(tex=None,size=1.,r=.5,metal=0,mean=1.,**k): return dict(tex=tex,size=size,rough=r,metal=metal,mean=mean,**k)
MATS={
 'p_chrome':_m('metal',.6,.07,1,.93), 'p_metal':_m('metal',.6,.24,1,.93), 'p_steel':_m('metal',.35,.4,1,.93),
 'p_paint':_m('paint',.7,.42,0,.9), 'p_gloss':_m('paint',.9,.32,0,.9,clear=1.), 'p_car':_m('paint',2.2,.38,0,.9,clear=1.,flake=.0), 'p_plastic':_m('plastic',.22,.5,0,.88), 'p_rubber':_m('plastic',.12,.82,0,.88),
 'p_wood':_m('wood',.9,.45,0,.62), 'p_dark':_m('dark',.8,.33,0,.5,clear=.5), 'p_leather':_m('leather',.45,.42,0,.85), 'p_velvet':_m('velvet',.5,.85,0,.82,sheen=.6), 'p_linen':_m('linen',.35,.88,0,.82,sheen=.15),
 'p_boucle':_m('boucle',.45,.95,0,.75,sheen=.2), 'p_carpet':_m('carpet',1.,.95,0,.7), 'p_felt':_m('felt',.35,.95,0,.8,sheen=.12),
 'p_marble':_m('marble',1.6,.12,0,.84), 'p_concrete':_m('concrete',1.6,.72,0,.75), 'p_stucco':_m('stucco',2.,.8,0,.82), 'p_terracotta':_m('terracotta',.9,.8,0,.8), 'p_gravel':_m('gravel',1.1,.95,0,.6), 'p_rock':_m('rock',2.4,.85,0,.6), 'p_bark':_m('bark',1.1,.92,0,.5),
 'p_porcelain':_m(None,1,.12,0,1,clear=.6), 'p_plain':_m(None,1,.7,0,1), 'p_skin':_m(None,1,.45,0,1),
 'p_glass':_m(None,1,.03,0,1,glass=True), 'p_dglass':_m(None,1,.04,0,1,clear=1.),
 'p_glow':_m(None,1,.5,0,1,glow=6.), 'p_soft':_m(None,1,.6,0,1,glow=1.6), 'p_flame':_m('=flame',0,1,0,1,glow=5.,flame=True),
 'p_art':_m('=art',0,.45,0,1), 'p_print':_m('=art',0,.9,0,1), 'p_screen':_m('=art',0,.12,0,1,glow=1.5,screen=True), 'p_layout':_m('=game',0,.95,0,1,sheen=.12), 'p_card':_m('=game',0,.4,0,1), 'p_slot':_m('=game',0,.06,0,1,glow=1.35,screen=True), 'p_leaf':_m('=leaf',0,.5,0,1,leaf=True),
}
NAMES=list(MATS)
class hard:
    """colour function taken once for each face, so that stripes have a clean edge: c=hard(fn)"""
    def __init__(s,f): s.f=f
def lin(c):
    if isinstance(c,str):
        c=c.lstrip('#'); c=''.join(q*2 for q in c) if len(c)==3 else c; v=[int(c[i:i+2],16)/255 for i in range(0,len(c),2)]
        return tuple([x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v[:3]]+[v[3] if len(v)>3 else 1.])
    c=tuple(c); return c if len(c)==4 else c+(1.,)

def material(name):
    """the Blender material; pictures from lib/tex or the atlases"""
    if name in bpy.data.materials: return bpy.data.materials[name]
    d=MATS.get(name)
    if d is None: raise KeyError(name)
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; b=N['Principled BSDF']; out=N['Material Output']
    at=N.new('ShaderNodeVertexColor'); at.layer_name='Col'; col=at.outputs[0]
    b.inputs['Roughness'].default_value=d['rough']; b.inputs['Metallic'].default_value=d['metal']
    if d['tex']:
        atlas=d['tex'][0]=='='; uv=N.new('ShaderNodeUVMap'); uv.uv_map='UVMap'; v=uv.outputs[0]
        if not atlas:
            mp=N.new('ShaderNodeMapping'); s=1/d['size']; mp.inputs['Scale'].default_value=(s,s,1); L.new(v,mp.inputs[0]); v=mp.outputs[0]
        def pic(suffix,data):
            f=f"{W_}/lib/tex/{d['tex'].lstrip('=')}_{suffix}.webp"
            if not os.path.exists(f): return None
            i=N.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f,check_existing=True)
            if data: i.image.colorspace_settings.name='Non-Color'
            L.new(v,i.inputs[0]); return i
        c=pic('c',False)
        if c:
            mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; L.new(c.outputs[0],mx.inputs[6]); L.new(col,mx.inputs[7]); col=mx.outputs[2]
        n=pic('n',True)
        if n: nm=N.new('ShaderNodeNormalMap'); nm.uv_map='UVMap'; L.new(n.outputs[0],nm.inputs[1]); L.new(nm.outputs[0],b.inputs['Normal'])
        o=pic('o',True)
        if o:
            sp=N.new('ShaderNodeSeparateColor'); L.new(o.outputs[0],sp.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=d['rough']/.8; L.new(sp.outputs[1],mu.inputs[0]); L.new(mu.outputs[0],b.inputs['Roughness'])
    if d.get('screen'): b.inputs['Base Color'].default_value=(.015,.015,.017,1)
    else: L.new(col,b.inputs['Base Color'])
    if d.get('clear'): b.inputs['Coat Weight'].default_value=d['clear']; b.inputs['Coat Roughness'].default_value=.04
    if d.get('sheen'): b.inputs['Sheen Weight'].default_value=d['sheen']; b.inputs['Sheen Roughness'].default_value=.4
    if d.get('glow'):
        L.new(col,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=d['glow']
        if d.get('screen'): b.inputs['Coat Weight'].default_value=.6
    if d.get('flame'):
        e=N.new('ShaderNodeEmission'); L.new(col,e.inputs[0]); e.inputs[1].default_value=d['glow']; tr=N.new('ShaderNodeBsdfTransparent'); x=N.new('ShaderNodeMixShader'); L.new(c.outputs[1],x.inputs[0]); L.new(tr.outputs[0],x.inputs[1]); L.new(e.outputs[0],x.inputs[2]); L.new(x.outputs[0],out.inputs[0])
    if d.get('glass'):
        # thin glass: a clear pane tinted by COLOR_0, opacity in its alpha, mirror by Fresnel; no caustics to wait for
        g=N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.03; tr=N.new('ShaderNodeBsdfTransparent'); L.new(at.outputs[0],tr.inputs[0]); df=N.new('ShaderNodeBsdfDiffuse'); L.new(at.outputs[0],df.inputs[0])
        a=N.new('ShaderNodeMixShader'); L.new(at.outputs[1],a.inputs[0]); L.new(tr.outputs[0],a.inputs[1]); L.new(df.outputs[0],a.inputs[2])
        lw=N.new('ShaderNodeFresnel'); lw.inputs[0].default_value=1.45; x=N.new('ShaderNodeMixShader'); L.new(lw.outputs[0],x.inputs[0]); L.new(a.outputs[0],x.inputs[1]); L.new(g.outputs[0],x.inputs[2]); L.new(x.outputs[0],out.inputs[0])
    if d.get('leaf'):
        a=N.new('ShaderNodeMath'); a.operation='GREATER_THAN'; a.inputs[1].default_value=.45; L.new(c.outputs[1],a.inputs[0])
        tl=N.new('ShaderNodeBsdfTranslucent'); br=N.new('ShaderNodeMix'); br.data_type='RGBA'; br.blend_type='MULTIPLY'; br.inputs[0].default_value=1; br.inputs[7].default_value=(1.25,1.35,.55,1); L.new(col,br.inputs[6]); L.new(br.outputs[2],tl.inputs[0])
        x=N.new('ShaderNodeMixShader'); x.inputs[0].default_value=.32; L.new(b.outputs[0],x.inputs[1]); L.new(tl.outputs[0],x.inputs[2])
        tr=N.new('ShaderNodeBsdfTransparent'); y=N.new('ShaderNodeMixShader'); L.new(a.outputs[0],y.inputs[0]); L.new(tr.outputs[0],y.inputs[1]); L.new(x.outputs[0],y.inputs[2]); L.new(y.outputs[0],out.inputs[0])
    return m

# ---------------------------------------------------------------- parts
def rot(r): return Euler([math.radians(a) for a in r],'XYZ').to_matrix().to_4x4()
def xf(at=(0,0,0),r=(0,0,0),s=1):
    s=(s,s,s) if np.isscalar(s) else s
    return Matrix.Translation(at)@rot(r)@Matrix.Diagonal((*s,1))
AXIS={'z':(0,0,0),'x':(0,90,0),'y':(-90,0,0)}

def spline(pts,n,closed=False,al=.5):
    """points on a centripetal Catmull-Rom curve"""
    P=np.asarray(pts,float); m=len(P)
    if m<3: t=np.linspace(0,1,n)[:,None]; return P[0]*(1-t)+P[-1]*t
    Q=np.vstack([P[-1],P,P[0],P[1]]) if closed else np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); k=m if closed else m-1
    d=np.linalg.norm(np.diff(Q,axis=0),axis=1)**al; d[d<1e-9]=1e-9; T=np.r_[0,np.cumsum(d)]
    L=np.linalg.norm(np.diff(Q[1:k+2],axis=0),axis=1); s=np.r_[0,np.cumsum(L)]; out=[]
    for u in np.linspace(0,s[-1],n,endpoint=not closed):
        i=min(np.searchsorted(s,u,'right')-1,k-1); f=(u-s[i])/max(L[i],1e-9); a,b,c,e=Q[i:i+4]; t0,t1,t2,t3=T[i:i+4]; t=t1+f*(t2-t1)
        A=(t1-t)/(t1-t0)*a+(t-t0)/(t1-t0)*b; B=(t2-t)/(t2-t1)*b+(t-t1)/(t2-t1)*c; C=(t3-t)/(t3-t2)*c+(t-t2)/(t3-t2)*e
        D=(t2-t)/(t2-t0)*A+(t-t0)/(t2-t0)*B; E=(t3-t)/(t3-t1)*B+(t-t1)/(t3-t1)*C; out.append((t2-t)/(t2-t1)*D+(t-t1)/(t2-t1)*E)
    return np.array(out)

class Part:
    __slots__=('v','f','uv','c','m','a','src')
    def __init__(s,v,f,uv=None): s.v=np.asarray(v,float).reshape(-1,3); s.f=f; s.uv=uv; s.c=None; s.m=0; s.a=35; s.src=None
def from_bm(bm,uv=None):
    bm.verts.index_update(); v=[tuple(x.co) for x in bm.verts]; f=[[l.vert.index for l in p.loops] for p in bm.faces]
    if uv: q=[tuple(l[uv].uv) for p in bm.faces for l in p.loops]; q=np.array(q)
    else: q=None
    bm.free(); return Part(v,f,q)
def from_mesh(me):
    v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); f=[list(p.vertices) for p in me.polygons]; q=None
    if me.uv_layers: q=np.empty(len(me.loops)*2); me.uv_layers.active.data.foreach_get('uv',q); q=q.reshape(-1,2)
    return Part(v,f,q)

def flames(g,at,h,w,n=3,seed=0,c='#ffffff'):
    """tongues of fire on crossed cards: soft-edged pictures, not solid shapes"""
    for i in range(n):
        k=(seed+i*3)%8; u,v=(k%4)/4,1-(k//4+1)/2; hh=h*(.78+.22*((i*7+seed)%5)/4); g.quad(w,hh,(u+.004,v+.004,u+.246,v+.496),(at[0],at[1],at[2]+hh/2),(90,0,180*i/n+seed*23),m='flame',c=c)
class G:
    """the model being built"""
    def __init__(s,lo=False,seed=1): s.lo=lo; s.hi=not lo; s.parts=[]; s.M=[Matrix()]; s.W=[]; s.rng=np.random.default_rng(seed); s.n=0; s.leafc=None
    # scope
    @contextlib.contextmanager
    def at(s,x=0,y=0,z=0,r=(0,0,0),k=1): s.M.append(s.M[-1]@xf((x,y,z),r,k)); yield s; s.M.pop()
    @contextlib.contextmanager
    def warp(s,fn):
        """everything made inside is bent by fn(points in the coordinates of this scope) -> points"""
        i=len(s.parts); keep=s.M; s.M=[Matrix()]; yield s; s.M=keep; M=np.array(keep[-1])
        for p in s.parts[i:]: w=np.asarray(fn(p.v.copy()),float); p.v=w@M[:3,:3].T+M[:3,3]
    def seg(s,n,lo=.5,least=5): return max(least,int(round(n*lo))) if s.lo else n
    def rnd(s,a=0,b=1): return a+(b-a)*s.rng.random()
    # adding
    def add(s,p,m='paint',c='#ffffff',at=(0,0,0),r=(0,0,0),k=1,a=35,uv='box',grain=None,flip=False):
        """p: Part in its own coordinates; uv: 'box' (metres) or 'own'"""
        m='p_'+m; M=np.array(xf(at,r,k)); s.n+=1
        if inverted(p): flip=not flip
        elif flip and closed(p): flip=False
        p=Part(p.v.copy(),[f[::-1] for f in p.f] if flip else p.f,p.uv)
        if p.uv is not None and flip:
            q=[];i=0
            for f in p.f: q.append(p.uv[i:i+len(f)][::-1]); i+=len(f)
            p.uv=np.vstack(q)
        if uv=='box' or p.uv is None: p.uv=boxuv(p,grain)+np.array([(s.n*.377)%1,(s.n*.619)%1])*MATS[m]['size']
        if isinstance(c,hard):
            q=np.concatenate([np.tile(lin(c.f(*p.v[f].mean(0))),(len(f),1)) for f in p.f]); q[:,:3]=np.clip(q[:,:3]/MATS[m]['mean'],0,1); p.c=q
        elif callable(c):  # a colour for each point of the part: fn(x,y,z)->colour
            q=np.array([lin(c(*x)) for x in p.v])[np.concatenate([np.array(f,int) for f in p.f])]; q[:,:3]=np.clip(q[:,:3]/MATS[m]['mean'],0,1); p.c=q
        else: col=np.array(lin(c)); col[:3]=np.clip(col[:3]/MATS[m]['mean'],0,1); p.c=col
        p.m=NAMES.index(m); p.a=a
        M=np.array(s.M[-1])@M; p.v=p.v@M[:3,:3].T+M[:3,3]
        if np.linalg.det(M[:3,:3])<0:
            q=[];i=0
            o=[]
            for f in p.f: q.append(p.uv[i:i+len(f)][::-1]); o.append(np.arange(i,i+len(f))[::-1]); i+=len(f)
            p.uv=np.vstack(q) if q else p.uv; p.f=[f[::-1] for f in p.f]
            if p.c.ndim==2: p.c=p.c[np.concatenate(o)]
        s.parts.append(p); return p
    # primitives
    def box(s,w,d,h,at=(0,0,0),m='paint',c='#ffffff',b=.006,seg=2,base=False,taper=0,**k):
        """w along x, d along y, h along z, centred (base: standing on at)"""
        b=min(b,w*.49,d*.49,h*.49)
        if s.lo: seg=1; b=0 if b<.012 else b
        key=('box',w,d,h,b,seg,taper); p=CACHE.get(key)
        if p is None:
            bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts)
            if taper:
                for v in bm.verts:
                    if v.co.z>0: v.co.x*=1-taper; v.co.y*=1-taper
            if b>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
            p=CACHE[key]=from_bm(bm)
        if base: at=(at[0],at[1],at[2]+h/2)
        return s.add(p,m,c,at,**k)
    def lathe(s,pts,at=(0,0,0),m='metal',c='#ffffff',seg=28,arc=360,ax='z',smooth=None,**k):
        """pts: (radius, height); smooth: number of points on a curve through them"""
        P=np.asarray(pts,float)
        if smooth: P=spline(P,s.seg(smooth,.6,4)); P[:,0]=np.maximum(P[:,0],0)
        n=s.seg(seg); full=arc>=360; A=np.radians(arc)*np.arange(n+(not full))/n; q=len(A); v=[];idx=[]
        for r,z in P:
            if r<1e-6: idx.append([len(v)]*q); v.append((0,0,z))
            else: idx.append(list(range(len(v),len(v)+q))); v+=[(r*math.sin(a),-r*math.cos(a),z) for a in A]
        d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; f=[];uv=[]; rm=P[:,0].max()
        for i in range(len(P)-1):
            for j in range(n):
                j2=(j+1)%q if full else j+1; a,b,c2,e=idx[i][j],idx[i][j2],idx[i+1][j2],idx[i+1][j]; u0,u1=j*tau*rm/n*(arc/360),(j+1)*tau*rm/n*(arc/360)
                L=[(a,u0,d[i]),(b,u1,d[i]),(c2,u1,d[i+1]),(e,u0,d[i+1])]; K=[];
                for t in L:
                    if not any(t[0]==o[0] for o in K): K.append(t)
                if len(K)>2: f.append([t[0] for t in K]); uv+=[(t[1],t[2]) for t in K]
        k.setdefault('uv','own'); k.setdefault('r',AXIS[ax]); return s.add(Part(v,f,np.array(uv)),m,c,at,**k)
    def cyl(s,rad,h,at=(0,0,0),r2=None,b=.004,ax='z',base=False,**k):
        """a rod or disc, centred (base: from at along its axis); b: rounded rim"""
        r2=rad if r2 is None else r2; b=min(b,h*.45,rad*.9,max(r2,1e-3)*.9); z0,z1=(0,h) if base else (-h/2,h/2)
        P=[(0,z0),(rad-b,z0),(rad-b*.3,z0+b*.3),(rad,z0+b),(r2,z1-b),(r2-b*.3,z1-b*.3),(r2-b,z1),(0,z1)] if b>.0012 and not(s.lo and b<.012) else [(0,z0),(rad,z0),(r2,z1),(0,z1)]
        return s.lathe(P,at,ax=ax,**k)
    def ball(s,rad,at=(0,0,0),seg=20,z=1.,**k):
        n=s.seg(seg//2,.6,4); return s.lathe([(rad*math.sin(pi*i/n),-rad*z*math.cos(pi*i/n)) for i in range(n+1)],at,seg=seg,a=80,**k)
    def ring(s,R,rad,at=(0,0,0),seg=32,tube=10,ax='z',arc=360,**k):
        n=s.seg(tube,.6,4); return s.lathe([(R+rad*math.cos(t),rad*math.sin(t)) for t in np.linspace(-pi,pi,n+1)],at,seg=seg,ax=ax,arc=arc,a=80,**k)
    def end(s,L,out,puff=.02,m='velvet',c='#ffffff',rings=5,**k):
        """closes the end of an upholstered wall: L goes up one side and down the other, the end swells by puff along out"""
        L=np.asarray(L,float); out=np.asarray(out,float); out/=np.linalg.norm(out); N=len(L); M=(L+L[::-1])/2; q=s.seg(rings,.6,2)
        v=np.concatenate([M+(L-M)*math.cos(t)+out*puff*math.sin(t) for t in np.linspace(0,pi/2,q+1)]); F=[[r*N+i,r*N+i+1,(r+1)*N+i+1,(r+1)*N+i] for r in range(q) for i in range(N-1)]
        a=sum(np.cross(v[f[1]]-v[f[0]],v[f[2]]-v[f[0]])+np.cross(v[f[2]]-v[f[0]],v[f[3]]-v[f[0]]) for f in F[-(N-1):])+sum(np.cross(v[f[2]]-v[f[0]],v[f[3]]-v[f[1]]) for f in F)
        s.add(Part([tuple(x) for x in v],[f[::-1] for f in F] if np.dot(a,out)<0 else F),m,c,**k)
    def tube(s,pts,rad,m='metal',c='#ffffff',n=None,seg=10,closed=False,cap=True,prof=None,up=None,**k):
        """a rod along a curve through pts; rad: number, list along the way, or function of 0..1; prof: own outline (x,y) instead of the circle; up: keeps its y upright"""
        P=np.asarray(pts,float); n=n or max(2,len(P)*5)
        if len(P)>2 and n>len(P): P=spline(P,s.seg(n,.55,min(len(P),6)),closed)
        N=len(P); T=np.gradient(P,axis=0) if not closed else np.roll(P,-1,0)-np.roll(P,1,0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12
        if prof is None:
            q=s.seg(seg,.6,4); prof=[(math.cos(t),math.sin(t)) for t in np.arange(q)*tau/q]; circ=True
        else: circ=False
        F=np.asarray(prof,float); q=len(F); t=np.linspace(0,1,N); R=np.array([rad(x) for x in t]) if callable(rad) else np.interp(t,np.linspace(0,1,len(rad)),rad) if not np.isscalar(rad) else np.full(N,rad)
        if up is None:
            u=np.cross(T[0],(0,0,1) if abs(T[0][2])<.9 else (1,0,0)); u/=np.linalg.norm(u); U=[u]
            for i in range(1,N): w=U[-1]-T[i]*np.dot(U[-1],T[i]); U.append(w/np.linalg.norm(w))
            U=np.array(U)
        else: U=np.cross(T,up); U/=np.linalg.norm(U,axis=1,keepdims=True)
        V=np.cross(U,T); v=(P[:,None]+(U[:,None]*F[None,:,:1]+V[:,None]*F[None,:,1:])*R[:,None,None]).reshape(-1,3)
        d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; pl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([F,F[:1]]),axis=0),axis=1))]*float(R.mean()); f=[];uv=[]
        for i in range(N if closed else N-1):
            i2=(i+1)%N; d1=d[i]+np.linalg.norm(P[i2]-P[i])
            for j in range(q): j2=(j+1)%q; f.append([i*q+j2,i*q+j,i2*q+j,i2*q+j2]); uv+=[(pl[j+1],d[i]),(pl[j],d[i]),(pl[j],d1),(pl[j+1],d1)]
        if cap and not closed:
            f.append(list(range(q))); uv+=[tuple(F[j]*R[0]) for j in range(q)]; f.append([(N-1)*q+j for j in range(q)][::-1]); uv+=[tuple(F[j]*R[-1]) for j in range(q)][::-1]
        k.setdefault('uv','own'); k.setdefault('a',60 if circ else 35); return s.add(Part(v,f,np.array(uv)),m,c,**k)
    def extrude(s,outline,h,holes=(),b=.0,seg=2,res=1,**k):
        """a flat shape in the xy plane, h thick upwards (+z); outline points or a list of outlines"""
        cu=bpy.data.curves.new('x','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'
        for o in [outline,*holes]:
            sp=cu.splines.new('POLY'); sp.points.add(len(o)-1)
            for q,(x,y) in zip(sp.points,o): q.co=(x,y,0,1)
            sp.use_cyclic_u=True
        if s.lo and b<.012: b=0
        cu.extrude=max(h/2-b,1e-5); cu.bevel_depth=b; cu.bevel_resolution=0 if s.lo else seg-1; cu.offset=-b
        return s._curve(cu,h,**k)
    def text(s,body,size,h=.01,font='marc',align='CENTER',b=0,track=1.,**k):
        """raised letters lying in the xy plane, readable from +z; height of a capital about .7 size"""
        cu=bpy.data.curves.new('t','FONT'); cu.body=body; cu.size=size; cu.font=bpy.data.fonts.load(f'{os.environ.get("FONTS","fonts")}/{font}.ttf',check_existing=True); cu.align_x=align; cu.align_y='CENTER'; cu.space_character=track
        cu.resolution_u=2 if s.lo else 4; cu.extrude=max(h/2-b,1e-5); cu.bevel_depth=0 if s.lo else b; cu.bevel_resolution=1
        return s._curve(cu,h,**k)
    def _curve(s,cu,h,**k):
        o=bpy.data.objects.new('t',cu); bpy.context.scene.collection.objects.link(o); dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); me=e.to_mesh(); bm=bmesh.new(); bm.from_mesh(me); e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.dissolve_limit(bm,angle_limit=.01,verts=bm.verts,edges=bm.edges); bmesh.ops.translate(bm,verts=bm.verts,vec=(0,0,h/2)); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); return s.add(from_bm(bm),**k)
    def grid(s,fn,nu,nv,wu=False,wv=False,uv=None,m='paint',c='#ffffff',cells=None,lo=.5,back=0,**k):
        """a surface fn(u,v) -> xyz, u and v in 0..1; uv: fn or None for metres; cells(i,j) false leaves a hole; back: distance of a second face that looks the other way (cloth, paper)"""
        if back:
            q=s.grid(fn,nu,nv,wu,wv,uv,m,c,cells,lo,**k); p=Part(q.v.copy(),[f[::-1] for f in q.f]); L=np.cumsum([0]+[len(f) for f in q.f]); p.uv=np.vstack([q.uv[a:b][::-1] for a,b in zip(L[:-1],L[1:])]); p.c=q.c if q.c.ndim==1 else np.vstack([q.c[a:b][::-1] for a,b in zip(L[:-1],L[1:])]); p.m=q.m; p.a=q.a
            n=np.zeros_like(p.v); 
            for f in p.f: w=np.cross(p.v[f[1]]-p.v[f[0]],p.v[f[2]]-p.v[f[0]]); n[f]+=w
            p.v+=n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)*back; s.parts.append(p); return q
        if s.lo: nu=min(nu,max(3,int(nu*lo))); nv=min(nv,max(3,int(nv*lo)))
        U=np.linspace(0,1,nu+1); V=np.linspace(0,1,nv+1); P=np.array([[fn(u,v) for u in U] for v in V],float); v=P.reshape(-1,3)
        du=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=1),axis=2).mean(0))]; dv=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2).mean(1))]; f=[];q=[]; w=nu+1
        I=lambda i,j:(j%nv if wv else j)*w+(i%nu if wu else i)
        for j in range(nv):
            for i in range(nu):
                if cells and not cells((i+.5)/nu,(j+.5)/nv): continue
                f.append([I(i,j),I(i+1,j),I(i+1,j+1),I(i,j+1)]); C=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]; q+=[uv(U[a],V[b]) if uv else (du[a],dv[b]) for a,b in C]
        return s.add(clean(Part(v,f,np.array(q))),m,c,uv='own',**{'a':50,**k})
    def loft(s,rings,m='paint',c='#ffffff',cap=(True,True),closed=True,**k):
        """skin over rings of equally many points"""
        R=np.asarray(rings,float); n,q=R.shape[:2]; f=[];uv=[]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(R,axis=0),axis=2).mean(1))]; cl=np.vstack([R[0],R[0][:1]]); pl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(cl,axis=0),axis=1))]
        for i in range(n-1):
            for j in range(q if closed else q-1): j2=(j+1)%q; f.append([i*q+j,i*q+j2,(i+1)*q+j2,(i+1)*q+j]); uv+=[(pl[j],d[i]),(pl[j+1],d[i]),(pl[j+1],d[i+1]),(pl[j],d[i+1])]
        if closed:
            if cap[0]: f.append(list(range(q))[::-1]); uv+=[(R[0][j][0],R[0][j][1]) for j in range(q)][::-1]
            if cap[1]: f.append([(n-1)*q+j for j in range(q)]); uv+=[(R[-1][j][0],R[-1][j][1]) for j in range(q)]
        k.setdefault('uv','own'); return s.add(Part(R.reshape(-1,3),f,np.array(uv)),m,c,**k)
    def quad(s,w,h,rect=None,at=(0,0,0),r=(90,0,0),nu=1,nv=1,bend=None,m='art',c='#ffffff',**k):
        """a picture, standing and looking to -Y when r is left alone; rect: (u0,v0,u1,v1) in the atlas; bend(x,y)->z"""
        u0,v0,u1,v1=rect or (0,0,w,h)
        return s.grid(lambda u,v:((u-.5)*w,(v-.5)*h,bend((u-.5)*w,(v-.5)*h) if bend else 0),nu,nv,uv=lambda u,v:(u0+(u1-u0)*u,v0+(v1-v0)*v),m=m,c=c,at=at,r=r,lo=.7,**k)
    def soft(s,v,f,levels=2,crease=(),m='leather',c='#ffffff',mods=(),**k):
        """a subdivided cage; crease: ((i,j,weight), ...)"""
        me=bpy.data.meshes.new('s'); me.from_pydata([tuple(x) for x in v],[],f); 
        if crease:
            me.update(); at=me.attributes.new('crease_edge','FLOAT','EDGE'); E={tuple(sorted(e.vertices)):e.index for e in me.edges}
            for i,j,w in crease:
                e=E.get((min(i,j),max(i,j)))
                if e is not None: at.data[e].value=w
        p=modify(me,[('SUBSURF',dict(levels=max(1,levels-(1 if s.lo else 0)),render_levels=levels)),*mods]); return s.add(p,m,c,**{'a':60,**k})
    def cushion(s,w,d,h,at=(0,0,0),m='leather',c='#ffffff',puff=.35,corner=.12,pipe=None,n=14,sag=0,**k):
        """a filled cushion standing on at: w x d x h; pipe: colour of the piping; puff: how domed; sag: how much it was sat on"""
        e=2/ max(corner*2.2,.18); q=n if s.hi else max(6,n//2)
        def edge(a):  # rounded rectangle, a in 0..1
            t=a*tau; cx,sy=math.cos(t),math.sin(t); r=(abs(cx)**e+abs(sy)**e)**(-1/e); return cx*r,sy*r
        P=[];rings=[(0,.0),(.35,.02),(.68,.07),(.88,.17),(.97,.31),(1,.5),(.97,.69),(.88,.83),(.68,.93),(.35,.98),(0,1)] if s.hi else [(0,0),(.7,.07),(.95,.28),(1,.5),(.95,.72),(.7,.93),(0,1)]
        N=q*4
        v=[];f=[];hh=h*(1-puff)
        for i,(k1,z) in enumerate(rings):
            if k1==0: v.append((0,0,(0 if z==0 else h-sag))); continue
            for j in range(N):
                x,y=edge((j+.5)/N); dome=(1-min(1,(abs(x*k1)**2.6+abs(y*k1)**2.6)))
                zz=h/2+(z-.5)*2*(hh/2+(h-hh)/2*dome); zz-=sag*dome if z>.5 else 0; v.append((x*k1*w/2,y*k1*d/2,max(zz,0)))
        f=[[0,1+(j+1)%N,1+j] for j in range(N)]
        for i in range(len(rings)-3): a=1+i*N; f+=[[a+j,a+(j+1)%N,a+N+(j+1)%N,a+N+j] for j in range(N)]
        a=1+(len(rings)-3)*N; f+=[[a+j,a+(j+1)%N,a+N] for j in range(N)]
        p=s.add(Part(v,f),m,c,at,a=80,**k)
        if pipe is not None:
            L=[(edge((j+.5)/N)[0]*w/2,edge((j+.5)/N)[1]*d/2,h/2) for j in range(N)]
            s.tube([(x*1.004,y*1.004,z) for x,y,z in L],.0055 if h<.3 else .007,m,pipe,n=N,seg=6,closed=True,at=at,**{q:x for q,x in k.items() if q in('r','k')})
        return p
    def sculpt(s,parts,voxel=.012,smooth=6,tris=14000,m='metal',c='#ffffff',**k):
        """melts parts into one carved or cast skin (voxels, smoothed, thinned); parts are given in the coordinates of the model"""
        V=[];F=[];n=0
        for p in parts: V.append(p.v); F+=[[i+n for i in f] for f in p.f]; n+=len(p.v); s.parts.remove(p)
        me=bpy.data.meshes.new('s'); me.from_pydata([tuple(x) for x in np.vstack(V)],[],F); vx=voxel*(1 if s.hi else 1.7)
        q=modify(me,[('REMESH',dict(mode='VOXEL',voxel_size=vx)),('SMOOTH',dict(factor=.5,iterations=smooth))]); t=sum(len(f)-2 for f in q.f); r=min(1,(tris if s.hi else tris*.2)/t)
        q=modify(to_mesh(q),[('DECIMATE',dict(ratio=r))]); keep=s.M; s.M=[Matrix()]; o=s.add(q,m,c,**{'a':80,**k}); s.M=keep; return o
    def cut(s,p,*cutters):
        """boolean difference of a freshly added part with other added parts (which are taken away)"""
        a=to_mesh(p); obs=[]
        area=lambda q:sum(np.linalg.norm(np.cross(q.v[f[i]]-q.v[f[0]],q.v[f[i+1]]-q.v[f[0]]))/2 for f in q.f for i in range(1,len(f)-1)); q=p
        for c in cutters:
            for sv in('MANIFOLD','EXACT','FLOAT'):
                r=modify(to_mesh(q),[('BOOLEAN',dict(operation='DIFFERENCE',solver=sv,object=temp(to_mesh(c))))])
                if len(r.f) and area(r)>.5*area(q): q=r; break
            else: print('  a cut failed')
        p.v,p.f=q.v,q.f; s_=boxuv(p,None); p.uv=s_
        for c in cutters: s.parts.remove(c)
        return p

CACHE={}
def closed(p):
    """every edge used once each way (points at the same place count as one)"""
    if len(p.f)<4 or len(p.f)>60000: return False
    _,inv=np.unique(np.round(p.v*1e5).astype(np.int64),axis=0,return_inverse=True); inv=inv.ravel(); E={}
    for f in p.f:
        q=inv[f].tolist()
        for i in range(len(q)):
            a,b=q[i],q[(i+1)%len(q)]
            if a!=b: E[(a,b)]=E.get((a,b),0)+1
    return all(E.get((b,a),0)==n for (a,b),n in E.items())
def inverted(p):
    """a closed body whose faces look inwards"""
    v=0.; o=p.v.mean(0) if len(p.v) else 0
    for f in p.f:
        a=p.v[f[0]]-o
        for i in range(1,len(f)-1): b,c=p.v[f[i]]-o,p.v[f[i+1]]-o; v+=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0])
    return v<0 and closed(p)
def clean(p):
    """drop doubled corners of a face (poles)"""
    f=[];uv=[];i=0;key=np.round(p.v*1e5).astype(np.int64); 
    for F in p.f:
        K=[];U=[]
        for a,q in zip(F,p.uv[i:i+len(F)]):
            if not any((key[a]==key[b]).all() for b in K): K.append(a);U.append(q)
        i+=len(F)
        if len(K)>2: f.append(K);uv+=U
    p.f=f;p.uv=np.array(uv);return p
def boxuv(p,grain=None):
    """metres on each side; the grain (texture's upright) runs along the longest side or the axis named"""
    v=p.v; ext=np.ptp(v,axis=0) if len(v) else np.ones(3); g={'x':0,'y':1,'z':2}.get(grain,int(np.argmax(ext))); out=[]
    for f in p.f:
        a,b,c=v[f[0]],v[f[1]],v[f[2]]; n=np.zeros(3)
        for i in range(len(f)): q,w=v[f[i]],v[f[(i+1)%len(f)]]; n+=(q[1]*w[2]-q[2]*w[1],q[2]*w[0]-q[0]*w[2],q[0]*w[1]-q[1]*w[0])
        k=int(np.argmax(np.abs(n))); o=[i for i in range(3) if i!=k]; V=g if g in o else o[1]; U=[i for i in o if i!=V][0]
        out+=[(v[i][U],v[i][V]) for i in f]
    return np.array(out) if out else np.zeros((0,2))
def to_mesh(p): me=bpy.data.meshes.new('a'); me.from_pydata([tuple(x) for x in p.v],[],p.f); return me
def temp(me): o=bpy.data.objects.new('tmp',me); bpy.context.scene.collection.objects.link(o); o.hide_render=True; return o
def modify(me,mods):
    o=temp(me)
    for t,a in mods:
        x=o.modifiers.new(t,t)
        for k,v in a.items(): setattr(x,k,v)
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); r=from_mesh(e.to_mesh()); e.to_mesh_clear(); r.uv=None
    for x in list(o.modifiers):
        if x.type=='BOOLEAN' and x.object: bpy.data.objects.remove(x.object)
    bpy.data.objects.remove(o); return r

# ---------------------------------------------------------------- from parts to objects
def gather(g):
    V=[];F=[];n=0;M=[];A=[];C=[];U=[]
    for p in g.parts:
        if not p.f: continue
        V.append(p.v); F+=[[i+n for i in f] for f in p.f]; n+=len(p.v); M+=[p.m]*len(p.f); A+=[p.a]*len(p.f); C.append(np.repeat(p.c[None] if p.c.ndim==1 else p.c,sum(map(len,p.f)) if p.c.ndim==1 else 1,0)); U.append(p.uv)
    return np.vstack(V),F,np.array(M),np.radians(np.array(A,float)),np.vstack(C),np.vstack(U)
def normals(V,F,A):
    """a normal per corner: neighbours within the part's angle, weighted by their size, so that flat sides stay flat beside a bevel"""
    L=np.array([len(f) for f in F]); lf=np.repeat(np.arange(len(F)),L); lv=np.concatenate([np.array(f) for f in F]); st=np.r_[0,np.cumsum(L)[:-1]]
    nx=np.arange(len(lv))+1; nx[st+L-1]=st; cr=np.cross(V[lv],V[lv[nx]]); N=np.zeros((len(F),3)); np.add.at(N,lf,cr); ar=np.linalg.norm(N,axis=1); N/=ar[:,None]+1e-20
    o=np.argsort(lv,kind='stable'); sv=lv[o]; cnt=np.bincount(lv,minlength=len(V)); s0=np.r_[0,np.cumsum(cnt)[:-1]]
    k=cnt[lv]; a=np.repeat(np.arange(len(lv)),k); off=np.arange(len(a))-np.repeat(np.r_[0,np.cumsum(k)[:-1]],k); b=o[s0[lv[a]]+off]
    fa,fb=lf[a],lf[b]; ok=(N[fa]*N[fb]).sum(1)>=np.cos(np.maximum(A[fa],1e-3))-1e-6
    R=np.zeros((len(lv),3)); np.add.at(R,a[ok],N[fb[ok]]*ar[fb[ok]][:,None]); l=np.linalg.norm(R,axis=1,keepdims=True); R=np.where(l>1e-20,R/np.maximum(l,1e-20),N[lf]); return R
def corner_normals(g,V,F,M,A):
    N=normals(V,F,A)
    i=0
    for p in g.parts:   # a skin cut from a smooth body keeps the body's normals
        n=sum(map(len,p.f))
        if p.src is not None and n:
            Q=[p.src.near(x) for x in p.v]; ln=np.concatenate([np.array(f) for f in p.f]); T=np.array([q[0] for q in Q])[ln]; d=np.array([q[1] for q in Q])[ln]; ok=(d<.03)&((T*N[i:i+n]).sum(1)>.72); N[i:i+n][ok]=T[ok]
        i+=n
    if g.leafc is not None:   # foliage is lit like the round body it covers, not card by card
        L=np.array([len(f) for f in F]); k=np.repeat(M==NAMES.index('p_leaf'),L); lv=np.concatenate([np.array(f) for f in F]); d=V[lv[k]]-np.array(g.leafc); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; n=N[k]; n=n*np.where((n*d).sum(1)<0,-1,1)[:,None]*.45+d*.8; N[k]=n/np.linalg.norm(n,axis=1,keepdims=True)
    return N
def build(g,name):
    V,F,M,A,C,U=gather(g); L=[len(f) for f in F]; lv=np.concatenate([np.array(f) for f in F]).astype(np.int32)
    me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(len(lv)); me.loops.foreach_set('vertex_index',lv); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.r_[0,np.cumsum(L)[:-1]].astype(np.int32))
    used=sorted(set(M.tolist())); mi={u:i for i,u in enumerate(used)}
    for u in used: me.materials.append(material(NAMES[u]))
    me.polygons.foreach_set('material_index',np.array([mi[x] for x in M],np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',U.ravel()); a=me.color_attributes.new('Col','FLOAT_COLOR','CORNER'); a.data.foreach_set('color',C.ravel().astype(np.float32)); me.color_attributes.active_color=a
    if len(me.loops)==len(lv): me.normals_split_custom_set([tuple(x) for x in corner_normals(g,V,F,M,A)])
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def only(o):
    bpy.context.view_layer.update()
    for x in list(bpy.context.view_layer.objects):
        if x: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o
def lightmap_uv(o,margin=.006):
    """UV1: nothing overlaps"""
    me=o.data; u=me.uv_layers.new(name='Lightmap'); me.uv_layers.active=u; only(o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=margin,area_weight=.0,correct_aspect=False,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    me.uv_layers.active=me.uv_layers['UVMap']; me.uv_layers['UVMap'].active_render=True
def bake_ao(o,ground=True,rays=40,dist=.7):
    """how much sky each point sees, by rays of our own (no render, no ticket); leaves let half of it through"""
    from mathutils.bvhtree import BVHTree
    me=o.data; n=len(me.vertices); co=np.empty(n*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); no=np.empty(n*3); me.vertex_normals.foreach_get('vector',no); no=no.reshape(-1,3); F=[tuple(p.vertices) for p in me.polygons]
    leafy=[m.name in('p_leaf','p_glass') for m in me.materials]; soft=[leafy[p.material_index] for p in me.polygons]; mx=co.max(0)-co.min(0); dist=max(dist,.25*float(max(mx)))
    T=BVHTree.FromPolygons([tuple(x) for x in co],F); lf=np.zeros(n,bool)
    for p,q in zip(me.polygons,soft):
        if q: lf[list(p.vertices)]=True
    key=np.round(co*200+no*3).astype(np.int64); _,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); g=(1+5**.5)/2; i=np.arange(rays)+.5; r=np.sqrt(i/rays); th=tau*i/g; D=np.stack([r*np.cos(th),r*np.sin(th),np.sqrt(1-r*r)],-1); out=np.ones(len(fi)); z0=co[:,2].min()
    if len(fi)*rays>700000: D=D[::3]
    for k,v in enumerate(fi):
        N=no[v]; p=co[v]
        if lf[v]: N=N*.2+np.array([p[0]*.0,0,.8]); N/=np.linalg.norm(N)+1e-9
        a=np.array([1,0,0]) if abs(N[0])<.8 else np.array([0,1,0]); t=np.cross(N,a); t/=np.linalg.norm(t)+1e-9; b=np.cross(N,t); O=Vector(p+N*.004); h=0.
        for d in D:
            w=t*d[0]+b*d[1]+N*d[2]; q=T.ray_cast(O,Vector(w),dist)
            if q[0] is not None: h+=(1-(q[3]/dist))**.6*(.38 if soft[q[2]] else 1)
            elif ground and w[2]<-.05 and (p[2]-z0+.004)/-w[2]<dist: h+=(1-(p[2]-z0)/-w[2]/dist)*.8
        out[k]=1-h/len(D)
    s=np.clip(out[inv]*1.08,0,1).astype(np.float32); q=me.attributes.new('_AO','FLOAT','POINT'); q.data.foreach_set('value',s); return s

def glb(path,obs,extras=None):
    """our own writer: geometry and names of materials, no pictures; y up, front to +z"""
    bufs=[];views=[];acc=[];meshes=[];nodes=[];mats=[];off=0
    def put(a,ty,comp,norm=False,target=34962):
        nonlocal off; b=a.tobytes(); b+=b'\0'*(-len(b)%4); views.append(dict(buffer=0,byteOffset=off,byteLength=len(a.tobytes()),target=target)); off+=len(b); bufs.append(b); d=dict(bufferView=len(views)-1,componentType=comp,count=len(a),type=ty)
        if norm: d['normalized']=True
        if ty=='VEC3' and comp==5126 and target==34962 and not norm: d['min']=[float(x) for x in a.min(0)]; d['max']=[float(x) for x in a.max(0)]
        acc.append(d); return len(acc)-1
    for o in obs:
        me=o.data; me.calc_loop_triangles(); nt=len(me.loop_triangles); T=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get('loops',T); mi=np.empty(nt,np.int32); me.loop_triangles.foreach_get('material_index',mi)
        n=len(me.loops); lv=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',lv); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)[lv]; no=np.empty(n*3,np.float32); me.corner_normals.foreach_get('vector',no); no=no.reshape(-1,3)
        sw=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],-1); co,no=sw(co),sw(no); U=[]
        for l in ('UVMap','Lightmap'): u=np.empty(n*2,np.float32); me.uv_layers[l].data.foreach_get('uv',u); u=u.reshape(-1,2).copy(); u[:,1]=1-u[:,1]; U.append(u)
        c=np.empty(n*4,np.float32); me.color_attributes['Col'].data.foreach_get('color',c); c=(np.clip(c.reshape(-1,4),0,1)*65535+.5).astype(np.uint16)
        ao=np.ones(len(me.vertices),np.float32)
        if '_AO' in me.attributes: me.attributes['_AO'].data.foreach_get('value',ao)
        ao=np.clip(ao[lv],0,1).astype(np.float32); pr=[]
        for k,mt in enumerate(me.materials):
            t=T.reshape(-1,3)[mi==k].ravel()
            if not len(t): continue
            if mt.name not in mats: mats.append(mt.name)
            key=np.concatenate([np.round(co[t]*2e4),np.round(no[t]*300),np.round(U[0][t]*4096),np.round(U[1][t]*8192),c[t]],1).astype(np.int64); _,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); q=t[fi]; inv=inv.ravel()
            pr.append(dict(attributes=dict(POSITION=put(co[q],'VEC3',5126),NORMAL=put(no[q],'VEC3',5126,False,34962),TEXCOORD_0=put(U[0][q],'VEC2',5126),TEXCOORD_1=put(U[1][q],'VEC2',5126),COLOR_0=put(c[q],'VEC4',5123,True),_AO=put(ao[q],'SCALAR',5126)),indices=put(inv.astype(np.uint32 if len(q)>65535 else np.uint16),'SCALAR',5125 if len(q)>65535 else 5123,False,34963),material=mats.index(mt.name)))
        meshes.append(dict(name=o.name,primitives=pr)); nodes.append(dict(name=o.name,mesh=len(meshes)-1,**({'extras':extras} if extras else {})))
    J=dict(asset=dict(version='2.0',generator='degen-llms props'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,accessors=acc,bufferViews=views,buffers=[dict(byteLength=off)],materials=[gm(n) for n in mats])
    j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); B=b''.join(bufs); open(path,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(B))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(B),0x4E4942)+B); return path
def gm(n):
    d=MATS.get(n,_m()); r=dict(name=n,pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=d['metal'],roughnessFactor=d['rough']))
    if d.get('glass'): r['alphaMode']='BLEND'
    if d.get('leaf'): r['alphaMode']='MASK'; r['doubleSided']=True
    return r

_A=None
def ART(n):
    """place of a picture in the art atlas"""
    global _A
    if _A is None:
        _A=json.load(open(W_+'/lib/art.json')) if os.path.exists(W_+'/lib/art.json') else {}
        if os.path.exists(W_+'/lib/art2.json'): _A.update(json.load(open(W_+'/lib/art2.json')))
    if n not in _A: print('  no picture yet:',n)
    return _A.get(n,(0,0,.05,.05))
