"""A velvet supper club of the twenties in cubes: tufted walls in burgundy between piers of dark green lacquer and brass, a small stage under a rising sun of coloured glass between red drapes, a bar in emerald, round tables with lamps,
and the money it is proud of: the great ledger, the vault, the deposit boxes, a gilt bull. Sizes in metres unless it says cells. `T = supper(H)` holds the looks of cubes_night and those of this file."""
import math
import numpy as np
from cubes_night import *
from cubes_blues import Pic, Spot_, backbar, drapes, swags, write_
from cubes_book import limb

LAMPLIGHT = (1, .70, .40)


def supper(H):
    T = night(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1}))); grain = lambda i, j, k: np.clip(1.5 + 1.5 * noise(i * .5, j * .05, k * .5, 91) + .5 * noise(i * 1.7, j * .3, k * 1.7, 92), 0, 2.99) // 1; pile = lambda i, j, k: (noise(i * .25, j * .08, k * .25, 5) > 0) * 1
    one('wine', [0x5e1020, 0x6c1426], pile, rough=.85, vary=.07); one('winedeep', [0x360a14, 0x3e0c18], pile, rough=.9, vary=.06); one('emerald', [0x0e4a36, 0x115640], pile, rough=.8, vary=.07); one('greenlac', [0x0e2a20, 0x103024], rough=.22, vary=.04, coat=.8, tilt=.02); one('mahog', [0x46200f, 0x542814, 0x623019], grain, rough=.35, vary=.05, coat=.6); one('mahogdark', [0x26110a, 0x2e160c], grain, rough=.45, vary=.05, coat=.4)
    one('marmo', [0x100e12, 0x17141a, 0x1e1a20, 0x6a5638], veins(40, .013, 7, slab=24), rough=.07, vary=.04, tilt=.04); one('bankers', [0x8c7038, 0x9a7c40], rough=.32, metal=.9, vary=.07, tilt=.3); T.iron1 = L([0x8d939e, 0x989eaa], rough=.32, metal=.8, vary=.05, tilt=.15, grain=1); T.page = L([0xe8d8b0, 0xefe0ba], speck([1, 1], 3, 4), rough=.9, vary=.03, grain=1); T.inkdark = L([0x2a1a14], rough=.8, vary=.05, grain=1); T.redink = L([0xa81c24], rough=.8, vary=.05, grain=1); T.chalk = L([0xe8efe6], rough=.95, vary=.1, grain=1); T.slate = L([0x14342a, 0x173a2f], speck([1, 1], 9, 7), rough=.9, vary=.05, grain=1)
    T.glassray = [L([a, b], speck([1, 1], 11 + i, 4), grain=1, rough=.3, glow=g, vary=.05) for i, (a, b, g) in enumerate(((0xd07810, 0xda861c, .34), (0x065c3c, 0x0a6a46, .30), (0x9c2c10, 0xaa3818, .34)))]; T.lampglass = L([0xffd9a0], grain=1, rough=.4, glow=2.6, vary=.02); T.warmline = L([0xffb45a], grain=1, rough=.4, glow=2.4, vary=0, wins=1); T.gildbull = L([0xf0b850, 0xe8ac44, 0xf6c464], speck([3, 2, 1], 17, 6), rough=.34, metal=.55, vary=.02, tilt=.12, grain=1); T.books = [L([c], rough=.7, vary=.08, grain=1) for c in (0x7a1428, 0x17604a, 0x1f2f5a, 0x8a5a24, 0x3a1a3a, 0xa8722a)]
    T.barn1, T.barn, T.barndark1, T.barnlight1, T.case1, T.backlight1 = T.mahog1, T.mahog, T.mahogdark1, T.mahog1, T.marmo1, L([0xffb24e, 0xffa63e], speck([1, 1], 7, 3), grain=1, rough=.4, glow=1.5, vary=.03); return T


