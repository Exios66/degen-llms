import os,bpy,sys,json,numpy as np
A=json.loads(sys.argv[1]); sc=bpy.context.scene; im=sc.render.image_settings; raw=os.path.abspath(A['out']).rsplit('.',1)[0]+'.exr'
exec(open('grade.py').read())
