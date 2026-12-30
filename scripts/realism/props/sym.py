"""the symbols of the slot reels: made as things and rendered once -> pic/sym.png (4 x 3, transparent)"""
import sys,os; W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
import bpy,kit,math; from kit import *
bpy.ops.wm.read_factory_settings(use_empty=True); obs=[]
def S(f): g=G(seed=len(obs)); f(g); o=kit.build(g,f.__name__); i=len(obs); bb=[Vector(c) for c in o.bound_box]; lo=Vector([min(v[k] for v in bb) for k in range(3)]); hi=Vector([max(v[k] for v in bb) for k in range(3)]); s=.86/max(hi.x-lo.x,hi.z-lo.z); o.scale=(s,)*3; o.location=Vector((i%4-1.5,0,1-i//4))-(lo+hi)/2*s; obs.append(o); return f
UP=(90,0,0); GO='#d9a23c'
@S
def seven(g):
    P=[(-.36,.5),(.38,.5),(.38,.33),(.02,-.5),(-.22,-.5),(.12,.28),(-.20,.28),(-.24,.16),(-.36,.16)]
    g.extrude(P,.20,b=.045,seg=4,m='chrome',c=GO,r=UP,at=(0,.0,0)); g.extrude([(x*.86+.005,y*.90+.012) for x,y in P],.10,b=.03,seg=4,m='car',c='#c4080e',r=UP,at=(0,-.13,0))
@S
def cherry(g):
    for x,z in((-.22,-.22),(.20,-.30)): g.lathe([(0,-.215),(.10,-.20),(.19,-.09),(.215,.03),(.18,.14),(.09,.185),(.03,.165),(0,.15)],(x,0,z),smooth=30,m='car',c='#b0060f',seg=40,a=80); g.tube([(x,0,z+.15),(x*.9,-.02,z+.35),(.10,0,.46)],[.018,.015,.024],'gloss','#5d7a25',n=18,seg=10)
    g.grid(lambda u,v:(.10-.52*v,-.05*math.sin(pi*v)+.05*abs(2*u-1),.46-.12*v**2+(u-.5)*.26*math.sin(pi*min(1,.03+v))**.8),10,16,m='gloss',c='#3f8a2a',a=80,back=.01)
@S
def bell(g):
    g.lathe([(0,.40),(.07,.40),(.17,.36),(.23,.22),(.26,-.02),(.33,-.20),(.42,-.30),(.44,-.35),(.40,-.375),(.34,-.36),(0,-.34)][::-1],smooth=60,m='chrome',c=GO,seg=60,a=80); g.ball(.09,(0,-.0,-.40),20,m='chrome',c='#b9812c'); g.ring(.055,.022,(0,0,.44),ax='y',m='chrome',c=GO); g.ring(.283,.014,(0,0,-.10),m='chrome',c='#c23b22',seg=60)
@S
def bar(g):
    g.box(.98,.16,.40,m='chrome',c=GO,b=.05,seg=4); g.box(.88,.05,.30,(0,-.075,0),m='car',c='#101418',b=.02,seg=3); g.text('BAR',.36,.05,'figx',b=.01,m='chrome',c='#f4f4f4',at=(0,-.095,0),r=UP)
@S
def diamond(g):
    n=8; R=[[(math.sin(a)*r,-math.cos(a)*r,z) for a in(np.arange(n)+o)*tau/n] for r,z,o in((.28,.24,.5),(.44,.10,0),(.46,.06,.5),(.02,-.44,.5))]; g.loft(R[::-1],m='chrome',c='#8fd8ff',a=1)
@S
def lemon(g): g.lathe([(0,-.42),(.05,-.40),(.10,-.34),(.24,-.20),(.29,0),(.24,.20),(.10,.34),(.055,.40),(0,.415)],smooth=40,m='car',c=lambda x,y,z:'#f0c414',seg=44,a=80,r=(0,62,0)); g.grid(lambda u,v:(.30+.30*v,-.10,.30+.10*v+(u-.5)*.16*math.sin(pi*min(1,.05+v))),6,10,m='gloss',c='#3f8a2a',back=.008,a=80)
@S
def horseshoe(g):
    P=[(.38*math.sin(a),0,.10-.42*math.cos(a)*-1) for a in np.linspace(-2.45,2.45,26)]; g.tube(P,1,m='porcelain',c='#9aa3ab',n=50,prof=[(-.10,-.05),(.10,-.05),(.10,.05),(-.10,.05)],up=(0,1,0)); [g.cyl(.022,.02,(.38*math.sin(a),-.055,.10+.42*math.cos(a)),ax='y',m='plain',c='#22262a',seg=12) for a in np.linspace(-2.1,2.1,8)]
@S
def crown(g):
    n=5; g.lathe([(.36,-.30),(.40,-.30),(.41,-.14),(.37,-.14)],m='chrome',c=GO,seg=60); 
    def f(u,v): a=u*tau; h=.24+.34*(abs(((u*n+.0)%1)-.5)*2)**1.3; return ((.385+.10*v)*math.sin(a),-(.385+.10*v)*math.cos(a),-.14+h*v)
    g.grid(f,60,6,wu=True,m='chrome',c=GO,a=70,back=-.012); [g.ball(.050,(.485*math.sin(i*tau/n),-.485*math.cos(i*tau/n),.47),14,m='car',c='#c4080e') for i in range(n)]; [g.ball(.045,(.41*math.sin((i+.5)*tau/10),-.41*math.cos((i+.5)*tau/10),-.22),12,m='car',c=('#1b57c4','#16803c')[i%2]) for i in range(10)]
@S
def coin(g): g.lathe([(0,-.05),(.44,-.05),(.46,-.03),(.46,.03),(.44,.05),(.40,.05),(.38,.03),(0,.03)],r=UP,m='porcelain',c='#c98a20',seg=64,a=30); g.text('7',.62,.05,'marc',b=.01,m='chrome',c='#f0c060',at=(0,-.028,.0),r=UP)
@S
def dice(g): 
    with g.at(r=(24,0,38)):
        g.box(.6,.6,.6,m='car',c='#b30d14',b=.07,seg=4); q=.302
        for n,(ax,s) in {5:('y',-1),3:('x',1),6:('z',1),2:('x',-1)}.items():
            for a,b in {5:[(0,0),(-1,-1),(1,1),(-1,1),(1,-1)],3:[(0,0),(-1,-1),(1,1)],6:[(-1,-1),(1,1),(-1,1),(1,-1),(0,1),(0,-1)],2:[(-1,-1),(1,1)]}[n]: g.cyl(.05,.012,{'x':(s*q,a*.16,b*.16),'y':(a*.16,s*q,b*.16),'z':(a*.16,b*.16,s*q)}[ax],ax=ax,m='gloss',c='#ffffff',seg=18)
@S
def palm(g):
    g.tube([(.10,0,-.46),(.02,0,-.1),(.06,0,.18)],[.055,.04,.03],'gloss','#a8743a',n=20,seg=12); 
    for i in range(9):
        a=i*40; g.grid(lambda u,v,a=math.radians(a):(.06+math.cos(a)*.50*v,-.03-.18*math.sin(a)*v*0-.05,.20+.20*math.sin(pi*v*.8)*(.6+.4*math.sin(a))-.30*v*v*(1.1-.6*math.sin(a))+(u-.5)*.11*math.sin(pi*min(1,.05+v))),4,10,m='gloss',c=('#2f9a4a','#3fb35a')[i%2],back=.006,a=80)
@S
def wild(g): g.lathe([(0,-.05),(.47,-.05),(.49,0),(.47,.05),(.42,.05),(.40,.03),(0,.03)],r=UP,k=(1,1,1),m='car',c='#5a1a9a',seg=8,a=20); g.text('WILD',.30,.07,'figx',b=.012,m='chrome',c=GO,at=(0,-.03,0),r=UP)
sc=bpy.context.scene; cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.type='ORTHO'; cam.ortho_scale=4; co.location=(0,-10,0); co.rotation_euler=(math.pi/2,0,0)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; T=w.node_tree; bg=T.nodes['Background']; tc=T.nodes.new('ShaderNodeTexCoord'); nz=T.nodes.new('ShaderNodeTexWave'); nz.inputs['Scale'].default_value=.38; nz.bands_direction='Z'; r=T.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.08,.08,.10,1); r.color_ramp.elements[1].color=(1.6,1.6,1.7,1); T.links.new(tc.outputs[0],nz.inputs[0]); T.links.new(nz.outputs[0],r.inputs[0]); T.links.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.9
l=bpy.data.lights.new('a','AREA'); l.energy=700; l.size=4; q=bpy.data.objects.new('a',l); q.location=(-3,-6,5); q.rotation_euler=(-q.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(q)
sc.render.engine='CYCLES'; sc.cycles.samples=40; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.render.threads_mode='FIXED'; sc.render.threads=2; sc.view_settings.view_transform='Standard'; sc.render.resolution_x=1024; sc.render.resolution_y=768; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=W_+'/pic/sym.png'; bpy.ops.render.render(write_still=True)
