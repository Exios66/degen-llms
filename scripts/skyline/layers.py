# ruff: noqa: F821 (a part of shot.py: runs there with exec and shares its names)
# ---- one view, every light on its own (LAYERS.md). All of it in one process: the scene is loaded and its rays are sorted only once
Z={}; spp=A['spp']
for name,(el,az) in look.HOURS.items():
    if A.get('only') and name not in A['only']: continue
    switch(); daylight(el,az); b,al,dist=expose(name,A.get('nightspp',spp) if name=='night' else spp); Tr=look.through(dist*look.haze(el)); U,B=rays()
    Z['day_'+name]=(b*Tr+look.air(B-az,el)*(1-Tr)*al[...,None]).astype(np.float16)          # haze of that hour is in it; the sky is not (premultiplied by al)
    if not A.get('cirrus'): Z.setdefault('al',al.astype(np.float16)); Z.setdefault('dist',dist.astype(np.float32)); continue          # the game lays one sheet of cirrus over the whole sky (clouds.py); "cirrus":1 paints them into the picture as before
    c_=look.cirrus(U,B,el,az); v_=np.clip((np.arange(A['h'])+.5)/A['h']/.25,0,1)[:,None,None]; Z['day_'+name]+=(c_*(v_*v_*(3-2*v_) if U.max()<80 else 1)*(1-al[...,None])).astype(np.float16)          # high clouds: they add to the sky, so they travel with the daylight; gone towards the upper edge, where the game's own sky goes on
    if 'al' not in Z: Z['al']=al.astype(np.float16); Z['dist']=dist.astype(np.float32)
dark(); Tr=look.through(np.minimum(np.where(Z['al']>.002,Z['dist'],0),LIGHT_FAR))
for g in('windows','streets','floods','signs'):
    if not A.get('only') or g in A['only']: switch(**{g:1}); Z['lamp_'+g]=(expose(g,A.get('lampspp',max(24,spp)),True)[0]*Tr*look.lampgain(P['eye'])).astype(np.float16)
if not A.get('only') or 'thin' in A['only']: switch(beam=1,edges=1,beacons=1,mask=1); Z['lamp_thin']=(expose('thin',A.get('thinspp',max(24,spp)),True)[0]*Tr).astype(np.float16)      # red: Luxor's beam, green: its corners, blue: the red lamps on the roofs
# where things stand in the picture (0..1 from the left and from the top), for what the game moves itself: blinking beacons, traffic, fountains
def spot(x,y,z):
    d=Vector((x-P['x'],y-P['y'],z-EYE)); B=math.radians(A.get('bearing',P['bearing'])); r=math.hypot(d.x,d.y); off=(math.atan2(d.x,d.y)-B+math.pi)%(2*math.pi)-math.pi; up=math.atan2(d.z,r); w,h=A['w'],A['h']
    if A.get('pano'): vf=A['fov']*h/w; u=math.degrees(off)/A['fov']+.5; v=1-(math.degrees(up)/vf+A.get('below',.35))
    else:
        p=math.radians(A['pitch']); f=r*math.cos(off); X=r*math.sin(off); Fd=f*math.cos(p)+d.z*math.sin(p); Y=-f*math.sin(p)+d.z*math.cos(p)
        if Fd<=1: return None
        t=math.tan(math.radians(A['fov']/2))*2; u=X/Fd/t+.5; v=.5-Y/Fd/(t*h/w)
    if not(0<=u<1 and 0<=v<1): return None
    a=float(Z['dist'][int(v*h),int(u*w)]) if Z['al'][int(v*h),int(u*w)]>.5 else 1e9; return [round(u,4),round(v,4),round(d.length)],a>d.length*.985-6
def mark(l): return [p[0] for p in(spot(*q) for q in l) if p and p[1]]
roads=[]
for q,_cl,bl in json.load(open(KIT+'/tracks.json')):
    run=[]
    for (x0,y0),(x1,y1) in zip(q[:-1],q[1:], strict=False):
        n=max(1,int(math.hypot(x1-x0,y1-y0)/25))
        for i in range(n):
            x,y=x0+(x1-x0)*i/n,y0+(y1-y0)*i/n; p=spot(x,y,gz(x,y)+1) if math.hypot(x-P['x'],y-P['y'])<6000 else None
            if p and p[1]: run.append(p[0])
            else: len(run)>3 and roads.append([bl,run]); run=[]
    len(run)>3 and roads.append([bl,run])
M=dict(place=A['place'],clouds=bool(A.get('cirrus')),w=A['w'],h=A['h'],fov=A['fov'],bearing=A.get('bearing',P['bearing']),pitch=A['pitch'],pano=bool(A.get('pano')),below=A.get('below',.35),beacons=mark(BEACONS),fountains=mark([(LAKE[0].centroid.x,LAKE[0].centroid.y,LAKE[1]+k) for k in(5,60,120)] if LAKE else []),eiffel=mark([(BY['eiffel']['x'],BY['eiffel']['y'],BY['eiffel']['ground']+k) for k in(60,165)]),roads=roads)
json.dump(M,open(stem_+'.marks.json','w'),separators=(',',':')); np.savez(stem_+'.layers.npz',**Z); print('layers',list(Z),'%.0fs'%(time.time()-t0))
