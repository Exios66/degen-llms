"""The shopping bridge between the houses in cubes: a barrel vault of sunk panels with a strip of sky along its crown, a fan of glass over the north door, four shop fronts and two pavilions full of goods, moving stairs,
a canal with its bridge and lotus fountain, a cafe terrace, booths, a great handbag. The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import masonry
from cubes_shops import *
from cubes_boulevard import layers as hours_

X0, X1, Z0, Z1 = 2, 28, 2, 28; FLAT = 4.6; CX = 15.5; HALF = 5.0; RISE = 2.55; TOP = FLAT + RISE; BAYS = 10; ENDZ = 27.8
RIBS = (6.65, 11.10, 14.90, 18.6, 22.4, 26.4); FLOOR = ['f_cream', 'f_rose', 'f_gold', 'f_plum', 'f_green', 'f_ink', 'f_tan', 'f_white', 'f_teal']


def build(R):
    import shapes; shapes.letters.simple = .26
    R.world = dict(place='mandalay_place', bearing=27, gain=1.15, low=dict(day_gold=(280, 16, .85), day_dawn=(82, 13, .5)), fill=dict(day_noon=1.15, day_gold=1.2, day_dawn=1.2), portals=[((CX, TOP - .1, 15), (0, -1, 0), 5, 25), ((X0 - .3, 2.4, 13), (1, 0, 0), 3.2, 3.6), ((X1 + .3, 2.4, 13), (-1, 0, 0), 3.2, 3.6), ((CX, 4.6, 1.9), (0, 0, 1), 4, 2)])
    R.volume = (2.8, 2.6, 27.2, 27.4, 2.05, [.4, 1.3, 2.6, 4.2]); R.layers = {k: v for k, v in hours_().items() if k.startswith('day_')} | {'always': dict(spp=24), 'lamp_room': dict(spp=28, share=[[-6, .60], [3, .52], [12, .36], [30, .28]])}; R.look = 'day_noon+always+lamp_room'; R.cubes = True; R.even = True; R.cell = 60; R.chunk = 18.; R.coarse = dict(least={}, flat=(), twice=dict(ceiling=(3, None)), one=('', 'ceiling', 'vault_0', 'vault_1', 'vault_2', 'vault_3', 'vault_4', 'shop_gifts_goods', 'lottery', 'bagcheck'))
    R.extra['sunFrom'] = [.75, 1.0]; R.extra['materials'] = {**INKS, 'city_glass': dict(color=[.9, .95, .95], glass=True, metal=0, rough=.02, tint=.02, specular=.10)}; R.extra['grade'] = {'contrast': 1.22, 'sat': 1.08, 'bloom': .15}; R.extra['deep'] = [.5, 2.0]; R.extra['city'] = dict(place='mandalay_place', bearing=27, sharp=True, bright=2); R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}
    box_ = ((X0, 0, Z0), (X1, 5.6, Z1)); R.probes = [((15.5, 2.2, 21), *box_), ((15.5, 2.4, 8.6), *box_), ((7, 2.2, 13.2), *box_), ((23.6, 2.2, 14.4), *box_)]
    R.camera = dict(roof=FLAT - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['casino_floor_south', 'sky_bridge']; R.seats = []; R.keep = ['payoutGondola:live:0.03:0.05', 'lotusFountain:live:0.03:0.06', 'lottoGlobe:live:0.03:0.06', 'impulseFlight:live:0', 'escalator:live:0.05:0.1', 'saleBin:live:0.03:0.05', 'contestedSweater:live:0.03']
    R.views = dict(game=((15.5, 2.9, 27.4), (15.5, 2.0, 18), 46), south=((15.5, 2.9, 27.9), (15.5, 2.0, 21), 46), north=((15.5, 2.9, 15.6), (15.5, 2.3, 5), 50), west=((9.5, 2.9, 18), (6.4, 1.9, 8), 46), nw=((8, 2.7, 10.4), (6.6, 1.9, 2), 52), east=((22, 2.9, 18), (24.4, 1.9, 8), 46), ne=((23, 2.7, 10.4), (24, 1.9, 2), 52), lottery=((8.5, 2.9, 23.6), (5.6, 1.6, 15), 46), cafe=((8.6, 2.9, 31), (6, 1.4, 22), 46), bag=((21.8, 2.9, 30.4), (23.6, 1.5, 21), 46), up=((15.5, 1.7, 22), (15.5, 6.4, 10), 66), plan=((15, 27, 15.1), (15, 0, 15), 60), window=((9, 2.4, 14.5), (2, 2.3, 12.6), 50))
    H = R.hall = masonry.Hall((.8, -.65, 0), (29.2, TOP + .55, 29.6)); H.seeds = [(CX, 2, 26)]; T = shops(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); ground(R, H, T); water(R, H, T); north(R, H, T); sides(R, H, T); west(R, H, T); east(R, H, T); lights(R, H, T); plants(R, H, T)


def shell(R, H, T):
    H.box(X0 - .1, 0, Z0 - .1, X1 + .1, FLAT + .1, Z1 + .1, T.ashlar); H.box(X0, 0, Z0, X1, FLAT, Z1, None); H.box(CX - HALF, FLAT, Z0, CX + HALF, FLAT + .1, Z1, None)
    vault(R, H, T, CX, HALF, FLAT, RISE, Z0, Z1, BAYS)
    ell = lambda k: (lambda X, Y, Z: np.hypot((X - CX) / (HALF * k), (Y - FLAT) / (RISE * k)) < 1)
    H.shape_(CX - HALF, FLAT, Z0 - .1, CX + HALF, TOP, Z0, T.ashlar, ell(1.0))
    with H.group('front', cut=1): H.shape_(CX - HALF, FLAT, Z1, CX + HALF, TOP, Z1 + .1, T.ashlar, ell(1.0))
    # the beams along the vault, on them a band with a wave of leaves; coffers over both aisles
    for s in (-1, 1):
        a, b = sorted((CX + s * HALF, CX + s * (HALF + .45)))
        with H.group('ceiling', cut=0):
            H.box(a, 4.15, Z0, b, FLAT + .05, Z1, T.trimstone); H.box(a - .025, 4.20, Z0, b + .025, 4.225, Z1, T.gold1); H.box(a - .05, 4.45, Z0, b + .05, 4.55, Z1, T.trimstone1); w = H.wall(a if s > 0 else b, 0, CX, -90 if s > 0 else 90); n = q_(13.0); w.band(dentils(T.trimstone1, 3, 3, 3, 3), -n, n, q_(4.45) - 3, 0)
            c, d = (X0, a) if s < 0 else (b, X1); aisle(R, H, T, c, d)
    for k, (w, L) in H.walls((X0, Z0, X1, Z1)).items():
        n = q_(L)
        if k in 'we':
            w.cells(0, 0, 0, n, 8, 2, T.f_green1); w.cells(0, 8, 0, n, 9, 3, T.gold1); w.cells(0, 36, 0, n, 39, 2, T.trimstone1); w.cells(0, 38, 2, n, 39, 3, T.gold1); w.cells(0, q_(4.0), 0, n, q_(4.0) + 1, 2, T.gold1); w.cells(0, q_(FLAT) - 8, 0, n, q_(FLAT), 4, T.trimstone1); w.cells(0, q_(FLAT) - 3, 0, n, q_(FLAT), 8, T.trimstone1)
        if k == 's': w.cells(0, 0, -1, n, 8, 0, T.f_green1); w.cells(0, 8, -1, n, 9, 0, T.gold1); w.cells(0, 38, -1, n, 39, 0, T.gold1)
    # south: the way to the casino
    H.box(13.9, 0, Z1, 17.1, 3.0, 29.5, T.ashlar); H.box(14, 0, Z1 - .1, 17, 2.9, 29.5, None); H.box(14, 2.9, Z1, 17, 3.0, 29.5, T.trimstone)
    lintel(R, X0, X1, FLAT, ENDZ - .27, 3.2)


def aisle(R, H, T, x0, x1):
    """a flat ceiling with sunk squares between ribs of stone, a rosette or a sunk lamp in each"""
    W, G, B = T.trimstone1, T.line1, T.vaultblue; H.box(x0, FLAT, Z0, x1, FLAT + .05, Z1, T.trimstone); nx = round((x1 - x0) / 1.7); nz = 15
    for i in range(nx):
        for k in range(nz):
            a, b = s5(x0 + (x1 - x0) * i / nx) + .15, s5(x0 + (x1 - x0) * (i + 1) / nx) - .15; c, d = s5(Z0 + 26 * k / nz) + .15, s5(Z0 + 26 * (k + 1) / nz) - .15; H.box(a, FLAT, c, b, FLAT + .30, d, W); H.box(a, FLAT + .25, c, b, FLAT + .30, d, B); H.box(a, FLAT - .05, c, b, FLAT + .10, d, None); H.box(a + .10, FLAT + .10, c + .10, b - .10, FLAT + .25, d - .10, None); H.ring((a, c, b, d), FLAT + .05, FLAT + .075, -.0, G, .025); H.ring((a + .10, c + .10, b - .10, d - .10), FLAT + .20, FLAT + .225, .0, G, .025); x, z = s5((a + b) / 2), s5((c + d) / 2)
            if (i + k) % 2: lamp(H, T, x, FLAT + .25, z); R.lamp('spot', 'lamp_room', at=(x, FLAT + .20, z), to=(0, -1, 0), power=11, angle=84, blend=.9, radius=.05, color=WARM)
            else: H.shape_(x - .3, FLAT + .20, z - .3, x + .3, FLAT + .25, z + .3, G, lambda X, Y, Z: np.hypot(X - x, Z - z) < .17 + .06 * np.cos(8 * np.arctan2(X - x, Z - z))); H.shape_(x - .3, FLAT + .175, z - .3, x + .3, FLAT + .20, z + .3, W, lambda X, Y, Z: np.hypot(X - x, Z - z) < .075)


def ground(R, H, T):
    H.box(X0 - .3, -.65, 0, X1 + .3, 0, 29.6, T.black); G = Ground(H, (X0 - .3, .3, X1 + .3, 29.6), FLOOR); X, Z, on = G.X, G.Z, G.on; every = on(-9, -9, 99, 99); nave = on(10.8, 4.8, 20.2, 27.0); i, j = G.i, G.j
    # aisles: cream slabs set as squares on their corner, rose diamonds with a gold heart where they meet
    G.paint(every, 'f_cream'); P = 32; a, b = np.mod(i + j, P), np.mod(i - j, P); G.paint((a == 0) | (b == 0), 'f_tan'); u, v = np.mod(i - 6, P), np.mod(j - 12, P); d = np.abs(u - P / 2) + np.abs(v - P / 2); G.paint(d < 6, 'f_tan'); G.paint(d < 5, 'f_rose'); G.paint(d < 2, 'f_gold')
    # nave: dark marble with a border of lozenges, stars of gold
    e = G.edge((10.8, 4.8, 20.2, 27.0), [(0, 1, 'f_gold'), (1, 9, 'f_plum'), (9, 10, 'f_gold'), (10, 999, 'f_ink')]); m = nave & (e >= 1) & (e < 9); along = np.where(np.minimum(X - 10.8, 20.2 - X) < np.minimum(Z - 4.8, 27.0 - Z), Z - 4.8, X - 10.8) / .05; t = np.abs(np.mod(along, 14) - 6.5) + np.abs(e - 4.5) * 1.25; G.paint(m & (t < 6), 'f_gold'); G.paint(m & (t < 5), 'f_cream'); G.paint(m & (t < 2.6), 'f_teal'); inn = nave & (e >= 14); u, v = np.mod(i + 2, 24) - 11.5, np.mod(j + 5, 24) - 11.5; s = np.abs(u) * np.abs(v); G.paint(inn & (s < 2.6) & (np.abs(u) + np.abs(v) < 5.5), 'f_gold'); u2, v2 = np.mod(i + 14, 24) - 11.5, np.mod(j + 17, 24) - 11.5; G.paint(inn & (np.abs(u2) + np.abs(v2) < 2.2), 'f_rose')
    # the bridge over the canal: a runner of waves
    r = on(13.0, 15.0, 18.0, 17.0); G.paint(r, 'f_cream'); e2 = np.minimum(Z - 15.0, 17.0 - Z); G.paint(r & (e2 < .30), 'f_gold'); G.paint(r & (e2 < .25), 'f_teal'); y = np.mod(Z - 15 + .13 * np.sin(2 * np.pi * (X - 13) / 1.25), .55); G.paint(r & (e2 > .30) & (y < .20), 'f_teal'); G.paint(r & (e2 > .30) & (y >= .20) & (y < .27), 'f_gold')
    # a square before each door
    for q in ((14, 1.0, 17, 4.6), (14, 27.2, 17, 29.6)): m = on(*q); f = np.minimum(np.minimum(X - q[0], q[2] - X), np.minimum(Z - q[1], q[3] - Z)); G.paint(m, 'f_plum'); G.paint(m & (f > .10) & (f < .15), 'f_gold'); w_ = np.abs(X - 15.5) / .55 + np.abs(np.mod(Z - q[1], 1.2) - .6) / .55; G.paint(m & (f > .2) & (w_ < 1), 'f_gold'); G.paint(m & (f > .2) & (w_ < .82), 'f_rose'); G.paint(m & (f > .2) & (w_ < .4), 'f_cream')
    # the rose of the winds, west
    r_ = np.hypot(X - 7.6, Z - 13.1); a = np.arctan2(X - 7.6, -(Z - 13.1)); [G.paint(r_ < k, c) for k, c in ((1.75, 'f_gold'), (1.70, 'f_plum'), (1.18, 'f_gold'), (1.13, 'f_white'))]
    for n, k, c1, c2, o in ((8, .80, 'f_teal', 'f_green', math.pi / 4 / 2 * 0 + math.pi / 4), (4, 1.10, 'f_rose', 'f_plum', 0)):
        p = 2 * math.pi / 4; t = np.mod(a - o + p / 2, p) - p / 2; lim = k * .28 / (np.abs(np.sin(np.abs(t))) + .28 * np.cos(t) + 1e-6); G.paint((r_ < lim) & (t >= 0), c1); G.paint((r_ < lim) & (t < 0), c2)
    G.paint(r_ < .16, 'f_gold')
    # terrace: a chequer of green and cream in a gold line
    q = (2.6, 20.8, 9.2, 26.4); m = on(*q); c = (np.floor((X - q[0]) / .40) + np.floor((Z - q[1]) / .40)) % 2; G.paint(m, 'f_white'); G.paint(m & (c == 0), 'f_green'); G.edge(q, [(0, 1, 'f_gold'), (1, 4, 'f_green'), (4, 5, 'f_gold')])
    with H.group('floor', mirror=.55, cut=0, light=4): G.lay(T)
    roundwords(R, 'MANDALAY PLACE', 7.6, 13.1, 1.35, .24, 0, top=True, step=13.5, mat='brass'); roundwords(R, 'LAS VEGAS', 7.6, 13.1, 1.35, .24, 180, step=13.5, mat='brass')


def water(R, H, T):
    canal(R, H, T, (13.05, 10.05, 17.95, 14.95)); canal(R, H, T, (13.05, 17.05, 17.95, 24.95)); fountain(R, H, T, 15.5, 12.5); [bridgerail(R, H, T, 13.0, 18.0, z, f'rail_{int(z)}') for z in (15.1, 16.9)]
    for i, (x, z) in enumerate(((13.42, 17.75), (17.58, 17.75), (13.42, 20.9), (17.58, 20.9), (13.42, 24.4), (17.58, 24.4), (13.42, 10.45), (17.58, 10.45))): moor(H, T, x, z, ('red', 'teal')[(i >> 1) % 2], f'pole_{i}'); R.lamp('point', 'lamp_room', at=(x, 1.48, z), power=.5, radius=.10, color=WARM)


def north(R, H, T):
    for name, x0, x1, kind in (('Comp & Circumstance', 2.1, 6.05, 'gowns'), ('Sunk Cost Jewelers', 6.05, 10.05, 'jewels'), ('Bottega Vendetta', 19.95, 23.95, 'bags'), ('Tilt Athletic', 23.95, 27.9, 'shoes')): storefront(R, H, T, name, x0, x1, 3.10, kind, size=.27 if len(name) > 16 else .30)
    movingstairs(R, H, T, 12.3, 'Level 2', True, 'stairs_w'); movingstairs(R, H, T, 18.7, 'Level 2', False, 'stairs_e')
    # the door to the bridge: a portal of stone, a hall of glass behind it, over it the board and the fan
    H.box(13.55, 0, 1.9, 17.45, 3.42, 2.10, T.trimstone1); H.box(14.0, 0, .3, 17.0, 2.65, 2.2, None); w = H.wall(CX, 0, 2.10, 0)
    for s in (-1, 1): a, b = sorted((s * 60, s * 76)); w.cells(a, 0, 0, b, 6, 3, T.f_green1); w.cells(a + 1, 6, 0, b - 1, 104, 2, T.trimstone1); w.frame(a + 3, 12, b - 3, 98, 1, 1, T.gold1, 2); w.cells(a, 104, 0, b, 108, 4, T.trimstone1); w.cells(a, 103, 0, b, 104, 3, T.gold1)
    w.cells(-78, 108, 0, 78, 134, 2, T.nightpaint1); w.frame(-79, 107, 79, 135, 2, 4, T.gold1); w.cells(-60, 105, 0, 60, 107, 3, T.gold1); words(R, 'The Shoppes at Mandalay Place', CX, 3.025 - .27 * .36, 2.15 + .004, size=.27, depth=.03, mat='glow_letters', res=3)
    H.box(13.9, 0, .2, 14.0, 2.65, 1.9, T.trimstone); H.box(17.0, 0, .2, 17.1, 2.65, 1.9, T.trimstone); H.box(13.9, 2.65, .2, 17.1, 2.75, 1.9, T.trimstone1); b = H.wall(CX, 0, .30, 0); b.cells(-60, 0, 0, 60, 5, 2, T.trimstone1); [b.cells(u - 1, 5, 0, u + 1, 106, 2, T.verdigris1) for u in (-58, -30, 0, 30, 58)]; b.cells(-60, 82, 0, 60, 84, 2, T.verdigris1); R.add('city_glass', quad((14, .1, .32), (17, .1, .32), (17, 2.65, .32), (14, 2.65, .32)), dens=0); H.box(14.0, .1, 0, 17.0, 2.65, .30, None, 'rock')
    lunette(R, H, T, CX, 3.75, 2.05, 2.0, 1.95); R.lamp('area', at=(CX, 2.6, 1.1), to=(0, -1, .3), power=12, size=(2.4, .8), color=SOFT)


def sides(R, H, T):
    archpane(R, H, T, X0, 13.0, 90, 3.2, .75, 2.70); archpane(R, H, T, X1, 13.0, -90, 3.2, .75, 2.70)
    for z in RIBS:
        for x, r in ((X0, 90), (X1, -90)):
            w = H.wall(x, 0, z, r); w.cells(-9, 0, 0, 9, 9, 7, T.f_green1); w.cells(-8, 9, 0, 8, 11, 6, T.gold1); w.cells(-7, 11, 0, 7, q_(3.75), 5, T.trimstone1); w.frame(-5, 16, 5, 140, 1, 1, T.gold1, 5); [w.cells(-7 - k, 150 + 3 * k, 0, 7 + k, 153 + 3 * k, 6 + 2 * k, T.trimstone1) for k in range(4)]; w.cells(-8, 149, 0, 8, 150, 7, T.gold1); s = 1 if r == 90 else -1
            a, b = sorted((X0 if s > 0 else X1, CX - s * (HALF + .45))); H.box(a, 4.35, z - .15, b, FLAT + .05, z + .15, T.trimstone); H.box(a, 4.325, z - .125, b, 4.35, z + .125, T.gold1)      # a rib over the aisle
            lantern(R, H, T, x + s * .55, 3.0, z, 4.33, f'wall_{"we"[r < 0]}{int(z)}', 3.0, .8); H.box(*((x, 3.62, z - .025, x + .55, 3.67, z + .025) if s > 0 else (x - .55, 3.62, z - .025, x, 3.67, z + .025)), T.gold1)
    for x in (CX - HALF - .225, CX + HALF + .225):
        for z in (9.2, 14.0, 19.6, 24.4): lantern(R, H, T, x, 3.25, z, 4.15, f'lan_{int(x)}_{int(z)}', 6.5, 1.0)


def west(R, H, T):
    cornershop(R, H, T, 'Undertow Surf Co.', (2.05, 7.0, 6.45, 11.0), 1, 'surf')
    w, n = booth(R, H, T, 4.7, 16.6, 5.0, 2.8, 'Mandalay Mega', 'c_red1', 'lottery')
    with H.group('lottery', cut=1, gives=1):      # numbers on the wall, tickets, pencils
        C = [T.c_yellow1, T.c_blue1, T.c_red1, T.c_green1, T.c_orange1, T.c_violet1]; w.cells(-n + 6, 40, 0, n - 6, 92, 1, T.c_navy1); w.frame(-n + 5, 39, n - 5, 93, 1, 2, T.gold1); U, V = np.meshgrid(np.arange(11) - 5, np.arange(11) - 5, indexing='ij')
        for i in range(13):
            for j in range(3): masked(w, np.hypot(U, V) < 5.2, -n + 12 + i * 13, 44 + j * 16, 1, 3, C[(i * 5 + j * 2) % 6]); masked(w, np.hypot(U, V) < 2.6, -n + 12 + i * 13, 44 + j * 16, 3, 4, T.c_white1)
        for x, c in ((2.9, 'yellow'), (3.4, 'aqua'), (6.2, 'rose')): H.box(x - .16, 1.05, 17.55, x + .16, 1.35, 17.75, G_(T, c)); H.box(x - .13, 1.10, 17.75, x + .13, 1.32, 17.775, T.paper1)
        H.box(5.2, 1.05, 17.5, 5.6, 1.10, 17.8, T.c_black1); H.box(5.22, 1.10, 17.52, 5.58, 1.40, 17.56, T.c_black1)
    # the globe of the draw: its foot and hoops; the balls are the game's
    x, z = 8.3, 16.9
    with H.group('globe', cut=1, gives=1): turned(H, x, 0, z, [(0, .06, .45, T.c_black1), (.06, .10, .43, T.gold1), (.10, .16, (.44, .30), T.c_red1), (.16, .62, (.30, .26), T.c_red1), (.62, .76, (.26, .38), T.c_red1), (.76, .82, .40, T.gold1)]); [H.shape_(x - .65, .8, z - .65, x + .65, 2.05, z + .65, T.gold1, lambda X, Y, Z, k=k: (np.abs(np.sqrt((X - x) ** 2 + (Y - 1.4) ** 2 + (Z - z) ** 2) - .605) < .02) & ((np.abs(X - x) < .02) if k == 0 else (np.abs(Z - z) < .02) if k == 1 else (np.abs(Y - 1.4) < .02))) for k in range(3)]; turned(H, x, 1.98, z, [(0, .06, .14, T.gold1), (.06, .22, (.05, .03), T.gold1)]); f = H.wall(x, .16, z + .28, 0)
    # the cafe: a bar along the wall, shelves in a niche behind it, a case of pastry, the machine
    H.box(1.55, .9, 21.1, 2.0, 3.3, 24.9, T.c_green1); H.box(1.60, .95, 21.15, 2.1, 3.25, 24.85, None); w = H.wall(1.60, 0, 23.0, 90); n = 74
    for v in (54, 74): w.cells(-n, v - 2, 0, n, v, 12, T.walnut1); w.cells(-n + 1, v - 3, 9, n - 1, v - 2, 11, T.shelflit1); [art(w, ('mug', 'cup', 'mug', 'tower')[k % 4] if k % 5 else 'mug', -n + 8 + k * 11, v, 3, 9, tint(T, ('white', 'aqua', 'orange', 'green', 'yellow')[(k * 3 + v) % 5], 'white')) for k in range(14)]
    sea_board = H.wall(2.0, 0, 23.0, 90); sea_board.cells(-60, 104, 0, 60, 128, 4, T.nightpaint1); sea_board.frame(-61, 103, 61, 129, 1, 5, T.gold1); words(R, 'Grounds for Appeal', 2.0 + .104, 2.9 - .27 * .36, 23.0, 90, .27, .03, 'glow_letters', res=3)
    with H.group('cafebar', cut=1, gives=1):
        H.box(2.55, 0, 21, 3.05, .10, 25, T.black1); H.box(2.55, .10, 21, 3.05, 1.0, 25, T.c_green1); H.box(2.50, 1.0, 20.95, 3.15, 1.05, 25.05, T.f_white); H.box(2.55, .975, 21, 3.10, 1.0, 25, T.gold1); f = H.wall(3.05, 0, 23, 90); [f.panel(-80 + 32 * i + 2, 8, -80 + 32 * (i + 1) - 2, 36, [(1, 1, T.gold1), (2, 0, None), (1, 1, T.gold1)]) for i in range(5)]
        H.box(2.55, 1.05, 21.2, 3.05, 1.10, 22.5, T.gold1); H.box(2.60, 1.25, 21.25, 3.0, 1.275, 22.45, T.c_white1); H.box(2.55, 1.45, 21.2, 3.05, 1.50, 22.5, T.gold1); [H.box(x, 1.10, z, x + .025, 1.45, z + .025, T.gold1) for x in (2.55, 3.025) for z in (21.2, 22.475)]
        for i in range(8): H.shape_(2.7, 1.10, 21.30 + i * .145, 2.95, 1.20, 21.42 + i * .145, T.bread1, lambda X, Y, Z, i=i: np.hypot((X - 2.82) / .11, (Y - 1.10) / .09) < 1); H.box(2.72, 1.275, 21.30 + i * .145, 2.92, 1.35, 21.40 + i * .145, (T.c_rose1, T.c_brown1, T.c_yellow1, T.c_white1)[i % 4])
        H.box(2.60, 1.05, 23.3, 3.0, 1.15, 24.3, T.c_black1); H.box(2.60, 1.15, 23.3, 2.8, 1.55, 24.3, T.steelgrey1); H.box(2.60, 1.45, 23.3, 3.0, 1.65, 24.3, T.steelgrey1); H.box(2.60, 1.60, 23.3, 3.025, 1.625, 24.3, T.gold1); [H.box(2.86, 1.33, z, 2.94, 1.45, z + .08, T.c_black1) or H.box(2.82, 1.15, z, 2.92, 1.22, z + .10, T.c_white1) for z in (23.45, 23.75, 24.05)]; [H.box(2.65 + .12 * (i % 3), 1.65, 23.35 + .13 * i, 2.74 + .12 * (i % 3), 1.73, 23.44 + .13 * i, T.c_white1) for i in range(7)]; H.box(2.7, 1.05, 24.6, 2.9, 1.40, 24.8, T.c_orange1)
    R.lamp('area', at=(1.85, 3.2, 23), to=(.15, -1, 0), power=9, size=(.2, 3.4), color=WARM); R.lamp('area', at=(2.8, 1.42, 21.85), to=(0, -1, 0), power=.8, size=(.3, 1.1), color=SOFT)


def east(R, H, T):
    cornershop(R, H, T, 'Souvenir Regret', (23.55, 7.0, 27.95, 11.0), -1, 'gifts'); w, n = booth(R, H, T, 25.3, 16.6, 5.0, 2.8, 'Bag Check', 'c_teal1', 'bagcheck')
    with H.group('bagcheck', cut=1, gives=1):
        P = [('bag', 'red', 'plum'), ('tote', 'yellow', 'orange'), ('tote', 'aqua', 'white'), ('bag', 'tan', 'brown'), ('clutch', 'rose', 'violet'), ('tote', 'green', 'lime'), ('bag', 'navy', 'blue')]; m = 9; c = (2 * n - 12) // m
        for i in range(m):
            for j in range(3): u = -n + 6 + i * c; v = 36 + 20 * j; w.cells(u, v, 0, u + c, v + 20, 1, T.shelflit1 if (i + j) % 3 == 0 else T.c_white1); w.frame(u, v, u + c, v + 20, 1, 10, T.walnut1); k, a, b = P[(i * 3 + j * 2) % 7]; (i + j) % 7 != 3 and art(w, k, u + c // 2, v + 1, 2, 7, tint(T, a, b))
        for x, a, b in ((23.5, 'orange', 'yellow'), (26.9, 'violet', 'white')): art(H.wall(x, 1.05, 17.6, 0), 'tote', 0, 0, -3, 4, tint(T, a, b))
    # the bins of the sale: a chest, its board, a heap of folded wool
    g = np.random.default_rng(8)
    for i, (x, z, a, b, big) in enumerate(((23.4, 12.7, 'red', 'yellow', 'Everything must go'), (26.3, 13.5, 'blue', 'orange', 'Buy one, get one'))):
        with H.group(f'bin_{i}', cut=1, gives=1):
            H.box(x - .95, 0, z - .55, x + .95, .08, z + .55, T.black1); H.box(x - 1, .08, z - .6, x + 1, .62, z + .6, G_(T, a)); H.box(x - 1.025, .60, z - .625, x + 1.025, .66, z + .625, T.c_white1); H.box(x - .95, .5, z - .55, x + .95, .70, z + .55, T.c_brown1); f = H.wall(x, 0, z + .6, 0); f.cells(-37, 7, 0, 37, 21, 2, G_(T, b)); f.frame(-38, 6, 38, 22, 1, 3, T.c_white1); N = [n_ for n_ in GOODS if n_ not in ('black', 'grey', 'brown')]
            for k in range(70): r = math.sqrt(g.random()); t = g.uniform(0, 6.283); u, v = x + .80 * r * math.sin(t), z + .42 * r * math.cos(t); h = .66 + .34 * (1 - r) * g.uniform(.5, 1); c, d = (.15, .10) if k % 2 else (.10, .15); H.box(u - c, h, v - d, u + c, h + .075, v + d, G_(T, N[g.integers(len(N))]))
            [H.box(x + dx, .38, z + .625, x + dx + .22, .72, z + .65, G_(T, c)) for dx, c in ((.68, 'aqua'), (-.90, 'rose'))]
        words(R, big, x, .345 - .16 * .36, z + .6 + .054, size=.16, depth=.01, mat='enamel', c=0xfffaf0 if a == 'red' and False else 0x4a0a18, res=2, cut=0, gives=f'bin_{i}')
    # the living statue's plinth, its hat for coins
    x, z = 20.4, 18.4
    with H.group('plinth', cut=1, gives=1): turned(H, x, 0, z, [(0, .08, .50, T.trimstone1), (.08, .14, (.44, .40), T.gold1), (.14, .42, (.40, .38), T.trimstone1), (.42, .48, (.38, .46), T.gold1), (.48, .54, .47, T.trimstone1)]); turned(H, x + .1, 0, z + .72, [(0, .025, .24, T.c_black1), (.025, .18, .15, T.c_black1), (.12, .15, .155, T.c_red1), (.13, .20, .12, None), (.12, .145, .12, T.gold1)])
    # the great handbag: quilted gold, a flap of wine leather
    x, z = 22.9, 23.2
    with H.group('greatbag', cut=1, gives=1):
        turned(H, x, 0, z, [(0, .12, 1.10, T.nightpaint1), (.12, .16, 1.05, T.gold1)]); s = lambda Y: .92 - .10 * (Y - .16) / 1.6; Q = lambda X, Y, Z: (np.abs(X - x) < s(Y)) & (np.abs(Z - z) < .42 - .14 * (Y - .16) / 1.6); quilt = lambda X, Y: np.minimum(np.abs(np.mod(X - x + Y, .24) - .12), np.abs(np.mod(X - x - Y, .24) - .12)); H.shape_(x - 1, .16, z - .5, x + 1, 1.75, z + .5, T.leafgold1, Q); H.shape_(x - 1, .16, z - .5, x + 1, 1.75, z + .55, T.leafgold1, lambda X, Y, Z: (np.abs(X - x) < s(Y) - .02) & (np.abs(Z - z) < .445 - .14 * (Y - .16) / 1.6) & (quilt(X, Y) < .095))
        H.shape_(x - 1, .95, z + .1, x + 1, 1.80, z + .55, T.burgundy1, lambda X, Y, Z: (np.abs(X - x) < s(Y) + .01) & (Z - z < .50 - .14 * (Y - .16) / 1.6) & (Y > 1.05 + .30 * (np.abs(X - x) / .85) ** 2)); f = H.wall(x, 0, z + .425, 0); f.cells(-6, 38, 0, 6, 48, 4, T.gold1); f.cells(-4, 40, 4, 4, 46, 5, T.leafgold1)
        for d in (-.18, .18): H.shape_(x - .6, 1.6, z + d - .04, x + .6, 2.35, z + d + .04, T.burgundy1, lambda X, Y, Z: np.abs(np.hypot((X - x) * 1.05, Y - 1.72) - .48) < .045); [H.box(x + a * .46 - .06, 1.66, z + d - .06, x + a * .46 + .06, 1.76, z + d + .06, T.gold1) for a in (-1, 1)]
        g = np.random.default_rng(3); [H.box(x + a - .10, 1.72, z + b - .08, x + a + .10, 1.80 + c, z + b + .08, (T.c_white1, T.c_blush1)[k % 2]) for k, (a, b, c) in enumerate(zip(g.uniform(-.6, .6, 14), g.uniform(-.1, .1, 14), g.uniform(0, .12, 14)))]
    words(R, 'Mandalay', x, 1.36, z + .445, size=.30, depth=.012, mat='glow_letters', side=False, res=3, cut=0, gives='greatbag')


def lights(R, H, T):
    for z in np.arange(4.0, 27, 3.8):
        for s in (-1, 1): R.lamp('area', 'lamp_room', at=(CX + s * 4.75, 4.72, z), to=(-s * .35, 1, 0), power=11, size=(.15, 3.2), color=WARM)      # hidden behind the beams: they wash the vault
    for x in (6.4, 15.5, 24.6): R.lamp('area', 'lamp_room', at=(x, 4.3, 27.5), to=(0, -.45, -1), power=26, size=(7.0, .5), color=SOFT)
    for z in (6.5, 16.0, 24.0): R.lamp('spot', 'lamp_room', at=(CX - 3.0, 6.5, z), to=(.25, -1, 0), power=60, angle=75, blend=.9, radius=.12, color=WARM); R.lamp('spot', 'lamp_room', at=(CX + 3.0, 6.5, z), to=(-.25, -1, 0), power=60, angle=75, blend=.9, radius=.12, color=WARM)
    R.lamp('spot', 'always', at=(23.4, 4.4, 26.2), to=(-.12, -.8, -.9), power=70, angle=48, blend=.8, radius=.1, color=WARM); R.lamp('spot', 'always', at=(20.4, 4.4, 20.4), to=(0, -1, -.75), power=40, angle=34, blend=.7, radius=.08, color=WARM); R.lamp('spot', 'always', at=(8.3, 4.4, 18.6), to=(0, -1, -.6), power=30, angle=36, blend=.7, radius=.08, color=WARM)
    for x, z in ((23.4, 14.3), (26.3, 15.0)): R.lamp('spot', 'always', at=(x, 4.4, z), to=(0, -1, -.35), power=30, angle=50, blend=.8, radius=.08, color=SOFT)


def plants(R, H, T):
    put = putter(R)
    for i, (x, z, w, d) in enumerate(((9.6, 19.6, .6, 2.4), (22.6, 27.3, 2.4, .7))):
        q = (x - w / 2, z - d / 2, x + w / 2, z + d / 2)
        with H.group(f'trough_{i}', cut=1): H.box(q[0] + .05, 0, q[1] + .05, q[2] - .05, .05, q[3] - .05, T.black1); H.box(q[0], .05, q[1], q[2], .45, q[3], T.trimstone1); H.ring((q[0] - .025, q[1] - .025, q[2] + .025, q[3] + .025), .40, .425, .05, T.gold1); H.box(q[0] + .05, .38, q[1] + .05, q[2] - .05, .45, q[3] - .05, None); H.box(q[0] + .05, .33, q[1] + .05, q[2] - .05, .38, q[3] - .05, T.soil1); [w_.panel(3, 4, q_(L) - 3, 14, [(1, 1, T.gold1)]) for w_, L in H.faces(q).values()]
        put(('flowerbed_petunia', 'flowerbed_red')[i], *[(x, z + e, 90, .9, .34) if d > w else (x + e, z, 0, .9, .34) for e in (-.8, 0, .8)], mirror=0)
    for x, z in ((12.4, 9.4), (18.6, 9.4)): turned(H, x, 0, z, [(0, .06, .36, T.black1), (.06, .55, (.32, .43), T.c_plum1), (.30, .34, .42, T.gold1), (.55, .60, .46, T.gold1), (.50, .60, .38, None), (.44, .50, .38, T.soil1)])
    put('palm_fan_s', (12.4, 9.4, 20, .95, .48), (18.6, 9.4, 200, .95, .48))
    for x, z in ((12.55, 12.5), (18.45, 12.5)):
        with H.group(f'bench_{int(x)}', cut=1): [H.box(x - .24 + .10 * k, .40, z - .85, x - .24 + .10 * k + .075, .45, z + .85, T.teakslat1) for k in range(5)]; [H.box(x - .22, 0, z + s * .65 - .04, x + .22, .40, z + s * .65 + .04, T.gold1) or H.box(x - .17, .05, z + s * .65 - .04, x + .17, .35, z + s * .65 + .04, None) for s in (-1, 1)]
    put('cafe_table', (5.4, 22.2), (7.6, 23.4, 20), (5.0, 25.2, 40)); put('cafe_chair', (6.18, 22.2, -90), (4.62, 22.2, 90), (6.84, 23.2, 75), (8.34, 23.2, -75), (7.6, 24.2, 180), (5.78, 25.2, -90), (4.22, 25.2, 90))
    put('recliner', *[(27.2, z, -90) for z in (20.1, 21.5, 22.9)], tint=(.42, .24, .20)); put('arcade_upright', *[(27.15, z, -90) for z in (24.85, 25.9, 26.95)]); put('kiosk', (19.4, 26.2), cut=1); put('ice_cart', (10.2, 26.9), cut=1); put('stanchion', *[(20.95 + i, 4.5) for i in range(3)], lo=True); put('rope_140', *[(21.45 + i, 4.5, 0, 1 / 1.4, .9 * (1 - 1 / 1.4)) for i in range(2)], lo=True)
    put('potted_monstera', (2.6, 5.6), (27.4, 5.6))
