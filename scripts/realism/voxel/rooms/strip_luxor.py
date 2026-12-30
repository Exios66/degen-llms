"""The boulevard before the black pyramid in cubes: an avenue of ram-headed sphinxes between courts of limestone and raked sand, the great sphinx, the tall obelisk in its pool, the pylon gate of the house, desert gardens; on this side a scarab in the pavement and the house in little, of black glass. The pyramid itself with its beam stands in the picture of the town."""
import math
import numpy as np
from shapes import quad, at, letters
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_nile import *

X0, X1, Z0, Z1 = -8, 38, -3.2, 35.2; BOX = (X0, X1, Z0, Z1); SUN = (1, .80, .50); WARM = (1, .74, .42)
NEAR = 'z>27.4&g<26.4'      # the arch at the south end is not drawn while it stands between the eye and a guest north of it
LAMPS = [(x, 11.5) for x in (3.4, 8.4, 12.4, 17.6, 22)] + [(x, 18.5) for x in (3.4, 12.4, 17.6, 26.4)]; BEYOND = [(-6, 11.5), (-14, 18.5), (-22, 11.5), (38, 11.5), (46, 18.5), (54, 11.5)]


def build(R):
    outdoors(R, 'strip_luxor', 225, ['strip_sidewalk', 'strip_excalibur', 'luxor_atrium']); R.extra['sunFrom'] = [.75, 1.0]; R.layers['lamp_streets']['gain'] = 2.5; R.layers['lamp_windows']['gain'] = 1.5; R.extra['city']['bright'] = 1.9; R.world['fill'] = dict(day_noon=2.1, day_morning=1.45, day_gold=1.45, day_dawn=1.35, day_dusk=1.25); R.world['low'] = dict(day_noon=(125, 60, 1.0), day_gold=(300, 26, .85), day_dawn=(75, 13, .5)); R.keep = ['stripTraffic', 'jetliner', 'birdFlock']; R.extra['road'] = {'y': -D}; R.extra['materials'] = INKS; R.extra['crossing'] = {'x': [7, 23], 'door': [[13.4, 1.5, 0], [15, 1.7, 0], [16.6, 1.5, 0], [10.5, 2.2, 0], [19.5, 2.2, 0]]}      # one bus at a time, and it gives way before the gates
    R.views = dict(game=((15, 5.4, 21.5), (15, 1.6, 9), 46), south=((15, 6.4, 37), (15, 1.6, 21), 46), sphinx=((18.8, 1.9, 11.6), (22.4, 2.0, 4), 54), obelisk=((13.4, 1.8, 11.6), (8, 2.6, 4.6), 56), gate=((21.4, 2.0, 13), (28.5, 2.4, 8.9), 52), east=((15, 2.8, 24), (30, 2.0, 16), 56), west=((17, 2.6, 25), (3, 1.2, 17), 56), pool=((12.4, 2.6, 27), (6.8, .8, 22), 50), top=((15, 26, 33), (15, 0, 14.5), 52), rose=((15, 5, 27.5), (15, 0, 21.5), 50), arch=((15, 1.7, 9.6), (15, 2.0, 0), 58))
    R.under = [(x0 + .1, z0 + .1, x1 - .1, z1 - .1, .25, .45) for x0, z0, x1, z1 in ((7.3, 14.15, 12.3, 15.05), (17.7, 14.15, 22.9, 15.05), (4.7, 26.5, 10.3, 27.5), (17.9, 26.5, 22.9, 27.5))]
    H = R.hall = masonry.Hall((X0, -.5, Z0), (X1, 6.3, Z1)); H.box(X0, 0, Z0, X1, 6.3, Z1, None); H.seeds = [(15, 3, 9), (15, 3, 24)]; T = nile(H, looks(H))
    ground(R, H, T); north(R, H, T); middle(R, H, T); south(R, H, T); far(R, BOX, (1.04, .92, .66), (1.12, .92, .60)); onward(R, Z0, (1.0, .94, .80), (.10, .20, .62), trees='palm_fan_m', size=0.62); lights(R); plants(R)
    lean(R)


