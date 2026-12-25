# ruff: noqa: B007, B020, F821 (a part of shot.py: runs there with exec and shares its names; short number formats and loops stay as they are)
# ---- the towers of the farther Strip, west and downtown at their true height (the scan stops 150 m up), each with its own glass, floors and top
def turnlist(p):
    c=np.array(p.exterior.coords)[:-1]; return c if p.exterior.is_ccw else c[::-1]
def soften(c,limit=38,n=3):
    """a curved wall came as a few straight pieces: round every gentle corner off"""
    out=[]; N=len(c)
    for i in range(N):
        a,b,d=c[i-1],c[i],c[(i+1)%N]; u,w=b-a,d-b; lu,lw=np.hypot(*u),np.hypot(*w); ang=abs(math.degrees(math.atan2(u[0]*w[1]-u[1]*w[0],u@w)))
        if 2<ang<limit and lu>9 and lw>9:
            p,q=b-u*.5,b+w*.5
            for k in range(n+1): f=(k+.5)/(n+1); out.append((1-f)**2*p+2*f*(1-f)*b+f*f*q)
        else: out.append(b)
    return np.array(out)
def grown(c,d):
    """the same ring moved outward by d, corner for corner"""
    a=np.roll(c,1,0); b=np.roll(c,-1,0); n1=c-a; n1=np.c_[n1[:,1],-n1[:,0]]/np.maximum(np.hypot(*n1.T),1e-6)[:,None]; n2=b-c; n2=np.c_[n2[:,1],-n2[:,0]]/np.maximum(np.hypot(*n2.T),1e-6)[:,None]
    m=n1+n2; k=np.maximum((m*m).sum(1),.5); return c+m*(2*d/k)[:,None]
TV=[];TF=[];TU=[];TM=[];TA=[[],[],[],[]]; NOPANE=(.4,.32,0,0)
def tface(pts,uv,mi,wall,glass=(0,0,0),q1=NOPANE,q2=(0,0,0,0)):
    n=len(TV); TV.extend(pts); TF.append(tuple(range(n,n+len(pts)))); TU.extend(uv); TM.append(mi)
    for a,v in zip(TA,((*wall,1),(*glass,1),q1,q2), strict=False): a.append(v)
def cap(c,z,wall,mi=1):
    p=shapely.Polygon(c).buffer(0)
    for q in shapely.constrained_delaunay_triangles(p).geoms:
        k=list(q.exterior.coords)[:3]; k=k if q.exterior.is_ccw else k[::-1]; tface([(x,y,z) for x,y,*_ in k],[(x,y) for x,y,*_ in k],mi,wall)
def band(c,d,z0,z1,g,wall,under=True,mi=0):
    """a ring round the building that stands d metres proud of it: floor edge, sun blade, cornice"""
    o=grown(c,d); N=len(c)
    for i in range(N):
        j=(i+1)%N; a,b,e,f=o[i],o[j],c[i],c[j]; w=np.hypot(*(b-a))
        tface([(*a,z0),(*b,z0),(*b,z1),(*a,z1)],[(0,z0-g),(w,z0-g),(w,z1-g),(0,z1-g)],mi,wall); tface([(*a,z1),(*b,z1),(*f,z1),(*e,z1)],[(0,z1-g)]*4,mi,wall)
        if under: tface([(*e,z0),(*f,z0),(*b,z0),(*a,z0)],[(0,z0-g)]*4,mi,wall)
def shell(c,z0,z1,g,st,seed,topz=None,mi=0,slant=(0,0)):
    u=0; N=len(c); wall,glass=srgb(st['wall']),srgb(st['glass']); q1=(st['bay']/10,st['storey']/10,st.get('fw',.96),st.get('fh',.86)); q2=(st['lit'],st['metal'],seed,st.get('kind',0))
    for i in range(N):
        a,b=c[i],c[(i+1)%N]; d=np.hypot(*(b-a)); k=max(1,round(d/st['bay']))*st['bay']; za,zb=(topz(*a),topz(*b)) if topz else (z1,z1); s=np.array(slant)*(z1-z0)
        us=k if d>st['bay']*.6 else 0
        if us==0 and st.get('curve'): us=d
        tface([(*a,z0),(*b,z0),(*(b+s),zb),(*(a+s),za)],[(u,z0-g),(u+us,z0-g),(u+us,zb-g),(u,za-g)],mi,wall,glass,q1,q2); u+=us if st.get('curve') else us+st['bay']*7
