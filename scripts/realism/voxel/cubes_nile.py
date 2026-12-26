"""Egypt after the taste of the boulevard, in cubes: battered walls in courses, rolls and flared cornices with painted leaves, columns of glyphs, the winged sun, robed figures of gold on blue, pylon gates, lotus columns, pyramids of black glass, a scarab for the pavement.
Metres unless it says cells. nile(H, T) adds the stuffs to a box of looks of cubes_street."""
import math
import numpy as np
import ornament as orn
import glyphs
from shapes import at, letters
from cubes_street import *
from masonry import CELL, dice, noise, speck, veins

FLOOR = ['lime_pave', 'lime_pave2', 'granite', 'granite2', 'dune', 'dune2', 'dune3', 'ochre_pave', 'lapis', 'rust_pave', 'turq']


def nile(H, T):
    L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    def ashlar(i, j, k):      # courses of 50 cm, blocks of 1.2 m, a joint one cube wide
        c = j // 10; a = np.where(c % 2 == 0, 0, 12); u = i + k + a; return np.where((j % 10 == 0) | (u % 24 == 0), 3, np.searchsorted([.45, .78], dice(u // 24, c, 0 * k, 81)))
    one('lime', [0xe8cd97, 0xe1c288, 0xeed7a8, 0xc9a567], ashlar, rough=.62, vary=.06); one('limestone', [0xf2e0b8, 0xecd7a9], speck([2, 1], 82, 6), rough=.58, vary=.05); one('foot', [0x8d5f38, 0x83562f, 0x986a42], speck([1, 1, 1], 83, 5), rough=.45, vary=.07)
    pol = dict(rough=.28, vary=.06, tilt=.10); one('lime_pave', [0xeed9ac, 0xe6cd9b, 0xf2e1ba], veins(60, 0, 84, slab=20), **pol); one('lime_pave2', [0xd8ba82, 0xd0b077], veins(50, 0, 85, slab=12), **pol); one('granite', [0x24242b, 0x2c2c34, 0x34343e], speck([3, 3, 1], 86), rough=.16, vary=.06, tilt=.10); one('granite2', [0x3c3b45, 0x454450], speck([2, 1], 87), rough=.18, vary=.06, tilt=.10)
    one('dune', [0xe6bf7c, 0xdfb670, 0xecca8c], speck([3, 2, 2], 88), rough=.95, vary=.10); one('dune2', [0xd3a660, 0xcb9d57], speck([2, 1], 89), rough=.95, vary=.10); one('dune3', [0xf0d29a, 0xf5dcaa], speck([2, 1], 90), rough=.95, vary=.08)
    one('ochre_pave', [0xe0a02f, 0xd8972a], speck([2, 1], 91), **pol); one('lapis', [0x15399a, 0x1a43ab, 0x122f82], speck([3, 2, 1], 92), rough=.24, vary=.07, tilt=.1); one('rust_pave', [0xb8431f, 0xaa3b1a], speck([2, 1], 93), **pol); one('turq', [0x17a5a0, 0x1cb5ac], speck([1, 1], 94), rough=.26, vary=.07, tilt=.1)
    one('lapis_matt', [0x15399a, 0x1a43ab, 0x122f82], speck([3, 2, 1], 92), rough=.50, vary=.07); one('granite_matt', [0x24242b, 0x2c2c34], speck([2, 1], 86), rough=.50, vary=.06)
    one('papyrus', [0xf6e7c0], rough=.7, vary=.04); one('ink', [0x3a2416], rough=.7, vary=.05, wins=1); one('ink_blue', [0x17409c], rough=.55, vary=.05, wins=1); one('ink_rust', [0xb23a18], rough=.6, vary=.05, wins=1); one('ink_gold', [0xffc95c, 0xf6bb48], speck([2, 1], 95), rough=.26, metal=1, vary=.05, tilt=.4, wins=1)
    one('jet', [0x08090d, 0x0b0c11], speck([2, 1], 96), rough=.06, vary=.03, tilt=.05, coat=1); one('beam_white', [0xeaf4ff], rough=.4, glow=7, vary=0); T.inks = (T.ink1, T.ink_blue1, T.ink_rust1); T.line1 = getattr(T, 'line1', T.gold1); return T


