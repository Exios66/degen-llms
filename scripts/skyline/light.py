# ruff: noqa: F821 (a part of shot.py: runs there with exec and shares its names)
# ---- sky, sun, camera and the renders. The sun stands where it really does on 24 December at 36.1 N; sky and sunlight come from one model (skybake.py)
import look
W_=bpy.data.worlds.new('w'); sc.world=W_; W_.use_nodes=True; t=T(W_.node_tree); bg=W_.node_tree.nodes['Background']; exec(open(KIT+'/skyset.py').read())
k=t.new('ShaderNodeTexSky'); skyset(k); SKYN=k; dayk=t.new('ShaderNodeValue'); nitk=t.new('ShaderNodeValue'); tc=t.new('ShaderNodeTexCoord'); up=xyz(t,tc.outputs['Generated'])[2]; u=t.m('ARCSINE',up.clamp())*57.2958
glow=vadd(t,(*map(float,look.NIGHT_TOP*.8),),t.mul(tuple(map(float,look.NIGHT_LOW)),t.m('EXPONENT',u*(-1/6))*.55+t.m('EXPONENT',u*(-1/20))*.45)); shadek=t.new('ShaderNodeValue'); fillk=t.new('ShaderNodeValue'); lp=t.new('ShaderNodeLightPath'); sky_=vmul(t,E(t,k.outputs[0]),tuple(map(float,look.WB)))
# what falls into the shade is balanced by the eye and by every camera: the sky keeps its blue where one sees it (or its mirror image), the light it sheds loses most of it
lum=t.new('ShaderNodeVectorMath',operation='DOT_PRODUCT'); t.set(lum.inputs[0],sky_); lum.inputs[1].default_value=(.2126,.7152,.0722); soft=t.mul(t.mix(E(t,shadek.outputs[0]),sky_,t.mul(look.SHADE,E(t,lum.outputs['Value']))),E(t,fillk.outputs[0])); seen_=(E(t,lp.outputs['Is Camera Ray'])+E(t,lp.outputs['Is Glossy Ray'])+E(t,lp.outputs['Is Transmission Ray'])).clamp()
t.set(bg.inputs[0],vadd(t,t.mul(t.mix(seen_,soft,sky_),E(t,dayk.outputs[0])),t.mul(glow,E(t,nitk.outputs[0])))); bg.inputs[1].default_value=1
W_.cycles.sampling_method='MANUAL'; W_.cycles.sample_map_resolution=512
SUN_=bpy.data.lights.new('sun','SUN'); SUN_.angle=.0095; SO=link(bpy.data.objects.new('sun',SUN_)); SUNT=np.array(((0,11.1867,1.76333,0.0128716),(1,27.1351,6.99602,0.0179997),(2,42.072,14.7102,0.753888),(3.5,61.2881,28.2923,5.11926),(5,76.8885,41.8525,11.9925),(7.5,96.4074,61.3757,25.493),(11,114.584,81.5349,43.2316),(16,130.26,100.177,62.6671),(22,141.256,113.858,78.6433),(31,150.452,125.717,93.6218)))          # height of the sun; its light on a surface that faces it, from the sky model of skybake.py
def aim(o,az,el): d=Vector((math.sin(math.radians(az))*math.cos(math.radians(el)),math.cos(math.radians(az))*math.cos(math.radians(el)),math.sin(math.radians(el)))); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def daylight(el,az):
    """sun and sky for a sun at height el, bearing az, exposed as look.exposure says; after dark the brown glow of the town and a little moon"""
    ev=look.exposure(el); shadek.outputs[0].default_value,fillk.outputs[0].default_value=look.shade(el); [setattr(n.outputs[0],'default_value',look.dayscreen(el)) for m in bpy.data.materials if m.node_tree for n in m.node_tree.nodes if n.type=='VALUE' and n.label=='DAYSCREEN']; SKYN.sun_elevation=math.radians(max(el,-14)); SKYN.sun_rotation=math.radians(az); dayk.outputs[0].default_value=ev if el>-12 else 0; nitk.outputs[0].default_value=float(np.interp(el,[-9,-2],[1,0]))*1.25
    if el>-1: rgb_=np.array([np.interp(el,SUNT[:,0],SUNT[:,i]) for i in(1,2,3)])*look.SUNWB*look.landlight(el)*ev; e=float(rgb_.max()); SUN_.energy=e; SUN_.color=tuple(rgb_/e); SO.hide_render=False; aim(SO,az,el)
    elif el<-12: SUN_.energy=.016; SUN_.color=(.62,.76,1); SO.hide_render=False; aim(SO,118,56)       # the moon, near full on that night
    else: SO.hide_render=True
    W_.node_tree.update_tag()
