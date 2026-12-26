"""draws lib/tex/art_c.webp (signs, screens, papers of street and hotel) and lib/art.json (places, v up). All names are made up or the resort names of the game."""
import json,math,os,random
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); S=2048; A=Image.new('RGB',(S,S),(128,126,122)); R={}; cur=[0,0,0]
def F(n,s): return ImageFont.truetype(f'{os.environ.get("FONTS","fonts")}/{n}.ttf',s)
IM={}
def place(name,im): IM[name]=im
def pack():
    """rows of falling height; what still fits beside a taller row goes there"""
    shelves=[]
    for name,im in sorted(IM.items(),key=lambda q:(-q[1].size[1],-q[1].size[0])):
        w,h=im.size[0]+8,im.size[1]+8
        for s in shelves:
            for k in s['cols']:      # stacked in a column of the shelf
                if w<=k[1] and k[2]+h<=s['h']: x,y=k[0],s['y']+k[2]; k[2]+=h; break
            else:
                if s['x']+w<=S: x,y=s['x'],s['y']; s['cols'].append([x,w,h]); s['x']+=w
                else: continue
            break
        else:
            y=shelves[-1]['y']+shelves[-1]['h'] if shelves else 0; x=0; assert y+h<=S,('full at',name); shelves.append(dict(x=w,y=y,h=h,cols=[[0,w,h]]))
        w-=8;h-=8; A.paste(im,(x+4,y+4)); R[name]=((x+4.5)/S,1-(y+4+h-.5)/S,(x+4+w-.5)/S,1-(y+4.5)/S)
    return shelves[-1]['y']+shelves[-1]['h']
def new(w,h,c): i=Image.new('RGB',(w,h),c); return i,ImageDraw.Draw(i)
def tx(d,xy,t,f,c,a='mm',sp=0):
    if sp:
        w=sum(d.textlength(q,f)+sp for q in t)-sp; x=xy[0]-(w/2 if a[0]=='m' else w if a[0]=='r' else 0)
        for q in t: d.text((x,xy[1]),q,font=f,fill=c,anchor='l'+a[1]); x+=d.textlength(q,f)+sp
    else: d.text(xy,t,font=f,fill=c,anchor=a)
def grad(w,h,a,b,ax=1):
    t=np.linspace(0,1,h if ax else w); t=t[:,None] if ax else t[None,:]; t=np.broadcast_to(t,(h,w))[...,None]; return Image.fromarray(np.uint8(np.array(a)*(1-t)+np.array(b)*t+.5))
def glow(im,fn,r,c=None):
    l=Image.new('RGB',im.size); fn(ImageDraw.Draw(l)); b=l.filter(ImageFilter.GaussianBlur(r)); return Image.fromarray(np.uint8(np.clip(np.array(im,float)+np.array(b,float)*1.2,0,255)))
