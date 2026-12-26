"""Beaches, pools and their gardens: sand that lies in drifts, rocks, walks of concrete, the wave wall, garden walls with gables, a stage, lamps, a slide, huts, signs. Same rules as classic.py and street.py: metres, the walk's axes, {material: Geo}."""
from street import *

WHITE_ = (.80, .79, .75); RED_ = lin(0xa5141c); NAVY = lin(0x14288c); BLACK_ = (.022, .022, .024); LIME = lin(0xe2d6ae); ROCK = (1.02, .70, .45); ALU = (.62, .64, .66); CREAM_ = lin(0xe8dfc6); TEAK = lin(0x8a5a34); GOLDEN = (1, .74, .44)


# ── noise in space ──
def _hash(i, j, k, s): n = (i * 374761393 + j * 668265263 + k * 1440662683 + s * 982451653) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1


def noise3(p, seed=0):
    p = np.asarray(p, float); f = np.floor(p).astype(np.int64); u = p - f; u = u * u * (3 - 2 * u); out = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): out = out + _hash(f[..., 0] + a, f[..., 1] + b, f[..., 2] + c, seed) * np.where(a, u[..., 0], 1 - u[..., 0]) * np.where(b, u[..., 1], 1 - u[..., 1]) * np.where(c, u[..., 2], 1 - u[..., 2])
    return out


def fbm(p, octaves=4, seed=0, gain=.5): p = np.asarray(p, float); return sum(noise3(p * 2.03 ** o + 17.3 * o, seed + o) * gain ** o for o in range(octaves))
def flat_noise(x, z, size, octaves=3, seed=0): return fbm(np.stack([np.asarray(x) / size, np.zeros_like(x), np.asarray(z) / size], -1), octaves, seed)


# ── rock ──
def ball(n=2):
    """a ball of triangles, radius 1"""
    t = (1 + 5 ** .5) / 2; v = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]; v = [np.array(p) / np.linalg.norm(p) for p in v]
    f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(n):
        m = {}; g = []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in m: p = v[a] + v[b]; v.append(p / np.linalg.norm(p)); m[k] = len(v) - 1
            return m[k]
        for a, b, c in f: x, y, z = mid(a, b), mid(b, c), mid(c, a); g += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        f = g
    return np.array(v), f


BALLS = {}


def boulder(w, h, d, seed=1, n=3, c=ROCK, layers=.05, rough=.10):
    """a broken block of sandstone w by h by d standing on y: hewn faces with soft edges, beds lying nearly level, a third of it in the ground"""
    v, f = BALLS.setdefault(n, ball(n)); g = np.random.default_rng(seed); k = g.normal(size=(15, 3)) * (1, .8, 1); k /= np.linalg.norm(k, axis=1)[:, None]; q = g.uniform(.70, .98, 15); s = np.maximum(v @ k.T, 1e-3); r = (((s / q) ** 9).sum(1)) ** (-1 / 9); p = v * r[:, None]
    p = p * (1 + rough * fbm(p * 2.1 + seed * 3.7, 4, seed))[:, None]; tilt = p[:, 1] + .16 * p[:, 0] * g.normal() + .10 * p[:, 2]; beds = np.abs((tilt * 3.4 + .3 * noise3(p * 1.5, seed + 5)) % 1 - .5) * 2; side = np.sqrt(np.clip(1 - v[:, 1] ** 2, 0, 1)); p[:, [0, 2]] *= (1 - layers * 1.6 * (1 - beds) ** 4 * side)[:, None]
    p = p * (w / 2, h * .66, d / 2) + (0, h * .30, 0); low = p[:, 1].copy(); tone = lambda t: tuple(np.multiply(c, t)); o = Geo(p, f, smooth=38); mid = v[np.array(f)].mean(1); t = 1 + .16 * fbm(mid * 1.6 + seed, 3, seed + 9) + .05 * mid[:, 1]; warm = noise3(mid * 1.1 + 5, seed + 3); o.c = [tuple(np.multiply(c, (a, a * (1 - .05 * b), a * (1 - .13 * b)))) for a, b in zip(t, warm)]
    keep = [i for i, q in enumerate(f) if low[list(q)].max() > -.25]; o.f = [o.f[i] for i in keep]; o.c = [o.c[i] for i in keep]; o.s = [o.s[i] for i in keep]; o.l = [None] * len(keep); return o


def terracotta(r=.5, c=(1.0, .46, .28)):
    """a wide garden bowl with a rolled rim, about 1.25 r high; earth .1 under the rim"""
    return dict(p_terracotta=lathe([(0, 0), (.56 * r, 0), (.60 * r, .03 * r), (.78 * r, .45 * r), (.90 * r, .85 * r), (.93 * r, 1.0 * r), (1.02 * r, 1.03 * r), (1.05 * r, 1.10 * r), (1.04 * r, 1.20 * r), (.97 * r, 1.24 * r), (.90 * r, 1.20 * r), (.88 * r, 1.02 * r)], 28, c), soil=disc(.89 * r, 24, 1.06 * r))


def heap(w, h, seed=1, pots=3, n=3):
    """a wall of artificial rock with bowls set into it, w wide along x, its face to +z -> shapes, the bowls' places (x, y, z, r)"""
    g = np.random.default_rng(seed); o = []; m = max(3, round(w / 1.55)); top = lambda u: h * (.62 + .38 * math.cos(u * 2.7)); at_ = []
    for i in range(m): u = (i + .5) / m - .5; o.append(at(boulder(2.7 + g.random(), top(u) * g.uniform(.86, 1.16), 2.0 + .5 * g.random(), seed * 31 + i, n), u * w, -.05, -.35 - (i % 2) * .6, g.uniform(0, 360)))
    for i in range(round(m * 1.3)): u = g.uniform(-.48, .48); o.append(at(boulder(1.5 + .8 * g.random(), top(u) * g.uniform(.34, .58), 1.2 + .4 * g.random(), seed * 57 + i, n), u * w, -.05, .55 + .3 * g.random(), g.uniform(0, 360)))
    for i in range(m): u = g.uniform(-.5, .5); s = g.uniform(.35, .7); o.append(at(boulder(s * 1.5, s, s * 1.2, seed * 83 + i, 2), u * w, -.05, 1.25 + .25 * g.random(), g.uniform(0, 360)))
    for i in range(pots): u = .05 if pots == 1 else (i / (pots - 1) - .5) * .66; at_.append((u * w + g.uniform(-.2, .2), top(u) * .80, .05, .46 + .13 * g.random()))
    return join(o), at_


# ── sand and walks ──
def sand_sheet(shape, H, step=.4, tint=(1, 1, 1), sheet='sand'):
    """sand over a piece of the plan, as high as H(x, z) says (arrays in, array out)"""
    x0, z0, x1, z1 = shape.bounds; xs = np.arange(math.floor(x0 / step), math.ceil(x1 / step) + 1) * step; zs = np.arange(math.floor(z0 / step), math.ceil(z1 / step) + 1) * step; sh.prepare(shape); V = []; F = []; ix = {}
    def vid(x, z):
        k = (round(x, 4), round(z, 4))
        if k not in ix: ix[k] = len(V); V.append(k)
        return ix[k]
    for i in range(len(xs) - 1):
        for j in range(len(zs) - 1):
            q = sh.box(xs[i], zs[j], xs[i + 1], zs[j + 1])
            if not sh.intersects(shape, q): continue
            if sh.contains_properly(shape, q): a, b, c, d = vid(xs[i], zs[j + 1]), vid(xs[i + 1], zs[j + 1]), vid(xs[i + 1], zs[j]), vid(xs[i], zs[j]); F += [(a, b, c), (a, c, d)] if (i + j) % 2 else [(a, b, d), (b, c, d)]; continue
            for p in getattr(shape.intersection(q), 'geoms', [shape.intersection(q)]):
                if p.geom_type != 'Polygon' or p.area < 1e-5: continue
                r = list(sh.geometry.polygon.orient(p, 1.0).exterior.coords)[:-1][::-1]; F.append(tuple(vid(*t) for t in r))
    P = np.array(V); y = H(P[:, 0], P[:, 1]); uv = [np.stack([P[list(p), 0], -P[list(p), 1]], 1) for p in F]; g = Geo(np.stack([P[:, 0], y, P[:, 1]], 1), F, uv, tint, 80); return g.plane((1, 0, 0), (0, 0, 1), sheet)


