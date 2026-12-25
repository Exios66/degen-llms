"""Modelling kit of the voxel things: solids are drawn straight into one grid of cubes, in metres.
Axes of the game: x to the right, y up, z towards the eye (the front of a thing looks to +z). Origin on the floor in the middle; x = 0 is the joint between two cubes, so a thing can be symmetric.

    v = V(.025)                                    a grid with cubes of 2.5 cm
    v.box(-.4, .4, 0, .3, -.2, .2, 'wood #4a2f1f')      a colour is "<stuff> <hex>", with " dye" if it can be tinted, or a pattern: grain(…), speck(…), bands(…)
    with v.at(0, .5, 0, rx=20): v.ball(0, 0, 0, .1, c='gold #c79a4e')
    v.old('sofa_2')                                a model of ../../props, part by part
What stays sharp (glass, screens, pictures, letters, flames) is a mesh in v.g, made with the kit of ../../props in ITS axes (z up, front to -y).
"""
import contextlib, math, os, sys
import numpy as np
from numba import njit

HERE = os.path.dirname(os.path.abspath(__file__)); PROPS = os.path.abspath(HERE + '/../../props'); sys.path[:0] = [PROPS, PROPS + '/models']
pi = math.pi; tau = 2 * pi

# rough, metal, own light, lacquer, sheen, how much cubes differ
STUFFS = {
    'matt': dict(rough=.8, vary=.05), 'plastic': dict(rough=.45, vary=.03), 'rubber': dict(rough=.85, vary=.03), 'paint': dict(rough=.4, vary=.03), 'lacquer': dict(rough=.35, coat=1, vary=.02), 'porcelain': dict(rough=.16, coat=.6, vary=.02),
    'cloth': dict(rough=.95, vary=.06), 'velvet': dict(rough=.85, sheen=.6, vary=.07), 'leather': dict(rough=.45, vary=.05), 'felt': dict(rough=.95, vary=.04), 'paper': dict(rough=.9, vary=.02),
    'wood': dict(rough=.42, coat=.4, vary=.05), 'bark': dict(rough=.92, vary=.12), 'marble': dict(rough=.13, vary=.03), 'stone': dict(rough=.85, vary=.07), 'soil': dict(rough=.95, vary=.18),
    'leaf': dict(rough=.55, vary=.09), 'petal': dict(rough=.7, vary=.05), 'skin': dict(rough=.45, vary=.02),
    'gold': dict(rough=.24, metal=1, vary=.05), 'steel': dict(rough=.38, metal=1, vary=.04), 'chrome': dict(rough=.09, metal=1, vary=.02),
    'soft': dict(rough=.7, glow=1.6, vary=.02), 'glow': dict(rough=.6, glow=5, vary=.02),
}
STUFF = {n: i for i, n in enumerate(STUFFS)}
hash3 = lambda i, j, k, s=0: ((np.asarray(i, np.int64) * 73856093 ^ np.asarray(j, np.int64) * 19349663 ^ np.asarray(k, np.int64) * 83492791 ^ s * 2654435761) * 2246822519 >> 7 & 0xffff) / 65536.


# ── patterns: functions of cells (i, j, k) and places (x, y, z) that name a tone ──
def speck(*cs, w=None, seed=0):
    """cubes of several tones strewn; w: shares"""
    w = np.cumsum(np.ones(len(cs)) if w is None else w); w = w / w[-1]
    return lambda i, j, k, x, y, z: (cs, np.searchsorted(w, hash3(i, j, k, seed)).clip(0, len(cs) - 1))


def grain(*cs, ax='x', n=9, thick=1, seed=0, w=None):
    """streaks along an axis: wood, brushed stone"""
    w = np.cumsum(np.ones(len(cs)) if w is None else w); w = w / w[-1]
    def f(i, j, k, x, y, z):
        a, b, c = dict(x=(i, j, k), y=(j, i, k), z=(k, i, j))[ax]; b = b // thick; c = c // thick; o = (hash3(b, c, 0, seed + 3) * n * 3).astype(int); return cs, np.searchsorted(w, hash3((a + o) // n, b, c, seed)).clip(0, len(cs) - 1)
    return f


def bands(fn, *cs):
    """fn(x, y, z) -> number of the tone"""
    return lambda i, j, k, x, y, z: (cs, np.clip(np.asarray(fn(x, y, z)).astype(int), 0, len(cs) - 1))


