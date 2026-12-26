"""Egyptian building: battered pylons with roll mouldings and a flared cornice, sunk and painted reliefs, columns of signs, lotus columns, obelisks. Metres, {material: Geo}, fronts towards +z."""
from street import *

LIME, OCHRE, RUST, BLUE, GREEN_, INK = lin(0xdcc79c), lin(0xc08a3a), lin(0x9c4a28), lin(0x2c5a86), lin(0x3f7a62), lin(0x6a4a28)
P_ = sh.Polygon


def _oval(cx, cy, rx, ry, n=5): return sh.affinity.translate(sh.affinity.scale(sh.Point(0, 0).buffer(1, quad_segs=n), rx, ry), cx, cy)
def _way(pts, w): return sh.LineString(pts).buffer(w / 2, quad_segs=2, cap_style='flat', join_style='mitre')


def raised(shape, basis, depth=.012, c=(1, 1, 1)):
    """a flat shape (u right, v up) standing `depth` out of a wall, with its edges"""
    if shape.is_empty: return Geo()
    o, u, v, n = basis[0], basis[1], basis[2], basis[3]; out = []; q = sh.MultiPolygon([p for p in getattr(shape, 'geoms', [shape]) if p.geom_type == 'Polygon' and p.area > 1e-6]); q = q.simplify(.002)
    g = mosaic([(sh.affinity.scale(q, 1, -1, origin=(0, 0)), (0, 0), 0, 1.0)], 0.0, None); g.v = np.array([o + u * x + v * -z + n * depth for x, _, z in g.v]); out.append(g)
    for p in getattr(q, 'geoms', [q]):
        p = sh.geometry.polygon.orient(p)
        for ring in (p.exterior, *p.interiors):
            P = np.array(ring.coords)
            for a, b in zip(P[:-1], P[1:]): A, B = o + u * a[0] + v * a[1], o + u * b[0] + v * b[1]; out.append(Geo([A, B, B + n * depth, A + n * depth], [(0, 1, 2, 3)]))
    return join(out).tint(c)


def _signs():
    """hieroglyphs of our own drawing, each in a box one high, its middle at x = 0"""
    bird = sh.unary_union([P_([(-.36, .16), (-.10, .30), (.10, .56), (.20, .60), (.24, .74), (.16, .84), (.04, .82), (-.02, .66), (-.16, .48), (-.40, .24)]), P_([(.22, .74), (.36, .70), (.22, .68)]), _way([(-.04, .32), (-.02, .06), (.12, .04)], .05), _way([(.05, .36), (.09, .10), (.22, .08)], .05)])
    eye = sh.unary_union([_oval(0, .52, .40, .16).difference(_oval(0, .52, .30, .085)), _oval(0, .52, .10, .09), _way([(-.06, .38), (-.10, .14)], .06), _way([(.10, .38), (.24, .20), (.36, .22)], .05), _way([(-.40, .74), (0, .80), (.40, .72)], .07)])
    ankh = sh.unary_union([_way([(0, .05), (0, .52)], .12), _way([(-.28, .50), (.28, .50)], .11), _oval(0, .75, .17, .23).difference(_oval(0, .75, .085, .13))])
    reed = sh.unary_union([P_([(-.05, .20), (-.16, .56), (-.12, .92), (.06, .97), (.14, .70), (.05, .20)]), _way([(0, .04), (0, .26)], .06)])
    water = sh.unary_union([_way([(-.42 + .12 * i, y + (.07 if i % 2 else 0)) for i in range(8)], .055) for y in (.24, .46, .68)])
    sun = _oval(0, .5, .30, .30, 7).difference(_oval(0, .5, .20, .20)).union(_oval(0, .5, .08, .08)); bread = P_([(.34 * math.cos(t), .28 + .40 * math.sin(t)) for t in np.linspace(0, math.pi, 9)]); mouth = _oval(0, .5, .42, .15).difference(_oval(0, .5, .30, .06))
    snake = _way([(-.42, .34), (-.26, .28), (-.12, .42), (.04, .30), (.18, .32), (.22, .62), (.36, .66)], .09); leg = sh.unary_union([_way([(-.08, .92), (-.04, .14)], .16), _way([(-.10, .12), (.26, .12)], .13)]); door = sh.box(-.34, .30, .34, .42).union(sh.box(-.34, .58, .34, .70)); throne = P_([(-.26, .08), (.28, .08), (.28, .46), (.02, .46), (.02, .54), (-.12, .54), (-.12, .92), (-.26, .92)])
    beetle = sh.unary_union([_oval(0, .44, .20, .26), _oval(0, .76, .13, .09), *[_way([(s * .16, .44 + k * .14), (s * .36, .52 + k * .22)], .045) for s in (-1, 1) for k in (-1, 0, 1)]]); cup = P_([(-.40, .58), (.40, .58), (.30, .36), (-.30, .36)]); arm = sh.unary_union([_way([(-.42, .56), (.30, .56)], .12), P_([(.28, .48), (.42, .52), (.42, .62), (.28, .64)])])
    return [bird, eye, ankh, reed, water, sun, bread, mouth, snake, leg, door, throne, beetle, cup, arm]


