# ruff: noqa: F821 (a part of shot.py: runs there with exec and shares its names)
# ---- the near model's hotels by night: their walls and panes get the floodlight of FL (relight.py), and every group of light its switch
NEARLIT=('b_mgm_grand','b_excalibur_blocks','b_park_mgm','b_luxor_towers')      # these stand in the tables of relight.py
EMPIRE=BY['nyny_empire']
def rename(m,a,b):
    for n in m.node_tree.nodes:
        if n.type=='VALUE' and n.label==a: n.label=b
def flooded(src,name,pane=False,share=None):
    """a copy of one of his materials whose floodlight comes from the tables"""
    m=src.copy(); m.name=name; rename(m,'FLOODS','NIGHT'); t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); e=E(t,b.inputs['Emission Color'].links[0].from_socket); geo=t.new('ShaderNodeNewGeometry'); x,y,z=xyz(t,geo.outputs['Position']); nx,ny,nz=xyz(t,geo.outputs['True Normal'])
    f,ps,few=floodlight(t,x,y,nx,ny,z+5.5); few=few if share is None else few*0+share; tint=t.attr('tint','Color')
    if name.startswith('n_metal'): lm=t.new('ShaderNodeRGBToBW'); t.set(lm.inputs[0],f); f=t.mul((1,.98,.92),E(t,lm.outputs[0])*1.6); f=vmul(t,f,(.55,1.7,1.05))      # painted metal, Excalibur's blue caps first, keeps its colour under white lamps
    if pane:
        for n in list(m.node_tree.nodes):           # fewer rooms burn, and only the part of the pane where the lamp stands
            if n.type=='VALUE' and n.label=='WINDOWS': tgt=[l.to_socket for l in n.outputs[0].links]; k=t.attr('k','Color'); s=t.new('ShaderNodeSeparateColor'); t.set(s.inputs[0],k); keep=t.rand(E(t,s.outputs[0])*31,E(t,s.outputs[1])*17,5)<few; q=E(t,n.outputs[0])*keep*NEARROOM; [t.set(i,q) for i in tgt]
        f=t.mul(vmul(t,t.mix(.7,tint,(.5,.5,.5)),f),ps)
    else:
        # Empire State: lamps on every step of the crown shine up the next piece of wall
        ex=((x-EMPIRE['x']).abs()<19)*((y-EMPIRE['y']).abs()<19); st=sum((t.m('EXPONENT',(z-h0)*(-1/w_))*(z>h0)*k_ for h0,w_,k_ in((97.5,7,1.9),(117.5,5,1.6),(124.8,5,2.4),(131,30,3.2))),z*0); f=vadd(t,t.mul(f,1-ex*(z>97)),t.mul((1,.88,.60),ex*st)); f=vmul(t,t.mix(0 if name.startswith('n_metal') else .45,tint,(.75,.75,.75)),f)
    if 'mgm' in name: f=t.mul(f,(((z+5.5)/9.6).fract()<.74)*.62+.38)          # bands of light, a dark joint after every third floor
    t.set(b.inputs['Emission Color'],vadd(t,e,t.mul(f,grp(t,'FLOODS')))); m.cycles.emission_sampling='NONE'; return m
