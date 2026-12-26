"""The car park of the house in cubes: a deck of polished resin under a white ceiling with long bands of light, open to the town over a planted parapet; fine cars in numbered bays, a golden one on a turning stage, a desk with a hundred keys, a tunnel that washes, a lounge before the lifts."""
import math
import numpy as np
from shapes import quad, at, letters, join, floor
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_boulevard import layers as hours_
from cubes_modern import *
from cubes_hotel import lintel

X0, X1, Z0, Z1 = 2, 28, 2, 28; H_ = 3.90; WARM = (1, .86, .68); COOL = (.93, .97, 1.); PILLARS = (('A', 10.4, 4.2), ('B', 19.6, 4.2), ('C', 10.4, 14.4), ('D', 19.6, 14.4), ('E', 8.8, 18.9), ('F', 21.2, 18.9)); STAGE = (15, 14.4); EXIT = (13.9, 17.1)


def build(R):
    R.world = dict(place='valet_garage', bearing=20, gain=1.15, low=dict(day_morning=(100, 14, .8), day_gold=(285, 13, .85), day_dawn=(82, 12, .5)), portals=[((15, 2.2, Z0 - .4), (0, 0, 1), 26, 2.8), ((X0 - .4, 2.2, 15), (1, 0, 0), 26, 2.8), ((X1 + .4, 2.2, 15), (-1, 0, 0), 26, 2.8)]); R.volume = (2.8, 2.8, 27.2, 27.4, 2.05, [.4, 1.3, 2.6, 3.5])
    R.layers = {k: v for k, v in hours_().items() if k.startswith('day_')} | {'always': dict(spp=26), 'lamp_room': dict(spp=24, share=[[-6, 1], [3, .85], [12, .55], [30, .45]])}; R.look = 'day_gold+lamp_room+always'; R.cubes = True; R.even = True; R.cell = 60; R.chunk = 18.; R.coarse = dict(least={})
    R.extra['sunFrom'] = [.75, 1.0]; R.extra['materials'] = INKS; R.extra['grade'] = {'contrast': 1.22, 'sat': 1.08, 'bloom': .16}; R.extra['deep'] = [.5, 2.0]; R.extra['city'] = dict(place='valet_garage', bearing=20, sharp=True); R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}
    box_ = ((X0, 0, Z0), (X1, H_, Z1)); R.probes = [((15, 2.0, 20), *box_), ((15, 2.0, 9), *box_), ((6, 2.0, 14.5), *box_), ((24, 2.0, 14.5), *box_)]; R.camera = dict(roof=H_ - .35, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['strip_sidewalk']; R.seats = []; R.keep = ['birdFlock', 'jetliner']
    R.views = dict(game=((15, 2.9, 23), (15, 1.6, 13), 46), south=((15, 2.9, 33.4), (15, 1.6, 24), 46), rowa=((7.6, 2.6, 13.6), (6.4, 1.1, 4), 52), rowb=((22.6, 2.6, 13.6), (23.8, 1.1, 4), 52), desk=((15.6, 2.4, 12), (15.6, 1.5, 4), 50), wash=((8, 2.9, 19.6), (6, 1.4, 11), 50), exit=((18.6, 2.6, 19.4), (27, 1.5, 14.4), 52), west=((11, 2.9, 25), (4.6, 1.0, 18), 50), lounge=((15, 2.8, 31), (15, 1.4, 23), 50), plan=((15, 27, 15.1), (15, 0, 15), 60))
    H = R.hall = masonry.Hall((-1.2, -.35, -1.6), (31.2, H_ + .5, 30)); H.box(-1.2, 0, -1.6, 31.2, H_ + .5, 30, None); H.seeds = [(12, 2, 11.8)]; T = modern(H); H.fields[''] = {'cut': 0}
    deck(R, H, T); shell(R, H, T); ceiling(R, H, T); pillars(R, H, T); desk(R, H, T); stage(R, H, T); wash(R, H, T); small(R, H, T); plants(R)
    lean(R)


def deck(R, H, T):
    """resin like still water: dark bays between white lines, lanes with arrows, a long wave of sea and brass that leads from the lifts past the stage to the desk"""
    G = Ground(H, (-1.2, -1.6, 31.2, 30), ['resin', 'resin2', 'coalfloor', 'linewhite', 'lineyellow', 'navyfloor', 'seafloor', 'goldfloor', 'coralfloor', 'brassline', 'terr', 'terr2', 'graphite', 'lawn', 'soil']); X, Z = G.X, G.Z; on = G.on; G.paint(on(-9, -9, 40, 40), 'graphite'); G.paint(on(X0, Z0, X1 + 3.4, Z1 + 1.9), 'resin')
    grid = (np.mod(np.floor((X + .025) / .05), 80) == 0) | (np.mod(np.floor((Z + .025) / .05), 80) == 0); G.paint(grid & on(X0, Z0, X1 + 3.4, Z1), 'resin2')
    def bay(q, along, c='coalfloor'):
        x0, z0, x1, z1 = q; G.paint(on(*q), c); w = .10; [G.paint(on(*e), 'linewhite') for e in (((x0, z0, x0 + w, z1), (x1 - w, z0, x1, z1)) if along == 'z' else ((x0, z0, x1, z0 + w), (x0, z1 - w, x1, z1)))]
    for x in (3.6, 6.2, 8.75, 21.2, 23.8, 26.45): bay((x - 1.3, Z0, x + 1.3, 7.2), 'z')
    for z in (15.4, 18.0, 20.6): bay((Z0, z - 1.3, 7.3, z + 1.3), 'x', 'coalfloor' if z != 18 else 'resin2')
    for z in (20.2, 22.75): bay((22.9, z - 1.275, X1, z + 1.275), 'x')
    bay((22.0, 9.2, X1, 11.7), 'x')
    # the wave, 1.6 m wide, from the lounge round the stage to the desk
    p = np.array([(15.5, 28), (15.5, 24), (15.2, 20.6), (13.2, 18.0), (12.0, 15.2), (12.2, 12.0), (14.2, 9.6), (15.6, 7.0)], float); t = np.linspace(0, len(p) - 1, 240); pts = []
    for u in t: i = min(int(u), len(p) - 2); f = u - i; a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]; pts.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    pts = np.array(pts); D = np.full(X.shape, 9.0)
    for a in pts: D = np.minimum(D, np.hypot(X - a[0], Z - a[1]))
    ok = on(X0, 9.5, X1, 27.9); [G.paint(ok & (D < r), c) for r, c in ((.95, 'brassline'), (.90, 'navyfloor'), (.62, 'brassline'), (.57, 'seafloor'), (.22, 'goldfloor'), (.12, 'seafloor'))]
    # round the stage: rays of brass in navy
    q = np.hypot(X - STAGE[0], Z - STAGE[1]); a = np.arctan2(X - STAGE[0], Z - STAGE[1]); [G.paint(q < r, c) for r, c in ((3.05, 'brassline'), (3.0, 'navyfloor'))]; G.paint((q < 2.85) & (np.abs(np.mod(a * 16 / math.pi, 1) - .5) < .10 + .10 * (2.85 - q)), 'goldfloor'); G.paint((q < 2.25), 'graphite')
    # the lounge before the lifts: terrazzo in a frame of navy and brass
    q = (9.95, 19.95, 20.05, 26.05); G.paint(on(*q), 'terr'); G.edge(q, [(0, 2, 'brassline'), (2, 8, 'navyfloor'), (8, 9, 'brassline')]); m = on(10.45, 20.45, 19.55, 25.55); u = np.abs(np.mod(X - 15, 1.6) - .8) + np.abs(np.mod(Z - 23, 1.6) - .8); G.paint(m & (u < .16), 'seafloor'); G.paint(m & (np.abs(u - .8) < .035), 'terr2'); q = (13.6, 20.45, 17.4, 27.95); G.paint(on(*q), 'navyfloor'); G.edge(q, [(1, 2, 'brassline')]); k = np.abs(X - 15.5) / .55 + np.abs(np.mod(Z - 20.6, 1.5) - .75) / .62; m = on(13.75, 20.6, 17.25, 27.9); G.paint(m & (k < 1), 'brassline'); G.paint(m & (k < .88), 'coralfloor'); G.paint(m & (k < .5), 'goldfloor'); G.paint(m & (k < .36), 'navyfloor')
    q = (13.6, 7.2, 17.6, 9.6); G.paint(on(*q), 'coralfloor'); G.edge(q, [(0, 2, 'goldfloor'), (3, 5, 'navyfloor')])
    # two squares of gravel colour for what stands about; stripes for those on foot, arrows
    for q in ((3.9, 21.95, 8.0, 26.0), (21.95, 24.05, 26.05, 26.0)): G.paint(on(*q), 'terr2'); G.edge(q, [(0, 1, 'brassline')])
    for i in range(9): G.paint(on(18.0 + .42 * i, 15.9, 18.21 + .42 * i, 17.6), 'linewhite') if i > 4 else None
    m = on(22.3, 14.2, X1 + 3.4, 16.8); G.paint(m & (np.mod(X + np.abs(Z - 15.5) * .9, 1.6) < .28) & (np.abs(Z - 15.5) < .62), 'lineyellow'); G.paint((on(22.3, 14.0, X1 + 3.4, 14.1)) | on(22.3, 16.9, X1 + 3.4, 17.0), 'lineyellow')
    for x, z, dx, dz in ((9.4, 8.6, -1, 0), (20.6, 8.6, 1, 0), (9.6, 23.0, 0, -1), (21.0, 21.0, 0, -1)):
        u = (X - x) * dx + (Z - z) * dz; v = np.abs((X - x) * dz - (Z - z) * dx); G.paint((v < .08) & (u > -.75) & (u < .15), 'linewhite'); G.paint((u > .1) & (u < .75) & (v < (.75 - u) * .55), 'linewhite')
    G.paint(~on(X0, Z0, X1, Z1) & ~on(X1 - .1, 13.9, 40, 17.1) & ~on(13.6, 27, 17.4, 40), 'lawn')
    with H.group('floor', mirror=1, cut=0, light=4): G.lay(T)
    for i, x in enumerate((3.6, 6.2, 8.75, 21.2, 23.8, 26.45)): flatwords(R, f'A{i + 1}', x, 6.92, .42)
    for i, z in enumerate((15.4, 20.6)): flatwords(R, ('F1', 'F3')[i], 7.02, z, .42, 90)
    flatwords(R, 'CAMEL', 6.55, 18.0, .46, 90, 0xffcf6a); flatwords(R, 'RESERVED', 7.02, 18.0, .24, 90); flatwords(R, 'EXIT', 20.6, 12.6, .60); flatwords(R, 'SLOW', 21.1, 22.6, .55); flatwords(R, 'ROW F', 9.0, 16.4, .50, 90)


