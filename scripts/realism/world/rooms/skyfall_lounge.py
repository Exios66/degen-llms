"""Skyfall, the lounge at the top of the W: a dark room behind a glass wall over the whole Strip. Blue-black lacquer in one long bend across the ceiling, bands of thin wood with the light behind them, a long bar with a stepped wall of glowing bottles, low navy sofas and candles; everything mirrored in the panes."""
from afterdark import *

H = 5.5; X0, X1, Z0, Z1 = 4, 26, 8, 28; GZ = 8.22; NIGHT = (.022, .042, .10); COAL = (.11, .10, .108); BX, BZ = 15.5, 15.2


def build(R):
    P = plan('skyfall_lounge'); R.sizes = {0: (1536, 1536)}; R.cell = 60; R.few = 14000; R.white = (1.9, 1.95, 2.1); R.look = 'always'
    R.volume = (4.6, 9.2, 25.4, 27.4, 1.9, [.4, 1.3, 2.6, 4.6]); R.world = dict(place='skyfall_lounge', bearing=P['place']['bearing'], gain=.62, portals=[((15, 2.7, GZ - .15), (0, 0, 1), 21.8, 4.6)]); R.layers = {'always': dict(spp=40), **{'day_' + h: dict(spp=16, less=2) for h in ('dawn', 'morning', 'noon', 'gold', 'dusk')}}
    R.probes = [((15, 2.2, 19.5), (X0, 0, GZ), (X1, H, Z1)), ((15, 1.9, 11.2), (X0, 0, GZ), (X1, H, Z1))]; R.camera = dict(roof=4.7, min=[X0 + .4, Z0 + 2], max=[X1 - .4, 35.5]); R.extra['city'] = dict(place='skyfall_lounge', bearing=P['place']['bearing']); R.extra['grade'] = dict(contrast=1.06, bloom=.3)
    R.views = dict(game=((15.5, 3.3, 27.8), (15.5, 1.5, 18), 60), bar=((13, 1.7, 20.5), (16.5, 2.1, 12), 56), west=((14.5, 1.9, 21), (4, 2.2, 14.5), 62), east=((16, 1.9, 21.5), (26, 2.2, 15), 62), glass=((12.2, 1.65, 13), (18, 1.6, 6), 60), up=((15, 1.5, 26.5), (15, 5.5, 13), 62), south=((15, 1.8, 12), (15, 2.6, 28), 62), floor=((15.5, 4.2, 25.8), (15.5, 0, 20.5), 50))
    shell_(R); ceiling(R); glazing(R); floor_(R); bar(R); table(R, P); air(R)


