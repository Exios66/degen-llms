"""The hotel upstairs in cubes: silk between gilt panels, numbered doors, slim piers under beams, a window seat over the town, the carpet of the quiet floors.
It goes on where cubes_classic.py stops (the lobby), so that one building rises over the other. Sizes in metres unless it says cells."""
import math
import numpy as np
import carpets, masonry, ornament as orn
from cubes_classic import *
from shapes import Geo, quad, at, letters
from registration_lobby import calm, panes, words

TAU = 2 * math.pi; WARM = (1, .90, .76); GLOW = (1, .78, .52); COVE = (1, .84, .64); s5 = lambda v: round(v / .05) * .05


def suite(H):
    """the lobby's stuffs and, besides, silk, walnut, velvet"""
    T = calm(H, looks(H)); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    grain = lambda i, j, k: np.clip(1.5 + 1.5 * masonry.noise(i * .5, j * .05, k * .5, 31) + .5 * masonry.noise(i * 1.7, j * .3, k * 1.7, 32), 0, 2.99) // 1
    one('walnut', [0x4a2b1b, 0x553321, 0x603b27], grain, rough=.42, vary=.04, coat=.35); one('leaf_wood', [0x6b3a22, 0x774329, 0x834c30], grain, rough=.36, vary=.04, coat=.5); one('velvet', [0x5a2442], rough=.9, vary=.10); one('linen', [0xf5efe2], rough=.92, vary=.05)
    T.teal_velvet = L([0x2f5a5e], rough=.9, vary=.10, grain=1); T.towel = L([0x9fc0ba], rough=.95, vary=.06, grain=1); T.porcelain = L([0xfaf8f3], rough=.12, vary=.015, coat=.8, grain=1); H.tie = T.gold1; D = carpets.damask(36, 48); T.silk = L([0xe6d2a4, 0xd9c088], lambda i, j, k: D[np.mod(i + k, 36), np.mod(j, 48)], rough=.5, vary=.03, grain=1)
    T.dnd = L([0xb8283a], rough=.5, vary=.03, grain=1); T.clean = L([0x2f8a5a], rough=.5, vary=.03, grain=1); T.led = L([0x7cf0a0], rough=.5, glow=3, vary=0, grain=1)
    # warmer than downstairs: columns like cream, and crystal with a flame in every fourth drop
    one('column', [0xf6e8cc, 0xf1e1c2, 0xead7b4], masonry.veins(70, 0, 21, 3), rough=.26, vary=.05, tilt=.08); T.crystal = L([0xffefd0, 0xf4d296, 0xffffff, 0xd6a45e], lambda i, j, k: np.searchsorted([.40, .72, .86], masonry.dice(i, 0 * j, k, 41)), grain=1, rough=.12, glow=2.2, vary=.16, tilt=.8, coat=1); T.spark = L([0xffe6b4], grain=1, rough=.12, glow=7, vary=.1)
    return T


# ── walls ──
def silkwall(H, T, w, u0, u1, top=3.0, tall=True, bay=74):
    """a stretch of wall as in the lobby (stone skirting, low panels, a rail), silk in the tall panels"""
    a, b = q_(u0), q_(u1);
    if b - a < 3: return
    W, G = T.white1, gilt(T); w.cells(a, 0, 0, b, 6, 2, T.brown1); w.cells(a, 6, 0, b, 7, 2, G); w.cells(a, 7, 0, b, 11, 1, W); w.cells(a, 38, 0, b, 40, 2, W); w.cells(a, 40, 0, b, 41, 3, W); w.cells(a, 41, 0, b, 42, 2, G); w.cells(a, 42, 0, b, 44, 1, W); n = max(1, round((b - a) / bay)); e = 5
    for i in range(n):
        p, q = a + round((b - a) * i / n) + e, a + round((b - a) * (i + 1) / n) - e
        if q - p < 10: continue
        w.panel(p, 14, q, 35, [(1, 1, W), (1, 2, W), (2, 1, W), (None, 0, T.ivory1)])
        if tall: w.panel(p, 49, q, q_(top), [(1, 1, W), (1, 2, W), (1, 1, G), (2, 1, W), (None, 0, T.silk)])


