# ruff: noqa: F821 (a part of shot.py: runs there with exec and shares its names)
# ---- night on the scanned town: rooms behind the panes, floodlight, light from the street. Every group of light has its own switch: Value nodes labelled
#      WINDOWS, STREETS, FLOODS (hotel fronts, dark after two), SIGNS (names, screens, neon: all night), BEAM, EDGES (the pyramid's corners, whose colour drifts) and BEACONS.
#      `switch` turns them, so that one scene gives a picture of each group alone. MASK 1 paints the last three pure red, green and blue: three masks in one picture
GROUPS=('WINDOWS','STREETS','FLOODS','SIGNS','BEAM','EDGES','BEACONS')
def grp(t,name): n=t.new('ShaderNodeValue',label=name); n.outputs[0].default_value=0; return E(t,n.outputs[0])
def switch(windows=0,streets=0,floods=0,signs=0,beam=0,edges=0,beacons=0,mask=0):
    k=dict(WINDOWS=windows,STREETS=streets,FLOODS=floods,SIGNS=signs,BEAM=beam,EDGES=edges,BEACONS=beacons,MASK=mask,NIGHT=0)
    for m in bpy.data.materials:
        if m.node_tree:
            for n in m.node_tree.nodes:
                if n.type=='VALUE' and n.label in k: n.outputs[0].default_value=k[n.label]
            m.node_tree.update_tag()
def fimage(name,a):
    h,w=a.shape[:2]; i=bpy.data.images.new(name,w,h,float_buffer=True,alpha=True); px=np.ones((h,w,4),np.float32); px[...,:a.shape[2]]=a; i.colorspace_settings.name='Linear Rec.709'; i.alpha_mode='CHANNEL_PACKED'; i.pixels.foreach_set(px.ravel()); i.update(); return i
GLOWS=[(fimage('glow_'+n,np.load(KIT+f'/glow_{n}.npy')),b) for n,b in (('wide',(-16000,17000,-15000,22000)),('far',(-2700,2900,3300,10300)),('near',(-1300,1500,-900,3300)))]
def vadd(t,a,b): n=t.new('ShaderNodeVectorMath',operation='ADD'); t.set(n.inputs[0],a); t.set(n.inputs[1],b); return E(t,n.outputs[0])
def vmul(t,a,b): n=t.new('ShaderNodeVectorMath',operation='MULTIPLY'); t.set(n.inputs[0],a); t.set(n.inputs[1],b); return E(t,n.outputs[0])
def xyz(t,v): s=t.new('ShaderNodeSeparateXYZ'); t.set(s.inputs[0],v); return [E(t,o) for o in s.outputs]
def lookup(t,img,box,x,y,ext='CLIP',interp='Linear'):
    c=t.new('ShaderNodeCombineXYZ'); t.set(c.inputs[0],(x-box[0])/(box[1]-box[0])); t.set(c.inputs[1],(y-box[2])/(box[3]-box[2])); i=t.new('ShaderNodeTexImage',extension=ext,interpolation=interp); i.image=img; t.l.new(c.outputs[0],i.inputs[0]); return E(t,i.outputs[0]),E(t,i.outputs[1])
def streetlight(t,x,y):
    out=None
    for img,box in GLOWS:
        c,a=lookup(t,img,box,x,y); out=c if out is None else t.mix(a,out,c)
    return out
