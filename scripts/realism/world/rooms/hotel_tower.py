"""The lift lobby at the foot of the tower: the house's one room of the thirties. Walnut and black marble with inlaid brass, a ceiling of leaf gold behind hidden light, the clock whose every hour is five laid in the floor, seven lifts in the north wall; Aureole with its tower of bottles in one corner, Stripsteak with its cabinet of salt in the other."""
from modern import *

H = 4.4; X0, X1, Z0, Z1 = 3, 27, 3, 28; GREEN, GOLD_, NIGHT_ = lin(0x1f4a40), lin(0xb98a45), lin(0x182822); DARK = lin(0x5d3f2b); WARM = (1, .83, .62)
LIFTS = [(5.2, 0), (8.5, 1), (12, 0), (15.5, 1), (18.5, 0), (21.5, 1), (24.8, 0)]; TRAYS = [(13.0, 5.4, 18.0, 26.6), (4.6, 8.6, 11.4, 15.6), (19.6, 8.6, 25.4, 15.6), (4.6, 18.0, 11.4, 26.6), (19.6, 18.0, 25.4, 26.6)]


def build(R):
    R.layers = {'always': dict(spp=28)}; R.sizes = {0: (1536, 1536)}; R.white = (1.6, 1.76, 2.05); R.cell = 60; R.extra['grade'] = {'contrast': 1.14}; R.volume = (3.6, 3.6, 26.4, 27.4, 1.7, [.4, 1.3, 2.5, H - .4]); R.probes = [((15.5, 1.8, 17.5), (X0, 0, Z0), (X1, H, Z1))]; R.camera = dict(roof=H + .1, min=[X0 + .4, Z0 + 1], max=[X1 - .4, 36], walls=[X0, X1, Z1]); R.signed = ['registration_lobby']; R.keep = []
    R.views = dict(game=((15.5, 3.0, 24.5), (15.5, 1.9, 13), 46), lifts=((15.5, 2.6, 11.5), (15.5, 2.0, 3), 60), desk=((11.5, 2.5, 13.5), (6.6, 1.2, 6.5), 52), wine=((12.2, 2.6, 27.2), (5.4, 1.6, 19.6), 54), steak=((19.4, 2.6, 27.2), (24.8, 1.4, 19.2), 54), clock=((15.5, 3.4, 18.6), (15.5, .3, 13), 60))
    house(R); lifts(R); ground_(R); works(R); desks(R); lounge(R); aureole(R); stripsteak(R)


def put(R, name, *spots, cut=None, **k):
    R.thing(name, **k, **({} if cut is None else {'cut': cut}))
    for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)


def panels(R, b, L, holes=(), fields=None, hi=3.55, dens=22):
    """walnut in tall boards between strips of brass, a foot of black marble, a frieze above"""
    o, U, V, N = b; q = [(o + U * L)[[0, 2]], (o)[[0, 2]]]; cuts = sorted([(h[0], h[2]) for h in holes]); free = []; a = 0
    for x0, x1 in cuts: free.append((a, x0)); a = x1
    for a, e in free + [(a, L)]:
        if e - a < .06: continue
        n = max(1, round((e - a) / 1.18)); w = (e - a) / n; g = np.random.default_rng(round(a * 100 + L)); R.add('marble_black', join([sweep([(.0, .30), (.022, .296), (.028, .28), (.028, 0)], [(o + U * e)[[0, 2]], (o + U * a)[[0, 2]]], False)]), dens=dens); R.add('brass', sweep([(0, .318), (.012, .314), (.012, .302), (.0, .298)], [(o + U * e)[[0, 2]], (o + U * a)[[0, 2]]], False), dens=0)
        for i in range(n):
            s = g.random(2) * 3; k = 1 + .12 * (g.random() - .5); p = [(a + w * i, .3), (a + w * (i + 1), .3), (a + w * (i + 1), hi), (a + w * i, hi)]; f = Geo([o + U * u + V * v for u, v in p], [(0, 1, 2, 3)], [[(u + s[0], v + s[1]) for u, v in p]], WOOD(DARK, k)).plane(U, V); R.add('p_wood', f, dens=dens)
            if w > .7: R.add('brass', join([sweep([(0, 0), (.0, .008), (.012, .008), (.012, 0)], rect(a + w * i + .13, .55, a + w * (i + 1) - .13, hi - .25), True, b, 20)]), dens=0)
    R.add('plaster', sheet((o + V * hi, U, V, N), L, H - hi, (), lin(0xcdbd9e)), dens=dens); R.add('goldleaf', sweep([(0, hi - .02), (.03, hi - .01), (.045, hi + .015), (.045, hi + .05), (.02, hi + .06), (0, hi + .06)], q, False), dens=0); m = max(1, round(L / 1.36)); w = L / m
    if fields is None:
        F = fan(.40, 9)['goldleaf']; R.add('goldleaf', join([Geo((F.v @ np.array([U, V, N])) + o + U * (w * (i + .5)) + V * (hi + .14), F.f, F.uv, F.c, 30) for i in range(m)]), dens=0)


