# ruff: noqa: B007, B023, F821, UP031 (a part of build.py: runs there with exec and shares its names; helpers made in a loop are called in the same turn; short number formats and loops stay as they are)
# ---- the two gold towers, Mandalay Bay and W: mirror glass from pier to pier, stone piers that stop short of a slim fin, a light in each,
# a tall stone order at the foot and a plain pale band for the name. Heights from the ledges the laser caught on the facade.
GT=dict(glass=0xcca766,metal=.97,lit=.03,blind=.6,mull=0,frame=0x2e2417); STONE=0xb3a898; PALE=0xdcd6c9; BRONZE=0x35291a; LEDC=0xf6e6b4; AMB=0xffa42e
def mirrored(r,v0,ns,sh,pitch=1.24,room=4):
    """Glass skin: every storey a tall pane over a low one, thin dark bars, no wall to be seen."""
    n=max(1,round(r.L/pitch)); w=r.L/n; j=A_(ns); q=max(1,round(n/room)); e=np.round(np.linspace(0,n,q+1)).astype(int); 
    for a,b in zip(e[:-1],e[1:], strict=False):
        glaze(r,a*w,b*w,v0+j*sh+.62,v0+(j+1)*sh,0,GT,npane=int(b-a)); glaze(r,a*w,b*w,v0+j*sh,v0+j*sh+.62,0,{**GT,'lit':0.},npane=int(b-a))
    i=A_(1,n); r.bar(i*w-.03,i*w+.03,v0,v0+ns*sh,0,.07,METAL,BRONZE,(.4,.5,0,0),top=False,under=False)
    for o,h in((0,.11),(.62,.06)): r.bar(0,r.L,v0+j*sh+o-h/2,v0+j*sh+o+h/2,0,.08,METAL,BRONZE,(.4,.5,0,0),ends=False)
def pier(g,x,y,n,z0,zw,zt,base,led_=1.,w=2.25):
    """One pier: a stone box to zw, above it only the slim fin to zt, the light line down the middle of both."""
    t=np.array([-n[1],n[0]]); c=np.array([x,y]); B=lambda q,a,b:Polygon([tuple(c+t*q/2+n*a),tuple(c-t*q/2+n*a),tuple(c-t*q/2+n*b),tuple(c+t*q/2+n*b)])
    block(g,shapely.geometry.polygon.orient(B(.95,-.2,.42)),z0,zt,STONE,base=base,flood=.05); [block(g,shapely.geometry.polygon.orient(affinity.translate(B(w/2-.13,-.2,.86),*(t*s*(w/4+.065)))),z0,zw,STONE,base=base,flood=.26) for s in(-1,1)]
    if led_: a,b=c-t*.06+n*.46,c+t*.06+n*.46; r=Run(g,a,b,z0,base); r.front(0,r.L,.4,zt-z0-.3,0,GLOW,LEDC,(led_*2.6,1,0,0))
def pierplan(p,pitch=9.9):
    """Where the piers stand: one at every corner of a curve, evenly along the straights, a little way in from the sharp corners."""
    out=[]; 
    for rr in rings(p):
        d=[np.array(b)-np.array(a) for a,b in rr]; L=[np.hypot(*q) for q in d]; az=[math.atan2(q[1],q[0]) for q in d]; m=len(rr)
        for i,(a,_b) in enumerate(rr):
            bend=abs((az[i]-az[i-1]+math.pi)%(2*math.pi)-math.pi); nx=abs((az[(i+1)%m]-az[i]+math.pi)%(2*math.pi)-math.pi); t=d[i]/L[i]; n=np.array([t[1],-t[0]]); a=np.array(a)
            if bend<.42: t0=d[i-1]/L[i-1]; nn=n+np.array([t0[1],-t0[0]]); out.append((*a,nn/np.hypot(*nn)))
            s0=0 if bend<.42 else (2.6 if L[i]>16 else 1.3); s1=L[i]-(0 if nx<.42 else (2.6 if L[i]>16 else 1.3))
            if L[i]<8.5 and bend>=.42 and nx>=.42: continue                  # the chamfers are glass from edge to edge
            k=max(1,round((s1-s0)/pitch)); out+=[(*(a+t*s),n) for s in np.linspace(s0,s1,k+1)[(1 if s0==0 else 0):(k if s1>L[i]-.1 else k+1)]]
    return out
