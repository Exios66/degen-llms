"""The classical kit of Mandalay Bay's halls: panelled walls, square piers with carved capitals, cornices, coffers, balconies, doors, desks, lanterns, floors of inlaid marble.
Measures after the owner's idea of the real lobby; everything in metres, in the walk's axes. Functions return {material: Geo} or one Geo."""
import json, math, os
import numpy as np, shapely
from shapely import affinity
from shapes import *
from roomkit import WORLD

lin = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in ((h >> k & 255) / 255 for k in (16, 8, 0)))
IVORY, CREAM, WHITE, SAND = lin(0xe9e4da), lin(0xe8dfcc), lin(0xf3f0e9), lin(0xd9c6a2)
BANDS = json.load(open(WORLD + '/materials.json'))['carved']['bands']
inside = lambda *r: rect(*r)[::-1]      # round a room, its middle on the left; rect() itself goes round a pier, the open air on the left


def put(d, m, *g): d.setdefault(m, []).extend(g)
def flat(d): return {m: join(g) for m, g in d.items()}
def mapped(d, f): return {m: f(g) for m, g in d.items()}


def carve(band, prof, path, closed=False, basis=PLAN, repeat=None, c=WHITE, smooth=32):
    """a carved band drawn along a path; the picture is stretched a little so that it closes"""
    v0, v1, run, high = BANDS[band]; P = [np.asarray(p, float) for p in path]; L = sum(np.linalg.norm(P[i] - P[i - 1]) for i in range(0 if closed else 1, len(P))); w = np.linalg.norm(np.diff(np.asarray(prof, float), axis=0), axis=1).sum(); run = repeat or run * w / high; run = L / max(1, round(L / run)) if L > run else run
    g = sweep(prof, path, closed, basis, smooth, c, uscale=(run, 1)); g.uv = [np.stack([u[:, 0], v0 + (v1 - v0) * u[:, 1]], 1) for u in g.uv]; return g


def quarter(a0, b0, a1, b1, n=5, hollow=False):
    """a quarter round from one point of a profile to the next, bulging or hollow"""
    t = np.linspace(0, math.pi / 2, n + 1); return [(a0 + (a1 - a0) * (1 - math.cos(x) if hollow else math.sin(x)), b0 + (b1 - b0) * (math.sin(x) if hollow else 1 - math.cos(x))) for x in t]


def sheet(basis, w, h, holes=(), c=IVORY, cut=3.2):
    """a flat wall w wide and h high from the basis' corner, with holes [(u0, v0, u1, v1)]"""
    o, U, V, N = basis; us = sorted({0, w, *[x for q in holes for x in (q[0], q[2])]}); vs = sorted({0, h, *[x for q in holes for x in (q[1], q[3])]}); g = []
    for a, b in zip(us, us[1:]):
        for e, f in zip(vs, vs[1:]):
            if any(q[0] - 1e-6 <= a and b <= q[2] + 1e-6 and q[1] - 1e-6 <= e and f <= q[3] + 1e-6 for q in holes): continue
            g.append(quad(o + U * a + V * e, o + U * b + V * e, o + U * b + V * f, o + U * a + V * f, max(1, round((b - a) / cut)), max(1, round((f - e) / cut)), c, uv=((a, e), (b, e), (b, f), (a, f))))
    return join(g).plane(U, V)


def reveal(basis, q, depth, c=WHITE, floor_=False):
    """the sides of an opening u0 v0 u1 v1, going back `depth` from the wall"""
    o, U, V, N = basis; u0, v0, u1, v1 = q; P = lambda u, v, n: o + U * u + V * v + N * n
    g = [quad(P(u0, v0, 0), P(u0, v0, -depth), P(u0, v1, -depth), P(u0, v1, 0), 1, 2, c), quad(P(u1, v0, 0), P(u1, v0, -depth), P(u1, v1, -depth), P(u1, v1, 0), 1, 2, c).flip(), quad(P(u0, v1, -depth), P(u1, v1, -depth), P(u1, v1, 0), P(u0, v1, 0), 2, 1, c)]
    if floor_: g.append(quad(P(u0, v0, 0), P(u1, v0, 0), P(u1, v0, -depth), P(u0, v0, -depth), 2, 1, c))
    return join(g)


FRAME = [(0, .0), (.004, .022), (.030, .028), (.034, .018), (.052, .016), (.060, .006), (.075, .0)]      # moulding of a panel: from outside inwards


def panel(basis, u0, v0, u1, v1, c=WHITE, prof=FRAME, k=1.0): return sweep([(a * k, b * k) for a, b in prof], rect(u0, v0, u1, v1), True, basis, 24, c)


# mouldings, top to bottom. a: out from the wall, b: height
SKIRT = [(0, .34), (.012, .335), (.020, .30), (.034, .285), (.036, .27), (.036, .06), (.050, .05), (.050, 0)]
RAILM = [(0, .10), (.03, .095), (.045, .075), (.045, .06), (.022, .045), (.022, .02), (0, 0)]


