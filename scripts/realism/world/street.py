"""Streets and forecourts: road, kerbs with gutters and drains, slabs, planters, basins, walls, canopies, gates, a bus shelter, signs. Same rules as classic.py: metres, the walk's axes, {material: Geo}."""
import shapely as sh
from classic import *

STONE, SAND_, PALE, TERRA = lin(0xd8c6a4), lin(0xcdb48a), lin(0xe9dfcb), lin(0xb98563)
DROP = .13      # the road lies this much below the pavement


def pieces(a, b, step=3.0, gap=.006):
    """a way cut into lengths with a joint between them"""
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); n = max(1, round(L / step)); u = (b - a) / L; return [(a + u * (L * i / n + gap / 2), a + u * (L * (i + 1) / n - gap / 2)) for i in range(n)]


KERB = [(-.16, 0), (-.03, 0), (-.012, -.004), (0, -.018), (.012, -.06), (.02, -DROP + .012), (.03, -DROP + .010), (.46, -DROP + .014), (.47, -DROP - .02)]


def kerb(path, seed=1, dip=()):
    """kerbstone and gutter along the walk's edge, the road on the left of the way; dip: [(from, to)] metres along the way where it is let down for wheels"""
    g = np.random.default_rng(seed); out = []; s = 0
    for a, b in zip(path, path[1:]):
        for p, q in pieces(a, b):
            L = np.linalg.norm(q - p); m = s + L / 2; low = any(x0 - .1 < m < x1 + .1 for x0, x1 in dip); k = 1 + .11 * (g.random() - .5) * 2; prof = [(x, max(-DROP + .012, y * (1 if not low else 0) - (DROP - .03 if low and x > -.1 else 0))) if x < .025 else (x, y) for x, y in KERB]; out.append(sweep(prof, [p, q], False, c=(k, k, k), smooth=50)); s += L + .006
    return join(out)


def ground(shape, y, tint=(1, 1, 1), sheet=None): return mosaic([(shape, (0, 0), 0, 1.0)], y, sheet).tint(tint)


def carpet_of(shape, y, tints, tile, seed, joint=.003, turn=0, origin=(0, 0), vary=.07, y0=.008):
    """slabs in several tints, over a dark bed that shows in the joints -> (slabs, bed)"""
    g = np.random.default_rng(seed); s = slabs(shape, tile, None, seed, joint, origin, turn, vary, 2.2, y, None); t = [tints[int(i)] for i in g.integers(len(tints), size=len(s.f))]; s.c = [tuple(np.multiply(a, b)) for a, b in zip(s.c, t)]; return s


def drain(x, z, y, w=.62, d=.34):
    """a cast iron grate in the gutter"""
    o = [box(x - w / 2, y - .004, z - d / 2, x + w / 2, y + .006, z - d / 2 + .03), box(x - w / 2, y - .004, z + d / 2 - .03, x + w / 2, y + .006, z + d / 2)]; n = 11
    for i in range(n + 1): u = x - w / 2 + (w - .022) * i / n; o.append(box(u, y - .004, z - d / 2, u + .022, y + .005, z + d / 2, 0, 'b'))
    return {'iron': join(o), 'marble_black': quad((x - w / 2, y - .003, z + d / 2), (x + w / 2, y - .003, z + d / 2), (x + w / 2, y - .003, z - d / 2), (x - w / 2, y - .003, z - d / 2), c_=(.2, .2, .2))}


def manhole(x, z, y, r=.33):
    o = [at(disc(r, 28, .004), x, y, z), at(lathe([(r + .035, 0), (r + .035, .006), (r + .006, .006), (r + .004, .002)][::1], 28), x, y, z)]
    for i in range(-4, 5):
        for j in range(-4, 5):
            if i * i + j * j < 17: o.append(at(block(.045, .004, .045, bevel=.004), x + i * .066, y + .004, z + j * .066, 45))
    return join(o)


def dash(x0, z0, x1, z1, y=-DROP + .004, c=(.78, .77, .73)): return floor(x0, z0, x1, z1, y, c)


