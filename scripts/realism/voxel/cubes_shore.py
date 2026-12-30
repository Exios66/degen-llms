"""Beaches and gardens in cubes: trodden sand, walks of concrete, the bed of a wave pool, rocks with bowls, garden walls with crests, temple gates, a stage, a slide on its tower, huts, castles of sand.
Sizes in metres unless it says cells. `T = shore(H)` is the box of looks. What stands on its own (loungers, signs, lamps) is in things/models/shore.py.

The ground is a plan: one height and one look for every column of 5 cm (`Plan`), cut into shape by masks and poured into the hall at the end; everything else is built on it afterwards.
"""
import math
from types import SimpleNamespace
import numpy as np
from scipy.spatial import cKDTree
from masonry import CELL, dice, noise, speck

q_ = lambda m: int(math.floor(m / CELL + .5 + 1e-7)); E = .05
def soft(x, z, size, seed=0, octaves=3): return sum(noise(np.asarray(x) / size * 2.03 ** o + 17.3 * o, np.full_like(np.asarray(x, float), o * 3.7), np.asarray(z) / size * 2.03 ** o, seed + o) * .5 ** o for o in range(octaves))


def shore(H):
    T = SimpleNamespace(H=H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1}))); m = dict(rough=.95, vary=.05)
    cloud = lambda n, size, seed, dust=.35: lambda i, j, k: np.clip(np.floor((.5 + .55 * noise(i / size, j / size * 2, k / size, seed) + dust * (dice(i, j, k, seed + 1) - .5)) * n), 0, n - 1)
    one('sand', [0xd9c6a2, 0xe0cfae, 0xe6d7b9, 0xecdfc5], cloud(4, 34, 3), **m); one('damp', [0xb39c76, 0xbca680, 0xc6b18c], cloud(3, 26, 5), rough=.6, vary=.05); one('wet', [0x917b59, 0x9b8562, 0xa68f6c], cloud(3, 40, 7, .2), rough=.22, vary=.04, coat=.5)
    one('trod', [0xcfba94, 0xd6c29e], cloud(2, 20, 9), **m); one('bed', [0xb7a37c, 0xc3b089, 0xcdbb96], cloud(3, 30, 11), rough=.8, vary=.05)
    slab = lambda i, j, k: np.clip(np.floor(2 + 1.9 * (dice(i // 52, 0 * j, k // 41, 4) - .5) + 1.1 * noise(i / 30, 0 * j, k / 30, 13) + .6 * (dice(i, j, k, 14) - .5)), 0, 3)
    one('concrete', [0xa89f8f, 0xb1a898, 0xbab1a1, 0xc3baaa], slab, rough=.85, vary=.04); one('joint', [0x857c6d], rough=.95, vary=.05); one('soil', [0x3b2a1d, 0x4a3524, 0x443120], speck([1, 1, 1], 3), rough=.95, vary=.1); one('lawn', [0x4e6b2c, 0x5c7a34, 0x46602a, 0x6a863c], cloud(4, 18, 15, .8), rough=.9, vary=.08)
    beds = lambda i, j, k: (lambda a, b, c: np.clip(np.floor(2.5 + 1.7 * noise(a / 14, b * 1.15 + .4 * noise(a / 6, 0 * b, c / 6, 22), c / 14, 21) + 1.5 * (dice(a, b, c, 23) - .5)), 0, 4))(i // 4, j // 4, k // 4)
    one('rock', [0xa08a72, 0xb39c82, 0xc3ad92, 0xd0bca2, 0xddcbb2], beds, rough=.92, vary=.07); one('cliff', [0x877363, 0x9c8672, 0xaf9983, 0xbfaa93, 0xcebba4], beds, rough=.8, vary=.07)
    block = lambda i, j, k: np.floor(dice((i + (j // 6 % 2) * 6) // 12, j // 6, (k + (j // 6 % 2) * 6) // 12, 25) * 4)
    one('lime', [0xd9cba6, 0xe1d5b4, 0xd2c39c, 0xe8ddc0], block, rough=.85, vary=.05); one('limejoint', [0xa3956f], rough=.95); one('coping', [0xe9dfc4, 0xe4d8ba], speck([2, 1], 27, 6), rough=.7, vary=.05); one('mouth', [0x141a1c], rough=.6)
    one('grey', [0xb0a794, 0xb8af9d, 0xc0b8a7], cloud(3, 40, 29, .2), rough=.85, vary=.05); one('grey_dark', [0x8f8674], rough=.9, vary=.06); one('temple', [0xb8a078, 0xc3ac85, 0xcdb792], cloud(3, 26, 31, .5), rough=.88, vary=.06); one('temple_dark', [0x8f7852], rough=.9, vary=.06); one('temple_pale', [0xddcba6], rough=.85, vary=.05)
    one('navy', [0x15297a, 0x1a318c], cloud(2, 14, 33, .2), rough=.8, vary=.05); one('drape', [0x14151f, 0x1b1c29], speck([1, 1], 35, 3), rough=.95, vary=.05); one('deck', [0x2a211b, 0x32271f, 0x3a2e25], lambda i, j, k: np.floor(dice(i // 3, j, k // 40, 37) * 3), rough=.55, vary=.05); one('steel', [0xb4b9be], rough=.36, metal=1, vary=.05); one('black', [0x19191c], rough=.5)
    one('gold', [0xf0bd62, 0xe6ae50], speck([1, 1], 17), rough=.3, metal=1, vary=.07); one('bronze', [0x7a5634], rough=.36, metal=1, vary=.06); one('cream', [0xeee4cc, 0xe8ddc2], speck([2, 1], 39, 5), rough=.6, vary=.05); one('glaze', [0x54b6bd, 0x63c3c8], speck([1, 1], 41, 5), rough=.2, vary=.04, coat=.8)
    plank = lambda i, j, k: np.floor(dice(i // 3 + k // 3 * 7, 0 * j, 0 * k, 43) * 3); one('board', [0xdccfb0, 0xe5dabd, 0xd3c5a4], plank, rough=.7, vary=.05); one('board_dark', [0xb0a07c], rough=.8, vary=.05); one('teak', [0x7b4c2b, 0x8a5a34, 0x945f3a], lambda i, j, k: np.clip(1.5 + 1.6 * noise(i * .08, j * .6, k * .08, 45), 0, 2), rough=.5, vary=.06, coat=.3)
    one('shingle', [0x6d6156, 0x7a6d61, 0x86796c, 0x61564c], lambda i, j, k: np.floor(dice(i // 3, j // 2, k // 3, 47) * 4), rough=.9, vary=.07); one('red', [0xb01f27], rough=.45, vary=.05, coat=.4); one('red_dark', [0x7f151b], rough=.5, vary=.05); one('white', [0xf1efe8], rough=.5, vary=.04)
    one('clay', [0xb5653f, 0xc06f47, 0xa95a37], speck([2, 2, 1], 49, 4), rough=.85, vary=.06); one('clay_dark', [0x8b472b], rough=.9, vary=.06); one('castle', [0xc9ad7c, 0xd2b787, 0xdac193], speck([1, 2, 1], 51, 3), rough=.95, vary=.05); one('castle_dark', [0xa58858], rough=.95, vary=.05)
    T.towels = L([0xf2f0ea, 0xe6e3da, 0x9fb4c8, 0xf2f0ea], lambda i, j, k: np.floor(dice(i // 7, j // 8, k // 7, 53) * 4), grain=1, rough=.95, vary=.05); one('milk', [0xfff0d6], rough=.4, glow=3.4, vary=.03); one('light', [0xffe7c2], rough=.4, glow=9, vary=0); one('deep_glow', [0x2f8fd0, 0x3fa8dc, 0x2478bc], cloud(3, 8, 55), rough=.4, glow=1.1, vary=.05); return T


# ── the ground ──
class Plan:
    """heights (in cells of 2.5 cm) and looks of all columns of 5 cm"""
    def __init__(s, H): s.H = H; nx, _, nz = H.shape; s.x = (H.lo[0] + np.arange(0, nx, 2) + 1) * CELL; s.z = (H.lo[2] + np.arange(0, nz, 2) + 1) * CELL; s.X, s.Z = np.meshgrid(s.x, s.z, indexing='ij'); s.top = np.zeros(s.X.shape, int); s.what = np.zeros(s.X.shape, int); s.looks = []
    def put(s, m, look=None, y=None):
        """where m holds: this look, this height in metres (a number or an array over the plan)"""
        if look is not None: look in s.looks or s.looks.append(look); s.what[m] = s.looks.index(look)
        if y is not None: q = np.floor(np.asarray(y) / CELL + 1e-6).astype(int); s.top[m] = q[m] if q.ndim else q
    def rect(s, x0, z0, x1, z1): return (s.X > x0) & (s.X < x1) & (s.Z > z0) & (s.Z < z1)
    def far(s, *rects):
        """metres from the nearest of the rectangles, 0 in them"""
        return np.min([np.hypot(np.maximum(np.maximum(x0 - s.X, s.X - x1), 0), np.maximum(np.maximum(z0 - s.Z, s.Z - z1), 0)) for x0, z0, x1, z1 in rects], 0)
    def inner(s, *rects): return np.max([np.minimum(np.minimum(s.X - x0, x1 - s.X), np.minimum(s.Z - z0, z1 - s.Z)) for x0, z0, x1, z1 in rects], 0)
    def pour(s):
        """into the hall, which is empty above it"""
        H = s.H; base = H.lo[1]; H.grid[:] = 0; nx, nz = s.top.shape; i = (np.arange(nx) + H.lo[0] // 2)[:, None] * 2; k = (np.arange(nz) + H.lo[2] // 2)[None] * 2; low = s.top.min() - 2
        for j in range(base, s.top.max()):
            m = s.top > j; ids = np.zeros(s.top.shape, np.uint16)
            for n, l in enumerate(s.looks):
                q = m & (s.what == n)
                if q.any(): a, b = np.nonzero(q); ids[a, b] = l.at(i[a, 0], np.full(len(a), j), k[0, b]) if j >= low else l.ids()[0]
            H.grid[:, j - base, :] = ids.repeat(2, 0).repeat(2, 1)


def trails(P, ways, seed=1, step=.36, side=.09):
    """footprints along ways [(x, z), …]: a sole and a heel each, left and right by turns -> mask"""
    g = np.random.default_rng(seed); out = np.zeros(P.X.shape, bool); x0, z0 = P.x[0], P.z[0]; n, m = out.shape
    for w in ways:
        w = np.asarray(w, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(w, axis=0), axis=1))]; s = g.uniform(0, .3); k = 0
        while s < L[-1]:
            x, z = (np.interp(s, L, w[:, a]) for a in (0, 1)); u, v = (np.interp(min(s + .1, L[-1]), L, w[:, a]) - np.interp(max(s - .1, 0), L, w[:, a]) for a in (0, 1)); a = math.atan2(v, u) + g.normal() * .12; c, d = math.cos(a), math.sin(a); e = side * (1 if k % 2 else -1) + g.normal() * .02; x += -d * e; z += c * e; s += step * g.uniform(.85, 1.15); k += 1
            i0, k0 = int((x - x0) / E) - 5, int((z - z0) / E) - 5
            if i0 < 0 or k0 < 0 or i0 + 11 > n or k0 + 11 > m: continue
            X, Z = P.X[i0:i0 + 11, k0:k0 + 11] - x, P.Z[i0:i0 + 11, k0:k0 + 11] - z; p, q = X * c + Z * d, -X * d + Z * c; out[i0:i0 + 11, k0:k0 + 11] |= (((p - .055) / .095) ** 2 + (q / .062) ** 2 < 1) | (((p + .095) / .055) ** 2 + (q / .05) ** 2 < 1)
    return out


def wander(a, b, seed, bend=.8, n=14):
    """a way somebody took from a to b"""
    g = np.random.default_rng(seed); a, b = np.array(a, float), np.array(b, float); t = np.linspace(0, 1, n); d = b - a; o = np.array([-d[1], d[0]]) / (np.linalg.norm(d) + 1e-9); w = sum(g.normal() * bend / (k + 1) * np.sin(np.pi * (k + 1) * t) for k in range(3)); return a + d * t[:, None] + o * w[:, None]


def bed_at(s): return np.maximum(np.exp(-(np.minimum(s, 0) / 2.4) ** 2) - 1, -.47) - .012      # surf.js, seaMaths.bedAt


# ── stone ──
def rock(H, look, x, y, z, w, h, d, seed=1, beds=.30, cut=.1):
    """a hewn block on y, a third of it in the ground, in cubes of 10 cm (cut): a dozen flat faces, beds that stand out by turns"""
    r = np.random.default_rng(seed); k = r.normal(size=(15, 3)) * (1, .75, 1); k /= np.linalg.norm(k, axis=1)[:, None]; q = r.uniform(.66, .97, 15); th = r.uniform(-.10, .10); lay = r.uniform(.82, 1.0, 64); off = r.uniform(0, 1)
    def inside(X, Y, Z):
        X, Y, Z = ((np.floor(V / cut + 1e-4) + .5) * cut for V in (X, Y, Z)); n = np.floor((Y + (X - x) * th) / beds + off).astype(int); s = lay[np.mod(n, 64)]; a = np.broadcast_to((X - x) / (w / 2) / s, np.broadcast(X, Y, Z).shape); b = np.broadcast_to((Y - y - h * .30) / (h * .70), a.shape); c = np.broadcast_to((Z - z) / (d / 2) / s, a.shape); m = np.ones(a.shape, bool)
        for (u, v, t), e in zip(k, q): m &= a * u + b * v + c * t <= e
        return m
    H.shape_(x - w * .75, y - .1, z - d * .75, x + w * .75, y + h * 1.1, z + d * .75, look, inside)


def pot(H, T, x, y, z, r=.5):
    """a wide bowl of clay with a rolled rim and a groove, earth in it"""
    y = round(y / E) * E; P = [(.56, 0), (.62, .10), (.80, .45), (.92, .85), (.92, 1.0)]; R = lambda Y: np.interp((Y - y) / r, [b for _, b in P], [a for a, _ in P]) * r; h = round(r * 1.0 / E) * E; disc = lambda e, look, y0, y1, **k: H.shape_(x - r * 1.2, y0, z - r * 1.2, x + r * 1.2, y1, z + r * 1.2, look, lambda X, Y, Z: np.hypot(X - x, Z - z) <= (e(Y) if callable(e) else e))
    disc(R, T.clay1, y, y + h); disc(r * .955, T.clay_dark1, y + h - .125, y + h - .10); disc(r * 1.05, T.clay1, y + h, y + h + .10); disc(r * .90, None, y + h - .05, y + h + .10); disc(r * .90, T.soil, y + h - .10, y + h); return y + h


def heap(H, T, x, z, w, h, seed=1, pots=3, look=None, bowls=None):
    """a wall of artificial rock with bowls set into it, w wide along x, its face to +z -> places of the bowls (x, y of the earth, z, r). bowls: name of a group for them, if they are not to be part of the rock"""
    g = np.random.default_rng(seed); look = look or T.rock; m = max(3, round(w / 1.55)); top = lambda u: h * (.62 + .38 * math.cos(u * 2.7)); out = []
    for i in range(m): u = (i + .5) / m - .5; rock(H, look, x + u * w, 0, z - .35 - (i % 2) * .5, 2.6 + g.random(), top(u) * g.uniform(.9, 1.2), 2.0 + .5 * g.random(), seed * 31 + i)
    for i in range(round(m * 1.3)): u = g.uniform(-.48, .48); rock(H, look, x + u * w, 0, z + .55 + .3 * g.random(), 1.5 + .8 * g.random(), top(u) * g.uniform(.36, .6), 1.2 + .4 * g.random(), seed * 57 + i, .25)
    for i in range(m): u = g.uniform(-.5, .5); s = g.uniform(.35, .7); rock(H, look, x + u * w, 0, z + 1.3 + .25 * g.random(), s * 1.6, s, s * 1.3, seed * 83 + i, .2)
    for i in range(pots):
        u = (i / max(pots - 1, 1) - .5) * .66 if pots > 1 else .05; r = .45 + .10 * g.random(); a, b = x + u * w + g.uniform(-.2, .2), z + .45; c = [H.c(v, n) for n, v in ((0, a), (2, b))]; col = H.grid[c[0], :, c[1]]; y = max(.0, (np.nonzero(col)[0].max() + 1 + H.lo[1]) * CELL - .15); 
        with H.group(bowls or H.now, **(dict(cut=0) if bowls else {})): out.append((a, pot(H, T, a, y, b, r), b, r))
    return out


def ashlar(w, T, u0, u1, v0, v1, deep=0, look=None, joint=None, c=12, h=12):
    """blocks of stone on a wall's plane (cells): only their joints are cut, half a cell row deep"""
    look = look or T.lime; w.cells(u0, v0, -4 + deep, u1, v1, deep, look)
    for r, v in enumerate(range(v0, v1, h)):
        if v > v0: w.cells(u0, v, deep - 1, u1, v + 1, deep, joint or T.limejoint1)
        for u in range(u0 + (c // 2 if r % 2 else 0), u1, c): u > u0 and w.cells(u, v, deep - 1, u + 1, min(v + h, v1), deep, joint or T.limejoint1)


def wave_wall(H, T, x, z, w, h=.60):
    """the wall the sea is pushed through, water on +z: a coping, blocks, dark mouths at the water; it stands in the basin"""
    a, b = round((x - w / 2) / E) * E, round((x + w / 2) / E) * E; H.box(a, -.6, z - .2, b, h - .1, z + .15, T.lime)
    for f, L in ((H.wall(a, -.6, z + .15, 0), b - a), (H.wall(b, -.6, z - .2, 180), b - a)): ashlar(f, T, 0, q_(L), 0, q_(h + .5))
    f = H.wall(a, 0, z + .15, 0); n = max(1, round(w / .65)); s = (b - a) / n
    for i in range(n): u = round(i * s / E) * E; f.box(u + .15, -.25, -.2, u + s - .15, -.05, 0, None); f.box(u + .15, -.25, -.2, u + s - .15, -.05, -.15, T.mouth)
    H.box(a - .05, h - .1, z - .25, b + .05, h, z + .2, T.coping)


CREST = """
.........aaa
........abba
.......abbba
......abbcba
.....aabccba
....abbbcdcb
..aaabcbcdcb
.aabbbccbcbc
.abbcbbcbbbb
aabcccbbcbbc
abbbcbbcccbb
abcbbcbcbcbb
abccbbbbbbbb
aaaaaaaaaaaa
aaaaaaaaaaaa
"""


def crest(H, T, x, z, y, r=0, k=1):
    """the carved shield on a garden wall: stepped and pointed, a flower among leaves, the same on both faces"""
    from masonry import mirrored; rows = mirrored(CREST); n, m = len(rows[0]), len(rows); w = H.wall(x, y, z, r); G, D = T.grey1, T.grey_dark1
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if c == '.': continue
            u, v = (i - n // 2) * 2, (m - 1 - j) * 2; e = dict(a=4, b=2, c=4, d=6)[c]; w.cells(u, v, -e, u + 2, v + 2, e, D if c == 'b' else G)


def garden_wall(H, T, a, b, h=1.10, t=.40, sides=(0,), bay=2.4):
    """the low grey wall from a to b (x, z), along x or z: a foot, sunk fields with a lozenge, a moulded coping. sides: which faces are seen, 0 the left of the way or 1"""
    (x0, z0), (x1, z1) = a, b; along = abs(x1 - x0) > abs(z1 - z0); x0, x1, z0, z1 = min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1); q = (x0, z0 - t / 2, x1, z0 + t / 2) if along else (x0 - t / 2, z0, x0 + t / 2, z1); box = lambda e, y0, y1, k: H.box(q[0] - (0 if along else e), y0, q[1] - (e if along else 0), q[2] + (0 if along else e), y1, q[3] + (e if along else 0), k)
    box(0, -.1, h - .1, T.grey); box(.05, -.1, .15, T.grey); box(.05, h - .10, h - .05, T.grey); box(.10, h - .05, h, T.coping); box(.025, h - .125, h - .10, T.grey_dark1)
    F = H.faces(q)
    for s in (('s', 'n') if along else ('e', 'w')):
        w, L = F[s]; n = max(1, round(L / bay)); c = q_(L) / n
        for i in range(n):
            u0, u1 = int(i * c) + 6, int((i + 1) * c) - 6; v0, v1 = 12, q_(h) - 10; w.cells(u0, v0, -2, u1, v1, 0, None); w.frame(u0, v0, u1, v1, 1, 1, T.grey_dark1, -2); m, k = (u0 + u1) // 2, (v0 + v1) // 2
            for d in range(0, 7): [w.cells(m + e * (d * 2) - (2 if e < 0 else 0), k - 7 + d, -2, m + e * (d * 2) + (0 if e < 0 else 2), k + 7 - d, -1, T.grey1) for e in (-1, 1)]
            w.cells(m - 3, k - 3, -1, m + 3, k + 3, 0, T.grey1)


def tiers(H, look, x, z, w, d, y, n=4, rise=.15, step=.10, over=.15, edge=None):
    """a temple roof in steps, each with its drip -> its height"""
    a = over
    for i in range(n): H.box(x - w / 2 - a, y, z - d / 2 - a, x + w / 2 + a, y + .05, z + d / 2 + a, edge or look); H.box(x - w / 2 - a + .05, y + .05, z - d / 2 - a + .05, x + w / 2 + a - .05, y + rise, z + d / 2 + a - .05, look); a -= step; y += rise
    return y


def spire(H, look, x, z, y, h=.5):
    for r, a, b in ((.15, 0, .1), (.05, .1, .2), (.10, .2, .3), (.05, .3, h)): H.box(x - r, y + a, z - r, x + r, y + b, z + r, look)


def gatepost(H, T, x, z, y=2.3, w=.5, lamp='lamp_streets', facing=0):
    """a stepped pier of temple stone under a tiered roof, a lantern on its front"""
    b = lambda e, y0, y1, k=T.temple: H.box(x - w / 2 - e, y0, z - w / 2 - e, x + w / 2 + e, y1, z + w / 2 + e, k); b(.10, 0, .35); b(.05, .35, .55); b(0, .55, y + .7); b(.05, .60, .65, T.temple_dark); b(.05, y, y + .05); b(.05, y + .1, y + .15, T.temple_dark)
    for f, L in H.faces((x - w / 2, z - w / 2, x + w / 2, z + w / 2)).values():
        c = q_(L) // 2
        for k in range(3):      # pointed fields
            v = q_(.80 + k * .5); [f.cells(c - e, v, -1, c + e, v + t, 0, None) for e, t in ((6, 8), (4, 11), (2, 14))]; [f.cells(c - e, v + 2, -1, c + e, v + t, 0, T.temple_dark1) for e, t in ((3, 6), (1, 9))]
    t = tiers(H, T.temple, x, z, w + .1, w + .1, y + .7, 4, .15, .10, .15, T.temple_pale); spire(H, T.temple, x, z, t); f = H.wall(x, 0, z, facing); d = q_(w / 2); f.cells(-1, q_(1.95), d, 1, q_(2.0), d + 4, T.bronze1); f.cells(-3, q_(1.65), d + 1, 3, q_(1.95), d + 7, T.bronze1)
    with H.group(H.now + '_l' if H.now else 'lanterns', lamp=lamp, light=0): f.cells(-2, q_(1.70), d + 2, 2, q_(1.90), d + 8, T.milk1); f.cells(-4, q_(1.70), d + 2, 4, q_(1.90), d + 6, T.milk1)


def gate(H, T, x, z, w=3.4, y=2.3, facing=0, lamp='lamp_streets'):
    """two piers and a beam with a small roof of steps over the way; the words go on the beam at y + .12 .. y + .42, d = .225"""
    f = H.wall(x, 0, z, facing); along = facing % 180 == 0
    for s in (-1, 1): gatepost(H, T, x + (s * w / 2 if along else 0), z + (0 if along else s * w / 2), y, .5, lamp, facing)
    a = w / 2 - .2; f.box(-a, y, -.2, a, y + .5, .2, T.temple); f.box(-a, y - .05, -.25, a, y, .25, T.temple_dark); f.box(-a, y + .5, -.25, a, y + .55, .25, T.temple_pale); f.box(-a + .15, y + .05, .15, a - .15, y + .45, .2, None); f.box(-a + .15, y + .05, .1, a - .15, y + .45, .175, T.temple_dark1); c = w * .52; tiers(H, T.temple, x, z, *((c, .4) if along else (.4, c)), y + .55, 3, .15, .07, .1, T.temple_pale)


def truss(H, look, x, z, y0, y1, s=.1):
    """a square mast of rods, zigzags on its four sides"""
    a, b = q_(s), q_(.30); c = np.array([H.c(x, 0), H.c(y0, 1), H.c(z, 2)]); n = q_(y1 - y0); I = look.ids()[0]; g = H.grid
    for e in (-a, a - 1):
        for f in (-a, a - 1): g[c[0] + e, c[1]:c[1] + n, c[2] + f] = I
    for v in range(n):
        t = v % (2 * b); u = t if t < b else 2 * b - 1 - t; u = -a + int(u * (2 * a - 1) / max(b - 1, 1)); g[c[0] + u, c[1] + v, c[2] - a] = g[c[0] - u - 1, c[1] + v, c[2] + a - 1] = g[c[0] - a, c[1] + v, c[2] + u] = g[c[0] + a - 1, c[1] + v, c[2] - u - 1] = I
        if v % b == 0: [g.__setitem__(k, I) for k in ((slice(c[0] - a, c[0] + a), c[1] + v, c[2] - a), (slice(c[0] - a, c[0] + a), c[1] + v, c[2] + a - 1), (c[0] - a, c[1] + v, slice(c[2] - a, c[2] + a)), (c[0] + a - 1, c[1] + v, slice(c[2] - a, c[2] + a)))]


def stage(H, T, x, z, w=5.8, d=2.2, deck=.4, eave=2.55, rise=.75):
    """a concert stage on a plinth of limestone: dark boards, masts at the corners, folds of black cloth with a sun on them, a deep blue canopy with hips. Its name goes on the front of the cloth, y = eave - .30 .. eave"""
    x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2; H.box(x0, 0, z0, x1, deck - .05, z1, T.lime); [ashlar(f, T, 0, q_(L), 0, q_(deck - .05), h=8) for f, L in H.faces((x0, z0, x1, z1)).values()]; H.box(x0 - .05, deck - .05, z0 - .05, x1 + .05, deck, z1 + .05, T.deck)
    for i in range(2): H.box(x0 + .3, 0, z1, x0 + 1.5, .25 - .1 * i, z1 + .25 + .25 * i, T.coping)
    for a in (x0 + .15, x1 - .15):
        for b in (z0 + .15, z1 - .15): truss(H, T.steel1, a, b, deck, eave - .05)
    H.box(x0 + .1, eave - .05, z1 - .20, x1 - .1, eave, z1 - .1, T.steel); H.box(x0 + .1, eave - .05, z0 + .1, x1 - .1, eave, z0 + .2, T.steel); f = H.wall(x, deck, z0 + .25, 0); n = q_(w - .5) // 2; h = q_(eave - deck - .05); u = np.arange(-n, n); fold = np.rint(1.5 + 1.4 * np.sin(u * .55)).astype(int)
    for a, e in zip(u, fold): f.cells(a, 0, 0, a + 1, h, 2 + e, T.drape1)
    for a in range(-46, 46):      # a sun with rays, half above the boards
        for v in range(6, h - 4):
            r = math.hypot(a + .5, v - 18); t = math.degrees(math.atan2(v - 18, a + .5)) % 20; k = r < 15 or 18 < r < 20 or 23 < r < 42 and abs(t - 10) < 3.4 * (1 - (r - 23) / 26)
            if k and v >= 18: f.cells(a, v, 0, a + 1, v + 1, 2 + int(fold[a + n]) + 1, T.gold1)
    W, D = w + .7, d + .7; H.shape_(x - W / 2, eave, z - D / 2, x + W / 2, eave + rise + .1, z + D / 2, T.navy, lambda X, Y, Z: (lambda y: (Y <= y) & (Y > y - .12))(eave + .05 + np.floor(rise * np.minimum(np.minimum(1, (W / 2 - np.abs(X - x)) / 1.5), (D / 2 - np.abs(Z - z)) / (D / 2)) / E + .5) * E))
    for g, L in H.faces((x - W / 2, z - D / 2, x + W / 2, z + D / 2), eave).values(): c = q_(L); g.cells(0, -14, -2, c, 2, 0, T.navy); [g.cells(a, -16, -2, min(a + 6, c), -14, 0, T.navy) for a in range(0, c, 12)]; g.cells(0, -13, -2, c, -12, 0, T.gold1)
    R = [(x + i, eave - .12, z1 - .15) for i in np.linspace(-w / 2 + .6, w / 2 - .6, 6)]; return R


# ── the slide ──
def spline(p, n=100):
    """centripetal curve through points, as three.js draws it"""
    p = np.array(p, float); m = len(p) - 1; out = []; q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    for i in range(n + 1): t = m * i / n; k = min(int(t), m - 1); u = t - k; a, b, c, d = q[k:k + 4]; e = [max(np.linalg.norm(y - x) ** .5, 1e-4) for x, y in ((a, b), (b, c), (c, d))]; t1 = ((b - a) / e[0] - (c - a) / (e[0] + e[1]) + (c - b) / e[1]) * e[1]; t2 = ((c - b) / e[1] - (d - b) / (e[1] + e[2]) + (d - c) / e[2]) * e[1]; out.append(b + t1 * u + (-3 * b + 3 * c - 2 * t1 - t2) * u ** 2 + (2 * b - 2 * c + t1 + t2) * u ** 3)
    return np.array(out)


def trough(H, T, path, r=.52, wall=.06, foot=None):
    """half a pipe along a way (x, y, z), glazed inside, with a rim; foot(x, z) -> True where a pier may stand"""
    P = spline(path, 400); tree = cKDTree(P); D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; S = np.stack([-D[:, 2], 0 * D[:, 0], D[:, 0]], 1); S /= np.linalg.norm(S, axis=1)[:, None]; U = np.cross(S, D); lo, hi = P.min(0) - r - .15, P.max(0) + r + .15
    a = np.array([H.c(v, i) // 2 for i, v in enumerate(lo)]); b = np.array([H.c(v, i) // 2 + 1 for i, v in enumerate(hi)]); I = np.stack(np.meshgrid(*[np.arange(p, q) for p, q in zip(a, b)], indexing='ij'), -1).reshape(-1, 3); X = (I * 2 + 1 + H.lo) * CELL; d, n = tree.query(X, distance_upper_bound=r + wall + .12); k = np.isfinite(d); I, X, d, n = I[k], X[k], d[k], n[k]; v = X - P[n]; up = (v * U[n]).sum(1); side = (v * S[n]).sum(1); q = np.hypot(up, side); along = np.abs((v * D[n]).sum(1)) < .06
    shell = along & (up <= .06) & (q >= r - .045) & (q <= r + wall); rim = along & (up > .01) & (up <= .11) & (q >= r - .045) & (q <= r + wall + .06); inside = shell & (q < r + .005) & (up < -.05)
    for m, look in ((shell, T.cream), (rim, T.temple_pale), (inside, T.glaze)):
        c = I[m] * 2; t = look.at(*(c + H.lo).T); [H.grid.__setitem__((c[:, 0] + i, c[:, 1] + j, c[:, 2] + l), t) for i in (0, 1) for j in (0, 1) for l in (0, 1)]
    return P


def tower(H, T, x, z):
    """the small temple the slide leaves from, 2 by 2: four piers, floors at 1.3, 2.6 and 3.9 with stairs between, a wall at its back, a roof in steps"""
    b = lambda x0, y0, z0, x1, y1, z1, k: H.box(x + x0, y0, z + z0, x + x1, y1, z + z1, k)
    b(-.7, 0, -.95, .7, 3.85, -.8, T.lime); f, L = H.faces((x - .7, z - .95, x + .7, z - .8))['n']; ashlar(f, T, 0, q_(L), 0, q_(3.85), look=T.temple, joint=T.temple_dark1); f, L = H.faces((x - .7, z - .95, x + .7, z - .8))['s']; ashlar(f, T, 0, q_(L), 0, q_(3.85), look=T.temple, joint=T.temple_dark1)
    for s in (-1, 1):
        for t in (-1, 1):
            c = (s * .85, t * .85); p = lambda e, y0, y1, k: b(c[0] - .15 - e, y0, c[1] - .15 - e, c[0] + .15 + e, y1, c[1] + .15 + e, k); p(0, 0, 5.45, T.temple); p(.05, 0, .3, T.temple); [p(.05, y, y + .15, T.temple_pale) for y in (1.25, 2.55, 3.85)]; p(.05, 5.3, 5.45, T.temple_pale); [p(.025, y, y + .025, T.temple_dark1) for y in (.35, 1.2, 2.5, 3.8, 5.25)]
    for y in (1.25, 2.55, 3.85): b(-1.0, y, -1.0, 1.0, y + .1, 1.0, T.temple); b(-.9, y + .1, -.9, .9, y + .15, .9, T.deck)
    for f in range(3):      # the flights lie on the south side, by turns to the left and to the right
        up = 1 if f % 2 == 0 else -1; b(-.65, f * 1.3 + 1.2, .1, .65, f * 1.3 + 1.4, .7, None)
        for i in range(7): u = -up * .65 + up * i * .186; b(min(u, u + up * .20), f * 1.3 + (.15 if f else 0) + i * .17, .1, max(u, u + up * .20), f * 1.3 + (.2 if f else .05) + i * .17 + .02, .7, T.temple_pale)
    for s in (-1, 1): [b(s * .85 - .025, y, -.7, s * .85 + .025, y + .05, .7, T.steel) for y in (4.35, 4.75)]
    [b(-.7, y, -.875, .7, y + .05, -.825, T.steel) for y in (4.35, 4.75)]; b(-1.0, 5.4, -1.0, 1.0, 5.5, 1.0, T.temple); t = tiers(H, T.temple, x, z, 2.0, 2.0, 5.5, 5, .20, .20, .20, T.temple_pale); b(-.45, t, -.45, .45, t + .1, .45, T.temple); spire(H, T.temple_pale, x, z, t + .1, .55)


# ── huts ──
def roof(w, T, u0, u1, d0, d1, y, rise, over=.3, n=7):
    """a hipped roof of shingles on a wall's axes, in courses"""
    a, b, c, d = u0 - over, u1 + over, d0 - over, d1 + over; run = (d - c) / 2 - .05; w.box(a, y - .05, c, b, y, d, T.board_dark)
    for i in range(n): e = round(run * i / n / E) * E; h = rise / n; w.box(a + e, y + round(i * h / E) * E, c + e, b - e, y + round((i + 1) * h / E) * E, d - e, T.shingle)


def kiosk(H, T, x, z, r, w=3.0):
    """a stand of boards with a counter, shelves of rolled towels behind it, under shingles; its front looks to r. Its word goes on the board at y 2.0 .. 2.3, d = .725"""
    f = H.wall(x, 0, z, r); a = w / 2; f.box(-a, 0, -.95, a, 2.35, -.85, T.board)
    for s in (-1, 1): f.box(min(s * a, s * (a - .1)), 0, -.95, max(s * a, s * (a - .1)), 2.35, .65, T.board); f.box(min(s * a, s * (a - .15)), 0, .5, max(s * a, s * (a - .15)), 2.35, .7, T.cream)
    f.box(-a, 0, .55, a, .95, .65, T.board); f.box(-a - .05, .95, .2, a + .05, 1.05, .75, T.teak); f.box(-a + .15, .1, .65, a - .15, .15, .675, T.board_dark1); f.box(-a, 1.95, .6, a, 2.35, .7, T.cream); f.box(-a + .1, 1.975, .7, a - .1, 2.325, .725, T.cream1); f.box(-a, 2.3, -.9, a, 2.35, .65, T.board_dark)
    for i in range(3): y = 1.0 + i * .425; f.box(-a + .1, y - .05, -.85, a - .1, y, -.70, T.teak); [f.cells(u, q_(y) + v, q_(-.85), u + 7, q_(y) + v + 6, q_(-.75) + (u // 8 % 3), T.towels) for u in range(q_(-a) + 6, q_(a) - 11, 8) for v in (0, 7)]; [f.cells(u, q_(y) + v, q_(-.75) - 2, u + 1, q_(y) + v + 1, q_(-.75) + 3, None) for u in range(q_(-a) + 6, q_(a) - 11, 8) for v in (0, 5, 7, 12)]
    roof(f, T, -a, a, -.95, .7, 2.35, .7); [f.box(s * (a - .32) - .05, 1.80, .72, s * (a - .32) + .05, 1.95, .8, T.bronze1) for s in (-1, 1)]
    with H.group(H.now + '_l', lamp='lamp_windows', light=0): [f.box(s * (a - .32) - .05, 1.70, .7, s * (a - .32) + .05, 1.80, .8, T.milk1) for s in (-1, 1)]
    return f


def huts(H, T, x, z, r, n=4, w=1.5):
    """changing huts in a row: red louvred doors in white frames, a lamp by each, under one roof of shingles"""
    f = H.wall(x, 0, z, r); a = n * w / 2; f.box(-a, 0, -.75, a, .1, .8, T.board_dark)
    for i in range(n):
        u = (i - (n - 1) / 2) * w; f.box(u - .7, .1, -.7, u + .7, 2.2, .5, T.board); f.box(u - .45, .1, .45, u + .45, 1.95, .55, T.white); f.box(u - .375, .1, .45, u + .375, 1.875, .55, None); f.box(u - .375, .1, .4, u + .375, 1.875, .475, T.red_dark1)
        c, v0, v1 = q_(u), q_(.1), q_(1.875); d = q_(.475)
        for p in ((c - 15, v0, c - 11, v1), (c + 11, v0, c + 15, v1), (c - 11, v0, c + 11, v0 + 5), (c - 11, v1 - 4, c + 11, v1), (c - 11, q_(.95), c + 11, q_(1.05))): f.cells(p[0], p[1], d, p[2], p[3], d + 1, T.red1)
        for v in range(v0 + 6, v1 - 5, 3): q_(.93) < v < q_(1.05) or f.cells(c - 11, v, d, c + 11, v + 1, d + 1, T.red1)
        f.cells(c + 11, q_(.98), d + 1, c + 13, q_(1.03), d + 3, T.gold1); f.box(u + .55 - .05, 1.80, .5, u + .60, 1.85, .575, T.bronze1)
        with H.group(H.now + '_l', lamp='lamp_windows', light=0): f.box(u + .50, 1.65, .525, u + .60, 1.80, .6, T.milk1)
    roof(f, T, -a + .05, a - .05, -.7, .55, 2.2, .6); return f


# ── built of sand ──
def mound(H, T, x, z, rx, rz, h, seed=1): H.shape_(x - rx * 1.2, 0, z - rz * 1.2, x + rx * 1.2, h + .1, z + rz * 1.2, T.castle, lambda X, Y, Z: Y <= h * np.clip(1 - ((X - x) / rx) ** 2 - ((Z - z) / rz) ** 2 + .10 * noise(X / .3, 0 * X, Z / .3, seed), 0, 1) ** .8)
def turret(H, T, x, z, r, y, h, cone=True):
    c = lambda e, y0, y1, k: H.shape_(x - e - .05, y0, z - e - .05, x + e + .05, y1, z + e + .05, k, lambda X, Y, Z: np.hypot(X - x, Z - z) <= e); c(r, y, y + h, T.castle1); c(r + .025, y + h - .05, y + h, T.castle1); [H.grid.__setitem__((H.c(x + math.sin(a) * r * .8, 0), slice(H.c(y + h, 1), H.c(y + h + .05, 1)), H.c(z + math.cos(a) * r * .8, 2)), T.castle1.ids()[0]) for a in np.linspace(0, math.tau, 9)[:-1]]
    if cone: H.shape_(x - r, y + h, z - r, x + r, y + h + r * 2, z + r, T.castle1, lambda X, Y, Z: np.hypot(X - x, Z - z) <= r * .85 * (1 - (Y - y - h) / (r * 2))); return y + h + r * 2
    return y + h


def flag(H, T, x, z, y, h=.3, look=None): i, j, k = H.c(x, 0), H.c(y, 1), H.c(z, 2); n = q_(h); H.cells(i, j - 1, k, i + 1, j + n, k + 1, T.white1); [H.cells(i + 1 + a, j + n - 5 + abs(a) // 3, k, i + 2 + a, j + n - abs(a) // 3, k + 1, look or T.red1) for a in range(7)]


def sand_resort(H, T, x, z):
    """the hotel's tower with its three wings, scratched out of sand with a comb, with a wall and towers round it"""
    mound(H, T, x, z, 1.1, .9, .18, 3)
    for a in (0, 120, 240):
        s, c = math.sin(math.radians(a)), math.cos(math.radians(a)); H.shape_(x - .8, .10, z - .8, x + .8, 1.05, z + .8, T.castle1, lambda X, Y, Z: (lambda p, q: (p > 0) & (p < .58 - .10 * (Y > .95)) & (np.abs(q) < .135 - .03 * (Y > .95) - .024 * (np.mod(Y, .075) < .025) * (Y < .95)))((X - x) * s + (Z - z) * c, (X - x) * c - (Z - z) * s))
    t = turret(H, T, x, z, .14, 1.0, .22); flag(H, T, x, z, t, .3, T.gold1); R = [(math.sin(a) * .88, math.cos(a) * .70) for a in np.linspace(.35, math.tau + .35, 10)[:-1]]
    for i, (a, b) in enumerate(R):
        turret(H, T, x + a, z + b, .085, .02, .20, i % 2 == 0); p, q = R[(i + 1) % 9]
        for t in np.linspace(.15, .85, 9): u, v = x + a + (p - a) * t, z + b + (q - b) * t; H.box(u - .05, 0, v - .05, u + .05, .15 + .05 * (int(t * 9) % 2), v + .05, T.castle1)


def sand_castle(H, T, x, z):
    """a child's castle: keep, four towers, crenels, a gate and a ditch"""
    mound(H, T, x, z, 1.35, 1.1, .20, 9); w, d = .62, .46; y = .1
    for a, b, c, e in ((-w, d - .075, w, d + .075), (-w, -d - .075, w, -d + .075), (w - .075, -d, w + .075, d), (-w - .075, -d, -w + .075, d)):
        H.box(x + a, y, z + b, x + c, .48, z + e, T.castle1); n = int(max(c - a, e - b) / .15)
        for i in range(n): u, v = (a + (i + .25) * .15, b) if c - a > e - b else (a, b + (i + .25) * .15); H.box(x + u, .48, z + v, x + u + (.075 if c - a > e - b else .15), .55, z + v + (.15 if c - a > e - b else .075), T.castle1)
    for s in (-1, 1): [turret(H, T, x + s * w, z + t * d, .175, y, .52) for t in (-1, 1)]
    H.box(x - .25, y, z - .2, x + .25, .8, z + .2, T.castle1); H.box(x - .3, .75, z - .25, x + .3, .8, z + .25, T.castle1); t = turret(H, T, x, z, .13, .8, .26); flag(H, T, x, z, t, .28); [turret(H, T, x + s * .2, z + t * .15, .06, .8, .12) for s in (-1, 1) for t in (-1, 1)]
    f = H.wall(x, .1, z + d + .075, 0); [f.cells(-e, 0, -1, e, h, 0, T.castle_dark1) for e, h in ((3, 6), (2, 7), (1, 8))]; [H.wall(x, .1, z + .2, 0).cells(u - 1, v, -1, u + 1, v + 3, 0, T.castle_dark1) for u in (-5, 0, 5) for v in (18, 23)]


# ── lights on strings ──
def festoon(H, T, a, b, sag=.5, step=.65, small=False):
    """a string of bulbs from a to b (x, y, z), hanging `sag` metres in the middle -> places for its lamps, about one every two metres. The bulbs are a group of their own, H.now + '_l', and burn with the street lamps. small: bulbs of 5 cm instead of 10, for strings that come near the lens"""
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)[[0, 2]]); at = lambda t: a + (b - a) * t - np.array([0, 4 * sag * t * (1 - t), 0]); e = 2 * E; now = H.now; last = None
    for t in np.linspace(0, 1, int(L / E)):
        p = at(t); c = tuple(int(math.floor(v / d)) for v, d in zip(p, (e, E, e)))
        if c != last: H.box(c[0] * e, c[1] * E, c[2] * e, c[0] * e + e, c[1] * E + E, c[2] * e + e, T.drape1, 'empty'); last = c
    n = max(2, int(round(L / step)))
    with H.group(now + '_l', lamp='lamp_streets', light=0):
        for i in range(n): p = at((i + .5) / n); x, y, z = (math.floor(v / e) * e for v in p); H.box(*((x, y - .10, z, x + e, y - .025, z + e) if small else (x - e / 2, y - .125, z - e / 2, x + e * 1.5, y - .025, z + e * 1.5)), T.milk1, 'empty')
    k = max(1, int(round(L / 2.2))); return [tuple(float(v) for v in at((i + .5) / k) - np.array([0, .22, 0])) for i in range(k)]