SIGNS = _signs(); BIG = (0, 1, 2, 3, 9, 11, 12)


def writing(basis, u0, v0, u1, v1, seed=1, col=.30, depth=.010, inks=(INK, INK, INK, RUST, BLUE), rules=True, sparse=0.0):
    """columns of signs between thin rules"""
    g = np.random.default_rng(seed); w = u1 - u0; n = max(1, round(w / col)); cw = w / n; by = {}
    if rules: by.setdefault(INK, []).append(sh.unary_union([sh.box(u0 + cw * i - .006, v0, u0 + cw * i + .006, v1) for i in range(n + 1)]))
    for i in range(n):
        y = v1 - .03
        while y > v0 + cw * .6:
            tall = g.random() < .5; k = SIGNS[BIG[int(g.integers(len(BIG)))]] if tall else SIGNS[int(g.integers(len(SIGNS)))]; h = cw * (.86 if tall else .62)
            if y - h < v0 + .02: break
            if g.random() >= sparse: by.setdefault(inks[int(g.integers(len(inks)))], []).append(sh.affinity.translate(sh.affinity.scale(k, h * (-1 if g.random() < .0 else 1) * .92, h, origin=(0, 0)), u0 + cw * (i + .5), y - h))
            y -= h + cw * .10
    return join([raised(sh.MultiPolygon([p for s in q for p in getattr(s, 'geoms', [s])]) if len(q) > 1 else q[0], basis, depth, c) for c, q in by.items()])


def figure(kind='king', skin=RUST):
    """a figure in the old manner, legs and face aside, shoulders to the front, two high, walking to +x -> [(shape, tint)]"""
    o = []; body = sh.unary_union([P_([(-.13, 1.18), (.13, 1.18), (.27, 1.60), (.05, 1.66), (-.05, 1.66), (-.27, 1.60)]), _way([(0, 1.62), (.0, 1.74)], .10), _way([(-.05, .72), (-.20, .40), (-.24, .06)], .105), _way([(.06, .72), (.17, .40), (.18, .06)], .105), P_([(-.29, 0), (-.29, .07), (-.10, .055), (-.06, 0)]), P_([(.13, 0), (.13, .07), (.32, .055), (.37, 0)])])
    head = P_([(-.10, 1.72), (.07, 1.70), (.10, 1.76), (.15, 1.80), (.11, 1.85), (.12, 1.93), (-.10, 1.94)]); o.append((body, skin)); kilt = P_([(-.15, 1.20), (.14, 1.20), (.23, .74), (.30, .70), (-.17, .66)]); o.append((kilt, lin(0xe6dcc4))); o.append((_way([(-.15, 1.19), (.145, 1.19)], .05), OCHRE)); o.append((_way([(.10, 1.17), (.16, .74)], .06), BLUE)); o.append((P_([(.30 * math.cos(t) * .66, 1.66 + .15 * math.sin(t)) for t in np.linspace(math.pi, 2 * math.pi, 9)]), OCHRE))
    front = [(.24, 1.57), (.40, 1.34), (.60, 1.42)] if kind != 'king' else [(.24, 1.57), (.42, 1.40), (.58, 1.40)]; o.append((sh.unary_union([_way(front, .075), _way([(-.24, 1.57), (-.30, 1.24), (-.27, .98)], .075)]), skin))
    if kind == 'king': o += [(head, skin), (P_([(-.11, 1.78), (.02, 1.82), (.11, 1.92), (.10, 1.99), (.03, 2.02), (.02, 2.26), (-.07, 2.32), (-.12, 2.05), (-.17, 1.92)]), lin(0xe9dfc4)), (_way([(.57, .05), (.57, 1.98)], .035), OCHRE), (_way([(.57, 1.94), (.68, 1.98)], .06), OCHRE)]
    elif kind == 'jackal': o += [(P_([(-.10, 1.72), (.05, 1.72), (.10, 1.80), (.27, 1.80), (.28, 1.85), (.13, 1.93), (.06, 1.97), (.03, 2.18), (-.03, 1.99), (-.07, 2.17), (-.11, 1.95), (-.20, 1.76), (-.22, 1.52), (-.12, 1.52)]), INK), (sh.affinity.translate(sh.affinity.scale(SIGNS[2], .30, .34, origin=(0, 0)), .63, 1.24), OCHRE)]
    elif kind == 'falcon': o += [(P_([(-.10, 1.72), (.06, 1.72), (.10, 1.80), (.17, 1.79), (.13, 1.90), (.02, 1.98), (-.10, 1.95), (-.21, 1.74), (-.22, 1.50), (-.12, 1.50)]), GREEN_), (_oval(-.01, 2.12, .13, .13), RUST), (_way([(.57, .05), (.57, 1.98)], .03), OCHRE)]
    else: o += [(head, skin), (P_([(-.11, 1.94), (.12, 1.94), (.10, 1.86), (-.02, 1.84), (-.04, 1.62), (-.18, 1.40), (-.20, 1.70)]), INK), (_way([(-.10, 1.90), (.12, 1.90)], .035), OCHRE), (_oval(0, 2.10, .12, .12), RUST), (_way([(-.16, 2.00), (-.14, 2.20)], .03), OCHRE), (_way([(.16, 2.00), (.14, 2.20)], .03), OCHRE), (sh.box(.56, 1.40, .74, 1.48), OCHRE)]
    return o


