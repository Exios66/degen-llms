"""Bakes a laid out room layer by layer and writes the files of the game. Used by build.py; what is done stays in WORK/ROOM/bake, so that a stop loses nothing."""
import hashlib, importlib, json, os, pickle, shutil, subprocess, sys, time
import numpy as np, bpy
from mathutils import Vector
import stage, roomkit, lighting, filter
from roomkit import layout, log, WORLD, ROOT
import build
E_ = os.environ.get
TOOLS = next((p for p in (E_('TOOLS', ''), os.path.join(roomkit.HERE, '..', 'tools'), os.path.join(roomkit.HERE, '..')) if p and os.path.exists(p + '/pack.py')), '')


def stamp(R):
    h = hashlib.sha1()
    for k, gs in R.parts.items():
        h.update(repr(k).encode())
        for g, d in gs: h.update(np.round(g.v, 4).tobytes()); h.update(str((len(g.f), d, np.round(np.array(g.c), 3).sum())).encode())
    for n, p in R.protos.items(): h.update(repr((n, p['dens'], p['atlas'], sorted(p['flags'].items()))).encode()); [h.update(np.round(g['v'] if isinstance(g, dict) else g.v, 4).tobytes() + str(np.round(np.asarray(g['c'] if isinstance(g, dict) else g.c).sum(), 1)).encode()) for g in p['mats'].values()]
    if R.hall: import room; h.update(room.stamp(R).encode())
    h.update(repr((R.puts, R.sizes, R.q, R.cell)).encode()); return h.hexdigest()


def lit(pieces):
    """what the light lies on: as long as that stays, the bake stays good, whatever small things and colours change"""
    h = hashlib.sha1(); [(h.update(m.encode()), h.update(np.round(d['v'], 3).astype(np.float32).tobytes()), h.update(np.round(d['lm'], 5).astype(np.float32).tobytes())) for a in sorted(pieces) for m, d in pieces[a]]; return h.hexdigest()


def arranged(R, packing=False):
    """the layout, from the last time if nothing has moved"""
    f = f'{WORK(R)}/layout.pkl'; s = stamp(R)
    if R.hall: import room; room.settle(R)
    if os.path.exists(f):
        d = pickle.load(open(f, 'rb'))
        if d['stamp'] == s: log('layout kept'); return d['draws'], d['pieces']
        draws, pieces = layout(R)
        if lit(pieces) == lit(d['pieces']): log('things have changed, not what carries the light: bake kept'); pickle.dump(dict(stamp=s, draws=draws, pieces=pieces), open(f, 'wb')); return draws, pieces
        if packing: log('THE ROOM HAS CHANGED SINCE THIS BAKE; packed as it was'); return d['draws'], d['pieces']
    shutil.rmtree(f'{WORK(R)}/bake', ignore_errors=True); draws, pieces = layout(R); pickle.dump(dict(stamp=s, draws=draws, pieces=pieces), open(f, 'wb')); return draws, pieces


def WORK(R): d = f'{build.WORK}/{R.name}'; os.makedirs(d, exist_ok=True); return d


def grid(R):
    """points for the light in the air: R.volume = (x0, z0, x1, z1, step, heights)"""
    x0, z0, x1, z1, st, ys = R.volume; nx = int(round((x1 - x0) / st)) + 1; nz = int(round((z1 - z0) / st)) + 1; sx, sz = (x1 - x0) / (nx - 1), (z1 - z0) / (nz - 1); return [(x0 + i * sx, y, z0 + k * sz) for y in ys for k in range(nz) for i in range(nx)], (nx, len(ys), nz), (sx, sz)


