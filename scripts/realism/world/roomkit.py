"""A room from shapes to files: collects shapes by material, lays out the lightmaps, lights and bakes in Cycles, writes what the game reads.

A room script (rooms/NAME.py) defines build(R) and calls
    R.add("plaster", geo, tint=(…), dens=24, …)      walls and all that stands once
    R.proto("column", {"plaster": geo, "carved": geo}); R.put("column", x, z, r)      what stands several times: one mesh, a place of its own in the lightmap for each
    R.lamp("area", layer="always", …)                 light
See README.md here for the whole way and bake.py for the commands.
"""
import json, math, os, sys, time
import numpy as np
from shapes import Geo, join, at, V3

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../..'); WORLD = ROOT + '/docs/assets/world'
T0 = time.time(); log = lambda *a: print('%5.0fs' % (time.time() - T0), *a, flush=True)
FLAGS = ('hide', 'cut', 'mirror', 'fine', 'crisp', 'when', 'live', 'lamp', 'gives')


class Room:
    def __init__(self, name, cell=13.0, scale=1.0):
        self.name = name; self.cell = cell; self.q = scale; self.parts = {}; self.protos = {}; self.puts = []; self.lamps = []; self.probes = []; self.camera = None; self.layers = {}; self.volume = None; self.signed = []; self.keep = []; self.world = None; self.hidden = []; self.extra = {}; self.hall = None      # hall: a grid of cubes (../voxel/masonry.py), if the room is built of them
        self.missing = set(); self.views = {}; self.few = 24000; self.white = (1, 1, 1); self.sizes = {}      # atlas: (w, h)

    def add(self, mat, geo, tint=None, dens=24, atlas=0, **flags):
        """dens: texels a metre in the lightmap; 0 for what has none (glass, lamps). flags become extras of the mesh: hide, cut, mirror, fine, when, live, lamp"""
        if isinstance(geo, (list, tuple)): geo = join(geo)
        if not len(geo.f): return
        geo = geo.copy(); tint is not None and geo.tint(tint); self.parts.setdefault((mat, atlas if dens else -1, tuple(sorted(flags.items()))), []).append((geo, dens))

    def proto(self, name, mats, dens=32, atlas=0, **flags):
        self.protos[name] = dict(mats={m: (join(g) if isinstance(g, (list, tuple)) else g) for m, g in mats.items()}, dens=dens, atlas=atlas if dens else -1, flags=flags)

    def thing(self, name, model=None, lo=False, only=None, tint=None, swap=None, spare=(), **flags):
        """a model of the library of things (LIB/NAME.glb), lit by the light in the air; afterwards put(name, …) as often as wanted. tint: colour for the materials named in `only`; swap: {its material: another}; spare: materials whose parts phones do without (car seats, twigs under leaves)"""
        if name in self.protos: return
        ms = model_of(model or name, lo)
        if ms is None: self.missing.add(model or name); self.protos[name] = dict(mats={}, dens=0, atlas=-1, flags=flags); return
        ms = {(swap or {}).get(m, m): d for m, d in ms.items()}
        for m, d in ms.items(): tint is not None and (only is None or m in only) and d.update(c=np.clip(d['c'] * tint, 0, 1))
        for m in set((swap or {}).values()) & {'goldleaf', 'brass', 'bronze'}: c = ms[m]['c'] if m in ms else None; c is not None and ms[m].update(c=np.repeat((c[:, :1] / np.percentile(c[:, 0], 90)).clip(0, 1), 3, 1))      # these have their colour in the picture
        for m in [m for m in ms if m in ('p_metal', 'p_chrome')]:      # the library's brass is near to orange: it becomes the brass of the house, light and dark kept
            c = ms[m]['c']; warm = (c[:, 2] < .32 * c[:, 0]) & (c[:, 1] > .4 * c[:, 0]) & (c[:, 0] > .15); shade = (c[:, :1] / .5) ** .5
            if warm.all() and 'brass' not in ms: d = ms.pop(m); d['c'] = np.repeat(np.minimum(shade, 1), 3, 1); ms['brass'] = d
            else: ms[m]['c'] = np.where(warm[:, None], np.multiply((.72, .53, .25), shade).clip(0, .9), c)
        self.protos[name] = dict(mats=ms, dens=0, atlas=-1, flags=flags, thing=True, spare=tuple(spare), model=model or name, tint=None if tint is None else [round(float(c), 3) for c in tint])

    def petals(self, name, colours, seed=1):
        """gives the white blossoms of a thing colours of their own, one for each blossom; leaves stay as they are"""
        d = self.protos[name]['mats'].get('p_leaf')
        if d is None or d.get('petals'): return
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        n = len(d['v']); t = d['t']; _, part = connected_components(coo_matrix((np.ones(2 * len(t)), (np.r_[t[:, 0], t[:, 0]], np.r_[t[:, 1], t[:, 2]])), shape=(n, n)), directed=False); mid = np.array([np.bincount(part, d['uv'][:, k]) / np.bincount(part) for k in (0, 1)]).T[part]; white = (mid[:, 1] % 1 > .12) & (mid[:, 1] % 1 < .25) & (mid[:, 0] < .5)
        pick = np.random.default_rng(seed).integers(len(colours), size=part.max() + 1)[part]; c = d['c'].copy(); c[white] = c[white].mean(1, keepdims=True) ** .5 * np.array(colours)[pick][white]; d['c'] = c; d['petals'] = True

    def put(self, name, x, z, r=0, s=1, y=0, dens=None): self.puts.append((name, float(x), float(y), float(z), float(r), float(s), dens or self.protos[name]['dens']))
    def lamp(self, kind, layer='always', **k):
        """R.white = (r, g, b): the camera's white and exposure for the room's own lamps"""
        k['color'] = tuple(np.multiply(k.get('color', (1, 1, 1)), self.white)); self.lamps.append(dict(kind=kind, layer=layer, **k))


