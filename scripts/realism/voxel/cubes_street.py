"""Streets and fronts in cubes: wet roads with kerbs, paving with borders and waves, fronts of sandstone with arched windows, canopies, basins with fountains, gates, neon.
Metres unless it says cells. T is the box of looks of looks(H): the hotel's own (cubes_classic) and those of the open air."""
import math
import numpy as np
import ornament as orn
from cubes_classic import *
from cubes_classic import looks as hotel
from masonry import CELL, dice, noise, relief, speck, veins


def looks(H):
    """the hotel's stuffs and those of a street"""
    T = hotel(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    wall = dict(rough=.62, vary=.07); block = lambda seed: (lambda i, j, k: np.searchsorted([.45, .80], dice((i + (j // 9 % 2) * 9) // 18, j // 9, k // 18, seed)))      # ashlar: courses of 45 cm
    one('stone', [0xe9cd97, 0xe4c58b, 0xeed6a5], block(3), **wall); one('pale_stone', [0xf3e6c8, 0xeedfbc], block(5), **wall); one('base_stone', [0xa9713f, 0x9f6838, 0xb37b49], block(9), rough=.40, vary=.07)
    wet = dict(vary=.06, tilt=.10)
    def worn(i, j, k): z = k * .05; n = noise(i * .035, 0 * i + 3.1, k * .11, 71) + .45 * noise(i * .21, 0 * i + 1.7, k * .33, 72); return np.where(n > .62, 3, np.where(dice(i, 0 * j, k, 73) + .22 * n > .62, 1, np.where(dice(i, 0 * j, k, 74) > .86, 2, 0)))
    one('asphalt', [0x272930, 0x2d3038, 0x363942, 0x21232a], worn, rough=.18, **wet); one('tar', [0x26282f], rough=.12, **wet); one('puddle', [0x1b1e27, 0x1e212b], speck([1, 1], 75), rough=.05, vary=.02, tilt=.02)
    one('line', [0xf0ede2, 0xe2ded0], speck([4, 1], 77), rough=.30, vary=.06); one('yellow', [0xf0b429, 0xdfa31f], speck([4, 1], 78), rough=.30, vary=.06); one('kerbstone', [0xd9cdb6, 0xd0c3aa], speck([1, 1], 79, 5), rough=.34, vary=.06); one('redkerb', [0xc8352b, 0xb92d25], speck([3, 1], 80), rough=.30, vary=.05)
    pol = dict(rough=.30, vary=.07, tilt=.12); one('ivory_pave', [0xf1e6cd, 0xeadcbd, 0xe4d3af], veins(60, 0, 23, slab=20), **pol); one('sand_pave', [0xe0c493, 0xd9ba85, 0xe6cda0], veins(60, 0, 29, slab=12), **pol); one('dark_pave', [0x4b3a31, 0x54423a, 0x5e4b42], veins(40, 0, 31), **pol); one('sea', [0x17696c, 0x1c7678, 0x238385], veins(24, 0, 33), **pol); one('brick', [0xb4552f, 0xa84b28, 0xc06238], speck([1, 1, 1], 35), rough=.37, vary=.12, tilt=.12); one('brick2', [0xcf8a52, 0xc67f47], speck([1, 1], 36), rough=.37, vary=.12, tilt=.12); one('coral', [0xe0654a, 0xd55a40], speck([1, 1], 38), **pol)
    one('lawn', [0x3f8a35, 0x4a9a3d, 0x57a946, 0x357a2f], speck([3, 3, 1, 2], 41), rough=.92, vary=.14); one('lawn2', [0x2f7430, 0x387f35, 0x44903d, 0x2a6a2b], speck([3, 3, 1, 2], 42), rough=.92, vary=.14); one('lawn3', [0x6cb552, 0x7fc25e, 0x5da648], speck([2, 1, 2], 44), rough=.92, vary=.14); one('petal', [0xf6e9c8, 0xf2c23e, 0xe8604a, 0xf4f0ee], speck([3, 2, 1, 2], 47), rough=.8, vary=.06); one('soil', [0x4a3222, 0x543a28], speck([1, 1], 43), rough=.95, vary=.1); one('tile', [0x0f8d97, 0x18a3ab, 0x2cb9bd, 0x0b7480], speck([3, 3, 1, 2], 45), rough=.12, vary=.10, tilt=.2); one('deep', [0x0c5f78, 0x0f6f88, 0x138099], speck([1, 1, 1], 46), rough=.2, vary=.08)
    one('red', [0xc4202c], rough=.22, vary=.05); one('pink', [0xd81b74], rough=.22, vary=.05); one('orange', [0xf07a1c], rough=.22, vary=.05); one('navy', [0x18264e], rough=.25, vary=.05); one('cream_paint', [0xfff4dc], rough=.30, vary=.04); one('steel', [0xb9bfc6], rough=.30, metal=1, vary=.05, tilt=.3); one('teal_roof', [0x137a78, 0x0f6b6a], speck([2, 1], 48), rough=.3, vary=.08); one('gravel', [0xb79a74, 0xa88b66, 0xc8ad88, 0x94795a], speck([3, 3, 2, 1], 49), rough=.9, vary=.16)
    one('onyx', [0x17161b, 0x1f1e24], speck([2, 1], 50, 5), rough=.12, vary=.05, tilt=.1); one('curtain', [0xb5342f, 0xc8433a], None, rough=.85, vary=.05)
    neon = lambda name, c, g: one(name, [c], rough=.4, glow=g, vary=0, **({'wins': 1} if name == 'n_cyan' else {}))      # cyan is always a tube one cell thin: whole in large cubes too
    for n, c, g in (('n_pink', 0xff2a94, 6.5), ('n_cyan', 0x25d5ff, 5.5), ('n_amber', 0xffa42a, 6), ('n_red', 0xff2a20, 6), ('n_green', 0x3cff7a, 4.5), ('n_violet', 0x9a4bff, 6), ('n_white', 0xffe9c4, 6.5), ('n_warm', 0xffc87a, 4.2), ('room_lit', 0xffb765, 1.5), ('n_face', 0xffefd0, .95), ('n_disc', 0xfff6e6, 1.5)): neon(n, c, g)
    one('n_ring', [0x22c4f0], rough=.4, glow=2.2, vary=0, wins=1)
    return T


# ── the ground ──
class Ground:
    """a drawing of the floor in cubes of 5 cm: paint numbers of looks on places, sink them, lay it"""
    def __init__(self, H, q, tones):
        self.H = H; self.q = q; self.tones = tones; x0, z0, x1, z1 = q; self.n, self.m = int(round((x1 - x0) / .05)), int(round((z1 - z0) / .05)); self.i, self.j = np.meshgrid(np.arange(self.n), np.arange(self.m), indexing='ij'); self.X, self.Z = x0 + (self.i + .5) * .05, z0 + (self.j + .5) * .05; self.F = np.zeros((self.n, self.m), int); self.Y = np.zeros((self.n, self.m), int); self.zone = np.zeros((self.n, self.m), int)
    def on(self, x0, z0, x1, z1): return (self.X > x0) & (self.X < x1) & (self.Z > z0) & (self.Z < z1)
    def to(self, name): return self.tones.index(name)
    def paint(self, where, name): self.F[where] = self.to(name)
    def slabs(self, where, name, size, gap=None, corner=None, shift=(0, 0)):
        """field of one stone, joints of another and a third where four slabs meet; size in cubes"""
        a, b = np.mod(self.i - shift[0], size), np.mod(self.j - shift[1], size); self.paint(where, name)
        if gap: self.paint(where & ((a == 0) | (b == 0)), gap)
        if corner: d = np.minimum(a, size - a) + np.minimum(b, size - b); self.paint(where & (d <= 2), corner)
    def herringbone(self, where, a, b, k=2):
        """bricks of k x 2 k cubes, laid across each other"""
        u, v = self.i // k, self.j // k; s = np.mod(u - v, 4); flat = s < 2; no = np.where(flat, (u - s) * 31 + v * 7, u * 13 + (v - np.mod(v - u - 1, 4) + 9) * 5); t = dice(no, flat * 1, np.where(flat, v, u), 5); self.paint(where, a); self.paint(where & (t > .62), b)
    def waves(self, where, a, b, per=2.4, high=.32, band=.55, along='x'):
        s, t = (self.X, self.Z) if along == 'x' else (self.Z, self.X); u = np.mod(t + high * np.sin(2 * math.pi * s / per), band * 2); self.paint(where, a); self.paint(where & (u < band), b)
    def lozenges(self, where, cx, z0, per, rows, stretch=1.25):
        """nested lozenges one after the other down a runner; rows of (half width in cubes, name)"""
        x = np.abs((self.X - cx) / .05); z = (self.Z - z0) / .05; w = np.abs(np.mod(z, per) - per / 2) * stretch + x
        for r, c in rows: self.paint(where & (w < r), c)
    def edge(self, q, rows):
        """bands along the inside of a rectangle: (from, to, name) in cubes from its edge"""
        x0, z0, x1, z1 = q; e = np.floor(np.minimum(np.minimum(self.X - x0, x1 - self.X), np.minimum(self.Z - z0, z1 - self.Z)) / .05 + 1e-6)
        for a, b, c in rows: self.paint((e >= a) & (e < b), c)
        return e
    def key(self, where, along, across, a, b):
        """a Greek key, 7 cubes high, on a band whose rows are numbered `across` from 0"""
        K = orn.key(1); self.paint(where, a); self.paint(where & K[np.mod(along, 8), np.clip(across, 0, 6)], b)
    def lay(self, T, thick=2):
        """Y is the depth in cells below y = 0"""
        H = self.H; o = (H.c(self.q[0], 0), H.c(0, 1), H.c(self.q[1], 2)); up = lambda a: np.repeat(np.repeat(a, 2, 0), 2, 1); F, Y = up(self.F), up(self.Y); ids = np.zeros(F.shape, np.uint16)
        for t, name in enumerate(self.tones):
            m = F == t
            if m.any(): look = getattr(T, name); v = look.at(*np.ix_(np.arange(0, self.n * 2, 2) + o[0] + int(H.lo[0]), [int(H.lo[1]) + o[1]], np.arange(0, self.m * 2, 2) + o[2] + int(H.lo[2])))[:, 0]; ids[m] = up(v)[m]
        self.ids = ids; g = H.grid[o[0]:o[0] + ids.shape[0], :, o[2]:o[2] + ids.shape[1]]
        for y in np.unique(Y):
            m = Y == y; top = o[1] - int(y); w = np.where(m)
            for d in range(int(y)): g[:, o[1] - 1 - d, :][m] = 0
            for d in range(thick): g[:, top - 1 - d, :][m] = ids[m]
        self.o = o
    def fine(self, x, z, M, T, names):
        """a drawing in cubes of 2.5 cm, its middle at a place; -1 leaves what is there"""
        H = self.H; w, d = M.shape; a, b = H.c(x, 0) - w // 2, H.c(z, 2) - d // 2; y = H.c(0, 1); g = H.grid
        for t, name in enumerate(names):
            m = M == t
            if m.any(): v = getattr(T, name + '1').at(*np.ix_(np.arange(w) + a + int(H.lo[0]), [y + int(H.lo[1])], np.arange(d) + b + int(H.lo[2])))[:, 0]; [g[a:a + w, y - 1 - k, b:b + d].__setitem__(m, v[m]) for k in range(2)]


def tufts(G, T, share=.015, flowers=.0025):
    """blades and small flowers stand up out of a lawn"""
    H = G.H; rng = np.random.default_rng(5); lawn = np.isin(G.F, [i for i, n in enumerate(G.tones) if n.startswith('lawn')]); d = rng.random(G.F.shape); y = G.o[1]
    for m, name, high in ((lawn & (d < share), 'lawn3', 2), (lawn & (d > 1 - share), 'lawn2', 2), (lawn & (np.abs(d - .5) < flowers), 'petal', 2)):
        look = getattr(T, name).ids()
        for i, j in zip(*np.nonzero(m)): a, b = G.o[0] + 2 * i, G.o[2] + 2 * j; g = H.grid[a:a + 2, y:y + high, b:b + 2]; g[g == 0] = look[int(d[i, j] * 9973) % len(look)]


def rose(r=3.0):
    """a compass for the pavement -> numbers for ('gold', 'onyx', 'sea', 'ivory_pave', 'coral', 'white_stone', 'dark_pave', 'sand_pave')"""
    GOLD, BLACK, SEA, IVORY, CORAL, WHITE, DARK, SAND = range(8); n = int(r / CELL); x, z = np.meshgrid((np.arange(-n, n) + .5) * CELL, (np.arange(-n, n) + .5) * CELL, indexing='ij'); d = np.hypot(x, z); an = np.degrees(np.arctan2(x, -z)) % 360; M = np.full(d.shape, -1)
    for a, c in ((r, GOLD), (r - .05, BLACK), (r - .40, GOLD), (r - .45, SEA), (r - .70, GOLD), (r - .75, IVORY), (1.30, GOLD), (1.25, SEA), (1.05, IVORY)): M[d < a] = c
    s = np.abs(np.mod(an + 3, 6) - 3) / 3; t = np.abs(d - (r - .225)) / .15; b = (d > r - .4) & (d < r - .05); M[b & (s * .55 + t < .92)] = WHITE; M[b & (s * .55 + t < .42)] = GOLD
    w = .5 + .5 * np.sin(np.radians(an * 24)); b = (d > r - .70) & (d < r - .45); M[b & (d < r - .68 + .20 * w)] = WHITE
    b = (d > 1.30) & (d < r - .75); s = np.abs(np.mod(an + 11.25, 22.5) - 11.25) / 11.25; M[b & (s * .9 + np.abs(d - 1.95) / .5 < .42)] = SAND
    st = orn.star(x, z, r - .55); [M.__setitem__(st == k, c) for k, c in ((1, CORAL), (2, DARK), (3, SEA), (4, WHITE), (5, BLACK), (6, SAND), (7, GOLD))]; return M


def star(r=.45):
    """a star in the pavement -> 0 its gold rim, 1 inside, 2 the middle"""
    n = int(r / CELL) + 2; x, z = np.meshgrid((np.arange(-n, n) + .5) * CELL, (np.arange(-n, n) + .5) * CELL, indexing='ij'); P = lambda a, b: [(math.sin(math.pi * k / 5) * (a if k % 2 == 0 else b), -math.cos(math.pi * k / 5) * (a if k % 2 == 0 else b)) for k in range(10)]; M = np.full(x.shape, -1); M[orn.inside(P(r, r * .42), x, z)] = 0; M[orn.inside(P(r * .78, r * .33), x, z)] = 1; M[np.hypot(x, z) < r * .13] = 0; return M


# ── shapes ──
def masked(w, m, u, v, d0, d1, look):
    """cells of a mask [u][v] on a wall, from depth d0 to d1"""
    b = w.turned(np.repeat(m[:, :, None], d1 - d0, 2)); a, c = w.cell(u, v, d0), w.cell(u + m.shape[0], v + m.shape[1], d1); lo = np.minimum(a, c); hi = np.maximum(a, c); s = np.maximum(-lo, 0); e = np.minimum(hi, w.h.shape); b = b[tuple(slice(p, p + (q - r)) for p, q, r in zip(s, e, np.maximum(lo, 0)))]; w.h.cells(*np.maximum(lo, 0), *e, look, b)


def plate(H, pts, x, y, z0, z1, look, grow=0.):
    """a flat shape standing up, facing south: points in metres from (x, y)"""
    P = np.array(pts, float); a, b = P.min(0) - .1 - grow, P.max(0) + .1 + grow; w = H.wall(x + a[0], y + a[1], 0, 0); n, m = q_(b[0] - a[0]), q_(b[1] - a[1]); X, Y = orn.mids(n, m); X, Y = X * CELL + a[0], Y * CELL + a[1]; f = orn.inside(P, X, Y)
    if grow: e = orn.near(np.r_[(P - a) / CELL, (P[:1] - a) / CELL], n, m)[0] * CELL; f = f | (e < grow) if grow > 0 else f & (e > -grow)
    masked(w, f, 0, 0, H.c(z0, 2) - w.o[2], H.c(z1, 2) - w.o[2], look)


def tube(H, pts, x, y, z0, z1, look, wide=2, closed=False):
    """a bent tube of light on such a shape, `wide` cells across"""
    P = np.array(list(pts) + (list(pts[:1]) if closed else []), float); a, b = P.min(0) - .2, P.max(0) + .2; w = H.wall(x + a[0], y + a[1], 0, 0); n, m = q_(b[0] - a[0]), q_(b[1] - a[1]); masked(w, orn.curve((P - a) / CELL, n, m, wide), 0, 0, H.c(z0, 2) - w.o[2], H.c(z1, 2) - w.o[2], look)


def dots(H, pts, x, y, z0, z1, looks_, step=.12, closed=True, r=2):
    """bulbs along a line, r cells wide"""
    P = np.array(list(pts) + (list(pts[:1]) if closed else []), float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(2, round(s[-1] / step))
    for k in range(n): t = s[-1] * k / n; u, v = np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1]); i, j = H.c(x + u, 0), H.c(y + v, 1); H.cells(i - r // 2, j - r // 2, H.c(z0, 2), i - r // 2 + r, j - r // 2 + r, H.c(z1, 2), looks_[k % len(looks_)])


def turned(H, x, y, z, rows, square=False):
    """a turned body on the plan: rows of (lower, upper, radius, look), heights in metres from y; a radius may be (at the foot, at the top); a fifth number: hollow up to that radius"""
    for a, b, r, look, *hole in rows:
        r0, r1 = r if isinstance(r, tuple) else (r, r); e = max(r0, r1) + .05; h = hole[0] if hole else -1; d = (lambda X, Z: np.maximum(np.abs(X - x), np.abs(Z - z))) if square else (lambda X, Z: np.hypot(X - x, Z - z)); H.shape_(x - e, y + a, z - e, x + e, y + b, z + e, look, lambda X, Y, Z: (d(X, Z) < r0 + (r1 - r0) * np.clip((Y - y - a) / max(b - a, 1e-6), 0, 1)) & (d(X, Z) >= h))


# ── fronts ──
def arched(w, u0, u1, foot, spring):
    """mask [u][v] of an arched opening between two cells, its corner at (u0, foot) and the height it takes"""
    n = u1 - u0; r = n / 2; X, Y = orn.mids(n, spring - foot + int(math.ceil(r))); return (Y <= spring - foot) | (np.hypot(X - r, Y - (spring - foot)) < r)


def ring(m, k):
    """a mask grown by k cells to the sides and upwards, without the mask itself (its corner moves by k to the left)"""
    n, h = m.shape; out = np.zeros((n + 2 * k, h + k), bool)
    for a in range(-k, k + 1):
        b = int(round((k * k - a * a) ** .5)) if k > 2 else k
        for c in (0, b): out[k + a:k + a + n, c:c + h] |= m
        out[k + a:k + a + n, :h] |= m
    f = out.copy(); f[k:k + n, :h] &= ~m; return f


def archwindow(H, T, w, u, wide, foot, spring, deep=8):
    """an arched window in a front: moulded frame with a keystone, bars of bronze, red curtains, a lit room behind. -> its box in cells (u0, v0, u1, v1)"""
    a, b, v0, s = q_(u - wide / 2), q_(u + wide / 2), q_(foot), q_(spring); m = arched(w, a, b, v0, s); h = m.shape[1]; W, G = T.pale_stone1, T.gold1; masked(w, m, a, v0, -deep - 8, 0, None)
    for k0, d, look in ((9, 2, W), (7, 4, W), (4, 3, W), (2, 2, G), (1, 3, W)): f = ring(m, k0); masked(w, f, a - k0, v0, 0, d, look)
    with H.group('rooms', lamp='lamp_windows', light=0, cut=0): masked(w, m, a, v0, -deep - 9, -deep - 8, T.room_lit)
    n = b - a; X, Y = orn.mids(n, h); c = np.abs(X - n / 2) / (n / 2); draw = c > .52 + .34 * np.clip(1 - np.abs(Y / h - .30) * 1.2, 0, 1) * (Y < h * .8); fold = np.mod(X.astype(int), 4) < 2; masked(w, m & draw, a, v0, -deep - 5, -deep - 3, T.curtain1); masked(w, m & draw & fold, a, v0, -deep - 3, -deep - 2, T.curtain1); masked(w, m & (np.abs(Y - h * .30) < 1.6) & draw, a, v0, -deep - 2, -deep - 1, G)
    B = T.bronze1; e = m & ~np.pad(m, 1)[2:, 1:-1]; f = np.pad(m, 2); inner = f[4:, 2:-2] & f[:-4, 2:-2] & f[2:-2, 4:] & f[2:-2, :-4]; masked(w, m & ~inner, a, v0, -deep, -deep + 3, B); bars = np.zeros_like(m)
    for t in (1 / 3, 2 / 3): x = int(round(n * t)); bars[x - 1:x + 1] = True
    for y in (int((s - v0) * k / 3) for k in (1, 2, 3)): bars[:, y - 1:y + 1] = True
    masked(w, m & bars & (Y <= s - v0 + 1), a, v0, -deep, -deep + 2, B); r = np.hypot(X - n / 2, Y - (s - v0)); an = np.degrees(np.arctan2(Y - (s - v0), X - n / 2)); masked(w, m & (Y > s - v0) & ((np.abs(r - n * .25) < 1) | (np.minimum(np.mod(an, 36), 36 - np.mod(an, 36)) * np.pi / 180 * r < 1) & (r > n * .25)), a, v0, -deep, -deep + 2, B)
    c = (a + b) // 2; top = v0 + h; w.cells(c - 4, top - 1, 0, c + 4, top + 10, 5, W); w.cells(c - 3, top + 1, 5, c + 3, top + 8, 6, W); w.cells(c - 1, top + 3, 6, c + 1, top + 6, 7, G)
    for x0, x1, d, y0, y1 in ((a - 11, b + 11, 6, -4, 0), (a - 9, b + 9, 4, -7, -4)): w.cells(x0, v0 + y0, 0, x1, v0 + y1, d, W)
    for x in (a - 6, b + 2): w.cells(x, v0 - 14, 0, x + 4, v0 - 7, 3, W)
    return a, v0, b, v0 + h


def moulding(w, u0, u1, v, T, gold=True, k=1.0, ends=(1, 1)):
    """a cornice on a front, its top at v cells: slab, dentils, beads; it turns round both ends"""
    W, G = T.pale_stone1, T.gold1; D = lambda d: max(1, int(round(d * k)))
    for a, b, d, look in ((-3, 0, 16, W), (-5, -3, 14, W), (-9, -5, 10, W), (-10, -9, 9, G if gold else W), (-15, -10, 6, W), (-16, -15, 4, W), (-18, -16, 2, W)): w.cells(u0 - D(d) * ends[0], v + a, 0, u1 + D(d) * ends[1], v + b, D(d), look)
    w.band(dentils(W, 3, 3, 4, D(9) - D(6)), u0, u1, v - 14, D(6))


def frieze(w, u0, u1, v, T, ground=None):
    """leafy scrolls of gold on a sunk band, 16 cells high"""
    S = orn.scroll(56, 14); t = np.zeros((*S.shape, 2), np.uint16); g, i = T.gold1.ids(), T.pale_stone1.ids()[0]; t[S == 1, 0] = i; t[S >= 2, 0] = g[0]; t[S == 3, 1] = g[1]; w.cells(u0, v, -1, u1, v + 16, 0, ground or T.sea1, 'full'); n = (u1 - u0) // 56; a = u0 + (u1 - u0 - n * 56) // 2; [w.stamp(t, a + q * 56, v + 1, 0) for q in range(n)]; [w.cells(u0, v + y, 0, u1, v + y + 1, 1, T.gold1) for y in (-1, 16)]


def balustrade(H, T, x0, x1, z, y, h=.55, bay=1.6):
    """turned balusters between posts along x, on a ledge"""
    W = T.pale_stone1; H.box(x0, y, z - .10, x1, y + .075, z + .10, W); H.box(x0, y + h - .10, z - .125, x1, y + h - .025, z + .125, W); H.box(x0, y + h - .025, z - .10, x1, y + h, z + .10, W); n = max(1, round((x1 - x0) / bay)); P = [x0 + .15 + (x1 - x0 - .3) * i / n for i in range(n + 1)]
    for p in P: p = round(p / .05) * .05; H.box(p - .15, y, z - .15, p + .15, y + h + .025, z + .15, W); H.box(p - .175, y + h + .025, z - .175, p + .175, y + h + .075, z + .175, W); H.box(p - .075, y + .15, z + .15, p + .075, y + h - .15, z + .175, T.gold1)
    for a, b in zip(P, P[1:]):
        m = max(2, round((b - a - .3) / .2)); X = [a + .15 + (b - a - .3) * (i + .5) / m for i in range(m)]
        for x in X: i, k = H.c(x, 0), H.c(z, 2); j = H.c(y, 1); top = q_(h) - 4; [H.cells(i - r, j + c, k - r, i + r, j + d, k + r, W) for c, d, r in ((3, 5, 2), (5, 7, 1), (7, 12, 2), (12, top - 1, 1), (top - 1, top, 2))]


def medallion(T, r=11, core='n_warm'):
    """a round flower with a gilt rim -> block"""
    n = 2 * r + 1; X, Y = orn.mids(n, n); d = np.hypot(X - r - .5, Y - r - .5); s = orn.rosette(2 * (r - 4) + 1, 8); b = np.zeros((n, n, 4), np.uint16); w, g = T.pale_stone1.ids()[0], T.gold1.ids()[0]; b[d < r + .3, 0] = w; b[(d < r + .3) & (d > r - 2.2), 1] = w; b[(d < r - 2) & (d > r - 3.4), 0] = g; k = 4; b[k:k + s.shape[0], k:k + s.shape[1], 1][s > 0] = w; b[k:k + s.shape[0], k:k + s.shape[1], 2][s > 1] = w; b[k:k + s.shape[0], k:k + s.shape[1], 3][s > 2] = g; return b


def wing(H, T, x0, x1, z, h, y=0, windows=2, back=1.6):
    """a stretch of front between two places: base, arched windows between pilasters with leafy capitals, frieze, cornice, balusters with urns"""
    H.box(x0, y, z - back, x1, y + h, z, T.stone); w = H.wall(x0, y, z, 0); L = q_(x1 - x0); w.cells(0, 0, 0, L, 22, 4, T.base_stone); w.cells(0, 22, 0, L, 24, 5, T.pale_stone1); w.cells(0, 24, 0, L, 25, 3, T.gold1); w.cells(0, 0, 0, L, 4, 6, T.base_stone); V = q_(h); top = V - 40; n = windows; bay = (x1 - x0) / n; out = []
    for i in range(n): out.append(archwindow(H, T, w, bay * (i + .5), min(1.75, bay * .52), 1.05, top * CELL - 1.55))
    frieze(w, 0, L, top + 2, T); moulding(w, 0, L, V, T); w.cells(0, top, 0, L, top + 1, 2, T.pale_stone1)
    for i in range(n + 1): u = min(max(bay * i, .30), x1 - x0 - .30); pilaster(H, T, x0 + u, z, 0, w=.6, d=.2, y0=y, y1=y + (top + 1) * CELL, scale=.62)
    for i in range(n):      # the wall between the windows and their neighbours: courses cut a little deeper
        for v in range(34, top - 6, 18): c = q_(bay * i); d = q_(bay * (i + 1)); a, _, b, _ = out[i]; [w.cells(p, v, -1, q, v + 1, 0, None) for p, q in ((c + 14, a - 11), (b + 11, d - 14)) if q > p]
    balustrade(H, T, x0, x1, z - .10, y + h); return out


def canopy(R, H, T, x0, x1, z0, z1, y0, y1, piers, name):
    """a porte cochere: flat roof on square piers, coffers with lamps underneath, a frieze for the name between two rows of bulbs, a stepped crown with a rising sun. -> middles of the lamps"""
    W, P, G = T.pale_stone1, T.stone, T.gold1; H.box(x0, y0, z0, x1, y1, z1, P); w = H.wall(x0, y0, z1, 0); L = q_(x1 - x0); V = q_(y1 - y0); F = H.faces((x0, z0, x1, z1), y0)
    for s in 'sew':
        f, l = F[s]; n = q_(l); a, b = (0, n)
        for v0, v1, d, look in ((0, 2, 3, W), (2, 4, 5, W), (4, 5, 4, G), (V - 3, V, 14, W), (V - 5, V - 3, 12, W), (V - 6, V - 5, 9, G), (V - 9, V - 6, 7, W)): f.cells(a - (d if s != 'e' else 0), v0, 0, b + (d if s != 'w' else 0), v1, d, look)
        f.band(dentils(W, 3, 3, 3, 3), a, b, V - 9, 7)
        if s != 's': f.cells(2, 10, -1, n - 2, V - 12, 0, T.sea1, 'full'); frieze(f, 4, n - 4, (V - 16) // 2 - 1, T)
    w.cells(6, 8, -1, L - 6, V - 11, 0, T.sea1, 'full'); w.panel(4, 6, L - 4, V - 9, [(1, 2, G), (1, 1, W)])
    # underneath
    n, m = 5, 3; lamps = []; X = [x0 + .4 + (x1 - x0 - .8) * i / n for i in range(n + 1)]; Z = [z0 + .4 + (z1 - z0 - .8) * i / m for i in range(m + 1)]
    for a, b in zip(X, X[1:]):
        for c, d in zip(Z, Z[1:]): q = [round(v / .05) * .05 for v in (a + .15, c + .15, b - .15, d - .15)]; coffer(H, T, q, y0, .15); lamps.append(((q[0] + q[2]) / 2, y0 + .12, (q[1] + q[3]) / 2))
    for x, z in piers:
        h = .35; f = lambda e: (x - h - e, z - h - e, x + h + e, z + h + e); b = lambda e, a, c, look: H.box(x - h - e, a, z - h - e, x + h + e, c, z + h + e, look)
        b(.20, 0, .15, T.base_stone); b(.15, .15, .55, T.base_stone); b(.175, .55, .60, W); b(.125, .60, .625, G); b(.10, .625, .70, W); b(.05, .70, .80, W); flutes(H, f(0), .80, y0 - .75, T.pale_stone); b(.025, y0 - .80, y0 - .775, G); capital(H, T, f(0), y0 - .75, .76)
        for s, (q, l) in H.faces(f(.15), .20).items(): q.panel(5, 1, q_(l) - 5, 13, [(1, 1, G), (None, 0, T.base_stone1)])
    # the crown
    cx = (x0 + x1) / 2; z = z1 - .15
    for a, y in ((2.6, .20), (2.1, .40), (1.5, .60)): H.box(cx - a, y1, z - .30, cx + a, y1 + y, z, P); H.box(cx - a - .05, y1 + y - .05, z - .35, cx + a + .05, y1 + y, z + .05, W)
    f = H.wall(cx, y1, z, 0); r = q_(.80); X_, Y_ = orn.mids(2 * r, r); d = np.hypot(X_ - r, Y_); an = np.degrees(np.arctan2(Y_, X_ - r)); masked(f, d < r, -r, 0, -10, 1, W); masked(f, (d < r) & (d > r - 2.5), -r, 0, 1, 3, G); masked(f, (d < r - 4) & (d > r * .42) & (np.abs(np.mod(an, 15) - 7.5) < 4.2), -r, 0, 1, 2, G); masked(f, d < r * .38, -r, 0, 1, 3, T.gold1); masked(f, d < r * .30, -r, 0, 3, 4, G)
    for s in (-1, 1): balustrade(H, T, *sorted((cx + s * 2.75, cx + s * ((x1 - x0) / 2 - .1))), z1 - .25, y1, .45, 1.4)
    with H.group('bulbs', lamp='lamp_signs', light=0, cut=0):
        for k in range(5, L - 5, 6): w.cells(k, 6, 2, k + 2, 8, 4, T.n_white1 if (k // 6) % 3 else T.n_amber1); w.cells(k, V - 11, 2, k + 2, V - 9, 4, T.n_white1 if (k // 6 + 1) % 3 else T.n_amber1)
        for k in range(0, 181, 12): i, j = int(round((r + 1) * math.cos(math.radians(k)))), int(round((r + 1) * math.sin(math.radians(k)))); f.cells(i - 1, j, 2, i + 1, j + 2, 4, T.n_white1)
    return lamps


def portal(H, T, x, z, facing, wide, h, deep=.5, pier=.45, look='stone', trim='pale_stone1', head=.85, y=0):
    """a gate: two piers and a beam, with bands of gold; its middle at (x, z). -> the wall of its front"""
    d = deep / 2; w = H.wall(*((x, y, z)), facing); a, b, D, V = q_(wide / 2), q_(wide / 2 + pier), q_(d), q_(h); P, W, G = getattr(T, look), getattr(T, trim), T.gold1; top = V + q_(head)
    for s in (-1, 1):
        u0, u1 = sorted((s * a, s * b)); w.cells(u0, 0, -D, u1, top, D, P); [w.cells(u0 - e, v0, -D - e, u1 + e, v1, D + e, k) for v0, v1, e, k in ((0, 8, 4, T.base_stone if look == 'stone' else W), (8, 9, 3, G), (V - 6, V - 5, 2, G), (V - 5, V - 2, 3, W), (V - 2, V, 5, W))]
        for t in (1, -1): f = H.wall(*((w.cell((u0 + u1) // 2, 0, D * t) + H.lo) * CELL), facing + (0 if t > 0 else 180)); k = (u1 - u0) // 2; f.panel(-k + 3, 14, k - 3, V - 10, [(1, 1, W), (1, 0, None), (1, 1, G)])
    w.cells(-b, V, -D, b, top, D, P); [w.cells(-b - e, top + v0, -D - e, b + e, top + v1, D + e, k) for v0, v1, e, k in ((-3, 0, 8, W), (-5, -3, 6, W), (-6, -5, 4, G), (-top + V, -top + V + 2, 2, W))]
    return H.wall(*((w.cell(0, 0, D) + H.lo) * CELL), facing), H.wall(*((w.cell(0, 0, -D) + H.lo) * CELL), facing + 180), V, top


# ── what stands in the open ──
def basin(H, T, q, h=.25, down=.35, rim=.30):
    """a pool let into the ground, with a broad rim: tiles of the sea, a band of gold. The water is the game's own, a little below the pavement"""
    x0, z0, x1, z1 = q; b = lambda e, y0, y1, k: H.box(x0 - e, y0, z0 - e, x1 + e, y1, z1 + e, k); b(.05, 0, .05, T.base_stone); b(0, .05, h - .10, T.sea1); b(.025, h - .10, h - .075, T.gold1); b(.05, h - .075, h, T.ivory_pave); r = rim; i = (x0 + r, z0 + r, x1 - r, z1 - r); H.box(i[0], -down, i[1], i[2], h, i[3], None); H.box(i[0], -down - .05, i[1], i[2], -down, i[3], T.deep); H.ring(i, -down, h - .05, -.05, T.tile1); H.ring(i, h - .05, h - .025, .025, T.gold1, -.05)


def shell(T, w=14, h=8):
    """a scallop -> block"""
    X, Y = orn.mids(w, h); an = np.arctan2(X - w / 2, Y + 1.5); r = np.hypot(X - w / 2, Y + 1.5); m = (r < h + 1) & (np.abs(an) < 1.15); b = np.zeros((w, h, 2), np.uint16); b[m, 0] = T.pale_stone1.ids()[0]; b[m & (np.mod(an * 6.2 + .5, 1) < .55), 1] = T.gold1.ids()[0]; return b


def bowls(H, T, x, z, y=.05):
    """two bowls of stone on a stem, in the middle of a pool -> heights and radii of their water"""
    P, W, G = T.pale_stone1, T.white1, T.gold1; turned(H, x, y, z, [(-.40, .30, .45, T.stone1), (.30, .35, .50, P), (.35, .50, (.40, .22), P), (.50, .60, .20, P), (.60, .625, .28, G), (.625, .85, (.26, .85), P), (.85, .95, .95, P), (.95, .975, 1.0, G), (.90, .975, .85, None), (.90, .95, .85, T.tile1), (.875, 1.30, (.20, .14), P), (1.30, 1.325, .22, G), (1.325, 1.45, (.16, .42), P), (1.45, 1.50, .47, P), (1.50, 1.525, .50, G), (1.475, 1.525, .40, None), (1.475, 1.50, .40, T.tile1), (1.45, 1.70, (.10, .07), P), (1.70, 1.85, (.12, .02), G)]); return ((y + .95, .85, .98), (y + 1.50, .40, .50))


def bed(H, T, q, h=.40, look='pale_stone1'):
    """a planted box: walls with a moulding and lozenges, earth in it"""
    x0, z0, x1, z1 = q; P = getattr(T, look); b = lambda e, y0, y1, k: H.box(x0 - e, y0, z0 - e, x1 + e, y1, z1 + e, k); b(.025, 0, .075, T.base_stone1); b(0, .075, h - .05, P); b(.025, h - .075, h - .05, T.gold1); b(.05, h - .05, h, P); H.box(x0 + .10, h - .10, z0 + .10, x1 - .10, h, z1 - .10, None); H.box(x0 + .10, h - .15, z0 + .10, x1 - .10, h - .10, z1 - .10, T.soil); H.ring((x0 + .1, z0 + .1, x1 - .1, z1 - .1), h - .10, h, -.02, P); v = q_(h)
    for w, L in H.faces(q).values():
        n = q_(L); k = max(1, round(n / 36))
        for i in range(k): a, c = round(n * i / k) + 3, round(n * (i + 1) / k) - 3; w.panel(a, 5, c, v - 5, [(1, 1, P), (None, 0, T.sea1)]) if v > 12 else None


def gardenwall(H, T, x0, x1, z, h=1.7, posts=4):
    """a wall with a lattice of stone above a panelled foot, posts with gilt balls"""
    S, W, G = T.stone, T.pale_stone1, T.gold1; e = .15; H.box(x0, 0, z - e, x1, h - .10, z + e, S); H.box(x0, 0, z - e - .05, x1, .20, z + e + .05, T.base_stone); w = H.wall(x0, 0, z + e, 0); n = q_(x1 - x0); H.box(x0, h - .10, z - e - .05, x1, h, z + e + .05, W); w.cells(0, q_(h) - 5, 0, n, q_(h) - 4, 1, G)
    X = [x0 + .2 + (x1 - x0 - .4) * i / posts for i in range(posts + 1)]
    for a, b in zip(X, X[1:]):
        u0, u1 = q_(a - x0 + .28), q_(b - x0 - .28); v0, v1 = 13, q_(h) - 9; w.cells(u0, v0, -12, u1, v1, 0, None); m = np.zeros((u1 - u0, v1 - v0), bool); I, J = np.meshgrid(np.arange(u1 - u0), np.arange(v1 - v0), indexing='ij'); c = (u1 - u0) // 2; p, q = np.mod(I - c + J, 12), np.mod(I - c - J, 12); m = (p < 2) | (q < 2); masked(w, m, u0, v0, -8, -4, W); k = ((p < 2) & (q < 2)); masked(w, k, u0, v0, -4, -3, G); w.frame(u0, v0, u1, v1, 2, 2, W, 0); w.frame(u0, v0, u1, v1, 1, 8, W, -8)
    for x in X: x = round(x / .05) * .05; H.box(x - .2, 0, z - .2, x + .2, h + .10, z + .2, S); H.box(x - .25, 0, z - .25, x + .25, .25, z + .25, T.base_stone); H.box(x - .25, h + .10, z - .25, x + .25, h + .175, z + .25, W); turned(H, x, h + .175, z, [(0, .05, .10, W), (.05, .10, .12, G), (.10, .20, .15, G), (.20, .25, .12, G), (.25, .30, .05, G)]); f = H.wall(x - .2, .4, z + .2, 0); f.panel(3, 0, 13, 44, [(1, 1, W), (None, 0, T.sea1)])


def block(H, T, q, rows):
    """nested boxes on a rectangle of the plan: (lower, upper, how far out, look)"""
    for a, b, e, look in rows: H.box(q[0] - e, a, q[1] - e, q[2] + e, b, q[3] + e, look)
