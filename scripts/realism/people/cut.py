"""The cutting table: tops, trousers, dresses, collars, ties, all cut round the body in terms a tailor would use, then hung by tailor.py."""
import math

import mathutils
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter, gaussian_filter1d

import bake as B
from body import INDEX, NAMES, normals
from tailor import *

ease = lambda x: x * x * (3 - 2 * x)
step = lambda x, a, b: ease(np.clip((x - a) / (b - a), 0, 1))
line = lambda x, w: np.exp(-(x / w) ** 2)
box = lambda x, a, b, e=0.002: np.clip((x - a) / e + 0.5, 0, 1) * np.clip((b - x) / e + 0.5, 0, 1)

# heights of a grown man's and woman's body in metres: belt, natural waist, hip, bust, crotch, shoulder at the neck
Y = {"m": dict(belt=1.045, waist=1.12, hip=0.92, bust=1.30, crotch=0.835, neck=1.49, sill=0.02), "f": dict(belt=1.02, waist=1.095, hip=0.865, bust=1.20, crotch=0.79, neck=1.40, sill=0.02)}


_M = [0, 0.074, 0.53, 0.835, 0.92, 1.045, 1.12, 1.30, 1.49, 1.543]
_F = [0, 0.071, 0.50, 0.790, 0.865, 1.020, 1.095, 1.20, 1.40, 1.435]


def hy(sex, y):
    """A height named on the man, on this body."""
    return y if sex == "m" else np.interp(y, _M, _F)


# ---- lines ----------------------------------------------------------------------------------------------------------

def round_neck(m, front=0.012, back=0.0, wide=0.0):
    """> 0 below a tilted ring round the throat."""
    N = m.J["neck"]
    zc = N[2] + 0.012
    pit, nape = N[1] - 0.054 - front, N[1] - 0.012 - back
    w = (0.070 if m.sex == "m" else 0.062) + wide

    def f(v):
        low = np.interp(v[:, 2], [zc - 0.07, zc + 0.085], [nape, pit]) - v[:, 1]
        return np.maximum(low, np.minimum(np.hypot(v[:, 0], (v[:, 2] - zc) * 0.92) - w, N[1] + 0.02 - v[:, 1]))
    return f


def v_neck(m, deep, wide=0.075, back=0.0, curve=1.0):
    """> 0 outside a V in front that ends at height `deep`."""
    N = m.J["neck"]
    ring = round_neck(m, 0.0, back, wide - (0.078 if m.sex == "m" else 0.070))
    top = N[1] - 0.045

    def f(v):
        t = np.clip((v[:, 1] - deep) / (top - deep), 0, 1.6)
        half = wide * 1.02 * t ** curve
        front = v[:, 2] > N[2] - 0.005
        cut = np.where(v[:, 1] > deep, np.abs(v[:, 0]) - half, np.hypot(v[:, 0], v[:, 1] - deep))
        return np.where(front, np.minimum(cut, np.where(v[:, 1] > top, ring(v), 9)), ring(v))
    return f


def armhole(v, m, wide=0.0, deep=0.0):
    """> 0 on the trunk's side of an armhole; wide moves it out along the shoulder (metres)."""
    a = m.J["armL"]
    x = np.abs(v[:, 0])
    # an egg round the shoulder joint, seen from the side, leaning with the arm
    lean = (v[:, 1] - a[1]) * 0.28
    return (a[0] - 0.012 + wide + np.minimum(lean, 0) * (1 - deep) * 0.4) - x


# ---- shells ---------------------------------------------------------------------------------------------------------

