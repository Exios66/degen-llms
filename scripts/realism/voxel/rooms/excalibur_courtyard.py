"""The court of the white castle in cubes: a keep with a crowd of coloured cones, a throne under a canopy between two moats, a dragon in one, a sword in the other, lists of red and blue for the joust, stables, butts, tents, a mead bar under beams, minstrels, a long board, all on flagstones and tan, lit by torches and strings of lamps."""
import math
import numpy as np
from shapes import quad, at, letters, join, floor
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_castle import *

X0, X1, Z0, Z1 = -4, 34, -4, 33; BOX = (X0, X1, Z0, Z1); MOON = (1, .84, .60); WARM = (1, .72, .38); FIRE = (1, .56, .20)
TORCHES = [(12, 6.6), (18, 6.6), (4.2, 26.2), (25.8, 26.2)]; WALLT = [(3.35, z, 90) for z in (8.4, 12.9, 16.2, 22.0)] + [(26.65, z, -90) for z in (6.9, 12.0, 20.8, 23.2)]


def build(R):
    outdoors(R, 'excalibur_courtyard', 38, ['strip_excalibur']); R.layers['lamp_streets']['gain'] = 1.25; R.extra['sunFrom'] = [.75, 1.0]; R.world['fill'] = dict(day_noon=1.45, day_morning=1.45, day_gold=1.45, day_dawn=1.35, day_dusk=1.25); R.world['low'] = dict(day_gold=(285, 25, .85), day_dawn=(80, 13, .5)); R.keep = ['stripFireworks', 'birdFlock', 'stripRider:live']; R.extra['materials'] = INKS; R.extra.pop('road', None); R.volume = (2, 2, 28, 30, 2.0, [.4, 1.4, 3.2, 6.0]); R.probes = [((15, 2.4, 14), (-40, 0, -14), (70, 40, 60))]
    R.views = dict(game=((15, 5.4, 22), (15, 1.8, 9), 46), south=((15, 6.0, 33), (15, 1.4, 18), 46), throne=((15, 2.2, 13.4), (15, 2.2, 4), 54), dragon=((11.6, 2.0, 9.6), (6.6, 1.5, 4), 54), lake=((19, 2.0, 9.6), (24, 1.4, 3.6), 54), lists=((15, 2.6, 17.5), (15, 1.2, 9.6), 50), west=((12, 2.8, 25), (4.6, 1.2, 17), 52), east=((18, 2.8, 25), (25.4, 1.2, 17), 52), mead=((13.4, 2.4, 27), (11.8, 1.2, 20), 50), stable=((9, 2.0, 13.4), (3.6, 1.1, 10), 54), top=((15, 28, 30), (15, 0, 14.5), 54))
    H = R.hall = masonry.Hall((X0, -.5, Z0), (X1, 7.4, Z1)); H.box(X0, 0, Z0, X1, 7.4, Z1, None); H.seeds = [(15, 3, 9), (15, 3, 24)]; T = castle(H, looks(H)); T.straw = H.look([0xd9b45a, 0xc9a148, 0xe6c674], speck([3, 2, 2], 221), rough=.95, vary=.12)
    ground(R, H, T); walls(R, H, T); keep(R, H, T); 
    with H.group('lists', cut=0, light=1): lists(R, H, T)
    mead(R, H, T); small(R, H, T); strings(R); lights(R); plants(R)
    g = lambda m, q, y, c, d=2: [R.add(m, floor(*a, y).tint(c), dens=d, atlas=1, mirror=0) for a in q]; g('lawn', [(-60, Z1, 90, 60), (-60, -30, 90, Z0), (-60, Z0, X0, Z1), (X1, Z0, 90, Z1)], 0, (.34, .62, .28))
    lean(R, dear=.7, W=7.5, smooth=0, rough=.32)


