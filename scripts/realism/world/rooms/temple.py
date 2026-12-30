"""A sunken temple: walls of worn blocks, a carved face taller than a house door, fluted columns with lotus heads, obelisks, reliefs."""
from solid import *

ROCK = lin(0x77735f); MOSS = np.array(lin(0x4a5a30)); PALE_ = np.array(lin(0xb4a888)); WET = np.array(lin(0x3c4a48))


def stained(base=ROCK, low=0.0, moss=.5, seed=3):
    """old stone: light where it is rubbed, dark and green in hollows and near the water"""
    g = np.random.default_rng(seed); w = g.normal(size=(6, 3)) * (1.1, .7, 1.1); ph = g.random(6) * 6
    def f(v, n, h):
        a = np.sin(v @ w.T + ph).sum(1) / 6; c = np.array(base) * (1 + .22 * a + .5 * np.clip(-h, 0, .5) - 1.0 * np.clip(h * 3.0, 0, .85))[:, None]; m = np.clip((n[:, 1] - .35) * 1.2, 0, 1) * np.clip(.55 + 1.6 * a, 0, 1) * moss + np.clip(h * 1.6, 0, .5) * moss; wet = np.clip(1 - (v[:, 1] - low) / .7, 0, 1) * .35; return (c * (1 - m[:, None]) + MOSS * m[:, None]) * (1 - wet[:, None] * .5)
    return f


def masonry(basis, w, h, holes=(), course=.62, seed=1, tint=ROCK, rough=1.0, deep=.3, top=None, fall=0.0):
    """a wall of single blocks, no two alike in depth and shade; holes [(u0, v0, u1, v1)]; fall: how many blocks are missing (0 to 1). In front of the basis' plane by up to 5 cm"""
    o, U, V, N = basis; g = np.random.default_rng(seed); v = []; f = []; c = []; lm = []; y = 0; row = 0; base = np.array(tint)
    while y < h - .05:
        ch = course * g.uniform(.86, 1.16); ch = h - y if h - y - ch < course * .5 else ch; cuts = [0]; x = -g.uniform(.2, .9)
        while x < w: x += course * g.uniform(1.3, 2.5); cuts.append(min(x, w))
        cuts = sorted({round(t, 3) for t in cuts if 0 <= t <= w}); cuts = [t for i, t in enumerate(cuts) if i == 0 or t - cuts[i - 1] > .12] ; cuts[-1] = w
        for a, b in zip(cuts, cuts[1:]):
            spans = [(a, b, y, y + ch)]
            for hu0, hv0, hu1, hv1 in holes:
                nxt = []
                for p, q, r, s in spans:
                    if q <= hu0 or p >= hu1 or s <= hv0 or r >= hv1: nxt.append((p, q, r, s)); continue
                    if p < hu0: nxt.append((p, hu0, r, s))
                    if q > hu1: nxt.append((hu1, q, r, s))
                    if r < hv0: nxt.append((max(p, hu0), min(q, hu1), r, hv0))
                    if s > hv1: nxt.append((max(p, hu0), min(q, hu1), hv1, s))
                spans = nxt
            for p, q, r, s in spans:
                if q - p < .03 or s - r < .03: continue
                j = .009; e = min(.028, (q - p) * .2, (s - r) * .2); d = g.uniform(-.018, .035) * rough; gone = g.random() < fall and r > 1.0
                if gone: d = -.20
                k = len(v); t = base * g.uniform(.80, 1.16) * (1 + g.normal(size=3) * .018); dirt = .72 + .28 * min(1, (r + s) / 2 / 1.3); t = t * dirt * (.5 if gone else 1)
                if g.random() < .16: t = t * .75 + MOSS * .35
                P = lambda u, vv, n: v.append(o + U * u + V * vv + N * n); tip = [g.uniform(-.007, .007) * rough for _ in range(4)]
                for (u, vv), n in zip(((p + j, r + j), (q - j, r + j), (q - j, s - j), (p + j, s - j)), (0,) * 4): P(u, vv, -.05 if not gone else d)
                for (u, vv), n in zip(((p + j + e, r + j + e), (q - j - e, r + j + e), (q - j - e, s - j - e), (p + j + e, s - j - e)), tip): P(u, vv, d + n)
                for (u, vv), n in zip(((p + j, r + j), (q - j, r + j), (q - j, s - j), (p + j, s - j)), tip): P(u, vv, d + n - e)
                f.append((k + 4, k + 5, k + 6, k + 7)); c.append(t)
                for i in range(4): m = (i + 1) % 4; f += [(k + 8 + i, k + 8 + m, k + 4 + m, k + 4 + i), (k + i, k + m, k + 8 + m, k + 8 + i)]; c += [t * .93, t * .6]
        y += ch; row += 1
    # the dark behind the joints
    back = sheet((o - N * .05, U, V, N), w, h, holes, tuple(base * .16)); out = Geo(v, f, None, np.clip(c, 0, 1), 30); return join([out.plane(U, V), back])


