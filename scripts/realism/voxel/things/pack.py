"""Writes the voxel things: python pack.py [NAME… | MODULE.]      (nothing named: all)
  docs/assets/world/things/NAME.vox and NAME_lo.vox      for the game (docs/js/gfx/voxel/things.js); what stays sharp (glass, screens, letters) stands in NAME_lo.vox alone, which is always read, see `keen`
  docs/assets/people/held.vox                            what people carry, all in one: parts NAME and NAME_lo, `keen` by name (docs/js/gfx/voxel/held.js)
  docs/assets/world/things/list.json                     size, cube, counts
  $CUBES/NAME.glb                                        the same as plain meshes, for shadows and bounce when a room is baked (LIB of ../../world)
"""
import json, math, os, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/..']
import vkit, voxfile
from vkit import REG, STUFFS

ROOT = os.path.abspath(HERE + '/../../../..'); TO = ROOT + '/docs/assets/world/things'; LIB = os.environ.get('CUBES', '')
TILT = {'gold': .55, 'steel': .35, 'chrome': .15, 'marble': .02, 'leaf': .5, 'petal': .3, 'lacquer': .03, 'velvet': .25}
BAKED = {'gold': 'p_metal', 'steel': 'p_metal', 'chrome': 'p_chrome', 'glow': 'p_glow', 'soft': 'p_soft'}      # plain materials that stand for ours when light is baked
MEAN = {'p_metal': .93, 'p_chrome': .93}

MANY = 8000      # rectangles of a level from which on its dark has eight steps


def palette(v, P=None):
    P = P or voxfile.Palette(); ids = np.zeros(256, np.uint16)
    for i, t in enumerate(v.tones[1:], 1): s = STUFFS[t['stuff']]; ids[i] = P.tone(tuple(t['rgb']), P.stuff(rough=s['rough'], metal=s.get('metal', 0), glow=s.get('glow', 0), coat=s.get('coat', 0), vary=s.get('vary', .05), tilt=TILT.get(t['stuff'], 0), **({'dye': 1} if t['dye'] else {})))
    return P, ids


def level(v, name, ground, P=None):
    P, ids = palette(v, P); g = np.pad(ids[v.a], 1); size = max(v.a.shape) * v.h; p = voxfile.part(name, g, P, v.h, (v.lo - 1) * v.h, hollow=True, ground=ground, reach=min(.7, max(.12, size * .35)))
    if len(p['rects']) >= MANY: p['dark'] = p['dark'] // 2 * 2 + 1      # leaves and blossoms: no two cubes side by side are alike, eight steps of dark look like sixteen and take a third less room
    return P, p


def leaf(unit, p, q, c, i, t=None):
    """one mesh of sharp parts as five columns: triangles (corners stand in the order in which they are first used, so each is named by how far it lies behind the next new one),
    places, normals, colours, places in the picture; each of these x by x, then y by y …, as differences to the corner before (normals as they are)"""
    i = np.asarray(i).ravel(); _, first = np.unique(i, return_index=True); order = i[np.sort(first)]; new = np.zeros(len(p), np.int64); new[order] = np.arange(len(order)); i = new[i]; assert len(order) < 65536
    step = lambda a: np.diff(np.asarray(a)[order].astype(np.int64), axis=0, prepend=0).T.ravel(); way = lambda a: voxfile.varints(voxfile.way(step(a)))
    return dict(unit=unit, n=len(order), columns=[voxfile.varints(np.r_[0, np.maximum.accumulate(i)[:-1] + 1] - i), way(p), (np.asarray(q)[order].T.ravel() & 255).astype(np.uint8).tobytes(), (step(c) & 255).astype(np.uint8).tobytes(), b'' if t is None else way(t)])


def keen(g):
    """the sharp parts by material: places in quarters of a millimetre (or coarser, `unit`), normals, colours (sRGB, opacity) and places in the picture (0..1), see leaf()"""
    import kit
    if g is None or not g.parts: return None
    V, F, M, A, C, U = kit.gather(g); N = kit.corner_normals(g, V, F, M, A); L = np.array([len(f) for f in F]); st = np.r_[0, np.cumsum(L)[:-1]]; lv = np.concatenate([np.array(f) for f in F]); out = {}
    for m in np.unique(M):
        nm = kit.NAMES[m]; T = np.array([(st[f], st[f] + j, st[f] + j + 1) for f in np.flatnonzero(M == m) for j in range(1, L[f] - 1)]); p = V[lv] @ vkit.SWAP.T; n = N @ vkit.SWAP.T; unit = .00025 if np.abs(p).max() < 8 else .001; uv = np.stack([U[:, 0], 1 - U[:, 1]], 1); c = np.concatenate([np.array(voxfile.coded(C[:, :3])), C[:, 3:] * 255], 1)
        if kit.MATS[nm]['tex'] is None: uv = uv * 0
        k = np.concatenate([np.round(p / unit), np.round(n * 127), np.round(uv.clip(0, 1) * 65535), np.round(c)], 1).astype(np.int64)[T.ravel()]; u, inv = np.unique(k, axis=0, return_inverse=True); out[nm] = leaf(unit, u[:, :3], u[:, 3:6], u[:, 8:12], inv.ravel(), u[:, 6:8] if kit.MATS[nm]['tex'] else None)
    return out