def ground(R, H, T):
    G = Ground(H, (X0, Z0, X1, Z1), TONES + KEEP); on = G.on; X, Z = G.X, G.Z; n = noise(X * .7, Z * 0, Z * .7, 11); every = on(-BIG, -BIG, BIG, BIG); G.paint(every, 'turf'); G.paint(every & (n > .30), 'turf2'); flags(G, on(3, 3, 28.6, 27.6), 3); flags(G, on(12.6, 27, 17.4, BIG), 9)
    # tan for the joust, grit round the tents, a square of slate and chalk before the bar
    q = (6.4, 7.9, 23.6, 12.75); m = on(*q); G.paint(m, 'tan'); w = np.mod(Z + .10 * np.sin(X * 1.7), .45); G.paint(m & (w < .12), 'tan2'); r = noise(X * 1.4, Z * 0, Z * 3, 45); G.paint(m & (r > .42), 'tan2'); G.edge(q, [(0, 2, 'joint'), (2, 5, 'chalk_pave'), (5, 6, 'crimson')])
    for x, z in ((5.8, 18.6), (24.4, 18.7)): d = np.hypot(X - x, Z - z); G.paint((d < 2.55) & on(3, 3, 27.5, 27), 'slate'); G.paint((d < 2.45) & on(3, 3, 27.5, 27), 'grit'); a = np.degrees(np.arctan2(X - x, Z - z)); G.paint((d < 2.45) & (d > 1.9) & on(3, 3, 27.5, 27) & (np.mod(a, 15) < 7.5), 'crimson' if x < 15 else 'royal'); G.paint((d < 1.9) & (d > 1.83), 'gilt')
    m = on(8.6, 17.8, 13.4, 23.0); k = (np.floor((X - 8.6) / .40) + np.floor((Z - 17.8) / .40)) % 2 == 0; G.paint(m, 'chalk_pave'); G.paint(m & k, 'slate'); G.edge((8.6, 17.8, 13.4, 23.0), [(0, 2, 'gilt'), (2, 5, 'crimson'), (5, 6, 'gilt')])
    heraldic(G, (13.4, 12.75, 16.6, 27.6), 'z'); heraldic(G, (16.6, 14.0, 30, 16.6), 'x', 15.3); heraldic(G, (3.0, 14.0, 13.4, 16.6), 'x', 15.3); heraldic(G, (13.4, 6.4, 16.6, 7.9), 'z'); G.paint(np.hypot(X - 15, Z - 24.4) < 1.98, 'slate')
    with H.group('floor', mirror=1, cut=0, light=4): G.lay(T); G.fine(15, 24.4, tudor(1.9), T, ROSE)
    roundwords(R, 'EXCALIBUR', 15, 24.4, 1.62, .24, 0, top=True, mat='glow_letters'); roundwords(R, 'LAS VEGAS', 15, 24.4, 1.62, .24, 180, mat='glow_letters')


def walls(R, H, T):
    curtain(H, T, 2.2, 11.3, 2.55, 3.1, .6, 'x', 'ns', 's', 2.3, 0); curtain(H, T, 18.7, 27.8, 2.55, 3.1, .6, 'x', 'ns', 's', 2.3, 1); curtain(H, T, 2.6, 27.6, 2.65, 2.55, .6, 'z', 'we', 'e', 2.5, 1); curtain(H, T, 2.6, 13.2, 27.35, 2.55, .6, 'z', 'we', 'w', 2.5, 0); curtain(H, T, 17.8, 27.6, 27.35, 2.55, .6, 'z', 'we', 'w', 2.5, 1)
    f, c = gatehouse(R, H, T, 27.45, 15.5, -90, gap=2.8, d=1.0, h=4.1, door=2.85, side=.45); words(R, 'The Strip', 27.45 - .5 - .004, c * CELL - .14, 15.5, -90, .34, .02, 'glow_letters', res=3); drawbridge(H, T, 27.95, 14.1, 31.5, 16.9, .05, 'x')
    for z in (14.3, 16.7): chain(H, T, (28.0, 2.9, z), (30.8, .15, z), .05)
    # south: low walls to both sides of the way out of the picture
    with H.group('south', cut=0, light=1, dear=.7):
        for a, b in ((2.4, 12.6), (17.4, 27.6)): curtain(H, T, a, b, 27.45, .55, .4, 'x', 'nsew', '', 2.4, 0, win=False, foot=.20, tooth=.30)
    for x, z, r in WALLT:
        w = H.wall(x - (.40 if r > 0 else -.40), 0, z, r); w.cells(-3, 62, 0, 3, 66, 12, T.forged1); w.cells(-2, 66, 8, 2, 78, 12, T.oak1); w.cells(-3, 78, 7, 3, 82, 13, T.forged1)