def shell(R, H, T):
    """parapets with planting behind them, the open sides, the wall of the lifts"""
    W, D_, S, B = T.steelwhite1, T.graphite1, T.steelgrey1, T.brassline1
    def parapet(x0, z0, x1, z1): H.box(x0, 0, z0, x1, .85, z1, T.limewall); e = .025; H.box(x0 - e, .85, z0 - e, x1 + e, .925, z1 + e, D_); H.box(x0 - e, 0, z0 - e, x1 + e, .10, z1 + e, D_)
    parapet(X0, Z0 - .25, X1, Z0); parapet(X0 - .25, Z0 - .25, X0, Z1); parapet(X1, Z0 - .25, X1 + .25, 13.75); parapet(X1, 17.25, X1 + .25, Z1)
    # a line of light under the coping, all along
    for a, b, c, d, to, sz in ((X0 + .1, Z0, X1 - .1, Z0 + .025, (0, -1, .5), (25, .06)), (X0, Z0 + .1, X0 + .025, Z1 - .1, (.5, -1, 0), (.06, 25)), (X1 - .025, Z0 + .1, X1, 13.7, (-.5, -1, 0), (.06, 11)), (X1 - .025, 17.3, X1, Z1 - .1, (-.5, -1, 0), (.06, 10))):
        with H.group('lit', cut=0, light=0): H.box(a, .80, b, c, .825, d, T.litwhite1)
        R.lamp('area', 'lamp_room', at=((a + c) / 2 + to[0] * .1, .78, (b + d) / 2 + to[2] * .1), to=to, power=.36 * max(sz), size=sz, color=WARM)
    # rail of steel over it, posts of the deck above
    for z, x0, x1 in ((Z0 - .125, X0, X1),): H.box(x0, 1.10, z - .025, x1, 1.15, z + .025, S)
    for x, spans in ((X0 - .125, ((Z0, Z1),)), (X1 + .125, ((Z0, 13.75), (17.25, Z1)))): [H.box(x - .025, 1.10, a, x + .025, 1.15, b, S) for a, b in spans]
    for x in np.arange(X0, X1 + .1, 2.6): H.box(x - .025, .925, Z0 - .15, x + .025, 1.10, Z0 - .10, S)
    for z in np.arange(Z0 + 1.3, Z1, 2.6): H.box(X0 - .15, .925, z - .025, X0 - .10, 1.10, z + .025, S); (z < 13.7 or z > 17.3) and H.box(X1 + .10, .925, z - .025, X1 + .15, 1.10, z + .025, S)
    for x in (X0 - .125, 10.4, 19.6, X1 + .125):
        H.box(x - .15, 0, Z0 - .30, x + .15, H_, Z0, W); H.box(x - .10, .10, Z0, x + .10, H_, Z0 + .025, D_)
    for z in (7.0, 14.4 - .85, 18.9, Z1 - .15):
        for x, s in ((X0 - .125, 1), (X1 + .125, -1)): z_ = z if not (s < 0 and 13.4 < z < 17.4) else 13.6; H.box(x - .15, 0, z_ - .15, x + .15, H_, z_ + .15, W)
    # east: the way out, a board over it
    for z in (13.6, 17.4): H.box(X1 - .05, 0, z - .15, X1 + .30, H_, z + .15, W); H.box(X1 - .075, .30, z - .05, X1 - .05, 2.9, z + .05, T.lineyellow1)
    H.box(X1 - .05, 2.95, 13.6, X1 + .30, H_, 17.4, W); w = H.wall(X1 - .05, 0, 15.5, -90); w.cells(-64, 122, 0, 64, 150, 2, D_); w.frame(-66, 120, 66, 152, 2, 3, T.lineyellow1); words(R, 'The Strip', X1 - .05 - .05 - .004, 3.05 + .17, 15.5, -90, .42, .02, 'glow_letters', res=3, cut=0)
    # south: the wall with the lifts' hall
    with H.group('wall_south', cut=1):
        H.box(X0 - .25, 0, Z1, X1 + .25, H_, Z1 + .2, T.limewall); H.box(14, 0, Z1 - .1, 17, 2.85, Z1 + .3, None); w = H.wall(X1, 0, Z1, 180); [w.cells(q_(X1 - 14) + o, 0, 0, q_(X1 - 14) + o + 5, 120, 4, W) for o in (0,)]; w.cells(q_(X1 - 17) - 5, 0, 0, q_(X1 - 17), 120, 4, W); w.cells(q_(X1 - 17) - 5, 114, 0, q_(X1 - 14) + 5, 120, 4, W)
        for a, b in ((X0, 13.6), (17.4, X1)): p, q = q_(X1 - b), q_(X1 - a); w.cells(p, 0, 0, q, 4, 2, D_); [w.cells(i, 6, 0, i + 2, 116, 2, T.teakslat1) for i in range(p + 4, q - 4, 6)]
        e = Z1 + 1.5; H.box(13.9, 0, Z1 + .2, 14, 2.85, e, T.limewall); H.box(17, 0, Z1 + .2, 17.1, 2.85, e, T.limewall); H.box(13.9, 2.85, Z1 + .2, 17.1, 2.95, e, W); H.box(13.9, 0, e, 17.1, 2.95, e + .1, T.hallglow); w = H.wall(15.5, 0, e, 180); [w.cells(u - 14, 0, 0, u + 14, 92, 1, S) or w.cells(u, 0, 1, u + 1, 92, 2, D_) for u in (-28, 28)]
        words(R, 'Lifts', 15.5, 3.12, Z1 - .004, 180, .40, .02, 'glow_letters', res=3, gives='wall_south')
    R.lamp('area', 'always', at=(15.5, 2.78, Z1 + .8), to=(0, -1, -.4), power=9, size=(2.4, .6), color=WARM)


