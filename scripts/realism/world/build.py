"""python build.py ROOM COMMAND…      (Blender as a Python module, see README.md)

  look [view…]     quick pictures of the room into WORK/ROOM/look_VIEW.jpg      LAYER=day_noon SPP=32 W=1280 H=720 FLIP=1 (backs of faces in red)
  lay              the meshes and the lightmap layout only, with counts
  bake [layer…]    lightmaps and light in the air, layer by layer; finished ones in WORK/ROOM/bake are kept (REDO=1 bakes them again)
  pack             writes docs/assets/world/ROOM/ from what is baked
Environment: WORK (folder for unfinished things), THREADS, SPP.
"""
import tempfile, glob, importlib, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('WORK', os.path.join(tempfile.gettempdir(), 'world')); sys.path[:0] = [HERE + '/../voxel/rooms', HERE, HERE + '/rooms', HERE + '/../voxel'] + [p for p in (os.environ.get('LIBS', ''), os.environ.get('ROOMS', '')) if p]
import numpy as np, bpy
import shapes, stage, roomkit
from roomkit import Room, layout, log, WORLD
E_ = os.environ.get; shapes.letters.folder = E_('FONTS', HERE + '/fonts')


def table():
    """materials.json, and what the library of things has that is not in there yet"""
    T = json.load(open(WORLD + '/materials.json')); f = E_('MATERIALS', E_('LIB', '') + '/materials.json')
    if os.path.exists(f): T = {**{k: {**v, 'folder': v.get('folder', E_('LIB', '') + '/tex/')} for k, v in json.load(open(f)).items()}, **T}
    return T


def lights(R):
    for l in R.lamps: l = dict(l); stage.lamp(l.pop('kind'), l.pop('layer'), **l)
    if R.world: stage.outside(R.world['place'], R.world['bearing']); stage.OUT.update(low=R.world.get('low', {}), fill=R.world.get('fill', {})); [stage.portal(*p) for p in R.world.get('portals', ())]


def prepare(name):
    stage.start(int(E_('THREADS', '3'))); R = Room(name); importlib.import_module(name).build(R); T = {**table(), **R.extra.get('materials', {})}; log('built', name); R.missing and log('not in the library yet:', *sorted(R.missing)); return R, T


def show(layer, R):
    """switches on what burns in one layer, or with '+' in several"""
    names = layer.split('+'); stage.switch(None, {n: 1.0 for n in names}); day = [n for n in names if n.startswith('day_') or n in ('lamp_windows', 'lamp_floods', 'lamp_signs', 'lamp_streets')]
    if R.world and day: return stage.town(day[0], gain=R.world.get('gain', 1.0))
    stage.indoors()


def look(R, T, views):
    pieces = {}; os.makedirs(f'{WORK}/{R.name}', exist_ok=True)
    from shapes import join
    for (m, atlas, fl), gs in R.parts.items():
        d = roomkit.flatten(join([g for g, _ in gs])); d is not None and pieces.setdefault((m, dict(fl).get('lamp')), []).append(d)
    for n, x, y, z, r, s, _ in R.puts:
        for m, g in R.protos[n]['mats'].items(): d = R.protos[n].setdefault('flat', {}); m in d or d.update({m: roomkit.arrays(g)}); d[m] is not None and pieces.setdefault((m, R.protos[n]['flags'].get('lamp')), []).append(roomkit.turned(d[m], x, y, z, r, s))
    tris = sum(len(d['t']) for ds in pieces.values() for d in ds); log(f'{tris} triangles')
    if R.hall: import room; [pieces.setdefault((m, 'cubes'), []).append(d) for m, d in room.shown(R, f'{WORK}/{R.name}', T)]
    for (m, group), ds in pieces.items():
        if T.get(m, {}).get('air'): continue
        o, _ = stage.body(m, [(m, d) for d in ds], T); stage.group(o, None if group == 'cubes' else group)
    if E_('FLIP'):
        for m in stage.MATS.values():
            if m.name in ('glass', 'city_glass'): continue
            t = m.node_tree; n = t.nodes; out = n['Material Output']; old = out.inputs[0].links[0].from_socket; g = n.new('ShaderNodeNewGeometry'); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, 0, .1, 1); e.inputs[1].default_value = 3; a = n.new('ShaderNodeMixShader'); lp = n.new('ShaderNodeLightPath'); mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; t.links.new(g.outputs['Backfacing'], mu.inputs[0]); t.links.new(lp.outputs['Is Camera Ray'], mu.inputs[1]); t.links.new(mu.outputs[0], a.inputs[0]); t.links.new(old, a.inputs[1]); t.links.new(e.outputs[0], a.inputs[2]); t.links.new(a.outputs[0], out.inputs[0])
    lights(R); log('lit'); show(E_('LAYER', R.look if hasattr(R, 'look') else 'always'), R); os.makedirs(f'{WORK}/{R.name}', exist_ok=True)
    for v in views or R.views: eye, to, fov = R.views[v]; stage.shot(f'{WORK}/{R.name}/look_{v}.jpg', eye, to, fov, int(E_('W', '1280')), int(E_('H', '720')), int(E_('SPP', '32')))


if __name__ == '__main__':
    name, cmd, *rest = sys.argv[1:]
    if cmd == 'look': R, T = prepare(name); look(R, T, rest)
    if cmd == 'lay':
        R, T = prepare(name); draws, pieces = layout(R)
        for d in sorted(draws, key=lambda d: -len(d['d']['t']) * len(d.get('inst') or [1])): print(f"{d['key']:34} {len(d['d']['t']):7} x {len(d.get('inst') or [1]):3}  atlas {d['atlas']}")
        print(len(draws), 'draws', sum(len(d['d']['t']) * len(d.get('inst') or [1]) for d in draws), 'triangles')
    if cmd in ('bake', 'pack'): import bakery; getattr(bakery, cmd)(name, rest)