def run(H, T, w, L, cuts, top=3.0, u0=0., bay=74):
    """silk between what interrupts a wall: cuts [(from, to), …]"""
    a = u0
    for p, q in sorted(cuts) + [(L, L)]: p > a + .12 and silkwall(H, T, w, a + .05, p - .05, top, bay=bay); a = max(a, q)


def flat(H, T, w, L, top=3.0, bay=74):
    """the same wall painted flat, for one behind which the eye of the walk stands: it is cut away, and any relief on it would hang in the air as thin lines"""
    n = q_(L); v = q_(top); w.cells(0, 0, -1, n, 7, 0, T.brown1); w.cells(0, 41, -1, n, 42, 0, gilt(T)); k = max(1, round(n / bay)); [w.cells(round(n * i / k) + 9, 53, -1, round(n * (i + 1) / k) - 9, v - 4, 0, T.silk) for i in range(k)]


def lintel(R, x0, x1, y, z, high=3.0, side=None, **f):
    """a board of dark wood over the open front of a low hall: when the guest stands near it the eye looks over the edge of the ceiling, and would see nothing there.
    It must stand .47 m behind the front of `R.camera walls`, before which nothing is drawn. side: 'w' or 'e', a board along x0 from the depth z to x1 instead, seen from there"""
    f = {'cut': 0, **f}; ends = {None: ((x0, z), (x1, z)), 'w': ((x0, z), (x0, x1)), 'e': ((x0, x1), (x0, z))}[side]; (a, c), (b, d) = ends; e = {None: (0, .004), 'w': (-.004, 0), 'e': (.004, 0)}[side]
    q = lambda v0, v1, ex, ez: quad((a + ex, v0, c + ez), (b + ex, v0, d + ez), (b + ex, v1, d + ez), (a + ex, v1, c + ez)); R.add('mahogany', q(y + .05, y + high, 0, 0), dens=0, **f); R.add('goldleaf', q(y, y + .06, *e), dens=0, **f)
    if side: return
    n = max(1, round((x1 - x0) / 1.7)); w = (x1 - x0) / n; bar = lambda a, b, u, v: R.add('goldleaf', quad((a, b, z + .004), (u, b, z + .004), (u, v, z + .004), (a, v, z + .004)), dens=0, **f)      # panels in gilt frames: an upright telephone sees much of it
    for i in range(n):
        for g, t in ((.12, .035), (.22, .015)): p, r, lo, hi = x0 + w * i + g, x0 + w * (i + 1) - g, y + .06 + g, y + high - g; bar(p, lo, r, lo + t); bar(p, hi - t, r, hi); bar(p, lo, p + t, hi); bar(r - t, lo, r, hi)


def crown(H, T, w, u0, u1, y, k=.62):
    """a cornice under a ceiling at y, on one wall between two places: the lobby's, smaller"""
    a, b = q_(u0), q_(u1); v = q_(y); W, G = T.white1, gilt(T)
    for v0, v1, d, look in ((-3, 0, 12, W), (-5, -3, 10, W), (-8, -5, 7, T.ivory1), (-10, -8, 5, W), (-11, -10, 3, G), (-13, -11, 2, W)): w.cells(a, v + v0, 0, b, v + v1, d, look)
    w.band(dentils(W, 2, 2, 2, 2), a, b, v - 7, 7)


def beam(H, T, q, y0, y1, look=None):
    """a boxed beam under a ceiling on a rectangle of the plan: a gilt line and a sunk field below, a small cornice on both sides"""
    x0, z0, x1, z1 = q; along = x1 - x0 > z1 - z0; W, G = T.white1, gilt(T); H.box(x0, y0, z0, x1, y1, z1, look or T.ivory); f = H.faces(q)
    for s in ('ns' if along else 'we'):
        w, L = f[s]; n = q_(L); v = q_(y0); t = q_(y1); w.cells(0, v, 0, n, v + 1, 1, W); w.cells(0, v + 2, 0, n, v + 3, 1, G); w.cells(0, v + 5, 0, n, v + 6, 1, W); crown(H, T, w, 0, L, y1, .5) if t - v > 14 else None
    e = .10; H.box(x0 + e, y0, z0 + e, x1 - e, y0 + .025, z1 - e, None); H.ring((x0 + e, z0 + e, x1 - e, z1 - e), y0 + .025, y0 + .05, .025, G)