def relief(basis, u0, v0, u1, v1, seed=1, tint=ROCK, n=44):
    """a carved frieze: waves, fish and suns in low relief"""
    o, U, V, N = basis; w, h = u1 - u0, v1 - v0; step = h / n; m = int(w / step); u, v = np.meshgrid(np.linspace(0, w, m + 1), np.linspace(0, h, n + 1)); q = v / h; g = np.random.default_rng(seed); z = np.zeros_like(u); per = h * 1.55; k = max(1, round(w / per)); per = w / k; a = (u % per) / per - .5
    wave = np.hypot(a * per, (q - .30) * h); ang = np.arctan2((q - .30) * h, a * per); r = wave / (h * .30); z += .030 * np.exp(-((np.sin(ang * .5 + np.log(np.maximum(r, .05)) * 2.4)) / .42) ** 2) * (r < 1.05)      # a rolled wave
    fx, fy = (((u + per / 2) % per) - per / 2) / (h * .30), (q - .60) / .17; body = fx ** 2 + (fy * (1.15 + .5 * fx)) ** 2; z += np.where(body < 1, .034 * np.sqrt(np.maximum(0, 1 - body)), 0); tail = (np.abs(fx + 1.18) < .28) & (np.abs(fy) < .25 + 1.1 * np.abs(fx + 1.0)); z += tail * .02; z += .010 * np.sin(fx * 16) * np.sin(fy * 7) * (body < .8)
    for b in (.06, .94): z += .028 * np.exp(-((q - b) / .022) ** 4)
    z += .020 * (np.hypot((((u % (per / 6)) / (per / 6)) - .5) * per / 6, (q - .87) * h) < h * .035); z += .003 * np.sin(u * 31 + 7 * np.sin(v * 17))
    P = o + U * (u0 + u)[..., None] + V * (v0 + v)[..., None] + N * (z + .012)[..., None]; from scipy.ndimage import gaussian_filter; hol = np.clip((gaussian_filter(z, 2.5) - z) * 40, -.25, .6); shade = np.clip(1 - hol, .3, 1.2)
    f = []; c = []; W_ = m + 1
    for j in range(n):
        for i in range(m): f.append((j * W_ + i, j * W_ + i + 1, (j + 1) * W_ + i + 1, (j + 1) * W_ + i)); c.append(np.array(tint) * shade[j, i])
    return Geo(P.reshape(-1, 3), f, None, np.clip(c, 0, 1), 60).plane(U, V)


