"""draws lib/tex/flame_c.webp: eight tongues of fire with a soft edge (alpha), 4 x 2"""
import numpy as np, os; from PIL import Image, ImageFilter
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); rng=np.random.default_rng(7); W,h=256,512; out=np.zeros((h*2,W*4,4),np.float32)
def noise(w,h_,cx,cy): g=rng.random((cy+3,cx+3)).astype(np.float32); return np.asarray(Image.fromarray(g).resize((int(w*(cx+3)/cx),int(h_*(cy+3)/cy)),3))[:h_,:w]
for k in range(8):
    y,x=np.mgrid[0:h,0:W].astype(np.float32); v=1-y/h; u=x/W*2-1; big=noise(W,h,2,4)-.5; mid=noise(W,h,5,9)-.5; fine=noise(W,h,14,16)-.5
    u=u+(big*1.2+mid*.55*v)*v**.8*1.1+(.12*np.sin(v*5+k)*v); w=.58*np.clip(v/.10,0,1)**.5*np.clip(1-v,0,1)**(.75+.1*(k%3))*(1+.5*fine)
    d=1-np.abs(u)/np.maximum(w,1e-3); lick=np.clip(d+.30*mid*v-.55*v*np.clip(noise(W,h,6,10)-.52,0,1)*2,0,1); a=np.clip(lick*2.2,0,1)**1.5*np.clip(v/.05,0,1)*np.clip((1-v)/.12,0,1)
    t=np.clip(lick*1.25*(1-.62*v)+.12,0,1); c=np.stack([np.clip(.55+1.2*t,0,1),np.clip(1.25*t**1.45,0,1),np.clip(1.25*t**4.2,0,1)],-1); r,q=divmod(k,4); out[r*h:r*h+h,q*W:q*W+W]=np.concatenate([c,a[...,None]*.92],-1)
im=Image.fromarray(np.uint8(np.clip(out,0,1)*255)); im.save(W_+'/lib/tex/flame_c.webp',quality=84,method=6); bg=Image.new('RGBA',im.size,(20,18,22,255)); bg.alpha_composite(im); bg.convert('RGB').save(W_+'/pic/flame.jpg'); print(os.path.getsize(W_+'/lib/tex/flame_c.webp')//1024,'KB')