# floodlight, as the photographs from the top of W show it. colour, strength, how it falls off (1 from the ground up, 0 even), crown colour and strength,
# then where they differ from the usual: height of the crown in metres (13), light on the panes against the wall (.35), share of the rooms that are lit (1)
GOLD=0xffab2a; AMBER=0xff8412; CREAM=0xffd98a
LOW=P['eye']<30; NEARBY=0xffe9b8 if LOW else 0xf6cc3a      # Excalibur is cream-white from its own gate, yellow from the towers across the way
FL=dict(bellagio_podium=(0xffb868,.22,.6,0xffe8a8,.4,2.5,.5,1),paris_podium=(0xffbe6a,.5,.6,0xffe0a0,.7,3,.4,1),miracle_mile=(0xffa050,.35,.6,0xff6ab0,.7,2.5,.4,1),      # low floors first: the towers paint over them
 mandalay_tower=(0xffc46a,0,.5,0xffe2b0,.10),w_tower=(0xffc46a,0,.6,0xffe6b8,.10),luxor_west_tower=(0xffc877,.012,1,0xffc877,0,13,.2,.05),luxor_east_tower=(0xffc877,.012,1,0xffc877,0,13,.2,.05),
 excalibur_north_tower=(NEARBY,.7 if LOW else .11,.7,0xffe2b8,.05,6,.15,.35),excalibur_south_tower=(NEARBY,.85,.7,0xffe2a0,.35,6,.12,.35),nyny_empire=(0xfff0d8,.42,.35,0xfffaf0,3.0,42,.12,.5),nyny_chrysler=(0xfff1d6,.40,.2,0xfff6de,2.6,26,.15,.5),nyny_1=(0x2f8f86,.12,.4,0x9fe0d6,.1,6,.6,.3),nyny_2=(0xff5a34,.16,.4,0xffe8c8,.5,4,.35,.3),nyny_3=(0xffb48a,.62,.55,0xffc8a0,.4,13,.12,.4),nyny_4=(0xffffff,.5,.5,0xfff1d6,.3,6,.12,.4),nyny_5=(0xffb43c,1.05,.5,0xffc860,.9,8,.12,.4),nyny_6=(0xffa630,1.1,.5,0xffb850,.9,8,.2,.4),nyny_7=(0xff9018,.9,.5,0xffa030,.7,6,.3,.4),nyny_8=(0xffffff,.45,.5,0xfff1d6,.3,6,.12,.4),
 mgm_grand=(0x00ff58,.95,.6,0x10ff60,.03,8,.10,.05),mgm_grand_steps=(0x00ff58,1.05,.6,0x10ff60,.03,3,.10,.05),mgm_grand_west=(0x00ff58,1.3,.35,0x10ff60,.4,3,.2,.12),park_mgm=(0xfff0dc,.36,.45,0xffcf60,.55,8,.10,.35),
 aria_main=(0xfff3de,.05,1,0xffd070,2.2,9,.8,1.5),aria_north=(0xfff3de,.05,1,0xffd070,2.0,8,.8,1.5),vdara_1=(0xffe0b0,.06,.8,0xffffff,.05,13,.4,1.5),vdara_2=(0xffe0b0,.06,.8,0xffffff,.05,13,.4,1.5),vdara_3=(0xffe0b0,.06,.8,0xffffff,.05,13,.4,1.5),waldorf=(0xfff3d8,.03,.7,0xffffff,.05,13,.3,.45),veer_west=(0xffc870,.12,.6,0xffd890,.4),veer_east=(0xffc870,.12,.6,0xffd890,.4),
 cosmo_chelsea=(0x3d4bff,.10,.8,0x4a60ff,.15,13,.6,1.2),cosmo_boulevard=(0x3d4bff,.12,.8,0x50a8ff,1.4,7,.6,1.2),elara=(0x9ac0ff,.012,.6,0x5aa0ff,.0,13,.4,.3),signature_1=(CREAM,.34,.5,GOLD,.5,6,.2,.35),signature_2=(CREAM,.34,.5,GOLD,.5,6,.2,.35),signature_3=(CREAM,.34,.5,GOLD,.5,6,.2,.35),
 planet_hollywood=(GOLD,1.1,.5,0xfff0c0,2.2,5,.12,.8),planet_hollywood_s=(GOLD,1.0,.5,0xffd890,1.0,5,.12,.8),planet_hollywood_n=(GOLD,1.0,.5,0xffd890,1.2,5,.25,.8),paris=(GOLD,1.0,.45,0x7fb0ff,.8,9,.12,.8),versailles=(GOLD,1.0,.45,0x7fb0ff,.6,9,.12,.8),bellagio=(0xffc060,.9,.35,0xffe8a8,.8,9,.2,.8),bellagio_spa=(0xffc060,.7,.4,0xffe8a8,.7,9,.2,.8),caesars_palace=(0xa8c8ff,.85,.35,0x58a0ff,1.2,10,.2,.7),caesars_augustus=(0xa8c8ff,.85,.35,0x58a0ff,1.2,10,.2,.7),caesars_octavius=(0xa8c8ff,.85,.35,0x58a0ff,1.2,10,.2,.7),caesars_forum_tower=(0xa8c8ff,.85,.35,0x58a0ff,1.2,10,.2,.7),
 flamingo_1=(0xff3c9c,.75,.3,0xff2f90,1.5,8,.4,.7),flamingo_2=(0xff3c9c,.75,.3,0xff2f90,1.5,8,.4,.7),harrahs_1=(0x7a2cff,.95,.3,0x8a3dff,1.4,8,.3,.7),harrahs_2=(0x7a2cff,.8,.3,0x8a3dff,1.2,8,.3,.7),linq=(0xff7a50,.4,.5,0xff4a2c,.8,7,.3,.7),horseshoe=(GOLD,.6,.45,0xffc64a,1.0,8,.25,.8),
 venetian=(GOLD,.8,.4,0xffe0a0,1.6,8,.25,.8),venezia=(GOLD,.7,.4,0xffe0a0,1.3,8,.25,.8),palazzo=(GOLD,.9,.4,0xffc860,2.2,22,.3,.8),treasure_island=(0xff8a4a,.7,.45,0xffb070,1.0,9,.25,.7),hard_rock_tower=(0xeef4ff,.02,.5,0xeef4ff,.0),wynn=(0xffc070,.12,.4,0xffd9a0,1.0,8,.5,.9),encore=(0xffc070,.12,.4,0xffd9a0,1.0,8,.5,.9),trump=(GOLD,1.3,.25,0xffd070,2.0,7,.8,.4),
 resorts_world=(0xff2a18,.55,.2,0xff3a20,1.8,9,.8,.7),fontainebleau=(0xcfe0ff,.05,.4,0xffc8f0,.7,6,.8,1.0),circa=(0xff4a34,.16,.3,0xff3a2a,1.4,10,.6),plaza_north=(0xffb838,.7,.3,0xffc040,1.4),plaza_south=(0xffb838,.7,.3,0xffc040,1.4),golden_nugget_rush=(0xffc050,.8,.3,0xffb030,1.6),golden_nugget=(0xffc050,.8,.3,0xffb030,1.6),the_d=(0xff3a34,.35,.3,0xff3030,1.4),binions=(0xff7a30,.35,.3,0xff9030,1.4),four_queens_1=(0xffb050,.6,.3,0xffb050,1.0),fremont=(0xff5a30,.6,.3,0xff6030,1.4),california_1=(0xff9050,.4,.3,0xff9050,1.0),
 rio_masquerade=(0xb020ff,.7,.1,0xff2fc0,1.6),rio_ipanema=(0xff2fc0,.7,.1,0xff2fc0,1.6),palms=(0x6a3cff,.9,.1,0x6a3cff,1.4),palms_fantasy=(0x6a3cff,.9,.1,0x6a3cff,1.4),palms_place=(0xbfe0ff,.05,.3,0xbfe0ff,.7),grand_chateau=(0xffd9b0,.24,.5,0xffc858,1.1,4,.2,1.3),westgate=(0xdcefe8,.7,.4,0xe8fff6,1.0),sahara=(0xffb868,.6,.4,0xffa030,1.0),circus_west=(0xff7ab0,.55,.4,0xff3a6f,1.0),circus_skyrise=(0xff7ab0,.55,.4,0xff3a6f,1.0),strat_hotel=(0xffe0d0,.35,.4,0xffffff,.4),
 turnberry_1=(CREAM,.16,.5,0xffc870,1.4),turnberry_2=(CREAM,.16,.5,0xffc870,1.4),turnberry_3=(CREAM,.16,.5,0xffc870,1.4),turnberry_4=(CREAM,.16,.5,0xffc870,1.4),turnberry_w=(CREAM,.12,.5,0xffc870,.9),turnberry_e=(CREAM,.12,.5,0xffc870,.9),sky_las_vegas=(0x9fd8ff,.06,.5,0x9fd8ff,.9),allure=(0x7fd0ff,.06,.5,0x7fd0ff,1.1),hgv_boulevard=(0xffd078,.35,.5,0xffc860,1.0),oyo_tower=(0xffe8c8,.55,.4,0xffe0b0,.6),orleans=(0xffc878,.5,.4,0x4fff8f,.9),gold_coast=(0xffc878,.5,.4,0xffa030,.9),
 virgin_1=(0x2a48ff,1.0,.3,0x2a48ff,1.4),virgin_2=(0x2a48ff,1.0,.3,0x2a48ff,1.4),polo_towers=(0xc8a0ff,.10,.5,0x9050ff,.15))