def drifts(walks, flat_=(), seed=3, high=1.0):
    """heights for sand_sheet: low humps; it runs out over the edges of the `walks` in ragged tongues, and lies level at 0 on the `flat_` pieces, soft over a metre"""
    sh.prepare(walks); inner = walks.boundary
    def H(x, z):
        p = sh.points(x, z); on = sh.contains(walks, p); d = sh.distance(inner, p); y = high * (.020 + .030 * flat_noise(x, z, 3.1, 3, seed) + .012 * flat_noise(x, z, .9, 2, seed + 7)); near = np.clip(d / .7, 0, 1); ragged = .055 * flat_noise(x, z, 1.7, 3, seed + 20) + .03 * flat_noise(x, z, .5, 2, seed + 30)
        y = np.where(on, .016 + ragged * .7 - .085 * d, y * near + (1 - near) * (.018 + ragged * .35).clip(.004, .05))
        for q in flat_: k = np.clip(sh.distance(q, p) / 1.1, 0, 1); y = y * k + (1 - k) * -.004
        return y
    return H


def walks(shape, y=0, seed=5, tile=(2.6, 2.05), tints=(0xb7ad9c, 0xada392, 0xc0b6a4, 0xa79e90)):
    """a broad walk of poured concrete, cut into fields, sun-bleached and patched -> {material: Geo}"""
    big = shape.difference(sh.box(0, 0, 0, 0)); T = [tuple(np.multiply(lin(h), 1 / np.array(lin(0xb9ae9c)))) for h in tints]; return dict(paving=carpet_of(big, y, T, tile, seed, .007, origin=(.3, .15)), stucco=ground(shape, y - .010, (.16, .15, .13)))


def bed_of_sea(x0, x1, shore, z0, step=.5):
    """the bottom under the breakers as surf.js has it: it falls from the shore (z) to .48 and runs on to z0"""
    s = np.unique(np.r_[np.arange(z0, shore - 5, 1.2), np.arange(shore - 5, shore + .01, .3), shore]); f = lambda z: np.maximum(np.exp(-(np.minimum(z - shore, 0) / 2.4) ** 2) - 1, -.47) - .012; o = []
    for a, b in zip(s, s[1:]): ya, yb = float(f(a)), float(f(b)); deep = min(1, max(0, (shore - b) / 3.5)); c = tuple(np.array([1.28, 1.22, 1.08]) * (1 - deep) + np.array([1.05, 1.42, 1.42]) * deep); o.append(quad((x0, yb, b), (x1, yb, b), (x1, ya, a), (x0, ya, a), max(1, round((x1 - x0) / 3)), 1, c, uv=((x0, -b), (x1, -b), (x1, -a), (x0, -a))))
    return join(o).plane((1, 0, 0), (0, 0, 1)).smooth(60)


# ── stone ──
def slab(outline, z0, z1, bevel=.0, c=(1, 1, 1), back=False):
    """a flat shape on the plane x, y (anticlockwise) from z0 to z1, its front edge chamfered"""
    p = np.array(outline, float); n = len(p); e = np.roll(p, -1, 0) - p; e /= np.linalg.norm(e, axis=1)[:, None] + 1e-12; ln = np.stack([-e[:, 1], e[:, 0]], 1); m = ln + np.roll(ln, 1, 0); m /= (m * ln).sum(1)[:, None].clip(.3) ; q = p + m * bevel
    R = [(p, z0), (p, z1 - bevel), (q, z1)] if bevel else [(p, z0), (p, z1)]; v = [(*a, z) for r, z in R for a in r]; f = [((k + 1) * n + i, k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n) for k in range(len(R) - 1) for i in range(n)]; f.append(tuple((len(R) - 1) * n + i for i in range(n))); back and f.append(tuple(range(n))[::-1]); return Geo(v, f, c=c, smooth=25)


def ashlar(w, h, rows=2, size=.62, face=.0, seed=1, c=LIME, joint=.012, deep=.035):
    """courses of limestone blocks, front +z at z = face, w wide from the middle, standing on y=0"""
    g = np.random.default_rng(seed); o = [quad((-w / 2, 0, face - deep * .6), (w / 2, 0, face - deep * .6), (w / 2, h, face - deep * .6), (-w / 2, h, face - deep * .6), c_=tuple(np.multiply(c, .30)))]; hh = h / rows
    for r in range(rows):
        x = -w / 2 - (size / 2 if r % 2 else 0)
        while x < w / 2 - .02:
            a, b = max(x, -w / 2), min(x + size * (1 + .0 * g.random()), w / 2); x += size
            if b - a < .05: continue
            t = 1 + .22 * (g.random() - .5); y = .06 * (g.random() - .5); o.append(box(a + joint / 2, r * hh + joint / 2, face - deep, b - joint / 2, (r + 1) * hh - joint / 2, face + .006 * g.random(), .012, 'nb' if r else 'n', tuple(np.multiply(c, (t, t * (1 - y * .3), t * (1 - y))))))
    return join(o)


def wave_wall(w, h=.62, seed=1):
    """the wall the sea is pushed through, water on +z: a coping, two courses, dark mouths at the water; from .5 under y=0"""
    d = {}; put(d, 'sandstone', ashlar(w, h - .08, 2, .62, .15, seed), box(-w / 2 - .01, h - .08, -.17, w / 2 + .01, h, .20, .018, 'b', tuple(np.multiply(LIME, 1.06))), quad((w / 2, -.5, -.15), (-w / 2, -.5, -.15), (-w / 2, h - .08, -.15), (w / 2, h - .08, -.15), c_=tuple(np.multiply(LIME, .92))))
    n = max(1, round(w / .62)); b = w / n; f = wall(-w / 2, -.5, .15, 0); holes = [(i * b + b * .22, .30, i * b + b * .78, .47) for i in range(n)]; put(d, 'sandstone', sheet(f, w, .5, holes, tuple(np.multiply(LIME, .8))))
    for q in holes: put(d, 'sandstone', reveal(f, q, .16, tuple(np.multiply(LIME, .6)))); put(d, 'pane_dark', quad((-w / 2 + q[0], -.5 + q[1], .0), (-w / 2 + q[2], -.5 + q[1], .0), (-w / 2 + q[2], -.5 + q[3], .0), (-w / 2 + q[0], -.5 + q[3], .0)))
    for s in (-1, 1): put(d, 'sandstone', quad(*[(s * w / 2, y, z) for y, z in (((-.5, -.15), (-.5, .15), (h - .08, .15), (h - .08, -.15))[::-1] if s > 0 else ((-.5, -.15), (-.5, .15), (h - .08, .15), (h - .08, -.15)))], c_=LIME))
    return flat(d)


GREY = lin(0xa9a08e)


def gable(w=1.5, h=1.15, c=GREY):
    """the carved crest on the garden wall: a stepped, pointed shield with a flower and leaves, front and back alike"""
    r = [(.50, 0), (.50, .16), (.43, .20), (.43, .34), (.36, .40), (.33, .52), (.24, .60), (.20, .74), (.10, .82), (.07, .92), (0, 1.0)]; out = lambda k: [(a * w * k, b * h * k + (1 - k) * h * .30) for a, b in r] + [(-a * w * k, b * h * k + (1 - k) * h * .30) for a, b in r[-2::-1]]; d = {}
    for t in (0, 180):
        put(d, 'stucco', slab(out(1), 0, .11, .02, c).turn(t)); g = [slab(out(.80), .10, .135, .012, c), slab(out(.68), .13, .131, 0, tuple(np.multiply(c, .8)))]
        g += [acanthus(.30, .20, .05, 3, .025, 6, 7, c).turn(-a, 'z').move(x * w, y * h, .125) for a, x, y in ((0, 0, .52), (52, .05, .40), (-52, -.05, .40), (92, .06, .28), (-92, -.06, .28))] + [lathe([(.10, 0), (.10, .02), (.07, .035), (.075, .05), (.04, .07), (0, .075)], 14, c).turn(90, 'x').move(0, .36 * h, .125)]; put(d, 'stucco', *[q.turn(t) for q in g])
    return flat(d)