def planter(x0, z0, x1, z1, h=.45, t=.22, y=0, mat='sandstone', c=PALE, soil=True, cap=.07):
    """a low wall round a bed, with a coping; the soil lies .06 under it"""
    d = {}; path = rect(x0, z0, x1, z1); put(d, mat, sweep([(.035, y + h - .012), (.035, y + h - cap), (.02, y + h - cap - .012), (0, y + h - cap - .015), (0, y + .05), (.02, y + .04), (.02, y)], path, True, c=c), sweep([(-t - .03, y + h - .0), (.02, y + h), (.035, y + h - .012)], path, True, c=c), sweep([(-t, y + h - .09), (-t - .03, y + h - .07), (-t - .03, y + h)], path, True, c=c))
    if soil: put(d, 'soil', floor(x0 + t, z0 + t, x1 - t, z1 - t, y + h - .085))
    return flat(d)


def basin(x0, z0, x1, z1, h=.42, t=.34, c=PALE):
    """a formal pool: moulded stone rim, tiled inside, water .1 under the edge"""
    d = {}; path = rect(x0, z0, x1, z1); put(d, 'sandstone', sweep([(-t, h), (.05, h), (.065, h - .012), (.065, h - .05), (.04, h - .075), (.02, h - .08), (.02, h - .10), (0, h - .11), (0, .12), (.03, .10), (.03, 0)], path, True, c=c)); put(d, 'marble_green', sweep([(-t, .04), (-t, h)], path, True, c=(.9, 1.1, 1.1)), floor(x0 + t, z0 + t, x1 - t, z1 - t, .04, (.9, 1.1, 1.1))); put(d, 'water_pool', floor(x0 + t, z0 + t, x1 - t, z1 - t, h - .10)); return flat(d)


def garden_wall(a, b, h=1.9, t=.34, posts=3, c=STONE):
    """a rendered wall with a coping and piers with caps, between two points; front on the left of the way"""
    d = {}; a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); u = (b - a) / L; body = rect(0, -t / 2, L, t / 2); r = math.degrees(math.atan2(-u[1], u[0])); prof = [(-t / 2, h + .10), (.02, h + .07), (.075, h + .055), (.075, h), (.05, h - .02), (.03, h - .05), (0, h - .06), (0, .30), (.035, .28), (.035, 0)]; put(d, 'stucco', sweep(prof, body, True, c=c)); f = wall(0, 0, t / 2 + .001, 0)
    n = max(1, posts - 1); w = L / n
    for i in range(n): put(d, 'stucco', panel(f, i * w + .36, .44, (i + 1) * w - .36, h - .2, c))
    for i in range(n + 1): put(d, 'stucco', at(sweep([(-.30, h + .52), (-.1, h + .46), (.05, h + .34), (.07, h + .33), (.07, h + .27), (.04, h + .24), (0, h + .22), (0, .34), (.05, .31), (.05, 0)], rect(-.24, -.24, .24, .24), True, c=c), i * w, 0, 0))
    return {m: at(g, a[0], 0, a[1], r) for m, g in flat(d).items()}


