"""draws lib/tex/game_c.webp (felts, slot screens, cards, chips, roulette numbers) and adds to lib/art2.json"""
import os; W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); src=open(H+'/art.py').read(); exec(src[:src.index('# plates and taxis')].replace('S=2048','S=4096').replace("Image.new('RGB',(S,S),","Image.new('RGB',(S,S),"))
SYM=['seven','cherry','bell','bar','diamond','lemon','horseshoe','crown','coin','dice','palm','wild']
sh=Image.open(W_+'/pic/sym.png').convert('RGBA') if os.path.exists(W_+'/pic/sym.png') else Image.new('RGBA',(1024,768),(200,40,40,255)); sy={n:sh.crop((i%4*256,i//4*256,i%4*256+256,i//4*256+256)) for i,n in enumerate(SYM)}
def paste(im,n,x,y,s): q=sy[n].resize((s,s),3); im.paste(q,(int(x-s/2),int(y-s/2)),q)
def felt(w,h,c):
    a=np.random.default_rng(1).normal(0,2.2,(h,w,1)); return Image.fromarray(np.uint8(np.clip(np.array(c)[None,None]+a,0,255)))
def arc_text(im,cx,cy,r,t,f,c,mid=90,sp=1.0):
    """text on an arc below its centre, readable from outside (the player's side)"""
    d=ImageDraw.Draw(im); W=[d.textlength(q,f)*sp for q in t]; tot=sum(W)/r; a=math.radians(mid)+tot/2
    for q,w in zip(t,W):
        a-=w/r/2; g=Image.new('L',(int(f.size*2),int(f.size*2))); ImageDraw.Draw(g).text((f.size,f.size),q,font=f,fill=255,anchor='mm'); g=g.rotate(90-math.degrees(a),resample=3); x,y=cx+r*math.cos(a),cy+r*math.sin(a); im.paste(Image.new('RGB',g.size,c),(int(x-f.size),int(y-f.size)),g); a-=w/r/2
WH=(240,236,222); YE=(236,206,110)
# blackjack: 2.2 x 1.15 m at 640 px a metre; the dealer stands at the top
im=felt(1408,736,(16,82,62)); d=ImageDraw.Draw(im); cx,cy=704,-250
arc_text(im,cx,cy,560,'BLACKJACK PAYS 6 TO 5',F('marc',66),YE); arc_text(im,cx,cy,640,'the dealer must stand on 17, the player must stand it',F('fig',26),WH)
for r in(668,716): d.arc([cx-r,cy-r,cx+r,cy+r],28,152,fill=WH,width=3)
arc_text(im,cx,cy,692,'INSURANCE PAYS 2 TO 1      AND NEVER WHEN IT MATTERS      INSURANCE PAYS 2 TO 1',F('figb',24),WH)
for i in range(7):
    a=math.radians(38+i*104/6); x,y=cx+820*math.cos(a)*1.0,cy+820*math.sin(a); 
    d.ellipse([x-40,y-40,x+40,y+40],outline=WH,width=4); im2=sy['palm'].resize((44,44),3); im.paste(im2,(int(x-22),int(y-22)),im2)
place('felt_blackjack',im)
# roulette layout 1.5 x .75 m; zero at the left
im=felt(1200,600,(16,82,62)); d=ImageDraw.Draw(im); RED={1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36}; x0,y0,cw,ch=130,70,76,100
def cell(x,y,w,h,t,c=None,f=38,rot=0):
    d.rectangle([x,y,x+w,y+h],fill=c,outline=WH,width=3)
    if rot: q=Image.new('L',(int(h),int(w))); ImageDraw.Draw(q).text((h/2,w/2),t,font=F('figb',f),fill=255,anchor='mm'); q=q.rotate(90,expand=True); im.paste(Image.new('RGB',q.size,WH),(int(x),int(y)),q)
    else: d.text((x+w/2,y+h/2),t,font=F('figb',f),fill=WH,anchor='mm')
for n in range(1,37): cell(x0+(n-1)//3*cw,y0+(2-(n-1)%3)*ch,cw,ch,str(n),(164,28,30) if n in RED else (22,22,24),38,1)
for k,t in enumerate(('0','00')): cell(x0-cw,y0+(1-k)*150,cw,150,t,None,38,1)
for k in range(3): cell(x0+12*cw,y0+k*ch,cw*1.05,ch,'2 to 1',None,24,1); cell(x0+k*4*cw,y0+3*ch,4*cw,80,('1st 12','2nd 12','3rd 12')[k],None,34)
for k,t in enumerate(('1 to 18','EVEN','','','ODD','19 to 36')):
    x=x0+k*2*cw; cell(x,y0+3*ch+80,2*cw,80,t,None,30)
    if not t: d.polygon([(x+cw,y0+3*ch+92),(x+cw+52,y0+3*ch+120),(x+cw,y0+3*ch+148),(x+cw-52,y0+3*ch+120)],fill=(164,28,30) if k==2 else (22,22,24),outline=WH)
tx(d,(600,570),'the wheel has no memory; the pit has cameras',F('yell',30),YE); place('felt_roulette',im)
# craps 3.5 x 1.35 m at 560 px a metre: two equal ends, propositions between
im=felt(1960,756,(16,74,110)); d=ImageDraw.Draw(im)
def end(m):
    X=(lambda x:x) if not m else (lambda x:1960-x)
    def R(x,y,w,h,t='',c=None,f=26,col=WH):
        a,b=sorted((X(x),X(x+w))); d.rectangle([a,y,b,y+h],fill=c,outline=WH,width=3); 
        if t:
            q=t.split('\n'); [tx(d,((a+b)/2,y+h/2+(i-(len(q)-1)/2)*f*1.15),l,F('figb',f),col) for i,l in enumerate(q)]
    for i,t in enumerate(('4','5','SIX','8','NINE','10')): R(190+i*88,24,88,120,t,None,34 if len(t)<4 else 28,(232,60,50)); R(190+i*88,144,88,30,'',None)
    R(106,24,84,150,"DON'T\nCOME\nBAR",None,20); R(106,174,612,130,'COME',None,76,(232,60,50)); R(106,304,612,120,'',None); tx(d,(X(412),334),'FIELD',F('figx',30),YE); tx(d,(X(412),384),'2  ·  3  ·  4  ·  9  ·  10  ·  11  ·  12',F('figb',34),WH)
    R(106,424,612,62,"DON'T PASS BAR",None,34); R(30,486,688,84,'PASS LINE',None,52,YE); a,b=sorted((X(30),X(106))); d.rectangle([a,24,b,570],outline=WH,width=3); q=Image.new('L',(460,76)); ImageDraw.Draw(q).text((230,38),'PASS LINE',font=F('figb',44),fill=255,anchor='mm'); q=q.rotate(90 if not m else -90,expand=True); im.paste(Image.new('RGB',q.size,YE),(int(min(X(30),X(106))),70),q)
    for i,t in enumerate(('BIG 6','BIG 8')): R(106+i*110,570,110,70,t,None,26,(232,60,50))
    tx(d,(X(520),664),'dice are not your friends, they are cubes',F('yell',30),YE)
end(0); end(1); d.rectangle([770,24,1190,640],outline=WH,width=4)
for i,(t,o) in enumerate((('SEVEN','4 to 1'),('HARD 6','9 to 1'),('HARD 10','7 to 1'),('HARD 8','9 to 1'),('HARD 4','7 to 1'),('THREE','15 to 1'),('TWO','30 to 1'),('TWELVE','30 to 1'),('HORN','it varies'),('ANY CRAPS','7 to 1'))): x,y=770+(i%2)*210,24+i//2*123; d.rectangle([x,y,x+210,y+123],outline=WH,width=3); tx(d,(x+105,y+46),t,F('figx',30),(240,214,120)); tx(d,(x+105,y+88),o,F('fig',22),WH)
place('felt_craps',im)
# baccarat 2.5 x 1.15 m
im=felt(1500,690,(88,20,30)); d=ImageDraw.Draw(im); cx,cy=750,-420
for r,c in((640,WH),(730,WH),(820,WH),(900,WH)): d.arc([cx-r,cy-r,cx+r,cy+r],38,142,fill=c,width=3)
for i in range(10): a=math.radians(38+i*104/9); d.line([cx+640*math.cos(a),cy+640*math.sin(a),cx+900*math.cos(a),cy+900*math.sin(a)],fill=WH,width=3)
for i in range(9):
    a=38+(i+.5)*104/9; arc_text(im,cx,cy,685,'TIE 8:1',F('figb',22),(120,200,150),a); arc_text(im,cx,cy,775,'BANKER',F('figb',28),(240,190,90),a); arc_text(im,cx,cy,860,'PLAYER',F('figb',26),(160,196,240),a); x,y=cx+965*math.cos(math.radians(a)),cy+965*math.sin(math.radians(a)); d.ellipse([x-28,y-28,x+28,y+28],outline=WH,width=3); tx(d,(x,y),str(9-i),F('figb',28),WH)
tx(d,(750,96),'BACCARAT',F('marc',84),YE,sp=12); tx(d,(750,160),'two hands, one outcome',F('yell',36),WH); place('felt_baccarat',im)
im=felt(1200,600,(20,60,96)); d=ImageDraw.Draw(im); d.rounded_rectangle([110,100,1090,500],200,outline=YE,width=4); tx(d,(600,270),'MANDALAY BAY',F('marc',76),YE,sp=8); tx(d,(600,346),'a chair and a chip',F('yell',44),WH)
for i in range(5): d.rounded_rectangle([390+i*88,390,462+i*88,476],8,outline=(150,180,200),width=2)
place('felt_poker',im)
# roulette numbers, 1024
NUM=['0','28','9','26','30','11','7','20','32','17','5','22','34','15','3','24','36','13','1','00','27','10','25','29','12','8','19','31','18','6','21','33','16','4','23','35','14','2']
im=Image.new('RGB',(1024,1024),(60,34,18)); d=ImageDraw.Draw(im); s=360/38
for i,n in enumerate(NUM): d.pieslice([4,4,1020,1020],-90+(i-.5)*s,-90+(i+.5)*s,fill=(20,96,52) if n in('0','00') else (160,22,26) if int(n) in RED else (18,18,20))
for i,n in enumerate(NUM):
    g=Image.new('L',(90,90)); ImageDraw.Draw(g).text((45,45),n,font=F('figb',44),fill=255,anchor='mm'); g=g.rotate(-i*s,resample=3); a=math.radians(-90+i*s); x,y=512+455*math.cos(a),512+455*math.sin(a); im.paste(Image.new('RGB',g.size,(244,238,220)),(int(x-45),int(y-45)),g)
d=ImageDraw.Draw(im); [d.ellipse([512-r,512-r,512+r,512+r],outline=(210,170,90),width=5) for r in(505,398,300)]; d.ellipse([212,212,812,812],fill=(74,38,18)); place('wheel_numbers',im)
# slot screens: 640 x 800, reels 5 x 3 with panel; tops 640 x 384
def reels(im,box,rows,cols,names,seed):
    rg=random.Random(seed); x0,y0,x1,y1=box; w,h=(x1-x0)/cols,(y1-y0)/rows; d=ImageDraw.Draw(im); 
    for i in range(cols):
        st=grad(int(w)-6,int(y1-y0),(250,246,236),(226,216,196)); a=np.array(st,float); t=np.abs(np.linspace(-1,1,a.shape[0]))[:,None,None]; a*=1-.55*t**3; im.paste(Image.fromarray(np.uint8(a)),(int(x0+i*w)+3,int(y0)))
        q=names[:]; rg.shuffle(q)
        for j in range(rows): paste(im,q[j%len(q)] if not(j==1 and i in(1,2,3)) else names[0],x0+(i+.5)*w,y0+(j+.5)*h,int(min(w,h)*.90))
    d.rectangle(box,outline=(230,190,90),width=6); d.line([x0,(y0+y1)/2,x1,(y0+y1)/2],fill=(255,70,60),width=3)
TH=[('Regret 7s',(90,8,20),(24,2,10),['seven','cherry','bar','bell','coin'],'IT ALMOST HIT'),('Palm Money',(4,70,84),(2,18,40),['palm','coin','wild','lemon','crown'],'MAX BET, MIN SLEEP'),('Diamond Dues',(40,20,110),(10,6,40),['diamond','crown','seven','bell','horseshoe'],'DUES PAID DAILY'),('Lucky-ish',(16,84,40),(4,26,18),['horseshoe','dice','cherry','lemon','wild'],'ISH IS DOING A LOT OF WORK')]
for i,(t,c0,c1,nm,sl) in enumerate(TH):
    im=grad(640,800,c0,c1); im=glow(im,lambda d:tx(d,(320,62),t,F('yell',74),(255,170,60)),12); d=ImageDraw.Draw(im); tx(d,(320,62),t,F('yell',74),(255,244,220)); reels(im,(24,128,616,592),3,5,nm,i); d=ImageDraw.Draw(im)
    for k,(a,b) in enumerate((('CREDIT',('412','38','7','1,204')[i]),('BET',('88','75','40','250')[i]),('WIN',('0','0','0','2')[i]))): x=24+k*200; d.rounded_rectangle([x,618,x+192,706],10,fill=(8,8,12),outline=(210,170,90),width=3); tx(d,(x+96,640),a,F('figb',22),(220,190,130)); tx(d,(x+96,678),b,F('figx',42),(255,80,60) if a=='WIN' else (255,226,120))
    tx(d,(320,752),sl,F('figb',28),(255,226,180)); place(f'slot{i+1}',im)
    im=grad(640,400,c1,c0); 
    for k in range(8): im=glow(im,lambda d,k=k:d.polygon([(320,430),(-60+k*110,-40),(0+k*110,-40)],fill=tuple(int(v*.5) for v in c0)),16)
    im=glow(im,lambda d:tx(d,(320,120),t,F('yell',120),(255,150,50)),16); d=ImageDraw.Draw(im); tx(d,(320,120),t,F('yell',120),(255,246,226)); [paste(im,nm[k],100+k*110,262,150 if k!=2 else 190) for k in(0,4,1,3,2)]; d.rounded_rectangle([90,344,550,392],12,fill=(10,8,10),outline=(230,190,90),width=3); tx(d,(320,368),('JACKPOT $ 1,000,041.17','GRAND $ 88,412.03','MAJOR $ 9,999.98','MINI $ 14.02')[i],F('figx',32),(255,214,90)); place(f'top{i+1}',im)
# cards
def card(r,s,w=100,h=140):
    im=Image.new('RGB',(w,h),(250,249,245)); d=ImageDraw.Draw(im); col=(178,20,26) if s in 'hd' else (22,22,26)
    def pip(x,y,k,c=col):
        if s=='d': d.polygon([(x,y-k),(x+k*.74,y),(x,y+k),(x-k*.74,y)],fill=c)
        elif s=='h': d.polygon([(x-k*.94,y-k*.18),(x,y+k),(x+k*.94,y-k*.18),(x+k*.5,y-k*.6),(x,y-k*.35),(x-k*.5,y-k*.6)],fill=c); [d.ellipse([x+q*k*.48-k*.5,y-k*.95+0,x+q*k*.48+k*.5,y+k*.05],fill=c) for q in(-1,1)]
        elif s=='s': d.polygon([(x-k*.94,y+k*.18),(x,y-k),(x+k*.94,y+k*.18),(x,y+k*.35)],fill=c); [d.ellipse([x+q*k*.46-k*.5,y-k*.12,x+q*k*.46+k*.5,y+k*.82],fill=c) for q in(-1,1)]; d.polygon([(x,y+k*.1),(x+k*.35,y+k),(x-k*.35,y+k)],fill=c)
        else: [d.ellipse([x+a*k-k*.46,y+b*k-k*.46,x+a*k+k*.46,y+b*k+k*.46],fill=c) for a,b in((0,-.5),(-.48,.2),(.48,.2))]; d.polygon([(x,y-k*.1),(x+k*.35,y+k),(x-k*.35,y+k)],fill=c)
    tx(d,(13,17),r,F('figb',22 if len(r)==1 else 18),col); pip(13,37,8); q=im.crop((0,0,28,50)).rotate(180); im.paste(q,(w-28,h-50)); d=ImageDraw.Draw(im); L={'A':[(0,0)],'2':[(0,-1),(0,1)],'3':[(0,-1),(0,0),(0,1)],'4':[(-1,-1),(1,-1),(-1,1),(1,1)],'5':[(-1,-1),(1,-1),(-1,1),(1,1),(0,0)],'6':[(-1,-1),(1,-1),(-1,1),(1,1),(-1,0),(1,0)],'7':[(-1,-1),(1,-1),(-1,1),(1,1),(-1,0),(1,0),(0,-.5)],'8':[(-1,-1),(1,-1),(-1,1),(1,1),(-1,0),(1,0),(0,-.5),(0,.5)],'9':[(-1,-1),(1,-1),(-1,1),(1,1),(-1,-.34),(1,-.34),(-1,.34),(1,.34),(0,0)],'10':[(-1,-1),(1,-1),(-1,1),(1,1),(-1,-.34),(1,-.34),(-1,.34),(1,.34),(0,-.66),(0,.66)]}
    if r in L: [pip(50+a*19,70+b*44,28 if r=='A' else 10.5) for a,b in L[r]]
    else:
        d.rectangle([28,22,72,118],outline=(170,130,60),width=2,fill={'J':(214,190,130),'Q':(196,60,56),'K':(44,70,120)}[r]); [d.line([(28,22+k*12),(72,34+k*12)],fill=(236,214,150),width=2) for k in range(8)]; d.ellipse([36,42,64,98],fill=(250,246,236)); tx(d,(50,70),r,F('marc',38),col)
    return im
for s in 'shdc':
    for r in('A','2','3','4','5','6','7','8','9','10','J','Q','K'): place(f'card_{r}{s}',card(r,s))
im=Image.new('RGB',(100,140),(250,249,245)); d=ImageDraw.Draw(im); d.rectangle([7,7,92,132],fill=(20,70,78)); [d.line([(7,y),(92,y+a)],fill=(190,150,80),width=1) for y in range(-80,220,9) for a in(85,-85)]; d.rectangle([0,0,99,6],fill=(250,249,245)); d.rectangle([0,133,99,139],fill=(250,249,245)); d.rectangle([0,0,6,139],fill=(250,249,245)); d.rectangle([93,0,99,139],fill=(250,249,245)); place('card_back',im)
CH=(('1',(236,232,222),(40,70,130)),('5',(172,26,30),(240,236,226)),('25',(20,104,62),(240,236,226)),('100',(24,24,28),(240,236,226)),('500',(92,40,128),(240,220,140)),('1000',(214,150,30),(60,20,20)))
for n,c,e in CH:
    im=Image.new('RGB',(136,136),c); d=ImageDraw.Draw(im); [d.pieslice([0,0,135,135],k*60-11,k*60+11,fill=e) for k in range(6)]; d.ellipse([18,18,117,117],fill=c); d.ellipse([26,26,109,109],fill=(246,242,230),outline=e if sum(e)<500 else c,width=3); tx(d,(68,64),n,F('figx',34 if len(n)<4 else 26),(30,30,34)); tx(d,(68,90),'MANDALAY',F('figb',9),(90,80,70)); place(f'chip_{n}',im)
# video poker
im=grad(640,512,(8,26,96),(4,10,44)); d=ImageDraw.Draw(im); P=(('ROYAL FLUSH','250','4000'),('STRAIGHT FLUSH','50','250'),('FOUR OF A KIND','25','125'),('FULL HOUSE','9','45'),('FLUSH','6','30'),('STRAIGHT','4','20'),('THREE OF A KIND','3','15'),('TWO PAIR','2','10'),('JACKS OR BETTER','1','5'))
for i,(a,b,c) in enumerate(P): y=22+i*26; d.rectangle([20,y-13,620,y+13],outline=(230,200,60),width=1); d.rectangle([500,y-13,620,y+13],fill=(150,20,24)) ; tx(d,(30,y),a,F('figb',19),(255,226,70),'lm'); tx(d,(470,y),b,F('figb',19),(255,226,70),'rm'); tx(d,(606,y),c,F('figb',19),(255,240,200),'rm')
tx(d,(320,264),'SO CLOSE',F('figx',24),(255,255,255))
for i,q in enumerate(('10h','Jh','Qh','Kh','4c')): c=card(q[:-1],q[-1]).resize((114,160),3); im.paste(c,(22+i*121,300)); tx(ImageDraw.Draw(im),(79+i*121,300-12),'HELD',F('figx',16),(255,226,70)) if i<4 else None
d=ImageDraw.Draw(im); tx(d,(24,486),'CREDIT 12',F('figx',28),(255,80,60),'lm'); tx(d,(616,486),'BET 5',F('figx',28),(255,226,70),'rm'); place('vpoker',im)
im=grad(640,240,(150,14,20),(50,2,8)); im=glow(im,lambda d:tx(d,(320,92),'Deuces Mild',F('yell',112),(255,170,50)),14); d=ImageDraw.Draw(im); tx(d,(320,92),'Deuces Mild',F('yell',112),(255,246,226)); tx(d,(320,190),'VIDEO POKER  ·  SKILL OPTIONAL',F('figb',26),(255,226,180)); place('vptop',im)
im=dusk(640,360,61,.9); d=ImageDraw.Draw(im); [d.rectangle([0,20+i*56,640,68+i*56],fill=(10,14,22)) for i in range(6)]
for i,(a,b,c) in enumerate((('HOME','+3½','-110'),('AWAY','-3½','-110'),('YOUR PARLAY','leg 6 of 7','PENDING'),('YOUR PARLAY','leg 7 of 7','LOST'),('OVER','48½','-105'),('UNDER','the weather','-115'))): y=44+i*56; tx(d,(20,y),a,F('figb',26),(255,255,255),'lm'); tx(d,(400,y),b,F('fig',24),(200,210,220),'mm'); tx(d,(620,y),c,F('figx',26),(255,200,60) if c!='LOST' else (255,70,60),'rm')
place('odds',im)
cur=pack(); Hh=-(-cur//256)*256; A=A.crop((0,0,S,Hh)); k=S/Hh; R={n:(a,1-(1-b)*k,c,1-(1-d_)*k) for n,(a,b,c,d_) in R.items()}
A.save(W_+'/lib/tex/game_c.webp',quality=86,method=6); json.dump(R,open(W_+'/lib/art2.json','w'),indent=0); A.resize((1600,int(1600*Hh/S))).save(W_+'/pic/game.jpg',quality=88); print(len(R),'pictures',A.size,os.path.getsize(W_+'/lib/tex/game_c.webp')//1024,'KB')