def model_of(name, lo=False):
    """reads LIB/NAME.glb (plain numbers, one node for each level, `_lo` for the low one) -> {material: arrays}"""
    import struct
    f = f"{os.environ.get('LIB', '')}/{name}.glb"
    if not os.path.exists(f): return None
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); blob = b[28 + n:]
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; w = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)[a['type']]; t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]; x = np.frombuffer(blob, t, a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w); return x.astype(np.float64) / (np.iinfo(t).max if a.get('normalized') else 1)
    node = next((q for q in J['nodes'] if q['name'] == name + ('_lo' if lo else '')), J['nodes'][0]); out = {}
    for p in J['meshes'][node['mesh']]['primitives']:
        A = p['attributes']; d = dict(v=acc(A['POSITION']), n=acc(A['NORMAL']), uv=acc(A['TEXCOORD_0']) * (1, -1), c=acc(A['COLOR_0'])[:, :3] if 'COLOR_0' in A else np.ones((J['accessors'][A['POSITION']]['count'], 3)), t=acc(p['indices']).astype(np.int64).reshape(-1, 3))
        if 'COLOR_0' in A and J['accessors'][A['COLOR_0']]['type'] == 'VEC4': d['a'] = acc(A['COLOR_0'])[:, 3:]
        if '_AO' in A: d['ao'] = acc(A['_AO'])[:, :1]
        name_ = J['materials'][p['material']]['name']; d = tidy(d); out[name_] = d if name_ not in out else {k: np.concatenate([out[name_][k], d[k] + (len(out[name_]['v']) if k == 't' else 0)]) for k in d if k in out[name_]}
    return out


# ── arrays the graphics card and Blender both take ──
def arrays(g): return g if isinstance(g, dict) else flatten(g)


def tidy(d):
    """without flat triangles and without corners that nothing uses: Blender falls over them"""
    t = d['t']; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; u, i = np.unique(t, return_inverse=True); return {**{k: v[u] for k, v in d.items() if k != 't'}, 't': i.reshape(-1, 3)}


