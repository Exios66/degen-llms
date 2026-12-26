"""The bathhouse in cubes: riven stone, teak and paper; two pools with a causeway between them and a round gate of stone at its head; a wall that water runs down; daylight through a lattice; a garden of raked gravel."""
import math
import numpy as np
from shapes import quad
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_calm import *

X0, X1, Z0, Z1 = 3.0, 27.0, 2.0, 32.4; TOP = 4.6; WARM = (1, .78, .52); GLOW = (1, .86, .66); DAY = (.93, .97, 1.0); SUN = (1, .90, .72); HOT = (.45, 1, .90); COLD = (.45, .80, 1); LEVEL = -.12
WATER = [(9.0, 10.65, 14.0, 19.0), (16.0, 10.65, 21.0, 19.0)]; ROCKS = [(13, 9.25), (17, 9.25), (8.6, 9.5), (21.4, 9.5), (8.6, 19.5), (21.4, 19.5)]; LAMPS = [(22.4, 14.6), (7.9, 7.3), (10.2, 21.8), (20.4, 21.6), (12.3, 5.2)]


def build(R):
    R.volume = (3.6, 2.8, 26.4, 31.8, 1.95, [.4, 1.3, 2.6, 4.0]); R.world = None; R.cubes = True; R.even = True; R.cell = 60; R.layers = {'always': dict(spp=26, gain=.85), 'lamp_day': dict(spp=22, gain=.85, less=2, share=[[-10, .04], [0, .35], [12, .9], [40, 1.1]])}; R.look = 'always+lamp_day'
    R.extra['materials'] = INKS | {'glass': dict(color=[.93, .97, .97], glass=True, metal=0, rough=.02, tint=.03, specular=.22)}; R.extra['grade'] = {'contrast': 1.18, 'sat': 1.10, 'bloom': .16}; R.extra['deep'] = [.5, 2.0]; R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}; R.extra['water'] = False
    box_ = ((X0, 0, Z0), (X1, TOP, Z1)); R.probes = [((15, 2.0, 21), *box_), ((15, 2.0, 6.4), *box_), ((24.4, 2.0, 13), *box_), ((5.8, 2.0, 13), *box_)]
    R.camera = dict(roof=TOP - .28, min=[X0 + .8, Z0 + 1], max=[X1 - .8, 40], end=Z1 - .35, back=.05, walls=[X0, X1, Z1], pitch=12.5, dist=7.8); R.signed = ['delano_wing']; R.seats = []; R.extra['sea'] = life()
    R.views = dict(game=((15, 3.3, 29.4), (15, 1.2, 20), 46), pools=((15, 3.3, 23.8), (15, .8, 13), 50), north=((15, 2.9, 13), (15, 1.8, 3), 60), west=((6.6, 3.2, 21), (5.6, 1.1, 11), 50), east=((23.6, 3.2, 21), (24, 1.1, 11), 50), plan=((15, 32, 17.1), (15, 0, 17), 60))
    H = R.hall = masonry.Hall((.4, -1.2, .4), (28.6, 5.2, 33.4)); H.seeds = [(15, 2, 21), (1.8, 2, 12), (6.8, 1.5, 4), (15.5, 1.5, 1.4)]; T = calm(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); floor_(R, H, T); pools(R, H, T); north(R, H, T); south(R, H, T); things(R, H, T); lights(R)


