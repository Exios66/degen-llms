"""The present-day half of the house: guest rooms, corridors, the pale wing, the spa and what lies behind the scenes. Everything in metres, in the walk's axes, as in classic.py:
functions return {material: Geo}, their back on z = 0 or their middle at 0, looking +z, their foot at y = 0."""
import math
import numpy as np, shapely as sh
from classic import *
from hall import poly, plan, ground, sides, openings, gap, rug, at3

WALNUT, OAK, TEAK, EBONY = (lin(0x6f4a31), lin(0xb08c63), lin(0x8f6640), lin(0x2e2420)); WOOD = lambda c, k=1.0: tuple(min(1.6, v / .36 * k) for v in c)      # p_wood is grey: a mean of about .36 in light
TAUPE, LINEN, STONE, INK = lin(0xb9a992), lin(0xe2d8c6), lin(0xcfc6b8), lin(0x23272c)
cloth = lambda c: tuple(v / .68 for v in c)      # for p_linen, p_velvet, p_boucle


def lay(R, d, dens=24, x=0, y=0, z=0, r=0, s=1, bare=('glass', 'city_glass', 'brass', 'bronze', 'p_chrome', 'p_steel', 'p_metal', 'iron', 'milk', 'p_flame', 'p_glow', 'glow_warm', 'glow_soft', 'p_soft', 'p_screen', 'p_leaf'), **k):
    """puts a thing down; bare materials take the light from the air"""
    [R.add(m, at(join(g) if isinstance(g, list) else g, x, y, z, r, s), dens=0 if m in bare else dens, **k) for m, g in d.items()]