def shell_(R):
    # side walls: walnut strips before black lacquer, the lit band and the bent beam running along above them
    for b, L, f in ((wall(X0, 0, Z1, 90), Z1 - GZ, 90), (wall(X1, 0, GZ, -90), Z1 - GZ, -90)):
        battens(R, b, L, .14, 3.55, step=.23, c=(1.0, .84, .70)); R.add('plaster', sheet(b, L, H, [(0, 0, L, 3.55)], COAL), dens=8); s = 1 if f == 90 else -1; x = X0 if s > 0 else X1
        R.add('enamel', sweep([(0, .14), (.10, .14), (.10, 0)], [(x, Z1), (x, GZ)][::1 if s > 0 else -1], False, c=(.02, .018, .018)), dens=8); R.add('bronze', sweep([(0, 3.60), (.13, 3.60), (.14, 3.585), (.14, 3.53), (.10, 3.52)], [(x, Z1), (x, GZ)][::1 if s > 0 else -1], False, c=(.6, .55, .5)), dens=0)
        way = [(x + s * (.16 + .42 * (2 * t - 1) ** 2 + .05), Z1 - (Z1 - 9.6) * t - .5) for t in np.linspace(0, 1, 19)]; way = way if s > 0 else way[::-1]; litband(R, way, 3.92, .60, .42, power=.75); R.add('enamel', sweep(loop(.42, .74, 14, .85, 4.62), way, False, smooth=70, c=NIGHT), dens=12)
        for z in (13.0, 21.05, 25.4): R.thing('drum_sconce', 'drum_sconce'); R.put('drum_sconce', x + s * .085, z, f, 1.15, 1.95); R.lamp('point', at=(x + s * .30, 1.95, z), power=.55, radius=.10, color=AMBER); [R.lamp('spot', at=(x + s * .28, 1.95 + k * .24, z), to=(-s * .25, k, 0), power=1.3, angle=95, blend=.9, radius=.05, color=AMBER) for k in (-1, 1)]
    b = wall(X1, 0, Z1, 180); L = X1 - X0; q = (X1 - 17, 0, X1 - 14, 3.0); battens(R, b, L, .14, 3.55, step=.23, dens=8, skip=[(q[0] - .1, q[2] + .1)]); R.add('plaster', sheet(b, L, H, [(0, 0, L, 3.55)], COAL), dens=6); R.add('bronze', architrave(b, *q, (.7, .62, .55), .8), dens=0)
    # the way in from the lifts
    for bb, w in ((wall(14, 0, 29, 90), 1.0), (wall(17, 0, 28, -90), 1.0)): R.add('mahogany', sheet(bb, w, 3.0, (), (.5, .4, .34)), dens=14)
    bb = wall(14, 0, 29, 0); o = (.75, 0, 2.25, 2.5); bb = wall(17, 0, 29, 180); R.add('mahogany', sheet(bb, 3, 3.0, [o], (.5, .4, .34)), dens=14); put_all(R, lift(1.5, 2.5), at_=(15.5, 0, 29.06, 180)); R.add('bronze', architrave(bb, *o, (.8, .7, .6), .6), dens=0); R.add('enamel', soffit(3.0, (14, 28, 17, 29), (), COAL), dens=8); pins(R, [(15.5, 28.5)], 3.0, 5, 70)