def ceiling(R, H, T):
    """white panels with fine joints, beams over the pillars, long bands of light: two over each row, a ring over the stage"""
    W, D_, S = T.steelwhite1, T.graphite1, T.steelgrey1; lintel(R, X0 - .3, X1 + .3, H_, 27.9)
    with H.group('ceiling', cut=0):
        H.box(X0 - .3, H_, Z0 - .5, X1 + .3, H_ + .4, Z1 + .2, T.steelwhite); y = H_
        for x in np.arange(X0 + 1.3, X1, 2.6): H.box(x - .0125, y, Z0, x + .0125, y + .025, Z1, S)
        H.box(X0 - .35, H_ - .05, Z0 - .55, X1 + .35, H_ + .45, Z0 - .5, D_)
        for x in (10.4, 19.6): H.box(x - .25, y - .30, Z0 - .3, x + .25, y, 19.2, W); H.box(x - .20, y - .325, Z0 - .3, x + .20, y - .30, 19.2, S)
        # teak over the lounge
        H.box(9.95, y - .05, 19.95, 20.05, y, 26.05, D_); [H.box(x, y - .15, 20.05, x + .05, y - .05, 25.95, T.teakslat1) for x in np.arange(10.05, 19.95, .15)]; H.ring((9.9, 19.9, 20.1, 26.1), y - .20, y, .10, W)
    for z in (4.6, 7.9):
        for a, b in ((2.6, 9.7), (20.3, 27.4)): strip(R, H, T, a, z, b, z, H_, 24)
    for z in (4.0, 9.8): strip(R, H, T, 11.2, z, 18.8, z, H_, 24)
    for x in (3.2, 6.8): strip(R, H, T, x, 14.2, x, 26.6, H_, 34)
    for x in (22.6, 26.8): strip(R, H, T, x, 9.6 if x < 23 else 10.2, x, 26.6, H_, 40)
    strip(R, H, T, 9.0, 9.4, 9.0, 18.0, H_, 24); strip(R, H, T, 20.9, 9.4, 20.9, 17.8, H_, 18)
    r = np.hypot; cx, cz = STAGE
    with H.group('ceiling', cut=0): H.shape_(cx - 3.2, H_ - .15, cz - 3.2, cx + 3.2, H_, cz + 3.2, D_, lambda X, Y, Z: np.abs(r(X - cx, Z - cz) - 2.95) < .15)
    with H.group('lit', cut=0, light=0): H.shape_(cx - 3.2, H_ - .175, cz - 3.2, cx + 3.2, H_ - .15, cz + 3.2, T.litamber1, lambda X, Y, Z: np.abs(r(X - cx, Z - cz) - 2.95) < .075)
    for k in range(8): a = math.tau * (k + .5) / 8; R.lamp('area', 'always', at=(cx + 2.95 * math.sin(a), H_ - .2, cz + 2.95 * math.cos(a)), to=(-math.sin(a) * .5, -1, -math.cos(a) * .5), power=9, size=(1.4, .3), color=(1, .82, .56))
    for x in (11.6, 14.2, 16.8, 18.6):
        for z in (21.4, 24.4): R.lamp('spot', 'always', at=(x, H_ - .16, z), to=(0, -1, .001), power=15, angle=84, blend=.9, radius=.06, color=WARM)


