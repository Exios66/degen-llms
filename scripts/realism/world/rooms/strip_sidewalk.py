"""Las Vegas Boulevard before Mandalay Bay: forecourt with a porte cochere, pools and garden walls, the road with its median, and the pavement on this side. The town all round is the ring of pictures strip_sidewalk; the plan is the walk's."""
from street import *

LAMP = (1, .76, .46); HOT = (1, .86, .66); D = -DROP
LAMPS = [(x, 11.5) for x in (4.5, 8.5, 12.4, 17.6, 21.5, 25.5)] + [(x, 18.5) for x in (3.4, 12.4, 17.6, 26.4)]; BEYOND = [(-6, 11.5), (-14, 18.5), (-22, 11.5), (36, 11.5), (44, 18.5), (52, 11.5)]


def build(R):
    R.world = dict(place='strip_sidewalk', bearing=302, gain=1.0); R.look = 'day_noon'; R.volume = (0, 0, 30, 32, 2.0, [.4, 1.4, 3.2, 6.0]); R.sizes = {0: (2048, 2048)}; R.cell = 70; R.few = 34000
    R.layers = {'day_' + h: dict(spp=14) if h in ('dawn', 'morning', 'noon') else dict(spp=24, less=2) for h in ('noon', 'night', 'morning', 'gold', 'dusk', 'dawn')} | {'lamp_' + l: dict(spp=32, less=2) for l in ('windows', 'streets', 'floods', 'signs')}; R.layers['day_gold']['gain'] = 2.4; R.layers['day_dusk']['gain'] = 1.7      # the tower's own shadow lies on the drive in the evening: the eye opens
    R.probes = [((15, 2.4, 9.6), (-40, 0, -14), (70, 40, 60)), ((15, 2.4, 22), (-40, 0, -14), (70, 40, 60))]; R.camera = {'open': True}; R.signed = ['registration_lobby', 'valet_garage', 'strip_luxor']; R.keep = ['stripTraffic', 'jetliner', 'birdFlock']
    R.views = dict(house=((9.5, 1.8, 6.4), (6.2, 2.2, -1.6), 52), game=((15, 4.0, 33), (15, 1.7, 21), 46), front=((15, 1.7, 19.5), (15, 3.0, 2), 52), west=((20, 2.2, 22), (4, 1.4, 17), 52), east=((12, 2.6, 25), (27, 1.3, 16), 52), road=((2, 1.7, 19.6), (24, .8, 13.5), 46), top=((15, 22, 34), (15, 0, 14), 50), pool=((14.6, 1.7, 11.4), (8, .8, 3), 50), rose=((15, 5, 27.5), (15, 0, 21.5), 50)); T = lambda *h: [lin(x) for x in h]
    free = ('glass', 'glow_lobby', 'glow_sign', 'glow_soft', 'glow_poster', 'glow_warm', 'water_pool', 'iron', 'glow_lamp', 'p_screen')
    def add(d, dens=20, **k): [R.add(m, g, dens=0 if m in free else dens, **({**k, 'lamp': 'lamp_floods'} if m == 'glow_sign' else {**k, 'lamp': 'lamp_streets'} if m in ('glow_soft', 'glow_poster', 'glow_warm') else k)) for m, g in d.items()]
    L = sh.LineString; B_ = sh.box

    # ── road: two lanes each way, worn by wheels ──
    X = (-48, 78); cross = (13.0, 17.0)
    for za, zb in ((12.0, 14.0), (16.0, 18.0)):
        for a, b, dens in ((X[0], 0, 5), (0, cross[0] - 1.1, 26), (cross[1] + 1.1, 30, 26), (30, X[1], 5)):
            g = []; n = 7; zs = np.linspace(za + .46, zb - .02 if zb == 14 else zb - .46, n + 1) if za == 12 else np.linspace(za + .02, zb - .46, n + 1)
            for i in range(n): w = 1 - .10 * math.sin(math.pi * (i + .5) / n * 2) ** 2 + .04 * (i % 2); g.append(quad((a, D, zs[i + 1]), (b, D, zs[i + 1]), (b, D, zs[i]), (a, D, zs[i]), max(1, round((b - a) / 8)), 1, (w, w, w * 1.01), uv=((a, -zs[i + 1]), (b, -zs[i + 1]), (b, -zs[i]), (a, -zs[i]))))
            R.add('asphalt', join(g).plane((1, 0, 0), (0, 0, 1)), dens=dens)
    # the crossing is raised to the pavement: brick red slabs between white bars
    R.add('paving', carpet_of(B_(cross[0], 12, cross[1], 18), 0, T(0x9c5a44, 0x8c4e3a, 0xa8664c), (.4, .2), 11, .003), dens=26); R.add('asphalt', join([ramp(cross[0], cross[0] - 1.1, 0, 0)][:0] + [quad((x1, D if o else 0, zb), (x1, D if o else 0, za), (x0, 0 if o else D, za), (x0, 0 if o else D, zb)).flip() if False else quad((x0, ya, zb), (x1, yb, zb), (x1, yb, za), (x0, ya, za)) for za, zb in ((12.46, 13.98), (16.02, 17.54)) for x0, x1, ya, yb, o in ((cross[0] - 1.1, cross[0], D, 0, 0), (cross[1], cross[1] + 1.1, 0, D, 1))]), dens=22)
    white = (.80, .79, .75); marks = [floor(x - .2, z, x + .2, z + 1.32, .004, white) for z in (12.4, 16.3) for x in np.arange(13.35, 17, .66)] + [floor(x, z, x + .35, z + 1.45, D + .004, white) for x, z in ((11.2, 16.25), (18.45, 12.3))]
    marks += [Geo([(x0, y0, z1), (x1, y1, z1), (x1, y1, z0), (x0, y0, z0)], [(0, 1, 2, 3)], c=white) for z0, z1 in ((12.7, 12.9), (13.3, 13.5), (16.5, 16.7), (17.1, 17.3)) for x0, x1, y0, y1 in ((12.1, 12.8, D + .028, D + .110), (17.2, 17.9, .110 + D, .028 + D))]
    marks += [dash(x, z - .06, x + 1.6, z + .06) for z in (13.0, 17.0) for x in np.arange(X[0], X[1], 4.6) if not (cross[0] - 3 < x < cross[1] + 1.5)] + [dash(a, z - .05, b, z + .05, c=(.80, .58, .16)) for z in (13.78, 16.22) for a, b in ((X[0], cross[0] - 1.3), (cross[1] + 1.3, X[1]))]
    marks += [floor(x + .08 * k, 17.08 + .0 * k, x + .08 * k + .05, 17.5, D + .004, white) for x in () for k in ()]; R.add('stucco', join(marks), dens=10)
    for z, way in ((12, 1), (14, -1), (16, 1), (18, -1)):
        for a, b in ((X[0], cross[0] if z in (12, 18) else cross[0]), (cross[1], X[1])):
            far = [(a, z), (b, z)] if way < 0 else [(b, z), (a, z)]; dn = 14; R.add('kerb', kerb(far, seed=z), dens=dn)
    for x in (cross[0], cross[1]): s = 1 if x == cross[0] else -1; R.add('kerb', join([quad((x, D, z1), (x, D, z0), (x, 0, z0), (x, 0, z1)) if s < 0 else quad((x, D, z0), (x, D, z1), (x, 0, z1), (x, 0, z0)) for z0, z1 in ((12, 12.46), (13.98, 14.02), (15.98, 16.02), (17.54, 18))]), dens=10)
    for x in (3.0, 10.2, 20.6, 27.4): add(drain(x, 12.27, D + .016), 20); add(drain(x + .8, 17.73, D + .016), 20)
    for x, z in ((8.9, 13.2), (22.7, 16.9), (3.8, 17.2)): R.add('iron', manhole(x, z, D + .002), dens=0)
    R.add('kerb', join([domes(13.2, z, 16.8, z + .6) for z in (11.3, 18.1)]), dens=14)
    # mortar under every joint, else the town behind shines through; and the flush stone between the crossing and its warning strips
    R.add('stucco', join([floor(a, z0, b, z1, -.006, (.34, .31, .27)) for a, b, z0, z1 in ((-3.9, 33.9, 1.7, 8.5), (X[0], X[1], 8.5, 11.95), (X[0], X[1], 14.05, 15.95), (cross[0], cross[1], 11.95, 18.05), (X[0], X[1], 18.05, 21.5), (-3.9, 33.9, 21.5, 35.9))]), dens=0)
    R.add('kerb', join([floor(cross[0] - .3, a, cross[1] + .3, b, -.0015) for a, b in ((11.8, 12.02), (17.98, 18.2))]), dens=0)

    # ── median ──
    med = sh.MultiPolygon([B_(X[0], 14.16, cross[0], 15.84), B_(cross[1], 14.16, X[1], 15.84)]); near = B_(-2, 13, 32, 17); R.add('paving', carpet_of(med.intersection(near), 0, T(0xc9b594, 0xbfa983, 0xd3c2a2), (.6, .3), 21), dens=22); R.add('gravel', ground(med.difference(near), 0), dens=4)
    for q in ((2.3, 14.22, 6.5, 15.0), (7.3, 14.22, 12.5, 15.0), (18.9, 14.22, 24.3, 15.0)): add(planter(*q, h=.34, t=.14, cap=.05))
    welcome(R, add, 21.6, 14.62)

    # ── forecourt: drive in two tones, crossed by the carpet, pavement against the road ──
    drive = B_(-4, 6.9, 34, 11.0); band = sh.unary_union([drive.difference(drive.buffer(-.32, join_style='mitre')), *[B_(x - .16, 6.9, x + .16, 11.0) for x in np.arange(-.3, 34, 5.1)]]); R.add('paving', carpet_of(drive.difference(band), 0, T(0xb89a78, 0xa98b6a, 0xc4a988, 0xb0866a), (.42, .21), 31, .0025), dens=26); R.add('granite', carpet_of(band, 0, [(1.5, 1.45, 1.4), (1.35, 1.3, 1.26)], (.64, .32), 32), dens=26)
    R.add('paving', carpet_of(B_(-4, 11.0, 34, 11.84).difference(B_(13.2, 11.3, 16.8, 11.84)), 0, T(0xd2c4a8, 0xc8b898, 0xdacdb4), (.84, .42), 33), dens=26); R.add('kerb', join([kerb([(-4, 11.0), (-4.01, 11.0)], 3)][:0] or [Geo()]), dens=10) if False else None
    walkN = B_(4.0, 1.6, 26.0, 6.9); taken = sh.unary_union([B_(5.6, 3.8, 11.4, 6.9), B_(18.6, 3.8, 24.4, 6.9), B_(4.9, 1.6, 12.1, 3.2), B_(17.9, 1.6, 25.1, 3.2)]); rug_ = B_(13.8, 1.7, 16.2, 10.6); R.add('paving', carpet_of(walkN.difference(taken), 0, T(0xdccfb4, 0xd2c3a4, 0xe2d7c0), (.8, .8), 34, origin=(.2, .1)), dens=26)
    R.add('carpet_cut', join([box(13.8, 0, 1.7, 16.2, .012, 10.6, .004, 'b', lin(0x8c1a22)), *[box(a, .012, 1.75, b, .0135, 10.55, 0, 'b', lin(0xc89a4a)) for a, b in ((13.88, 13.94), (16.06, 16.12))]]), dens=26)
    for x in (8.5, 21.5): add(basin(x - 2.9, 4.0, x + 2.9, 6.8)); add(planter(x - 3.5, 2.05, x + 3.5, 3.12, h=.52, t=.18)); fountain(R, add, x, 5.4)
    for s, x in ((1, 12.2), (-1, 17.8)): R.add('sandstone', at(sweep([(-.4, .50), (.0, .50), (.05, .49), (.06, .46), (.03, .42), (0, .40), (0, .12), (.05, .10), (.05, 0)], rect(-.62, -.98, .62, .98), True, c=PALE), x, 0, 5.6, 12 * s), dens=24, cut=0)
    for x in (12.5, 17.5): add({m: at(g, x, 0, 3.5) for m, g in urn().items()}, 24)
    # the house: glazed front under the canopy, and the walls of the gardens
    can, lamps = canopy(11.4, 6.0, 5.1, name='MANDALAY BAY', letter=.54, cols=((-.435, .33), (.435, .33))); add({m: at(g, 15, 0, 1.4) for m, g in can.items()}, 20, cut=0); add({m: at(g, 15, 0, -1.6) for m, g in front(11.4, 5.1).items()}, 16, cut=0); house(R, add)
    for x, y, z in lamps: R.add('glow_warm', at(disc(.09, 14).flip(), 15 + x, y - .004, 1.4 + z), dens=0, lamp='lamp_streets'); R.lamp('spot', 'lamp_streets', at=(15 + x, y - .02, 1.4 + z), power=5.5, angle=110, blend=.8, radius=.09, color=HOT)
    for a, b in (((1.2, 1.3), (9.2, 1.3)), ((20.8, 1.3), (28.8, 1.3))): add(garden_wall(a, b, 1.7, posts=4), 18, cut=0)
    monument(R, add, .5, 7.6)

    # ── the pavement on this side ──
    south = B_(-6, 18.16, 36, 36); rose = sh.Point(15, 22).buffer(3.0, quad_segs=20); beds = sh.unary_union([B_(8.9, 26.45, 13.1, 27.55), B_(17.3, 26.45, 23.5, 27.55)]); edge = sh.unary_union([B_(-6, 18.16, 36, 18.62), B_(-6, 20.75, 36, 20.95), B_(-6, 25.4, 36, 25.6), *[B_(x - .1, 18.62, x + .1, 36) for x in (-1, 3, 7, 11, 19, 23, 27, 31)]]).difference(rose).difference(B_(13.2, 18.1, 16.8, 18.7)); inner = south.difference(sh.unary_union([rose, beds, edge, B_(13.2, 18.1, 16.8, 18.7)])); near = B_(0, 18, 30, 32)
    R.add('paving', carpet_of(inner.intersection(near), 0, T(0xcfc4ae, 0xc6baa2, 0xd6ccb8), (1.0, 1.0), 41, .004, origin=(0, .95)), dens=26); R.add('granite', carpet_of(edge.intersection(near), 0, [(1.25, 1.2, 1.15), (1.05, 1.02, 1.0)], (.5, .5), 42, .003), dens=26); R.add('paving', carpet_of(south.difference(near), 0, T(0xcfc4ae, 0xc6baa2), (1.5, 1.5), 43, .006), dens=6)
    med = compass(15, 22, 3.0); tone = dict(marble_black=(.55, .54, .56), marble_brown=(1.9, 1.35, 1.0), marble_gold=(3.2, 2.5, 1.6), marble_cream=(3.4, 3.1, 2.6), marble_white=(3.7, 3.6, 3.4), marble_green=(1.0, 1.55, 1.45))
    for i, (m, q) in enumerate(med.items()): s = sh.MultiPolygon([p for a in q for p in getattr(a, 'geoms', [a]) if p.geom_type == 'Polygon' and p.area > 1e-5]); R.add('granite', slabs(s, .75 if m in ('marble_cream', 'marble_brown', 'marble_green') else None, None, 50 + i, .002, (15, 22), sheet='rose').tint(tone[m]), dens=26)
    for q in ((8.9, 26.45, 13.1, 27.55), (17.3, 26.45, 23.5, 27.55)): add(planter(*q, h=.42, t=.16))
    for i, (x, z) in enumerate(((6.2, 21.9), (7.4, 21.9), (8.6, 21.9), (21.2, 20.4 + .75), (22.4, 21.15), (23.6, 21.15))): star(R, x, z)
    add({m: at(g, 7.6, 0, 19.35, 180) for m, g in shelter().items()}, 24, cut=1); R.lamp('area', 'lamp_streets', at=(7.6, 2.42, 19.35), power=.9, size=(2.6, .16), color=(1, .95, .88)); [R.lamp('area', 'lamp_streets', at=(5.9 + .15 * s - .02, 1.1, 19.35), to=(s, 0, 0), power=.55, size=(.9, 1.6), color=(.9, .95, 1)) for s in (-1, 1)]
    add({m: at(g, 1.9, 0, 22.5, 90) for m, g in archway(2.7, 2.75, 'Valet').items()}, 20, cut=1); add({m: at(g, 15.5, 0, 27.9) for m, g in archway(3.4, 3.0, 'Luxor', depth=.5).items()}, 16, cut=1)
    for t, x, z, r in ((['Valet parking'], 3.4, 20.7, 0), (['Taxi line'], 7.2, 24.4, 0), (['Luxor', 'Excalibur'], 18.2, 25.6, 0)): add({m: at(g, x, 0, z, r) for m, g in signpost(t).items()}, 24, cut=1)
    # low walls close the plan east and west; gravel gardens run out to the town
    for x in (28.55, 1.45): add(garden_wall(*(((x, 27.6), (x, 18.7)) if x > 15 else ((x, 24.6), (x, 28))), .62, .3, 4), 14) if x > 15 else None
    far = B_(-48, -26, 78, 70).difference(sh.unary_union([B_(-48, 11.84, 78, 18.16), B_(-4, 6.9, 34, 11.84), B_(4, -4.6, 26, 6.9), B_(-6, 18.16, 36, 36)])); walk = far.intersection(sh.unary_union([B_(-48, 8.4, 78, 11.84), B_(-48, 18.16, 78, 21.6)])); R.add('gravel', ground(far.difference(walk), -.01, (1.0, .98, .95)), dens=3); R.add('paving', carpet_of(walk, 0, T(0xc4b89f, 0xbcaf95), (1.8, 1.8), 44, .006), dens=5)

    # ── lamps ──
    R.proto('lamppost', lamppost(), dens=0); R.proto('globe', dict(glow_lamp=at(lathe([(.02, 0), (.12, .05), (.175, .16), (.175, .22), (.12, .33), (.03, .37)], 12), 0, 4.62, 0)), dens=0, lamp='lamp_streets')
    for x, z in LAMPS + BEYOND: R.put('lamppost', x, z); R.put('globe', x, z); R.lamp('point', 'lamp_streets', at=(x, 4.82, z), power=6.2, radius=.16, color=LAMP)
    for x, z in ((5, 2.9), (8.5, 2.9), (20.6, 2.9), (25, 2.9), (4.6, 6.6), (2.6, 10.6), (27.4, 10.6)): R.lamp('spot', 'lamp_floods', at=(x, .55, z - .1), to=(0, 1, -.12), power=11, angle=70, blend=.9, radius=.08, color=(1, .84, .6))
    for x in (12.2, 17.8): R.lamp('spot', 'lamp_floods', at=(x, .12, 7.3), to=(0, .55, -.8), power=3, angle=60, blend=.9, radius=.06, color=HOT)
    for x in (3.5, 6.5, 23.5, 26.5): R.lamp('spot', 'lamp_floods', at=(x, .1, 2.1), to=(0, 1, -.5), power=1.4, angle=110, blend=1, radius=.05, color=(1, .74, .42))

    wear(R); plants(R)