def cornice(path, y, closed=True, k=1.0, c=WHITE, basis=PLAN, eggs=True):
    """under a ceiling at y: from out in the room in to the wall and down. .52 out, .46 down, times k"""
    s = lambda P: [(a * k, y + b * k) for a, b in P]; d = {}
    put(d, 'plaster', sweep(s([(.56, 0), (.52, -.004), (.52, -.035), *quarter(.50, -.045, .40, -.13, 5), (.385, -.135), (.385, -.15)]), path, closed, basis, 32, c))
    put(d, 'carved', carve('eggs' if eggs else 'leaves', s([(.385, -.15), (.37, -.19), (.34, -.225), (.30, -.24)]), path, closed, basis, c=c)); put(d, 'plaster', sweep(s([(.30, -.24), (.17, -.245), (.17, -.262), *quarter(.165, -.27, .07, -.36, 4, True)]), path, closed, basis, 32, c))
    put(d, 'carved', carve('beads', s([(.07, -.36), (.075, -.375), (.075, -.39), (.055, -.40)]), path, closed, basis, c=c)); put(d, 'plaster', sweep(s([(.055, -.40), (.03, -.405), (.03, -.44), (0, -.46)]), path, closed, basis, 32, c)); return flat(d)


# ── piers ──
def pier(w=1.0, h=8.0, cap=5.55, d=None, shaft_y=.62, sprays=True, block_=True, leafy=True, plain=False):
    """a square pier with a panelled shaft and a carved capital; with d a pilaster that deep, its back on z = 0, facing +z. cap: height at which the capital begins (it is .95 w high)"""
    k = w; o = {}; hw = w / 2; free = d is None
    P = (lambda e: rect(-hw - e, -hw - e, hw + e, hw + e)) if free else (lambda e: [(hw + e, 0), (hw + e, d + e), (-hw - e, d + e), (-hw - e, 0)]); S = lambda prof, c=IVORY, sm=32: sweep(prof, P(0), free, PLAN, sm, c)
    put(o, 'plaster', S([(-.10 * k, shaft_y + .004), (.02 * k, shaft_y), (.03 * k, shaft_y - .01), *quarter(.03 * k, shaft_y - .02, .075 * k, shaft_y - .075, 4, True), (.09 * k, shaft_y - .08), (.09 * k, shaft_y - .10), (.115 * k, shaft_y - .115), (.125 * k, shaft_y - .145), (.115 * k, shaft_y - .175), (.10 * k, shaft_y - .185), (.10 * k, .30), (.13 * k, .28), (.13 * k, .20)], WHITE)); put(o, 'marble_brown', S([(.13 * k, .20), (.145 * k, .195), (.15 * k, .185), (.15 * k, 0)], (1, 1, 1)))
    # shaft: its corners step back three times
    n = [(.36, .5), (.36, .478), (.405, .478), (.405, .44), (.44, .44), (.44, .405), (.478, .405), (.478, .36), (.5, .36)] if not plain else [(.42, .5), (.42, .42), (.5, .42)]; q = [(a * k, b * k) for a, b in n]      # one corner, from the +z side round to +x
    if free: ring = [(c_ * x + s_ * z, -s_ * x + c_ * z) for c_, s_ in ((1, 0), (0, 1), (-1, 0), (0, -1)) for x, z in q]
    else: dz = d - .5 * k; ring = [(x, z + dz) for x, z in q[::-1]] + [(-x, z + dz) for x, z in q]; ring = [(.5 * k, 0)] + ring + [(-.5 * k, 0)]
    ax, az = np.array(ring).T; area = np.sum(ax * np.roll(az, -1) - np.roll(ax, -1) * az); ring = ring if (area > 0) == free else ring[::-1]
    ring = ring if free else (ring if ring[0][0] > 0 else ring[::-1])
    put(o, 'plaster', sweep([(0, cap), (0, (cap + shaft_y) / 2), (0, shaft_y)], [(x, z) for x, z in ring], free, PLAN, 20, IVORY))
    faces = [0, 90, 180, 270] if free else [0]
    for f in faces:
        out = hw if free else d; a = math.radians(f); b = wall(math.sin(a) * (out + .001) - math.cos(a) * .36 * k, 0, math.cos(a) * (out + .001) + math.sin(a) * .36 * k, f); y0, y1 = shaft_y + .14, cap - .16
        put(o, 'plaster', panel(b, .07 * k, y0, .65 * k, y1, WHITE, k=.9 * k ** .5))
        if sprays: put(o, 'plaster', spray(.95 * k, WHITE).move(0, y1 - .12, out + .012).turn(f))
    # capital
    y = cap; put(o, 'plaster', S([(.035 * k, y + .10 * k), (.05 * k, y + .095 * k), (.058 * k, y + .075 * k), (.05 * k, y + .055 * k), (.03 * k, y + .05 * k), (.03 * k, y + .02 * k), (.012 * k, y), (-.01 * k, y - .012), (-.10 * k, y - .014)], WHITE)); put(o, 'carved', carve('beads', [(.07 * k, y + .155 * k), (.085 * k, y + .14 * k), (.085 * k, y + .12 * k), (.06 * k, y + .10 * k)], P(0), free)); put(o, 'plaster', S([(.045 * k, y + .165 * k), (.07 * k, y + .155 * k)], WHITE), S([(.06 * k, y + .10 * k), (.035 * k, y + .10 * k)], WHITE))
    bell = [(.30 * k, y + .74 * k), (.23 * k, y + .70 * k), (.16 * k, y + .60 * k), (.105 * k, y + .46 * k), (.07 * k, y + .32 * k), (.05 * k, y + .20 * k), (.045 * k, y + .165 * k)]; put(o, 'carved', carve('scroll', bell, P(0), free, repeat=w * 1.0, c=WHITE, smooth=60))
    top = [(.02 * k, y + .97 * k), (.36 * k, y + .955 * k), (.38 * k, y + .94 * k), (.38 * k, y + .90 * k), (.35 * k, y + .885 * k), (.35 * k, y + .865 * k), *quarter(.345 * k, y + .86 * k, .31 * k, y + .80 * k, 3), (.31 * k, y + .785 * k)]; put(o, 'plaster', S(top, WHITE)); put(o, 'carved', carve('eggs', [(.31 * k, y + .785 * k), (.325 * k, y + .77 * k), (.32 * k, y + .75 * k), (.30 * k, y + .74 * k)], P(0), free))
    if leafy:
        L = {}; L['a'] = acanthus(.66 * k, .34 * k, .17 * k, 4, .03 * k, 8, 11, WHITE).turn(-14, 'x'); L['b'] = acanthus(.44 * k, .24 * k, .12 * k, 3, .022 * k, 6, 8, WHITE).turn(-10, 'x')
        dirs = [(sx, sz) for sx in (-1, 1) for sz in (-1, 1)] if free else [(-1, 1), (1, 1)]
        for sx, sz in dirs:
            cz = sz * hw if free else d; r = math.degrees(math.atan2(sx, sz)); put(o, 'plaster', at(L['a'], sx * (hw + .015 * k), y + .165 * k, cz + sz * .015 * k, r)); e = .20 * k
            put(o, 'plaster', at(L['b'], sx * (hw - e), y + .17 * k, cz + sz * .045 * k, 0 if sz > 0 else 180)); (free or 1) and put(o, 'plaster', at(L['b'], sx * (hw + .045 * k), y + .17 * k, cz - sz * e if free else d - min(e, d * .7), 90 * sx))
        for f in faces: a = math.radians(f); out = (hw if free else d) + .05 * k; put(o, 'plaster', at(L['b'], math.sin(a) * out, y + .165 * k, math.cos(a) * out, f, 1.1))
    if block_ and h > y + .97 * k: e = .02 * k; put(o, 'plaster', S([(e, h), (e, y + .965 * k)], IVORY))
    return flat(o)