def strip(R, H, T, x0, z0, x1, z1, y, power):
    """a band of light in a dark channel"""
    a = (x0 - .10, z0 - .10, x1 + .10, z1 + .10)
    with H.group('ceiling', cut=0): H.box(a[0], y - .10, a[1], a[2], y, a[3], T.graphite1)
    with H.group('lit', cut=0, light=0): H.box(x0 - .05, y - .125, z0 - .05, x1 + .05, y - .10, z1 + .05, T.litwhite1)
    R.lamp('area', 'lamp_room', at=((x0 + x1) / 2, y - .14, (z0 + z1) / 2), to=(0, -1, .001), power=power, size=(max(x1 - x0, .16), max(z1 - z0, .16)), color=COOL if z1 == z0 else (1, .93, .82))


def pillars(R, H, T):
    for n, x, z in PILLARS:
        col = {'A': 'seafloor1', 'B': 'coralfloor1', 'C': 'seafloor1', 'D': 'coralfloor1', 'E': 'goldfloor1', 'F': 'goldfloor1'}[n]; g = f'pillar_{n}'; h = .35; b = lambda e, a, c, l: H.box(x - h - e, a, z - h - e, x + h + e, c, z + h + e, l)
        with H.group(g, cut=1, gives=1):
            b(0, 0, H_, T.steelwhite); b(.025, 0, .12, T.graphite1); [b(.025, .12 + .10 * i, .22 + .10 * i, T.lineyellow1 if i % 2 == 0 else T.graphite1) for i in range(5)]; b(.025, 1.35, 2.35, getattr(T, col)); b(.035, 1.325, 1.35, T.brassline1); b(.035, 2.35, 2.375, T.brassline1); b(.05, 2.95, 3.05, T.graphite1); b(.075, 2.975, 3.025, T.litwhite1)
            H.box(x - h, 0, z - h, x - h + .05, H_, z - h + .05, None)
        words(R, n, x, 1.60, z + h + .025 + .004, size=.70, depth=.03, mat='enamel', c=0xf8f4ea, res=3, cut=0, gives=g)
        for s, t in ((1, (0, -1, .55)), (-1, (0, -1, -.55))): R.lamp('area', 'lamp_room', at=(x, 2.94, z + s * (h + .14)), to=t, power=1.6, size=(.6, .1), color=WARM)