def ground(R, H, T):
    G = Ground(H, (X0, Z0, X1, Z1), TONES + FLOOR); on = G.on; X, Z = G.X, G.Z; dunes(G, on(-BIG, -BIG, BIG, BIG))
    # ── the hotel's side: a court of limestone, sand under the sphinx, the avenue, a way to the gate
    court = on(3.2, 1.0, 28.6, 12); G.slabs(court, 'lime_pave', 20, 'lime_pave2', 'rust_pave', (4, 8)); verge = on(-BIG, 11.0, BIG, 12); G.slabs(verge, 'lime_pave', 16, 'lime_pave2', None, (0, 4))
    for z in (11.0, 10.85): G.paint(on(-BIG, z, BIG, z + .05) & ~on(12.9, 10, 17.1, 12), 'granite')
    b = on(-BIG, 10.90, BIG, 11.0) & ~on(12.9, 10, 17.1, 12); G.paint(b, 'lapis'); G.paint(b & (np.mod(G.i, 8) < 4), 'ochre_pave')
    for q in ((19.9, 1.0, 27.0, 7.45), (3.4, 1.0, 11.0, 3.4), (3.4, 3.4, 5.5, 8.0)): m = on(*q); dunes(G, m)
    for q in ((19.9, 1.0, 27.0, 7.45),): G.edge(q, [(0, 2, 'granite'), (2, 3, 'ochre_pave')])
    way = on(17.0, 7.7, 28.6, 11.0); G.slabs(way, 'lime_pave2', 12, 'ochre_pave', 'lapis', (0, 2)); e = np.minimum(Z - 7.7, 11.0 - Z); G.paint(way & (e < .50), 'granite'); G.paint(way & (e < .10), 'ochre_pave'); G.paint(way & (e > .40) & (e < .50), 'ochre_pave'); s = np.abs(np.mod(X, .5) - .25) + np.abs(e - .25); G.paint(way & (s < .14), 'turq')
    procession(G, (13.0, -3.2, 17.0, 12.0), 15)
    # ── the road and the median
    road(G, ('lime_pave', 'rust_pave', 'lime_pave2'), ('brick', 'brick2'), ((2.8, 17.1, 2.6, .55), (9.4, 16.9, 2.2, .45), (11.6, 12.9, 1.2, .5), (18.9, 16.8, 1.6, .55), (22.0, 17.2, 2.7, .5), (21.4, 13.1, 2.4, .45), (6.0, 13.2, 2.3, .4), (28.6, 13.0, 1.7, .5)))
    for x in (13.75, 16.25): w = np.abs(X - x) + np.abs(Z - 15); G.paint(on(13.1, 14, 16.9, 16) & (w < .50), 'ochre_pave'); G.paint(on(13.1, 14, 16.9, 16) & (w < .42), 'lapis'); G.paint(on(13.1, 14, 16.9, 16) & (w < .15), 'ochre_pave')
    # ── the pavement on this side
    s = on(-BIG, 18.15, BIG, BIG) & ~on(13, 18.15, 17, 18.65); G.slabs(s, 'lime_pave', 20, 'lime_pave2', 'rust_pave', (0, 4)); G.paint(s & (Z < 18.45), 'lime_pave2')
    b = s & (Z > 18.95) & (Z < 20.6) & ~((X > 12.75) & (X < 17.25)); G.waves(b, 'lime_pave', 'turq', per=1.5, high=.12, band=.26); G.paint(b & (Z < 19.05), 'granite'); G.paint(b & (Z > 20.5), 'granite'); G.paint(b & (Z > 19.05) & (Z < 19.12), 'ochre_pave'); G.paint(b & (Z > 20.43) & (Z < 20.5), 'ochre_pave')
    for z in (26.15, 28.75): m = s & (np.abs(Z - z) < .15); G.paint(m, 'granite'); G.paint(m & (np.abs(Z - z) < .10) & (np.mod(G.i, 10) < 6), 'ochre_pave')
    for q in ((4.0, 20.9, 5.0, 26.0), (4.0, 25.05, 10.9, 26.0)): m = on(*q); dunes(G, m)
    shade = on(21.5, 22.3, 26.6, 26.0); G.herringbone(shade, 'brick', 'brick2', 2); G.edge((21.5, 22.3, 26.6, 26.0), [(0, 2, 'granite'), (2, 3, 'ochre_pave')]); procession(G, (13.0, 18.65, 17.0, 28.6), 15); G.paint(np.hypot(X - 15, Z - 22) < 3.1, 'granite')
    kerbs(G, (18.6, 22.6))
    with H.group('floor', mirror=1, cut=0, light=4):
        G.lay(T); G.fine(15, 22, scarab(3.0), T, SCARAB)
        for x in (21.4, 22.6, 23.8): G.fine(x, 21.25, star(), T, ['gold', 'lapis'])
    roundwords(R, 'LUXOR', 15, 22, 2.72, .30, 0, top=True, mat='glow_letters'); roundwords(R, 'LAS VEGAS', 15, 22, 2.72, .30, 180, mat='glow_letters')