def flatten(geo):
    """polygons to triangles with a normal, a texture place and a colour for every corner -> dict of arrays, corners shared where all agree"""
    import mathutils
    V = geo.v; tri = []; cid = []; fn = []; fuv = []; fc = []; fs = []; fl = []; fg = []; names = {}
    n = 0
    for k, p in enumerate(geo.f):
        P = V[list(p)]; nm = np.zeros(3)
        for i in range(len(p)): a = P[i]; b = P[(i + 1) % len(p)]; nm += np.cross(a, b)
        L = np.linalg.norm(nm)
        if L < 1e-10: continue
        nm /= L; uv = geo.uv[k] if geo.uv is not None else None
        if uv is None:
            ax = int(np.argmax(np.abs(nm) * (1, 1.02, 1.01))); uv = np.stack([P[:, 0], -P[:, 2]], 1) if ax == 1 else (np.stack([P[:, 0] * np.sign(nm[2]), P[:, 1]], 1) if ax == 2 else np.stack([-P[:, 2] * np.sign(nm[0]), P[:, 1]], 1))
        t = [(0, 1, 2)] if len(p) == 3 else ([(0, 1, 2), (0, 2, 3)] if len(p) == 4 and convex(P, nm) else mathutils.geometry.tessellate_polygon([[mathutils.Vector(q) for q in P]]))
        for q in t:
            q = list(q)
            if np.cross(P[q[1]] - P[q[0]], P[q[2]] - P[q[0]]) @ nm < 0: q = q[::-1]
            tri.append([n + i for i in q])
        for i, vi in enumerate(p): cid.append(vi); fn.append(nm * L); fuv.append(uv[i]); fc.append(geo.c[k]); fs.append(geo.s[k]); l = geo.l[k]; fl.append(l[1][i] if l else (0, 0)); fg.append(names.setdefault(l[0], len(names)) if l else -1)
        n += len(p)
    if not tri: return None
    cid = np.array(cid); fn = np.array(fn); fuv = np.array(fuv, np.float64); fc = np.array(fc, np.float64); fs = np.radians(np.array(fs)); tri = np.array(tri); fl = np.array(fl, np.float64); fg = np.array(fg); back = {v: k for k, v in names.items()}
    # weld by place, then round the edges that are blunter than the shape's own angle; faces count by their size
    key = np.round(V[cid] / 2e-5).astype(np.int64); _, w = np.unique(key, axis=0, return_inverse=True); w = w.ravel(); order = np.argsort(w, kind='stable'); u = fn / np.linalg.norm(fn, axis=1)[:, None]; nor = np.empty_like(u); st = np.flatnonzero(np.r_[True, np.diff(w[order]) > 0]); en = np.r_[st[1:], len(order)]
    for a, b in zip(st, en):
        ix = order[a:b]
        if b - a == 1: nor[ix] = u[ix]; continue
        U = u[ix]; ok = (U @ U.T) >= np.cos(np.minimum(fs[ix], fs[ix][:, None])) - 1e-6; s = ok.astype(float) @ fn[ix]; nor[ix] = s / (np.linalg.norm(s, axis=1)[:, None] + 1e-12)
    full = np.concatenate([np.round(V[cid] / 2e-5), np.round(nor * 400), np.round(fuv * 2e4), np.round(fc * 1000), np.round(fl * 1e3), fg[:, None]], 1).astype(np.int64); _, first, inv = np.unique(full, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); T = inv[tri]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    return tidy(dict(v=V[cid][first], n=nor[first], uv=fuv[first], c=fc[first], l=fl[first], g=np.array([-1 if q < 0 else code(back[q]) for q in fg[first]], np.int64), t=T))


NAMED = {}
code = lambda k: k if not isinstance(k, str) else NAMED.setdefault(k, 10 ** 9 + len(NAMED))      # sheets with a name are shared by several shapes
def convex(P, n): return all(np.cross(P[(i + 1) % 4] - P[i], P[(i + 2) % 4] - P[(i + 1) % 4]) @ n > -1e-12 for i in range(4))
def take(d, ix): r = {k: d[k][ix] for k in d if k != 't'}; return r
def merge(ds):
    n = 0; t = []
    for d in ds: t.append(d['t'] + n); n += len(d['v'])
    keys = [k for k in ds[0] if k != 't' and all(k in d for d in ds)]; return {**{k: np.concatenate([d[k] for d in ds]) for k in keys}, 't': np.concatenate(t)}


def turned(d, x, y, z, r, s):
    a = math.radians(r); m = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); return {**d, 'v': d['v'] * s @ m.T + (x, y, z), 'n': d['n'] @ m.T}