def desk(R, H, T):
    """the keys: a counter of teak slats with room behind, a board of keys, its name"""
    x0, x1 = 13.4, 17.8; O = T.teakslat; H.box(x0 + .05, 0, 5.90, x1 - .05, .10, 6.45, T.graphite1); H.box(x0 + .05, .10, 5.95, x1 - .05, 1.0, 6.40, T.navyfloor1); w = H.wall(15.6, 0, 6.40, 0); [w.cells(u, 6, 0, u + 3, 38, 1, T.teakslat1) for u in range(-84, 82, 5)]; w.cells(-86, 38, 0, 86, 40, 2, T.brassline1); w.cells(-86, 4, 0, 86, 6, 2, T.brassline1); H.box(x0, 1.0, 5.85, x1, 1.05, 6.50, T.terr1); H.box(x0, .975, 5.875, x1, 1.0, 6.475, T.brassline1)
    with H.group('lit', cut=0, light=0): w.cells(-84, 37, 1, 84, 38, 2, T.litamber1)
    # the board
    H.box(x0, 0, 4.15, x1, 2.95, 4.35, T.graphite1); w = H.wall(15.6, 0, 4.35, 0); w.cells(-86, 34, 0, 86, 90, 1, T.terr21); w.frame(-88, 32, 88, 92, 2, 2, T.brassline1); g = np.random.default_rng(6); C = [T.coralfloor1, T.navyfloor1, T.goldfloor1, T.seafloor1, T.graphite1, T.linewhite1]
    for r in range(5):
        v = 80 - 11 * r; w.cells(-84, v + 6, 1, 84, v + 7, 2, T.steelgrey1)
        for i in range(27):
            u = -80 + 6 * i; w.cells(u, v + 4, 1, u + 1, v + 6, 2, T.brassline1); g.random() < .82 and (w.cells(u, v + 1, 1, u + 1, v + 4, 2, T.steelgrey1), w.cells(u - 1, v - 3, 1, u + 2, v + 1, 2, C[g.integers(6)]))
    w.cells(-88, 94, 0, 88, 117, 3, T.navyfloor1); w.frame(-89, 93, 89, 118, 1, 4, T.brassline1); words(R, 'Valet Parking', 15.6, 2.35 + .165, 4.35 + .075 + .004, size=.40, depth=.02, mat='glow_letters', res=3, cut=0)
    R.lamp('area', 'always', at=(15.6, 3.1, 5.2), to=(0, -.8, -1), power=11, size=(3.8, .2), color=WARM); R.lamp('area', 'always', at=(15.6, 3.3, 7.2), to=(0, -.9, -.5), power=12, size=(3.6, .3), color=WARM); R.lamp('area', 'always', at=(15.6, .90, 6.56), to=(0, -1, .4), power=1.5, size=(4, .05), color=(1, .70, .36))
    # what lies on the counter
    H.box(14.7, 1.05, 6.05, 15.3, 1.10, 6.40, T.linewhite1); H.box(14.72, 1.10, 6.07, 15.0, 1.125, 6.38, T.steelwhite1); H.box(16.9, 1.05, 6.05, 17.4, 1.075, 6.35, T.graphite1); [H.box(16.95 + .10 * i, 1.075, 6.15, 17.0 + .10 * i, 1.10, 6.25, C[i]) for i in range(4)]


