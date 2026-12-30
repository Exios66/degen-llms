"""The colour of the ground: satellite, sharpened with the brightness the laser scan saw -> near_g.png, far_g.png"""
import numpy as np,cv2,pickle
sat=np.load('sat_near.npy').astype(np.float32); SB=(-7000,-7000,10)
for a in('near','far'):
    X0,X1,Y0,Y1,R=pickle.load(open(a+'.pkl','rb'))['box']; I=cv2.imread(a+'_i.png',0).astype(np.float32)/255; ny,nx=I.shape
    xs=((X0+(np.arange(nx)+.5)*R)-SB[0])/SB[2]-.5; ys=((Y0+(np.arange(ny)+.5)*R)-SB[1])/SB[2]-.5
    # sat rows run north to south
    ys=sat.shape[0]-1-ys; mx,my=np.meshgrid(xs.astype(np.float32),ys.astype(np.float32)); c=cv2.remap(sat,mx,my,cv2.INTER_CUBIC)
    I=I**.8+.04; k=int(11/R)|1; d=np.clip(I/cv2.GaussianBlur(I,(0,0),k/2.2),.45,2.2); out=np.clip(c*d[...,None],0.012,.85)
    g=out.mean(2,keepdims=True); out=np.clip(g+(out-g)*1.25,0,1); cv2.imwrite(a+'_g.png',(out[::-1]**(1/2.2)*255).astype(np.uint8)[:,:,::-1]); print(a,out.mean((0,1)))
