# ---- sky, haze, camera. Real sun for 24 December at 36.1 N
hr=A['hour']; W_=bpy.data.worlds.new('w'); sc.world=W_; W_.use_nodes=True; t=T(W_.node_tree); bg=W_.node_tree.nodes['Background']
SUN={'dawn':(3,121),'day':(27,205),'gold':(6,232),'dusk':(-4.5,244),'night':(-20,0)}[hr]; el,az=A.get('sun',SUN)
def aim(o,az,el): d=Vector((math.sin(math.radians(az))*math.cos(math.radians(el)),math.cos(math.radians(az))*math.cos(math.radians(el)),math.sin(math.radians(el)))); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return d
if hr in('day','dawn','gold'):
    k=t.new('ShaderNodeTexSky',sky_type='MULTIPLE_SCATTERING'); k.sun_elevation=math.radians(el); k.sun_rotation=math.radians(az); k.sun_disc=False; k.altitude=640; k.aerosol_density=.8 if hr=='day' else 1.6; t.l.new(k.outputs[0],bg.inputs[0]); bg.inputs[1].default_value={'day':.09,'dawn':.22,'gold':.17}[hr]
    l=bpy.data.lights.new('sun','SUN'); l.energy={'day':4.2,'dawn':2.6,'gold':3.6}[hr]; l.color={'day':(1,.94,.85),'dawn':(1,.62,.38),'gold':(1,.68,.42)}[hr]; l.angle=.009; aim(link(bpy.data.objects.new('sun',l)),az,el)
else:
    g=t.new('ShaderNodeNewGeometry'); s=t.new('ShaderNodeSeparateXYZ'); t.l.new(g.outputs['Position'],s.inputs[0]); up=E(t,s.outputs[2]).clamp(); sx,sy=math.sin(math.radians(az)),math.cos(math.radians(az)); wst=(E(t,s.outputs[0])*sx+E(t,s.outputs[1])*sy)*.5+.5
    if hr=='dusk': a=t.ramp(up,[(0,(.95,.36,.13)),(.06,(.62,.27,.24)),(.18,(.2,.17,.34)),(.5,(.045,.075,.2)),(1,(.015,.03,.1))]); b_=t.ramp(up,[(0,(.17,.13,.24)),(.08,(.20,.14,.27)),(.22,(.08,.09,.22)),(1,(.015,.03,.1))]); t.set(bg.inputs[0],t.mix(wst.pow(2.2),b_,a)); bg.inputs[1].default_value=.75
    else: t.set(bg.inputs[0],t.ramp(up,[(0,(.055,.034,.03)),(.07,(.026,.018,.024)),(.25,(.008,.008,.016)),(1,(.003,.004,.009))])); bg.inputs[1].default_value=1
# haze: thin, coloured by distance, never a white-out
cam=bpy.data.cameras.new('cam'); co=link(bpy.data.objects.new('cam',cam)); sc.camera=co; co.location=(P['x'],P['y'],(P['ground']+P['eye']) if P['eye']>20 else gz(P['x'],P['y'])+max(P['eye'],1.8)+A.get('lift',0))
be=math.radians(A.get('bearing',P['bearing'])); pi=math.radians(A['pitch']); d=Vector((math.sin(be)*math.cos(pi),math.cos(be)*math.cos(pi),math.sin(pi))); co.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); cam.clip_end=60000; cam.clip_start=.3; cam.angle=math.radians(A['fov'])
if A.get('pano'): cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; cam.longitude_min=-math.radians(A['fov']/2); cam.longitude_max=math.radians(A['fov']/2); vf=A['fov']*A['h']/A['w']; cam.latitude_min=math.radians(-vf*A.get('below',.35)); cam.latitude_max=math.radians(vf*(1-A.get('below',.35))); co.rotation_euler=Vector((math.sin(be),math.cos(be),0)).to_track_quat('-Z','Y').to_euler()
vl=sc.view_layers[0]; vl.use_pass_mist=True; W_.mist_settings.start=150; W_.mist_settings.depth=14000; W_.mist_settings.falloff='LINEAR'
sc.render.resolution_x=A['w']; sc.render.resolution_y=A['h']; c=sc.cycles; c.samples=A['spp']; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.sample_clamp_indirect=4; c.caustics_reflective=False; sc.render.threads_mode='FIXED'; sc.render.threads=A.get('threads',4)
sc.render.film_transparent=True
im=sc.render.image_settings
try: im.media_type='MULTI_LAYER_IMAGE'
except Exception: pass
im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; raw=os.path.abspath(A['out']).rsplit('.',1)[0]+'.exr'; sc.render.filepath=raw
print('ready %.0fs'%(time.time()-t0),flush=True); bpy.ops.render.render(write_still=True); print('rendered %.0fs'%(time.time()-t0))
exec(open('grade.py').read())