def shell(g, bones, air, keep, size=0.014, round_=26, arm_air=None, floor=0.006, even=True, smooth_n=4):
    """Skin of air: `air` [(height, metres)] on the trunk (or a function of points), `arm_air` [(metres down the arm, metres)]. keep: functions that are > 0 where cloth is."""
    m = g.measure
    s = from_body(m.skin, m.faces(bones))
    arm = m.arm[s.refs[:, 0]].copy()
    s.f["arm"] = arm
    off = air(s) if callable(air) else lerp_table(s.v[:, 1], air)
    if arm_air is not None:
        w = np.clip((arm - 0.0) / 0.06, 0, 1)
        off = off * (1 - w) + lerp_table(arm, arm_air) * w
    s.f["n"] = B.smooth_on(s.f["n"], s.t, smooth_n)
    s = pumped(s, m, off, round_)
    if floor is not None:
        s.v = outside(s.v, m.skin.v, m.tri, m.skin.n, floor)
    s.f.pop("n")
    for k in keep:
        s.clip(k(s))
    s = biggest(s)
    if even:
        s.even(size)
    return s


def biggest(s, n=1):
    """Only the largest connected pieces."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    N = len(s.v)
    e = np.concatenate([s.t[:, [0, 1]], s.t[:, [1, 2]]])
    _, c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(N, N)), False)
    k = np.bincount(c[s.t[:, 0]])
    good = np.argsort(-k)[:n]
    m = np.isin(c[s.t[:, 0]], good)
    s.t, s.label = s.t[m], s.label[m]
    return s.tidy(0)


def before(s, m):
    """How far a point lies in front of the side seam (trunk) or of the arm's under and upper line (sleeve)."""
    J = m.J
    ys = [J["thighL"][1] - 0.2, J["hips"][1], J["spine"][1], J["chest"][1], J["top"][1], J["neck"][1]]
    zs = [J["thighL"][2] + 0.01, 0.018, 0.022, 0.024, J["armL"][2], J["armL"][2] - 0.012]
    side = s.v[:, 2] - np.interp(s.v[:, 1], ys, zs)
    if "arm" not in s.f:
        return side
    q = s.v.copy()
    q[:, 0] = np.abs(q[:, 0])
    a, f, h = J["armL"], J["foreL"], J["handL"]
    k = np.clip(((q - a) @ (f - a)) / ((f - a) @ (f - a)), -0.3, 1)[:, None]
    k2 = np.clip(((q - f) @ (h - f)) / ((h - f) @ (h - f)), 0, 1.2)[:, None]
    mid = a + (f - a) * k + (h - f) * k2
    d = (f - a) / np.linalg.norm(f - a)
    ahead = np.array([0, 0, 1.0]) - d * d[2]
    ahead /= np.linalg.norm(ahead)
    arm = (q - mid) @ ahead
    w = np.clip((s.f["arm"] + 0.02) / 0.05, 0, 1)
    return side * (1 - w) + arm * w


def before_leg(s, m):
    """In front of the leg's outer and inner seam."""
    J = m.J
    ys = [J["footL"][1] - 0.08, J["footL"][1], J["shinL"][1], J["thighL"][1] - 0.12, J["thighL"][1], J["hips"][1] + 0.1]
    zs = [J["footL"][2] + 0.01, J["footL"][2] + 0.005, J["shinL"][2], J["thighL"][2] - 0.005, J["thighL"][2] + 0.005, J["hips"][2] + 0.01]
    return s.v[:, 2] - np.interp(s.v[:, 1], ys, zs)


def panels(s, m, sleeves=True, at=0.010, mid=False):
    """Front 0, back 1; sleeves 20.. (left), 30.. (right). mid: the front is cut in two (coats, shirts)."""
    if sleeves:
        s = split(s, 0.0 - s.f["arm"] + at, 20)           # keeps the trunk's labels, sleeves get 20
    s = split(s, before(s, m), 1)
    c = s.v[s.t].mean(1)
    s.label = np.where((s.label >= 20) & (c[:, 0] < 0), s.label + 10, s.label)
    if mid:
        s = split(s, np.where(s.v[:, 2] > 0.02, s.v[:, 0] + 0.0, 1.0), 4)
    return s