# ── lightmap layout ──
def charts(items, pad=3):
    """what brings no place of its own in the light is cut and laid flat by xatlas: [(mesh, texels a metre)] -> meshes with lm in pixels, size of the sheet"""
    import xatlas
    A = xatlas.Atlas()
    for d, dens in items: A.add_mesh((d['v'] * dens).astype(np.float32), d['t'].astype(np.uint32), d['n'].astype(np.float32))
    co = xatlas.ChartOptions(); co.max_cost = 4.0; co.normal_deviation_weight = 2.0; co.normal_seam_weight = 2.0; co.max_iterations = 2; po = xatlas.PackOptions(); po.padding = pad; po.bilinear = True; po.texels_per_unit = 1.0; po.resolution = 0; po.create_image = False; po.rotate_charts = True; po.bruteForce = False; A.generate(co, po); out = []
    for i, (d, _) in enumerate(items): vm, ix, uv = A[i]; e = take(d, vm); e['t'] = np.asarray(ix).reshape(-1, 3).astype(np.int64); e['lm'] = np.asarray(uv, np.float64) * (A.width, A.height); out.append(e)
    return out, (A.width, A.height)


def pack_rects(sizes, w, h):
    """[(w, h)] into a sheet -> places from the lower left, or None. Tall ones first, each as low as it can lie"""
    order = sorted(range(len(sizes)), key=lambda i: (-sizes[i][1], -sizes[i][0])); sky = [(0, 0, w)]; out = {}      # skyline: x, height, width
    for i in order:
        a, b = sizes[i]; best = None
        for k in range(len(sky)):
            x = sky[k][0]
            if x + a > w: break
            y = 0; m = k; left = a
            while left > 0 and m < len(sky): y = max(y, sky[m][1]); left -= sky[m][2]; m += 1
            if y + b <= h and (best is None or (y, x) < best[:2]): best = (y, x)
        if best is None: return None
        y, x = best; out[i] = (x, y); new = []
        for sx, sy, sw in sky:
            if sx + sw <= x or sx >= x + a: new.append((sx, sy, sw)); continue
            if sx < x: new.append((sx, sy, x - sx))
            if sx + sw > x + a: new.append((x + a, sy, sx + sw - x - a))
        new.append((x, y + b, a)); new.sort(); sky = []
        for q in new:
            if sky and sky[-1][1] == q[1] and sky[-1][0] + sky[-1][2] == q[0]: sky[-1] = (sky[-1][0], q[1], sky[-1][2] + q[2])
            else: sky.append(q)
    return out


def split(d, keep):
    """the triangles of a mesh that `keep` marks, and the rest"""
    out = []
    for m in (keep, ~keep):
        if not m.any(): out.append(None); continue
        ix, inv = np.unique(d['t'][m], return_inverse=True); e = take(d, ix); e['t'] = inv.reshape(-1, 3); out.append(e)
    return out


class Sheets:
    """flat pieces that shapes have named themselves: rectangles, long and thin ones finer across than along"""
    def __init__(self): self.box = {}
    def see(self, d, dens):
        for g in np.unique(d['g']): l = d['l'][d['g'] == g]; lo, hi = l.min(0), l.max(0); o = self.box.get(g); self.box[g] = (lo, hi, dens) if o is None else (np.minimum(lo, o[0]), np.maximum(hi, o[1]), max(dens, o[2]))
    def sizes(self, q):
        self.px = {}
        for g, (lo, hi, dens) in self.box.items():
            w, h = np.maximum(hi - lo, 1e-4); fine = lambda a, b: float(np.clip((.9 / a) ** .75, 1, 3)) if a < .9 and b > 2 * a else 1.0; self.px[g] = tuple(int(np.ceil(max(2, L * dens * q * f))) for L, f in ((w, fine(w, h)), (h, fine(h, w))))
        return self.px
    def place(self, d, spots):
        """spots: sheet -> lower left corner in pixels, with a pixel of margin"""
        lm = np.zeros((len(d['v']), 2))
        for g in np.unique(d['g']):
            m = d['g'] == g; lo, hi, _ = self.box[g]; x, y, turn = spots[g]; px = np.array(self.px[g]); u = (d['l'][m] - lo) / np.maximum(hi - lo, 1e-4); p = .3 + u * (px - .6); lm[m] = (p[:, ::-1] if turn else p) + (x + 1, y + 1)
        return {**d, 'lm': lm}