# parts of a building that are lit otherwise: the west end of Excalibur's northern block is as bright as the southern one, its long side lies in the dark
FLPART=[((-190,790,-150,930),(NEARBY,.9,.5,0xffe2a0,.35,6,.12,.3),81)]
FBOX=(-2720,2920,-920,10320); FR=4
def floodmaps():
    import cv2
    W,H=(FBOX[1]-FBOX[0])//FR,(FBOX[3]-FBOX[2])//FR; a=np.zeros((H,W,4),np.float32); c=np.zeros((H,W,4),np.float32); e=np.zeros((H,W,4),np.float32); e[...]=(.13,.35,1,1)
    def fill(p,v,h):
        col,s,down,cc,cs,ch,ps,few=(*v,*(13,.35,1)[len(v)-5:])
        for g in getattr(p,'geoms',[p]):
            q=np.round((np.array(g.exterior.coords)-[FBOX[0],FBOX[2]])/FR-.5).astype(np.int32); f=srgb(col); cv2.fillPoly(a,[q],(*[v*s for v in f],h/400)); f=srgb(cc); cv2.fillPoly(c,[q],(*[v*cs for v in f],down)); cv2.fillPoly(e,[q],(ch/100,ps,few/2,1))
    for k,v in FL.items():
        b=BY.get(k)
        if b: o=b['outline']; fill(shapely.Polygon([(b['x']+o[i],b['y']+o[i+1]) for i in range(0,len(o),2)]).buffer(5),v,b['height'])
    for q,v,h in FLPART: fill(shapely.box(*q),v,h)
    return fimage('floods',a),fimage('crowns',c),fimage('floodx',e)