def keep(R, H, T):
    """the gate of the hall behind the throne, its mass with windows; the towers are things"""
    H.box(11.2, 0, .4, 18.8, 5.3, 2.5, T.chalk); H.box(11.1, 0, .4, 18.9, .5, 2.6, T.rubble1); battlements(H, T, (11.2, .4, 18.8, 2.5), 5.3, 'nsew', h=.55); f, c = gatehouse(R, H, T, 15, 2.35, 0, gap=3.0, d=1.0, h=4.3, door=3.1, side=.55); words(R, 'Excalibur', 15, c * CELL - .17, 2.35 + .5 + .004, size=.44, depth=.02, mat='glow_letters', res=3)
    H.box(13.4, 0, .9, 16.6, 3.2, 2.0, None); w = H.wall(15, 0, .9, 0); w.cells(-60, 0, -1, 60, 128, 0, T.oak1, 'full'); [w.cells(u, 0, 0, u + 1, 128, 1, T.oak_dark1) for u in range(-60, 61, 8)]; [w.cells(-56, v, 0, 56, v + 5, 2, T.forged1) for v in (18, 60, 98)]; [w.cells(u - 1, v + 1, 2, u + 1, v + 3, 3, T.gild1) for v in (18, 60, 98) for u in range(-52, 56, 8)]; w.cells(-1, 0, 0, 1, 128, 2, T.oak_dark1)
    for s in (-1, 1): w = H.wall(15 + s * 3.0, 0, 2.5, 0); lancets(w, T, 0, 100, 46, 12, pair=False); shield(w, T, 0, 158, 0 if s < 0 else 1, 34)
    # behind: the upper house, white, with a row of lit windows
    H.box(6.5, 0, -3.2, 23.5, 6.0, -1.0, T.chalk); battlements(H, T, (6.5, -3.2, 23.5, -1.0), 6.0, 'nsew', h=.55); w = H.wall(15, 0, -1.0, 0); [lancets(w, T, u, 160, 50, 12) for u in range(-280, 281, 80)]
    # the dais, the canopy
    block(H, T, (12.7, 3.9, 17.3, 6.3), [(0, .15, 0, T.rubble1), (.15, .20, .025, T.chalk_trim1)]); block(H, T, (13.2, 3.9, 16.8, 5.9), [(.20, .35, 0, T.rubble1), (.35, .40, .025, T.chalk_trim1)]); H.box(14.4, .40, 3.9, 15.6, .425, 5.9, T.crimson1); H.box(14.4, .20, 5.9, 15.6, .225, 6.3, T.crimson1)
    with H.group('canopy', cut=1, gives=1):
        for x in (13.5, 16.5):
            for z in (4.0, 5.5): H.box(x - .05, .40, z - .05, x + .05, 3.0, z + .05, T.gild1)
        H.box(13.4, 3.0, 3.9, 16.6, 3.1, 5.6, T.gild1); H.shape_(13.2, 3.1, 3.7, 16.8, 3.9, 5.8, T.crimson1, lambda X, Y, Z: np.maximum(np.abs(X - 15) / 1.6, np.abs(Z - 4.75) / .86) < (1 - (Y - 3.1) / .85) ** .8)
        for w, L in H.faces((13.4, 3.9, 16.6, 5.6), 2.7).values(): n = q_(L); X, Y = np.meshgrid(np.arange(n) + .5, np.arange(12) + .5, indexing='ij'); p = n / max(1, round(n / 12)); u = np.abs(np.mod(X, p) - p / 2) / (p / 2); M = Y > 7 * (1 - np.clip(1 - u ** 2, 0, 1)) ; k = np.floor(X / p) % 2 == 0; masked(w, M & k, 0, 0, -1, 1, T.crimson1); masked(w, M & ~k, 0, 0, -1, 1, T.chalk_trim1); w.cells(0, 11, -1, n, 12, 2, T.gild1)
        H.box(13.6, 1.1, 3.9, 16.4, 3.0, 3.95, T.plum1); w = H.wall(15, 1.1, 3.95, 0); shield(w, T, 0, 50, 3, 26); [w.cells(u, 0, 0, u + 2, 76, 1, T.gild1) for u in (-52, 50)]
    # the moats
    for q in ((3.1, 3.05, 9.95, 5.95), (20.05, 3.05, 26.9, 5.95)): basin(H, T, q, .25)