def shell(R, H, T):
    H.box(.4, -1.2, .4, 28.6, 5.2, 33.4, T.slate); H.box(X0, 0, Z0, X1, TOP, Z1, None); H.box(14, 0, .9, 17, 3.0, Z0, None); paperceiling(H, T, (X0, Z0, X1, Z1), TOP)
    # west: the lattice before a narrow garden that has the day
    H.box(.9, 0, 6.2, 3.05, TOP + .2, 20.0, None); H.box(.7, -.1, 6.0, .9, TOP + .3, 20.2, T.lime); H.box(.9, -.1, 6.0, 2.9, TOP + .3, 6.2, T.lime); H.box(.9, -.1, 20.0, 2.9, TOP + .3, 20.2, T.lime); H.box(.9, -.1, 6.2, 2.9, .06, 20, T.pebble1); H.box(2.75, 0, 6.2, 3.05, .30, 20, T.riven1); lattice(H, T, 2.90, 2.90, 6.2, 20.0, .30, TOP - .1, 1.53)
    g = np.random.default_rng(4); [H.shape_(x - r, 0, z - r, x + r, r, z + r, T.boulder1, lambda X, Y, Z: ((X - x) / r) ** 2 + ((Z - z) / r) ** 2 + ((Y - .05) / (r * .7)) ** 2 < 1) for x, z, r in ((1.7, 7.4, .35), (2.1, 12.3, .42), (1.5, 15.9, .30), (2.0, 18.8, .38))]
    W = H.wall(X0, 0, Z1, 90); z = lambda v: q_(Z1 - v); E = H.wall(X1, 0, Z0, -90); e = lambda v: q_(v - Z0); top = q_(TOP)
    for w, a, b, s in ((W, z(Z1), z(20.05), 11), (W, z(6.15), z(Z0), 12), (E, e(Z0), e(Z1), 13)):
        riven(w, T, a, b, 0, 74, s); w.cells(a, 74, 0, b, 78, 7, T.teak1); w.cells(a, 78, 0, b, 80, 5, T.brass1); slats(w, T, a, b, 80, top - 6)
    # niches with candles, ledges with green over them
    for w, us in ((E, [e(v) for v in (8.0, 12.0, 16.0, 21.0, 25.4)]), (W, [z(v) for v in (22.0, 25.2)])):
        for u in us: w.cells(u - 14, 40, -8, u + 14, 62, 6, None); w.cells(u - 16, 38, 0, u + 16, 40, 6, T.teak1); w.cells(u - 16, 62, 0, u + 16, 64, 6, T.teak1); w.cells(u - 14, 40, -9, u + 14, 62, -8, T.slate1, 'full'); [(w.cells(u + d - 2, 40, -5, u + d + 2, 40 + h, -1, T.white1), w.cells(u + d - 1, 40 + h, -4, u + d + 1, 40 + h + 2, -2, T.n_warm1)) for d, h in ((-7, 8), (0, 12), (7, 6))]
    for w, spans in ((E, [(e(4.5), e(8.5)), (e(10.5), e(14.5)), (e(16.5), e(20.5)), (e(22.5), e(26.5))]), (W, [(z(26.6), z(22.6))])):
        for a, b in spans: w.cells(a, 152, 0, b, 160, 13, T.teak1); w.cells(a + 1, 158, 1, b - 1, 160, 12, T.mossy1); hanging(w, T, a + 2, b - 3, 160, a, 54, 12); hanging(w, T, a + 4, b - 3, 160, a + 1, 30, 9, 7)
    S = H.wall(X1, 0, Z1, 180); riven(S, T, 0, q_(X1 - X0), 0, 74, 14); S.cells(0, 74, 0, q_(X1 - X0), 78, 7, T.teak1); slats(S, T, 0, q_(X1 - X0), 78, top - 6)


def floor_(R, H, T):
    H.box(X0 - .1, -.3, Z0 - 1.2, X1 + .1, 0, Z1, None); G = Ground(H, (2.8, .8, 27.2, 32.6), TONES + ['honed', 'honed2', 'deck', 'pebble', 'slate', 'teakdark', 'brass', 'riven']); on = G.on; X, Z = G.X, G.Z; G.slabs(on(-9, -9, 99, 99), 'honed', 24, 'slate'); G.slabs(on(-9, -9, 99, 99) & (np.mod(np.floor((X - 3) / 1.2) + np.floor((Z - 2) / 1.2), 5) == 0), 'honed2', 24, 'slate')
    for q in ((8, 9, 22, 20), (3, 7, 8, 18), (20, 21, 27, 28)): b = on(q[0] - .25, q[1] - .25, q[2] + .25, q[3] + .25); G.paint(b, 'pebble'); G.paint(on(*q), 'deck'); d = np.minimum.reduce([X - q[0], q[2] - X, Z - q[1], q[3] - Z]); G.paint(on(*q) & (d < .10), 'teakdark')
    m = np.hypot(X - 15, Z - 6.2); G.paint(m < 1.65, 'pebble'); G.paint(m < 1.45, 'slate'); a = np.arctan2(X - 15, Z - 6.2); G.paint((m < 1.35) & (np.abs(np.mod(m - .16 * a / math.pi, .32) - .16) < .06), 'brass')      # a wave that runs to its middle
    with H.group('floor', mirror=1, cut=0): G.lay(T)