def scene(basis, u, v, h, kind='king', turn=1, depth=.014, skin=RUST, tone=1.0):
    """a figure on a wall, its feet at u, v; turn -1 looks the other way"""
    k = h / 2; return join([raised(sh.affinity.translate(sh.affinity.scale(s, k * turn, k, origin=(0, 0)), u, v), basis, depth + .0015 * i, tuple(np.multiply(c, tone))) for i, (s, c) in enumerate(figure(kind, skin))])


def winged(basis, u, v, w, c=(OCHRE, BLUE, RUST), depth=.03):
    """the winged sun over a door"""
    o = [raised(_oval(u, v, w * .055, w * .055, 8), basis, depth * 1.4, c[2])]
    for i, (a, b, d) in enumerate(((.50, .052, c[0]), (.40, .010, c[1]), (.30, -.030, c[0]))):
        for s in (-1, 1): o.append(raised(P_([(u + s * w * x, v + w * y) for x, y in ((.06, b + .012), (a * .7, b + .020), (a, b + .002), (a * .92, b - .020), (a * .55, b - .028), (.06, b - .024))][::s]), basis, depth, d))
    for s in (-1, 1): o.append(raised(_way([(u + s * w * .05, v - w * .03), (u + s * w * .085, v - w * .045), (u + s * w * .085, v + w * .035), (u + s * w * .105, v + w * .05)], w * .014), basis, depth * 1.2, c[0]))
    return join(o)


def cavetto(path, y, k=1.0, closed=True, c=LIME, ribs=True, basis=PLAN):
    """roll and flared cornice with painted leaves, 0.62 k high, out .34 k -> Geo"""
    prof = [(-.6 * k, y + .62 * k), (.34 * k, y + .61 * k), (.34 * k, y + .50 * k), *quarter(.33 * k, y + .49 * k, .02 * k, y + .13 * k, 6, True), (.0, y + .125 * k), *[(.055 * k * math.sin(t) + .0, y + .065 * k + .06 * k * math.cos(t)) for t in np.linspace(.2, math.pi - .2, 6)], (0, y)]; g = sweep(prof, path, closed, basis, c=c, smooth=50); out = [g]
    if ribs:
        P = np.array(list(path) + ([path[0]] if closed else [])); 
        for a, b in zip(P[:-1], P[1:]):
            d = b - a; L = np.linalg.norm(d); d = d / L; n = np.array([d[1], -d[0]]) if closed else np.array([d[1], -d[0]]); m = max(1, int(L / (.17 * k)))
            if sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(1, len(P))) < 0: n = -n
            for i in range(m):
                s = L * (i + .5) / m; q = [(x, z) for x, z in quarter(.325 * k, y + .485 * k, .025 * k, y + .15 * k, 4, True)]; w = .052 * k; col = (BLUE, RUST, GREEN_)[i % 3]; vs = []
                for x, z in q: e = x + .008; r = a + d * s; vs += [(r[0] - d[0] * w + n[0] * e, z, r[1] - d[1] * w + n[1] * e), (r[0] + d[0] * w + n[0] * e, z, r[1] + d[1] * w + n[1] * e)]
                f = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(len(q) - 1)]; e1 = np.subtract(vs[1], vs[0]); e2 = np.subtract(vs[3], vs[1]); up = np.cross(e1, e2); f = f if np.dot(up, (n[0], .3, n[1])) > 0 else [t[::-1] for t in f]; out.append(Geo(vs, f, c=col))
    return join(out)