def house(R):
    WN = wall(X0, 0, Z0, 0); hN = [(x - X0 - .85, 0, x - X0 + .85, 2.72) for x, _ in LIFTS]; panels(R, WN, 24, hN); b = WN; R.add('p_wood', join([quad(b[0] + b[1] * q[0] + V3(0, 2.72, 0), b[0] + b[1] * q[2] + V3(0, 2.72, 0), b[0] + b[1] * q[2] + V3(0, 3.55, 0), b[0] + b[1] * q[0] + V3(0, 3.55, 0), 1, 2, WOOD(DARK, .95)) for q in hN]).plane((1, 0, 0), (0, 1, 0)), dens=22)
    A = (14.0, 17.0); hh = 2.9      # the two alcoves at the ends of the cross way
    for s, x in ((0, X0), (1, X1)):
        W = wall(X0, 0, Z1, 90) if not s else wall(X1, 0, Z0, -90); u0, u1 = (Z1 - A[1], Z1 - A[0]) if not s else (A[0] - Z0, A[1] - Z0); panels(R, W, 25, [(u0, 0, u1, hh)]); o, U, V, N = W; R.add('p_wood', quad(*[o + U * u + V * v for u, v in ((u0, hh), (u1, hh), (u1, 3.55), (u0, 3.55))], 1, 2, WOOD(DARK, .95)).plane(U, V), dens=20)
        e = x + (1 if s else -1); d = 1; f = -90 if s else 90; R.add('marble_black', join([clad(wall(min(x, e), 0, A[0], 0), 1, hh, 1.0, 1.45), clad(wall(max(x, e), 0, A[1], 180), 1, hh, 1.0, 1.45)]), dens=22); R.add('goldleaf', soffit(hh, (min(x, e), A[0], max(x, e), A[1]), (), (.8, .8, .8)), dens=0); R.add('brass', sweep([(0, 0), (0, .05), (.03, .06), (.06, .04), (.10, .035), (.10, 0)], [(u0, 0), (u0, hh), (u1, hh), (u1, 0)], False, W), dens=0); down(R, (x + e) / 2, hh - .01, 15.5, 7)
        if not s:      # to the Delano: glass doors, white light behind them
            lay(R, doors(2.9, 2.85, 2, .4), 0, e + .06, 0, 15.5, 90); R.add('plaster', join([sheet(wall(e - 1.6, 0, A[1] + .6, 90), 4.2, hh, (), (.9, .9, .88)), sheet(wall(e - 1.6, 0, A[0] - .6, 0), 1.6, hh, (), (.9, .9, .88)), sheet(wall(e, 0, A[1] + .6, 180), 1.6, hh, (), (.9, .9, .88)), soffit(hh, (e - 1.6, A[0] - .6, e, A[1] + .6), (), (.9, .9, .9)), floor(e - 1.6, A[0] - .6, e, A[1] + .6, 0, (.62, .58, .52))]), dens=10); R.lamp('area', at=(e - .8, hh - .05, 15.5), to=(0, -1, 0), power=9, size=(1.2, 3.0), color=(1, .97, .92)); put(R, 'potted_lily', (e - 1.05, 15.5, 0, .9)); sign(R, 'DELANO', x + .02, 3.02, 15.5, 90, .19)
        else:      # the lift to the sixty-fourth floor: black and gold
            R.add('marble_black', sheet(wall(e, 0, A[0], -90), 3, hh, [(.55, 0, 2.45, 2.5)]), dens=20); lay(R, lift(1.9, 2.5), 0, e + .06, 0, 15.5, -90); R.add('brass', sweep([(0, 0), (0, .04), (.05, .05), (.08, .02), (.08, 0)], [(.55, 0), (.55, 2.5), (2.45, 2.5), (2.45, 0)], False, wall(e, 0, A[0], -90)), dens=0); sign(R, 'SKYFALL  64', x - .02, 3.02, 15.5, -90, .19)
    WS = wall(X1, 0, Z1, 180); panels(R, WS, 24, [(10, 0, 13, 3.0)]); R.add('p_wood', quad(*[WS[0] + WS[1] * u + V3(0, v, 0) for u, v in ((10, 3.0), (13, 3.0), (13, 3.55), (10, 3.55))], 1, 2, WOOD(DARK)).plane(WS[1], WS[2]), dens=14); R.add('marble_black', join([sheet(wall(14, 0, 29, 90), 1, 3.0), sheet(wall(17, 0, 28, -90), 1, 3.0), sheet(wall(17, 0, 29, 180), 3, 3.0, [(.05, 0, 2.95, 2.8)])]), dens=10); R.add('goldleaf', soffit(3.0, (14, 28, 17, 29), (), (.8, .8, .8)), dens=0); lay(R, doors(2.9, 2.8, 2, .4), 0, 15.5, .042, 29.0, 180)
    # ceiling: leaf gold in long trays with light behind their edges, stepped twice
    R.add('plaster', soffit(H, (X0, Z0, X1, Z1), TRAYS, lin(0xd8c9ac)), dens=16)
    for i, q in enumerate(TRAYS): cove(R, *q, H, rise=.34, ledge=.24, c=lin(0xd9cbb0), power=1.5 if i else 1.2, color=(1, .80, .54), under=lin(0xc9a868)); p = inside(*[a + e for a, e in zip(q, (-.12, -.12, .12, .12))]); R.add('goldleaf', sweep([(0, H - .0), (0, H - .03), (.05, H - .03), (.05, H)], inside(*[a + e for a, e in zip(q, (-.05, -.05, .05, .05))]), True), dens=0)
    ring = [(X0, Z0), (X0, Z1), (X1, Z1), (X1, Z0)]; R.add('goldleaf', sweep([(0, H - .10), (.03, H - .09), (.06, H - .05), (.10, H - .03), (.10, H)], ring[::1], True), dens=0)
    [down(R, x, H, z, 9, 66) for x, z in ((3.8, 5.2), (12.2, 9.4), (18.8, 9.4), (12.2, 16.8), (18.8, 16.8), (12.2, 23), (18.8, 23), (3.8, 17), (26.2, 17), (12.2, 26.9), (18.8, 26.9))]; [down(R, x, H, 4.35, 9, 58) for x, _ in LIFTS]
    lay(R, chandelier(), 0, 15.5, H + .34, 13, cut=0); [R.lamp('point', at=(15.5, y, 13), power=1.7, radius=.35, color=WARM) for y in (2.55, 3.1)]


def sign(R, text, x, y, z, r, size): [R.add(m, g, dens=0) for m, g in title(text, x, y, z, r, size=size, font='marc', depth=.03).items()]