def canopy(w, d, h, thick=.95, cols=((-.42, .30), (.42, .30)), name=None, c=STONE, letter=.42):
    """a porte cochere: square piers in pairs, architrave, frieze with the name, cornice, coffers with lamps underneath; middle at 0, 0, front towards +z. -> shapes, the lamps' places"""
    o = {}; path = rect(-w / 2, -d / 2, w / 2, d / 2); H_ = h + thick; e = .5
    put(o, 'stucco', sweep([(-.8, H_ + .30), (-.40, H_ + .30), (.42, H_ + .26), (.44, H_ + .24), (.44, H_ + .16), *quarter(.42, H_ + .14, .26, H_ + .02, 4, True), (.24, H_), (.24, H_ - .03)], path, True, c=c)); put(o, 'carved', carve('eggs', [(.24, H_ - .03), (.22, H_ - .08), (.17, H_ - .12), (.10, H_ - .14)], path, True, c=c)); put(o, 'stucco', sweep([(.10, H_ - .14), (.02, H_ - .15), (0, H_ - .17), (0, h + .30), (.03, h + .28), (.05, h + .25), (.05, h + .21), (.02, h + .19), (.02, h + .02), (0, h), (-e, h)], path, True, c=c), soffit(H_ + .29, (-w / 2, -d / 2, w / 2, d / 2)).flip().tint(c))
    nx, nz = max(2, round(w / 2.1)), max(1, round(d / 2.1)); x0, z0, x1, z1 = -w / 2 + e, -d / 2 + e, w / 2 - e, d / 2 - e; holes = []; lamps = []
    for i in range(nx):
        for j in range(nz): a, b = x0 + (x1 - x0) * i / nx + .14, x0 + (x1 - x0) * (i + 1) / nx - .14; u, v = z0 + (z1 - z0) * j / nz + .14, z0 + (z1 - z0) * (j + 1) / nz - .14; holes.append((a, u, b, v)); lamps.append(((a + b) / 2, h + .11, (u + v) / 2)); [put(o, m, g) for m, g in coffer(a, u, b, v, h).items()]
    put(o, 'plaster', soffit(h, (x0, z0, x1, z1), holes, PALE))
    for fx, fz in cols:
        for s in (-1, 1): x = fx * w + s * .46; put(o, 'stucco', at(sweep([(-.1, h), (.10, h), (.10, h - .07), (.07, h - .10), (.05, h - .16), (.02, h - .19), (.02, h - .30), (.04, h - .32), (.04, h - .36), (0, h - .39), (0, .74), (.03, .72), (.05, .68), (.05, .60), (.08, .57), (.08, .12), (.10, .10), (.10, 0)], rect(-.31, -.31, .31, .31), True, c=c), x, 0, fz * d)); [put(o, 'stucco', at(panel(wall(0, 0, .311, 0), -.2, .9, .2, h - .55, c, k=.7).turn(90 * f), x, 0, fz * d)) for f in range(4)]
        put(o, 'stucco', at(sweep([(-.2, .60), (.10, .60), (.12, .58), (.12, .50), (.08, .47), (.08, .12), (.12, .10), (.12, 0)], rect(-.98, -.42, .98, .42), True, c=c), fx * w, 0, fz * d))
    o = flat(o)
    if name: g = letters(name, letter, .07, 'marc', spacing=1.12, res=3); o['glow_sign'] = at(g, 0, h + .40, d / 2 + .05)
    return o, lamps


def archway(w, h, text=None, depth=.6, c=STONE, tint=None, size=.30):
    """a gate: two piers and a beam with lettering, looking +z, middle at 0"""
    d = {}; put(d, 'stucco', at(sweep([(-depth / 2, h + 1.03), (-.0, h + 1.02), (.12, h + .98), (.13, h + .95), (.13, h + .86), (.08, h + .80), (.03, h + .76), (0, h + .74), (0, h + .10), (.03, h + .08), (.03, h + .0), (-depth / 2, h)], rect(-w / 2 - .62, -depth / 2, w / 2 + .62, depth / 2), True, c=c)))
    for s in (-1, 1): put(d, 'stucco', at(sweep([(.0, h), (.06, h - .01), (.06, h - .08), (.03, h - .12), (0, h - .15), (0, .5), (.05, .47), (.05, .10), (.07, .08), (.07, 0)], rect(-.31, -depth / 2 + .03, .31, depth / 2 - .03), True, c=c), s * (w / 2 + .31), 0, 0)); put(d, 'stucco', at(panel(wall(0, 0, depth / 2 - .029, 0), -.2, .66, .2, h - .3, c, k=.7), s * (w / 2 + .31), 0, 0))
    d = flat(d)
    if text: d['glow_sign'] = at(letters(text, size, .05, 'marc', spacing=1.1), 0, h + .28, depth / 2 + .03)
    return d