def ceiling(R):
    room = sh.box(X0, GZ, X1, Z1); R.add('plaster', soffit(H, (X0, GZ - .3, X1, Z1), (), COAL), dens=9)
    # clouds of plaster, one under the other, light along the edge of the upper side
    a = D_(17.5, 24.5, 9.4, 40).union(D_(9.5, 27, 7.5, 40)).buffer(-1.2).buffer(1.2).buffer(1.5).buffer(-1.5).intersection(room.buffer(-.02)); b = D_(6.5, 9.5, 6.2, 40).union(D_(12.5, 7.5, 4.6, 40)).buffer(1.4).buffer(-1.4).intersection(room.buffer(-.02)); c = D_(24.5, 9.0, 5.2, 40).intersection(room.buffer(-.02))
    for s, y in ((a, 5.16), (b, 5.24), (c, 5.20)):
        slab(R, s, y, y + .16, c=(.15, .132, .124), dens=9); e = s.buffer(-.16).exterior; n = max(4, int(e.length / 1.7))
        for i in range(n):
            p = e.interpolate((i + .5) / n, normalized=True); q = e.interpolate(((i + .5) / n + .002) % 1, normalized=True); d = np.array([q.x - p.x, q.y - p.y]); d /= np.hypot(*d); o = np.array([d[1], -d[0]]); o = o if not s.contains(sh.Point(p.x + o[0] * .4, p.y + o[1] * .4)) else -o
            if room.buffer(-.4).contains(sh.Point(p.x, p.y)): R.lamp('point', at=(p.x + o[0] * .24, y + .13, p.y + o[1] * .24), power=.10, radius=.05, color=(1, .74, .5))
    # the long bend of lacquer over the bar, and the lit wood sweeping away under it to both sides
    bend = sun(15.2, 31.5, 17.6, -39.5, 38, 40); R.add('enamel', sweep(loop(.52, .86, 18, .8, 4.46), bend, False, smooth=70, c=NIGHT), dens=18); under = sun(15.2, 31.5, 17.6, -39.5, 38, 40); R.add('bronze', sweep([(.10, 4.475), (0, 4.455), (-.10, 4.475)], under, False, c=(.8, .7, .6)), dens=0)
    for x in (8.2, 12, 18.6, 22.4): z = 31.5 - math.sqrt(17.6 ** 2 - (x - 15.2) ** 2); R.add('steel', tube([(x, 5.25, z), (x, H, z)], .008, 6, c=(.3, .3, .3)), dens=0)
    litband(R, sun(18.2, 21.4, 8.8, 62, -28, 26), 4.02, .60, .50, power=1.25); litband(R, sun(9.4, 21.4, 8.2, -16, -58, 13), 4.02, .60, .50, power=1.25)
    # pin spots on what stands below
    T = [(9.25, 22, 1), (11.15, 22, 1), (19.85, 22, 1), (21.75, 22, 1), (9.4, 20.2, .5), (11, 20.2, .5), (20, 20.2, .5), (21.6, 20.2, .5), (9.4, 23.9, .5), (11, 23.9, .5), (20, 23.9, .5), (21.6, 23.9, .5), (15.5, 21.6, .9), (15.5, 19.2, .7), (15.5, 24.6, .8), (18, 25.3, .9), (12.3, 19.9, .6), (18.7, 19.9, .6), (8, 26.7, .8), (23, 26.7, .8), (5.9, 19.2, .8), (5.9, 22.9, .8), (24.1, 19.2, .8), (24.1, 22.9, .8), (22.4, 17.5, .8), (6.45, 10.1, .55), (23.55, 10.1, .55), (13, 10.6, .4), (17, 10.6, .4), (13.4, 25.2, .5)]
    pins(R, [(x, z, k) for x, z, k in T if not a.buffer(.05).contains(sh.Point(x, z)) and not b.buffer(.05).contains(sh.Point(x, z)) and not c.buffer(.05).contains(sh.Point(x, z))], H - .001, 24, 32); pins(R, [q for q in T if a.buffer(-.1).contains(sh.Point(*q[:2]))], 5.158, 22, 32); pins(R, [q for q in T if b.buffer(-.1).contains(sh.Point(*q[:2]))], 5.238, 22, 32); pins(R, [q for q in T if c.buffer(-.1).contains(sh.Point(*q[:2]))], 5.198, 22, 32)
    pins(R, [(11.5, 17.75, 1), (13.5, 17.75, 1), (15.5, 17.75, 1), (17.5, 17.75, 1), (19.5, 17.75, 1)], 5.158, 17, 40); pins(R, [(7.9, 14.6, 1.1), (23, 14.4, 1.25)], H - .001, 34, 30)
    for x in (7.6, 23.0): beam(R, (x, 5.4, 14.5), (x, .3, 14.5), .05, 1.15, WARM, .05)
    # columns of dark bronze
    R.proto('column', {'bronze': join([lathe([(.42, 0), (.42, H)], 40, (.36, .30, .28), 80)]), 'brass': join([lathe([(.418, y), (.434, y + .006), (.434, y + .018), (.418, y + .024)], 40) for y in (.12, .62)]), 'enamel': lathe([(.44, 0), (.44, .11), (.42, .12)], 40, (.02, .018, .018))}, dens=0); [R.put('column', x, 11.6) for x in (10.2, 20.8)]


