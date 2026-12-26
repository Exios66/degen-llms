"""Pool clubs in cubes: cabanas of striped canvas with tied curtains, bars under thatch, tubs with a rim of stone and mosaic, lotus canals, a fountain with fires, an old banyan, strings between bamboo poles.
Sizes in metres. `C = club(H, T)` adds its looks to those of `shore(H)`. What gives way before the guest is one group (the roof with its posts and curtains); the seats under those who sit are another, which stays.
"""
import math
import numpy as np
from masonry import CELL, dice, noise, speck
from cubes_shore import E, q_, soft

TURQ = [0x1f8f9a, 0x2ba7a8, 0x177a88, 0xe9dfc6, 0xd9a94e]


def club(H, T):
    L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1}))); cloth = dict(rough=.95, vary=.04)
    shade = lambda n, size, seed: lambda i, j, k: np.clip(np.floor((.5 + .6 * noise(i / size, j / size, k / size, seed) + .25 * (dice(i, j, k, seed + 1) - .5)) * n), 0, n - 1)
    one('canvas', [0xe9dfca, 0xf0e8d6, 0xf5efe0], shade(3, 9, 61), **cloth); one('stripe_red', [0xa81b24, 0xb7242c], shade(2, 9, 63), **cloth); one('stripe_blue', [0x1b3686, 0x23429a], shade(2, 9, 65), **cloth); one('stripe_teal', [0x1d8a8f, 0x27a0a2], shade(2, 9, 67), **cloth)
    one('linen', [0xf2ecdf, 0xf7f2e7], shade(2, 7, 69), **cloth); one('gold_cloth', [0xd9a648, 0xe2b357], shade(2, 5, 71), **cloth); one('pink', [0xe2648e, 0xec7aa0], shade(2, 5, 73), **cloth)
    one('wicker', [0x7e5633, 0x946a42, 0xa87c50], lambda i, j, k: ((i // 2 + k // 2) + j // 2 * 2) % 3, rough=.8, vary=.06)
    # boards 15 cm wide with a dark joint: along x (planks_x) and along z (planks_z); one stuff, so that the pattern costs no rectangles
    plank = lambda a, b, seed: np.where(np.mod(b, 6) == 0, 0, 1 + np.clip(np.floor(dice(np.floor_divide(b, 6), np.floor_divide(a + 37 * np.floor_divide(b, 6), 72), 0 * a, seed) * 3 + .8 * noise(a * .03, b * .5, 0 * a, seed)), 0, 3)).astype(int); wood = [0x7d5a3c, 0xc09868, 0xcba474, 0xd6b182, 0xdfbd90]; one('teak', [0xa87848, 0xb78754, 0xc29361], shade(3, 5, 89), rough=.5, vary=.05, coat=.35)
    T.planks_x = L(wood, lambda i, j, k: plank(i, k, 75), rough=.6, vary=.05, coat=.25); T.planks_z = L(wood, lambda i, j, k: plank(k, i, 77), rough=.6, vary=.05, coat=.25)
    one('mosaic', TURQ, lambda i, j, k: np.select([(q := dice(i // 4, j // 4, k // 4, 79)) < .42, q < .74, q < .90, q < .96], [0, 1, 2, 3], 4), rough=.16, vary=.05, coat=.8); one('tubfloor', [0x2f9fae, 0x3db3bd, 0x4fc3c9], lambda i, j, k: np.floor(dice(i // 4, j // 4, k // 4, 81) * 3), rough=.25, vary=.03, coat=.6)
    one('still', [0x0d5f6c, 0x10707c], shade(2, 30, 83), rough=.05, vary=.01, coat=1.0); one('sign_teal', [0x0f6a70, 0x127279], shade(2, 9, 91), rough=.35, vary=.03, coat=.6); one('teak_dark', [0x4a2d1b, 0x553522], shade(2, 6, 85), rough=.5, vary=.05, coat=.3); one('bamboo', [0xc79a55, 0xb98a46, 0xd4ab66], lambda i, j, k: np.where(np.mod(j, 14) == 0, 1, np.floor(dice(i // 3, 0 * j, k // 3, 87) * 2) * 2), rough=.5, vary=.05, coat=.3)
    one('straw', [0x97703c, 0xb08546, 0xc39a5c, 0xd4b176], lambda i, j, k: np.floor(np.clip(dice(i // 2, j // 5, k // 2, 89) * .75 + .25 * dice(i, 0 * j, k, 91), 0, .999) * 4), rough=.9, vary=.09); one('bark', [0x59432f, 0x6b523a, 0x7d6247, 0x8f7356], shade(4, 5, 93), rough=.92, vary=.09)
    one('leaf', [0x2c6a34, 0x3a7f3e, 0x4f9a48], shade(3, 4, 95), rough=.55, vary=.09); one('pad', [0x3d8a48, 0x4f9d52], shade(2, 6, 97), rough=.4, vary=.05); one('chrome', [0xd2d6da], rough=.14, metal=1, vary=.02); one('brass', [0xd8b063, 0xcfa455], speck([1, 1], 99), rough=.25, metal=1, vary=.05)
    T.bottles = L([0xd9822b, 0x3f9a5a, 0xc23a3a, 0x3a86b4, 0xe8c25a, 0xd8d0c0], lambda i, j, k: np.floor(dice(i // 3, 0 * j, k // 3, 101) * 6), grain=1, rough=.12, glow=.5, vary=.02); T.backlight = L([0xffb566], grain=1, rough=.5, glow=1.5, vary=.0); T.pool_glow = L([0x9ff4ff], grain=1, rough=.4, glow=5, vary=0); return T


# ── a frame of one's own ──
class Spot:
    """axes at (x, z), its front to r (0 south, 90 east): u to the right as one looks at it, y up, d to the front; any r"""
    def __init__(s, H, x, z, r=0): s.H = H; s.x, s.z, s.r = x, z, r; a = math.radians(r); s.c, s.s = math.cos(a), math.sin(a)
    def p(s, u, d): return s.x + u * s.c + d * s.s, s.z - u * s.s + d * s.c
    def shape(s, u0, y0, d0, u1, y1, d1, look, fn=None):
        q = np.array([s.p(u, d) for u in (u0, u1) for d in (d0, d1)]); e = .03; full = lambda U, D: (U >= u0) & (U < u1) & (D >= d0) & (D < d1)
        def inside(X, Y, Z): a, b = X - s.x, Z - s.z; U, D = a * s.c - b * s.s, a * s.s + b * s.c; return full(U, D) & (True if fn is None else fn(U, Y, D))
        s.H.shape_(q[:, 0].min() - e, y0, q[:, 1].min() - e, q[:, 0].max() + e, y1, q[:, 1].max() + e, look, inside)
    def box(s, u0, y0, d0, u1, y1, d1, look):
        if s.r % 90: s.shape(u0, y0, d0, u1, y1, d1, look); return
        a, b = s.p(u0, d0), s.p(u1, d1); s.H.box(min(a[0], b[0]), y0, min(a[1], b[1]), max(a[0], b[0]), y1, max(a[1], b[1]), look)


def cushion(S, u0, y0, d0, u1, y1, d1, look, r=.05):
    """a box with soft edges"""
    m = lambda v, a, b: np.maximum(np.maximum(a + r - v, v - b + r), 0); S.shape(u0, y0, d0, u1, y1, d1, look, lambda U, Y, D: m(U, u0, u1) ** 2 + m(Y, y0, y1) ** 2 + m(D, d0, d1) ** 2 <= r * r * 1.05)


def limb(H, look, pts, r0, r1, under=False):
    """a branch or root along points, thinning from r0 to r1"""
    from cubes_shore import spline
    P = spline(pts, 40); L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = max(8, int(L / .035)); t = np.linspace(0, 1, n); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))] / L; Q = np.stack([np.interp(t, s, P[:, a]) for a in range(3)], 1)
    for q, r in zip(Q, r0 + (r1 - r0) * t): H.shape_(*(q - r - .03), *(q + r + .03), look, lambda X, Y, Z: (X - q[0]) ** 2 + (Y - q[1]) ** 2 + (Z - q[2]) ** 2 <= max(r, .02) ** 2)


# ── cabana ──
def cabana(R, H, T, name, x, z, r, stripe, w=3.4, d=2.5, eave=2.25, rise=.70, table=True, lamp='lamp_windows', seed=0):
    """posts of teak, a hipped roof of striped canvas with a scalloped edge, a back of canvas in folds, curtains tied to the front posts; within a broad sofa of wicker with cushions, a low table, a lantern. Seats at .47, their middle at d = -.60"""
    S = Spot(H, x, z, r); a, b = w / 2, d / 2; A = getattr(T, stripe + '1'); W = T.canvas1; box = S.box
    with H.group(name + '_in', cut=0):
        box(-a + .30, 0, -b + .10, a - .30, .28, -.28, T.wicker1); box(-a + .30, .28, -b + .10, a - .30, .31, -.26, T.teak1); m = (a - .30) * 2 / 3
        for i in range(3): u = -a + .30 + i * m; cushion(S, u + .012, .31, -b + .28, u + m - .012, .475, -.25, T.linen1); cushion(S, u + .025, .47, -b + .10, u + m - .025, .90, -b + .30, T.linen1, .07); S.shape(u, .425, -.29, u + m, .45, -.24, A)
        for u in (-a + .30, a - .42): box(u, .28, -b + .10, u + .12, .62, -.28, T.wicker1); box(u - .012, .62, -b + .10, u + .13, .65, -.27, T.teak1)
        for i, (u, c) in enumerate(((-a + .62, A), (a - .62, T.gold_cloth1), (-.12, W))): cushion(S, u - .20, .475, -b + .30, u + .20, .80, -b + .44, c, .07)
        if table:
            u = .55 if seed % 2 else -.55; box(u - .45, .30, .20, u + .45, .35, .75, T.teak1); [box(u + s * .40 - .04, 0, .475 + t * .22 - .04, u + s * .40 + .04, .30, .475 + t * .22 + .04, T.teak_dark1) for s in (-1, 1) for t in (-1, 1)]; box(u - .40, .12, .25, u + .40, .15, .70, T.teak1)
            S.shape(u - .20, .35, .32, u + .16, .45, .66, T.white1, lambda U, Y, D: np.hypot(U - u + .02, D - .49) < .09 + (Y - .35) * .8)      # a bowl with fruit
            for (e, f), c in zip(((-.08, .45), (.03, .52), (-.03, .56), (.05, .43)), (T.gold_cloth1, T.stripe_red1, T.pad1, T.gold_cloth1)): S.shape(u + e - .06, .41, f - .06, u + e + .06, .53, f + .06, c, lambda U, Y, D: (U - u - e) ** 2 + (Y - .465) ** 2 + (D - f) ** 2 < .05 ** 2)
            S.shape(u + .22, .35, .37, u + .42, .56, .59, T.steel1, lambda U, Y, D: np.hypot(U - u - .32, D - .48) < .08 + (Y - .35) * .06); S.shape(u + .22, .50, .37, u + .42, .75, .59, T.pad1, lambda U, Y, D: np.hypot(U - u - .33, D - .48) < np.where(Y < .64, .035, .014))
    with H.group(name, cut=1, gives=1):
        for s in (-1, 1):
            for t in (-1, 1): c = (s * (a - .05), t * (b - .05)); box(c[0] - .05, 0, c[1] - .05, c[0] + .05, eave, c[1] + .05, T.teak1); box(c[0] - .075, 0, c[1] - .075, c[0] + .075, .10, c[1] + .075, T.brass1); box(c[0] - .062, 1.10, c[1] - .062, c[0] + .062, 1.14, c[1] + .062, T.brass1)
        for t in (-1, 1): box(-a, eave - .10, t * (b - .05) - .04, a, eave, t * (b - .05) + .04, T.teak1); box(t * (a - .05) - .04, eave - .10, -b, t * (a - .05) + .04, eave, b, T.teak1)
        fold = lambda U, k=0: .028 * np.sin(U * 2 * math.pi / .24 + k)      # the back and the rear halves of the sides: canvas in folds
        S.shape(-a + .1, .025, -b, a - .1, eave - .1, -b + .13, W, lambda U, Y, D: np.abs(D + b - .06 - fold(U)) < .02)
        for s in (-1, 1): S.shape(min(s * a, s * (a - .13)), .025, -b + .1, max(s * a, s * (a - .13)), eave - .1, -.05, W, lambda U, Y, D: np.abs(np.abs(U) - a + .06 + fold(D, 1)) < .02)
        for s in (-1, 1):      # tied curtains by the front posts, on the front and round the corner
            half = lambda Y: np.interp(Y, (0, .5, 1.05, 1.16, 1.7, eave), (.20, .17, .095, .095, .24, .38))
            S.shape(min(s * (a - .85), s * (a - .10)), .025, b - .16, max(s * (a - .85), s * (a - .10)), eave - .1, b - .0, W, lambda U, Y, D: (np.abs(np.abs(U) - (a - .10) + half(Y)) < half(Y)) & (np.abs(D - b + .075 - .8 * fold(U / np.maximum(half(Y), .05) * .22)) < .036))
            S.shape(min(s * (a - .30), s * (a - .06)), 1.06, b - .16, max(s * (a - .30), s * (a - .06)), 1.15, b + .02, A); cushion_ = None
            S.shape(min(s * a, s * (a - .12)), .025, b - .85, max(s * a, s * (a - .12)), eave - .1, b - .1, W, lambda U, Y, D: (np.abs(D - (b - .10) + half(Y)) < half(Y)) & (np.abs(np.abs(U) - a + .055 - .8 * fold(D / np.maximum(half(Y), .05) * .22)) < .036))
        o = .12; aa, bb = a + o, b + o; run = bb; tent = lambda U, D: eave + np.floor((rise * np.clip(np.minimum(aa - np.abs(U), bb - np.abs(D)) / run, 0, 1) ** .86) / CELL) * CELL
        front = lambda U, D: (bb - np.abs(D)) <= (aa - np.abs(U)); st = lambda U, D: np.where(front(U, D), np.floor((U + 20.1) / .20), np.floor((D + 20.1) / .20)).astype(int) % 2
        for k, look in enumerate((A, W)): S.shape(-aa, eave - .03, -bb, aa, eave + rise + .05, bb, look, lambda U, Y, D: (Y <= tent(U, D)) & (Y > tent(U, D) - .055) & (st(U, D) == k))
        for k, look in enumerate((A, W)):      # the hanging edge, one tongue a stripe
            def edge(U, Y, D): f = front(U, D); v = np.mod(np.where(f, U, D) + 20.1, .20) / .20 - .5; hang = .19 - .10 * np.clip(np.abs(v) * 2, 0, 1) ** 3; return (np.minimum(aa - np.abs(U), bb - np.abs(D)) < .03) & (Y > eave - hang) & (st(U, D) == k)
            S.shape(-aa, eave - .21, -bb, aa, eave + .02, bb, look, edge)
        S.shape(-.12, eave + rise - .04, -.12, .12, eave + rise + .20, .12, T.brass1, lambda U, Y, D: np.hypot(U, D) < np.interp(Y - eave - rise, (-.04, .03, .05, .10, .14, .20), (.09, .07, .03, .055, .03, .01)))
        S.box(-.012, eave - .25, -.312, .012, eave + rise - .10, -.288, T.brass1); S.shape(-.16, eave - .62, -.46, .16, eave - .25, -.14, T.brass1, lambda U, Y, D: (np.maximum(np.abs(U), np.abs(D + .3)) < .11) & ((Y > eave - .30) | (Y < eave - .575) | (np.minimum(np.abs(U), np.abs(D + .3)) > .082)))
        with H.group(name + '_l', lamp=lamp, light=0, gives=1): S.box(-.055, eave - .56, -.355, .055, eave - .34, -.245, T.milk1)
    p = S.p(0, -.05); R.lamp('point', lamp, at=(p[0], eave - .72, p[1]), power=9, radius=.10, color=(1, .76, .48)); return S


# ── bar under thatch ──
def thatch(S, T, a, b, y, rise, over=.45, tiers=4, seed=0):
    """a hipped roof of palm thatch in courses with ragged hems"""
    aa, bb = a + over, b + over; h = rise / tiers
    for k in range(tiers):
        f = k / tiers; A0, B0 = aa - bb * f * .92, bb * (1 - f * .92); y0 = y + k * h; top = lambda U, D: np.minimum(A0 - np.abs(U), B0 - np.abs(D)) / (bb / tiers * .92 + .18) * (h + .10)
        def leaf(U, Y, D):
            u = np.floor(np.where((B0 - np.abs(D)) <= (A0 - np.abs(U)), U, D) / .075).astype(int); rag = .10 * dice(u, 0 * u + k, np.sign(D).astype(int) + 3 * np.sign(U).astype(int), seed + 5); t = np.minimum(np.minimum(A0 - np.abs(U), B0 - np.abs(D)), .6); up = y0 + top(U, D); return (t > 0) & (Y <= np.minimum(up, y0 + h + .10)) & (Y > up - .20) & (Y > y0 - .12 + rag * (t < .06))
        S.shape(-A0, y0 - .125, -B0, A0, y0 + h + .125, B0, T.straw1, leaf)
    c = bb * .08 + .12; S.shape(-(aa - bb) - c, y + rise - .05, -c, aa - bb + c, y + rise + .12, c, T.straw1, lambda U, Y, D: np.hypot(D, (Y - y - rise) * 1.2) < .14)


def tikibar(R, H, T, x, z, w, r=0, front=.92, lamp='lamp_windows'):
    """a pool bar: counter of teak on bamboo with a band of tiles, returns at both sides, shelves of bottles before a warm light, a hut of thatch on four carved posts. Whoever serves stands at d = -.3; stools at d = 1.65. Its name goes on the board at y 2.52 .. 3.03, d = 1.80"""
    S = Spot(H, x, z, r); a = w / 2; box = S.box
    with H.group('bar_in', cut=0):
        box(-a, 0, .50, a, .95, front - .05, T.teak_dark1); n = int(w / .10)
        S.shape(-a, .10, front - .07, a, .72, front + .01, T.bamboo1, lambda U, Y, D: np.abs(np.mod(U, .10) - .05) ** 2 + (D - front + .05) ** 2 < .047 ** 2); box(-a - .02, .74, .5, a + .02, .90, front, T.mosaic1); box(-a, 0, .5, a, .10, front - .02, T.teak1); box(-a - .10, .95, .40, a + .10, 1.0, front + .14, T.teak1); box(-a - .10, .93, .42, a + .10, .95, front + .11, T.brass1)
        for s in (-1, 1): u0, u1 = sorted((s * a, s * (a - .45))); box(u0, 0, -.75, u1, .95, .5, T.teak_dark1); u0, u1 = sorted((s * (a + .10), s * (a - .50))); box(u0, .95, -.80, u1, 1.0, .5, T.teak1); u0, u1 = sorted((s * a, s * (a + .02))); box(u0, .10, -.70, u1, .85, .45, T.bamboo1)
        box(-a + .05, 0, -1.20, a - .05, 2.10, -1.10, T.teak_dark1); box(-a + .15, 0, -1.10, a - .15, .92, -.80, T.teak1); box(-a + .12, .92, -1.10, a - .12, .97, -.78, T.teak_dark1)
        with H.group('bar_l', lamp=lamp, light=0): box(-a + .25, 1.0, -1.10, a - .25, 1.95, -1.075, T.backlight)
        g = np.random.default_rng(int(x * 7 + w))
        for y in (.97, 1.32, 1.67):
            y > 1 and box(-a + .2, y - .035, -1.10, a - .2, y, -.86, T.teak1)
            for i in range(int((w - .7) / .13)):
                u = -a + .36 + i * .13; h = .14 + .025 * int(g.integers(0, 4)); q = .025 * round(u / .025); box(q - .025, y, -1.0, q + .05, y + h, -.925, T.bottles); box(q, y + h, -.975, q + .025, y + h + .06, -.95, T.bottles)
        S.shape(-a * .62 - .18, 1.0, .5, -a * .62 + .18, 1.11, .86, T.white1, lambda U, Y, D: np.hypot(U + a * .62, D - .68) < .10 + (Y - 1.0) * .7)
        for e, f, c in ((-.07, .64, T.gold_cloth1), (.05, .70, T.stripe_red1), (-.02, .74, T.pad1), (.06, .60, T.gold_cloth1)): S.shape(-a * .62 + e - .06, 1.06, f - .06, -a * .62 + e + .06, 1.19, f + .06, c, lambda U, Y, D: (U + a * .62 - e) ** 2 + (Y - 1.125) ** 2 + (D - f) ** 2 < .055 ** 2)
    with H.group('bar_hut', cut=1, gives=1):
        for s in (-1, 1):
            for e in (-1.10, .98):
                u = s * (a + .05); S.shape(u - .10, 0, e - .10, u + .10, 2.45, e + .10, T.teak_dark1, lambda U, Y, D: np.hypot(U - u, D - e) < .075 + .015 * (np.mod(np.floor(Y / .15), 2) == 0)); box(u - .11, 0, e - .11, u + .11, .12, e + .11, T.brass1)
            box(s * (a + .05) - .05, 2.36, -1.2, s * (a + .05) + .05, 2.46, 1.25, T.teak1)
        for e in (-1.10, .98): box(-a - .3, 2.36, e - .05, a + .3, 2.46, e + .05, T.teak1)
        box(-1.20, 2.50, 1.74, 1.20, 3.05, 1.80, T.sign_teal1); [box(-1.24, y, 1.73, 1.24, y + .05, 1.825, T.brass1) for y in (2.45, 3.05)]; [box(q - .025, 2.45, 1.73, q + .025, 3.10, 1.825, T.brass1) for q in (-1.225, 1.225)]; [box(u - .03, 2.60, 1.15, u + .03, 2.68, 1.76, T.bamboo1) for u in (-1.0, 1.0)]
        thatch(S, T, a + .1, 1.25, 2.58, 1.15, seed=int(x))
        with H.group('bar_hut_l', lamp='lamp_streets', light=0, gives=1):
            for i in range(4): u = (i - 1.5) * (w / 3.4); abs(u) > 1.2 and S.shape(u - .10, 2.02, 1.12, u + .10, 2.30, 1.34, T.milk1, lambda U, Y, D: (U - u) ** 2 + (D - 1.23) ** 2 + ((Y - 2.16) * .8) ** 2 < .09 ** 2)
        for i in range(4): u = (i - 1.5) * (w / 3.4); abs(u) > 1.2 and box(u - .012, 2.28, 1.218, u + .012, 2.50, 1.242, T.teak_dark1)
    q = S.p(0, 3.0); R.lamp('spot', 'lamp_streets', at=(q[0], 3.35, q[1]), to=(-S.s, -.42, -S.c), power=22, angle=66, blend=.8, radius=.08, color=(1, .84, .62))
    p = S.p(0, .1); R.lamp('area', lamp, at=(p[0], 2.34, p[1]), to=(0, -1, .15), power=16, size=(w * .8, .5), color=(1, .76, .48)); [R.lamp('point', 'lamp_streets', at=(*(q := S.p(u, 1.45))[:1], 2.0, q[1]), power=3.5, radius=.1, color=(1, .74, .46)) for u in (-w * .44, w * .44)]; return S


# ── water ──
def tub(R, H, T, x, z, O=2.625, Ri=1.95, steps=0):
    """a round hot tub in a square rim of limestone with a coping of teak: a band of mosaic at the water (-.10), a bench below it, small lights, steps with rails to the south"""
    rr = lambda X, Z: np.hypot(X - x, Z - z); sq = lambda X, Z, o, k=.4: np.hypot(np.maximum(np.abs(X - x) - o + k, 0), np.maximum(np.abs(Z - z) - o + k, 0)) <= k
    S = lambda y0, y1, look, fn, o=O + .1: H.shape_(x - o, y0, z - o, x + o, y1, z + o, look, fn)
    with H.group('tubs', cut=0):
        S(-.60, .35, T.lime1, lambda X, Y, Z: sq(X, Z, O) & (rr(X, Z) > Ri)); S(.05, .10, T.limejoint1, lambda X, Y, Z: sq(X, Z, O) & (rr(X, Z) > O)); S(.17, .27, T.mosaic1, lambda X, Y, Z: sq(X, Z, O) & ~sq(X, Z, O - .06))
        S(.35, .425, T.teak1, lambda X, Y, Z: sq(X, Z, O + .06, .45) & (rr(X, Z) > Ri - .05)); S(.40, .425, T.teak_dark1, lambda X, Y, Z: sq(X, Z, O + .06, .45) & (np.abs(rr(X, Z) - Ri - .16) < .0126))
        S(-.55, .35, None, lambda X, Y, Z: rr(X, Z) < Ri); S(-.6, -.55, T.tubfloor, lambda X, Y, Z: rr(X, Z) < Ri); S(-.02, .35, T.mosaic1, lambda X, Y, Z: (rr(X, Z) >= Ri) & (rr(X, Z) < Ri + .05)); S(-.55, -.02, T.tubfloor1, lambda X, Y, Z: (rr(X, Z) >= Ri) & (rr(X, Z) < Ri + .05)); S(-.55, -.32, T.tubfloor1, lambda X, Y, Z: (rr(X, Z) < Ri) & (rr(X, Z) > Ri - .42))
        H.box(x - .75, 0, z + O - .05, x + .75, .20, z + O + .45, T.lime1); H.box(x - .78, .175, z + O - .05, x + .78, .21, z + O + .48, T.teak1)
        for s in (-1, 1):
            for u, y0, y1, d0, d1 in ((.55, .21, .95, O + .02, O + .07), (.55, .90, .95, Ri - .1, O + .07), (.55, -.4, .95, Ri - .15, Ri - .10)): H.box(x + s * u - .025, y0, z + d0, x + s * u + .025, y1, z + d1, T.chrome1)
        with H.group('tubs_l', lamp='lamp_floods', light=0):
            for i in range(12): a = (i + .5) * math.pi / 6; c = (x + math.sin(a) * (Ri + .0), z + math.cos(a) * (Ri + .0)); H.box(c[0] - .05, -.30, c[1] - .05, c[0] + .05, -.20, c[1] + .05, T.pool_glow)
    for i in range(4): a = (i + .5) * math.pi / 2; R.lamp('point', 'lamp_floods', at=(x + math.sin(a) * 1.35, .02, z + math.cos(a) * 1.35), power=2.2, radius=.12, color=(.40, .92, 1))


def canal(H, T, x, z0, z1, w=2.0):
    """a channel along z with lips of limestone and mosaic at the water; the lotus and the koi are the game's"""
    a = w / 2
    with H.group('canals', cut=0):
        H.box(x - a, -.55, z0, x + a, .15, z1, None); H.box(x - a, -.60, z0, x + a, -.55, z1, T.tubfloor)
        for q in ((x - a - .20, z0 - .20, x - a, z1 + .20), (x + a, z0 - .20, x + a + .20, z1 + .20), (x - a, z0 - .20, x + a, z0), (x - a, z1, x + a, z1 + .20)): H.box(q[0], -.05, q[1], q[2], .10, q[3], T.coping1)
        for q in ((x - a - .05, z0, x - a, z1), (x + a, z0, x + a + .05, z1), (x - a, z0 - .05, x + a, z0), (x - a, z1, x + a, z1 + .05)): H.box(q[0], -.55, q[1], q[2], .05, q[3], T.mosaic1)


def lotus(H, T, x, y, z, look, r=.16):
    for k, (n, q, h) in enumerate(((8, 1.0, .06), (6, .6, .11))):
        for i in range(n): a = (i + .5 * k) * 2 * math.pi / n; c = (x + math.sin(a) * r * q, z + math.cos(a) * r * q); H.box(c[0] - .025, y + .025 * k, c[1] - .025, c[0] + .025, y + h, c[1] + .025, look)
    H.box(x - .025, y, z - .025, x + .025, y + .075, z + .025, T.gold1)


def firepond(R, H, T, x, z, w=4.4, d=1.6, h=.45):
    """a raised basin of dark still water with lotus, three pedestals for bowls of fire -> their places (x, y, z, size)"""
    a, b = w / 2, d / 2
    with H.group('firepond', cut=0):
        H.box(x - a, 0, z - b, x + a, h - .05, z + b, T.lime1); H.box(x - a - .025, .20, z - b - .025, x + a + .025, .30, z + b + .025, T.mosaic1); H.box(x - a - .05, 0, z - b - .05, x + a + .05, .075, z + b + .05, T.temple_dark1); H.box(x - a - .05, h - .075, z - b - .05, x + a + .05, h, z + b + .05, T.coping1); H.box(x - a + .15, h - .05, z - b + .15, x + a - .15, h, z + b - .15, None); H.box(x - a + .15, h - .10, z - b + .15, x + a - .15, h - .05, z + b - .15, T.still)
        g = np.random.default_rng(5); out = []
        for i in range(14):
            u, v = g.uniform(-a + .35, a - .35), (1 if i % 2 else -1) * g.uniform(.30, b - .32); r = g.uniform(.09, .14); H.shape_(x + u - r, h - .05, z + v - r, x + u + r, h - .025, z + v + r, T.pad1, lambda X, Y, Z: (np.hypot(X - x - u, Z - z - v) < r) & ~((np.abs(X - x - u) < .02) & (Z > z + v))); i % 3 == 0 and lotus(H, T, round((x + u) / .025) * .025, h - .025, round((z + v) / .025) * .025, T.pink1, .10)
        for u, s in ((-w * .31, .75), (0, 1.0), (w * .31, .75)): y1 = h + .10 + .30 * s; H.shape_(x + u - .3, h - .1, z - .3, x + u + .3, y1, z + .3, T.bronze1, lambda X, Y, Z: np.hypot(X - x - u, Z - z) < np.interp((Y - h + .1) / (y1 - h + .1), (0, .15, .3, .8, 1), (.22, .22, .09, .09, .20)) * s ** .5); out.append((x + u, y1, z, s))
    for u, y, _, s in out: R.lamp('point', 'lamp_streets', at=(u, y + .75, z), power=13 * s, radius=.16, color=(1, .52, .20))
    return out


# ── the banyan ──
def banyan(R, H, T, x, z, y=-.55):
    """roots, trunk and boughs of the old tree; its crown is a thing (banyan_crown), its lanterns hang from the ends -> their places (x, y, z)"""
    g = np.random.default_rng(18); hang = []
    with H.group('banyan', cut=1, gives=1):
        for i in range(11):
            a = i * 2 * math.pi / 11 + .2; r = .62 + .22 * g.random(); limb(H, T.bark1, [(x + math.cos(a) * r, y, z + math.sin(a) * r), (x + math.cos(a) * r * .72, .25, z + math.sin(a) * r * .72), (x + math.cos(a + .2) * .30, .95, z + math.sin(a + .2) * .28), (x + math.cos(a + .5) * .22, 2.0, z + math.sin(a + .5) * .20), (x + math.cos(a + .8) * .26, 3.0, z + math.sin(a + .8) * .24)], .12, .13)
        for i in range(8):
            a = i * math.pi / 4 + .3; l = 2.1 + .7 * g.random(); e = (x + math.cos(a) * l, 3.85 + .5 * g.random(), z + math.sin(a) * l * .74); limb(H, T.bark1, [(x + math.cos(a) * .12, 2.6, z + math.sin(a) * .1), (x + math.cos(a) * l * .40, 3.40, z + math.sin(a) * l * .30), (x + math.cos(a) * l * .75, 3.75, z + math.sin(a) * l * .56), e], .15, .055)
            for k in (.55, .95): hang.append((x + math.cos(a) * l * k, 3.55 - (.55 if k > .9 else .75) - .25 * (i % 3), z + math.sin(a) * l * .74 * k, 3.72))
            if i % 2: k = .62; u, v = x + math.cos(a) * l * k, z + math.sin(a) * l * .74 * k; limb(H, T.bark1, [(u, 3.6, v), (u + .04, 2.6, v - .03), (u - .03, 1.9 + .3 * g.random(), v + .03)], .03, .02)      # roots in the air
        for u, y0, v, y1 in hang: H.box(round(u / .025) * .025, y0 + .18, round(v / .025) * .025, round(u / .025) * .025 + .025, y1, round(v / .025) * .025 + .025, T.teak_dark1)
    return hang


def poles(H, T, x, z, w, h, name, n=5, sag=.5):
    """a line between two poles of bamboo -> places where lanterns hang (x, y of their top, z)"""
    out = []; at = lambda t: h - .05 - 4 * sag * t * (1 - t)
    with H.group(name, cut=1, gives=1):
        for s in (-1, 1):
            u = x + s * w / 2; H.shape_(u - .1, 0, z - .1, u + .1, h + .15, z + .1, T.bamboo1, lambda X, Y, Z: np.hypot(X - u, Z - z) < .05 + .0125 * (np.mod(Y, .45) < .03)); H.shape_(u - .2, 0, z - .2, u + .2, .12, z + .2, T.lime1, lambda X, Y, Z: np.hypot(X - u, Z - z) < .17)
        for i in range(int(w / .025)): t = (i + .5) * .025 / w; y = at(t); u = x - w / 2 + t * w; H.box(u - .0125, y, z - .0125, u + .0125, y + .025, z + .0125, T.teak_dark1, 'empty')
        for i in range(n): t = (i + .5) / n; drop = .30 + .15 * ((i * 7) % 3); u = x - w / 2 + t * w; H.box(u - .0125, at(t) - drop, z - .0125, u + .0125, at(t), z + .0125, T.teak_dark1, 'empty'); out.append((u, at(t) - drop, z))
    return out


def mosaic_way(P, T, q, axis=0):
    """an inlaid way on the plan: deep tiles, a border of gold with shells, lotus along the middle"""
    x0, z0, x1, z1 = q; m = P.rect(*q); a, b = (P.X - x0, P.Z - z0) if axis == 0 else (P.Z - z0, P.X - x0); w = (z1 - z0) if axis == 0 else (x1 - x0); P.put(m, T.way, 0); e = np.minimum(b, w - b); P.put(m & (e < .25), T.way_gold); P.put(m & (e < .25) & (e > .05) & (np.hypot(np.mod(a, .4) - .2, e - .15) < .085), T.way_cream); P.put(m & (np.abs(e - .325) < .026), T.way_cream)
    n = 1.5; c = np.floor(a / n); r = np.hypot(np.mod(a, n) - n / 2, b - w / 2); t = np.arctan2(b - w / 2, np.mod(a, n) - n / 2); petal = .17 + .20 * np.abs(np.cos(t * 4)) ** .8
    P.put(m & (r < petal + .06), T.way_cream); P.put(m & (r < petal), T.way_red); P.put(m & (r < petal * .55), T.way_cream); P.put(m & (r < .10), T.way_gold)


def ways(H, T):
    k = dict(rough=.34, vary=.05, coat=.35); T.way = H.look([0x12606c, 0x0e4f60, 0x177a80, 0x0c4252], lambda i, j, k_: np.floor(dice(i // 4, 0 * j, k_ // 4, 103) * 4), **k); T.way_gold = H.look([0xd9ab52], **k); T.way_cream = H.look([0xefe2c6], **k); T.way_red = H.look([0xc8553f], **k)


# ── the day club ──
def paving(H, T):
    k = dict(rough=.42, vary=.05, coat=.15); f = lambda s: lambda i, j, k_: np.clip(np.floor((.5 + .5 * noise(i / 20, 0 * j, k_ / 20, s) + .3 * (dice(i // 20, 0 * j, k_ // 20, s + 1) - .5)) * 3), 0, 2)
    T.tile_a = H.look([0xcdb78f, 0xd6c29d, 0xc4ad84], f(111), **k); T.tile_b = H.look([0xe6dcc6, 0xeee5d1, 0xdfd4bb], f(113), **k); T.tile_joint = H.look([0xa38a62], **k); T.sun_red = H.look([0xb01a28, 0xba2430], f(115), **k); T.sun_gold = H.look([0xe3b25c, 0xdca64c], f(117), **k); T.sun_cream = H.look([0xf4ead4, 0xefe3c9], f(119), **k); T.sun_pink = H.look([0xe88aa6, 0xe27c9a], f(121), **k)


def checker(P, T, q, size=.6):
    """pale stone in two tones with fine joints, a border of gold"""
    m = P.rect(*q); X, Z = P.X - q[0], P.Z - q[1]; n = round(size / E); u, v = np.floor(X / E + 1e-6).astype(int), np.floor(Z / E + 1e-6).astype(int); odd = (u // n + v // n) % 2 == 1; P.put(m, T.tile_a, 0); P.put(m & odd, T.tile_b); P.put(m & ((u % n == 0) | (v % n == 0)), T.tile_joint); d = P.inner(q); P.put(m & (d < .30), T.sun_cream); P.put(m & (d > .10) & (d < .20), T.sun_gold)


def sunburst(P, T, x, z, r=4.2, n=32):
    X, Z = P.X - x, P.Z - z; d = np.hypot(X, Z); a = np.floor((np.arctan2(X, Z) / (2 * math.pi) + 1) * n + .5).astype(int) % 4; m = d < r
    for k, c in enumerate((T.sun_red, T.sun_cream, T.sun_pink, T.sun_gold)): P.put(m & (a == k), c, 0)
    P.put(m & (d > r - .28), T.sun_cream); P.put(m & (d > r - .16), T.sun_gold); P.put(d < r * .24, T.sun_cream); P.put(d < r * .20, T.sun_gold)


def pool(H, T, q, rail=None):
    """a pool of straight sides: mosaic at the water, a coping of pale stone, small lights in its walls"""
    x0, z0, x1, z1 = q
    with H.group('pool', cut=0):
        H.box(x0, -.55, z0, x1, .15, z1, None); H.box(x0, -.60, z0, x1, -.55, z1, T.tubfloor)
        for a, b, c, d in ((x0 - .05, z0 - .05, x1 + .05, z0), (x0 - .05, z1, x1 + .05, z1 + .05), (x0 - .05, z0, x0, z1), (x1, z0, x1 + .05, z1)): H.box(a, -.55, b, c, -.02, d, T.tubfloor); H.box(a, -.20, b, c, .0, d, T.mosaic1)
        for a, b, c, d in ((x0 - .40, z0 - .40, x1 + .40, z0 + .05), (x0 - .40, z1 - .05, x1 + .40, z1 + .40), (x0 - .40, z0, x0 + .05, z1), (x1 - .05, z0, x1 + .40, z1)): H.box(a, 0, b, c, .05, d, T.coping1)
        with H.group('pool_l', lamp='lamp_floods', light=0):
            for t in np.arange(x0 + .9, x1 - .4, 1.84): [H.box(t - .05, -.32, z - .025, t + .05, -.22, z + .025, T.pool_glow) for z in (z0, z1)]
            for t in np.arange(z0 + .9, z1 - .4, 1.55): [H.box(x - .025, -.32, t - .05, x + .025, -.22, t + .05, T.pool_glow) for x in (x0, x1)]


def booth(R, H, T, x, z, w, text, c0, c1, r=0, size=.42, name='booth'):
    """the desk of a disc jockey, who stands behind it (d < -.4): a front of lit waves behind the name, two turntables, a mixer, a small computer"""
    S = Spot(H, x, z, r); a = w / 2; box = S.box; f = H.wall(x, 0, z, r); L = lambda c, g=1.0: H.look([c], grain=1, rough=.4, glow=g, vary=0)
    with H.group(name, cut=0):
        box(-a, 0, -.34, a, 1.0, .34, T.black1); box(-a - .05, 1.0, -.44, a + .05, 1.05, .42, T.black1); box(-a - .05, 1.0, .40, a + .05, 1.05, .45, T.brass1); box(-a, 0, .34, a, .075, .40, T.brass1); box(-a, .075, .34, a, 1.0, .365, T.navy1 if hasattr(T, 'navy1') else T.drape1)
        for s in (-1, 1):
            u = s * .62; box(u - .26, 1.05, -.30, u + .26, 1.125, .22, T.steel1); S.shape(u - .22, 1.125, -.26, u + .22, 1.15, .18, T.black1, lambda U, Y, D: np.hypot(U - u, D + .04) < .20); S.shape(u - .08, 1.15, -.12, u + .08, 1.175, .04, T.pink1 if s > 0 else T.gold_cloth1, lambda U, Y, D: np.hypot(U - u, D + .04) < .06); box(u + .18, 1.15, -.24, u + .21, 1.18, .06, T.chrome1)
        box(-.22, 1.05, -.28, .22, 1.125, .20, T.drape1)
        for i in range(4):
            for j in range(3): box(-.16 + i * .1, 1.125, -.20 + j * .12, -.135 + i * .1, 1.15, -.175 + j * .12, (T.gold_cloth1, T.pink1, T.white1, T.stripe_teal1)[(i + j) % 4])
        box(a - .56, 1.05, -.22, a - .12, 1.075, .10, T.steel1); box(a - .56, 1.075, .08, a - .12, 1.36, .10, T.steel1)
    with H.group(name + '_l', lamp='lamp_signs', light=0, cut=0):
        n = 14; lo, hi = np.array(c0, float), np.array(c1, float); mix = [L(tuple(int(v) for v in lo + (hi - lo) * i / (n - 1)), 1.25) for i in range(n)]
        for i, k in enumerate(mix): u0, u1 = -a + .05 + (w - .1) * i / n, -a + .05 + (w - .1) * (i + 1) / n; S.shape(u0, .125, .36, u1, .95, .39, k, lambda U, Y, D: (np.abs(Y - .69 - .015 * np.sin(U * 4.2)) > .235 + .02 * np.sin(U * 9)) & (np.mod(Y / .085 + .9 * np.sin(U * 4.2) + .3 * np.sin(U * 9), 1) < .34))
    p = S.p(0, .9); R.lamp('area', 'lamp_signs', at=(p[0], .75, p[1]), to=(S.s, -.35, S.c), power=16, size=(w * .9, .5), color=tuple(np.clip((lo + hi) / 2 / 255, 0, 1) ** 1.4)); return S


def firepit(R, H, T, x, z, r=2.1, k='', pillows=(55, 122, -58, -125)):
    """a round pit of stone with a fire, two curved sofas round it, open to north and south; seats at .35 -> the place of the fire"""
    rr = lambda X, Z: np.hypot(X - x, Z - z); ang = lambda X, Z: np.degrees(np.arctan2(X - x, Z - z)); B = lambda R0, y0, y1, look, fn: H.shape_(x - R0, y0, z - R0, x + R0, y1, z + R0, look, fn)
    with H.group('firepit' + k, cut=0):
        B(.9, 0, .40, T.lime1, lambda X, Y, Z: rr(X, Z) < np.interp(Y, (0, .05, .30, .40), (.84, .80, .80, .76))); B(.9, .40, .45, T.coping1, lambda X, Y, Z: (rr(X, Z) < .84)); B(.6, .25, .45, None, lambda X, Y, Z: rr(X, Z) < .56); B(.6, .24, .30, T.drape1, lambda X, Y, Z: rr(X, Z) < .56); B(.9, .15, .20, T.mosaic1, lambda X, Y, Z: (rr(X, Z) < .83) & (rr(X, Z) > .78))
        arc = lambda X, Z, a0, a1: (rr(X, Z) > a0) & (rr(X, Z) < a1) & (np.abs(np.abs(ang(X, Z)) - 90) < 52); O = r + .55
        B(O, 0, .20, T.wicker1, lambda X, Y, Z: arc(X, Z, r - .36, r + .46)); B(O, .20, .35, T.linen1, lambda X, Y, Z: arc(X, Z, r - .38 + .04 * (Y > .32), r + .20) & (np.abs(np.mod(ang(X, Z) + 7, 21) - 0) > .35)); B(O, .20, .72, T.linen1, lambda X, Y, Z: arc(X, Z, r + .20 + .05 * (Y > .66), r + .44 - .05 * (Y > .66)) & (np.abs(np.mod(ang(X, Z) + 7, 21) - 0) > .3)); B(O, .225, .25, T.stripe_red1, lambda X, Y, Z: arc(X, Z, r - .40, r - .36))
        for a in pillows: c = (x + math.sin(math.radians(a)) * (r + .10), z + math.cos(math.radians(a)) * (r + .10)); H.shape_(c[0] - .2, .35, c[1] - .2, c[0] + .2, .66, c[1] + .2, T.stripe_red1 if a > 0 else T.gold_cloth1, lambda X, Y, Z: (np.abs(X - c[0]) / .17) ** 3 + (np.abs(Y - .50) / .15) ** 3 + (np.abs(Z - c[1]) / .17) ** 3 < 1)
    R.lamp('point', 'lamp_streets', at=(x, .95, z), power=26, radius=.22, color=(1, .52, .20)); return x, .26, z


PALMS = dict(s=('palm_fan_s', .92), m=('palm_date_m', .92), l=('palm_fan_m', .85))      # the street's palms with single arching fronds, at the heights of the shore's
def palms(put, inside, outside):
    """palms of three heights: {'s': [(x, z, turn[, scale]), …], 'm': …, 'l': …}, those in the room and those behind its walls"""
    for where, sets, more in (('in', inside, {}), ('out', outside, dict(fine=1))):
        for k, q in sets.items(): put(f'palm_{where}_{k}', *[(*p[:3], (p[3] if len(p) > 3 else 1) * PALMS[k][1]) for p in q], model=PALMS[k][0], **more)


def mast(H, T, x, z, h, look=None):
    H.shape_(x - .2, 0, z - .2, x + .2, h, z + .2, look or T.white1, lambda X, Y, Z: np.hypot(X - x, Z - z) < np.where(Y < .10, .16, np.where(Y < .14, .11, .055))); H.shape_(x - .1, h, z - .1, x + .1, h + .15, z + .1, T.brass1, lambda X, Y, Z: (X - x) ** 2 + (Y - h - .07) ** 2 + (Z - z) ** 2 < .075 ** 2)


# ── the festival stage ──
def rig(H, look, a, b, s=.20, step=.60):
    """a lying lattice beam from a to b along x or z, square, 2 s wide"""
    a, b = np.array(a, float), np.array(b, float); k = 0 if abs(b[0] - a[0]) > abs(b[2] - a[2]) else 2; o = 2 - k; L = abs(b[k] - a[k]); lo = min(a[k], b[k]); y = a[1]; w = .025
    def bx(t0, t1, u, v): p = [0, 0, 0]; q = [0, 0, 0]; p[k], q[k] = t0, t1; p[1], q[1] = v, v + 2 * w; p[o], q[o] = u, u + 2 * w; H.box(*p, *q, look)
    for u in (a[o] - s, a[o] + s - 2 * w):
        for v in (y - s, y + s - 2 * w): bx(lo, lo + L, u, v)
    n = max(1, round(L / step)); h = L / n; m = int(2 * s / w)
    for i in range(n):
        for j in range(m):
            t = lo + (i + (j / m if i % 2 == 0 else 1 - j / m)) * h; f = -s + j * w
            for u in (a[o] - s, a[o] + s - w): p = [0, 0, 0]; p[k], p[1], p[o] = t, y + f, u; H.box(*p, p[0] + (w * 1.5 if k == 0 else w), p[1] + w, p[2] + (w * 1.5 if k == 2 else w), look, 'empty')
            for v in (y - s, y + s - w): p = [0, 0, 0]; p[k], p[1], p[o] = t, v, a[o] + f; H.box(*p, p[0] + (w * 1.5 if k == 0 else w), p[1] + w, p[2] + (w * 1.5 if k == 2 else w), look, 'empty')


def lit(H, c, g=2.0): return H.look([c], grain=1, rough=.4, glow=g, vary=0)


def arch(H, name, x, y, z, r, c, body, wide=.16, lamp='lamp_signs'):
    """half a ring standing on the boards: a dark tube with a line of light along its front and small bulbs outside"""
    f = lambda a, b: lambda X, Y, Z: (lambda d: (d > a) & (d < b) & (Y > y - .1))(np.hypot(X - x, Y - y)); B = lambda z0, z1, look, fn: H.shape_(x - r - .5, y - .1, z0, x + r + .5, y + r + .5, z1, look, fn)
    with H.group('arches', cut=0): B(z - .15, z + .10, body, f(r - wide, r + wide)); [H.shape_(x + math.cos(a) * (r + .24) - .06, y + math.sin(a) * (r + .24) - .06, z - .05, x + math.cos(a) * (r + .24) + .06, y + math.sin(a) * (r + .24) + .06, z + .05, body, lambda X, Y, Z: True) for a in np.linspace(.02, math.pi - .02, 19)]
    with H.group('arches_l', lamp=lamp, light=0, cut=0): B(z + .10, z + .15, lit(H, c, 2.6), f(r - .07, r + .07)); [H.box(round((x + math.cos(a) * (r + .24)) / .025) * .025 - .025, round((y + math.sin(a) * (r + .24)) / .025) * .025 - .025, z + .05, round((x + math.cos(a) * (r + .24)) / .025) * .025 + .025, round((y + math.sin(a) * (r + .24)) / .025) * .025 + .025, z + .10, lit(H, 0xfff0d8, 3)) for a in np.linspace(.02, math.pi - .02, 19)]


def line_array(H, T, x, z, y, n=8, name='arrays'):
    """a curved column of loudspeakers hung from the rig, its top at y"""
    with H.group(name, cut=0):
        H.box(x - .05, y, z - .05, x + .05, y + .45, z + .05, T.steel1); H.box(x - .50, y - .05, z - .30, x + .50, y, z + .30, T.steel1); v = y - .05
        for i in range(n): b = .012 * i * i; H.box(x - .55, v - .28, z - .30 - b, x + .55, v - .02, z + .22 - b, T.black1); [H.box(x + u - .15, v - .25, z + .22 - b, x + u + .15, v - .05, z + .245 - b, T.drape1) for u in (-.34, 0, .34)]; H.box(x - .575, v - .28, z - .10 - b, x - .55, v - .02, z + .1 - b, T.steel1); H.box(x + .55, v - .28, z - .10 - b, x + .575, v - .02, z + .1 - b, T.steel1); v -= .30


def barrier(H, T, x0, x1, z):
    """rails before the pit: steel frames on feet, a tread behind"""
    n = max(1, round((x1 - x0) / 1.25)); w = (x1 - x0) / n
    with H.group('rails', cut=0):
        for i in range(n):
            a, b = x0 + i * w + .025, x0 + (i + 1) * w - .025; H.box(a, 1.0, z - .025, b, 1.10, z + .05, T.steel1); H.box(a, .15, z - .0125, b, .20, z + .0125, T.steel1); [H.box(u, .05, z - .025, u + .05, 1.05, z + .025, T.steel1) for u in (a, b - .05)]; H.box(a, .0, z - .50, b, .025, z + .10, T.steel1); [H.box(u, .20, z - .0125, u + .025, 1.0, z + .0125, T.steel1) for u in np.arange(a + .10, b - .06, .125)]


def neonbar(R, H, T, x, z, r, c0, c1, name, w=4.0, solid_=None):
    """a dark bar with lines of light, bottles before a glow, a frame of bamboo with a wave of light over it. Stools at d = 1.5"""
    S = Spot(H, x, z, r); a = w / 2; box = S.box; A, B = lit(H, c0, 2.4), lit(H, c1, 2.4); cols = [tuple(((c >> s) & 255) / 255 for s in (16, 8, 0)) for c in (c0, c1)]
    with H.group(name, cut=0):
        box(-a, 0, .18, a, .95, .76, T.navy_dark1); box(-a - .08, .95, .12, a + .08, 1.0, .90, T.violet1); box(-a + .2, 0, -.95, a - .2, .85, -.62, T.navy_dark1); box(-a + .2, 0, -.95, a - .2, 1.75, -.88, T.navy_dark1); box(-a + .15, .85, -.95, a - .15, .90, -.60, T.violet1); g = np.random.default_rng(int(x))
        box(-a + .3, 1.28, -.88, a - .3, 1.31, -.68, T.violet1)
        for y in (.90, 1.31):
            for i in range(int((w - .8) / .14)): u = round((-a + .45 + i * .14) / .025) * .025; h = .14 + .025 * int(g.integers(0, 4)); box(u - .025, y, -.80, u + .05, y + h, -.725, T.bottles); box(u, y + h, -.775, u + .025, y + h + .05, -.75, T.bottles)
        for i in range(8): u = round((-a + .5 + i * .43) / .025) * .025; S.shape(u - .05, 1.0, .35 + (i % 3) * .1, u + .05, 1.14, .45 + (i % 3) * .1, (T.pink1, T.stripe_teal1, T.gold_cloth1)[i % 3], lambda U, Y, D: np.hypot(U - u, D - .40 - (i % 3) * .1) < .025 + (Y - 1.0) * .12)
    with H.group(name + '_l', lamp='lamp_signs', light=0, cut=0):
        for i in range(4): box(-a + .05, .16 + i * .19, .76, a - .05, .20 + i * .19, .785, B if i % 2 else A)
        box(-a + .3, .93, -.88, a - .3, 1.24, -.85, T.backlight2); box(-a + .3, 1.35, -.88, a - .3, 1.68, -.85, T.backlight2)
    with H.group(name + '_top', cut=1, gives=1):
        for s in (-1, 1): [box(s * (a + .10) - .05, 0, e - .05, s * (a + .10) + .05, 2.55, e + .05, T.bamboo1) for e in (-.80, .55)]; box(s * (a + .10) - .04, 2.48, -.85, s * (a + .10) + .04, 2.55, .60, T.bamboo1)
        for e in (-.80, .55): box(-a - .2, 2.48, e - .04, a + .2, 2.55, e + .04, T.bamboo1)
        for i in range(12): u = -a + (i + .5) * w / 12; box(u - .03, 2.55, -1.05, u + .03, 2.58, .85, T.bamboo1)
    with H.group(name + '_top_l', lamp='lamp_signs', light=0, gives=1): S.shape(-a, 2.20, .60, a, 2.50, .65, A, lambda U, Y, D: np.abs(Y - 2.36 - .08 * np.sin(U * 2 * math.pi / 1.0)) < .026)
    for e, c in ((1.15, cols[0]), (-.2, cols[1])): p = S.p(0, e); R.lamp('area', 'lamp_signs', at=(p[0], 2.15 if e > 1 else 2.3, p[1]), to=(-S.s * .5 if e > 1 else S.s * .3, -1, -S.c * .5 if e > 1 else S.c * .3), power=18 if e > 1 else 8, size=(w * .8, .3), color=tuple(np.array(c) * .6 + .4))
    return S


def podium(H, T, x, z, c, k, name, w=1.3, h=.625):
    """a cube of light to dance on"""
    a = w / 2
    with H.group(name, cut=0): H.box(x - a, 0, z - a, x + a, h, z + a, T.black1); H.box(x - a + .05, h - .025, z - a + .05, x + a - .05, h, z + a - .05, T.navy_dark1)
    with H.group(name + '_l', lamp='lamp_signs', light=0, cut=0):
        E1 = lit(H, c, 2.6); tones = [lit(H, 0xff4fb8, 1.3), lit(H, c, 1.3), lit(H, 0x9a5aff, 1.3), T.navy_dark1]; g = np.random.default_rng(k)
        for f, L in H.faces((x - a, z - a, x + a, z + a)).values():
            f.box(0, h - .05, 0, L, h, .025, E1); [f.box(u, 0, 0, u + .05, h, .025, E1) for u in (0, L - .05)]
            for i in range(5):
                for j in range(3): f.box(.10 + i * .225, .06 + j * .165, 0, .275 + i * .225, .19 + j * .165, .0125, tones[int(g.integers(4))])


def rave(H, T):
    L = H.look; T.navy_dark1 = L([0x17102a, 0x1c1434], lambda i, j, k: (dice(i, j, k, 131) > .6).astype(int), grain=1, rough=.35, vary=.04, coat=.5); T.violet1 = L([0x8a6ae0, 0x9a7af0], lambda i, j, k: (dice(i, j, k, 133) > .5).astype(int), grain=1, rough=.3, vary=.03, coat=.6); T.velvet1 = L([0x5a3a8a, 0x6a4a9a], lambda i, j, k: (dice(i, j, k, 135) > .5).astype(int), grain=1, rough=.95, vary=.05)
    T.backlight2 = L([0xd65ae0, 0x9a6af0, 0x4ab8f0], lambda i, j, k: np.clip(np.floor(1.5 + 1.6 * np.sin((i + k + 0 * j) * .035)), 0, 2), grain=1, rough=.5, glow=1.4, vary=0); T.boards = L([0x131318, 0x26262c, 0x2c2c33, 0x323239], lambda i, j, k: np.where(np.mod(i, 48) == 0, 0, np.where(np.mod(k, 48) == 0, 0, 1 + np.floor(dice(i // 48, 0 * j, k // 48, 137) * 3))).astype(int), rough=.5, vary=.05, coat=.2); T.membrane = L([0xc6cad4, 0xd6d9e0], lambda i, j, k: (np.mod(i, 40) < 20).astype(int) + 0 * j + 0 * k, rough=.7, vary=.03); return T
