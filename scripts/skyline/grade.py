# ruff: noqa: F821 (a part of shot.py: runs there with exec and shares its names)
# ---- from linear layers to a picture, with the sums of look.py: the same the game does in its shader
import cv2,look
def rays():
    """height above the horizon and compass bearing of every pixel, degrees"""
    h,w=A['h'],A['w']; x=(np.arange(w)+.5)/w-.5; y=.5-(np.arange(h)+.5)/h; B=A.get('bearing',P['bearing'])
    if A.get('pano'): vf=A['fov']*h/w; X,Y=np.meshgrid(x*A['fov'],vf*((y+.5)-A.get('below',.35))); return Y,(X+B)
    t=math.tan(math.radians(A['fov']/2))*2; X,Y=np.meshgrid(x*t,y*t*h/w); p=math.radians(A['pitch']); f=math.cos(p)-Y*math.sin(p); u=math.sin(p)+Y*math.cos(p); return np.degrees(np.arctan2(u,np.hypot(f,X))),np.degrees(np.arctan2(X,f))+B
LIGHT_FAR=2500.          # lamps in the picture have their loss in the air already; walls and streets lose a little more
def shape(al,dist):
    """glue of the layers: how much of each pixel is town, and how far that is"""
    return al,np.where(al>.002,dist/1.0,60000)
def compose(base,al,dist,lights,el,az,sky=True):
    U,B=rays(); S=look.sky(U,B-az,el); C_=look.cirrus(U,B,el,az); S=S+np.maximum(C_-S*.35*C_/np.maximum(C_.max(),1e-6),0); Tr=look.through(dist*look.haze(el)); air=look.air(B-az,el); a=al[...,None]; lin=base*Tr+air*(1-Tr)*a
    if sky: lin=lin+S*(1-a)
    lin=lin+lights*look.lampgain(P['eye'])*look.through(np.minimum(np.where(al>.002,dist,0),LIGHT_FAR)); return lin
def develop(lin,out): cv2.imwrite(out,(look.tone(look.bloom(lin))*255+np.random.default_rng(1).random((*lin.shape[:2],1)).astype(np.float32)).astype(np.uint8)[:,:,::-1])