def glazing(R):
    # the ledge under the panes, the panes from floor to lintel, thin joints with clamps
    R.add('enamel', join([box(X0, 0, GZ, X1, .34, GZ + .46, .012, 'nb', (.026, .022, .022)), box(X0, H - .42, GZ - .1, X1, H, GZ + .22, .02, 'nt', NIGHT)]), dens=16); R.add('brass', box(X0, .34, GZ + .40, X1, .348, GZ + .43, 0, 'b'), dens=0); n = 7; w = (X1 - X0) / n; R.add('velvet_seat' if False else 'p_linen', join([box(X0 + w * i + .03, .345, GZ + .06, X0 + w * (i + 1) - .03, .44, GZ + .39, .03, 'b', lin(0x24365c)) for i in (0, 6)]), dens=16)
    for i in range(n): a, e = X0 + w * i + .008, X0 + w * (i + 1) - .008; R.add('city_glass', quad((a, .34, GZ), (e, .34, GZ), (e, H - .42, GZ), (a, H - .42, GZ)), dens=0, mirror=0)
    for i in range(1, n):
        x = X0 + w * i; R.add('steel', box(x - .007, .34, GZ - .012, x + .007, H - .42, GZ + .012, 0, 'tb', (.30, .32, .34)), dens=0)
        for y in (1.15, 3.6): R.add('steel', join([box(x - .06, y - .06, GZ + .004, x + .06, y + .06, GZ + .03, .006, 'n', (.16, .17, .2)), tube([(x, y, GZ + .02), (x, y - .10, GZ + .22)], .009, 6, c=(.2, .21, .24))]), dens=0)
    for x in (X0 + .06, X1 - .06): R.add('enamel', box(x - .07, .34, GZ - .08, x + .07, H - .4, GZ + .1, .01, 'tb', (.02, .02, .024)), dens=8)


def floor_(R):
    G = sh.box(X0, GZ, X1, Z1).union(sh.box(14, 28, 17, 29.05)); star = D_(15.5, 21.6, 2.5, 40); bands = sh.unary_union([strip(sun(15.2, 31.5, r, -60, 60, 60), w) for r, w in ((17.6 + 1.3, .035), (17.6 + 1.42, .015), (10.95, .03), (4.2, .03))] + [ring(15.5, 21.6, 2.62, 2.59, 40)]).intersection(G.buffer(-.05)).difference(star)
    rugs = {'w': sh.box(7.7, 19.7, 12.7, 24.3), 'e': sh.box(18.3, 19.7, 23.3, 24.3), 'p': D_(7.6, 14.6, 2.5, 36), 'c': D_(23, 14.6, 2.5, 36)}; stones(R, G.difference(star).difference(bands), 'marble_black', 1.1, .10, 3, origin=(.35, .35), tint=(.75, .75, .8)); R.add('brass', slabs(poly(bands), None, 0, 4, .0004), dens=0); grout(R, G)
    # the star chart: black stone, brass rings, a sky of white and gold stones with its figures drawn in brass
    g = np.random.default_rng(11); br = [ring(15.5, 21.6, r, r - w, 40) for r, w in ((2.5, .03), (2.28, .012), (1.55, .010), (.80, .010))] + [strip([(15.5 + 2.29 * math.sin(t), 21.6 - 2.29 * math.cos(t)), (15.5 + (2.48 if i % 6 else 2.36) * math.sin(t), 21.6 - (2.48 if i % 6 else 2.36) * math.cos(t))], .008) for i, t in enumerate(np.radians(np.arange(0, 360, 5)))]; P5 = lambda x, z, r, a=0, n=5, k=.42: sh.Polygon([(x + (r if i % 2 == 0 else r * k) * math.sin(a + math.pi * i / n), z - (r if i % 2 == 0 else r * k) * math.cos(a + math.pi * i / n)) for i in range(2 * n)])
    figs = [[(-1.5, -1.2), (-1.1, -.95), (-.75, -.98), (-.42, -.8), (-.55, -.42), (-.05, -.36), (.0, -.74), (-.42, -.8)], [(.55, .30), (.95, .75), (1.12, .98), (1.3, 1.2), (.85, 1.62), (.35, 1.42), (.55, .82), (.95, .75)], [(-1.75, .5), (-1.3, .75), (-1.05, .45), (-.65, .8), (-.35, .5)], [(1.0, -1.5), (1.25, -1.0), (1.75, -.9), (1.35, -.55), (1.5, -.05), (1.02, -.35), (.55, -.1), (.68, -.6), (.3, -.95), (.85, -1.0), (1.0, -1.5)]]
    stars = []; [stars.append(P5(15.5 + x, 21.6 + z, .055 + .02 * g.random(), g.random(), 4, .32)) for f in figs for x, z in f]; br += [strip([(15.5 + a[0], 21.6 + a[1]), (15.5 + b[0], 21.6 + b[1])], .007) for f in figs for a, b in zip(f, f[1:])]
    dust = [D_(15.5 + r * math.sin(t), 21.6 - r * math.cos(t), .006 + .014 * g.random() ** 3, 3) for r, t in zip(2.22 * np.sqrt(g.random(170)), g.random(170) * 6.283)]; milk = sh.unary_union([D_(15.5 + 1.0 * u + .25 * math.sin(u * 2.2), 21.6 - 1.5 * u * .7 + g.normal() * .28, .010 * g.random() + .004, 3) for u in g.uniform(-1.3, 1.3, 220)]).intersection(D_(15.5, 21.6, 2.2)); st = sh.unary_union(stars); br = sh.unary_union(br).difference(st); du = sh.unary_union([*dust, milk]).difference(st).difference(br)
    R.add('marble_black', slabs(poly(star.difference(sh.unary_union([st, br, du]))), None, 0, 6).tint((.55, .6, .9)), dens=22); R.add('brass', slabs(poly(br), None, 0, 7, .0002), dens=0); R.add('marble_white', slabs(poly(st.union(du)), None, 0, 8, .0002), dens=0)
    # carpets
    navy, wood, deep = lin(0x1c2a48), lin(0x7a5a38), lin(0x111a2e)
    for k in 'we':
        q = rugs[k]; x0, z0, x1, z1 = q.bounds; w = sh.unary_union([ring(x0 + .5 * i + (.25 if j % 2 else 0), z0 + .25 * j + .1, .235, .205, 10).intersection(sh.box(x0, z0 + .25 * j - .16, x1, z0 + .25 * j + .1)) for i in range(12) for j in range(21)]).intersection(q.buffer(-.30, join_style='mitre')); carpet(R, [(q.difference(q.buffer(-.08, join_style='mitre')), deep), (q.buffer(-.2, join_style='mitre').difference(q.buffer(-.235, join_style='mitre')), wood), (w, tuple(.75 * a + .25 * b for a, b in zip(navy, wood))), (q, navy)], edge=q)
    for k in 'pc':
        q = rugs[k]; c = q.centroid; carpet(R, [(q.difference(q.buffer(-.07)), deep), *[(ring(c.x + .28 * math.sin(i * 1.1) * (1 - i / 6), c.y + .28 * math.cos(i * 1.1) * (1 - i / 6), 2.15 - .36 * i, 2.15 - .36 * i - (.05 if i % 2 else .11)), wood if i % 2 else deep) for i in range(6)], (q, navy)], edge=q)


