# ruff: noqa: UP031 (short number formats and loops stay as they are)
"""python install.py web/NAME [KEY] [x,y,ground,eye] : puts a view that pack.py has written into docs/assets/skyline, where the game finds it.
KEY is the place in the game it belongs to (its own name unless told), the numbers the standpoint when shot.py was given another one ("at") than data.json has.
Makes the small sheet for phones, writes the eye into the view's json and lists all views in docs/js/gfx/vegas/pictures.js.
python install.py web/look : the sky, its high clouds (clouds.py) and the weights, once for all.   python install.py drop KEY : takes a view out again."""
import sys,json,os,glob,shutil
from PIL import Image
ROOT=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')); ROOT=os.environ.get('GAME',ROOT); OUT=ROOT+'/docs/assets/skyline'; os.makedirs(OUT,exist_ok=True)
src=sys.argv[1]
def index():
    rows=[]
    for f in sorted(glob.glob(OUT+'/*.small.webp')): k=os.path.basename(f)[:-11]; j=json.load(open(f'{OUT}/{k}.json')); rows.append(f"  {k}: [{', '.join(f'{round(v,1):g}' for v in j['eye']+[j['bearing'],j['fov']])}],")
    open(ROOT+'/docs/js/gfx/vegas/pictures.js','w').write("/** Written by scripts/skyline/install.py: every view of the city in docs/assets/skyline and the eye it was taken from, in metres on the map of data.js (east, north, up), then the compass bearing and the degrees it covers. */\nexport const PICTURES = {\n"+'\n'.join(rows)+"\n};\n"); print(len(rows),'views')
if src=='drop': [os.remove(f) for f in glob.glob(f'{OUT}/{sys.argv[2]}.*')]; index(); sys.exit()
if os.path.basename(src)=='look': shutil.copy(src+'.json',OUT); shutil.copy(src+'.sky.bin',OUT); os.path.exists(src+'.clouds.webp') and shutil.copy(src+'.clouds.webp',OUT); sys.exit()
key=sys.argv[2] if len(sys.argv)>2 else os.path.basename(src); J=json.load(open(src+'.json'))
if len(sys.argv)>3: x,y,g,e=map(float,sys.argv[3].split(','))
else: p=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'data.json')))['P'][J['place']]; x,y,g,e=p['x'],p['y'],p['ground'],p['eye']
J['eye']=[x,y,round(g+e,2)]; order=[n for n in J['layers']]+['matte']
[os.remove(f) for f in glob.glob(f'{OUT}/{key}.*')]
w=2048 if J.get('pano') and J['fov']>180 else 1024 if J['w']>2000 else 768; w=min(w,J['w']); h=max(1,round(J['h']*w/J['w'])); sheet=Image.new('RGB',(w,h*len(order))); size=0
for i,n in enumerate(order):
    f=f'{src}.{n}.webp'; im=Image.open(f).convert('RGB'); assert im.size==(J['w'],J['h']),(n,im.size); sheet.paste(im.resize((w,h),Image.LANCZOS),(0,i*h)); shutil.copy(f,f'{OUT}/{key}.{n}.webp'); size+=os.path.getsize(f)
sheet.save(f'{OUT}/{key}.small.webp',method=6,quality=78); J['small']=dict(w=w,h=h,order=order)
for k in('beacons','fountains','eiffel'): J.pop(k,None)          # the game needs only the roads
json.dump(J,open(f'{OUT}/{key}.json','w'),separators=(',',':')); index(); print(key,'%dx%d'%(J['w'],J['h']),'full %d KB, small sheet %d KB, json %d KB'%(size//1024,os.path.getsize(f'{OUT}/{key}.small.webp')//1024,os.path.getsize(f'{OUT}/{key}.json')//1024))