# ── ceilings ──
def tray(x0, z0, x1, z1, y, rise=.9, gold=True):
    """a stepped tray in a ceiling at y: white mouldings, a band of gold leaf, white mouldings, the field"""
    d = {}; path = rect(x0, z0, x1, z1); u = lambda P: [(-a, y + b) for a, b in P]      # a counts inwards from the edge of the opening: the walls of the tray look inwards, so the way goes round as in a room
    path = inside(x0, z0, x1, z1); s = lambda P: [(a, y + b) for a, b in P]
    put(d, 'plaster', sweep(s([(.46, .335), (.44, .33), (.43, .30), (.34, .29), (.33, .27), *quarter(.33, .26, .22, .16, 5, True), (.20, .155), (.20, .125)]), path, True, c=WHITE), sweep(s([(.10, .03), (.05, .025), (.045, .0), (0, -.02), (-.03, -.045), (-.09, -.05), (-.10, -.03), (-.13, -.028), (-.14, 0)]), path, True, c=WHITE)); put(d, 'carved', carve('eggs', s([(.20, .125), (.185, .08), (.15, .045), (.10, .03)]), path, True), carve('beads', s([(.475, .37), (.485, .36), (.485, .345), (.46, .335)]), path, True))
    put(d, 'goldleaf' if gold else 'plaster', sweep(s([(.66, .60), (.60, .54), (.55, .47), (.52, .42), (.475, .37)]), path, True, c=(1, 1, 1) if gold else WHITE, smooth=50))
    put(d, 'carved', carve('leaves', s([(.80, .72), (.79, .68), (.755, .62), (.70, .60)]), path, True)); put(d, 'plaster', sweep(s([(.70, .60), (.66, .60)]), path, True, c=WHITE), sweep(s([(1.30, rise), (1.29, rise - .03), (1.24, rise - .035), (1.23, rise - .06), *quarter(1.21, rise - .07, 1.08, .74, 4, True), (.86, .735), (.85, .72), (.80, .72)]), path, True, c=WHITE)); return flat(d), (x0 + 1.30, z0 + 1.30, x1 - 1.30, z1 - 1.30, y + rise)