NEARROOM=1.6
if bpy.data.materials.get('n_wall'):
    for n in('n_wall','n_pane','n_metal','n_asphalt','n_pave','n_paint'):
        if bpy.data.materials.get(n): rename(bpy.data.materials[n],'SIGNS','FLOODS')
    NM={n:flooded(bpy.data.materials[n],n+'_lit',n=='n_pane') for n in('n_wall','n_pane','n_metal')}
    MGM={n:flooded(bpy.data.materials[n],n+'_mgm',n=='n_pane') for n in NM}
    DARKPANE=flooded(bpy.data.materials['n_pane'],'n_pane_dark',True,.10)      # Luxor's bronze towers show a dozen dim rooms, no more
    for o in sc.objects:
        if o.type=='MESH' and o.name.split('.')[0] in NEARLIT:
            for i,m in enumerate(o.data.materials):
                if m and m.name in NM: o.data.materials[i]=DARKPANE if m.name=='n_pane' and 'luxor' in o.name else MGM[m.name] if 'mgm_grand' in o.name else NM[m.name]
    # castle and arena stand alone: a stronger lamp of their own colour on what the model says is lit
    def stronger(name,k,col=(1,1,1),mats=('n_wall','n_metal'),flat=0):
        o=bpy.data.objects.get(name)
        if not o: return
        for i,m0 in enumerate(o.data.materials):
            if m0 and m0.name in mats:
                m=m0.copy(); m.name=m0.name+'_'+name; t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); e=E(t,b.inputs['Emission Color'].links[0].from_socket); rename(m,'FLOODS','NIGHT'); g=grp(t,'FLOODS'); tint=t.attr('tint','Color'); a=t.attr('tint','Alpha')
                t.set(b.inputs['Emission Color'],vadd(t,e,t.mul(vmul(t,t.mix(flat,tint,(.72,.70,.66)),col),a*g*k))); m.cycles.emission_sampling='NONE'; o.data.materials[i]=m
    def filtered(name,col,mats=('n_wall','n_metal')):
        """a coloured filter before the lamps of one house"""
        o=bpy.data.objects.get(name)
        for i,m0 in enumerate(o.data.materials if o else ()):
            if m0 and m0.name in mats: m=m0.copy(); m.name=m0.name+'_'+name; t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); t.set(b.inputs['Emission Color'],vmul(t,E(t,b.inputs['Emission Color'].links[0].from_socket),col)); o.data.materials[i]=m
    filtered('b_castle',(.56,.49,.36) if LOW else (.62,.47,.22))          # grey-beige from its gate; from the towers across the way a dim yellow like its slabs, not white
    filtered('b_nyny',(1.4,1.34,1.18) if LOW else (1,.86,.58))
    stronger('b_arena',.95,(1,.44,.05),flat=.8); stronger('b_liberty',2.4,(.85,1,.95))
    # work lamps in the bowl of the ballpark: a few, cold white from below, up the ribs of its arches
    o=bpy.data.objects.get('b_ballpark')
    for i,m0 in enumerate(o.data.materials if o else ()):
        if m0 and m0.name in('n_wall','n_metal'):
            m=m0.copy(); m.name=m0.name+'_work'; t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); e=E(t,b.inputs['Emission Color'].links[0].from_socket); geo=t.new('ShaderNodeNewGeometry'); x,y,z=xyz(t,geo.outputs['Position']); r=((x-408).pow(2)+(y-862).pow(2)).pow(.5); spots_=t.noise(geo.outputs['Position'],.028,2); k=t.m('EXPONENT',t.m('MAXIMUM',z+4,0)*(-1/26))*((spots_-.36).clamp()*3+.12)*(r<150)
            t.set(b.inputs['Emission Color'],vadd(t,e,t.mul(vmul(t,t.mix(.35,t.attr('tint','Color'),(.6,.6,.6)),(.86,.94,1)),k*(1-xyz(t,geo.outputs['True Normal'])[2].abs()*.75)*grp(t,'STREETS')*(.09 if LOW else .08)))); m.cycles.emission_sampling='NONE'; o.data.materials[i]=m
    # ground, decks and pavements take the light of my street map, not of the first rough one
    for m in bpy.data.materials:
        if m.name.startswith('n_') and m.node_tree:
            for n in list(m.node_tree.nodes):
                if n.type=='TEX_IMAGE' and n.image and n.image.name=='glow':
                    t=T(m.node_tree); to=[l.to_socket for l in n.outputs[0].links]; geo=t.new('ShaderNodeNewGeometry'); x,y,z=xyz(t,geo.outputs['Position']); q=t.mul(streetlight(t,x,y),(.62 if LOW else 1.15) if m.name in('n_asphalt','n_pave','n_paint') else .9); [t.set(i,q) for i in to]
    for o in sc.objects:          # the lines of gold along Luxor's towers are faint; MGM's letters are gold; Excalibur carries no name on its slabs
        n0=o.name.split('.')[0]
        if n0=='b_luxor_towers': 
            for i,m in enumerate(o.data.materials):
                if m and m.name=='n_glow': m=m.copy(); rename(m,'SIGNS','NIGHT'); o.data.materials[i]=m
        if n0=='b_excalibur_blocks' and o.type=='FONT': o.hide_render=True
        if o.type=='FONT' and 'MGM GRAND' in o.data.body and o.data.materials: m=o.data.materials[0]; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(1,.52,.03,1); k_=1.2 if o.dimensions.x<25 else 1.6 if 'b_mgm' in o.name else 1.3; o.scale=[q*k_ for q in o.scale]          # the narrow wing has no room for more
        if o.type=='FONT' and o.data.body=='MGM' and o.data.materials: b=o.data.materials[0].node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(1,.50,.03,1)          # the great marquee's gold letters
    # MGM Grand is dark green glass: only its lamps make it an emerald
    for m in {m for o in sc.objects if o.type=='MESH' and o.name.startswith('b_mgm_grand') for m in o.data.materials if m and m.name.startswith('n_pane')}:
        m2=m.copy(); m2.name='n_pane_mgm'; b=next(n for n in m2.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); t=T(m2.node_tree); l=b.inputs['Base Color'].links
        if l: t.set(b.inputs['Base Color'],t.mul(E(t,l[0].from_socket),.42))
        for o in sc.objects:
            if o.type=='MESH' and o.name.startswith('b_mgm_grand'):
                for i,q in enumerate(o.data.materials):
                    if q==m: o.data.materials[i]=m2
# the hills are brown rock, not pink sand, and the plain is not violet
for m in bpy.data.materials:
    if m.name.startswith(('mount','roof_sat','roof_far')) and m.node_tree:
        t=T(m.node_tree); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); l=b.inputs['Base Color'].links
        if l: t.set(b.inputs['Base Color'],vmul(t,E(t,l[0].from_socket),(.66,.59,.52) if m.name.startswith('mount') else (.96,.90,.78)))
print('night %.0fs'%(time.time()-t0))