FLOODS,CROWNS,FLOODX=floodmaps()
def floodlight(t,x,y,nx,ny,v,run=None):
    """light on the front `v` metres up: colour, how much of it the panes send back, share of the rooms that burn"""
    at_=lambda i:lookup(t,i,FBOX,x-nx*2,y-ny*2,interp='Closest'); f,top=at_(FLOODS); cr,down=at_(CROWNS); ex,_=at_(FLOODX); s=t.new('ShaderNodeSeparateColor'); t.set(s.inputs[0],ex); ch,ps,few=[E(t,o) for o in s.outputs[:3]]
    top=top*400; h=(v/(top+.01)).clamp(); prof=(1-down)*.75+t.m('EXPONENT',h*(-3.2))*(down*1.1+.25); geo=t.new('ShaderNodeNewGeometry'); prof=prof*(t.noise(geo.outputs['Position'],.045,2)*.7+.65)
    if run is not None: prof=prof*(((t.m('SINE',run*6.2832)*.5+.5).pow(2))*1.5+.25)          # lamps stand in rows: a front is lit in columns, not like a sheet of paper
    edge=((v-(top-ch*100))/2.5).clamp()*(top>1); far_=1 if LOW else (y>1750)*(y<4400)*.45+1          # from up high the middle of the Strip is one bank of orange fronts
    return t.mul(vadd(t,t.mul(f,prof),t.mul(cr,edge)),far_),ps,few*2
