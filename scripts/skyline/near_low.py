# ruff: noqa: B007, B020, F821 (a part of build.py: runs there with exec and shares its names; short number formats and loops stay as they are)
# ---- low buildings straight from the scan, dressed by what they are
LOW={}
def low(keys,**k):
    for q in keys.split(): LOW[q]=k
low('mandalay_podium mandalay_porte_cochere four_seasons moorea mandalay_beach_stage',kind='podium',wall=CREAM,trim=CREAM2,flood=.1)
low('mandalay_west_wing mandalay_convention michelob_arena',kind='hall',wall=0xdacdb6,trim=CREAM2,flood=.03)
low('mandalay_garage luxor_garage excalibur_garage nyny_garage',kind='garage',wall=0xcfc0a2)
low('luxor_podium',kind='podium',wall=0xc9a873,trim=0xe0c48c); low('excalibur_podium',kind='podium',wall=0xe3dccd,trim=0xf2ede2); low('nyny_podium',kind='shops',wall=0xa98f72,trim=0xd9ccb2); low('mgm_podium',kind='ribs',wall=0xe3e2da,trim=0xf1f0ea,flood=.12); low('showcase',kind='shops',wall=0xc9cdc6,trim=0x3f8f74); low('mgm_arena',kind='hall',wall=0x9aa79f,trim=0x2f7a60)
low('park_mgm_podium',kind='shops',wall=0xd9d4c8,trim=0xf0ece2); low('tmobile_arena allegiant ballpark luxor_pyramid luxor_sphinx luxor_obelisk',kind='skip')
low('signature_1 signature_2 signature_3 waldorf panorama_2 panorama_1',kind='glass',wall=0xb7c0c4,glass=0x5d7886)
def dress(r,h,st,area,seed):
    st.setdefault('trim',st['wall']); k=st.get('kind'); wt=st['wall']
    if area<75 and k not in('podium','garage'): return plain(r,0,h,st)      # lift shafts and kiosks have no rooms
    if k=='garage' and h>5: return garage(r,0,h,st)
    if k=='ribs' and h>6 and r.L>6:      # MGM's forecourt: a white wall in upright folds, banners between
        plain(r,0,h,st); u=A_(1,max(2,int(r.L/4.2)))*4.2; r.bar(u-.45,u+.45,0,h-.6,0,1.1,WALL,(*hexc(st['trim']),.12),under=False); r.bar(0,r.L,h-1.,h,0,1.25,WALL,(*hexc(st['trim']),.12))
        if r.L>24 and h>10 and r.n[1]<.3: 
            for i,q in enumerate(np.arange(8,r.L-10,21.)): screen(r.pt(q,0,1.35),r.pt(q+6.6,0,1.35),r.z+2.6,min(h-4,13),('show1','show2','show3','show4','show5')[(i+seed)%5])
        return
    if k=='hall' or r.L<3: return plain(r,0,h,{**st,'joint':3.6 if h>8 else 0})
    if k=='glass' and h>9: n=round(h/3.2); return ribbon(r,0,n,dict(wall=wt,glass=st['glass'],bay=3.6,storey=h/n,band=.7,metal=.8,lit=.3,npane=2,fincol=0x6f7a80))
    if k=='keep' and h>5: n=max(1,round(h/6.2)); punched(r,0,n,dict(wall=wt,trim=st['trim'],glass=0x3a4046,bay=6.4,storey=h/n,fw=.2,fh=.42,sill=.3,deep=.5,metal=.2,lit=.6,flood=.2,npane=2,arch=1,ledge=1)); return r.bar(0,r.L,h-1.6,h-.9,0,.4,WALL,st['trim'],ends=False)
    if k in('podium','shops') and h>7:
        s=dict(wall=wt,trim=st['trim'],glass=0x3a3630,bay=8. if k=='podium' else 6,storey=h,fw=.42 if k=='podium' else .7,fh=.5,sill=.12,deep=.7,metal=.25,lit=.75,flood=st.get('flood',.06),npane=4,vs=.7,arch=k=='podium',ledge=0,pier=.0); punched(r,0,1,s); return r.bar(0,r.L,h-1.1,h-.2,0,.35,WALL,st['trim'],ends=False)
    if k in('podium','shops') and h>3 and r.L>7: return punched(r,0,1,dict(wall=wt,trim=st['trim'],glass=0x4a4a42,bay=7.5 if k=='podium' else 5.4,storey=h,fw=.44 if k=='podium' else .84,fh=.6,sill=.12,deep=.45,metal=.25,lit=.8,npane=3,ledge=0,arch=k=='podium',blind=.1))
    if h>8: n=max(1,round(h/3.2)); return punched(r,0,n,dict(wall=wt,trim=st.get('trim',wt),blind=.62,glass=0x4c5a5e,bay=3.9,storey=h/n,fw=.44,fh=.46,sill=.28,deep=.25,metal=.2,lit=.32,npane=2))
    if h>2.6 and r.L>5 and st.get('open',1): return punched(r,0,1,dict(wall=wt,trim=wt,blind=.55,glass=0x4a565a,bay=7.5,storey=h,fw=.3 if h>4 else .22,fh=.42,sill=.2,deep=.22,metal=.15,lit=.35,npane=2,ledge=0))
    plain(r,0,h,st)
