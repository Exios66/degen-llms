import numpy as np,cv2,json,math,shapely,pyarrow.parquet as pq,pickle
O=(-115.1745,36.0915); KX=111320*math.cos(math.radians(36.1)); KY=110950; rng=np.random.default_rng(3)
W={'motorway':(3,60,14),'trunk':(2.4,50,12),'primary':(2.2,42,11),'secondary':(1.7,45,10),'tertiary':(1.2,50,9),'residential':(.45,60,7),'living_street':(.4,60,6),'service':(.35,70,6),'unclassified':(.6,60,8)}
L=[];CAR=[]
for r in pq.read_table('../sky/seg.parquet').to_pylist():
    c=r['class']; 
    if r['subtype']!='road' or c not in W: continue
    g=shapely.from_wkb(r['geometry']); g=np.array(g.coords)[:,:2]; p=np.c_[(g[:,0]-O[0])*KX,(g[:,1]-O[1])*KY]; s,step,hh=W[c]
    nm=((r['names'] or {}).get('primary') or ''); strip=2 if 'Las Vegas Boulevard' in nm else 0
    for a,b in zip(p,p[1:]):
        d=math.hypot(*(b-a)); 
        if d<1: continue
        u=(b-a)/d; n=max(int(d/step),1 if rng.random()<d/step else 0)
        for i in range(n): q=a+(b-a)*(i+.5)/n+np.array([-u[1],u[0]])*(1 if i%2 else -1)*(5 if s<1 else 9); L.append((*q,hh,s,0 if s>=1 else 1))
        if s>=1:
            k=rng.poisson(d/(26 if s>2 else 45 if s>1.5 else 80))
            for f in rng.random(k): sd=1 if rng.random()<.5 else -1; off=rng.choice([3,6.5]) if s<2.4 else rng.choice([5,9,12.5]); q=a+(b-a)*f+np.array([u[1],-u[0]])*sd*off; CAR.append((*q,math.atan2(u[1]*sd,u[0]*sd),s))
L=np.array(L,np.float32); CAR=np.array(CAR,np.float32); print(len(L),'lamps',len(CAR),'moving cars'); np.savez('lights.npz',L=L,CAR=CAR)
# light on the ground, 10 m cells: warm sodium/LED street light, white lots, neon by the Boulevard
nx,ny=1400,2000; g=np.zeros((ny,nx,3),np.float32)
def add(P,k,col):
    i=((P[:,1]+7000)/10).astype(int); j=((P[:,0]+7000)/10).astype(int); ok=(i>=0)&(i<ny)&(j>=0)&(j<nx); t=np.zeros((ny,nx),np.float32); np.add.at(t,(i[ok],j[ok]),k[ok] if hasattr(k,'__len__') else k); return t[...,None]*np.array(col,np.float32)
g+=add(L,L[:,3],(1,.66,.36)); g=cv2.GaussianBlur(g,(0,0),1.3)*1.0
for a in('near','far'):
    c=pickle.load(open(a+'.pkl','rb'))['cars']; g+=cv2.GaussianBlur(add(c,.10,(1,.86,.68)),(0,0),2.2)
D=json.load(open('data.json')); st=D['ROADS'][0]['line']; pts=[(st[i],st[i+1]) for i in range(0,len(st),2)]; NEON=[(1,.25,.55),(.3,.45,1),(1,.55,.15),(.7,.25,1),(1,.8,.4)]; N=[]
line=shapely.LineString(pts)
for d in np.arange(line.project(shapely.Point(130,-300)),line.project(shapely.Point(3300,9100)),28):
    q=line.interpolate(d)
    for s in(-1,1): N.append((q.x+s*rng.uniform(22,75),q.y,rng.uniform(.6,2.4),int(rng.integers(0,5))))
N=np.array(N,np.float32); t=sum(add(N[N[:,3]==k],N[N[:,3]==k][:,2],NEON[k]) for k in range(5)); g+=cv2.GaussianBlur(t,(0,0),2.6)*2.4
cv2.imwrite('glow.exr',g[::-1][:,:,::-1].astype(np.float32)) if False else np.save('glow.npy',g); print(g.max(),g.mean((0,1)))