def lists(R, H, T):
    """the barrier between the two riders, painted in red and blue; low rails with shields to both sides"""
    y0, y1 = .15, 1.15
    H.box(8.0, y0, 10.35, 22.0, y1, 10.40, T.chalk_trim1); w = H.wall(15, 0, 10.40, 0)
    for r, wl in ((0, H.wall(15, 0, 10.40, 0)), (180, H.wall(15, 0, 10.35, 180))): [wl.cells(-280 + 20 * i, 8, 0, -260 + 20 * i, 42, 1, (T.crimson1, T.chalk_trim1, T.royal1, T.chalk_trim1)[i % 4]) for i in range(28)]; wl.cells(-280, 42, 0, 280, 46, 2, T.gild1); wl.cells(-280, 6, 0, 280, 8, 2, T.oak1)
    for x in np.arange(8, 22.1, 2): H.box(x - .05, 0, 10.30, x + .05, 1.25, 10.45, T.oak1); H.box(x - .05, 1.25, 10.30, x + .05, 1.325, 10.45, T.gild1)
    for z in (8.05, 12.55):
        for x in np.arange(7, 23.1, 1.6): H.box(x - .05, 0, z - .05, x + .05, .85, z + .05, T.oak1)
        H.box(7, .75, z - .025, 23, .85, z + .025, T.oak1); H.box(7, .40, z - .025, 23, .475, z + .025, T.oak1); w = H.wall(15, 0, z + .025, 0); [shield(w, T, int(64 * (i - 4.5)), 14, i % 4, 18) for i in range(10)]


def mead(R, H, T):
    """an open bar under a tiled roof on four oak posts; the counter is a ring, the keeper stands in it"""
    x0, z0, x1, z1 = 9.9, 19.4, 14.1, 21.8; q = (x0, z0, x1, z1); O, D_, G = T.oak1, T.oak_dark1, T.gild1; H.ring((x0 + .05, z0 + .05, x1 - .05, z1 - .05), 0, .12, .40, T.rubble1); H.ring((x0 + .05, z0 + .05, x1 - .05, z1 - .05), .12, 1.0, .38, T.oak); H.ring(q, 1.0, 1.075, .50, D_); H.ring((x0 - .025, z0 - .025, x1 + .025, z1 + .025), 1.0, 1.025, .3, G)
    for w, L in H.faces((x0 + .05, z0 + .05, x1 - .05, z1 - .05)).values(): n = q_(L); k = max(2, round(n / 40)); [(w.frame(int(n * i / k) + 3, 9, int(n * (i + 1) / k) - 3, 36, 2, 1, D_), shield(w, T, int(n * (i + .5) / k), 12, i % 4, 20)) for i in range(k)]
    with H.group('mead_roof', cut=1, gives=1):
        for x in (x0 + .12, x1 - .12):
            for z in (z0 + .12, z1 - .12): H.box(x - .075, 1.075, z - .075, x + .075, 2.45, z + .075, O); H.box(x - .10, 2.35, z - .10, x + .10, 2.45, z + .10, D_)
        H.box(x0 - .1, 2.45, z0 - .1, x1 + .1, 2.60, z1 + .1, O); H.box(x0 + .1, 2.44, z0 + .1, x1 - .1, 2.55, z1 - .1, None); a = (z1 - z0) / 2 + .45; zc = (z0 + z1) / 2; H.shape_(x0 - .4, 2.60, zc - a, x1 + .4, 3.65, zc + a, T.crimson1, lambda X, Y, Z: (np.abs(Z - zc) < a * (1 - (Y - 2.6) / 1.05) + .02) & (np.abs(Z - zc) > a * (1 - (Y - 2.6) / 1.05) - .16))
        for y in np.arange(2.70, 3.6, .15): e = a * (1 - (y - 2.6) / 1.05) + .025; [H.box(x0 - .4, y, zc + s * e - .025, x1 + .4, y + .025, zc + s * e + .025, T.brick1) for s in (-1, 1)]
        H.box(x0 - .45, 3.55, zc - .10, x1 + .45, 3.70, zc + .10, G); [H.shape_(x - .05, 2.6, zc - a, x + .05, 3.6, zc + a, T.chalk_trim1, lambda X, Y, Z: np.abs(Z - zc) < a * (1 - (Y - 2.6) / 1.05) - .1) for x in (x0 - .3, x1 + .3)]
        b = H.wall((x0 + x1) / 2, 2.12, z1 - .02, 0); b.cells(-46, 0, 0, 46, 15, 2, D_); b.frame(-48, -2, 48, 17, 2, 3, G)
    words(R, 'Mead', (x0 + x1) / 2, 2.17, z1 - .02 + .054, size=.30, depth=.006, mat='glow_letters', side=False, res=3, cut=0, gives='mead_roof')
    # casks on a rack in the middle of the ring
    xc = (x0 + x1) / 2; H.box(xc - 1.0, 0, zc - .30, xc + 1.0, .45, zc + .30, D_)
    for i in range(3):
        x = xc - .62 + .62 * i; H.shape_(x - .30, .45, zc - .40, x + .30, 1.05, zc + .40, T.oak1, lambda X, Y, Z: np.hypot(X - x, Y - .75) < .29 - .10 * ((Z - zc) / .40) ** 2); [H.shape_(x - .30, .45, z - .025, x + .30, 1.05, z + .025, T.forged1, lambda X, Y, Z: np.hypot(X - x, Y - .75) < .305 - .10 * ((z - zc) / .40) ** 2) for z in (zc - .25, zc + .25)]; H.box(x - .025, .62, zc + .40, x + .025, .70, zc + .50, G)
    for i, (x, z) in enumerate(((10.3, 21.55), (11.5, 21.6), (12.9, 21.55), (13.8, 20.9), (10.2, 20.2))): turned(H, x, 1.075, z, [(0, .125, .05, T.oak1), (.125, .15, .055, T.chalk_trim1), (.025, .05, .06, T.gild1)])


