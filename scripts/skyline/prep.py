# ruff: noqa: B023 (helpers made in a loop are called in the same turn)
"""Laser scan + outlines -> clean solids, trees, cars, ground. python prep.py x0 x1 y0 y1 cell "tiles/n_*.npz" near -> near.pkl, near_hd.npy, near_i.png"""
import numpy as np,cv2,glob,json,math,pickle,sys,shapely,pyarrow.parquet as pq,time
from shapely.geometry import Polygon
from shapely import affinity
from scipy import ndimage as nd
X0,X1,Y0,Y1,R=[float(v) for v in sys.argv[1:6]]; pat=sys.argv[6]; out=sys.argv[7]; t0=time.time()
nx,ny=round((X1-X0)/R),round((Y1-Y0)/R); top=np.full((ny,nx),np.nan,np.float32); gnd=top.copy(); inten=np.zeros((ny,nx),np.float32); cls=np.zeros((ny,nx),np.uint8)
for f in glob.glob(pat):
    d=np.load(f); bx=d['box']; r=bx[4]; t=d['top'].astype(np.float32); t[t<0]=np.nan; g=d['gnd'].copy(); g[g>5000]=np.nan
    xs=X0+(np.arange(nx)+.5)*R; ys=Y0+(np.arange(ny)+.5)*R; ix=np.floor((xs-bx[0])/r).astype(int); iy=np.floor((ys-bx[2])/r).astype(int)
    a=np.where((ix>=0)&(ix<t.shape[1]))[0]; b=np.where((iy>=0)&(iy<t.shape[0]))[0]
    if len(a)==0 or len(b)==0: continue
    k=np.ix_(iy[b],ix[a]); o=np.ix_(b,a); top[o]=t[k]; gnd[o]=g[k]; inten[o]=d['inten'][k]; cls[o]=d['cls'][k]
hole=np.isnan(top); print(f'holes {hole.mean():.2f}')
def near(a,m): i=nd.distance_transform_edt(m,return_distances=False,return_indices=True); return a[tuple(i)]
topf=near(np.nan_to_num(top),hole); inten=near(inten,hole); clsf=near(cls,hole)
# bare earth: ground returns, holes filled smoothly
gs=8; H,W=ny//gs,nx//gs; gg=gnd[:H*gs,:W*gs].reshape(H,gs,W,gs); 
with np.errstate(all='ignore'):
    import warnings; warnings.simplefilter('ignore'); gm=np.nanmedian(gg.transpose(0,2,1,3).reshape(H,W,-1),2)
gm=near(np.nan_to_num(gm),np.isnan(gm)); gm=nd.gaussian_filter(nd.median_filter(gm,5),1.2); Z0=655.0
dtm=cv2.resize(gm,(nx,ny),interpolation=cv2.INTER_LINEAR); hd=topf-dtm
O=(-115.1745,36.0915); KX=111320*math.cos(math.radians(36.1)); KY=110950
D=json.load(open('data.json'))['B']; dk=[(b,Polygon([(b['x']+b['outline'][i],b['y']+b['outline'][i+1]) for i in range(0,len(b['outline']),2)]).buffer(0)) for b in D]
tr=shapely.STRtree([p for _,p in dk])
rows=[]
for r in pq.read_table('map/b.parquet',columns=['geometry','height','num_floors','class']).to_pylist():
    g=shapely.from_wkb(r['geometry']); c=g.bounds; cx=((c[0]+c[2])/2-O[0])*KX; cy=((c[1]+c[3])/2-O[1])*KY
    if not(X0-50<cx<X1+50 and Y0-50<cy<Y1+50): continue
    g=affinity.affine_transform(g,[KX,0,0,KY,-O[0]*KX,-O[1]*KY]).buffer(0)
    for q in (g.geoms if g.geom_type=='MultiPolygon' else [g]):
        if q.area>25: rows.append((q,r['height'] or (r['num_floors'] or 0)*3.4))