def top(g, air, hem, neck, sleeve=None, arm_air=((0.0, 0.014), (0.55, 0.014)), keep=(), size=0.014, down=None, mid=False, sleeves=True, floor=0.006, extra=()):
    """A garment for the trunk. hem: height of its lower edge; below the crotch it goes on as a skirt with rows `down` [(height, metres outward)]."""
    m = g.measure
    y = Y[g.sex]
    bones = TRUNK + ("arm", "armTwist") + (("fore", "foreTwist") if sleeve and sleeve > m.upper - 0.05 else ()) + (("thigh",) if hem < 1.02 else ())
    cut = [lambda s: s.v[:, 1] - max(hem, y["crotch"] + 0.012), lambda s: neck(s.v)]
    if sleeve:
        cut.append(lambda s: sleeve - s.f["arm"])
    cut += list(keep)
    s = shell(g, bones, air, cut, size, arm_air=list(arm_air), floor=floor)
    s = panels(s, m, sleeves and bool(sleeve), mid=mid)
    if hem < y["crotch"] + 0.012:
        s = skirt(g, s, hem, down, size)
    return s


def skirt(g, s, hem, down, size=0.014, start=None):
    """Lengthen the lowest open ring to height `hem`. down: [(height, metres further out)] or function(y) -> metres (or function of direction)."""
    m = g.measure
    r = min(loops(s), key=lambda r: s.v[r][:, 1].mean() if len(r) > 12 else 9)
    y0 = s.v[r][:, 1].mean()
    n = max(2, int(round((y0 - hem) / size)))
    rows = []
    for y in np.linspace(y0, hem, n + 1)[1:]:
        rows.append((y, down(y) if callable(down) else lerp_table(y, sorted(down))))
    s = lengthen(s, m, r, rows)
    s.refine(size * 1.9)
    return s


def legs(g, air, waist, hem, size=0.014, inseam=True, floor=0.004, round_=16, wide=None):
    """Trousers. air by share of the leg (0 hip joint, 1 ankle)."""
    m = g.measure
    J = m.J

    def off(s):
        leg = np.clip((J["thighL"][1] - s.v[:, 1]) / (J["thighL"][1] - J["footL"][1]), -0.25, 1.1)
        return lerp_table(leg, air)
    s = shell(g, ("hips", "spine", "chest", "thigh", "shin", "foot"), off, [lambda s: waist - s.v[:, 1], lambda s: s.v[:, 1] - hem], size, round_, floor=floor)
    s = split(s, -s.v[:, 0], 20)
    s = split(s, before_leg(s, m), 1)
    return s


# ---- things on the neck -----------------------------------------------------------------------------------------------

def on_body(m, p):
    """Rows of the body's points for free points."""
    tree = getattr(m, "_leg_tree", None)
    if tree is None:
        tree = m._leg_tree = BVHTree.FromPolygons(m.skin.v.tolist(), m.tri.tolist())
    R, W = [], []
    for x in np.asarray(p):
        co, no, f, _ = tree.find_nearest(Vector(x))
        t = m.tri[f]
        R.append(t)
        W.append(mathutils.interpolate.poly_3d_calc([Vector(q) for q in m.skin.v[t]], co))
    return np.array(R), np.clip(np.array(W), 0, 1)


def grid_sheet(m, P, closed=False, label=0, flip=False):
    """A sheet from rows and columns of points P (rows, cols, 3)."""
    a, b = P.shape[:2]
    T = []
    for i in range(a - 1):
        for j in range(b if closed else b - 1):
            k = (j + 1) % b
            q = (i * b + j, i * b + k, (i + 1) * b + k, (i + 1) * b + j)
            T += [(q[0], q[1], q[2]), (q[0], q[2], q[3])] if not flip else [(q[0], q[2], q[1]), (q[0], q[3], q[2])]
    v = P.reshape(-1, 3)
    r, w = on_body(m, v)
    return Sheet(v, np.array(T), r, w, np.full(len(T), label))