def north(R, H, T):
    for x, z, w_, d, h, s in ((24.9, 2.3, 1.9, .9, .30, 1), (20.9, 6.4, .9, .8, .15, 2), (4.4, 2.2, .9, 1.0, .30, 3), (9.4, 1.75, 1.5, .7, .25, 4), (4.4, 5.6, .8, 1.6, .20, 5), (1.6, 5.4, 1.6, 2.4, .35, 6), (32.6, 4.4, 2.6, 2.6, .40, 7), (-3.6, 3.6, 3.2, 2.0, .45, 8), (34.0, 9.4, 2.6, .9, .20, 9)): drift(H, T, x, z, w_, d, h, s)
    # the arch towards Mandalay Bay, garden walls to both sides, a second pair of low walls down the avenue
    f, v0, v1, top = pylon(R, H, T, 15, .95, 0, gap=3.7, tower=1.5, d=.9, h=4.35, door=3.05, k=.8, seed=3, figures=(0, 1), both=False)
    wings(f, T, 0, v1 + 14, 52, 6, 8); f.cells(-66, v0 + 5, -1, 66, v1 - 4, 0, T.lapis1, 'full'); f.frame(-68, v0 + 3, 68, v1 - 2, 2, 1, T.ink_gold1)
    words(R, 'Mandalay Bay', 15, (v0 + v1) * CELL / 2 - .115, .95 + .45 - .15 + .004, size=.30, depth=.03, mat='glow_letters', res=3); 
    enclosure(H, T, X0, 11.55, .65, 2.35, .6, 1, 'x', 'ns', 's'); enclosure(H, T, 18.45, 28.4, .65, 2.35, .6, 2, 'x', 'ns', 's')
    # the gate of the house, looking west, and the wall that carries it on
    f, v0, v1, top = pylon(R, H, T, 28.55, 9.35, -90, gap=2.4, tower=1.35, d=1.1, h=4.95, door=3.05, k=.9, seed=5, figures=(2, 0), both=False); wings(f, T, 0, v1 + 15, 44, 7, 8); f.cells(-40, v0 + 5, -1, 40, v1 - 4, 0, T.lapis1, 'full'); f.frame(-42, v0 + 3, 42, v1 - 2, 2, 1, T.ink_gold1)
    words(R, 'LUXOR', 28.55 - .55 + .15 - .004, (v0 + v1) * CELL / 2 - .17, 9.35, -90, .38, .03, 'glow_letters', res=3)
    enclosure(H, T, .95, 6.1, 28.75, 2.6, .6, 4, 'z', 'ew', 'w')
    # behind the door: a hall one looks into, warm stone, columns, the glow of the great room
    H.box(29.1, 0, 7.5, 31.4, 3.7, 11.2, T.limestone); H.box(29.0, 0, 7.9, 31.2, 3.3, 10.8, None); H.box(29.0, -.05, 7.9, 31.2, 0, 10.8, T.granite); w = H.wall(31.2, 0, 9.35, -90); w.cells(-58, 0, 0, 58, 132, 1, T.lapis1); wings(w, T, 0, 104, 50, 1, 9)
    with H.group('rooms', lamp='lamp_windows', light=0, cut=0): w.cells(-14, 0, 1, 14, 84, 2, T.room_lit1)
    w.frame(-18, 0, 18, 90, 4, 4, T.ink_gold1, 1); [scene(w, T, s * 38, 14, 62, i, -s, 3) for i, s in enumerate((-1, 1))]
    for z in (8.35, 10.35): turned(H, 30.0, 0, z, [(0, .15, .30, T.foot1), (.15, 2.6, (.22, .20), T.limestone1), (.9, .95, .235, T.ink_gold1), (.95, 1.0, .235, T.ink_blue1), (2.3, 2.35, .23, T.ink_gold1), (2.35, 2.45, .225, T.ink_rust1), (2.6, 3.0, (.20, .36), T.turq1), (3.0, 3.05, .38, T.ink_gold1), (3.05, 3.3, .22, T.limestone1)])
    # the pool of the obelisk, the plinth of the sphinx, stands of the guards
    basin(H, T, (6.05, 4.05, 10.95, 6.95)); [H.ring((6.05, 4.05, 10.95, 6.95), .05, .15, .0, T.lapis1, -.0125 * 4)]
    block(H, T, (7.6, 4.6, 9.4, 6.4), [(-.35, .05, .15, T.foot1), (.05, .20, .05, T.limestone1), (.20, .225, .075, T.ink_gold1), (.225, .30, .05, T.limestone1)])
    for z in (7.15, 11.55): block(H, T, (25.45, z - .45, 26.35, z + .45), [(0, .20, .05, T.foot1), (.20, .225, .075, T.ink_gold1), (.225, .30, 0, T.granite1)])
    # the low wall in the west, over which one sees the town
    block(H, T, (2.6, 1.0, 2.9, 7.0), [(0, .15, .05, T.foot), (.15, .55, 0, T.lime), (.55, .575, .025, T.gold1), (.575, .65, .05, T.limestone1)])


