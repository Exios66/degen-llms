"""what stands on the pavement"""
from reg import model
from kit import *
BLK='#1b1d1f'; BRZ='#4a3a28'; SS='#c9ccd0'; WARM='#ffdca8'

@model('street_lamp','stripLamp',out=True,note='boulevard lamp, slim, LED head on an arm; glow in p_glow')
def lamp(g):
    H_=6.4
    g.cyl(.17,.03,(0,0,0),m='concrete',c='#a59f95',base=True,b=.006); g.box(.27,.27,.02,(0,0,.03),c=BLK,b=.005,base=True)
    for i in range(4): a=pi/4+i*pi/2; g.cyl(.013,.035,(.15*math.cos(a)*.9,.15*math.sin(a)*.9,.05),m='steel',c=SS,seg=6,base=True,b=.003)
    g.lathe([(0,.05),(.105,.05),(.105,.075),(.092,.1),(.09,.62),(.098,.64),(.098,.66),(.07,.70),(.0,.7)],m='paint',c=BLK,seg=20)
    g.box(.085,.012,.2,(0,-.088,.36),c='#141516',b=.004)
    for z in(.29,.43): g.cyl(.006,.006,(0,-.096,z),ax='y',m='steel',c=SS,seg=6)
    g.lathe([(.066,.68),(.064,1.2),(.042,H_),(.036,H_+.02),(0,H_+.03)],m='paint',c=BLK,seg=16)
    for z in(3.05,): g.cyl(.066,.09,(0,0,z),c=BLK,b=.01)
    for s in(-1,1):
        g.tube([(0,0,H_-.5),(0,s*-.10,H_-.12),(0,s*-.42,H_+.02),(0,s*-.95,H_+.03)],.021,c=BLK,m='paint',n=14)
        with g.at(0,s*-1.12,H_+.03,r=(0,0,0 if s>0 else 180)):
            g.loft([[(x*w,y,z) for x,z in ((-1,0),(-.92,-.022),(.92,-.022),(1,0),(.7,.03*h),(-.7,.03*h))] for y,w,h in ((-.32,.09,.6),(-.27,.125,1),(.12,.125,1.4),(.24,.07,1.7),(.3,.035,1.3))],m='paint',c=BLK,a=30)
            g.box(.19,.33,.006,(0,-.08,-.024),m='glow',c=WARM,b=0)
            if g.hi:
                for i in range(4): g.box(.004,.2,.012,(-.05+i*.033,.0,.045),c=BLK,b=0)

@model('street_lamp_twin','stripLamp',out=True,note='low pedestrian lantern for drives and squares, glass cylinder')
def lamp2(g):
    g.box(.26,.26,.018,(0,0,0),c=BRZ,b=.004,base=True,m='metal'); g.lathe([(0,.018),(.075,.018),(.075,.03),(.058,.05),(.058,3.0),(.062,3.01),(.062,3.05),(0,3.05)],m='metal',c=BRZ,seg=18)
    g.lathe([(.115,3.05),(.12,3.06),(.12,3.09),(.05,3.10),(0,3.1)],m='metal',c=BRZ); g.lathe([(0,3.045),(.115,3.05)],m='metal',c=BRZ)
    g.cyl(.05,.36,(0,0,3.10),m='glow',c=WARM,base=True,seg=16); g.lathe([(.108,3.09),(.108,3.52)],m='glass',c='#f6f8f806',seg=24)
    for i in range(4): a=pi/4+i*pi/2; g.cyl(.006,.44,(.114*math.cos(a),.114*math.sin(a),3.08),m='metal',c=BRZ,base=True,seg=8)
    for i in range(3): g.lathe([(.05,3.2+i*.09),(.098,3.185+i*.09),(.05,3.206+i*.09)],m='steel',c='#d8d8d8',seg=24)
    g.lathe([(.12,3.51),(.128,3.52),(.128,3.55),(.10,3.60),(.02,3.63),(0,3.63)],m='metal',c=BRZ); g.lathe([(0,3.515),(.12,3.51)],m='metal',c=BRZ)

