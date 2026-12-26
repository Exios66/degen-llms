"""For rooms that live by night: rows of pin spots, visible beams, tubes of light and neon, battens, bent beams, lit bottles, carpets of any pattern, painted boards.

Everything takes the room R first and stands in the walk's axes (classic.py, shapes.py). Light in the air is drawn by `beam`: nested cones of a material with `air` in materials.json, which the bake leaves out.
"""
import shapely as sh
from classic import *
from hall import plan, poly, at3, TAKE, SHINE
from hall import things as _things

WARM, AMBER, CANDLE = (1, .86, .68), (1, .62, .28), (1, .60, .26)
LOOSE = ('glass', 'city_glass', 'brass', 'bronze', 'iron', 'steel', 'glow', 'glow_warm', 'glow_soft', 'glow_lamp', 'lampwood', 'neon', 'crystal', 'milk')      # no place in the lightmap: they shine or mirror
sun = lambda cx, cz, r, a0, a1, n=24: [(cx + r * math.sin(math.radians(a)), cz - r * math.cos(math.radians(a))) for a in np.linspace(a0, a1, n + 1)]      # an arc on the plan, 0 is north, clockwise


def put_all(R, d, dens=20, at_=None, loose=LOOSE, **k):
    for m, g in d.items(): g = join(g) if isinstance(g, list) else g; R.add(m, at(g, *at_) if at_ else g, dens=0 if m in loose else dens, **k)


# ── lamps ──
def pins(R, spots, y, power=22, angle=34, color=WARM, r=.045, blend=.7, trim='bronze', to=None, layer='always'):
    """small spots sunk in a ceiling at y, looking straight down or at `to(x, z)`"""
    can, rim = disc(r, 12).flip(), lathe([(r + .022, 0), (r + .02, -.006), (r + .002, -.005), (r, .02)], 14).flip()
    for q in spots:
        x, z = q[:2]; k = q[2] if len(q) > 2 else 1; R.add('glow_warm', at(can, x, y + .012, z), dens=0); R.add(trim, at(rim, x, y, z), dens=0); R.lamp('spot', layer, at=(x, y - .015, z), power=power * k, angle=angle, blend=blend, radius=.035, color=color, **({} if to is None else dict(to=to(x, z))))


def line(R, a, b, power, color=AMBER, to=(0, -1, 0), wide=.04, every=2.6, layer='always'):
    """a line of light from a to b as a few long area lamps; power is for each metre"""
    a, b = V3(*a), V3(*b); L = float(np.linalg.norm(b - a)); n = max(1, round(L / every)); d = (b - a) / L
    for i in range(n): p = a + (b - a) * (i + .5) / n; flat_ = abs(d[1]) < .7; R.lamp('area', layer, at=tuple(p), to=to, power=power * L / n, size=(L / n * .96, wide) if abs(d[0]) >= abs(d[2]) or not flat_ else (wide, L / n * .96), color=color)


def beam(R, a, b, r0=.05, r1=.55, color=WARM, haze=.10, shells=4, lamp=None, n=20):
    """light seen in smoke from a to b: soft at its edge and gone at its end"""
    a, b = V3(*a), V3(*b); d = b - a; L = np.linalg.norm(d); d = d / L; u = np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(u, d); V = []; T = []; A = []; steps = 8
    for s in range(shells):
        k = (s + 1) / shells; o = len(V)
        for i in range(steps + 1):
            t = i / steps; r = (r0 + (r1 - r0) * t) * k; fade = (1 - t) ** 1.25 * min(1, .35 + t * 5)
            for j in range(n): q = 2 * math.pi * j / n; V.append(a + d * L * t + (u * math.cos(q) + w * math.sin(q)) * r); A.append(haze / shells * fade * (1.35 - .55 * k))
        for i in range(steps):
            for j in range(n): p, q = o + i * n + j, o + i * n + (j + 1) % n; T += [(p, q, q + n), (p, q + n, p + n)]
    V = np.array(V); m = len(V); c = np.repeat([np.asarray(color, float)], m, 0); g = dict(v=V, n=np.repeat([-d], m, 0), uv=np.zeros((m, 2)), c=c, a=np.array(A)[:, None], t=np.array(T, np.int64)); R.air = getattr(R, 'air', []); R.air.append((g, lamp))