def pools(R, H, T):
    H.box(8.9, -1.0, 9.9, 21.1, 0, 19.1, T.slate); H.box(14, -.05, 9.9, 16, 0, 19.1, T.deck1)
    for i, (x0, z0, x1, z1) in enumerate(WATER):
        t = T.cooltile if i else T.pooltile; H.box(x0, -.62, z0 - .65, x1, 0, z1, None); H.box(x0, -.70, z0 - .65, x1, -.62, z1, t); H.ring((x0 - .05, z0 - .7, x1 + .05, z1 + .05), -.65, -.05, .05, t); H.ring((x0 - .15, z0 - .65, x1 + .15, z1 + .15), -.06, .05, .15, T.honed1); H.ring((x0 - .15, z0 - .65, x1 + .15, z1 + .15), .05, .025, .15, T.honed1)
        for k in range(3): H.box(x0, -.62, z1 - .30 * (3 - k), x1, -.62 + .15 * (k + 1), z1 - .30 * (2 - k), t)
        with H.group(f'pool_light{i}', light=0, cut=0): [H.box(x0, -.36, z, x0 + .05, -.26, z + .35, T.aqua) for z in ()]
        # the stone the water comes from
        c = (x0 + x1) / 2; H.box(c - 1.7, -.65, 10.10, c + 1.7, .92, 10.60, T.riven1); w = H.wall(c, 0, 10.60, 0); riven(w, T, -68, 68, -6, 26, 31 + i, None, 0, 2); w.cells(-60, 26, -8, 60, 31, 2, T.wetslate1); w.cells(-58, 27, -7, 58, 30, 2, None); w.cells(-60, 25, -2, 60, 27, 4, T.brass1); H.box(c - 1.8, .92, 10.0, c + 1.8, 1.0, 10.70, T.honed1); b = H.wall(c, 0, 10.10, 180); riven(b, T, -68, 68, 0, 36, 33 + i, None, 0, 2)
        for dx in (-1.35, 1.35): turned(H, c + dx, 1.0, 10.35, [(0, .22, .06, T.white1), (.22, .27, .03, T.n_warm1)])
    moongate(H, T, 15, 9.2, 1.0, 1.9)