def rooms(t,u,v,bay,sto,fw,fh,lit,seed):
    """what one sees of a lit hotel room from outside: most are dim, few bright; curtains drawn by halves, a lamp to one side, a blue television, whole floors dark"""
    cu=u/bay; cv=v/sto; iu=cu.floor(); iv=cv.floor(); fu=cu.fract(); fv=cv.fract(); s=seed*977
    inu=((fu-.5).abs()*2)<(fw*.80); inv=((fv-.46).abs()*2)<(fh*.62); pane=inu*inv*(v>(sto*.95));      # what shines is the room, not the whole pane
    y=((fv-.52)/fh+.5).clamp()
    r=[t.rand(iu,iv,s+k*3.7) for k in range(5)]
    busy=t.rand((iu*.125).floor(),(iv*.2).floor(),s+31)*.8+.6; dark=t.rand(iv,s,9)>.07; share=lit*1.45*busy*dark
    on=r[0]<share
    side=r[1]; drawn=r[2]; half=(fu<(drawn*1.5-.25))*(side>.5)+(fu>(1.25-drawn*1.5))*(side<.5)          # part of the pane that is not curtained
    lamp=t.m('EXPONENT',((fu-(side*.7+.15)).pow(2)*7+(y-.35).pow(2)*3)*(-1))
    sheer=r[3]<.42
    body=sheer*(.26+y*.10)+(1-sheer)*(half.clamp()*(lamp*.95+.22)+(1-half.clamp())*.085)
    power=t.m('EXPONENT',r[4].pow(1.7)*3.3-2.75)     # 0.1 to 2.1, most of them low
    tv=t.rand(iu,iv,s+55)<.07; cool=t.rand(iu,iv,s+66)>.80
    col=t.mix(r[3],(1,.52,.21),(1,.76,.48)); col=t.mix(cool,col,(.86,.93,1)); col=t.mix(tv,col,(.30,.52,1))
    hall=(t.rand(iu,s,71)<.018)*.30*(((fv-.5).abs()*2)<.55)*inu*(v>sto)         # stairs and lift lobbies: one dim strip from bottom to top
    return t.mul(col,on*body*power*(1-tv*.5)*pane*2.5+hall*(1-on)),pane
# ---- street fronts: nobody on the Boulevard or on Fremont Street stands before a bare wall
BLVD=shapely.LineString([(D['ROADS'][0]['line'][i],D['ROADS'][0]['line'][i+1]) for i in range(0,len(D['ROADS'][0]['line']),2)])
def dress(me,windowless=True):
    """marks the walls that carry shops: 1 at the foot of a tower, 2 on low casino floors, which have no windows above the shops either"""
    nv,nl,nf=len(me.vertices),len(me.loops),len(me.polygons); V=np.empty(nv*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); lv=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',lv); ls=np.empty(nf,np.int32); me.polygons.foreach_get('loop_start',ls); nz=np.empty(nf*3,np.float32); me.polygons.foreach_get('normal',nz); nz=nz.reshape(-1,3)[:,2]
    uv=np.empty(nl*2,np.float32); me.uv_layers['m'].data.foreach_get('uv',uv); v=uv.reshape(-1,2)[:,1]; vmax=np.maximum.reduceat(v,ls); vmin=np.minimum.reduceat(v,ls); cen=(V[lv[ls]]+V[lv[ls+1]])[:,:2]/2
    town_=(cen[:,0]>2380)&(cen[:,0]<3150)&(cen[:,1]>8480)&(cen[:,1]<9080); strip_=(cen[:,1]>1500)&(cen[:,1]<7000)&(shapely.distance(BLVD,shapely.points(cen))<230); on=(town_|strip_)&(abs(nz)<.3)&(vmin<4)&~((cen[:,0]<-15)&(cen[:,0]>-460)&(cen[:,1]>2130)&(cen[:,1]<2690)); shop=on*np.where((vmax<42)&windowless,2.,1.); shop[(cen[:,0]<-15)&(cen[:,0]>-460)&(cen[:,1]>2130)&(cen[:,1]<2690)&(abs(nz)<.3)&(vmax<42)&windowless]=3.
    me.attributes.new('shop','FLOAT','FACE').data.foreach_set('value',shop.astype(np.float32)); a=me.attributes['q1'].data; q=np.empty(nf*4,np.float32); a.foreach_get('color',q); q=q.reshape(-1,4); low=((town_|strip_)&(abs(nz)<.3)&(vmax<42)&windowless); q[low,2]=0; a.foreach_set('color',q.ravel()); print('shops',int((shop>0).sum()))
