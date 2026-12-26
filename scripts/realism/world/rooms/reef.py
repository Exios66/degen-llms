"""A reef behind glass: corals, sponges, anemones and fish in a long basin."""
from classic import *

CORAL = [lin(c) for c in (0xe8743c, 0xd8447a, 0xf0b43a, 0x8a4ab0, 0xe85a50, 0x5ab0a0, 0xd88ab8, 0xc8d050, 0x7a5ac8, 0xf08a5a)]


def branch(g, h, seed, c, n=6):
    """staghorn: arms that fork upwards"""
    out = []
    def arm(p, d, r, L, k):
        q = p + d * L; m = (p + q) / 2 + g.normal(size=3) * L * .06; out.append(tube([p, m, q], [r, r * .86, r * .72], 4, c=tuple(np.multiply(c, .8 + .5 * (1 - k / 4))))); 
        if k:
            for _ in range(2 + (g.random() < .35)): e = d + g.normal(size=3) * .55; e[1] = abs(e[1]) * .7 + .35; arm(q, e / np.linalg.norm(e), r * .72, L * (.66 + .2 * g.random()), k - 1)
    for _ in range(n): d = g.normal(size=3) * .6; d[1] = .9; arm(np.zeros(3), d / np.linalg.norm(d), h * .055, h * .34, 2)
    return join(out)


def knob(g, r, c, rough=.16, squash=.75, n=8):
    """brain coral, sponge or stone: a ball gone out of shape"""
    v = []; f = []; m = n; a = g.normal(size=(6, 3)) * 2.2; ph = g.random(6) * 6
    for j in range(m + 1):
        for i in range(2 * m): t = math.pi * j / m; p = 2 * math.pi * i / (2 * m); d = np.array([math.sin(t) * math.cos(p), math.cos(t), math.sin(t) * math.sin(p)]); k = 1 + rough * np.sin(a @ d * 1.6 + ph).sum() / 3 + .035 * math.sin(p * 9 + 4 * math.sin(t * 5)); v.append(d * r * k * (1, squash, 1))
    for j in range(m):
        for i in range(2 * m): q = (i + 1) % (2 * m); f.append((j * 2 * m + i, j * 2 * m + q, (j + 1) * 2 * m + q, (j + 1) * 2 * m + i))
    g_ = Geo(v, f, c=c, smooth=80); n_ = np.cross(g_.v[f[m * m][1]] - g_.v[f[m * m][0]], g_.v[f[m * m][2]] - g_.v[f[m * m][0]]); return g_ if n_ @ g_.v[f[m * m][0]] > 0 else g_.flip()


def fan(g, h, c):
    """a sea fan, flat, of fine ribs"""
    out = []
    for i in range(11):
        a = math.radians(-62 + 124 * i / 10); L = h * (.72 + .28 * math.cos(a * 1.2)) * (.9 + .15 * g.random()); p = [(math.sin(a * (.35 + .65 * t)) * L * t, math.cos(a * (.35 + .65 * t)) * L * t, .02 * math.sin(6 * t + i)) for t in np.linspace(0, 1, 6)]; out.append(tube(p, [h * .016, h * .013, h * .011, h * .009, h * .007, h * .004], 4, c=c))
    for k in range(5): R = h * (.30 + .13 * k); out.append(tube([(math.sin(a) * R * .92, math.cos(a) * R * .92, .02 * math.sin(a * 5)) for a in np.linspace(-.95, .95, 9)], h * .005, 3, c=c))
    return join(out)


def muted(g, k):
    """colours as they are under two metres of water"""
    g.c = [tuple(np.multiply(np.array(c) * k + (1 - k) * .33 * sum(c), (.72, .92, 1.0))) for c in g.c]; return g


def tubes(g, h, c): return join([at(lathe([(.030 * h, 0), (.045 * h, .3 * k * h), (.062 * h, .7 * k * h), (.070 * h, k * h), (.052 * h, k * h), (.040 * h, .8 * k * h)], 8, c), x * h, 0, z * h) for k, x, z in ((1, 0, 0), (.7, .12, .04), (.82, -.11, .05), (.5, .05, .13), (.6, -.05, -.12))])


