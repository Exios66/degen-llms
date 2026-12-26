"""The white hotel next door in cubes: black and white marble that mirrors, drapes as tall as the hall, panels in lines of leaf gold, lamps for giants, men of chess on their board, a bar of lit onyx; the town in the windows."""
import math
import numpy as np
from shapes import quad
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_calm import *

X0, X1, Z0, Z1 = 2.0, 28.0, 2.0, 32.4; TOP = 5.2; WARM = (1, .82, .60); GLOW = (1, .89, .72); DAY = (.95, .98, 1.0); SUN = (1, .92, .78); GOLDEN = (1, .72, .36)
WINDOWS = [(3.3, 1.7), (11.75, 2.5), (19.3, 2.5), (26.9, 1.5)]; ARCHES = [7.6, 14.7, 21.8]; SLATE = 0x4e566c


def build(R):
    R.volume = (2.8, 2.8, 27.2, 31.8, 1.95, [.4, 1.4, 2.8, 4.6]); R.world = None; R.cubes = True; R.even = True; R.cell = 60; R.layers = {'always': dict(spp=26, gain=.85), 'lamp_day': dict(spp=22, gain=.85, less=2, share=[[-10, .05], [0, .35], [12, .9], [40, 1.05]])}; R.look = 'always+lamp_day'
    R.extra['materials'] = INKS | {'glass': dict(color=[.93, .97, .97], glass=True, metal=0, rough=.02, tint=.03, specular=.22), 'city_glass': dict(color=[.9, .95, .95], glass=True, metal=0, rough=.02, tint=.03, specular=.20)}; R.extra['grade'] = {'contrast': 1.24, 'sat': 1.06, 'bloom': .14}; R.extra['deep'] = [.5, 2.0]; R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}; R.extra['city'] = dict(place='delano_wing', bearing=10, lens=1.1, bright=2.0)
    box_ = ((X0, 0, Z0), (X1, TOP, Z1)); R.probes = [((15, 2.2, 17), *box_), ((15, 2.2, 5.4), *box_), ((24.4, 2.2, 20), *box_), ((5.8, 2.2, 20), *box_)]
    R.camera = dict(roof=TOP - .25, min=[X0 + .9, Z0 + 1], max=[X1 - .9, 40], end=Z1 - .35, back=.05, walls=[X0, X1, Z1], pitch=12, dist=7.8); R.signed = ['hotel_tower', 'guest_corridor', 'spa']; R.seats = []; R.keep = []
    R.views = dict(game=((15, 3.3, 25.4), (15, 1.4, 15), 46), bar=((15.5, 2.9, 14.6), (15.5, 1.6, 6), 50), west=((6, 3.2, 21.6), (5, 1.3, 10), 50), hearth=((7, 2.9, 12), (6.4, 1.8, 3), 50), east=((23.6, 3.2, 18.6), (24, 1.4, 8), 50), table=((23, 3.2, 31), (23.2, 1.2, 21), 46), plan=((15, 32, 17.1), (15, 0, 17), 60))
    H = R.hall = masonry.Hall((.6, -2.2, .4), (29.6, 5.8, 33.4)); H.seeds = [(15, 2, 19), (28.8, 1.5, 15.5), (15.5, 1.5, 1.3), (15.5, -.8, 30)]; T = calm(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); floor_(R, H, T); hangings(R, H, T); bar(R, H, T); stair(R, H, T); things(R, H, T); lights(R)


