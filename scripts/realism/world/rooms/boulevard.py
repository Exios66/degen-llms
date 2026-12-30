"""What the rooms along Las Vegas Boulevard have in common: the road with its median and crossing, the pavements, lamps, a bridge for people over the lanes, a tall lit sign, the ground out to the town."""
from street import *
from strip_sidewalk import lamppost, wear, star

LAMP = (1, .76, .46); HOT = (1, .86, .66); D = -DROP; X = (-48, 78); cross = (13.0, 17.0); B_ = sh.box; T = lambda *h: [lin(x) for x in h]
FREE = ('glass', 'glow_lobby', 'glow_sign', 'glow_soft', 'glow_poster', 'glow_warm', 'water_pool', 'iron', 'glow_lamp', 'p_screen', 'neon', 'p_soft', 'p_glow')
LAYERS = {'day_' + h: dict(spp=14) if h in ('dawn', 'morning', 'noon') else dict(spp=24, less=2) for h in ('noon', 'night', 'morning', 'gold', 'dusk', 'dawn')} | {'lamp_' + l: dict(spp=32, less=2) for l in ('windows', 'streets', 'floods', 'signs')}


def adder(R):
    def add(d, dens=20, **k):
        for m, g in d.items(): R.add(m, g, dens=0 if m in FREE else dens, **({**k, 'lamp': 'lamp_signs'} if m in ('glow_sign', 'neon', 'p_soft', 'p_glow') else {**k, 'lamp': 'lamp_streets'} if m in ('glow_soft', 'glow_poster', 'glow_warm') else k))
    return add


