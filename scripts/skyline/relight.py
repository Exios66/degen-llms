# ---- night on the scanned town: rooms behind the panes, floodlight, light from the street. Four groups of light, each with its own switch:
#      Value nodes labelled WINDOWS, STREETS, SIGNS and BEAM (Luxor's, which has hours of its own); `switch` turns them, so that one scene gives a picture of each group alone
GROUPS=('WINDOWS','STREETS','SIGNS','BEAM')
def grp(t,name): n=t.new('ShaderNodeValue',label=name); n.outputs[0].default_value=0; return E(t,n.outputs[0])
def switch(windows=0,streets=0,signs=0,beam=0):
    k=dict(WINDOWS=windows,STREETS=streets,SIGNS=signs,BEAM=beam,NIGHT=0)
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
# floodlight: what each hotel puts on its own walls. colour, strength, how it falls off (1 from the ground up, 0 even), crown colour and strength
FL=dict(mandalay_tower=(0xffc46a,.16,.5,0xffd79a,.55),w_tower=(0xffc46a,.12,.6,0xffe6b8,.35),luxor_west_tower=(0xffc877,.10,1,0xffc877,.5),luxor_east_tower=(0xffc877,.10,1,0xffc877,.5),
 excalibur_north_tower=(0xffe2b8,.30,.8,0xffe2b8,.2),excalibur_south_tower=(0xffe2b8,.30,.8,0xffe2b8,.2),nyny_empire=(0xfff1d6,.34,.2,0xffffff,1.0),nyny_chrysler=(0xfff1d6,.34,.2,0xfff6de,1.1),nyny_1=(0xffc890,.3,.4,0xfff1d6,.5),nyny_2=(0xffe0b0,.3,.4,0xfff1d6,.5),nyny_3=(0xffd9a0,.3,.4,0xfff1d6,.5),nyny_4=(0xffffff,.28,.4,0xfff1d6,.5),nyny_5=(0xffe0b0,.3,.4,0xfff1d6,.5),nyny_6=(0xffd9a0,.3,.4,0xfff1d6,.5),nyny_7=(0xffc890,.3,.4,0xfff1d6,.5),
 mgm_grand=(0x3dffa6,1.15,.25,0x6affc0,.7),mgm_grand_steps=(0x3dffa6,1.15,.25,0x6affc0,.7),mgm_grand_west=(0x3dffa6,1.15,.25,0x6affc0,.7),park_mgm=(0xfff0d8,.20,.6,0xcfeacb,.45),tmobile_arena=(0xffb566,.5,.8,0xff2f9a,.25),
 aria_main=(0xfff3de,.22,1,0xffffff,.12),aria_north=(0xfff3de,.22,1,0xffffff,.12),vdara_1=(0xffe0b0,.30,.8,0xffffff,.1),vdara_2=(0xffe0b0,.30,.8,0xffffff,.1),vdara_3=(0xffe0b0,.30,.8,0xffffff,.1),waldorf=(0xfff3d8,.10,.7,0xffffff,.5),veer_west=(0xffe6b0,.3,.6,0xfff4d0,.5),veer_east=(0xffe6b0,.3,.6,0xfff4d0,.5),
 cosmo_chelsea=(0x7d6bff,.2,.8,0xb070ff,.3),cosmo_boulevard=(0x7d6bff,.25,.8,0xb070ff,.5),elara=(0x9ac0ff,.1,.6,0x5aa0ff,.8),signature_1=(0xe9f2ff,.12,.8,0xe9f2ff,.4),signature_2=(0xe9f2ff,.12,.8,0xe9f2ff,.4),signature_3=(0xe9f2ff,.12,.8,0xe9f2ff,.4),
 planet_hollywood=(0xffb0a8,.13,.8,0xff3b6b,.3),paris=(0xffe2b0,.42,.3,0xa9c4ff,1.0),versailles=(0xffe2b0,.42,.3,0xa9c4ff,.8),bellagio=(0xffd9a0,.62,.35,0xfff0c8,.55),bellagio_spa=(0xffd9a0,.5,.4,0xfff0c8,.5),caesars_palace=(0xc2d6ff,.62,.35,0x6fa8ff,.9),caesars_augustus=(0xc2d6ff,.62,.35,0x6fa8ff,.9),caesars_octavius=(0xc2d6ff,.62,.35,0x6fa8ff,.9),caesars_forum_tower=(0xc2d6ff,.62,.35,0x6fa8ff,.9),
 flamingo_1=(0xff8ac0,.34,.3,0xff4fa0,.9),flamingo_2=(0xff8ac0,.34,.3,0xff4fa0,.9),harrahs_1=(0x9a5dff,.6,.2,0x8a4dff,.9),harrahs_2=(0x9a5dff,.5,.2,0x8a4dff,.8),linq=(0xffb0a0,.25,.5,0xff5a3c,.4),horseshoe=(0xffd48a,.25,.6,0xffc64a,.35),
 venetian=(0xf6efe0,.55,.35,0xffffff,.6),venezia=(0xf6efe0,.5,.35,0xffffff,.5),palazzo=(0xffc46b,.62,.35,0xffd28a,.8),treasure_island=(0xffb98a,.4,.5,0xffcf9a,.6),hard_rock_tower=(0xeef4ff,.05,.5,0xeef4ff,.0),wynn=(0xffd9a0,.24,.4,0xffd9a0,.5),encore=(0xffd9a0,.24,.4,0xffd9a0,.5),trump=(0xffd070,.2,.4,0xffe0a0,.5),
 resorts_world=(0xff4030,.35,.2,0xff5a40,.8),fontainebleau=(0x7fb4ff,.18,.4,0x7fc4ff,1.0),circa=(0xff6a50,.12,.3,0xff4a3a,.8),plaza_north=(0xffcf5a,.4,.3,0xffcf5a,.8),plaza_south=(0xffcf5a,.4,.3,0xffcf5a,.8),golden_nugget_rush=(0xffd890,.4,.3,0xffcf5a,1),golden_nugget=(0xffd890,.4,.3,0xffcf5a,1),the_d=(0xff5a50,.2,.3,0xff4040,.8),binions=(0xff9a60,.2,.3,0xffa050,.8),four_queens_1=(0xffc070,.3,.3,0xffc070,.6),fremont=(0xff7a50,.3,.3,0xff7a50,.8),california_1=(0xffa070,.25,.3,0xffa070,.6),
 rio_masquerade=(0xc040ff,.6,.1,0xff3fd0,1.1),rio_ipanema=(0xff3fd0,.6,.1,0xff3fd0,1.1),palms=(0x8a5cff,.8,.1,0x8a5cff,.9),palms_fantasy=(0x8a5cff,.8,.1,0x8a5cff,.9),palms_place=(0xbfe0ff,.1,.3,0xbfe0ff,.7),grand_chateau=(0xffdca0,.2,.5,0xffdca0,.7),westgate=(0xffe8d0,.4,.4,0xffffff,.5),sahara=(0xffc890,.4,.4,0xffb84a,.5),circus_west=(0xff9ac0,.35,.4,0xff4a7f,.5),circus_skyrise=(0xff9ac0,.35,.4,0xff4a7f,.5),strat_hotel=(0xffe0d0,.3,.4,0xffffff,.3),
 turnberry_1=(0xffdca0,.12,.5,0xffdca0,.8),turnberry_2=(0xffdca0,.12,.5,0xffdca0,.8),turnberry_3=(0xffdca0,.12,.5,0xffdca0,.8),turnberry_4=(0xffdca0,.12,.5,0xffdca0,.8),turnberry_w=(0xffdca0,.12,.5,0xffdca0,.6),turnberry_e=(0xffdca0,.12,.5,0xffdca0,.6),sky_las_vegas=(0x9fd8ff,.1,.5,0x9fd8ff,.6),allure=(0x7fd0ff,.1,.5,0x7fd0ff,.8),hgv_boulevard=(0xffe2a8,.2,.5,0xffe2a8,.6),oyo_tower=(0xff9a50,.3,.4,0xff7a30,.5),orleans=(0xffd9a0,.3,.4,0x6fff9f,.5),gold_coast=(0xffd9a0,.35,.4,0xffb040,.5))