def soffit(y, outer, holes=(), c=CREAM):
    """a ceiling at y over the plan rectangle `outer`, with rectangular holes, looking down"""
    x0, z0, x1, z1 = outer; b = (V3(x0, y, z0), V3(1, 0, 0), V3(0, 0, 1), V3(0, -1, 0)); return sheet(b, x1 - x0, z1 - z0, [(a - x0, e - z0, f - x0, g - z0) for a, e, f, g in holes], c, 4)


def coffer(x0, z0, x1, z1, y, deep=.11):
    """a shallow sunk panel in a ceiling at y (leave the hole in the soffit)"""
    p = inside(x0, z0, x1, z1); d = {}; put(d, 'plaster', sweep([(.20, y + deep), (.19, y + deep - .02), (.13, y + deep - .025), (.12, y + deep - .045), *quarter(.115, y + deep - .05, .04, y + .02, 4, True), (.0, y + .015), (0, y), (-.045, y - .02), (-.055, y - .018), (-.07, y)], p, True, c=WHITE), soffit(y + deep, (x0 + .2, z0 + .2, x1 - .2, z1 - .2))); return flat(d)


def rose(x0, z0, x1, z1, y, w=.42):
    """the pierced, carved frame round a lantern, hanging .06 under a ceiling at y"""
    d = {}; p = rect(x0, z0, x1, z1)[::-1]; put(d, 'carved', carve('lace', [(w + .05, y - .06), (.05, y - .06)], p, True, repeat=(x1 - x0) / 1.0)); put(d, 'plaster', sweep([(.05, y - .06), (.045, y - .085), (.015, y - .09), (0, y - .075), (-.02, y)], p, True, c=WHITE), sweep([(w + .16, y - .0), (w + .15, y - .07), (w + .06, y - .075), (w + .05, y - .06)], p, True, c=WHITE)); return flat(d)


# ── lantern of the lobby (photograph 13): a bronze box, sides of crystal bowed inwards at the foot, milk glass with a lozenge of bars ──
def lantern(w=1.9, h=.95):
    d = {}; s = w / 2; b = .30; put(d, 'bronze', sweep([(0, h), (.02, h - .01), (.02, h - .05), (0, h - .06), (0, h - b + .05), (.018, h - b + .04), (.018, h - b), (-.03, h - b)], rect(-s, -s, s, s), True))
    prof = [(-.045 - .30 * (1 - math.cos(t)) ** 1.0, (h - b) - (h - b - .05) * math.sin(t)) for t in np.linspace(0, math.pi / 2 * .96, 7)]
    g = sweep(prof, rect(-s, -s, s, s), True, smooth=60); put(d, 'crystal', g); e = -prof[-1][0]; y = prof[-1][1]; r = s - e; put(d, 'milk', soffit(y, (-r, -r, r, r), c=(1, 1, 1)))
    # bars: four a side down the bow, corners in heavy bronze, the lozenge underneath
    for f in range(4):
        for u in np.linspace(-1, 1, 7):
            if abs(u) == 1: continue
            pts = [(u * (s + a) * 1.0, yy, s + a + .004) for a, yy in prof]; put(d, 'bronze', tube(pts, .008, 5).turn(90 * f))
        pts = [((s + a) * .985, yy, (s + a) * .985) for a, yy in prof]; put(d, 'bronze', tube(pts, [.055, .05, .046, .042, .038, .034, .03], 8).turn(90 * f))
        put(d, 'bronze', box(-r - .01, y - .022, r - .012, r + .01, y + .006, r + .012, .004).turn(90 * f)); q = [(-r, y - .006, 0), (0, y - .006, r)]; put(d, 'bronze', tube(q, .011, 5).turn(90 * f)); put(d, 'bronze', tube([(-r, y - .006, r), (-r / 2, y - .006, r / 2)], .008, 5).turn(90 * f))
        for t in (.33, .66): put(d, 'bronze', tube([(-r * t, y - .006, r), (-r * t, y - .006, r * (1 - t))], .006, 4).turn(90 * f), tube([(r * t, y - .006, r), (r * t, y - .006, r * (1 - t))], .006, 4).turn(90 * f))
    return flat(d)