def tower(w, d, h, s=.10, c=LIME, seed=1, course=.52, k=1.0, foot=True, mat='sandstone'):
    """one half of a pylon, middle at 0: walls lean in by s for each metre, laid in courses, a roll at every corner, cornice -> {material: Geo}, front(u0, v0) basis"""
    o = {}; g = np.random.default_rng(seed); r = lambda y: rect(-w / 2 + s * y, -d / 2 + s * y, w / 2 - s * y, d / 2 - s * y); n = max(1, round(h / course)); ch = h / n; j = .006
    for i in range(n):
        y0, y1 = i * ch, (i + 1) * ch; t = 1 + .10 * (g.random() - .5)
        for side in range(4):
            a, b = r(y0), r(y1); A0, A1, B0, B1 = np.array(a[side]), np.array(a[(side + 1) % 4]), np.array(b[side]), np.array(b[(side + 1) % 4]); L = np.linalg.norm(A1 - A0); m = max(1, round(L / 1.15)); cuts = [0] + sorted(np.clip([(q + (.5 if i % 2 else 0) + .16 * (g.random() - .5)) / m for q in range(0 if i % 2 else 1, m)], .04, .96)) + [1]
            for p, q in zip(cuts[:-1], cuts[1:]):
                tt = t * (1 + .13 * (g.random() - .5)); e = j / L; f = lambda P0, P1, x, y: (P0[0] + (P1[0] - P0[0]) * x, y, P0[1] + (P1[1] - P0[1]) * x); vs = [f(A0, A1, p + e, y0 + j), f(A0, A1, q - e, y0 + j), f(B0, B1, q - e, y1 - j), f(B0, B1, p + e, y1 - j)]; nn = np.cross(np.subtract(vs[1], vs[0]), np.subtract(vs[3], vs[0])); mid = np.mean(vs, 0) * (1, 0, 1); q4 = (0, 1, 2, 3) if np.dot(nn, mid) > 0 else (3, 2, 1, 0); put(o, mat, Geo(vs, [q4], c=tuple(np.multiply(c, tt))))
    base = [np.multiply(c, .42)]; bed = [(p, q) for p, q in zip(r(.0), r(h))]; vs = [(p[0] * .998, 0, p[1] * .998) for p, _ in bed] + [(q[0] * .998, h, q[1] * .998) for _, q in bed]; fs = []
    for i in range(4): a = (i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i); nn = np.cross(np.subtract(vs[a[1]], vs[a[0]]), np.subtract(vs[a[3]], vs[a[0]])); fs.append(a if np.dot(nn, np.mean([vs[x] for x in a], 0) * (1, 0, 1)) > 0 else a[::-1])
    put(o, 'stucco', Geo(vs, fs, c=tuple(base[0])))
    for p, q in bed: put(o, mat, tube([(p[0], 0, p[1]), (q[0], h, q[1])], .062 * k, 8, c=c))
    put(o, mat, cavetto(r(h), h, k, c=c), quad(*[(x, h + .60 * k, z) for x, z in [(-w / 2, d / 2), (w / 2, d / 2), (w / 2, -d / 2), (-w / 2, -d / 2)]], c_=c))
    if foot: put(o, 'granite', sweep([(-.05, .34), (.055, .33), (.075, .31), (.075, 0)], rect(-w / 2, -d / 2, w / 2, d / 2), True, c=(.62, .58, .55)))
    return flat(o)


