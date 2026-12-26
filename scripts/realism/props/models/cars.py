"""cars: a smooth body from a cage of stations; glass, lamps, seams and trim are laid on it by projection. Front to -Y."""
from reg import model
from kit import *
import kit
from mathutils.bvhtree import BVHTree
RUB='#101112'; CHR='#d5d8dc'
MAP=[lambda y:y,lambda z:z]
def cage(st):
    """st: rows (y, floor z, half width sill, half width middle, z middle, shoulder half width, shoulder z, x5,z5, x6,z6, z centre, sweep)"""
    P=[]
    for y,zf,ws,wm,zm,wh,zh,x5,z5,x6,z6,zc,sw in st:
        h=[(0,zf),(ws*.82,zf),(ws,zf+.09),(wm,zm),(wh,zh),(x5,z5),(x6,z6),(x6*.5,z6+(zc-z6)*.8),(0,zc)]; w=max(wm,.01); h=[(x,MAP[1](z)) for x,z in h]; y=MAP[0](y); ring=[(x,y+sw*(x/w)**2,z) for x,z in h]+[(-x,y+sw*(x/w)**2,z) for x,z in h[-2:0:-1]]; P.append(ring)
    n=len(P);q=16; v=[p for r in P for p in r]; f=[]
    for i in range(n-1):
        for j in range(q): j2=(j+1)%q; f.append((i*q+j,i*q+j2,(i+1)*q+j2,(i+1)*q+j)[::-1])
    for i,fl in ((0,True),((n-1)*q,False)):
        for j in range(8):
            a,b,c,d=i+j,i+j+1,i+(16-j-1)%16,i+(16-j)%16; t=[a,b,c,d]; t=[x for k,x in enumerate(t) if x not in t[:k]]; f.append(tuple(t if fl else t[::-1]))
    f=[t[::-1] for t in f]
    return v,f,n
class Body:
    """the smooth volume, and rays onto it"""
    def __init__(s,st,crease=(),level=3):
        v,f,n=cage(st); cr=[]
        for col,w in crease:
            for i in range(n-1):
                for c in {col,(16-col)%16}: cr.append((i*16+c,(i+1)*16+c,w))
        me=bpy.data.meshes.new('s'); me.from_pydata(v,[],f); me.update(); at=me.attributes.new('crease_edge','FLOAT','EDGE'); E={tuple(sorted(e.vertices)):e.index for e in me.edges}
        for i,j,w in cr: at.data[E[(min(i,j),max(i,j))]].value=w
        sg=0; V_=np.array(v); sg=sum(float(np.dot(V_[t[0]]-(0,0,.7),np.cross(V_[t[1]]-V_[t[0]],V_[t[2]]-V_[t[0]]))) for t in f)
        if sg<0: me.flip_normals()
        s.p={l:modify(me.copy(),[('SUBSURF',dict(levels=l,render_levels=l))]) for l in {1,2,level}}; s.fine=s.p[level]; s.T=BVHTree.FromPolygons([tuple(x) for x in s.fine.v],s.fine.f); s.R={l:BVHTree.FromPolygons([tuple(x) for x in q.v],q.f) for l,q in s.p.items()}; s.on=2
        lv=np.concatenate([np.array(f) for f in s.fine.f]); N=normals(s.fine.v,s.fine.f,np.full(len(s.fine.f),3.2)); s.N=np.zeros((len(s.fine.v),3)); s.N[lv]=N
    def nor(s,p):
        q=s.T.find_nearest(Vector(p)); 
        f=s.fine.f[q[2]]; w=np.array([1/(np.linalg.norm(s.fine.v[i]-np.array(q[0]))+1e-5) for i in f]); n=(s.N[f]*w[:,None]).sum(0); return n/np.linalg.norm(n)
    def near(s,p): q=s.T.find_nearest(Vector(p)); return s.nor(p),q[3]
    def hit(s,o,d):
        q=s.R[s.on].ray_cast(Vector(o),Vector(d)); return (np.array(q[0]),s.nor(q[0])) if q[0] is not None else (None,None)
    def shade(s,part,limit=.8):
        """normals of the smooth body for every corner that lies on it"""
        part.src=s
def proj(kind,side=1):
    """2D -> ray: side: (y,z); front, back: (x,z); top: (x,y)"""
    Y,Z=MAP
    return {'side':lambda a,b:((side*3,Y(a),Z(b)),(-side,0,0)),'front':lambda a,b:((a,-6,Z(b)),(0,1,0)),'back':lambda a,b:((a,6,Z(b)),(0,-1,0)),'top':lambda a,b:((a,Y(b),4),(0,0,-1)),
        'fside':lambda a,b:((side*(3)+0,-5+a,b),(-side*.6,.8,0))}[kind]
def lay(B,pr,pts,off):
    out=[];last=None
    for a,b in pts:
        p,n=B.hit(*pr(a,b)); k=0
        while p is None and k<40: a*=.992; k+=1; p,n=B.hit(*pr(a,b))
        out.append(p+n*off if p is not None else np.zeros(3))
    return out
def patch(g,B,pr,edges,nu,nv,off,m,c,flip=False,uv=None,**k):
    """a four sided piece of the body's skin; edges: bottom, top, left, right as lists of points in the plane of projection"""
    b,t,l,r=[spline(np.array([(x,y,0) for x,y in e]),41)[:,:2] for e in edges]
    def at(e,q): return np.array([np.interp(q*40,np.arange(41),e[:,i]) for i in(0,1)])
    def fn(u,v):
        p=(1-v)*at(b,u)+v*at(t,u)+(1-u)*at(l,v)+u*at(r,v)-((1-u)*(1-v)*b[0]+u*(1-v)*b[-1]+(1-u)*v*t[0]+u*v*t[-1]); return lay(B,pr,[p],off)[0]
    return g.grid(fn,nu,nv,m=m,c=c,flip=flip,a=50,uv=uv,**k)
def outline(edges,n=14):
    b,t,l,r=[spline(np.array([(x,y,0) for x,y in e]),n)[:,:2] for e in edges]; return [tuple(x) for x in np.vstack([b[:-1],r[:-1],t[::-1][:-1],l[::-1][:-1]])]