def small(R, H, T):
    # the stables: three boxes under a pent roof, along the west wall
    with H.group('stable', cut=1):
        H.box(3.0, 0, 8.1, 3.15, 2.2, 12.7, T.oak); [H.box(3.0, 0, z - .05, 4.75, 2.0, z + .05, T.oak) for z in (8.15, 9.65, 11.15, 12.65)]; [H.box(4.70, 0, z - .06, 4.85, 2.05, z + .06, T.oak_dark1) for z in (8.15, 9.65, 11.15, 12.65)]; H.shape_(2.95, 1.9, 7.9, 5.2, 2.6, 12.9, T.straw, lambda X, Y, Z: np.abs(Y - (2.5 - .22 * (X - 3.0))) < .06); H.box(4.70, 2.05, 8.1, 4.85, 2.15, 12.7, T.oak_dark1); H.box(3.15, 0, 8.2, 4.6, .10, 12.6, T.straw)
    for x, z, h in ((11.65, 6.35, 3.75), (18.35, 6.35, 3.75), (12.45, 13.3, 4.25), (17.55, 13.3, 4.25)): H.box(x - .035, 0, z - .035, x + .035, h, z + .035, T.gild1); H.box(x - .10, 0, z - .10, x + .10, .10, z + .10, T.rubble1); H.box(x - .06, h, z - .06, x + .06, h + .10, z + .06, T.crimson1)
    # notices, the stage, beds, stands of torches and suits
    with H.group('notices', cut=1, gives=1): [H.box(x - .05, 0, 16.75, x + .05, 2.0, 16.85, T.oak1) for x in (20.55, 22.45)]; H.box(20.5, .75, 16.8, 22.5, 1.75, 16.85, T.oak1); H.box(20.4, 1.95, 16.65, 22.6, 2.05, 17.0, T.crimson1); H.box(20.45, 1.75, 16.8, 22.55, 1.95, 16.875, T.royal1); w = H.wall(21.5, 0, 16.85, 0); [w.cells(u, v, 0, u + a, v + b, 1, k) for u, v, a, b, k in ((-36, 34, 18, 30, T.chalk_trim1), (-14, 38, 20, 26, T.flag31), (10, 33, 14, 20, T.chalk_trim1), (27, 40, 11, 24, T.gild1), (10, 56, 13, 10, T.crimson1))]; [w.cells(u + 2, v, 1, u + n, v + 1, 2, T.slate1) for u, n, vs in ((-36, 16, range(40, 56, 4)), (-14, 18, range(42, 58, 4)), (10, 12, range(37, 50, 4))) for v in vs]
    words(R, 'Red v Blue', 21.5, 1.79, 16.88, size=.13, depth=.004, mat='glow_letters', side=False, cut=0, gives='notices')
    block(H, T, (9.2, 23.3, 12.0, 25.7), [(0, .20, 0, T.oak), (.20, .25, .05, T.oak_dark1)]); w = H.wall(10.6, 0, 25.7, 0); [w.cells(u, 1, 0, u + 14, 8, 1, k) for u, k in zip(range(-54, 50, 16), (T.crimson1, T.gild1, T.royal1, T.gild1, T.plum1, T.gild1, T.crimson1))]
    for a, b in ((6.4, 11.95), (18.05, 23.6)): bed(H, T, (a, 26.05, b, 26.85), .40, 'chalk_trim1')
    for x, z in TORCHES: block(H, T, (x - .22, z - .22, x + .22, z + .22), [(0, .10, .05, T.rubble1), (.10, .30, 0, T.chalk_trim1), (.30, .35, .04, T.gild1)])