def goldtower(name,p,z0,zdeck,zl,zw,zc,zb,ztop,base,piers=True):
    """z0 ground, zdeck roof of the casino, zl foot of the glass, zw top of the stone piers, zc the dark ledge, zb foot of the name band, ztop."""
    g=G('b_'+name); PP=pierplan(p); sh=2.852
    # foot: stone below the deck, then one tall order of windows lit amber, a gilt grille over each
    walls(g,p,z0,base,lambda r:punched(r,0,2,dict(wall=STONE,trim=PALE,glass=0x30291d,bay=4.95,storey=(zdeck-z0)/2,fw=.5,fh=.6,sill=.2,deep=.4,metal=.3,lit=.5,npane=2,ledge=0)))
    q=p.buffer(-.5,join_style=2); H=zl-zdeck; walls(g,q,zdeck,base,lambda r:(glaze(r,0,r.L,.5,H-3.4,-.1,dict(glass=0x2b2419,metal=.35,lit=.1,blind=0.,mull=.09,frame=BRONZE),npane=max(1,round(r.L/1.6)),vs=.36),led(r,0,r.L,.9,H-3.9,-.07,0xffb469,.05,1.),r.bar(A_(1,max(2,round(r.L/1.6)))*r.L/max(1,round(r.L/1.6))-.06,A_(1,max(2,round(r.L/1.6)))*r.L/max(1,round(r.L/1.6))+.06,.5,H-3.4,-.1,.02,METAL,BRONZE,(.4,.5,0,0)) if r.L>3.3 else None,r.bar(0,r.L,2.6,2.75,-.1,.02,METAL,BRONZE,(.4,.5,0,0)),r.front(0,r.L,-.2,.5,0,WALL,hexc(STONE)),r.front(0,r.L,H-3.4,H,0,WALL,hexc(STONE))))
    for a,b in edges(p):
        r=Run(g,a,b,zdeck,base); r.bar(0,r.L,H-.75,H+.05,-.5,.35,WALL,(*hexc(PALE),.05),ends=False); r.bar(0,r.L,H-3.5,H-3.1,-.5,.12,WALL,(*hexc(PALE),.05),ends=False)
    for x,y,n in PP:           # the stone order, a lamp at the foot of each pier
        t=np.array([-n[1],n[0]]); c=np.array([x,y]); B=lambda q,b:shapely.geometry.polygon.orient(Polygon([tuple(c+t*q/2-n*.6),tuple(c-t*q/2-n*.6),tuple(c-t*q/2+n*b),tuple(c+t*q/2+n*b)])); block(g,B(2.7,.75),zdeck-.5,zl-3.2,STONE,base=base); block(g,B(3.,.95),zdeck-.5,zdeck+1.1,PALE,base=base); block(g,B(3.,.95),zl-4.3,zl-3.4,PALE,base=base)
        hh=np.linspace(0,1,27)**1.5*8.2          # the lamp's fan on the stone: fine steps, soft to both sides
        for h0,h1 in zip(hh[:-1],hh[1:], strict=False):
            hm=(h0+h1)/2; e=4.2*math.exp(-hm*1.15)+.42*math.exp(-hm*.33)*(1-hm/8.4); w_=.45+1.75*(1-math.exp(-hm*.55)); o_=.97 if h1<1. else .77
            for q0,q1,f_ in((-1,-.72,.16),(-.72,-.4,.52),(-.4,.4,1.),(.4,.72,.52),(.72,1,.16)): a,b=c+t*w_/2*q0+n*o_,c+t*w_/2*q1+n*o_; r=Run(g,a,b,zdeck+1.1,base); r.front(0,r.L,h0,h1,0,GLOW,AMB,(max(e*f_,.02),2,0,0))
    for w_,a_,b_,z_,*_r in CN['solids']:      # the lamps' warm pool, only where there is a roof to fall on
        if not zdeck-9<z_+b_<zdeck+.4: continue
        P_=shapely.from_wkb(w_)
        if P_.distance(p)>18: continue
        up=[shapely.from_wkb(o_[0]) for o_ in CN['solids'] if o_[1]>=b_-.05 and o_[3]+o_[2]>z_+b_+.5 and shapely.from_wkb(o_[0]).intersects(P_)]; P_=P_.difference(unary_union(up)) if up else P_
        for d_,f_ in((2.,.42),(5.,.24),(10.,.10),(18.,.04)): q_=P_.intersection(p.buffer(d_).difference(p)); q_.area>1 and cap(g,unary_union([v for v in getattr(q_,'geoms',[q_]) if v.geom_type=='Polygon']),z_+b_+.08-d_*.003,WALL,(*hexc(0xc9b59a),f_))
    pts=[np.array(q[:2]) for q in PP]
    for a,b in edges(p):       # the grilles between the piers
        r=Run(g,a,b,zdeck,base); u=sorted([(q-r.a)@r.t for q in pts if abs((q-r.a)@r.n)<.6 and -.5<(q-r.a)@r.t<r.L+.5]); u=[0.]+u+[r.L] if not u or u[0]>3 else u+([r.L] if r.L-u[-1]>3 else [])
        for u0,u1 in zip(u[:-1],u[1:], strict=False):
            if u1-u0<4: continue
            s0,s1=u0+1.7,u1-1.7; m=max(2,round((s1-s0)/.95)); w=(s1-s0)/m; led(r,s0,s1,H-2.6,H-1.35,.14,0xffc23a,1.,1.); i=A_(m+1); r.bar(s0+i*w-.05,s0+i*w+.05,H-2.7,H-1.25,.1,.24,METAL,BRONZE,(.4,.5,0,0)); P0=np.concatenate([r.pt(s0+i[:-1]*w,H-2.6,.2),r.pt(s0+i[:-1]*w,H-1.35,.2)]); P1=np.concatenate([r.pt(s0+i[1:]*w,H-1.35,.2),r.pt(s0+i[1:]*w,H-2.6,.2)]); rod(g,P0,P1,.09,BRONZE)
    ns=round((zc-zl)/sh); walls(g,p,zl,base,lambda r:mirrored(r,0,ns,(zc-zl)/ns)); [pier(g,x,y,n,zl-.1,zw,zc-.1,base) for x,y,n in PP] if piers else None
    for a,b in edges(p): r=Run(g,a,b,zc,base); r.bar(0,r.L,-.3,.35,0,.6,METAL,BRONZE,(.5,.4,0,0),ends=False)
    k=round((zb-zc-1.8)/4.2); walls(g,p,zc+.35,base,lambda r:mirrored(r,0,k+1,(zb-zc-.35)/(k+1))); cap(g,p,zb,WALL,PALE)
    q=p.buffer(.28,join_style=2)
    for a,b in edges(q): r=Run(g,a,b,zb,base); r.front(0,r.L,0,ztop-zb,0,WALL,(*hexc(PALE),.05)); r.flat(0,r.L,-.6,0,0,WALL,(*hexc(PALE),0),False); u=A_(1,max(2,round(r.L/4.95)))*4.95; u=u[u<r.L-.5]; len(u) and r.bar(u-.02,u+.02,0,ztop-zb,0,.02,WALL,0x9a948a,top=False,under=False)
    finish_roof(g,q,ztop-1.6,1.6,PALE,base,.03); kit(g,q,ztop-1.6,26,5); return q