SHOPS=[(0,(1,.16,.10)),(.14,(1,.72,.30)),(.30,(1,1,.95)),(.46,(.16,.50,1)),(.58,(1,.12,.52)),(.70,(1,.42,.08)),(.82,(.18,1,.62)),(.91,(.72,.30,1))]
def fronts(t,u,v,x,y):
    """shop windows with their light, a lit name over each, a line of light and washed wall above"""
    s=t.attr('shop','Fac'); a=(s>.5)*(s<2.5); n=(u/13.5).floor(); sd=(x*.02).floor()+(y*.02).floor()*7; r1=t.rand(n,sd,3); r2=t.rand(n,sd,4); fu=(u/2.25).fract(); fs=(u/13.5).fract()
    open_=(v<3.7)*(v>.45)*(((fu-.5).abs()*2)<.93)*(((fs-.5).abs()*2)<.90); warm=t.mix(r2>.72,t.mix(r1,(1,.62,.30),(1,.80,.55)),(.80,.90,1))
    band=(v>4.25)*(v<5.55)*(((fs-.5).abs()*2)<(r2*.35+.42)); lc=(u*2.1).floor(); lu=(u*2.1).fract(); lv=(v-4.58)/.64; bit=lambda k,p:t.rand(lc,n,k)>p
    word=((lu<.24)*bit(11,.15)+((lu-.60).abs()<.12)*bit(12,.30)+(lv>.80)*bit(13,.35)+((lv-.5).abs()<.10)*bit(14,.35)+(lv<.20)*bit(15,.35)).clamp()*(lu<.72)*(lv>0)*(lv<1)*bit(8,.14)      # strokes that read as a name from across the street, and as nobody's name
    # behind the glass: a warm back wall, goods on shelves, a row of spots under the ceiling
    gu,gv=(u*2.7).floor(),(v/.74).floor(); ware=(((u*2.7).fract()-.5).abs()<.40)*((v/.74).fract()<(t.rand(gu,gv,n+21)*.62+.18))*(t.rand(gu,gv,n+22)>.22)*(v<2.9); wcol=t.mix(.45,t.rand(gu,gv,n+23,'Color'),(.75,.62,.48)); spots=t.m('EXPONENT',((u/1.15).fract()-.5).pow(2)*(-30)-(v-3.42).pow(2)*20)
    inside=vadd(t,t.mul(t.mix(ware,(1,1,1),wcol),(1-ware)*(v*.11+.20)+ware*.42),t.mul((1,.95,.86),spots*1.6)); col=t.ramp(r1,SHOPS); q=t.ramp(r2,SHOPS)
    for c in(col,q): c.s.node.color_ramp.interpolation='CONSTANT'
    neon=((v-6.35).abs()<.11)+((v-6.75).abs()<.07); wash=t.m('EXPONENT',((u/6.75).fract()-.5).pow(2)*(-26)-(v-6.8)*.22)*(v>6.8)
    e=vadd(t,vadd(t,t.mul(vmul(t,warm,inside),open_*(r1*.8+.6)*1.25),t.mul(col,band*(word*1.9+.16))),vadd(t,t.mul(q,neon*2.4),t.mul(t.mix(.55,q,(1,.80,.52)),wash*.42)))
    return t.mul(e,a),a*open_,a*band*(1-word)