def strings(R):
    """pennants over the lists, lamps on wires over the court"""
    tri = []; C = [lin(c) for c in (0xb3202c, 0xf4ead2, 0x2350b0, 0xe2b13c)]
    for x0, x1, z, sag, y in ((3.3, 11.6, 6.35, .55, 3.7), (18.4, 26.7, 6.35, .55, 3.7), (3.3, 12.4, 13.3, .6, 4.2), (17.6, 26.7, 13.3, .6, 4.2)):
        n = 18; p = [(x0 + (x1 - x0) * i / n, y - sag * 4 * (i / n) * (1 - i / n), z) for i in range(n + 1)]
        for i, (a, b) in enumerate(zip(p, p[1:])): m = [(a[k] + b[k]) / 2 for k in range(3)]; tri.append(quad((a[0], a[1], z), (b[0], b[1], z), (m[0] + .02, m[1] - .36, z), (m[0] - .02, m[1] - .36, z)).tint(C[i % 4]))
    R.add('awning', join(tri), dens=0, mirror=0, cut=1)


CLEAR = (1, .93, .84)      # floods on the towers: white enough that blue stays blue


def lights(R):
    F = lambda x, y, z, to, p, a=64, c=MOON, l='lamp_floods': R.lamp('spot', l, at=(x, y, z), to=to, power=p, angle=a, blend=.9, radius=.07, color=c); P = lambda x, y, z, p, c=FIRE, l='lamp_streets', r=.12: R.lamp('point', l, at=(x, y, z), power=p, radius=r, color=c)
    for x, z in TORCHES: P(x, 2.15, z + .06, 9)
    for x, z, r in WALLT: P(x + (.32 if r > 0 else -.32), 2.35, z, 5)
    for x in (4.4, 6.6, 8.8, 21.2, 23.4, 25.6): F(x, .05, 3.6, (0, 1.1, -1), 4, 110)
    for z in (6.8, 10.4, 14.8, 19, 24.6): F(3.6, .10, z, (-.55, 1, 0), 3, 110)
    for z in (4.0, 7.6, 10, 19, 22, 25): F(26.4, .10, z, (.55, 1, 0), 3, 110)
    for x in (11.8, 13.4, 16.6, 18.2): F(x, .5, 3.6, ((15 - x) * .05, 1.6, -1), 10, 80, CLEAR)
    for x in (8, 11.5, 18.5, 22): F(x, 3.4, .0, (0, 1.1, -1), 20, 100, CLEAR)
    for x, z in ((9.4, 1.0), (20.6, 1.0), (4, .8), (26, .8), (13, -.6), (17, -.6), (1.0, 12), (29, 9), (29, 21), (1.0, 20)): F(x, 3.0, z + .8, (0, 1.8, -.6), 34, 60, CLEAR)
    F(7.0, .5, 6.3, (-.35, .7, -1), 16, 70, (.5, 1, .55)); F(23.2, .5, 6.2, (0, .7, -1), 12, 60, (.6, .8, 1))
    for x, z in ((5, 4.5), (8, 4.5), (22, 4.5), (25, 4.5)): R.lamp('area', 'lamp_floods', at=(x, -.05, z), to=(0, 1, .02), power=4.5, size=(2.6, 1.8), color=(.20, .70, 1))
    for x in (8, 12.7, 17.3, 22): R.lamp('area', 'lamp_streets', at=(x, 4.6, 14.2), to=(0, -1, -.35), power=26, size=(3.6, .6), color=(1, .80, .52))
    for x in (6, 12, 18, 24): R.lamp('area', 'lamp_streets', at=(x, 4.8, 26.6), to=(0, -.7, -1), power=24, size=(4, .6), color=(1, .80, .52))
    for x in (11, 13): P(x, 2.25, 20.6, 7, WARM, 'lamp_signs', .08)
    P(5.8, 2.1, 18.4, 7, WARM, 'lamp_signs', .08); P(24.4, 2.1, 18.5, 7, WARM, 'lamp_signs', .08); P(18.6, 1.9, 18.3, 5, WARM, 'lamp_signs', .08); P(3.9, 1.8, 9.6, 4, WARM, 'lamp_signs', .08); P(3.9, 1.8, 11.4, 4, WARM, 'lamp_signs', .08)
    R.lamp('area', 'lamp_signs', at=(15, 2.95, 4.9), to=(0, -1, .1), power=9, size=(2.0, .8), color=(1, .80, .52)); R.lamp('area', 'lamp_signs', at=(26.6, 3.3, 15.5), to=(-.6, -.6, 0), power=6, size=(2.2, .2), color=(1, .78, .46)); R.lamp('area', 'lamp_windows', at=(29.4, 2.4, 15.5), to=(-1, -.3, 0), power=16, size=(2.2, 1.8), color=(1, .76, .44))


