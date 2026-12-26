"""A sunken temple: warm sandstone with carved fishes, calm colossal faces, roots, the sea bed, a tunnel of bronze ribs and glass."""
import math
import numpy as np
from masonry import CELL, noise, dice, speck, veins
from cubes_street import *
from cubes_nile import nile
from cubes_shore import Plan, soft


def reef(H):
    """the stuffs of the temple besides those of cubes_nile"""
    T = nile(H, looks(H)); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    def blocks(i, j, k):      # courses of 45 cm that do not lie quite even, moss in the joints and where water runs down
        c = j // 9; u = i + k + (c * 7) % 13; n = noise(i * .06, j * .02, k * .06, 201) + .4 * noise(i * .3, j * .12, k * .3, 202); t = np.searchsorted([.40, .72], dice(u // 17, c, 0 * k, 203)); t = np.where((j % 9 == 0) | (u % 17 == 0), 3, t); return np.where(n > .62, 4, np.where((n > .46) & (dice(i, j, k, 204) > .5), 5, t))
    one('temple', [0xc2935a, 0xb0804a, 0xd2a86c, 0x7d5630, 0x5c6b32, 0x75803e], blocks, rough=.72, vary=.08); worn = lambda s: (lambda i, j, k: np.where(noise(i * .10, j * .05, k * .10, s) + .5 * noise(i * .4, j * .2, k * .4, s + 1) > .62, 3, np.searchsorted([.5, .8], dice(i, j, k, s + 2))))
    one('carved', [0xd6a866, 0xc7985a, 0xe2b878, 0x788042], worn(210), rough=.66, vary=.06); one('hollow', [0x8f6638, 0x83592f], speck([2, 1], 214), rough=.8, vary=.08); one('fired', [0xb8643a, 0xa95830], speck([2, 1], 215), rough=.6, vary=.07)
    one('sand', [0xdcc394, 0xd2b783, 0xe6d0a5], speck([3, 2, 2], 220), rough=.95, vary=.08); one('sand2', [0xd2b985, 0xc9ae79], speck([2, 1], 221), rough=.95, vary=.08); one('reefrock', [0x7d6a5c, 0x6c5a50, 0x8d7867, 0x7a4f66, 0x5c6b48], lambda i, j, k: np.where(noise(i * .13, j * .13, k * .13, 222) > .40, 3, np.where(noise(i * .10, j * .13, k * .11, 223) > .42, 4, np.searchsorted([.4, .75], dice(i, j, k, 224)))), rough=.9, vary=.12)
    one('verdigris', [0x3f8f82, 0x4a9c8c, 0x35796e, 0xa8804a], lambda i, j, k: np.where(noise(i * .12, j * .12, k * .12, 226) > .30, 3, np.searchsorted([.5, .8], dice(i, j, k, 227))), rough=.42, metal=.7, vary=.08, tilt=.3); one('bronze', [0xc49352, 0xb58344], speck([2, 1], 228), rough=.30, metal=1, vary=.06, tilt=.35)
    one('root', [0x7a6448, 0x6a5540, 0x8c7657], speck([2, 2, 1], 230), rough=.9, vary=.12); one('moss', [0x5f7a34, 0x718c3e, 0x4e6a2c], speck([2, 2, 1], 231), rough=.95, vary=.15); one('water_stone', [0x10333d, 0x133d48, 0x0d2a34], speck([3, 2, 1], 232, 5), rough=.12, vary=.06, tilt=.08); one('basalt', [0x15191e, 0x1b2026, 0x20262d], speck([3, 2, 1], 233), rough=.13, vary=.05, tilt=.08); one('abyss', [0x0c4a63, 0x0e5570], speck([2, 1], 234, 9), rough=.9, vary=.05)
    one('gilt', [0xe0a840, 0xd0942f, 0xf0c060], speck([3, 2, 1], 233), rough=.30, metal=.85, vary=.08, tilt=.3)
    one('ember', [0xffc27a], rough=.4, glow=3.0, vary=0); one('aqua_glow', [0x7fe9ff], rough=.4, glow=2.2, vary=0); one('eye_glow', [0x6ff2ff], rough=.4, glow=5, vary=0); return T