def air(R):
    """call at the end of build(R): all beams in one mesh for each group of lamps"""
    from roomkit import merge
    by = {}; [by.setdefault(l, []).append(g) for g, l in getattr(R, 'air', [])]
    for i, (l, gs) in enumerate(by.items()): R.protos[f'air{i}'] = dict(mats={'beam': merge(gs)}, dens=0, atlas=-1, flags=dict(mirror=0, cut=0, fine=1, **({'lamp': l} if l else {})), thing=True, spare=()); R.put(f'air{i}', 0, 0)


def neon(R, paths, c, r=.011, back=None, power=.0, at_=None, lamp=None, closed=False):
    """tubes of light: paths in space; c: colour (linear). The wall behind takes its light from a lamp, if power says so"""
    g = join([tube(p, r, 7, closed, c=c, smooth=80) for p in paths]); g = at(g, *at_) if at_ else g; R.add('neon', g, dens=0, **({'lamp': lamp} if lamp else {}))
    if power: m = g.v.mean(0); w = np.ptp(g.v, 0); R.lamp('area', lamp or 'always', at=tuple(m + (0, 0, .02) if at_ is None else m), to=(0, 0, 1), power=power, size=(max(.1, w[0]), max(.1, w[1])), color=c)


def script(text, size, c, font='yell', r=.010, depth=.012):
    """writing of light: the outline of the letters filled thin, standing on y = 0 round x = 0, looking +z"""
    return letters(text, size, depth, font, bevel=.004, c=c, res=3)


# ── walls ──
def battens(R, b, L, y0, y1, step=.24, w=.07, deep=.075, front='mahogany', c=(.62, .5, .42), ground='enamel', gc=(.030, .024, .022), dens=16, skip=()):
    """upright strips of wood in front of a dark ground, along a wall's basis; skip: [(from, to)] left free"""
    o, U, V, N = b; n = max(1, int(L / step)); s = L / n; free = lambda u: not any(p <= u <= q for p, q in skip)
    R.add(ground, quad(o + V * y0, o + U * L + V * y0, o + U * L + V * y1, o + V * y1, max(1, round(L / 3)), 2, gc), dens=dens * .7); P = lambda u, d, v: o + U * u + N * d + V * v; g = []
    for i in range(n):
        u = s * (i + .5)
        if not free(u): continue
        a, e = u - w / 2, u + w / 2; k = next(SHEET_); f = .012
        for (p, q) in (((a, 0), (a, deep - f)), ((a, deep - f), (a + f, deep)), ((a + f, deep), (e - f, deep)), ((e - f, deep), (e, deep - f)), ((e, deep - f), (e, 0))): g.append(quad(P(*p, y0), P(*q, y0), P(*q, y1), P(*p, y1), 1, 1, c, uv=((y0, p[0] + p[1]), (y0, q[0] + q[1]), (y1, q[0] + q[1]), (y1, p[0] + p[1]))))
    R.add(front, join(g), dens=dens * .55)


def loop(a, h, n=16, sharp=1.0, y=0):
    """the outline of a bent beam: an ellipse 2a wide and h high, its foot at y, from its top round over the left"""
    return [(a * math.copysign(abs(math.sin(t)) ** sharp, math.sin(t)), y + h / 2 + h / 2 * math.copysign(abs(math.cos(t)) ** sharp, math.cos(t))) for t in np.linspace(0, 2 * math.pi, n + 1)]


