# ruff: noqa: B007 (short number formats and loops stay as they are)
"""Every lamp of the valley and the light it throws on the ground -> lamps.npz (lamps, moving cars), glow_near/far/wide.npy (light on the ground)"""
import numpy as np,cv2,json,math,shapely,pyarrow.parquet as pq,pickle
O=(-115.1745,36.0915); KX=111320*math.cos(math.radians(36.1)); KY=110950; rng=np.random.default_rng(3)
#   class: strength, spacing, height
W={'motorway':(1.5,60,14),'trunk':(1.4,50,12),'primary':(1.35,42,11),'secondary':(1.1,45,10),'tertiary':(.8,50,9),'residential':(.3,60,7),'living_street':(.3,60,6),'service':(.22,70,6),'unclassified':(.4,60,8)}
LED=(1,.82,.48); SODIUM=(1,.50,.15); WHITE=(.90,.95,1); STRIP=(1,.74,.40)
MIX=((1,.88,.74),(1,.80,.56),(1,.64,.28),(1,.52,.84),(.72,.64,1),(1,.44,.13),(1,.26,.24),(.45,1,.70)); SHARE=np.cumsum((.28,.20,.19,.12,.08,.08,.035,.015))      # the carpet of the valley: white with grains of every colour
def grain(): return MIX[min(int(np.searchsorted(SHARE,rng.random())),7)]
MAPS={'near':(-1300,1500,-900,3300,2.5),'far':(-2700,2900,3300,10300,5),'wide':(-16000,17000,-15000,22000,25)}
dm=np.load('map/dem.npz'); DZ=dm['D'].astype(np.float32)-655; px0,py0=float(dm['x0']),float(dm['y0'])
def dem(x,y):
    lo=O[0]+x/KX; la=np.radians(O[1]+y/KY); n=256*2**10; i=np.clip((lo+180)/360*n-px0,0,1278); j=np.clip((1-np.arcsinh(np.tan(la))/np.pi)/2*n-py0,0,1278); return DZ[j.round().astype(int),i.round().astype(int)]