ZB=-2.; hub=(-28.6,30.); MB=unary_union([wingbox(*hub,math.radians(b),L,22,5.6) for b,L in((0,108.5),(118,97.),(242,97.))]).buffer(41,quad_segs=5).buffer(-41,quad_segs=5).buffer(0); MB=clean(MB,.12)
MBC=goldtower('mandalay_tower',MB,-2,14.5,30.4,109.6,121.2,132.4,144.2,ZB); zone(MB,13)
W_P=clean(outline('w_tower'),.4); wz=3.4; ce=W_P.buffer(-4).buffer(4,quad_segs=4); WP_=clean(ce,.15); WC=goldtower('w_tower',WP_,0,13.4,27.6,118.2,129.7,141.6,153.3,.8); zone(W_P,13)
def longest(p,face,minl=20,near=None):
    """The wall of p that looks most nearly along the compass bearing `face`."""
    v=(math.sin(math.radians(face)),math.cos(math.radians(face))); best=None
    for a,b in edges(p):
        L=math.hypot(b[0]-a[0],b[1]-a[1]); n=((b[1]-a[1])/L,-(b[0]-a[0])/L); s=n[0]*v[0]+n[1]*v[1]
        if s>.8 and L>minl:
            q=L*s*(1 if near is None else math.exp(-math.hypot((a[0]+b[0])/2-near[0],(a[1]+b[1])/2-near[1])/40))
            if best is None or q>best[0]: best=(q,a,b)
    return best and best[1:]