def litband(R, path, y, h=.62, flare=.5, power=1.1, every=1.25, lamps=True, wood=(1, 1, 1)):
    """a band of thin wood with the light behind it, flaring outwards to its top, ribbed; looks to the left of the way"""
    P = [np.asarray(p, float) for p in path]; curve = lambda v: flare * (.06 + .94 * v ** 1.55); T_ = np.linspace(1, 0, 8); prof = [(curve(v), y + h * v) for v in T_[::2]] + [(curve(0), y)]; G_ = np.random.default_rng(int(abs(y * 100 + len(P)))); L_ = sum(np.hypot(*(b - a)) for a, b in zip(P, P[1:])); each = max(1, round(len(P) * every / max(L_, 1e-3)))
    for a, b in zip(T_, T_[1:]):      # the light sits low behind the wood: bright at the foot, deep amber at the top, each sheet a little of its own
        v = (a + b) / 2; k = .26 + 1.15 * (1 - v) ** 1.7 + .30 * math.exp(-((v - .97) / .06) ** 2); g = sweep([(curve(a), y + h * a), (curve(b), y + h * b)], P, False, smooth=60); cs = []
        for f in g.f:
            q = g.v[list(f)].mean(0); i = int(np.argmin([np.hypot(q[0] - p[0], q[2] - p[1]) for p in P])) // each; m = .84 + .32 * ((i * 7919) % 13) / 12; cs.append((wood[0] * k * m, wood[1] * k ** 1.18 * m, wood[2] * k ** 1.45 * m))
        g.c = cs; R.add('lampwood', g, dens=0)
    R.add('bronze', sweep([(-.10, y + h + .10), (flare + .03, y + h + .07), (flare + .045, y + h + .045), (flare + .03, y + h - .005), (flare - .02, y + h - .01)], P, False, c=(.55, .5, .48)), dens=0); R.add('bronze', sweep([(.06, y + .012), (.10, y - .005), (.10, y - .035), (.06, y - .06), (-.10, y - .06)], P, False, c=(.55, .5, .48)), dens=0); R.add('enamel', sweep([(-.10, y - .06), (-.10, y + h + .10)], P, False, c=(.02, .018, .018)), dens=8)
    s = np.r_[0, np.cumsum([np.hypot(*(b - a)) for a, b in zip(P, P[1:])])]; n = max(1, round(s[-1] / every)); at_ = lambda u: (np.array([np.interp(u, s, [p[k] for p in P]) for k in (0, 1)]), (lambda i: (P[i + 1] - P[i]) / np.hypot(*(P[i + 1] - P[i])))(min(len(P) - 2, max(0, int(np.searchsorted(s, u, 'right')) - 1))))
    for i in range(n + 1):
        p, d = at_(s[-1] * i / n); l = np.array([d[1], -d[0]]); R.add('mahogany', tube([(p[0] + l[0] * (a + .008), yy, p[1] + l[1] * (a + .008)) for a, yy in prof], .013, 5, c=(.45, .36, .3)), dens=0)
        if lamps and i < n: p, d = at_(s[-1] * (i + .5) / n); l = np.array([d[1], -d[0]]); R.lamp('area', at=(p[0] + l[0] * (flare + .10), y + h * .45, p[1] + l[1] * (flare + .10)), to=(l[0] * .8, -.7, l[1] * .8), power=power * s[-1] / n, size=(s[-1] / n * .9, .3) if abs(d[0]) > abs(d[1]) else (.3, s[-1] / n * .9), color=AMBER)


def slab(R, shape, y0, y1, mat='plaster', c=(.05, .045, .045), dens=12, soft=.03):
    """a flat body of any outline hanging between y0 and y1: underside and rounded edge"""
    for p in poly(shape).geoms:
        R.add(mat, mosaic([(p.buffer(-soft), (0, 0), 0, 1.0)], y0, None).flip().tint(c), dens=dens)
        for ring in [shapely.geometry.polygon.orient(p, 1.0).exterior, *shapely.geometry.polygon.orient(p, 1.0).interiors]: R.add(mat, sweep([(0, y1), (0, y0 + soft), (-soft * .3, y0 + soft * .3), (-soft, y0)], [tuple(q) for q in np.array(ring.simplify(.004).coords)[:-1]][::-1], True, smooth=40, c=c), dens=dens)