def plain(v, parts, P):
    """meshes by material for a bake"""
    c, _, _ = voxfile.corners(parts); r = parts['rects']; t = parts['tones'].copy(); many = t < 0
    if many.any(): L = np.cumsum(np.r_[0, (r[many, 4] * r[many, 5])]); t[many] = [np.bincount(parts['mosaic'][a:b]).argmax() for a, b in zip(L[:-1], L[1:])]
    st = np.array([{v2: k for k, v2 in {n: P.stuffs.index({**voxfile.STUFF, **dict(rough=s['rough'], metal=s.get('metal', 0), glow=s.get('glow', 0), coat=s.get('coat', 0), vary=s.get('vary', .05), tilt=TILT.get(n, 0))}) if {**voxfile.STUFF, **dict(rough=s['rough'], metal=s.get('metal', 0), glow=s.get('glow', 0), coat=s.get('coat', 0), vary=s.get('vary', .05), tilt=TILT.get(n, 0))} in P.stuffs else -1 for n, s in STUFFS.items()}.items()}.get(P.tones[i][3], 'matt') for i in t]); mat = np.array([BAKED.get(s, 'p_plain') for s in st]); col = np.array([voxfile.linear(P.tones[i][:3]) for i in t]); out = {}
    for m in np.unique(mat):
        k = np.flatnonzero(mat == m); n = len(k); q = c[k].reshape(-1, 3); nor = np.repeat(voxfile.NORMAL[r[k, 0]], 4, 0); a = np.repeat(r[k, 0] >> 1, 4); uv = np.where((a == 0)[:, None], q[:, [2, 1]], np.where((a == 1)[:, None], q[:, [0, 2]], q[:, [0, 1]])); i = np.arange(n)[:, None] * 4; out[m] = dict(v=q, n=nor, uv=uv, c=np.repeat(col[k] / MEAN.get(m, 1), 4, 0).clip(0, 1), t=np.concatenate([i + (0, 1, 2), i + (0, 2, 3)], 0))
    return out


def glb(path, name, levels, g):
    import struct, kit
    J = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0, 1])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[{}]); B = bytearray(); mats = {}
    def acc(a, ty, ct): J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=a.nbytes)); B.extend(a.tobytes()); B.extend(b'\0' * (-len(B) % 4)); J['accessors'].append(dict(bufferView=len(J['bufferViews']) - 1, componentType=ct, count=len(a), type=ty)); return len(J['accessors']) - 1
    sharp = {}
    if g is not None and g.parts:
        V, F, M, A, C, U = kit.gather(g); N = kit.corner_normals(g, V, F, M, A); L = np.array([len(f) for f in F]); st = np.r_[0, np.cumsum(L)[:-1]]; lv = np.concatenate([np.array(f) for f in F])
        for m in np.unique(M): T = np.array([(st[f], st[f] + j, st[f] + j + 1) for f in np.flatnonzero(M == m) for j in range(1, L[f] - 1)]).ravel(); sharp[kit.NAMES[m]] = dict(v=(V[lv] @ vkit.SWAP.T)[T], n=(N @ vkit.SWAP.T)[T], uv=np.stack([U[:, 0], 1 - U[:, 1]], 1)[T], c=C[T], t=np.arange(len(T)).reshape(-1, 3))
    for i, ms in enumerate(levels):
        pr = []
        for m, d in [*ms.items(), *sharp.items()]:      # cubes and sharp parts may be of the same material: both are written
            if m not in mats: mats[m] = len(mats); J['materials'].append(dict(name=m))
            uv = d['uv'] if d is sharp.get(m) else np.stack([d['uv'][:, 0], -d['uv'][:, 1]], 1); f = lambda a: np.ascontiguousarray(a, np.float32); pr.append(dict(attributes=dict(POSITION=acc(f(d['v']), 'VEC3', 5126), NORMAL=acc(f(d['n']), 'VEC3', 5126), TEXCOORD_0=acc(f(uv), 'VEC2', 5126), COLOR_0=acc(f(d['c']), 'VEC4' if d['c'].shape[1] == 4 else 'VEC3', 5126)), indices=acc(d['t'].ravel().astype(np.uint32), 'SCALAR', 5125), material=mats[m]))
        J['meshes'].append(dict(primitives=pr)); J['nodes'].append(dict(name=name + ('_lo' if i else ''), mesh=i))
    J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x4E4942) + B)