def middle(R, H, T):
    for a, b in ((7.3, 12.3), (17.7, 22.9)): bed(H, T, (a, 14.15, b, 15.05), .35, 'limestone1')
    for x in (5.6, 24.4): block(H, T, (x - .45, 14.55 - .45 + .05, x + .45, 15.0 + .05), [(0, .10, .10, T.foot1), (.10, .35, .05, T.limestone1), (.35, .375, .075, T.ink_gold1)])
    totem(R, H, T, .3, 7.8, 'Luxor', 'pharaoh', 'lapis', size=.46, spacing=1.05)
    footbridge(R, H, T, 33.2, 9.6, 20.4, 'To Excalibur', tone='lapis1')


def south(R, H, T):
    # the house in little: a pyramid of black glass on a stepped table in the pool
    q = (5.1, 21.1, 9.9, 24.9); basin(H, T, q); x, z = 7.5, 23
    with H.group('little', cut=0, light=1):
        block(H, T, (x - 1.4, z - 1.4, x + 1.4, z + 1.4), [(-.35, .10, .10, T.foot1), (.10, .30, 0, T.limestone1), (.30, .325, .025, T.ink_gold1), (.325, .40, 0, T.limestone1), (.40, .55, -.15, T.limestone1), (.55, .575, -.125, T.ink_gold1)]); pyramid(H, T, x, z, 1.15, 1.75, .575, cap=.075)
    for a, b in ((4.7, 10.3), (17.9, 22.9)): bed(H, T, (a, 26.5, b, 27.5), .40, 'limestone1')
    # a round bed with a bench of stone about it
    turned(H, 18.95, 0, 23.65, [(0, .10, .60, T.foot1), (.10, .40, .52, T.limestone1), (.25, .30, .545, T.lapis1), (.40, .45, .60, T.limestone1), (.45, .475, .575, T.ink_gold1), (.38, .475, .40, None), (.35, .40, .40, T.soil1)])
    for a, b in ((18.7, 27.6),): [block(H, T, (x_, a, x_ + .3, b), [(0, .15, .05, T.foot), (.15, .55, 0, T.lime), (.55, .575, .025, T.gold1), (.575, .65, .05, T.limestone1)]) for x_ in (28.4, 1.3)]
    # the lamp's cushion
    block(H, T, (4.75, 18.75, 6.35, 19.8), [(0, .10, 0, T.foot1), (.10, .25, -.05, T.limestone1), (.25, .275, -.025, T.ink_gold1), (.275, .35, -.10, T.rust_pave1)])
    # the gate to Excalibur
    with H.group('gate_excalibur', cut=1, gives=1, hide=NEAR, dear=.66):
        f, b, v, t = portal(H, T, 15.5, 27.9, 0, 3.4, 3.0, .5, .5, 'red', 'pale_stone1', .75)
        for w in (f, b): w.cells(-q_(1.9), v + 5, -1, q_(1.9), t - 7, 0, T.navy1, 'full')
        for s in (-1, 1): cx = 15.5 + s * 1.95; H.shape_(cx - .35, 3.75, 27.55, cx + .35, 4.65, 28.25, T.red1, lambda X, Y, Z: np.hypot(X - cx, Z - 27.9) < .33 * (1 - (Y - 3.75) / .88)); H.box(cx - .025, 4.6, 27.875, cx + .025, 4.75, 27.925, T.gold1)
    for r, z in ((0, 28.16), (180, 27.64)): words(R, 'Excalibur', 15.5, 3.22, z, r, .28, .012, side=False, mat='glow_letters', cut=0, gives='gate_excalibur', hide=NEAR)
    for i, t in enumerate(('King Tut', 'His Mummy', 'The Camel')): R.add('glow_letters', at(letters(t, .10, .004, 'figb', res=2, faces='front').turn(-90, 'x'), 21.4 + 1.2 * i, .006, 21.92), dens=0, mirror=0)


