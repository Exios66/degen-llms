"""the proof of LAYERS.md: any time of day from the packed layers alone. python rebuild.py out/x picture.png <sun height> <sun bearing> [am]   or   python rebuild.py out/x strip.png day"""
import sys,json,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import cv2,look
src,dst=sys.argv[1:3]; J=json.load(open(src+'.json')); img=lambda n:np.asarray(Image.open(f'{src}.{n}.webp').convert('RGB')).astype(np.float32)/255
def dec(n): m=J['layers'][n]; return (np.exp2(img(n)*np.log2(1+m['S']*m['k']))-1)/m['k']
LAY={n:dec(n) for n in J['layers']}; al=img('matte')[...,0]; P={'bearing':J['bearing']}; A={**{k:J[k] for k in('fov','pitch','below','bearing')},'w':al.shape[1],'h':al.shape[0],'pano':J['pano']}; import math; exec(open(os.path.dirname(os.path.abspath(__file__))+'/grade.py').read()); U,B=rays()
def at(el,az,morning):
    lin=sum(w*LAY['day_'+n] for n,w in look.weights(el,morning).items() if w>0)+look.sky(U,B-az,el)*(1-al[...,None])
    for g,w in look.lamps(el).items():
        if 'lamp_'+g in LAY and w>0: lin=lin+w*LAY['lamp_'+g]
    return look.tone(look.bloom(lin))
if sys.argv[3]=='day':
    rows=[cv2.resize(at(*s),None,fx=.4,fy=.4,interpolation=cv2.INTER_AREA) for s in((-9,112,1),(1,119,1),(4,122,1),(12,134,1),(30.5,180,0),(14,224,0),(5,236.5,0),(0,241,0),(-4.5,245,0),(-8,248,0),(-14,253,0),(-40,300,0))]; h=[np.hstack(rows[i:i+3]) for i in range(0,12,3)]; o=np.vstack(h)
else: o=at(float(sys.argv[3]),float(sys.argv[4]),len(sys.argv)>5)
Image.fromarray((o*255+.5).astype(np.uint8)).save(dst)