def light_wall(m):
    t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); bc=E(t,b.inputs['Base Color'].links[0].from_socket) if b.inputs['Base Color'].links else tuple(b.inputs['Base Color'].default_value)[:3]
    for s in('Emission Color','Emission Strength'): [t.l.remove(l) for l in list(b.inputs[s].links)]
    geo=t.new('ShaderNodeNewGeometry'); x,y,z=xyz(t,geo.outputs['Position']); nx,ny,nz=xyz(t,geo.outputs['True Normal']); uv=t.new('ShaderNodeUVMap',uv_map='m'); u,v,_=xyz(t,uv.outputs[0])
    q1=comp(t,'q1'); q2=comp(t,'q2'); glow,pane=rooms(t,u,v,q1[0]*10,q1[1]*10,q1[2],q1[3],q2[0],q2[2])
    # the villas round Bellagio's lake: two rows of round arches in ochre walls, a cornice over each
    villa=t.attr('shop','Fac')>2.5; au=((u/4.4).fract()-.5).abs()*4.4; arch=lambda h0,h1,w_:((au<w_)*(v>h0)*(v<h1)+((au.pow(2)+(v-h1).pow(2))<(w_*w_))*(v>h1-.01)).clamp(); ar=(arch(.3,2.9,1.25)+arch(6.6,8.6,.95)).clamp()*villa; co=(((v-5.35).abs()<.22)+((v-11.0).abs()<.28)).clamp()*villa
    bc=t.mix(villa*.75,bc,(.60,.44,.27)); bc=t.mix(co,bc,(.72,.62,.48)); bc=t.mix(ar,bc,(.035,.032,.030)); arches=t.mul((1,.66,.34),ar*(t.rand((u/4.4).floor(),(v/6).floor(),31)*.55+.22))
    shops,glassy,board=fronts(t,u,v,x,y); bc=t.mix(board,t.mix(glassy,bc,(.02,.022,.025)),(.05,.05,.055)); t.set(b.inputs['Base Color'],bc)
    street=t.mul(streetlight(t,x+nx*7,y+ny*7),t.m('EXPONENT',v*(-.085))*1.5+t.m('EXPONENT',v*(-.02))*.20)
    flood,share,few=floodlight(t,x,y,nx,ny,v,u/(q1[0]*10)*.25); glow=t.mul(glow,few)
    out=vadd(t,vadd(t,t.mul(vadd(t,glow,arches),grp(t,'WINDOWS')),t.mul(vmul(t,bc,street),grp(t,'STREETS')*1.35)),t.mul(vmul(t,vadd(t,t.mul(bc,.85),(.07,.07,.07)),flood),grp(t,'FLOODS'))); out=vadd(t,out,t.mul(shops,grp(t,'SIGNS')))
    t.set(b.inputs['Emission Color'],out); b.inputs['Emission Strength'].default_value=1
def light_ground(m):
    """streets, car parks and roofs; a roof (it carries the face attributes, the ground does not) catches only a little"""
    t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); bc=E(t,b.inputs['Base Color'].links[0].from_socket) if b.inputs['Base Color'].links else tuple(b.inputs['Base Color'].default_value)[:3]
    for s in('Emission Color','Emission Strength'): [t.l.remove(l) for l in list(b.inputs[s].links)]
    geo=t.new('ShaderNodeNewGeometry'); x,y,z=xyz(t,geo.outputs['Position']); roof=t.attr('wall','Fac')>.001;          # a mesh without the attribute reads 0 here, but 1 from its alpha
    t.set(b.inputs['Emission Color'],t.mul(vmul(t,vadd(t,bc,(.012,.012,.012)),streetlight(t,x,y)),(1-roof*.90)*grp(t,'STREETS')*(1. if LOW else .40))); b.inputs['Emission Strength'].default_value=1
exec(compile(open(KIT+'/streets.py').read(),'streets.py','exec'))          # what lies at one's feet, before the light is laid on it
for k in('b_near','b_far'):
    o=bpy.data.objects.get(k)
    if o: dress(o.data)
for m in list(bpy.data.materials):
    if m.node_tree and any(n.type=='BSDF_PRINCIPLED' for n in m.node_tree.nodes):
        if m.name.startswith('facade'): light_wall(m)
        elif m.name.startswith(('roof','ground','road','street','paving','mount')): light_ground(m)
        m.cycles.emission_sampling='NONE'
for m in bpy.data.materials:          # the big boards of the near hotels play by day too
    if m.name.startswith('n_screen_') and m.node_tree:
        t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); l=b.inputs['Emission Strength'].links; t.set(b.inputs['Emission Strength'],(E(t,l[0].from_socket) if l else float(b.inputs['Emission Strength'].default_value))+grp(t,'DAYSCREEN')*.8)
print('relight %.0fs'%(time.time()-t0))