def stage(R, H, T):
    cx, cz = STAGE; D = lambda r0, r1, y0, y1, l: H.shape_(cx - r1 - .05, y0, cz - r1 - .05, cx + r1 + .05, y1, cz + r1 + .05, l, lambda X, Y, Z: (np.hypot(X - cx, Z - cz) < r1) & (np.hypot(X - cx, Z - cz) >= r0))
    D(0, 2.15, 0, .15, T.graphite1); D(2.0, 2.2, .15, .20, T.brassline1); D(0, 2.0, .15, .20, T.navyfloor); D(1.75, 1.80, .175, .20, T.brassline1)
    with H.group('lit', cut=0, light=0): D(2.15, 2.18, .05, .10, T.litamber1)
    for k in range(6): a = math.tau * k / 6; R.lamp('area', 'always', at=(cx + 2.3 * math.sin(a), .08, cz + 2.3 * math.cos(a)), to=(math.sin(a), -.4, math.cos(a)), power=.7, size=(1.6, .06), color=(1, .72, .36))
    # its board, before the car, low
    H.box(cx - 1.2, 0, cz + 2.30, cx + 1.2, .50, cz + 2.40, T.graphite1); w = H.wall(cx, 0, cz + 2.40, 0); w.cells(-46, 2, 0, 46, 18, 1, T.navyfloor1); w.frame(-48, 0, 48, 20, 2, 2, T.brassline1); words(R, 'Win this car', cx, .13, cz + 2.40 + .025 + .004, size=.29, depth=.015, mat='glow_letters', res=3, cut=0)