def leaning(w, d, s, side=0):
    """basis on a leaning side of a tower: u from its left foot, v up the slope; 0 front (+z), 1 right (+x), 2 back, 3 left"""
    c, n = math.cos(math.atan(s)), math.sin(math.atan(s)); half, dep = (w / 2, d / 2) if side % 2 == 0 else (d / 2, w / 2); t = side * math.pi / 2; R_ = lambda x, y, z: V3(x * math.cos(t) + z * math.sin(t), y, -x * math.sin(t) + z * math.cos(t)); return (R_(-half, 0, dep), R_(1, 0, 0), R_(0, c, -n), R_(0, n, c))


def lotus(h, r, c=LIME, seed=1, paint=True):
    """a column like bundled papyrus, with a bell of leaves"""
    o = {}; H = h - r * 2.3; put(o, 'granite', lathe([(r * 1.45, 0), (r * 1.45, r * .30), (r * 1.35, r * .38), (0, r * .38)], 28, (.8, .76, .72))); shaft = lathe([(r * .80, r * .38), (r * .98, r * 1.1), (r, r * 2.0), (r * .86, H)], 32, c, 60, rib=(8, .10)); put(o, 'sandstone', shaft)
    for i in range(5): y = H - r * .10 - i * r * .19; put(o, 'sandstone', at(lathe([(r * .84, -.075 * r), (r * .93, -.05 * r), (r * .93, .05 * r), (r * .84, .075 * r)], 28, (BLUE, OCHRE, RUST, OCHRE, BLUE)[i] if paint else c), 0, y, 0))
    bell = [(r * .86, H), (r * .92, H + r * .35), (r * 1.05, H + r * .85), (r * 1.36, H + r * 1.32), (r * 1.62, H + r * 1.52), (r * 1.60, H + r * 1.60), (0, H + r * 1.60)]; put(o, 'sandstone', lathe(bell, 40, c, 60))
    if paint:
        for i in range(16):
            a = i * 22.5; big = i % 2 == 0; col = GREEN_ if big else BLUE; vs = []; top = 1.0 if big else .72
            for t in np.linspace(0, 1, 7): y = H + r * 1.45 * t * top; rr = float(np.interp(y, [q[1] for q in bell[:5]], [q[0] for q in bell[:5]])) + .008; w = .20 * r * (1 - .92 * t ** 2.2) * (1.15 if big else .8); vs += [(-w, y, rr), (w, y, rr)]
            put(o, 'sandstone', Geo(vs, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(6)], c=col).turn(a))
    put(o, 'sandstone', box(-r * .8, H + r * 1.58, -r * .8, r * .8, h, r * .8, .01, c=c)); return flat(o)


def obelisk(h=6.6, w=.92, c=lin(0xe2cfa8), gold=True, seed=5, text=None, steps=3, mat='sandstone'):
    """a needle of one stone with writing down its sides and a gilded point, on steps"""
    o = {}; y = 0
    for i in range(steps): e = w * (1.15 - .22 * i) ; hh = .20 if i < steps - 1 else .50; put(o, mat if i else 'granite', block(2 * e, hh, 2 * e, 0, y, 0, .015, c=c if i else (.8, .76, .72))); y += hh
    H = h - y - w * .95; t = .70; s = w * (1 - t) / 2 / H; put(o, mat, Geo([(x * w / 2, y, z * w / 2) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))] + [(x * w * t / 2, y + H, z * w * t / 2) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], c=c).smooth(0))
    put(o, 'goldleaf' if gold else mat, Geo([(x * w * t / 2, y + H, z * w * t / 2) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))] + [(0, h, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], c=c if not gold else (1, 1, 1)).smooth(0))
    for side in range(4):
        b = leaning(w, w, s, side); b = (b[0] + V3(0, y, 0), *b[1:]); u = w / 2
        if text and side == 0:
            n = len(text); size = min(w * .50, H * .80 / n / 1.25); put(o, 'bronze', *[_onto(letters(ch, size, .02, 'marc', res=3), b, u, H * .90 - size * 1.32 * (i + 1)) for i, ch in enumerate(text)])
            put(o, mat, writing(b, u - w * .22, .12, u + w * .22, H * .90 - size * 1.32 * n - .12, seed, w * .44, .008))
        else: put(o, mat, writing(b, u - w * .22, .15, u + w * .22, H - .15, seed + side, w * .44, .008))
        f = leaning(2 * w * (1.15 - .22 * (steps - 1)), 2 * w * (1.15 - .22 * (steps - 1)), 0, side); e = w * (1.15 - .22 * (steps - 1)); f = (f[0] + V3(0, y - .5, 0), *f[1:])
        for i in range(max(2, int(2 * e / .36))): m = max(2, int(2 * e / .36)); q = SIGNS[(i * 5 + side * 3) % len(SIGNS)]; put(o, mat, raised(sh.affinity.translate(sh.affinity.scale(q, .30, .30, origin=(0, 0)), 2 * e * (i + .5) / m, .10), f, .008, INK))
    return flat(o)