def tufted(T, w, u0, v0, u1, v1, look=None, P=16, Q=20, d=0):
    """velvet buttoned in lozenges, cells"""
    n, m = u1 - u0, v1 - v0
    if n < 6 or m < 6: return
    i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); x = np.abs(np.mod(i - n // 2, P) - P / 2 + .5) / (P / 2); y = np.abs(np.mod(j, Q) - Q / 2 + .5) / (Q / 2); s = np.abs(x + y - 1); L = look or (T.winedeep1, T.wine1); B = np.zeros((n, m, 3), np.uint16); a, b = L[0].ids(), L[1].ids(); t = (noise(i * .2, j * .2, 0 * i, 3) > 0) * 1; B[:, :, 0] = np.array(a)[t % len(a)]; q = s > .13; B[:, :, 1][q] = np.array(b)[t[q] % len(b)]; q = s > .42; B[:, :, 2][q] = np.array(b)[t[q] % len(b)]
    c = ((np.mod(i - n // 2, P) < 1) | (np.mod(i - n // 2, P) > P - 2)) & ((np.abs(np.mod(j, Q) - Q / 2 + .5) < 1)); e = ((np.abs(np.mod(i - n // 2, P) - P / 2 + .5) < 1) & ((np.mod(j, Q) < 1) | (np.mod(j, Q) > Q - 2))); B[:, :, 1][c | e] = T.gold1.ids()[0]; w.stamp(B, u0, v0, d)


def clubwall(R, T, w, u0, u1, h, bays=None, power=1.0, skip=()):
    """mahogany below, buttoned velvet between pilasters of green lacquer with a fan of light on each, a cornice in steps. skip: (from, to) without velvet, metres"""
    H = R.hall; a, b = q_(u0), q_(u1); n = bays or max(1, round((u1 - u0) / 2.2)); f, t, v = 36, q_(3.45), q_(h); G = T.line1; w.cells(a, 0, 0, b, 7, 4, T.black1); w.cells(a, 7, 0, b, 8, 4, G); w.cells(a, 8, 0, b, f, 2, T.mahog1); w.cells(a, f, 0, b, f + 3, 5, T.mahog1); w.cells(a, f + 2, 5, b, f + 3, 6, G); w.cells(a, f + 3, -1, b, t, 0, T.winedeep, 'full'); cut = [a + (b - a) * i // n for i in range(n + 1)]
    for p, q in zip(cut, cut[1:]):
        w.panel(p + 9, 11, q - 9, f - 3, [(1, 2, G), (2, 1, T.mahogdark1), (None, 1, T.mahogdark1)], 2)
        free = [(p, q)]
        for x0, x1 in skip: free = [r for m, n_ in free for r in ((m, min(n_, q_(x0))), (max(m, q_(x1)), n_)) if r[1] - r[0] > 34] if q_(x0) < q and q_(x1) > p else free
        for m, n_ in free: w.frame(m + 7, f + 5, n_ - 7, t - 3, 2, 3, G); w.frame(m + 9, f + 7, n_ - 9, t - 5, 1, 2, T.mahogdark1); tufted(T, w, m + 10, f + 8, n_ - 10, t - 6)
    for c in cut:
        c = min(max(c, a + 5), b - 5)
        if not any(q_(x0) - 6 < c < q_(x1) + 6 for x0, x1 in skip): fanpier(R, T, w, c, t, 8)
    w.cells(a, t, 0, b, t + 3, 9, T.mahog1); w.cells(a, t + 3, 0, b, t + 4, 10, G); w.cells(a, t + 4, 0, b, v - 9, 3, T.greenlac1); k = max(1, round((b - a) / 12)); [w.cells(x, t + 6, 3, x + 5, v - 11, 4, T.bankers1) for x in (a + round((b - a) * (i + .5) / k) - 2 for i in range(k))]
    for i in range(3): w.cells(a, v - 9 + 3 * i, 0, b, v - 6 + 3 * i, 6 + 4 * i, T.mahog1); w.cells(a, v - 7 + 3 * i, 6 + 4 * i, b, v - 6 + 3 * i, 7 + 4 * i, G)
    power and R.lamp('area', at=tuple((w.cell((a + b) // 2, t + 2, 18) + H.lo) * CELL), to=(float(-w.N[0]) * .5, -1, float(-w.N[2]) * .5), power=power * (b - a) * CELL * 1.5, size=((b - a) * CELL * .96, .15), color=LAMPLIGHT)


def fanpier(R, T, w, c, t, d=8):
    w.cells(c - 6, 0, 0, c + 6, 10, d + 2, T.marmo1); w.cells(c - 6, 10, 0, c + 6, 11, d + 2, T.gold1); w.cells(c - 5, 11, 0, c + 5, t, d, T.greenlac1); [w.cells(c + u, 14, d, c + u + 1, t - 34, d + 1, T.line1) for u in (-4, -1, 0, 3)]; i, j = np.meshgrid(np.arange(20) - 9.5, np.arange(22), indexing='ij'); r = np.hypot(i, j); a = np.arctan2(i, j + .01) / math.pi * 9; B = np.zeros((20, 22, 2), np.uint16); on = (r > 3.5) & (r < 19 - np.abs(a) * 1.2) & (np.abs(a - np.round(a)) < .34) & (np.abs(a) < 3.5); B[on] = T.lampglass.ids()[0]; B[r < 3.5] = T.gold1.ids()[0]; w.stamp(B, c - 10, t - 30, d)


def sunstage(R, H, T, x, z, w=14.0, d=3.6, h=.50, top=3.4):
    """a bandstand, back edge at z: rays of lit glass between brass over three arches, red drapes at both sides, shells of light at its edge"""
    a, b = x - w / 2, x + w / 2; zf = z + d
    with H.group('stage', cut=0):
        H.box(a, 0, z, b, h - .05, zf - .05, T.black1); H.box(a - .05, h - .05, z, b + .05, h, zf, T.mahog1); W = H.wall(a, 0, zf - .05, 0); L = q_(w); [W.cells(u, 3, 0, u + 3, 16, 1, T.bankers1 if (u // 6) % 4 == 0 else T.greenlac1) for u in range(2, L - 3, 6)]; W.cells(0, 1, 0, L, 2, 2, T.line1); W.cells(0, 17, 0, L, 18, 2, T.line1)
        for i in range(13): X = x + (i - 6) * 1.05; H.shape_(X - .15, h, zf - .10, X + .15, h + .15, zf + .0, T.gold1, lambda P, Y, Q, X=X: np.hypot(P - X, Y - h) < .14); H.box(X - .05, h + .0, zf - .15, X + .05, h + .075, zf - .10, T.lampglass)
        for s in (-1, 1): X = x + s * 6.2; H.box(X - .5, 0, zf, X + .5, .15, zf + .60, T.mahog1); H.box(X - .5, .15, zf, X + .5, .325, zf + .30, T.mahog1); H.box(X - .5, .125, zf + .575, X + .5, .15, zf + .61, T.gold1); H.box(X - .5, .30, zf + .275, X + .5, .325, zf + .31, T.gold1)
        for X, k in ((x - 5.1 + 1.5, 0),): H.box(X - 2.2, h, z + .55, X + 2.1, h + .24, z + 1.35, T.black1); H.box(X - 2.225, h + .21, z + .55, X + 2.125, h + .24, z + 1.375, T.line1)
    n, m = q_(8.6), q_(top); I, J = np.meshgrid(np.arange(n) - n / 2 + .5, np.arange(m) + .5, indexing='ij'); r = np.hypot(I, J) * CELL; t = np.arctan2(I, J) / math.pi * 21 + 10.5; k = np.clip(np.floor(t), 0, 20).astype(int); e = np.minimum(t - np.floor(t), np.ceil(t) - t) * math.pi / 21 * r; ids = np.array([g.ids()[0] for g in T.glassray], np.uint16); B = np.zeros((n, m, 4), np.uint16); B[:, :, 0] = ids[k % 3]; q = e < .022; B[:, :, 1][q] = T.line1.ids()[0]; ring = np.zeros(r.shape, bool)
    for R0, g_ in ((1.15, 0), (1.95, 1), (2.75, 0), (3.55, 1)): q = np.abs(r - R0) < .05; B[:, :, 2][q] = T.gold1.ids()[0]; B[:, :, 1][q] = T.gold1.ids()[0]; q2_ = np.abs(r - R0) < .0126; B[:, :, 3][q2_] = T.warmline.ids()[0]
    q = r < .62; B[:, :, 0:3][q] = T.gold1.ids()[0]; edge = (J > m - 5) | (np.abs(I) > n / 2 - 5); B[:, :, 0:3][edge] = T.mahog1.ids()[0]; W = H.wall(x, h, z, 0)
    with H.group('sun', cut=0): W.stamp(B, -n // 2, 0, 0); W.frame(-n // 2 - 1, -1, n // 2 + 1, m + 1, 1, 4, T.gold1)
    with H.group('drapes', cut=0):
        for s in (-1, 1): D = q_(3.55); drapes(T, W, q_(s * 5.35) - 46, 0, 92, D, T.wine1, 6, 46, -s, 9, slim=.45, deep=7); drapes(T, W, q_(s * 6.65) - 18, 0, 36, D, T.winedeep1, 4, 0, 1, 8, deep=6)
        swags(T, W, q_(-7), q_(7), q_(3.65), 9, 22, 16, [T.wine1]); W.cells(q_(-7), q_(3.60), 0, q_(7), q_(3.60) + 6, 24, T.mahog1); W.cells(q_(-7), q_(3.60) + 5, 24, q_(7), q_(3.60) + 6, 25, T.gold1)
    R.lamp('area', at=(x, h + 1.7, z + .35), to=(0, -.1, 1), power=8, size=(7.8, 2.6), color=(1, .76, .42)); R.lamp('area', at=(x, h + .10, zf - .22), to=(0, .5, -1), power=12, size=(13, .1), color=LAMPLIGHT); [R.lamp('spot', at=(x + s * 4.5, 4.6, zf + 1.6), to=(-s * .55, -1, -.75), power=70, angle=42, blend=.8, radius=.10, color=(1, .86, .66)) for s in (-1, 1)]


def desk_(H, T, x, z, y, name='desks'):
    """a music desk with a monogram and its own small lamp"""
    with H.group(name, cut=0): w = H.wall(x, y, z, 0); w.cells(-14, 0, 0, 14, 26, 3, T.greenlac1); w.frame(-14, 0, 14, 26, 1, 4, T.gold1); w.cells(-14, 26, -6, 14, 27, 4, T.gold1); i, j = np.meshgrid(np.arange(18) - 8.5, np.arange(18) - 8.5, indexing='ij'); r = np.hypot(i, j); a = np.arctan2(i, j) / TAU_ * 16; B = np.where(((r < 8.5) & (r > 3) & (np.abs(a - np.round(a)) < .25)) | (np.abs(r - 8) < .6) | (r < 2.2), T.line1.ids()[0], 0).astype(np.uint16); w.stamp(B[:, :, None], -9, 4, 3); w.cells(-6, 33, -3, 6, 35, 1, T.gold1); w.cells(-5, 32, -2, 5, 33, 0, T.lampglass); w.cells(-1, 27, -3, 1, 33, -2, T.gold1)


def emeraldbar(R, H, T, x, z0, z1, h=1.10, d=.75, look=None):
    """a counter along z, its guests to the east, fronted in buttoned velvet between ribs of brass; x: its guests' side"""
    H.box(x - d, 0, z0, x - .05, h - .05, z1, T.mahog1); H.box(x - d, 0, z0, x - .10, .10, z1, T.marmo1); H.box(x - d - .05, h - .05, z0 - .05, x + .15, h, z1 + .05, T.marmo1); H.box(x - d, h - .075, z0 - .025, x + .10, h - .05, z1 + .025, T.line1); W = H.wall(x - .05, 0, z1, 90); L = q_(z1 - z0); n = max(1, round((z1 - z0) / 1.0)); cut = [L * i // n for i in range(n + 1)]
    for p, q in zip(cut, cut[1:]): W.frame(p + 2, 6, q - 2, 39, 1, 2, T.gold1); tufted(T, W, p + 3, 7, q - 3, 38, look or (T.greenlac1, T.emerald1), 12, 14)
    W.cells(0, 40, 0, L, 41, 3, T.warmline); H.box(x + .075, .20, z0 + .1, x + .10, .225, z1 - .1, T.brass1); [H.box(x - .1, .20, z, x + .1, .225, z + .025, T.brass1) for z in np.linspace(z0 + .3, z1 - .3, 5)]; R.lamp('area', at=(x + .06, h - .10, (z0 + z1) / 2), to=(.3, -1, 0), power=6, size=(.05, z1 - z0 - .2), color=LAMPLIGHT)


def baton_(R, H, T, x, z, y, r, top, tiers=4, name='lustre', power=5):
    """a lustre in steps: rings of glass rods, each tier smaller and lower"""
    with H.group(name, cut=0):
        for t in range(tiers):
            q = r * (1 - t * .23); h = y + .30 * (tiers - t); H.shape_(x - q - .1, h - .05, z - q - .1, x + q + .1, h, z + q + .1, T.gold1, lambda X, Y, Z, q=q: np.abs(np.hypot(X - x, Z - z) - q) < .045); H.shape_(x - q - .1, h - .30, z - q - .1, x + q + .1, h - .05, z + q + .1, T.lampglass, lambda X, Y, Z, q=q: (np.abs(np.hypot(X - x, Z - z) - q) < .026) & (np.mod(np.arctan2(X - x, Z - z) / TAU_ * round(q * 34), 1) < .62)); H.shape_(x - q - .1, h - .35, z - q - .1, x + q + .1, h - .30, z + q + .1, T.gold1, lambda X, Y, Z, q=q: np.abs(np.hypot(X - x, Z - z) - q) < .03)
        [H.box(x - .0125 + a, y + .30 * tiers - .03, z - r, x + .0125 + a, y + .30 * tiers, z + r, T.gold1) for a in (0,)]; H.box(x - r, y + .30 * tiers - .03, z - .0125, x + r, y + .30 * tiers, z + .0125, T.gold1); H.box(x - .025, y + .30 * tiers, z - .025, x + .025, top, z + .025, T.gold1); drum(H, x, z, 0, .18, top - .05, top, T.gold1); ball(H, (x, y - .06, z), (.07, .07, .07), T.gold1)
    R.lamp('point', at=(x, y - .20, z), power=power, radius=.3, color=LAMPLIGHT); R.lamp('area', at=(x, top - .12, z), to=(0, 1, .01), power=power * .6, size=(r * 2, r * 2), color=LAMPLIGHT)


# ── what the house is proud of ──
def greatbook(R, H, T, x, z):
    """the open ledger on its velvet bed: two pages of figures, a ribbon, a quill in its pot"""
    with H.group('ledger', cut=1):
        H.box(x - 1.65, 0, z - 1.15, x + 1.65, .15, z + 1.15, T.marmo1); H.box(x - 1.675, .15, z - 1.175, x + 1.675, .175, z + 1.175, T.line1); H.box(x - 1.45, .175, z - .95, x + 1.45, .55, z + .95, T.wine1); H.box(x - 1.475, .55, z - .975, x + 1.475, .60, z + .975, T.gold1); f = H.wall(x - 1.45, .2, z + .95, 0); [f.cells(4 + i * 8, 2, 0, 9 + i * 8, 13, 1, T.winedeep1 if i % 2 else T.bankers1) for i in range(14)]
        top = lambda Z: .66 + (z + .92 - Z) * .30; H.shape_(x - 1.425, .60, z - .95, x + 1.425, 1.30, z + .95, T.emerald1, lambda X, Y, Z: Y < top(Z)); page = lambda X: .10 * np.sqrt(np.clip(1 - ((np.abs(X - x) - .62) / .72) ** 2, 0, 1)); H.shape_(x - 1.35, .60, z - .90, x + 1.35, 1.45, z + .90, T.page, lambda X, Y, Z: (Y >= top(Z)) & (Y < top(Z) + .03 + page(X)) & (np.abs(X - x) > .02)); up = lambda X, Y, Z: (Y >= top(Z) + .03 + page(X) - .025) & (Y < top(Z) + .03 + page(X))
        for i in range(9): Z0 = z - .58 + i * .16; [H.shape_(x + a, .7, Z0, x + b, 1.45, Z0 + .05, T.redink if (i + k) % 4 == 0 else T.inkdark, lambda X, Y, Z: up(X, Y, Z)) for k, (a, b) in enumerate(((-1.22, -.62 - .07 * (i % 3)), (-.42, -.18), (.18, .72 + .06 * (i % 4)), (.95, 1.20)))]
        for a in (-.52, .84): H.shape_(x + a, .7, z - .72, x + a + .026, 1.45, z + .82, T.redink, lambda X, Y, Z: up(X, Y, Z))
        [H.shape_(x + a, .7, z - .80, x + b, 1.45, z - .72, T.redink, lambda X, Y, Z: up(X, Y, Z)) for a, b in ((-1.0, -.35), (.35, 1.0))]; H.shape_(x + .04, .7, z - .9, x + .09, 1.45, z + 1.0, T.redink, lambda X, Y, Z: (Y >= top(Z) + .02) & (Y < top(Z) + .10)); [H.shape_(x + s * 1.33 - .1, .6, z + t * .82 - .1, x + s * 1.33 + .1, 1.35, z + t * .82 + .1, T.gold1, lambda X, Y, Z: (Y < top(Z) + .05)) for s in (-1, 1) for t in (-1, 1)]
        drum(H, x + 1.05, z - .70, 0, .06, 1.10, 1.24, T.black1); limb(H, [(x + 1.05, 1.22, z - .70), (x + 1.12, 1.55, z - .74), (x + 1.30, 1.95, z - .80)], .016, .012, T.page); H.shape_(x + .95, 1.42, z - .84, x + 1.45, 1.98, z - .70, T.wine1, lambda P, Y, Q: (np.abs((P - (x + 1.09 + (Y - 1.4) ** 1.3 * .40)) - .0) < .015 + .10 * np.sin(np.pi * np.clip((Y - 1.40) / .58, 0, 1)) ** .7) & (np.abs(Q - z + .765) < .02))
    R.lamp('spot', at=(x, 4.7, z + .9), to=(0, -1, -.25), power=26, angle=44, blend=.9, radius=.10, color=(1, .84, .60))


def vault(R, H, T, x, z, r=-90):
    """the round door of the strongroom in its steel frame; its wheel is the game's and turns"""
    W = H.wall(x, 0, z, r); W.cells(-58, 0, 0, 58, 116, 8, T.iron1); W.frame(-58, 0, 58, 116, 3, 9, T.gold1); W.frame(-55, 3, 55, 113, 2, 9, T.mahogdark1); i, j = np.meshgrid(np.arange(100) - 49.5, np.arange(100) - 49.5, indexing='ij'); q = np.hypot(i, j); B = np.zeros((100, 100, 8), np.uint16); g, s, k, l = T.gold1.ids()[0], T.iron1.ids()[0], T.bankers1.ids()[0], T.warmline.ids()[0]; B[q < 49, 0:2] = k; B[(q < 49) & (q > 45), 2] = g; B[(q < 44.5) & (q > 43), 1] = l; B[q < 41, 2:5] = s; B[(q < 41) & (q > 39), 5] = g; B[(q < 30) & (q > 28), 5] = g; B[q < 27, 5] = s
    for a in range(12): t = a * TAU_ / 12; m = np.hypot(i - 34.5 * math.cos(t), j - 34.5 * math.sin(t)) < 2.6; B[m, 5:7] = g
    B[q < 11, 5:8] = g; W.stamp(B, -50, 8, 8); R.lamp('area', at=tuple(float(v) for v in (W.cell(0, 122, 26) + H.lo) * CELL), to=(-float(W.N[0]) * .7, -1, 0), power=8, size=(.1, 2.2), color=LAMPLIGHT)


def deposits(R, H, T, x, z, r=-90, w=4.6, h=2.7):
    W = H.wall(x, 0, z, r); n = q_(w / 2); m = q_(h); W.cells(-n, 0, 0, n, m, 6, T.mahogdark1); W.cells(-n - 2, m, 0, n + 2, m + 5, 12, T.greenlac1); W.cells(-n - 2, m + 4, 0, n + 2, m + 5, 13, T.gold1); W.cells(-n, m - 2, 6, n, m - 1, 10, T.warmline); W.cells(-n - 2, 0, 0, n + 2, 6, 10, T.marmo1); a = 18; nx = 2 * n // a; ny = (m - 12) // 13
    for i in range(nx):
        for j in range(ny):
            u, v = -n + 2 + i * a, 8 + j * 13
            if (i, j) == (3, 4): W.cells(u + 1, v + 1, 0, u + a - 1, v + 12, 6, T.black1); W.cells(u + 1, v + 1, 4, u + a - 1, v + 5, 20, T.bankers1); W.cells(u + 3, v + 5, 6, u + a - 3, v + 6, 18, T.black1); c = (W.cell(u + a // 2, v + 8, 13) + H.lo) * CELL; Y = H.look([0xffc81e], rough=.4, vary=.03, grain=1); ball(H, tuple(c), (.085, .07, .085), Y); ball(H, (c[0] - .02, c[1] + .09, c[2]), (.055, .055, .055), Y); ball(H, (c[0] - .08, c[1] + .08, c[2]), (.03, .015, .03), T.glassray[2]); continue
            W.cells(u + 1, v + 1, 6, u + a - 1, v + 12, 7, T.bankers1); W.frame(u + 1, v + 1, u + a - 1, v + 12, 1, 8, T.gold1 if (i + j) % 2 else T.line1); W.cells(u + 4, v + 5, 7, u + 6, v + 8, 8, T.black1); W.cells(u + 10, v + 6, 7, u + 14, v + 8, 8, T.iron1)
    R.lamp('area', at=tuple(float(v) for v in (W.cell(0, m - 3, 14) + H.lo) * CELL), to=(float(-W.N[0]) * .35, -1, 0), power=9, size=(.08, w * .95), color=LAMPLIGHT)


def quotes(R, H, T, x, z, r=-90, w=4.4):
    """the board of tonight's prices in chalk"""
    W = H.wall(x, 1.95, z, r); n, m = q_(w / 2) - 3, 36; W.cells(-n - 4, -m - 4, 0, n + 4, m + 4, 3, T.mahog1); W.frame(-n - 4, -m - 4, n + 4, m + 4, 1, 4, T.gold1); p = Pic(2 * n, 2 * m, 0); write_(p, 'QUOTATIONS', n, 10, 4); p.line([(18, 18), (2 * n - 18, 18)], 4, 1)
    for i, (a, b, c) in enumerate((('HOPE', '14 1/8', 1), ('REGRET', '99 3/4', 1), ('KEVIN', 'DELISTED', 2), ('BULL', 'AT LARGE', 1), ('LUCK', 'NO BID', 2))): y = 26 + i * 10; write_(p, a, 24, y, 1); write_(p, b, 2 * n - 56, y, 4 if c == 1 else 2); p.poly([(2 * n - 14, y + 3), (2 * n - 10, y - 4), (2 * n - 6, y + 3)] if c == 1 else [(2 * n - 14, y - 3), (2 * n - 10, y + 4), (2 * n - 6, y - 3)], 3 if c == 1 else 2)
    N = p.numbers(); W.cells(-n, -m, 3, n, m, 4, T.slate); ids = np.array([0, T.chalk.ids()[0], H.look([0xe07a6a], rough=.95, vary=.1, grain=1).ids()[0], H.look([0x78c890], rough=.95, vary=.1, grain=1).ids()[0], H.look([0xf0cf7a], rough=.95, vary=.1, grain=1).ids()[0]] + [0] * 20, np.uint16); W.stamp(ids[N][:, :, None], -n, -m, 4); W.cells(-n - 4, -m - 7, 0, n + 4, -m - 4, 9, T.mahog1); [W.cells(-30 + 12 * i, -m - 4, 5, -26 + 12 * i, -m - 3, 6, T.chalk) for i in range(4)]
    R.lamp('area', at=tuple(float(v) for v in (W.cell(0, m + 8, 22) + H.lo) * CELL), to=(float(-W.N[0]) * .8, -1, 0), power=7, size=(.1, w * .8), color=LAMPLIGHT); [(W.cells(u - 1, m + 4, 0, u + 1, m + 6, 20, T.gold1), W.cells(u - 5, m + 3, 14, u + 5, m + 7, 22, T.gold1), W.cells(u - 4, m + 2, 15, u + 4, m + 3, 21, T.lampglass)) for u in (-52, 0, 52)]


def bull(R, H, T, x, z):
    """a gilt bull, head down, on a plinth of black stone; turned to the west"""
    G = T.gildbull
    with H.group('bull', cut=1, gives=1):
        H.box(x - 1.0, 0, z - .55, x + 1.0, .10, z + .55, T.gold1); H.box(x - .95, .10, z - .50, x + .95, .40, z + .50, T.marmo1); H.box(x - .975, .40, z - .525, x + .975, .425, z + .525, T.gold1); Y = .425; o = (x, Y, z); b = lambda c, r, look=G: ball(H, (x + c[0], Y + c[1], z + c[2]), r, look)
        b((.34, .64, 0), (.37, .30, .26)); b((-.18, .70, 0), (.40, .37, .29)); b((.05, .66, 0), (.45, .30, .25)); b((-.24, .92, 0), (.24, .14, .17))
        for u, d, P in ((-.38, .16, ((0, .55), (-.10, .28), (-.05, .02))), (-.24, -.16, ((0, .55), (.06, .28), (0, .02))), (.46, .16, ((0, .52), (.10, .28), (.06, .02))), (.56, -.16, ((0, .52), (.06, .30), (.16, .02)))): limb(H, [(u + p, y, d) for p, y in P], .115, .055, G, o=o); H.box(x + u + P[-1][0] - .06, Y, z + d - .06, x + u + P[-1][0] + .06, Y + .06, z + d + .06, G)
        limb(H, [(-.42, .86, 0), (-.62, .74, .02), (-.74, .58, .04)], .21, .15, G, o=o); b((-.78, .56, .04), (.16, .14, .14)); b((-.90, .46, .05), (.11, .09, .10)); ivory = T.page
        for s in (-1, 1): limb(H, [(-.70, .70, .04 + s * .10), (-.71, .76, .04 + s * .25), (-.74, .88, .04 + s * .32), (-.80, 1.0, .04 + s * .28)], .045, .018, ivory, o=o); b((-.66, .62, .04 + s * .18), (.05, .04, .08)); H.box(x - .90, Y + .60, z + .04 + s * .10 - .02, x - .86, Y + .64, z + .04 + s * .10 + .02, T.redink)
        limb(H, [(.68, .78, 0), (.86, .92, .04), (.94, .70, .08), (.90, .44, .10)], .03, .022, G, o=o); b((.90, .40, .10), (.05, .08, .05))
    words(R, 'Number Go Up', x, .19, z + .535, 0, .13, .02, 'brass', font='marc', gives='bull', cut=0); [R.lamp('spot', at=(x + s * 1.4, 4.7, z + 1.8), to=(-s * .5, -1, -.45), power=34, angle=30, blend=.9, radius=.08, color=(1, .86, .62)) for s in (-1, 1)]


def coats(R, H, T, x, z, r=90, w=3.0):
    """a counter before a rail of guests' coats; whoever serves stands between them"""
    W = H.wall(x, 0, z, r); n = q_(w / 2); tones = [T.wine1, T.navy1, T.ochre1, T.black1, T.emerald1, T.page, T.winedeep1]; W.cells(-n, 0, 0, n, 104, 2, T.winedeep1); W.cells(-n, 84, 0, n, 86, 16, T.mahog1); W.cells(-n, 85, 16, n, 86, 17, T.gold1); W.cells(-n + 2, 76, 9, n - 2, 77, 10, T.gold1); g = np.random.default_rng(5)
    for i in range((2 * n - 8) // 8): u = -n + 5 + i * 8; h = int(g.integers(30, 42)); c = tones[(i * 3) % 7]; [W.cells(u + a, 75 - h, 10 - d_, u + a + 1, 73 - abs(a - 2) * 0, 10 + d_, c) for a, d_ in ((0, 5), (1, 7), (2, 7), (3, 7), (4, 6), (5, 4))]; W.cells(u + 2, 73, 9, u + 4, 76, 10, T.gold1)
    for i in range(4): c = (W.cell(-n + 16 + i * (2 * n - 32) // 3, 86, 8) + H.lo) * CELL; drum(H, float(c[0]), float(c[2]), 0, .19, 2.15, 2.175, tones[i + 1]); drum(H, float(c[0]), float(c[2]), 0, .11, 2.175, 2.32, tones[i + 1]); drum(H, float(c[0]), float(c[2]), .10, .1251, 2.175, 2.21, T.gold1)
    W.cells(-n, 0, 40, n, 38, 54, T.mahog1); W.cells(-n, 0, 40, n, 4, 55, T.marmo1); W.cells(-n - 1, 38, 38, n + 1, 40, 58, T.marmo1); W.cells(-n - 1, 37, 39, n + 1, 38, 57, T.line1); k = 3
    for i in range(k): a, b = -n + 2 * n * i // k, -n + 2 * n * (i + 1) // k; W.frame(a + 2, 6, b - 2, 35, 1, 2, T.gold1, 54); tufted(T, W, a + 3, 7, b - 3, 34, None, 12, 14, 54)
    c = (W.cell(20, 40, 48) + H.lo) * CELL; ball(H, (float(c[0]), 1.02, float(c[2])), (.07, .05, .07), T.gold1); W.cells(-24, 40, 44, -14, 41, 52, T.page); W.cells(-n, 98, 0, n, 118, 5, T.greenlac1); W.frame(-n, 98, n, 118, 1, 6, T.gold1)
    p = (W.cell(0, 105, 5) + H.lo) * CELL; words(R, 'Coat Check', float(p[0]) + .004, 2.62, float(p[2]), r, .26, .045, 'neon', font='marc', tone=(1., .74, .42)); R.lamp('area', at=tuple(float(v) for v in (W.cell(0, 96, 24) + H.lo) * CELL), to=(-.2, -1, 0), power=10, size=(.5, w * .9), color=LAMPLIGHT)


def library(R, H, T, x, z, r=90, w=5.0, h=3.2):
    """a century of account books, a rolling ladder before them"""
    W = H.wall(x, 0, z, r); n = q_(w / 2); m = q_(h); W.cells(-n, 0, 0, n, m, 2, T.mahogdark1); W.cells(-n, 0, 0, n, 6, 18, T.mahog1); W.cells(-n - 2, m, 0, n + 2, m + 5, 22, T.mahog1); W.cells(-n - 2, m + 4, 0, n + 2, m + 5, 23, T.gold1); g = np.random.default_rng(9); k = 4; rows = 6; s = (m - 8) // rows
    for i in range(k + 1): u = min(max(-n + 2 * n * i // k, -n + 2), n - 2); W.cells(u - 2, 0, 0, u + 2, m, 17, T.mahog1); W.cells(u, 6, 17, u + 1, m, 18, T.line1)
    for q in range(rows):
        v = 6 + q * s; W.cells(-n, v, 0, n, v + 2, 17, T.mahog1); W.cells(-n, v + 1, 17, n, v + 2, 18, T.line1)
        for i in range(k):
            u, e = -n + 2 * n * i // k + 3, -n + 2 * n * (i + 1) // k - 3
            while u < e - 2: b = int(min(g.integers(2, 5), e - u)); t = int(g.integers(int(s * .55), s - 3)); c = T.books[int(g.integers(6))]; d = int(g.integers(12, 15)); g.random() > .06 and (W.cells(u, v + 2, 2, u + b, v + 2 + t, d, c), W.cells(u, v + 4, d, u + b, v + 5, d + 1, T.gold1), W.cells(u, v + t - 1, d, u + b, v + t, d + 1, T.gold1)); u += b
    W.cells(-n, m - 9, 20, n, m - 8, 21, T.brass1); u = q_(w * .2)
    for i in range(m - 9): d = 34 - int(i * 13 / (m - 9)); [W.cells(u + a, i, d, u + a + 2, i + 1, d + 2, T.mahog1) for a in (-9, 7)]; i % 13 == 8 and W.cells(u - 8, i, d - 1, u + 8, i + 1, d + 3, T.mahog1)
    R.lamp('area', at=tuple(float(v) for v in (W.cell(0, m - 2, 34) + H.lo) * CELL), to=(-.75, -1, 0), power=10, size=(.12, w * .9), color=LAMPLIGHT)


def pedestal(H, T, x, z, h=.82, r=.27): drum(H, x, z, 0, r, 0, .05, T.marmo1); drum(H, x, z, 0, r * .5, .05, .10, T.gold1); drum(H, x, z, 0, .09, .10, h - .10, T.greenlac1); drum(H, x, z, 0, r * .7, h - .10, h - .04, T.mahog1); drum(H, x, z, 0, r, h - .04, h, T.mahog1); drum(H, x, z, r - .025, r + .001, h - .03, h - .005, T.gold1)


def telephone(R, H, T, x, z):
    with H.group('phone', cut=1): pedestal(H, T, x, z); C = H.look([0xc01c30], rough=.2, vary=.03, coat=.9, grain=1); H.shape_(x - .2, .82, z - .13, x + .2, .97, z + .13, C, lambda X, Y, Z: (np.abs(X - x) < .17 - .4 * (Y - .82)) & (np.abs(Z - z) < .12 - .2 * (Y - .82))); drum(H, x, z + .02, 0, .07, .97, .985, T.page); H.box(x - .20, 1.0, z - .03, x + .20, 1.05, z + .03, C); [H.box(x + s * .16 - .05, .95, z - .05, x + s * .16 + .05, 1.05, z + .05, C) for s in (-1, 1)]; H.box(x - .30, 1.18, z - .02, x + .30, 1.36, z + .02, T.black1); H.box(x - .325, 1.155, z - .025, x + .325, 1.18, z + .025, T.gold1); H.box(x - .0125, 1.05, z - .025, x + .0125, 1.18, z, T.gold1)
    words(R, 'Margin Desk', x, 1.235, z + .025, 0, .075, .012, 'neon', font='marc', tone=(1., .40, .36), wide=.54); R.lamp('point', at=(x, 1.3, z + .25), power=.25, radius=.08, color=(1, .4, .34))


def ticker(R, H, T, x, z):
    with H.group('ticker', cut=1):
        pedestal(H, T, x, z, .86); H.box(x - .11, .86, z - .10, x + .11, .98, z + .10, T.gold1); drum(H, x, z, 0, .05, .98, 1.10, T.gold1); H.shape_(x - .1, .96, z - .03, x + .1, 1.16, z + .03, T.gold1, lambda X, Y, Z: (lambda r: (r < .085) & (r > .05))(np.hypot(X - x, Y - 1.06))); [drum(H, x, z, .21, .235, y, y + .025, T.gold1) for y in (.86,)]; g = np.random.default_rng(4); P = [(x, .95, z + .10), (x + .03, .88, z + .30), (x + .05, .5, z + .34)]; limb(H, P, .014, .014, T.page)
        for i in range(7): a = i * 1.9; r = .10 + i * .03; c = (x + .06 * math.sin(a), z + .38 + .05 * math.cos(a)); H.shape_(c[0] - r - .03, .0, c[1] - r - .03, c[0] + r + .03, .025 * (i % 3 + 1), c[1] + r + .03, T.page, lambda X, Y, Z, c=c, r=r, i=i: (np.abs(np.hypot(X - c[0], Z - c[1]) - r) < .014) & (Y > .025 * (i % 3)))
    R.lamp('point', at=(x, 1.62, z + .35), power=.35, radius=.10, color=LAMPLIGHT)


def cardtable(R, H, T, x, z, felt, name):
    """a round table in felt with a rim of brass, cards and chips lying on it, a small lamp in its middle"""
    with H.group(name, cut=1): drum(H, x, z, 0, .36, 0, .05, T.marmo1); drum(H, x, z, 0, .30, .05, .075, T.gold1); drum(H, x, z, 0, .10, .075, .66, T.mahog1); drum(H, x, z, 0, .62, .64, .70, T.mahogdark1); drum(H, x, z, 0, .85, .70, .75, T.mahog1); drum(H, x, z, 0, .74, .75, .7625 + .0125, felt); drum(H, x, z, .72, .7451, .75, .7625 + .0125, T.gold1); g = np.random.default_rng(int(x * 7 + z)); [(lambda a, r: H.box(x + r * math.sin(a), .775, z + r * math.cos(a), x + r * math.sin(a) + .075, .80, z + r * math.cos(a) + .10, T.page))(k * TAU_ / 8 + (.3 if k % 2 else -.05), .50) for k in range(8)]; [(lambda a, r, c, n: drum(H, x + r * math.sin(a), z + r * math.cos(a), 0, .026, .775, .775 + n * .025, c))(g.uniform(0, TAU_), g.uniform(.22, .40), (T.wine1, T.emerald1, T.gold1, T.page)[k % 4], int(g.integers(1, 5))) for k in range(10)]
    put(R, 'table_lamps', (x, z, 0, .72, .775), model='drum_lamp'); R.lamp('point', at=(x, 1.10, z), power=1.1, radius=.12, color=LAMPLIGHT); R.lamp('spot', at=(x, 4.75, z), power=17, angle=46, blend=.9, radius=.10, color=WARM)


def sunrug_(w, d, P=18):
    """a rug with a rising sun: thin rays from the middle of its southern edge over a ground of small fans, a border of larger ones -> 1 field 2 gold 3 deep 4 second tone"""
    n, m = q_(w), q_(d); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); x, y = i - n / 2 + .5, m - j - .5; r = np.hypot(x, y * 1.05); C = np.ones((n, m), int); Q = 12
    for s in (0, 1): u = np.mod(i - n // 2 + s * Q // 2, Q) - Q / 2 + .5; v = np.mod(m - j + s * Q // 2, Q) + .5; e = np.hypot(u, v); q = e < Q / 2 * 1.06; C[q] = 1; C[q & (np.abs(e - 5.5) < .62)] = 4; C[q & (np.abs(e - 3) < .55)] = 4; C[q & (e < 1.2)] = 2
    t = np.arctan2(x, y) / math.pi * P * 2; near_ = np.abs(t - np.round(t)) * r * math.pi / P / 2; far = r > 40; C[far & (near_ < 2.2)] = 3; C[far & (near_ < .62)] = 2; q = r % 88; C[far & (q < 5) ] = 3; C[far & ((q < 1) | ((q >= 4) & (q < 5)))] = 2; C[r <= 40] = 3; C[(np.abs(r - 39) < 1.2) | (r < 14)] = 2; k = np.round(t).astype(int); C[(r > 18) & (r < 34) & (near_ < .8)] = 2
    b = np.minimum(np.minimum(i, n - 1 - i), np.minimum(j, m - 1 - j)); C[b < 16] = 3; C[(b == 0) | (b == 15) | (b == 17)] = 2; C[b == 16] = 3; run = np.where(np.minimum(i, n - 1 - i) < np.minimum(j, m - 1 - j), j, i); u = np.mod(run, 14) - 7 + .5; e = np.hypot(u, b - 2.5); C[(b >= 2) & (b < 13) & (np.abs(e - 6) < .8)] = 2; C[(b >= 2) & (b < 13) & (np.abs(e - 3) < .7)] = 2; return C


def fanround(r):
    n = 2 * q_(r); i, j = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); x, y = i - n / 2 + .5, j - n / 2 + .5; d = np.hypot(x, y); R0 = n / 2; C = np.where(d < R0, 1, 0); P = 20
    for s in (0, 1): u = np.mod(i + s * P // 2, P) - P / 2 + .5; v = np.mod(j + s * P // 2, P) + .5; e = np.hypot(u, v); q = (d < R0 - 14) & (e < P / 2 * 1.05); C[q] = 3; C[q & ((np.abs(e - 9.4) < .7) | (np.abs(e - 6) < .6) | (e < 1.8))] = 2
    C[(d < R0) & (d > R0 - 14)] = 3; a = np.arctan2(y, x) / TAU_ * 60; C[(d < R0 - 3) & (d > R0 - 11) & (np.abs(a - np.round(a)) < .16)] = 2; [C.__setitem__((d < q) & (d > q - 1.4), 2) for q in (R0, R0 - 13)]; return C