# ── balcony ──
def balcony(path, y, closed=False, rail=True, face=.62):
    """the carved front of a gallery whose floor lies at y, along the wall's line (room on the left): soffit edge, scrolls, cornice; rail of black iron with crosses. The front stands .9 out from the path"""
    d = {}; o = .90; put(d, 'plaster', sweep([(0, y), (o + .10, y), (o + .12, y - .015), (o + .12, y - .05), (o + .07, y - .075), (o + .055, y - .10)], path, closed, c=WHITE), sweep([(o + .02, y - .15), (o, y - .16), (o, y - .17)], path, closed, c=WHITE)); put(d, 'carved', carve('eggs', [(o + .055, y - .10), (o + .05, y - .12), (o + .03, y - .145), (o + .02, y - .15)], path, closed)); f = y - .17; g = y - face; put(d, 'carved', carve('scroll', [(o, f), (o, g)], path, closed))
    put(d, 'plaster', sweep([(o, g), (o + .03, g - .008), (o + .035, g - .03), (o + .01, g - .045)], path, closed, c=WHITE)); put(d, 'carved', carve('leaves', [(o + .01, g - .045), (o - .01, g - .10), (o - .05, g - .125)], path, closed)); put(d, 'plaster', sweep([(o - .05, g - .125), (o - .09, g - .13), (o - .10, g - .15), (o - .16, g - .155), (0, g - .155)], path, closed, c=IVORY)); d = flat(d)
    if rail: d['iron'] = join([iron_rail(path, y, closed, o - .02)])
    return d


def iron_rail(path, y, closed=False, off=.88, h=.98, bay=1.35):
    """black iron: posts, a cross with a ring in every bay, two rails"""
    P = [np.asarray(p, float) for p in path]; g = []; n = len(P)
    # the line of the rail: the path moved in by `off`, mitred
    line = sweep([(off, 0), (off, .01)], path, closed).v.reshape(-1, 2, 3)[:, 0]; line = line[:, [0, 2]]
    for a, b in zip(line, line[1:]):
        L = np.linalg.norm(b - a); k = max(1, round(L / bay)); u = (b - a) / L; T = lambda t, yy: (a[0] + u[0] * t, y + yy, a[1] + u[1] * t)
        for yy, r in ((h, .020), (h - .10, .010), (.10, .012)): g.append(tube([T(0, yy), T(L, yy)], r, 6))
        for i in range(k + 1): t = L * i / k; g.append(tube([T(t, 0), T(t, h + .015)], .016, 6)) if i < k or not closed else None
        for i in range(k):
            t0, t1 = L * i / k + .02, L * (i + 1) / k - .02; m = (t0 + t1) / 2; g += [tube([T(t0, .11), T(t1, h - .11)], .008, 5), tube([T(t0, h - .11), T(t1, .11)], .008, 5)]; c = (h) / 2; ring = [T(m + .075 * math.cos(x), c + .075 * math.sin(x)) for x in np.linspace(0, 2 * math.pi, 13)[:-1]]; g.append(tube(ring, .009, 5, True))
    return join(g).tint((1, 1, 1))


# ── doors ──
def doors(w, h, leaves=4, transom=.45, frame=.06, bars=(.95,), push='bar'):
    """glass doors in brass, their foot at 0, looking +z, middle at x = 0"""
    d = {}; put(d, 'brass', box(-w / 2, 0, -.05, -w / 2 + frame, h, .05, .006), box(w / 2 - frame, 0, -.05, w / 2, h, .05, .006), box(-w / 2 + frame, h - frame, -.05, w / 2 - frame, h, .05, .006)); y = h - transom; put(d, 'brass', box(-w / 2 + frame, y - frame, -.05, w / 2 - frame, y, .05, .006)); iw = w - 2 * frame; lw = iw / leaves
    for i in range(leaves):
        x0 = -w / 2 + frame + i * lw + .004; x1 = x0 + lw - .008; s = .075; top = y - frame - .006; put(d, 'brass', box(x0, .008, -.022, x0 + s, top, .022, .004), box(x1 - s, .008, -.022, x1, top, .022, .004), box(x0 + s, top - s, -.022, x1 - s, top, .022, .004), box(x0 + s, .008, -.022, x1 - s, .23, .022, .004)); put(d, 'glass', quad((x0 + s, .23, 0), (x1 - s, .23, 0), (x1 - s, top - s, 0), (x0 + s, top - s, 0)))
        side = 1 if i % 2 == 0 else -1; hx = (x1 - s / 2 - .02) if side > 0 else (x0 + s / 2 + .02)
        for z in (.055, -.055): put(d, 'brass', tube([(hx, .85, z), (hx, 1.45, z)], .014, 8), tube([(hx, .92, 0), (hx, .92, z)], .009, 6), tube([(hx, 1.38, 0), (hx, 1.38, z)], .009, 6))
    put(d, 'glass', quad((-w / 2 + frame, y, 0), (w / 2 - frame, y, 0), (w / 2 - frame, h - frame, 0), (-w / 2 + frame, h - frame, 0))); return flat(d)