def wash(R, H, T):
    """a tunnel along x: three arches of steel, brushes of blue and rose, a glass side; the long white car inside it"""
    z0, z1 = 9.95, 12.45; W, S, D_ = T.steelwhite1, T.steelgrey1, T.graphite1
    with H.group('wash', cut=1, gives=1, dear=.36):
        for x, lt in ((3.0, 'litrose1'), (6.0, 'litviolet1'), (9.0, 'litcyan1')):
            for z in (z0, z1): H.box(x - .15, 0, z - .15, x + .15, 2.6, z + .15, W); H.box(x - .175, 0, z - .175, x + .175, .15, z + .175, D_)
            H.box(x - .15, 2.6, z0 - .15, x + .15, 2.9, z1 + .15, W)
            for z, s in ((z0, 1), (z1, -1)): a, b = sorted((z + s * .15, z + s * .175)); H.box(x - .05, .3, a, x + .05, 2.5, b, getattr(T, lt))
            H.box(x - .05, 2.575, z0 + .2, x + .05, 2.6, z1 - .2, getattr(T, lt))
        for z in (z0, z1): H.box(3.0, 2.7, z - .05, 9.0, 2.8, z + .05, S)
        # brushes: drums of bristles on posts, between the arches
        for x, z, c, c2 in ((4.5, z0 + .06, T.seafloor1, T.linewhite1), (7.5, z0 + .06, T.coralfloor1, T.linewhite1)): H.shape_(x - .40, .15, z - .40, x + .40, 2.35, z + .40, c, lambda X, Y, Z: (lambda r, a: r < .17 + .06 * (np.mod(a * 9 / math.pi + Y * 3, 1) < .5))(np.hypot(X - x, Z - z), np.arctan2(X - x, Z - z))); H.shape_(x - .40, .15, z - .40, x + .40, 2.35, z + .40, c2, lambda X, Y, Z: (np.hypot(X - x, Z - z) < .255) & (np.mod(Y + np.arctan2(X - x, Z - z) / math.tau * .5, .5) < .08) & (np.hypot(X - x, Z - z) > .15)); H.box(x - .04, 2.35, z - .04, x + .04, 2.7, z + .04, S)
        H.box(3.2, 2.9, z1 - .05, 8.8, 3.45, z1 + .10, T.navyfloor1); w = H.wall(6, 0, z1 + .10, 0); w.frame(-112, 116, 112, 138, 2, 2, T.brassline1)
    words(R, 'Deluxe Wash', 6, 3.02, z1 + .10 + .004, size=.40, depth=.02, mat='glow_letters', res=3, cut=0, gives='wash')
    H.ring((2.4, z0 - .4, 9.5, z1 + .4), 0, .025, .05, T.lineyellow1); [H.box(x, 0, z0 + .3, x + .10, .025, z1 - .3, S) for x in np.arange(2.7, 9.3, .30)]
    for x, c in ((3.0, (1, .36, .60)), (6.0, (.70, .44, 1)), (9.0, (.34, .82, 1))):
        for z, s in ((z0, 1), (z1, -1)): R.lamp('area', 'always', at=(x, 1.4, z + s * .22), to=(0, -.1, s), power=3.2, size=(.12, 2.1), color=c)
    R.lamp('area', 'always', at=(6, 2.55, 11.2), to=(0, -1, 0), power=8, size=(5, .3), color=(1, .95, .9))


def small(R, H, T):
    # the board to the Strip beside the lane, on two legs; the lifts' board in the lounge
    for n, x, z, t, wide in (('sign_strip', 21.5, 12.6, 'Strip', .95), ('sign_lifts', 12.6, 25.6, 'Lifts', 1.0)):
        with H.group(n, cut=1, gives=1):
            [H.box(x + s * wide * .38 - .025, 0, z - .025, x + s * wide * .38 + .025, 1.55, z + .025, T.steelgrey1) for s in (-1, 1)]; H.box(x - wide / 2, 1.55, z - .05, x + wide / 2, 2.0, z + .05, T.navyfloor1); w = H.wall(x, 1.55, z + .05, 0); q = q_(wide / 2); w.frame(-q, 0, q, 18, 1, 1, T.brassline1); u = q - 8; w.cells(u - 5, 8, 0, u + 1, 10, 1, T.lineyellow1) if t == 'Strip' else w.cells(u - 1, 6, 0, u + 1, 13, 1, T.lineyellow1); [w.cells(u + 1 + k, 9 - (3 - k), 0, u + 2 + k, 9 + (3 - k), 1, T.lineyellow1) if t == 'Strip' else w.cells(u - (3 - k), 6 - k - 1, 0, u + (3 - k), 6 - k, 1, T.lineyellow1) for k in range(3)]
        words(R, t, x - .12, 1.67, z + .05 + .004, size=.27, depth=.02, mat='glow_letters', side=False, cut=0, gives=n)
    # an old arrow of sheet metal and bulbs, saved from some front
    with H.group('relic', cut=1, gives=1):
        x, z = 21.8, 25.6; H.box(x - .45, 0, z - .15, x + .45, .10, z + .15, T.graphite1); w = H.wall(x, 0, z + .05, 0); u, v = np.meshgrid(np.arange(-40, 40) + .5, np.arange(4, 72) + .5, indexing='ij'); a = np.abs(u) < 8 ; m = ((np.abs(u - 6 * np.sin((v - 20) / 20)) < 9) & (v > 30)) | ((v <= 34) & (np.abs(u) < (v - 6) * .85)); masked(w, m, -40, 4, -4, 2, T.lineyellow1); e = m & ~(np.roll(m, 2, 0) & np.roll(m, -2, 0) & np.roll(m, 2, 1) & np.roll(m, -2, 1)); masked(w, e, -40, 4, 2, 3, T.coralfloor1); masked(w, m & ~e & (np.mod(v, 7) < 2) & (np.abs(np.mod(u - 6 * np.sin((v - 20) / 20) * (v > 34), 8) - 4) < 1), -40, 4, 2, 3, T.litamber1)
    # troughs with green against the parapets, where no car stands
    for q in ((11.2, Z0 + .05, 13.2, Z0 + .55), (18.0, Z0 + .05, 19.0, Z0 + .55), (X0 + .05, 23.2, X0 + .55, 26.4), (X1 - .55, 24.6, X1 - .05, 27.4)): H.ring(q, 0, .50, .05, T.steelwhite1); H.box(q[0] + .05, 0, q[1] + .05, q[2] - .05, .40, q[3] - .05, T.graphite1)
    # stops at the head of the bays
    for x in (3.6, 6.2, 8.75, 21.2, 23.8, 26.45): H.box(x - .85, 0, 2.25, x + .85, .10, 2.40, T.lineyellow1)