def lights(R):
    lamps(R, LAMPS, BEYOND); spill(R); F = lambda x, y, z, to, p, a=64, c=SUN: R.lamp('spot', 'lamp_floods', at=(x, y, z), to=to, power=p, angle=a, blend=.9, radius=.07, color=c)
    # the sphinx, the obelisk, the avenue, the gate: light from the ground, as on the photographs of the real houses
    F(20.6, .15, 8.6, (.40, .52, -1), 30, 64); F(24.3, .15, 8.4, (-.42, .55, -1), 26, 64); F(25.2, .15, 4.0, (-1, .8, -.05), 10, 90); F(19.9, .15, 4.0, (1, .8, -.05), 10, 90)
    for a, b in ((-1, 1), (1, 1), (-1, -1), (1, -1)): F(8.5 + 2.1 * a, .30, 5.5 + 1.15 * b, (-.52 * a, 1.9, -.28 * b), 13, 50, (1, .84, .60))
    for z in (3.6, 6.4, 9.2):
        for s in (-1, 1): F(15 + s * 1.7, .06, z + .5, (s * 1, .55, -.35), 3.2, 100)
    for z in (7.15, 11.55): F(24.9, .10, z, (.8, 1.2, 0), 9, 76)
    for z in (7.0, 11.9): F(27.2, .10, z, (.55, 1.2, 0), 11, 100, WARM)
    F(27.4, .10, 9.4, (.5, 1.4, 0), 7, 100, WARM); R.lamp('area', 'lamp_windows', at=(30.4, 3.1, 9.45), to=(-.6, -1, 0), power=34, size=(1.8, 2.2), color=(1, .76, .44)); R.lamp('area', 'lamp_windows', at=(29.3, 2.2, 9.45), to=(-1, -.5, 0), power=9, size=(2.2, 1.8), color=(1, .76, .44))
    for x in (12.3, 17.7): F(x, .10, 2.4, (0, 1.1, -1), 8, 90, WARM)
    for x in (4.2, 6.8, 9.4, 20.0, 22.6, 25.2, 27.6): F(x, .10, 1.9, (0, .85, -1), 4.0, 124, WARM)
    for z in (2.4, 5.0): F(27.4, .10, z, (1, .9, 0), 4.0, 124, WARM)
    R.lamp('area', 'lamp_signs', at=(15, 3.4, 2.0), to=(0, -.55, .4), power=5, size=(3.2, .2), color=(1, .74, .40)); R.lamp('area', 'lamp_signs', at=(27.6, 3.3, 9.45), to=(-.6, -.6, 0), power=6, size=(2.2, .2), color=(1, .74, .40))
    for x, z in ((5, 2.6), (26.0, 2.6), (3.4, 14.2), (26.8, 14.2), (4.4, 20.6), (27, 21.8), (19, 24.0), (30.6, 5.0), (10.5, 25.6), (4.3, 25.6), (-1.5, 10.6), (34, 10.6)): F(x, .5 if (x, z) == (19, 24.0) else .12, z, (0, 1, -.08), 17, 56)
    for a, b in ((-1, 1), (1, 1), (-1, -1), (1, -1)): F(7.5 + 1.9 * a, .20, 23 + 1.5 * b, (-.5 * a, .6, -.4 * b), 3, 80, (.75, .88, 1))
    for x, z, w in ((8.5, 5.5, 3.6), (7.5, 23, 3.8)): [R.lamp('area', 'lamp_floods', at=(x + s * w * .52, -.05, z), to=(0, 1, .02), power=4.5, size=(.9, 2.2), color=(.20, .82, 1)) for s in (-1, 1)]
    R.lamp('point', 'lamp_signs', at=(7.5, 2.42, 23), power=7, radius=.10, color=(.86, .93, 1)); R.lamp('area', 'lamp_signs', at=(15.5, 2.9, 27.5), to=(0, -.6, -1), power=4, size=(3.2, .1), color=(1, .70, .5)); R.lamp('area', 'lamp_signs', at=(5.6, 1.9, 19.7), to=(0, -.4, 1), power=3, size=(.8, .6), color=WARM)


