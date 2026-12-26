"""Shapes for rooms, as plain arrays: mouldings, panels, columns, leaves, letters. No Blender in here except for the letters.

Everything stands in the game's own coordinates: x east on the plan, y up, z towards the camera, metres.
A Geo holds points, polygons, and for every corner of a polygon a place in the texture (metres) and a colour (linear, multiplied with the material).
"""
import itertools, math
import numpy as np

V3 = lambda *a: np.array(a, np.float64)
SHEET = itertools.count(1)


class Geo:
    def __init__(self, v=(), f=(), uv=None, c=(1, 1, 1), smooth=32):
        self.v = np.asarray(v, np.float64).reshape(-1, 3); self.f = [tuple(p) for p in f]
        self.uv = None if uv is None else [None if u is None else np.asarray(u, np.float64) for u in uv]      # one (corners, 2) array a polygon, or None: box projection
        self.c = [tuple(c)] * len(self.f) if np.ndim(c) == 1 else [tuple(k) for k in c]
        self.s = [smooth] * len(self.f)
        self.l = [None] * len(self.f)      # place in the lightmap, where the shape knows it: (sheet, (corners, 2) array in metres on that sheet)

    def __add__(self, o):
        g = Geo(); g.v = np.concatenate([self.v, o.v]); n = len(self.v); g.f = self.f + [tuple(i + n for i in p) for p in o.f]
        a = self.uv if self.uv is not None else ([None] * len(self.f)); b = o.uv if o.uv is not None else ([None] * len(o.f))
        g.uv = a + b; g.c = self.c + o.c; g.s = self.s + o.s; g.l = self.l + o.l
        return g
    __radd__ = lambda s, o: s if o == 0 else NotImplemented

    def tint(self, c): self.c = [tuple(np.multiply(k, c)) for k in self.c]; return self
    def move(self, x=0, y=0, z=0): self.v = self.v + (x, y, z); return self
    def scale(self, x, y=None, z=None):
        y = x if y is None else y; z = x if z is None else z; self.v = self.v * (x, y, z)
        if x * y * z < 0: self.flip()
        if len({abs(x), abs(y), abs(z)}) == 1 and abs(x) != 1: self.l = [q and (q[0], q[1] * abs(x)) for q in self.l]
        return self
    def turn(self, deg, axis='y'):
        a = math.radians(deg); c, s = math.cos(a), math.sin(a)
        m = {'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis]
        self.v = self.v @ np.array(m).T; return self
    def copy(self): g = Geo(); g.v = self.v.copy(); g.f = list(self.f); g.uv = None if self.uv is None else list(self.uv); g.c = list(self.c); g.s = list(self.s); g.l = Geo.anew(self.l); return g
    def flip(self): self.f = [p[::-1] for p in self.f]; self.uv = None if self.uv is None else [None if u is None else u[::-1] for u in self.uv]; self.l = [q and (q[0], q[1][::-1]) for q in self.l]; return self
    @staticmethod
    def anew(l):
        """a copy of a shape needs sheets of its own"""
        m = {}; out = []
        for q in l: out.append(None if q is None else q if isinstance(q[0], str) else (m.setdefault(q[0], next(SHEET)) if q[0] not in m else m[q[0]], q[1]))
        return out
    def plane(self, u, v, sheet=None):
        """the whole shape as one flat piece of the lightmap, seen along u and v"""
        g = sheet or next(SHEET); u, v = np.asarray(u, float), np.asarray(v, float); self.l = [(g, np.stack([self.v[list(p)] @ u, self.v[list(p)] @ v], 1)) for p in self.f]; return self
    def smooth(self, deg): self.s = [deg] * len(self.f); return self


def join(gs):
    gs = [g for g in gs if g is not None and len(g.f)]
    if not gs: return Geo()
    out = Geo(); n = 0; vs = []; uv = []
    for g in gs: vs.append(g.v); out.f += [tuple(i + n for i in p) for p in g.f]; uv += g.uv if g.uv is not None else [None] * len(g.f); out.c += g.c; out.s += g.s; out.l += g.l; n += len(g.v)
    out.v = np.concatenate(vs); out.uv = uv; return out


def at(g, x=0, y=0, z=0, r=0, s=1): g = g.copy(); s != 1 and g.scale(s); r and g.turn(r); return g.move(x, y, z)


# ── flat and square ──
def quad(a, b, c, d, nu=1, nv=1, c_=(1, 1, 1), uv=None):
    """corners anticlockwise from the front; cut into nu x nv; uv in metres from a unless given as the corners' own"""
    a, b, c, d = (np.asarray(p, float) for p in (a, b, c, d)); s = np.linspace(0, 1, nu + 1); t = np.linspace(0, 1, nv + 1)
    v = [(a * (1 - i) + b * i) * (1 - j) + (d * (1 - i) + c * i) * j for j in t for i in s]
    if uv is None: L = np.linalg.norm(b - a); H = np.linalg.norm(d - a); uv = ((0, 0), (L, 0), (L, H), (0, H))
    ua, ub, uc, ud = (np.asarray(p, float) for p in uv); w = [(ua * (1 - i) + ub * i) * (1 - j) + (ud * (1 - i) + uc * i) * j for j in t for i in s]
    f = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    g = Geo(v, f, [[w[k] for k in p] for p in f], c_); U = b - a; U = U / (np.linalg.norm(U) + 1e-12); V = (d - a) - U * ((d - a) @ U); return g.plane(U, V / (np.linalg.norm(V) + 1e-12))


def floor(x0, z0, x1, z1, y=0, c=(1, 1, 1), shift=(0, 0)): sx, sz = shift; return Geo([(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)], [(0, 1, 2, 3)], [[(x0 + sx, -z1 + sz), (x1 + sx, -z1 + sz), (x1 + sx, -z0 + sz), (x0 + sx, -z0 + sz)]], c)


def box(x0, y0, z0, x1, y1, z1, bevel=0.0, skip='', c=(1, 1, 1)):
    """a block with chamfered edges; skip leaves sides out: n s e w (z0, z1, x1, x0), t b"""
    b = min(bevel, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01); lo = (x0, y0, z0); hi = (x1, y1, z1)
    if b <= 0:
        v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; F = dict(w=(0, 1, 3, 2), e=(5, 4, 6, 7), b=(4, 5, 1, 0), t=(3, 7, 6, 2), n=(4, 0, 2, 6), s=(1, 5, 7, 3))
        return Geo(v, [p for k, p in F.items() if k not in skip], c=c)
    v = []; ix = {}
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1):
                for ax in range(3):
                    p = [hi[a] - b if s else lo[a] + b for a, s in enumerate((i, j, k))]; s = (i, j, k)[ax]; p[ax] = hi[ax] if s else lo[ax]; ix[i, j, k, ax] = len(v); v.append(p)
    I = lambda i, j, k, ax: ix[i, j, k, ax]; F = []
    side = {(0, 0): 'w', (0, 1): 'e', (1, 0): 'b', (1, 1): 't', (2, 0): 'n', (2, 1): 's'}
    for ax in range(3):
        o = [a for a in range(3) if a != ax]
        for s in (0, 1):
            if side[ax, s] in skip: continue
            q = []
            for m, n in ((0, 0), (1, 0), (1, 1), (0, 1)): t = [0, 0, 0]; t[ax] = s; t[o[0]] = m; t[o[1]] = n; q.append(I(*t, ax))
            F.append(q)
    for ax in range(3):
        o = [a for a in range(3) if a != ax]
        for m in (0, 1):
            for n in (0, 1):
                if side[o[0], m] in skip or side[o[1], n] in skip: continue
                t0 = [0, 0, 0]; t0[o[0]] = m; t0[o[1]] = n; t1 = list(t0); t1[ax] = 1; F.append([I(*t0, o[0]), I(*t1, o[0]), I(*t1, o[1]), I(*t0, o[1])])
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1):
                if any(side[a, s] in skip for a, s in enumerate((i, j, k))): continue
                F.append([I(i, j, k, 0), I(i, j, k, 1), I(i, j, k, 2)])
    v = np.array(v); m = (np.array(lo) + hi) / 2; out = []
    for p in F: n = np.cross(v[p[1]] - v[p[0]], v[p[2]] - v[p[0]]); out.append(p if n @ (v[p].mean(0) - m) > 0 else p[::-1])
    return Geo(v, out, c=c)