def shell(R, H, T):
    H.box(.6, -2.2, .4, 29.6, 5.8, 33.4, T.chalk); H.box(X0, 0, Z0, X1, TOP, Z1, None); top = q_(TOP); W = T.chalk1
    walls_ = {'n': (H.wall(X0, 0, Z0, 0), X1 - X0), 'w': (H.wall(X0, 0, Z1, 90), Z1 - Z0), 'e': (H.wall(X1, 0, Z0, -90), Z1 - Z0), 's': (H.wall(X1, 0, Z1, 180), X1 - X0)}
    def stretch(w, L, holes):
        a = 0.
        for p, q in sorted(holes) + [(L, L)]: q_(p) - q_(a) > 6 and sprung(w, T, q_(a), q_(p), 0, 160); a = max(a, q)
        n = q_(L); w.cells(0, 160, 0, n, 162, 4, W); w.cells(0, 162, 0, n, 163, 3, T.gold1); w.cells(0, 163, 0, n, 182, 1, T.leaf_gold1); w.cells(0, 182, 0, n, 184, 4, T.gold1)
        for k in range(8): w.cells(0, 184 + 3 * k, 0, n, 187 + 3 * k, 5 + round(9 * (k / 7) ** 2), W)
        w.cells(0, top - 3, 0, n, top, 16, W)
    N, Ln = walls_['n']; stretch(N, Ln, [(x - w / 2 - .12 - X0, x + w / 2 + .12 - X0) for x, w in WINDOWS] + [(11.85, 15.15)]); w_, Lw = walls_['w']; u = lambda z: Z1 - z; stretch(w_, Lw, [(u(z) - 1.35, u(z) + 1.35) for z in ARCHES]); E, Le = walls_['e']; stretch(E, Le, [(11.85, 15.15)]); S, Ls = walls_['s']; S.cells(0, 0, 0, q_(Ls), 8, 1, T.milkstone1); S.cells(0, 160, 0, q_(Ls), 162, 1, T.gold1)
    # windows to the north: tall, in thin bars of gold, the town behind them
    for x, wide in WINDOWS:
        a, b, v0, v1 = q_(x - wide / 2 - X0), q_(x + wide / 2 - X0), 16, 158; N.cells(a - 4, v0 - 4, -60, b + 4, v1 + 4, 0, W, 'full'); N.cells(a, v0, -64, b, v1, 6, None); N.frame(a - 5, v0 - 5, b + 5, v1 + 3, 5, 3, W); N.frame(a - 1, v0 - 1, b + 1, v1 + 1, 1, 4, T.gold1); N.cells(a - 7, v0 - 5, 0, b + 7, v0 - 2, 8, T.milkstone1); m = max(2, round(wide / .85))
        for i in range(m + 1): c = a + round((b - a - 2) * i / m); N.cells(c, v0, -7, c + 2, v1, -5, T.gold1)
        for v in (v0, 100, v1 - 2): N.cells(a, v, -7, b, v + 2, -5, T.gold1)
        z = Z0 - .16; R.add('city_glass', quad((x - wide / 2, v0 * CELL, z), (x + wide / 2, v0 * CELL, z), (x + wide / 2, v1 * CELL, z), (x - wide / 2, v1 * CELL, z)), dens=0)
        H.box(x - wide / 2, v0 * CELL, .3, x + wide / 2, v1 * CELL, Z0 - .2, None)
    # west: three arches of frosted glass that have the day
    for z in ARCHES:
        c = q_(u(z)); r = q_(1.15); M = arched(w_, c - r, c + r, 10, 108); masked(w_, M, c - r, 10, -22, 8, None); masked(w_, M, c - r, 10, -23, -22, T.snow1); k = 5; X, Y = np.meshgrid(np.arange(2 * r + 2 * k) + .5, np.arange(108 - 10 + r + k) + .5, indexing='ij'); d = np.where(Y < 98, np.abs(X - r - k), np.hypot(X - r - k, Y - 98)); masked(w_, (d >= r) & (d < r + k), c - r - k, 10, 0, 4, W); masked(w_, (d >= r) & (d < r + 1), c - r - k, 10, 0, 5, T.gold1); masked(w_, (d >= r + k - 1) & (d < r + k), c - r - k, 10, 4, 5, T.gold1)
        for p in (-r // 3, r // 3): w_.cells(c + p - 1, 10, -21, c + p + 1, 108 + int(math.sqrt(r * r - (r // 3 + 1) ** 2)), -19, T.gold1)
        for v in (42, 74, 107): w_.cells(c - r, v, -21, c + r, v + 1, -19, T.gold1)
        w_.cells(c - r - 6, 6, 0, c + r + 6, 10, 8, T.milkstone1)
    # doors: east the tower, north the bridge
    for w, a, name, x, z, r_ in ((E, 13.5, 'Tower', 27.844, 15.5, -90), (N, 13.5, 'Sky Bridge', 15.5, 2.156, 0)):
        p, q = q_(a - 1.3), q_(a + 1.3); w.cells(p, 0, -46, q, 116, 8, None); w.cells(p, 0, -48, q, 116, -46, W); w.cells(p - 2, -2, -46, q + 2, 0, 0, T.noir1); w.cells(p - 14, 0, 0, p, 130, 5, T.noir1); w.cells(q, 0, 0, q + 14, 130, 5, T.noir1); w.cells(p - 14, 116, 0, q + 14, 146, 6, T.noir1); w.frame(p - 15, -1, q + 15, 147, 1, 7, T.gold1); w.frame(p - 1, -1, q + 1, 117, 1, 6, T.gold1)
        for s, c0 in ((1, p), (-1, q)):      # leaves that stand open, a long handle on each
            lo, hi = sorted((c0, c0 + s * 3)); w.cells(lo, 0, -40, hi, 114, -2, T.snow1); w.cells(*sorted((c0 + s * 3, c0 + s * 4))[:1], 34, -10, sorted((c0 + s * 3, c0 + s * 4))[1], 80, -8, T.gold1)
        w.cells(p + 6, 108, -44, q - 6, 110, -4, T.milk1); words(R, name, x, 3.17, z, r_, size=.26, depth=.012, mat='glow_letters', side=False, res=3)
    # ceiling: white, a square of leaf gold over the board behind hidden light
    H.box(X0, TOP, Z0, X1, 5.8, Z1, T.chalk); H.box(8.6, TOP, 8.6, 21.4, 5.6, 21.4, None); H.box(8.6, 5.55, 8.6, 21.4, 5.6, 21.4, T.leaf_gold1); H.ring((8.6, 8.6, 21.4, 21.4), TOP, TOP + .10, .35, T.chalk1); H.ring((8.55, 8.55, 21.45, 21.45), TOP - .05, TOP, .12, T.gold1)
    for q in ((3, 3.2, 7.4, 28.6), (22.6, 3.2, 27, 28.6), (8.8, 23, 21.2, 28.6), (8.8, 3.2, 21.2, 7.2)): H.ring(q, TOP - .05, TOP, .10, T.chalk1); H.ring((q[0] + .2, q[1] + .2, q[2] - .2, q[3] - .2), TOP - .025, TOP, .025, T.gold1)


def floor_(R, H, T):
    H.box(X0 - .1, -.3, Z0 - 1.2, X1 + 1.3, 0, Z1, None); G = Ground(H, (1.8, .8, 29.2, 32.6), TONES + ['milkstone', 'noir', 'silk', 'voile2', 'leaf_gold', 'gold', 'pearl']); on = G.on; X, Z = G.X, G.Z; every = on(-99, -99, 99, 99); G.slabs(every, 'milkstone', 40, 'voile2'); G.paint(on(1, 28.05, 29, 33), 'noir')
    way = on(14, 3, 16, 28) | on(3, 14, 29, 16) | on(14, 0, 17, 3) | on(26, 13.9, 30, 17.1); G.paint(way, 'noir'); q = (7.9, 7.9 + 3.05, 22.1, 7.9 + 11.15)
    b = on(10.4, 10.4, 19.6, 19.6); G.paint(b, 'noir'); G.paint(on(10.5, 10.5, 19.5, 19.5), 'leaf_gold'); G.paint(on(10.6, 10.6, 19.4, 19.4), 'noir'); G.paint(on(10.95, 10.95, 19.05, 19.05), 'leaf_gold'); c = on(11, 11, 19, 19); G.paint(c, 'noir'); G.paint(c & ((np.floor(X) + np.floor(Z)) % 2 == 0), 'milkstone')
    e = np.minimum.reduce([X - 14, 16 - X]); G.paint(on(14, 3, 16, 28) & ~on(10.4, 10.4, 19.6, 19.6) & (e > .10) & (e < .15), 'leaf_gold'); e = np.minimum.reduce([Z - 14, 16 - Z]); G.paint(on(3, 14, 29, 16) & ~on(10.4, 10.4, 19.6, 19.6) & (e > .10) & (e < .15), 'leaf_gold')
    for x, z, w, d in ((6.4, 5.6, 6.4, 4.4), (23.4, 22.6, 6.6, 4.4), (10.9, 23.7, 5.4, 4.2)):      # carpets: silk, a thread of gold that coils and never ends
        m = on(x - w / 2, z - d / 2, x + w / 2, z + d / 2); a, c_ = X - x, Z - z; G.paint(m, 'silk'); f = np.sin(a * 4.4 + 2.2 * np.sin(c_ * 3.1 + x)) + np.sin(c_ * 4.8 + 2.0 * np.sin(a * 3.5)); G.paint(m & (f > .75), 'pearl'); G.paint(m & (f < -.85), 'pearl'); G.paint(m & (np.abs(np.abs(f) - .62) < .13), 'leaf_gold'); t = np.minimum(w / 2 - np.abs(a), d / 2 - np.abs(c_)); G.paint(m & (t < .30), 'pearl'); G.paint(m & (t > .12) & (t < .20), 'leaf_gold')
    with H.group('floor', mirror=1, cut=0): G.lay(T)


def hangings(R, H, T):
    H1 = TOP - .22; V, D = T.voile1, T.voile21
    for x, w in WINDOWS:
        for s in (-1, 1): drape(H, V, x + s * (w / 2 + .10), .02, H1, 2.33, .95 if w > 2 else .62, dark=D)
    for z in ARCHES:
        for s in (-1, 1): drape(H, V, 2.36, .02, H1, z + s * 1.62, .85, 'z', dark=D)
    for z in (9.2, 12.0, 18.6, 24.4): drape(H, V, 27.66, .02, H1, z, 1.5, 'z', dark=D)
    # in the middle of the hall, because walls felt obvious
    for i, (x, z) in enumerate(((10.0, 10.0), (10.0, 20.0), (20.0, 10.0), (20.0, 20.0))):
        with H.group(f'veil{i}', gives=1, cut=1): drape(H, V, x, .02, TOP - .02, z, 2.7, 'z', .21, .10, D, flare=2.35); H.box(x - .20, 1.50, z - .30, x + .20, 1.62, z + .30, T.gold1, 'full'); H.box(x - .10, TOP - .10, z - 1.45, x + .10, TOP - .02, z + 1.45, T.gold1)


def bar(R, H, T):
    """a counter of onyx with light in it; behind it bottles before a wall of leaf gold"""
    onyx = H.look([0xffd9a0, 0xf6c27c, 0xfff0d2, 0xe0a45c], veins(16, .06, 441, 6), rough=.12, glow=.95, vary=.03, coat=.6, grain=1); x0, x1 = 11.5, 19.5; H.box(x0 + .05, 0, 8.08, x1 - .05, 1.08, 8.60, T.noir1); w = H.wall(15.5, 0, 8.60, 0)
    for i in range(7): a = -156 + round(312 * i / 7); b = -156 + round(312 * (i + 1) / 7); w.cells(a + 2, 8, 0, b - 2, 40, 1, onyx); w.cells(a, 4, 0, a + 1, 43, 3, T.gold1)
    w.cells(-158, 0, 0, 158, 5, 1, T.gold1); w.cells(155, 4, 0, 156, 43, 3, T.gold1); H.box(x0 - .05, 1.08, 7.98, x1 + .05, 1.16, 8.86, T.snow1); H.box(x0 - .04, 1.055, 8.0, x1 + .04, 1.08, 8.84, T.gold1); H.box(x0 + .1, .20, 8.72, x1 - .1, .24, 8.76, T.gold1); [H.box(x, .20, 8.60, x + .04, .24, 8.74, T.gold1) for x in np.arange(x0 + .4, x1, 1.2)]
    H.box(x0 + .1, 0, 6.9, x1 - .1, .34, 8.08, T.noir)
    with H.group('back_bar', gives=1, cut=1):
        x0, x1 = 12.0, 19.0; H.box(x0, 0, 6.40, x1, 3.62, 6.56, T.chalk1); H.box(x0, 0, 6.56, x1, 1.28, 6.92, T.snow1); H.box(x0, 1.28, 6.54, x1, 1.32, 6.94, T.noir1); f = H.wall(15.5, 0, 6.56, 0); f.cells(-140, 53, 0, 140, 112, 1, T.leaf_gold1); f.frame(-140, 52, 140, 114, 2, 12, T.snow1); [f.cells(u - 1, 53, 0, u + 1, 112, 12, T.snow1) for u in (-70, 0, 70)]; [f.cells(-138, v, 0, 138, v + 2, 11, T.snow1) for v in (72, 91)]; [f.cells(-138, v - 1, 10, 138, v, 11, T.n_warm1) for v in (72, 91, 112)]
        f.cells(-140, 114, 0, 140, 140, 6, T.noir1); f.frame(-141, 114, 141, 141, 1, 7, T.gold1); b = H.wall(15.5, 0, 6.40, 180); b.cells(-140, 0, 0, 140, 8, 1, T.milkstone1); b.cells(-140, 140, 0, 140, 142, 1, T.gold1); [b.frame(-136 + 92 * k, 16, -48 + 92 * k, 134, 1, 1, T.gold1) for k in range(3)]
    words(R, 'Delano', 15.5, 3.0, 6.56 + .154, size=.42, depth=.014, mat='glow_letters', side=False, res=3, cut=0, gives='back_bar')
    g = np.random.default_rng(3)
    for y in (1.32, 1.85, 2.325):
        for x in np.arange(x0 + .18, x1 - .1, .145):
            if min(abs(x - c) for c in (12, 13.75, 15.5, 17.25, 19)) < .07: continue
            n = f'bottle_{int(g.integers(1, 6))}'; R.thing(n, gives='back_bar', mirror=0); R.put(n, float(x), 6.72, float(g.uniform(0, 360)), .92, y)


def stair(R, H, T):
    """down to the baths: a stair in the floor behind a white rail"""
    H.box(14, -2.1, 28.2, 17, 0, 31.7, None)
    for k in range(9): H.box(14, -2.1, 28.2 + .30 * k, 17, -.18 * (k + 1), 28.5 + .30 * k, T.milkstone1); H.box(14, -.18 * (k + 1) - .025, 28.2 + .30 * k, 17, -.18 * (k + 1), 28.225 + .30 * k, T.gold1)
    H.box(14, -2.1, 30.9, 17, -1.75, 31.7, T.milkstone1); H.box(14.4, -1.75, 31.62, 16.6, -.1, 31.7, T.cooltile1)
    for x in (13.88, 17.0): H.box(x, 0, 28.2, x + .12, .86, 31.8, T.snow1); H.box(x - .02, .86, 28.18, x + .14, .92, 31.82, T.gold1)
    H.box(13.88, 0, 31.7, 17.12, .86, 31.82, T.snow1); H.box(13.86, .86, 31.68, 17.14, .92, 31.84, T.gold1); words(R, 'Bathhouse Spa', 15.5, .004, 27.35, size=.30, depth=.006, mat='glow_letters', side=False, res=3, top=True) if 0 else None
    roundwords(R, 'BATHHOUSE SPA', 15.5, 21.6, 6.05, .30, 180, step=2.9, mat='glow_letters')
    for a, b in ((2.0, 13.88), (17.12, 28.0)): H.box(a, 0, 28.15, b, .34, 28.75, T.milkstone1); H.box(a, .34, 28.12, b, .38, 28.78, T.snow1); H.box(a, .30, 28.13, b, .325, 28.15, T.gold1)


def things(R, H, T):
    put = putter(R); put('calm_throne', (4.2, 11, 62, 1.9), (4.2, 18.4, 118, 1.9), (3.8, 6, 80), (9, 6, -80), (22.8, 7.2, 130), (26, 7.2, -130), crisp=1); put('calm_sofa', (6.4, 7.3, 180, 1.03), (10.9, 25.6, 180, .84)); put('coffee_table_round', (6.4, 5.6), (24.4, 6.0)); put('calm_hearth', (6.4, 2.66), crisp=1); put('calm_curio', (24.4, 2.62), crisp=1); put('calm_apple', (6, 14.7, 200), crisp=1)
    men = dict(K='calm_king', R='calm_rook', N='calm_knight', B='calm_bishop', P='calm_pawn')
    for n in men.values(): R.thing(n, crisp=1); R.thing(n + '_slate', n, False, tint=lin(SLATE)[:3], crisp=1)
    for k, x, z in (('K', 17, 11), ('R', 11, 11), ('N', 12, 12), ('B', 18, 12), ('P', 13, 13), ('P', 17, 13), ('P', 11, 13)): R.put(men[k] + '_slate', x + .5, z + .5, 0 if k != 'N' else 30, 1, 0)
    for k, x, z in (('K', 12, 18), ('R', 18, 18), ('P', 13, 17), ('P', 11, 16), ('N', 17, 17), ('P', 18, 16), ('B', 13, 18)): R.put(men[k], x + .5, z + .5, 180 if k != 'N' else 205, 1, 0)
    R.thing('stool_white', 'bar_stool', False, tint=[2.6, 3.6, 4.4]); [R.put('stool_white', x, 9.55, 180, 1, 0) for x in (12.2, 13.5, 14.8, 16.2, 17.5, 18.8)]; put('giant_lamp', (7.6, 11.3, 0, 1.4), (21.6, 3.6), (27.1, 26.2)); put('calm_daybed', (24.4, 11.4), (5, 24)); put('calm_candles', (3.9, 3.6), (9, 3.6), (7.5, 23.3), (13, 21.4), (18, 22.4)); put('calm_table', (23.4, 22.6), crisp=1)
    R.thing('chair_white', 'dining_chair', False, tint=[1.55, 1.75, 2.1]); [R.put('chair_white', 23.4 + d, 22.6 + s * .86, 180 if s > 0 else 0, 1, 0) for d in (-1.8, -.6, .6, 1.8) for s in (-1, 1)]
    put('calm_piano', (10.80, 22.75, -104), crisp=1)
    for i, (x, z) in enumerate(((24.4, 7.4), (26.4, 13), (22.4, 10.2), (21.6, 26.9), (8.6, 26.9), (13.2, 26.2), (17.8, 26.2))): block(H, T, (x - .17, z - .17, x + .17, z + .17), [(0, .05, .05, T.gold1), (.05, .70, 0, T.snow1), (.70, .74, .03, T.gold1)]); R.thing('orchid_bowl'); R.put('orchid_bowl', x, z, 50 * i, 1.35, .74)
    for i, x in enumerate((3.6, 6.2, 8.8, 11.6, 19.4, 22.2, 24.8, 27.0)): R.put('orchid_bowl', x, 28.45, 77 * i, 1.0, .38)
    put('painting_2', (27.93, 6.0, -90, 1.2, 1.9)); put('painting_3', (27.93, 21.6, -90, 1.2, 1.9)); put('mirror_round', (6.4, 2.12, 0, 1.4, 2.5)); put('painting_1', (2.08, 11.2, 90, 1.0, 2.2), (2.08, 25.4, 90, 1.1, 1.9)); put('champagne_tower', (18.6, 8.35, 0, .55, 1.16), mirror=0)


def lights(R):
    L = lambda x, y, z, to, p, size=(1, 1), c=WARM, layer='always': R.lamp('area', layer, at=(x, y, z), to=to, power=p * (.50 if layer == 'lamp_day' else .40), size=size, color=c); S = lambda x, y, z, to, p, a=70, c=WARM, layer='always': R.lamp('spot', layer, at=(x, y, z), to=to, power=p * .40, angle=a, blend=.9, radius=.08, color=c)
    # the day: arches in the west that lie across the floor, windows in the north
    for z in ARCHES: L(1.62, 2.0, z, (-1, 0, 0), 30, (1.9, 3.2), DAY, 'lamp_day'); L(2.15, 2.0, z, (1, -.20, 0), 130, (2.0, 3.4), DAY, 'lamp_day'); R.lamp('spot', 'lamp_day', at=(2.1, 3.7, z), to=(1, -.62, .12), power=340, angle=46, blend=.25, radius=.03, color=SUN); L(1.62, 2.0, z, (-1, 0, 0), 7, (1.9, 3.2), (1, .82, .60))
    for x, w in WINDOWS: L(x, 2.2, 2.12, (0, -.25, 1), 62 * w / 2, (w * .85, 3.2), DAY, 'lamp_day')
    # leaf gold over the board, small lamps in the ceiling
    for p, to, size in (((15, 5.28, 9.0), (0, .8, .5), (11, .2)), ((15, 5.28, 21.0), (0, .8, -.5), (11, .2)), ((9.0, 5.28, 15), (.5, .8, 0), (.2, 11)), ((21.0, 5.28, 15), (-.5, .8, 0), (.2, 11))): L(*p, to, 120, size, GOLDEN if 0 else (1, .84, .58))
    for x in (12, 15, 18): [S(x, 5.45, z, (0, -1, -.10), 62, 70, GLOW) for z in (12.4, 15.4, 18.4)]
    for x, z, p in ((6.4, 6.6, 70), (4.6, 12.4, 74), (6, 16.4, 80), (4.6, 19.6, 74), (5, 25.4, 66), (11, 25.2, 80), (15.5, 25.6, 60), (23.4, 24.4, 95), (24.4, 13.2, 74), (24.4, 7.6, 74), (15.5, 4.6, 48), (21.6, 18, 44), (26.4, 16.4, 50), (9, 21, 36), (18.6, 23.6, 50)): S(x, 5.1, z, (0, -1, -.28), p, 62, GLOW)
    S(6, 5.0, 17.4, (0, -.95, -.80), 90, 34, (1, .95, .86)); L(15.5, 3.6, 10.6, (0, -.7, -1), 16, (6, .4), GLOW); L(15.5, 1.02, 8.72, (0, -.5, 1), 7, (7.6, .1), (1, .72, .36)); [L(x, y, 6.86, (0, .3, -1), 2.4, (1.8, .05), (1, .74, .42)) for x in (12.5, 14.5, 16.5, 18.5) for y in (1.75, 2.24, 2.76)]; L(15.5, 2.9, 7.6, (0, -1, .1), 14, (7, .4), GLOW)
    for x, z, y, p in ((7.6, 11.3, 2.9, 38), (21.6, 3.6, 2.1, 20), (27.1, 26.2, 2.1, 20)): R.lamp('point', 'always', at=(x, y, z + .72), power=p * .5, radius=.25, color=WARM); S(x, y - .1, z, (0, -1, .02), p, 120, WARM)
    for x, z in ((3.9, 3.6), (9, 3.6), (7.5, 23.3), (13, 21.4), (18, 22.4)): R.lamp('point', 'always', at=(x, 1.05, z), power=6, radius=.10, color=(1, .64, .32))
    L(6.4, .75, 2.95, (0, -.1, 1), 9, (1.5, .4), (1, .62, .28)); S(24.4, 4.9, 5.2, (0, -.95, -1), 60, 50, GLOW); [S(x, 5.0, 4.2, (0, -1, -.75), 30, 50, GLOW) for x in (6.4, 15.5)]
    for x, z, to in ((28.6, 15.5, (-1, -.8, 0)), (15.5, 1.4, (0, -.8, 1))): L(x, 2.65, z, to, 24, (.9, .9), GLOW)
    L(15.5, .6, 31.4, (0, -1, -.3), 22, (2.4, .4), (.45, .92, 1)); L(15, 4.8, 32.0, (0, -.5, -1), 60, (20, .8), (1, .96, .90)); [S(27.0, 5.0, z, (.55, -1, 0), 26, 50, GLOW) for z in (6.0, 21.6)]