def architrave(basis, u0, v0, u1, v1, c=WHITE, k=1.0, foot=True):
    """the moulded frame of a door or an opening, standing on the floor (or going all round)"""
    prof = [(-.0, 0), (.0, .02), (.05, .022), (.055, .035), (.115, .038), (.125, .055), (.165, .062), (.18, .05), (.18, 0)]; path = [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]; q = sweep([(a * k, b * k) for a, b in prof], path, not foot, basis, 24, c); return q


def lift(w=1.35, h=2.45):
    """a pair of lift doors in polished brass with a fine engraved diamond, looking +z"""
    d = {}
    for s in (-1, 1):
        x0, x1 = (.003, w / 2) if s > 0 else (-w / 2, -.003); put(d, 'brass', box(x0, 0, -.03, x1, h, 0, .004)); b = (V3(x0, 0, .001), V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)); W = x1 - x0
        for q in ((.08, .10, W - .08, .95), (.08, 1.05, W - .08, h - .10)):
            put(d, 'bronze', sweep([(0, 0), (.004, .006), (.014, .006), (.018, 0)], rect(*q), True, b, 20)); w_, h_ = q[2] - q[0] - .06, q[3] - q[1] - .06; n = max(1, round(h_ / w_ / 1.1)); cx = (q[0] + q[2]) / 2
            for i in range(n):      # an engraved net of lozenges
                yy = q[1] + .03 + h_ * (i + .5) / n
                for s_ in (1, .62): put(d, 'bronze', sweep([(-.004, 0), (0, .003), (.004, 0)][::-1], [(cx - w_ / 2 * s_, yy), (cx, yy + h_ / n / 2 * s_), (cx + w_ / 2 * s_, yy), (cx, yy - h_ / n / 2 * s_)], True, b, 20))
    return flat(d)


# ── inlaid floors ──
def slabs(shape, tile, mat=None, seed=1, joint=.0012, origin=(0, 0), turn=0, vary=.05, size=2.4, y=0.0, sheet='floor'):
    """a shape on the plan (shapely) laid with slabs of `tile` metres, or as one piece: each slab with its own piece of the stone, a hair of a joint between them"""
    g = np.random.default_rng(seed); out = []
    if tile:
        x0, z0, x1, z1 = affinity.rotate(shape, -turn, origin=(0, 0)).bounds; tw, td = (tile, tile) if np.ndim(tile) == 0 else tile; i0, i1 = math.floor((x0 - origin[0]) / tw), math.ceil((x1 - origin[0]) / tw); j0, j1 = math.floor((z0 - origin[1]) / td), math.ceil((z1 - origin[1]) / td); P = [affinity.rotate(shapely.box(origin[0] + i * tw, origin[1] + j * td, origin[0] + (i + 1) * tw, origin[1] + (j + 1) * td), turn, origin=(0, 0)) for i in range(i0, i1) for j in range(j0, j1)]
        shapely.prepare(shape); parts = [p if shapely.contains(shape, p) else p.intersection(shape) for p in P if shapely.intersects(shape, p)]
    else: parts = [shape]
    for p in parts:
        for q in (getattr(p, 'geoms', None) or [p]):
            if q.geom_type != 'Polygon' or q.area < 2e-4: continue
            q = q.buffer(-joint, join_style='mitre')
            if q.is_empty: continue
            for r in getattr(q, 'geoms', [q]): out.append((r, g.random(2) * size, int(g.integers(4)), 1 + (g.random() - .5) * 2 * vary))
    return mosaic(out, y, sheet)


def mosaic(parts, y=0.0, sheet='floor'):
    import mapbox_earcut as ec
    G_ = []
    for p, sh, rot, k in parts:
        if p.is_empty: continue
        for q in getattr(p, 'geoms', [p]):
            rings = [np.array(q.exterior.coords)[:-1]] + [np.array(r.coords)[:-1] for r in q.interiors]; V = np.concatenate(rings)
            if len(rings) == 1 and q.convex_hull.area - q.area < 1e-7 and len(V) <= 8: F = [tuple(range(len(V)))]
            else: F = ec.triangulate_float64(V, np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1, 3).tolist()
            v3 = np.stack([V[:, 0], np.full(len(V), y), V[:, 1]], 1); c, s = ((1, 0), (0, 1), (-1, 0), (0, -1))[rot]; uv = np.stack([V[:, 0] * c + V[:, 1] * s, V[:, 0] * s - V[:, 1] * c], 1) + sh; f2 = []
            for f in F: a = V[list(f)]; ar = np.sum(a[:, 0] * np.roll(a[:, 1], -1) - np.roll(a[:, 0], -1) * a[:, 1]); f2.append(tuple(f) if ar < 0 else tuple(f)[::-1])
            G_.append(Geo(v3, f2, [uv[list(f)] for f in f2], (k, k, k)))
    return join(G_).plane((1, 0, 0), (0, 0, 1), sheet)