@njit(cache=True)
def _solid(T, S, o, h, nx, ny, nz):
    """how often the skin T (triangles) winds round the middle of every cell"""
    w = np.zeros((nx, ny, nz + 1), np.int32)
    for t in range(len(T)):
        ax, ay, az = T[t, 0]; bx, by, bz = T[t, 1]; cx, cy, cz = T[t, 2]; d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        if abs(d) < 1e-14: continue
        sg = 1 if d > 0 else -1
        i0 = max(0, int(math.floor((min(ax, bx, cx) - o[0]) / h - .5))); i1 = min(nx - 1, int(math.ceil((max(ax, bx, cx) - o[0]) / h))); j0 = max(0, int(math.floor((min(ay, by, cy) - o[1]) / h - .5))); j1 = min(ny - 1, int(math.ceil((max(ay, by, cy) - o[1]) / h)))
        for i in range(i0, i1 + 1):
            x = o[0] + (i + .5) * h
            for j in range(j0, j1 + 1):
                y = o[1] + (j + .5) * h; u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / d; v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / d; q = 1 - u - v
                if u < 0 or v < 0 or q < 0: continue
                z = u * az + v * bz + q * cz; k = int(math.ceil((z - o[2]) / h - .5)); w[i, j, min(max(k, 0), nz)] += sg
    out = np.zeros((nx, ny, nz), np.bool_)
    for i in range(nx):
        for j in range(ny):
            n = 0
            for k in range(nz): n += w[i, j, k]; out[i, j, k] = n != 0
    return out