def neck_ring(s, m, n=36):
    """The garment's neck edge as n points, by angle from the front (0) round her left (a quarter) to the nape."""
    N = m.J["neck"]
    best = max((r for r in loops(s) if len(r) > 10), key=lambda r: s.v[r][:, 1].max() - np.abs(s.v[r][:, 0].mean()) * 3)
    p = s.v[best]
    c = np.array([0, 0, (p[:, 2].min() + p[:, 2].max()) / 2])
    a = np.arctan2(p[:, 0], p[:, 2] - c[2]) % (2 * math.pi)
    o = np.argsort(a)
    a, p = a[o], p[o]
    want = np.linspace(0, 2 * math.pi, n, endpoint=False)
    out = np.stack([np.interp(want, np.r_[a - 2 * math.pi, a, a + 2 * math.pi], np.r_[p[:, k], p[:, k], p[:, k]]) for k in range(3)], 1)
    return want, out, c


def collar(g, s, rows, gap=0.0, n=36, label=0, region=0, thick=0.002, both=False):
    """Rows of a collar over the neck edge: each a function of the angle a (0 front, pi nape) -> (up, out) in metres. gap: opening in front (radians, each side)."""
    m = g.measure
    a, p, c = neck_ring(s, m, n)
    if gap > 0:
        q = np.linspace(gap, 2 * math.pi - gap, n + 1)
        p = np.stack([np.interp(q, np.r_[a, 2 * math.pi], np.r_[p[:, k], p[0, k]]) for k in range(3)], 1)
        a = q
    d = p - c
    d[:, 1] = 0
    d = B.unit(d)
    P = []
    for r in rows:
        u = np.array([r(min(x, 2 * math.pi - x)) for x in a])
        P.append(p + d * u[:, 1:2] + np.array([0, 1.0, 0]) * u[:, :1] + (np.array([0, 0, 1.0]) * u[:, 2:3] if u.shape[1] > 2 else 0))
    P = np.array(P)
    # never into the throat
    flat = P.reshape(-1, 3)
    P = outside(flat, m.skin.v, m.tri, m.skin.n, 0.003).reshape(P.shape)
    s2 = grid_sheet(m, P, closed=gap == 0, label=label, flip=False)
    return s2


def shirt_collar(g, s, open_=False, spread=1.0, high=0.030):
    """Stand and fold with two points."""
    k = lambda a: float(ease(np.clip(a / 2.2, 0, 1)))          # 0 front .. 1 nape
    pt = lambda a: float(np.exp(-((a - 0.30 * spread) / 0.20) ** 2))
    if open_:
        rows = [lambda a: (0, 0, 0), lambda a: (0.006 + (high - 0.006) * k(a), 0.001 + 0.010 * (1 - k(a)), 0), lambda a: (0.010 + (high - 0.006) * k(a), 0.006 + 0.012 * (1 - k(a)), 0),
                lambda a: (-0.006 + 0.014 * k(a) - 0.026 * pt(a), 0.018 + 0.018 * (1 - k(a)), 0.004), lambda a: (-0.022 + 0.012 * k(a) - 0.040 * pt(a), 0.024 + 0.026 * (1 - k(a)), 0.006)]
        return collar(g, s, rows, gap=0.22)
    rows = [lambda a: (0, 0, 0), lambda a: (high * (0.75 + 0.25 * k(a)), -0.003, 0), lambda a: (high * (0.78 + 0.27 * k(a)), 0.002, 0), lambda a: (high * 0.45 - 0.012 * pt(a), 0.008, 0),
            lambda a: (-0.004 - 0.022 * pt(a) - 0.004 * k(a), 0.013 + 0.002 * pt(a), 0.003)]
    return collar(g, s, rows, gap=0.05)


def stand_collar(g, s, high=0.040, out=0.002, gap=0.03):
    return collar(g, s, [lambda a: (0, 0, 0), lambda a: (high * 0.5, 0.0 + out * 0.5, 0), lambda a: (high, out, 0), lambda a: (high * 0.98, out + 0.003, 0), lambda a: (high * 0.4, out + 0.003, 0)], gap=gap)