def road(R, add, brick=(0x9c5a44, 0x8c4e3a, 0xa8664c), beds=(), lower=0.0):
    """two lanes each way, worn by wheels; the crossing raised to the pavement; the median with its beds [(x0, z0, x1, z1)]"""
    for za, zb in ((12.0, 14.0), (16.0, 18.0)):
        for a, b, dens in ((X[0], 0, 5), (0, cross[0] - 1.1, 26), (cross[1] + 1.1, 30, 26), (30, X[1], 5)):
            g = []; n = 7; zs = np.linspace(za + .46, zb - .02, n + 1) if za == 12 else np.linspace(za + .02, zb - .46, n + 1)
            for i in range(n): w = 1 - .10 * math.sin(math.pi * (i + .5) / n * 2) ** 2 + .04 * (i % 2); g.append(quad((a, D, zs[i + 1]), (b, D, zs[i + 1]), (b, D, zs[i]), (a, D, zs[i]), max(1, round((b - a) / 8)), 1, (w, w, w * 1.01), uv=((a, -zs[i + 1]), (b, -zs[i + 1]), (b, -zs[i]), (a, -zs[i]))))
            R.add('asphalt', join(g).plane((1, 0, 0), (0, 0, 1)), dens=dens)
    R.add('paving', carpet_of(B_(cross[0], 12, cross[1], 18), 0, T(*brick), (.4, .2), 11, .003), dens=26); R.add('asphalt', join([quad((x0, ya, zb), (x1, yb, zb), (x1, yb, za), (x0, ya, za)) for za, zb in ((12.46, 13.98), (16.02, 17.54)) for x0, x1, ya, yb in ((cross[0] - 1.1, cross[0], D, 0), (cross[1], cross[1] + 1.1, 0, D))]), dens=22)
    white = (.80, .79, .75); marks = [floor(x - .2, z, x + .2, z + 1.32, .004, white) for z in (12.4, 16.3) for x in np.arange(13.35, 17, .66)] + [floor(x, z, x + .35, z + 1.45, D + .004, white) for x, z in ((11.2, 16.25), (18.45, 12.3))]
    marks += [Geo([(x0, y0, z1), (x1, y1, z1), (x1, y1, z0), (x0, y0, z0)], [(0, 1, 2, 3)], c=white) for z0, z1 in ((12.7, 12.9), (13.3, 13.5), (16.5, 16.7), (17.1, 17.3)) for x0, x1, y0, y1 in ((12.1, 12.8, D + .028, D + .110), (17.2, 17.9, .110 + D, .028 + D))]
    marks += [dash(x, z - .06, x + 1.6, z + .06) for z in (13.0, 17.0) for x in np.arange(X[0], X[1], 4.6) if not (cross[0] - 3 < x < cross[1] + 1.5)] + [dash(a, z - .05, b, z + .05, c=(.80, .58, .16)) for z in (13.78, 16.22) for a, b in ((X[0], cross[0] - 1.3), (cross[1] + 1.3, X[1]))]; R.add('stucco', join(marks), dens=10)
    for z, way in ((12, 1), (14, -1), (16, 1), (18, -1)):
        for a, b in ((X[0], cross[0]), (cross[1], X[1])): R.add('kerb', kerb([(a, z), (b, z)] if way < 0 else [(b, z), (a, z)], seed=z), dens=14)
    for x in cross: s = 1 if x == cross[0] else -1; R.add('kerb', join([quad((x, D, z1), (x, D, z0), (x, 0, z0), (x, 0, z1)) if s < 0 else quad((x, D, z0), (x, D, z1), (x, 0, z1), (x, 0, z0)) for z0, z1 in ((12, 12.46), (13.98, 14.02), (15.98, 16.02), (17.54, 18))]), dens=10)
    for x in (3.0, 10.2, 20.6, 27.4): add(drain(x, 12.27, D + .016), 20); add(drain(x + .8, 17.73, D + .016), 20)
    for x, z in ((8.9, 13.2), (22.7, 16.9), (3.8, 17.2)): R.add('iron', manhole(x, z, D + .002), dens=0)
    R.add('kerb', join([domes(13.2, z, 16.8, z + .6) for z in (11.3, 18.1)]), dens=14); R.add('kerb', join([floor(cross[0] - .3, a, cross[1] + .3, b, -.0015) for a, b in ((11.8, 12.02), (17.98, 18.2))]), dens=0)
    med = sh.MultiPolygon([B_(X[0], 14.16, cross[0], 15.84), B_(cross[1], 14.16, X[1], 15.84)]); near = B_(-2, 13, 32, 17); R.add('paving', carpet_of(med.intersection(near), 0, T(0xc9b594, 0xbfa983, 0xd3c2a2), (.6, .3), 21), dens=22); R.add('gravel', ground(med.difference(near), 0), dens=4)
    for q in beds: add(planter(*q, h=.34, t=.14, cap=.05))
    wear(R)


def under(R, *boxes):
    """mortar under every joint, else the town behind shines through"""
    R.add('stucco', join([floor(*b, -.006, (.34, .31, .27)) for b in ((X[0], 11.8, X[1], 11.95), (X[0], 14.05, X[1], 15.95), (cross[0], 11.95, cross[1], 18.05), (X[0], 18.05, X[1], 18.6), *boxes)]), dens=0)


def far(R, *taken, tint=(1.0, .98, .95), top=-26):
    """gravel gardens and the pavements that go on to both sides"""
    f = B_(X[0], top, X[1], 70).difference(sh.unary_union([B_(X[0], 11.84, X[1], 18.16), *[B_(*q) for q in taken]])); walk = f.intersection(sh.unary_union([B_(X[0], 8.4, X[1], 11.84), B_(X[0], 18.16, X[1], 21.6)])); R.add('gravel', ground(f.difference(walk), -.01, tint), dens=3); R.add('paving', carpet_of(walk, 0, T(0xc4b89f, 0xbcaf95), (1.8, 1.8), 44, .006), dens=5)