def lifts(R):
    for x, open_ in LIFTS:
        b = wall(x - .85, 0, Z0, 0); d = {}; g = -.0; stone = join([sweep([(0, -.14), (0, .05), (.05, .06), (.17, .06), (.20, .045), (.20, 0)], [(.16, 0), (.16, 2.56), (1.54, 2.56), (1.54, 0)], False, b, 20)]); R.add('marble_black', stone, dens=24); R.add('brass', sweep([(0, .06), (.004, .068), (.016, .068), (.02, .06)], [(.08, 0), (.08, 2.64), (1.62, 2.64), (1.62, 0)], False, b, 20), dens=0)
        if not open_: lay(R, lift(1.38, 2.56), 0, x, 0, Z0 - .10)
        else:      # a cabin of walnut, mirror and brass
            w, dep = 1.5, 1.45; z0 = Z0 - .16 - dep; c = lin(0x7a5134); R.add('p_wood', join([box(x - w / 2 - .02, 0, z0 - .02, x - w / 2, 2.5, Z0 - .15, 0, 'nswtb', WOOD(c)), box(x + w / 2, 0, z0 - .02, x + w / 2 + .02, 2.5, Z0 - .15, 0, 'nsetb', WOOD(c)), box(x - w / 2, 0, z0 - .02, x + w / 2, 1.0, z0, 0, 'newtb', WOOD(c))]), dens=20); R.add('p_chrome', quad((x - w / 2, 1.0, z0), (x + w / 2, 1.0, z0), (x + w / 2, 2.5, z0), (x - w / 2, 2.5, z0), c_=(.80, .78, .72)), dens=0); R.add('brass', join([tube([(x - w / 2 + .05, .95, z0 + .06), (x + w / 2 - .05, .95, z0 + .06)], .016, 8), box(x - w / 2, .99, z0, x + w / 2, 1.01, z0 + .01), box(x + .69, 0, Z0 - .15, x + .75, 2.56, Z0 - .10), box(x - .75, 0, Z0 - .15, x - .69, 2.56, Z0 - .10), box(x + .60, .95, Z0 - .30, x + .749, 1.45, Z0 - .18, .003)]), dens=0); R.add('marble_black', floor(x - w / 2, z0, x + w / 2, Z0, .001), dens=20); R.add('plaster', soffit(2.5, (x - w / 2, z0, x + w / 2, Z0 - .13), (), CREAM), dens=16); R.add('glow_soft', quad((x - .5, 2.495, z0 + .3), (x + .5, 2.495, z0 + .3), (x + .5, 2.495, z0 + 1.1), (x - .5, 2.495, z0 + 1.1)), dens=0); R.lamp('area', at=(x, 2.48, z0 + .7), to=(0, -1, 0), power=4.0, size=(1.0, .8), color=(1, .86, .68))
        R.add('marble_black', floor(x - .75, Z0 - .16, x + .75, Z0, .001), dens=20); needle(R, x, 2.86, 0 if x != 18.5 else 64, x)
        R.add('brass', box(x + 1.0, 1.02, Z0, x + 1.10, 1.24, Z0 + .012, .003), dens=0); R.add('p_soft', join([at(lathe([(0, .006), (.017, .004), (.018, 0)][::-1], 12, (1.0, .7, .4)).turn(90, 'x'), x + 1.05, y, Z0 + .012) for y in (1.09, 1.17)]), dens=0)
    [R.add(m, g, dens=0) for m, g in title('TOWER LIFTS', 10.25, 3.02, Z0 + .01, 0, size=.17, font='marc', depth=.03).items()]


def needle(R, x, y, a, seed):
    """the half dial over a lift, its hand on the way somewhere"""
    z = Z0 + .004; r = .44; R.add('marble_black', at(Geo([(0, 0, .02)] + [(r * math.cos(t), r * math.sin(t), .02) for t in np.linspace(0, math.pi, 25)], [(0, i, i + 1) for i in range(1, 25)], c=(.9, .9, .9)), x, y, z), dens=20); g = [tube([(x + r * math.cos(t), y + r * math.sin(t), z + .02) for t in np.linspace(0, math.pi, 24)], .016, 7), box(x - r - .04, y - .03, z, x + r + .04, y, z + .05, .004)]
    for i in range(9): t = math.pi * (i + .5) / 9; g.append(at(box(-.005, r * .78, .02, .005, r * .92, .026), 0, 0, 0).turn(math.degrees(t) - 90, 'z').move(x, y, z))
    t = math.radians(112 if a else 30 + (seed * 47) % 120); g.append(tube([(x, y + .01, z + .035), (x + r * .74 * math.cos(t), y + r * .74 * math.sin(t), z + .035)], [.014, .003], 6)); g.append(at(lathe([(.05, 0), (.045, .02), (0, .028)], 14).turn(90, 'x'), x, y + .01, z + .02)); R.add('brass', join(g), dens=0)