def lay_flat(items, q):
    """[(mesh, dens)] as one block: strips and leaves of one thing together -> meshes with lm in pixels, size"""
    S = Sheets(); parts = []; loose = []
    for i, (d, dens) in enumerate(items):
        a, b = split(d, d['g'][d['t'][:, 0]] >= 0)
        if a: S.see(a, dens); parts.append((i, a))
        if b: loose.append((i, b, dens * q))
    ch, wh = charts([(b, dn) for _, b, dn in loose], 2) if loose else ([], (0, 0)); px = S.sizes(q); keys = list(px); sizes = [wh] * bool(loose) + [(max(px[g]) + 2, min(px[g]) + 2) for g in keys]; area = sum(a * b for a, b in sizes); w = max(max(a for a, _ in sizes), int(area ** .5 * 1.05)); spot = None
    while spot is None: spot = pack_rects(sizes, w, 1 << 14); h = max(spot[i][1] + sizes[i][1] for i in spot); spot = None if h > w * 1.6 and w < 4096 else spot; w = int(w * 1.12) if spot is None else w
    k = bool(loose); spots = {g: (*spot[i + k], px[g][1] > px[g][0]) for i, g in enumerate(keys)}; out = [[] for _ in items]; [out[i].append(S.place(a, spots)) for i, a in parts]; off = spot[0] if loose else (0, 0)
    for (i, _, _), c in zip(loose, ch): c['lm'] = c['lm'] + off; out[i].append(c)
    return [merge(o) for o in out], (w, h)


def own(p, m): return {**p['flags'], 'fine': 1} if m in p.get('spare', ()) else p['flags']