def shelter(w=3.4, d=1.35, h=2.45, poster=(.6311, .2239, .7244, .3483)):
    """bus shelter: steel posts, glass back and side, thin roof with a light under it, a bench, a lit panel; open towards -z (the road) if turned so: front is +z; poster: a place in the picture of p_screen (u0, v0, u1, v1)"""
    o = {}; x0, x1, z0, z1 = -w / 2, w / 2, -d / 2, d / 2
    for x in (x0 + .05, x1 - .05, 0): put(o, 'steel', box(x - .04, 0, z0, x + .04, h, z0 + .08, .008)); 
    for x in (x0 + .05, x1 - .05): put(o, 'steel', box(x - .04, 0, z1 - .08, x + .04, h, z1, .008))
    put(o, 'enamel', box(x0 - .12, h, z0 - .12, x1 + .12, h + .10, z1 + .28, .02, c=lin(0x24303a))); put(o, 'glow_soft', soffit(h - .002, (x0 + .3, -.12, x1 - .3, .06), (), (1, 1, 1))); put(o, 'steel', box(x0, .22, z0 + .02, x1, .27, z0 + .06, .004), box(x0, h - .12, z0 + .02, x1, h - .07, z0 + .06, .004))
    for a, b in ((x0 + .09, -.04), (.04, x1 - .09)): put(o, 'glass', quad((a, .27, z0 + .04), (b, .27, z0 + .04), (b, h - .12, z0 + .04), (a, h - .12, z0 + .04)))
    put(o, 'steel', box(x1 - .13, .15, z0 + .1, x1 - .01, 2.1, z1 - .1, .01)); u0, v0, u1, v1 = poster; h_ = (z1 - z0 - .4) * (v1 - v0) / (u1 - u0); y0 = (2.25 - h_) / 2; put(o, 'plaster', quad((x1 - .134, .28, z0 + .2), (x1 - .134, .28, z1 - .2), (x1 - .134, 1.97, z1 - .2), (x1 - .134, 1.97, z0 + .2), c_=(.05, .05, .06)), quad((x1 - .006, .28, z1 - .2), (x1 - .006, .28, z0 + .2), (x1 - .006, 1.97, z0 + .2), (x1 - .006, 1.97, z1 - .2), c_=(.05, .05, .06)))
    for x, a, b in ((x1 - .137, z0 + .2, z1 - .2), (x1 - .003, z1 - .2, z0 + .2)): put(o, 'p_screen', quad((x, y0, a), (x, y0, b), (x, y0 + h_, b), (x, y0 + h_, a), uv=((u0, v0), (u1, v0), (u1, v1), (u0, v1))))
    for i in range(5): put(o, 'steel', box(x0 + .5, .44, z0 + .16 + i * .085, x1 - .6, .47, z0 + .225 + i * .085, .006))
    for x in (x0 + .8, x1 - .9): put(o, 'steel', box(x - .03, 0, z0 + .2, x + .03, .44, z0 + .5, .006))
    return flat(o)


def signpost(lines, h=2.6, c=lin(0x123a4a), r_=0):
    """a slim steel post with an enamelled plate and plain lettering, front +z"""
    o = {}; g = [letters(t, .095, .004, 'figb', res=2) for t in lines]; w = max(np.ptp(q.v[:, 0]) for q in g) + .22; hh = .19 * len(lines) + .12; put(o, 'steel', tube([(0, 0, 0), (0, h + .06, 0)], .032, 10), at(lathe([(.10, 0), (.10, .01), (.05, .03), (.034, .05)], 12), 0, 0, 0)); put(o, 'enamel', box(-w / 2, h - hh, .034, w / 2, h, .052, .006, c=c), box(-w / 2, h - hh, -.0, w / 2, h, .033, .0, 'nstbew'))
    for i, q in enumerate(g): put(o, 'paint', at(q, 0, h - .06 - .19 * i - .115, .056).tint((.93, .92, .88)))
    return flat(o)


def ramp(x0, x1, za, zb, y=DROP): return quad((x0, -y, za), (x1, -y, za), (x1, 0, zb), (x0, 0, zb)) if za > zb else quad((x1, -y, za), (x0, -y, za), (x0, 0, zb), (x1, 0, zb))


def domes(x0, z0, x1, z1, c=lin(0xb89a58)):
    """warning plate with blunt studs before a crossing"""
    o = [box(x0, -.02, z0, x1, .006, z1, .004, 'b', c)]; s = .1
    for x in np.arange(x0 + s / 2, x1, s):
        for z in np.arange(z0 + s / 2, z1, s): o.append(at(Geo([(.026, 0, 0), (0, 0, .026), (-.026, 0, 0), (0, 0, -.026), (.013, .006, 0), (0, .006, .013), (-.013, .006, 0), (0, .006, -.013)], [(0, 4, 5, 1)[::-1], (1, 5, 6, 2)[::-1], (2, 6, 7, 3)[::-1], (3, 7, 4, 0)[::-1], (4, 7, 6, 5)], c=c), x, .006, z, 45))
    return join(o)