# the name: once on each wing, on the side that is clockwise of it; dark channel letters set out from the band, white bulbs by night
for f,nr in((90,(-18,110)),(208,(20,-15)),(332,(-85,15))):
    e=longest(MBC,f,20,nr)
    if e:
        kw=dict(font='serif',width=57,stretch=1.13); d_=np.array(e[1])-np.array(e[0]); d_=d_/np.hypot(*d_)*2.; e=[np.array(q)+d_*(1 if f==90 else (1 if f==332 else -1)) for q in e]
        sign('MANDALAY BAY',*e,135.3,6.3,0xb3a37f,0x000000,0.,o=.55,deep=.8,**kw).name='b_mandalay_tower.back%d'%f; sign('MANDALAY BAY',*e,135.42,6.05,0x2a241d,0xffe9cf,5.,o=1.0,deep=.12,**kw).name='b_mandalay_tower.sign%d'%f
# the terrace under the band where the two north wings meet: five openings with lattice heads, amber lamps between
for a,b in edges(MBC):
    r=Run(G('b_mandalay_tower'),a,b,132.4,ZB); m=(np.array(a)+np.array(b))/2; brg=math.degrees(math.atan2(r.n[0],r.n[1]))%360
    if 272<brg<331 and r.L<16 and np.hypot(*(m-hub))<48:
        w=r.L; g=G('b_mandalay_tower'); r.front(.5,w-.5,.1,3.4,.03,PANE,hexc(0x14130f),(.1,.5,1.,.1),(.4,.33,.3,0),np.array([[(0,0),(w-1,0),(w-1,3.3),(0,3.3)]])); r.front(.5,w-.5,3.8,5.6,.03,WALL,hexc(0x8f897d)); r.bar(np.array([0,w/2-.1,w-.5]),np.array([.5,w/2+.1,w]),0,5.9,0,.3,WALL,(*hexc(PALE),.12)); r.bar(0,w,3.4,3.8,0,.3,WALL,(*hexc(PALE),.12)); r.bar(0,w,5.6,5.95,0,.3,WALL,(*hexc(PALE),.12))
        for u0,u1 in((.5,w/2-.1),(w/2+.1,w-.5)): rod(g,[r.pt(u0,3.8,.12),r.pt(u0,5.6,.12)],[r.pt(u1,5.6,.12),r.pt(u1,3.8,.12)],.12,PALE,WALL,(.5,.5,0,0))
        for h0,h1,e_ in((.2,.9,9.),(.9,1.8,3.),(1.8,3.2,.8)): led(r,.1,.4,h0,h1,.33,AMB,e_,1.)
for f,nr in((0,(-286,217)),(90,(-212,146)),(270,(-297,180)),(180,(-250,137))):
    e=longest(WC,f,8,nr)
    if e: sign('W',*e,143.6,7.6,0xf4f2ec,0xffffff,4.,'sans',13,.8).name='b_w_tower.sign%d'%f