def block(w, h, d, x=0, y=0, z=0, bevel=0.0, r=0, skip='', c=(1, 1, 1)):
    """a block standing on y with its middle over x, z"""
    g = box(-w / 2, 0, -d / 2, w / 2, h, d / 2, bevel, skip, c); r and g.turn(r); return g.move(x, y, z)


# ── drawn along a line ──
PLAN = (V3(0, 0, 0), V3(1, 0, 0), V3(0, 0, 1), V3(0, 1, 0))      # basis: origin, u, v, out of the plane. On the plan: x, z, up


def wall(x, y, z, facing):
    """basis on an upright wall: u to the right as one looks at it, v up, out towards the looker. facing: degrees, 0 south (towards the camera), 90 east, 180 north, -90 west"""
    a = math.radians(facing); n = V3(math.sin(a), 0, math.cos(a)); return (V3(x, y, z), V3(math.cos(a), 0, -math.sin(a)), V3(0, 1, 0), n)


def sweep(profile, path, closed=False, basis=PLAN, smooth=32, c=(1, 1, 1), caps=False, uscale=None):
    """a moulding: profile [(a, b)...] drawn along the points of path, with mitred corners. a lies to the LEFT of the way (seen from the front of the basis), b comes out of the plane.
    On PLAN 'left' of a way is seen from above. uv: metres along and across; uscale=(along, height) spreads a picture band instead"""
    o, U, V, N = basis; P = [np.asarray(p, float) for p in path]; n = len(P); prof = np.asarray(profile, float); m = len(prof)
    left = (lambda d: np.array([-d[1], d[0]])) if np.cross(U, V) @ N > 0 else (lambda d: np.array([d[1], -d[0]]))
    unit = lambda d: d / (np.linalg.norm(d) + 1e-12); rows = []; along = [0.0]
    for i in range(1, n + (1 if closed else 0)): along.append(along[-1] + np.linalg.norm(P[i % n] - P[i - 1]))
    for i in range(n + (1 if closed else 0)):
        k = i % n; d0 = unit(P[k] - P[k - 1]) if (closed or k > 0) else None; d1 = unit(P[(k + 1) % n] - P[k]) if (closed or k < n - 1) else None
        d0 = d1 if d0 is None else d0; d1 = d0 if d1 is None else d1; n0, n1 = left(d0), left(d1); mi = unit(n0 + n1); s = 1 / max(mi @ n1, .2)
        rows.append([o + U * (P[k][0] + mi[0] * a * s) + V * (P[k][1] + mi[1] * a * s) + N * b for a, b in prof])
    len_ = list(along); broad = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]); lay = []; bend = [0.0] * n
    for i in range(n):
        if closed or 0 < i < n - 1: a0, a1 = P[i] - P[i - 1], P[(i + 1) % n] - P[i]; bend[i] = math.degrees(math.acos(max(-1, min(1, (a0 @ a1) / (np.linalg.norm(a0) * np.linalg.norm(a1) + 1e-12)))))
    across = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]); v = [p for r in rows for p in r]; f = []; uv = []
    if uscale: across = across / across[-1] * uscale[1]; along = [x / uscale[0] for x in along]
    # which way round: the front of the moulding is on the side the profile bulges to, i.e. to the left of the profile's own way in (a, b)
    for i in range(len(rows) - 1):
        if i == 0 or bend[i % n] > 28: sheet = next(SHEET)
        for j in range(m - 1): lay.append((sheet, np.array([(len_[i], broad[j]), (len_[i + 1], broad[j]), (len_[i + 1], broad[j + 1]), (len_[i], broad[j + 1])]))); q = (i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1); f.append(q); uv.append([(along[i], across[j]), (along[i + 1], across[j]), (along[i + 1], across[j + 1]), (along[i], across[j + 1])])
    g = Geo(v, f, uv, c, smooth); g.l = lay
    if caps and not closed: e = len(rows) - 1; g.f += [tuple(range(m))[::-1], tuple(e * m + j for j in range(m))]; g.uv += [None, None]; g.c += [c, c]; g.s += [smooth, smooth]; g.l += [None, None]
    return g