FBOX=(-2720,2920,-920,10320); FR=4
def floodmaps():
    import cv2
    W,H=(FBOX[1]-FBOX[0])//FR,(FBOX[3]-FBOX[2])//FR; a=np.zeros((H,W,4),np.float32); c=np.zeros((H,W,4),np.float32)
    for k,(col,s,down,cc,cs) in FL.items():
        b=BY.get(k)
        if not b: continue
        o=b['outline']; p=shapely.Polygon([(b['x']+o[i],b['y']+o[i+1]) for i in range(0,len(o),2)]).buffer(5)
        for g in getattr(p,'geoms',[p]):
            q=np.round((np.array(g.exterior.coords)-[FBOX[0],FBOX[2]])/FR-.5).astype(np.int32); f=srgb(col); cv2.fillPoly(a,[q],(*[v*s for v in f],b['height']/400)); f=srgb(cc); cv2.fillPoly(c,[q],(*[v*cs for v in f],down))
    return fimage('floods',a),fimage('crowns',c)
FLOODS,CROWNS=floodmaps()
def rooms(t,u,v,bay,sto,fw,fh,lit,seed):
    """what one sees of a lit hotel room from outside: most are dim, few bright; curtains drawn by halves, a lamp to one side, a blue television, whole floors dark"""
    cu=u/bay; cv=v/sto; iu=cu.floor(); iv=cv.floor(); fu=cu.fract(); fv=cv.fract(); s=seed*977
    inu=((fu-.5).abs()*2)<fw; inv=((fv-.52).abs()*2)<fh; pane=inu*inv*(v>(sto*.95)); y=((fv-.52)/fh+.5).clamp()
    r=[t.rand(iu,iv,s+k*3.7) for k in range(5)]
    busy=t.rand((iu*.125).floor(),(iv*.2).floor(),s+31)*.8+.6; dark=t.rand(iv,s,9)>.07; share=lit*.86*busy*dark
    on=r[0]<share
    side=r[1]; drawn=r[2]; half=(fu<(drawn*1.5-.25))*(side>.5)+(fu>(1.25-drawn*1.5))*(side<.5)          # part of the pane that is not curtained
    lamp=t.m('EXPONENT',((fu-(side*.7+.15)).pow(2)*7+(y-.35).pow(2)*3)*(-1))
    sheer=r[3]<.42
    body=sheer*(.26+y*.10)+(1-sheer)*(half.clamp()*(lamp*.95+.22)+(1-half.clamp())*.085)
    power=t.m('EXPONENT',r[4]*2.7-1.65)            # 0.2 to 2.9, most of them low
    tv=t.rand(iu,iv,s+55)<.07; cool=t.rand(iu,iv,s+66)>.88
    col=t.mix(r[3],(1,.45,.15),(1,.66,.34)); col=t.mix(cool,col,(.86,.93,1)); col=t.mix(tv,col,(.30,.52,1))
    hall=(t.rand(iu,s,71)<.018)*.30*(((fv-.5).abs()*2)<.55)*inu*(v>sto)         # stairs and lift lobbies: one dim strip from bottom to top
    return t.mul(col,on*body*power*(1-tv*.5)*pane*1.55+hall*(1-on)),pane