def plants(R):
    g = np.random.default_rng(23); num = lambda a, b, n: g.uniform(a, b, n); put = putter(R)
    put('luxor_sphinx', (22.35, 4.6, -8), crisp=1); put('obelisk_tall', (8.5, 5.5, 0, .84, .30)); put('ram_sphinx', *[(11.9, z, 90) for z in (3.6, 6.4, 9.2)], *[(18.1, z, -90) for z in (3.6, 6.4, 9.2)]); put('anubis_guard', (25.9, 7.15, -62, .98, .30), (25.9, 11.55, -100, .98, .30)); put('camel_resting', (5.2, 9.0, 58), crisp=1)
    put('obelisk', (5.6, 14.6, 0, .56, .375), (24.4, 14.6, 0, .56, .375), mirror=0); put('giant_lamp', (5.6, 19.25, 10, .62, .35), crisp=1); put('mummy_figure', (10.5, 19.0, 0), crisp=1); put('board_pharaoh', (20.8, 8.3)); put('tripod_camera', (20.6, 10.55, 180), mirror=0); put('telescope', (4.6, 10.95, 180), mirror=0); put('souvenir_stall', (21.5, 19.35), crisp=1); put('news_rack', (8.4, 19.4), mirror=0)
    put('bench', (8, 9.9, 180), (11.7, 20.7, 90), (11.7, 24.3, 90), mirror=0); put('signpost_excalibur', (18.25, 25.8), mirror=0); put('signpost_luxor', (23.4, 11.45), mirror=0); put('bin', (12.45, 18.84), (17.55, 18.84), (24.6, 18.8), mirror=0); put('bollard', *[(x, 11.7) for x in (12.8, 17.2)], *[(x, 18.35) for x in (12.8, 17.2)], *[(x, 28.9) for x in (14.4, 16.6)], mirror=0)
    put('cafe_table', (23.4, 23.6), (25.2, 25.3, 30), mirror=0); put('cafe_stool', (22.6, 23.6), (24.2, 23.6), (24.4, 25.3), (26.0, 25.3), mirror=0); put('parasol_cream', (23.4, 23.25), mirror=0); put('parasol_red', (25.2, 24.95), mirror=0)
    put('palm_date_m', (26.4, 2.4, 70, .74), (27.0, 21.6, 200, .70)); put('palm_date_s', (5.0, 2.4, 0, .80), (4.4, 20.55, 40, .72), (10.6, 25.75, 90, .74), (3.4, 14.6, 20, .74), (26.8, 14.6, 130, .74)); put('palm_fan_m', (10.7, 2.3, 0, .62), (3.4, 10.4, 60, .66), (4.3, 25.8, 200, .60)); put('palm_date_far', (30.6, 4.6, 80, 1.0), (-2.6, 5.2, 10, 1.05), (34.5, 6.4, 100, 1), (-7, 7.0, 30, .95), (30.4, -1.6, 0, .9), (0, -1.8, 90, .9), (9, -2.0, 0, .82), (21.4, -2.0, 200, .82), (25.4, -2.2, 100, .9), (4.4, -2.2, 60, .88), model='palm_date_m', lo=True)
    L = [*[(x, 15, 47 * i, .9 + .1 * (i % 3), 0) for i, x in enumerate((-4, 35, 43, -12, 52, -21, 61, -30))], *[(x, 9.6, 31 * i, .84, 0) for i, x in enumerate((38, -9, 47, -17, 56, -26))], *[(x, 20.6, 57 * i, .8, 0) for i, x in enumerate((35, 43, -5, -13, 52))]]; put('palm_fan_l', *[q for q in L if -14 < q[0] < 44], lo=True, mirror=0); put('palm_more', *[q for q in L if not -14 < q[0] < 44], model='palm_fan_l', lo=True, mirror=0, fine=1)
    agaves = [(x, 14.6, 70 * i, .60, .25) for i, x in enumerate((7.9, 9.9, 11.8, 18.3, 20.3, 22.3))] + [(x, 27.0, 50 * i, .62, .30) for i, x in enumerate((5.2, 7.5, 9.8, 18.4, 20.4, 22.4))]; put('agave', *agaves[::3], (18.95, 23.65, 0, .62, .40), (3.9, 7.4, 20, .8), mirror=0); put('agave_more', *agaves[1::3], *agaves[2::3], (10.4, 1.7, 90, .7), (21.0, 1.9, 10, .8), model='agave', mirror=0, fine=1)      # fine: not on a phone
    put('cactus_barrel', *[(x, 14.6, 40 * i, .85, .25) for i, x in enumerate((8.9, 21.3))], (6.35, 27.0, 0, .9, .30), (21.4, 27.0, 80, .9, .30), (24.8, 6.6, 80, 1.1), mirror=0); put('barrel_more', (10.9, 14.6, 40, .85, .25), (19.3, 14.6, 80, .85, .25), (8.85, 27.0, 40, .9, .30), (19.4, 27.0, 80, .9, .30), (6.9, 2.2, 0, 1), model='cactus_barrel', mirror=0, fine=1); put('cactus_saguaro', (7.6, 1.75, 30, .72, .1), (26.5, 5.5, 60, .8, .1), mirror=0); put('column_ruin', (23.9, 1.9, 40, .8), (4.35, 6.3, 80, .62), mirror=0); put('rocks_desert', (25.9, 4.4, 60, .9), (4.2, 3.9, 0, .8), mirror=0)
    put('yucca', *[(x, z, r, s) for x, z, r, s in zip(np.r_[num(-7, 1.6, 6), num(30.4, 37.5, 6)], num(2.4, 6.6, 12), num(0, 360, 12), num(.8, 1.3, 12))], lo=True, mirror=0); put('saguaro_far', *[(x, z, r, s) for x, z, r, s in zip(np.r_[num(-26, -5, 5), num(36, 58, 6)], num(-2, 6, 11), num(0, 360, 11), num(.9, 1.4, 11))], model='cactus_saguaro', lo=True, mirror=0, fine=1); put('rocks_far', *[(x, z, r, s) for x, z, r, s in zip(np.r_[num(-24, -4, 5), num(34, 56, 6)], num(-2, 6, 11), num(0, 360, 11), num(1.6, 3, 11))], model='rocks_desert', lo=True, mirror=0, fine=1)