def compass(cx, cz, r):
    """a round medallion: rings, a star of sixteen points in two shades of stone -> {material: shape}"""
    D = lambda q: shapely.Point(cx, cz).buffer(q, quad_segs=24); o = {k: [] for k in ('marble_black', 'marble_brown', 'marble_gold', 'marble_cream', 'marble_white', 'marble_green')}; ring = lambda a, b: D(a).difference(D(b)); used = []
    o['marble_black'] += [ring(r, r * .955)]; o['marble_gold'] += [ring(r * .955, r * .935)]; o['marble_brown'] += [ring(r * .935, r * .78)]; o['marble_gold'] += [ring(r * .78, r * .765)]; field = D(r * .765); P = lambda a, q: (cx + q * math.sin(math.radians(a)), cz - q * math.cos(math.radians(a)))
    # small stones in the brown ring
    for i in range(32): a = i * 11.25; s = shapely.Polygon([P(a - 1.7, r * .857), P(a, r * .895), P(a + 1.7, r * .857), P(a, r * .82)]); o['marble_gold' if i % 2 else 'marble_white'].append(s); used.append(s)
    star = []
    for tier, (n, off, tip, foot, hub, A, B_) in enumerate(((4, 0, .75, .16, 45, 'marble_black', 'marble_gold'), (4, 45, .62, .15, 45, 'marble_brown', 'marble_white'), (8, 22.5, .46, .20, 22.5, 'marble_gold', 'marble_brown'))):
        for i in range(n):
            a = off + i * 360 / n
            for sgn, m in ((-1, A), (1, B_)): s = shapely.Polygon([(cx, cz), P(a, r * tip), P(a + sgn * hub, r * foot)]); s = s.difference(shapely.unary_union(star)) if star else s; o[m].append(s)
        star += [q for v in o.values() for q in v if field.contains(q.representative_point())]; star = [shapely.unary_union(star)]
    o['marble_cream'].append(ring(r * .765, r * .50).difference(shapely.unary_union(star))); o['marble_green'].append(D(r * .50).difference(shapely.unary_union(star))); u = shapely.unary_union(used); o['marble_brown'] = [s.difference(u) if i == 0 else s for i, s in enumerate(o['marble_brown'])]; return o


def coved(w, d, h, mat='marble_brown', top='mahogany', panels=4, brass_=True, r=.5):
    """a reception counter w wide and d deep with rounded ends, looking +z: marble front in bays between brass-shod pilasters, a raised top for guests, the clerks' side lower"""
    o = {}; hw, hd = w / 2, d / 2; path = [(-hw, -hd), (-hw, hd - r)] + [(-hw + r - r * math.cos(t), hd - r + r * math.sin(t)) for t in np.linspace(0, math.pi / 2, 6)[1:]] + [(hw - r + r * math.sin(t), hd - r + r * math.cos(t)) for t in np.linspace(0, math.pi / 2, 6)] + [(hw, -hd)]; path = path[::-1] if sum(path[i - 1][0] * path[i][1] - path[i][0] * path[i - 1][1] for i in range(len(path))) < 0 else path
    a = lambda P: [(x, y) for x, y in P]; put(o, 'plaster', sweep([(.0, h - .19), (0, .26)], path, False, smooth=50, c=(1, 1, 1))); body = o.pop('plaster')[0]; put(o, mat, body); put(o, 'brass', sweep([(.012, .11), (.012, .012), (.03, .0)], path, False, smooth=50), sweep([(0, h - .205), (.014, h - .21), (.014, h - .235), (0, h - .24)], path, False, smooth=50)); put(o, 'marble_black', sweep([(0, .26), (.02, .255), (.03, .235), (.03, .12), (.012, .11)], path, False, smooth=50))
    put(o, 'marble_cream', sweep([(-.36, h), (.07, h), (.085, h - .008), (.085, h - .032), (.07, h - .04), (.0, h - .045)], path, False, smooth=50), sweep([(.0, h - .045), (.03, h - .06), (.03, h - .16), (.012, h - .18), (0, h - .19)], path, False, smooth=50)); put(o, top, sweep([(-.36, h - .28), (-.36, h)], path, False, smooth=50), box(-hw + .01, .0, -hd - .004, -hw + .37, h - .012, -hd + .03, .003), box(hw - .37, .0, -hd - .004, hw - .01, h - .012, -hd + .03, .003), box(-hw + .3, .02, -hd, hw - .3, h - .28, hd - .34, 0, 'bs'))
    n = panels; bw = (w - 2 * r - .1) / n; b = wall(-hw + r + .05, 0, hd + .001, 0)
    for i in range(n): put(o, 'brass', panel(b, i * bw + .07, .36, (i + 1) * bw - .07, h - .32, (1, 1, 1), k=.55)); put(o, 'marble_black', quad(b[0] + b[1] * (i * bw + .12) + V3(0, .41, .002), b[0] + b[1] * ((i + 1) * bw - .12) + V3(0, .41, .002), b[0] + b[1] * ((i + 1) * bw - .12) + V3(0, h - .37, .002), b[0] + b[1] * (i * bw + .12) + V3(0, h - .37, .002)))
    return flat(o)