def fish(L, c, c2, tall=.42, stripes=0):
    """swims towards +x"""
    n = 9; m = 6; v = []; col = []; f = []; prof = lambda t: tall * L * .5 * (math.sin(math.pi * min(1, t * 1.06) ** .62) ** .8 * (1 - .25 * t) + .05)
    for j in range(n + 1):
        t = j / n
        for i in range(m): a = 2 * math.pi * i / m; r = prof(t); v.append((L * (.5 - t * .82), r * math.cos(a), r * .34 * math.sin(a)))
    for j in range(n):
        for i in range(m): q = (i + 1) % m; f.append((j * m + i, j * m + q, (j + 1) * m + q, (j + 1) * m + i)); col.append(c2 if stripes and (j * stripes // n) % 2 else (c if i not in (2, 3) else tuple(np.multiply(c, 1.25))))
    b = Geo(v, f, c=col, smooth=80).flip(); t = -L * .32; fin = [((t, -.02 * L, 0), (t - .20 * L, -.20 * L, 0), (t - .14 * L, 0, 0), (t - .20 * L, .20 * L, 0), (t, .02 * L, 0)), ((.18 * L, tall * L * .42, 0), (-.02 * L, tall * L * .72, 0), (-.24 * L, tall * L * .5, 0), (-.22 * L, tall * L * .22, 0)), ((.05 * L, -tall * L * .40, 0), (-.10 * L, -tall * L * .66, 0), (-.22 * L, -tall * L * .30, 0))]
    out = [b]
    for p in fin: q = Geo(p, [tuple(range(len(p)))], c=c2); out += [q, q.copy().flip()]
    return join(out)


def reef(R, x, z, w, d, y0, top, seed=4):
    """plinth to y0, glass to `top`, a head of carved plaster; the fish hang still as in a photograph"""
    g = np.random.default_rng(seed); x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2; add = lambda m, q, dens=26, **k: R.add(m, q, dens=dens, **k)
    add('marble_black', at(sweep([(.0, y0), (.04, y0 - .01), (.05, y0 - .03), (.05, y0 - .06), (0, y0 - .09), (0, .16), (.03, .14), (.03, 0)], rect(-w / 2, -d / 2, w / 2, d / 2), True), x, 0, z)); ring = rect(-w / 2, -d / 2, w / 2, d / 2); up = lambda prof: at(sweep(prof, ring, True, c=WHITE), x, 0, z); cv = lambda band, prof: add('carved', at(carve(band, prof, ring, True), x, 0, z), 30, cut=1)
    add('plaster', up([(-.35, 4.06), (.24, 4.04), (.26, 4.02), (.26, 3.97), *quarter(.24, 3.955, .15, 3.87, 4, True), (.145, 3.855)]), cut=1); cv('eggs', [(.145, 3.855), (.14, 3.82), (.11, 3.79), (.08, 3.78)]); add('plaster', up([(.08, 3.78), (.055, 3.77), (.05, 3.74), (.05, 3.02), (.065, 3.01), (.07, 2.98), (.05, 2.97)]), cut=1); cv('leaves', [(.05, 2.97), (.06, 2.93), (.05, 2.89), (.035, 2.875)]); add('bronze', up([(.035, 2.875), (.04, 2.86), (.04, top + .01), (.03, top), (-.06, top)]).tint((.3, .3, .3)), 12); add('plaster', floor(x0 - .2, z0 - .2, x1 + .2, z1 + .2, 4.05), 4)
    add('plaster', panel((V3(x, 0, z1 + .051), V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)), -w / 2 + .2, 3.10, w / 2 - .2, 3.68, k=.6), cut=1)
    for sx in (x0, x1): add('bronze', box(sx - .025, y0, z1 - .05, sx + .025, top, z1, .004), 12)
    for i in range(1, 4): add('bronze', box(x0 + w * i / 4 - .012, y0, z1 - .03, x0 + w * i / 4 + .012, top, z1 - .002, .003), 12)
    add('glass', quad((x0, y0, z1 - .004), (x1, y0, z1 - .004), (x1, top, z1 - .004), (x0, top, z1 - .004)), 0); [add('glass', quad(*q), 0) for q in (((x1, y0, z1), (x1, y0, z0), (x1, top, z0), (x1, top, z1)), ((x0, y0, z0), (x0, y0, z1), (x0, top, z1), (x0, top, z0)))]
    add('tank_back', Geo([(x0, y0, z0 + .02), (x1, y0, z0 + .02), (x1, top, z0 + .02), (x0, top, z0 + .02)], [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]]), 0); add('bronze', quad((x1, .0, z0), (x0, .0, z0), (x0, top, z0), (x1, top, z0)), 4)
    bed = []; n = 44; h = lambda u: y0 + .10 + .16 * abs(math.sin(u * 2.1 + 1)) + .10 * math.sin(u * 5.3)
    for i in range(n): a, b = x0 + w * i / n, x0 + w * (i + 1) / n; ha, hb = h(a - x0), h(b - x0); bed += [quad((a, y0 + .05, z1 - .02), (b, y0 + .05, z1 - .02), (b, (hb + y0) / 2 + .02, z), (a, (ha + y0) / 2 + .02, z)), quad((a, (ha + y0) / 2 + .02, z), (b, (hb + y0) / 2 + .02, z), (b, hb + .15, z0 + .03), (a, ha + .15, z0 + .03))]
    add('sandstone', join(bed), 14, tint=lin(0xf4dcb0)); kinds = []
    for i in range(30):
        u = w * (i + .5 + g.uniform(-.3, .3)) / 30; back = g.random() < .5; zz = z0 + (.2 if back else .46) + g.random() * .12; yy = h(u) - (0.0 if back else .10); c = CORAL[int(g.integers(len(CORAL)))]; big = (.75 if back else .40) * g.uniform(.7, 1.25); k = i % 5
        q = [lambda: branch(g, big, i, c), lambda: knob(g, big * .34, c, .10, .8).move(0, big * .15, 0), lambda: fan(g, big * 1.1, c).turn(g.uniform(-25, 25)), lambda: tubes(g, big * .9, c), lambda: join([knob(g, big * .26, tuple(np.multiply(c, .55)), .35, .7, 10).move(0, big * .08, 0), branch(g, big * .55, i, CORAL[(i + 4) % 10], 4).move(0, big * .2, 0)])][k](); kinds.append(at(q, x0 + u, yy, zz))
    for i in range(16): u = w * g.random(); kinds.append(at(knob(g, g.uniform(.10, .26), lin(0x6a5a58), .4, .6, 8), x0 + u, h(u) - .08, z0 + g.uniform(.15, .6)))
    dull = lambda q: muted(q, .7); add('paint', dull(join(kinds[::2])), 14); add('paint', dull(join(kinds[1::2])), 14, fine=1); school = []
    kinds_ = [((.12, lin(0xf08a1c), lin(0xf8f4ea), .46, 6), 9), ((.18, lin(0xf4d02c), lin(0xf0b010), .56, 0), 10), ((.20, lin(0x1c58c8), lin(0xf0c020), .50, 0), 9), ((.10, lin(0x30b8d8), lin(0x2050a0), .36, 0), 22), ((.24, lin(0xf2ece0), lin(0x1a1a20), .74, 5), 5), ((.34, lin(0x7a8a4a), lin(0xc8a050), .40, 0), 2)]
    for (L, c, c2, t, s), n in kinds_:
        f = fish(L, c, c2, t, s); cx, cy = g.uniform(x0 + 1, x1 - 1), g.uniform(y0 + .8, top - .35)
        for k in range(n): sp = 1.1 if n > 4 else 3; school.append(at(f.copy().scale(g.uniform(.85, 1.15)), float(np.clip(cx + g.normal() * sp, x0 + .3, x1 - .3)), float(np.clip(cy + g.normal() * .28, y0 + .55, top - .12)), z0 + g.uniform(.25, .62), g.choice([0, 180]) + g.uniform(-28, 28)))
    add('paint', muted(join(school[::2]), .85), 9); add('paint', muted(join(school[1::2]), .85), 9, fine=1)
    R.lamp('area', at=(x, top - .02, z), power=3.0, size=(w - .4, .4), color=(.55, .95, 1)); R.lamp('area', at=(x, (y0 + top) / 2, z1 + .06), to=(0, -.1, 1), power=1.6, size=(w - .6, 1.4), color=(.25, .72, 1))
