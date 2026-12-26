"""Skyfall in cubes: a low dark room at the top of the tower, glass on three sides over the whole boulevard. One long bend of blue lacquer with lit wood below it sweeps round the room, a bar with a low wall of bottles
one looks over, columns of dark bronze, navy sofas at candles, a chart of the sky in the floor. Outside the glass to both sides a terrace with fires. The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import carpets, masonry
from cubes_night import *
from cubes_hotel import lintel, wool, curtain

H_ = 4.8; X0, X1, Z0, Z1 = 4, 26, 8, 28; GLASS = 7.45; C_ = (15.5, 23.5); RI = 9.35; TOP = 4.50; LAMP = 'lamp_room'; DAYS = ('dawn', 'morning', 'noon', 'gold', 'dusk', 'night'); SIDE = 3.50; PIERS = (8.0, 10.65, 13.3, 15.95, 18.6, 21.25, 23.9, 26.55)


def build(R):
    R.volume = (4.6, 8.2, 25.4, 27.6, 1.9, [.4, 1.3, 2.6, 4.3]); R.world = dict(place='skyfall_lounge', bearing=17.8, gain=1.9, portals=[((15, 2.3, GLASS + .10), (0, 0, 1), 21.8, 3.9), ((X0 + .05, 1.9, 17.3), (1, 0, 0), 18.4, 3.2), ((X1 - .05, 1.9, 17.3), (-1, 0, 0), 18.4, 3.2)])
    R.layers = {'always': dict(spp=22), LAMP: dict(spp=24, share=[[-6, 1], [4, .8], [16, .5]]), **{'day_' + h: dict(spp=14, less=2) for h in DAYS}}; R.cubes = True; R.even = True; R.look = f'always+{LAMP}+day_night'; R.extra['materials'] = {k: dict(v) for k, v in MATS.items()} | {'city_glass': dict(color=[.9, .95, .95], glass=True, metal=0, rough=.02, tint=.03, specular=.35)}
    R.extra['grade'] = {'contrast': 1.22, 'sat': 1.10, 'bloom': .16}; R.extra['deep'] = [.5, 2.0]; R.white = (1.66, 1.70, 1.86); R.cell = 60; R.coarse = dict(least={}, flat=('rugs',)); R.extra['city'] = dict(place='skyfall_lounge', bearing=17.8, lens=1.12, dip=0.0, bright=2.2)
    box_ = ((X0, 0, GLASS), (X1, H_, Z1)); R.probes = [((15.5, 2.0, 20), *box_), ((15.5, 1.9, 11), *box_)]; R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['hotel_tower']; R.seats = []; R.keep = []
    R.views = dict(game=((15.5, 2.9, 27.8), (15.5, 2.0, 18.4), 46), door=((15.5, 2.9, 32.6), (15.5, 2.0, 23), 46), window=((13, 2.9, 16.4), (13, 2.0, 7), 46), piano=((8.2, 2.9, 21.4), (8.2, 2.0, 12), 46), tower=((22.6, 2.9, 21.4), (22.6, 2.0, 12), 46), west=((9.4, 2.9, 28.6), (9.0, 2.0, 19), 46), east=((21.6, 2.9, 28.6), (22, 2.0, 19), 46), bar=((15.5, 2.9, 23.6), (15.5, 2.0, 14), 46), plan=((15, 25, 17.6), (15, 0, 17.5), 60))
    H = R.hall = masonry.Hall((.4, -.2, 6.6), (29.6, 5.6, 30)); H.seeds = [(15.5, 1.5, 18.2)]; T = night(H, C_); H.fields[''] = {'cut': 0}
    shell(R, H, T); glazing(R, H, T); overhead(R, H, T); ground(R, H, T); bar(R, H, T); terrace(R, H, T); furnish(R, H, T); hours(R); brighter(R, 2.4, LAMP)


def shell(R, H, T):
    H.carve((X0, 0, GLASS), (X1, H_, Z1), T.coal); H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, T.smoked); H.carve((14, 0, 26), (17, 3.2, 29.4), T.smoked); H.box(14, 0, 27.95, 17, 3.2, 29.4, None); H.box(.4, 0, 6.6, X0 - .1, 5.6, 30, None); H.box(X1 + .1, 0, 6.6, 29.6, 5.6, 30, None); H.box(X0 - .1, H_ + .1, 6.6, X1 + .1, 5.6, GLASS, None)
    s = H.wall(X1, 0, Z1, 180); n = q_(22.); [s.cells(a, q_(1.0), -1, b, q_(1.0) + 1, 0, T.line1) for a, b in ((0, q_(8.9)), (q_(12.1), n))]
    for x, r, z in ((X0, 90, Z1), (X1, -90, 7.35)):
        w = H.wall(x, 0, z, r); u = (lambda q: Z1 - q) if r == 90 else (lambda q: q - 7.35); L = Z1 - 7.35; n = q_(L)
        w.box(0, .15, -.3, L, SIDE, 0, None); w.cells(0, 0, -6, n, 6, 2, T.black1); w.cells(0, 6, -6, n, 7, 2, T.line1); w.cells(0, q_(SIDE), -4, n, q_(H_), 0, T.smoked)
        for z_ in PIERS: c = q_(u(z_)); w.cells(c - 4, 0, -6, c + 4, q_(SIDE), 6, T.smoked1); w.cells(c - 1, 7, 6, c + 1, q_(SIDE), 7, T.line1); w.cells(c - 5, 0, -6, c + 5, 6, 7, T.black1); w.cells(c - 5, 6, -6, c + 5, 7, 7, T.gold1)
        a, b = sorted((u(26.55), u(28))); a, b = q_(a), q_(b); w.cells(a, 0, -4, b, q_(SIDE), 1, T.smoked1); [w.cells(k, 7, 1, k + 2, q_(SIDE), 3, T.smoked1) for k in range(a, b, 4)]
        for p, q in zip(PIERS, PIERS[1:]): a, b = sorted((q_(u(p)), q_(u(q)))); w.cells(a, q_(SIDE) - 2, -3, b, q_(SIDE), 0, T.darkbronze1); m = (a + b) // 2; w.cells(m - 1, 7, -3, m + 1, q_(SIDE) - 2, -1, T.darkbronze1)
        # the lit wood over the panes, under a beam of lacquer
        with H.group('lit', cut=0, light=0): w.cells(4, q_(SIDE) + 4, 4, n, q_(4.15), 6, T.sunwood_z)
        w.cells(0, q_(SIDE), 0, n, q_(SIDE) + 3, 6, T.darkbronze1); w.cells(0, q_(SIDE) + 3, 0, n, q_(SIDE) + 4, 8, T.line1); w.cells(0, q_(4.15), 0, n, q_(4.55), 12, T.nightlac); w.cells(0, q_(4.15), 0, n, q_(4.15) + 1, 13, T.line1); [w.cells(q_(u(z_)) - 1, q_(SIDE) + 4, 0, q_(u(z_)) + 1, q_(4.15), 8, T.darkbronze1) for z_ in [p + e for p in PIERS for e in (0, .88, 1.77)] if 0 < u(z_) < L]
        s = 1 if r == 90 else -1; [R.lamp('area', at=(x + s * .40, 3.85, z_), to=(s, -.7, 0), power=5.0, size=(.4, 6.2), color=AMBER) for z_ in (11, 17.5, 24)]


def glazing(R, H, T):
    """glass from a low ledge to the lintel: seven panes to the north, tall ones to both sides"""
    H.box(X0, .30, 6.6, X1, TOP, GLASS, None); H.box(X0, 0, 7.35, X1, .25, 8.35, T.black1); H.box(X0, .25, 7.35, X1, .30, 8.40, T.nero1); H.box(X0, .225, 8.35, X1, .25, 8.375, T.line1); H.box(X0, TOP, 7.25, X1, H_, 7.75, T.nightlac); H.box(X0, TOP, 7.75, X1, TOP + .025, 7.775, T.line1); w = H.wall(X0, 0, GLASS, 0); n = q_(22.)
    for i in range(1, 7): c = round(n * i / 7); w.cells(c - 1, 12, -2, c + 1, q_(TOP), 1, T.darkbronze1)
    w.cells(0, 12, -2, n, 13, 1, T.darkbronze1); z = GLASS - .02; f = dict(dens=0); R.add('city_glass', quad((X0, .30, z), (X1, .30, z), (X1, TOP, z), (X0, TOP, z)), **f)
    for x, q in ((X0 - .05, (26.45, 7.4)), (X1 + .05, (7.4, 26.45))): R.add('city_glass', quad((x, .175, q[0]), (x, .175, q[1]), (x, SIDE, q[1]), (x, SIDE, q[0])), **f)


def overhead(R, H, T):
    lintel(R, X0 - .2, X1 + .2, H_ - .06, 27.44); y0, y1 = 4.05, 4.50
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, 7.35, X1 + .1, H_ + .1, Z1 + .1, T.coal); H.box(14, 3.2, Z1, 17, 3.3, 29.4, T.smoked)
        H.shape_(X0, H_, GLASS, X1, H_ + .35, Z1, None, lambda X, Y, Z: (np.hypot(X - C_[0], Z - C_[1]) < 8.4)); H.box(X0, H_ + .35, 13, X1, H_ + .45, Z1 + .1, T.dusk); H.shape_(X0, H_ - .05, 12, X1, H_ + .35, Z1, T.dusk, lambda X, Y, Z: (lambda r: (r >= 8.4) & (r < 8.5))(np.hypot(X - C_[0], Z - C_[1]))); H.shape_(X0, H_ - .025, 12, X1, H_, Z1, T.line1, lambda X, Y, Z: (lambda r: (r >= 8.5) & (r < 8.54))(np.hypot(X - C_[0], Z - C_[1])))
        for r in (3.0, 5.6): H.shape_(C_[0] - r - .1, H_ + .325, C_[1] - r - .1, C_[0] + r + .1, H_ + .35, Z1, T.line1, lambda X, Y, Z, r=r: np.abs(np.hypot(X - C_[0], Z - C_[1]) - r) < .02)
    with H.group('bulkhead', cut=0):
        bend(H, H.look([0x182c5a], rough=.5, vary=.02, grain=1), C_, RI, RI + .55, y0, y1, 27.0); bend(H, T.line1, C_, RI + .02, RI + .10, y0 - .025, y0, 27.0); bend(H, T.darkbronze1, C_, RI + .15, RI + .50, y1, H_, 27.0, ribs=(28, .08))
        bend(H, T.darkbronze1, C_, RI + .30, RI + .48, 3.88, y0, 26.2, lean=.18, ribs=(56, .05)); bend(H, T.line1, C_, RI + .29, RI + .42, 3.85, 3.88, 26.2)
    with H.group('lit', cut=0, light=0): bend(H, T.sunwood, C_, RI + .34, RI + .40, 3.88, y0, 26.2, lean=.18)
    n = 13
    for k in range(n):
        a = math.radians(-104 + 208 * k / (n - 1)); x, z = C_[0] + (RI + .2) * math.sin(a), C_[1] - (RI + .2) * math.cos(a)
        if X0 + .5 < x < X1 - .5: R.lamp('area', at=(x, 3.83, z), to=(-math.sin(a), -.8, math.cos(a)), power=3.4, size=(1.7, .4), color=AMBER)
        x, z = C_[0] + 8.62 * math.sin(a), C_[1] - 8.62 * math.cos(a); x > X0 + .6 and x < X1 - .6 and R.lamp('point', at=(C_[0] + 8.1 * math.sin(a), H_ + .08, C_[1] - 8.1 * math.cos(a)), power=.16, radius=.05, color=AMBER)
    words(R, 'Skyfall', C_[0], 4.10, C_[1] - RI + .05, 0, .46, .045, 'neon', font='marc', tone=(1., .74, .42)); R.lamp('area', at=(15.5, 4.1, 14.6), to=(0, -.6, 1), power=2.6, size=(2.6, .4), color=AMBER)
    # small stars in the ceiling, a lamp behind the larger ones
    g = np.random.default_rng(3)
    with H.group('ceiling', cut=0):
        for f in FIGURES:
            for a, b in f: x, z = 15.5 + 2.6 * a, 21.8 + 2.3 * b; np.hypot(x - C_[0], z - C_[1]) < 8.2 and z < 27.7 and H.box(s5(x), H_ + .325, s5(z), s5(x) + .05, H_ + .35, s5(z) + .05, T.star1)
    def pin(x, z, p=13, a=42, c=WARM):
        y = H_ + .35 if np.hypot(x - C_[0], z - C_[1]) < 8.3 else H_
        with H.group('ceiling', cut=0): lamp(H, T, s5(x), y, s5(z))
        R.lamp('spot', layer=LAMP, at=(x, y - .04, z), power=p, angle=a, blend=.85, radius=.07, color=c)
    for x, z, p, a in ((10.2, 22, 17, 46), (20.8, 22, 17, 46), (15.5, 21.6, 15, 48), (15.5, 25.6, 14, 44), (18, 25.0, 13, 34), (12.6, 25.2, 9, 34), (7.8, 14.4, 22, 44), (23, 14.4, 22, 40), (5.6, 19.2, 13, 44), (5.6, 22.9, 13, 44), (24.4, 19.2, 13, 44), (24.4, 22.9, 13, 44), (8, 26.6, 14, 44), (23, 26.6, 14, 44), (6.4, 10.3, 11, 40), (23.6, 10.3, 11, 40), (12.8, 10.0, 12, 44), (17.2, 10.0, 12, 44), (12.4, 17.8, 12, 40), (18.6, 17.8, 12, 40), (15.5, 18.4, 11, 44), (22.4, 17.5, 10, 36), (15.2, 15.3, 10, 40)): pin(x, z, p, a)
    for x in (9, 15.5, 22): R.lamp('area', layer=LAMP, at=(x, 4.3, 27.6), to=(0, -.45, -1), power=5.5, size=(5.4, .5), color=WARM)
    for x in (8, 23): R.lamp('area', layer=LAMP, at=(x, 4.4, 17.6), to=(0, -.55, -1), power=3.6, size=(4.6, .4), color=WARM)
    for x, z in ((10.2, 11.6), (20.8, 11.6)):
        with H.group(f'column{x:.0f}', cut=1, gives=1): drum(H, x, z, 0, .425, .10, H_, T.darkbronze1); drum(H, x, z, 0, .475, 0, .10, T.black1); [drum(H, x, z, .40, .45, y, y + .05, T.gold1) for y in (.10, .75, 3.30)]; H.shape_(x - .45, .80, z - .45, x + .45, 3.30, z + .45, T.smoked1, lambda X, Y, Z, x=x, z=z: (np.hypot(X - x, Z - z) < .45) & (np.hypot(X - x, Z - z) > .40) & (np.mod(np.arctan2(X - x, Z - z) / TAU_ * 30, 1) < .62)); drum(H, x, z, 0, .55, H_ - .10, H_, T.nightlac1)


def ground(R, H, T):
    n, m = q_(22.), q_(22.); x0, z0 = X0, 7.35; X, Z = np.meshgrid(x0 + (np.arange(n) + .5) * CELL, z0 + (np.arange(m) + .5) * CELL, indexing='ij'); mask = (Z < Z1) | ((X > 14) & (X < 17) & (Z < 29.35)); r = np.hypot(X - C_[0], Z - C_[1]); F = np.zeros((n, m), int); a = np.arctan2(X - C_[0], C_[1] - Z)
    F[(r > RI - .05) & (r < RI + .60)] = 1; F[(np.abs(r - RI + .05) < .026) | (np.abs(r - RI - .60) < .026)] = 2; t = a * 60 / TAU_; q = (r > RI) & (r < RI + .55) & (np.abs(t - np.round(t)) * TAU_ * r / 60 + np.abs(r - RI - .275) < .085); F[q] = 2
    for u in (3.3, 6.4, 12.6): F[np.abs(r - u) < .0251] = 2
    F[(np.hypot(X - 15.5, Z - 21.6) < 2.75) & (np.hypot(X - 15.5, Z - 21.6) > 2.7)] = 2
    with H.group('floor', cut=0, mirror=.42): pave(H, F, [H.look([0x08070a, 0x0b0a0d, 0x0e0c11, 0x2e2831], veins(44, .014, 7, slab=20), rough=.08, vary=.05, tilt=.03), T.nightlac1, T.line1], x0, z0, mask, -.05, 1, 2); C = chart(); lay_(H, C, 15.5, 21.6, [H.look([c], rough=.10, vary=.03, tilt=.04, grain=1) for c in (0x101d3c, 0x1b2f58)] + [T.gold1, H.look([0xf4ead4], rough=.2, vary=.02, grain=1)], -.05, 2)
    with H.group('rugs', cut=0, mirror=0):
        w1 = wool(H, 0x1c2c50, 0x101a32, 0xa87c3c, 0x263b66); [lay_(H, crescents(q_(5.), q_(4.6)) + 1, x, 22, w1) for x in (10.2, 20.8)]; w2 = wool(H, 0x1c2c50, 0x101a32, 0xa87c3c, 0xd8ccb2); O = orbits(); lay_(H, O, 7.6, 14.6, w2); lay_(H, O[::-1], 23, 14.6, w2)


def bar(R, H, T):
    with H.group('bottles', cut=0): steppedbottles(R, T, 10.7, 20.3, 13.55)
    with H.group('counter', cut=1): f = tambour(H, T, 10.55, 20.45, 16.15, 16.70, .40)
    put(R, 'bar_stool', *[(x, 17.12 - .4 * ((x - 15.5) / 5) ** 2, 180 + (i * 37) % 20 - 10) for i, x in enumerate((11.4, 13.4, 14.45, 16.55, 17.6, 19.6))], lo=True, tint=(.95, .62, .24)); put(R, 'glasses', (12.6, 16.15, 0, 1, 1.10), (17.1, 16.35, 80, 1, 1.10), model='glass_tumblers', lo=True); put(R, 'drum_lamp', (10.95, 16.1, 0, 1, 1.10), (20.05, 16.1, 0, 1, 1.10)); put(R, 'orchid_bowl', (18.6, 16.2, 0, .8, 1.10)); put(R, 'drinks_tray', (13.9, 16.35, 20, 1, 1.10))
    [R.lamp('point', at=(x, 1.52, 16.1), power=.35, radius=.12, color=CANDLE) for x in (10.95, 20.05)]
    for x in (12.2, 15.5, 18.8): R.lamp('area', at=(x, .96, f(x) + .10), to=(0, -1, .25), power=2.4, size=(3.2, .05), color=AMBER)


def terrace(R, H, T):
    """outside: stone, planters with grasses and a line of light, bowls of fire, a rail of glass; nobody walks here"""
    for s, x in ((1, .4), (-1, 29.6)):
        q = lambda a: x + s * a; b = lambda a0, y0, z0, a1, y1, z1, look: H.box(min(q(a0), q(a1)), y0, z0, max(q(a0), q(a1)), y1, z1, look)
        with H.group('terrace', cut=0): b(0, -.10, 6.6, 3.5, 0, 30, T.stone); b(.35, 0, 6.6, .55, .15, 30, T.black1); b(.40, .95, 6.6, .50, 1.0, 30, T.darkbronze1); [b(.40, .15, z, .50, .95, z + .05, T.darkbronze1) for z in np.arange(7.0, 30, 2.65)]
        with H.group('planters', cut=0):
            for z in (9.3, 14.6, 19.9, 25.2):
                b(.75, 0, z - 1.1, 1.35, .55, z + 1.1, T.smoked1); b(.75, .55, z - 1.1, 1.35, .60, z + 1.1, T.line1); b(1.35, .05, z - 1.05, 1.40, .075, z + 1.05, T.amber1); g = np.random.default_rng(int(z))
                for _ in range(230): X, Zz, h = q(g.uniform(.8, 1.3)), z + g.uniform(-1.05, 1.05), g.uniform(.25, .75); lx, lz = g.uniform(-.25, .25, 2); t = np.linspace(0, 1, 26); dots(H, np.stack([X + lx * h * t ** 2, .58 + h * t, Zz + lz * h * t ** 2], 1), T.leaf1)
                R.lamp('area', at=(q(1.5), .25, z), to=(s, .5, 0), power=1.0, size=(.1, 2.0), color=AMBER)
        put(R, 'fire_bowl', *[(q(2.1), z, 0, .8) for z in (11.95, 17.25, 22.55)], cut=0); [R.lamp('point', at=(q(2.1), .95, z), power=1.1, radius=.12, color=CANDLE) for z in (11.95, 17.25, 22.55)]
    put(R, 'lounge_out', *[(x, z, r, .95) for x, r in ((2.6, 90), (27.4, -90)) for z in (9.6, 14.6, 19.9)], model='lounge_chair', tint=(.75, .68, .58), cut=0)
    # the rail's glass is left out: from inside it would only be a second pane before the town


def furnish(R, H, T):
    candle = lambda x, z, y=.75, p=.45: R.lamp('point', at=(x, y, z), power=p, radius=.05, color=CANDLE); navy = (.20, .30, .56); gold = (.92, .62, .22)
    put(R, 'telescope', (10.6, 9.7, 180), (20.4, 9.7, 180)); put(R, 'sofa_long', *[(x, z, r) for x in (10.2, 20.8) for z, r in ((20.3, 0), (23.7, 180))], tint=navy); put(R, 'candle_table', *[(x + d, 21.78) for x in (10.2, 20.8) for d in (-.95, .95)]); [candle(x + d, 21.78, .80) for x in (10.2, 20.8) for d in (-.95, .95)]
    put(R, 'tub_gold', (7.75, 21.9, 90), (23.25, 21.9, -90), (7.5, 10.6, 162), (22.5, 10.6, 198), *[(x, 26.2, r) for x, r in ((6.9, 50), (9.1, -50), (21.9, 50), (24.1, -50))], model='lounge_chair', tint=gold); put(R, 'tub_navy', (5.4, 10.6, 198), (24.6, 10.6, 162), model='lounge_chair', tint=navy); put(R, 'cocktail_table', (6.45, 9.9), (23.55, 9.9), (22.4, 17.5), (8, 26.9), (23, 26.9)); put(R, 'candle_trio', *[(x, z, 30 * i, .9, .80) for i, (x, z) in enumerate(((6.45, 9.9), (23.55, 9.9), (22.4, 17.5), (8, 26.9), (23, 26.9)))]); [candle(x, z, 1.05, .28) for x, z in ((6.45, 9.9), (23.55, 9.9), (22.4, 17.5), (8, 26.9), (23, 26.9))]
    put(R, 'concert_piano', (7.94, 14.6, -90), dear=1); put(R, 'champagne_tower', (23, 14.4)); put(R, 'service_cart', (24.5, 12.5, -30, .80)); put(R, 'host_podium', (18, 25.6, 180), cut=0); rope(R, 12.2, 26.02, 0, 3, .9); put(R, 'floor_lantern', (12.3, 19.9, 0, .62), (18.7, 19.9, 0, .62)); [candle(x, 19.9, .8, .5) for x in (12.3, 18.7)]
    put(R, 'velvet_booth', *[(x, z, r) for x, r in ((5.3, 90), (24.7, -90)) for z in (19.2, 22.9)], tint=navy); put(R, 'booth_table', *[(x, z, 0, .75) for x in (6.0, 24.0) for z in (19.2, 22.9)], model='candle_table'); [candle(x, z, .62, .32) for x in (6.0, 24.0) for z in (19.2, 22.9)]
    put(R, 'kentia_brass', (4.5, 16.5, 20, .60), (25.5, 16.5, 110, .60)); [pedestal_(R, H, T.darkbronze1, x, z) for x, z in ((4.45, 26.75), (25.72, 27.3))]; put(R, 'hurricane_trio', *[(x, 7.95, 40 * i, .9, .30) for i, x in enumerate((8.7, 13.4, 18.1, 22.3))]); [candle(x, 7.95, .55, .16) for x in (8.7, 13.4, 18.1, 22.3)]


def hours(R):
    """what the town and its sky send in, hour by hour"""
    for h, w, e, n in (('dawn', (14, (1., .72, .60)), (24, (1., .70, .56)), (18, (.82, .84, 1.))), ('morning', (34, (.92, .96, 1.)), (52, (1., .94, .84)), (40, (.94, .97, 1.))), ('noon', (44, (.96, .98, 1.)), (44, (.96, .98, 1.)), (48, (.96, .98, 1.))), ('gold', (46, (1., .66, .36)), (18, (1., .84, .70)), (30, (1., .80, .60))), ('dusk', (18, (1., .48, .48)), (9, (.56, .56, 1.)), (14, (.74, .56, 1.))), ('night', (3.4, (.62, .56, 1.)), (3.0, (.50, .60, 1.)), (9, (.80, .62, 1.)))):
        R.lamp('area', layer='day_' + h, at=(15.5, 2.2, 7.7), to=(0, -.18, 1), power=n[0], size=(21, 3.8), color=n[1]); R.lamp('area', layer='day_' + h, at=(X0 + .1, 1.9, 17.3), to=(1, -.15, 0), power=w[0], size=(3.2, 18), color=w[1]); R.lamp('area', layer='day_' + h, at=(X1 - .1, 1.9, 17.3), to=(-1, -.15, 0), power=e[0], size=(3.2, 18), color=e[1])