CX, CZ, RAD = 15.5, 13.0, 4.1
def ground_(R):
    G = sh.box(X0, Z0, X1, Z1).union(sh.box(2, 14, 28, 17)).union(sh.box(14, 28, 17, 29)); clock = sh.Point(CX, CZ).buffer(RAD, quad_segs=32); path = sh.box(13.6, 4.4, 17.4, 29).difference(clock); rim = G.difference(sh.box(X0 + .5, Z0 + .5, X1 - .5, Z1 - .5)).difference(sh.box(2, 14, 28, 17)).difference(path); rugs = [sh.box(10.0, 9.6, 13.6, 22).difference(clock.buffer(.12)), sh.box(17.4, 9.6, 21.0, 22).difference(clock.buffer(.12))]; R.add('marble_black', slabs(poly(rim), 1.0, 0, 3, vary=.05), dens=20); field = G.difference(clock).difference(path).difference(rim).difference(sh.unary_union(rugs)); line = path.difference(sh.box(13.68, 0, 17.32, 40)); path = path.difference(line)
    # the field: cream octagons, a dark stone in each corner
    t = 1.0; x0, z0, x1, z1 = field.bounds; dots = sh.unary_union([sh.Polygon([(x - .13, z), (x, z - .13), (x + .13, z), (x, z + .13)]) for x in np.arange(X0 + .5, X1, t) for z in np.arange(Z0 + .5, Z1, t)]).intersection(field); R.add('marble_cream', slabs(poly(field.difference(dots)), t, 0, 5, origin=(.5, .5), vary=.05), dens=20); R.add('marble_green', slabs(poly(dots), None, None, 6, 0), dens=20); R.add('brass', slabs(poly(line), None, None, 7, 0), dens=0)
    # the way to the lifts: zigzag of green, cream and black
    w = .62; Z = {}; x = 13.68; n = 6; k = (17.32 - 13.68) / n
    for i in range(-3, 48):
        z = 4.4 + i * w; pts = [(x + k * j, z + (k * .8 if j % 2 else 0)) for j in range(n + 1)]; q = sh.Polygon(pts + [(a, b + w) for a, b in pts[::-1]]).intersection(path); Z.setdefault(('marble_cream', 'marble_green', 'marble_cream', 'marble_black')[i % 4], []).append(q)
    for m, q in Z.items(): R.add(m, slabs(poly(sh.unary_union(q)), 1.3, 0, 8, vary=.05), dens=20)
    for i, q in enumerate(rugs): R.add('carpet_cut', woven(q, .42, lin(0x1c4038), lin(0x2c6353), lin(0xa98344), edge=lin(0x16241f)), dens=24)
    # the clock
    D = lambda r: sh.Point(CX, CZ).buffer(r, quad_segs=32); ring = lambda a, b: D(a).difference(D(b)); P = lambda a, r: (CX + r * math.sin(math.radians(a)), CZ - r * math.cos(math.radians(a))); r = RAD; o = {'brass': [ring(r, r * .985), ring(r * .912, r * .902), ring(r * .612, r * .602)], 'marble_black': [], 'marble_green': [], 'marble_gold': [], 'marble_cream': []}; ticks = [sh.Polygon([P(i * 6 - q, r * .92), P(i * 6 - q, r * .972), P(i * 6 + q, r * .972), P(i * 6 + q, r * .92)]) for i in range(60) for q in ((.9 if i % 5 == 0 else .3),)]; o['brass'] += ticks; o['marble_black'].append(ring(r * .985, r * .912).difference(sh.unary_union(ticks)))
    five = [affinity.translate(affinity.rotate(vee(r * .24), i * 30, origin=(0, 0)), *P(i * 30, r * .757)) for i in range(12)]; loz = [sh.Polygon([P(a - 2.2, r * .757), P(a, r * .80), P(a + 2.2, r * .757), P(a, r * .714)]) for a in np.arange(15, 360, 30)]; o['marble_black'] += five; o['marble_gold'] += loz; o['marble_cream'].append(ring(r * .902, r * .612).difference(sh.unary_union(five + loz)))
    used = []
    for tier, (n, off, tip, foot, hub, A, B_) in enumerate(((12, 0, .59, .20, 15, 'marble_gold', 'marble_black'), (12, 15, .50, .20, 15, 'marble_cream', 'marble_green'))):
        for i in range(n):
            a = off + i * 360 / n
            for s, m in ((-1, A), (1, B_)): q = sh.Polygon([P(a, r * tip), P(a + s * hub * .5, r * (foot + .16)), P(a, r * foot * .3)]); q = q.difference(sh.unary_union(used)) if tier and used else q; o[m].append(q)
        used = [sh.unary_union([q for v in o.values() for q in v if q.within(D(r * .601))]).buffer(1e-4)]
    o['marble_green'].append(D(r * .602).difference(used[0])); [R.add(m, slabs(poly(sh.unary_union([p for p in q])), None, None, 11 + i, 0), dens=0 if m == 'brass' else 22) for i, (m, q) in enumerate(o.items())]


def vee(h):
    """a Roman five, its foot towards the middle"""
    return sh.unary_union([sh.Polygon([(-.40 * h, -.5 * h), (-.16 * h, -.5 * h), (.06 * h, .5 * h), (-.05 * h, .5 * h)]), sh.Polygon([(.40 * h, -.5 * h), (.30 * h, -.5 * h), (-.05 * h, .5 * h), (.04 * h, .5 * h)]), sh.box(-.50 * h, -.5 * h, -.06 * h, -.455 * h), sh.box(.22 * h, -.5 * h, .48 * h, -.455 * h)])