SITE=sbox(165,655,482,962)       # the old Tropicana, gone since 2024: the ballpark stands there
for i,(w_,a_,b_,z_,key,lev,s_) in enumerate(CN['solids']):
    p=shapely.from_wkb(w_); c=p.centroid
    if not(-900<c.x<1000 and -900<c.y<1720): continue
    NEAR_I.add(i)
    if i==2296: continue           # a clump of palms the scan took for a house
    if SITE.contains(c) and key not in('oyo_tower','oyo_wing'): continue
    cut=[z for z,zl in ZONE if z_+b_>zl+1.2 and z.intersects(p)]      # what a model covers is taken out of the scan's solid
    if cut:
        q=p.difference(unary_union(cut)).buffer(-1.6).buffer(1.6); p=q
        if q.is_empty: continue
    st=LOW.get(key)
    if st and st['kind']=='skip': continue
    r_=random.Random(int(c.x//85)*7919+int(c.y//85))      # the blocks of one house wear one colour
    if st: st.setdefault('trim',st['wall'])
    if not st and -290<c.x<112 and 640<c.y<1006: st=dict(kind='keep',wall=0xe6dfd0,trim=0xf2ede2,flood=.2)       # all of Excalibur's ground belongs to the castle: keeps, gatehouse, the passage to Luxor
    if not st and -420<c.x<130 and -262<c.y<225: st=dict(kind='podium' if b_<11 else 'x',wall=CREAM,trim=CREAM2,flood=.08)      # Mandalay Bay's own pavilions wear its cream stucco
    if not st: st=dict(kind='x',wall=r_.choice(STUCCO),trim=0xd9d0bf)
    for p in(p.geoms if hasattr(p,'geoms') else [p]):
        p=clean(p,.5); g=G('b_low'); lo=z_+a_-(1 if lev else 0); h=b_-a_+(1 if lev else 0)
        if p.area<(45 if st['kind']=='keep' else 12): continue      # the scan's own crumbs of battlements
        for a,b in edges(p):
            r=Run(g,a,b,lo,z_)
            if r.L<.25: continue
            if lev==0: r.z=z_-3; r.front(0,r.L,0,3.02,0,WALL,(*hexc(st['wall']),0)); r.z=z_; dress(r,b_,st,p.area,i)
            else: dress(r,h,st,p.area,i) if h>3 else plain(r,0,h,st)
        if st['kind']=='keep' and b_>8: merlons(g,p,z_+b_+.8,1.3,1.3,st['wall'],.2,z_)
        finish_roof(g,p,z_+b_,.9 if p.area>60 else .3,st['trim'],z_)
        if p.area>1400 and st['kind']!='garage' and not lev<0: kit(g,p,z_+b_,int(min(70,p.area/420)),i%97)