@njit(cache=True)
def _sheet(T, o, h, nx, ny, nz):
    """one layer of cells along open skins, without holes: every triangle is drawn along the axis it faces most; number of the triangle + 1"""
    out = np.zeros((nx, ny, nz), np.int32); N = (nx, ny, nz)
    for t in range(len(T)):
        a = T[t, 0]; b = T[t, 1]; c = T[t, 2]; n = np.array([(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]); q = int(np.argmax(np.abs(n))); p = (q + 1) % 3; r = (q + 2) % 3; d = n[q]
        if abs(d) < 1e-14: continue
        p0 = int(math.floor((min(a[p], b[p], c[p]) - o[p]) / h)); p1 = int(math.floor((max(a[p], b[p], c[p]) - o[p]) / h)); r0 = int(math.floor((min(a[r], b[r], c[r]) - o[r]) / h)); r1 = int(math.floor((max(a[r], b[r], c[r]) - o[r]) / h))
        for i in range(p0, p1 + 1):
            for j in range(r0, r1 + 1):
                x = o[p] + (i + .5) * h; y = o[r] + (j + .5) * h; u = ((b[p] - x) * (c[r] - y) - (b[r] - y) * (c[p] - x)) / d; v = ((c[p] - x) * (a[r] - y) - (c[r] - y) * (a[p] - x)) / d; w = 1 - u - v
                if u < 0 or v < 0 or w < 0: continue
                z = u * a[q] + v * b[q] + w * c[q]; k = int(math.floor((z - o[q]) / h)); g = [0, 0, 0]; g[p] = i; g[r] = j; g[q] = k
                if 0 <= g[0] < N[0] and 0 <= g[1] < N[1] and 0 <= g[2] < N[2]: out[g[0], g[1], g[2]] = t + 1
    return out


def coverage(T, o, h, n, s=3):
    """share of every cell that lies inside"""
    q = _solid(T.astype(np.float64) + (1.3e-6, 2.1e-6, 1.7e-6), 0, np.asarray(o, float), h / s, n[0] * s, n[1] * s, n[2] * s); return q.reshape(n[0], s, n[1], s, n[2], s).mean((1, 3, 5))


def settle(f, least=.10):
    """shares -> filled or not: half full is full; what is thinner than a cube keeps one cube at its fullest place"""
    full = f >= .5; thin = (f >= least) & ~full
    if thin.any():
        p = np.pad(f, 1); best = np.zeros_like(f)
        for a in range(3):
            for d in (-1, 1): best = np.maximum(best, np.roll(p, d, a)[1:-1, 1:-1, 1:-1])
        full |= thin & (best <= f * 1.2)
    return full


SHARP = {'p_glass', 'p_screen', 'p_slot', 'p_flame', 'p_art', 'p_print', 'p_card', 'p_layout'}


class V:
    def __init__(s, cell=.025, seed=1):
        s.h = cell; s.lo = np.zeros(3, int); s.a = np.zeros((0, 0, 0), np.uint8); s.tones = [None]; s.names = {}; s.M = [np.eye(4)]; s.rng = np.random.default_rng(seed); s._g = None

    # ── tones ──
    def tone(s, c):
        if isinstance(c, (int, np.integer)): return int(c)
        if c not in s.names:
            w = c.split(); st = w[0] if w[0] in STUFFS else 'matt'; hexa = next(q for q in w if q[0] == '#').lstrip('#'); hexa = ''.join(q * 2 for q in hexa) if len(hexa) == 3 else hexa
            s.names[c] = len(s.tones); s.tones.append(dict(rgb=[int(hexa[i:i + 2], 16) for i in (0, 2, 4)], stuff=st, dye='dye' in w)); assert len(s.tones) < 255, 'too many tones'
        return s.names[c]
    def _toned(s, c, I, m):
        """tone numbers of the cells I (n, 3 global numbers)"""
        if not callable(c): return np.full(len(I), s.tone(c), np.uint8)
        p = (I + .5) * s.h; q = m(p); cs, n = c(I[:, 0], I[:, 1], I[:, 2], q[:, 0], q[:, 1], q[:, 2]); t = np.array([s.tone(e) if e is not None else 0 for e in cs]); return t[n].astype(np.uint8)

    # ── places ──
    @contextlib.contextmanager
    def at(s, x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1):
        a, b, c = (math.radians(q) for q in (rx, ry, rz)); X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
        M = np.eye(4); M[:3, :3] = Y @ X @ Z * np.asarray(k, float); M[:3, 3] = (x, y, z); s.M.append(s.M[-1] @ M); yield s; s.M.pop()
    def _in(s): W = np.linalg.inv(s.M[-1]); return lambda p: p @ W[:3, :3].T + W[:3, 3]
    def out(s, p): M = s.M[-1]; return np.asarray(p, float) @ M[:3, :3].T + M[:3, 3]
    def room(s, lo, hi):
        """makes the grid reach over the cells lo..hi (hi not included)"""
        lo = np.asarray(lo, int); hi = np.asarray(hi, int)
        if not s.a.size: s.lo = lo.copy(); s.a = np.zeros(np.maximum(hi - lo, 1), np.uint8); return
        a = np.minimum(lo, s.lo); b = np.maximum(hi, s.lo + s.a.shape)
        if (a < s.lo).any() or (b > s.lo + s.a.shape).any():
            n = np.zeros(b - a + 8, np.uint8); a = a - 4; o = s.lo - a; n[tuple(slice(o[i], o[i] + s.a.shape[i]) for i in range(3))] = s.a; s.a = n; s.lo = a
    def cells(s, lo, hi):
        """numbers of the cells that touch a box given in the present place"""
        c = s.out([[(lo, hi)[i >> q & 1][q] for q in range(3)] for i in range(8)]); return np.floor(c.min(0) / s.h - .01).astype(int), np.ceil(c.max(0) / s.h + .01).astype(int)

    # ── drawing ──
    def write(s, I, c, mode='add', m=None):
        """cells by number"""
        if not len(I): return
        I = np.asarray(I, int)
        if mode in ('add', 'under'): s.room(I.min(0), I.max(0) + 1)
        elif not s.a.size: return
        J = I - s.lo; ok = ((J >= 0) & (J < s.a.shape)).all(1); I, J = I[ok], J[ok]; now = s.a[J[:, 0], J[:, 1], J[:, 2]]
        if mode == 'under': k = now == 0
        elif mode in ('paint', 'cut'): k = now > 0
        else: k = np.ones(len(J), bool)
        J = J[k]; I = I[k]
        if mode == 'cut': s.a[J[:, 0], J[:, 1], J[:, 2]] = 0; return
        t = s._toned(c, I, m or s._in()); k = t > 0; J = J[k]; s.a[J[:, 0], J[:, 1], J[:, 2]] = t[k]
    def sdf(s, fn, lo, hi, c, mode='add'):
        """all cells whose middle has fn(x, y, z) <= 0, or true, in the present place, between the corners lo and hi"""
        a, b = s.cells(lo, hi); n = b - a
        for i in range(a[0], b[0], 64):
            G = np.stack(np.meshgrid(np.arange(i, min(i + 64, b[0])), np.arange(a[1], b[1]), np.arange(a[2], b[2]), indexing='ij'), -1).reshape(-1, 3); m = s._in(); p = m((G + .5) * s.h); r = fn(p[:, 0], p[:, 1], p[:, 2]); s.write(G[r if r.dtype == bool else r <= 1e-9], c, mode, m)
    def box(s, x0, x1, y0, y1, z0, z1, c='matt #fff', r=0, mode='add'):
        """r: rounded edges; sides thinner than a cube become one cube"""
        lo, hi = np.sort(np.array([(x0, y0, z0), (x1, y1, z1)], float), 0); M = s.M[-1][:3, :3]
        if np.allclose(np.abs(M).max(0), np.abs(M).sum(0)) and not r:      # upright: whole cells
            a = s.out(lo); b = s.out(hi); a, b = np.minimum(a, b) / s.h, np.maximum(a, b) / s.h; i = np.round(a + 1e-6).astype(int); j = np.round(b + 1e-6).astype(int); t = j <= i; i[t] = np.floor((a + b) / 2 + 1e-6)[t].astype(int); j[t] = i[t] + 1
            s.write(np.stack(np.meshgrid(*(np.arange(p, q) for p, q in zip(i, j)), indexing='ij'), -1).reshape(-1, 3), c, mode); return
        k = np.abs(np.linalg.norm(M, axis=0)); th = s.h * .5 / k; m = (lo + hi) / 2; e = np.maximum((hi - lo) / 2, th * 1.02)
        def f(x, y, z):
            q = np.stack([np.abs(x - m[0]) - e[0] + r, np.abs(y - m[1]) - e[1] + r, np.abs(z - m[2]) - e[2] + r]); return np.sqrt((np.maximum(q, 0) ** 2).sum(0)) + np.minimum(q.max(0), 0) - r
        s.sdf(f, m - e, m + e, c, mode)
    def ball(s, x, y, z, rx, ry=None, rz=None, c='matt #fff', p=2., mode='add', cut=None):
        """p > 2: rather a cushion than a ball; cut(x, y, z): only where that holds"""
        ry = rx if ry is None else ry; rz = rx if rz is None else rz; f = lambda X, Y, Z: (np.abs((X - x) / rx) ** p + np.abs((Y - y) / ry) ** p + np.abs((Z - z) / rz) ** p <= 1) & (True if cut is None else cut(X, Y, Z)); s.sdf(f, (x - rx, y - ry, z - rz), (x + rx, y + ry, z + rz), c, mode)
    def cyl(s, x, z, y0, y1, r, r2=None, c='matt #fff', ax='y', mode='add', hole=0):
        """a drum round an axis through (x, z), from y0 to y1; ax 'x' or 'z': lying, and then (x, z) are (z, y) or (x, y)"""
        s.lathe([(r, y0), (r if r2 is None else r2, y1)], x, z, c, ax, mode, hole=hole)
    def lathe(s, P, x=0, z=0, c='matt #fff', ax='y', mode='add', hole=0, sq=2.):
        """turned: P [(radius, height), …] upwards; hole: radius left open (or its own list); sq > 2: rounded square"""
        P = np.asarray(P, float); R = P[:, 0].max(); y0, y1 = P[0, 1], P[-1, 1]; yy = P[:, 1] + np.arange(len(P)) * 1e-9
        if y1 - y0 < s.h * .999: m = (y0 + y1) / 2; m = (math.floor(m / s.h + 1e-6) + .5) * s.h; y0, y1 = m - s.h * .5, m + s.h * .5; yy = np.linspace(y0, y1, len(P))
        def f(X, Y, Z):
            a, b, u = dict(y=(X, Z, Y), x=(Z, Y, X), z=(X, Y, Z))[ax]; d = (np.abs(a - x) ** sq + np.abs(b - z) ** sq) ** (1 / sq); q = np.interp(u, yy, P[:, 0]); k = (d <= np.maximum(q, s.h * .30)) & (u >= y0 - 1e-6) & (u <= y1 + 1e-6)
            if np.ndim(hole) or hole: k &= d > (np.interp(u, np.asarray(hole)[:, 1], np.asarray(hole)[:, 0], left=0, right=0) if np.ndim(hole) else hole)
            return k
        o = dict(y=((x - R, y0, z - R), (x + R, y1, z + R)), x=((y0, z - R, x - R), (y1, z + R, x + R)), z=((x - R, z - R, y0), (x + R, z + R, y1)))[ax]; s.sdf(f, *o, c, mode)
    def poly(s, P, z0, z1, c='matt #fff', ax='z', mode='add', holes=()):
        """an outline in the plane across ax, from z0 to z1. ax z: (x, y); y: (x, z); x: (z, y)"""
        def ins(P, a, b):
            P = np.asarray(P, float); q = np.zeros(len(a), bool); j = len(P) - 1
            for i in range(len(P)): (x0, y0), (x1, y1) = P[i], P[j]; q ^= ((y0 > b) != (y1 > b)) & (a < (x1 - x0) * (b - y0) / (y1 - y0 + 1e-15) + x0); j = i
            return q
        if z1 - z0 < s.h: m = (math.floor((z0 + z1) / 2 / s.h + 1e-6) + .5) * s.h; z0, z1 = m - s.h * .5, m + s.h * .5
        def f(X, Y, Z):
            a, b, u = dict(z=(X, Y, Z), y=(X, Z, Y), x=(Z, Y, X))[ax]; k = (u >= z0 - 1e-6) & (u <= z1 + 1e-6); i = np.flatnonzero(k); q = ins(P, a[i], b[i])
            for h in holes: q &= ~ins(h, a[i], b[i])
            k[i] = q; return k
        Q = np.asarray(P, float); a0, b0 = Q.min(0); a1, b1 = Q.max(0); s.sdf(f, *dict(z=((a0, b0, z0), (a1, b1, z1)), y=((a0, z0, b0), (a1, z1, b1)), x=((z0, b0, a0), (z1, b1, a1)))[ax], c, mode)
    def line(s, P, c='matt #fff', mode='add', closed=False, w=1):
        """a rod one cube thick along points: every step goes on by its longest side, so there is never a crumb beside it; w: cubes across"""
        P = [np.asarray(p, float) for p in P]; P = P + P[:1] if closed else P; Q = s.out(P) / s.h; I = []
        for a, b in zip(Q[:-1], Q[1:]):
            n = max(1, int(math.ceil(np.abs(b - a).max() * 1.0001))); I.append(np.floor(a + (b - a) * (np.arange(n + 1) / n)[:, None] + 1e-6))
        I = np.concatenate(I).astype(int); I = I[np.r_[True, (np.diff(I, axis=0) != 0).any(1)]]
        if w > 1: o = np.arange(w) - (w - 1) // 2; I = (I[:, None] + np.stack(np.meshgrid(o, o, o, indexing='ij'), -1).reshape(-1, 3)).reshape(-1, 3)
        s.write(np.unique(I, axis=0), c, mode)
    def tube(s, P, r, c='matt #fff', n=0, closed=False, mode='add'):
        """a rod along a curve; r: number or list along the way; thinner than a cube: a line"""
        P = np.asarray(P, float); P = spline(P, n, closed) if n else P; k = np.abs(np.linalg.norm(s.M[-1][:3, 0])); R = np.full(len(P), float(r)) if np.isscalar(r) else np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r)
        if R.max() * k < s.h * .72: s.line(P, c, mode, closed); return
        A, B, a, b = (P, np.roll(P, -1, 0), R, np.roll(R, -1)) if closed else (P[:-1], P[1:], R[:-1], R[1:])
        for p, q, u, w in zip(A, B, a, b):
            d = q - p; L = d @ d + 1e-12; m = max(u, w); lo = np.minimum(p, q) - m; hi = np.maximum(p, q) + m
            def f(X, Y, Z): t = (((X - p[0]) * d[0] + (Y - p[1]) * d[1] + (Z - p[2]) * d[2]) / L).clip(0, 1); return (X - p[0] - d[0] * t) ** 2 + (Y - p[1] - d[1] * t) ** 2 + (Z - p[2] - d[2] * t) ** 2 <= (u + (w - u) * t) ** 2
            s.sdf(f, lo, hi, c, mode)
        if s.h * .72 <= R.max() * k < s.h * 1.1: s.line(P, c, 'under', closed)
    def ring(s, R, r, x=0, y=0, z=0, c='matt #fff', ax='y', n=48, mode='add'):
        """a hoop; ax: what it goes round"""
        k = s.h; T = np.linspace(0, tau, max(n, int(R * 10 / k)), endpoint=False); e = lambda t: dict(y=(x + R * math.cos(t), y, z + R * math.sin(t)), x=(x, y + R * math.cos(t), z + R * math.sin(t)), z=(x + R * math.cos(t), y + R * math.sin(t), z))[ax]; s.tube([e(t) for t in T], r, c, closed=True, mode=mode)
    def hull(s, fn, us, vs, c, thick=0, mode='add', wu=False):
        """a skin fn(u, v) -> (x, y, z), one cube thick or `thick` metres (cloth, shells); no holes"""
        U = np.linspace(0, 1, us + 1); W = np.linspace(0, 1, vs + 1); P = np.array([[fn(u, w) for u in U] for w in W], float); q = P.reshape(-1, 3); w = us + 1; T = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(vs) for i in range(us)]; T = np.array([(a, b, d) for a, b, d, e in T] + [(a, d, e) for a, b, d, e in T]); s.skin(q[T], c, thick, mode)
    def skin(s, T, c, thick=0, mode='add'):
        """open triangles (n, 3, 3) in the present place"""
        T = s.out(np.asarray(T, float).reshape(-1, 3)).reshape(-1, 3, 3); lo = np.floor(T.min((0, 1)) / s.h).astype(int) - 1; n = np.ceil(T.max((0, 1)) / s.h).astype(int) + 2 - lo; q = _sheet(T, lo * s.h, s.h, *n) > 0; I = np.argwhere(q) + lo
        if thick > s.h: r = int(round(thick / s.h)) // 2 + 1; o = np.stack(np.meshgrid(*[np.arange(-r, r + 1)] * 3, indexing='ij'), -1).reshape(-1, 3); o = o[(o ** 2).sum(1) <= (thick / s.h / 2) ** 2]; I = np.unique((I[:, None] + o).reshape(-1, 3), axis=0)
        s.write(I, c, mode)

    # ── what exists: the meshes of ../../props ──
    @property
    def g(s):
        if s._g is None: import kit; s._g = kit.G()
        return s._g
    def old(s, name, cube=lambda p, i: True, paint=None, least=.10, keep=SHARP, **over):
        """a model of ../../props: every part into the grid, in the order it was made; what must stay sharp goes to s.g. cube(part, number): False leaves a part out, 'cubes' makes cubes of what would stay sharp; paint(part, number, colour): another colour"""
        import kit, reg; reg.REG or old_models(); r = reg.REG[name]; g = kit.G(seed=over.pop('seed', r['seed'])); words = set(); text = g.text
        def told(*a, **k): p = text(*a, **k); words.add(id(p)); return p
        g.text = told; r['fn'](g, **over); s.take(g.parts, cube, paint, least, keep, words); s.lift()
    def lift(s):
        """pictures and letters that cubes have swallowed come out to just over them"""
        import kit
        for p in s.g.parts:
            if len(p.f) > 4000 or not len(p.f): continue
            T = np.array([(f[0], f[j], f[j + 1]) for f in p.f for j in range(1, len(f) - 1)]); v = p.v @ SWAP.T; q = v[T]; n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); a = np.linalg.norm(n, axis=1); one = np.linalg.norm(n.sum(0)); flat = one > .9 * a.sum(); solid_ = id(p) in s.words
            if kit.NAMES[p.m] == 'p_print' and not flat and a.sum():      # labels stand off their bottles
                t = p.v[T]; w = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); o = np.zeros_like(p.v); [np.add.at(o, T[:, j], w) for j in range(3)]; p.v = p.v + o / (np.linalg.norm(o, axis=1, keepdims=True) + 1e-12) * .0011; continue
            if not (flat or solid_) or a.sum() == 0: continue
            k = a.argmax(); d = n.sum(0) / one if flat else n[k] / a[k]; rng = np.random.default_rng(1); i = rng.choice(len(T), 300, p=a / a.sum()); w = rng.dirichlet((1, 1, 1), 300); pts = (q[i] * w[..., None]).sum(1)
            def out(d):
                x = pts if flat else pts[(pts @ d) > (pts @ d).max() - 1e-4]
                for m in np.arange(0, 3.01, .125) * s.h:
                    I = np.floor((x + d * (m + .0006)) / s.h).astype(int) - s.lo; ok = ((I >= 0) & (I < s.a.shape)).all(1); hit = np.zeros(len(x), bool); hit[ok] = s.a[tuple(I[ok].T)] > 0
                    if hit.mean() < .08: return m + (.0012 if m else 0)
                return 9.
            m = out(d) if flat else min(((out(d), 0), (out(-d), 1))); e = d
            if not flat: m, o = m; e = -d if o else d
            if 0 < m < 9: p.v = p.v + (e * m) @ SWAP
    def take(s, parts, cube=lambda p, i: True, paint=None, least=.10, keep=SHARP, words=()):
        import kit; P = s.M[-1]; s.words = words
        for i, p in enumerate(parts):
            if not len(p.f): continue
            q = cube(p, i)
            if q is False: continue
            nm = kit.NAMES[p.m]
            if id(p) in words and nm not in ('p_glow', 'p_soft'): m = kit.MATS[nm]['mean']; p.m = kit.NAMES.index('p_plain'); p.c = p.c * (m, m, m, 1)      # letters
            if (nm in keep or id(p) in words) and q != 'cubes':
                if s.M[-1] is not s.M[0]: Q = SWAP.T @ P[:3, :3] @ SWAP; p.v = p.v @ Q.T + SWAP.T @ P[:3, 3]
                s.g.parts.append(p); continue
            s.part(p, None if paint is None else paint(p, i, col(p)), least)
    def part(s, p, c=None, least=.10):
        import kit; v = s.out(p.v @ SWAP.T); T = v[np.array([(f[0], f[j], f[j + 1]) for f in p.f for j in range(1, len(f) - 1)])]; lo = np.floor(T.min((0, 1)) / s.h).astype(int) - 1; n = np.ceil(T.max((0, 1)) / s.h).astype(int) + 2 - lo
        full = settle(coverage(T, lo * s.h, s.h, n), least) if kit.closed(p) else _sheet(T, lo * s.h, s.h, *n) > 0
        I = np.argwhere(full) + lo
        if not len(I): return
        if c is not None or p.c.ndim == 1: s.write(I, c if c is not None else tone_of(p)); return
        from scipy.spatial import cKDTree      # a part of several colours: every cube takes that of the nearest face
        L = np.cumsum([0] + [len(f) for f in p.f])[:-1]; m = kit.MATS[kit.NAMES[p.m]]['mean']; F = np.repeat(np.arange(len(p.f)), [len(f) - 2 for f in p.f]); C = np.array([p.c[L[f]:L[f] + len(p.f[f]), :3].mean(0) for f in range(len(p.f))]) * m; a = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2; k = np.ceil(a / s.h ** 2 * 4 + 1).astype(int); K = np.repeat(np.arange(len(T)), k); w = s.rng.dirichlet((1, 1, 1), len(K)); q = (T[K] * w[..., None]).sum(1); _, j = cKDTree(q).query((I + .5) * s.h); h = np.array([hexa(x) for x in C[F[K[j]]].round(3)]); st = OLD.get(kit.NAMES[p.m], 'matt')
        for u in np.unique(h): s.write(I[h == u], f'{st} {u}')

    # ── tidying ──
    def mirror(s, ax='x', side=1):
        """the half on the positive side counts for both"""
        a = 'xyz'.index(ax); e = max(-s.lo[a], s.lo[a] + s.a.shape[a]); lo = s.lo.copy(); hi = s.lo + s.a.shape; lo[a] = -e; hi[a] = e; s.room(lo, hi); m = np.arange(s.a.shape[a]) + s.lo[a]; g = np.where(m < 0, -1 - m, m) if side > 0 else np.where(m < 0, m, -1 - m); j = g - s.lo[a]; ok = (j >= 0) & (j < s.a.shape[a]); q = np.take(s.a, j.clip(0, s.a.shape[a] - 1), a); q[tuple(slice(None) if i != a else ~ok for i in range(3))] = 0; s.a = q
    def tidy(s, least=6, pits=True):
        """no crumbs: loose bits of fewer than `least` cubes go, single pits are filled"""
        from scipy import ndimage
        if pits:
            p = np.pad(s.a, 1); n = sum((np.roll(p, d, a) > 0).astype(int) for a in range(3) for d in (-1, 1))[1:-1, 1:-1, 1:-1]; I = np.argwhere((s.a == 0) & (n >= 5))
            for i, j, k in I: q = [p[i + 1 + x, j + 1 + y, k + 1 + z] for x, y, z in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]; q = [e for e in q if e]; s.a[i, j, k] = max(set(q), key=q.count)
        if least:
            L, n = ndimage.label(s.a > 0, np.ones((3, 3, 3)))
            if n > 1: c = np.bincount(L.ravel()); s.a[(c < least)[L]] = 0
    def trim(s):
        I = np.argwhere(s.a > 0)
        if not len(I): s.a = np.zeros((1, 1, 1), np.uint8); s.lo = np.zeros(3, int); return s      # nothing but sharp parts
        lo = I.min(0); hi = I.max(0) + 1; s.a = s.a[tuple(slice(p, q) for p, q in zip(lo, hi))].copy(); s.lo = s.lo + lo; return s
    def half(s, least=.2):
        """the same with cubes twice as large"""
        o = V(s.h * 2); o.tones = s.tones; o.names = s.names; o._g = s._g; lo = np.floor(s.lo / 2).astype(int); pad = s.lo - lo * 2; n = (np.array(s.a.shape) + pad + 1) // 2; b = np.zeros(n * 2, np.uint8); b[tuple(slice(pad[i], pad[i] + s.a.shape[i]) for i in range(3))] = s.a; q = b.reshape(n[0], 2, n[1], 2, n[2], 2).transpose(0, 2, 4, 1, 3, 5).reshape(*n, 8); full = settle((q > 0).mean(-1), least)
        cnt = np.zeros((*n, len(s.tones)), np.uint8)
        for e in range(8): np.put_along_axis(cnt, q[..., e:e + 1], np.take_along_axis(cnt, q[..., e:e + 1], -1) + 1, -1)
        cnt[..., 0] = 0; o.a = (cnt.argmax(-1) * full).astype(np.uint8); o.lo = lo; o.bare(); return o
    def bare(s):
        """take away what would now cover a sharp picture: the larger cubes stand a little farther out"""
        import kit; full = s.a > 0
        for p in s._g.parts if s._g is not None else ():
            if kit.NAMES[p.m] not in PICTURES: continue
            t = p.v[np.concatenate([np.array([(f[0], f[j], f[j + 1]) for j in range(1, len(f) - 1)]) for f in p.f])] @ SWAP.T; w = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); ar = np.linalg.norm(w, axis=1)
            for q, k, a in zip(t, w, ar):
                if a < 1e-9: continue
                n = int(max(np.linalg.norm(q[1] - q[0]), np.linalg.norm(q[2] - q[0]), np.linalg.norm(q[2] - q[1])) / s.h * 2) + 2; u, v = np.meshgrid(np.arange(n) + .5, np.arange(n) + .5); u = u.ravel() / n; v = v.ravel() / n; in_ = u + v < 1; u = u[in_][:, None]; v = v[in_][:, None]
                at = lambda d: np.floor((q[0] + (q[1] - q[0]) * u + (q[2] - q[0]) * v + k / a * d) / s.h).astype(int) - s.lo; i, b = at(.0015), at(-.9 * s.h); ok = ((i >= 0) & (i < s.a.shape) & (b >= 0) & (b < s.a.shape)).all(1); i, b = i[ok], b[ok]; i = i[full[tuple(b.T)]]; s.a[tuple(i.T)] = 0      # only where something stays behind it
    def count(s): return int((s.a > 0).sum())