def north(R, H, T):
    N = H.wall(X0, 0, Z0, 0); n = lambda x: q_(x - X0); top = q_(TOP); riven(N, T, n(X0), n(14), 0, 100, 21); riven(N, T, n(17), n(X1), 0, 100, 22); N.cells(0, 100, 0, n(X1), 104, 7, T.teak1); N.cells(0, 104, 0, n(X1), 106, 5, T.brass1); slats(N, T, 0, n(X1), 106, top - 6); N.cells(n(14), 0, 0, n(17), 120, 9, None)
    for x in (13.86, 17.0): H.box(x, 0, 1.7, x + .14, 3.1, 2.3, T.teak1)
    H.box(13.7, 2.95, 1.7, 17.3, 3.15, 2.35, T.teak1); H.box(14, 0, .8, 17, 3.0, .95, T.paper1); [H.box(x, 0, .95, x + .05, 2.95, 1.02, T.teak1) for x in np.arange(14, 17.01, .5)]; [H.box(14, y, .95, 17, y + .05, 1.02, T.teak1) for y in (0, .72, 1.45, 2.2, 2.9)]; H.box(14, .0, .95, 17, .14, 1.45, T.honed1)
    with H.group('sign_n', cut=1): H.box(14.2, 3.22, 2.36, 16.8, 3.66, 2.44, T.teakdark1)
    words(R, 'Delano Wing', 15.5, 3.35, 2.445, size=.25, depth=.012, mat='glow_letters', side=False, res=3)
    # the steam room: a box of teak and glass, benches in it, light under them
    x0, z0, x1, z1 = 3.8, 2.3, 9.8, 5.25; H.box(x0, 0, Z0 + .02, x1, .12, z1, T.honed1); H.box(x0 + .1, .12, Z0, x1 - .1, 2.35, Z0 + .25, T.pooltile1); H.box(x0, 0, Z0, x0 + .12, 2.45, z1, T.teak1); H.box(x1 - .12, 0, Z0, x1, 2.45, z1, T.teak1); H.box(x0, 2.35, Z0, x1, 2.55, z1 + .08, T.teak1); H.box(x0 + .3, 2.33, 2.5, x1 - .3, 2.35, z1 - .5, T.paper_dim1)
    H.box(x0 + .12, .12, 2.25, x1 - .12, .56, 3.02, T.teakdark1); [H.box(x0 + .12, .56, 2.27 + .1 * k, x1 - .12, .62, 2.27 + .1 * k + .075, T.teak1) for k in range(8)]; H.box(x0 + .12, .12, 3.02, x1 - .12, .34, 3.55, T.teakdark1); [H.box(x0 + .12, .34, 3.04 + .1 * k, x1 - .12, .40, 3.04 + .1 * k + .075, T.teak1) for k in range(5)]
    with H.group('bench_light', light=0, cut=0): H.box(x0 + .2, .30, 3.55, x1 - .2, .325, 3.575, T.n_warm1); H.box(x0 + .2, .50, 3.02, x1 - .2, .525, 3.045, T.n_warm1)
    for x in (x0 + .06, 5.8, 7.8, x1 - .06): H.box(x - .05, .12, z1 - .06, x + .05, 2.35, z1 + .04, T.teak1)
    for a, b in ((x0 + .1, 5.8), (5.8, 7.8), (7.8, x1 - .1)): R.add('glass', quad((a, .12, z1), (b, .12, z1), (b, 2.35, z1), (a, 2.35, z1)), dens=0, mirror=0)
    H.box(7.55, .95, z1 + .02, 7.60, 1.45, z1 + .10, T.brass1); H.box(5.3, 2.60, z1 - .02, 8.3, 2.98, z1 + .06, T.teakdark1); words(R, 'Steam', 6.8, 2.70, z1 + .064, size=.23, depth=.012, mat='glow_letters', side=False, res=3)
    turned(H, 9.1, .12, 4.5, [(0, .5, .22, T.boulder1), (.5, .58, .26, T.brass1), (.54, .62, .20, T.boulder1)])
    # the wall of water: split slate, a trough of river stones at its foot, a slot of light over it
    H.box(18, 0, 1.95, 26, 3.5, 2.55, T.wetslate1); w = H.wall(22, 0, 2.55, 0); riven(w, T, -160, 160, 12, 134, 41, T.wetslate1, 0, 5); H.box(17.85, 3.45, 1.95, 26.15, 3.65, 2.95, T.teak1); H.box(17.8, 0, 1.95, 18.05, 3.65, 2.8, T.teak1); H.box(25.95, 0, 1.95, 26.2, 3.65, 2.8, T.teak1); H.ring((17.8, 2.4, 26.2, 3.05), 0, .34, .10, T.honed1); H.box(17.9, 0, 2.5, 26.1, .10, 2.95, T.pebble1)
    with H.group('fall_light', light=0, cut=0): H.box(18.2, 3.42, 2.80, 25.8, 3.45, 2.86, T.n_warm1)
    g = np.random.default_rng(6)
    for x in np.arange(18.3, 25.9, .32): r = g.uniform(.09, .17); z = 2.80 + g.uniform(-.06, .06); H.shape_(x - r, .1, z - r, x + r, .30, z + r, (T.boulder1, T.riven1, T.pebble1)[int(g.integers(3))], lambda X, Y, Z: ((X - x) / r) ** 2 + ((Z - z) / (r * .8)) ** 2 + ((Y - .14) / .12) ** 2 < 1)
    # reception
    H.box(19.55, 0, 6.05, 23.45, 1.0, 6.62, T.teakdark1); f = H.wall(21.5, 0, 6.62, 0); riven(f, T, -78, 78, 0, 34, 51, None, 0, 2); f.cells(-78, 34, 0, 78, 36, 3, T.brass1); H.box(19.45, 1.0, 5.95, 23.55, 1.07, 6.78, T.teak1); H.box(19.55, .72, 5.6, 23.45, .76, 6.05, T.teak1)
    with H.group('desk_light', light=0, cut=0): f.cells(-76, 38, 0, 76, 39, 1, T.n_warm1)
    f.cells(-34, 12, 2, 34, 28, 4, T.teakdark1); f.frame(-34, 12, 34, 28, 1, 5, T.brass1); words(R, 'The Spa', 21.5, .39, 6.62 + .104, size=.22, depth=.012, mat='glow_letters', side=False, res=3)