@model('bench','stripBench teakBench',out=True,note='1.7 m, timber slats on cast aluminium feet with arms')
def bench(g):
    W=1.7; wood='#6e4c30'
    for s in(-1,0,1):
        x=s*(W/2-.12); side=[(-.26,.0),(-.2,.0),(-.165,.32),(-.12,.385),(.14,.375),(.2,.34),(.29,.0),(.35,.0),(.265,.4),(.345,.83),(.305,.845),(.225,.445),(.15,.42),(-.2,.43),(-.235,.40)]
        with g.at(x,0,0,r=(90,0,90)): g.extrude(side,.032,b=.006,at=(0,0,-.016),m='paint',c='#2a2c2e')
        for y in(-.23,.32): g.box(.07,.085,.012,(x,y,0),c='#2a2c2e',b=.003,base=True); g.cyl(.009,.012,(x+.02,y,.012),m='steel',c=SS,seg=6,base=True,b=.002)
        if s: 
            with g.at(x,0,0): g.tube([(0,-.215,.41),(0,-.225,.60),(0,-.17,.645),(0,.05,.64),(0,.27,.635)],.016,m='paint',c='#2a2c2e',n=16); g.box(.05,.34,.022,(0,.01,.662),m='wood',c=wood,b=.008)
    for i in range(5): g.box(W,.074,.03,(0,-.185+i*.083,.443-.0025*i),m='wood',c=wood,b=.006,r=(1.5,0,0))
    for i in range(4): t=i/3; g.box(W,.026,.074,(0,.222+.072*t,.52+.285*t),m='wood',c=wood,b=.006,r=(-13,0,0))
    if g.hi:
        for s in(-1,0,1):
            for i in range(5): g.cyl(.006,.004,(s*(W/2-.12),-.185+i*.083,.459-.0025*i),m='steel',c=SS,seg=8)

@model('bin','litter bins',out=True,note='1.05 m, slatted steel with ashtray lid, two mouths')
def bin_(g):
    g.lathe([(0,0),(.25,0),(.26,.012),(.26,.05),(.245,.055),(.245,.1)],m='paint',c='#26282a',seg=32)
    g.lathe([(0,.1),(.215,.1),(.215,.78)],m='paint',c='#121314',seg=24)
    n=28 if g.hi else 16
    for i in range(n):
        a=tau*i/n
        with g.at(math.sin(a)*.243,-math.cos(a)*.243,.42,r=(0,0,math.degrees(a))): g.box(.034 if g.hi else .05,.007,.68,m='steel',c='#8d9195',b=.0015)
    for z in(.12,.72): g.ring(.236,.007,(0,0,z),m='paint',c='#26282a',seg=32)
    g.lathe([(.255,.77),(.262,.78),(.262,.81),(.25,.82)],m='paint',c='#26282a',seg=32); g.lathe([(.25,.77),(.25,.82)],m='paint',c='#26282a')
    for s in(-1,1):
        with g.at(r=(0,0,0 if s<0 else 180)): g.grid(lambda u,v:(.225*math.sin((u-.5)*2.0),-.225*math.cos((u-.5)*2.0),.82+.17*v),10,1,m='paint',c='#26282a',cells=lambda u,v:abs(u-.5)>.36)
    g.lathe([(0,.80),(.2,.80)],m='plain',c='#050505'); g.lathe([(.262,.985),(.268,.995),(.268,1.0),(.2,1.035),(.1,1.05),(.095,1.03),(0,1.03)],m='paint',c='#26282a',seg=32); g.lathe([(0,.985),(.262,.985)],m='paint',c='#26282a',seg=32); g.lathe([(0,1.036),(.095,1.036)],m='gravel',c='#cbb894',seg=20)

@model('bollard','stripGate',out=True,note='1.0 m, stainless')
def bollard(g):
    g.lathe([(0,0),(.1,0),(.1,.012),(.085,.016),(.057,.018),(.057,.90),(.053,.905),(.053,.918),(.057,.923),(.057,.975),(.045,.99),(0,.995)],m='steel',c=SS,seg=24); g.lathe([(.0575,.80),(.0575,.86)],m='plain',c='#e8e8e8',seg=24)