def bar(R):
    """the long bar: a front of upright bronze rods under black stone, a stepped shelf of glowing bottles before a net of brass"""
    X, hw, zf = BX, 5.0, 16.62; r = .34; path = [(X + hw, 14.75), (X + hw, zf - r)] + [(X + hw - r + r * math.cos(t), zf - r + r * math.sin(t)) for t in np.linspace(0, math.pi / 2, 7)[1:]] + [(X - hw + r - r * math.sin(t), zf - r + r * math.cos(t)) for t in np.linspace(0, math.pi / 2, 7)] + [(X - hw, 14.75)]; path = path[::-1]      # looks outwards
    left = lambda P: sweep([(0, 1), (0, 0)], P, False)
    n0 = left(path); c = n0.v[n0.f[len(n0.f) // 2][0]]; W = lambda prof, **k: sweep(prof, path, False, smooth=50, **k); mid = path[len(path) // 2]; test = W([(.1, 1), (.1, 0)]); out = test.v[:, 2].max() > zf + .05; path = path if out else path[::-1]
    R.add('mahogany', W([(-.03, .985), (-.03, .10)], c=(.34, .26, .22)), dens=26); R.add('enamel', W([(-.03, .10), (.0, .10), (.0, 0)], c=(.02, .02, .02)), dens=10); L = sh.LineString(path); k = int(L.length / .062); rods = []
    for i in range(k):
        p = L.interpolate((i + .5) / k, normalized=True); rods.append((p.x, p.y))
    R.proto('rod', {'bronze': lathe([(.022, .11), (.022, .955)], 8, (.72, .60, .5), 80)}, dens=0, thing=1) if False else None; R.add('bronze', join([at(lathe([(.021, .11), (.021, .955)], 6, (.62, .52, .44) if i % 5 else (1, .9, .75), 80), x, 0, z) for i, (x, z) in enumerate(rods)]), dens=0, fine=0)
    R.add('marble_black', W([(-.56, 1.062), (.17, 1.062), (.185, 1.055), (.19, 1.04), (.185, 1.02), (.17, 1.012), (-.02, 1.008)], c=(.8, .8, .85)), dens=26); R.add('brass', W([(.03, 1.008), (.035, .998), (.03, .986), (-.03, .986)]), dens=0); R.add('glow_warm', W([(.012, .984), (.012, .972), (-.02, .972)], c=(1, .72, .4)), dens=0); R.add('enamel', W([(-.56, .80), (-.56, 1.062)], c=(.03, .026, .024)), dens=8)
    for a, b in ((10.9, 20.1),): line(R, (a, .955, zf + .10), (b, .955, zf + .10), .75, to=(0, -1, .22), wide=.03)
    [line(R, (X + s * (hw + .10), .955, 15.0), (X + s * (hw + .10), .955, 16.4), .75, to=(s * .22, -1, 0), wide=.03) for s in (-1, 1)]
    rail = sh.LineString(path).parallel_offset(.27, 'left' if out else 'right'); q = list(rail.coords); q = q if sh.LineString(q).distance(sh.Point(X, zf + .27)) < .05 else list(sh.LineString(path).parallel_offset(.27, 'right' if out else 'left').coords); R.add('brass', tube([(x, .19, z) for x, z in q], .021, 9, caps=True), dens=0); s = sh.LineString(q); R.add('brass', join([tube([(p.x, .19, p.y), (p.x + (X - p.x) * .0, .19, p.y - .25)], .012, 6) for p in (s.interpolate(t, normalized=True) for t in np.linspace(.2, .8, 6))]), dens=0)
    # the wall of bottles
    w = 4.65; z = BZ - 1.3; R.add('enamel', join([box(X - w - .12, 0, z - .30, X + w + .12, .90, z + .26, .01, 'b', (.026, .022, .02)), box(X - w - .12, .90, z - .32, X + w + .12, 2.24, z - .27, .004, 'b', (.03, .022, .016))]), dens=16); line(R, (X - w, 1.02, z - .24), (X + w, 1.02, z - .24), .8, (1, .70, .22), (0, .9, .35), .08)
    for y, z0, z1 in ((.905, z - .24, z + .25), (1.045, z - .24, z + .03), (1.60, z - .20, z + .04)): R.add('glow_soft', box(X - w, y, z0, X + w, y + .022, z1, 0, 'nb' if y < 1.5 else 'n', (.80, .44, .10)), dens=0); R.add('brass', box(X - w - .02, y - .012, z1, X + w + .02, y + .026, z1 + .014, .003, 'n'), dens=0)
    k = 0
    for row, (y, zz, gap) in enumerate(((.93, z + .14, .97), (1.07, z - .10, .97), (1.625, z - .08, .97))):
        for i in range(9): R.thing(f'lit_bottles_{(i * 2 + row) % 3 + 1}'); R.put(f'lit_bottles_{(i * 2 + row) % 3 + 1}', X - w + .32 + (i + .5) * .985, zz, 180 if (i + row) % 2 else 0, .93, y); k += 1
    hexes = []; s = .036; cols, rows_ = int((2 * w - .3) / (s * 1.732)), 10
    for j in range(rows_):
        for i in range(cols):
            cx, cy = X - w + .17 + (i + (j % 2) / 2) * s * 1.732, 1.93 - .0 + (j - rows_ / 2) * s * 1.5 + .0
            for a in (0, 60, 120): t = math.radians(a - 30); u = math.radians(a + 30); A, B = V3(cx + s * math.cos(t), cy + s * math.sin(t), z - .262), V3(cx + s * math.cos(u), cy + s * math.sin(u), z - .262); d = (B - A) / np.linalg.norm(B - A); nn = V3(-d[1], d[0], 0) * .0035; hexes.append((A - nn, B - nn, B + nn, A + nn))
    v = np.array(hexes).reshape(-1, 3); g = Geo(v, [(i, i + 1, i + 2, i + 3) for i in range(0, len(v), 4)], c=(.9, .8, .6)); R.add('brass', g, dens=0, fine=1)
    fr = lambda pts: tube(pts, .014, 7); F = []
    for s in (-1, 1): F += [fr([(X + s * (w + .10), .90, z + .27), (X + s * (w - .10), 2.12, z + .10), (X + s * (w - .10), 2.24, z - .27)])]
    F += [fr([(X - w + .10, 2.12, z + .10), (X + w - .10, 2.12, z + .10)])] + [fr([(X + u * w, 1.62, z + .055), (X + u * w, 2.12, z + .10)]) for u in (-.5, 0, .5)]; R.add('brass', join(F), dens=0); R.add('enamel', box(X - w + .10, 2.18, z - .30, X + w - .10, 2.21, z + .08, .006, '', (.03, .025, .022)), dens=14)
    R.thing('drum_lamp'); [R.put('drum_lamp', x, zz, 0, k_, y) for x, zz, y, k_ in ((X - 4.1, z - .10, 2.21, .95), (X - 2.6, z - .10, 2.21, .95), (X + 2.6, z - .10, 2.21, .95), (X + 4.1, z - .10, 2.21, .95), (X - 4.72, 15.3, 1.062, 1.1), (X + 4.72, 15.3, 1.062, 1.1))]; [R.lamp('point', at=(x, y, zz), power=.30, radius=.12, color=AMBER) for x, zz, y in ((X - 4.1, z + .15, 2.62), (X - 2.6, z + .15, 2.62), (X + 2.6, z + .15, 2.62), (X + 4.1, z + .15, 2.62), (X - 4.72, 15.55, 1.45), (X + 4.72, 15.55, 1.45))]
    # its light on barman and counter
    line(R, (X - w, 1.45, z + .35), (X + w, 1.45, z + .35), 1.5, (1, .66, .20), (0, -.15, 1), .7); line(R, (X - w, 1.25, z - .45), (X + w, 1.25, z - .45), .25, (1, .6, .2), (0, -.4, -1), .3)
    # the name on two brass feet
    g = script('Skyfall', .34, (1.0, .52, .17)); R.add('neon', at(g, X, 2.40, z - .02), dens=0); R.add('enamel', box(X - 1.05, 2.27, z - .09, X + 1.05, 2.93, z - .055, .008, '', (.016, .02, .035)), dens=14); R.add('brass', join([box(X - 1.07, 2.25, z - .10, X + 1.07, 2.272, z - .045, .003), *[tube([(X + s * .8, 2.2, z - .07), (X + s * .8, 2.26, z - .07)], .012, 7) for s in (-1, 1)]]), dens=0); R.lamp('area', at=(X, 2.62, z + .06), to=(0, 0, 1), power=.35, size=(1.6, .3), color=(1, .55, .2))


def table(R, P):
    """what stands about, where the walk has it"""
    seats = ('tubChair',); wine = lin(0xb98a34); ochre = lin(0xa8762a)
    for n, c in (('chair_ochre', lin(0x9c6f24)), ('chair_navy', lin(0x22355c))): R.thing(n, 'lounge_chair', only=('p_velvet', 'p_boucle'), swap={}); recolour(R, n, ('p_velvet', 'p_boucle'), c)
    R.thing('sofa', 'sofa_long'); R.thing('table_low', 'candle_table'); R.thing('piano', 'grand_piano'); R.thing('tower', 'champagne_tower'); R.thing('scope', 'telescope'); R.thing('stool', 'bar_stool'); recolour(R, 'stool', ('p_leather',), ochre); R.thing('hightop', 'cocktail_table'); R.thing('booth', 'velvet_booth'); recolour(R, 'booth', ('p_velvet',), lin(0x1d2f55)); R.thing('palm', 'kentia_brass', lo=True); recolour(R, 'palm', ('brass', 'p_metal'), (.22, .18, .16)); R.thing('lanterns', 'hurricane_trio'); R.thing('trolley', 'service_cart'); R.thing('host', 'host_podium'); R.thing('rope', 'rope_140'); recolour(R, 'rope', ('p_velvet',), lin(0x1c2c4c)); R.thing('post', 'stanchion')
    for p in P['props']:
        n, (x, z), r = p['name'], p['at'], p['r']; a = math.radians(r); f = lambda d: (x + math.sin(a) * d, z + math.cos(a) * d)
        if n == 'tubChair': R.put('chair_ochre' if p['v']['c'] == 11041324 else 'chair_navy', x, z, r)
        if n == 'skyfallSofa': R.put('sofa', x, z, r); R.lamp('point', at=(*f(.2)[:1], 1.9, f(.2)[1]), power=.02, radius=.2, color=AMBER) if False else None
        if n == 'skyfallTable': R.put('table_low', x, z, 40 * x % 360); R.lamp('point', at=(x, .74, z), power=.10, radius=.05, color=CANDLE)
        if n == 'babyGrand': R.put('piano', x + .42, z, -90)
        if n == 'champagneTower': R.put('tower', x, z)
        if n == 'brassTelescope': R.put('scope', x, z, 180)
        if n == 'cocktailTable': R.put('hightop', x, z); R.lamp('point', at=(x, .95, z), power=.06, radius=.04, color=CANDLE)
        if n == 'velvetBooth': q = f(.42); R.put('booth', *q, r); R.put('table_low', *f(.72), 0, .92); R.lamp('point', at=(f(.72)[0], .74, f(.72)[1]), power=.10, radius=.05, color=CANDLE)
        if n == 'planter': R.put('palm', x, z, 50 * x, .82); R.lamp('spot', at=(x + (.45 if x < 15 else -.45), .12, z + .3), to=(-.25 if x < 15 else .25, 1, -.1), power=.8, angle=80, blend=.9, radius=.05, color=(1, .8, .55))
        if n == 'candleLanterns': R.put('lanterns', x, z, 30 * x); R.lamp('point', at=(x, .45, z), power=.12, radius=.08, color=CANDLE)
        if n == 'barCart': R.put('trolley', x, z, r)
        if n == 'hostPodium': R.put('host', x, z, 0); R.lamp('area', at=(x, 1.35, z), power=.06, size=(.3, .2), color=WARM)
        if n == 'rope': [R.put('post', x + d, z) for d in (-1.4, 0, 1.4)]; [R.put('rope', x + d, z) for d in (-.7, .7)]
    for i in range(9): R.put('stool', BX - 5 + (i + .5) * 10 / 9, BZ + 1.42 + .98, 180 + (7 * i % 5 - 2) * 5)
    R.thing('tray', 'drinks_tray'); R.put('tray', 13.1, 16.45, 20, 1, 1.062); R.thing('mart', 'martini'); [R.put('mart', x, 16.6, 0, 1, 1.062) for x in (11.6, 14.7, 17.9, 18.15)]; R.thing('light', 'candle_glass'); [R.put('light', x, 16.5, 0, 1, 1.062) for x in (12.2, 14.2, 16.2, 18.6)]


def recolour(R, name, mats, c):
    """gives the parts of a thing in these materials one colour, their own light and dark kept"""
    P = R.protos[name]['mats']
    for m in mats:
        if m in P: d = P[m]; k = d['c'].mean(1, keepdims=True); P[m] = {**d, 'c': np.clip(k / max(1e-4, np.percentile(k, 80)) * np.asarray(c), 0, 1)}
