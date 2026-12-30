# ruff: noqa: F821 (the parts it runs with exec use its names)
"""The clear desert sky for every height of the sun, from Blender's scattering model -> sky.npz: lut[sun height, up, round from the sun], linear light"""
import bpy,numpy as np,math,os,OpenEXR
SUNS=[-18,-14,-11,-9,-7.5,-6,-4.5,-3,-2,-1,0,1,2,3.5,5,7.5,11,16,22,31]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; W=bpy.data.worlds.new('w'); sc.world=W; W.use_nodes=True; n=W.node_tree.nodes; k=n.new('ShaderNodeTexSky')
exec(open('skyset.py').read()); skyset(k); k.sun_rotation=0; W.node_tree.links.new(k.outputs[0],n['Background'].inputs[0])
cam=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',cam); sc.collection.objects.link(o); sc.camera=o; o.rotation_euler=(math.pi/2,0,0); cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; cam.longitude_min=0; cam.longitude_max=math.pi; cam.latitude_min=0; cam.latitude_max=math.pi/2
sc.render.resolution_x=132; sc.render.resolution_y=256; sc.cycles.samples=16; sc.cycles.use_denoising=False; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='32'; sc.render.threads_mode='FIXED'; sc.render.threads=2; f=os.path.abspath('sk.exr'); out=[]
for el in SUNS:
    k.sun_elevation=math.radians(el); sc.render.filepath=f; bpy.ops.render.render(write_still=True); a=list(OpenEXR.File(f).parts[0].channels.values())[0].pixels[...,:3][::-1]
    a=a.reshape(256,33,4,3).mean(2); v=(np.arange(48)/47)**2*255; i=np.floor(v).astype(int); j=np.minimum(i+1,255); q=(v-i)[:,None,None]; out.append(a[i]*(1-q)+a[j]*q)
np.savez('sky.npz',lut=np.array(out,np.float32),suns=np.array(SUNS,np.float32)); print(np.array(out).shape)
os.remove(f)
