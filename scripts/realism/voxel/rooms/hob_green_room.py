"""The Green Room behind the House of Blues in cubes: green boards papered with bills, a long green sofa under small lamps, dressing tables with bulbs, guitars and flight cases, food, a llama, and past a row of cases the loading dock with brick and a shutter stuck half way.
The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import masonry
from cubes_blues import *
from cubes_hotel import lintel
from cubes_night import brighter
from cubes_seas import past

H_ = 4.2; X0, X1, Z0, Z1 = 6, 28, 8, 27; DOCK = 22; HALL = (X0, Z0, X1, Z1); LAMP = 'lamp_room'


def build(R):
    R.volume = (6.6, 8.6, 27.4, 26.4, 1.8, [.4, 1.2, 2.2, 3.4]); R.layers = {'always': dict(spp=24), LAMP: dict(spp=22, share=[[-6, 1], [16, .85]])}
    R.cubes = True; R.even = True; R.look = f'always+{LAMP}'; R.extra['grade'] = {'contrast': 1.20, 'sat': 1.08, 'bloom': .13}; R.extra['deep'] = [.5, 2.0]; R.white = (1.60, 1.70, 1.90); R.cell = 60; R.coarse = dict(least={}, flat=('rugs',)); R.extra['materials'] = {k: dict(v) for k, v in MATS.items()}
    box_ = ((X0, 0, Z0), (X1, H_, Z1)); R.probes = [((15, 1.9, 13), *box_), ((22, 1.9, 18), *box_), ((10, 1.9, 19), *box_)]; R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 35], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['house_of_blues']; R.seats = []; R.keep = []
    R.views = dict(game=((25.4, 2.9, 22.6), (24.8, 2.0, 13.2), 46), sofa=((15, 2.9, 21.4), (15, 2.0, 12), 46), west=((9.4, 2.9, 24.4), (9.2, 2.0, 15), 46), dock=((18, 2.9, 32), (18, 2.0, 22.6), 46), vanity=((10, 2.9, 17.4), (10, 2.0, 8), 46), plan=((17, 25, 17.6), (17, 0, 17.5), 60))
    H = R.hall = masonry.Hall((5.0, -.2, 7.0), (30.4, 6.2, 29)); H.seeds = [(15, 1.8, 16.5)]; T = blues(H); T.brick = brick(H, T); H.fields[''] = {'cut': 0}
    shell(R, H, T); ground(R, H, T); north(R, H, T); middle(R, H, T); dock(R, H, T); lamps(R, H, T); brighter(R, 3.6, LAMP)


def shell(R, H, T):
    H.carve((X0, 0, Z0), (X1, H_, Z1), T.green); [H.box(a, 0, DOCK, b, H_, Z1 + .1, T.brick) for a, b in ((X0 - .1, X0), (X1, X1 + .1))]; H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, T.brick); H.carve((28, 0, 14), (29.6, 2.9, 17), T.plank_x); H.box(27.95, 0, 14, 28.1, 2.9, 17, None); H.box(29.55, 0, 14, 29.8, 2.9, 17, None); W = H.walls(HALL); n, w, e = (W[k][0] for k in 'nwe'); q = q_; u = lambda z: Z1 - z; v = lambda z: z - Z0
    def dado(k, a, b): k.cells(q(a), 0, 0, q(b), 6, 3, T.case1); k.cells(q(a), 6, 0, q(b), 36, 2, T.barn1); [k.cells(c, 6, 2, c + 1, 36, 3, T.barndark1) for c in range(q(a) + 3, q(b), 6)]; k.cells(q(a), 36, 0, q(b), 39, 5, T.barnlight1); k.cells(q(a), 39, 0, q(b), 40, 4, T.gold1)
    dado(n, 0, 22); dado(w, u(22), u(8)); dado(e, v(8), v(13.85)); dado(e, v(17.15), v(22)); top = q(H_) - 12
    [k.cells(a, top + 4, 0, b, top + 8, 5, T.barn1) for k, a, b in ((n, 0, q(22)), (w, q(u(22)), q(u(8))), (e, 0, q(v(22))))]; [k.cells(a, top + 8, 0, b, top + 9, 5, T.gold1) for k, a, b in ((n, 0, q(22)), (w, q(u(22)), q(u(8))), (e, 0, q(v(22))))]
    bills(H, T, n, 2, 42, q(22) - 2, top + 3, 1, skip=((q(.8), 0, q(5.7), 92), (q(7.6), 0, q(9.8), 110), (q(16.6), 0, q(20.4), 116), (q(13.4), 100, q(15.8), 160), (q(6.2), 116, q(11.2), 160))); bills(H, T, w, q(u(22)) + 8, 42, q(u(8)) - 2, top + 3, 2); bills(H, T, e, 2, 42, q(v(13.8)) - 4, top + 3, 3); bills(H, T, e, q(v(17.2)) + 6, 42, q(v(22)) - 8, top + 3, 4)
    # the way to the stage: bulbs round it, a curtain of patches tied back
    a, b = q(v(14)), q(v(17)); e.cells(a - 6, 0, 0, a, 122, 5, T.barn1); e.cells(b, 0, 0, b + 6, 122, 5, T.barn1); e.cells(a - 6, 116, 0, b + 6, 124, 5, T.barn1); e.frame(a - 6, -4, b + 6, 124, 1, 6, T.gold1); [e.cells(x, 118, 5, x + 2, 120, 7, T.bulb) for x in range(a - 3, b + 3, 9)]; [e.cells(x, y, 5, x + 2, y + 2, 7, T.bulb) for x in (a - 4, b + 2) for y in range(12, 114, 10)]
    k = H.wall(28, 0, 14, 0); hang(T, k, folk('heart', 36, 40, 0), 14, 42, 0); R.lamp('area', at=(28.9, 2.85, 15.5), to=(0, -1, .01), power=15, size=(1.2, 2.4), color=BULB)
    # the edge of the room towards the dock: posts and a beam
    for x in (X0, 13.4, 20.6, X1 - .3): H.box(x, 0, 21.95, x + .3, H_, 22.25, T.barn)
    H.box(X0, H_ - .35, 21.95, X1, H_, 22.25, T.barn); H.box(X0, H_ - .375, 21.98, X1, H_ - .35, 22.22, T.gold1)


def ground(R, H, T):
    with H.group('floor_dark', cut=0, mirror=.16): H.box(X0 - .1, -.05, Z0 - .1, X1 + .1, 0, DOCK, T.boards); H.box(28, -.05, 14, 29.6, 0, 17, T.boards)
    with H.group('floor_dock', cut=0, mirror=.05): H.box(X0 - .1, -.05, DOCK, X1 + .1, 0, Z1 + .1, T.concrete); H.box(X0, -.05, DOCK, X1, 0, DOCK + .1, T.steel1); y, k = T.paint[GOLD], T.case1; [H.shape_(x, -.025, 22.55, x + .30, 0, 22.75, y, lambda X, Y, Z, x=x: True) for x in np.arange(6.4, 27.6, .6)]; H.box(12.5, -.025, 23.2, 12.6, 0, 26.6, y); H.box(16.3, -.025, 23.2, 16.4, 0, 26.6, y); H.box(20.8, -.025, 23.2, 20.9, 0, 26.6, y)
    with H.group('rugs', cut=0, mirror=0): rug_(H, T, wildrug(q_(6.6), q_(4.8), BRICK, GOLD, TEAL), 15, 13.6); rug_(H, T, wildrug(q_(5.4), q_(4.0), TEAL, GOLD, BRICK), 9.2, 18.6); rug_(H, T, sunrug(2.1, PLUM, GOLD, TEAL), 23.4, 11.6); rug_(H, T, wildrug(q_(5.4), q_(3.6), BLUE, GOLD, BRICK), 22.6, 18.4)


def north(R, H, T):
    vanity(R, H, T, 9.1, Z0); put(R, 'vanity_stool', (9.9, 9.1, 180), (8.4, 9.1, 180), model='club_stool', tint=(.55, .12, .16)); put(R, 'minibar_fridge', (12.4, 8.4, 0, 1.25)); put(R, 'tv_console', (17.5, 8.42, 0, .80)); put(R, 'upright_piano', (20.6, 8.4, 0)); H.box(20.2, 0, 9.0, 21.0, .44, 9.325, T.barndark1); H.box(20.175, .44, 8.975, 21.025, .50, 9.35, T.velvet1)
    n = H.wall(X0, 0, Z0, 0); c = q_(8.7); n.cells(c - 40, 58, 0, c + 40, 106, 2, T.barnlight1); n.frame(c - 40, 58, c + 40, 106, 3, 3, T.barn1); p = Pic(66, 38, NONE); [p.box(a, b, a + w, b + h, k) for a, b, w, h, k in ((2, 3, 28, 33, CREAM), (35, 3, 17, 15, GOLD), (54, 20, 11, 15, SKY), (36, 22, 14, 12, PINK), (55, 4, 9, 11, CREAM))]; [p.box(5, 12 + 4 * i, 5 + (20, 16, 21, 13, 18, 15)[i], 12 + 4 * i + 1, (INK, INK, INK, RED, INK, INK)[i]) for i in range(6)]; write_(p, 'RIDER', 17, 7, RED); [p.box(38, 7 + 4 * i, 48 - 2 * i, 8 + 4 * i, INK) for i in range(3)]; [p.disc(x, y, 1, RED) for x, y in ((16, 3), (43, 4), (59, 21), (43, 23))]; hang(T, n, p, c - 33, 63, 2)
    # discs and prizes on their shelf
    c = q_(18.5); n.cells(c - 68, 58, 0, c + 68, 61, 16, T.barn1); n.cells(c - 68, 60, 16, c + 68, 61, 17, T.gold1); [n.cells(c + s * 48 - 2, 48, 0, c + s * 48 + 2, 58, 10, T.barndark1) for s in (-1, 1)]
    for i in range(6): x, y, z = 24.5 - 1.55 + i * .62, 1.525, 8.2; k = (.8, 1.1, .7, 1.25, .9, 1.0)[i]; g = T.capsteel if i == 3 else T.gold1; H.box(x - .10, y, z - .08, x + .10, y + .10, z + .08, T.case1); drum(H, x, z, 0, .025, y + .10, y + .10 + .12 * k, g); H.shape_(x - .2, y + .1 + .1 * k, z - .15, x + .2, y + .1 + .32 * k, z + .15, g, lambda X, Y, Z, x=x, y=y, z=z, k=k: np.hypot(X - x, Z - z) < .04 + .085 * k * np.sqrt(np.clip((Y - y - .1 - .1 * k) / (.22 * k), 0, 1)))
    for i in range(4): a = c - 58 + i * 39 - 6; n.panel(a - 15, 74, a + 15, 112, [(2, 2, T.gold1), (None, 1, T.case1)]); X, Y = np.meshgrid(np.arange(26) - 12.5, np.arange(26) - 12.5, indexing='ij'); r = np.hypot(X, Y); B = np.where((r < 12) & (r > 1.2), (T.gold1 if i != 1 else T.capsteel).ids()[0], 0); B[r < 4] = T.paint[(RED, TEAL, PLUM, GREEN)[i]].ids()[0]; B[r < 1.2] = T.case1.ids()[0]; n.stamp(B[:, :, None].astype(np.uint16), a - 13, 83, 1); n.cells(a - 9, 77, 1, a + 9, 80, 2, T.barnlight1)
    neon_guitar(R, H, T, 20.6, 3.0)
    words(R, 'The Green Room', 14.7, 3.30, Z0 + .10, 0, .52, .045, 'neon', font='marc', tone=(.30, 1., .55), wide=4.4); n.cells(q_(8.7) - 96, 119, 0, q_(8.7) + 96, 146, 2, T.case1); n.frame(q_(8.7) - 96, 119, q_(8.7) + 96, 146, 1, 3, T.gold1); R.lamp('area', at=(14.7, 3.3, Z0 + .30), to=(0, -.4, 1), power=5, size=(4.2, .4), color=(.36, 1, .58))


def neon_guitar(R, H, T, x, y):
    w = H.wall(x, y, Z0, 0); E = lambda cx, cy, a, b: [(cx + a * math.cos(t), cy + b * math.sin(t)) for t in np.linspace(0, TAU, 60)]; w.cells(-44, -14, 0, 44, 16, 1, T.case1); w.frame(-44, -14, 44, 16, 1, 2, T.gold1)
    for L, P in ((T.neonred, E(-.62, 0, .30, .26)), (T.neonred, E(-.26, 0, .20, .19)), (T.neonblue, [(-.10, .04), (.62, .04)]), (T.neonblue, [(-.10, -.05), (.62, -.05)]), (T.neongold, [(.62, .10), (.90, .13), (.90, -.13), (.62, -.10), (.62, .10)]), (T.neongold, E(-.44, 0, .08, .08))):
        for a, b in zip(P, P[1:]): m = max(2, int(math.dist(a, b) / .012)); [w.cells(q_(a[0] + (b[0] - a[0]) * t), q_(a[1] + (b[1] - a[1]) * t), 3, q_(a[0] + (b[0] - a[0]) * t) + 1, q_(a[1] + (b[1] - a[1]) * t) + 1, 4, L) for t in np.linspace(0, 1, m)]
    R.lamp('area', at=(x, y, Z0 + .3), to=(0, -.4, 1), power=3, size=(1.8, .5), color=(1, .42, .36))


def middle(R, H, T):
    put(R, 'green_sofa', (15, 12.0, 0, .945), model='sofa_long', tint=(.07, .36, .21)); put(R, 'tub', (12.3, 13.8, 70), (17.7, 13.8, -70), model='lounge_chair', tint=(.52, .11, .19)); put(R, 'fringe', (12.7, 11.8), (17.3, 11.8), model='floor_lamp'); [R.lamp('point', at=(x, 1.75, 11.9), power=2.4, radius=.12, color=(1, .66, .34)) for x in (12.7, 17.3)]
    with H.group('table', cut=1):
        H.box(14.15, .38, 13.4, 15.85, .45, 14.2, T.barn1); H.box(14.125, .425, 13.375, 15.875, .45, 14.225, T.barnlight1); [H.box(x, 0, z, x + .075, .38, z + .075, T.gold1) for x in (14.25, 15.675) for z in (13.5, 14.025)]; H.shape_(14.7, .45, 13.5, 15.3, .62, 14.1, T.paint[CREAM], lambda X, Y, Z: (lambda r: (r < .12 + .16 * np.sqrt(np.clip((Y - .45) / .15, 0, 1))) & (r > np.where(Y > .5, .08 + .16 * np.sqrt(np.clip((Y - .475) / .15, 0, 1)), 0)))(np.hypot(X - 15, Z - 13.8))); g = np.random.default_rng(1)
        for i in range(130): a, r = g.uniform(0, TAU), .23 * math.sqrt(g.random()); x, y, z = 15 + r * math.cos(a), .58 + (.23 - r) * .30, 13.8 + r * math.sin(a); H.box(x, y, z, x + .05, y + .025, z + .05, T.paint[(RED, GOLD, BLUE, GREEN, ORANGE)[i % 5]])
        H.box(15.4, .45, 13.6, 15.7, .475, 14.0, T.paint[ORANGE]); H.box(15.45, .475, 13.55, 15.75, .50, 13.95, T.paint[TEAL]); [H.box(x, .45, z, x + .075, .60, z + .075, T.paint[c]) for x, z, c in ((14.4, 13.55, BRICK), (14.55, 13.52, GREEN))]; drum(H, 14.5, 13.95, 0, .045, .45, .55, T.paint[CREAM])
    put(R, 'drum_kit', (8.6, 18.0, 25)); put(R, 'mic_stand', (10.9, 19.6)); put(R, 'amp_stack', (11, 17.3, 20, .85), (6.75, 16.6, 60)); put(R, 'guitar_stand', (6.55, 20.1, 60), (6.95, 20.75, 50)); garments(H, T, 6.9, 11.6, 68)
    with H.group('records', cut=0):
        w = H.wall(6, 0, 14.4, 90); w.cells(-38, 5, 0, 38, 28, 24, T.barnlight1); w.cells(-38, 0, 2, -34, 5, 22, T.case1); w.cells(34, 0, 2, 38, 5, 22, T.case1); w.cells(-39, 28, 0, 39, 30, 25, T.barn1); w.cells(-20, 8, 20, 20, 25, 24, None); [w.cells(-19 + i * 3, 8, 8, -17 + i * 3, 23, 23, T.paint[(RED, TEAL, CREAM, GOLD, PLUM, INK, ORANGE, BLUE)[i % 8]]) for i in range(13)]; [w.panel(a, 8, b, 25, [(1, 1, T.gold1), (2, 0, None), (None, 0, T.case1)], 24) for a, b in ((-36, -22), (22, 36))]; w.cells(-14, 30, 4, 14, 34, 22, T.case1); c = (w.cell(-2, 0, 13) + H.lo) * CELL; drum(H, float(c[0]), float(c[2]), 0, .19, .85, .875, T.case1); drum(H, float(c[0]), float(c[2]), 0, .065, .875, .8875 + .0125, T.paint[RED]); w.cells(9, 34, 6, 10, 36, 16, T.capsteel); [w.cells(18 + i * 2, 30, 6 + i, 20 + i * 2, 43, 19 + i, T.paint[(GOLD, TEAL, RED)[i]]) for i in range(3)]
    llama(H, T, 23.4, 11.4); buffet(R, H, T, 27.35, 11.4, -90); put(R, 'open_case', (20.2, 11.95, -12)); put(R, 'billiard_table', (17, 18.98, 0, .90)); pizzas(H, T, 21, 18.4); put(R, 'pinball', (27.2, 18.4, -90)); put(R, 'fern', (24.2, 20.5, 0, .72), (25.8, 20.5, 120, .72), model='potted_monstera'); put(R, 'potted_palm', (6.45, 9.45, 0, .70))
    put(R, 'cases', *[(x, 21.55, r) for x, r in ((7.0, -6), (8.5, 0), (12.5, -6), (14.1, 0), (17.7, 6), (19.2, 0))], model='road_case'); put(R, 'cases_u', *[(x, 21.55, r, .8, .80) for x, r in ((8.5, 5), (12.5, 0), (19.2, -5))], model='road_case')
    for x, z, r, n in ((11.2, 10.4, 8, 4), (22.6, 8.6, 5, 3)): put(R, f'tower{x:.0f}', *[(x, z, r + (i % 2) * 5, .92, i * .72) for i in range(n)], model='road_case', gives=1)
    put(R, "case_e", (27.12, 16.75, -88), model="road_case")


def dock(R, H, T):
    shutter(R, H, T, X1, 24.4); w = H.wall(X0, 0, Z1, 90); W = lambda z: q_(Z1 - z); hang(T, w, mural('train', q_(3.6), 44), W(26.4), 60, 0); w.frame(W(26.4) - 3, 57, W(26.4) + q_(3.6) + 3, 107, 3, 2, T.steel1); put(R, 'case_d', (7.2, 24.6, 70), (9.3, 25.6, 0), (22.6, 25.8, -10), model='road_case'); [cone(H, T, x, z) for x, z in ((25.6, 22.9), (26.4, 25.9), (12.4, 23.1))]; put(R, 'amp_dock', (13.4, 25.7, 14, .85), (14.6, 25.9, -8, .85), model='amp_stack'); cable_drum(H, T, 18.6, 24.8)
    for i, (x, z, r) in enumerate(((17.4, 25.1, 80), (19.8, 24.4, -80), (18.8, 26, 180))):
        with H.group(f'seat{i}', cut=1): s = Spot_(H, x, z, r); s.box(-.35, 0, -.30, .35, .32, .30, T.case1); [s.box(-.35, y, -.31, .35, y + .025, .31, T.capsteel) for y in (0, .15, .295)]
    with H.group('pallet', cut=1):
        x, z = 24.6, 25.9; [H.box(x - .6, y, z - .5, x + .6, y + .05, z + .5, T.barnlight1) for y in (0, .10)]; [H.box(x + a - .05, .05, z - .5, x + a + .05, .10, z + .5, T.barn1) for a in (-.5, 0, .5)]; card = H.look([0xc89a5c, 0xd2a668], speck([1, 1], 3, 6), rough=.95, vary=.05, grain=1)
        for i, (a, b, y) in enumerate(((-.3, -.24, .15), (.3, -.24, .15), (-.3, .24, .15), (.3, .24, .15), (-.28, -.2, .55), (.3, -.1, .55))): H.box(x + a - .275, y, z + b - .225, x + a + .275, y + .375, z + b + .225, card); H.box(x + a - .05, y + .02, z + b - .23, x + a + .05, y + .38, z + b + .23, T.barnlight1)


def lamps(R, H, T):
    lintel(R, X0 - .2, X1 + .2, H_ - .06, 26.44)
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, Z0 - .1, X1 + .1, H_ + .1, Z1 + .1, T.barndark); H.box(28, 2.9, 14, 29.6, 3.0, 17, T.barndark); [H.box(X0, H_ - .25, z - .10, X1, H_, z + .10, T.barn) for z in (10.4, 13, 15.6, 18.2, 20.6, 24.4)]; [H.box(x - .06, H_ - .15, DOCK, x + .06, H_ - .05, Z1, T.capsteel) for x in (10, 18.5, 25)]
    for i, z in enumerate((9.9, 15.0, 20.2)): festoon(R, H, T, X0 + .1, X1 - .1, z, 3.95, 3 + i % 2, .40, f'bulbs{i}', 8); H.fields[f'bulbs{i}']['hide'] = past(17, z, 14, .3)
    [H.fields[k].update(dear=.45) for k in ('rail', 'llama', 'drum', 'buffet')]      # small things seen from afar: their simple form will do from 8 m on
    for x in (9.5, 16.5, 23.5): R.lamp('area', layer=LAMP, at=(x, 3.9, 21.7), to=(0, -.5, -1), power=14, size=(5.4, .4), color=WARM); R.lamp('area', layer=LAMP, at=(x, 3.9, 26.7), to=(0, -.55, -1), power=12, size=(5.4, .4), color=(1, .84, .66))
    for x, z, p, a in ((15, 13.5, 18, 56), (23.4, 12.0, 16, 44), (20.3, 12, 10, 36), (9, 18.2, 16, 52), (27, 18.6, 9, 34), (21.4, 18.6, 11, 40), (24.5, 9.0, 12, 44), (14.7, 9.0, 11, 40), (18.6, 24.8, 16, 50), (24.6, 25.6, 11, 40), (8.6, 25.2, 11, 44)): R.lamp('spot', at=(x, H_ + .2, z), power=p, angle=a, blend=.9, radius=.09, color=WARM)
    with H.group('pool_lamp', cut=0):
        for x in (16.4, 17.6): H.shape_(x - .3, 2.62, 18.5, x + .3, 2.85, 19.1, T.green1, lambda X, Y, Z, x=x: np.hypot(X - x, Z - 18.8) < .28 - .9 * (Y - 2.62)); drum(H, x, 18.8, 0, .10, 2.60, 2.62, T.bulb); H.box(x - .0125, 2.85, 18.7875, x + .0125, H_, 18.8125, T.case1); R.lamp('spot', at=(x, 2.55, 18.8), power=14, angle=84, blend=.6, radius=.10, color=BULB)
    R.lamp('area', at=(28.6, 2.6, 24.4), to=(-.4, -1, 0), power=20, size=(.7, 3), color=(.62, .72, 1.))