def rib(g, s, high=0.020, thick=0.0025, lean=0.35):
    """The knitted band of a T-shirt's neck."""
    return collar(g, s, [lambda a: (-0.004, 0.0030, 0), lambda a: (0.002, 0.0035, 0), lambda a: (high * 0.55, 0.002 - high * lean * 0.5, 0), lambda a: (high, 0.0005 - high * lean, 0), lambda a: (high * 0.9, -0.002 - high * lean, 0)])


# ---- things in front ---------------------------------------------------------------------------------------------------

class Front:
    """Finds the cloth's surface from the front (or any side)."""

    def __init__(self, *sheets):
        V, T, n = [], [], 0
        for s in sheets:
            V.append(s.v); T.append(s.t + n); n += len(s.v)
        self.tree = BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(T).tolist())

    def at(self, x, y, d=(0, 0, -1), z=0.6):
        d = np.array(d, float)
        o = np.array([x, y, 0.02]) - d * z
        q, n, _, _ = self.tree.ray_cast(Vector(o), Vector(d))
        if q is None:
            q, n, _, _ = self.tree.find_nearest(Vector((x, y, 0.15)))
        n = np.array(n)
        return np.array(q), n * (1 if n @ d < 0 else -1)


def disc(c, n, r=0.0055, h=0.0025, k=8):
    n = n / np.linalg.norm(n)
    a = np.cross(n, [0, 1.0, 0]); a /= np.linalg.norm(a)
    b = np.cross(n, a)
    th = np.linspace(0, 2 * math.pi, k, endpoint=False)
    ring = lambda q, z: [c + (a * math.cos(t) + b * math.sin(t)) * q + n * z for t in th]
    v = ring(r, 0) + ring(r, h * 0.7) + ring(r * 0.72, h) + [c + n * h * 0.8]
    f = [[i + k * j, (i + 1) % k + k * j, (i + 1) % k + k * (j + 1), i + k * (j + 1)][::-1] for j in range(2) for i in range(k)] + [[2 * k + i, 2 * k + (i + 1) % k, 3 * k][::-1] for i in range(k)]
    v = np.array(v)
    nn = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][2]] - v[f[0][0]])
    if nn @ (v[f[0][0]] - c) < 0:
        f = [q[::-1] for q in f]
    return v, f


def buttons(g, s, region, xs, ys, r=0.0055, front=None, h=0.0025):
    fr = front or Front(s)
    for y in ys:
        for x in np.atleast_1d(xs):
            q, n = fr.at(x, y)
            v, f = disc(q + n * 0.0008, n, r, h)
            g.bit(v, f, q, region, s)


def strip(m, fr, path, width, lift=0.004, cols=3, label=0, bow=0.0015):
    """A flat band that lies on the front: path [(x, y)], width(s) metres."""
    P = []
    pts = np.array(path, float)
    t = np.gradient(pts, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    for i, (x, y) in enumerate(pts):
        w = width(i / (len(pts) - 1)) if callable(width) else width
        sd = np.array([-t[i][1], t[i][0]])
        row = []
        for j in np.linspace(-1, 1, cols):
            q, n = fr.at(x + sd[0] * j * w / 2, y + sd[1] * j * w / 2)
            row.append(q + n * (lift + bow * (1 - j * j)) + np.array([0, 0, 0]))
        P.append(row)
    P = np.array(P)
    # stiff across: the middle does not follow every fold
    P[:, :, 2] = gaussian_filter1d(P[:, :, 2], 1.2, axis=0, mode="nearest")
    s = grid_sheet(m, P, label=label)
    n = np.cross(s.v[s.t[0, 1]] - s.v[s.t[0, 0]], s.v[s.t[0, 2]] - s.v[s.t[0, 0]])
    if n[2] < 0:
        s.t = s.t[:, ::-1]
    return s


def lump(rows):
    """Closed little body from rings of points (rows, k, 3)."""
    P = np.array(rows)
    a, k = P.shape[:2]
    f = [[i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j] for i in range(a - 1) for j in range(k)]
    f += [list(range(k))[::-1], [(a - 1) * k + j for j in range(k)]]
    v = P.reshape(-1, 3)
    c = v.mean(0)
    q = f[0]
    n = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]])
    if n @ (v[q[0]] - c) < 0:
        f = [x[::-1] for x in f]
    return v, f