def wear(R):
    """what years of traffic leave on a road: patches with tarred seams, filled cracks, oil where cars wait, tyre marks before the crossing"""
    g = np.random.default_rng(8); lay = lambda q, y, t: R.add('asphalt', ground(sh.MultiPolygon([p for p in getattr(q, 'geoms', [q]) if p.geom_type == 'Polygon']), D + y, (t, t, t)), dens=9)
    lanes = [(12.5, 13.94), (16.06, 17.5)]; road = sh.unary_union([sh.box(-14, a, 11.85, b) for a, b in lanes] + [sh.box(18.15, a, 44, b) for a, b in lanes]); used = []
    for x, z, w, d, t in ((-6.5, 12.55, 3.4, .95, .72), (3.4, 16.5, 2.6, .98, .66), (6.9, 12.62, 1.5, .8, 1.28), (20.4, 16.12, 3.8, .8, .74), (25.4, 12.9, 2.1, 1.0, 1.22), (33, 16.4, 4.2, 1.0, .70), (9.7, 16.10, .9, .9, .62)): q = sh.box(x, z, x + w, z + d); used.append(q.buffer(.06)); lay(q.buffer(.035).difference(q), .0026, .30); lay(q, .0018, t)
    crack = []
    for i in range(26):
        along = g.random() < .55; x, z = g.uniform(-13, 43), lanes[i % 2][0] + g.random() * 1.4; p = [(x, z)]
        for _ in range(int(g.integers(4, 12))): p.append((p[-1][0] + (g.uniform(.25, .6) if along else g.normal() * .13), p[-1][1] + (g.normal() * .09 if along else g.uniform(.12, .3) * (1 if i % 4 < 2 else -1))))
        crack.append(sh.LineString(p).buffer(.016 + .01 * g.random(), cap_style='round', quad_segs=2))
    lay(sh.unary_union(crack).intersection(road).difference(sh.unary_union(used)), .0030, .26)
    def blot(x, z, r, k): a = np.linspace(0, 2 * math.pi, 15)[:-1]; e = r * (1 + .28 * np.sin(a * 2 + k) + .16 * np.sin(a * 5 + 2 * k) + .08 * np.cos(a * 3)); return sh.Polygon([(x + 1.5 * q * math.cos(t), z + q * math.sin(t)) for q, t in zip(e, a)])
    spots = [(10.3 - 1.2 * i + g.normal() * .3, 17.0 + g.normal() * .16, g.uniform(.05, .19)) for i in range(8)] + [(19.8 + 1.3 * i + g.normal() * .3, 13.0 + g.normal() * .16, g.uniform(.05, .19)) for i in range(8)]
    for i, t in enumerate((.86, .72, .58)): lay(sh.unary_union([blot(x, z, r * (1 - .28 * i), j) for j, (x, z, r) in enumerate(spots)]).intersection(road), .0034 + .0006 * i, t)
    for x0, x1, z in ((7.2, 11.6, 16.72), (18.4, 22.0, 12.95), (4.0, 6.2, 12.9)):
        for dz in (-.36, .36):
            for i, t in enumerate((.90, .80, .70)): w = .10 - .022 * i; lay(sh.Polygon([(x0 + .3 * i, z + dz - w * .5), (x1, z + dz - w), (x1, z + dz + w), (x0 + .3 * i, z + dz + w * .5)]).difference(sh.unary_union(used)), .0056 + .0006 * i, t)