def face(step=.034, colour=None):
    """a calm stone face under a tiered crown, 2.75 high and 2 wide, looking +z, its back open at z = -.55; mouth at y = .93"""
    s = Solid((-1.12, -.1, -.6), (1.12, 2.95, 1.12), step); b, w = s.ball, s.bar
    s.block((0, .16, .02), (.98, .26, .74), .05); b((0, 1.45, .0), (.80, .98, .66), .1); b((0, .92, .10), (.66, .56, .60), .16); b((0, .66, .50), (.24, .17, .20), .14); s.block((0, .40, .1), (.62, .2, .5), .1, .12)
    for q in (-1, 1):
        b((q * .43, 1.14, .38), (.27, .27, .24), .14); s.way([(q * .10, 1.72, .69), (q * .27, 1.80, .665), (q * .46, 1.75, .56), (q * .62, 1.60, .38)], [.045, .052, .048, .03], .05)      # brow
        b((q * .32, 1.53, .70), (.27, .15, .20), .05, True); b((q * .315, 1.515, .465), (.245, .150, .165), .02)      # the hollow and the lidded eye in it
        s.way([(q * .09, 1.50, .60), (q * .20, 1.445, .632), (q * .33, 1.43, .625), (q * .46, 1.465, .56), (q * .56, 1.53, .46)], [.016, .024, .026, .022, .014], .012); s.way([(q * .10, 1.525, .615), (q * .21, 1.480, .660), (q * .33, 1.466, .650), (q * .45, 1.497, .585), (q * .54, 1.55, .48)], .015, .010, True)
        b((q * .115, 1.215, .70), (.085, .075, .10), .05); b((q * .072, 1.160, .79), (.030, .022, .04), .02, True); s.way([(q * .21, 1.22, .66), (q * .33, 1.07, .62), (q * .38, .93, .55)], .012, .05, True)
        b((q * .13, .985, .640), (.19, .058, .10), .04); s.way([(q * .27, .97, .61), (q * .37, 1.015, .54)], [.03, .015], .04); b((q * .85, 1.38, .02), (.085, .36, .19), .05); b((q * .905, 1.44, .05), (.045, .22, .10), .03, True); s.way([(q * .86, 1.05, .04), (q * .85, .72, .10)], [.080, .10], .06); s.ball((q * .87, .72, .12), (.12, .045, .05), .02, True)
    s.way([(0, 1.74, .645), (0, 1.48, .715), (0, 1.27, .815)], [.055, .064, .088], .06); b((0, 1.225, .80), (.10, .078, .095), .05); b((0, .880, .640), (.235, .072, .105), .05); s.way([(-.32, .962, .60), (-.13, .934, .725), (0, .926, .735), (.13, .934, .725), (.32, .962, .60)], .017, .015, True); b((0, 1.075, .72), (.024, .05, .03), .03, True)
    # diadem, lotus band and tiers of the crown
    s.mix(np.maximum(np.hypot(s.p[..., 0] / 1.22, s.p[..., 2]) - .665, np.abs(s.p[..., 1] - 1.97) - .085) - .012, .03); s.mix(np.maximum(np.hypot(s.p[..., 0] / 1.22, s.p[..., 2]) - .690, np.abs(s.p[..., 1] - 2.075) - .022) - .008, .01); s.mix(np.maximum(np.hypot(s.p[..., 0] / 1.22, s.p[..., 2]) - .690, np.abs(s.p[..., 1] - 1.875) - .018) - .008, .01)
    for i in range(17): a = math.radians(-104 + 208 * i / 16); b((.675 * 1.22 * math.sin(a), 1.975, .675 * math.cos(a)), (.045, .055, .045), .01)
    for i in range(15): a = math.radians(-104 + 208 * i / 14); b((.72 * math.sin(a), 2.23, .59 * math.cos(a)), (.085, .175, .07), .012, rot=(0, math.degrees(a), 0)); 
    for i in range(12): a = math.radians(-98 + 196 * i / 11); b((.56 * math.sin(a), 2.46, .46 * math.cos(a)), (.080, .14, .06), .012, rot=(0, math.degrees(a), 0))
    for r, y0, h in ((.62, 2.20, .22), (.50, 2.42, .18), (.42, 2.58, .08), (.30, 2.68, .10)): s.mix(np.maximum(np.hypot(s.p[..., 0] / 1.15, s.p[..., 2]) - r, np.abs(s.p[..., 1] - y0) - h / 2), .02)
    b((0, 2.79, 0), (.17, .15, .16), .03); s.swell(.006, .45, 5); [s.slab(1, y, .016, .016) for y in (.42, .80, 1.18, 1.62, 1.86, 2.33)]
    return s.skin(colour or stained(low=0, moss=.55), 75, [(2, -.55, -1), (1, 0, -1)])


