"""The room inside Blender: surfaces, lamps, sun, sky, the bake of lightmaps and of the light in the air, and test pictures."""
import json, math, os, sys, time
import numpy as np, bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
import lighting
from roomkit import WORLD, log, merge

B = lambda p: (p[0], -p[2], p[1])      # game axes -> Blender axes
sc = None


def start(threads=3, spp=64):
    global sc
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = False; c.use_denoising = False
    c.max_bounces = int(os.environ.get('BOUNCES', 5)); c.diffuse_bounces = c.max_bounces - 1; c.glossy_bounces = 3; c.transmission_bounces = 6; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = .5
    sc.render.threads_mode = 'FIXED'; sc.render.threads = threads; sc.render.use_persistent_data = False; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[1].default_value = 0


# ── surfaces ──
MATS = {}; SEEN = None      # SEEN: 1 = as a camera sees them, 0 = plain matte for the bake


def picture(name, data, folder=None):
    k = ('data ' if data else '') + name
    if k not in bpy.data.images: i = bpy.data.images.load(f'{WORLD}/{name}' if '/' in name else (folder or f'{WORLD}/tex/') + name); i.name = k; i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    return bpy.data.images[k]


def surface(name, table):
    """a material of materials.json with a switch between how it looks and how it takes light"""
    if name in MATS: return MATS[name]
    e = table.get(name)
    if e is None: e = dict(color=[.02, .05, .05], rough=.05) if name.startswith('water_') else {}; e or log('no material called', name)
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; n = t.nodes; l = t.links; n.clear(); out = n.new('ShaderNodeOutputMaterial'); vc = n.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; uv = n.new('ShaderNodeUVMap'); uv.uv_map = 'UV0'; mp = n.new('ShaderNodeVectorMath'); mp.operation = 'SCALE'; l.new(uv.outputs[0], mp.inputs[0]); mp.inputs['Scale'].default_value = 1 / (e.get('size') or 1)
    def tex(key, data): i = n.new('ShaderNodeTexImage'); i.image = picture(e[key], data, e.get('folder')); i.interpolation = 'Closest' if e.get('sharp') else 'Linear'; l.new(mp.outputs[0], i.inputs[0]); return i
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1; l.new(vc.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (1, 1, 1, 1); col = mix.outputs[2]; alpha = None
    if e.get('map'): i = tex('map', False); i_map = i.outputs[0]; l.new(i.outputs[0], mix.inputs[7]); alpha = i.outputs[1] if e.get('alpha') else None
    if e.get('color') and e['color'] != [1, 1, 1]: x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; l.new(col, x.inputs[6]); x.inputs[7].default_value = (*e['color'], 1); col = x.outputs[2]
    nor = None
    if e.get('normal'): i = tex('normal', True); nm = n.new('ShaderNodeNormalMap'); nm.uv_map = 'UV0'; l.new(i.outputs[0], nm.inputs[1]); nor = nm.outputs[0]
    lift = n.new('ShaderNodeMix'); lift.data_type = 'RGBA'; lift.blend_type = 'LIGHTEN'; lift.inputs[0].default_value = 1; l.new(col, lift.inputs[6]); lift.inputs[7].default_value = (.012, .012, .012, 1); d = n.new('ShaderNodeBsdfDiffuse'); l.new(lift.outputs[2], d.inputs[0]); matte = d.outputs[0]      # no relief here: the game adds it to the light by itself
    if e.get('through'): tr = n.new('ShaderNodeBsdfTranslucent'); l.new(lift.outputs[2], tr.inputs[0]); a = n.new('ShaderNodeMixShader'); a.inputs[0].default_value = e['through']; l.new(matte, a.inputs[1]); l.new(tr.outputs[0], a.inputs[2]); matte = a.outputs[0]
    p = n.new('ShaderNodeBsdfPrincipled'); l.new(col, p.inputs['Base Color']); p.inputs['Roughness'].default_value = e.get('rough', 1); p.inputs['Metallic'].default_value = e.get('metal', 0); nor and l.new(nor, p.inputs['Normal'])
    if e.get('orm'): i = tex('orm', True); s = n.new('ShaderNodeSeparateColor'); l.new(i.outputs[0], s.inputs[0]); r = n.new('ShaderNodeMath'); r.operation = 'MULTIPLY'; r.inputs[1].default_value = e.get('rough', 1); l.new(s.outputs[1], r.inputs[0]); l.new(r.outputs[0], p.inputs['Roughness'])
    if e.get('clearcoat'): p.inputs['Coat Weight'].default_value = e['clearcoat']
    fine = p.outputs[0]
    if e.get('glass'): g = n.new('ShaderNodeBsdfTransparent'); x = [min(1, c * .97) for c in e.get('color', [1, 1, 1])]; g.inputs[0].default_value = (*x, 1); gl = n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .03; fr = n.new('ShaderNodeFresnel'); a = n.new('ShaderNodeMixShader'); l.new(fr.outputs[0], a.inputs[0]); l.new(g.outputs[0], a.inputs[1]); l.new(gl.outputs[0], a.inputs[2]); fine = a.outputs[0]; matte = g.outputs[0]
    if e.get('emit') is not None:
        em = n.new('ShaderNodeEmission'); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; l.new(vc.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*[c / max(e['emit']) for c in e['emit']], 1); l.new(x.outputs[2], em.inputs[0]); em.inputs[1].default_value = max(e['emit']); e.get('map') and l.new(i_map, x.inputs[6]); em.name = 'EMIT'; lp = n.new('ShaderNodeLightPath'); ad = n.new('ShaderNodeMath'); ad.operation = 'MAXIMUM'; l.new(lp.outputs['Is Camera Ray'], ad.inputs[0]); l.new(lp.outputs['Is Glossy Ray'], ad.inputs[1]); blk = n.new('ShaderNodeBsdfDiffuse'); blk.inputs[0].default_value = (*e.get('color', [.5, .5, .5]), 1) if max(e.get('color', [1])) > .05 else (.4, .4, .4, 1); both = n.new('ShaderNodeAddShader'); l.new(em.outputs[0], both.inputs[0]); l.new(blk.outputs[0], both.inputs[1]); a = n.new('ShaderNodeMixShader'); l.new(ad.outputs[0], a.inputs[0]); l.new(blk.outputs[0], a.inputs[1]); l.new(both.outputs[0], a.inputs[2]); fine = matte = a.outputs[0]
    sw = n.new('ShaderNodeMixShader'); sw.name = 'SEEN'; sw.inputs[0].default_value = 0; l.new(matte, sw.inputs[1]); l.new(fine, sw.inputs[2]); last = sw.outputs[0]
    if alpha: g = n.new('ShaderNodeBsdfTransparent'); a = n.new('ShaderNodeMixShader'); st = n.new('ShaderNodeMath'); st.operation = 'GREATER_THAN'; st.inputs[1].default_value = .5; l.new(alpha, st.inputs[0]); l.new(st.outputs[0], a.inputs[0]); l.new(g.outputs[0], a.inputs[1]); l.new(last, a.inputs[2]); last = a.outputs[0]
    l.new(last, out.inputs[0]); MATS[name] = m; m['entry'] = json.dumps(e); return m


def seen(on):
    for m in MATS.values(): m.node_tree.nodes['SEEN'].inputs[0].default_value = float(on)


def body(name, pieces, table, matname=lambda m: m):
    """one Blender object of [(material, arrays)]"""
    names = sorted({m for m, _ in pieces}); D = merge([d for _, d in pieces]); me = bpy.data.meshes.new(name); nv, nt = len(D['v']), len(D['t']); me.vertices.add(nv); me.vertices.foreach_set('co', np.stack([D['v'][:, 0], -D['v'][:, 2], D['v'][:, 1]], 1).astype(np.float32).ravel()); me.loops.add(nt * 3); me.loops.foreach_set('vertex_index', D['t'].astype(np.int32).ravel()); me.polygons.add(nt); me.polygons.foreach_set('loop_start', np.arange(nt, dtype=np.int32) * 3); me.polygons.foreach_set('material_index', np.concatenate([np.full(len(d['t']), names.index(m), np.int32) for m, d in pieces]))
    me.polygons.foreach_set('use_smooth', np.ones(nt, bool)); me.update(calc_edges=True); k = D['t'].ravel()
    for u, key in (('UV0', 'uv'), ('LM', 'lm')):
        if key in D: x = me.uv_layers.new(name=u); x.data.foreach_set('uv', D[key][k].astype(np.float32).ravel())
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([D['c'], np.ones((nv, 1))], 1).astype(np.float32).ravel()); me.normals_split_custom_set_from_vertices(np.stack([D['n'][:, 0], -D['n'][:, 2], D['n'][:, 1]], 1).tolist())
    for m in names: me.materials.append(surface(m, table))
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o, D