def plants(R):
    """everything from the library of things: palms, beds, cars, furniture of the street"""
    g = np.random.default_rng(12)
    def put(name, *spots, model=None, lo=False, **k):
        R.thing(name, model, lo, **k)
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)
    put('palm_date_m', (2.6, 10.6, 70), (27.4, 10.6, 200)); put('palm_date_far', (5, 2.6, 20, .9, .4), (25, 2.6, 140, .92, .4), model='palm_date_m', lo=True); put('palm_date_far', (30.6, 4.6, 80, 1.05), (-2.6, 5.2, 10, 1.1), (34.5, 7.0, 100, 1), (-8, 7.0, 30, .95), model='palm_date_m', lo=True); put('palm_fan_m', (27.6, 20.2, 50, .8), (27.6, 26.6, 200, .72), (2.9, 25.4, 90, .74)); put('palm_fan_far', (8.5, 2.6, 0, .92, .4), (21.5, 2.6, 90, .9, .4), (-1.5, 9.2, 30), (31.5, 9.4, 200), (.6, 3.4, 60), model='palm_fan_m', lo=True); put('palm_date_s', (4.4, 14.62, 0, .72, .26)); put('palm_date_low', (1.2, 5.6, 60), (28.9, 6.4, 120), model='palm_date_s', lo=True)
    put('palm_fan_l', *[(x, 15, 47 * i, .9 + .1 * (i % 3), .0) for i, x in enumerate((-4, 32, 40, -12, 50, -21, 60))], *[(x, 9.6, 31 * i, .84, 0) for i, x in enumerate((38, -9, 47, -17))], lo=True)
    put('cypress', (2.2, .5, 0, .95), (3.3, .4, 50, 1.05), (26.7, .4, 90, 1.02), (27.8, .5, 130, .94), (8.6, -.4, 200, .9), (21.4, -.4, 260, .92))
    row = lambda x0, x1, z, step, y, s=1.0, r=0: [(x, z, (r + 180 * (i % 2)), s, y) for i, x in enumerate(np.arange(x0 + step / 2, x1, step))]
    put('hedge', *row(1.4, 9.1, .75, 1.95, 0), *row(20.9, 28.6, .75, 1.95, 0)); put('hedge', *[(29.3, z, 90, 1, 0) for z in np.arange(19.6, 28, 1.95)], *[(29.6, z, 90, 1, 0) for z in (8.6, 10.4)], *row(-3.5, .3, 26.0, 1.95, 0)); put('hedge', *row(4.6, 13.4, 30.4, 1.95, 0), *row(17.6, 27.4, 30.4, 1.95, 0))
    put('flowerbed_petunia', *row(7.5, 12.3, 14.61, .95, .235, .62), *row(18.2, 24.8, 2.62, .98, .42, .8)); put('flowerbed_marigold', *row(19.1, 24.1, 14.61, .95, .235, .62), *row(17.5, 23.3, 27.0, .97, .32, .74)); put('flowerbed_red', *row(5.2, 11.8, 2.62, .98, .42, .8), *row(9.1, 12.9, 27.0, .97, .32, .74)); put('flowerbed_petunia', *[(x, 14.61, 90 * i, .55, .235) for i, x in enumerate((2.8, 3.5, 5.3, 6.0))])
    put('agave', *[(float(x), float(z), float(r), float(s)) for x, z, r, s in zip(g.uniform(-9, -1, 5), g.uniform(4, 7.6, 5), g.uniform(0, 360, 5), g.uniform(.6, 1, 5))], *[(float(x), float(z), float(r), float(s)) for x, z, r, s in zip(g.uniform(31.5, 42, 7), g.uniform(2.5, 7.6, 7), g.uniform(0, 360, 7), g.uniform(.6, 1, 7))], (0.2, 9.2, 0, .8), (12.5, 3.5, 30, .62, .72), (17.5, 3.5, 100, .62, .72), lo=True)
    put('grass_tuft', *[(float(x), float(z), float(r), float(s)) for x, z, r, s in zip(np.r_[g.uniform(-9, .8, 26), g.uniform(29.4, 44, 40)], g.uniform(2, 8, 66), g.uniform(0, 360, 66), g.uniform(.7, 1.3, 66))]); put('shrub_round', *[(float(x), float(z), float(r), float(s)) for x, z, r, s in zip(np.r_[g.uniform(-14, -5, 8), g.uniform(33, 48, 12)], g.uniform(-3, 7.6, 20), g.uniform(0, 360, 20), g.uniform(.7, 1.4, 20))], lo=True); put('bougainvillea', (.4, 6.9, 0, .9), (29.7, 3.0, 90, 1), (9.7, .9, 0, .8), (20.3, .9, 90, .8), (-3, 23.6, 0, 1), (-3.4, 21.4, 50, 1.1), spare=('p_bark',))
    put('stone_elephant', (12.2, 5.6, 12, .86, .5), (17.8, 5.6, -12, .86, .5), swap={'p_rock': 'sandstone'}, only=('sandstone',), tint=(1.75, 2.2, 3.4)); put('flagpole', (9.2, 7.3, 0), (20.8, 7.3, 0)); put('bench', (11.6, 20.6, 90), (18.4, 20.6, -90)); put('bin', (10.7, 19.0), (18.9, 18.95), (3.2, 23.9)); put('hydrant', (1.7, 18.95, 0)); put('news_rack', (22.6, 18.75, 0)); put('bollard', *[(x, 11.62) for x in (12.95, 17.05)], *[(x, 18.38) for x in (12.95, 17.05)], *[(x, 27.9) for x in (14.4, 16.6)])
    put('hotdog_cart', (24.6, 21.8)); put('cafe_table', (23.6, 23.6), (25.6, 24.6, 30)); put('cafe_stool', (22.9, 23.6), (24.3, 23.6), (24.9, 24.6), (26.3, 24.6)); put('busker_case', (20.4, 25.3, 10)); put('traffic_signal', (17.35, 15, -90, .82), (12.65, 15, 90, .82)); put('rope_140', (8.8, 22.9), (10.2, 22.9)); put('stanchion', (8.1, 22.9), (9.5, 22.9), (10.9, 22.9))
    seats = ('p_leather', 'p_plastic'); put('car_limo', (8.2, 9.2, 90), spare=seats); put('car_taxi', (6, 26.6, 90), spare=seats); put('car_taxi_', (23.8, 9.2, -90), model='car_taxi', lo=True, spare=seats)