def dusk(w,h,seed=1,hor=.7):
    """an evening skyline of our own: sky, lit towers, their glow"""
    rg=random.Random(seed); im=grad(w,h,(14,18,48),(226,120,70)); d=ImageDraw.Draw(im); 
    for k,(sh,dens) in enumerate((((40,32,58),.25),((22,18,36),.45))):
        x=0
        while x<w:
            bw=rg.randint(w//40,w//14); bh=rg.uniform(.15,.5)*(1-.25*k)*h; y=h*hor-bh+h*.3*(0)
            d.rectangle([x,y,x+bw,h],fill=sh)
            for yy in range(int(y)+3,h,5):
                for xx in range(x+2,x+bw-2,4):
                    if rg.random()<dens: d.rectangle([xx,yy,xx+1,yy+1],fill=rg.choice([(255,214,140),(255,190,100),(220,230,255)]))
            x+=bw+rg.randint(0,w//60)
    return im
# plates and taxis
def plate(t,slog):
    im=grad(256,128,(232,224,206),(150,186,214)); d=ImageDraw.Draw(im); d.polygon([(0,96),(40,70),(80,90),(130,60),(190,92),(256,66),(256,128),(0,128)],fill=(176,150,128)); tx(d,(128,16),'S I L V E R - I S H   S T A T E',F('figb',13),(40,50,90)); tx(d,(128,66),t,F('figx',50),(28,36,72)); tx(d,(128,114),slog,F('figb',12),(60,40,40)); d.rounded_rectangle([1,1,254,126],8,outline=(90,90,100),width=2); return im
place('plate',plate('DGN 702','HOME OF THE HOUSE EDGE')); place('plate2',plate('L0SS 21','ALL SALES FINAL'))
im,d=new(512,144,(255,250,236)); tx(d,(256,56),'HOUSE EDGE CAB CO.',F('figx',46),(20,20,20)); tx(d,(256,108),'THE LONG WAY ROUND',F('figb',26),(170,30,30)); place('taxi_top',im)
im,d=new(768,192,(226,160,20)); 
for i in range(24):
    for j in range(2):
        if (i+j)%2: d.rectangle([i*32,j*16+4,i*32+32,j*16+20],fill=(20,20,20))
tx(d,(384,92),'HOUSE EDGE CAB',F('figx',72),(18,18,18)); tx(d,(384,156),'$3.50 to sit down  ·  $2.76 a mile  ·  regret included',F('figb',24),(18,18,18)); place('taxi_door',im)
im,d=new(512,96,(8,8,8)); tx(d,(256,50),'702  STRIP & BACK',F('figx',50),(255,160,30)); a=np.array(im); a[::4]=a[::4]//4; a[:,::4]=a[:,::4]//4; place('bus_dest',Image.fromarray(a))
# large boards
im=dusk(1280,256,3,.95); d=ImageDraw.Draw(im); im=glow(im,lambda d:tx(d,(640,96),'YOU WERE UP TWO HUNDRED',F('figx',84),(255,190,60)),14); d=ImageDraw.Draw(im); tx(d,(640,96),'YOU WERE UP TWO HUNDRED',F('figx',84),(255,244,214)); tx(d,(640,186),'and then you stayed.   MANDALAY BAY  ·  open since before you sat down',F('fig',34),(255,230,200)); place('bus_ad',im)
im=grad(1280,512,(18,8,30),(120,20,60)); 
for k in range(9): im=glow(im,lambda d,k=k:d.polygon([(640,560),(80+k*140,-40),(120+k*140,-40)],fill=(70,30+k*6,60)),20)
im=glow(im,lambda d:tx(d,(640,190),'THE CEILING',F('marc',170),(255,150,60)),18); d=ImageDraw.Draw(im); tx(d,(640,190),'THE CEILING',F('marc',170),(255,240,220)); tx(d,(640,330),'live at the ULTRA ARENA',F('yell',84),(255,190,120)); tx(d,(640,440),'ONE NIGHT ONLY, EVERY NIGHT   ·   TICKETS FROM A LOT',F('figb',36),(255,226,206)); place('board_show',im.resize((1024,410),3))
im=dusk(640,512,9,.9); im=glow(im,lambda d:tx(d,(320,150),'Loose-ish',F('yell',130),(230,40,60)),16); d=ImageDraw.Draw(im); tx(d,(320,150),'Loose-ish',F('yell',130),(255,236,230)); tx(d,(320,270),'SLOTS',F('figx',110),(255,214,90)); tx(d,(320,372),'98% PAYBACK*',F('figx',52),(255,255,255)); tx(d,(320,440),'*to the building',F('fig',30),(230,220,220)); place('board_slots',im.resize((512,410),3))
# papers of the news racks
for i,(t,s,c,b) in enumerate((('SHOWS','tonight, if they show',(120,20,40),4),('BUFFET','GUIDE: what survived',(190,120,30),5),('HELICOPTER','see your money from above',(20,70,120),6),('WED NOW','think later',(200,90,120),7))):
    im=dusk(192,256,20+b,.95); d=ImageDraw.Draw(im); d.rectangle([0,0,192,66],fill=c); tx(d,(96,34),t,F('figx',28 if len(t)>6 else 40),(255,255,255)); tx(d,(96,84),s,F('figb',14),(255,255,255)); d.rectangle([16,216,176,244],fill=(255,240,200)); tx(d,(96,230),'FREE  ·  COSTS LATER',F('figb',12),(40,20,20)); place(f'paper{i+1}',im)
im,d=new(512,384,(150,26,24)); d.rounded_rectangle([12,12,500,372],18,outline=(255,230,190),width=5); tx(d,(256,74),'Hot Dogs',F('yell',96),(255,238,205)); 
for i,(a,b) in enumerate((('THE REGULAR','14'),('THE HIGH ROLLER','38'),('WATER','9'),('ICE','ask'),('NAPKIN','2'))): y=158+i*42; tx(d,(52,y),a,F('figb',30),(255,244,226),'lm'); tx(d,(460,y),b,F('figx',30),(255,214,90),'rm'); d.line([(330,y+8),(410,y+8)],fill=(210,110,90),width=2)
place('dog_menu',im)
im,d=new(384,256,(160,28,26)); tx(d,(192,92),'Hot Dogs',F('yell',86),(255,238,205)); tx(d,(192,182),'NOBODY HAS BEEN SICK TWICE',F('figb',21),(255,214,120)); place('dog_side',im)
im=grad(512,320,(16,60,66),(8,38,44)); d=ImageDraw.Draw(im); d.rectangle([10,10,502,310],outline=(206,166,84),width=5); tx(d,(256,130),'MANDALAY BAY',F('marc',58),(232,200,120)); tx(d,(256,206),'the house always waves',F('yell',40),(232,214,170)); place('flag',im)
# hotel: check-in screen, boards
im,d=new(640,400,(240,241,243)); d.rectangle([0,0,640,46],fill=(18,58,62)); tx(d,(18,24),'MANDALAY BAY  ·  FRONT DESK',F('figb',20),(240,226,190),'lm'); tx(d,(622,24),'you are guest 412 in line',F('fig',16),(200,220,220),'rm')
for i,(a,b,c) in enumerate((('Room','2418, sea view','the sea is a pool'),('Resort fee','$49.95','for the resort'),('Fee fee','$12.00','for the fee'),('Late check-out','$75.00','it is still early'),('Early check-in','$75.00','it is already late'))): y=80+i*46; d.rectangle([18,y-19,622,y+19],fill=(255,255,255) if i%2 else (228,232,234)); tx(d,(32,y),a,F('figb',19),(40,44,48),'lm'); tx(d,(230,y),b,F('fig',19),(40,44,48),'lm'); tx(d,(606,y),c,F('fig',17),(130,120,110),'rm')
d.rounded_rectangle([420,330,622,380],10,fill=(20,120,90)); tx(d,(521,355),'UPGRADE GUEST',F('figb',20),(255,255,255)); tx(d,(32,355),'Card on file: maxed',F('fig',18),(160,50,40),'lm'); place('desk_screen',im)
im,d=new(384,512,(24,20,18)); d.rectangle([12,12,372,500],outline=(190,150,80),width=3); tx(d,(192,56),'Today',F('yell',62),(236,206,140))
for i,(a,b) in enumerate((('9:00','Yoga with Regret, beach'),('11:00','Checkout (theirs)'),('13:00','Seminar: Systems That Work'),('13:05','Seminar ends'),('15:00','Check-in, probably'),('18:00','Wedding, chapel A'),('19:30','Annulment, chapel B'),('21:00','The Ceiling, live'),('Always','Baccarat'))): y=124+i*40; tx(d,(34,y),a,F('figb',18),(214,176,100),'lm'); tx(d,(112,y),b,F('fig',18),(240,232,220),'lm')
place('notice',im)
im=dusk(768,432,33,.8); im=glow(im,lambda d:tx(d,(384,150),'Welcome back',F('yell',110),(200,120,40)),12); d=ImageDraw.Draw(im); tx(d,(384,150),'Welcome back',F('yell',110),(255,240,214)); tx(d,(384,262),'WE KEPT YOUR SEAT WARM AND YOUR DEPOSIT',F('figb',24),(255,225,190)); tx(d,(384,390),'Channel 2: how to play   ·   Channel 3: how to stop (off air)',F('fig',18),(240,225,220)); place('tv',im)
# bottle labels, clock, tags, books, paintings
B=(('OLD DEBT','straight bourbon',(238,226,196),(60,30,20)),('LAST CALL','dry gin',(210,228,226),(20,60,70)),('MARKER 12','aged rum',(40,26,22),(224,180,90)),('CLEAN SHIRT','vodka',(244,246,248),(30,50,110)),('THE COMP','reserve red',(246,240,226),(110,20,36)),('SMALL BLIND','tequila',(30,80,70),(240,220,160)),('BAD BEAT','bitter orange',(214,96,30),(255,240,220)),('HOUSE','champagne',(226,206,150),(40,30,20)))
for i,(a,b,c,e) in enumerate(B): im,d=new(120,150,c); d.rectangle([5,5,114,144],outline=e,width=2); tx(d,(60,46),a.split()[0],F('marc',26 if len(a.split()[0])<7 else 21),e); tx(d,(60,74),' '.join(a.split()[1:]),F('marc',24),e) if ' ' in a else None; d.line([(24,96),(96,96)],fill=e); tx(d,(60,112),b,F('fig',13),e); tx(d,(60,130),'70 cl',F('fig',10),e); place(f'label{i+1}',im)
im,d=new(256,256,(244,238,222)); d.ellipse([4,4,252,252],outline=(60,40,20),width=3)
for i,q in enumerate(('XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI')): t=math.radians(i*30-90); tx(d,(128+98*math.cos(t),128+98*math.sin(t)),q,F('marc',28),(40,28,16))
tx(d,(128,170),'about now',F('yell',22),(120,80,40)); place('clock',im)
im,d=new(256,192,(20,30,40)); im=glow(im,lambda d:tx(d,(128,60),'14:02',F('figx',70),(60,140,170)),6); d=ImageDraw.Draw(im); tx(d,(128,60),'14:02',F('figx',70),(210,240,250)); tx(d,(128,130),'HOUSE PHONE',F('figb',24),(150,190,200)); tx(d,(128,162),'it only calls the casino',F('fig',16),(120,150,160)); place('phone',im)
def paint(w,h,seed):
    rg=np.random.default_rng(seed); y,x=np.mgrid[0:h,0:w]/h; im=np.zeros((h,w,3)); P=[((.86,.80,.70),(.16,.30,.34),(.72,.46,.24)),((.90,.86,.78),(.42,.16,.14),(.20,.22,.28)),((.80,.84,.82),(.10,.26,.36),(.80,.62,.30))][seed%3]; im[:]=P[0]; f=0
    for k in range(9): a,b,c,e=rg.random(4); w_=np.sin((x*(1+3*a)+y*(1+4*b))*3+c*6+np.sin(y*7*e+x*3)*.7); m=np.clip((w_-.35)*4,0,1)[...,None]*.55; im=im*(1-m)+np.array(P[1+k%2])*(.7+.6*rg.random())*m
    im+=rg.normal(0,.018,(h,w,1)); return Image.fromarray(np.uint8(np.clip(im,0,1)*255))
for i in range(3): place(f'painting{i+1}',paint(225,300,i+1))
im,d=new(256,160,(90,20,28)); tx(d,(128,60),'DO NOT',F('figx',44),(255,240,220)); tx(d,(128,112),'disturb the odds',F('yell',34),(255,214,150)); place('door_tag',im)
place('white',Image.new('RGB',(32,32),(255,255,255)))
cur=pack()
A.save(W_+'/lib/tex/art_c.webp',quality=88,method=6); json.dump(R,open(W_+'/lib/art.json','w'),indent=0); A.convert('RGB').resize((1400,1400)).save(W_+'/pic/art.jpg',quality=88); print(len(R),'pictures, down to',cur, os.path.getsize(W_+'/lib/tex/art_c.webp')//1024,'KB')