def works(R):
    """what drives it: wheels of brass, copper and steel under a dome"""
    R.add('marble_black', at(lathe([(.90, 0), (.90, .10), (.84, .13), (.80, .16), (.76, .20), (.76, .56), (.80, .60), (.88, .64), (.88, .70), (.86, .72), (0, .72)], 48, smooth=30), CX, 0, CZ), dens=30); R.add('brass', at(join([lathe([(.905, .02), (.905, .05)], 48), lathe([(.80, .165), (.79, .19), (.765, .20)], 48), lathe([(.885, .655), (.892, .665), (.892, .68), (.885, .69)], 48), lathe([(.80, .72), (.80, .75), (.77, .75), (.77, .72)], 48)] + [at(fan(.15, 7)['goldleaf'], math.sin(a) * .762, .28, math.cos(a) * .762, math.degrees(a)) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)]), CX, 0, CZ), dens=0)
    for x, z, y, r, n, c, m in ((0, .02, .80, .40, 40, (1, 1, 1), 'brass'), (.44, -.18, .88, .22, 22, (.78, .42, .27), 'p_chrome'), (-.38, -.26, .86, .26, 26, (.62, .62, .64), 'p_chrome'), (-.30, .40, .90, .19, 19, (1, 1, 1), 'brass'), (.06, .02, 1.06, .25, 25, (.78, .42, .27), 'p_chrome'), (.34, .30, .94, .15, 15, (.62, .62, .64), 'p_chrome'), (-.2, 0, 1.18, .14, 14, (1, 1, 1), 'brass')): R.add(m, at(plate(cog(r, n), .028, 0, c, True), CX + x, y, CZ + z, n * 7), dens=0); R.add('brass', tube([(CX + x, .73, CZ + z), (CX + x, y + .06, CZ + z)], .016, 8), dens=0)
    R.add('brass', join([tube([(CX + .30 * math.cos(a), .73, CZ + .02 + .30 * math.sin(a)), (CX + .30 * math.cos(a), 1.34, CZ + .02 + .30 * math.sin(a))], .012, 7) for a in (.4, 2.5, 4.6)] + [at(plate(sh.Point(0, 0).buffer(.33, quad_segs=12).difference(sh.Point(0, 0).buffer(.25, quad_segs=12)), .014), CX, 1.33, CZ + .02), at(plate(sh.Point(0, 0).buffer(.16, quad_segs=10).difference(sh.Point(0, 0).buffer(.142, quad_segs=10)).union(sh.box(-.15, -.008, .15, .008)), .014, 0, low=True), CX, 1.42, CZ + .02), tube([(CX, .73, CZ + .02), (CX, 1.46, CZ + .02)], .012, 7)]), dens=0)
    R.add('glass', at(lathe([(.78, .74), (.78, 1.05), (.74, 1.27), (.62, 1.47), (.42, 1.60), (.20, 1.66), (.03, 1.675)], 40, smooth=70), CX, 0, CZ), dens=0); R.add('brass', at(lathe([(.05, 1.67), (.05, 1.685), (.02, 1.70), (.035, 1.74), (.0, 1.79)], 14), CX, 0, CZ), dens=0); [R.lamp('spot', at=(CX + a, H + .3, CZ + b), to=(-a, -3.6, -b), power=11, angle=34, radius=.05, color=(1, .86, .66)) for a, b in ((1.6, 1.4), (-1.6, 1.4))]


def desks(R):
    lay(R, coved(5.0, 1.15, 1.12, 'marble_green', 'p_wood' if False else 'mahogany', 4), 30, 7.4, 0, 7.75); lay(R, coved(4.2, 1.15, 1.12, 'marble_green', 'mahogany', 3), 30, 23.6, 0, 7.75); put(R, 'monitor', (6.3, 7.42, 180, 1, .84), (8.6, 7.42, 180, 1, .84), (24.6, 7.42, 180, 1, .84)); put(R, 'keyboard', (6.3, 7.30, 180, 1, .84), (8.6, 7.30, 180, 1, .84)); put(R, 'desk_bell', (7.5, 8.1, 0, 1.2, 1.12), (23.3, 8.1, 0, 1.2, 1.12)); put(R, 'orchid_bowl', (5.35, 7.95, 0, .85, 1.12), (25.2, 7.95, 30, .85, 1.12)); put(R, 'table_lamp', (9.35, 7.9, 0, .62, 1.12), (22.0, 7.9, 0, .62, 1.12)); [R.lamp('point', at=(x, 1.42, 7.9), power=.3, radius=.07, color=WARM) for x in (9.35, 22.0)]; put(R, 'phone', (22.7, 7.95, 160, 1, 1.12))
    for x, t in ((7.4, 'FRONT DESK'), (23.6, 'CONCIERGE')): [R.add(m, g, dens=0) for m, g in title(t, x, .70, 8.336, 0, size=.13, font='marc', depth=.014).items()]; [down(R, x + a, H, 7.9, 8, 48) for a in (-1.3, 1.3)]
    # thirty-six pigeonholes
    x, z, w, n, m, c = 7.4, 5.3, 3.8, 9, 4, WOOD(lin(0x6b432a)); k, h = w / n, .33; g = [box(x - w / 2, 0, z - .20, x + w / 2, .72, z + .22, .004, 'b', c), quad((x - w / 2, .72, z - .10), (x + w / 2, .72, z - .10), (x + w / 2, 2.05, z - .10), (x - w / 2, 2.05, z - .10), c_=tuple(np.multiply(c, .6)))] + [box(x - w / 2 + k * i - .012, .72, z - .12, x - w / 2 + k * i + .012, 2.05, z + .16, 0, 'tb', c) for i in range(n + 1)] + [box(x - w / 2, .72 + h * j - .010, z - .12, x + w / 2, .72 + h * j + .010, z + .162, 0, '', c) for j in range(m + 1)] + [box(x - w / 2 - .04, 2.05, z - .16, x + w / 2 + .04, 2.13, z + .21, .01, '', c)]; R.add('p_wood', join(g), dens=26); q = np.random.default_rng(4); b, p, t = [], [], []
    for i in range(n):
        for j in range(m):
            u, y = x - w / 2 + k * (i + .5), .73 + h * j; b.append(tube([(u, y + .25, z + .10), (u, y + .25, z + .155)], .004, 5))
            if q.random() > .28: a = 8 * (q.random() - .5); b.append(at(join([tube([(.018 * math.cos(s), .018 * math.sin(s), 0) for s in np.linspace(0, 2 * math.pi, 9)], .003, 4), tube([(0, -.018, 0), (0, -.085, 0)], .0035, 5), box(0, -.085, -.002, .022, -.06, .002)]).turn(a, 'z'), u, y + .232, z + .150)); t.append(at(box(-.018, -.13, -.003, .018, -.06, .003, .001, '', [lin(0x7d1f2c), lin(0x1f5a56), lin(0xb07a2a)][(i + j) % 3]), u + .012, y + .232, z + .158))
            if q.random() < .4: p.append(at(box(-.09, 0, -.003, .09, .13, .003, 0, 'b', (.82, .78, .68)).turn(-16, 'x').turn(9, 'z'), u + .04, y + .005, z + .02))
    R.add('brass', join(b), dens=0); R.add('p_gloss', join(t), dens=0); R.add('p_paint', join(p), dens=0); R.lamp('area', at=(x, 2.35, z + .75), to=(0, -.7, -1), power=2.2, size=(3.4, .05), color=WARM)
    # where is what, and the shoe
    g = {}; lay(R, {'brass': join([sweep([(0, -.03), (0, .03), (.04, .03), (.04, -.03)], rect(-.36, .75, .36, 1.95), True, wall(0, 0, 0, 0)), *[tube([(s * .38, 0, 0), (s * .38, 2.0, 0)], .018, 10) for s in (-1, 1)], *[at(ball(.035, 8), s * .38, 2.02, 0) for s in (-1, 1)], *[box(s * .38 - .03, 0, -.22, s * .38 + .03, .03, .22, .008) for s in (-1, 1)]]), 'marble_black': box(-.36, .75, -.015, .36, 1.95, .008, 0, '')}, 24, 19.6, 0, 7.3, 0, cut=1)
    for i, (a, c) in enumerate((('TOWER', ''), ('Lobby', '1'), ('Delano', '2'), ('Guest rooms', '24'), ('Your suite', '24-118'), ('Skyfall', '64'), ('Your luck', 'B2'))):
        y = 1.80 - .145 * i
        if not i: R.add('brass', at(letters(a, .085, .004, 'marc', res=2, faces='front'), 19.6, y, 7.310), dens=0); continue
        l, q = letters(a, .048, .003, 'fig', res=2, faces='front', align='LEFT'), letters(c, .048, .003, 'fig', res=2, faces='front', align='RIGHT'); R.add('p_soft', join([at(l, 19.6 - .30, y, 7.310), at(q, 19.6 + .30, y, 7.310)]).tint((.75, .62, .42)), dens=0)
    shoe(R)


