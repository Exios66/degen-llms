import numpy as np,cv2,look
az=np.linspace(-90,90,480); up=np.linspace(40,0,150); U,A=np.meshgrid(up,az,indexing='ij'); r=[]
for el in (30.5,16,5,2,0,-2,-4.5,-7.5,-11,-18): 
    c=np.vstack([look.sky(U,A,el),np.broadcast_to(look.air(az,el)[None],(14,480,3))]); r.append((look.tone(c)*255).astype(np.uint8)[:,:,::-1]); print(el,c[148,240],c[0,0])
r=[np.vstack(r[i::2]) for i in(0,1)]; cv2.imwrite('../skycheck.png',np.hstack(r))