PICTURES = ('p_print', 'p_art', 'p_screen', 'p_layout', 'p_card', 'p_slot')
SWAP = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)      # Blender's axes to the game's
OLD = {'p_chrome': 'chrome', 'p_metal': 'gold', 'p_steel': 'steel', 'p_paint': 'paint', 'p_gloss': 'lacquer', 'p_car': 'lacquer', 'p_plastic': 'plastic', 'p_rubber': 'rubber', 'p_wood': 'wood', 'p_dark': 'wood', 'p_leather': 'leather', 'p_velvet': 'velvet', 'p_linen': 'cloth', 'p_boucle': 'cloth', 'p_carpet': 'cloth', 'p_felt': 'felt', 'p_marble': 'marble', 'p_concrete': 'stone', 'p_stucco': 'stone', 'p_terracotta': 'stone', 'p_gravel': 'soil', 'p_rock': 'stone', 'p_bark': 'bark', 'p_porcelain': 'porcelain', 'p_plain': 'matt', 'p_skin': 'skin', 'p_dglass': 'lacquer', 'p_glow': 'glow', 'p_soft': 'soft', 'p_leaf': 'leaf', 'p_art': 'paper', 'p_print': 'paper'}
def hexa(c): c = np.clip(np.asarray(c, float), 0, 1); q = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); return '#%02x%02x%02x' % tuple(int(round(x * 255)) for x in q)
def col(p): import kit; return hexa((p.c if p.c.ndim == 1 else p.c.mean(0))[:3] * kit.MATS[kit.NAMES[p.m]]['mean'])
def shade_of(c, k): return '#' + ''.join(f'{round(int(c[i:i + 2], 16) * k):02x}' for i in (1, 3, 5))