def lotus_column(h=6.4, r=.42, seed=1, tint=ROCK, broken=None):
    """fluted drums on a square base, a lotus for a head; broken: height at which it ends, jagged"""
    g = np.random.default_rng(seed); top = broken or h - 1.0; out = [block(r * 2.7, .24, r * 2.7, 0, .12 - .12, 0, .03).tint(tint), lathe([(r * 1.28, .24), (r * 1.34, .30), (r * 1.34, .36), (r * 1.22, .44), (r * 1.10, .46), (r * 1.06, .52)], 26, tuple(np.array(tint) * 1.04))]; y = .52; k = 0
    while y < top - .05:
        hh = min(top - y, g.uniform(.62, .86)); hh = top - y if top - y - hh < .3 else hh; a = r * (1.02 - .10 * y / h); b = r * (1.02 - .10 * (y + hh) / h); t = np.array(tint) * g.uniform(.84, 1.12); q = lathe([(a - .035, y), (a, y + .02), (b, y + hh - .02), (b - .035, y + hh)], 40, tuple(np.clip(t, 0, 1)), 40, rib=(20, .022)); out.append(at(q, g.uniform(-.012, .012), 0, g.uniform(-.012, .012), g.uniform(0, 18))); y += hh; k += 1
    if broken:
        s = Solid((-r * 1.1, -.2, -r * 1.1), (r * 1.1, .5, r * 1.1), .045); s.mix(np.hypot(s.p[..., 0], s.p[..., 2]) - r * .93, .01); cut = .10 + .18 * np.sin(s.p[..., 0] * 5 + seed) + .10 * np.sin(s.p[..., 2] * 9 + 2 * seed) + .05 * np.sin(s.p[..., 0] * 21 + s.p[..., 2] * 13); s.d = np.maximum(s.d, s.p[..., 1] - cut); out.append(s.skin(stained(tint, -9, .7, seed), 40, [(1, -.12, -1)]).move(0, top + .06, 0))
    else:
        b = r * .92; out.append(lathe([(b, top), (b * 1.14, top + .03), (b * 1.14, top + .10), (b * 1.0, top + .13), (b * 1.05, top + .28), (b * 1.42, top + .52), (b * 1.78, top + .62), (b * 1.80, top + .68), (b * 1.5, top + .70)], 32, tint, 50))
        for i in range(12):
            a = i * 30; p = Geo([(-.10, 0, 0), (.10, 0, 0), (.15, .22, .05), (.09, .44, .19), (0, .56, .28), (-.09, .44, .19), (-.15, .22, .05)], [(0, 1, 2, 3, 4, 5, 6)], c=np.array(tint) * 1.08, smooth=60).move(0, 0, 0); q = tube([(0, 0, 0), (0, .22, .055), (0, .44, .19), (0, .57, .30)], [.03, .03, .025, .015], 5, c=tuple(np.array(tint) * 1.1)); e = tube([(-.10, 0, 0), (-.15, .22, .05), (-.09, .44, .19), (0, .57, .29), (.09, .44, .19), (.15, .22, .05), (.10, 0, 0)], .016, 5, c=tuple(np.array(tint) * 1.1)); out += [at(join([p, q, e]).move(0, top + .12, b * 1.02), r=a)]
        out.append(block(r * 3.5, .26, r * 3.5, 0, top + .70, 0, .035).tint(np.array(tint) * .95)); out.append(block(r * 3.0, h - top - .95, r * 3.0, 0, top + .95, 0, .03).tint(np.array(tint) * .9))
    return join(out)