def south(R, H, T):
    raking(H, T, (3.7, 22.1, 9.1, 25.1), ((5.0, 23.1, .55, .62, .8), (5.75, 23.5, .30, .30, .9), (7.8, 24.2, .42, .40, .85)))
    H.box(13.85, 0, 24.35, 17.15, .84, 24.85, T.teakdark1); w = H.wall(15.5, 0, 24.85, 0); slats(w, T, -66, 66, 3, 33); H.box(13.75, .84, 24.25, 17.25, .90, 24.95, T.honed1); b = H.wall(15.5, 0, 24.35, 180); slats(b, T, -66, 66, 3, 33); H.box(13.8, .80, 24.3, 17.2, .84, 24.9, T.brass1)
    with H.group('bar_light', light=0, cut=0): H.box(13.9, .76, 24.86, 17.1, .78, 24.89, T.n_warm1)
    w.cells(-22, 9, 3, 22, 27, 5, T.teakdark1); w.frame(-22, 9, 22, 27, 1, 6, T.brass1); words(R, 'Tea', 15.5, .335, 24.85 + .129, size=.26, depth=.012, mat='glow_letters', side=False, res=3)
    # behind the bridge of the eye: still water with stepping stones and lights
    H.box(X0, -.45, 28.6, X1, 0, Z1, None); H.box(X0, -.5, 28.6, X1, -.40, Z1, T.wetslate); H.box(X0, -.45, 28.3, X1, .12, 28.6, T.riven1); H.box(X0, .12, 28.25, X1, .16, 28.65, T.honed1); g = np.random.default_rng(9)
    for x, z in ((5, 29.6), (6.3, 30.3), (7.6, 29.7), (9.0, 30.4), (20.8, 30.3), (22.2, 29.7), (23.6, 30.4), (25, 29.8)): H.shape_(x - .5, -.4, z - .5, x + .5, .04, z + .5, T.honed1, lambda X, Y, Z: np.hypot(X - x, Z - z) < .44 + .04 * np.sin(5 * np.arctan2(Z - z, X - x) + x))
    for q in ((4.0, 10.2, 5.0, 11.0), (4.0, 13.7, 5.0, 14.5)): H.box(3.72, 0, q[1] + .1, 5.25, .36, q[3] - .1, T.riven1); H.box(3.77, .30, q[1] + .15, 5.2, .36, q[3] - .15, T.soil1)
    H.box(26.15, 0, 18.15, 26.85, .36, 19.85, T.riven1); H.box(26.2, .30, 18.2, 26.8, .36, 19.8, T.soil1); H.box(11.75, 0, 2.3, 13.45, .36, 2.95, T.riven1); H.box(11.8, .30, 2.35, 13.4, .36, 2.9, T.soil1)