def tube(path, r, n=8, closed=False, caps=True, c=(1, 1, 1), smooth=60):
    """a round bar along points in space; r is one number or one a point"""
    P = np.asarray(path, float); m = len(P); R = np.broadcast_to(np.asarray(r, float), (m,)); T = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    if not closed: T[0] = P[1] - P[0]; T[-1] = P[-1] - P[-2]
    T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; ref = V3(0, 1, 0) if abs(T[0][1]) < .9 else V3(1, 0, 0); a = np.cross(T[0], ref); a /= np.linalg.norm(a); v = []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    for i in range(m):
        a = a - T[i] * (a @ T[i]); a /= np.linalg.norm(a) + 1e-12; b = np.cross(T[i], a)
        for k in range(n): t = 2 * math.pi * k / n; v.append(P[i] + (a * math.cos(t) + b * math.sin(t)) * R[i])
    f = []; uv = []
    for i in range(m if closed else m - 1):
        j = (i + 1) % m; l1 = L[i + 1] if i + 1 < m else L[-1] + np.linalg.norm(P[0] - P[-1])
        for k in range(n): q = (k + 1) % n; f.append((i * n + k, i * n + q, j * n + q, j * n + k)); w = 2 * math.pi * R[i] / n; uv.append([(k * w, L[i]), ((k + 1) * w, L[i]), ((k + 1) * w, l1), (k * w, l1)])
    if caps and not closed: f += [tuple(range(n))[::-1], tuple((m - 1) * n + k for k in range(n))]; uv += [None, None]
    return Geo(v, f, uv, c, smooth)