def lamppost():
    """a fluted post with a moulded foot and a bronze gallery for the globe, 5 m"""
    p = [(.0, 0), (.21, 0), (.21, .10), (.17, .13), (.165, .34), (.12, .42), (.095, .46), (.10, .50), (.075, .56), (.0, .566)]; return dict(iron=join([lathe(p, 14), lathe([(.066, .56), (.050, 4.2)], 14, rib=(7, .14)), lathe([(.05, 4.2), (.075, 4.24), (.075, 4.29), (.045, 4.34), (.05, 4.46), (.12, 4.56), (.15, 4.60), (.15, 4.63), (.0, 4.64)], 14), lathe([(.10, 4.94), (.16, 4.96), (.12, 5.02), (.03, 5.06), (.025, 5.14), (.0, 5.18)], 12)]).tint((1.4, 1.35, 1.3)))


def urn():
    return dict(sandstone=join([block(.62, .14, .62, bevel=.015, c=PALE), at(lathe([(.17, 0), (.15, .05), (.10, .10), (.11, .16), (.22, .24), (.34, .40), (.40, .60), (.41, .66), (.46, .70), (.46, .75), (.40, .76), (.38, .72), (.38, .66)], 24, PALE), 0, .14, 0)]), soil=at(disc(.385, 20), 0, .82, 0))