# ── walls ──
def write(w, T, u0, v0, cols, high, seed=1, k=1, rule=True, side=2, inks=None, d=0, field=None, frame=None):
    """columns of glyphs painted on a wall, k cells a dot, on a field of their own. -> its width in cells"""
    M = glyphs.grown(glyphs.text(cols, high // k, seed, rule, side), k); n = M.shape[0]; field and w.cells(u0, v0, d - 1, u0 + n, v0 + high, d, field, 'full'); inks = inks or T.inks
    for t, look in ((1, inks[0]), (2, inks[1 % len(inks)]), (3, inks[2 % len(inks)]), (9, T.ink_gold1 if inks[0] is T.ink_gold1 else inks[-1])): (M == t).any() and masked(w, M == t, u0, v0, d - 1, d, look)
    frame and w.frame(u0 - 2, v0 - 2, u0 + n + 2, v0 + high + 2, 2, 1, frame, d); return n


def cavetto(H, T, q, y, k=1.0, sides='nsew', roll=True, look='limestone1'):
    """what ends every Egyptian wall: a bound roll, a cornice that flares outwards with painted leaves, a flat slab. q: the block below on the plan, y its top"""
    W = getattr(T, look); h = max(6, int(round(14 * k))); D = max(3, int(round(8 * k))); r = max(2, int(round(3 * k))); paint = [T.ink_blue1.ids()[0], W.ids()[0], T.ink_rust1.ids()[0], W.ids()[0], T.turq1.ids()[0], W.ids()[0]]; p = 3 if k < .8 else 4
    x0, z0, x1, z1 = q; H.box(x0, y, z0, x1, y + (r + h + 3) * CELL, z1, W)
    for s, (w, L) in H.faces(q, y).items():
        if s not in sides: continue
        n = q_(L); ea, eb = {'s': ('w', 'e'), 'n': ('e', 'w'), 'e': ('s', 'n'), 'w': ('n', 's')}[s]; ea, eb = ea in sides, eb in sides; ext = lambda d: (-d * ea, n + d * eb)
        if roll: a, b = ext(2); w.cells(a, 0, 0, b, r, 2, W); [w.cells(u, 0, 1, u + 2, r, 2, T.ink_gold1) for u in range(a + 3, b - 2, 10)]
        m = n + 2 * D; B = np.zeros((m, h, D), np.uint16); u = np.arange(m) - D; ids = np.array(paint, np.uint16)[(np.mod(u, 6 * p) // p)]
        for v in range(h):
            d = 1 + int(round((D - 1) * (v / (h - 1)) ** 2.1)); lo, hi = ext(d); g = (u >= lo) & (u < hi); B[g, v, :d] = W.ids()[0]
            if v >= 2: B[g, v, d - 1] = ids[g]
        w.stamp(B, -D, r if roll else 0, 0); a, b = ext(D); w.cells(a, (r if roll else 0) + h, 0, b, (r if roll else 0) + h + 3, D, W); w.cells(a, (r if roll else 0) + h + 1, D - 1, b, (r if roll else 0) + h + 2, D, T.ink_gold1)
    return y + ((r if roll else 0) + h + 3) * CELL


def battered(H, T, q, y0, y1, course=.75, back=.05, look='lime', sides='nsew', foot=.35):
    """a block whose courses step back as they rise, on a dark foot. -> how far (cells) the wall stands back at a height (cells)"""
    x0, z0, x1, z1 = q; n = max(1, int(round((y1 - y0) / course))); c = (y1 - y0) / n; m = lambda s, e: e if s in sides else 0
    for i in range(n): e = back * i; H.box(x0 + m('w', e), y0 + c * i, z0 + m('n', e), x1 - m('e', e), y0 + c * (i + 1), z1 - m('s', e), getattr(T, look))
    if foot: H.box(x0 - m('w', .05), y0, z0 - m('n', .05), x1 + m('e', .05), y0 + foot, z1 + m('s', .05), T.foot); H.box(x0 - m('w', .025), y0 + foot, z0 - m('n', .025), x1 + m('e', .025), y0 + foot + .05, z1 + m('s', .025), T.limestone1)
    return lambda v: q_(back) * min(n - 1, max(0, int(v * CELL / c))), q_(back) * (n - 1)


def wings(w, T, u, v, half, d=0, disc=None):
    """the winged sun, `half` cells to each side, its middle at (u, v)"""
    r = disc or max(4, int(half * .17)); h = int(r * 1.5); X, Y = np.meshgrid(np.arange(-half, half) + .5, np.arange(-h * 2, h + r) + .5, indexing='ij'); a = np.abs(X); t = np.clip((a - r) / (half - r), 0, 1); top = r * .55 + r * .25 * np.sin(t * 2.6); low = -r * 1.15 * (1 - t) ** .7 + r * .30 * t; on = (a > r * .8) & (Y < top) & (Y > low); f = (Y - low) / np.maximum(top - low, 1e-3); fe = np.mod(a - Y * .5, 5) < 1
    at_ = lambda m, e0, e1, look: masked(w, m, u - half, v - h * 2, d + e0, d + e1, look); at_(on, 0, 1, T.ink_gold1); at_(on & (f < .72) & ~fe, 0, 1, T.lapis1); at_(on & (f < .36) & ~fe, 0, 1, T.turq1); q = np.hypot(X, Y); at_(q < r + .3, 0, 2, T.ink_gold1); at_(q < r - 1.4, 1, 2, T.ink_rust1)
    for s in (-1, 1): c = np.hypot(X - s * (r + 3), Y + r * .9); at_((c < 2.4), 1, 2, T.ink_gold1)


def robed(h=64, kind=0):
    """a robed figure walking to the right, h cells high -> numbers: 1 robe, 2 skin of gold, 3 collar and belt, 4 crown, 5 staff"""
    k = h / 2.2; W = int(1.2 * k); X, Y = np.meshgrid((np.arange(W) + .5) / k - .52, (np.arange(h) + .5) / k, indexing='ij'); M = np.zeros((W, h), int); P = lambda *p: orn.inside(list(p), X, Y); way = lambda p, t: np.min([seg(X, Y, a, b) for a, b in zip(p, p[1:])], 0) < t / 2
    M[P((-.17, 1.02), (.17, 1.02), (.27, .10), (-.25, .10))] = 1; M[P((-.26, 1.62), (.26, 1.62), (.17, 1.0), (-.17, 1.0))] = 1; M[P((-.20, 0), (-.20, .10), (.02, .10), (.06, 0))] = 2; M[P((.08, 0), (.08, .10), (.28, .10), (.33, 0))] = 2
    M[way([(.22, 1.54), (.34, 1.28), (.50, 1.36)], .11)] = 1; M[way([(.46, 1.34), (.56, 1.38)], .09)] = 2; M[way([(-.22, 1.54), (-.30, 1.22), (-.24, .98)], .11)] = 1; M[way([(-.25, 1.0), (-.23, .90)], .09)] = 2
    M[P((-.06, 1.60), (.06, 1.60), (.06, 1.72), (-.06, 1.72))] = 2; M[np.hypot((X - .01) / .125, (Y - 1.80) / .13) < 1] = 2; M[P((.10, 1.76), (.17, 1.79), (.11, 1.85))] = 2; M[(np.hypot(X / .27, (Y - 1.66) / .16) < 1) & (Y < 1.66)] = 3; M[P((-.17, .98), (.17, .98), (.17, 1.05), (-.17, 1.05))] = 3; M[P((.05, .98), (.13, .98), (.15, .22), (.05, .22))] = 3
    if kind == 0: M[P((-.15, 1.62), (-.05, 1.62), (-.03, 1.84), (.13, 1.88), (.10, 1.97), (-.12, 1.97), (-.18, 1.80))] = 4; M[way([(.10, 1.92), (.17, 1.98)], .05)] = 3
    elif kind == 1: M[P((-.13, 1.84), (.13, 1.88), (.09, 2.02), (.03, 2.18), (-.05, 2.18), (-.10, 2.02))] = 4
    else: M[P((-.17, 1.55), (-.05, 1.58), (-.04, 1.84), (.13, 1.88), (.09, 1.97), (-.13, 1.96))] = 4; M[np.hypot(X, Y - 2.08) < .10] = 3
    M[(np.abs(X - .53) < .022) & (Y < 1.95) & (M == 0)] = 5; M[(np.hypot(X - .53, Y - 2.0) < .075)] = 5; return M


def seg(X, Y, a, b): ax, ay = a; dx, dy = b[0] - ax, b[1] - ay; t = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return np.hypot(X - ax - t * dx, Y - ay - t * dy)


def scene(w, T, u, v, h, kind=0, turn=1, d=0, back=2, ground='lapis1'):
    """a robed figure of gold on a sunk blue field with a gilt edge, its middle at u. -> half its width in cells"""
    M = robed(h, kind)[::turn]; n = M.shape[0]; a = u - n // 2; e = 3; w.cells(a - e - 2, v - e - 2, d, a + n + e + 2, v + h + e + 2, d + 5, None); w.cells(a - e, v - e, d - back - 1, a + n + e, v + h + e, d - back, getattr(T, ground), None); w.cells(a - e, v - e, d - back, a + n + e, v + h + e, d, None); w.frame(a - e - 2, v - e - 2, a + n + e + 2, v + h + e + 2, 2, 1, T.ink_gold1, d)
    D = d - back
    for t, look, deep in ((1, T.papyrus1, 1), (2, T.ink_gold1, 2), (3, T.ink_rust1 if kind != 1 else T.turq1, 2), (4, T.ink_gold1, 2), (5, T.ink_gold1, 1)): masked(w, M == t, a, v, D, D + deep, look)
    folds = (M == 1) & (np.mod(np.arange(n), 5) == 0)[:, None] & (np.arange(h) < h * .44)[None]; masked(w, folds, a, v, D, D + 1, T.ink_gold1); return n // 2 + e + 2


def pylon(R, H, T, x, z, facing, gap=3.4, tower=2.2, d=1.0, h=5.2, door=3.4, k=1.0, seed=1, figures=(0, 1), both=True, open_=True, wing=True):
    """two battered towers with a lower door between them; its middle at (x, z). -> wall of the front, cells of the lintel (v0, v1)"""
    w = H.wall(x, 0, z, facing); D = d / 2; g = gap / 2; ew = facing % 180 != 0
    def plan(a, b, e=0): p, q = w.cell(q_(a), 0, q_(-D)), w.cell(q_(b), 0, q_(D)); p, q = (np.minimum(p, q) + H.lo) * CELL, (np.maximum(p, q) + H.lo) * CELL; return p[0], p[2], q[0], q[2]
    for s in (-1, 1):
        a, b = sorted((s * g, s * (g + tower))); q = plan(a, b); inset, most = battered(H, T, q, 0, h, .75, .05, 'lime'); e = most * CELL; t = (q[0] + e, q[1] + e, q[2] - e, q[3] - e); cavetto(H, T, t, h, k)
        for side in ((1, -1) if both else (1,)):
            f = w if side > 0 else H.wall(*((w.cell(0, 0, 0) + H.lo) * CELL), facing + 180); c = q_(s * side * (g + tower / 2)); H_ = q_(h); fig = int(H_ * .40); v0 = 26; dd = q_(D) - inset(v0 + fig // 2); hw = scene(f, T, c, v0, fig, figures[(s > 0) ^ (side < 0)], -s * side, dd)
            v1 = v0 + fig + 12; high = H_ - v1 - 8; cols = max(2, (q_(tower) - most * 2 - 14) // 14); n = cols * 13 + cols + 1; dd = q_(D) - inset(v1 + high // 2); f.cells(c - n // 2 - 3, v1 - 3, dd - 4, c - n // 2 + n + 3, v1 + high + 3, dd, T.limestone1); write(f, T, c - n // 2, v1, cols, high, seed * 7 + s + side * 3, d=dd, frame=T.ink_gold1)
    # the door between: jambs, a lintel, the flared cornice with the winged sun
    lin, in_ = .80, .15; thin = lambda p: (p[0] + in_ * ew, p[1] + in_ * (not ew), p[2] - in_ * ew, p[3] - in_ * (not ew)); qq = thin(plan(-g - .15, g + .15)); H.box(qq[0], door, qq[1], qq[2], door + lin, qq[3], T.limestone); top = cavetto(H, T, qq, door + lin, k, 'ew' if ew else 'ns')
    for s in (-1, 1):
        a, b = sorted((s * (g - .30), s * g)); j = thin(plan(a, b)); H.box(j[0], 0, j[1], j[2], door, j[3], T.limestone1); H.box(j[0], 0, j[1], j[2], .35, j[3], T.foot1)
        for side in (1, -1): f = w if side > 0 else H.wall(*((w.cell(0, 0, 0) + H.lo) * CELL), facing + 180); c = q_(side * s * (g - .15)); write(f, T, c - 5, 18, 1, q_(door) - 24, seed + 40 + s, side=0, rule=False, d=q_(D - in_))
    front = H.wall(*((w.cell(0, 0, q_(D - in_)) + H.lo) * CELL), facing); return front, q_(door), q_(door + lin), top


def enclosure(H, T, a, b, z, h=2.4, d=.6, seed=1, along='x', sides='nsew', front='s', bay=2.6, figures=True, k=.8):
    """a battered garden wall from a to b along an axis: panels of glyphs and robed figures by turns under a flared cornice"""
    q = (a, z - d / 2, b, z + d / 2) if along == 'x' else (z - d / 2, a, z + d / 2, b); inset, most = battered(H, T, q, 0, h, .75, .05, 'lime', sides); e = lambda s: most * CELL * (s in sides); t = (q[0] + e('w'), q[1] + e('n'), q[2] - e('e'), q[3] - e('s')); top = cavetto(H, T, t, h, k, sides or front)
    for s in front:
        w, L = H.faces(q)[s]; n = max(1, int(round((L - .3) / bay))); v0 = 24; high = q_(h) - v0 - 10
        for i in range(n):
            c = q_(.15 + (L - .3) * (i + .5) / n); dd = -inset(v0 + high // 2) if s in sides else 0
            if figures and i % 2 == (seed % 2): scene(w, T, c, v0, high, (i // 2 + seed) % 3, 1 if (i // 2) % 2 else -1, dd)
            else: cols = 4; m = cols * 14 + 1; w.cells(c - m // 2 - 3, v0 - 3, dd - 4, c - m // 2 + m + 3, v0 + high + 3, dd, T.limestone1); write(w, T, c - m // 2, v0, cols, high, seed * 13 + i, d=dd, frame=T.ink_gold1)
    return top


def lotus(H, T, x, z, h, r=.42, y=0, seed=1, paint=True, square=False, cap=None):
    """a round column like a bundle of papyrus: foot, rings of paint, glyphs round the shaft, an open blossom with leaves, a block"""
    c = cap or r * 1.75; ch = r * 1.9; W, G = T.limestone1, T.ink_gold1; s0, s1 = .30, h - ch - .30
    turned(H, x, y, z, [(0, .10, r * 1.45, T.foot1), (.10, .20, r * 1.35, T.foot1), (.20, .30, (r * .86, r), T.lapis1), (.30, s1, (r, r * .88), T.limestone1)])
    def leaves(X, Y, Z): an = np.degrees(np.arctan2(X - x, Z - z)); return np.abs(np.mod(an, 45) - 22.5) / 22.5 * .55 < 1 - (Y - y - .30) / .55 - .25
    H.shape_(x - r - .1, y + .30, z - r - .1, x + r + .1, y + .85, z + r + .1, T.turq1, lambda X, Y, Z: (np.hypot(X - x, Z - z) < r + .015) & leaves(X, Y, Z))
    rings = lambda y0, seq: [turned(H, x, y + y0 + .05 * i, z, [(0, .05, r * (1.02 if y0 < s1 / 2 else .93), l)]) for i, l in enumerate(seq)]; rings(.95, (G, T.lapis1, G)); rings(s1 - .35, (G, T.ink_rust1, G, T.lapis1, G, T.turq1, G))
    # glyphs painted round the shaft
    high = q_(s1 - .35 - 1.2) - 4; n = max(6, int(round(2 * math.pi * r * .94 / CELL / 13)))
    if paint and high > 20:
        M = np.stack([glyphs.column(high, seed * 17 + i) for i in range(n)]); v0 = y + 1.16
        def ink(t):
            def f(X, Y, Z):
                an = (np.degrees(np.arctan2(X - x, Z - z)) % 360) / 360 * n; i = np.floor(an).astype(int) % n; u = np.floor((an - np.floor(an)) * 13).astype(int) - 2; v = np.floor((Y - v0) / CELL).astype(int); ok = (u >= 0) & (u < 9) & (v >= 0) & (v < high); i, u, v, ok = np.broadcast_arrays(i, u, v, ok); return ok & (M[i, np.clip(u, 0, 8), np.clip(v, 0, high - 1)] == t)
            return f
        for t, look in ((1, T.ink1), (2, T.ink_blue1), (3, T.ink_rust1)): g = ink(t); paintround(H, x, z, r + .05, v0, high, look, g)
    # the blossom
    b0 = y + s1; R_ = lambda Y: r * .84 + (c - r * .84) * np.clip((Y - b0) / ch, 0, 1) ** 2.1; H.shape_(x - c - .05, b0, z - c - .05, x + c + .05, b0 + ch, z + c + .05, W, lambda X, Y, Z: np.hypot(X - x, Z - z) < R_(Y))
    def petal(m, hi, off=0, wide=1.0): return lambda X, Y, Z: (np.hypot(X - x, Z - z) < R_(Y) + .02) & (np.abs(np.mod(np.degrees(np.arctan2(X - x, Z - z)) + off, 360 / m) - 180 / m) / (180 / m) < wide * (1 - ((Y - b0) / (ch * hi)) ** 1.6))
    q = lambda look, f: H.shape_(x - c - .05, b0, z - c - .05, x + c + .05, b0 + ch, z + c + .05, look, f); q(T.turq1, petal(8, 1.0, 0, .92)); q(T.lapis1, petal(8, .88, 0, .66)); q(G, petal(8, .66, 0, .32)); q(T.ink_rust1, petal(16, .42, 11.25, .7)); turned(H, x, b0 + ch - .05, z, [(0, .05, c + .025, G)]); b = r * .95; H.box(x - b, b0 + ch, z - b, x + b, y + h, z + b, W)


def paintround(H, x, z, r, y, high, look, inside):
    """paints the outer cells of something round, without adding any"""
    a = [H.c(x - r, 0), H.c(y, 1), H.c(z - r, 2)]; b = [H.c(x + r, 0), a[1] + high, H.c(z + r, 2)]; X, Y, Z = np.ix_(*[(np.arange(a[i], b[i]) + H.lo[i] + .5) * CELL for i in range(3)]); m = np.broadcast_to(inside(X, Y, Z), tuple(b[i] - a[i] for i in range(3))); H.cells(*a, *b, look, m & (H.grid[a[0]:b[0], a[1]:b[1], a[2]:b[2]] != 0))


def pyramid(H, T, x, z, e, h, y=0, look='jet1', edge='ink_gold1', cap=.10, floors=0, steps=1):
    """a stepped body of black glass with thin bright edges and a white cap; e: half its width"""
    n = q_(h); E = q_(e); i, k = H.c(x, 0), H.c(z, 2); j = H.c(y, 1); P, G = getattr(T, look), getattr(T, edge)
    for v in range(0, n, steps):
        a = int(round(E * (1 - v / n))); a = max(a, 1); last = v >= n * (1 - cap); H.cells(i - a, j + v, k - a, i + a, j + v + steps, k + a, P if not last else T.beam_white1)
        if last: continue
        if floors and (v // steps) % floors == floors - 1: H.cells(i - a, j + v, k - a, i + a, j + v + steps, k + a, T.granite21)
        for p in (-a, a - steps):
            for r in (-a, a - steps): H.cells(i + p, j + v, k + r, i + p + steps, j + v + steps, k + r + steps, G)


# ── the ground ──
SCARAB = ['ink_gold', 'granite_matt', 'lapis_matt', 'papyrus', 'rust_pave', 'turq', 'limestone', 'ochre_pave']


def scarab(r=3.0):
    """a medallion: a ring for words, lotus leaves, a winged beetle under the sun -> numbers for SCARAB; read from the south"""
    GOLD, BLACK, BLUE, CREAM, RUST, TURQ, LIME, OCHRE = range(8); n = q_(r); X, Z = np.meshgrid((np.arange(-n, n) + .5) * CELL, (np.arange(-n, n) + .5) * CELL, indexing='ij'); Y = -Z; d = np.hypot(X, Z); an = np.degrees(np.arctan2(X, Y)) % 360; M = np.full(d.shape, -1)
    for a, c in ((r, GOLD), (r - .05, BLACK), (r - .50, GOLD), (r - .55, CREAM), (r - 1.0, GOLD), (r - 1.05, BLUE)): M[d < a] = c
    b = (d > r - 1.0) & (d < r - .55); t = (d - (r - 1.0)) / .45; s = np.abs(np.mod(an, 15) - 7.5) / 7.5; w = np.sin(np.clip(t, 0, 1) * math.pi * .92) ** .7; M[b & (s < w * .86)] = GOLD; M[b & (s < w * .60)] = BLUE; e = np.floor(an / 15).astype(int) % 2 == 0; M[b & e & (s < w * .60)] = RUST; M[b & (s < w * .22)] = CREAM
    # wings: three rows of feathers
    k = (r - 1.1) / 1.9; x, y = np.abs(X) / k, Y / k
    for i, (c, a0, top, low, reach) in enumerate(((GOLD, .30, .62, .30, 1.62), (TURQ, .28, .32, .02, 1.50), (CREAM, .26, .04, -.28, 1.26))):
        t = np.clip((x - a0) / (reach - a0), 0, 1); up = top - .30 * t ** 2 + .10 * np.sin(t * 3.1); lo_ = low - .12 * t + .30 * t ** 3; m = (x > a0) & (x < reach) & (y < up) & (y > lo_); M[m] = c; M[m & (np.mod(x + (y - low) * .35, .17) < .035)] = BLUE; M[m & (y > up - .05)] = RUST if c != CREAM else GOLD
    el = lambda cx, cy, a, b: np.hypot((X / k - cx) / a, (Y / k - cy) / b) < 1; M[el(0, 1.10, .36, .36)] = GOLD; M[el(0, 1.10, .29, .29)] = RUST
    for s in (-1, 1):
        for p in (((.18, .30), (.40, .52), (.26, .80)), ((.24, -.30), (.52, -.55), (.42, -.95)), ((.14, -.55), (.30, -.90), (.16, -1.22))):
            for a, b_ in zip(p, p[1:]): M[seg(X / k * s, Y / k, a, b_) < .055] = GOLD
    M[el(0, -.16, .34, .56)] = GOLD; M[el(0, -.16, .28, .50)] = TURQ; M[el(0, .34, .25, .20)] = GOLD; M[el(0, .34, .19, .14)] = TURQ; M[el(0, .58, .15, .11)] = GOLD; M[(np.abs(X / k) < .025) & (Y / k < .20) & (Y / k > -.70)] = GOLD; M[(np.abs(Y / k - .18) < .025) & (np.abs(X / k) < .27)] = GOLD
    M[el(0, -1.42, .16, .16)] = GOLD; M[el(0, -1.42, .10, .10)] = RUST; return M


def procession(G, q, cx, per=2.4):
    """a way of dark granite with a border of ochre lozenges on blue and suns down its middle"""
    x0, z0, x1, z1 = q; X, Z = G.X, G.Z; m = G.on(*q); G.slabs(m, 'granite', 16, 'granite2', 'granite2', (0, 0)); e = np.minimum(X - x0, x1 - X); G.paint(m & (e < .10), 'ochre_pave'); b = m & (e > .20) & (e < .75); G.paint(b, 'lapis'); s = np.abs(np.mod(Z - z0, .5) - .25) + np.abs(e - .475); G.paint(b & (s < .25), 'ochre_pave'); G.paint(b & (s < .12), 'rust_pave'); G.paint(m & (e > .75) & (e < .85), 'ochre_pave'); G.paint(m & (e > .15) & (e < .20), 'ochre_pave')
    c = np.abs(X - cx); t = np.mod(Z - z0, per) - per / 2; d = np.hypot(X - cx, t); w = c + np.abs(t); G.paint(m & (w < .78), 'ochre_pave'); G.paint(m & (w < .70), 'lime_pave'); G.paint(m & (d < .34), 'ochre_pave'); G.paint(m & (d < .27), 'rust_pave')


def dunes(G, where, seed=5):
    """raked sand"""
    X, Z = G.X, G.Z; G.paint(where, 'dune'); n = Z * 1.0 + .22 * np.sin(X * 1.3 + seed) + .16 * noise(X * .5, Z * 0, Z * .5, seed); u = np.mod(n, .55); G.paint(where & (u < .16), 'dune2'); G.paint(where & (u > .40) & (u < .50), 'dune3')


def drift(H, T, x, z, w, d, h=.25, seed=1):      # before anything that stands in it
    """sand blown together: a low mound in even steps"""
    H.shape_(x - w, 0, z - d, x + w, h, z + d, T.dune, lambda X, Y, Z: Y < h * (1.06 - np.hypot((X - x) / w * (1 + .12 * np.sin(Z * 3 + seed)), (Z - z) / d) ** 1.6))