def tower(key,**o):
    st={**dict(wall=0xcfc6b6,glass=0x2f3b42,bay=4,storey=3.4,lit=.34,metal=.4,fin=.30,finh=.30,fins=1,pier=0,fw=.96,fh=.86,relief='glass',top=2.5,plant=.4),**o}; b=BY[key]; ol=b['outline']; p=shapely.Polygon([(b['x']+ol[i],b['y']+ol[i+1]) for i in range(0,len(ol),2)]).buffer(0)
    if p.geom_type!='Polygon': p=max(p.geoms,key=lambda q:q.area)
    # g: it stands on the ground of the scan, or its shop windows float
    c=turnlist(p); c=soften(c) if st.get('curve') else c; g=min(float(b['ground']),*(gz(*q)+.05 for q in c[::max(1,len(c)//12)])); h=float(st.get('h',b['height'])); seed=(sum(ord(q)*(i*7+13) for i,q in enumerate(key))%997)/997; wall=srgb(st['wall']); fin=srgb(st.get('finc',st['wall'])); dist=math.hypot(b['x']-P['x'],b['y']-P['y']); close=dist<4200; math.hypot(b['x']-P['x'],b['y']-P['y'])
    slant=st.get('lean',(0,0)); drop=st.get('drop'); base=g-6; roof=g+h
    topz=None
    if drop: ax=math.radians(drop[0]); q=c@np.array([math.sin(ax),math.cos(ax)]); lo,hi=q.min(),q.max(); topz=lambda x,y:roof-drop[1]*max(0,((x*math.sin(ax)+y*math.cos(ax)-lo)/(hi-lo)-.35)/.65)**1.4
    tz=[topz(*a) if topz else roof for a in c]
    if st['relief']=='grid' and close: st2={**st,'fw':.97,'fh':.97}
    elif st['relief']=='glass' and close: st2={**st,'fw':.965,'fh':.90}
    else: st2=st
    crown=st.get('crown',0); body=roof-crown
    shell(c,base,body if crown else roof,g,st2,seed,topz,0,slant); TOWERS[key]=dict(ring=c,ground=g,roof=roof,seed=seed,slant=slant)
    if topz: 
        for tri in shapely.constrained_delaunay_triangles(shapely.Polygon(c)).geoms: k=list(tri.exterior.coords)[:3]; k=k if tri.exterior.is_ccw else k[::-1]; tface([(x,y,topz(x,y)) for x,y,*_ in k],[(x,y) for x,y,*_ in k],1,wall)
    else: cap(c+np.array(slant)*(roof-base),body,wall)
    if not crown and not topz: band(c+np.array(slant)*(roof-base),.35,roof-st['top'],roof+1.0,g,fin)          # parapet
    n=int((body-g)/st['storey'])
    if close and st['fins']:
        for k in range(2,n,st['fins']):
            z=g+k*st['storey']; s=np.array(slant)*(z-base); hh=st['storey']*(1-st['fh']) if st['relief']=='grid' else st['finh']; d=st.get('proud',.42) if st['relief']=='grid' else st['fin']
            if topz and z>min(tz)-1:
                for i in range(len(c)):
                    if min(tz[i],tz[(i+1)%len(c)])>z+.5: a,b_=c[i],c[(i+1)%len(c)]; w=b_-a; nn=np.array([w[1],-w[0]])/max(np.hypot(*w),.01)*d; tface([(*(a+nn),z-hh/2),(*(b_+nn),z-hh/2),(*(b_+nn),z+hh/2),(*(a+nn),z+hh/2)],[(0,z-g)]*4,0,fin)
            else: band(c+s,d,z-hh/2,z+hh/2,g,fin)
    if close and (st['pier'] or st['relief']=='grid'):
        w=st['pier'] or st['bay']*(1-st['fw']); d=st.get('proud',.42)+.14; every=st.get('every',1)
        for i in range(len(c)):
            a,b_=c[i],c[(i+1)%len(c)]; e=b_-a; L=np.hypot(*e)
            if L<st['bay']*.8: continue
            m=max(1,round(L/st['bay'])); t_=e/L; nn=np.array([t_[1],-t_[0]])
            for k in range(0,m+1,every):
                q=a+e*k/m; l,r=q-t_*w/2,q+t_*w/2; z1=(topz(*q) if topz else body)
                tface([(*(l+nn*d),base),(*(r+nn*d),base),(*(r+nn*d),z1),(*(l+nn*d),z1)],[(0,base-g),(0,base-g),(0,z1-g),(0,z1-g)],0,wall)
                tface([(*l,base),(*(l+nn*d),base),(*(l+nn*d),z1),(*l,z1)],[(0,base-g),(0,base-g),(0,z1-g),(0,z1-g)],0,wall); tface([(*(r+nn*d),base),(*r,base),(*r,z1),(*(r+nn*d),z1)],[(0,base-g),(0,base-g),(0,z1-g),(0,z1-g)],0,wall)
    if st['plant'] and not crown and not topz:
        q=shapely.Polygon(c).buffer(-math.sqrt(shapely.Polygon(c).area)*.10)
        for q in getattr(q,'geoms',[q]):
            if q.area>60: r=turnlist(q.simplify(1)); band(r*1.0,.01,roof-1,roof+4.2,g,tuple(v*.7 for v in wall)); cap(r,roof+4.2,(.25,.24,.23))
    k=st.get('form')
    if k=='mansard':       # steep slate roof with dormers
        r1=grown(c,-4.6); band(c,.9,body-1.2,body+.5,g,wall); sl=srgb(st['slate']); N=len(c)
        for i in range(N): j=(i+1)%N; tface([(*c[i],body+.5),(*c[j],body+.5),(*r1[j],roof),(*r1[i],roof)],[(0,body-g),(1,body-g),(1,h-2),(0,h-2)],0,sl)
        cap(r1,roof,sl); band(r1,.3,roof-.4,roof+.5,g,wall)
        for i in range(N):
            e=c[(i+1)%N]-c[i]; L=np.hypot(*e)
            if L<9: continue
            t_=e/L; nn=np.array([t_[1],-t_[0]]); m=int(L/5)
            for q in range(m): o_=c[i]+e*(q+.5)/m-nn*1.0; box_at(o_,t_,nn,2.0,1.3,body+1.5,body+6.5,wall,g)
    if k=='steps':         # crown that draws in by stages
        z=body; r=c
        for j,(inn,f) in enumerate(((0,.4),(3.2,.35),(6.5,.25))):
            r=grown(c,-inn) if inn else c; z1=z+crown*f; shell(r,z,z1,g,{**st,'fh':.6,'fw':.6},seed); band(r,.7,z1-1.0,z1+.3,g,wall); cap(r,z1,wall); z=z1
    if k=='hip':
        r1=grown(c,-7); sl=srgb(st['slate']); N=len(c); band(c,1.0,body-1.5,body+.3,g,wall)
        for i in range(N): j=(i+1)%N; tface([(*c[i],body+.3),(*c[j],body+.3),(*r1[j],roof),(*r1[i],roof)],[(0,body-g)]*4,0,sl)
        cap(r1,roof,sl)
def box_at(o,t_,nn,w,d,z0,z1,wall,g):
    a,b=o-t_*w/2,o+t_*w/2; f=[a+nn*d,b+nn*d,b,a]
    for i in range(4): p,q=f[i],f[(i+1)%4]; tface([(*p,z0),(*q,z0),(*q,z1),(*p,z1)],[(0,z0-g),(1,z0-g),(1,z1-g),(0,z1-g)],0,wall)
    tface([(*q,z1) for q in (f[0],f[1],f[2],f[3])],[(0,z1-g)]*4,0,wall)
TOWERS={}
STYLE=dict(
 waldorf=dict(wall=0xa3b0ae,glass=0x758e8e,finc=0xc9d4d0,fin=.35,metal=.75,pier=.18,every=1,proud=.2),
 veer_west=dict(wall=0xcdb03a,glass=0x7f9698,finc=0xd8d3bd,fin=.9,finh=.14,kind=2,metal=.45,lean=(-.0875,0),lit=.45,plant=0),veer_east=dict(wall=0xcdb03a,glass=0x7f9698,finc=0xd8d3bd,fin=.9,finh=.14,kind=2,metal=.45,lean=(.0875,0),lit=.45,plant=0),
 aria_main=dict(curve=1,wall=0xaab4ba,glass=0x5f7f92,finc=0xd5dde0,fin=.75,finh=.22,metal=.8,plant=0),aria_north=dict(curve=1,wall=0xaab4ba,glass=0x5f7f92,finc=0xd5dde0,fin=.75,finh=.22,metal=.8,plant=0),
 aria_wing_1=dict(curve=1,wall=0xaab4ba,glass=0x5f7f92,finc=0xd5dde0,fin=.75,finh=.22,metal=.8),aria_wing_2=dict(wall=0xaab4ba,glass=0x5f7f92,finc=0xd5dde0,fin=.75,finh=.22,metal=.8),aria_wing_3=dict(curve=1,wall=0xaab4ba,glass=0x5f7f92,finc=0xd5dde0,fin=.75,finh=.22,metal=.8),
 vdara_1=dict(curve=1,wall=0x7b8488,glass=0x59676e,finc=0xdfe3e2,fin=.22,finh=.95,metal=.8,plant=0),vdara_2=dict(curve=1,wall=0x7b8488,glass=0x59676e,finc=0xdfe3e2,fin=.22,finh=.95,metal=.8,plant=0),vdara_3=dict(curve=1,wall=0x7b8488,glass=0x59676e,finc=0xdfe3e2,fin=.22,finh=.95,metal=.8,plant=0),
 cosmo_chelsea=dict(wall=0x66747c,glass=0x26343e,finc=0x8b989c,fin=1.25,finh=.2,metal=.65,lit=.45,pier=.22,proud=1.0,every=2),cosmo_boulevard=dict(wall=0x66747c,glass=0x26343e,finc=0x8b989c,fin=1.25,finh=.2,metal=.65,lit=.45,pier=.22,proud=1.0,every=2),
 elara=dict(wall=0x4f6e84,glass=0x1f4058,finc=0x6d8798,fin=.12,finh=.18,metal=.82,lit=.4),panorama_1=dict(curve=1,wall=0xb9c6ca,glass=0x5b7f8e,finc=0xd5dcdc,fin=.9,finh=.2,metal=.7,lit=.5),panorama_2=dict(curve=1,wall=0xb9c6ca,glass=0x5b7f8e,finc=0xd5dcdc,fin=.9,finh=.2,metal=.7,lit=.5),martin=dict(wall=0xb9c6ca,glass=0x557a8a,finc=0xd5dcdc,fin=.9,finh=.2,metal=.7,lit=.5),
 signature_1=dict(wall=0xe9dfba,glass=0x4c5a50,fin=.7,finh=.5,metal=.4),signature_2=dict(wall=0xe9dfba,glass=0x4c5a50,fin=.7,finh=.5,metal=.4),signature_3=dict(wall=0xe9dfba,glass=0x4c5a50,fin=.7,finh=.5,metal=.4),
 planet_hollywood=dict(relief='grid',wall=0xd3c2a8,glass=0x3e4a50,fw=.62,fh=.58,metal=.3,storey=3.1),planet_hollywood_s=dict(relief='grid',wall=0xd3c2a8,glass=0x3e4a50,fw=.62,fh=.58,metal=.3,storey=3.1),planet_hollywood_n=dict(relief='grid',wall=0xd3c2a8,glass=0x3e4a50,fw=.62,fh=.58,metal=.3,storey=3.1),
 grand_chateau=dict(relief='grid',wall=0xd6c3a3,glass=0x44545c,fw=.6,fh=.55,metal=.3),polo_towers=dict(relief='grid',wall=0xd6c9b0,glass=0x44545c,fw=.6,fh=.55,metal=.3),
 paris=dict(relief='grid',wall=0xe0cda8,glass=0x3b454b,bay=3.6,storey=3.1,fw=.46,fh=.66,metal=.2,crown=11,form='mansard',slate=0x4f6b78),versailles=dict(relief='grid',wall=0xe0cda8,glass=0x3b454b,bay=3.6,storey=3.1,fw=.46,fh=.66,metal=.2,crown=9,form='mansard',slate=0x4f6b78),
 bellagio=dict(h=122,curve=1,relief='grid',wall=0xead8b2,glass=0x4a5358,bay=4.2,storey=6.6,fw=.52,fh=.74,metal=.25,crown=6,form='hip',slate=0xa86a54),bellagio_spa=dict(relief='grid',wall=0xead8b2,glass=0x4a5358,bay=4.2,storey=6.6,fw=.52,fh=.74,metal=.25,crown=6,form='hip',slate=0xa86a54),
 caesars_augustus=dict(relief='grid',wall=0xefeae0,glass=0x50626c,bay=5.2,storey=3.2,fw=.58,fh=.74,proud=.9,metal=.35),caesars_octavius=dict(relief='grid',wall=0xefeae0,glass=0x50626c,bay=5.2,storey=3.2,fw=.58,fh=.74,proud=.9,metal=.35),caesars_palace=dict(relief='grid',wall=0xefeae0,glass=0x50626c,bay=5.2,storey=3.2,fw=.58,fh=.74,proud=.9,metal=.35),caesars_forum_tower=dict(relief='grid',wall=0xefeae0,glass=0x50626c,bay=5.2,storey=3.2,fw=.58,fh=.74,proud=.7,metal=.35),
 flamingo_1=dict(wall=0xc9aca4,glass=0x6a5560,fin=.4,finh=.8,metal=.5),flamingo_2=dict(wall=0xc9aca4,glass=0x6a5560,fin=.4,finh=.8,metal=.5),linq=dict(relief='grid',wall=0xdedddA,glass=0x46565e,fw=.7,fh=.55),harrahs_1=dict(relief='grid',wall=0xd2bf9f,glass=0x46565e,fw=.62,fh=.56),harrahs_2=dict(relief='grid',wall=0xd2bf9f,glass=0x46565e,fw=.62,fh=.56),horseshoe=dict(relief='grid',wall=0xd2cabd,glass=0x46565e,fw=.66,fh=.5),
 venetian=dict(relief='grid',wall=0xdfcaa4,glass=0x434e54,bay=3.7,storey=3.5,fw=.48,fh=.66,metal=.25,crown=6,form='hip',slate=0xa96a4e),venezia=dict(relief='grid',wall=0xdfcaa4,glass=0x434e54,bay=3.7,storey=3.3,fw=.48,fh=.62,metal=.25,crown=5,form='hip',slate=0xa96a4e),palazzo=dict(relief='grid',wall=0xdcc8a2,glass=0x434e54,bay=3.7,storey=3.6,fw=.5,fh=.66,metal=.25,crown=22,form='steps'),
 hard_rock_tower=dict(wall=0xdcd6cb,glass=0x3f74ad,fin=.2,finh=.3,metal=.8,lit=.04,kind=3),treasure_island=dict(relief='grid',wall=0xd9a88a,glass=0x51453f,bay=3.7,storey=3.1,fw=.5,fh=.56,metal=.2,crown=7,form='hip',slate=0xb8876a),
 trump=dict(wall=0xe0b04a,glass=0xd9a035,finc=0xc9952f,fin=.12,finh=.14,metal=.94,lit=.2),wynn=dict(curve=1,wall=0x9a6a44,glass=0x7a4a2c,finc=0xd9c3a2,fin=.2,finh=.62,metal=.9,lit=.3,storey=3.9,drop=(171,17),plant=0),encore=dict(curve=1,wall=0x9a6a44,glass=0x7a4a2c,finc=0xd6c09f,fin=.2,finh=.62,metal=.9,lit=.3,storey=3.9,drop=(127,15),plant=0),
 resorts_world=dict(curve=1,wall=0xc99a5a,glass=0x8e221d,finc=0x5d2a28,fin=.15,finh=.35,metal=.82,lit=.3,kind=1),fontainebleau=dict(curve=1,wall=0x7d97ae,glass=0x2f5f8e,finc=0xb9c8d4,fin=.1,finh=.16,metal=.9,lit=.32,top=5),
 sky_las_vegas=dict(wall=0xb9c6cc,glass=0x55808f,finc=0xd0d8da,fin=.8,finh=.2,metal=.7,lit=.5),allure=dict(curve=1,wall=0xe6e3da,glass=0x5f8c98,finc=0xe6e3da,fin=.8,finh=.3,metal=.65,lit=.5),hgv_boulevard=dict(relief='grid',wall=0xe2d2b2,glass=0x465259,fw=.55,fh=.55),
 circus_west=dict(relief='grid',wall=0xead9d2,glass=0x566068,fw=.6,fh=.5),circus_skyrise=dict(relief='grid',wall=0xead9d2,glass=0x566068,fw=.6,fh=.5),westgate=dict(relief='grid',wall=0xece7dc,glass=0x4e5c64,fw=.66,fh=.52),sahara=dict(relief='grid',wall=0xe6e2d8,glass=0x4e5c64,fw=.6,fh=.5),springhill=dict(relief='grid',wall=0xd8c7a6,glass=0x4e5c64,fw=.55,fh=.5),strat_hotel=dict(relief='grid',wall=0xe2ddd2,glass=0x4e5c64,fw=.6,fh=.5),
 **{k:dict(relief='grid',wall=0xdac6a4,glass=0x55676f,fw=.72,fh=.62,lit=.5,metal=.4,crown=13,form='steps') for k in('turnberry_1','turnberry_2','turnberry_3','turnberry_4')},**{k:dict(wall=0xd9ccb2,glass=0x5a7884,finc=0xe2d8c2,fin=.9,finh=.35,metal=.5,lit=.5) for k in('turnberry_w','turnberry_e')},
 rio_masquerade=dict(curve=1,wall=0x2f5f9f,glass=0x9a2c3c,finc=0x54303f,fin=.12,finh=.3,metal=.85,lit=.3,kind=1),rio_ipanema=dict(wall=0x2f5f9f,glass=0x7a2f6a,finc=0x54303f,fin=.12,finh=.3,metal=.85,lit=.3,kind=1),
 palms=dict(relief='grid',wall=0xdcd5c6,glass=0x4a5358,fw=.66,fh=.58,lit=.3),palms_fantasy=dict(relief='grid',wall=0xdcd5c6,glass=0x4a5358,fw=.66,fh=.58,lit=.3),palms_place=dict(wall=0xaebac0,glass=0x5e7884,finc=0xcfd6d8,fin=.8,finh=.25,metal=.7,lit=.45),orleans=dict(relief='grid',wall=0xe0cfae,glass=0x4e5c64,fw=.6,fh=.5,crown=6,form='hip',slate=0x4f7f74),gold_coast=dict(relief='grid',wall=0xe6dcc6,glass=0x4e5c64,fw=.6,fh=.5),
 circa=dict(wall=0x454b54,glass=0x1c232b,finc=0x6b7480,fin=.55,finh=.18,metal=.7,lit=.34),plaza_north=dict(relief='grid',wall=0xece4d4,glass=0x4a5054,fw=.7,fh=.5),plaza_south=dict(relief='grid',wall=0xece4d4,glass=0x4a5054,fw=.7,fh=.5),golden_nugget_rush=dict(relief='grid',wall=0xefe8da,glass=0xb08a3a,fw=.7,fh=.5,metal=.8),golden_nugget=dict(relief='grid',wall=0xefe8da,glass=0xb08a3a,fw=.7,fh=.5,metal=.8),
 the_d=dict(relief='grid',wall=0xd8d2c8,glass=0x46525a,fw=.62,fh=.5),fremont=dict(relief='grid',wall=0xd9cdb8,glass=0x46525a,fw=.6,fh=.5),four_queens_1=dict(relief='grid',wall=0xdccbb0,glass=0x46525a,fw=.6,fh=.5),four_queens_2=dict(relief='grid',wall=0xdccbb0,glass=0x46525a,fw=.6,fh=.5),binions=dict(relief='grid',wall=0xe2d9c8,glass=0x46525a,fw=.66,fh=.5),downtown_grand=dict(relief='grid',wall=0xcfc7ba,glass=0x46525a),downtown_grand_2=dict(relief='grid',wall=0xcfc7ba,glass=0x46525a),california_1=dict(relief='grid',wall=0xd8cbb2,glass=0x46525a,fw=.6,fh=.5),california_2=dict(relief='grid',wall=0xd8cbb2,glass=0x46525a,fw=.6,fh=.5),main_street_station=dict(relief='grid',wall=0xa8664c,glass=0x46525a,fw=.5,fh=.5),
 ogden=dict(wall=0xc8c4ba,glass=0x4e6a78,fin=.7,finh=.4,lit=.5),juhl=dict(wall=0xb8b4aa,glass=0x4e6a78,fin=.7,finh=.4,lit=.5),newport=dict(wall=0xc9c0ae,glass=0x4e6a78,fin=.7,finh=.4,lit=.5),soho=dict(wall=0xb0a796,glass=0x4e6a78,fin=.7,finh=.4,lit=.5),city_hall=dict(wall=0x9fb0ba,glass=0x4e7488,metal=.8),bofa=dict(wall=0xa8937a,glass=0x3e4a50,metal=.6),
 virgin_1=dict(relief='grid',wall=0xe0dcd2,glass=0x46525a),virgin_2=dict(relief='grid',wall=0xe0dcd2,glass=0x46525a),westin=dict(relief='grid',wall=0xd9c8a8,glass=0x46525a),wells_fargo=dict(wall=0x7e8a92,glass=0x3e4e58,metal=.8),south_point=dict(relief='grid',wall=0xd9c49a,glass=0x5a5040,fw=.66,fh=.55,crown=5,form='hip',slate=0xa86a54))
def sink(objs,polys,above=-1e9):
    """take the scan's own stumps out from under the towers: their corners go down, out of every ray's way"""
    for n in objs:
        o=bpy.data.objects.get(n)
        if not o or not polys: continue
        me=o.data; N=len(me.vertices); v=np.empty(N*3,np.float32); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); L=np.empty(len(me.polygons),np.int32); S=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_total',L); me.polygons.foreach_get('loop_start',S)
        vi=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',vi); csum=np.vstack([np.zeros((1,3)),np.cumsum(v[vi],0,dtype=np.float64)]); cen=(csum[S+L]-csum[S])/L[:,None]; hit=np.zeros(len(L),bool)
        for p in polys:
            x0,y0,x1,y1=p.bounds; w=np.where((cen[:,0]>x0)&(cen[:,0]<x1)&(cen[:,1]>y0)&(cen[:,1]<y1))[0]
            if len(w): hit[w[shapely.contains_xy(p,cen[w,0],cen[w,1])]]=True
        f=np.repeat(hit,L); v[vi[f],2]=-900; me.vertices.foreach_set('co',v.ravel()); me.update(); print('sank',n,int(hit.sum()))
gone=[]
for k in STYLE:
    if k in BY: b=BY[k]; ol=b['outline']; gone.append(shapely.Polygon([(b['x']+ol[i],b['y']+ol[i+1]) for i in range(0,len(ol),2)]).buffer(1.6))
for k,r in (('sphere',84),('eiffel',36),('strat',34),('high_roller',30)): b=BY[k]; gone.append(shapely.Point(b['x'],b['y']).buffer(r))
gone.append(shapely.Point(BY['paris_balloon']['x'],BY['paris_balloon']['y']).buffer(16)); b=BY['guitar']; gone.append(shapely.box(b['x']-52,b['y']-15,b['x']+52,b['y']+15)); b=BY['campanile']; gone.append(shapely.Point(b['x'],b['y']).buffer(9))
sink(['b_near','b_far','b_valley'],gone)
for k,s in STYLE.items():
    if k in BY and k not in A.get('hide',[]): tower(k,**s)
# ---- their glass. mirror glass tells itself from paint by what stands in it: sky, neighbours, and every pane a hair out of true
m,t,b=mat('facade_far'); uv=t.new('ShaderNodeUVMap',uv_map='m'); u,v,_=xyz(t,uv.outputs[0]); bay,sto,fw,fh=comp(t,'q1'); bay=bay*10; sto=sto*10; lit,met,seed,kind=comp(t,'q2')
cu=u/bay; cv=v/sto; iu=cu.floor(); iv=cv.floor(); fu=cu.fract(); fv=cv.fract(); pane=(((fu-.5).abs()*2)<fw)*(((fv-.52).abs()*2)<fh)*(v>(sto*.95)); mull=(((fu*2).fract()-.5).abs()*2)<.95; pane=pane*mull
cell=t.rand(iu,iv,seed*977); wallc=t.attr('wall','Color'); glassc=t.attr('glass','Color'); geo=t.new('ShaderNodeNewGeometry'); pos=geo.outputs['Position']
k1=((kind-1).abs()<.5)*(((iv/6+seed).fract())<.34); k2=((kind-2).abs()<.5)*(t.rand((iu*.5).floor(),iv,5)<.42); k3=((kind-3).abs()<.5)*(t.noise(pos,.02,2)<.5)
gc=t.mix((k1+k2).clamp(),glassc,t.mul(wallc,1.0)); gc=t.mix(k3,gc,srgb(0xc9973c)); gc=t.mul(gc,cell*.30+.85)
wc=t.mul(wallc,t.noise(pos,.06,3)*.24+.86); blind=(t.rand(iu,iv,seed*977+7)<.30)*(1-met)*(((fv-.52)/fh+.5)>t.rand(iu,iv,55))
gc=t.mix(blind*.5,gc,(.42,.40,.35)); spandrel=(fv<.17)*met; gc=t.mul(gc,1-spandrel*.35)
t.set(b.inputs['Base Color'],t.mix(pane,wc,gc)); t.set(b.inputs['Roughness'],pane*(-.68+cell*.05)+.78); t.set(b.inputs['Metallic'],pane*met*(1-blind)); b.inputs['Specular IOR Level'].default_value=.6
nv=vadd(t,t.rand(iu,iv,seed*977+1,'Color'),(-.5,-.5,-.5)); wav=t.new('ShaderNodeTexNoise'); t.set(wav.inputs['Vector'],pos); wav.inputs['Scale'].default_value=.35; wv=vadd(t,E(t,wav.outputs['Color']),(-.5,-.5,-.5)); t.set(b.inputs['Normal'],vadd(t,vadd(t,t.mul(nv,pane*.016),t.mul(wv,pane*.012)),E(t,geo.outputs['Normal'])))
FARGLASS=m; m,t,b=mat('roof_far'); b.inputs['Base Color'].default_value=(.36,.34,.31,1); b.inputs['Roughness'].default_value=.9; geo=t.new('ShaderNodeNewGeometry'); t.set(b.inputs['Base Color'],t.mul(t.mix(.5,(.42,.40,.36),t.attr('wall','Color')),t.noise(geo.outputs['Position'],.15)*.6+.5)); FARROOF=m
light_wall(FARGLASS); light_ground(FARROOF)
for m in(FARGLASS,FARROOF): m.cycles.emission_sampling='NONE'
me=bpy.data.meshes.new('towers'); me.from_pydata(TV,[],TF); ul=me.uv_layers.new(name='m'); ul.data.foreach_set('uv',np.array(TU,np.float32).ravel()); me.polygons.foreach_set('material_index',TM)
for n_,a_ in zip(('wall','glass','q1','q2'),TA, strict=False): at_=me.attributes.new(n_,'FLOAT_COLOR','FACE'); at_.data.foreach_set('color',np.array(a_,np.float32).ravel())
dress(me,False); me.materials.append(FARGLASS); me.materials.append(FARROOF); sc.collection.objects.link(bpy.data.objects.new('towers',me)); print('towers',len(TF),'faces %.0fs'%(time.time()-t0))