def obelisk(h=3.6, w=.62, tint=ROCK, seed=1):
    """four faces that lean in, rows of cut signs, a gilded tip on it -> {material: shape}"""
    g = np.random.default_rng(seed); t = w * .62; out = [block(w * 1.75, .22, w * 1.75, 0, 0, 0, .03).tint(np.array(tint) * .9), block(w * 1.4, .20, w * 1.4, 0, .22, 0, .03).tint(np.array(tint) * .96)]; y0, y1 = .42, h - w * .7; at_ = lambda a, y, s: s * (w / 2 + (t - w) / 2 * (y - y0) / (y1 - y0))
    body = Geo([(sx * w / 2, y0, sz * w / 2) for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))] + [(sx * t / 2, y1, sz * t / 2) for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], c=tint, smooth=20); tip = Geo([(sx * t / 2, y1, sz * t / 2) for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))] + [(0, h, 0)], [(i, (i + 1) % 4, 4) for i in range(4)], smooth=20); signs = []
    lean = math.degrees(math.atan2((w - t) / 2, y1 - y0))
    for side in (0, 90, 180, 270):
        y = y1 - .28
        while y > y0 + .22:
            k = int(g.integers(6)); q = w / 2 + (t - w) / 2 * (y - y0) / (y1 - y0); s = w * .20; c = tuple(np.array(tint) * .30); bars = {0: [lathe([(s * .62, 0), (s * .62, .008), (s * .42, .008), (s * .42, 0)], 18, c)], 1: [box(-s, -s * .8 + i * s * .6, 0, s, -s * .55 + i * s * .6, .008) for i in range(3)], 2: [box(-s * .12, -s, 0, s * .12, s, .008), box(-s * .7, s * .2, 0, s * .7, s * .45, .008)], 3: [box(-s, -s, 0, -s * .7, s, .008), box(s * .7, -s, 0, s, s, .008), box(-s * .3, -s * .3, 0, s * .3, s * .3, .008)], 4: [tube([(-s, -s * .3, .002), (-s * .5, s * .3, .002), (0, -s * .3, .002), (s * .5, s * .3, .002), (s, -s * .3, .002)], .013, 4)], 5: [box(-s, -s * .9, 0, s, -s * .65, .008), box(-s * .8, -s * .4, 0, -s * .5, s * .9, .008), box(s * .5, -s * .4, 0, s * .8, s * .9, .008), box(-.8 * s, s * .65, 0, .8 * s, s * .9, .008)]}[k]
            b = join(bars); b = b.turn(90, 'x') if k == 0 else b; signs.append(at(b.tint(c) if k else b, 0, 0, 0).turn(-lean, 'x').move(0, y, q + .001).turn(side)); y -= w * .62
    return {'p_rock': join(out + [body]), 'goldleaf': tip, 'paint': join(signs)}


def rocks(n, w, d, size=(.2, .6), seed=1, tint=ROCK, step=None, moss=.5, low=-9):
    """a heap of n boulders on the floor over w by d"""
    g = np.random.default_rng(seed); out = []
    for i in range(n):
        r = g.uniform(*size) * (1.2 if i == 0 else 1); st = step or max(.05, r / 7); s = Solid((-r * 1.5,) * 3, (r * 1.5,) * 3, st); k = g.uniform(.75, 1.15, 3); s.ball((0, 0, 0), k * r * (1, .8, 1))
        for _ in range(4): a = g.normal(size=3); a /= np.linalg.norm(a); s.d = np.maximum(s.d, (s.p @ a.astype(np.float32)) - r * g.uniform(.55, .80))
        s.swell(r * .10, r * 1.2, int(g.integers(999)), 3); a, q = g.uniform(0, 6.3), math.sqrt(g.random()) ; x, z = math.cos(a) * q * w / 2, math.sin(a) * q * d / 2; y = r * .35; out.append(at(s.skin(stained(np.array(tint) * g.uniform(.8, 1.15), low - y, moss, i + seed), 50, [(1, -y - .03, -1)]), x, y, z, 0))
    return join(out)