def plants(R):
    put = putter(R)
    put('car_sport_yellow', (3.6, 4.75), crisp=1); put('car_sport_blue', (6.2, 4.75), crisp=1); put('car_cabrio', (8.8, 4.65), crisp=1); put('car_suv', (21.2, 4.8), (25.3, 20.2, -90)); put('car_sport', (23.8, 4.75), crisp=1); put('car_sport_green', (26.4, 4.75), crisp=1)
    put('car_limo', (5.95, 11.2, 90)); put('car_coupe', (4.7, 20.6, 90), crisp=1); put('car_saloon', (4.7, 15.4, 90), (24.9, 10.45, -90)); put('car_taxi', (25.3, 22.75, -90)); put('car_golden', (15, 14.4, 35, .86, .20), crisp=1)
    put('hay_bales', (3.6, 18.0, 90, .8), mirror=0); put('golf_cart', (4.8, 24.4, 60), crisp=1); put('drive_cabinet', (12.4, 6.7, 0), crisp=1); put('stanchion', *[(x, z) for x in (13.8, 18.2) for z in (8.4, 9.2, 10.0)], mirror=0); put('ramp_gate', (23.4, 13.2, -90)); put('charger', (27.3, 8.8, -90)); put('pay_station', (18.9, 25.2, -15), crisp=1); put('tyre_stack', (9.3, 24.8), mirror=0); put('tool_chest', (8.8, 21, 90), (24.6, 17.8, 0), mirror=0)
    put('potted_palm', (11, 21), (19, 21, 140), crisp=1); put('sofa_2', (11, 23.6, 90), crisp=1); put('cocktail_table', (12.4, 23.6), mirror=0); put('luggage_pile', (18.6, 23.4, -20), crisp=1)
    put('hedge_low', *row(X0 + 1, X1 - 1, Z0 - .85, 2.0, 0), lo=True, mirror=0); put('cypress', *[(x, -1.0, 40 * i, 1.0) for i, x in enumerate((-.4, 7.4, 12.6, 17.4, 24.6))], lo=True); put('palm_fan_m', (3.0, -1.1), (22.0, -1.2, 80), lo=True); put('palm_date_m', (15.4, -1.3, 30), (29.9, 6.4, 60), (.2, 9.0, 10), (30.0, 20.6, 0), (.1, 20.4, 90), lo=True); put('cypress2', *[(x, z, 30 * i) for i, (x, z) in enumerate(((29.6, 2.4), (29.6, 10.6), (29.6, 24.6), (.4, 4.4), (.4, 14.4), (.4, 25.6)))], model='cypress', lo=True)
    put('flowerbed_petunia', (11.75, 2.32, 0, .8, .28), (12.65, 2.32, 180, .8, .28), (18.5, 2.32, 0, .8, .28), mirror=0); put('grass_tuft', *[(2.3, 23.5 + .4 * i, 40 * i, .9, .40) for i in range(8)], *[(27.7, 24.9 + .4 * i, 50 * i, .9, .40) for i in range(6)], mirror=0)