def layout(R):
    """-> list of meshes ready to draw: {key, mat, atlas, flags, d, inst}, and everything with a lightmap as single pieces for the bake"""
    draws = []; pieces = {}
    if R.hall: import room; pieces[0] = room.pieces(R); draws += room.free(R)
    for atlas in sorted({k[1] for k in R.parts if k[1] >= 0} | {p['atlas'] for p in R.protos.values() if p['atlas'] >= 0}):
        W, H = R.sizes.get(atlas, (2048, 2048)); S = Sheets(); parts = []; loose = []
        for k in [k for k in R.parts if k[1] == atlas]:
            by = {}
            for g, dens in R.parts[k]: by.setdefault(dens, []).append(g)
            for dens, gs in by.items():
                d = flatten(join(gs))
                if d is None: continue
                a, b = split(d, d['g'][d['t'][:, 0]] >= 0)
                if a: S.see(a, dens); parts.append((k, a))
                if b: loose.append((k, b, dens))
        ch, wh = charts([(b, dn) for _, b, dn in loose]) if loose else ([], (0, 0)); P = {n: p for n, p in R.protos.items() if p['atlas'] == atlas and any(c[0] == n for c in R.puts)}; puts = [c for c in R.puts if c[0] in P]; flat = {n: [flatten(g) for g in p['mats'].values()] for n, p in P.items()}; q = R.q; blocks = {}
        for attempt in range(30):
            px = S.sizes(q); keys = list(px); big = [tuple(int(math.ceil(v * q)) for v in wh)] * bool(loose)
            for c in puts:
                key = (c[0], round(c[6] * q, 1))
                if key not in blocks: blocks[key] = lay_flat([(m, 1.0) for m in flat[c[0]]], key[1])
            sizes = big + [tuple(v + 2 for v in blocks[c[0], round(c[6] * q, 1)][1]) for c in puts] + [(max(px[g]) + 2, min(px[g]) + 2) for g in keys]; spot = pack_rects(sizes, W, H) if sum(a * b for a, b in sizes) < W * H else None
            if spot: break
            q *= .95
        else: raise SystemExit('does not fit')
        used = sum(a * b for a, b in sizes) / W / H; log(f'atlas {atlas} {W}x{H}: density x{q:.2f}, {len(keys)} strips and sheets, {len(puts)} things, cut pieces {big}, {used * 100:.0f} % filled'); nb = len(big); np_ = len(puts)
        spots = {g: (*spot[nb + np_ + i], px[g][1] > px[g][0]) for i, g in enumerate(keys)}; done = [(k, S.place(a, spots)) for k, a in parts]
        for (k, _, _), c in zip(loose, ch): c['lm'] = c['lm'] * q + spot[0]; done.append((k, c))
        group = {}
        for k, d in done:
            d['lm'] = d['lm'] / (W, H); pieces.setdefault(atlas, []).append((k[0], d)); c = d['v'][d['t']].mean(1); cell = np.floor((c[:, [0, 2]] - 15) / R.cell + .5).astype(int)
            for u in np.unique(cell, axis=0): group.setdefault((k, tuple(int(v) for v in u)), []).append(split(d, (cell == u).all(1))[0])
        for (k, u), ms in group.items(): draws.append(dict(key=f'{k[0]}_{u[0]}_{u[1]}', mat=k[0], atlas=atlas, flags=dict(k[2]), d=merge(ms)))
        for n, p in P.items():
            mine = [(i, c) for i, c in enumerate(puts) if c[0] == n]; best = blocks[max((b for b in blocks if b[0] == n and b in {(c[0], round(c[6] * q, 1)) for _, c in mine}), key=lambda b: b[1])]
            for j, m in enumerate(p['mats']):
                d = {**best[0][j]}; d['lm'] = d['lm'] / best[1]; inst = []
                for i, c in mine: wh_ = blocks[n, round(c[6] * q, 1)][1]; x, y = spot[nb + i]; lm = (wh_[0] / W, wh_[1] / H, (x + 1) / W, (y + 1) / H); inst.append((*c[1:6], lm)); e = turned(d, *c[1:6]); e['lm'] = d['lm'] * lm[:2] + lm[2:]; pieces.setdefault(atlas, []).append((m, e))
                draws.append(dict(key=f'{n}_{m}', mat=m, atlas=atlas, flags=p['flags'], d=d, inst=inst))
    for k in [k for k in R.parts if k[1] < 0]:
        d = flatten(join([g for g, _ in R.parts[k]]))
        if d is None: continue
        c = d['v'][d['t']].mean(1); cell = np.floor((c[:, [0, 2]] - 15) / R.cell + .5).astype(int)
        for u in np.unique(cell, axis=0): draws.append(dict(key=f'{k[0]}_free_{u[0]}_{u[1]}', mat=k[0], atlas=-1, flags=dict(k[2]), d=split(d, (cell == u).all(1))[0]))
    few = {}
    for n, p in R.protos.items():
        inst = [(*c[1:6], None) for c in R.puts if c[0] == n]
        if inst and in_cubes(R, p): draws.extend(dict(key=f'{n}_{m}', mat=m, atlas=-1, flags=own(p, m), d=arrays(g), inst=inst, cubes=True) for m, g in p['mats'].items() if arrays(g) is not None); continue      # for the bake only
        whole = sum(len(arrays(g)['t']) for g in p['mats'].values()) * len(inst) if p.get('thing') else 0
        if p['atlas'] < 0 and inst and p.get('thing') and (len(inst) == 1 or whole < 6000 or len(inst) < 4 and whole < R.few):      # few pieces: into one mesh for each material and height
            for m, g in p['mats'].items():
                for i in inst: d = turned(g, *i[:5]); y0, y1 = d['v'][:, 1].min(), d['v'][:, 1].max(); d.setdefault('ao', np.ones((len(d['v']), 1))); d['a'] = d.get('a', np.ones((len(d['v']), 1))); few.setdefault((m, 'low' if y1 <= 1.02 else 'high' if y0 > 2.4 else 'tall', tuple(sorted(own(p, m).items()))), []).append(d)
        elif p['atlas'] < 0 and inst:
            for m, g in p['mats'].items(): d = arrays(g); d is not None and draws.append(dict(key=f'{n}_{m}', mat=m, atlas=-1, flags=own(p, m), d=d, inst=inst))
    for (m, h, fl), ds in few.items(): draws.append(dict(key=f'things_{h}_{m}', mat=m, atlas=-1, flags=dict(fl), d=merge(ds)))
    return draws, pieces


# ── things of cubes (../voxel/things) ──
def in_cubes(R, p):
    """whether a thing is drawn by the game from its own file of cubes; R.cubes = True asks for that"""
    return bool(getattr(R, 'cubes', False) and p.get('thing') and os.path.exists(f"{WORLD}/things/{p['model']}.vox"))