def _onto(g, b, u, v): g = g.copy(); g.v = np.array([b[0] + b[1] * (u + x) + b[2] * (v + y) + b[3] * z for x, y, z in g.v]); return g


def pylon(gap=2.0, w=2.6, d=1.5, h=5.2, door=3.5, s=.09, name=None, seed=1, kinds=('king', 'falcon'), k=.8):
    """the gate of a temple: two towers with painted reliefs, a lower door between them with a winged sun, warm light inside -> {material: Geo}"""
    o = {}; a = gap / 2 + w / 2
    for i, sgn in enumerate((-1, 1)):
        for m, g in tower(w, d, h, s, seed=seed + i, k=k).items(): put(o, m, at(g, sgn * a, 0, 0))
        b = leaning(w, d, s, 0); m = {}; put(m, 'sandstone', scene(b, w / 2 + sgn * .10, .62, min(h * .52, w * 1.25), kinds[i % len(kinds)], -sgn), writing(b, .52 + .0, .62 + min(h * .52, w * 1.25) * 1.18, w - .52, h * .93, seed + 7 + i, .27)); [put(m, 'sandstone', raised(sh.box(.12, y, w - .12, y + .05), b, .010, c)) for y, c in ((.50, OCHRE), (.42, BLUE))]
        for side in (1, 3): f = leaning(w, d, s, side); put(m, 'sandstone', scene(f, d / 2, .62, min(h * .46, d * 1.4), ('jackal', 'queen')[(i + side) // 2 % 2], 1 if (side == 1) else -1), writing(f, .36, .62 + min(h * .46, d * 1.4) * 1.2, d - .36, h * .92, seed + 20 + i + side, .25), *[raised(sh.box(.1, y, d - .1, y + .05), f, .010, c) for y, c in ((.50, OCHRE), (.42, BLUE))])
        for q, g in m.items(): put(o, q, *[at(x, sgn * a, 0, 0) for x in g])
    z = d / 2 - .22; x = gap / 2 + .12; put(o, 'sandstone', box(-x - .3, door, -d / 2 + .25, x + .3, door + .62, z, .01, c=LIME), at(cavetto(rect(-x - .12, -d / 2 + .3, x + .12, z), door + .62, .72), 0, 0, 0)); f = wall(-x, door, z + .001, 0); put(o, 'sandstone', winged(f, x, .30, gap * .96) if not name else Geo())
    for sgn in (-1, 1): put(o, 'sandstone', box(sgn * (gap / 2 + .04) - .20, 0, -d / 2 + .3, sgn * (gap / 2 + .04) + .20, door, z - .02, .01, 'b', LIME)); j = wall(sgn * (gap / 2 + .04) - .20, 0, z - .019, 0); put(o, 'sandstone', writing(j, .06, .5, .34, door - .15, seed + 40 + sgn, .28))
    if name: g = letters(name, .34, .05, 'marc', spacing=1.18, res=3); o['glow_sign'] = [at(g, 0, door + .15, z + .02)]
    return flat(o)


def enclosure(L, h=2.6, t=.7, s=.07, seed=3, c=LIME, text=True, both=False):
    """a leaning temple wall L long with a cornice, from x = 0; a frieze of signs along its front"""
    o = {m: at(g, L / 2, 0, 0) for m, g in tower(L, t, h, s, c, seed, .5, .55).items()}; o = {m: [g] for m, g in o.items()}; b = leaning(L, t, s, 0)
    b = (b[0] + V3(L / 2, 0, 0), *b[1:])
    if text: put(o, 'sandstone', *[raised(sh.box(.2, y, L - .2, y + .035), b, .010, x) for y, x in ((h * .60, BLUE), (h * .60 + .60, BLUE))]); n = int((L - .6) / .52); put(o, 'sandstone', *[raised(sh.affinity.translate(sh.affinity.scale(SIGNS[(i * 7 + seed) % len(SIGNS)], .46, .46, origin=(0, 0)), .3 + (L - .6) * (i + .5) / n, h * .60 + .09), b, .012, (INK, RUST, BLUE)[i % 3]) for i in range(n)])
    return flat(o)