# ---- street fronts: nobody on the Boulevard or on Fremont Street stands before a bare wall
BLVD=shapely.LineString([(D['ROADS'][0]['line'][i],D['ROADS'][0]['line'][i+1]) for i in range(0,len(D['ROADS'][0]['line']),2)])
def dress(me,windowless=True):
    """marks the walls that carry shops: 1 at the foot of a tower, 2 on low casino floors, which have no windows above the shops either"""
    nv,nl,nf=len(me.vertices),len(me.loops),len(me.polygons); V=np.empty(nv*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); lv=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',lv); ls=np.empty(nf,np.int32); me.polygons.foreach_get('loop_start',ls); nz=np.empty(nf*3,np.float32); me.polygons.foreach_get('normal',nz); nz=nz.reshape(-1,3)[:,2]
    uv=np.empty(nl*2,np.float32); me.uv_layers['m'].data.foreach_get('uv',uv); v=uv.reshape(-1,2)[:,1]; vmax=np.maximum.reduceat(v,ls); vmin=np.minimum.reduceat(v,ls); cen=(V[lv[ls]]+V[lv[ls+1]])[:,:2]/2
    town_=(cen[:,0]>2380)&(cen[:,0]<3150)&(cen[:,1]>8480)&(cen[:,1]<9080); strip_=(cen[:,1]>1500)&(cen[:,1]<7000)&(shapely.distance(BLVD,shapely.points(cen))<230); on=(town_|strip_)&(abs(nz)<.3)&(vmin<4); shop=on*np.where((vmax<42)&windowless,2.,1.)
    me.attributes.new('shop','FLOAT','FACE').data.foreach_set('value',shop.astype(np.float32)); a=me.attributes['q1'].data; q=np.empty(nf*4,np.float32); a.foreach_get('color',q); q=q.reshape(-1,4); low=((town_|strip_)&(abs(nz)<.3)&(vmax<42)&windowless); q[low,2]=0; a.foreach_set('color',q.ravel()); print('shops',int((shop>0).sum()))
