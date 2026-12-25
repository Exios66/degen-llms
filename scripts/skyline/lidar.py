"""The laser scan of the city (USGS 3DEP, public domain) as height maps or bare points, read from its public cloud store.
python lidar.py <collection> x0 x1 y0 y1 <cell in metres, 0 for the points themselves> <depth of the store's tree> out.npz|out.npy          metres on the map of data.js"""
import math,io,sys,requests,numpy as np,laspy,concurrent.futures as cf,time
D=sys.argv[1]; x0,x1,y0,y1,res=map(float,sys.argv[2:7]); depth=int(sys.argv[7]); out=sys.argv[8]
B=f'https://usgs-lidar-public.s3.amazonaws.com/{D}/'; R=6378137; O=(-115.1745,36.0915); KX=111320*math.cos(math.radians(36.1)); KY=110950
mx=lambda x:math.radians(O[0]+x/KX)*R
my=lambda y:R*math.log(math.tan(math.pi/4+math.radians(O[1]+y/KY)/2))
s=requests.Session(); s.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=32,max_retries=4))
e=s.get(B+'ept.json').json(); b=e['bounds']; w=b[3]-b[0]; H={}
def hier(k): return s.get(f'{B}ept-hierarchy/{k}.json').json()
box=(mx(x0),mx(x1),my(y0),my(y1))
def hit(k):
    d,i,j,l=map(int,k.split('-')); c=w/2**d; return b[0]+i*c<box[1] and b[0]+(i+1)*c>box[0] and b[1]+j*c<box[3] and b[1]+(j+1)*c>box[2]
todo=['0-0-0-0']; t0=time.time()
with cf.ThreadPoolExecutor(24) as ex:
    while todo:
        nxt=[]
        for h in ex.map(hier,todo):
            for k,n in h.items():
                if hit(k) and int(k.split('-')[0])<=depth:
                    if n==-1: nxt.append(k)
                    else: H[k]=n
        todo=nxt
print(len(H),'nodes',sum(H.values())/1e6,'M points; span',e.get('span'),'cell at depth',w/2**depth/e['span'],flush=True)
def get(k):
    r=s.get(f'{B}ept-data/{k}.laz',timeout=90); f=laspy.read(io.BytesIO(r.content)); X=np.asarray(f.x);Y=np.asarray(f.y);Z=np.asarray(f.z).astype(np.float32);c=np.asarray(f.classification)
    ok=(X>box[0])&(X<box[1])&(Y>box[2])&(Y<box[3])&(c!=7)&(c!=18)&(Z<1100)&(Z>450); X=X[ok];Y=Y[ok]
    lx=(np.degrees(X/R)-O[0])*KX; ly=(np.degrees(2*np.arctan(np.exp(Y/R))-math.pi/2)-O[1])*KY
    if not res: return np.c_[lx,ly,Z[ok]-655,np.asarray(f.intensity)[ok]].astype(np.float32)
    ix=np.clip(((lx-x0)/res).astype(int),0,nx-1); iy=np.clip(((ly-y0)/res).astype(int),0,ny-1)
    return iy*nx+ix,Z[ok],np.asarray(f.intensity)[ok].astype(np.float32),c[ok]
if not res:
    with cf.ThreadPoolExecutor(3) as ex: P=np.concatenate(list(ex.map(get,H)))
    np.save(out,P); print(P.shape); sys.exit()
nx,ny=int((x1-x0)/res),int((y1-y0)/res)
top=np.full(ny*nx,-1e9,np.float32); gnd=np.full(ny*nx,1e9,np.float32); isum=np.zeros(ny*nx,np.float32); cnt=np.zeros(ny*nx,np.uint16); cls=np.zeros(ny*nx,np.uint8)
with cf.ThreadPoolExecutor(3) as ex:
    for a,Z,I,c in ex.map(get,H):
        o=np.argsort(Z,kind='stable'); a=a[o];Z=Z[o]; up=Z>top[a]; 
        cls[a[up]]=c[o][up]; np.maximum.at(top,a,Z); g=c[o]==2; np.minimum.at(gnd,a[g],Z[g]); np.add.at(isum,a,I[o]); np.add.at(cnt,a,1)
r=lambda q:q.reshape(ny,nx)
np.savez_compressed(out,top=r(top),gnd=r(gnd),inten=r(isum/np.maximum(cnt,1)),cnt=r(cnt),cls=r(cls),box=np.array([x0,x1,y0,y1,res]))
print(f'cells filled {(cnt>0).mean():.2f}, {time.time()-t0:.0f}s')