def shoe(R):
    x, z = 12.9, 3.9; lay(R, {'marble_black': lathe([(.24, 0), (.24, .05), (.20, .07), (.13, .12), (.11, .40), (.14, .46), (.22, .50), (.22, .53), (0, .53)], 28), 'brass': lathe([(.245, .015), (.245, .035)], 28)}, 26, x, 0, z); lay(R, {'p_velvet': pillow(.46, .46, .13, cloth(lin(0x7a1730)))}, 28, x, .53, z, 30)
    prof = [(-.150, .030, .050), (-.135, .038, .105), (-.09, .040, .112), (-.045, .038, .100), (.0, .040, .080), (.05, .046, .062), (.09, .047, .050), (.125, .040, .040), (.148, .022, .028)]; V = []; n = 12      # stations heel to toe: half width, height
    for zz, w, h in prof: V += [(w * math.cos(t) * (1 if math.sin(t) > 0 else 1), .014 + h * max(0, math.sin(t)) ** .8, zz) for t in np.linspace(0, math.pi, n)]
    F = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(len(prof) - 1) for i in range(n - 1)] + [tuple(range(n - 1, -1, -1)), tuple(range((len(prof) - 1) * n, len(prof) * n))]; g = Geo(V, F, c=(.012, .010, .013), smooth=70); g = g if g.v[:, 1].max() else g; sole = plate(sh.Polygon([(w * 1.06, zz) for zz, w, _ in prof] + [(-w * 1.06, zz) for zz, w, _ in prof[::-1]]), .013, 0, lin(0x6a4226), True); d = {'p_gloss': join([g, at(box(-.036, -.02, -.15, .036, .002, -.09, .003, '', (.02, .015, .015)), 0, 0, 0)]), 'p_leather': sole, 'p_dark': join([at(ball(.036, 8, (.8, .10, 1.35), (.03, .025, .03)), 0, .117, -.095)])}; lay(R, d, 0, x, .665, z, 30, 1.12)


def lounge(R):
    for i, x in enumerate((6.8, 24.2)):
        R.add('carpet_cut', at(woven(sh.box(-2.6, -1.8, 2.6, 1.8), .36, lin(0x15302a), lin(0x26584a), lin(0x94743c), .014, lin(0x101c18)), x, 0, 12.4), dens=26); put(R, 'sofa_3', (x, 11.25, 0), tint=(.10, .36, .30), only=('p_linen', 'p_velvet')); put(R, 'coffee_table_round', (x, 12.75)); put(R, 'lounge_chair', (x - 1.65, 12.85, 90), (x + 1.65, 12.85, -90)); put(R, 'orchid_bowl', (x, 12.75, 40 * i, .7, .465)); put(R, 'giant_lamp', (3.85 if not i else 26.15, 11.2)); R.lamp('point', at=(3.85 if not i else 26.15, 2.15, 11.2), power=1.6, radius=.25, color=WARM); put(R, 'candle_glass', (x + .22, 12.95, 0, 1, .465))
        [down(R, x + a, H + .34, b, 7, 50) for a, b in ((-1.3, 11.7), (1.3, 11.7), (0, 13.6))]
    put(R, 'floor_lamp', (10.55, 8.35), (20.6, 9.2)); [R.lamp('point', at=(x, 1.45, z), power=.7, radius=.12, color=WARM) for x, z in ((10.55, 8.35), (20.6, 9.2))]
    for x, z in ((10.7, 17.6), (20.6, 17.2), (12.6, 20.0), (18.4, 20.0)): torch(R, x, z)
    put(R, 'host_podium', (8.2, 18.6), (21.9, 18.6), (12.8, 17.6)); [brass_name(R, t, x, 1.0, z) for t, x, z in (('AUREOLE', 8.2, 18.6), ('STRIPSTEAK', 21.9, 18.6), ('RESORT DINING', 12.8, 17.6))]; put(R, 'luggage_cart_loaded', (18.4, 23.2, 78)); put(R, 'orchid_bowl', (13, 26.9, 0, 1.2, .62), (18, 26.9, 50, 1.2, .62)); [lay(R, {'marble_black': lathe([(.24, 0), (.24, .06), (.17, .09), (.15, .55), (.21, .60), (.21, .62), (0, .62)], 28), 'brass': lathe([(.245, .02), (.245, .045)], 28)}, 26, x, 0, 26.9) for x in (13, 18)]


