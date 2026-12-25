"""python clouds.py out.webp : the high clouds of the pool's photographs as one sheet of the whole sky, straight up in the middle, the horizon at the rim, north up.
Ice falls out of small bright heads and is combed into curved tails by the wind; the sheet holds how thick the veil is, the shader lights it by the hour. Red: cirrus; green: vapour trails"""
import sys,numpy as np,cv2
N=int(sys.argv[2]) if len(sys.argv)>2 else 2048; g=np.random.default_rng(5)
def field(a,b,n=1024,p=1.2,seed=0):
    """tile of noise with bumps a wide and b high (periods per tile), falling off with power p"""
    r=np.random.default_rng(seed); q=np.fft.rfft2(r.normal(size=(n,n))); fy=np.fft.fftfreq(n)[:,None]*n; fx=np.fft.rfftfreq(n)[None]*n; k=np.hypot(fx/a,fy/b); w=1/(1+k*k)**p; w[0,0]=0; f=np.fft.irfft2(q*w,s=(n,n)); return ((f-f.mean())/f.std()).astype(np.float32)
def at(f,x,y,size):
    """field f as a carpet of `size` kilometres"""
    n=f.shape[0]; return cv2.remap(f,((x/size*n)%n).astype(np.float32),((y/size*n)%n).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
v,u=np.mgrid[0:N,0:N].astype(np.float32); X=(u+.5)/N*2-1; Y=1-(v+.5)/N*2; R=np.hypot(X,Y); up=np.degrees(np.pi/2-2*np.arctan(np.minimum(R,1))); B=np.arctan2(X,Y)      # stereographic: up is 90 in the middle, 0 at the rim
d=np.minimum(9.5/np.tan(np.radians(np.clip(up,2.2,89.99))),240); x=d*np.sin(B); y=d*np.cos(B)
E1,E2,E3=field(3,3,seed=41),field(3,3,seed=42),field(4,4,p=1.05,seed=43); W1,W2=field(5,5,p=1.5,seed=4),field(5,5,p=1.5,seed=6); heads=field(60,60,p=1.0,seed=7); fine=field(170,170,p=.9,seed=8); soft=field(14,14,p=1.1,seed=9)
def comb(x,y,size,turn,length,noise,steps=26,curl=1.,sharp=0.):
    """smear noise along a wind that turns with the place: threads with a head and a tail"""
    s=0; w=0; px,py=x.copy(),y.copy(); L=length/steps
    for i in range(steps):
        a=np.radians(turn)+curl*(at(W1,px,py,210)*.30)+curl*i/steps*.45; k=np.exp(-2.6*i/steps); s=s+at(noise,px,py,size)*k; w+=k; px=px+np.cos(a)*L; py=py+np.sin(a)*L
    s=s/w; return s/ s.std()
wx,wy=at(W2,x,y,190)*0.5,at(W1,x+31,y+17,190)*0.5; sx,sy=at(E1,x,y,34)*.34,at(E2,x,y,34)*.34          # a slow bend, and a little fraying
A=comb(x+wx+sx,y+wy+sy,74,62,9,heads,26,0.15); Bn=comb(x+wx+sx*1.5,y+wy+sy*1.5,46,66,6,fine,22,0.15); C=comb(x+wx+sx,y+wy+sy,190,54,26,heads,30,0.15)
big=at(E1,x+wx,y+wy,120)*.8+at(E2,x+wx,y+wy,52)*.5+at(E3,x+sx*3,y+sy*3,21)*.30
# where they stand: thick over the south and west, as over the wave pool, thin overhead, next to none in the north
side=np.clip(np.cos(B-np.radians(218))*.75+.55,0,1); low=np.interp(up,[0,2.5,6,14,40,90],[0,.0,.55,.9,1,.8]).astype(np.float32)
lum=np.clip(big*.95+C*.22-0.5+1.25*(side-.72),0,3)          # where the ice is, soft
thread=np.clip(.75+.17*A+.13*Bn+.22*C,.0,2.2)                       # and how it is combed
c=1-np.exp(-((lum*1.15)**1.25)*thread*1.05); fog=1-np.exp(-np.clip(big*.5+.0+1.0*(side-.72),0,2)*0.117); c=c+(1-c)*fog*(.7+.3*np.clip(thread,0,1.4)); c=c*.85*low*np.clip(side*1.6,0,1)
# ---- three trails: a fresh one, thin and hard; an old one torn into beads; one that has spread into a band
dirv=np.stack([X*2/(1+R*R),Y*2/(1+R*R),(1-R*R)/(1+R*R)],-1)
def ray(az,el): a,e=np.radians(az),np.radians(el); return np.array([np.sin(a)*np.cos(e),np.cos(a)*np.cos(e),np.sin(e)])
def trail(p,q,width,tear,bead,seed,strong,ends=.12):
    a,b=ray(*p),ray(*q); n=np.cross(a,b); n/=np.linalg.norm(n); t=np.cross(n,a); lon=np.arctan2(dirv@t,dirv@a); L=float(np.arctan2(b@t,b@a)); s=lon/L; off=np.degrees(np.arcsin(np.clip(dirv@n,-1,1)))
    f=field(24,24,512,.9,seed); m=lambda k,o: cv2.remap(f,((s*k*512/8+o)%512).astype(np.float32),((off*k*2.2+o*3)%512).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    w=width*(.55+.75*np.clip(s,0,1)); o=off+m(3,11)*tear*w; body=np.exp(-(o/w)**2); lumps=np.clip(.62+bead*(m(9,40)*.55+m(4,90)*.35),0,1.6); e=np.clip(s/ends,0,1)*np.clip((1-s)/ends,0,1); return np.where((s>0)&(s<1)&(np.abs(off)<20),body*lumps*e*strong,0).astype(np.float32)
T=np.maximum.reduce([trail((219,58),(222,28),.17,.35,.25,21,1.0,.25),trail((188,50),(224,38),.62,.75,.62,22,.85,.10),trail((262,60),(238,17),.22,.5,.5,23,.55,.2),trail((120,20),(168,47),.30,.6,.6,24,.55,.2)])
out=np.zeros((N,N,3),np.uint8); q=lambda a:(np.sqrt(np.clip(a,0,1))*255+.5).astype(np.uint8); out[...,0]=q(c); out[...,1]=q(T); out[...,2]=0
from PIL import Image
Image.fromarray(out).save(sys.argv[1],quality=86,method=6); import os; print(os.path.getsize(sys.argv[1])//1024,'KB',float(c.mean()))
