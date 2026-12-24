# bright pictures for the big boards: neutral shapes of our own, mostly white, as most boards on the Boulevard are
import numpy as np,cv2
r=np.random.default_rng(5)
def pic(name,w,h,base,cols):
    y,x=np.mgrid[0:h,0:w].astype(np.float32); a=np.ones((h,w,3),np.float32)*np.array(base,np.float32)
    for c in cols:
        cx,cy,rx,ry=r.uniform(0,w),r.uniform(0,h),r.uniform(.12,.35)*w,r.uniform(.12,.35)*h; k=np.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2)**2)[...,None]; a=a*(1-k)+np.array(c,np.float32)*k
    for i in range(3): yy=int(h*(.70+.08*i)); cv2.rectangle(a,(int(w*.15),yy),(int(w*r.uniform(.5,.85)),yy+int(h*.03)),(.12,.12,.2),-1)
    cv2.imwrite(f'screens/{name}.png',(np.clip(a,0,1)*255).astype(np.uint8)[:,:,::-1])
pic('white1',768,320,(.96,.98,1),[(.55,.85,1),(1,.75,.9),(.98,.98,1)]); pic('white2',384,640,(.98,.97,1),[(1,.2,.3),(.2,.6,1)]); pic('white3',384,640,(.75,.93,1),[(.05,.45,1),(1,1,1),(.0,.8,.95)]); pic('white4',512,512,(1,.94,.96),[(1,.25,.6),(1,.8,.2),(.5,.2,1)])