def plants(R):
    put = putter(R)
    put('castle_red', (11.3, 1.2, 0), (24.0, -1.4, 0), crisp=1); put('castle_blue', (18.7, 1.2, 0), (8.4, -.9, 0)); put('castle_gold', (13.2, -1.6, 0), (16.8, -1.6, 0), (28.6, 13.2, 0)); put('castle_open', (1.9, 2.3, 0), (6.0, -1.8, 0)); put('castle_slim', (28.1, 2.3, 0), (1.7, 15.0, 0), (28.1, 18.0, 0), (21.6, -.8, 0)); put('castle_far', (.2, 7.4, 0), (-.4, 11.4, 0), (29.8, 7.6, 0), (30.0, 22, 0), (.4, 21, 0), model='castle_blue', lo=True)
    put('castle_torch', *[(x, z, 0, 1, .35) for x, z in TORCHES]); put('throne_royal', (15, 4.65, 0, 1, .425), crisp=1); put('armour_suit', (11.45, 4.05, 10), (18.55, 4.05, -10), crisp=1); put('moat_dragon', (6.6, 4.5, -25, .8, -.10), crisp=1); put('lake_sword', (23.2, 4.5, 0, 1, -.10), crisp=1); put('lotus_pads', (21, 4.2, 0, 1, -.06), (25.7, 4, 40, 1, -.06), (3.9, 5.3, 90, .8, -.06))
    put('knight_red', (10.2, 9.45, 90), crisp=1); put('knight_blue', (19.8, 11.35, -90), crisp=1); put('banner_red', (10.4, 7.25), mirror=0); put('banner_blue', (19.6, 7.25), mirror=0); put('banner_violet', (6.4, 13.6), (24, 13.2), mirror=0)
    put('horse_stall', (4.75, 8.9, 90, 1, 0), (4.75, 10.4, 90, 1, 0), crisp=1); put('archery_butt', (25.6, 8.4, -60), (25.6, 10.6, -80), mirror=0); put('hay_bales', (25.8, 12.3, 0, .8), mirror=0); put('tent_red', (5.8, 18.6), crisp=1); put('tent_blue', (24.4, 18.7), crisp=1); put('ticket_turret', (18.6, 18.4), crisp=1); put('stanchion', (17.2, 19.4), (17.2, 20.4), (17.2, 21.4), mirror=0)
    put('feast_table', (21.6, 23.4), (6, 23.8), crisp=1); put('oak_barrel', (8.55, 20.4), (9.2, 20.4), (8.6, 21.1), (9.25, 21.1), mirror=0); put('well_stone', (4.4, 7.0, 0, .82), crisp=1); put('stocks', (25, 24.6, -20), mirror=0); put('busker_case', (10.6, 24.95, 8), mirror=0); put('wizard_figure', (20.6, 21, -20), crisp=1)
    put('flowerbed_red', *row(6.6, 11.8, 26.45, .95, .30), mirror=0); put('flowerbed_petunia', *row(18.2, 23.5, 26.45, .95, .30), mirror=0); put('cypress', *[(x, z, 50 * i, s) for i, (x, z, s) in enumerate(((-.6, .2, 1.1), (1.0, -.8, 1), (3.6, -.2, 1), (26.6, -.4, 1.05), (29, -.8, 1), (31, .4, 1.1), (-1.6, 4, 1), (31.4, 11, 1.1), (30.6, 18.6, 1), (-1.4, 15.6, 1)))], lo=True)