def group(o, name):
    """o shines only when its group of lamps burns (None: always)"""
    if not name or not any(m.node_tree.nodes.get('EMIT') for m in o.data.materials): return
    for i, m in enumerate(o.data.materials):
        k = f'{m.name} {name}'; c = bpy.data.materials.get(k)
        if not c: c = m.copy(); c.name = k; MATS[k] = c; c['full'] = c.node_tree.nodes['EMIT'].inputs[1].default_value
        o.data.materials[i] = c
    o['glowof'] = name


# ── lamps ──
LAMPS = {}


def lamp(kind, layer, at, to=None, down=False, power=1.0, color=(1, 1, 1), size=(.1, .1), spread=180, angle=60, blend=.5, radius=.03, **k):
    """power: what a white wall one metre in front of it shows (area lamps: about; point and spot: exactly), so that lamps can be thought of in the units of the picture"""
    T = {'area': 'AREA', 'point': 'POINT', 'spot': 'SPOT'}[kind]; L = bpy.data.lights.new(kind, T); L.color = [float(c) for c in color]
    if T == 'AREA': L.shape = 'RECTANGLE'; L.size, L.size_y = size; L.spread = math.radians(spread); L.energy = power * math.pi * math.pi
    else: L.shadow_soft_size = radius; L.energy = power * 4 * math.pi * math.pi
    if T == 'SPOT': L.spot_size = math.radians(angle); L.spot_blend = blend
    o = bpy.data.objects.new(kind, L); sc.collection.objects.link(o); o.location = B(at); d = Vector(B(to if to is not None else (0, -1, 0))) if to is not None or down or True else None
    if T != 'POINT': o.rotation_euler = d.to_track_quat('-Z', 'Y' if abs(d.z) < .9 else 'X').to_euler()
    if 'roll' in k: o.rotation_euler.rotate_axis('Z', math.radians(k['roll']))
    o.visible_camera = o.visible_glossy = False; LAMPS.setdefault(layer, []).append(o)


