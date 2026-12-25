"""What runs on the big screens: an eye for the Sphere (seen straight on, distance from the middle = angle) and a set of show bills -> screens/*.png"""
import numpy as np,cv2,math,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter
os.makedirs('screens',exist_ok=True); F='/usr/share/fonts/'; rng=np.random.default_rng(5)
def noise(h,w,s,seed=0): r=np.random.default_rng(seed); a=sum(cv2.resize(r.random((max(2,h//k),max(2,w//k))).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)*k/s for k in (s,s//2,s//4) if k>1); return (a-a.min())/(a.max()-a.min())
# the eye
n=1024; y,x=np.mgrid[0:n,0:n]/(n/2)-1; r=np.hypot(x,y); a=np.arctan2(y,x); white=np.array([.93,.90,.90])*np.ones((n,n,1)); vein=np.zeros((n,n),np.float32)
for _i in range(70):
    q=rng.uniform(0,6.28); rr=1.0; p=[]
    while rr>.40+rng.random()*.16: p.append((n/2*(1+rr*math.cos(q)),n/2*(1+rr*math.sin(q)))); rr-=.02; q+=rng.normal(0,.035)
    if len(p)>2: cv2.polylines(vein,[np.array(p,np.int32)],False,float(rng.uniform(.3,.9)),int(rng.integers(1,4)),cv2.LINE_AA)
vein=cv2.GaussianBlur(vein,(0,0),1.1)*np.clip((r-.36)/.3,0,1); c=white*(1-vein[...,None]*np.array([.25,.85,.85])); c*=(1-np.clip((r-.55)/.6,0,1)**2*np.array([.25,.55,.5])[None,None]) if False else (1-(np.clip((r-.5)/.6,0,1)**2)[...,None]*np.array([.20,.55,.50]))
ri=.36; fib=np.zeros((n,n))
for k,amp in((37,.25),(83,.3),(151,.25)): fib+=amp*np.sin(a*k+6*np.sin(r*9+k)+rng.random()*6)
t=np.clip((r-.13)/(ri-.13),0,1); iris=np.stack([.05+.10*fib*t+.30*np.exp(-((t-.12)/.14)**2),.42+.22*fib+.25*(1-t),.90+.12*fib],-1)*(.55+.45*np.sin(np.clip(t,0,1)*3.1))[...,None]*1.25; iris*=(1-np.clip((t-.86)/.14,0,1)*.85)[...,None]
m=np.clip((ri-r)*n/2/3,0,1)[...,None]; c=c*(1-m)+iris*m; m=np.clip((.145-r)*n/2/3,0,1)[...,None]; c=c*(1-m)+.012*m
for (gx,gy,gr,s) in((-.12,-.13,.065,1),(.13,.12,.03,.6)): g=np.exp(-(((x-gx)**2+(y-gy)**2)/gr**2)**2)[...,None]*s; c=c*(1-g)+g
cv2.imwrite('screens/eye.png',(np.clip(c,0,1)*255).astype(np.uint8)[:,:,::-1])
# show bills
def bill(name,w,h,c0,c1,big,small,ink=(255,255,255),kind=0,font='opentype/inter/InterDisplay-Black.otf'):
    y,x=np.mgrid[0:h,0:w].astype(np.float32); u,v=x/w,y/h; f=noise(h,w,max(w,h)//3,len(name)+kind); c0,c1=np.array(c0,np.float32),np.array(c1,np.float32); g=np.clip(v*.7+f*.6-.15,0,1)[...,None]; im=c0*(1-g)+c1*g
    if kind==1:   # rays
        an=np.arctan2(y-h*.42,x-w/2); im*=(.62+.38*(np.sin(an*13)>0))[...,None]
    if kind==2:   # soft lights
        for _i in range(26): X,Y,R=rng.random()*w,rng.random()*h,rng.uniform(.03,.12)*max(w,h); d=np.hypot(x-X,y-Y); im+=(np.clip((R-d)/3,0,1)*rng.uniform(.1,.35))[...,None]*(c1*.5+127)
    if kind==3:   # silk
        s=np.sin(u*7+f*9)+np.sin(v*9-f*7+1); im*=(.72+.28*s)[...,None]
    im=Image.fromarray(np.clip(im,0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
    def fit(t,mw,mh,fn):
        s=int(mh)
        while s>6:
            q=ImageFont.truetype(F+fn,s); b=d.multiline_textbbox((0,0),t,font=q,align='center',spacing=s*.06)
            if b[2]-b[0]<=mw and b[3]-b[1]<=mh: return q,b
            s=int(s*.94)
        return q,b
    if big:
        q,b=fit(big,w*.86,h*(.50 if small else .8),font); X,Y=(w-(b[2]-b[0]))/2-b[0],h*(.44 if small else .5)-(b[3]-b[1])/2-b[1]; gl=Image.new('RGB',(w,h)); ImageDraw.Draw(gl).multiline_text((X,Y),big,font=q,fill=ink,align='center',spacing=q.size*.06); gl=gl.filter(ImageFilter.GaussianBlur(w*.02)); im=Image.fromarray(np.clip(np.asarray(im,np.float32)*.92+np.asarray(gl,np.float32)*.6,0,255).astype(np.uint8)); d=ImageDraw.Draw(im); d.multiline_text((X,Y),big,font=q,fill=ink,align='center',spacing=q.size*.06)
    if small: q,b=fit(small,w*.8,h*.10,'opentype/inter/Inter-Bold.otf'); d.multiline_text(((w-(b[2]-b[0]))/2-b[0],h*.84-(b[3]-b[1])/2-b[1]),small,font=q,fill=ink,align='center')
    im.save(f'screens/{name}.png')
bill('show1',384,640,(250,40,90),(60,10,120),'THE\nBIG\nSHOW','TONIGHT 8 PM',kind=1); bill('show2',384,640,(20,60,230),(10,200,230),'NEON\nNIGHTS','LIVE',kind=2); bill('show3',384,640,(200,20,30),(255,150,30),'HOLIDAY\nREVUE','NOW PLAYING',(255,236,190),3,'truetype/crosextra/Caladea-Bold.ttf')
bill('show4',384,640,(20,10,40),(180,40,220),'MAGIC\nHOUR','TWICE NIGHTLY',kind=2); bill('show5',384,640,(10,90,70),(240,210,90),'JACKPOT','SLOTS  TABLES  SPORTS',(255,250,220),1); bill('wide1',768,320,(230,30,140),(70,40,230),'DANCE ALL NIGHT','',kind=2); bill('wide2',768,320,(255,120,20),(210,20,60),'FEAST','OPEN LATE',(255,244,214),3); bill('wide3',768,320,(20,120,255),(120,40,220),'ICE & FIRE','ON THE LAKE',kind=3)
bill('silk_red',512,768,(200,16,16),(255,120,40),'','',kind=3); bill('silk_blue',512,768,(20,40,200),(80,190,255),'','',kind=3); bill('silk_pink',512,768,(230,40,150),(120,40,230),'','',kind=3); bill('lights',512,512,(30,20,90),(230,60,170),'','',kind=2)
# bright pictures for the big boards: neutral shapes of our own, mostly white, as most boards on the Boulevard are
r=np.random.default_rng(5)
def pic(name,w,h,base,cols):
    y,x=np.mgrid[0:h,0:w].astype(np.float32); a=np.ones((h,w,3),np.float32)*np.array(base,np.float32)
    for c in cols:
        cx,cy,rx,ry=r.uniform(0,w),r.uniform(0,h),r.uniform(.12,.35)*w,r.uniform(.12,.35)*h; k=np.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2)**2)[...,None]; a=a*(1-k)+np.array(c,np.float32)*k
    for i in range(3): yy=int(h*(.70+.08*i)); cv2.rectangle(a,(int(w*.15),yy),(int(w*r.uniform(.5,.85)),yy+int(h*.03)),(.12,.12,.2),-1)
    cv2.imwrite(f'screens/{name}.png',(np.clip(a,0,1)*255).astype(np.uint8)[:,:,::-1])
pic('white1',768,320,(.96,.98,1),[(.55,.85,1),(1,.75,.9),(.98,.98,1)]); pic('white2',384,640,(.98,.97,1),[(1,.2,.3),(.2,.6,1)]); pic('white3',384,640,(.75,.93,1),[(.05,.45,1),(1,1,1),(.0,.8,.95)]); pic('white4',512,512,(1,.94,.96),[(1,.25,.6),(1,.8,.2),(.5,.2,1)])