def beach_wall(a, b, h=1.12, t=.36, bay=2.4, c=GREY):
    """the low grey garden wall: plinth, sunk fields, a moulded coping; front on the left of the way"""
    d = {}; a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); u = (b - a) / L; r = math.degrees(math.atan2(-u[1], u[0])); n = max(1, round(L / bay)); w = L / n
    put(d, 'stucco', sweep([(-t / 2, h), (.03, h), (.06, h - .015), (.06, h - .07), (.03, h - .10), (.0, h - .11), (0, .22), (.04, .20), (.04, -.1)], rect(0, -t / 2, L, t / 2), True, c=c)); f = wall(0, 0, t / 2 + .001, 0)
    for i in range(n):
        x = (i + .5) * w; put(d, 'stucco', panel(f, i * w + .16, .32, (i + 1) * w - .16, h - .20, c, k=.8)); put(d, 'stucco', *[slab([(x + math.cos(q) * .11 * k, .60 + math.sin(q) * .11 * k) for q in np.linspace(0, 2 * math.pi, 13)[:-1]], t / 2, t / 2 + z, .008, c) for k, z in ((1.5, .012), (.8, .03))])
        for s in (-1, 1): put(d, 'stucco', slab([(x + s * .30 - .16, .52), (x + s * .30 + .16, .52), (x + s * .30 + .16, .56), (x + s * .30 + .05, .62), (x + s * .30, .70), (x + s * .30 - .05, .62), (x + s * .30 - .16, .56)], t / 2, t / 2 + .016, .006, c))
    return {m: at(g, a[0], 0, a[1], r) for m, g in flat(d).items()}


def tiers(w, d, y, n=4, rise=.17, step=.13, c=STONE, over=.16):
    """a temple roof in steps, each with its drip and a small cap: profile for a closed rectangle w by d, from y up -> Geo, height"""
    p = []; a = over; t = y
    for i in range(n): p += [(a, t), (a, t + rise * .38), (a - .03, t + rise * .46), (a - step * .8, t + rise * .56), (a - step * .8, t + rise)]; a -= step; t += rise
    p += [(a - .02, t), (a - .04, t + .05), (-min(w, d) / 2 + .02, t + .09)]; return sweep(p[::-1], rect(-w / 2, -d / 2, w / 2, d / 2), True, c=c), t


def temple_gate(w=3.4, text='MANDALAY BAY BEACH', h=2.32, c=lin(0xb9a27c)):
    """the way in from the resort: two stepped stone piers under tiered roofs and a beam with the place's name; middle at 0, looking +z"""
    d = {}
    for s in (-1, 1):
        x = s * w / 2; put(d, 'sandstone', at(sweep([(-.1, h + .75), (0, h + .75), (0, h + .10), (.04, h + .06), (.04, h), (0, h - .05), (0, .62), (.05, .58), (.05, .42), (.09, .38), (.09, .10), (.13, .06), (.13, 0)], rect(-.25, -.25, .25, .25), True, c=c), x, 0, 0)); g, t = tiers(.62, .62, h + .72, 4, .16, .085, c, .10); put(d, 'sandstone', at(g, x, 0, 0), at(lathe([(.09, 0), (.12, .04), (.06, .09), (.085, .15), (.05, .24), (0, .34)], 12, c), x, t + .02, 0))
        for k in range(3): put(d, 'sandstone', at(slab([(-.13, 0), (.13, 0), (.13, .22), (.05, .30), (0, .38), (-.05, .30), (-.13, .22)], 0, .025, .01, c), x, .80 + k * .46, .25))
        put(d, 'bronze', at(block(.13, .26, .11, bevel=.01), x, 1.72, .35), at(tube([(0, 0, -.12), (0, .05, 0), (0, 0, .03)], .012, 6), x, 1.99, .32)); put(d, 'glow_soft', at(box(-.045, .04, .053, .045, .22, .058), x, 1.72, .35))
    put(d, 'sandstone', sweep([(-.2, h + .58), (.02, h + .58), (.10, h + .54), (.10, h + .47), (.03, h + .42), (0, h + .40), (0, h + .06), (.04, h + .02), (.04, h - .04), (-.2, h - .04)], rect(-w / 2 + .1, -.2, w / 2 - .1, .2), True, c=c)); g, t = tiers(w * .52, .40, h + .56, 3, .15, .07, c, .08); put(d, 'sandstone', g); put(d, 'bronze', at(letters(text, .185, .03, 'marc', spacing=1.05, res=2), 0, h + .135, .202)); return flat(d)


# ── stage, lattices, lamps ──
def lattice(h, s=.11, step=.32, c=ALU, y0=0):
    """a slim aluminium mast from y0 up"""
    o = []; n = max(1, round(h / step)); k = h / n; q = [(-s, -s), (s, -s), (s, s), (-s, s)]
    for x, z in q: o.append(tube([(x, y0, z), (x, y0 + h, z)], .017, 6, c=c))
    for i in range(n + 1):
        for a in range(4):
            (x, z), (u, v) = q[a], q[(a + 1) % 4]; o.append(tube([(x, y0 + i * k, z), (u, y0 + i * k, v)], .009, 4, caps=False, c=c))
            if i < n: o.append(tube([(x, y0 + i * k, z), (u, y0 + (i + 1) * k, v)] if (i + a) % 2 else [(u, y0 + i * k, v), (x, y0 + (i + 1) * k, z)], .009, 4, caps=False, c=c))
    return join(o)


def stage_lamp(r=.12, tilt=20, turn=0):
    """a round black lamp looking along +z and down by `tilt`, hung at the origin -> can and lens"""
    f = lambda g: g.turn(90 + tilt, 'x').turn(turn); return dict(p_metal=join([f(lathe([(0, -.20), (r * .55, -.19), (r * .72, -.15), (r * .98, -.02), (r * 1.06, .06), (r * 1.06, .085), (r * .94, .085), (r * .90, .02)], 14, BLACK_)), tube([(-r * 1.15, 0, 0), (-r * 1.15, .16, 0), (r * 1.15, .16, 0), (r * 1.15, 0, 0)], .010, 5, c=BLACK_).turn(turn)]), glow_lamp=f(disc(r * .90, 14, .03)))


def light_tower(h=5.4):
    """a lattice with a bar of three lamps; -> shapes, the lamps (x, y, z)"""
    d = dict(steel=[lattice(h), box(-.34, 0, -.34, .34, .05, .34, .01), tube([(-.62, h - .1, .13), (.62, h - .1, .13)], .024, 8)]); l = []
    for x, t in ((-.45, -14), (0, 0), (.45, 14)): [put(d, m, at(g, x, h - .27, .13)) for m, g in stage_lamp(.14, 24, t).items()]; l.append((x, h - .27, .13))
    return flat(d), l


def lamp_mast(h=4.6, n=5):
    """a black pole with round lamps one above the other -> shapes, the lamps"""
    d = dict(p_metal=[tube([(0, 0, 0), (0, h, 0)], .042, 10, c=BLACK_), lathe([(.24, 0), (.24, .05), (.10, .09), (.05, .14)], 16, BLACK_)]); l = []
    for i in range(n): x = (-1) ** i * .06; y = h - .22 - i * .34; [put(d, m, at(g, x, y, .10)) for m, g in stage_lamp(.13, 14, (-1) ** i * 12).items()]; l.append((x, y, .10))
    return flat(d), l