def brass_name(R, t, x, y, z): w = .46; lay(R, {'marble_black': box(-w / 2, -.05, 0, w / 2, .05, .012, .002, 'n')}, 20, x, y - .18, z + .212); R.add('brass', at(letters(t, .034 if len(t) < 11 else .026, .003, 'marc', res=2, faces='front'), x, y - .192, z + .2245), dens=0)


def torch(R, x, z):
    """an uplighter of the thirties: a fluted stem and a bowl of alabaster"""
    lay(R, {'brass': join([lathe([(.17, 0), (.17, .02), (.10, .05), (.045, .10), (.032, .16)], 24), lathe([(.024, .16), (.024, 1.50)], 16, rib=(8, .15)), lathe([(.03, 1.50), (.07, 1.53), (.10, 1.58)], 20)]), 'marble_black': lathe([(.20, 0), (.20, .03), (.17, .032)], 24), 'p_soft': join([lathe([(.09, 1.575), (.19, 1.62), (.25, 1.70), (.27, 1.78)], 28, (.92, .60, .32), 60)])}, 0, x, 0, z); R.lamp('spot', at=(x, 1.80, z), to=(0, 1, 0), power=5.0, angle=118, radius=.12, color=WARM); R.lamp('point', at=(x, 1.60, z + .0), power=.5, radius=.2, color=WARM)


def diner(R, x, z, light=5.0): put(R, 'dining_table', (x, z)); put(R, 'dining_chair', (x - .82, z, 90), (x + .82, z, -90)); put(R, 'candle_glass', (x + .12, z + .2, 0, 1, .75)); R.lamp('point', at=(x + .12, .86, z + .2), power=.05, radius=.03, color=(1, .58, .26)); down(R, x, H + .34, z, light, 36)


def aureole(R):
    R.add('carpet_cut', at(woven(sh.box(-3.7, -4.2, 3.7, 4.2), .5, lin(0x3f1220), lin(0x5c1f30), lin(0x8f6a3e), .012, lin(0x260b14)), 7, 0, 23.4), dens=22); [diner(R, *q) for q in ((8.6, 21.6), (5, 23.4), (8.6, 25.2))]; put(R, 'rope_140', (10.2, 18.7)); put(R, 'stanchion', (9.5, 18.7), (10.9, 18.7)); [trough(R, *q) for q in ((11, 21.4), (11, 24.0), (11, 26.9), (3.75, 26.9))]; put(R, 'potted_palm', (3.75, 17.65, 40, .95))
    # the tower of bottles: steel, glass and four sides of necks up into the ceiling
    x, z, h = 5.0, 19.4, H + .30; R.add('marble_black', box(x - 1.02, 0, z - 1.02, x + 1.02, .36, z + 1.02, .012, 'b'), dens=30); R.add('brass', sweep([(0, .36), (0, .385), (.03, .385), (.03, .36)][::-1], rect(x - 1.0, z - 1.0, x + 1.0, z + 1.0), True), dens=0); R.add('p_steel', join([box(x + a * .97 - .025, .38, z + b * .97 - .025, x + a * .97 + .025, h, z + b * .97 + .025, .004, 'tb') for a in (-1, 1) for b in (-1, 1)]), dens=0); R.add('glass', join([quad((-.95, .38, .985), (.95, .38, .985), (.95, h, .985), (-.95, h, .985)).turn(90 * i).move(x, 0, z) for i in range(4)]), dens=0)
    R.add('p_soft', at(lathe([(.22, .38), (.22, h)], 20, (1.25, .62, .22)), x, 0, z), dens=0); tones = [(.10, .012, .02), (.02, .06, .025), (.16, .10, .025), (.06, .01, .03), (.03, .05, .03)]; g = np.random.default_rng(2)
    for v in range(2):
        b, f = [], []
        for i in range(13): r = i % 2; u = -.80 + i * .133; y = .055 + r * .115; b.append(at(lathe([(.040, 0), (.041, .19), (.030, .225), (.0145, .25), (.0145, .30)], 9, tones[int(g.integers(5))], 60).turn(90, 'x'), u, y, .58)); f.append(at(lathe([(.0165, .255), (.0165, .312), (0, .314)], 8, [(.55, .36, .10), (.25, .02, .03), (.05, .05, .05), (.42, .42, .40)][int(g.integers(4))]).turn(90, 'x'), u, y, .58))
        R.proto(f'necks{v}', {'p_gloss': join(b + f), 'p_steel': join([tube([(-.92, .008, q), (.92, .008, q)], .006, 5) for q in (.62, .80)])}, 0, cut=1)
    n = int((h - .5) / .30); [R.put(f'necks{(j + s) % 2}', x, z, 90 * s, 1, .42 + .30 * j) for j in range(n) for s in range(4)]; [R.lamp('area', at=(x + .9 * a, 1.9, z + .9 * b), to=(a, 0, b), power=1.6, size=(1.4, 2.6), color=(1, .60, .28)) for a, b in ((0, 1), (1, 0))]
    [R.add(m, at(g, 5, 0, 0), dens=0) for m, g in ()]; word(R, 'Aureole', 5.0, 3.05, 20.50, .34, (1.0, .30, .16))


def word(R, text, x, y, z, size, c):
    """a sign written in tubes of light on a slim black board"""
    g = letters(text, size, .02, 'yell', res=3); w = np.ptp(g.v[:, 0]); R.add('p_dark', box(x - w / 2 - .16, y - .13, z - .03, x + w / 2 + .16, y + size * 1.32, z, .006, '', (.05, .045, .05)), dens=0, cut=1); R.add('brass', sweep([(0, -.03), (0, .006), (.014, .006), (.014, -.03)], rect(x - w / 2 - .16, y - .13, x + w / 2 + .16, y + size * 1.32), True, wall(0, 0, z, 0)), dens=0, cut=1); R.add('neon', at(g, x, y, z + .004).tint(c), dens=0, cut=1); R.lamp('area', at=(x, y + .1, z + .06), to=(0, 0, 1), power=.9, size=(w, .3), color=c)


