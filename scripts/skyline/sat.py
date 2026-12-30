"""The valley from above, the median of eight clear days of Sentinel-2 -> sat_near, sat_wide"""
import rasterio,numpy as np,cv2,math,requests
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
from concurrent.futures import ThreadPoolExecutor as TP
B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/11/S/PA/'
D=['2026/10/S2C_11SPA_20261021_0_L2A','2026/10/S2A_11SPA_20261023_0_L2A','2026/10/S2C_11SPA_20261011_0_L2A','2026/10/S2B_11SPA_20261019_0_L2A','2026/10/S2C_11SPA_20261031_0_L2A','2026/9/S2C_11SPA_20260924_0_L2A','2026/10/S2B_11SPA_20261029_0_L2A','2026/10/S2A_11SPA_20261003_0_L2A']
def info(d):
    f=d.split('/')[-1]; j=requests.get(B+d+'/'+f+'.json').json()['properties']; return j.get('eo:cloud_cover'),j.get('s2:nodata_pixel_percentage'),d
c=sorted(TP(8).map(info,D),key=lambda q:(q[1]>20,q[0])); print(c); pick=[c[0][2]]
O=(-115.1745,36.0915); KX=111320*math.cos(math.radians(36.1)); KY=110950
def grid(x0,x1,y0,y1,r):
    nx,ny=round((x1-x0)/r),round((y1-y0)/r); return from_bounds(O[0]+x0/KX,O[1]+y0/KY,O[0]+x1/KX,O[1]+y1/KY,nx,ny),nx,ny
def one(a):
    d,b,box=a; tr,nx,ny=grid(*box); out=np.zeros((ny,nx),np.float32)
    for u in (B+d,(B+d).replace('/PA/','/PV/').replace('SPA','SPV')):
        o=np.zeros((ny,nx),np.float32)
        try:
            with rasterio.open(u+'/'+b+'.tif') as s: reproject(rasterio.band(s,1),o,dst_transform=tr,dst_crs='EPSG:4326',resampling=Resampling.cubic if box[4]<20 else Resampling.average)
        except Exception as e: print(u,e)
        out=np.where(out>0,out,o)
    return out
for name,box in(('sat_near',(-7000,7000,-7000,13000,10)),('sat_wide',(-60000,60000,-60000,60000,60))):
    jobs=[(d,b,box) for d in pick for b in('B04','B03','B02')]; r=list(TP(5).map(one,jobs)); a=np.array(r).reshape(len(pick),3,*r[0].shape); a[a<=0]=np.nan
    m=np.nanmedian(a,0).transpose(1,2,0); md=np.nanmedian(m,axis=(0,1)); m=np.where(np.isnan(m),md,m); m=np.clip((m-100)/10000,0,1) ; np.save(name+'.npy',m.astype(np.float16)); print(name,m.shape,np.percentile(m,[2,50,98],axis=(0,1)))
    cv2.imwrite(name+'.png',(np.clip(m/.42,0,1)**(1/2.2)*255).astype(np.uint8)[:,:,::-1])