def fountain(R, add, x, z):
    """two bowls of stone in the middle of a pool"""
    add(dict(sandstone=at(lathe([(.42, 0), (.40, .30), (.28, .36), (.20, .46), (.22, .56), (.60, .70), (.92, .84), (.98, .90), (.96, .94), (.90, .92), (.5, .80), (.16, .80), (.13, 1.0), (.12, 1.18), (.30, 1.27), (.46, 1.36), (.49, 1.40), (.46, 1.42), (.25, 1.36), (.05, 1.36), (.04, 1.5), (0, 1.52)], 28, PALE), x, .04, z)), 26); R.add('water_pool', at(disc(.93, 28), x, .955, z), dens=0); R.add('water_pool', at(disc(.44, 20), x, 1.435, z), dens=0)
    for s in (-1, 1): R.lamp('area', 'lamp_floods', at=(x + s * 1.5, .30, z), to=(0, 1, .02), power=.7, size=(1.0, .8), color=(.62, .95, 1))


def front(w, h):
    """glazed front of the lobby, looking +z: bronze frames, two pairs of doors, warm light behind"""
    d = {}; n = 5; bw = w / n; top = 3.4; f = wall(-w / 2, 0, 0, 0); holes = [(i * bw + .34, 0, (i + 1) * bw - .34, h - .7) for i in range(n)]; put(d, 'stucco', sheet(f, w, h, holes, STONE))
    for q in holes: put(d, 'stucco', reveal(f, q, .3, STONE), architrave(f, *q, STONE, .8)); W = q[2] - q[0]; [put(d, m, at(g, -w / 2 + (q[0] + q[2]) / 2, 0, -.2)) for m, g in doors(W, q[3], 2, q[3] - 2.5).items()]
    d['glow_lobby'] = quad((-w / 2, 0, -1.6), (w / 2, 0, -1.6), (w / 2, h - .6, -1.6), (-w / 2, h - .6, -1.6)); put(d, 'marble_cream', floor(-w / 2, -1.6, w / 2, 0, .0)); return {m: join(g) if isinstance(g, list) else g for m, g in d.items()}


