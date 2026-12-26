"""The bridge between the houses in cubes: a vault of glass on white steel ribs, the boulevard to both sides from the first sun to the last sign, a floor of terrazzo with a wave on either hand, two moving walkways, planting, benches, telescopes."""
import math
import numpy as np
from shapes import quad, at, letters, join
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_boulevard import layers as hours_
from cubes_modern import *

X0, X1, Z0, Z1 = 11, 19, 2, 28; CX = 15; SPRING = 3.35; RISE = 1.75; HALF = 4.0; TOP = SPRING + RISE; RIBS = list(range(2, 29, 2)); WARM = (1, .84, .64)
SIDE = [('litrose1', (1, .34, .58)), ('litviolet1', (.70, .42, 1)), ('litblue1', (.40, .56, 1)), ('litcyan1', (.32, .80, 1))]


def arch(a, r=0.): t = math.radians(a); return CX - (HALF + r) * math.cos(t), SPRING + (RISE + r) * math.sin(t)


def build(R):
    R.world = dict(place='sky_bridge', bearing=0, gain=1.15, low=dict(day_noon=(222, 38, .95), day_gold=(280, 16, .85), day_dawn=(82, 13, .5)), fill=dict(day_noon=2.6, day_morning=1.5), portals=[((X0 + .1, 1.9, 15), (1, 0, 0), 26, 2.9), ((X1 - .1, 1.9, 15), (-1, 0, 0), 26, 2.9), ((CX, 4.7, 15), (0, -1, 0), 7, 26)]); R.volume = (11.6, 2.4, 18.4, 27.6, 1.7, [.4, 1.3, 2.6, 4.2])
    R.layers = {k: v for k, v in hours_().items() if k.startswith('day_')} | {'always': dict(spp=20), 'lamp_room': dict(spp=28, share=[[-6, 1], [3, .8], [12, .35], [30, .25]])}; R.look = 'day_gold+lamp_room'; R.cubes = True; R.even = True; R.cell = 60; R.chunk = 18.; R.coarse = dict(least={}, twice=dict(slats=(4, None)))
    R.extra['sunFrom'] = [.75, 1.0]; R.extra['materials'] = {**INKS, 'city_glass': dict(color=[.9, .95, .95], glass=True, metal=0, rough=.02, tint=.02, specular=.10)}; R.extra['grade'] = {'contrast': 1.22, 'sat': 1.08, 'bloom': .16}; R.extra['deep'] = [.5, 2.0]; R.extra['city'] = dict(place='sky_bridge', bearing=0, sharp=True, bright=2, lit=1.6); R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}
    box_ = ((X0, 0, Z0), (X1, TOP, Z1)); R.probes = [((CX, 2.0, z), *box_) for z in (22, 14, 7)]; R.camera = dict(roof=SPRING + .5, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['convention_center', 'luxor_atrium']; R.seats = []; R.keep = ['movingWalkway:live', 'washerCradle:live', 'birdFlock', 'jetliner', 'stripFireworks']
    R.views = dict(game=((15, 2.9, 24.5), (15, 2.0, 15), 46), south=((15, 2.9, 33.4), (15, 2.0, 24), 46), north=((15, 2.6, 13), (15, 2.0, 2), 50), west=((17.6, 2.4, 19), (11, 1.9, 12.6), 56), east=((12.4, 2.4, 13), (19, 1.9, 7), 56), middle=((17.4, 2.7, 20), (13.4, 1.0, 14.6), 52), up=((15, 1.7, 21), (15, 4.6, 12), 60), plan=((15, 27, 15.1), (15, 0, 15), 58), side=((3, 3, 24), (12, 2, 14), 50))
    H = R.hall = masonry.Hall((6.4, -.35, .2), (20.2, TOP + .5, 29.8)); H.box(6.4, 0, .2, 20.2, TOP + .5, 29.8, None); H.seeds = [(CX, 2, 15)]; T = modern(H); H.fields[''] = {'cut': 0}
    deck(R, H, T); frame(R, H, T); ends(R, H, T); spur(R, H, T); walkways(R, H, T); small(R, H, T); lights(R, H, T); plants(R)
    lean(R, dear=.5, W=6., gallery=.24, ceiling=.42)


def deck(R, H, T):
    """ivory terrazzo; on both sides a wave of navy and sea between brass; two roses"""
    G = Ground(H, (X0 - .3, Z0 - 1.6, X1 + .3, Z1 + 1.6), ['terr', 'terr2', 'navyfloor', 'seafloor', 'goldfloor', 'coralfloor', 'coalfloor', 'brassline', 'graphite']); X, Z = G.X, G.Z; every = G.on(0, -9, 40, 40); G.paint(every, 'terr'); i = np.floor((Z + .025) / .05); G.paint(every & (np.mod(i, 40) == 0), 'terr2')
    for s in (-1, 1):
        d = HALF - s * (X - CX); w = 1.22 + .22 * np.sin(2 * np.pi * Z / 4) + .07 * np.sin(4 * np.pi * Z / 4 + .8); w2 = w - .30 - .08 * np.sin(2 * np.pi * Z / 4 + 1.2); w3 = w2 - .22; G.paint(d < w + .05, 'brassline'); G.paint(d < w, 'seafloor'); G.paint(d < w2 + .05, 'brassline'); G.paint(d < w2, 'navyfloor')
        # little crests: rings of brass in the navy, one in every wave
        for z in np.arange(3, 28, 4): q = np.hypot(X - (CX + s * (HALF - .52)), Z - z); G.paint((q < .26) & (q > .20), 'brassline'); G.paint(q < .13, 'goldfloor')
    for z in (3.3, 26.70):
        q = np.hypot(X - CX, Z - z); a = np.arctan2(X - CX, -(Z - z)); G.paint(q < 1.20, 'brassline'); G.paint(q < 1.15, 'navyfloor'); G.paint((q < .80) & (q > .75), 'brassline'); G.paint(q < .75, 'terr')
        for k, r, c, c2 in ((8, .62, 'seafloor', 'navyfloor'), (4, .74, 'coralfloor', 'goldfloor')):
            p = 2 * math.pi / 4; o = 0 if k == 4 else math.pi / 4; t = np.mod(a - o + p / 2, p) - p / 2; lim = r * .30 / (np.abs(np.sin(np.abs(t))) * 1. + .30 * np.cos(t) + 1e-6); G.paint((q < lim) & (t >= 0), c); G.paint((q < lim) & (t < 0), c2)
    # a rug for the player
    m = G.on(14.0, 13.75, 17.0, 15.75); e = np.minimum(np.minimum(X - 14.0, 17.0 - X), np.minimum(Z - 13.75, 15.75 - Z)); G.paint(m, 'coralfloor'); G.paint(m & (e < .25) & (e > .10), 'navyfloor'); G.paint(m & (e < .10), 'goldfloor')
    for x in (14.75, 15.5, 16.25): v = np.abs(X - x) / .36 + np.abs(Z - 14.75) / .55; G.paint(m & (v < 1), 'goldfloor'); G.paint(m & (v < .8), 'navyfloor'); G.paint(m & (v < .45), 'terr')
    with H.group('floor', mirror=1, cut=0, light=4): G.lay(T)
    for z, t in ((3.3, 'Sky Bridge'), (26.70, 'Sky Bridge')): roundwords(R, t, CX, z, .87, .20, 0, top=True, mat='brass'); roundwords(R, 'Las Vegas', CX, z, .87, .20, 180, mat='brass')
    H.box(X0 - .3, -.35, Z0 - 1.6, X1 + .3, -.05, Z1 + 1.6, T.steelgrey1)


def sunrise(m):
    """rays and two rings round the middle of a bay's foot, a full disc in them"""
    def on(X, Y, Z):
        u, v = Z - m, Y - .35; r = np.hypot(u, v); w = np.arctan2(v, u) / math.pi * 14 + .5; ray = (np.abs(np.mod(w, 1) - .5) * math.pi / 14 * r < .026) & ((np.floor(w) % 2 < 1) | (r > .56))
        return (r < .16) | (np.abs(r - .26) < .028) | ((r > .26) & ray) | ((np.abs(r - .56) < .022)) | (np.abs(u) > .85) | (v < .05)
    return on


def fans(m):
    """scales as on the roofs of the twenties: rings about points set like bricks, the upper row before the lower"""
    def on(X, Y, Z):
        u, v = Z - m, Y - .35; out = np.zeros(np.broadcast(X, Y, Z).shape, bool); free = ~out
        for k in range(0, 3):
            c = np.round((u - .25 * (k % 2)) / .50) * .50 + .25 * (k % 2); r = np.hypot(u - c, (v - .25 * k)); here = free & (r < .325) & (v > .25 * k); out |= here & ((r > .27) | (r < .085)); free &= ~here
        return out | (np.abs(u) > .85) | (v < .05)
    return on


def frame(R, H, T):
    """ledges with their line of light, posts, handrails, the ribs of the vault, the panes"""
    W, S, D_ = T.steelwhite1, T.steelgrey1, T.graphite1; doors_ = [(13.45, 15.55)]
    for s, x in ((-1, X0), (1, X1)):
        parts = [(Z0, 13.45), (15.55, Z1)] if s < 0 else [(Z0, Z1)]; o = lambda a, b: sorted((x + s * a, x + s * b))
        for a, b in parts:
            p, q = o(-.05, .20); H.box(p, 0, a, q, .30, b, T.steelwhite); p, q = o(-.10, .20); H.box(p, .30, a, q, .35, b, D_); p, q = o(-.075, -.05); H.box(p, .0, a, q, .10, b, D_)
            for z in np.arange(math.ceil(a), b - .01, 1.0): p, q = o(-.075, -.05); H.box(p, .10, z - .0125, q, .30, z + .0125, S)
            p, q = o(-.10, -.05); H.box(p, 1.0, a + .1, q, 1.05, b - .1, T.brassline1)      # the rail
        with H.group('ceiling', cut=0):
            p, q = o(-.10, .15); H.box(p, SPRING - .05, Z0, q, SPRING + .05, Z1, W); p, q = o(-.125, -.10); H.box(p, SPRING - .075, Z0, q, SPRING - .05, Z1, S)
        for k in range(4):      # the line of light on the ledge: rose, violet, blue, sea
            a, b = Z0 + 6.5 * k, Z0 + 6.5 * (k + 1); p, q = o(-.125, -.10); L_, col = SIDE[k]
            for u, v in ([(a, b)] if s > 0 or not (a < 14.5 < b) else [(a, 13.45), (15.55, b)]):
                with H.group('lit', cut=0, light=0): H.box(p, .30, u, q, .325, v, getattr(T, L_))
                R.lamp('area', 'lamp_room', at=(x - s * .16, .27, (u + v) / 2), to=(-s * .5, -1, 0), power=1.3 * (v - u) / 6.5, size=(.05, v - u), color=col)
    with H.group('gallery', cut=0, light=1):      # the parapet before the glass: pierced brass, in every other bay a rising sun, between them fans one over the other
        for s, x in ((-1, X0), (1, X1)):
            p, q = sorted((x + s * -.10, x + s * -.05))
            for z in range(Z0, Z1, 2):
                if s < 0 and 13 < z + 1 < 16: continue
                a, b = z + .10, z + 1.90; m = z + 1
                H.shape_(p, .35, a, q, 1.0, b, T.brassline1 if z // 2 % 2 else T.steelwhite1, sunrise(m) if z // 2 % 2 else fans(m))
    for z in RIBS:
        zz = min(max(z, Z0 + .10), Z1 - .10)
        for s, x in ((-1, X0), (1, X1)):
            if s < 0 and 13.4 < zz < 15.6: continue
            p, q = sorted((x - s * .10, x + s * .15)); H.box(p, 0, zz - .05, q, SPRING, zz + .05, W); p, q = sorted((x - s * .125, x - s * .10)); H.box(p, .35, zz - .025, q, SPRING - .1, zz + .025, S)
        with H.group('ceiling', cut=0): H.shape_(X0 - .2, SPRING, zz - .05, X1 + .2, TOP + .2, zz + .05, W, lambda X, Y, Z: (lambda r: (r > .975) & (r < 1.045))(np.hypot((X - CX) / HALF, (Y - SPRING) / RISE)))
    for z in (13.45, 15.55): H.box(X0 - .15, 0, z - .075, X0 + .10, SPRING, z + .075, W)
    for z in np.arange(3, 28, 2):      # a thin bar in the middle of each bay
        for s, x in ((-1, X0), (1, X1)):
            if s < 0 and 13.4 < z < 15.6: continue
            p, q = sorted((x, x + s * .05)); H.box(p, .35, z - .025, q, SPRING, z + .025, S)
    PUR = (28, 60, 90, 120, 152)
    with H.group('ceiling', cut=0):
        for a in PUR: x, y = (round(k / .05) * .05 for k in arch(a)); H.box(x - .05, y - .05, Z0, x + .05, y + .05, Z1, W)
        # a spine of lamps under the crown
        H.box(CX - .15, TOP - .20, Z0 + .1, CX + .15, TOP - .05, Z1 - .1, W); H.box(CX - .175, TOP - .20, Z0 + .1, CX + .175, TOP - .175, Z1 - .1, S)
    with H.group('lit', cut=0, light=0): H.box(CX - .075, TOP - .225, Z0 + .3, CX + .075, TOP - .20, Z1 - .3, T.litwhite1)
    f = dict(dens=0); y0 = .35
    for x, spans in ((X0 - .03, [(Z0, 13.45), (15.55, Z1)]), (X1 + .03, [(Z0, Z1)])): [R.add('city_glass', quad((x, y0, b), (x, y0, a), (x, SPRING, a), (x, SPRING, b)) if x < CX else quad((x, y0, a), (x, y0, b), (x, SPRING, b), (x, SPRING, a)), **f) for a, b in spans]
    A = [0, *PUR, 180]; P = [arch(a, .03) for a in np.linspace(0, 180, 13)]; [R.add('city_glass', quad((a[0], a[1], Z0), (a[0], a[1], Z1), (b[0], b[1], Z1), (b[0], b[1], Z0)), cut=1, **f) for a, b in zip(P, P[1:])]


def endwall(R, H, T, z, out, u0=14, u1=17, h=2.85):
    """a wall that closes the vault: limestone, slats of teak to both sides of a door; out: which way the next house lies"""
    a, b = sorted((z, z + out * .30)); ins = lambda X, Y, Z: (Y < SPRING) | (np.hypot((X - CX) / (HALF + .18), (Y - SPRING) / (RISE + .18)) < 1); H.shape_(X0 - .2, 0, a, X1 + .2, TOP + .2, b, T.limewall, ins); H.box(u0, 0, a - .1, u1, h, b + .1, None)
    r = 0 if out < 0 else 180; w = H.wall(X0 if r == 0 else X1, 0, z, r); n = q_(X1 - X0); U = (lambda x: q_(x - X0)) if r == 0 else (lambda x: q_(X1 - x)); p, q = sorted((U(u0), U(u1)))
    if out < 0:
        for i0, i1 in ((3, p - 8), (q + 8, n - 3)):
            w.cells(i0, 4, 0, i1, 132, 1, T.graphite1); w.cells(i0, 132, 0, i1, 134, 5, T.brassline1)
            with H.group('slats', cut=0, dear=.6):      # a dune of teak: every slat swells and sinks along its height, its neighbour a little later
                for i in range(i0 + i0 % 2, i1 - 2, 3):
                    for v in range(4, 132, 2): w.cells(i, v, 1, i + 2, v + 2, 2 + int(round(1.5 + 1.5 * math.sin(v * .075 + i * .055 + 1.1 * math.sin(i * .031)))), T.teakslat1)
        w.cells(0, 0, 0, p - 6, 4, 3, T.graphite1); w.cells(q + 6, 0, 0, n, 4, 3, T.graphite1)
        for i0, i1 in ((p - 6, p), (q, q + 6)): w.cells(i0, 0, 0, i1, q_(h) + 6, 5, T.steelwhite1); w.cells(i0 + 2, 0, 5, i1 - 2, q_(h), 6, T.brassline1)
        w.cells(p - 6, q_(h), 0, q + 6, q_(h) + 6, 5, T.steelwhite1); w.cells(p, q_(h), 5, q, q_(h) + 1, 6, T.brassline1)
        m = (p + q) // 2; c = q_(HALF); w.cells(c - 74, q_(3.32), 1, c + 74, q_(3.32) + 26, 4, T.navyfloor1); w.frame(c - 76, q_(3.32) - 2, c + 76, q_(3.32) + 28, 2, 5, T.brassline1)
    # the lit hall behind it
    e = z + out * 1.75; a, b = sorted((z + out * .3, e)); H.box(u0 - .1, 0, a, u0, h, b, T.limewall); H.box(u1, 0, a, u1 + .1, h, b, T.limewall); H.box(u0 - .1, h, a, u1 + .1, h + .1, b, T.steelwhite1); c = sorted((e, e + out * .1)); H.box(u0 - .1, 0, c[0], u1 + .1, h + .1, c[1], T.hallglow); w = H.wall((u0 + u1) / 2, 0, e, r)
    for u in (-58, -30, -1, 28, 56): w.cells(u, 0, 0, u + 2, q_(h), 2, T.brassline1)
    w.cells(-60, 34, 0, 60, 36, 2, T.brassline1); w.cells(-60, 0, 0, 60, 6, 1, T.graphite1); [w.cells(u, 38, 1, u + 1, 46, 3, T.brassline1) for u in (-4, 3)]
    R.lamp('area', 'always', at=((u0 + u1) / 2, h - .08, z + out * 1.0), to=(0, -1, -out * .4), power=9, size=(2.4, .6), color=WARM)


def ends(R, H, T):
    endwall(R, H, T, Z0, -1); words(R, 'Convention Center', CX, 3.32 + .20, Z0 + .10 + .004, size=.36, depth=.02, mat='glow_letters', res=3, cut=0)
    with H.group('wall_south', cut=1): endwall(R, H, T, Z1, 1)


def spur(R, H, T):
    """the glazed way to the pyramid: gold hoops, a warm floor, at its end two leaves of black glass with a sun on them"""
    xa, xb = 7.1, X0 - .15; z0, z1 = 13.5, 15.5; H.box(xa, -.30, z0 - .1, xb + .1, -.05, z1 + .1, T.graphite1)
    with H.group('floor', mirror=1, cut=0, light=4): H.box(xa, -.05, z0, xb + .15, 0, z1, T.goldfloor); H.box(xa, -.05, z0 + .15, xb + .15, 0, z1 - .15, T.navyfloor)
    ins = lambda k: (lambda X, Y, Z: (lambda r: (r > k) & (r < 1.10))(np.where(Y < 1.9, np.abs(Z - 14.5), np.hypot(Z - 14.5, (Y - 1.9) * 1.1))))
    with H.group('gallery', cut=0, light=1):
        for x in np.arange(xa + .1, xb, .80): H.shape_(x - .05, 0, z0 - .15, x + .05, 3.0, z1 + .15, T.brassline1, ins(1.0))
    for z in (z0 - .06, z1 + .06): H.box(xa, 0, z - .04, xb, .25, z + .04, T.graphite1); R.add('city_glass', quad((xa, .25, z), (xb, .25, z), (xb, 2.0, z), (xa, 2.0, z)) if z < 14.5 else quad((xb, .25, z), (xa, .25, z), (xa, 2.0, z), (xb, 2.0, z)), dens=0)
    # over the glass a wall with its name, seen from the bridge
    H.box(X0 - .15, 2.75, 13.45, X0 + .05, SPRING, 15.55, T.steelwhite1); w = H.wall(X0 + .05, 0, 14.5, 90); w.cells(-40, 112, 0, 40, 130, 2, T.navyfloor1); w.frame(-42, 110, 42, 132, 2, 3, T.brassline1)
    H.box(xa - .1, 0, z0 - .15, xa, 3.0, z1 + .15, T.coalfloor); w = H.wall(xa, 0, 14.5, 90); u, v = np.meshgrid(np.arange(-36, 36) + .5, np.arange(0, 104) + .5, indexing='ij'); d = np.hypot(u, v - 64); a = np.arctan2(u, v - 64); w.cells(-36, 0, 0, 36, 104, 1, T.graphite1); masked(w, d < 12, -36, 0, 1, 2, T.brassline1); masked(w, (d > 14) & (d < 30) & (np.abs(np.mod(a * 12 / np.pi + .5, 1) - .5) < .22), -36, 0, 1, 2, T.goldfloor1); w.cells(-1, 0, 1, 1, 104, 2, T.brassline1); w.frame(-37, 0, 37, 105, 2, 3, T.brassline1); [w.cells(s * 4 - 1, 36, 2, s * 4 + 1, 48, 4, T.brassline1) for s in (-1, 1)]
    words(R, 'Luxor', X0 + .05 + .05 + .004, 2.75 + .14 - .0, 14.5, 90, .28, .02, 'glow_letters', res=3, cut=0)


def walkways(R, H, T):
    """two belts each, between balustrades of glass; the slats and those who ride are the game's"""
    S, D_, W = T.steelgrey1, T.graphite1, T.steelwhite1
    for z in (8.6, 21.4):
        a, b = z - 4.0, z + 4.0
        H.box(CX - 1.30, 0, a, CX + 1.30, .05, b, S); H.box(CX - 1.15, .05, a + .5, CX + 1.15, .075, b - .5, S)
        for s in (-1, 1): zz = z + s * 3.9; H.box(CX - 1.15, .05, zz - .025, CX + 1.15, .075, zz + .025, T.lineyellow1); [H.box(x, .05, min(zz - s * .10, zz - s * .70), x + .025, .075, max(zz - s * .10, zz - s * .70), T.steelwhite1) for x in np.arange(CX - 1.10, CX + 1.1, .10)]
        for x in (CX - 1.25, CX, CX + 1.25):
            H.box(x - .075, .05, a + .15, x + .075, .25, b - .15, D_); H.box(x - .05, .25, a + .15, x + .05, .30, b - .15, S); H.shape_(x - .05, .25, a, x + .05, .95, b, T.coalfloor1, lambda X, Y, Z: (lambda e: ((Y > .875) & (e > .22)) | ((e <= .30) & (np.abs(np.hypot(e - .30, Y - .625) - .285) < .04)))(np.minimum(Z - a, b - Z)))
            with H.group('lit', cut=0, light=0): [H.box(x + s * .075 - (.025 if s < 0 else 0), .175, a + .3, x + s * .075 + (.025 if s > 0 else 0), .20, b - .3, T.litwhite1) for s in (-1, 1)]
            R.add('glass', quad((x, .30, b - .35), (x, .30, a + .35), (x, .88, a + .35), (x, .88, b - .35)), dens=0, cut=1)
        for x in (CX - .62, CX + .62): R.lamp('area', 'lamp_room', at=(x, .22, z), to=(0, -1, 0), power=.9, size=(.9, 7), color=WARM)


def small(R, H, T):
    # planters let into the ledge line: low troughs of white steel with a teak band
    for x, z in ((11.6, 18.5), (11.6, 6), (11.6, 23.5), (18.4, 8.5), (18.4, 13.5), (18.4, 21)):
        q = (x - .30, z - 1.2, x + .30, z + 1.2); H.box(q[0] + .05, 0, q[1] + .05, q[2] - .05, .05, q[3] - .05, T.graphite1); H.ring(q, .05, .45, .05, T.steelwhite1); H.box(q[0] + .05, .05, q[1] + .05, q[2] - .05, .35, q[3] - .05, T.graphite1); H.ring((q[0] - .025, q[1] - .025, q[2] + .025, q[3] + .025), .35, .40, .05, T.brassline1)
        for w, L in H.faces(q).values(): n = q_(L); [w.cells(i, 3, 0, i + 2, 12, 1, T.teakslat1) for i in range(1, n - 1, 3)]


def lights(R, H, T):
    F = lambda x, y, z, to, p, a=64, c=WARM: R.lamp('spot', 'lamp_room', at=(x, y, z), to=to, power=p, angle=a, blend=.9, radius=.06, color=c)
    for z in np.arange(4, 28, 4): R.lamp('area', 'lamp_room', at=(CX, TOP - .26, z), to=(0, -1, 0), power=13, size=(.2, 3.6), color=(1, .87, .70))
    for z in (5, 9, 13, 17, 21, 25):
        for s in (-1, 1): x, y = arch(60 if s < 0 else 120); F(x, y - .12, z, (s * .10, -1, -.18), 15, 74)
    for z in (6.0, 23.5, 18.5): F(12.0, 3.2, z, (-.12, -1, 0), 6, 60)
    for z in (8.5, 13.5, 21): F(18.0, 3.2, z, (.12, -1, 0), 6, 60)
    for x in (12.6, 17.4): F(x, SPRING + .6, Z0 + 1.3, (0, -.75, -.6), 12, 74)
    R.lamp('area', 'always', at=(9.0, 2.7, 14.5), to=(0, -1, 0), power=6, size=(3.2, 1.2), color=(1, .74, .42)); R.lamp('area', 'lamp_room', at=(CX, 4.4, 27.5), to=(0, -.5, -1), power=10, size=(5, .4), color=WARM)


def plants(R):
    put = putter(R)
    for i, (x, z) in enumerate(((11.6, 18.5), (11.6, 6), (11.6, 23.5), (18.4, 8.5), (18.4, 13.5), (18.4, 21))): put(('flowerbed_petunia', 'flowerbed_red', 'flowerbed_marigold')[i % 3], *[(x, z + d, 90 + 180 * (j % 2), .92, .24) for j, d in enumerate((-.75, 0, .75))], mirror=0)
    put('potted_palm', (11.75, 3.1), (18.25, 3.1, 140), crisp=1); put('bench', (11.55, 9.5, 90), (11.55, 21, 90), (18.45, 11, -90), (18.45, 18, -90), (18.45, 24, -90)); put('telescope', (11.6, 11.8, 90), (18.4, 15.8, -90), (18.4, 5.8, -90)); put('wayfinder_bridge', (12.5, 12.7, 0), crisp=1); put('wayfinder_hall', (17.6, 26.3, 0), crisp=1); put('tram_board', (12.3, 26.4, 10), crisp=1)
    put('busker_case', (15.9, 15.45, 12), mirror=0); put('amp_stack', (14.3, 14.35, 12, .8)); put('held_guitar', (15.5, 14.62, 0, 1, .98), crisp=1); put('candle_heart', (12.95, 16.35), mirror=0); put('flower_urn', (12.32, 16.62, 0, .6), mirror=0)