print(len(rows),'outlines',time.time()-t0)
def px(ring,ox,oy,s=1): return np.round((np.array(ring.coords)-[X0,Y0])/R*s-[ox*s,oy*s]).astype(np.int32)
solids=[]; bmask=np.zeros((ny,nx),np.uint8)
for q,hmap in rows:
    x0,y0,x1,y1=q.bounds; a0,b0=max(0,int((x0-X0)/R)-3),max(0,int((y0-Y0)/R)-3); a1,b1=min(nx,int((x1-X0)/R)+4),min(ny,int((y1-Y0)/R)+4)
    if a1-a0<4 or b1-b0<4: continue
    m=np.zeros((b1-b0,a1-a0),np.uint8); cv2.fillPoly(m,[px(q.exterior,a0,b0)],1)
    for h in q.interiors: cv2.fillPoly(m,[px(h,a0,b0)],0)
    if m.sum()<30: continue
    bmask[b0:b1,a0:a1]|=cv2.dilate(m,np.ones((3,3),np.uint8))
    h=nd.median_filter(hd[b0:b1,a0:a1],3); er=cv2.erode(m,np.ones((3,3),np.uint8)); v=h[er>0] if er.sum()>30 else h[m>0]
    base=float(np.percentile(dtm[b0:b1,a0:a1][m>0],10))
    # a mapped outline can hold several named buildings (tower on podium), so each roof level finds its own name by overlap
    near_d=[dk[j] for j in tr.query(q)]
    def named(p,hh):
        best=None
        for d_,o_ in near_d:
            c_=p.intersection(o_).area
            if c_<.5*p.area and c_<.6*o_.area: continue
            w_=abs(d_['height']-hh)/max(hh,8)+.8*(1-c_/p.union(o_).area)
            if best is None or w_<best[0]: best=(w_,d_['key'])
        return best and best[1]
    v=np.clip(v,0,400); top95=np.percentile(v,99.5)
    if top95<2.2: 
        if hmap and hmap>25: solids.append((q,0,hmap,base,named(q,hmap),0,'map')) # not built when scanned
        continue
    # plateaus: histogram of roof heights, merged when closer than a storey
    bins=np.arange(0,top95+2,.5); hist,_=np.histogram(v,bins); hist=nd.gaussian_filter1d(hist.astype(float),1.2); lev=[]
    need=max(24/R/R,len(v)*.004)
    pk=[j for j in range(1,len(hist)-1) if hist[j]>=hist[j-1] and hist[j]>hist[j+1]]
    for j in pk:
        s=hist[max(0,j-2):j+3].sum(); hh=bins[j]+.25
        if s<need or hh<2: continue
        if lev and hh-lev[-1][0]<2.4:
            if s>lev[-1][1]: lev[-1]=(hh,s)
        else: lev.append((hh,s))
    if not lev: lev=[(float(np.median(v)),1)]
    prev=0
    for k,(hh,_) in enumerate(lev):
        if k==0: polys=[q.simplify(.35)]
        else:
            cut=(lev[k-1][0]+hh)/2; reg=((h>cut)&(m>0)).astype(np.uint8); reg=cv2.morphologyEx(reg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); reg=cv2.morphologyEx(reg,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
            if reg.sum()<need*.6: continue
            if reg.sum()>.93*m.sum(): polys=[q.simplify(.35)]
            else:
                big=cv2.resize(reg*255,None,fx=3,fy=3,interpolation=cv2.INTER_LINEAR); big=cv2.GaussianBlur(big,(5,5),0); cs,hi=cv2.findContours((big>127).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); polys=[]
                for c,hh4 in zip(cs,(hi[0] if hi is not None else []), strict=False):
                    if hh4[3]>=0 or len(c)<8: continue
                    ho=[]; j=hh4[2]
                    while j>=0:
                        if len(cs[j])>=8: ho.append(cs[j][:,0,:])
                        j=hi[0][j][0]
                    f=lambda c:(c+.5)/3*R+[X0+a0*R,Y0+b0*R]
                    p=Polygon(f(c[:,0,:]),[f(z) for z in ho]).buffer(0).simplify(1.0).buffer(0)
                    polys+= [z for z in (p.geoms if p.geom_type=='MultiPolygon' else [p]) if z.area>14]
        for p in polys:
            if p.is_empty: continue
            solids.append((p,prev if k else -3,hh,base,named(p,hh),k,'scan'))
        prev=hh
print(len(solids),'solids %.0fs'%(time.time()-t0))
# trees and cars from what stands outside the outlines
free=(bmask==0)&(clsf!=2)&(clsf!=17); h=np.where(free,hd,0); hs=nd.gaussian_filter(np.clip(h,0,30),1.0); w=int(4/R)|1; mx=(hs==nd.maximum_filter(hs,w))&(hs>2.6)&(h<26)
iy,ix=np.where(mx); trees=np.c_[X0+(ix+.5)*R,Y0+(iy+.5)*R,dtm[iy,ix]-Z0,np.minimum(hd[iy,ix],24)]
c=((h>.9)&(h<2.5)).astype(np.uint8); c=cv2.morphologyEx(c,cv2.MORPH_OPEN,np.ones((2,2),np.uint8)); n,lab,st,ce=cv2.connectedComponentsWithStats(c,connectivity=4); cars=[]
for i in range(1,n):
    A=st[i,4]*R*R
    if 4<A<24:
        yy,xx=np.where(lab[st[i,1]:st[i,1]+st[i,3],st[i,0]:st[i,0]+st[i,2]]==i); u,s,vt=np.linalg.svd(np.c_[xx-xx.mean(),yy-yy.mean()],full_matrices=False)
        if s[0]>1.35*s[1]: cars.append((X0+(ce[i,0]+.5)*R,Y0+(ce[i,1]+.5)*R,dtm[int(ce[i,1]),int(ce[i,0])]-Z0,math.atan2(vt[0,1],vt[0,0])))
print(len(trees),'trees',len(cars),'cars')
pickle.dump(dict(solids=[(shapely.to_wkb(p),a,b,z-Z0,k,l,s) for p,a,b,z,k,l,s in solids],trees=trees,cars=np.array(cars),gm=gm-Z0,gs=gs*R,box=(X0,X1,Y0,Y1,R),bmask=np.packbits(bmask)),open(out+'.pkl','wb'))
np.save(out+'_hd.npy',hd.astype(np.float16)); cv2.imwrite(out+'_i.png',np.clip(inten/np.percentile(inten,99.3)*255,0,255).astype(np.uint8)); cv2.imwrite(out+'_c.png',clsf)
print('done %.0fs'%(time.time()-t0))