def lamps(R, near, beyond=(), power=6.2):
    R.proto('lamppost', lamppost(), dens=0); R.proto('globe', dict(glow_lamp=at(lathe([(.02, 0), (.12, .05), (.175, .16), (.175, .22), (.12, .33), (.03, .37)], 12), 0, 4.62, 0)), dens=0, lamp='lamp_streets')
    for x, z in [*near, *beyond]: R.put('lamppost', x, z); R.put('globe', x, z); R.lamp('point', 'lamp_streets', at=(x, 4.82, z), power=power, radius=.16, color=LAMP)


def overpass(R, add, x=31.2, z0=9.0, z1=21.0, text='', w=2.6, y=5.0, c=STONE):
    """a bridge for people across the lanes: a deck of concrete on two pairs of columns, glass with steel rails, lit soffit, a stair at each end; lettering towards -x"""
    o = {}; a, b = x - w / 2, x + w / 2; prof = [(-w / 2, y + .55), (-.02, y + .55), (0, y + .53), (0, y - .10), (-.10, y - .16), (-.30, y - .20), (-w / 2, y - .20)]; path = rect(a, z0, b, z1); put(o, 'p_concrete', sweep(prof, path, True, c=(.92, .88, .80)))
    put(o, 'paving', floor(a + .05, z0 + .05, b - .05, z1 - .05, y + .552, lin(0xb9a88a)))
    for q in (z0 + 1.6, z1 - 1.6): put(o, 'p_concrete', *[at(lathe([(.42, 0), (.42, .12), (.34, .16), (.32, y - .85), (.40, y - .62), (.52, y - .20)], 24, (.95, .9, .82)), x + s * .72, 0, q) for s in (-1, 1)], box(x - 1.15, y - .55, q - .36, x + 1.15, y - .15, q + .36, .03, c=(.95, .9, .82)))
    n = round((z1 - z0) / 1.5)
    for s, u in ((-1, a + .06), (1, b - .06)):
        for i in range(n + 1): zz = z0 + .04 + (z1 - z0 - .08) * i / n; put(o, 'steel', box(u - .022, y + .5, zz - .03, u + .022, y + 1.62, zz + .03, .006))
        put(o, 'steel', tube([(u, y + 1.66, z0), (u, y + 1.66, z1)], .034, 8), box(u - .02, y + .60, z0, u + .02, y + .64, z1, .004)); put(o, 'glass', quad((u, y + .64, z1), (u, y + .64, z0), (u, y + 1.6, z0), (u, y + 1.6, z1)) if s > 0 else quad((u, y + .64, z0), (u, y + .64, z1), (u, y + 1.6, z1), (u, y + 1.6, z0)))
    put(o, 'glow_soft', *[soffit(y - .203, (x - .05, q, x + .05, q + 1.2), (), (1, .9, .74)) for q in np.arange(z0 + .5, z1 - 1.2, 1.9)])
    for zz, s in ((z0, -1), (z1, 1)):       # stairs run away from the road, along x, to the east
        m = 32; rise = (y + .55) / m; tread = .29; put(o, 'p_concrete', box(a, 0, zz + s * .02 if s > 0 else zz - 2.0, b, y + .55, zz + 2.0 if s > 0 else zz - .02, .02, 'b', (.90, .85, .76))) if False else None
        z_0, z_1 = (zz + .02, zz + 1.9) if s > 0 else (zz - 1.9, zz - .02); put(o, 'p_concrete', box(a, y - .1, z_0, b, y + .55, z_1, .02, c=(.92, .88, .80)), *[at(lathe([(.30, 0), (.30, .1), (.24, .14), (.24, y - .1)], 18, (.95, .9, .82)), a + .4, 0, (z_0 + z_1) / 2)])
        steps = [(b, y + .55)]; [steps.extend([(b + tread * i, y + .55 - rise * (i + 1)), (b + tread * (i + 1), y + .55 - rise * (i + 1))]) for i in range(m - 1)]
        for (x0, y0), (x1, y1) in zip(steps[:-1], steps[1:]): put(o, 'p_concrete', quad((x0, y1, z_1), (x0, y1, z_0), (x0, y0, z_0), (x0, y0, z_1)) if x0 == x1 else floor(x0, z_0, x1, z_1, y0, (.9, .86, .78)))
        L = tread * (m - 1)
        for q in (z_0, z_1): f = 1 if q == z_1 else -1; P = [(b, y - .1), (b + L, -.3), (b + L, .12), (b, y + .75)]; g = Geo([(u, v, q) for u, v in P], [(0, 1, 2, 3)] if f > 0 else [(3, 2, 1, 0)], c=(.9, .86, .78)); put(o, 'p_concrete', g); put(o, 'steel', tube([(b, y + 1.66, q), (b + L, 1.1, q)], .03, 6), *[tube([(b + L * i / 7, y + .55 - (y + .55) * i / 7, q), (b + L * i / 7, y + 1.66 - (y + .56) * i / 7, q)], .02, 6) for i in range(8)])
    if text: g = at(letters(text, .34, .05, 'marc', spacing=1.12, res=3), 0, 0, 0).turn(-90); put(o, 'glow_sign', at(g, a - .03, y + .03, (z0 + z1) / 2))
    add(flat(o), 12, cut=0)
    for q in np.arange(z0 + 1.1, z1, 1.9): R.lamp('area', 'lamp_streets', at=(x, y - .24, q), power=1.5, size=(.2, 1.2), color=(1, .88, .70))