def dark(): [setattr(n.outputs[0],'default_value',0) for m in bpy.data.materials if m.node_tree for n in m.node_tree.nodes if n.type=='VALUE' and n.label=='DAYSCREEN']; dayk.outputs[0].default_value=0; nitk.outputs[0].default_value=0; SO.hide_render=True; W_.node_tree.update_tag()
cam=bpy.data.cameras.new('cam'); co=link(bpy.data.objects.new('cam',cam)); sc.camera=co; EYE+=A.get('lift',0); co.location=(P['x'],P['y'],EYE)
be=math.radians(A.get('bearing',P['bearing'])); pi=math.radians(A['pitch']); d=Vector((math.sin(be)*math.cos(pi),math.cos(be)*math.cos(pi),math.sin(pi))); co.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); cam.clip_end=90000; cam.clip_start=.3; cam.sensor_fit='HORIZONTAL'; cam.angle=math.radians(min(A['fov'],170))
if A.get('pano'): cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; cam.longitude_min=-math.radians(A['fov']/2); cam.longitude_max=math.radians(A['fov']/2); vf=A['fov']*A['h']/A['w']; cam.latitude_min=math.radians(-vf*A.get('below',.35)); cam.latitude_max=math.radians(vf*(1-A.get('below',.35))); co.rotation_euler=Vector((math.sin(be),math.cos(be),0)).to_track_quat('-Z','Y').to_euler()
FAR_=60000.; vl=sc.view_layers[0]; vl.use_pass_mist=True; W_.mist_settings.start=0; W_.mist_settings.depth=FAR_; W_.mist_settings.falloff='LINEAR'
sc.render.resolution_x=A['w']; sc.render.resolution_y=A['h']; sc.render.resolution_percentage=100; c=sc.cycles; c.use_adaptive_sampling=True; c.adaptive_threshold=.015; c.use_denoising=True; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_quality='BALANCED'; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transparent_max_bounces=48; c.sample_clamp_indirect=4; c.sample_clamp_direct=30; c.caustics_reflective=False; c.caustics_refractive=False; c.pixel_filter_type='BLACKMAN_HARRIS'; c.filter_width=1.35
sc.render.threads_mode='FIXED'; sc.render.threads=A.get('threads',2); sc.render.film_transparent=True; sc.render.use_persistent_data=True; c.debug_use_compact_bvh=True          # several cities share this machine: less memory first, speed second
im=sc.render.image_settings; im.media_type='MULTI_LAYER_IMAGE'; im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; stem_=os.path.abspath(A['out']).rsplit('.',1)[0]
def expose(tag,spp,lamps_only=False):
    """one render -> (linear picture, coverage, distance in metres)"""
    import OpenEXR
    kept=f'{stem_}.ck/{tag}.npz'          # with "keep":1 a finished light is not done again when the machine's memory killer took the rest of the run
    if A.get('keep') and os.path.exists(kept): z_=np.load(kept); print('kept',tag,flush=True); return z_['q'],z_['a'],z_['d']
    for o in NIGHTONLY: o.hide_render=not lamps_only
    c.samples=spp; c.max_bounces=3 if lamps_only else 5; f=f'{stem_}.{tag}.exr'; sc.render.filepath=f; bpy.ops.render.render(write_still=True); ch={k:v for p in OpenEXR.File(f).parts for k,v in p.channels.items()}
    def lay(n): return next(v.pixels.astype(np.float32) for k,v in ch.items() if '.'+n in k)
    q=lay('Combined'); m=lay('Mist'); os.remove(f); print('rendered',tag,'%.0fs'%(time.time()-t0),'peak %.1f GB'%(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1e6),end=' '); ch.clear(); ctypes.CDLL('libc.so.6').malloc_trim(0); print(f'keeps {rss():.1f} GB',flush=True); r_=q[...,:3],np.clip(q[...,3],0,1),(m[...,0] if m.ndim==3 else m)*FAR_
    if A.get('keep'): os.makedirs(stem_+'.ck',exist_ok=True); np.savez(stem_+'.ck/tmp.npz',q=r_[0],a=r_[1],d=r_[2]); os.replace(stem_+'.ck/tmp.npz',kept)
    return r_
import gc,resource,ctypes
for n_ in 'V F UV W G Q1 Q2 MI TV TF TU TA TM BV BF BM DOT LV LF LK PV PF T0 homes tb hx hy v f cc base green_'.split(): globals().pop(n_,None)          # the lists the meshes were made from: gigabytes that the ray tracer wants
[c_.pop(k_) for c_ in(C,CFAR) for k_ in list(c_) if k_ not in('box','gm','gs')]; globals().pop('SOL',None)          # only the heights of the ground are asked for from here on
gc.collect(); ctypes.CDLL('libc.so.6').malloc_trim(0); rss=lambda:int(open('/proc/self/statm').read().split()[1])*4096/1e9
print('ready %.0fs'%(time.time()-t0),len(sc.objects),f'objects {rss():.1f} GB',flush=True)