def seam(g,B,pr,pts,w=.0055,closed=False,n=None,c='#050506',off=.0012,m='plain'):
    """a shut line: a dark ribbon that follows the skin"""
    if g.lo: return
    P=spline(np.array([(x,y,0) for x,y in pts]),n or max(12,len(pts)*6),closed)[:,:2]; D=np.gradient(P,axis=0); D/=np.linalg.norm(D,axis=1,keepdims=True)+1e-9; Q=np.stack([-D[:,1],D[:,0]],-1)*w/2; a=lay(B,pr,P+Q,off); b=lay(B,pr,P-Q,off); 
    n1=B.nor(a[len(a)//2]); f=np.cross(np.array(b[1])-a[0] if False else np.array(b[0])-np.array(a[0]),np.array(a[1])-np.array(a[0])); g.loft([a,b],m=m,c=c,closed=False,flip=bool(f@B.nor(a[0])<0),a=60)
def trim(g,B,pr,pts,r,m,c,closed=True,off=.001,n=None): g.tube(lay(B,pr,pts,off),r,m,c,n=n or len(pts),seg=5,closed=closed)
def wheel(g,at,R,w,side,style='five',cal=None,rim='#b9bdc2'):
    """tyre with shoulder and grooves, alloy rim, disc and caliper; axle along x"""
    ro=R*.735; hub='metal'
    with g.at(*at,r=(0,0,90 if side>0 else -90)), g.at(r=(90,0,0)):  # local: z = outwards
        T=[(ro-.012,w*.42),(ro+.006,w*.47),(ro+.02,w*.49),(R*.86,w*.52),(R*.95,w*.485),(R*.985,w*.42),(R,w*.32)]; 
        if g.hi: T+=[(R,w*.16),(R-.008,w*.15),(R-.008,w*.11),(R,w*.10),(R,-w*.10),(R-.008,-w*.11),(R-.008,-w*.15),(R,-w*.16)]
        T+=[(R,-w*.32),(R*.985,-w*.42),(R*.95,-w*.48),(ro,-w*.45),(ro-.02,-w*.4)]; g.lathe(T[::-1],m='rubber',c='#1b1b1c',seg=32,a=28)
        if g.hi:
            for i in range(40):
                a=tau*i/40; sa,ca=math.sin(a),math.cos(a)
                for q in(-1,1): g.add(Part([(R*.988*sa+t*ca*.004,-R*.988*ca+t*sa*.004,q*w*.415) for t in(-1,1)]+[((R+.0012)*sa+t*ca*.004,-(R+.0012)*ca+t*sa*.004,q*w*.20) for t in(1,-1)],[[0,1,2,3] if q>0 else [3,2,1,0]]),'plain','#040405')
        g.lathe([(ro-.03,-w*.38),(ro-.028,w*.30),(ro-.02,w*.40),(ro-.004,w*.475),(ro+.004,w*.475),(ro+.004,w*.44)][::-1],m=hub,c=rim,seg=32,a=30); g.lathe([(0,-w*.05),(ro-.028,-w*.10)][::-1],m='plain',c='#0b0b0c',seg=24)
        g.lathe([(.045,w*.0),(ro*.80,w*.0),(ro*.80,w*.05),(.045,w*.05)],m='steel',c='#8d8f92',seg=24,a=30)
        if cal: g.box(.075,ro*.62,w*.22,(ro*.70,0,w*.05),m='gloss',c=cal,b=.012)
        n={'five':5,'ten':10,'multi':16,'steel':8}[style]; r0,r1=.055,ro-.012
        for i in range(n):
            a=i*360/n
            with g.at(r=(0,0,a)):
                if style=='five':
                    for s in(-1,1): g.loft([[(r,s*(.012+.05*t)-.013*q-0*s,z0),(r,s*(.012+.05*t)+.013*q,z0),(r,s*(.012+.05*t)+.010*q,z0+.02+.006),(r,s*(.012+.05*t)-.010*q,z0+.026)] for t,r,q,z0 in((0,r0-.02,1.5,w*.28),(.35,r0+(r1-r0)*.35,1.1,w*.33),(.8,r0+(r1-r0)*.8,1.,w*.37),(1,r1+.008,1.3,w*.38))],m='metal',c=rim,a=40)
                elif style=='ten': g.loft([[(r,-.013*q,z0),(r,.013*q,z0),(r,.008*q,z0+.03),(r,-.008*q,z0+.03)] for r,q,z0 in((r0-.02,1.5,w*.27),(r0+(r1-r0)*.5,1.,w*.33),(r1+.008,1.6,w*.36))],m='metal',c=rim,a=40)
                elif style=='multi': g.loft([[(r,-.006*q+tw,z0),(r,.006*q+tw,z0),(r,.004*q+tw,z0+.022),(r,-.004*q+tw,z0+.022)] for r,q,z0,tw in((r0-.02,1.6,w*.26,0),(r0+(r1-r0)*.5,1.,w*.34,.012),(r1+.008,1.6,w*.38,.035))],m='metal',c=rim,a=40)
                else: g.box(ro*.75,.05,.012,(ro*.5,0,w*.22),m='metal',c=rim,b=.004)
        g.lathe([(0,w*.27),(r0+.012,w*.27),(r0+.008,w*.27+.028),(.034,w*.27+.034),(.03,w*.27+.028),(0,w*.27+.028)],m='metal',c=rim,seg=24,a=30)
        if g.hi:
            for i in range(5): a=tau*(i+.5)/5; g.cyl(.0085,.016,(.043*math.cos(a),.043*math.sin(a),w*.27+.026),m='chrome',c='#909498',seg=6,b=.002)
def lerp(a,b,t): return a+(b-a)*t
def hole(g,B,pr,edges,depth,n=10,ahead=.10):
    """a cutter with the outline of a pane, that goes depth into the body"""
    o=outline(edges,n if g.hi else 6); H_=lay(B,pr,o,0); D=np.array(pr(0,1.)[1],float); D/=np.linalg.norm(D); return g.loft([[p-D*ahead for p in H_],[p+D*depth for p in H_]],m='plain',c='#0b0b0c',a=30)
def panes(g,B,pr,edges,nu,nv,tint=(.50,.56,.56,.10),off=.004,flip=False): return patch(g,B,pr,edges,nu,nv,off,'glass',tint,flip=flip)
def seats(g,rows,floor,c='#6a4a34',wheel_y=None,z=.0,dash=None):
    """what one sees through the panes: seats, wheel, dashboard"""
    for y,n in rows:
        for x in((-.37,.37) if n==2 else (-.42,0,.42)):
            w=.50 if n==2 else .41
            with g.at(x,y,floor): g.box(w,.50,.16,(0,-.12,.20),m='leather',c=c,b=.05,seg=3); g.box(w-.02,.15,.58,(0,.18,.52+z),r=(-14,0,0),m='leather',c=c,b=.06,seg=3); g.box(.25,.09,.15,(0,.27,.89+z),r=(-10,0,0),m='leather',c=c,b=.035,seg=3); g.box(w-.16,.012,.42,(0,.098,.52+z),r=(-14,0,0),m='leather',c='#20201f',b=.01) if g.hi else None
    if wheel_y is not None:
        with g.at(-.37,wheel_y,floor+.62+z,r=(66,0,0)): g.ring(.175,.014,m='leather',c='#141415',seg=28,tube=8); g.box(.32,.045,.02,m='plastic',c='#161718',b=.008); g.cyl(.05,.03,m='plastic',c='#161718',seg=14); g.cyl(.02,.30,(0,0,-.16),m='plastic',c='#161718',seg=8)
    if dash is not None:
        y0,y1,zz=dash; g.loft([[(x,y,q-.035*abs(x/.70)**3) for y,q in((y0,zz-.30),(y0,zz-.03),(y0+.18,zz+.015),(y1-.06,zz+.01),(y1,zz-.05),(y1-.03,zz-.30))] for x in np.linspace(-.72,.72,9)],m='plastic',c='#1a1b1d',a=50); g.box(.30,.012,.13,(0,y1+.0,zz+.0),r=(-12,0,0),m='screen' if False else 'dglass',c='#0a1a22',b=.006)
def bodywork(g,B,paint,arches,cuts=(),low='#17181a',sill=.27,level=None):
    """painted skin with wheel arches cut out; normals stay those of the smooth body"""
    B.on=(2 if g.hi else 1) if level is None else level; b=B.p[B.on]; p=Part(b.v.copy(),b.f); s=g.add(p,'car',paint,a=40); s.src=B; C=[]
    for y,z,R in arches:
        for sd in(-1,1): C.append(g.cyl(R,.5,(sd*.86,y,z),ax='x',m='plain',c='#0a0a0b',b=0,seg=40 if g.hi else 36))
    n0=len(g.parts)
    for f in cuts: f(g)
    C+=g.parts[n0:]
    g.cut(s,*C); lining(g,s,B)
    for y,z,R in arches:
        for sd in(-1,1):
            with g.at(0,y,z):
                n=14; A=np.linspace(-.12,pi+.12,n+1); O=[(sd*(.90 if False else .80),R*math.cos(a),R*math.sin(a)) for a in A]; I=[(sd*.55,q[1],q[2]) for q in O]; g.loft([O,I],m='plain',c='#0c0c0d',closed=False,a=60,flip=sd<0); g.loft([I,[(sd*.55,q[1]*.02,q[2]*.02) for q in O]],m='plain',c='#0c0c0d',closed=False,a=60,flip=sd<0)
    return s
def lining(g,p,B,c='#131416'):
    """faces that the cutters made are not paint: they become the dark inside"""
    p.v=np.asarray(p.v); inn=[];out=[]
    for f in p.f:
        q=p.v[f]; m=q.mean(0); n=np.cross(q[1]-q[0],q[2]-q[0]); 
        for i in range(2,len(f)-1): n=n+np.cross(q[i]-q[0],q[i+1]-q[0])
        l=np.linalg.norm(n)
        if l<1e-12: continue
        q=B.R[B.on].find_nearest(Vector(m)); (out if q[3]<.003 and n@np.array(q[1])/l>.8 else inn).append(f)
    t=g.add(Part(p.v.copy(),inn),'plastic',c,a=30); p.f=out; p.uv=boxuv(p,None); return t
def plate(g,at,r=(90,0,0),rect='plate'): g.quad(.30,.15,ART(rect),at,r,m='art'); 
def mirrorhouse(g,at,side,c,k=1.):
    with g.at(*at,r=(0,0,0),k=k):
        g.tube([(0,0,-.02),(side*.05,.0,.02),(side*.10,.0,.05)],[.026,.02,.024],'gloss',RUB,n=6,seg=8)
        with g.at(side*.17,0,.075): g.grid(lambda u,v:((.105*(abs(math.cos(u*tau))**.7*np.sign(math.cos(u*tau)))*math.sin(v*pi)**.6),-.055*math.cos(v*pi)-.02*math.sin(v*pi)**2+ (.0),.066*(abs(math.sin(u*tau))**.75*np.sign(math.sin(u*tau)))*math.sin(v*pi)**.6),20,9,wu=True,m='car',c=c,a=80); g.box(.145,.006,.082,(0,.052,0),m='chrome',c='#9fb0b8',b=.004)

# ------------------------------------------------------------------ the saloon and what is made of it
def saloon(L=0.,paint='#8b9196',taxi=False,rim='#b9bdc2',rimstyle='ten',tint=(.50,.56,.56,.10),chrome=True,doors=4,maps=None,trimc='#6a4a34',nose=None):
    """4.9 m, or longer by L in the middle"""
    a=L*.5
    MAP[:]=maps or [lambda y:y,lambda z:z]; mine=list(MAP)
    S=[(-2.44,.30,.60,.66,.48,.60,.60,.46,.655,.28,.675,.68,.10),(-2.40,.21,.74,.83,.48,.80,.655,.62,.735,.36,.765,.77,.20),(-2.20,.185,.80,.905,.50,.875,.735,.70,.815,.40,.85,.86,.12),(-1.52,.18,.83,.945,.52,.905,.845,.73,.915,.42,.955,.965,.03),
       (-1.00,.18,.84,.95,.55,.912,.905,.745,.985,.44,1.015,1.025,0),(-.80,.18,.84,.95,.55,.914,.925,.76,1.00,.62,1.035,1.06,0),(-.10,.18,.84,.95,.56,.916,.945,.765,1.03,.575,1.385,1.445,0),(.10,.18,.84,.95,.56,.917,.95,.768,1.035,.59,1.405,1.475,0)]
    if nose: S[:4]=[(-2.43,.36,.70,.79,.56,.755,.74,.61,.815,.34,.85,.855,.05),(-2.395,.25,.80,.885,.56,.865,.835,.69,.885,.41,.915,.92,.10),(-2.20,.20,.82,.93,.55,.905,.875,.735,.930,.42,.955,.965,.06),(-1.52,.18,.83,.945,.54,.908,.890,.74,.950,.43,.985,.995,.02)]
    if L: S+=[(.12,)+S[-1][1:]]
    S+=[(.70,.18,.84,.95,.57,.917,.965,.768,1.05,.595,1.41,1.48,0),(1.15,.18,.84,.95,.58,.915,.985,.76,1.065,.58,1.375,1.44,0),(1.88,.19,.83,.945,.60,.905,1.01,.74,1.09,.63,1.115,1.14,0),(2.02,.2,.825,.94,.60,.90,1.012,.73,1.085,.5,1.115,1.12,-.02),(2.36,.25,.80,.905,.62,.865,.995,.70,1.06,.42,1.095,1.10,-.10),(2.47,.30,.74,.83,.62,.80,.95,.62,1.0,.36,1.03,1.035,-.16),(2.50,.42,.60,.66,.62,.60,.86,.46,.88,.28,.90,.90,-.10)]
    S=[(y-a if y<.11 else y+a,*r) for y,*r in S]
    B=Body(S,((4,.35),(5,.12)))
    F,Rr=-1.50-a,1.42+a; R=.345; LF=lampU if nose else lampF
    Zb=lambda y:.998+.030*((y+a+.8)/(2*a+2.4) if L else (y+.8)/2.4)
    A0,A1=-.66-a,-.03-a; C0,C1=1.12+a,1.70+a; z1=1.374
    side=([(A0,Zb(A0)),(lerp(A0,C1,.5),Zb(lerp(A0,C1,.5))),(C1-.05,Zb(C1))],[(A1+.02,1.318),(A1+.30,1.362),(.35 if not L else lerp(A1,C0,.5),z1),(C0-.10,1.362),(C0+.10,1.325)],[(A0,Zb(A0)),(lerp(A0,A1,.5),1.170),(A1+.02,1.318)],[(C1-.05,Zb(C1)),(C1-.16,1.16),(C0+.10,1.325)])
    def f(g):
        MAP[:]=mine; Z=MAP[1]; Y=MAP[0]
        def cuts(g):
            g.box(*((.86,.46,.23,(0,-2.44-a,.690)) if nose else (1.18,.46,.20,(0,-2.44-a,.555))),m='plain',c='#08090a',b=.03 if nose else .05,seg=3)
            for sd in(-1,1): hole(g,B,proj('side',sd),side,.34); hole(g,B,proj('front'),LF(sd),.07,6); hole(g,B,proj('back'),lampR(sd),.035,6)
            hole(g,B,proj('front'),SCREEN,.75,ahead=.40); hole(g,B,proj('back'),RSCREEN,.55,ahead=.40)
            g.loft([[(x*w,y,Z(z)) for x,y in((-1,Y(-.70-a)+dy),(1,Y(-.70-a)+dy),(1,Y(1.30+a)-dy),(-1,Y(1.30+a)-dy))] for w,z,dy in((.74,.42,0),(.76,1.0,0),(.55,1.385,.52))],m='plain',c='#0b0b0c')
        sk=bodywork(g,B,paint,((F,R,R+.045),(Rr,R,R+.045)),(cuts,))
        rows=[(Y(-.05-a)+.04,2),(Y(.88+a),3)]+([(y,2) for y in np.linspace(.9-a,a-.3,3)] if L else []); seats(g,rows,.42,trimc,wheel_y=Y(-.50-a),z=-.10+(Z(1.2)-1.2),dash=(Y(-.72-a),Y(-.50-a)-.02,Z(.99)))
        for y in(F,Rr):
            for sd in(-1,1): wheel(g,(sd*.835,y,R),R,.225,sd,rimstyle,None,rim)
        # sills and skirts
        for sd in(-1,1):
            pr=proj('side',sd); seam(g,B,pr,[(F+.42,.235),(Rr-.42,.235)],.07,c='#141516',m='plastic',off=.002)
            mids=([A1+.62] if doors==4 else [A1+.98]) if not L else [A1+.62+k*(L+.62)/max(1,round(L/1.0)) for k in range(round(L/1.0)+1)]
            fl=sd<0; nu=max(18,int(18*(1+L/2.))); panes(g,B,pr,side,nu,6,tint,flip=fl); o=outline(side,16 if g.hi else 8); trim(g,B,pr,o,.0085,'chrome' if chrome else 'plastic',CHR if chrome else RUB,off=.002)
            for y in mids[:-1] if L and False else mids:
                if A1+.3<y<C0-.05: seam(g,B,pr,[(y-.035,Zb(y)+.004),(y,1.2),(y+.02,1.366)],.055,c='#0a0b0c',m='gloss',off=.0045)
            if g.hi and doors==4: seam(g,B,pr,[(C0+.10,Zb(C0)),(C0+.02,1.34)],.030,c='#0a0b0c',m='gloss',off=.0045)
            # doors
            seam(g,B,pr,[(A0-.13,Zb(A0)-.02),(A0-.17,.80),(A0-.16,.50),(A0-.10,.31)])
            for y in mids: seam(g,B,pr,[(y,Zb(y)-.012),(y+.01,.7),(y-.01,.31)])
            if doors==4: seam(g,B,pr,[(C0+.18,Zb(C0)-.01),(C0+.10,.86),(Rr-.40,.66),(Rr-.43,.40),(Rr-.46,.31)]); seam(g,B,pr,[(A0-.10,.31),(lerp(A0,C0,.5),.31),(Rr-.46,.31)])
            else: seam(g,B,pr,[(A0-.10,.31),(lerp(A0,mids[0],.5),.31),(mids[0],.31)])
            for y in [m_-.19 for m_ in mids]+([C0+.02] if doors==4 else []):
                p,n=B.hit(*pr(y,.875)); 
                if p is not None and g.hi:
                    with g.at(*(p+n*.018)): g.box(.016,.20,.026,(0,0,0),m='chrome' if chrome else 'car',c=CHR if chrome else paint,b=.008,seg=3); g.box(.03,.022,.022,(-sd*.012,-.082,0),m='car',c=paint,b=.004); g.box(.03,.022,.022,(-sd*.012,.082,0),m='car',c=paint,b=.004)
            seam(g,B,pr,[(F-.40,.42),(F-.44,.62),(F-.36,.70)],.0045); seam(g,B,pr,[(Rr+.40,.40),(Rr+.47,.62),(Rr+.42,.80)],.0045)
            # fuel flap, markers, mirrors
            p,n=B.hit(*pr(A0+.10,Zb(A0)-.01)); mirrorhouse(g,p+n*.0,sd,paint)
        front(g,B,a,paint,chrome,nose); rear(g,B,a,paint,chrome); roofline(g,B,a)
        if taxi: taxis(g,B,a)
    return f
SCREEN=([(-.70,1.045),(-.35,1.062),(0,1.066),(.35,1.062),(.70,1.045)],[(-.555,1.392),(-.28,1.424),(0,1.430),(.28,1.424),(.555,1.392)],[(-.70,1.045),(-.635,1.21),(-.555,1.392)],[(.70,1.045),(.635,1.21),(.555,1.392)])
RSCREEN=([(.70,1.128),(.35,1.142),(0,1.146),(-.35,1.142),(-.70,1.128)],[(.56,1.372),(.28,1.405),(0,1.412),(-.28,1.405),(-.56,1.372)],[(.70,1.128),(.64,1.24),(.56,1.372)],[(-.70,1.128),(-.64,1.24),(-.56,1.372)])
def lampF(s): return ([(s*.60,.655),(s*.72,.665),(s*.845,.70)],[(s*.56,.722),(s*.70,.770),(s*.835,.785)],[(s*.60,.655),(s*.575,.69),(s*.56,.722)],[(s*.845,.70),(s*.848,.745),(s*.835,.785)])
def lampU(s): return ([(s*.50,.605),(s*.66,.608),(s*.815,.625)],[(s*.50,.775),(s*.66,.782),(s*.805,.785)],[(s*.50,.605),(s*.498,.69),(s*.50,.775)],[(s*.815,.625),(s*.822,.705),(s*.805,.785)])
def lampR(s): return ([(s*.86,.80),(s*.70,.795),(s*.44,.80)],[(s*.845,.925),(s*.70,.935),(s*.42,.905)],[(s*.86,.80),(s*.865,.86),(s*.845,.925)],[(s*.44,.80),(s*.42,.85),(s*.42,.905)])
def projector(g,p,r):
    """a lamp's bowl with its lens, looking forward"""
    with g.at(*p,r=(90,0,0)): g.lathe([(r*.35,-.035),(r*.8,-.015),(r,.004),(r*1.06,.004),(r*1.06,-.03)],m='chrome',c=CHR,seg=20,a=60); g.lathe([(r*.62,-.012),(r*.55,.0),(r*.3,.010),(0,.013)],m='glow',c='#dfe7ee',seg=16,a=80)
def front(g,B,a,paint,chrome,nose=None):
    pr=proj('front'); y0=-a
    # windscreen, wipers, bonnet lines
    panes(g,B,pr,SCREEN,16,8,(.72,.78,.77,.05)); trim(g,B,pr,outline(SCREEN,12 if g.hi else 6),.006,'plastic',RUB,off=.001)
    for x0,x1 in((-.52,.02),(.06,.56)):
        if g.hi: q=lay(B,pr,[(lerp(x0,x1,t),1.072+.018*math.sin(t*3)) for t in(0,.3,.6,1)],.014); g.tube(q,.006,'plastic',RUB,n=10,seg=5)
    top=proj('top')
    for s in(-1,1): seam(g,B,top,[(s*.735,-.92-a),(s*.74,-1.3-a),(s*.72,-1.8-a),(s*.60,-2.18-a),(s*.42,-2.30-a)],.005)
    seam(g,B,top,[(-.42,-2.30-a),(0,-2.345-a),(.42,-2.30-a)],.005); seam(g,B,top,[(-.735,-.90-a),(-.3,-.86-a),(.3,-.86-a),(.735,-.90-a)],.03,c='#0c0d0e',m='plastic')
    if nose:   # an upright mouth: slats for the cab, standing chrome bars for the limousine
        yy=-2.40-a; g.box(.84,.03,.25,(0,yy+.10,.690),m='plastic',c='#08090a',b=0)
        if nose=='cab': [g.box(.82,.030,.016,(0,yy+.030,.602+.035*i),r=(-20,0,0),m='gloss',c='#1c1e20',b=.004) for i in range(6 if g.hi else 4)]
        else: [g.box(.011,.045,.215,(-.40+.80*i/(20 if g.hi else 10),yy+.030-.02*(1-abs(i/(20 if g.hi else 10)*2-1)**2),.690),m='chrome',c=CHR,b=.003,seg=1) for i in range(21 if g.hi else 11)]
        fr=[(x,.690+z) for x,z in((-.38,.118),(0,.120),(.38,.118),(.428,.09),(.432,0),(.428,-.09),(.38,-.118),(0,-.120),(-.38,-.118),(-.428,-.09),(-.432,0),(-.428,.09))]; trim(g,B,pr,fr,.013 if nose!='cab' else .010,'chrome' if nose!='cab' else 'gloss',CHR if nose!='cab' else RUB,off=.004,n=48)
        q=lay(B,pr,[(-.80,.472),(-.6,.468),(0,.465),(.6,.468),(.80,.472)],.004); g.tube(q,1,'plastic' if nose=='cab' else 'chrome',RUB if nose=='cab' else CHR,n=26,prof=[(-.036,-.004),(.036,-.004),(.036,.016),(.026,.026),(-.026,.026),(-.036,.016)],up=(0,0,1),a=40)
    else:
        yy=-2.375-a; g.box(1.16,.03,.22,(0,yy+.06,.555),m='plastic',c='#08090a',b=.0)
        for i in range(5 if g.hi else 3):
            z=.475+i*(.04 if g.hi else .08); g.tube([(-.56,yy+.075,z),(-.3,yy+.0,z),(0,yy-.02,z),(.3,yy+.0,z),(.56,yy+.075,z)],.0065,'chrome',CHR if chrome else '#2a2c2e',n=12,seg=5)
        fr=[(x,.555+z) for x,z in((-.52,.098),(0,.102),(.52,.098),(.585,.06),(.592,0),(.585,-.06),(.52,-.098),(0,-.102),(-.52,-.098),(-.585,-.06),(-.592,0),(-.585,.06))]
        trim(g,B,pr,[(x*1.01,.555+(z-.555)*1.02) for x,z in fr],.010,'chrome' if chrome else 'gloss',CHR if chrome else RUB,off=.002,n=48)
    # lower intake with fog lamps
    e=([(-.62,.255),(0,.245),(.62,.255)],[(-.70,.37),(0,.375),(.70,.37)],[(-.62,.255),(-.68,.31),(-.70,.37)],[(.62,.255),(.68,.31),(.70,.37)]); patch(g,B,pr,e,18,4,.009,'plastic','#0c0d0e')
    g.box(.32,.012,.16,(0,-2.452-a,.34),m='plastic',c=RUB,b=.004); plate(g,(0,-2.4585-a,.34))
    for s in(-1,1):
        e=(lampU if nose else lampF)(s); panes(g,B,pr,e,10,5,(.8,.86,.9,.05),flip=s<0); trim(g,B,pr,outline(e,8),.004,'gloss',RUB,off=.002)
        for x,z,r in(((.585,.700,.040),(.710,.702,.040)) if nose else ((.655,.702,.026),(.745,.728,.030))): projector(g,lay(B,pr,[(s*x,z)],-.012)[0],r)
        if nose: g.tube(lay(B,pr,[(s*.51,.625),(s*.66,.627),(s*.808,.640)],-.008),.0055,'glow','#fff0d8',n=10,seg=5); continue
        q=lay(B,pr,[(s*.575,.708),(s*.64,.742),(s*.72,.762),(s*.80,.775),(s*.838,.765)],-.008); g.tube(q,.0055,'glow','#eef4ff',n=14,seg=5)
def rear(g,B,a,paint,chrome):
    pr=proj('back')
    panes(g,B,pr,RSCREEN,16,7,(.42,.47,.47,.12)); trim(g,B,pr,outline(RSCREEN,12 if g.hi else 6),.006,'plastic',RUB,off=.001)
    # lamps across the corners with a line of light, joined by a strip
    for s in(-1,1):
        e=lampR(s); panes(g,B,pr,e,12,5,(.55,.03,.04,.45),flip=s<0); trim(g,B,pr,outline(e,8),.004,'gloss',RUB,off=.002)
        for z in((.832,.893) if g.hi else (.87,)): q=lay(B,pr,[(s*.85,z-.004),(s*.75,z),(s*.6,z),(s*.46,z-.004)],-.012); g.tube(q,.007,'glow','#ff1a18',n=12,seg=5)
    q=lay(B,pr,[(.42,.855),(.2,.86),(0,.861),(-.2,.86),(-.42,.855)],.004); g.tube(q,.007,'chrome' if chrome else 'gloss',CHR if chrome else RUB,n=14,seg=6)
    seam(g,B,pr,[(.72,1.02),(.60,.965),(.50,.945),(0,.95),(-.50,.945),(-.60,.965),(-.72,1.02)],.005); seam(g,B,pr,[(.80,.665),(.4,.66),(0,.66),(-.4,.66),(-.80,.665)],.005)
    for s in(-1,1): seam(g,B,pr,[(s*.43,.93),(s*.425,.80),(s*.40,.67)],.005)
    y=2.515+a; g.box(.36,.02,.17,(0,y-.012,.75),m='plastic',c='#111213',b=.006); plate(g,(0,y,.75),(90,0,180))
    e=([(.60,.255),(0,.25),(-.60,.255)],[(.70,.375),(0,.38),(-.70,.375)],[(.60,.255),(.67,.31),(.70,.375)],[(-.60,.255),(-.67,.31),(-.70,.375)]); patch(g,B,pr,e,16,4,.009,'plastic','#121314')
    for s in(-1,1):
        p,n=B.hit(*pr(s*.56,.315)); 
        with g.at(p[0],p[1]+.006,p[2]): g.lathe([(.040,-.10),(.040,.004),(.034,.004),(.032,-.02),(0,-.02)][::-1],r=(-90,0,0),m='chrome',c=CHR,seg=18)
def roofline(g,B,a):
    top=proj('top')
    for s in(-1,1): seam(g,B,top,[(s*.545,-.02-a),(s*.565,.4),(s*.555,1.05+a)],.006,c='#0c0d0e')
    if g.hi:
        p,n=B.hit(*top(0,.98+a)); g.loft([[(x*w,p[1]+y,p[2]-.006+z*h*.05) for x,z in((-.022,0),(.022,0),(.006,1),(-.006,1))] for y,w,h in((-.06,.4,.05),(-.02,1,.45),(.05,1,.95),(.075,.9,.9))],m='gloss',c=RUB,a=50)
def taxis(g,B,a):
    p,n=B.hit(*proj('top')(0,.25)); z=p[2]
    g.box(.62,.22,.03,(0,.25,z+.012),m='plastic',c=RUB,b=.01); g.box(.56,.17,.17,(0,.25,z+.11),m='soft',c='#fff2c4',b=.03,seg=3); g.box(.60,.19,.02,(0,.25,z+.205),m='gloss',c=RUB,b=.008)
    for y,r in((.25-.0875,(90,0,0)),(.25+.0875,(90,0,180))): g.quad(.46,.13,ART('taxi_top'),(0,y,z+.11),r,m='screen')
    for s in(-1,1):
        pr=proj('side',s); q=ART('taxi_door')
        def fn(u,v): y=(-.60+1.36*u) if s>0 else (.76-1.36*u); return lay(B,pr,[(y,.40+.34*v)],.0026)[0]
        g.grid(fn,16,5,uv=lambda u,v:(q[0]+(q[2]-q[0])*u,q[1]+(q[3]-q[1])*v),m='art',a=60)
model('car_saloon','car sedan, stripTraffic sedan, rowFCoupe',tint='p_car',out=True,note='4.95 m saloon')(saloon())
model('car_taxi','car taxi',tint='p_car',out=True,note='the saloon as a cab: roof light, door sign')(saloon(paint='#e8a812',taxi=True,rim='#8a8e92',rimstyle='steel',chrome=False,nose='cab'))
ctr_=lambda y:y+(.17*math.sin(pi*(y+1.05)/2.6)**2 if -1.05<y<1.55 else 0)
model('car_sport','car sport cabrio, stripTraffic sport, rowFCoupe',tint='p_car',out=True,note='plain two-door coupe, 4.95 x 1.34 m')(saloon(paint='#8a1518',rim='#3a3c40',rimstyle='five',chrome=False,doors=2,maps=[ctr_,lambda z:z if z<.80 else .80+(z-.80)*.80],trimc='#232325'))
model('car_limo','car limo',tint='p_car',out=True,note='stretched by 3.6 m')(saloon(3.6,'#efeee9',rimstyle='multi',rim='#d0d3d6',nose='bars'))

# ------------------------------------------------------------------ SUV
@model('car_suv','car suv, stripTraffic suv',tint='p_car',out=True,note='large SUV, 5.0 m')
def suv(g,paint='#1a1d22'):
    MAP[:]=[lambda y:y,lambda z:z]
    S=[(-2.44,.42,.66,.74,.62,.70,.86,.56,.93,.32,.95,.955,.08),(-2.39,.30,.80,.90,.64,.88,.94,.70,1.03,.40,1.06,1.065,.15),(-2.15,.27,.85,.965,.66,.945,1.02,.78,1.10,.44,1.125,1.13,.08),(-1.50,.26,.87,.985,.68,.965,1.09,.80,1.155,.46,1.18,1.185,.02),
       (-1.02,.26,.88,.985,.70,.965,1.12,.80,1.19,.48,1.215,1.22,0),(-.86,.26,.88,.985,.70,.965,1.13,.81,1.21,.68,1.24,1.26,0),(-.25,.26,.88,.985,.70,.965,1.14,.82,1.24,.655,1.735,1.785,0),(.0,.26,.88,.985,.70,.965,1.145,.82,1.245,.67,1.765,1.82,0),
       (.9,.26,.88,.985,.72,.965,1.16,.82,1.26,.675,1.775,1.83,0),(1.9,.28,.87,.98,.74,.955,1.18,.81,1.28,.655,1.745,1.80,0),(2.22,.31,.85,.96,.74,.935,1.19,.80,1.29,.62,1.71,1.76,-.04),(2.42,.38,.80,.91,.74,.88,1.16,.76,1.24,.62,1.45,1.48,-.10),(2.49,.55,.68,.78,.74,.74,1.04,.60,1.10,.46,1.24,1.25,-.08)]
    B=Body(S,((4,.45),(5,.2),(6,.2))); F,Rr,R=-1.52,1.52,.395; chrome=CHR
    SC=([(-.76,1.255),(-.38,1.275),(0,1.28),(.38,1.275),(.76,1.255)],[(-.62,1.735),(-.3,1.768),(0,1.775),(.3,1.768),(.62,1.735)],[(-.76,1.255),(-.70,1.49),(-.62,1.735)],[(.76,1.255),(.70,1.49),(.62,1.735)])
    RS=([(.68,1.30),(0,1.32),(-.68,1.30)],[(.60,1.68),(0,1.72),(-.60,1.68)],[(.68,1.30),(.65,1.5),(.60,1.68)],[(-.68,1.30),(-.65,1.5),(-.60,1.68)])
    SI=([(-.72,1.225),(.4,1.245),(2.02,1.275)],[(-.22,1.660),(.6,1.700),(1.90,1.665)],[(-.72,1.225),(-.50,1.44),(-.22,1.660)],[(2.02,1.275),(2.00,1.46),(1.90,1.665)])
    LF=lambda sd:([(sd*.62,.925),(sd*.76,.93),(sd*.90,.95)],[(sd*.60,1.015),(sd*.76,1.04),(sd*.895,1.05)],[(sd*.62,.925),(sd*.61,.97),(sd*.60,1.015)],[(sd*.90,.95),(sd*.905,1.0),(sd*.895,1.05)])
    LR=lambda sd:([(sd*.90,.93),(sd*.84,.925),(sd*.74,.93)],[(sd*.855,1.33),(sd*.80,1.34),(sd*.735,1.33)],[(sd*.90,.93),(sd*.905,1.12),(sd*.855,1.33)],[(sd*.74,.93),(sd*.735,1.12),(sd*.735,1.33)])
    def cuts(g):
        g.box(1.04,.46,.30,(0,-2.42,.80),m='plain',c='#08090a',b=.05,seg=3)
        for sd in(-1,1): hole(g,B,proj('side',sd),SI,.34); hole(g,B,proj('front'),LF(sd),.08,6); hole(g,B,proj('back'),LR(sd),.035,6)
        hole(g,B,proj('front'),SC,.75,ahead=.40); hole(g,B,proj('back'),RS,.40,ahead=.30); g.loft([[(x*w,y,z) for x,y in((-1,y0),(1,y0),(1,y1),(-1,y1))] for w,z,y0,y1 in((.80,.52,-.76,1.95),(.82,1.22,-.76,1.95),(.60,1.72,-.10,1.78))],m='plain',c='#0b0b0c')
    bodywork(g,B,paint,((F,R,R+.05),(Rr,R,R+.05)),(cuts,)); pf=proj('front'); pb=proj('back'); tp=proj('top'); seats(g,[(-.02,2),(.95,3)],.62,'#8a7358',wheel_y=-.46,z=.02,dash=(-.76,-.50,1.20))
    for y in(F,Rr):
        for sd in(-1,1):
            wheel(g,(sd*.855,y,R),R,.265,sd,'five',None,'#b9bdc2')
            o=[(y+(R+.062)*math.cos(t),R+(R+.062)*math.sin(t)) for t in np.linspace(-.18,pi+.18,16)]; q=lay(B,proj('side',sd),o,.004); g.tube(q,1,'plastic','#17181a',n=20 if g.hi else 12,prof=[(-.030,-.004),(.030,-.004),(.026,.010),(-.026,.014)],up=(sd,0,.0001))
    panes(g,B,pf,SC,16,8,(.72,.78,.77,.05)); trim(g,B,pf,outline(SC,10),.006,'plastic',RUB)
    for x0,x1 in((-.56,.02),(.06,.6)): q=lay(B,pf,[(lerp(x0,x1,t),1.287+.018*math.sin(t*3)) for t in(0,.3,.6,1)],.015); g.tube(q,.006,'plastic',RUB,n=8,seg=5)
    for sd in(-1,1):
        pr=proj('side',sd); seam(g,B,pr,[(F+.47,.32),(Rr-.47,.32)],.11,c='#17181a',m='plastic',off=.003)
        panes(g,B,pr,SI,24,6,(.30,.33,.33,.18),flip=sd<0); trim(g,B,pr,outline(SI,14 if g.hi else 8),.0085,'chrome',CHR,off=.003)
        for y in(.32,1.28): seam(g,B,pr,[(y-.02,1.25),(y,1.45),(y+.01,1.69)],.06,c='#0a0b0c',m='gloss',off=.010)
        seam(g,B,pr,[(-.88,1.20),(-.93,.9),(-.90,.55),(-.84,.40)]); seam(g,B,pr,[(.32,1.235),(.33,.8),(.32,.40)]); seam(g,B,pr,[(1.42,1.25),(1.30,1.0),(1.06,.70),(1.03,.40)]); seam(g,B,pr,[(-.84,.40),(.3,.40),(1.03,.40)]); seam(g,B,pr,[(-2.0,.98),(-.9,1.03),(.5,1.05),(2.1,1.08)],.004)
        for y in(.12,1.10):
            p,n=B.hit(*pr(y,1.10)); 
            with g.at(*(p+n*.022)): g.box(.018,.21,.030,m='chrome',c=CHR,b=.009,seg=3); [g.box(.035,.024,.026,(-sd*.014,s*.085,0),m='car',c=paint,b=.004) for s in(-1,1)]
        p,n=B.hit(*pr(-.60,1.225)); mirrorhouse(g,p,sd,paint,1.15); q=lay(B,tp,[(sd*.63,y) for y in(-.02,.3,1.2,1.75,1.95)],.05); q[0]=q[0]-np.array([0,0,.045]); q[-1]=q[-1]-np.array([0,0,.045]); g.tube(q,.017,'chrome',CHR,n=16,seg=6)
        e=LF(sd); panes(g,B,pf,e,10,5,(.8,.86,.9,.05),flip=sd<0); trim(g,B,pf,outline(e,8),.005,'chrome',CHR)
        for x in(.68,.78): projector(g,lay(B,pf,[(sd*x,.985)],-.012)[0],.032)
        q=lay(B,pf,[(sd*.62,1.012),(sd*.76,1.032),(sd*.885,1.04)],-.006); g.tube(q,.006,'glow','#eef4ff',n=8,seg=5)
        e=LR(sd); panes(g,B,pb,e,5,10,(.55,.03,.04,.45),flip=sd<0); trim(g,B,pb,outline(e,8),.004,'gloss',RUB); q=lay(B,pb,[(sd*.80,.96),(sd*.815,1.12),(sd*.785,1.31)],-.012); g.tube(q,.010,'glow','#ff1a18',n=8,seg=5)
        p,n=B.hit(*pb(sd*.6,.42)); 
        if p is not None:
            with g.at(p[0],p[1]-.02,p[2],r=(-90,0,0)): g.lathe([(.045,-.1),(.045,.02),(.038,.02),(.036,-.04),(0,-.04)][::-1],m='chrome',c=CHR,seg=16)
    panes(g,B,pb,RS,14,6,(.30,.33,.33,.18)); trim(g,B,pb,outline(RS,10),.006,'plastic',RUB)
    zt=lambda x,y:lay(B,tp,[(x,y)],0)[0][2]
    g.loft([[(x,1.98,zt(x,1.98)-.004),(x,2.12,zt(x,2.05)+.004),(x,2.385-.10*(x/.62)**4,zt(x,2.05)-.022),(x,2.38-.10*(x/.62)**4,zt(x,2.05)-.036),(x,2.16,zt(x,2.16)-.03)] for x in np.linspace(-.62,.62,9)],m='car',c=paint,a=40)
    for s in(-1,1): seam(g,B,pb,[(s*.70,1.30),(s*.71,1.0),(s*.70,.62)],.006)
    seam(g,B,pb,[(.70,.62),(0,.61),(-.70,.62)],.006); e=([(.70,.40),(0,.39),(-.70,.40)],[(.80,.56),(0,.57),(-.80,.56)],[(.70,.40),(.76,.48),(.80,.56)],[(-.70,.40),(-.76,.48),(-.80,.56)]); patch(g,B,pb,e,16,4,.009,'plastic','#17181a')
    seam(g,B,tp,[(-.80,-.95),(-.80,-1.5),(-.74,-2.05),(-.5,-2.24),(0,-2.29),(.5,-2.24),(.74,-2.05),(.80,-1.5),(.80,-.95)]); seam(g,B,tp,[(-.79,-.93),(0,-.90),(.79,-.93)],.03,c=RUB,m='plastic')
    y=-2.36; g.box(1.02,.02,.30,(0,y+.10,.80),m='plastic',c='#08090a',b=0)
    for i in range(4): g.box(.96,.035,.028,(0,y+.045+.02*abs(i-1.5)*0,.69+i*.073),m='chrome',c=CHR,b=.008)
    for x in(-.24,0,.24): g.box(.012,.05,.28,(x,y+.06,.80),m='gloss',c=RUB,b=.003)
    fr=[(x*1.0,.80+z) for x,z in((-.46,.148),(0,.152),(.46,.148),(.515,.10),(.52,0),(.515,-.10),(.46,-.148),(0,-.152),(-.46,-.148),(-.515,-.10),(-.52,0),(-.515,.10))]; trim(g,B,pf,fr,.012,'chrome',CHR,off=.003,n=36)
    e=([(-.70,.34),(0,.33),(.70,.34)],[(-.78,.55),(0,.56),(.78,.55)],[(-.70,.34),(-.75,.44),(-.78,.55)],[(.70,.34),(.75,.44),(.78,.55)]); patch(g,B,pf,e,16,4,.009,'plastic','#17181a')
    p,n=B.hit(*pf(0,.5)); g.box(.32,.012,.16,(0,p[1]-.014,.50),m='plastic',c=RUB,b=.004); g.quad(.30,.15,ART('plate'),(0,p[1]-.0215,.50)); p,n=B.hit(*pb(0,.95)); g.box(.36,.02,.17,(0,p[1]+.006,.95),m='plastic',c=RUB,b=.004); g.quad(.30,.15,ART('plate2'),(0,p[1]+.0175,.95),(90,0,180))