def lathe(profile, n=24, c=(1, 1, 1), smooth=40, arc=360, rib=None):
    """turned on the y axis: profile [(r, y)...] from the bottom up. rib=(count, depth) flutes it"""
    m = len(profile); v = []; k_ = n if arc == 360 else n + 1; f = []; uv = []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.asarray(profile, float), axis=0), axis=1))]); rm = max(r for r, _ in profile)
    for r, y in profile:
        for k in range(k_): t = math.radians(arc) * k / n; q = r * (1 - rib[1] * (.5 + .5 * math.cos(t * rib[0]))) if rib else r; v.append((q * math.sin(t), y, q * math.cos(t)))
    for j in range(m - 1):
        for k in range(n): q = (k + 1) % k_; w = rm * math.radians(arc) / n; f.append((j * k_ + k, j * k_ + q, (j + 1) * k_ + q, (j + 1) * k_ + k)); uv.append([(k * w, L[j]), ((k + 1) * w, L[j]), ((k + 1) * w, L[j + 1]), (k * w, L[j + 1])])
    return Geo(v, f, uv, c, smooth)


def disc(r, n=32, y=0, hole=0, c=(1, 1, 1), a0=0, a1=360):
    """a flat ring or disc, face up"""
    t = np.radians(np.linspace(a0, a1, n + 1)); o = [(r * math.sin(a), y, r * math.cos(a)) for a in t]
    if hole: i = [(hole * math.sin(a), y, hole * math.cos(a)) for a in t]; v = o + i; f = [(k, k + 1, n + 1 + k + 1, n + 1 + k) for k in range(n)]
    else: v = o[:-1] if a1 - a0 == 360 else o + [(0, y, 0)]; f = [tuple(range(len(v)))]
    return Geo(v, f, c=c)


def poly(points, y=0, c=(1, 1, 1)):
    """a flat shape on the plan, face up, points anticlockwise seen from above or not: it is turned right"""
    p = [(x, y, z) for x, z in points]; a = sum(points[i - 1][0] * points[i][1] - points[i][0] * points[i - 1][1] for i in range(len(points))); return Geo(p, [tuple(range(len(p)))[::1 if a < 0 else -1]], c=c)


def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def arc(cx, cy, r, a0, a1, n): return [(cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))) for a in np.linspace(a0, a1, n + 1)]