def things(R, H, T):
    put = putter(R); put('calm_bed', (5.6, 8.9, 90), (5.6, 12.4, 90), (5.6, 15.9, 90), crisp=1); put('calm_bamboo', (4.48, 10.6, 0, .86, .33), (4.48, 14.1, 180, .86, .33), (26.5, 19.0, 90, .95, .33), (12.6, 2.62, 0, 1.05, .33), (1.9, 8.6, 0, 1.15, .05), (1.8, 11.0, 180, 1.2, .05), (1.8, 13.8, 0, 1.15, .05), (1.9, 17.2, 180, 1.2, .05))
    put('calm_robes', (25.9, 5.4), (3.32, 18.9, 90), crisp=1); put('calm_stones', *[(x, z, 70 * i, .95) for i, (x, z) in enumerate(ROCKS)]); put('calm_lanterns', *[(x, z, 25 * i) for i, (x, z) in enumerate(LAMPS)]); put('calm_candles', (10.6, 4.0), (9.9, 26.8), (9.9, 24.2), (23.7, 25.8)); put('orchid_bowl', (17.4, 5.4, 0, 1.6), (6.4, 26.9, 40, 1.6), (12.6, 24.6, 80, 1.6), (18.4, 24.6, 120, 1.6), (21, 26.9, 160, 1.6), (22.9, 6.35, 30, .9, 1.07))
    R.thing('lounger_spa', 'lounger', False, tint=lin(0xe6eadc)[:3]); [R.put('lounger_spa', 24.8, z, -90, 1, 0) for z in (9, 11, 13, 15, 17)]; put('towel_stack', (26.3, 10, 0, .9, .53), (26.3, 14, 0, .9, .53)); [turned(H, 26.3, 0, z, [(0, .04, .20, T.brass1), (.04, .48, .03, T.brass1), (.48, .53, .28, T.honed1)]) for z in (10, 14)]
    put('calm_tea', (15.5, 24.6, 180, 1, .90), crisp=1); put('desk_bell', (20.2, 6.4, 0, 1, 1.07)); put('potted_palm_l', (3.8, 26.9), (26.3, 26.9)); R.thing('daybed_sage', 'calm_daybed', False, tint=lin(0xdfe6cf)[:3]); [R.put('daybed_sage', x, 23.2, 0, 1, 0) for x in (22, 25.4)]
    R.thing('lotus_rose', 'calm_lotus', False, tint=[1, 1, 1], mirror=0); R.thing('lotus_cool', 'calm_lotus', False, tint=lin(0xd6e6ff)[:3], mirror=0); g = np.random.default_rng(12)
    for name, cx, n in (('lotus_rose', 11.5, 9), ('lotus_cool', 18.5, 7)):
        got = []
        while len(got) < n: x, z = cx + g.uniform(-2.1, 2.1), g.uniform(11.6, 18.0); (all(math.hypot(x - a, z - b) > 1.0 for a, b in got) and all(math.hypot(x - a, z - b) > .7 for a, b in ((11, 14.4), (12.4, 16.2), (19.4, 16.4)))) and got.append((x, z))
        [R.put(name, float(x), float(z), 40 * i, 1.0, LEVEL - .005) for i, (x, z) in enumerate(got)]
    for i, (x, z) in enumerate(((4.4, 30.8), (8.3, 31.2), (11.2, 29.8), (13.4, 31.0), (15.6, 30.0), (17.8, 31.1), (19.8, 29.6), (24.4, 31.2))): R.put('lotus_rose', x, z, 50 * i, 1.0, -.13)
    for i, (x, k, t) in enumerate(((13.4, 1, 0), (17.6, 1, 90))): H.box(x - .8, 0, 27.15, x + .8, .32, 27.65, T.riven1); H.box(x - .75, .27, 27.2, x + .75, .32, 27.6, T.soil1); R.thing('calm_bamboo_low', 'calm_bamboo', False); R.put('calm_bamboo_low', x, 27.4, 180 * i, .42, .30)