# ── floors ──
def carpet(R, parts, y=.012, dens=24, mat='carpet_cut', key=None, edge=None):
    """cut pile in any pattern: [(shape, tint)], what comes first lies on top; edge: outline that gets a rim"""
    key = key or f'pile{next(SHEET_)}'; used = None
    for i, (q, t) in enumerate(parts):
        q = q if used is None else q.difference(used); used = q if used is None else used.union(q); R.add(mat, slabs(poly(q), None, None, i, 0, vary=0, y=y, sheet=key).tint(t), dens=dens)
    if edge is not None:
        for p in poly(edge).geoms: R.add(mat, sweep([(0, y), (.006, y * .5), (.006, 0)], [tuple(q) for q in np.array(p.exterior.simplify(.004).coords)[:-1]][::1 if not p.exterior.is_ccw else -1], True, c=parts[-1][1]), dens=0)


def stones(R, shape, mat='marble_black', tile=1.1, vary=.08, seed=1, dens=14, tint=None, **k):
    g = slabs(poly(shape), tile, 0, seed, vary=vary, **k); R.add(mat, g if tint is None else g.tint(tint), dens=dens)


def grout(R, G, c=(.03, .028, .026), mat='marble_black'): [R.add(mat, mosaic([(p, (0, 0), 0, 1.0)], -.002).tint(c), dens=0) for p in poly(G).geoms]


SHEET_ = __import__('shapes').SHEET
D_ = lambda x, z, r, q=24: sh.Point(x, z).buffer(r, quad_segs=q)
ring = lambda x, z, a, b, q=24: D_(x, z, a, q).difference(D_(x, z, b, q))
strip = lambda pts, w: sh.LineString(pts).buffer(w / 2, cap_style='flat')


# ── things ──
def furnish(R, P, take={}, skip=(), lo=(), tint={}, move={}):
    """hall.things with places mended (move: {old name: (dx, dz, dr)} in the thing's own axes) and colours of the walk kept (tint: {new name: (material, f(v))})"""
    P = json.loads(json.dumps(P))
    for p in P['props']:
        d = move.get(p['name'])
        if d: a = math.radians(p['r']); dx, dz = d[:2]; p['at'] = [p['at'][0] + dx * math.cos(a) + dz * math.sin(a), p['at'][1] - dx * math.sin(a) + dz * math.cos(a)]; p['r'] += d[2] if len(d) > 2 else 0
    return _things(R, P, skip, take, lo)


def drape(w, h, folds=9, deep=.09, c=(.3, .01, .02), swing=.0, n=6, gather=None):
    """heavy cloth hanging from y = h to the floor, w wide, looking +z; gather: height at which it is tied to one side"""
    m = folds * 8; V = []; F = []; uv = []; t_ = np.linspace(0, 1, 14); G_ = np.random.default_rng(folds)
    ph = np.cumsum(G_.uniform(.7, 1.3, m + 1)); ph = ph / ph[-1] * folds * 2 * math.pi
    for j, t in enumerate(t_):
        y = h * (1 - t); k = 1.0
        if gather: k = 1 - (1 - .30) * math.exp(-((y - gather) / .55) ** 2) if y > gather else .30 + .28 * min(1, (gather - y) / gather) ** .7
        for i in range(m + 1): u = i / m; x = ((u - 1) * k + 1 - .5) * w if swing > 0 else (u * k - .5) * w if gather else (u - .5) * w; amp = deep * (.55 + .45 * t) * (1.25 - .35 * k); V.append((x, y, amp * math.sin(ph[i]) + amp * .35 * math.sin(ph[i] * 2.3 + t * 1.5))); uv.append((u * w * 1.8, y))
    for j in range(len(t_) - 1):
        for i in range(m): a = j * (m + 1) + i; F.append((a + m + 1, a + m + 2, a + 1, a))
    g = Geo(V, F, [[uv[q] for q in f] for f in F], c, smooth=80); return g.plane((1, 0, 0), (0, 1, 0))