# ── carved ──
def acanthus(h=.6, w=.36, curl=.16, lobes=4, thick=.03, nu=8, nv=11, c=(1, 1, 1)):
    """one acanthus leaf, foot at the origin, growing up, its face to +z; the tip rolls over forwards"""
    v = []; uv = []; W = lambda t: (math.sin(math.pi * min(1, .16 + .84 * t) ** .8) ** .7 * (1 - .32 * t))
    y = z = 0.0; ang = 0.0; pts = []; st = h / nv
    for j in range(nv + 1): pts.append((y, z, ang)); t = (j + .5) / nv; ang = math.radians(-6 + 14 * t + 205 * max(0, (t - .62) / .38) ** 1.5); k = 1 if t < .62 else 1 - .45 * (t - .62) / .38; y += math.cos(ang) * st * k * 1.18; z += math.sin(ang) * st * k * (1 + curl * 3)
    for j, (yy, zz, an) in enumerate(pts):
        t = j / nv; hw = w / 2 * W(t); lob = abs(math.sin(math.pi * lobes * t)); hw *= .74 + .30 * lob ** .6; ny, nz = -math.sin(an), math.cos(an)
        for i in range(nu + 1):
            s = i / nu * 2 - 1; a = abs(s); up = thick * (1.5 * math.exp(-(a / .13) ** 2) + .9 * math.sin(math.pi * min(1, a * 1.15)) * (.5 + .5 * lob)) - thick * .5 * a ** 2; dy = -h * .055 * a * (1 - lob) * 1.4 + h * .06 * a
            v.append((s * hw, yy + ny * up + dy * math.cos(an), zz + nz * up)); 
    n = nu + 1; f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(nv) for i in range(nu)]
    return Geo(v, f, c=c, smooth=75)


def spray(s=1.0, c=(1, 1, 1)):
    """the hanging bunch of leaves on the shafts of the columns (photograph 13), top at the origin, face to +z, about .62 high"""
    L = lambda h, w, curl: acanthus(h, w, curl, 3, .022, 6, 8, c); g = []
    for a, h, w, x, y in ((180, .36, .20, 0, -.26), (146, .27, .17, .05, -.18), (214, .27, .17, -.05, -.18), (112, .25, .15, .06, -.10), (248, .25, .15, -.06, -.10), (62, .22, .14, .05, -.06), (298, .22, .14, -.05, -.06), (0, .20, .15, 0, -.06), (28, .20, .13, .03, -.05), (-28, .20, .13, -.03, -.05)): g.append(L(h, w, .05).turn(-a, 'z').move(x, y, .01))
    g.append(lathe([(.0, .05), (.035, .045), (.05, .02), (.052, 0)][::-1], 10, c).turn(90, 'x').move(0, -.09, .02)); return join(g).scale(s)


# ── letters ──
def letters(text, size, depth=.03, font='marc', bevel=0.0, spacing=1.0, c=(1, 1, 1), res=3, align='CENTER', faces='all', fat=0.0):
    """raised letters standing on y=0 with their middle at x=0, face to +z; size = height of a capital; fat: strokes thicker by so many metres to each side. Blender cuts them"""
    import bpy, os
    if size < letters.simple * 2: res = min(res, 2)
    if size < letters.simple: res = 1; faces = 'front' if faces == 'all' and (size < letters.simple * .45 or depth < .015) else faces      # a room may say up to which height letters need no round curves
    F = letters.fonts.get(font) or letters.fonts.setdefault(font, bpy.data.fonts.load(os.path.join(letters.folder, font + '.ttf')))
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = text; cu.font = F; cu.size = 1; cu.extrude = depth / 2 / size * .7; cu.bevel_depth = bevel / size * .7; cu.bevel_resolution = 0; cu.resolution_u = res; cu.align_x = align; cu.space_character = spacing; cu.offset = fat / size * .7
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
    v = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3); f = [tuple(p.vertices) for p in m.polygons]; nz = [p.normal.z for p in m.polygons]; bpy.data.meshes.remove(m)
    k = size / letters.cap.get(font, .7); f = [p for p, n in zip(f, nz) if faces == 'all' and n > -.9 or faces == 'front' and n > .9 or faces == 'side' and abs(n) <= .9]
    return Geo(v * k + (0, 0, depth / 2 + bevel), f, c=c, smooth=30)


letters.fonts = {}; letters.folder = ''; letters.simple = 0; letters.cap = {'marc': .70, 'fig': .70, 'figb': .70, 'figx': .70, 'yell': .62}
