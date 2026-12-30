# ruff: noqa: F401, F821 (the parts it runs with exec use its names)
"""develop the saved light of a shot again: python regrade.py '<the same JSON>'"""
import sys,json,math,os,numpy as np
KIT=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[KIT]; A=dict(place='foundation_room',w=1024,h=512,fov=80,pitch=-4,out='x.png'); A.update(json.loads(sys.argv[1])); P={**json.load(open('data.json'))['P'][A['place']],**A.get('at',{})}
exec(open(KIT+'/grade.py').read()); z=np.load(A['out'].rsplit('.',1)[0]+'.npz'); f=lambda k:z[k].astype(np.float32); develop(compose(f('base'),f('al'),f('dist'),f('lights') if z['lights'].ndim else 0,*map(float,z['sun'])),A['out'])