def post(H, T, x, z, w=.5, y1=3.2):
    """a slim pier under a beam: marble foot, fluted shaft, one row of leaves"""
    h = w / 2; b = lambda e, a, c, look: H.box(x - h - e, a, z - h - e, x + h + e, c, z + h + e, look); b(.10, 0, .15, T.brown); b(.075, .15, .225, T.black1); b(.05, .225, .25, gilt(T)); b(.05, .25, .30, T.white1); b(.025, .30, .35, T.white1); q = (x - h, z - h, x + h, z + h); top = y1 - .95 * .5; flutes(H, q, .35, top - .05, T.column); b(0, top - .05, top, T.white1); capital(H, T, q, top, .5, rows=1)


# ── doors of rooms ──
def plate(R, x, y, z, r, k, w=.30, **f):
    """a word of the stay on the sheet of plates (docs/js/gfx/traced/screens.js): k 0 to 11 a plate 2 to 1, 12 and 13 a sign 4 to 1; x, y, z its middle"""
    long = k >= 12; h = w / (4 if long else 2); u0, u1 = (0, 1) if long else ((k % 2) / 2, (k % 2 + 1) / 2); a = (k - 6 if long else k // 2) / 8; b = a + 1 / 8; R.add('screen', at(quad((-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0), uv=((u0, b - 1), (u1, b - 1), (u1, a - 1), (u0, a - 1))), x, y, z, r), dens=0, live='screen:plates', **f)


def roomdoor(R, H, T, w, u, k, tag=None, hero=False, gives=None, lamps=True, **more):
    """the door of a room in its frame, sunk .10 m into the wall: walnut with gilt panels, a lock, a brass plate with its number (k: which on the sheet), lamps on both sides"""
    W, G, D = T.white1, gilt(T), T.leaf_wood1; wide = 1.25 if hero else 1.0; high = 2.3 if hero else 2.2; a, b, v = q_(u - wide / 2), q_(u + wide / 2), q_(high); opening(H, T, w, u - wide / 2, u + wide / 2, high, deep=.15, wide=7); d = -4; w.cells(a, 0, d - 2, b, v, d, D); w.cells(a, 0, d, b, 1, 4, T.brown1)
    halves = [(a, (a + b) // 2), ((a + b) // 2, b)] if hero else [(a, b)]
    for p, q in halves:
        for v0, v1 in ((9, 32), (36, v - 6 if hero else v - 18)): w.panel(p + 4, v0, q - 4, v1, [(1, 1, G), (1, 1, D), (2, 0, None), (1, 1, D), (None, 0, T.walnut1)], d)
        w.cells(p + 1, 1, d, q - 1, 6, d + 1, T.brass1)
    if hero: c = (a + b) // 2; w.cells(c, 1, d, c + 1, v, d + 1, T.bronze1); [w.cells(c + s, 36, d + 1, c + s + 1, 56, d + 3, T.gold1) for s in (-4, 4)]; [w.cells(a - 2, 1, 4, a - 1, v + 1, 5, T.glow1) for _ in (0,)]; w.cells(b + 1, 1, 4, b + 2, v + 1, 5, T.glow1)
    else: c = b - 6; w.cells(c - 1, 37, d, c + 3, 47, d + 1, T.bronze1); w.cells(c - 5, 40, d + 1, c + 2, 41, d + 3, T.brass1); w.cells(c, 44, d + 1, c + 1, 45, d + 2, T.led); m = (a + b) // 2; w.cells(m - 1, v - 14, d, m + 1, v - 12, d + 1, T.brass1)
    if tag: look = T.dnd if tag == 'dnd' else T.clean; c = b - 9; w.cells(c - 2, 28, d + 3, c + 3, 39, d + 4, look); w.cells(c, 37, d + 3, c + 1, 40, d + 4, None); w.cells(c - 1, 31, d + 4, c + 2, 32, d + 5, T.linen1); w.cells(c - 1, 33, d + 4, c + 2, 34, d + 5, T.linen1)
    f = {**(dict(gives=gives, cut=0) if gives else {}), **more}; o = (w.o + H.lo) * CELL; e = -.075 if not hero else .13; y = high - .19 if not hero else high + .42; p = o + w.U * u + w.N * e; w.cells(q_(u - .175), q_(y - .10), d if not hero else 0, q_(u + .175), q_(y + .10), d + 1 if not hero else 5, T.gold1); plate(R, p[0], o[1] + y, p[2], w.r, k, .30, **f)
    for s in ((-1, 1) if lamps else ()): c = u + s * (wide / 2 + .42); sconce(H, T, w, c, 1.75); q = o + w.U * c + w.N * .26; R.lamp('point', at=(q[0], o[1] + 1.95, q[2]), power=.55 if hero else .42, radius=.06, color=GLOW)


# ── the carpet of the quiet floors ──
def hush(w, d, u0=0, v0=0, P=64):
    """rings of gold linked like a chain mail, a rose and a pale lotus in them by turns, small stars where they cross
    -> 0 aubergine 1 its shade 2 plum 3 gold 4 rose 5 ivory 6 sage 7 old gold"""
    i, j = np.meshgrid(np.arange(w) + u0, np.arange(d) + v0, indexing='ij'); out = np.zeros((w, d), int); H_ = P // 2; near = []
    for kind, (ou, ov) in enumerate(((0, 0), (H_, H_))): near.append((np.mod(i + H_ - ou, P) - H_ + .5, np.mod(j + H_ - ov, P) - H_ + .5))
    r0, r1 = (np.hypot(*p) for p in near); out[(r0 < P * .5) & (r1 < P * .5)] = 2; pin = (np.mod(i + j, 6) == 0) & (np.mod(i - j, 6) == 0); out[pin & (out == 0)] = 1
    for kind, (x, y) in enumerate(near):
        r = np.hypot(x, y); F = carpets.flower(x, y, P * .235, 8, 0 if kind else TAU / 16); t = [(0, 3, 4, 3, 5, 3, 1), (0, 3, 6, 3, 5, 3, 4)][kind]; a = np.arctan2(y, x); leaf = np.abs(np.mod(a / (TAU / 4) + .5, 1) - .5) * TAU / 4 * r; m = (r > P * .245) & (r < P * .40) & (leaf < P * .055 * np.sin(np.pi * np.clip((r / P - .245) / .155, 0, 1))); out[m] = 6; out[m & (leaf < .6)] = 7
        for k in range(1, 7): out[F == k] = t[k]
    for r in (r0, r1): out[np.abs(r - P * .5) < .85] = 3; out[np.abs(r - P * .455) < .55] = 7
    x, y = np.mod(i + P // 4, H_) - H_ // 2 + .5, np.mod(j + P // 4, H_) - H_ // 2 + .5; s = np.abs(x) + np.abs(y); return out


def trellis(w, d, u0=0, v0=0, P=12):
    """the calm field beside it, for cubes of 5 cm -> 0 aubergine 2 plum 3 gold"""
    i, j = np.meshgrid(np.arange(w) + u0, np.arange(d) + v0, indexing='ij'); out = np.zeros((w, d), int); a, b = np.mod(i + j, P), np.mod(i - j, P); out[(a == 0) | (b == 0)] = 2; out[(a == 0) & (b == 0)] = 7; h = P // 2; s = np.minimum(np.abs(a - h), 9) + np.minimum(np.abs(b - h), 9); out[(s <= 1)] = 1; out[(a == h) & (b == h)] = 4; return out


def braid(out, e, i, j, n=9):
    """a border for a carpet of any outline: ivory beads on black between two gold lines"""
    m = (e >= 0) & (e < n); out[m] = 1; out[(e == 0) | (e == n - 1)] = 3; t = np.abs(np.mod(i + j, 12) - 5.5) + np.abs(e - (n - 1) / 2) * 1.2; out[m & (t < 3.2) & (e > 1) & (e < n - 2)] = 4; out[m & (t < 1.5)] = 5; out[(e == n) | (e == n + 1)] = 2; return out


def wool(H, *c, grain=1): return [H.look([v], rough=.97, vary=.10, grain=grain) for v in c]


HUSH = (0x3c202b, 0x2a141d, 0x542f3a, 0xb08a4c, 0xa85c62, 0xdccfb4, 0x4d7a72, 0x84653c)


def pave(H, F, looks_, x0, z0, mask, y=0., cell=1, thick=1):
    """numbers F on the plan, one `cell` cells wide, its corner at (x0, z0): laid so that their top lies `thick` cells over y"""
    ids = np.array([t.ids()[0] for t in looks_], np.uint16)[F]; ids = np.where(mask, ids, 0).astype(np.uint16); ids = ids.repeat(cell, 0).repeat(cell, 1); H.stamp(np.repeat(ids[:, None, :], thick, 1), H.c(x0, 0), H.c(y, 1), H.c(z0, 2))


# ── the window over the town ──
def citywindow(R, H, T, w, u, wide, foot, h, cols=4, d=-10, mat='city_glass', bar=2, transom=.5, **f):
    """a wide window in thin bronze bars, sunk into the wall; its panes"""
    a, b, v0, v1 = q_(u - wide / 2), q_(u + wide / 2), q_(foot), q_(foot + h); B = T.bronze1; w.frame(a, v0, b, v1, 2, 4, B, d - 1); X = [a + 2 + round((b - a - 4) * i / cols) for i in range(cols + 1)]; t = v1 - q_(transom) if transom else v1 - 2
    for x in X[1:-1]: w.cells(x - bar // 2, v0 + 2, d - 1, x + bar - bar // 2, v1 - 2, d + 2, B)
    transom and w.cells(a + 2, t - 1, d - 1, b - 2, t + 1, d + 2, B); c = CELL; q = (d + 1) * c; o = (w.o + H.lo) * c; p = lambda u_, v_, e=q: o + w.U * u_ * c + w.N * e + np.array([0, v_ * c, 0]); R.add(mat, quad(p(a + 2, v0 + 2), p(b - 2, v0 + 2), p(b - 2, v1 - 2), p(a + 2, v1 - 2)), dens=0, **f)
    return lambda e: quad(p(a, v0, e), p(b, v0, e), p(b, v1, e), p(a, v1, e))


def curtain(H, look, w, u0, u1, v0, v1, d=.05, side=1, tie=1.05, pleat=.115, slim=.42, deep=.045):
    """a heavy curtain at one side of a window, u0 to u1 on a wall at its head, gathered at the tie (0: hangs straight) towards u0 (side 1) or u1 (side -1); d how far before the wall"""
    n, m = q_(u1 - u0), q_(v1 - v0); D = q_(.20); u, v, e = np.meshgrid(np.arange(n), np.arange(m), np.arange(D), indexing='ij'); V = v0 + (v + .5) * CELL; t = np.clip(np.where(V > tie, (V - tie) / max(.1, v1 - tie), (tie - V) / max(.1, tie - v0) * .55), 0, 1) if tie else np.ones(u.shape); wide = (slim + (1 - slim) * t ** .75) * (u1 - u0)
    U = ((u if side > 0 else n - 1 - u) + .5) * CELL; x = U / wide; f = .5 + .5 * np.cos(2 * np.pi * x * round((u1 - u0) / pleat)); c = (e + .5) * CELL; on = (x < 1) & (c < .045 + deep * 1.6 * f + .02 * (1 - t)); block = np.where(on, look.ids()[0], 0).astype(np.uint16)
    if tie: k = np.abs(V - tie) < .03; block[on & k] = H.tie.ids()[0]
    w.stamp(block, q_(u0), q_(v0), q_(d))