def bake(name, only):
    R, T = build.prepare(name); draws, pieces = arranged(R); R.hall and setattr(R.hall, 'grid', None); D = f'{WORK(R)}/bake'; os.makedirs(D, exist_ok=True); B = {}
    for atlas, ps in pieces.items(): B[atlas] = stage.body(f'atlas{atlas}', ps, T)[0]
    for i, w in enumerate(draws):
        if w['atlas'] >= 0 or T.get(w['mat'], {}).get('air') or w['flags'].get('shadeless'): continue      # beams in smoke are drawn, not baked; nor is what is hidden from somebody who stands near (shadeless), whose shade would lie there by itself
        d = w['d']; ps = [(w['mat'], roomkit.turned(d, *p[:5])) for p in w['inst']] if w.get('inst') else [(w['mat'], d)]; o, _ = stage.body(w['key'], ps, T); stage.group(o, w['flags'].get('lamp')); e = T.get(w['mat'], {}); o.visible_shadow = e.get('emit') is None
    build.lights(R); pts, count, step = grid(R); ball, normals = stage.balls(pts); np.save(D + '/normals.npy', normals); stage.seen(0); spp = int(E_('SPP', '32')); bounces = stage.sc.cycles.max_bounces; done = lambda f: os.path.exists(f) and not E_('REDO'); full = lambda a: R.sizes.get(a, (2048, 2048)); half = lambda a, k: tuple(v // k.get('less', 1) for v in full(a))
    if not done(D + '/inside.npy'):
        stage.backs(1); stage.indoors(); stage.switch('none'); stage.sc.cycles.max_bounces = 0
        for a, o in B.items(): x = stage.bake(o, stage.bake_target(o, *full(a)), parts={'DIRECT', 'INDIRECT'}, spp=12); np.savez_compressed(f'{D}/{a}.mask.npz', mask=x[..., 3] > .5, inside=x[..., 0] > .42); log(f'atlas {a}: {100 * (x[..., 3] > .5).mean():.0f} % used, {100 * ((x[..., 0] > .42) & (x[..., 3] > .5)).mean():.1f} % inside something')
        x = stage.bake_balls(ball, {'DIRECT', 'INDIRECT'}, 16); np.save(D + '/inside.npy', x[..., 0].mean(1) > .30); log(f'{int((x[..., 0].mean(1) > .30).sum())} of {len(pts)} points inside something'); stage.backs(0); stage.sc.cycles.max_bounces = bounces
    for layer in only or R.layers:
        k = R.layers.get(layer, {}); part = [a for a in B if not done(f'{D}/{a}.{layer}.npy')]
        if not part and done(f'{D}/air.{layer}.npz'): log('kept', layer); continue
        sun = build.show(layer, R); s = int(E_('SPP') or k.get('spp', spp))
        for a in part: t = time.time(); o = B[a]; x = stage.bake(o, stage.bake_target(o, *half(a, k)), spp=s)[..., :3]; np.save(f'{D}/{a}.{layer}.npy', x.astype(np.float16)); log(f'{layer} atlas {a}: {time.time() - t:.0f} s, mean {x[x.max(-1) > 0].mean() if x.max() > 0 else 0:.3f}')
        if layer.startswith('day_') and sun: air = stage.bake_balls(ball, {'INDIRECT'}, 48); stage.OUT['sun'].hide_render = True; air = air + stage.bake_balls(ball, {'DIRECT'}, 32); ball.hide_viewport = True; dg = bpy.context.evaluated_depsgraph_get(); see = [float(not blocked(dg, p, sun[0], T)) for p in pts]; ball.hide_viewport = False
        else: air = stage.bake_balls(ball, {'DIRECT', 'INDIRECT'}, 64); see = [1.0] * len(pts)
        np.savez(f'{D}/air.{layer}.npz', air=air, see=np.array(see, np.float32), sun=np.array(sun if sun else [], np.float64)); log('done', layer)


def blocked(dg, p, d, T):
    """whether something solid stands between a point and the sun; glass does not count"""
    q = Vector(stage.B(p)); v = Vector(stage.B(d))
    for _ in range(6):
        hit, at, _, f, o, _ = stage.sc.ray_cast(dg, q + v * .01, v)
        if not hit: return False
        e = T.get(o.data.materials[o.data.polygons[f].material_index].name.split(' ')[0], {})
        if not e.get('glass'): return True
        q = at
    return True


def pack(name, rest):
    sys.path.insert(0, TOOLS); import pack as P
    R, T = build.prepare(name); room = R.hall and importlib.import_module('room'); draws, pieces = arranged(R, True); D = f'{WORK(R)}/bake'; TO = f'{WORLD}/{name}'; F = f'{WORK(R)}/packed'; [(os.makedirs(q, exist_ok=True)) for q in (F, TO)]; [os.remove(f'{F}/{f}') for f in os.listdir(F)]      # made aside, so that the walk never meets half a room
    layers = [l for l in R.layers if all(os.path.exists(f'{D}/{a}.{l}.npy') for a in pieces) and os.path.exists(f'{D}/air.{l}.npz')]; missing = [l for l in R.layers if l not in layers]; missing and log('NOT BAKED YET:', *missing)
    raw = f'{WORK(R)}/raw.glb'; draws = [d for d in draws if not d.get('cubes')]; roomkit.write_glb(raw, draws, T); subprocess.run(['node', TOOLS + '/optimise.mjs', raw, F + '/room.glb'], check=True)
    J = dict(version=1, layers={}, atlases=[], probes=[dict(at=list(a), box=[list(lo), list(hi)]) for a, lo, hi in R.probes], signed=R.signed, keep=R.keep, **({'camera': R.camera} if R.camera else {}), **({'things': roomkit.placed(R)} if roomkit.placed(R) else {}), **R.extra); air = {}; see = {}
    for l in layers:
        z = np.load(f'{D}/air.{l}.npz'); air[l] = z['air']; J['layers'][l] = {k: v for k, v in R.layers[l].items() if k not in ('spp', 'less', 'gain')}; up = R.layers[l].get('gain', 1); air[l] = air[l] * up
        if len(z['sun']): see[l] = z['see']; J['layers'][l]['sun'] = dict(dir=[round(float(v), 4) for v in z['sun'][0]], color=[round(float(v), 4) for v in z['sun'][1] * up])
    P.save(F, J); size = 0
    for a in sorted(pieces):
        z = np.load(f'{D}/{a}.mask.npz'); good = z['mask'] & ~z['inside']; L = {}; maps = {}
        for l in layers:
            x = np.nan_to_num(np.load(f'{D}/{a}.{l}.npy').astype(np.float32)); h, w = x.shape[:2]; n = good.shape[0] // h
            if n not in maps: ok = good if n == 1 else good.reshape(h, n, w, n).mean((1, 3)) > .6; pos, nor, have = filter.places(pieces[a], w, h); ok = ok & have; maps[n] = (ok, filter.neighbours(pos, nor, ok), room.broad(R, w, h) & ok if R.hall and a == 0 else filter.wide(ok), pos, nor, have); log(f'atlas {a} {w}x{h}: {100 * maps[n][2].sum() / ok.sum():.0f} % in broad pieces')
            ok, near, big, pos, nor, have = maps[n]; c = filter.clean(x, ok, near, big, stage.denoise); c = filter.even(c, ok, pos, nor) if getattr(R, 'even', False) else c; c, ok = filter.low(c, ok, have, pos, nor, R.steps) if getattr(R, 'steps', 0) else (c, ok); c, ok = filter.clear(c, ok, have, pos, nor, R.under) if getattr(R, 'under', None) else (c, ok); L[l] = stage.fill(c, ok)[::-1] * R.layers[l].get('gain', 1)
        size += P.write_lightmaps(F, a, L, None, quality=getattr(R, 'webp', 90 if R.world and len(R.layers) > 6 else 86))
        if R.hall and a == 0: small = room.save(R, F, L, P)
    J = P.read(F); [J['atlases'][a].update(w=R.sizes.get(a, (2048, 2048))[0], h=R.sizes.get(a, (2048, 2048))[1]) for a in pieces]; R.hall and (J['atlases'][0].update(small=small), J.update(cubes=1)); P.save(F, J)      # layers may be smaller than the sheet they light
    pts, count, step = grid(R); x0, z0 = R.volume[0], R.volume[1]; ys = R.volume[5]; P.write_volume(F, (x0, ys[0], z0), (step[0], ys[1] - ys[0], step[1]), count, air, np.load(D + '/normals.npy'), see, inside=np.load(D + '/inside.npy'), ys=ys)
    [os.remove(f'{TO}/{f}') for f in os.listdir(TO) if not os.path.exists(f'{F}/{f}')]; [shutil.move(f'{F}/{f}', f'{TO}/{f}') for f in os.listdir(F)]; F = TO
    for f in sorted(os.listdir(F)): log(f'{os.path.getsize(F + "/" + f) // 1024:6} KB  {f}')
    n = sum(len(d['d']['t']) * len(d.get('inst') or [1]) for d in draws); log(f'{len(draws)} draws, {n} triangles')