def switch(layer, shares=None):
    """one group of lamps alone, or with shares {layer: share} several together; the lit panes and tubes go with them"""
    on = shares or {layer: 1.0}
    for g, os_ in LAMPS.items():
        for o in os_:
            o.hide_render = on.get(g, 0) <= 0
            if 'full' not in o.data: o.data['full'] = o.data.energy
            o.data.energy = o.data['full'] * on.get(g, 0)
    for o in sc.objects:
        if o.get('glowof') is not None:
            for m in o.data.materials: m.node_tree.nodes['EMIT'].inputs[1].default_value = m['full'] * on.get(o['glowof'], 0)


# ── sun, sky and town ──
OUT = {}


def outside(place, bearing):
    """the world of a room out of doors, or behind windows: place = whose ring of pictures stands round it"""
    W = sc.world; t = W.node_tree; n = t.nodes; l = t.links; bg = n['Background']; W.cycles.sampling_method = 'MANUAL'; W.cycles.sample_map_resolution = 1024
    sk = n.new('ShaderNodeTexSky'); exec(open(lighting.SKYLINE + '/skyset.py').read(), {}, ns := {}); ns['skyset'](sk)
    wb = n.new('ShaderNodeVectorMath'); wb.operation = 'MULTIPLY'; l.new(sk.outputs[0], wb.inputs[0]); wb.inputs[1].default_value = [float(x) for x in lighting.LOOK.WB]; lum = n.new('ShaderNodeVectorMath'); lum.operation = 'DOT_PRODUCT'; l.new(wb.outputs[0], lum.inputs[0]); lum.inputs[1].default_value = (.2126, .7152, .0722); gr = n.new('ShaderNodeVectorMath'); gr.operation = 'SCALE'; gr.inputs[0].default_value = lighting.LOOK.SHADE; l.new(lum.outputs['Value'], gr.inputs['Scale'])
    sh = n.new('ShaderNodeMix'); sh.data_type = 'RGBA'; l.new(wb.outputs[0], sh.inputs[6]); l.new(gr.outputs[0], sh.inputs[7]); ev = n.new('ShaderNodeVectorMath'); ev.operation = 'SCALE'; l.new(sh.outputs[2], ev.inputs[0])
    tc = n.new('ShaderNodeTexCoord'); im = n.new('ShaderNodeTexImage'); im = n.new('ShaderNodeTexEnvironment'); l.new(tc.outputs['Generated'], im.inputs[0]); cv = n.new('ShaderNodeTexEnvironment'); l.new(tc.outputs['Generated'], cv.inputs[0]); ni = n.new('ShaderNodeVectorMath'); ni.operation = 'ADD'; l.new(ev.outputs[0], ni.inputs[0]); mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; l.new(cv.outputs[0], mx.inputs[0]); l.new(ni.outputs[0], mx.inputs[6]); l.new(im.outputs[0], mx.inputs[7]); l.new(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = 1
    S = bpy.data.lights.new('sun', 'SUN'); S.angle = .0095; so = bpy.data.objects.new('sun', S); sc.collection.objects.link(so); so.hide_render = True; OUT.update(place=place, bearing=bearing, sky=sk, shade=sh, ev=ev, im=im, cv=cv, night=ni, bg=bg, sun=so)


def env(a, name):
    h, w = a.shape[:2]; u = (np.arange(w) + .5) / w; b = ((u - .5) * 360 + OUT['bearing'] + 90 + 180) % 360 / 360; a = a[:, (b * w).astype(int) % w]; i = bpy.data.images.get(name)
    if i: bpy.data.images.remove(i)
    i = bpy.data.images.new(name, w, h, float_buffer=True, alpha=False); i.colorspace_settings.name = 'Non-Color'; px = np.ones((h, w, 4), np.float32); px[..., :3] = a if a.ndim == 3 else a[..., None]; i.pixels.foreach_set(px[::-1].ravel()); i.update(); return i


def town(layer, sun=True, gain=1.0):
    """light of one of the city's layers on the set: a daylight with its sun, or a group of the town's lamps. R.world['low'] = {layer: (azimuth, height, share)} lets a low sun that the town would hide in through a gap; R.world['fill'] = {layer: factor} brightens sky and town, not the sun. -> the sun (direction in game axes, colour) or None"""
    L, a = lighting.around(OUT['place'], layer); more = OUT.get('fill', {}).get(layer, 1); OUT['im'].image = env(L * gain * more, 'town'); OUT['cv'].image = env(a, 'cover'); s = OUT['sun']; s.hide_render = True; OUT['bg'].inputs[1].default_value = 1; NL = OUT['night'].inputs[1]
    if not layer.startswith('day_'): OUT['ev'].inputs['Scale'].default_value = 0; NL.default_value = (0, 0, 0); return None
    h = lighting.hour(layer[4:]); OUT['sky'].sun_elevation = math.radians(max(h['el'], -14)); OUT['sky'].sun_rotation = math.radians(h['az'] - OUT['bearing']); OUT['shade'].inputs[0].default_value = 1 - h['shade']; OUT['ev'].inputs['Scale'].default_value = h['ev'] * h['fill'] * gain * more; k = lighting.LOOK; NL.default_value = [float(x) * h['night'] * gain for x in (k.NIGHT_TOP * .8 + k.NIGHT_LOW * .28)]
    if h['sun'] is None: return None
    rgb, az, el = h['sun']; free = lighting.sunlit(OUT['place'], el, az) if el < 40 else 1.0; az, el, free = OUT.get('low', {}).get(layer, (az, el, free))
    if free <= .02: return None
    rgb = np.array(rgb) * free * gain; e = float(rgb.max()); s.data.energy = e; s.data.color = [float(x) for x in rgb / e]; d = lighting.aim(az, el, OUT['bearing']); s.rotation_euler = Vector(B(d)).to_track_quat('Z', 'Y').to_euler(); s.hide_render = not sun; return d, (rgb / math.pi).tolist()


def indoors(): OUT and (OUT['bg'].inputs.__getitem__(1).__setattr__('default_value', 0), setattr(OUT['sun'], 'hide_render', True)); not OUT and sc.world.node_tree.nodes['Background'].inputs[1].__setattr__('default_value', 0)


# ── baking ──
def bake_target(o, w, h):
    old = bpy.data.images.get('bake'); old and bpy.data.images.remove(old); i = bpy.data.images.new('bake', w, h, float_buffer=True, alpha=True); i.colorspace_settings.name = 'Non-Color'
    for m in o.data.materials: n = m.node_tree.nodes.get('BAKE') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = i; m.node_tree.nodes.active = n
    o.data.uv_layers.active = o.data.uv_layers['LM']; return i


def pixels(i): a = np.empty(i.size[0] * i.size[1] * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(i.size[1], i.size[0], 4)


def bake(o, img, kind='DIFFUSE', parts={'DIRECT', 'INDIRECT'}, spp=64):
    """rows from the bottom, as Blender keeps them"""
    for x in sc.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; sc.cycles.samples = spp; img.generated_color = (0, 0, 0, 0); img.pixels.foreach_set(np.zeros(img.size[0] * img.size[1] * 4, np.float32))
    bpy.ops.object.bake(type=kind, pass_filter=parts if kind == 'DIFFUSE' else set(), margin=0, use_clear=True, target='IMAGE_TEXTURES'); return pixels(img)


def denoise(a, mask):
    import pyoidn
    from roomkit import ROOT
    b = fill(a, mask); return pyoidn.denoise(np.ascontiguousarray(b.astype(np.float32)), hdr=True, filter_type='RTLightmap')


def fill(a, mask, far=True):
    """empty places take the light of their neighbours, near ones exactly, distant ones from ever coarser pictures"""
    import cv2
    m = mask.astype(np.float32); lv = [(a * m[..., None], m)]
    while min(lv[-1][1].shape) > 2: x, y = lv[-1]; lv.append((cv2.resize(x, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.resize(y, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)))
    c = lv[-1][0] / np.maximum(lv[-1][1], 1e-6)[..., None]
    for x, y in lv[-2::-1]: c = cv2.resize(c, (y.shape[1], y.shape[0]), interpolation=cv2.INTER_LINEAR); k = np.clip(y * 4, 0, 1)[..., None]; c = c * (1 - k) + x / np.maximum(y, 1e-6)[..., None] * k
    out = np.where(mask[..., None], a, c); return out


def backs(on):
    """for one bake every surface is black in front and shines at the back: how much of that a place sees tells whether it lies inside something"""
    for m in MATS.values():
        t = m.node_tree; n = t.nodes; out = next(x for x in n if x.type == 'OUTPUT_MATERIAL'); e = json.loads(m['entry'])
        if on:
            m['was'] = 1; k = n.new('ShaderNodeOutputMaterial'); k.name = 'BACKS'; g = n.new('ShaderNodeNewGeometry'); g.name = 'BACKS1'; em = n.new('ShaderNodeEmission'); em.name = 'BACKS2'; em.inputs[1].default_value = 1; d = n.new('ShaderNodeBsdfDiffuse'); d.name = 'BACKS3'; a = n.new('ShaderNodeMixShader'); a.name = 'BACKS4'; t.links.new(d.outputs[0], a.inputs[1])
            if not (e.get('double') or e.get('alpha') or e.get('glass')): t.links.new(g.outputs['Backfacing'], a.inputs[0]); t.links.new(em.outputs[0], a.inputs[2])
            else: a.inputs[0].default_value = 0
            t.links.new(a.outputs[0], k.inputs[0]); k.is_active_output = True
        else:
            for x in [x for x in n if x.name.startswith('BACKS')]: n.remove(x)
            next(x for x in n if x.type == 'OUTPUT_MATERIAL').is_active_output = True


def portal(at_, to, w, h):
    """a way in for the light of the sky: Cycles looks for it there"""
    L = bpy.data.lights.new('portal', 'AREA'); L.shape = 'RECTANGLE'; L.size = w; L.size_y = h; L.cycles.is_portal = True; o = bpy.data.objects.new('portal', L); sc.collection.objects.link(o); o.location = B(at_); o.rotation_euler = Vector(B(to)).to_track_quat('-Z', 'Y').to_euler()


def balls(points):
    """a white ball of 42 corners, one centimetre wide, at each point"""
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.005); v = np.array([x.co for x in bm.verts]); f = np.array([[x.index for x in q.verts] for q in bm.faces]); bm.free(); nor = v / np.linalg.norm(v, axis=1)[:, None]; N = len(points); P = np.array([B(p) for p in points]); V = (P[:, None] + v[None]).reshape(-1, 3); F = (f[None] + np.arange(N)[:, None, None] * len(v)).reshape(-1, 3); me = bpy.data.meshes.new('balls'); me.from_pydata(V.tolist(), [], F.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.color_attributes.new('L', 'FLOAT_COLOR', 'POINT'); m = bpy.data.materials.new('ball'); m.use_nodes = True; m.node_tree.nodes.clear(); o = m.node_tree.nodes.new('ShaderNodeOutputMaterial'); d = m.node_tree.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (1, 1, 1, 1); m.node_tree.links.new(d.outputs[0], o.inputs[0]); me.materials.append(m); ob = bpy.data.objects.new('balls', me); sc.collection.objects.link(ob)
    for k in ('camera', 'diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(ob, 'visible_' + k, False)
    return ob, np.stack([nor[:, 0], nor[:, 2], -nor[:, 1]], 1)      # their normals in game axes


def bake_balls(ob, parts, spp):
    for x in sc.objects: x.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob; ob.data.color_attributes.active_color = ob.data.color_attributes['L']; sc.cycles.samples = spp; bpy.ops.object.bake(type='DIFFUSE', pass_filter=parts, margin=0, use_clear=True, target='VERTEX_COLORS'); a = np.empty(len(ob.data.vertices) * 4, np.float32); ob.data.color_attributes['L'].data.foreach_get('color', a); return a.reshape(-1, 42, 4)[..., :3]


# ── test pictures ──
def shot(path, eye, to, fov=46, w=1280, h=720, spp=48):
    import cv2
    cam = bpy.data.cameras.get('c') or bpy.data.cameras.new('c'); o = bpy.data.objects.get('c')
    if not o: o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o)
    sc.camera = o; o.location = B(eye); o.rotation_euler = (Vector(B(to)) - Vector(B(eye))).to_track_quat('-Z', 'Y').to_euler(); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(fov); cam.clip_start = float(os.environ.get('CLIP', '.05')); cam.clip_end = 5000; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100; c = sc.cycles; c.samples = spp; c.use_denoising = True; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; seen(1)
    im = sc.render.image_settings; im.media_type = 'IMAGE'; im.file_format = 'OPEN_EXR'; im.color_depth = '16'; f = path.rsplit('.', 1)[0] + '.exr'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); import OpenEXR; ch = OpenEXR.File(f).parts[0].channels; a = (ch.get('RGB') or ch.get('RGBA')).pixels[..., :3].astype(np.float32); os.remove(f); np.save(path.rsplit('.', 1)[0] + '.npy', a.astype(np.float16)); out = lighting.LOOK.tone(a); from PIL import Image; Image.fromarray((out * 255 + .5).astype(np.uint8)).save(path, quality=93); seen(0); c.use_denoising = False; log('picture', path)