def knot_of_tie(g, s, at, region, n, wide=0.040, high=0.036):
    up = np.array([0, 1.0, 0]) - n * n[1]
    up /= np.linalg.norm(up)
    sd = np.cross(up, n)
    rows = []
    for y, w, d in ((0.5, 1.0, 0.7), (0.25, 0.98, 1.0), (-0.35, 0.72, 1.0), (-0.5, 0.60, 0.7)):
        rows.append([at + up * high * y + sd * wide / 2 * w * x + n * 0.012 * d * z for x, z in ((-1, 0), (-0.75, 0.8), (0, 1.0), (0.75, 0.8), (1, 0), (0, -0.2))])
    v, f = lump(rows)
    g.bit(v, f, at, region, s)


def necktie(g, s, fr, region, y0, y1, wide=0.082, add=True):
    """Knot under the collar and the blade down to y1."""
    m = g.measure
    q, n = fr.at(0, y0)
    knot_of_tie(g, s, q + n * 0.006, region, n)
    ys = np.linspace(y0 - 0.012, y1, 15)
    W = lambda t: 0.034 + (wide - 0.034) * min(1, t / 0.88) if t < 0.93 else wide * (1 - (t - 0.93) / 0.07 * 0.97)
    blade = strip(m, fr, [(0, y) for y in ys], W, 0.006, 3, 60, 0.003)
    if add:
        g.add(blade, region, rim=False)
    return blade


def bow_tie(g, s, at, n, region, wide=0.115, high=0.048):
    up = np.array([0, 1.0, 0]) - n * n[1]
    up /= np.linalg.norm(up)
    sd = np.cross(up, n)
    for d in (1, -1):
        rows = []
        for t, h, z in ((0.05, 0.42, 0.55), (0.30, 0.74, 1.0), (0.70, 0.98, 0.75), (1.0, 0.95, 0.15)):
            rows.append([at + sd * d * wide / 2 * t + up * high / 2 * h * y + n * (0.004 + 0.012 * z * k) for y, k in ((-1, 0.2), (-0.55, 0.9), (0, 0.55), (0.55, 0.9), (1, 0.2), (0, -0.35))])
        v, f = lump(rows)
        g.bit(v, f, at, region, s)
    rows = [[at + up * high * 0.24 * y + sd * 0.0095 * w * x + n * (0.004 + 0.016 * z) for x, z in ((-1, 0), (-0.7, 0.85), (0.7, 0.85), (1, 0))] for y, w in ((-1, 0.85), (0, 1.0), (1, 0.85))]
    v, f = lump(rows)
    g.bit(v, f, at, region, s)


def buried(g, under, over, margin=0.03, deep=0.03):
    """Cut away what lies under another garment, but for a margin at its edges."""
    m = g.measure
    uv_, ov = bend(under.v, g.skin_of(under), m.M), bend(over.v, g.skin_of(over), m.M)
    tree = BVHTree.FromPolygons(ov.tolist(), over.t.tolist())
    n = normals(uv_, under.t)
    rim = over.way(over.rim())
    hid = np.zeros(len(uv_))
    for i, p in enumerate(uv_):
        q, _, f, d = tree.ray_cast(Vector(p - n[i] * 0.006), Vector(n[i]), deep)
        if q is not None:
            hid[i] = rim[over.t[f]].min()
    t = under.t
    k = ~(hid[t] > margin).all(1)
    under.t, under.label = t[k], under.label[k]
    under.f.pop("W", None)
    return under.tidy(0)