def placed(R):
    """`things` of room.json: what stands where"""
    out = []; num = lambda v: int(v) if float(v).is_integer() else round(float(v), 3)
    for n, p in R.protos.items():
        at_ = [[num(v) for v in (c[1], c[2], c[3], c[4], c[5])] for c in R.puts if c[0] == n]; f = p['flags']
        if at_ and in_cubes(R, p): out.append({'is': p['model'], 'at': at_, **({'tint': p['tint']} if p['tint'] else {}), **{k: f[k] for k in ('cut', 'mirror', 'lamp', 'hide', 'fine', 'crisp', 'dear', 'near', 'clear', 'spin', 'roll', 'lap') if k in f}})
    return out


# ── the glb ──
def write_glb(path, draws, mats):
    J = dict(asset=dict(version='2.0', generator='degen-llms scripts/realism/world'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[{}], extensionsUsed=['EXT_mesh_gpu_instancing']); blob = bytearray(); mi = {}
    def acc(a, kind, ct=5126, norm=False, target=None, mm=False):
        while len(blob) % 4: blob.append(0)
        a = np.ascontiguousarray(a); J['bufferViews'].append(dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes, **({'target': target} if target else {}))); blob.extend(a.tobytes()); J['accessors'].append(dict(bufferView=len(J['bufferViews']) - 1, componentType=ct, count=len(a), type=kind, **({'normalized': True} if norm else {}), **(dict(min=a.min(0).tolist(), max=a.max(0).tolist()) if mm else {}))); return len(J['accessors']) - 1
    f4 = lambda a: np.asarray(a, np.float32)
    for w in draws:
        d = w['d']; at_ = dict(POSITION=acc(f4(d['v']), 'VEC3', target=34962, mm=True), NORMAL=acc(f4(d['n']), 'VEC3', target=34962), TEXCOORD_0=acc(f4(d['uv'] * (1, -1) + (0, 1) if w['mat'] in w.get('atlasuv', ()) else d['uv'] * (1, -1)), 'VEC2', target=34962))
        if 'lm' in d and w['atlas'] >= 0: at_['TEXCOORD_1'] = acc(f4(np.stack([d['lm'][:, 0], 1 - d['lm'][:, 1]], 1)), 'VEC2', target=34962)
        if np.abs(d['c'] - 1).max() > .002 or 'a' in d: at_['COLOR_0'] = acc(f4(np.concatenate([np.clip(d['c'], 0, 1), d.get('a', np.ones((len(d['c']), 1)))], 1)), 'VEC4', target=34962)
        if 'ao' in d: at_['_AO'] = acc(f4(d['ao']), 'SCALAR', target=34962)
        if w['mat'] not in mi: m = mats.get(w['mat'], {}); mi[w['mat']] = len(J['materials']); J['materials'].append(dict(name=w['mat'], extras=dict(of=w['mat']), pbrMetallicRoughness=dict(baseColorFactor=[*m.get('color', (1, 1, 1)), 1], roughnessFactor=m.get('rough', 1), metallicFactor=m.get('metal', 0))))
        big = len(d['v']) > 65535; J['meshes'].append(dict(name=w['key'], primitives=[dict(attributes=at_, indices=acc(np.asarray(d['t'].ravel(), np.uint32 if big else np.uint16), 'SCALAR', 5125 if big else 5123, target=34963), material=mi[w['mat']])])); ex = {k: v for k, v in w['flags'].items()}
        if w['atlas'] >= 0: ex['lm'] = w['atlas']
        node = dict(name=w['key'], mesh=len(J['meshes']) - 1, extras=ex)
        if w.get('inst'):
            I = w['inst']; r = np.radians([i[3] for i in I]) / 2; z = np.zeros(len(I)); node['extensions'] = dict(EXT_mesh_gpu_instancing=dict(attributes=dict(TRANSLATION=acc(f4([i[:3] for i in I]), 'VEC3'), ROTATION=acc(f4(np.stack([z, np.sin(r), z, np.cos(r)], 1)), 'VEC4'), SCALE=acc(f4([[i[4]] * 3 for i in I]), 'VEC3'), **({'_LMST': acc(f4([(i[5][0], i[5][1], i[5][2], 1 - i[5][1] - i[5][3]) for i in I]), 'VEC4')} if I[0][5] else {}))))
        J['nodes'].append(node); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
    if not any(w.get('inst') for w in draws): J.pop('extensionsUsed')
    while len(blob) % 4: blob.append(0)
    J['buffers'][0]['byteLength'] = len(blob); js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); import struct
    with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + blob)
