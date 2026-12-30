# ruff: noqa: F821 (a part of shot.py: runs there with exec and shares its names)
# ---- "grove":1 : a room that brings its own wave pool must not see a second one behind its hedge. Planting covers the water: shrubs, date and fan palms, as on the
# terraces round it, low enough for the convention center to stand clear
import pyarrow.parquet as pq2
kx_=111320*math.cos(math.radians(36.1)); POND=[]
for r_ in pq2.read_table('map/water.parquet').to_pylist():
    if r_['class'] not in('swimming_pool','water'): continue
    q_=affinity.affine_transform(shapely.from_wkb(r_['geometry']),[kx_,0,0,110950.,115.1745*kx_,-36.0915*110950.])
    POND+=[g_.buffer(0) for g_ in getattr(q_,'geoms',[q_]) if g_.geom_type=='Polygon' and 40<g_.area<9000 and g_.distance(shapely.Point(-140,-170))<5]
POND=max(POND,key=lambda g_:g_.area); bank=POND.buffer(2.5); lv=max(gz(x_,y_) for x_,y_ in list(POND.exterior.coords)[::4])+.15; rg=random.Random(9)
soil=mat('grove_soil'); m_,t_,b_=soil; geo_=t_.new('ShaderNodeNewGeometry'); bc_=t_.mix(t_.noise(geo_.outputs['Position'],.8,3),(.085,.070,.048),(.17,.14,.095)); t_.set(b_.inputs['Base Color'],bc_); b_.inputs['Roughness'].default_value=.95; town(t_,b_,bc_)
v_=[(x_,y_,lv) for x_,y_ in list(bank.exterior.coords)[:-1]]; o_=link(bpy.data.objects.new('grove',mesh('grove',v_,[tuple(range(len(v_)))],[m_]))); keep_=[]
X0_,Y0_,X1_,Y1_=bank.bounds; n_=0
for _ in range(5200):
    x,y=rg.uniform(X0_,X1_),rg.uniform(Y0_,Y1_)
    if not bank.contains(shapely.Point(x,y)): continue
    d=math.hypot(x-P['x'],y-P['y'])
    if d<max(CLEAR,20): continue
    h=rg.uniform(.7,1.5) if d<34 else rg.uniform(1.0,2.6); s=h*1.1; k_=rg.choice([0,2,2,3,3,3]); a=rg.uniform(0,6.28); put(leafs[k_][rg.randrange(3)],x,y,lv-h*(.42 if k_==3 else .1),(s*1.45,s*1.45,s*1.3),a); n_+=1
for _ in range(700):
    x,y=rg.uniform(X0_,X1_),rg.uniform(Y0_,Y1_); d=math.hypot(x-P['x'],y-P['y'])
    if d<34 or not bank.contains(shapely.Point(x,y)) or any(math.hypot(x-a_,y-b2)<10 for a_,b2 in keep_): continue
    keep_.append((x,y)); kind='date' if rg.random()<.34 else 'fan'; h=rg.uniform(4.5,8) if kind=='date' else rg.uniform(6,12.5); w=rg.uniform(.88,1.1); a=rg.uniform(0,6.28); ln=(rg.uniform(-.03,.03),rg.uniform(-.03,.03)); i=rg.randrange(4); tall=h-(1.4 if kind=='fan' else 2.4)
    put(stems[kind][i],x,y,lv-.1,(w,w,tall+.1),a,ln); s=rg.uniform(.85,1.05)*(1 if kind=='fan' else min(1,.5+h/16)); put(rg.choice(crowns[kind]),x+tall*math.sin(ln[1]),y-tall*math.sin(ln[0]),lv+tall,(s,s,s),a)
print('grove',n_,'shrubs',len(keep_),f'palms, water at {lv:.1f}, {POND.area:.0f} m2')