def sconce():
    """a wall lamp of bronze with two milk glass candles, its back on z = 0, middle at y = 0"""
    d = {}; put(d, 'bronze', at(lathe([(.0, 0), (.07, .0), (.085, .012), (.07, .03), (.03, .045), (0, .05)], 14).turn(90, 'x'), 0, 0, 0), at(acanthus(.26, .16, .08, 3, .02, 6, 8), 0, -.26, .012))
    for s in (-1, 1): put(d, 'bronze', tube([(0, -.02, .04), (.06 * s, -.09, .09), (.13 * s, -.08, .12), (.15 * s, 0, .12), (.15 * s, .03, .12)], [.012, .011, .010, .010, .010], 6), at(lathe([(.012, 0), (.045, .015), (.05, .03), (.02, .035)], 10), .15 * s, .03, .12)); put(d, 'milk', at(lathe([(.034, 0), (.05, .06), (.058, .14), (.05, .20), (.044, .21)], 10), .15 * s, .065, .12))
    return flat(d)


def title(text, x, y, z, r=0, size=.2, font='marc', mat='brass', depth=.018, plate=None):
    """raised lettering on a wall, its middle at x, lower edge at y; plate: (material, tint, margin) of a board behind"""
    d = {}; g = letters(text, size, depth, font, bevel=.0, res=2 if size < .3 else 3); w = np.ptp(g.v[:, 0]); d[mat] = at(g, 0, 0, .012 if plate else .004); 
    if plate: m, c, e = plate; d[m] = box(-w / 2 - e * 1.6, -e, 0, w / 2 + e * 1.6, size + e, .012, .004, 'n', c)
    return {m: at(g, x, y, z, r) for m, g in d.items()}


def window(w, h, sill, arch=False):
    """a tall window, looking +z, its wall opening w by h from y = sill: bronze frame with glazing bars; the pane lies .16 behind the wall"""
    d = {}; z = -.16; f = .07; x0, x1, y0, y1 = -w / 2, w / 2, sill, sill + h; put(d, 'bronze', box(x0, y0, z - .04, x0 + f, y1, z + .04, .005), box(x1 - f, y0, z - .04, x1, y1, z + .04, .005), box(x0 + f, y1 - f, z - .04, x1 - f, y1, z + .04, .005), box(x0 + f, y0, z - .04, x1 - f, y0 + f, z + .04, .005)); nx, ny = 3, max(2, round(h / 1.1))
    for i in range(1, nx): x = x0 + w * i / nx; put(d, 'bronze', box(x - .022, y0 + f, z - .03, x + .022, y1 - f, z + .03, .004))
    for j in range(1, ny): y = y0 + h * j / ny; put(d, 'bronze', box(x0 + f, y - .018, z - .025, x1 - f, y + .018, z + .025, .004))
    put(d, 'city_glass', quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))); return flat(d)


def field(basis, u0, v0, u1, v1, c):
    """the painted ground inside a panel"""
    o, U, V, N = basis; p = lambda u, v: o + U * u + V * v + N * .0015; return quad(p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1), 1, 1, c)


def vestibule(R, x, z, r, w, d, h, casino=False):
    """the space behind an opening: runs d metres back from the wall's line"""
    b = {}; put(b, 'plaster', sheet(wall(-w / 2, 0, -d, 0), w, h, (), CREAM), sheet(wall(-w / 2, 0, 0, 90), d, h, (), CREAM), sheet(wall(w / 2, 0, -d, -90), d, h, (), CREAM), soffit(h, (-w / 2, -d, w / 2, 0), (), CREAM))
    if casino: put(b, 'carpet_cut', floor(-w / 2, -d, w / 2, 0, 0, lin(0x7a1c20))); put(b, 'marble_black', floor(-w / 2, -.02, w / 2, .3, .001))
    else: put(b, 'marble_cream', floor(-w / 2, -d, w / 2, .3, 0))
    put(b, 'plaster', sweep(SKIRT, [(w / 2, 0), (w / 2, -d), (-w / 2, -d), (-w / 2, 0)], False, c=WHITE), panel(wall(-w / 2, 0, -d, 0), .4, .6, w - .4, h - .5)); a = math.radians(r)
    for m, g in flat(b).items(): R.add(m, at(g, x, 0, z, r), dens=10)
    p = (x + math.sin(a) * -d * .5, h - .04, z + math.cos(a) * -d * .5); R.lamp('area', at=p, power=3.2 if not casino else 4.5, size=(w * .5, .4), color=(1, .74, .46) if casino else (1, .84, .66))