SHOPS=[(0,(1,.16,.10)),(.14,(1,.72,.30)),(.30,(1,1,.95)),(.46,(.16,.50,1)),(.58,(1,.12,.52)),(.70,(1,.42,.08)),(.82,(.18,1,.62)),(.91,(.72,.30,1))]
def fronts(t,u,v,x,y):
    """shop windows with their light, a lit name over each, a line of light and washed wall above"""
    s=t.attr('shop','Fac'); a=(s>.5); n=(u/13.5).floor(); sd=(x*.02).floor()+(y*.02).floor()*7; r1=t.rand(n,sd,3); r2=t.rand(n,sd,4); fu=(u/2.25).fract(); fs=(u/13.5).fract()
    open_=(v<3.7)*(v>.45)*(((fu-.5).abs()*2)<.93)*(((fs-.5).abs()*2)<.90); geo=t.new('ShaderNodeNewGeometry'); goods=t.noise(geo.outputs['Position'],.8,4); warm=t.mix(r2>.72,t.mix(r1,(1,.62,.30),(1,.80,.55)),(.80,.90,1))
    band=(v>4.25)*(v<5.55)*(((fs-.5).abs()*2)<(r2*.35+.42)); word=(t.rand((u*1.9).floor(),n,8)>.16)*(((v-4.9).abs())<(t.rand((u*1.9).floor(),n,9)*.22+.22)); col=t.ramp(r1,SHOPS); q=t.ramp(r2,SHOPS)
    for c in(col,q): c.s.node.color_ramp.interpolation='CONSTANT'
    neon=((v-6.35).abs()<.11)+((v-6.75).abs()<.07); wash=t.m('EXPONENT',((u/6.75).fract()-.5).pow(2)*(-26)-(v-6.8)*.22)*(v>6.8)
    e=vadd(t,vadd(t,t.mul(warm,open_*((goods-.32).clamp()*3.4+.10)*(r1*.8+.5)),t.mul(col,band*(word*1.9+.16))),vadd(t,t.mul(q,neon*2.4),t.mul(t.mix(.55,q,(1,.80,.52)),wash*.42)))
    return t.mul(e,a),a*open_,a*band*(1-word)
def light_wall(m):
    t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); bc=E(t,b.inputs['Base Color'].links[0].from_socket) if b.inputs['Base Color'].links else tuple(b.inputs['Base Color'].default_value)[:3]
    for s in('Emission Color','Emission Strength'): [t.l.remove(l) for l in list(b.inputs[s].links)]
    geo=t.new('ShaderNodeNewGeometry'); x,y,z=xyz(t,geo.outputs['Position']); nx,ny,nz=xyz(t,geo.outputs['True Normal']); uv=t.new('ShaderNodeUVMap',uv_map='m'); u,v,_=xyz(t,uv.outputs[0])
    q1=comp(t,'q1'); q2=comp(t,'q2'); glow,pane=rooms(t,u,v,q1[0]*10,q1[1]*10,q1[2],q1[3],q2[0],q2[2])
    shops,glassy,board=fronts(t,u,v,x,y); bc=t.mix(board,t.mix(glassy,bc,(.02,.022,.025)),(.05,.05,.055)); t.set(b.inputs['Base Color'],bc)
    street=t.mul(streetlight(t,x+nx*7,y+ny*7),t.m('EXPONENT',v*(-.085))*1.5+t.m('EXPONENT',v*(-.02))*.20)
    f,top=lookup(t,FLOODS,FBOX,x-nx*2,y-ny*2,interp='Closest'); cr,down=lookup(t,CROWNS,FBOX,x-nx*2,y-ny*2,interp='Closest'); h=(v/(top*400+.01)).clamp()
    prof=(1-down)*.75+t.m('EXPONENT',h*(-3.2))*(down*1.1+.25); edge=((v-(top*400-13))/9).clamp()*(top>.01); flood=vadd(t,t.mul(f,prof),t.mul(cr,edge*.9))
    out=vadd(t,vadd(t,t.mul(glow,grp(t,'WINDOWS')),t.mul(vmul(t,bc,street),grp(t,'STREETS')*1.35)),t.mul(vmul(t,vadd(t,t.mul(bc,.85),(.07,.07,.07)),flood),grp(t,'SIGNS'))); out=vadd(t,out,t.mul(shops,grp(t,'SIGNS')))
    t.set(b.inputs['Emission Color'],out); b.inputs['Emission Strength'].default_value=1
def light_ground(m):
    """streets, car parks and roofs; a roof (it carries the face attributes, the ground does not) catches only a little"""
    t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); bc=E(t,b.inputs['Base Color'].links[0].from_socket) if b.inputs['Base Color'].links else tuple(b.inputs['Base Color'].default_value)[:3]
    for s in('Emission Color','Emission Strength'): [t.l.remove(l) for l in list(b.inputs[s].links)]
    geo=t.new('ShaderNodeNewGeometry'); x,y,z=xyz(t,geo.outputs['Position']); roof=t.attr('wall','Alpha'); 
    t.set(b.inputs['Emission Color'],t.mul(vmul(t,vadd(t,bc,(.012,.012,.012)),streetlight(t,x,y)),(1-roof*.90)*grp(t,'STREETS')*1.9)); b.inputs['Emission Strength'].default_value=1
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