L=[];CAR=[];TRK=[]
D=json.load(open('data.json')); st=D['ROADS'][0]['line']; strip=shapely.LineString([(st[i],st[i+1]) for i in range(0,len(st),2)])
for r in pq.read_table('map/seg.parquet').to_pylist():
    c=r['class']
    if r['subtype']!='road' or c not in W: continue
    g=np.array(shapely.from_wkb(r['geometry']).coords)[:,:2]; p=np.c_[(g[:,0]-O[0])*KX,(g[:,1]-O[1])*KY]; s,step,hh=W[c]; q0=p[len(p)//2]
    nm=((r['names'] or {}).get('primary') or ''); blvd='Las Vegas Boulevard' in nm and -1300<q0[1]<9800; old=(int(q0[0]//900)*7+int(q0[1]//1200)*13)%11==0 or (c in('motorway','trunk','primary') and -1100<q0[0]<900 and 600<q0[1]<3600 and not blvd); town=math.hypot(*q0)>2600
    if blvd: s,step=2.1,30
    big=s>=1 and c!='residential'
    if big and math.hypot(*q0)<9500: TRK.append((p.round(1).tolist(),c,bool(blvd)))
    for a,b in zip(p,p[1:], strict=False):
        d=math.hypot(*(b-a))
        if d<1: continue
        u=(b-a)/d; n=int(d/step)+(rng.random()<d/step%1)
        for i in range(n):
            q=a+(b-a)*(i+rng.random()*.3+.35)/n+np.array([-u[1],u[0]])*(1 if i%2 else -1)*(5 if s<1 else 9); col=STRIP if blvd else SODIUM if old else grain() if town else LED if rng.random()<.8 else WHITE
            L.append((*q,hh,s*(rng.lognormal(-.85,1.35) if town else rng.uniform(.7,1.3)),*col))
        if big:
            for f in rng.random(rng.poisson(d/(17 if c=='motorway' else 20 if blvd else 38 if s>1.2 else 70))): sd=1 if rng.random()<.5 else -1; off=rng.choice([5,9,12.5]) if c=='motorway' or blvd else rng.choice([3,6.5]); q=a+(b-a)*f+np.array([u[1],-u[0]])*sd*off; CAR.append((*q,math.atan2(u[1]*sd,u[0]*sd),s))
# car parks: white lamps on a grid wherever the scan saw cars standing
for a in('near','far'):
    c=pickle.load(open(a+'.pkl','rb')); P=c['cars'][:,:2]; k=np.unique(np.round(P/38).astype(int),axis=0,return_counts=True); L+=[(x*38+rng.uniform(-6,6),y*38+rng.uniform(-6,6),9,.42*rng.uniform(.6,1.3),*(WHITE if rng.random()<.6 else LED)) for (x,y),n in zip(*k, strict=False) if n>=3]
# garage roofs: rows of yellow-white lamps on poles, burning over half-empty decks
for w,a,b_,_z,k,_l,s_ in pickle.load(open('near.pkl','rb'))['solids']:
    g=shapely.from_wkb(w); big=(k or '').endswith('_garage') and g.area>4000; mgm=k is None and g.area>15000 and 700<g.centroid.x<900 and 1100<g.centroid.y<1260
    if not(big or mgm): continue
    x0,y0,x1,y1=g.bounds
    for x in np.arange(x0+12,x1,27):
        for y in np.arange(y0+12,y1,27):
            if shapely.contains_xy(g,x,y): L.append((x,y,b_-a*0+7,2.3,1,.84,.40))
# globes round Bellagio's lake
for r in pq.read_table('map/water.parquet').to_pylist():
    if 'Bellagio' in ((r.get('names') or {}).get('primary') or ''):
        g=np.array(shapely.from_wkb(r['geometry']).exterior.coords)[:,:2]; q=shapely.Polygon(np.c_[(g[:,0]-O[0])*KX,(g[:,1]-O[1])*KY]).buffer(5).exterior; LAKE=[(*q.interpolate(s).coords[0],4.5,.34,1,.80,.48) for s in np.arange(0,q.length,13)]
# garden lamps and torches round the wave pool: only their warm light on sand, rock and hedges
POOL_=shapely.Polygon([(-164,-137),(-140,-143),(-122,-153),(-107,-167),(-94,-190),(-102,-203),(-140,-190),(-158,-205),(-172,-215),(-190,-199),(-172,-178),(-164,-150)]); LAKE+=[(*q_.interpolate(s_).coords[0],h_,k_,1,.80,.54) for q_,h_,k_,st_ in((POOL_.buffer(7).exterior,4.5,.30,11),(POOL_.buffer(26).exterior,5,.45,14),(POOL_.buffer(48).exterior,5,.45,18)) for s_ in np.arange(0,q_.length,st_)]
# work lamps round the ballpark's pit
L+=[(x,y,14,1.8,1,.90,.66) for x,y in((205,700),(470,690),(480,820),(455,930),(300,940),(190,860))]+[(408+95*np.cos(a),862+95*np.sin(a),16,1.8,.86,.94,1) for a in np.arange(.3,6.2,1.18)]+[(300,760,12,1.6,.9,.95,1)]
# the rest of the valley, beyond the street map: mile roads, half miles, and homes between, up to where the hills begin
E_=9500; sx=np.arange(-14500,16500,805.); 
def far_ok(x,y): return (np.hypot(x,y)>0)&((x<-5400)|(x>7600)|(y<-6200)|(y>14500))
h0=dem(np.array([0.]),np.array([0.]))[0]
def urban(x,y): 
    h=dem(x,y); e=np.abs(dem(x+300,y)-dem(x-300,y))+np.abs(dem(x,y+300)-dem(x,y-300)); -12600+3500*np.exp(-((x-3000)/4000)**2)*0; n=np.sin(x/1900+1.3)*np.cos(y/2300-.6)+np.sin((x+y)/3100)
    return (e<34)&(h<330)&(h>-190)&(y<20500+1500*np.sin(x/3000))&(y>-14000)&(x>-14500)&(x<16500-np.clip(y,0,9e9)*.35)&(n>-1.15)
for k,(step,s) in enumerate(((60,1.1),(75,.5))):
    base=sx+(0 if k==0 else 402)
    for along in(0,1):
        for g in base:
            t=np.arange(-15000,21000,step)+rng.uniform(-9,9,int(36000/step)); x,y=(np.full(t.shape,g),t) if along else (t,np.full(t.shape,g)); ok=far_ok(x,y)&urban(x,y); x,y=x[ok],y[ok]; sod=((x//1700).astype(int)*5+(y//2100).astype(int)*3)%9==0
            L+=[(a,b,9,s*rng.lognormal(-.95,1.4),*(SODIUM if q and rng.random()<.5 else grain())) for a,b,q in zip(x,y,sod, strict=False)]
n=120000; x,y=rng.uniform(-14500,16500,n),rng.uniform(-14000,21000,n); ok=far_ok(x,y)&urban(x,y); L+=[(a,b,5,.16*rng.lognormal(-.75,1.4),*grain()) for a,b,q in zip(x[ok],y[ok],rng.random(ok.sum()), strict=False)]
L=np.array(L,np.float32); CAR=np.array(CAR,np.float32); print(len(L),'lamps',len(CAR),'moving cars'); np.savez('lamps.npz',L=L,CAR=CAR); json.dump(TRK,open('tracks.json','w'))
# ---- light on the ground
def splat(box,x,y,k,col):
    X0,X1,Y0,Y1,R=box; nx,ny=round((X1-X0)/R),round((Y1-Y0)/R); g=np.zeros((ny,nx,3),np.float32); i=((y-Y0)/R).astype(int); j=((x-X0)/R).astype(int); ok=(i>=0)&(i<ny)&(j>=0)&(j<nx)
    for c in range(3): np.add.at(g[...,c],(i[ok],j[ok]),(k*col[...,c])[ok])
    return g
def pool(g,R,m,share=1): return cv2.GaussianBlur(g,(0,0),max(m/R,.45))*share/(R*R)      # light per square metre, whatever the size of the cells
line=[]; NEON=[(1,.18,.5),(.25,.42,1),(1,.5,.12),(.62,.2,1),(1,.78,.4),(1,.78,.4),(.95,.9,.85)]
for d in np.arange(strip.project(shapely.Point(130,-300)),strip.project(shapely.Point(1700,6100)),19): 
    q=strip.interpolate(d)
    for s in(-1,1): line.append((q.x+s*rng.uniform(20,60),q.y,rng.uniform(.4,2.6)*(1 if q.y>1250 else .22),*(NEON[rng.integers(0,7)] if q.y>1250 else STRIP)))
for t in np.linspace(0,1,40): line.append((2590+430*t,8835-225*t,3.2,*NEON[rng.integers(0,5)]))      # Fremont Street
N=np.array(line,np.float32)
LL=np.vstack([L,np.array(LAKE,np.float32)])      # the globes are drawn with their posts (special.py), here they only light the walk
for nm,box in MAPS.items():
    R=box[4]; g=splat(box,LL[:,0],LL[:,1],LL[:,3],LL[:,4:7]); out=pool(g,R,8,210)+pool(g,R,22,330)
    c=np.tile(np.array([[1,.9,.72]],np.float32),(len(CAR),1)); f=CAR[:,:2]+np.c_[np.cos(CAR[:,2]),np.sin(CAR[:,2])]*11; out+=pool(splat(box,f[:,0],f[:,1],np.full(len(f),.75,np.float32),c),R,5,60)
    out+=pool(splat(box,N[:,0],N[:,1],N[:,2],N[:,3:6]),R,16,900)+pool(splat(box,N[:,0],N[:,1],N[:,2],N[:,3:6]),R,55,900)
    np.save(f'glow_{nm}.npy',out.astype(np.float32)); print(nm,out.shape,np.percentile(out,[50,90,99,99.9]))
    cv2.imwrite(f'glow_{nm}.png',(np.clip(out[::-1]/2,0,1)**(1/2.2)*255).astype(np.uint8)[:,:,::-1])