def totem(R, add, x, z, r, name, picture, w=3.2, h=8.6, c=lin(0x2a2622), rim=lin(0x9a7434)):
    """the tall lit sign of a house at the edge of its garden: name on top, a painted field `picture`(basis, u0, v0, u1, v1) -> {material: Geo}, both ways round, a stone foot"""
    o = {}; put(o, 'sandstone', sweep([(-.3, 1.36), (.04, 1.34), (.06, 1.30), (.06, 1.22), (0, 1.18), (0, .16), (.06, .13), (.06, 0)], rect(-w / 2 - .25, -.55, w / 2 + .25, .55), True, c=STONE)); put(o, 'enamel', box(-w / 2, 1.3, -.32, w / 2, h, .32, .02, c=c)); put(o, 'bronze', sweep([(-.10, h + .22), (.10, h + .22), (.12, h + .18), (.12, h - .02), (.06, h - .08), (0, h - .10)], rect(-w / 2, -.32, w / 2, .32), True), *[box(s * w / 2 - .07, 1.3, -.38, s * w / 2 + .07, h, .38, .02) for s in (-1, 1)])
    size = min(.62, (w - .5) / max(1, len(name)) / .70)
    for t in (0, 180):
        q = {}; b = (V3(0, 0, .321), V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)); put(q, 'glow_sign', at(letters(name, size, .06, 'marc', spacing=1.08, res=3), 0, h - .42 - size, .33)); [put(q, m, g) for m, g in picture(b, -w / 2 + .22, 1.55, w / 2 - .22, h - .75 - size).items()]; [put(o, m, at(g, 0, 0, 0, t)) for m, g in flat(q).items()]
    add({m: at(g, x, 0, z, r) for m, g in flat(o).items()}, 16, cut=0); t = math.radians(r); n = (math.sin(t), math.cos(t)); R.lamp('area', 'lamp_signs', at=(x + n[0] * .8, h * .55, z + n[1] * .8), to=(n[0], -.25, n[1]), power=9, size=(w * .8, h * .5), color=(1, .74, .42))


def row(x0, x1, z, step, y=0, s=1.0, r=0): return [(x, z, (r + 180 * (i % 2)), s, y) for i, x in enumerate(np.arange(x0 + step / 2, x1, step))]


def putter(R):
    def put_(name, *spots, model=None, lo=False, **k):
        R.thing(name, model, lo, **k)
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, float(x), float(z), float(r), float(s), float(y))
    return put_