def trough(R, x, z, r=0): lay(R, {'marble_black': join([box(-.34, 0, -.34, .34, .52, .34, .012, 'bt'), box(-.34, .44, -.34, .34, .46, .34, 0, 'nsewb', (.2, .15, .1))]), 'brass': sweep([(0, .50), (0, .525), (.03, .525), (.03, .50)][::-1], rect(-.335, -.335, .335, .335), True)}, 26, x, 0, z); put(R, 'potted_lily', (x, z, (x * 50 + z * 30) % 360, .74, .22))


def stripsteak(R):
    R.add('carpet_cut', at(woven(sh.box(-3.0, -4.2, 2.8, 4.2), .5, lin(0x2b1712), lin(0x4c281a), lin(0x9a5a2a), .012, lin(0x170d0a)), 24, 0, 23.4), dens=22); [diner(R, *q) for q in ((22.4, 21.8), (25.4, 23.2), (22.4, 25.4))]; put(R, 'rope_140', (20.4, 18.7)); put(R, 'stanchion', (19.7, 18.7), (21.1, 18.7)); [trough(R, *q) for q in ((20, 21.4), (20, 24.0), (20, 26.9), (26.3, 26.9))]
    x, z, w = 24.9, 18.9, 3.4; hw = w / 2; R.add('marble_black', join([box(x - hw, 0, z - .37, x + hw, .5, z + .37, .01, 'b'), box(x - hw, 2.25, z - .37, x + hw, 2.42, z + .37, .01)]), dens=26); R.add('p_dark', join([box(x - hw, .5, z - .37, x - hw + .04, 2.25, z + .36, 0, 'tb', (.04, .04, .04)), box(x + hw - .04, .5, z - .37, x + hw, 2.25, z + .36, 0, 'tb', (.04, .04, .04)), box(x - hw, .5, z - .37, x + hw, 2.25, z - .33, 0, 'tbs', (.04, .04, .04))]), dens=0); g = np.random.default_rng(9); b = []; n, m = 14, 9; kw, kh = (w - .08) / n, 1.75 / m
    for j in range(m):
        for i in range(-1, n):
            u0, u1 = max(0, (i + .5 * (j % 2)) * kw), min(n * kw, (i + 1 + .5 * (j % 2)) * kw)
            if u1 - u0 > .02: k = .55 + .55 * g.random(); b.append(box(x - hw + .04 + u0 + .004, .5 + kh * j + .004, z - .33, x - hw + .04 + u1 - .004, .5 + kh * (j + 1) - .004, z - .30 + .012 * g.random(), .008, 'n', (.95 * k, .30 * k * (1 + .3 * g.random()), .14 * k)))
    R.add('p_soft', join(b), dens=0); R.lamp('area', at=(x, 1.38, z - .24), to=(0, 0, 1), power=2.6, size=(3.2, 1.6), color=(1, .52, .30)); R.add('glass', quad((x - hw + .04, .5, z + .34), (x + hw - .04, .5, z + .34), (x + hw - .04, 2.25, z + .34), (x - hw + .04, 2.25, z + .34)), dens=0); R.add('bronze', join([box(x - hw + u - .02, .5, z + .31, x - hw + u + .02, 2.25, z + .365, .003) for u in (.02, w / 3, 2 * w / 3, w - .02)] + [tube([(x + s * .30 + u, 1.1, z + .40), (x + s * .30 + u, 1.7, z + .40)], .010, 7) for u, s in ((-hw + w / 3 - .0, .3), (-hw + 2 * w / 3, -.3))]), dens=0); R.add('p_steel', join([tube([(x - hw + .04, 2.12, z), (x + hw - .04, 2.12, z)], .014, 8), box(x - hw + .04, 1.02, z - .26, x + hw - .04, 1.035, z + .26)]), dens=0)
    for i in range(7): loin(R, x - hw + .32 + i * .46, 1.68, z, i); loin(R, x - hw + .32 + i * .46, 1.035 - .0, z + .02, i + 9, flat_=True)
    word(R, 'Stripsteak', 24.9, 2.60, 19.28, .30, (1.0, .26, .08))


def loin(R, x, y, z, seed, flat_=False):
    """a dry-aged rib, dark and firm, with its cap of fat; hangs from a hook or lies on the shelf"""
    g = np.random.default_rng(seed); a = g.random(3) * 6; n, m = 16, 9; V, C = [], []; L = .40 if not flat_ else .34
    for j in range(m + 1):
        t = j / m; r = .105 * max(.04, math.sin(math.pi * (t * .94 + .03))) ** .38 * (1 + .06 * math.sin(5 * t + a[0]))
        for i in range(n):
            q = 2 * math.pi * i / n; k = 1 + .05 * math.sin(3 * q + a[1] + 3 * t); V.append((r * k * math.cos(q) * 1.1, (t - .5) * L, r * k * math.sin(q) * .72)); fat = math.cos(q - 2.6) > .15; C.append((.50, .36, .20) if fat else (.085, .020, .014))
    F = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m) for i in range(n)] + [tuple(range(n)), tuple(range(m * n + n - 1, m * n - 1, -1))]; G = Geo(V, F, c=(1, 1, 1), smooth=60); G.c = np.array([np.mean([C[k] for k in f], 0) for f in F]) if np.asarray(G.c).ndim == 2 and len(G.c) == len(F) else G.c
    if flat_: G = at(G.turn(90, 'z'), x, y + .078, z, 20 * (g.random() - .5))
    else: G = at(G, x, y, z, 30 + 40 * g.random()); R.add('p_steel', tube([(x, y + L / 2 - .03, z), (x, 2.12, z)], .004, 5), dens=0)
    R.add('p_leather', G, dens=0)
