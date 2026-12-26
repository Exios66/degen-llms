"""The boulevard before the white castle in cubes: curtain walls of chalk with battlements, round towers under red, blue and golden cones, the gatehouse with drawbridge over a moat that is a garden now, a joust in bronze, a catapult, banners; on this side a rose of slate and gilt, a pocket fair, a look out to the south."""
import math
import numpy as np
from shapes import quad, at, letters
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_castle import *

X0, X1, Z0, Z1 = -8, 38, -3.2, 35.2; BOX = (X0, X1, Z0, Z1); MOON = (1, .84, .60); WARM = (1, .74, .42); BLUE_ = (.40, .55, 1)
LAMPS = [(x, 11.5) for x in (8.4, 12.4, 17.6, 22.2)] + [(x, 18.5) for x in (3.4, 12.4, 17.6, 26.4)]; BEYOND = [(3.4, 11.5), (-6, 11.5), (-14, 18.5), (-22, 11.5), (38, 11.5), (46, 18.5), (54, 11.5)]
TORCHES = [(24.4, 7.4), (24.4, 11.45), (12.7, 3.4), (17.3, 3.4)]


def build(R):
    outdoors(R, 'strip_excalibur', 222, ['strip_luxor', 'excalibur_courtyard']); R.extra['sunFrom'] = [.75, 1.0]; R.extra['city']['bright'] = 1.7; R.world['fill'] = dict(day_noon=2.1, day_morning=1.45, day_gold=1.45, day_dawn=1.35, day_dusk=1.25); R.world['low'] = dict(day_noon=(125, 60, 1.0), day_gold=(300, 26, .85), day_dawn=(75, 13, .5)); R.keep = ['stripTraffic', 'jetliner', 'birdFlock', 'stripFireworks']; R.extra['road'] = {'y': -D}; R.extra['materials'] = INKS; R.extra['crossing'] = {'x': [7, 23], 'door': [[13.4, 1.5, 0], [15, 1.7, 0], [16.6, 1.5, 0], [10.5, 2.2, 0], [19.5, 2.2, 0]]}      # one bus at a time, and it gives way before the gates
    R.views = dict(game=((15, 5.4, 21.5), (15, 1.6, 9), 46), south=((15, 6.4, 37), (15, 1.6, 21), 46), gate=((20.6, 2.2, 13.4), (28.5, 2.6, 8.6), 56), castle=((17, 1.8, 11), (27, 3.4, 1), 60), joust=((13, 2.2, 13), (7.2, 1.4, 6.4), 52), east=((15, 2.8, 24), (30, 2.0, 16), 56), west=((17, 2.6, 25), (3, 1.2, 17), 56), fair=((15, 3.0, 28), (7, 1.0, 21.5), 50), top=((15, 26, 33), (15, 0, 14.5), 52), rose=((15, 5, 27.5), (15, 0, 21.5), 50), arch=((15, 1.7, 9.6), (15, 2.2, 0), 58))
    R.under = [(x0 + .1, z0 + .1, x1 - .1, z1 - .1, .25, .45) for x0, z0, x1, z1 in ((6.4, 14.15, 12.3, 15.05), (17.7, 14.15, 23.6, 15.05), (3.7, 26.55, 10.3, 27.45), (19.7, 26.55, 25.3, 27.45))]
    H = R.hall = masonry.Hall((X0, -.5, Z0), (X1, 6.3, Z1)); H.box(X0, 0, Z0, X1, 6.3, Z1, None); H.seeds = [(15, 3, 9), (15, 3, 24)]; T = castle(H, looks(H))
    ground(R, H, T); north(R, H, T); middle(R, H, T); south(R, H, T); far(R, BOX, (.94, .90, .84), (.34, .62, .28), town='lawn'); onward(R, Z0, (.80, .80, .84), (.62, .08, .10), trees='cypress', size=0.9); lights(R); plants(R)
    lean(R, smooth=0, rough=.30)