def grid(f, nu, nv, c=(1, 1, 1), smooth=60, uv=None, plane=None):
    """a sheet from f(u, v) with u, v 0..1, u to the right and v up as one looks at it"""
    P = [[np.array(f(i / nu, j / nv), float) for i in range(nu + 1)] for j in range(nv + 1)]; V = [p for r in P for p in r]; n = nu + 1; F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(nv) for i in range(nu)]
    if uv is None: a = np.concatenate([[0], np.cumsum([np.linalg.norm(P[nv // 2][i + 1] - P[nv // 2][i]) for i in range(nu)])]); b = np.concatenate([[0], np.cumsum([np.linalg.norm(P[j + 1][nu // 2] - P[j][nu // 2]) for j in range(nv)])]); W = [(a[i], b[j]) for j in range(nv + 1) for i in range(nu + 1)]
    else: W = [uv(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    g = Geo(V, F, [[W[k] for k in p] for p in F], c, smooth); return g.plane(*plane) if plane else g


# ── floors ──
def boards(shape, w=.19, l=2.1, seed=3, vary=.13, joint=.0012, y=0.0, across=False):
    """planks running north and south (or across), each row shifted, each plank its own piece of wood -> for p_wood, floor_wood"""
    g = np.random.default_rng(seed); s = affinity.rotate(shape, 90, origin=(0, 0)) if across else shape; x0, z0, x1, z1 = s.bounds; out = []; shapely.prepare(s)
    for i in range(math.ceil((x1 - x0) / w)):
        z = z0 - g.random() * l
        while z < z1:
            q = sh.box(x0 + i * w, z, x0 + (i + 1) * w, z + l * (.7 + .5 * g.random())); z = q.bounds[3]
            if not shapely.intersects(s, q): continue
            if not shapely.contains(s, q): q = q.intersection(s)
            for p in getattr(q, 'geoms', [q]):
                if p.geom_type != 'Polygon' or p.area < 2e-3: continue
                p = p.buffer(-joint, join_style='mitre'); p.is_empty or out.append((affinity.rotate(p, -90, origin=(0, 0)) if across else p, g.random(2) * 3, 1 if across else 0, 1 + (g.random() - .5) * 2 * vary))
    return mosaic(out, y)


def clad(basis, w, h, tw=.9, th=1.8, holes=(), seed=1, vary=.05, y0=0.0, joint=.0015, c=(1, 1, 1), size=2.4):
    """a wall faced with slabs, each its own piece of the stone, from y0 to h"""
    o, U, V, N = basis; g = np.random.default_rng(seed); out = []; n = max(1, round(w / tw)); m = max(1, round((h - y0) / th)); tw, th = w / n, (h - y0) / m; full = sh.unary_union([sh.box(*q) for q in holes]) if holes else None
    for i in range(n):
        for j in range(m):
            q = sh.box(i * tw, y0 + j * th, (i + 1) * tw, y0 + (j + 1) * th).buffer(-joint, join_style='mitre'); q = q.difference(full) if full is not None else q; s = g.random(2) * size; k = 1 + (g.random() - .5) * 2 * vary
            for p in getattr(q, 'geoms', [q]):
                if p.geom_type != 'Polygon' or p.area < 1e-4: continue
                for r in ([p] if len(p.exterior.coords) == 5 and not p.interiors else rects(p)): a = np.array(r.exterior.coords)[:-1]; a = a if np.sum(a[:, 0] * np.roll(a[:, 1], -1) - np.roll(a[:, 0], -1) * a[:, 1]) > 0 else a[::-1]; out.append(Geo([o + U * u + V * v for u, v in a], [tuple(range(len(a)))], [a + s], tuple(np.multiply(c, k))))
    back = quad(o + V * y0 - N * .002, o + U * w + V * y0 - N * .002, o + U * w + V * h - N * .002, o + V * h - N * .002, c_=tuple(np.multiply(c, .5))) if not holes else None; g = join(out).plane(U, V); return g + back if back is not None else g


def rects(p):
    """a shape of right angles as rectangles"""
    xs = sorted({round(x, 5) for r in [p.exterior, *p.interiors] for x, _ in r.coords}); ys = sorted({round(y, 5) for r in [p.exterior, *p.interiors] for _, y in r.coords}); return [sh.box(a, c, b, d) for a, b in zip(xs, xs[1:]) for c, d in zip(ys, ys[1:]) if p.contains(sh.Point((a + b) / 2, (c + d) / 2))]


# ── ceilings ──
def cove(R, x0, z0, x1, z1, y, rise=.24, ledge=.17, c=LINEN, power=.9, color=(1, .80, .58), layer='always', line='brass', dens=18, under=None):
    """a field of the ceiling at y raised by `rise`, light from a hidden ledge all round it (leave the hole x0..z1 in the soffit)"""
    p = inside(x0, z0, x1, z1); u = lambda P: [(a, y + b) for a, b in P]; R.add('plaster', sweep(u([(-ledge, rise), (-ledge, .06), (-.012, .06), (0, .05), (0, 0)]), p, True, c=c), dens=dens); R.add('plaster', soffit(y + rise, (x0 - ledge, z0 - ledge, x1 + ledge, z1 + ledge), (), under or c), dens=dens)
    line and R.add(line, sweep([(0, y + .012), (.006, y + .008), (.006, y - .006), (-.02, y - .008), (-.02, y)], p, True), dens=0)
    if power:
        for a, b, to, L in (((x0 + x1) / 2, z0 - ledge * .55, (0, .55, .8), x1 - x0), ((x0 + x1) / 2, z1 + ledge * .55, (0, .55, -.8), x1 - x0), (x0 - ledge * .55, (z0 + z1) / 2, (.8, .55, 0), z1 - z0), (x1 + ledge * .55, (z0 + z1) / 2, (-.8, .55, 0), z1 - z0)): R.lamp('area', layer=layer, at=(a, y + .085, b), to=to, power=power * L * .16, size=(L, .03), color=color)


CAN = disc(.042, 14).flip(); RING = lathe([(.066, .0), (.064, -.006), (.045, -.004), (.043, .03)], 16).flip()
def down(R, x, y, z, power=6, angle=62, color=(1, .86, .68), layer='always', to=None, rim='p_steel', blend=.8, **k):
    """a small lamp let into a ceiling at y"""
    f = {} if layer == 'always' else {'lamp': layer}; R.add('glow_warm', at(CAN, x, y + .022, z), dens=0, **f); R.add(rim, at(RING, x, y, z), dens=0); R.lamp('spot', layer=layer, at=(x, y - .012, z), power=power, angle=angle, blend=blend, radius=.045, color=color, **({'to': to} if to else {}), **k)


def grille(w, h=.12, n=None):
    """an outlet of the air conditioning: slots in a slim frame, on a wall or, turned, in a ceiling"""
    d = {}; put(d, 'p_dark', quad((-w / 2, 0, .001), (w / 2, 0, .001), (w / 2, h, .001), (-w / 2, h, .001), c_=(.12, .12, .12))); n = n or max(2, round(h / .022)); put(d, 'plaster', *[box(-w / 2, h * (i + .5) / n - .004, .001, w / 2, h * (i + .5) / n + .004, .012, 0, 'nwe', LINEN) for i in range(n)], sweep([(0, .002), (.0, .014), (.02, .014), (.022, 0)], rect(-w / 2, 0, w / 2, h), True, wall(0, 0, 0, 0), c=LINEN)); return flat(d)


# ── cloth ──
def drape(w, h, folds=None, deep=.055, tie=None, side=1, c=TAUPE, seed=1, foot=.01, nv=None):
    """a curtain w wide and h high hanging in folds from y = h; tie = (height, share of the width left there): held back towards `side` (1 right, -1 left). Seen from the front only"""
    g = np.random.default_rng(seed); n = folds or max(3, round(w / .13)); ph = np.cumsum(.8 + .4 * g.random(n + 1)); ph = (ph - ph[0]) / (ph[-1] - ph[0]); am = .75 + .5 * g.random(n + 1); nu = n * 7; nv = nv or (18 if tie else 5)
    def f(u, v):
        y = foot + (h - foot) * v; k = np.interp(u, np.linspace(0, 1, n + 1), ph); t = u * n; a = np.interp(u, np.linspace(0, 1, n + 1), am); z = math.sin(2 * math.pi * t); z = deep * a * (.55 * z + .45 * math.copysign(abs(z) ** .55, z)) * (1 - .35 * v); x = (k - .5) * w + .012 * math.sin(3 * v + 9 * u)
        if tie:
            ht, q = tie; d = y - ht; s = 1 - (1 - q) * math.exp(-(d / (.62 * (h - ht) if d > 0 else .8 * ht)) ** 2 * (1.6 if d > 0 else .55)); edge = w / 2 * side; x = edge + (x - edge) * s; z = z * (.55 + .45 * s) + .05 * (1 - s) + .02 * (1 - s) * math.sin(math.pi * u)
        return x, y, z + deep
    g = grid(f, nu, nv, c, 70, plane=((1, 0, 0), (0, 1, 0))); L = np.linalg.norm(np.diff([f(i / nu, .9) for i in range(nu + 1)], axis=0), axis=1); a = np.r_[0, np.cumsum(L)]; g.uv = [np.array([(a[k % (nu + 1)], (k // (nu + 1)) / nv * h) for k in p]) for p in g.f]; return g


def tieback(x, y, w=.34): return tube([(x - w / 2, y + .05, .02), (x - w / 2 + .02, y, .16), (x, y - .04, .19), (x + w / 2 - .02, y, .16), (x + w / 2, y + .05, .02)], .013, 6)


def pad(w, h, d=.06, c=TAUPE, k=5, n=6):
    """an upholstered field, w x h, its middle at 0, puffed up by d"""
    f = lambda u: 1 - abs(2 * u - 1) ** k; s = lambda u: .5 - .5 * math.cos(math.pi * u); e = lambda u: (s(u) + u) / 2
    return grid(lambda u, v: ((e(u) - .5) * w, (e(v) - .5) * h, d * (f(e(u)) * f(e(v))) ** .5), n, n, c, 60, plane=((1, 0, 0), (0, 1, 0)))


def pillow(w, h, d, c=(1, 1, 1), n=8, seed=0):
    """a cushion lying flat, its middle at 0, seen from above and the sides"""
    g = np.random.default_rng(seed); a = g.random(4) * 6; q = lambda u: (abs(2 * u - 1)) ** 3.2; f = lambda u, v: max(0, (1 - q(u)) * (1 - q(v))) ** .42 * (1 + .05 * math.sin(7 * u + a[0]) * math.sin(6 * v + a[1])); pinch = lambda u, v: 1 - .07 * (1 - (2 * v - 1) ** 2)
    top = grid(lambda u, v: ((u - .5) * w * (1 - .06 * (1 - (2 * v - 1) ** 2) * -1 if False else pinch(u, v)), d * .5 * f(u, v), (.5 - v) * h * pinch(v, u)), n, n, c, 70); low = top.copy().scale(1, -1, 1); return join([top, low]).move(0, d / 2, 0)


def folded(w, d, h, n=4, c=(1, 1, 1)):
    """a pile of folded cloth"""
    return join([box(-w / 2 + .006 * (i % 2), h * i / n + .002, -d / 2 + .004 * ((i * 3) % 2), w / 2 - .005 * ((i + 1) % 2), h * (i + 1) / n - .001, d / 2 - .003 * (i % 3), h / n * .42, 'b' if i == 0 else '', c) for i in range(n)])


def robe(c=(1, 1, 1), h=1.15, w=.46, seed=0):
    """a bathrobe on its hook, the hook at y = 0"""
    g = np.random.default_rng(seed); a = g.random() * 6; W = lambda v: w * (.34 + .55 * min(1, (1 - v) * 3.2) ** .6 + .11 * (1 - v)); body = grid(lambda u, v: ((u - .5) * W(v), -h * (1 - v), .035 + .10 * math.sin(math.pi * u) ** .5 * min(1, (1 - v) * 4 + .15) + .022 * math.sin(9 * u * math.pi + a) * (1 - v) ** .6), 28, 10, c, 70, plane=((1, 0, 0), (0, 1, 0))); d = {}; put(d, 'p_boucle', body)
    for s in (-1, 1): put(d, 'p_boucle', tube([(s * w * .30, -.10, .06), (s * w * .47, -.30, .07), (s * w * .50, -.62, .07)], [.055, .068, .075], 9, c=tuple(np.multiply(c, .96))), tube([(0, -.02, .05), (s * .07, -.08, .115), (s * .035, -.36, .145), (s * .03, -h * .97, .14)], [.024, .032, .032, .03], 7, c=c))
    put(d, 'p_boucle', tube([(-w * .4, -.50, .07), (0, -.51, .165), (w * .4, -.50, .07)], .022, 7, c=tuple(np.multiply(c, .94))), tube([(.03, -.52, .175), (.05, -.84, .165)], .015, 6, c=c), tube([(-.02, -.52, .175), (-.05, -.78, .165)], .015, 6, c=c)); return flat(d)


# ── furniture and fittings ──
def cabinet(w, h, d, doors_=3, c=WOOD(WALNUT), top='marble_black', legs=.1, reveal_=True, topc=(1, 1, 1), n=None):
    """a low cupboard: veneered fronts with fine joints, a stone top, a recessed foot; back on z = 0"""
    o = {}; put(o, 'p_dark', box(-w / 2 + .05, 0, .04, w / 2 - .05, legs, d - .06, 0, 'tb', (.2, .18, .17))); put(o, 'p_wood', box(-w / 2, legs, 0, w / 2, h - .03, d - .022, .003, 'n', c)); m = doors_; k = w / m
    for i in range(m): put(o, 'p_wood', box(-w / 2 + k * i + .003, legs + .004, d - .021, -w / 2 + k * (i + 1) - .003, h - .055, d, .002, 'n', tuple(np.multiply(c, 1 + .05 * ((i * 7) % 3 - 1))))); put(o, 'brass', box(-w / 2 + k * i + .02, h - .052, d - .016, -w / 2 + k * (i + 1) - .02, h - .040, d - .002, .001, 'n'))
    put(o, top, box(-w / 2 - .008, h - .03, 0, w / 2 + .008, h, d + .01, .003, 'n', topc)); return flat(o)


def basin(r=.21, h=.13):
    """a bowl of white stone standing on a counter"""
    return {'p_porcelain': lathe([(.10, 0), (r * .82, .012), (r * .97, .05), (r, h - .004), (r - .004, h), (r - .014, h - .002), (r - .022, h - .03), (r * .78, .035), (.03, .022), (.0, .022)], 32, smooth=60), 'p_chrome': at(lathe([(.022, 0), (.02, .004), (0, .005)], 12), 0, .023, 0)}


def mixer(h=.27, reach=.15):
    """a tall tap, spout to +z"""
    p = [(0, 0, 0), (0, h * .8, 0)] + [(0, h * .8 + .05 * math.sin(a), .05 - .05 * math.cos(a)) for a in np.linspace(.3, math.pi / 2, 4)] + [(0, h * .8 + .05, reach), (0, h * .8 + .02, reach + .012)]; return {'p_chrome': join([tube(p, .011, 8), lathe([(.026, 0), (.026, .008), (.014, .012)], 14), tube([(.012, .07, 0), (.055, .085, 0)], .006, 6)])}


def tub(l=1.75, w=.82, h=.58, c=(1, 1, 1), water=None):
    """a free-standing bath of cast stone, long side along x"""
    def ring(k, y, n=48): return [(l / 2 * k[0] * math.copysign(abs(math.cos(t)) ** .82, math.cos(t)), y, -w / 2 * k[1] * math.copysign(abs(math.sin(t)) ** .82, math.sin(t))) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    prof = [((.76, .74), 0), ((.80, .78), .02), ((.88, .86), h * .45), ((.97, .96), h * .85), ((1.0, 1.0), h - .015), ((1.0, 1.0), h), ((.965, .93), h), ((.95, .91), h - .02), ((.90, .84), h * .55), ((.80, .70), .17), ((.62, .5), .12)]; n = 48; V = [p for k, y in prof for p in ring(k, y)]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)] + [tuple((len(prof) - 1) * n + i for i in range(n))]; g = {'p_porcelain': Geo(V, F, c=c, smooth=50)}
    if water: k = np.interp(water, [q[1] for q in prof[6:]][::-1], [q[0][0] for q in prof[6:]][::-1]), np.interp(water, [q[1] for q in prof[6:]][::-1], [q[0][1] for q in prof[6:]][::-1]); g['water_bath'] = Geo(ring((k[0] * .995, k[1] * .995), water), [tuple(range(n))])
    return g


def ball(r, n=10, squash=(1, 1, 1), c=(1, 1, 1)): return lathe([(r * math.sin(a), -r * math.cos(a)) for a in np.linspace(0, math.pi, n)], n * 2, c, 80).scale(*squash) if squash != (1, 1, 1) else lathe([(r * math.sin(a), -r * math.cos(a)) for a in np.linspace(0, math.pi, n)], n * 2, c, 80)


def duck(s=1.0):
    """the duck that judges nobody"""
    y = lin(0xf2c21a); g = join([ball(.045, 9, (1, .72, 1.25), y).move(0, .03, 0), ball(.028, 9, (1, 1, 1), y).move(0, .082, .03), lathe([(.03, 0), (.018, .025), (0, .045)], 10, y).turn(-55, 'x').move(0, .035, -.045)]); return {'p_gloss': join([g.scale(s), at(ball(.013, 6, (1.3, .45, 1.4), lin(0xe0661a)), 0, .078, .058, 0, s if s != 1 else 1), *[at(ball(.0045, 5, (1, 1, 1), (.01, .01, .01)), q * .012, .092, .054) for q in (-1, 1)]])}


def shower(w=1.4, d=1.4, h=2.35, glass=True):
    """a walk-in shower against the wall behind it and the wall at its right (+x): stone tray, glass in front and at the left, rain head"""
    o = {}; put(o, 'marble_white', box(-w / 2, 0, 0, w / 2, .05, d, .006, 'ne', lin(0xd8d4cc))); put(o, 'p_steel', box(-.3, .05, d * .5 - .03, .3, .053, d * .5 + .03, 0, 'b'))
    put(o, 'glass', *[q for q in (quad((-w / 2 + .012, .06, 0), (-w / 2 + .012, .06, d), (-w / 2 + .012, h, d), (-w / 2 + .012, h, 0)).flip(), quad((-w / 2, .06, d), (.05, .06, d), (.05, h, d), (-w / 2, h, d)))]); put(o, 'p_steel', box(-w / 2, .05, d - .012, .05, .062, d + .008), box(-w / 2, h, d - .012, .05, h + .02, d + .008), box(-w / 2, h, 0, -w / 2 + .02, h + .02, d), box(-w / 2, .05, 0, -w / 2 + .02, .062, d), box(-w / 2 - .004, .05, d - .014, -w / 2 + .018, h + .02, d + .01), box(.04, .05, d - .012, .055, h + .02, d + .008))
    put(o, 'p_chrome', tube([(.25, 2.2, .01), (.25, 2.2, .42)], .012, 8), at(lathe([(.0, .0), (.14, .0), (.145, .012), (.05, .022), (.013, .05)], 28), .25, 2.13, .42), lathe([(.03, 0), (.03, .02)], 12).turn(90, 'x').move(.25, 1.1, 0), tube([(.25, 1.1, .02), (.25, 1.1, .05)], .02, 10), tube([(.05, 1.0, .03), (.05, 1.75, .03)], .009, 8), tube([(.05, 1.62, .04), (.05, 1.70, .12)], [.012, .03], 10)); return flat(o)


def candle_box(h=.42, w=.2, metal='bronze'):
    """a lantern of metal and glass with a candle in it, to stand on the floor"""
    o = {}; s = w / 2; put(o, metal, box(-s, 0, -s, s, .02, s, .003), box(-s, h - .02, -s, s, h, s, .003), *[box(x - .007, .02, z - .007, x + .007, h - .02, z + .007) for x in (-s + .007, s - .007) for z in (-s + .007, s - .007)], at(lathe([(w * .55, 0), (w * .3, .05), (.02, .07), (0, .07)], 4, smooth=10).turn(45), 0, h, 0), tube([(0, h + .07 + .03 * (1 - math.cos(t)), .03 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 10)], .004, 5)); put(o, 'glass', *[quad((-s + .01, .02, s - .006), (s - .01, .02, s - .006), (s - .01, h - .02, s - .006), (-s + .01, h - .02, s - .006)).turn(90 * i) for i in range(4)]); return merge_({'p': flat(o), 'c': candle(.035, h * .42, .02)})


def candle(r=.03, h=.12, y=0.0):
    """a pillar candle with its flame"""
    return {'p_soft': lathe([(r, 0), (r, h), (r * .82, h + .003), (r * .7, h - .006), (0, h - .01)], 14, tuple(np.multiply(lin(0xf3dfb8), .28))).move(0, y, 0), 'p_glow': at(lathe([(.0, 0), (.0075, .009), (.0065, .02), (0, .044)], 8, (1, .56, .16)), 0, y + h + .004, 0)}


def merge_(parts):
    o = {}; [put(o, m, g) for d in parts.values() for m, g in d.items()]; return flat(o)


def room_door(number='', hinge=1, w=.96, h=2.16, c=WOOD(WALNUT), tag=None):
    """a guest room's door in its frame of dark bronze: veneer, lever, reader, spy hole, number beside it"""
    b = wall(-w / 2, 0, 0, 0); o = {}; put(o, 'bronze', sweep([(0, 0), (0, .035), (.012, .042), (.055, .042), (.065, .03), (.065, 0)], [(0, 0), (0, h), (w, h), (w, 0)], False, b, 24)); put(o, 'p_wood', quad((-w / 2, .008, .012), (w / 2, .008, .012), (w / 2, h, .012), (-w / 2, h, .012), c_=c)); put(o, 'brass', *[box(-w / 2 + .02, y, .0125, w / 2 - .02, y + .006, .0135, 0, 'n') for y in (.42, 1.68)]); x = (w / 2 - .09) * hinge
    put(o, 'p_steel', box(x - .034, .92, .012, x + .034, 1.18, .032, .006, 'n'), tube([(x, .99, .03), (x, .99, .075), (x - .13 * hinge, .99, .08)], .010, 7), at(lathe([(0, .006), (.010, .006), (.012, 0)][::-1], 10).turn(90, 'x'), 0, 1.52, .012)); put(o, 'p_dark', box(x - .022, 1.10, .032, x + .022, 1.165, .0335, 0, 'n', (.05, .05, .05))); put(o, 'p_glow', box(x - .004, 1.085, .032, x + .004, 1.09, .0335, 0, 'n', (.02, .5, .08)))
    if tag: put(o, 'p_paint', box(x - .13 * hinge - .045, .78, .086, x - .13 * hinge + .045, 1.02, .088, 0, '', lin(tag)))
    return flat(o)


def room_number(text, w=.2):
    """the lit plate beside a guest room"""
    o = {'bronze': box(-w / 2 - .02, -.09, 0, w / 2 + .02, .09, .022, .004, 'n')}; o['p_soft'] = at(letters(text, .046, .003, 'fig', res=2, faces='front'), 0, .012, .0225).tint((.9, .72, .48)); o['brass'] = box(-w / 2, -.03, .022, w / 2, -.026, .024, 0, 'n'); return o


def shade(r0=.2, r1=.16, h=.24, c=(1, .72, .44), n=24):
    """a drum of cloth lit from within, its foot at 0; with white discs above and below"""
    return {'p_soft': join([lathe([(r0, 0), (r1, h)], n, tuple(np.multiply(c, .55)), 60), disc(r0 * .98, n, .012, c=tuple(np.multiply(c, 1.0))).flip()]), 'brass': join([lathe([(r0 + .002, -.004), (r0 + .003, .008)], n), lathe([(r1 + .002, h - .008), (r1 + .003, h + .004)], n)])}


def picture_lamp(w=.4): return {'brass': join([tube([(-w / 2, .1, .13), (w / 2, .1, .13)], .012, 8), tube([(0, 0, 0), (0, .09, .03), (0, .12, .12)], .006, 6)])}


def reeds(w, h, n=None, d=.018, c=WOOD(WALNUT), mat='p_wood'):
    """a wall of half-round staves"""
    n = n or round(w / .045); k = w / n; P = []
    for i in range(n): P += [((i + .5) * k - .5 * k * math.cos(a) * .96, d * math.sin(a)) for a in np.linspace(0, math.pi, 5)]
    v = [(x - w / 2, y, z) for y in (0, h) for x, z in P]; m = len(P); F = [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)]; g = Geo(v, F, None, c, 50); return {mat: g.plane((1, 0, 0), (0, 1, 0))}


# ── machines, brass and deco ──
def plate(shape, h, y=0.0, c=(1, 1, 1), low=False):
    """a flat piece cut from a sheet h thick, lying at y"""
    P = [shapely.geometry.polygon.orient(p, 1.0) for p in poly(shape).geoms]; g = [mosaic([(p, (0, 0), 0, 1.0) for p in P], y + h)]
    for p in P:
        for r in [p.exterior, *p.interiors]: q = [tuple(a) for a in np.array(r.coords)[:-1]]; g.append(sweep([(0, y), (0, y + h)], q[::-1], True, smooth=20))
    low and g.append(mosaic([(p, (0, 0), 0, 1.0) for p in P], y).flip()); return join(g).tint(c)


def cog(r, n, bore=.12, spokes=5):
    """the outline of a toothed wheel with spokes"""
    t = 2 * math.pi * r / n * .5; a = []
    for i in range(n):
        b = 2 * math.pi * i / n; w = t / r / 2; a += [(math.cos(b + k * w) * q, math.sin(b + k * w) * q) for k, q in ((-1.25, r - t * .7), (-.6, r + t * .55), (.6, r + t * .55), (1.25, r - t * .7))]
    s = sh.Polygon(a); rim, hub = r - t * 2.0, max(bore * r * 2.2, .02); out = s.difference(sh.Point(0, 0).buffer(rim, quad_segs=10)).union(sh.Point(0, 0).buffer(hub, quad_segs=8)); 
    for i in range(spokes): b = 2 * math.pi * i / spokes; out = out.union(sh.LineString([(0, 0), (math.cos(b) * (rim + .004), math.sin(b) * (rim + .004))]).buffer(max(.006, r * .05), cap_style='flat'))
    return out.difference(sh.Point(0, 0).buffer(bore * r, quad_segs=6)).buffer(0)


def fan(r, n=9, r0=.18, gap_=.35):
    """a deco sunburst standing on y = 0, its middle at x = 0: {'goldleaf', 'marble_black'}"""
    g = []; D = math.pi / n
    for i in range(n): a, b = D * (i + gap_ / 2), D * (i + 1 - gap_ / 2); L = r * (1 if i % 2 == 0 else .8); g.append(Geo([(math.cos(a) * r * r0, math.sin(a) * r * r0, .004), (math.cos(a) * L, math.sin(a) * L, .004), (math.cos(b) * L, math.sin(b) * L, .004), (math.cos(b) * r * r0, math.sin(b) * r * r0, .004), (math.cos((a + b) / 2) * L * .97, math.sin((a + b) / 2) * L * .97, .02), (math.cos((a + b) / 2) * r * r0, math.sin((a + b) / 2) * r * r0, .012)], [(0, 1, 4, 5), (5, 4, 2, 3)], c=(1, 1, 1)))
    return {'goldleaf': join([*g, tube([(math.cos(t) * r * 1.06, math.sin(t) * r * 1.06, .006) for t in np.linspace(0, math.pi, 20)], .010, 5), tube([(-r * 1.08, 0, .006), (r * 1.08, 0, .006)], .010, 5), at(lathe([(r * r0 * .8, 0), (r * r0 * .5, .03), (0, .04)], 14).turn(90, 'x'), 0, .012, .002)])}


def scallops(shape, r, seed=0):
    """a carpet of deco fans in rows: returns shapes for (ground, rays, line)"""
    x0, z0, x1, z1 = shape.bounds; line, ray = [], []
    for j in range(math.floor(z0 / r), math.ceil(z1 / r) + 2):
        for i in range(math.floor(x0 / r / 2) - 1, math.ceil(x1 / r / 2) + 1):
            cx = i * 2 * r + (r if j % 2 else 0); cz = j * r; vis = lambda q: q
            D = sh.Point(cx, cz).buffer(r, quad_segs=10); below = sh.unary_union([sh.Point(cx + d, cz + r).buffer(r, quad_segs=10) for d in (-r, r)] + [sh.Point(cx, cz + 2 * r).buffer(r, quad_segs=10)]); up = sh.box(cx - r, cz - r, cx + r, cz + r); own = D.intersection(up).difference(below)
            for k in range(5): a = math.radians(-90 + (k - 2) * 26); q = sh.Polygon([(cx + math.cos(a - .05) * r * .30, cz + math.sin(a - .05) * r * .30), (cx + math.cos(a - .13) * r * .80, cz + math.sin(a - .13) * r * .80), (cx + math.cos(a) * r * .86, cz + math.sin(a) * r * .86), (cx + math.cos(a + .13) * r * .80, cz + math.sin(a + .13) * r * .80), (cx + math.cos(a + .05) * r * .30, cz + math.sin(a + .05) * r * .30)]); ray.append(q.intersection(own))
            line.append(D.difference(sh.Point(cx, cz).buffer(r * .92, quad_segs=10)).intersection(own))
    L = sh.unary_union(line).intersection(shape); A = sh.unary_union(ray).intersection(shape).difference(L); return shape.difference(L).difference(A), A, L


def woven(shape, r, ground_, ray, line, y=.012, edge=None):
    """that carpet, laid: -> carpet_cut"""
    if edge: rim = shape.difference(shape.buffer(-.14, join_style='mitre')); rim2 = shape.buffer(-.14, join_style='mitre').difference(shape.buffer(-.18, join_style='mitre')); shape = shape.buffer(-.18, join_style='mitre')
    a, b, c = scallops(shape, r); one = lambda q, t, i: slabs(poly(q.buffer(0)), None, None, i, 0, vary=0, y=y).tint(t); return join([one(a, ground_, 1), one(b, ray, 2), one(c, line, 3), *([one(rim, edge, 4), one(rim2, line, 5)] if edge else [])])


def chandelier(rings=((.95, .0, 56), (.70, -.30, 42), (.44, -.60, 28)), L=.46, rod=1.2):
    """tiers of glass rods hung from brass hoops, light behind them; hangs from y = 0"""
    o = {}; top = -rod
    for r, y, n in rings:
        y += top; put(o, 'brass', sweep([(-.012, y), (-.012, y + .05), (.012, y + .05), (.012, y)], [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)], True, smooth=60), sweep([(.012, y), (-.012, y)], [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)], True, smooth=60))
        for i in range(n): a = 2 * math.pi * i / n; h = L * (1 if i % 2 else .86); put(o, 'p_soft', at(lathe([(0, -h), (.016, -h + .012), (.018, 0)], 6, (.95, .66, .38)), r * math.cos(a), y, r * math.sin(a)))
        for i in range(3): a = 2 * math.pi * i / 3 + r; put(o, 'brass', tube([(r * math.cos(a), y + .05, r * math.sin(a)), (.03 * math.cos(a), -.25, .03 * math.sin(a))], .005, 5))
    put(o, 'brass', tube([(0, -.02, 0), (0, -.32, 0)], .02, 10), at(lathe([(.05, -.05), (.16, -.03), (.17, 0)], 24), 0, 0, 0)); return flat(o)