def tone_of(p): import kit; st = OLD.get(kit.NAMES[p.m], 'matt'); c = col(p); c = champagne(c) if st in ("gold", "steel", "chrome") else c; return f'{st} {shade_of(c, .82) if st == "chrome" else c}'
def champagne(c):
    """the brass of ../../props is near to orange in warm light: it becomes that of the house, light and dark kept; steel stays"""
    q = np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float); return '#%02x%02x%02x' % tuple(int(x) for x in np.array([223, 194, 140]) * min(1.05, (q.max() / 205) ** .8)) if q[0] > q[2] * 1.45 and q[1] > q[2] else c
def spline(P, n, closed=False): import kit; return kit.spline(P, n, closed)


# ── list of the things ──

# ── what stays sharp: panes and pictures ──
PANE = (.30, .35, .36, .34); TINT = (.10, .12, .13, .55)


class Path:
    """an outline that can say which points lie in it"""
    def __init__(s, P): s.P = np.asarray(P, float)
    def contains_points(s, q):
        a, b = q[:, 0], q[:, 1]; k = np.zeros(len(a), bool); j = len(s.P) - 1
        for i in range(len(s.P)): (x0, y0), (x1, y1) = s.P[i], s.P[j]; k ^= ((y0 > b) != (y1 > b)) & (a < (x1 - x0) * (b - y0) / (y1 - y0 + 1e-15) + x0); j = i
        return k