def ground(R, H, T):
    G = Ground(H, (X0, Z0, X1, Z1), TONES + KEEP); on = G.on; X, Z = G.X, G.Z; every = on(-BIG, -BIG, BIG, BIG); G.paint(every, 'turf'); n = noise(X * .7, Z * 0, Z * .7, 11); G.paint(every & (n > .30), 'turf2')
    court = on(3.0, 1.0, 28.6, 12); flags(G, court, 3); verge = on(-BIG, 11.0, BIG, 12); flags(G, verge, 5)
    for z in (10.85, 11.0): G.paint(on(-BIG, z, BIG, z + .05) & ~on(12.9, 10, 17.1, 12), 'gilt')
    b = on(-BIG, 10.90, BIG, 11.0) & ~on(12.9, 10, 17.1, 12); G.paint(b, 'crimson'); G.paint(b & (np.mod(G.i, 16) < 8), 'royal')
    # the moat: raked grit between kerbs, lawns with flowers along the walls
    for q in ((18.0, 1.0, 27.7, 4.0), (25.0, 4.0, 27.7, 7.1), (3.4, 1.0, 11.6, 3.3), (3.0, 3.3, 5.0, 6.2), (8.9, 9.1, 11.9, 10.1)): m = on(*q); G.paint(m, 'turf'); G.paint(m & (n > .25), 'turf2')
    for q in ((18.4, 2.6, 25.6, 3.7), (25.6, 2.6, 26.9, 7.1)):
        m = on(*q); G.paint(m, 'grit'); w = np.mod(Z + .12 * np.sin(X * 2.2) if q[2] < 26 else X + .12 * np.sin(Z * 2.2), .30); G.paint(m & (w < .10), 'grit2')
    for q in ((18.0, 1.0, 25.0, 4.0), (3.4, 1.0, 11.6, 3.3), (8.9, 9.1, 11.9, 10.1)): G.edge(q, [(0, 2, 'chalk_pave'), (2, 3, 'joint')])
    way = on(17.0, 7.75, 25.4, 10.65); heraldic(G, (17.0, 7.75, 25.4, 10.65), 'x', 9.2); heraldic(G, (13.0, -3.2, 17.0, 12.0), 'z')
    road(G, ('chalk_pave', 'royal', 'flag3'), ('brick', 'brick2'), ((4.8, 17.1, 2.4, .5), (8.4, 13.1, 2.2, .45), (11.6, 16.9, 1.2, .5), (19.9, 12.9, 2.0, .5), (23.0, 17.2, 2.7, .5), (26.4, 13.1, 1.6, .45), (1.0, 13.2, 2.3, .4), (30.6, 17.0, 1.7, .5)))
    for x in (13.75, 16.25): w = np.abs(X - x) + np.abs(Z - 15); G.paint(on(13.1, 14, 16.9, 16) & (w < .50), 'gilt'); G.paint(on(13.1, 14, 16.9, 16) & (w < .42), 'crimson'); G.paint(on(13.1, 14, 16.9, 16) & (w < .15), 'gilt')
    s = on(-BIG, 18.15, BIG, BIG) & ~on(13, 18.15, 17, 18.65); flags(G, s, 7); G.paint(s & (Z < 18.45), 'flag3')
    b = s & (Z > 18.95) & (Z < 20.6) & ~((X > 12.75) & (X < 17.25)); G.paint(b, 'slate'); e = np.minimum(Z - 18.95, 20.6 - Z); G.paint(b & (e < .10), 'gilt'); c = b & (e > .20); k = (np.floor(X / .55) + np.floor((Z - 19.15) / .3125)) % 2 == 0; G.paint(c, 'chalk_pave'); G.paint(c & k, 'royal'); G.paint(b & (e > .15) & (e < .20), 'gilt')
    for z in (26.15, 28.05): m = s & (np.abs(Z - z) < .15); G.paint(m, 'slate'); G.paint(m & (np.abs(Z - z) < .10), 'crimson'); G.paint(m & (np.abs(Z - z) < .10) & (np.mod(G.i, 16) < 8), 'gilt')
    fair = on(3.0, 20.9, 11.2, 26.0); G.paint(fair, 'grit'); r = masonry.noise(X * 2.0, Z * 0, Z * 2.0, 44); G.paint(fair & (r > .35), 'grit2'); G.edge((3.0, 20.9, 11.2, 26.0), [(0, 2, 'joint'), (2, 3, 'chalk_pave')]); shade = on(21.5, 20.9, 27.6, 26.0); G.herringbone(shade, 'brick', 'brick2', 2); G.edge((21.5, 20.9, 27.6, 26.0), [(0, 2, 'slate'), (2, 3, 'gilt')])
    heraldic(G, (13.0, 18.65, 17.0, 28.0), 'z'); G.paint(np.hypot(X - 15, Z - 22) < 3.1, 'slate'); kerbs(G, (18.6, 22.6))
    with H.group('floor', mirror=1, cut=0, light=4): G.lay(T); G.fine(15, 22, tudor(3.0), T, ROSE)
    roundwords(R, 'EXCALIBUR', 15, 22, 2.72, .30, 0, top=True, mat='glow_letters'); roundwords(R, 'LAS VEGAS', 15, 22, 2.72, .30, 180, mat='glow_letters')