def lights(R):
    L = lambda x, y, z, to, p, size=(1, 1), c=WARM, layer='always': R.lamp('area', layer, at=(x, y, z), to=to, power=p, size=size, color=c); S = lambda x, y, z, to, p, a=70, c=WARM, layer='always': R.lamp('spot', layer, at=(x, y, z), to=to, power=p, angle=a, blend=.9, radius=.08, color=c)
    # the day behind the lattice, slats of sun over the floor, a cool breath from the paper
    for z in (7.8, 10.6, 13.4, 16.2, 18.8): R.lamp('spot', 'lamp_day', at=(1.05, TOP + .1, z), to=(1, -.92, .06), power=420, angle=74, blend=.6, radius=.025, color=SUN); L(1.9, TOP + .1, z, (0, -1, 0), 46, (1.6, 2.4), DAY, 'lamp_day'); L(3.25, 2.5, z, (1, -.15, 0), 15, (2.6, 3.4), DAY, 'lamp_day'); S(2.3, .15, z, (-.45, 1, 0), 10, 90, (1, .74, .44))
    for x in (6.5, 11.5, 18.5, 24):
        for z in (6.5, 13.5, 20.5, 26.5): L(x, TOP - .25, z, (0, -1, 0), 12, (3.4, 4.6), DAY, 'lamp_day'); L(x, TOP - .25, z, (0, -1, 0), 8, (3.4, 4.6), GLOW)
    # pools: lamps under the water, warm left, cold right
    for i, (x0, z0, x1, z1) in enumerate(WATER): c = COLD if i else HOT; L((x0 + x1) / 2, -.2, (z0 + z1) / 2, (0, -1, 0), 44, (4.2, 7), c); [L((x0 + x1) / 2, -.16, z, (0, 1, s * .2), 9, (4.0, .5), c) for z, s in ((12, 1), (15, 0), (18, -1))]; S((x0 + x1) / 2, 4.2, 12.6, (0, -1, -.62), 60, 60, GLOW)
    # stone and water in the north
    for x in (19.2, 21, 23, 24.8): S(x, 3.40, 2.86, (0, -1, -.10), 26, 100, GLOW); S(x, .3, 2.92, (0, 1, -.22), 10, 100, (.55, .95, 1))
    S(21.5, 4.2, 8.6, (0, -1, -.70), 85, 60, GLOW); L(6.8, 2.30, 3.8, (0, -1, 0), 34, (5, 1.6), (1, .80, .56)); L(6.8, 2.0, 4.9, (0, -.3, -1), 8, (5, .5), GLOW); L(15.5, 2.9, 1.6, (0, -1, .35), 26, (2.6, .5), GLOW); S(15, 4.2, 12.2, (0, -.75, -1), 120, 46, GLOW); S(15, .1, 7.4, (0, .8, 1), 26, 70, WARM)
    for x, z in LAMPS: R.lamp('point', 'always', at=(x, .8, z + .3), power=6, radius=.18, color=WARM)
    for x, z in ((10.6, 4.0), (9.9, 26.8), (9.9, 24.2), (23.7, 25.8)): R.lamp('point', 'always', at=(x, 1.0, z), power=5, radius=.10, color=(1, .66, .34))
    # beds, chairs, tea, gravel
    for z in (8.9, 12.4, 15.9): S(5.8, 4.2, z + .9, (-.05, -1, -.25), 42, 56, GLOW)
    for z in (9, 12, 15, 17.5): S(24.6, 4.2, z + .8, (.12, -1, -.2), 34, 66, GLOW); S(26.55, .2, z, (.40, 1, 0), 8, 90, WARM)
    S(15.5, 4.2, 26.3, (0, -1, -.55), 70, 56, GLOW); S(4.2, 3.9, 26.0, (.55, -1, -.6), 80, 56, GLOW); S(23.7, 4.2, 25.2, (0, -1, -.5), 74, 70, GLOW); S(25.9, 4.0, 7.0, (0, -1, -.6), 36, 60, GLOW); [S(x, 4.2, 23.0, (0, -1, -.3), 36, 80, GLOW) for x in (11, 18.8)]; L(15, 4.0, 32.0, (0, -.5, -1), 34, (18, .8), (1, .94, .86)); [L(x, .8, 31.0, (0, -1, -.1), 5, (6, 1.6), HOT) for x in (6, 15, 24)]


def life():
    steam = [[11.5, .05, z, 3.6, 1.7, .55] for z in (12.4, 14.6, 16.8)] + [[10.0, .05, 13.6, 2.6, 1.5, .45], [13.0, .05, 15.8, 2.6, 1.5, .45], [6.8, .7, 4.2, 4.6, 1.9, .60], [5.0, .5, 4.6, 2.6, 1.9, .5], [8.6, .5, 4.6, 2.6, 1.9, .5]]
    return dict(sky=[.72, .95, .98], steam=steam, falls=[[18.1, 2.70, 25.9, 2.70, .2, 3.45], [10.05, 10.72, 12.95, 10.72, -.12, .70], [17.05, 10.72, 19.95, 10.72, -.12, .70]],
        basins=[dict(box=[9, 10.0, 14, 19], y=LEVEL, tint=[.02, .22, .20], alpha=.30), dict(box=[16, 10.0, 21, 19], y=LEVEL, tint=[.02, .16, .26], alpha=.32), dict(box=[17.9, 2.5, 26.1, 2.95], y=.24, tint=[.02, .10, .10], alpha=.4), dict(box=[3, 28.6, 27, 32.4], y=-.12, tint=[.01, .07, .07], alpha=.5)])