class Clay:
    """a body of soft balls, bars and strings, in a box of its own, set into the hall as cubes; metres in its own measure, looking +z"""
    def __init__(s, lo, hi, cell): s.cell = cell; s.lo = np.array(lo, float); s.n = np.ceil((np.array(hi) - s.lo) / cell).astype(int); s.X, s.Y, s.Z = (s.lo[a] + (np.arange(s.n[a]) + .5) * cell for a in range(3)); s.X, s.Y, s.Z = s.X[:, None, None], s.Y[None, :, None], s.Z[None, None]; s.d = np.full(tuple(s.n), 9., np.float32)
    def mix(s, e, k=.02, cut=False): e = -e if cut else e; d = s.d; h = np.clip(.5 + .5 * ((e - d) if not cut else (d - e)) / max(k, 1e-6), 0, 1); s.d = ((e * (1 - h) + d * h - k * h * (1 - h)) if not cut else (e * (1 - h) + d * h + k * h * (1 - h))).astype(np.float32)
    def ball(s, c, r, k=.02, cut=False, turn=0):
        x, y, z = s.X - c[0], s.Y - c[1], s.Z - c[2]; a = math.radians(turn); x, z = x * math.cos(a) - z * math.sin(a), x * math.sin(a) + z * math.cos(a); q = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); s.mix((q - 1) * min(r) if min(r) < .3 * max(r) else (q - 1) * (sum(r) / 3), k, cut)
    def block(s, c, r, k=.02, e=.03): q = [np.abs(p - m) - w + e for p, m, w in zip((s.X, s.Y, s.Z), c, r)]; s.mix(np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - e, k)
    def way(s, P, r, k=.02, cut=False):
        P = np.array(P, float); r = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, np.size(r)), np.atleast_1d(r)); e = None
        for a, b, ra, rb in zip(P[:-1], P[1:], r[:-1], r[1:]): v = b - a; t = np.clip(((s.X - a[0]) * v[0] + (s.Y - a[1]) * v[1] + (s.Z - a[2]) * v[2]) / (v @ v + 1e-9), 0, 1); f = np.sqrt((s.X - a[0] - t * v[0]) ** 2 + (s.Y - a[1] - t * v[1]) ** 2 + (s.Z - a[2] - t * v[2]) ** 2) - (ra + (rb - ra) * t); e = f if e is None else np.minimum(e, f)
        s.mix(e, k, cut)
    def drum(s, y, h, r, k=.02, flat=1.15): s.mix(np.maximum(np.hypot(s.X / flat, s.Z) - r, np.abs(s.Y - y) - h / 2), k)
    def set(s, H, at, turn, look, scale=1., only=None):
        """turn 0 looks south, 90 east; only quarter turns keep the cubes whole, others are sampled anew"""
        g = CELL if s.cell * scale < .04 else .05; m = int(round(g / CELL)); a = math.radians(turn); c, w = math.cos(a), math.sin(a); r = np.abs(np.r_[s.lo, s.lo + s.n * s.cell]).reshape(2, 3).max(0) * scale; e = math.hypot(r[0], r[2]); lo = [H.c(at[0] - e, 0) // 2 * 2, H.c(at[1] + s.lo[1] * scale, 1) // 2 * 2, H.c(at[2] - e, 2) // 2 * 2]; hi = [H.c(at[0] + e, 0), H.c(at[1] + (s.lo[1] + s.n[1] * s.cell) * scale, 1), H.c(at[2] + e, 2)]
        ax = [(np.arange(p, q, m) + int(b) + m / 2) * CELL - o for p, q, b, o in zip(lo, hi, H.lo, at)]; X, Y, Z = np.meshgrid(*ax, indexing='ij'); u, v = X * c - Z * w, X * w + Z * c; I = [np.floor((p / scale - b) / s.cell).astype(int) for p, b in zip((u, Y, v), s.lo)]; ok = np.logical_and.reduce([(i >= 0) & (i < n) for i, n in zip(I, s.n)]); full = np.zeros(X.shape, bool); full[ok] = s.d[I[0][ok], I[1][ok], I[2][ok]] < 0
        if only is not None: full &= only(X + at[0], Y + at[1], Z + at[2])
        full = full.repeat(m, 0).repeat(m, 1).repeat(m, 2); b = [min(p + n, H.shape[k]) - p for k, (p, n) in enumerate(zip(lo, full.shape))]; assert min(lo) >= 0, (at, lo); H.cells(*lo, *[p + n for p, n in zip(lo, b)], look, full[:b[0], :b[1], :b[2]])


_face = {}
def face(cell=.02):
    """a calm face under a tiered crown, 2.75 high and 2 wide, its back at z = -.6; lids lowered, lips that nearly smile"""
    if cell in _face: return _face[cell]
    s = Clay((-1.12, -.1, -.6), (1.12, 2.95, 1.08), cell); b = s.ball
    s.block((0, .16, .02), (.98, .26, .74), .05); b((0, 1.45, 0), (.80, .98, .66), .1); b((0, .92, .10), (.66, .56, .60), .16); b((0, .66, .50), (.24, .17, .20), .14); s.block((0, .40, .1), (.62, .2, .5), .1, .12)
    for q in (-1, 1):
        b((q * .43, 1.14, .38), (.27, .27, .24), .14); s.way([(q * .10, 1.72, .70), (q * .27, 1.80, .68), (q * .46, 1.75, .575), (q * .62, 1.60, .39)], [.050, .058, .054, .03], .04); b((q * .32, 1.53, .72), (.27, .15, .20), .05, True); b((q * .315, 1.515, .475), (.245, .150, .175), .02)
        s.way([(q * .09, 1.50, .61), (q * .20, 1.440, .652), (q * .33, 1.425, .645), (q * .46, 1.46, .58), (q * .56, 1.53, .47)], [.020, .030, .032, .028, .016], .012); s.way([(q * .10, 1.528, .640), (q * .21, 1.486, .690), (q * .33, 1.472, .680), (q * .45, 1.500, .615), (q * .54, 1.55, .50)], .017, .008, True); b((q * .115, 1.215, .70), (.085, .075, .10), .05); b((q * .072, 1.160, .79), (.030, .022, .04), .02, True)
        s.way([(q * .21, 1.22, .67), (q * .33, 1.07, .63), (q * .38, .93, .56)], .014, .04, True); b((q * .13, .985, .640), (.19, .058, .11), .03); s.way([(q * .27, .97, .62), (q * .37, 1.02, .55)], [.03, .015], .04); b((q * .85, 1.38, .02), (.085, .36, .19), .05); b((q * .905, 1.44, .05), (.045, .22, .10), .03, True); s.way([(q * .86, 1.05, .04), (q * .85, .72, .10)], [.080, .10], .06)
    s.way([(0, 1.74, .645), (0, 1.48, .72), (0, 1.27, .82)], [.055, .064, .088], .05); b((0, 1.225, .81), (.10, .078, .095), .04); b((0, .880, .640), (.235, .072, .115), .04); s.way([(-.32, .965, .61), (-.13, .934, .745), (0, .926, .755), (.13, .934, .745), (.32, .965, .61)], .020, .010, True)
    s.drum(1.97, .19, .69, .02, 1.22); s.drum(2.075, .05, .72, .01, 1.22); s.drum(1.875, .05, .72, .01, 1.22)
    for i in range(17): a = math.radians(-104 + 208 * i / 16); b((.70 * 1.22 * math.sin(a), 1.975, .70 * math.cos(a)), (.045, .055, .045), .01)
    for i in range(15): a = math.radians(-104 + 208 * i / 14); b((.72 * math.sin(a), 2.23, .59 * math.cos(a)), (.085, .175, .07), .012, turn=math.degrees(a))
    for i in range(12): a = math.radians(-98 + 196 * i / 11); b((.56 * math.sin(a), 2.46, .46 * math.cos(a)), (.080, .14, .06), .012, turn=math.degrees(a))
    for r, y0, h in ((.62, 2.20, .22), (.50, 2.42, .18), (.42, 2.58, .08), (.30, 2.68, .10)): s.drum(y0, h, r, .02)
    b((0, 2.79, 0), (.17, .15, .16), .03); s.d += .012 * np.maximum(0, 1 - np.min([np.abs(s.Y - y) for y in (.42, .80, 1.18, 1.62, 1.86, 2.33)], 0) / .014); _face[cell] = s; return s


def colossus(H, T, at, turn, scale, look=None, lit=False, only=None):
    """the face; lit: a glint under its lids"""
    face().set(H, at, turn, look or T.carved1, scale, only)
    if lit:
        a = math.radians(turn)
        for q in (-1, 1): u, v = q * .315 * scale, .640 * scale; x, z = at[0] + u * math.cos(a) + v * math.sin(a), at[2] - u * math.sin(a) + v * math.cos(a); H.shape_(x - .3, at[1] + 1.46 * scale, z - .3, x + .3, at[1] + 1.50 * scale, z + .3, T.eye_glow1, lambda X, Y, Z: ((X - x) ** 2 + (Z - z) ** 2 < (.12 * scale) ** 2))


def rope(H, P, r, look, step=.7):
    """a root or a stem through places, thinner towards its end"""
    P = np.array(P, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(2, int(s[-1] / (min(np.atleast_1d(r)) * step + .01))); t = np.linspace(0, s[-1], n); Q = np.stack([np.interp(t, s, P[:, a]) for a in range(3)], 1); R = np.interp(t, np.linspace(0, s[-1], np.size(r)), np.atleast_1d(r))
    for (x, y, z), e in zip(Q, R): H.shape_(x - e - .03, y - e - .03, z - e - .03, x + e + .03, y + e + .03, z + e + .03, look, lambda X, Y, Z: (X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2 < e * e + .0003)


def roots(H, T, at, away, n=5, high=3., seed=1, moss=True):
    """a strangler's roots over the top of a wall: down its face, forking; away: the direction (x, z) off the wall"""
    g = np.random.default_rng(seed); ax, az = away; tx, tz = -az, ax
    for i in range(n):
        u = (i - (n - 1) / 2) * .34 + g.uniform(-.1, .1); L = high * g.uniform(.6, 1); P = []; w = 0
        for t in np.linspace(0, 1, 9): w += g.uniform(-.13, .13); P.append((at[0] + tx * (u * (1 + .7 * t) + w) + ax * (.05 + .05 * math.sin(5 * t + i)), at[1] - L * t, at[2] + tz * (u * (1 + .7 * t) + w) + az * (.05 + .05 * math.sin(5 * t + i))))
        rope(H, P, [.11, .08, .05, .03], T.root1)
        if moss: [rope(H, [P[k], (P[k][0], P[k][1] - g.uniform(.2, .5), P[k][2])], [.035, .02], T.moss1) for k in range(1, 8, 2)]


# ── drawings that are carved ──
def fishes(n, h, step=44, seed=0):
    """a row of fish between two waves -> 1 raised, 2 deep"""
    X, Y = np.meshgrid(np.arange(n) + .5, np.arange(h) + .5, indexing='ij'); u = np.mod(X, step) - step / 2; c = h * .52; y = Y - c; L = step * .34; M = np.zeros((n, h), int); w = h * .27 * np.sqrt(np.clip(1 - (u / L) ** 2, 0, 1)); M[np.abs(y) < w] = 1; t = (u < -L * .75) & (u > -L * 1.35) & (np.abs(y) < (-(u + L * .62)) * .95); M[t] = 1; M[(np.abs(u - L * .55) < .9) & (np.abs(y) < h * .15)] = 2; M[(np.hypot(u - L * .74, y - h * .06) < 1.2)] = 2; M[(np.abs(np.mod(u + np.abs(y) * .6, 6) - 3) < .8) & (np.abs(u) < L * .4) & (np.abs(y) < w - 1.5)] = 2
    s = h * .11 * np.sin(2 * math.pi * X / (step / 2)); M[np.abs(Y - h * .10 - s * .5) < .9] = 1; M[np.abs(Y - h * .93 - s * .4) < .9] = 1; return M


def scrolls(n, h, step=16):
    """running waves"""
    X, Y = np.meshgrid(np.arange(n) + .5, np.arange(h) + .5, indexing='ij'); u = np.mod(X, step) - step * .5; a = np.arctan2(Y - h * .55, u); r = np.hypot(u, Y - h * .55); sp = np.abs(np.mod(r - a * h * .16 / math.pi * 1.0, h * .32) - h * .16) < h * .085; return ((sp & (r < h * .46)) | (Y < h * .16)).astype(int)


def beast(kind, n, m):
    """what the panels show: 0 a ray, 1 a turtle, 2 an octopus, 3 a shell"""
    X, Y = np.meshgrid((np.arange(n) + .5) / n * 2 - 1, (np.arange(m) + .5) / m * 2 - 1, indexing='ij'); r = np.hypot(X, Y); a = np.arctan2(X, Y); M = np.zeros((n, m), int)
    if kind == 0: b = (np.abs(X) < .92) & (Y < .55 - .55 * np.abs(X) ** 1.4 + .15 * np.exp(-(X / .15) ** 2)) & (Y > -.05 - .30 * np.sin(np.abs(X) * 3)); M[b] = 1; M[(np.abs(X - .10 * np.sin(Y * 6)) < .035) & (Y < 0) & (Y > -.95)] = 1; M[b & (np.abs(np.mod(np.abs(X) * 5 + Y * 2, 1) - .5) < .10)] = 2
    elif kind == 1:
        s = np.hypot(X / .52, (Y - .02) / .66); [M.__setitem__(np.hypot((np.abs(X) - x) * c + (Y - y) * d, 0) + np.hypot(((np.abs(X) - x) * c + (Y - y) * d) / p, (-(np.abs(X) - x) * d + (Y - y) * c) / q) * 0 < -1, 1) for x, y, c, d, p, q in ()]
        M[np.hypot((np.abs(X) - .62 - .1 * (Y - .4)) / .34, (Y - .42 + .5 * (np.abs(X) - .6)) / .14) < 1] = 1; M[np.hypot((np.abs(X) - .48) / .20, (Y + .62 + .5 * (np.abs(X) - .45)) / .11) < 1] = 1; M[np.hypot(X / .17, (Y - .80) / .19) < 1] = 1; M[s < 1] = 1; M[(s < 1) & (s > .82)] = 2; M[(s < .82) & (np.minimum(np.abs(np.mod(Y * 3 + .5, 1) - .5), np.abs(np.abs(X) - .24) * 2.2) < .09)] = 2
    elif kind == 2:
        M[np.hypot(X / .34, (Y - .45) / .46) < 1] = 1; k = np.abs(X); [M.__setitem__(np.abs(k - (.12 + .24 * i) - .10 * np.sin((Y + .1 * i) * 7) * (1 - Y)) < .075 * (1.25 + Y * .6), np.where((Y < .12) & (Y > -.95 + .18 * i), 1, M)[np.abs(k - (.12 + .24 * i) - .10 * np.sin((Y + .1 * i) * 7) * (1 - Y)) < .075 * (1.25 + Y * .6)]) for i in range(4)]; M[np.hypot((k - .15) / .08, (Y - .22) / .08) < 1] = 2
    else: f = np.hypot(X, Y + .70); an = np.arctan2(X, Y + .70); b = (f < 1.55 + .05 * np.cos(an * 26)) & (np.abs(an) < .68); M[b] = 1; M[b & (np.abs(np.mod(an * 6, 1) - .5) < .10) & (f > .2)] = 2; M[np.hypot(X / .3, (Y + .74) / .16) < 1] = 1
    return M


def relief_(w, M, u, v, look, back, d=0):
    """carved: what is raised stands two cells before the field, what is deep one behind it"""
    w.cells(u, v, d - 1, u + M.shape[0], v + M.shape[1], d, back); masked(w, M == 1, u, v, d - 1, d + 1, look); masked(w, M == 0, u, v, d - 1, d, None)


def bay(w, T, u0, u1, v0, v1, kind):
    """a framed panel in a wall with a beast in it, a row of fish under it"""
    n, m = u1 - u0, v1 - v0; w.cells(u0, v0, -4, u1, v1, 0, None); w.cells(u0, v0, -5, u1, v1, -4, T.hollow1); w.frame(u0 - 6, v0 - 6, u1 + 6, v1 + 6, 6, 3, T.carved1); w.frame(u0 - 1, v0 - 1, u1 + 1, v1 + 1, 1, 1, T.bronze1); M = beast(kind, n - 12, min(m - 12, int((n - 12) * 1.15))); y = v0 + (m - M.shape[1]) // 2; masked(w, M == 1, u0 + 6, y, -4, -1, T.carved1); masked(w, M == 2, u0 + 6, y, -4, -2, T.fired1)


def flank(H, T, w, u0, u1, high, step=128, seed=0, deep=True):
    """a temple wall: a base, pilasters, panels with beasts, a frieze of fish, a stepped cornice"""
    n = u1 - u0; w.cells(u0, 0, 0, u1, 14, 6, T.temple); w.cells(u0, 14, 0, u1, 18, 4, T.carved1); k = max(1, int(round(n / step))); at_ = np.linspace(u0, u1, k + 1).round().astype(int); f = 118
    for i, (a, b) in enumerate(zip(at_[:-1], at_[1:])): deep and bay(w, T, a + 22, b - 22, 32, 104, (i + seed) % 4)
    for a in at_: w.cells(a - 11, 14, 0, a + 11, f, 5, T.temple); w.cells(a - 13, 14, 0, a + 13, 22, 7, T.carved1); w.cells(a - 13, f - 8, 0, a + 13, f, 7, T.carved1); w.cells(a - 4, 30, 5, a + 4, f - 14, 6, T.gilt1)
    w.cells(u0, f, 0, u1, f + 4, 9, T.carved1); w.cells(u0, f + 4, 0, u1, f + 32, 5, T.hollow1); M = fishes(n, 28, 44); masked(w, M == 1, u0, f + 4, 5, 7, T.gilt1); w.cells(u0, f + 32, 0, u1, f + 36, 9, T.carved1); w.cells(u0, f + 36, 0, u1, f + 42, 13, T.temple); w.cells(u0, f + 42, 0, u1, f + 45, 16, T.carved1)
    for a in range(u0 + 12, u1 - 12, 36): w.cells(a - 9, f + 45, 0, a + 9, f + 58, 11, T.temple); w.cells(a - 6, f + 58, 0, a + 6, f + 68, 8, T.carved1); w.cells(a - 2, f + 68, 0, a + 2, f + 74, 5, T.carved1)


def column(H, T, x, z, h, r=.42, y=0, broken=None, seed=1):
    """a fat fluted column with a lotus head, rings of fish; broken: snapped off at a slant"""
    top = broken or h; g = np.random.default_rng(seed); sl = (g.uniform(-.5, .5), g.uniform(-.5, .5)); cut = lambda X, Y, Z: Y - y < top + sl[0] * (X - x) + sl[1] * (Z - z) + .06 * np.sin(X * 31) * np.sin(Z * 27) if broken else True
    def part(a, b, ra, rb, look, fl=0):
        e = max(ra, rb) + .06; H.shape_(x - e, y + a, z - e, x + e, y + min(b, top + .3), z + e, look, lambda X, Y, Z: (np.hypot(X - x, Z - z) < (ra + (rb - ra) * np.clip((Y - y - a) / (b - a), 0, 1)) * (1 - fl * (np.cos(np.arctan2(Z - z, X - x) * 12) < -.55))) & cut(X, Y, Z))
    H.box(x - r * 1.35, y, z - r * 1.35, x + r * 1.35, y + .18, z + r * 1.35, T.temple1); part(.18, .30, r * 1.25, r * 1.18, T.carved1); part(.30, h - .75, r, r * .88, T.carved1, .09)
    for v in (.55, h * .42, h - .95):
        if v < top - .2: part(v, v + .16, r * 1.06, r * 1.04, T.fired1); part(v - .03, v, r * 1.10, r * 1.10, T.carved1); part(v + .16, v + .19, r * 1.10, r * 1.10, T.carved1)
    if not broken: part(h - .75, h - .25, r * .9, r * 1.55, T.carved1, .10); H.box(x - r * 1.5, y + h - .25, z - r * 1.5, x + r * 1.5, y + h, z + r * 1.5, T.temple1)


def shrine(H, T, x, z, w, h, y=0, n=6):
    """a stepped tower with niches, for the far haze"""
    for i in range(n):
        e = w / 2 * (1 - .78 * i / n); a, b = y + h * (1 - (1 - i / n) ** 1.25), y + h * (1 - (1 - (i + 1) / n) ** 1.25); H.box(x - e, a, z - e, x + e, b, z + e, T.temple); H.box(x - e - .08, b - .12, z - e - .08, x + e + .08, b, z + e + .08, T.temple)
        if b - a > .6: q = min(.28, e * .4); H.box(x - q, a + .1, z + e - .25, x + q, b - .2, z + e, None); H.box(x - q - .1, a, z + e - .05, x + q + .1, a + .1, z + e + .1, T.temple)
    H.box(x - .12, y + h, z - .12, x + .12, y + h + .5, z + .12, T.temple)


# ── the tunnel ──
def arch(high, half, n=3.0, k=48):
    """its section: upright below, round above, points (z, y) from the north foot over the top"""
    t = np.linspace(0, math.pi, k + 1); c, s = np.cos(t), np.sin(t); f = high * .30; return np.stack([-half * np.sign(c) * np.abs(c) ** (2 / n * 1.18), f + (high - f) * np.abs(s) ** (2 / n * 1.18)], 1), f


def rib(H, T, x, zc, high, half, wide=.10, thick=.10, n=3.0, y0=0):
    f = high * .30; e = 2 * n / (n * .0 + 2 * 1.18) * 1.0; m = n / 1.18
    body = lambda q: (lambda X, Y, Z: (np.abs((Z - zc) / (half + q)) ** m + (np.maximum(Y - f, 0) / (high - f + q)) ** m) < 1)
    for look, a, b, w in ((T.verdigris1, thick, 0, wide), (T.bronze1, thick + .025, 0, .05)):
        out, inn = body(a), body(b); H.shape_(x - w / 2, y0, zc - half - a - .05, x + w / 2, high + a + .05, zc + half + a + .05, look, lambda X, Y, Z: out(X, Y, Z) & ~inn(X, Y, Z))