def north(R, H, T):
    # the gate towards the pyramid, curtain walls to both sides
    f, c = gatehouse(R, H, T, 15, .95, 0, gap=3.5, d=.9, h=4.05, door=2.95, side=.55); words(R, 'Luxor', 15, c * CELL - .16, f_(f, 2) + .004, size=.38, depth=.02, mat='glow_letters', res=3); curtain(H, T, X0, 11.9, .65, 1.75, .6, 'x', 'ns', 's', 2.3, 0, tooth=.45); curtain(H, T, 18.1, 28.5, .65, 1.75, .6, 'x', 'ns', 's', 2.3, 1, tooth=.45)
    # the castle to the right: the wall along the court, the gate between its towers, a keep behind
    curtain(H, T, .95, 6.55, 28.75, 2.55, .6, 'z', 'ew', 'w', 1.9, 0, tooth=.45); g, c = gatehouse(R, H, T, 28.75, 9.2, -90, gap=2.4, d=1.1, h=4.45, door=3.0, side=.45); words(R, 'Excalibur', f_(g, 0) - .004, c * CELL - .16, 9.2, -90, .40, .02, 'glow_letters', res=3)
    k = (31.0, .4, 36.6, 6.6); H.box(*k[:1], 0, k[1], k[2], 4.9, k[3], T.chalk); H.box(k[0] - .1, 0, k[1], k[2], .5, k[3] + .1, T.rubble1); battlements(H, T, k, 4.9, 'nsew', h=.55); w = H.wall(k[0], 0, 3.5, -90)
    for u in (-80, 0, 80): lancets(w, T, u, 128, 44, 12); shield(w, T, u + 40, 128, abs(u) // 80 + 1, 34) if u < 80 else None
    w = H.wall(33.8, 0, k[3], 0); [lancets(w, T, u, 128, 44, 12) for u in (-64, 0, 64)]
    # behind the arch: a hall with a carpet, torches, a door of light
    H.box(29.2, 0, 7.6, 31.9, 3.7, 10.8, T.chalk); H.box(29.2, 0, 8.0, 31.7, 3.3, 10.4, None); H.box(28.2, -.05, 8.0, 31.7, 0, 10.4, T.slate1); H.box(28.2, -.05, 8.6, 31.7, 0, 9.8, T.crimson1); [H.box(28.2, -.05, z, 31.7, 0, z + .10, T.gilt1) for z in (8.6, 9.7)]; w = H.wall(31.7, 0, 9.2, -90); w.cells(-48, 0, 0, 48, 132, 1, T.chalk1)
    with H.group('rooms', lamp='lamp_windows', light=0, cut=0): masked(w, np.abs(np.meshgrid(np.arange(-20, 20) + .5, np.arange(96) + .5, indexing='ij')[0]) < 19 * np.clip((96 - (np.arange(96) + .5)[None]) / 36, 0, 1) ** .6, -20, 0, 1, 2, T.lancet_lit1)
    w.cells(-1, 0, 2, 1, 96, 3, T.oak_dark1); [w.cells(-19, v, 2, 19, v + 1, 3, T.oak_dark1) for v in (24, 48, 68)]; [shield(w, T, s * 34, 70, i, 26, 1) for i, s in enumerate((-1, 1))]
    for z, r in ((8.0, 0), (10.4, 180)): v = H.wall(30.4, 0, z, r); [shield(v, T, u, 66, i + (r > 0), 24) for i, u in enumerate((-24, 24))]
    # the bridge of planks over the moat, its chains, sentry stones
    drawbridge(H, T, 25.4, 7.95, 28.2, 10.45, .05, 'x')
    for z in (8.15, 10.25): chain(H, T, (28.1, 2.9, z), (25.9, .18, z), .05)
    for x, z in TORCHES: block(H, T, (x - .22, z - .22, x + .22, z + .22), [(0, .10, .05, T.rubble1), (.10, .30, 0, T.chalk_trim1), (.30, .35, .04, T.gild1)])
    bed(H, T, (3.6, 2.1, 11.4, 3.1), .35, 'chalk_trim1')
    block(H, T, (2.6, 1.0, 2.9, 7.0), [(0, .15, .05, T.rubble), (.15, .55, 0, T.chalk), (.55, .575, .025, T.gild1), (.575, .65, .05, T.chalk_trim1)])


def f_(w, a): return (w.cell(0, 0, 0)[a] + w.h.lo[a]) * CELL


def middle(R, H, T):
    for a, b in ((6.4, 12.3), (17.7, 23.6)): bed(H, T, (a, 14.15, b, 15.05), .35, 'chalk_trim1')
    totem(R, H, T, .3, 7.8, 'Excalibur', 'camelot', 'royal', size=.42, spacing=1.0)
    footbridge(R, H, T, 33.2, 9.6, 20.4, 'Troll toll: one chip', tone='royal1', stone='chalk', crown=lambda q, y: battlements(H, T, q, y, 'nsew', h=.35, corbels=False))


def south(R, H, T):
    for a, b in ((3.7, 10.3), (19.7, 25.3)): bed(H, T, (a, 26.55, b, 27.45), .40, 'chalk_trim1')
    turned(H, 25, 0, 24.8, [(0, .10, .84, T.rubble1), (.10, .40, .74, T.chalk_trim1), (.25, .30, .765, T.crimson1), (.40, .45, .84, T.chalk_trim1), (.45, .475, .815, T.gild1), (.38, .475, .58, None), (.35, .40, .58, T.soil1)])
    with H.group('south', cut=0, light=1, dear=.7): curtain(H, T, 1.0, 29.0, 28.45, .55, .4, 'x', 'nsew', '', 2.4, 0, win=False, foot=.20, tooth=.30)
    [block(H, T, (x_, 18.7, x_ + .3, 28.2), [(0, .15, .05, T.rubble), (.15, .55, 0, T.chalk), (.55, .575, .025, T.gild1), (.575, .65, .05, T.chalk_trim1)]) for x_ in (28.5, 1.2)]


def lights(R):
    lamps(R, LAMPS, BEYOND); spill(R, (.62, .42, 1), (1, .40, .34)); F = lambda x, y, z, to, p, a=64, c=MOON: R.lamp('spot', 'lamp_floods', at=(x, y, z), to=to, power=p, angle=a, blend=.9, radius=.07, color=c)
    for x in (3.8, 6.4, 9.0, 11.2, 19.0, 21.4, 23.8, 26.2): F(x, .10, 1.9, (0, .85, -1), 4.4, 124)
    for z in (2.2, 4.4, 6.3): F(27.5, .10, z, (1, .9, 0), 5, 124)
    for z in (7.7, 10.7): F(27.3, .10, z, (.55, 1.3, (9.2 - z) * .2), 14, 90)
    for x, z, a in ((12.3, 1.9, -1), (17.7, 1.9, 1), (28.0, 6.6, 1), (28.0, 11.9, 1)): F(x, .10, z, (.15 * a, 1.5, -.5 if x < 20 else 0), 22, 50)
    for z in (1.2, 3.5, 5.8): F(30.2, 1.0, z, (.5, 1.2, 0), 26, 90)
    for x in (32.2, 33.8, 35.6): F(x, .4, 7.8, (0, 1.2, -.6), 24, 90)
    for x, z in ((21, 0), (24.6, -.4), (31.4, -.4), (-3.6, -.6)): F(x, .2, z + .4, (0, 1.6, -.5), 40, 56)
    F(6.2, .10, 7.6, (.5, .7, -.7), 13, 70); F(9.2, .10, 7.2, (-.5, .7, -.5), 11, 70); F(7.6, .10, 9.4, (-1, .7, 0), 8, 80); F(19.7, .10, 10.4, (0, 1, -1), 10, 90)
    for x, z in TORCHES: R.lamp('point', 'lamp_streets', at=(x, 2.15, z + .08), power=14, radius=.12, color=(1, .56, .20))
    for x, z in ((4.2, 4.6), (3.2, 14.4), (26.8, 14.4), (4.0, 25.8), (27, 20.9), (25, 25.2), (22, 2.2), (-1.5, 10.6), (34, 10.8)): F(x, .5 if (x, z) == (25, 25.2) else .12, z, (0, 1, -.08), 17, 56)
    R.lamp('area', 'lamp_windows', at=(30.6, 3.1, 9.2), to=(-.6, -1, 0), power=34, size=(1.8, 2.0), color=(1, .76, .44)); R.lamp('area', 'lamp_windows', at=(29.4, 2.2, 9.2), to=(-1, -.5, 0), power=9, size=(2.0, 1.8), color=(1, .76, .44))
    R.lamp('area', 'lamp_signs', at=(15, 3.3, 1.9), to=(0, -.55, .4), power=5, size=(3.0, .2), color=(1, .78, .46)); R.lamp('area', 'lamp_signs', at=(27.7, 3.4, 9.2), to=(-.6, -.6, 0), power=6, size=(2.0, .2), color=(1, .78, .46)); R.lamp('area', 'lamp_signs', at=(7, 1.85, 20.6), to=(0, -.4, 1), power=4, size=(1.4, .5), color=WARM); R.lamp('area', 'lamp_signs', at=(25.6, 1.6, 19.8), to=(0, -.4, 1), power=2.5, size=(1.0, .4), color=(.6, 1, .7))


def plants(R):
    g = np.random.default_rng(29); num = lambda a, b, n: g.uniform(a, b, n); put = putter(R)
    put('castle_slim', (12.2, .95, 0), (17.8, .95, 90)); put('castle_blue', (28.9, 7.25, -90), (28.9, 11.15, -90)); put('castle_red', (21.0, -1.3, 0), (30.9, 6.7, 40), (36.6, .6, 0)); put('castle_gold', (24.6, -1.9, 0), (30.9, .4, 0), (33.8, 6.6, 0)); put('castle_open', (28.7, -.4, 0)); put('castle_blue_far', (36.6, 6.4, 0), (33.6, -1.6, 0), (-3.6, -1.6, 0), model='castle_blue', lo=True)
    put('castle_torch', *[(x, z, 0, 1, .35) for x, z in TORCHES]); put('jouster_statue', (7.6, 6.0, 20), crisp=1); put('catapult', (5.6, 9.2, 100, .9), crisp=1); put('ticket_turret', (19.7, 6.55), crisp=1)
    put('banner_red', (12.45, 4.9), (17.55, 8.9), mirror=0); put('banner_blue', (12.45, 8.9), (17.55, 4.9), mirror=0); put('banner_violet', (5, 14.6), (25, 14.6), mirror=0); put('signpost_dragon', (24.3, 4.35), mirror=0); put('signpost_strip', (18.4, 25), mirror=0)
    put('martini', (25.6, 19.4, -10), crisp=1); put('wizard_figure', (10.6, 19.4), crisp=1); put('dino_figure', (18.9, 22.4, -20), crisp=1); put('busker_case', (9.6, 25.75), mirror=0); put('turkey_cart', (7, 20.4), crisp=1); put('oak_barrel', (3.7, 20.7), (4.4, 20.6), (3.8, 21.4), (4.5, 21.3), mirror=0); put('hay_bales', (11.4, 22.6, 90, .85), (4.2, 24.4, 90, .85), mirror=0); put('stocks', (21, 23.6), mirror=0)
    put('news_rack', (21.4, 19), (22.0, 19), (22.6, 19), mirror=0); put('parasol_red', (24.8, 21.4), mirror=0); put('parasol_cream', (6.8, 23.2), mirror=0); put('cafe_table', (24.8, 21.75), (6.8, 23.55), mirror=0); put('cafe_stool', (24, 21.7), (25.6, 21.7), (6.0, 23.5), (7.6, 23.5), mirror=0); put('bench', (11.7, 20.7, 90), (11.7, 24.6, 90), mirror=0); put('telescope', (12.4, 26.7, 138), (15, 26.7, 180), (17.6, 26.7, 222), mirror=0)
    put('bin', (12.45, 18.84), (17.55, 18.84), (24.6, 18.8), mirror=0); put('bollard', *[(x, 11.7) for x in (12.8, 17.2)], *[(x, 18.35) for x in (12.8, 17.2)], mirror=0)
    put('cypress', *[(x, z, 60 * i, s) for i, (x, z, s) in enumerate(((19.0, 1.75, .8), (22.6, 1.7, .8), (26.6, 1.8, .85), (26.9, 5.9, .7), (4.0, 1.7, .8), (10.9, 1.7, .8)))]); put('cypress_far', *[(x, z, 40 * i, s) for i, (x, z, s) in enumerate(((-1.4, -1.0, 1.1), (1.4, -1.8, 1.0), (5.8, -1.4, 1.1), (9.6, -2.0, 1.0), (19, -2.2, 1.0), (23, -.8, .9), (30.6, 12.4 - .6, .9), (35, 9.6, 1.1), (37.2, 9.2, 1.0), (-5.8, -.8, 1.1), (-13, 0, 1.2), (-19, 2, 1.2), (43, 2, 1.2), (49, 0, 1.3)))], model='cypress', lo=True)
    put('flowerbed_red', *row(6.5, 12.2, 14.6, .95, .25), *row(17.8, 23.5, 14.6, .95, .25), *row(18.5, 25.0, 1.45, .95, 0), mirror=0); put('flowerbed_petunia', *row(3.8, 10.2, 27.0, .95, .30), *row(19.8, 25.2, 27.0, .95, .30), *row(3.7, 11.3, 2.6, .95, .25), mirror=0); put('flowerbed_marigold', *row(9.0, 11.8, 9.6, .95, 0), (25, 24.8, 0, .85, .36), mirror=0); put('shrub_round', (18.6, 3.35, 0, .7), (24.4, 2.2, 90, .8), (27.3, 4.2, 30, .7), (3.5, 4.0, 0, .8), (3.4, 5.6, 60, .7), mirror=0); put('rocks_desert', (21.2, 3.2, 60, .5), (26.3, 5.0, 10, .5), mirror=0)
    put('palm_fan_m', (3.4, 9.0, 0, .66), (3.2, 14.6, 40, .62), (27, 14.6, 90, .62), (27.2, 20.4, 200, .66), (3.0, 26.4, 60, .64)); L = [*[(x, 15, 47 * i, .9 + .1 * (i % 3), 0) for i, x in enumerate((-4, 35, 43, -12, 52, -21, 61, -30))], *[(x, 9.6, 31 * i, .84, 0) for i, x in enumerate((40, -4, -11, 49, -19, 58, -28))], *[(x, 20.6, 57 * i, .8, 0) for i, x in enumerate((36, 43, -5, -13, 52))]]; put('palm_fan_l', *[q for q in L if -14 < q[0] < 44], lo=True, mirror=0); put('palm_more', *[q for q in L if not -14 < q[0] < 44], model='palm_fan_l', lo=True, mirror=0, fine=1)