def house(R, add):
    """what of the building shows at the sides of the canopy: a low wing on each hand with a cornice, tall blind arches as frames"""
    for s in (-1, 1):
        x0, x1 = (9.3 - 5.2, 9.3) if s < 0 else (20.7, 25.9); z = -1.6; d = {}; path = [(x1, -5), (x1, z), (x0, z), (x0, -5)][::1]; h = 4.6; put(d, 'stucco', sweep([(-.6, h + .38), (.30, h + .34), (.32, h + .32), (.32, h + .24), *quarter(.30, h + .22, .16, h + .10, 4, True), (.14, h + .08), (.08, h + .06), (.06, h), (0, h - .02), (0, .52), (.06, .50), (.06, .10), (.08, .08), (.08, 0)], path, False, c=STONE)); f = wall(x0, 0, z + .001, 0)
        for i in range(2): u = .55 + i * 2.35; put(d, 'stucco', architrave(f, u, .9, u + 1.75, 3.7, STONE, .8, foot=False)); put(d, 'pane_dark', quad(*[f[0] + f[1] * a + V3(0, b, .012) for a, b in ((u, .9), (u + 1.75, .9), (u + 1.75, 3.7), (u, 3.7))])); [put(d, 'bronze', box(x0 + u + 1.75 * k / 6 - .012, .9, z, x0 + u + 1.75 * k / 6 + .012, 3.7, z + .04)) for k in range(1, 6)]; [put(d, 'bronze', box(x0 + u, .9 + 2.8 * k / 5 - .012, z, x0 + u + 1.75, .9 + 2.8 * k / 5 + .012, z + .036)) for k in range(1, 5)]
        for i in range(2):      # curtains drawn back behind the panes
            u = x0 + .55 + i * 2.35
            for a, b in ((u, u + .52), (u + 1.23, u + 1.75)): n = 25; way = [(a + (b - a) * k / (n - 1), z + .022 + .008 * math.sin(k * math.pi / 2)) for k in range(n)]; put(d, 'plaster', sweep([(0, 3.7), (0, .9)], way[::-1], False, c=lin(0xcfc3ac), smooth=80))
            put(d, 'glass', quad((u, .9, z + .038), (u + 1.75, .9, z + .038), (u + 1.75, 3.7, z + .038), (u, 3.7, z + .038)))
        add(flat(d), 14, cut=0); R.lamp('spot', 'lamp_floods', at=((x0 + x1) / 2, .1, z + .9), to=(0, 1, -.35), power=4, angle=120, blend=1, radius=.06, color=(1, .78, .48))
    R.lamp('area', 'lamp_windows', at=(15, 3.4, -2.1), to=(0, -.5, 1), power=7, size=(10, 2.0), color=HOT)


