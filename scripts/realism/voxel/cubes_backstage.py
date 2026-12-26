"""The back of a great house in cubes: painted concrete with a stripe, pipes with valves and gauges on brackets, ducts, strip lights, a cage where money is counted, lockers, a time clock, shelves of retired mascots, hampers, pallets, the frame of a conveyor.
Used by rooms/staff_corridor.py; the pieces take a wall or a place and can stand elsewhere."""
import math
import numpy as np
from cubes_fair import *
from cubes_blues import Spot_

LINES_ = dict(copper=0xb8683a, jade=0x3f8a6a, ochre=0xd8a03a, tin=0xc2ccd2, coral=0xd8583a)


def backstage(H):
    T = fair(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    block_ = lambda i, j, k: np.where((j % 16 == 0) | ((i + k + (j // 16 % 2) * 16) % 32 == 0), 3, np.searchsorted([.5, .85], dice((i + k + (j // 16 % 2) * 16) // 32, j // 16, 0 * k, 811)))
    one('blockcream', [0xf1e4c6, 0xebdcba, 0xf5ebd2, 0xdccaa2], block_, rough=.6, vary=.04); one('blockteal', [0x2c8078, 0x287670, 0x318a82, 0x1f625c], block_, rough=.3, vary=.05); one('hazard', [0xf2b428, 0x1c1a20], lambda i, j, k: ((i + j + k) // 4) % 2, rough=.4, vary=.04); one('concfloor', [0xb8aa92, 0xaea088, 0xc2b59d, 0x9c8f78], speck([5, 3, 2, .6], 812, 2), rough=.24, vary=.06, tilt=.05); one('concjoint', [0x6f675b], rough=.7, vary=.05); one('concworn', [0xbab1a2, 0xb3a999], speck([2, 1], 813, 2), rough=.2, vary=.05)
    one('oxide', [0x8c4636, 0x824032, 0x964e3c], speck([4, 2, 1], 818, 2), rough=.2, vary=.05, tilt=.04); one('oxide2', [0x9c5a48, 0x945442], speck([2, 1], 819, 2), rough=.2, vary=.05, tilt=.04)
    one('ceil', [0x8f97a0, 0x99a1a9, 0x868e97], speck([4, 2, 1], 820, 6), rough=.8, vary=.05); one('slab', [0x4a4650, 0x524e58], speck([2, 1], 814, 4), rough=.8, vary=.06); one('duct', [0xb9c0c6, 0xaeb6bd, 0xc3cacf], speck([4, 2, 1], 815, 3), rough=.34, metal=.9, vary=.05, tilt=.12); one('cork', [0xb98a56, 0xa9794a, 0xc99a66], speck([4, 2, 1], 816, 1), rough=.9, vary=.08); one('cash', [0x5f9a62, 0x6aa86c, 0x528c56], speck([3, 1, 1], 817, 1), rough=.8, vary=.08); one('tubelit', [0xfff4e2], rough=.4, glow=4.2, vary=0)
    for n, c in LINES_.items(): one('p_' + n, [c, c], rough=.3, metal=.75 if n in ('copper', 'tin') else 0, vary=.06, tilt=.1)
    return T


def painted(H, T, w, u0, u1, h, low=1.20):
    """concrete blocks, teal below and cream above, a yellow stripe between, a skirting of tar; sizes in metres"""
    a, b, v = q_(u0), q_(u1), q_(low); w.cells(a, 0, -2, b, v, 0, T.blockteal); w.cells(a, v, -2, b, q_(h), 0, T.blockcream); w.cells(a, v, -2, b, v + 3, 0, T.c_yellow1); w.cells(a, v + 4, -2, b, v + 5, 0, T.c_orange1); w.cells(a, 0, 0, b, 5, 1, T.c_black1)


def pipes(R, H, T, w, u0, u1, y, runs=(('copper', 0, 3), ('jade', 9, 2), ('ochre', 16, 2), ('tin', -9, 2)), step=1.6, valve=None, gauge=None):
    """pipes along a wall on brackets: runs of (colour, height over y in cells, radius in cells); valve, gauge: where along"""
    a, b, v = q_(u0), q_(u1), q_(y)
    for u in range(a + 12, b - 4, q_(step)): w.cells(u, v - 14, 0, u + 2, v + 22, 1, T.slab1); [w.cells(u, v + dv - r - 1, 1, u + 2, v + dv - r, 4 + r, T.slab1) for _, dv, r in runs]
    for n, (c, dv, r) in enumerate(runs):
        D, V = np.meshgrid(np.arange(0, 2 * r) - r + .5, np.arange(0, 2 * r) - r + .5, indexing='ij'); m = np.hypot(D, V) < r + .1; L_ = getattr(T, f'p_{c}1')
        for d in range(2 * r):
            vs = np.where(m[d])[0]; w.cells(a, v + dv - r + vs[0], 3 + d, b, v + dv - r + vs[-1] + 1, 4 + d, L_)
        for u in range(a + 30 + n * 11, b - 6, 76): w.cells(u, v + dv - r - 1, 2, u + 4, v + dv + r + 1, 4 + 2 * r, L_)
    if valve is not None: u = q_(valve); U, V = np.meshgrid(np.arange(-7, 7) + .5, np.arange(-7, 7) + .5, indexing='ij'); d = np.hypot(U, V); w.cells(u - 1, v - 1, 11, u + 1, v + 1, 16, T.steel1); masked(w, (np.abs(d - 5.6) < 1.1) | (d < 6) & (np.minimum(np.abs(U), np.abs(V)) < .8), u - 7, v - 7, 15, 17, T.c_red1)
    if gauge is not None: u = q_(gauge); U, V = np.meshgrid(np.arange(-5, 5) + .5, np.arange(-5, 5) + .5, indexing='ij'); d = np.hypot(U, V); masked(w, d < 5, u - 5, v + 3, 8, 11, T.gold1); masked(w, d < 4, u - 5, v + 3, 11, 12, T.c_white1); w.cells(u, v + 8, 12, u + 1, v + 11, 13, T.c_red1)


def duct(H, T, q, y0, y1, axis='x', name='ducts'):
    """a duct of sheet metal under the ceiling with a collar every metre"""
    x0, z0, x1, z1 = q
    with H.group(name, cut=0):
        H.box(x0, y0, z0, x1, y1, z1, T.duct)
        for p in np.arange((x0 if axis == 'x' else z0) + .5, (x1 if axis == 'x' else z1) - .1, 1.0): p = s5(p); H.box(*((p, y0 - .025, z0 - .025, p + .05, y1 + .025, z1 + .025) if axis == 'x' else (x0 - .025, y0 - .025, p, x1 + .025, y1 + .025, p + .05)), T.steel1)


def batten(R, H, T, x, z, y, up, axis='x', length=2.0, power=34, color=(1, .95, .87), bad=False):
    """a strip light with two tubes on two rods"""
    l, w = (length / 2, .15) if axis == 'x' else (.15, length / 2)
    with H.group('battens', cut=0):
        H.box(x - l, y + .05, z - w, x + l, y + .125, z + w, T.panelwhite1); [H.box(*((x + s * l * .8, y + .125, z, x + s * l * .8 + .025, up, z + .025) if axis == 'x' else (x, y + .125, z + s * l * .8, x + .025, up, z + s * l * .8 + .025)), T.steel1, 'empty') for s in (-1, 1)]
        for s in (-1, 1): H.box(*((x - l + .05, y, z + s * .075 - .025, x + l - .05, y + .05, z + s * .075 + .025) if axis == 'x' else (x + s * .075 - .025, y, z - w + .05, x + s * .075 + .025, y + .05, z + w - .05)), T.c_grey1 if bad and s > 0 else T.tubelit1)
    R.lamp('area', at=(x, y - .02, z), to=(0, -1, 0), power=power * (.55 if bad else 1), size=(2 * l - .1, .22) if axis == 'x' else (.22, 2 * w - .1), color=color)


def cagelamp(R, H, T, w, u, v, at, to, power=4):
    """a bulkhead lamp behind bars"""
    a, b = q_(u), q_(v); w.cells(a - 6, b - 4, 0, a + 6, b + 4, 2, T.slab1); w.cells(a - 5, b - 3, 2, a + 5, b + 3, 5, T.tubelit1); [w.cells(a + s, b - 4, 2, a + s + 1, b + 4, 6, T.slab1) for s in (-6, -2, 1, 5)]; w.cells(a - 6, b - 1, 5, a + 6, b, 6, T.slab1); R.lamp('area', at=at, to=to, power=power, size=(.3, .2), color=(1, .80, .52))


def freight(R, H, T, x, z, w_=3.2, h=2.35):
    """the doors of the freight lift under a lit board, hazard stripes to both sides, a panel with two buttons"""
    w = H.wall(x, 0, z, 0); n, v = q_(w_ / 2), q_(h); w.cells(-n, 0, 0, n, v + 22, 5, T.slab1); w.cells(-n, 0, 5, -n + 12, v, 6, T.hazard1); w.cells(n - 12, 0, 5, n, v, 6, T.hazard1); w.cells(-n + 12, 0, 1, n - 12, v, 5, None)
    for s in (-1, 1): a, b = sorted((0, s * (n - 12))); w.cells(a, 0, 1, b, v, 3, T.duct1); [w.panel(a + 3, 5 + i * 30, b - 3, 32 + i * 30, [(1, 1, T.steel1)], 3) for i in range(3)]; w.cells(*((s * 5 - 1), 34), 3, s * 5 + 1, 48, 5, T.gold1)
    w.cells(-1, 0, 1, 1, v, 4, T.c_black1); w.cells(-n + 6, v + 3, 5, n - 6, v + 19, 7, T.c_black1); w.frame(-n + 5, v + 2, n - 5, v + 20, 1, 8, T.c_yellow1); w.cells(n + 5, 40, 0, n + 13, 58, 3, T.duct1); w.cells(n + 8, 51, 3, n + 10, 53, 5, T.g_mint1); w.cells(n + 8, 45, 3, n + 10, 47, 5, T.g_peach1)
    fit(R, 'FREIGHT', x - .22, h + .275, z + .205, 0, .28, 1.7, font='figb', mat='glow_letters', c=None, cut=0)
    R.lamp('area', at=(x, h + .1, z + .5), to=(0, -1, -.3), power=9, size=(2.4, .2), color=(1, .84, .6))


def lockers(R, H, T, x, z, n=5, w_=.5, h=1.95, d=.5):
    """steel lockers with vents, names and stickers, one of them open, things on top; their back at z - d / 2"""
    x0 = x - n * w_ / 2; r = np.random.default_rng(21); tones = (T.c_teal1, T.c_orange1, T.c_aqua1, T.c_teal1, T.c_yellow1, T.c_aqua1)
    with H.group('lockers', cut=0):
        H.box(x0, 0, z - d / 2, x0 + n * w_, .10, z + d / 2 - .03, T.c_black1); H.box(x0, .10, z - d / 2, x0 + n * w_, h, z + d / 2 - .025, T.slab1)
        for i in range(n):
            a = x0 + i * w_; f = H.wall(a + w_ / 2, .10, z + d / 2 - .025, 0); t = tones[i % 6]
            if i == n - 2:
                f.cells(-9, 1, -14, 9, 72, 0, None); f.cells(-9, 1, -15, 9, 72, -14, T.c_black1); f.cells(-9, 56, -14, 9, 57, 0, T.steel1); f.cells(-6, 20, -9, 6, 50, -4, T.c_red1); f.cells(-8, 50, -7, 8, 51, -6, T.steel1); f.cells(-5, 57, -10, 5, 63, -4, T.c_navy1); f.cells(-7, 1, -11, -1, 5, -2, T.c_brown1); f.cells(1, 1, -11, 7, 5, -2, T.c_brown1); f.cells(9, 1, 0, 10, 72, 17, t); continue
            f.cells(-9, 1, 0, 9, 72, 1, t); [f.cells(-5, v, 1, 5, v + 1, 2, T.c_black1) for v in (6, 8, 10, 62, 64, 66)]; f.cells(5, 35, 1, 7, 42, 3, T.steel1); f.cells(-4, 54, 1, 4, 58, 2, T.c_white1)
            u, v = int(r.integers(-6, 0)), int(r.integers(24, 48)); f.cells(u, v, 1, u + 5, v + 5, 2, G_(T, ('rose', 'yellow', 'aqua', 'white')[i % 4]))
        turned(H, x0 + .4, h, z, [(0, .20, (.15, .17), T.c_yellow1), (.20, .225, .18, T.steel1)]); H.box(x0 + 1.2, h, z - .15, x0 + 1.65, h + .25, z + .15, T.kraft1); H.box(x0 + 1.4, h, z + .15, x0 + 1.45, h + .25, z + .16, T.c_white1); H.box(x0 + 1.9, h, z - .15, x0 + 2.3, h + .15, z + .15, T.c_red1)


def timeclock(R, H, T, x, z):
    """a clock that stamps, beside it the cards in their rack"""
    w = H.wall(x, 1.0, z, 0); w.cells(-30, 0, 0, 30, 48, 1, T.c_teal1); w.frame(-31, -1, 31, 49, 1, 2, T.walnut1); w.cells(-27, 10, 1, -9, 40, 8, T.duct1); U, V = np.meshgrid(np.arange(-8, 8) + .5, np.arange(-8, 8) + .5, indexing='ij'); d = np.hypot(U, V); masked(w, d < 7.6, -26, 22, 8, 9, T.gold1); masked(w, d < 6.6, -26, 22, 9, 10, T.c_white1); w.cells(-18, 30, 10, -17, 35, 11, T.c_black1); w.cells(-18, 30, 10, -14, 31, 11, T.c_black1); w.cells(-23, 14, 8, -13, 16, 9, T.c_black1); w.cells(-20, 12, 8, -16, 15, 14, T.c_yellow1); w.cells(-12, 18, 8, -10, 20, 9, T.g_red1); r = np.random.default_rng(3)
    for i in range(4):
        for j in range(6): u = -3 + j * 5; v = 5 + i * 10; w.cells(u, v, 1, u + 4, v + 8, 2, (T.c_white1, T.c_blush1, T.c_lime1)[int(r.integers(3))]); w.cells(u + 1, v + 5, 2, u + 3, v + 6, 3, T.c_navy1); w.cells(u - 0, v - 1, 1, u + 4, v + 3, 3, T.slab1)
    fit(R, 'PUNCH IN. SMILE.', x, 2.34, z + .03, 0, .13, 1.5, depth=.012, c=0x7a1c2c, cut=0); R.lamp('area', at=(x, 2.55, z + .35), to=(0, -1, -.6), power=3.5, size=(1.1, .1), color=(1, .86, .62))


def notices(R, H, T, w, u, v, wide, high, rows, name, r=0):
    """a board of cork with papers: rows of (u, v in cells from its middle, wide, high, colour, [(text, size, colour)])"""
    a, b, n, m = q_(u), q_(v), q_(wide / 2), q_(high / 2); w.cells(a - n, b - m, 0, a + n, b + m, 1, T.cork1); w.frame(a - n - 2, b - m - 2, a + n + 2, b + m + 2, 2, 3, T.walnut1); o = (w.o + H.lo) * CELL
    for uu, vv, ww, hh, c, text in rows:
        w.cells(a + uu - ww // 2, b + vv - hh // 2, 1, a + uu + ww // 2, b + vv + hh // 2, 2, G_(T, c)); w.cells(a + uu, b + vv + hh // 2 - 2, 2, a + uu + 1, b + vv + hh // 2 - 1, 3, T.c_red1); p = o + w.U * (a + uu) * CELL + w.N * .054; y = o[1] + (b + vv + hh // 2 - 3) * CELL; lines(R, text, p[0], y, p[2], r, ww * CELL - .05, gap=.34, depth=.006, cut=0)


def hamper(H, T, x, z, r, look, name=None, fold=False):
    """a linen cart on castors, heaped, or with shelves of folded towels"""
    f = lambda a, b, c, d, e, g, L_: H.box(*((x + a, b, z + c, x + d, e, z + g) if r % 180 == 0 else (x + c, b, z + a, x + g, e, z + d)), L_); R_ = np.random.default_rng(int(abs(x * 7 + z * 13)))
    with H.group(name or f'cart{x}{z}', cut=0):
        [f(a - .05, 0, c - .025, a + .05, .10, c + .025, T.c_black1) for a in (-.5, .5) for c in (-.3, .3)]; f(-.6, .10, -.375, .6, .15, .375, T.steel1)
        if fold:
            [f(a - .025, .15, c - .025, a + .025, 1.30, c + .025, T.steel1) for a in (-.575, .575) for c in (-.35, .35)]
            for k in range(3):
                y = .15 + k * .40; f(-.6, y, -.375, .6, y + .025, .375, T.steel1)
                for i in range(3):
                    for j in range(3 + (i + k) % 2): L_ = (T.c_white1, T.c_aqua1, T.c_blush1)[(i + k) % 3]; f(-.55 + i * .37, y + .025 + j * .075, -.30, -.55 + i * .37 + .34, y + .09 + j * .075, .30, L_)
        else:
            f(-.575, .15, -.35, .575, .80, .35, look); f(-.6, .80, -.375, .6, .85, .375, T.steel1); f(-.25, .40, .35, .25, .60, .3625 + .0125, T.c_white1); f(-.55, .82, -.325, .55, .86, .325, T.c_white1)
            for i in range(14): a, c = R_.uniform(-.40, .40), R_.uniform(-.2, .2); s = R_.uniform(.12, .2); p = (x + a, .86, z + c) if r % 180 == 0 else (x + c, .86, z + a); ball(H, p, (s, s * .75, s), T.c_white1 if i % 4 else T.c_blush1)


def pallet(H, T, x, z, seed=0, turn=False):
    """cartons on a pallet, taped, with a word of what is in them"""
    g = np.random.default_rng(seed); a, b = (.65, .55) if not turn else (.55, .65)
    with H.group(f'pallet{x}{z}', cut=0):
        [H.box(x - a, .10, z - b + i * 2 * b / 5 + .02, x + a, .14, z - b + (i + 1) * 2 * b / 5 - .02, T.walnut1) for i in range(5)]; [H.box(x + s - .05, 0, z - b, x + s + .05, .10, z + b, T.walnut1) for s in (-a + .06, 0, a - .06)]
        def carton(p, y, q, w, h, d, L_): H.box(x + p, y, z + q, x + p + w, y + h, z + q + d, L_); H.box(x + p + w / 2 - .03, y, z + q + d, x + p + w / 2 + .03, y + h + .012, z + q + d + .01, T.c_white1, None); H.box(x + p + .06, y + h * .55, z + q + d, x + p + w * .36, y + h * .8, z + q + d + .025, T.c_red1 if g.random() < .5 else T.c_navy1)
        carton(-a + .02, .15, -b + .02, .6, .45, b * 2 - .1, T.kraft1); carton(.0, .15, -b + .05, .6, .40, b - .05, T.c_tan1); carton(.02, .15, .05, .52, .35, b - .1, T.kraft1); carton(-a + .1, .60, -b + .1, .5, .40, .55, T.c_tan1); carton(.05, .55, -b + .1, .45, .35, .42, T.kraft1); carton(-.35, 1.0, -b + .15, .5, .30, .40, T.kraft1)


def countcage(R, H, T, x, z, w_=6.0):
    """racks of money along the wall, a counter with a cage of thin wire before it, a man and a machine that counts: sizes as on the map, 6 x 3 m"""
    x0, x1, zb, zf = x - w_ / 2, x + w_ / 2, z - 1.5, z + 1.5; g = np.random.default_rng(9)
    with H.group('countroom', cut=0):
        for s in (-1, 1):
            a, b = sorted((x + s * .45, x + s * 2.9)); a, b = s5(a), s5(b); [H.box(p, 0, q, p + .05, 2.25, q + .05, T.steel1) for p in (a, b - .05) for q in (zb + .05, zb + .5)]
            for k in range(4):
                y = .30 + k * .55; H.box(a, y - .05, zb + .05, b, y, zb + .55, T.steel1)
                for i in range(int((b - a - .1) / .3)):
                    for j in range(int(g.integers(1, 4))): p = a + .07 + i * .3; H.box(p, y + j * .105, zb + .15, p + .26, y + .10 + j * .105, zb + .48, T.cash1); H.box(p + .10, y + j * .105, zb + .15, p + .16, y + .1 + j * .105, zb + .49, (T.c_white1, T.c_yellow1, T.c_red1)[int(g.integers(3))])
    with H.group('cage', cut=1, gives=1):
        H.box(x0, 0, zf - .55, x1, .90, zf - .05, T.c_navy1); H.box(x0 - .05, .90, zf - .60, x1 + .05, .975, zf, T.duct1); f = H.wall(x, 0, zf - .05, 0); n = q_(w_ / 2); f.cells(-n, 0, 0, n, 5, 1, T.c_black1); f.cells(-n, 29, 0, n, 32, 1, T.c_yellow1); [f.panel(-n + 3 + i * 40, 7, -n + 37 + i * 40, 27, [(1, 1, T.steel1)]) for i in range(6)]
        for p in np.arange(x0, x1 + .01, .25): H.box(p - .0125, .975, zf - .30, p + .0125, 1.75, zf - .275, T.steel1)
        for y in (1.20, 1.45): H.box(x0, y, zf - .30, x1, y + .025, zf - .275, T.steel1)
        for p in (x0, x - 1.95, x + .7, x1 - .1): H.box(p, .975, zf - .35, p + .10, 1.80, zf - .25, T.c_yellow1)
        H.box(x0, 1.75, zf - .35, x1, 1.825, zf - .25, T.c_yellow1)
        for s in (-1, 1): q = x + s * (w_ / 2) - (.05 if s > 0 else 0); H.box(q, 0, zb, q + .05, .90, zf - .5, T.c_navy1); [H.box(q, .90, zb + i * .28, q + .025, 1.80, zb + i * .28 + .025, T.steel1) for i in range(9)]; H.box(q, 1.75, zb, q + .05, 1.825, zf - .3, T.c_yellow1)
        a = x - 1.1; H.box(a - .22, .975, zf - .56, a + .22, 1.25, zf - .22, T.c_black1); H.box(a - .1, 1.15, zf - .22, a + .12, 1.20, zf - .20, T.g_mint1); H.box(a - .13, 1.25, zf - .48, a + .13, 1.35, zf - .30, T.cash1)
        for i in range(5): b = x + 1.2 + i * .22; H.box(b, .975, zf - .50, b + .18, 1.0 + .05 * (i % 3 + 1), zf - .36, T.cash1)
        for i in range(4): turned(H, x - 2.5 + i * .14, .975, zf - .42, [(0, .05 + .025 * (i * 3 % 5), .05, (T.c_red1, T.c_green1, T.c_navy1, T.c_yellow1)[i])])
    with H.group('countboard', cut=0): H.box(x - 1.45, 2.45, zb, x + 1.45, 3.05, zb + .10, T.c_black1); H.wall(x, 2.45, zb + .10, 0).frame(-58, 0, 58, 24, 1, 1, T.c_yellow1)
    fit(R, 'COUNT ROOM', x, 2.75, zb + .13, 0, .30, 2.5, mat='glow_letters', c=None, cut=0); R.lamp('area', at=(x, 2.9, zf - .9), to=(0, -1, -.25), power=20, size=(4.6, .3), color=(.92, 1, .82))


def mascots(H, T, x, z, w_=2.4):
    """west wall: a shelf of heads that were loved once: a shark, a lucky seven, a hat of a pharaoh; boxes under them"""
    a, b, d = z - w_ / 2, z + w_ / 2, .6; X = x - .3; g = np.random.default_rng(2)
    with H.group('mascots', cut=0):
        for q in (a, b - .05): H.box(X, 0, q, X + d, 2.0, q + .05, T.slab1)
        for y in (.20, .95, 1.70): H.box(X, y - .05, a, X + d, y, b, T.duct1)
        for i in range(6): p = a + .08 + i * .38; H.box(X + .05, .20, p, X + .5, .20 + .25 + .1 * (i % 3), p + .33, (T.kraft1, T.c_teal1, T.c_tan1, T.c_plum1)[i % 4]); H.box(X + .5, .30, p + .08, X + .525, .38, p + .24, T.c_white1)
        cx = x + .02; y = 1.27; s = z - .72      # the shark looks to the east
        ball(H, (cx, y, s), (.32, .30, .34), T.c_grey1); H.shape_(cx - .1, y + .2, s - .1, cx + .1, y + .55, s + .1, T.c_grey1, lambda A, B, C: (np.abs(C - s) < .03) & (np.abs(A - cx) < .10 - (B - y - .2) * .3)); ball(H, (cx + .10, y - .08, s), (.25, .19, .26), T.c_white1); H.box(cx + .28, y - .12, s - .18, cx + .36, y - .04, s + .18, T.c_red1); [H.box(cx + .33, y - .06, s - .17 + i * .07, cx + .37, y - .03, s - .14 + i * .07, T.c_white1) for i in range(5)]; [H.box(cx + .24, y + .08, s + q * .16 - .03, cx + .32, y + .15, s + q * .16 + .03, T.c_black1) for q in (-1, 1)]
        ball(H, (cx, y - .01, z + .06), (.31, .31, .31), T.c_yellow1); H.box(cx + .28, y + .06, z - .08, cx + .33, y + .13, z + .20, T.c_red1); [H.box(cx + .28, y - .16 + i * .05, z - .0 + i * .025, cx + .33, y - .11 + i * .05, z + .07 + i * .025, T.c_red1) for i in range(5)]
        q = z + .78; turned(H, cx, .95, q, [(0, .30, (.30, .33), T.c_blue1), (.30, .55, (.33, .16), T.c_blue1), (.10, .14, .335, T.gold1), (.22, .26, .335, T.gold1), (.36, .40, .29, T.gold1), (.46, .50, .235, T.gold1)]); H.box(cx + .28, 1.22, q - .03, cx + .36, 1.42, q + .03, T.gold1)
        H.box(X + .1, 1.70, a + .1, X + .4, 2.05, a + .45, T.kraft1); drum(H, cx, z, .10, .22, 1.70, 1.80, T.c_rose1); ball(H, (cx, 1.86, z + .7), (.17, .17, .17), T.c_red1)


def conveyor(H, T, x, z, a=3.4, r=.42, Y=2.0):
    """posts and rail of the uniform conveyor along z; the clothes are the game's"""
    with H.group('conveyor', cut=0):
        for s in (-1, 1): H.box(x + s * r - .025, Y, z - a, x + s * r + .025, Y + .05, z + a, T.steel1); H.box(x + s * r - .0125, Y + .10, z - a, x + s * r + .0125, Y + .125, z + a, T.gold1); q = z + s * a; H.shape_(x - .5, Y, q - .5, x + .5, Y + .05, q + .5, T.steel1, lambda A, B, C: (np.abs(np.hypot(A - x, C - q) - r) < .026) & ((C - q) * s > 0))
        for q in (z - a, z, z + a): H.box(x - .05, .05, q - .05, x + .05, Y + .15, q + .05, T.c_yellow1); H.box(x - r - .05, Y + .125, q - .04, x + r + .05, Y + .175, q + .04, T.c_yellow1); H.box(x - .30, 0, q - .17, x + .30, .05, q + .17, T.slab1)
        q = z + a + .1; H.box(x - .22, Y + .175, q - .25, x + .22, Y + .60, q + .25, T.c_teal1); H.box(x - .12, Y + .25, q + .25, x + .12, Y + .5, q + .275, T.steel1)


def bucket(R, H, T, x, z):
    """a mop in its bucket, a yellow sign beside it"""
    with H.group('mop', cut=0): turned(H, x, .10, z, [(0, .34, (.20, .27), T.c_yellow1), (.34, .36, .28, T.c_orange1, .22), (.22, .24, .24, T.water_in1)]); [H.box(x + a - .04, 0, z + b - .04, x + a + .04, .10, z + b + .04, T.c_black1) for a in (-.17, .17) for b in (-.13, .13)]; H.box(x - .02, .44, z - .15, x + .28, .60, z + .15, T.c_orange1); dots(H, [(x - .1 - .12 * t, .3 + 1.3 * t, z - .05 - .06 * t) for t in np.linspace(0, 1, 70)], T.walnut1, 1); [H.shape_(x + .24, 0, z + .32 + s * .13 - .02, x + .64, .65, z + .32 + s * .13 + .02, T.c_yellow1, lambda A, B, C: np.abs(A - x - .44) < .17 - B * .09) for s in (-1, 1)]; H.box(x + .32, .60, z + .19, x + .56, .65, z + .45, T.c_yellow1)
    fit(R, 'WET', x + .44, .42, z + .502, 0, .10, .22, depth=.008, c=0x1c1a20, cut=0); fit(R, 'LUCK', x + .44, .28, z + .502, 0, .08, .26, depth=.008, c=0x1c1a20, cut=0)


def shrine(R, H, T, x, z):
    """a crate with candles before a slate"""
    with H.group('shrine', cut=0): H.box(x - .4, 0, z - .2, x + .4, .30, z + .2, T.walnut1); H.box(x - .425, .30, z - .225, x + .425, .325, z + .225, T.c_white1); H.box(x - .30, .325, z - .15, x + .30, .85, z - .10, T.mahogany1); H.box(x - .275, .35, z - .10, x + .275, .825, z - .075, T.c_black1); [H.box(x - .35 + i * .13, .325, z + .05 + (i % 2) * .05, x - .30 + i * .13, .40 + (i % 3) * .05, z + .10 + (i % 2) * .05, T.c_white1 if i % 2 else T.c_red1) for i in range(6)]; [H.box(x - .3375 + i * .13, .40 + (i % 3) * .05, z + .0625 + (i % 2) * .05, x - .3125 + i * .13, .45 + (i % 3) * .05, z + .0875 + (i % 2) * .05, T.tubelit1) for i in range(6)]
    lines(R, [('DAYS WITHOUT B4', .055, 0xfff0d0), ('9,217', .15, 0xffd24a), ('it is in there. we saw it.', .045, 0xfff0d0)], x, .79, z - .046, 0, .50, depth=.006, cut=0); R.lamp('point', at=(x, .62, z + .2), power=1.1, radius=.12, color=(1, .62, .28))


def breaktable(R, H, T, x, z, chairs):
    """a round table with cups, cards and a lunch box; chairs at (x, z, turn, colour)"""
    with H.group('breaktable', cut=0):
        turned(H, x, 0, z, [(0, .05, .34, T.steel1), (.05, .70, .045, T.steel1), (.70, .75, .62, T.c_white1), (.7125, .7375, .64, T.steel1)]); [turned(H, x + a, .75, z + b, [(0, .11, .05, getattr(T, c))]) for a, b, c in ((-.3, .1, 'c_red1'), (.28, -.22, 'c_aqua1'), (-.05, -.4, 'c_yellow1'))]
        [H.box(x - .12 + i * .085, .75, z + .22 + (i % 2) * .025, x - .05 + i * .085, .775, z + .34 + (i % 2) * .025, (T.c_white1, T.c_red1)[i % 2]) for i in range(5)]; H.box(x + .0, .75, z - .12, x + .30, .87, z + .08, T.c_orange1); H.box(x + .1, .87, z - .03, x + .2, .895, z - .01, T.steel1)
        for a, b, r, c in chairs: w = Spot_(H, a, b, r); L_ = getattr(T, c); w.box(-.23, .425, -.21, .23, .45, .23, L_); w.box(-.23, .60, -.25, .23, .90, -.20, L_); [w.box(s - .02, 0, d - .02, s + .02, .425 if d > 0 else .62, d + .02, T.steel1) for s in (-.2, .2) for d in (-.21, .2)]


def showrail(H, T, x, z, w_=2.1):
    """a rail on castors along z with eight costumes of the show: sequins, feathers on every second hanger, boas"""
    tones = (('rose', 'blush'), ('black', 'white'), ('yellow', 'orange'), ('aqua', 'teal'), ('red', 'yellow'), ('violet', 'rose'), ('white', 'blush'), ('orange', 'red')); a = z - w_ / 2
    with H.group('showrail', cut=0, dear=.42):
        for q in (a, a + w_ - .05): H.box(x - .025, .10, q, x + .025, 1.80, q + .05, T.steel1); H.box(x - .30, .05, q, x + .30, .10, q + .05, T.steel1); [H.box(x + e - .04, 0, q, x + e + .04, .05, q + .05, T.c_black1) for e in (-.26, .26)]
        H.box(x - .025, 1.775, a, x + .025, 1.825, a + w_, T.steel1)
        for i, (c, d) in enumerate(tones):
            m = a + .22 + i * (w_ - .44) / 7; A, B = G_(T, c), G_(T, d); foot = .50 + (i % 3) * .125
            H.shape_(x - .4, foot, m - .10, x + .4, 1.70, m + .10, A, lambda X, Y, Z: (np.abs(X - x) < np.interp(Y, [foot, 1.05, 1.18, 1.45, 1.62, 1.70], [.30, .16, .13, .20, .21, .06])) & (np.abs(Z - m) < np.interp(Y, [foot, 1.05, 1.45, 1.70], [.09, .055, .07, .04])))
            H.shape_(x - .4, foot, m - .125, x + .4, 1.70, m + .125, B, lambda X, Y, Z: (np.abs(np.mod(Y * 8 + np.abs(X - x) * 5, 1) - .5) < .16) & (np.abs(X - x) < np.interp(Y, [foot, 1.05, 1.18, 1.45, 1.62, 1.70], [.30, .16, .13, .20, .21, .06])) & (np.abs(np.abs(Z - m) - np.interp(Y, [foot, 1.05, 1.45, 1.70], [.09, .055, .07, .04])) < .016))
            H.box(x - .0125, 1.70, m - .0125, x + .0125, 1.80, m + .0125, T.steel1)
            if i % 2 == 0:
                for k in range(7): t = math.radians((k - 3) * 20); dots(H, [(x + math.sin(t) * u * (1 + .15 * u), 1.80 + math.cos(t) * u, m) for u in np.linspace(.05, .52 - abs(k - 3) * .03, 34)], B if k % 2 else A, 2)