def leanest(v, r):
    """a thing that says lean=2 is drawn once more, in cubes twice as large and with v.lean set: it leaves out by itself what nobody sees from afar"""
    x = vkit.V(v.h * r['lean'], r['seed']); x.lean = True; x.tones, x.names = v.tones, v.names; r['fn'](x); x.tidy(2, False); x.bare(); return x.trim()


HEAVY = 2600      # triangles of a far level


def pack(name):
    r = REG[name]; v = vkit.make(name); ground = None if r['hang'] else 0
    lo = r.get('lo', v.h * 2)      # cube of the far level, where near ones are not half as large
    if r.get('far') == 'draw': f = vkit.V(lo, r['seed']); f.tones, f.names = v.tones, v.names; r['fn'](f); f.tidy(2); f.trim()
    else: f = v.half(); f.tidy(2, False); f.bare(); f.trim()
    P, a = level(v, 'cubes', ground); Q, b = level(f, 'cubes', ground); sharp = keen(v._g); far = [b]
    if len(b['rects']) * 2 > HEAVY or r.get('third'):      # leaves and flowers: a third level, for phones, mirrors and the far end of a hall; third=1: small things that hang about in dozens
        if r.get('lean'): x = leanest(v, r)
        elif r.get('far') == 'draw': x = vkit.V(lo * (2 if v.h < .02 else 1.5), r['seed']); x.tones, x.names = v.tones, v.names; r['fn'](x); x.tidy(2); x.trim()
        else: x = f.half(); x.tidy(2, False); x.bare(); x.trim()
        far.append(level(x, 'less', ground, Q)[1])
    n = [voxfile.write(f'{TO}/{name}.vox', P, [a]), voxfile.write(f'{TO}/{name}_lo.vox', Q, far, **({'keen': sharp} if sharp else {}))]
    LIB and glb(f'{LIB}/{name}.glb', name, [plain(v, a, P), plain(f, b, Q)], v._g); lo = v.lo * v.h; hi = lo + np.array(v.a.shape) * v.h; return dict(cube=v.h, min=[round(float(x), 4) for x in lo], max=[round(float(x), 4) for x in hi], rects=[len(a['rects']), *(len(k['rects']) for k in far)], bytes=n, **({'dye': 1} if any(t['dye'] for t in v.tones[1:]) else {}), **({'hang': 1} if r['hang'] else {}))


def pack_held():
    P = voxfile.Palette(); parts = []; sharp = {}
    for n, r in REG.items():
        if not r.get('held'): continue
        v = vkit.make(n); f = v.half(); f.tidy(2, False); f.bare(); f.trim(); g = None if r['hang'] else 0; k = keen(v._g); parts += [level(v, r['held'], g, P)[1], level(f, r['held'] + '_lo', g, P)[1]]
        if k: sharp[r['held']] = k
    return voxfile.write(ROOT + '/docs/assets/people/held.vox', P, parts, keen=sharp), len(parts) // 2


if __name__ == '__main__':
    vkit.modules(); os.makedirs(TO, exist_ok=True); LIB and os.makedirs(LIB, exist_ok=True); names = [k for n in sys.argv[1:] for k in ([k for k, r in REG.items() if r['fn'].__module__ == 'vox_' + n[:-1]] if n.endswith('.') else [n])] or list(REG); t0 = time.time(); held = [n for n in names if REG[n].get('held')]; names = [n for n in names if n not in held]
    if held: print('held.vox: %d KB, %d things' % (pack_held()[0] // 1024, len(held)))
    for n in names:
        d = pack(n); f = TO + '/list.json'; L = json.load(open(f)) if os.path.exists(f) else {}; L[n] = d; json.dump(dict(sorted(L.items())), open(f, 'w'), separators=(',', ':')); print(f"{n:24s} {d['rects'][0] * 2:7d} / {d['rects'][1] * 2:6d} triangles  {d['bytes'][0] / 1024:6.1f} / {d['bytes'][1] / 1024:5.1f} KB  {time.time() - t0:.0f} s", flush=True)
    L = json.load(open(TO + '/list.json')); print(len(L), 'things', sum(sum(d['bytes']) for d in L.values()) // 1024, 'KB')