def welcome(R, add, x, z):
    """the lozenge on two posts at the head of the Strip, in plain lettering of our own"""
    S = 4.3; o = {}; [put(o, 'steel', tube([(x + s * .92, 0, z), (x + s * .92, 4.0, z)], .055, 10)) for s in (-1, 1)]; pts = [(-1.75, 0), (-1.5, .52), (0, .86), (1.5, .52), (1.75, 0), (1.5, -.52), (0, -.86), (-1.5, -.52)]; ring = [(x + a, 3.0 + b) for a, b in pts]; f = (V3(0, 0, z), V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1))
    put(o, 'enamel', Geo([(a, b, z + .13) for a, b in ring], [tuple(range(8))[::-1]], c=(.86, .84, .78)), sweep([(.0, .13), (.05, .13), (.06, .12), (.06, -.12), (.05, -.13), (0, -.13)][::1], ring[::-1], True, f, c=lin(0xb01c24)).flip() if False else sweep([(0, .13), (-.06, .13), (-.07, .12), (-.07, -.12), (-.06, -.13), (0, -.13)][::-1], ring[::-1], True, f, c=lin(0xb01c24))); put(o, 'enamel', Geo([(a, b, z - .13) for a, b in ring], [tuple(range(8))], c=(.86, .84, .78)))
    for t, size, y, c, font in (('WELCOME', .30, 3.44, 0xc01c28, 'marc'), ('to Fabulous', .20, 3.13, 0x1c3f8c, 'yell'), ('LAS VEGAS', .42, 2.60, 0xc01c28, 'figb'), ('Nevada', .20, 2.31, 0x1c3f8c, 'yell')): put(o, 'enamel', at(letters(t, size, .02, font, res=2), x, y, z + .135).tint(lin(c)))
    star_ = [(math.sin(math.pi * k / 8) * (.42 if k % 2 == 0 else .13), math.cos(math.pi * k / 8) * (.42 if k % 2 == 0 else .13)) for k in range(16)]; put(o, 'enamel', Geo([(x + a, 4.25 + b, z + .06) for a, b in star_] + [(x, 4.25, z + .12)], [(k, 16, (k + 1) % 16)[::-1][::-1] for k in range(16)], c=lin(0xd8a020)).flip())
    add(flat(o), 22, cut=0); bulbs = []; n = 44; P = np.array(ring + ring[:1]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    for k in range(n): t = s[-1] * k / n; bulbs.append(at(lathe([(.0, 0), (.034, .012), (.036, .035), (.02, .055), (0, .06)][::1], 6).turn(90, 'x'), float(np.interp(t, s, P[:, 0])), float(np.interp(t, s, P[:, 1])), z + .125))
    R.add('glow_warm', join(bulbs), dens=0, lamp='lamp_signs'); R.lamp('area', 'lamp_signs', at=(x, 3.0, z + .5), to=(0, 0, -1), power=.55, size=(3.0, 1.2), color=(1, .85, .62)); R.lamp('area', 'lamp_signs', at=(x, 2.9, z + .3), to=(0, -.4, 1), power=1.6, size=(3, 1), color=(1, .82, .56))


def monument(R, add, x, z):
    """the resort's sign by the drive: a stone slab with raised letters"""
    d = {}; h = 3.1; put(d, 'sandstone', sweep([(-.3, h + .16), (.08, h + .13), (.09, h + .10), (.09, h + .04), (.04, h), (0, h - .02), (0, .46), (.06, .44), (.06, 0)], rect(-1.7, -.26, 1.7, .26), True, c=STONE)); b = wall(-1.7, 0, .261, 0); put(d, 'sandstone', panel(b, .14, .62, 3.26, h - .16, STONE)); d = flat(d); d['bronze'] = join([at(letters(t, s, .03, 'marc', res=2), 0, y, .262) for t, s, y in (('Shark Reef', .17, 1.66), ('House of Blues', .17, 1.32), ('Self parking', .17, .98))]); d['glow_sign'] = at(letters('Mandalay Bay', .29, .05, 'marc'), 0, 2.28, .27); add({m: at(g, x, 0, z, 24) for m, g in d.items()}, 24, cut=0); R.lamp('area', 'lamp_signs', at=(x + .45, 2.4, z + .9), to=(-.38, -.15, -.9), power=.7, size=(2.4, .1), color=HOT)


def star(R, x, z):
    p = lambda r0, r1: sh.Polygon([(x + math.sin(math.pi * k / 5) * (r0 if k % 2 == 0 else r1), z - math.cos(math.pi * k / 5) * (r0 if k % 2 == 0 else r1)) for k in range(10)]); s = p(.44, .185); R.add('brass', ground(p(.47, .20).difference(s), .003), dens=18); R.add('granite', ground(s, .003, (2.6, 1.0, .9)), dens=18)