def canvas_roof(w, d, eave, rise, sag=.05, nx=28, nz=10, c=NAVY, run=1.5):
    """one skin of cloth over four slopes with its underside; hips at both ends"""
    xs, zs = np.linspace(-w / 2, w / 2, nx + 1), np.linspace(-d / 2, d / 2, nz + 1); up = lambda x, z: min(1, (w / 2 - abs(x)) / run, (d / 2 - abs(z)) / (d / 2)); y = lambda x, z: eave + rise * up(x, z) - sag * math.sin(up(x, z) * math.pi) * (1 + .25 * math.cos(x * 5.2)); o = []
    for s, k in ((1, 1), (-1, .5)):
        v = [(x, y(x, z) - (.012 if s < 0 else 0), z) for z in zs for x in xs]; n = nx + 1; f = [((j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1, j * n + i) for j in range(nz) for i in range(nx)]; g = Geo(v, f, c=tuple(np.multiply(c, k)), smooth=30); o.append(g if s > 0 else g.flip())
    return join(o)


def stage(w=5.8, d=2.2, name='MANDALAY BAY', edge='LIVE ON THE SAND', deck=.40):
    """the concert stage on the wave wall: a stone plinth, a dark deck, lattice legs, black drapes and the deep blue canopy with the resort's name -> shapes, the lamps"""
    o = {}; eave = 2.34; rise = .72; W, D = w + .7, d + .7; put(o, 'sandstone', at(ashlar(w, deck - .05, 1, .7, d / 2, 4), 0, 0, 0), *[at(ashlar(d, deck - .05, 1, .7, w / 2, 5 + s), 0, 0, 0).turn(90 * s) for s in (-1, 1)]); put(o, 'p_wood', box(-w / 2 - .04, deck - .05, -d / 2 - .04, w / 2 + .04, deck, d / 2 + .04, .008, 'b', (.055, .05, .048)))
    for i in range(2): put(o, 'sandstone', box(-w / 2 + .3, 0, d / 2 + .02, -w / 2 + 1.5, .27 - .14 * i, d / 2 + .28 + .26 * i, .012, 'nb', LIME))
    for x in (-w / 2 + .14, w / 2 - .14):
        for z in (-d / 2 + .14, d / 2 - .14): put(o, 'steel', at(lattice(eave - deck - .02, .075, .28, y0=deck), x, 0, z))
    put(o, 'steel', *[tube([(-w / 2 + .1, eave - .06, z), (w / 2 - .1, eave - .06, z)], .03, 8) for z in (-d / 2 + .14, d / 2 - .14)]); put(o, 'p_linen', canvas_roof(W, D, eave, rise)); c = tuple(np.multiply(NAVY, .9))
    n = 40; val = [(x, z) for a, b in (((-W / 2, D / 2), (W / 2, D / 2)), ((W / 2, D / 2), (W / 2, -D / 2)), ((W / 2, -D / 2), (-W / 2, -D / 2)), ((-W / 2, -D / 2), (-W / 2, D / 2))) for x, z in [a]]; put(o, 'p_linen', sweep([(0, eave + .01), (.006, eave - .12), (0, eave - .27), (-.008, eave - .27), (-.004, eave - .12), (-.008, eave + .01)], rect(-W / 2, -D / 2, W / 2, D / 2), True, c=c))
    sl = math.degrees(math.atan2(rise, D / 2)); put(o, 'stucco', letters(name, .34, .004, 'marc', spacing=1.04, res=3, faces='front').turn(sl - 90, 'x').move(0, eave + rise * .33 + .012, D / 2 - D / 2 * .33).tint((.88, .9, .95)), at(letters(edge, .12, .003, 'figb', spacing=1.1, res=2, faces='front'), 0, eave - .19, D / 2 + .008).tint((.85, .87, .93)))
    k = 90; way = [(-w / 2 + .2 + (w - .4) * i / k, -d / 2 + .28 + .035 * math.sin(i * math.pi * .62)) for i in range(k + 1)]; put(o, 'p_linen', sweep([(0, eave - .1), (0, deck)], way[::-1], False, c=(.020, .020, .024), smooth=80)); put(o, 'p_plastic', box(-1.0, deck, -d / 2 + .36, 1.0, deck + .24, .12, .012, 'b', (.03, .03, .033))); lamps = []
    for i in range(6): x = -2.3 + i * .92; [put(o, m, at(g, x, eave - .30, d / 2 - .28)) for m, g in stage_lamp(.085, 40, 180).items()]; lamps.append((x, eave - .30, d / 2 - .28))
    for x in (-1.15, 1.15): put(o, 'p_plastic', at(slab([(-.15, 0), (.20, 0), (.20, .10), (-.05, .30), (-.15, .30)], -.26, .26, .01, (.03, .03, .033), True).turn(90), x, deck, d / 2 - .30))
    return flat(o), lamps


# ── slide ──
def spline(p, n=100):
    """centripetal curve through points, n+1 places evenly by the curve's own measure, as three.js draws it"""
    p = np.array(p, float); m = len(p) - 1; out = []; q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    for i in range(n + 1):
        t = m * i / n; k = min(int(t), m - 1); u = t - k; a, b, c, d = q[k:k + 4]; e = [max(np.linalg.norm(y - x) ** .5, 1e-4) for x, y in ((a, b), (b, c), (c, d))]; t1 = ((b - a) / e[0] - (c - a) / (e[0] + e[1]) + (c - b) / e[1]) * e[1]; t2 = ((c - b) / e[1] - (d - b) / (e[1] + e[2]) + (d - c) / e[2]) * e[1]; out.append(b + t1 * u + (-3 * b + 3 * c - 2 * t1 - t2) * u ** 2 + (2 * b - 2 * c + t1 + t2) * u ** 3)
    return np.array(out)


def trough(path, r=.5, wall_=.05, span=84, n=90, cut=9, c=(1, 1, 1)):
    """half a pipe along a way, open upwards, with rolled lips"""
    P = spline(path, n); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; S = np.stack([-T[:, 2], 0 * T[:, 0], T[:, 0]], 1); S /= np.linalg.norm(S, axis=1)[:, None]; U = np.cross(S, T); a = np.radians(np.linspace(span, -span, cut + 1)); lip = lambda s: [(math.radians(s * span) + s * math.sin(q) * .0, r + wall_ / 2 + math.cos(q) * wall_ * .5, math.sin(q) * .05 * s) for q in ()]
    ring = [(t, r + wall_) for t in a] + [(-math.radians(span + 5), r + wall_ * .5)] + [(t, r) for t in a[::-1]] + [(math.radians(span + 5), r + wall_ * .5)]; m = len(ring); v = [P[i] + S[i] * math.sin(t) * q - U[i] * math.cos(t) * q for i in range(n + 1) for t, q in ring]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; W = np.r_[0, np.cumsum([math.hypot(q1 * math.sin(t1) - q0 * math.sin(t0), q1 * math.cos(t1) - q0 * math.cos(t0)) for (t0, q0), (t1, q1) in zip(ring, ring[1:] + ring[:1])])]
    f = []; uv = []
    for i in range(n):
        for k in range(m): j = (k + 1) % m; f.append((i * m + k, i * m + j, (i + 1) * m + j, (i + 1) * m + k)); uv.append([(L[i], W[k]), (L[i], W[k + 1]), (L[i + 1], W[k + 1]), (L[i + 1], W[k])])
    g = Geo(v, f, uv, c, 50); k = f[len(f) // 2 + cut // 2 - m // 2 * 0]; mid = P[n // 2]; q = f[(n // 2) * m + cut // 2]; w = g.v[list(q)]; nn = np.cross(w[1] - w[0], w[2] - w[0])      # the outer skin must look away from the middle
    return g if nn @ (w.mean(0) - mid) > 0 else g.flip()


def slide_tower(path, c=lin(0xc4ab84)):
    """the little stone temple the slide leaves from: 2 by 2, floors at 1.36, 2.66 and 3.96, stairs inside, a tiered roof; the trough on its piers -> shapes"""
    d = {}
    for x in (-.82, .82):
        for z in (-.82, .82): put(d, 'sandstone', at(sweep([(-.1, 5.46), (.05, 5.46), (.05, 5.36), (0, 5.32), (0, .30), (.05, .26), (.05, 0)], rect(-.15, -.15, .15, .15), True, c=c), x, 0, z)); [put(d, 'sandstone', at(sweep([(-.05, y + .16), (.045, y + .15), (.045, y + .02), (-.05, y)], rect(-.15, -.15, .15, .15), True, c=c), x, 0, z)) for y in (1.24, 2.54, 3.84)]
    put(d, 'sandstone', ashlar(1.36, 3.84, 13, .52, .90, 9, tuple(np.multiply(c, .92))).turn(180), ashlar(1.36, 3.84, 13, .52, -.80, 10, tuple(np.multiply(c, .75))))
    for y in (1.30, 2.60, 3.90): put(d, 'sandstone', box(-.98, y - .08, -.98, .98, y + .06, .98, .015, c=c))
    for f in range(3):
        for i in range(7): x = (1 if f % 2 else -1) * (.7 - i * .23); put(d, 'sandstone', box(x - .12, f * 1.3 + .10 + i * .18, .10, x + .12, f * 1.3 + .165 + i * .18, .80, .006, c=c))
    for s in (-1, 1): put(d, 'steel', tube([(s * .82, 4.72, -.67), (s * .82, 4.72, .67)], .024, 8), tube([(s * .82, 4.36, -.67), (s * .82, 4.36, .67)], .018, 8))
    put(d, 'steel', tube([(-.67, 4.72, -.82), (.67, 4.72, -.82)], .024, 8), tube([(-.67, 4.36, -.82), (.67, 4.36, -.82)], .018, 8)); g, t = tiers(1.95, 1.95, 5.46, 5, .22, .17, c, .16); put(d, 'sandstone', g, at(lathe([(.16, 0), (.20, .06), (.10, .14), (.14, .24), (.07, .36), (0, .52)], 14, c), 0, t + .06, 0)); put(d, 'stucco', soffit(5.47, (-1.0, -1.0, 1.0, 1.0), (), tuple(np.multiply(c, .8))))
    put(d, 'enamel', trough(path, .52, .06, 84, 96, c=(.76, .72, .60)), trough([(x, y + .012, z) for x, y, z in path], .505, .012, 50, 96, c=(.35, .68, .72))); P = spline(path, 100)
    for k in (10, 18, 27, 34, 42, 58, 71, 84): t = P[k + 1] - P[k - 1]; a = math.degrees(math.atan2(t[0], t[2])); put(d, 'steel', at(tube([(math.sin(q) * .605, -math.cos(q) * .605, 0) for q in np.radians(np.linspace(-86, 86, 13))], .026, 6), *P[k], a))
    for k in (18, 34, 84): x, y, z = P[k]; put(d, 'sandstone', at(sweep([(-.1, y - .60), (.06, y - .60), (.06, y - .72), (0, y - .78), (0, -.5)], rect(-.13, -.13, .13, .13), True, c=c), x, 0, z)) if y > 1 else put(d, 'steel', tube([(x, -.5, z), (x, y - .58, z)], .05, 8))
    return flat(d)


# ── huts, seats, signs ──
def hip(w, d, y, rise, over=.3, courses=7, c=(.30, .27, .24), mat='p_wood'):
    """a hipped roof in courses of shingles, with its soffit"""
    n = courses; run = d / 2 + over; p = [(-d / 2 + .001, y + rise)]
    for i in range(n): a = -d / 2 + run * i / n; b = -d / 2 + run * (i + 1) / n; p += [(b + .02, y + rise * (1 - (i + 1) / n) + .012), (b + .02, y + rise * (1 - (i + 1) / n) - .014)]
    p += [(over + .02, y - .07), (over - .03, y - .07)]; return {mat: sweep(p, rect(-w / 2, -d / 2, w / 2, d / 2), True, c=c, smooth=10), 'stucco': soffit(y - .066, (-w / 2 - over, -d / 2 - over, w / 2 + over, d / 2 + over), (), CREAM_)}


def boards(w, h, z, pitch=.14, c=CREAM_, holes=()):
    """upright boards, front +z"""
    n = round(w / pitch); b = w / n; o = []
    for i in range(n):
        x0, x1 = -w / 2 + i * b, -w / 2 + (i + 1) * b; cuts = sorted((q[1], q[3]) for q in holes if q[0] < (x0 + x1) / 2 < q[2]); y = 0
        for a, e in [*cuts, (h, h)]:
            if a - y > .02: o.append(box(x0 + .002, y, z - .02, x1 - .002, a, z, .006, 'nb', c))
            y = e
    return join(o)


def kiosk(w=3.0, sign='TOWELS'):
    """a stand with a counter to +z, shelves of rolled towels, a shingle roof"""
    d = {}
    for s in (-1, 1): put(d, 'p_wood', box(s * (w / 2 - .06) - .06, 0, -.95, s * (w / 2 - .06) + .06, 2.36, -.83, .01, c=CREAM_), box(s * (w / 2 - .07) - .07, 0, .52, s * (w / 2 - .07) + .07, 2.36, .66, .01, c=CREAM_), at(boards(1.36, 2.36, .0, c=CREAM_).turn(90 * s), s * (w / 2 - .02), 0, -.16), at(boards(1.36, 2.36, .0, c=tuple(np.multiply(CREAM_, .85))).turn(-90 * s), s * (w / 2 - .10), 0, -.16))
    put(d, 'p_wood', at(boards(w - .2, 2.36, 0, c=tuple(np.multiply(CREAM_, .85))), 0, 0, -.86), at(boards(w - .2, 2.36, 0, c=CREAM_).turn(180), 0, 0, -.92), at(boards(w - .28, .98, 0, c=CREAM_), 0, 0, .62), box(-w / 2 - .05, .98, .22, w / 2 + .05, 1.04, .76, .012, c=TEAK)); g = np.random.default_rng(4)
    for r in range(4):
        y = .50 + r * .42; put(d, 'p_wood', box(-w / 2 + .12, y, -.86, w / 2 - .12, y + .03, -.50, .004, c=TEAK))
        for i in range(int((w - .4) / .175)): c = WHITE_ if g.random() > .12 else (.42, .55, .70); put(d, 'p_boucle', at(lathe([(0, 0), (.06, .002), (.078, .015), (.080, .16), (.078, .31), (.05, .325), (0, .32)], 10, c).turn(90, 'x'), -w / 2 + .28 + i * .175, y + .112, -.84 + .02 * g.random()))
    for m, q in hip(w, 1.7, 2.36, .74, .34).items(): put(d, m, at(q, 0, 0, -.14))
    put(d, 'p_wood', box(-w * .33, 2.0, .665, w * .33, 2.30, .70, .008, c=CREAM_)); put(d, 'paint', at(letters(sign, .15, .012, 'figb', spacing=1.12, res=2), 0, 2.075, .70).tint((.05, .045, .04)))
    for s in (-1, 1): put(d, 'glow_lamp', at(lathe([(0, -.06), (.05, -.045), (.065, 0), (.05, .04), (0, .05)], 10), s * (w / 2 - .32), 2.2, .60)); put(d, 'bronze', at(lathe([(.03, .04), (.03, .10)], 8), s * (w / 2 - .32), 2.2, .60))
    return flat(d)


def cabins(n=4):
    """changing huts in a row, 1.5 apart, red louvred doors to +z, under one shingle roof"""
    d = {}
    for i in range(n):
        x = (i - (n - 1) / 2) * 1.5; put(d, 'p_wood', box(x - .74, 0, -.76, x + .74, .12, .76, .012, 'b', (.36, .31, .26)), at(boards(1.36, 2.02, 0, .17, holes=((-.40, 0, .40, 1.72),)), x, .12, .50), at(box(-.68, 0, -.66, .68, 2.02, .479, 0, 'sb', CREAM_), x, .12, 0)); put(d, 'paint', *[box(x + a, .12, .49, x + b, 1.90, .535, .006, 'nb', WHITE_) for a, b in ((-.45, -.38), (.38, .45))], box(x - .45, 1.83, .49, x + .45, 1.90, .535, .006, 'n', WHITE_))
        red = RED_ if i % 2 else tuple(np.multiply(RED_, .72)); put(d, 'paint', box(x - .375, .15, .46, x + .375, 1.82, .49, .0, 'nb', tuple(np.multiply(red, .8))), *[box(x + a, b, .49, x + c, e, .515, .004, 'n', red) for a, b, c, e in ((-.375, .15, -.29, 1.82), (.29, .15, .375, 1.82), (-.29, .15, .29, .30), (-.29, 1.72, .29, 1.82), (-.29, .94, .29, 1.03))], *[box(-.29, -.022, -.004, .29, .022, .004, 0, c=red).turn(-38, 'x').move(x, y, .503) for y in np.r_[np.arange(.34, .93, .05), np.arange(1.07, 1.71, .05)]]); put(d, 'brass', at(lathe([(.012, 0), (.012, .03), (.026, .04), (.028, .055), (0, .065)], 10).turn(90, 'x'), x + .32, 1.0, .515)); put(d, 'paint', at(letters(str(i + 1), .11, .008, 'figb', res=2), x, 1.40 + .52, .50).tint(BLACK_)) if False else None
        put(d, 'glow_lamp', at(lathe([(0, -.05), (.04, -.04), (.055, 0), (.04, .035), (0, .04)], 10), x + .55, 1.72, .58)); put(d, 'bronze', tube([(x + .55, 1.80, .50), (x + .55, 1.82, .57), (x + .55, 1.76, .58)], .010, 6))
    for m, q in hip(n * 1.5 - .1, 1.3, 2.18, .62, .30).items(): put(d, m, at(q, 0, 0, -.06))
    return flat(d)


def guard_chair():
    """the lifeguard's high chair of white painted timber, to +z; the float and the ring hang on it"""
    d = {}; w = WHITE_
    for s in (-1, 1):
        for z in (.72, -.72): put(d, 'paint', slab([(-.05, 0), (.05, 0), (.05, 1.56), (-.05, 1.56)], -.03, .03, .006, w, True)); g = d['paint'].pop(); g.v[:, 0] += s * (.72 - .30 * g.v[:, 1] / 1.5); g.v[:, 2] += z * (1 - .53 * g.v[:, 1] / 1.5); put(d, 'paint', g)
        for y in (.45, 1.0): put(d, 'paint', box(s * (.72 - .2 * y) - .02, y - .035, -.66 + .25 * y, s * (.72 - .2 * y) + .02, y + .035, .66 - .25 * y, .006, c=w))
        put(d, 'paint', box(s * .43 - .035, 1.84, -.32, s * .43 + .035, 1.88, .36, .008, c=w), box(s * .43 - .025, 1.56, .28, s * .43 + .025, 1.84, .33, .005, c=w))
    for i in range(5): y = .27 + i * .26; put(d, 'paint', box(-.62 + .055 * i, y - .022, .62 - .066 * i, .62 - .055 * i, y + .022, .74 - .066 * i, .006, c=w))
    put(d, 'paint', *[box(-.46, 1.50, -.42 + i * .17, .46, 1.54, -.27 + i * .17, .006, c=w) for i in range(5)], *[at(box(-.075, 0, -.018, .075, .86, .018, .006, c=w).turn(-9, 'x'), (i - 2) * .185, 1.56, -.34) for i in range(5)], at(box(-.46, .72, .02, .46, .80, .045, .006, c=w).turn(-9, 'x'), 0, 1.56, -.34)); put(d, 'p_linen', at(block(.80, .08, .62, bevel=.03, c=RED_), 0, 1.54, .02))
    put(d, 'paint', box(-.44, 1.22, .40, .44, 1.46, .425, .006, c=w)); put(d, 'paint', at(letters('LIFEGUARD', .105, .008, 'figb', res=2), 0, 1.285, .425).tint(RED_)); a = np.linspace(0, 2 * math.pi, 25)[:-1]; ring = tube([(math.cos(q) * .24, math.sin(q) * .24, 0) for q in a], .055, 10, True); ring.c = [RED_ if (k // 10) % 6 == 0 else w for k in range(len(ring.f))]; put(d, 'enamel', at(ring, .60, .80, .10, 80)); put(d, 'enamel', at(tube([(0, 0, 0), (0, .04, 0), (0, .60, 0), (0, .64, 0)], [.03, .07, .07, .03], 10, c=RED_).scale(1.3, 1, .7), -.60, .72, .1, 90))
    put(d, 'steel', tube([(.44, 1.5, -.40), (.44, 3.75, -.40)], .018, 7)); return flat(d)


def parasol(r=1.3, y=2.25, c=RED_, c2=None, n=8, drop=.16, c3=None):
    """a market umbrella with ribs, valance and pole, standing at 0"""
    d = {}; o = []; e = 5; prof = [(0, .52), (.25, .47), (.55, .30), (.8, .13), (1, 0)]
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n; col = c if k % 2 or c2 is None else c2
        for f in (1, -1):
            v = []; 
            for q, h in prof:
                for i in range(e + 1): t = a0 + (a1 - a0) * i / e; s = 1 - (.055 * math.sin(math.pi * i / e)) * q; v.append((math.sin(t) * q * r * s, y + h * r * .62 - .035 * r * math.sin(math.pi * i / e) * q - (.006 if f < 0 else 0), math.cos(t) * q * r * s))
            for i in range(e + 1): t = a0 + (a1 - a0) * i / e; s = 1 - .055 * math.sin(math.pi * i / e); v.append((math.sin(t) * r * s * 1.005, y - drop - .035 * r * math.sin(math.pi * i / e), math.cos(t) * r * s * 1.005))
            m = e + 1; fs = [((j + 1) * m + i, (j + 1) * m + i + 1, j * m + i + 1, j * m + i) for j in range(len(prof)) for i in range(e)]; g = Geo(v, fs, c=col if f > 0 else tuple(np.multiply(col, .6)), smooth=40); o.append(g if f > 0 else g.flip())
        put(d, 'p_metal', tube([(0, y + .30 * r, 0), (math.sin(a0) * r * .97, y - .012, math.cos(a0) * r * .97)], .007, 4, c=ALU))
    put(d, 'p_linen', *o); put(d, 'p_metal', tube([(0, 0, 0), (0, y + .33 * r + .06, 0)], .024, 10, c=ALU)); put(d, 'p_concrete', lathe([(0, .10), (.05, .10), (.24, .07), (.26, .05), (.26, 0)][::-1], 18, (.9, .88, .84))); return flat(d)


def board_(l=2.0, w=.50, c=WHITE_, c2=RED_, kind=0):
    """a surfboard standing on its tail, deck to +z"""
    nv, nu = 22, 8; v = []; prof = lambda t: max(.02, math.sin(math.pi * min(1, (.10 + .90 * t))) ** .55 * (1 if t < .55 else 1 - .22 * ((t - .55) / .45) ** 2))
    for s in (1, -1):
        for j in range(nv + 1):
            t = j / nv; hw = w / 2 * prof(t); rock = .14 * max(0, t - .55) ** 2 * 4 * .4 + .03 * max(0, .2 - t)
            for i in range(nu + 1): u = i / nu * 2 - 1; v.append((u * hw, t * l, rock + s * .032 * (1 - abs(u) ** 2.6) * min(1, prof(t) * 2)))
    m = nu + 1; f = [(j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i) for j in range(nv) for i in range(nu)]; k = (nv + 1) * m; g = Geo(v, f + [tuple(k + q for q in p[::-1]) for p in f], smooth=50); band = lambda i, j: (abs(i - 3.5) < 1) if kind == 0 else (6 <= j <= 9 or j > 18) if kind == 1 else (i >= 4 if j < 12 else i < 4); g.c = [c2 if band(i, j) else c for _ in (0, 1) for j in range(nv) for i in range(nu)]; return g


def surf_rack(n=5):
    """boards leaning on two rails of a timber trestle, to +z"""
    d = {}; w = n * .56; cols = [((.10, .45, .44), CREAM_), ((.80, .24, .06), (.86, .70, .28)), (CREAM_, RED_), ((.75, .16, .28), CREAM_), ((.08, .14, .50), (.80, .62, .30))]
    for y, z in ((.42, .10), (1.28, -.10)): put(d, 'p_wood', tube([(-w / 2 - .15, y, z), (w / 2 + .15, y, z)], .035, 8, c=TEAK))
    for s in (-1, 1): x = s * (w / 2 + .05); put(d, 'p_wood', tube([(x, 0, .32), (x, 1.50, -.16)], .035, 8, c=TEAK), tube([(x, 0, -.55), (x, 1.44, -.13)], .035, 8, c=TEAK))
    for i in range(n): put(d, 'enamel', at(board_(1.85 + .10 * (i * 7 % 4), .48, *cols[i % 5], kind=i % 3).turn(-13, 'x'), (i - (n - 1) / 2) * .56, .0, .30 + .0 * i))
    return flat(d)


def net(w=5.6, h=2.35, deep=.95):
    """a volleyball net between two padded posts, along x"""
    d = {}
    for s in (-1, 1): put(d, 'steel', tube([(s * w / 2, 0, 0), (s * w / 2, h + .06, 0)], .038, 10)); put(d, 'p_linen', tube([(s * w / 2, .1, 0), (s * w / 2, 1.5, 0)], .085, 12, c=NAVY)); put(d, 'p_linen', *[tube([(s * w / 2, h - .05, 0), (s * (w / 2 + .9), 0, z)], .006, 4, c=WHITE_) for z in (-.8, .8)])
    sag = lambda x: .05 * math.cos(math.pi * x / w); xs = np.linspace(-w / 2 + .1, w / 2 - .1, 46); o = []
    for y, b in ((h, .07), (h - deep, .05)): o += [box(a, y - sag((a + e) / 2) - b, -.008, e, y - sag((a + e) / 2), .008, 0, 'ew', WHITE_) for a, e in zip(xs[::5], xs[5::5])]
    thin = [quad((x - .003, h - deep - sag(x), 0), (x + .003, h - deep - sag(x), 0), (x + .003, h - sag(x), 0), (x - .003, h - sag(x), 0), c_=BLACK_) for x in xs] + [quad((a, y - sag(a) - .003, 0), (e, y - sag(e) - .003, 0), (e, y - sag(e) + .003, 0), (a, y - sag(a) + .003, 0), c_=BLACK_) for y in np.linspace(h - deep, h, 9)[1:-1] for a, e in zip(xs[::9], xs[9::9])]
    put(d, 'p_linen', *o, *thin, *[at(q, 0, 0, 0).flip() for q in thin]); return flat(d)


def rope(n=4, gap=1.8):
    """a rope between timber posts along x"""
    d = {}; x0 = -(n - 1) * gap / 2
    for i in range(n): put(d, 'p_wood', at(lathe([(.045, -.1), (.045, .80), (.03, .83), (0, .835)], 10, TEAK), x0 + i * gap, 0, 0))
    for i in range(n - 1): put(d, 'p_linen', tube([(x0 + (i + t) * gap, .72 - .16 * (1 - (2 * t - 1) ** 2), 0) for t in np.linspace(0, 1, 11)], .016, 6, c=(.62, .50, .32)))
    return flat(d)


def arrow(s, k=.05): return Geo([(s * k * .7, .0, 0), (-s * k * .7, k * .8, 0), (-s * k * .7, -k * .8, 0)], [(0, 1, 2) if s > 0 else (0, 2, 1)])


def garden_sign(rows, w=1.16, y=1.02):
    """the resort's own signpost: a cream board of slats lettered in black with arrows, on a post that is cream above and black below; rows: [(text, -1 left | 1 right)]"""
    d = {}; hh = [.165 + .13 * t.count('\n') for t, _ in rows]; H = sum(hh) + .02; put(d, 'paint', box(-.05, .42, -.05, .05, y, .05, .004, 't', CREAM_), box(-.052, 0, -.052, .052, .42, .052, .004, 'b', BLACK_), box(-w / 2 - .02, y - .05, -.035, w / 2 + .02, y - .005, .045, .005, c=BLACK_), box(-w / 2, y, -.03, w / 2, y + H, .012, .003, c=tuple(np.multiply(CREAM_, .45)))); t = y + H - .01
    for (text, s), h in zip(rows, hh):
        put(d, 'paint', box(-w / 2, t - h + .005, .010, w / 2, t - .003, .034, .004, 'n', CREAM_)); lines = text.split('\n')
        for i, q in enumerate(lines): g = letters(q, .066, .002, 'fig', res=2, faces='front', align='LEFT'); k = min(1, (w - .24) / np.ptp(g.v[:, 0])); put(d, 'paint', at(g.scale(k, 1, 1), -w / 2 + .15 + (.06 if i else 0), t - h / 2 + (len(lines) - 1) * .065 - i * .13 - .033, .0345).tint(BLACK_))
        put(d, 'paint', at(arrow(s, .032), -w / 2 + .075, t - h / 2, .0365).tint(BLACK_)); t -= h
    return flat(d)


def notice(title, lines, w=.86, y=.86, h=.86):
    """a board with rules on two slim posts, front +z"""
    d = {}; put(d, 'p_wood', *[box(s * (w / 2 - .06) - .03, 0, -.03, s * (w / 2 - .06) + .03, y + h + .08, .03, .006, 'b', TEAK) for s in (-1, 1)]); put(d, 'paint', box(-w / 2, y, .03, w / 2, y + h, .055, .008, c=CREAM_), box(-w / 2 + .02, y + h - .20, .055, w / 2 - .02, y + h - .02, .060, .002, 'n', NAVY)); g = letters(title, .075, .002, 'figb', res=2, faces='front'); k = min(1, (w - .12) / np.ptp(g.v[:, 0])); put(d, 'paint', at(g.scale(k), 0, y + h - .145, .061).tint(WHITE_))
    for i, q in enumerate(lines): g = letters(q, .052, .002, 'fig', res=1, faces='front', align='LEFT'); k = min(1, (w - .16) / np.ptp(g.v[:, 0])); put(d, 'paint', at(g.scale(k, 1, 1), -w / 2 + .08, y + h - .31 - i * .105, .056).tint(BLACK_))
    return flat(d)


def cart(sign='ICE CREAM'):
    """a white ice cart on two spoked wheels with a handle, lids and a rail, to +z; 1.6 by .8"""
    d = {}; put(d, 'enamel', box(-.62, .42, -.34, .62, 1.0, .34, .05, c=(.82, .80, .74)), box(-.625, .56, -.345, .625, .64, .345, .02, c=(.78, .18, .24))); put(d, 'steel', box(-.66, 1.0, -.38, .66, 1.03, .38, .01), *[at(lathe([(.15, 0), (.15, .025), (.03, .035), (.03, .06), (0, .065)], 18), x, 1.03, 0) for x in (-.36, 0, .36)], tube([(.62, .86, -.26), (.86, .92, -.26), (.86, .92, .26), (.62, .86, .26)], .016, 8), tube([(-.55, .42, 0), (-.55, .06, 0)], .02, 8), *[at(tube([(math.cos(a) * .30, math.sin(a) * .30, 0) for a in np.linspace(0, 2 * math.pi, 29)[:-1]], .014, 6, True), .28, .32, z) for z in (-.40, .40)], *[tube([(.28, .32, z), (.28 + math.cos(a) * .3, .32 + math.sin(a) * .3, z)], .005, 4, caps=False) for z in (-.40, .40) for a in np.linspace(0, 2 * math.pi, 13)[:-1]], tube([(.28, .32, -.43), (.28, .32, .43)], .02, 8)); put(d, 'p_rubber', *[at(tube([(math.cos(a) * .315, math.sin(a) * .315, 0) for a in np.linspace(0, 2 * math.pi, 29)[:-1]], .012, 6, True, c=BLACK_), .28, .32, z) for z in (-.40, .40)])
    put(d, 'paint', at(letters(sign, .13, .006, 'yell' if sign.istitle() else 'figb', res=2), 0, .73, .345).tint((.62, .06, .12))); p = parasol(1.05, 2.05, (.78, .18, .24), WHITE_); [put(d, m, at(g, -.45, 0, -.1)) for m, g in p.items() if m != 'p_concrete']; return flat(d)


def buggy(c=(.72, .06, .05)):
    """the beach patrol's open buggy, front to +z, 1.4 by 2.4"""
    d = {}; tyre = [(.16, -.10), (.27, -.115), (.315, -.09), (.325, 0), (.315, .09), (.27, .115), (.16, .10)]; hub = [(0, .07), (.06, .075), (.08, .05), (.15, .06), (.165, .10)]
    for s in (-1, 1):
        for z in (.78, -.74): put(d, 'p_rubber', at(lathe(tyre, 22, BLACK_, rib=(22, .03)).turn(90, 'z').flip().flip(), s * .60, .325, z)); put(d, 'p_metal', at(lathe(hub[::-1], 14, ALU).turn(-90 * s, 'z'), s * .62, .325, z))
    put(d, 'p_gloss', box(-.50, .36, -1.05, .50, .52, 1.02, .05, c=c), at(slab([(-.40, 0), (.42, 0), (.40, .22), (.10, .34), (-.40, .36)], -.44, .44, .03, c, True).turn(-90), 0, .50, .72), box(-.62, .62, .52, .62, .68, 1.06, .03, c=c), box(-.62, .62, -1.04, .62, .68, -.46, .03, c=c), box(-.52, .52, -1.02, .52, .80, -.56, .04, c=c)); put(d, 'p_plastic', box(-.48, .50, -.52, .48, .56, .50, .01, c=(.05, .05, .055)))
    for x in (-.25, .25): put(d, 'p_leather', at(block(.42, .12, .46, bevel=.04, c=(.07, .07, .075)), x, .62, -.22), at(block(.40, .50, .10, bevel=.04, c=(.07, .07, .075)).turn(-12, 'x'), x, .72, -.46))
    for x in (-.52, .52): put(d, 'p_metal', tube([(x, .60, .58), (x, 1.15, .42), (x, 1.80, .24), (x, 1.86, .10), (x, 1.86, -.62), (x, 1.78, -.74), (x, .66, -.90)], .024, 8, c=BLACK_))
    put(d, 'p_metal', *[tube([(-.52, y, z), (.52, y, z)], .022, 8, c=BLACK_) for y, z in ((1.84, .16), (1.86, -.62), (1.15, .42))], tube([(-.25, .80, .52), (-.25, .98, .30)], .016, 6, c=BLACK_), at(tube([(math.cos(a) * .17, 0, math.sin(a) * .17) for a in np.linspace(0, 2 * math.pi, 21)[:-1]], .014, 6, True, c=BLACK_).turn(48, 'x'), -.25, .99, .28)); put(d, 'p_linen', box(-.56, 1.885, -.70, .56, 1.90, .22, .004, c=CREAM_)); put(d, 'glow_soft', *[at(disc(.075, 14).turn(90, 'x'), x, .66, 1.115) for x in (-.27, .27)]); put(d, 'p_metal', *[at(lathe([(.08, -.05), (.09, 0), (.078, .01)], 14, ALU).turn(90, 'x'), x, .66, 1.11) for x in (-.27, .27)]); put(d, 'paint', at(letters('BEACH PATROL', .085, .005, 'figb', res=2).turn(90), .502, .40, 0).tint(WHITE_), at(letters('BEACH PATROL', .085, .005, 'figb', res=2).turn(-90), -.502, .40, 0).tint(WHITE_)); return flat(d)


# ── built of sand ──
SAND_C = (.92, .88, .80)


def sand_tower(r, h, y=0, cone=True, n=14): return at(lathe([(r * 1.12, 0), (r * .98, h * .5), (r * .92, h * .9), (r * 1.06, h * .93), (r * 1.06, h), *([(r * .98, h), (.0, h + r * 1.9)] if cone else [(0, h)])], n, SAND_C, 30), 0, y, 0)


def mound(rx, rz, h, seed=1, n=26, m=7):
    """a low heap that runs out into the beach"""
    g = lathe([(1.0 - .125 * j, 0) for j in range(m)] + [(0, 0)], n, SAND_C, 80); x, z = g.v[:, 0].copy(), g.v[:, 2].copy(); r = np.hypot(x, z); g.v[:, 1] = h * np.clip(1 - r ** 2, 0, 1) ** 1.3 + .015 * flat_noise(x * rx, z * rz, .35, 3, seed) * (r < .97) - .01 * (r > .99); g.v[:, 0] = x * rx * (1 + .10 * np.sin(np.arctan2(z, x) * 3 + seed)); g.v[:, 2] = z * rz; return g


def resort_of_sand():
    """the hotel's tower with its three wings, 1.4 m, floors scratched in with a comb"""
    o = [mound(1.12, .92, .16, 3)]
    for a in (0, 120, 240):
        g = [box(-.13, 0, 0, .13, .84, .56, .012, 'bn', SAND_C)] + [box(-.137, .10 + i * .075, .02, .137, .128 + i * .075, .567, .004, 'n', tuple(np.multiply(SAND_C, .93))) for i in range(10)] + [box(-.10, .84, .06, .10, .90, .46, .01, 'b', SAND_C)]; o.append(at(join(g), 0, .10, 0, a))
    o += [at(sand_tower(.13, .20), 0, .96, 0)] + [at(sand_tower(.075, .17, cone=i % 2 == 0, n=10), math.sin(a) * .86, .04, math.cos(a) * .70) for i, a in enumerate(np.linspace(.35, 2 * math.pi + .35, 10)[:-1])] + [at(box(-.20, 0, -.04, .20, .14, .04, .01, 'b', SAND_C), math.sin(a) * .84, .02, math.cos(a) * .68, math.degrees(a)) for a in np.linspace(.35, 2 * math.pi + .35, 10)[:-1] + .35]; return dict(sand=join(o), paint=join([tube([(0, 1.4, 0), (0, 1.72, 0)], .006, 5, c=WHITE_)]), p_linen=join([quad((0, 1.60, .001), (.18, 1.66, .001), (.18, 1.70, .001), (0, 1.72, .001), c_=lin(0xc89a3a)), quad((.18, 1.66, -.001), (0, 1.60, -.001), (0, 1.72, -.001), (.18, 1.70, -.001), c_=lin(0xc89a3a))]))


def castle_of_sand():
    """a child's castle: keep, four towers, crenels, a gate and a moat, 2.2 by 1.7"""
    o = [mound(1.35, 1.1, .20, 9)]; w, d = .62, .46
    for x, z in ((-w, -d), (w, -d), (-w, d), (w, d)): o.append(at(sand_tower(.17, .50), x, .10, z))
    for a, b, r in ((0, d, 0), (0, -d, 0), (w, 0, 90), (-w, 0, 90)): L = w if r == 0 else d; o.append(at(join([box(-L, 0, -.07, L, .34, .07, .012, 'b', SAND_C)] + [box(q - .045, .34, -.07, q + .045, .41, .07, .006, 'b', SAND_C) for q in np.arange(-L + .16, L - .1, .16)]), a, .10, b, r))
    o += [at(box(-.24, 0, -.20, .24, .62, .20, .015, 'b', SAND_C), 0, .12, 0), at(sand_tower(.13, .26), 0, .74, 0), *[at(sand_tower(.06, .10, n=9), x, .74, z) for x in (-.18, .18) for z in (-.14, .14)]]; return dict(sand=join(o), p_plain=at(slab([(-.09, 0), (.09, 0), (.09, .12), (.05, .18), (0, .20), (-.05, .18), (-.09, .12)], 0, .004, .0, (.10, .07, .05)), 0, .12, d + .071))


def bucket(c=RED_): return dict(p_plastic=join([lathe([(0, 0), (.085, 0), (.115, .19), (.125, .19), (.125, .205), (.112, .205), (.082, .012), (0, .012)], 18, c), tube([(math.cos(a) * .12, .19 + math.sin(a) * .10, 0) for a in np.linspace(0, math.pi, 13)], .004, 5, c=WHITE_)]))


def stack_of_loungers(n=8):
    d = {}
    for i in range(n):
        y = .30 + i * .10; z = .015 * (i % 3); put(d, 'p_paint', *[box(s * .33 - .022, y - .03, -.95 + z, s * .33 + .022, y + .03, .95 + z, .01, c=WHITE_) for s in (-1, 1)], *[box(-.31, y - .02, q + z, .31, y + .02, q + .04 + z, .006, c=WHITE_) for q in (-.95, .91)]); put(d, 'p_linen', box(-.31, y + .012, -.91 + z, .31, y + .020, .91 + z, 0, c=lin(0xb9a88a)))
    for z in (-.6, .65): put(d, 'p_paint', *[tube([(s * .33, 0, z), (s * .33, .3, z)], .022, 8, c=WHITE_) for s in (-1, 1)])
    return flat(d)