def string(v, P, r=.0035, c='#ece4d2'):
    """a thread: thinner than any cube, so it is drawn as one"""
    v.g.tube([(x, -z, y) for x, y, z in P], r, 'linen', c, n=16, seg=4)


def pane(v, P, c=PANE):
    """a flat pane of glass through four corners (x, y, z): lower left, lower right, upper right, upper left, seen from outside"""
    a, b, d, e = (np.array((p[0], -p[2], p[1]), float) for p in P); v.g.grid(lambda u, w: tuple((a * (1 - u) + b * u) * (1 - w) + (e * (1 - u) + d * u) * w), 1, 1, m='glass', c=c)


def sign(v, w, h, rect, at, turn=0, m='art'):
    """a sharp picture at (x, y, z); turn 0 looks to the front, 90 to +x"""
    import kit; v.g.quad(w, h, kit.ART(rect), (at[0], -at[2], at[1]), (90, 0, turn), m=m)


REG = {}
def thing(name, cell=.025, seed=1, hang=False, **meta):
    """meta: tidy (least number of cubes of a loose bit), far (False: no far level of its own), dye"""
    def d(f): REG[name] = dict(fn=f, cell=cell, seed=seed, hang=hang, **meta); return f
    return d
def make(name):
    r = REG[name]; v = V(r['cell'], r['seed']); r['fn'](v); r.get('tidy', 6) is not None and v.tidy(r.get('tidy', 6)); return v.trim()
def modules():
    """all of models/*.py; under names of their own, since ../../props has files of the same name"""
    import glob, importlib.util
    for f in sorted(glob.glob(HERE + "/models/*.py"), key=lambda f: (0 if "lobby" in f else 1 if "bloom" in f else 2, f)): n = 'vox_' + os.path.basename(f)[:-3]; m = importlib.util.spec_from_file_location(n, f); q = importlib.util.module_from_spec(m); sys.modules[n] = q; m.loader.exec_module(q)
def old_models():
    import glob, importlib
    for f in sorted(glob.glob(PROPS + '/models/*.py')): importlib.import_module(os.path.basename(f)[:-3])
