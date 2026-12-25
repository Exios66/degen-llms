"""python install.py [docs/assets/world] : puts the pictures of the things (lib/tex, smaller) and their materials (p_*) beside those of the rooms.
Pictures are named p_<set>_c|n|o.webp there; entries of others in materials.json stay as they are."""
import json,os,sys,glob
from PIL import Image
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); W=sys.argv[1]; M=json.load(open(W_+'/lib/materials.json'));  M['p_slot']['reels']='reels_c.webp'; T=W+'/tex'
SIDE={'game_c':2048,'dark_c':768,'bark_c':768,'dark_n':512,'dark_o':512,'bark_n':512,'bark_o':512,'rock_c':768,'rock_n':512,'rock_o':256,'wood_o':512,'wood_n':512,'marble_c':512,'marble_n':256,'marble_o':256}; Q={'c':80,'n':82,'o':70}; tot=0; keep=set()
for e in M.values():
    for k in('map','normal','orm'):
        if k not in e: continue
        n=e[k][:-5]; t=n[-1]; f=f'p_{n}.webp'; e[k]=f
        if f in keep: continue
        keep.add(f); im=Image.open(f'{W_}/lib/tex/{n}.webp'); s=SIDE.get(n, 256 if t=='o' and im.width==512 else im.width)
        if s<im.width: im=im.resize((s,round(im.height*s/im.width)),Image.LANCZOS)
        im.save(f'{T}/{f}.tmp','WEBP',quality={'art_c':82,'game_c':80,'dark_c':60,'bark_c':64,'wood_c':72,'gravel_n':74,'rock_c':70}.get(n,Q[t]),alpha_quality=80,method=6); os.replace(f'{T}/{f}.tmp',f'{T}/{f}'); tot+=os.path.getsize(f'{T}/{f}')
for f in glob.glob(T+'/p_*.webp'):
    if os.path.basename(f) not in keep: os.remove(f)
p=W+'/materials.json'; d=json.load(open(p)); d={k:v for k,v in d.items() if not k.startswith('p_')}; d.update(M); open(p+'.tmp','w').write(json.dumps(d,indent=1,sort_keys=True)); os.replace(p+'.tmp',p); print(len(M),'materials,',len(keep),'pictures,',tot//1024,'KB')
