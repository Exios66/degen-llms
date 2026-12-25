"""Hats, glasses and what people carry, modelled in metres with the kit of the props (../props/kit.py), packed into one file for docs/js/gfx/figure-things.js.
python things.py OUT.bin [-p PICTURE.png NAME...]
Blender axes: Z up, the front looks to -Y (that is +Z in the game). Hats: 0,0,0 is the crown of a head whose skull is .154 wide and .200 deep, its middle .012 behind the
crown; eyes .111 below it. Things in hand: 0,0,0 is where the hand holds them. The alpha of a colour says who dyes it: 1 nobody, .5 the look's hatColor (carried things: its
own colour), .25 its accent; the rest of the colour is then a shade of it. Parts of glass keep alpha as how solid they are."""
import os, sys, json, math, struct, gzip
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', 'props')]
import numpy as np, bpy
import kit
from kit import G, pi, tau
kit.MATS['p_straw'] = kit._m(None, 1, .8); kit.MATS['p_wool'] = kit._m(None, 1, .92); kit.MATS['p_satin'] = kit._m(None, 1, .38); kit.MATS['p_cloth'] = kit._m(None, 1, .85); kit.MATS['p_terry'] = kit._m(None, 1, .97); kit.MATS['p_knit'] = kit._m(None, 1, .92)
kit.MATS['p_feather'] = kit._m(None, 1, .7); kit.MATS['p_bright'] = kit._m(None, 1, .16); kit.MATS['p_brushed'] = kit._m(None, 1, .34); kit.MATS['p_hide'] = kit._m(None, 1, .5); kit.MATS['p_hard'] = kit._m(None, 1, .45); kit.MATS['p_shine'] = kit._m(None, 1, .22); kit.MATS['p_clear'] = kit._m(None, 1, .04)
kit.NAMES[:] = list(kit.MATS)
KIND = dict(p_straw=15, p_wool=9, p_satin=6, p_cloth=0, p_terry=12, p_knit=11, p_feather=9, p_bright=5, p_brushed=5, p_hide=4, p_hard=13, p_shine=14, p_clear=-1)
GOLD = '#d9a94c'; BLACK = '#15151a'; THINGS = {}
def dye(shade=1., who=.5): return (shade, shade, shade, who)
HAT, TRIM = dye(), dye(1, .25)
def hatdark(k): return dye(k, .5)
def thing(name, **meta):
    def d(f): THINGS[name] = (f, meta); return f
    return d
A, B, BACK = .0775, .1005, .012                       # the skull: half width, half depth, how far its middle is behind the crown
def head(g, grow=0.): return g.at(0, BACK, 0, k=(1, (B + grow) / (A + grow), 1))
def ell(a, r, z=0, off=BACK, k=B / A): return (r * math.sin(a), off - r * k * math.cos(a), z)
def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def shell(g, pts, seg=40, **k):
    """a hat body turned round the skull: outside and inside"""
    with head(g): return g.lathe(pts, seg=seg, a=60, **k)

def dome(g, z0=-.068, top=.020, r=.0865, c=HAT, m='cloth', panels=0, c2=None, n=12, seg=48, thick=.0025):
    def f(u, v):
        a = u * tau; t = v * pi / 2; q = math.cos(t) ** .62 if v < 1 else 0; seam = 1 - .012 * math.exp(-((abs((a * panels / tau) % 1 - .5) - .5) * 26) ** 2) if panels else 1
        return ell(a, r * q * seam, z0 + (top - z0) * math.sin(t) ** .86)
    col = (lambda x, y, z: c2 if c2 and y < BACK - .05 else c) if c2 else c
    g.grid(f, seg, n, wu=True, m=m, c=col, a=70); q = thick
    g.grid(lambda u, v: (lambda p: (p[0] * .97, BACK + (p[1] - BACK) * .97, p[2] - q))(f(1 - u, v * .8)), seg // 2, 4, wu=True, m=m, c=hatdark(.35) if c[3:] == (.5,) else c, a=70)

def peak(g, z=-.064, length=.072, width=1.02, c=HAT, r=.0865, drop=.030, curve=.020, m='cloth', under=None):
    """a cap's peak: starts on the band, bends down at the sides"""
    def f(u, v, up=0):
        a = (u - .5) * 2 * width; s = math.cos((u - .5) * pi) ** .55 if 0 < u < 1 else 0; x, y, _ = ell(a, r); side = (u - .5) * 2; k = v * length * s
        return (x + math.sin(a) * k * .25, y - k * (.9 + .1 * math.cos(a)), z - curve * side ** 2 * (.35 + v) - drop * v * s + up)
    g.grid(lambda u, v: f(u, v, .0016), 28, 7, m=m, c=c, a=50); g.grid(lambda u, v: f(1 - u, v, -.0016), 28, 7, m=m, c=under or c, a=50)
    g.tube([f(u, 1) for u in np.linspace(0, 1, 25)], .0021, m, c, n=25, seg=6)
    if g.hi:
        for t in (.3, .5, .7, .88): g.tube([f(u, t, .0019) for u in np.linspace(.06, .94, 21)], .0005, m, hatdark(.72), n=21, seg=3, cap=False)

@thing('cap')
def cap(g):
    dome(g, panels=6); peak(g); g.ball(.0065, (0, BACK, .0205), 10, z=.55, m='cloth', c=HAT)
    if g.hi:
        for i in range(6): g.tube([ell(i * tau / 6 + .5236, .0872 * math.cos(t) ** .62, -.068 + .0885 * math.sin(t) ** .86) for t in np.linspace(0, 1.45, 10)], .0011, 'cloth', hatdark(.8), n=10, seg=4, cap=False)
        for i in range(6): p = ell((i + .5) * tau / 6 + .5236, .0705, -.004); g.ring(.0028, .0009, p, seg=8, tube=4, m='cloth', c=hatdark(.65), r=(0, 0, 0))
    # a badge sewn on the front
    n = 20; g.grid(lambda u, v: (lambda a, z, k: ell(a, .0878 * math.cos(math.asin(min(1, max(0, (z + .068) / .088)) ** (1 / .86))) ** .62 + .0012 * k, z))((u - .5) * .50, -.052 + v * .034, 1), 10, 6, m='cloth', c=TRIM, a=50)

@thing('visor')
def visor(g):
    with head(g): g.lathe([(.0868, -.068), (.0888, -.066), (.0872, -.034), (.0850, -.033), (.0855, -.068)], seg=44, m='cloth', c=HAT, a=30)
    peak(g, length=.082, drop=.026)
    g.grid(lambda u, v: ell((u - .5) * .55, .0893 - .0008 * v, -.060 + v * .022), 8, 2, m='cloth', c=TRIM)

def brimmed(g, m, top, r0, r1, brim, snap, side, pinch=0, crease=0, band=.034, z0=-.058, c=HAT, seg=56, trim=TRIM, flat=0, curl=.35, bow=True):
    """fedora, straw hat, cowboy hat: a crown with a crease, a band of ribbon, a brim that dips and rises"""
    def crown(u, v):
        a = u * tau; k = v / .62 if v < .62 else 1; q = 0 if v <= .62 else (v - .62) / .38; r = r0 + (r1 - r0) * k; z = z0 + (top - z0) * (k * .985)
        if q: r *= math.cos(q * pi / 2) ** .8 if q < 1 else 0; z += (top - z0) * .015 + .010 * math.sin(q * pi / 2) * (1 - flat)
        x, y, _ = ell(a, r); front = max(0, math.cos(a)); lift = smooth(k * 1.2 - .2)
        x *= 1 - pinch * front ** 1.5 * lift * (1 - .3 * q); z += .012 * front * lift - .006 * lift * (1 - front)
        if q: z -= crease * math.exp(-(x / .020) ** 2) * smooth(q * 1.5) * (.55 + .45 * front)
        return x, y, z
    g.grid(crown, seg, 22, wu=True, m=m, c=c, a=75)
    def rim(u, v, up=0):
        a = u * tau; r = r0 + brim * v; x, y, _ = ell(a, r, k=1 + (B / A - 1) * (r0 / r)); f = math.cos(a); s = math.sin(a) ** 2
        z = z0 - snap * max(0, f) ** 1.5 * v ** 1.4 + side * s * v ** 1.8 + (snap * curl) * max(0, -f) ** 1.5 * v ** 2; return x * (1 - (.10 * s * v ** 2 if side > .02 else 0)), y, z + up
    g.grid(lambda u, v: rim(u, v, .0016), seg, 8, wu=True, m=m, c=c, a=60); g.grid(lambda u, v: rim(1 - u, v, -.0016), seg, 8, wu=True, m=m, c=c, a=60)
    g.tube([rim(u, 1) for u in np.linspace(0, 1, seg, endpoint=False)], .0024, m, c if m != 'wool' else hatdark(.7), n=seg, seg=6, closed=True)
    if band:
        L = lambda u, v: (lambda p: (p[0] * 1.016, BACK + (p[1] - BACK) * 1.013, z0 + .001 + v * band))(crown(u, .62 * v * band / (top - z0)))
        g.grid(L, seg, 3, wu=True, m='satin', c=trim, a=50)
        if bow:
            for s in (-1, 1): p = ell(pi / 2 + s * .12, r0 * 1.03); g.box(.006, .022, band * .84, (p[0] + .002, p[1], z0 + band * .5), m='satin', c=trim, b=.002, r=(0, 0, s * 8))
            p = ell(pi / 2, r0 * 1.05); g.box(.005, .008, band * .9, (p[0] + .003, p[1], z0 + band * .5), m='satin', c=trim, b=.002)
@thing('fedora')
def fedora(g): brimmed(g, 'wool', .058, .0872, .0790, .056, .020, .012, pinch=.30, crease=.026)
@thing('cowboy')
def cowboy(g): brimmed(g, 'wool', .066, .0875, .0780, .088, .034, .058, pinch=.34, crease=.034, band=.014, bow=False); g.box(.004, .020, .016, (ell(pi / 2, .092)[0], BACK, -.050), m='bright', c='#cfd3d6', b=.003)
@thing('sunhat')
def sunhat(g): brimmed(g, 'straw', .034, .0880, .0760, .140, .034, -.030, crease=0, band=.026, flat=.4, curl=-.9)
@thing('tophat')
def tophat(g):
    P = [(.0, .092), (.082, .092), (.0855, .089), (.0830, .040), (.0820, .0), (.0868, -.056), (.0885, -.060)]; shell(g, P[::-1], m='satin', c=HAT)
    brimmed(g, 'satin', -.050, .0868, .0860, .044, .010, .024, band=0, curl=.6); shell(g, [(.0878, -.057), (.0840, -.022), (.0820, -.022)], m='satin', c=TRIM)
@thing('bucket')
def bucket(g):
    shell(g, [(.090, -.062), (.0815, .008), (.078, .014), (.0, .018)], m='cloth', c=HAT); shell(g, [(.127, -.104), (.1285, -.102), (.0905, -.058), (.0885, -.060)], m='cloth', c=HAT); shell(g, [(.0885, -.061), (.127, -.105)], m='cloth', c=hatdark(.6))
    if g.hi:
        for t in (.25, .45, .65, .85): shell(g, [(.0905 + .038 * t - .0004, -.0585 - .0445 * t), (.0905 + .038 * t + .0008, -.0578 - .0445 * t), (.0905 + .038 * t + .001, -.0600 - .0445 * t)], m='cloth', c=hatdark(.7))
@thing('beanie')
def beanie(g):
    dome(g, z0=-.060, top=.030, r=.0895, m='knit', n=14); shell(g, [(.0890, -.088), (.0935, -.086), (.0960, -.070), (.0950, -.054), (.0900, -.050)], m='knit', c=hatdark(.88)); g.ball(.021, (0, BACK, .045), 18, m='terry', c=TRIM)
@thing('pillbox')
def pillbox(g):
    # a bellhop's round cap, a little to one side, cord round it and a button
    with g.at(.010, .004, .010, r=(-5, 7, 0)):
        shell(g, [(.0790, -.034), (.0812, -.032), (.0800, .018), (.0775, .0225), (.0, .025)], m='wool', c=HAT)
        for z in (-.029, .015): shell(g, [(.0805 + .0022 * math.cos(t), z + .0022 * math.sin(t)) for t in np.linspace(-pi, pi, 7)], m='satin', c=TRIM)
        g.ball(.006, (0, BACK, .027), 12, z=.7, m='bright', c=GOLD)
        for i in range(8 if g.hi else 0): g.ball(.0042, ell((i - 3.5) * .20, .0828, -.007), 8, m='bright', c=GOLD)
@thing('chef')
def chef(g):
    shell(g, [(.0850, -.066), (.0872, -.066), (.0880, .010), (.0860, .012)], m='cloth', c='#f3f1ec')
    def f(u, v):
        a = u * tau; t = v * pi * .56; q = .0865 + .040 * math.sin(min(1, v * 1.7) * pi * .62) if v < .55 else (.0865 + .040 * math.sin(.935 * pi * .62)) * math.cos((v - .55) / .45 * pi / 2) ** .55 if v < 1 else 0
        w = .0045 * math.sin(a * 17) * (1 - v) + .006 * math.sin(a * 5 + v * 3) * math.sin(v * pi); x, y, _ = ell(a, q + w); return x + .010 * v, y + .012 * v, .010 + .105 * math.sin(v * pi / 2) ** .8 + .006 * math.sin(a * 3 + 1) * math.sin(v * pi)
    g.grid(f, 96, 18, wu=True, m='cloth', c='#f3f1ec', a=80)
@thing('headset')
def headset(g):
    arc = [(.0885 * math.cos(t), .010, -.098 + .112 * math.sin(t)) for t in np.linspace(.0, pi, 21)]; g.tube(arc, .0042, 'hard', '#1b1c20', n=26, seg=8); g.tube([(x * .97, y, z - .005) for x, y, z in arc[5:16]], .0055, 'hide', '#101114', n=16, seg=8)
    for s in (-1, 1):
        with g.at(s * .091, .010, -.118, r=(0, s * 90, 0)):
            g.lathe([(0, .020), (.019, .020), (.024, .016), (.026, .007), (.027, .002), (.0, .002)], seg=28, m='hard', c='#1b1c20', a=50); g.lathe([(.013, -.007), (.018, -.012), (.0255, -.007), (.026, .001), (.013, .002)], seg=28, m='hide', c='#0d0e10', a=70)
            g.lathe([(0, .0215), (.010, .0215), (.011, .0195)], seg=16, m='brushed', c='#9a9da2')
    g.tube([(.093, -.006, -.128), (.088, -.045, -.150), (.062, -.082, -.168), (.032, -.098, -.172)], .0019, 'hard', '#1b1c20', n=16, seg=6); g.ball(.0072, (.030, -.099, -.172), 12, m='terry', c='#0c0c0e')
def plume(g, at, h, lean, c, n=52, w=.05, seed=0, turn=0):
    """an ostrich feather: a quill that bends over, fine barbs that hang from it"""
    rng = np.random.default_rng(seed); Q = lambda t: np.array([at[0] + lean * t ** 2 * math.sin(turn), at[1] + lean * t ** 2 * math.cos(turn), at[2] + h * math.sin(t * 1.9) / math.sin(1.57) * .97]); n = n if g.hi else n // 3
    g.tube([Q(t) for t in np.linspace(0, 1, 9)], [.0016, .0005], 'feather', c, n=12, seg=5)
    for i in range(n):
        t = .12 + .88 * i / (n - 1); p = Q(t); d = Q(min(1, t + .02)) - Q(t - .02); d /= np.linalg.norm(d) + 1e-9
        for s in (-1, 1):
            L = w * (math.sin(min(1, t * 1.15) * pi) ** .5 * .8 + .35) * (.85 + .3 * rng.random()); side = np.cross(d, [math.sin(turn), math.cos(turn), .2]); side /= np.linalg.norm(side) + 1e-9; side *= s; q = .0052 if g.hi else .012
            g.grid(lambda u, v: p + side * L * v * .9 + d * (L * .55 * v ** .8 + (u - .5) * q * (1 - v * .6)) + np.array([0, 0, -L * .55 * v ** 2.2]) + np.array([math.sin(turn), math.cos(turn), 0]) * L * .25 * v ** 2 * (rng.random() * .2 + .9), 1, 4, m='feather', c=c, a=80)
@thing('plume')
def plume_(g):
    shell(g, [(.0835, -.052), (.0870, -.050), (.0862, -.030), (.0835, -.028)], m='bright', c=GOLD); r = lambda a: ell(a, .083, -.028)
    for i in range(9): a = (i - 4) * .26; p = ell(a, .0890, -.040 + .010 * math.cos(a * 2)); g.ball(.0065 - .0007 * abs(i - 4), p, 10, m='shine', c=TRIM); g.ring(.0068, .0012, p, seg=12, tube=5, ax='y', m='bright', c=GOLD)
    for i, (x, h, tr) in enumerate(((0, .36, 0), (-.030, .31, -.5), (.030, .31, .5), (-.055, .25, -1.0), (.055, .25, 1.0))): plume(g, (x, -.04, -.030), h, .16, HAT if i % 2 == 0 else TRIM, seed=i, turn=tr, w=.062)
@thing('tiara')
def tiara(g):
    P = [ell(a, .0860, -.030 + .010 * math.cos(a), k=1.2) for a in np.linspace(-1.5, 1.5, 25)]; g.tube(P, .0022, 'bright', '#dfe3e8', n=30, seg=6)
    for i in range(13):
        a = (i - 6) * .20; h = .034 * math.exp(-(a / .75) ** 2) + .008; p = np.array(ell(a, .0862, -.030 + .010 * math.cos(a), k=1.2)); q = p + [0, .006, h]; g.tube([p, p + [.003, 0, h * .5], q], .0011, 'bright', '#dfe3e8', n=6, seg=5); g.ball(.0042 if i % 2 else .0052, tuple(q), 8, m='bright', c='#f4f7ff')
        if i < 12: b = np.array(ell(a + .1, .0862, -.030 + .010 * math.cos(a), k=1.2)); g.ball(.0030, tuple(b + [0, 0, .006 + h * .25]), 8, m='bright', c='#e8f0ff')
@thing('veil')
def veil(g):
    g.tube([ell(a, .082, -.004 - .012 * abs(a), k=1.0) for a in np.linspace(-1.5, 1.5, 15)], .003, 'satin', '#f6f2ea', n=22, seg=6)
    for i in range(7): a = (i - 3) * .35; p = ell(a, .083, .001 - .012 * abs(a), k=1.); [g.ball(.0055, (p[0] + .005 * math.cos(q), p[1] - .003, p[2] + .005 * math.sin(q)), 8, z=.6, m='satin', c='#f8f4ec') for q in np.arange(5) * tau / 5]
    def f(k): return lambda u, v: ((u - .5) * (.17 + .30 * v) * (1 - .10 * k), BACK + .045 + .10 * v ** .6 + .012 * math.sin(u * 40 + k * 2) * v + .03 * k * v - .05 * (2 * (u - .5)) ** 2 * (1 - v * .6), -.002 - (.62 - .12 * k) * v ** 1.15 - .05 * (2 * (u - .5)) ** 2)
    for k in (0, 1): g.grid(f(k), 40, 12, m='clear', c=(.96, .95, .92, .22), a=80)
@thing('flower')
def flower(g):
    with g.at(.080, -.028, -.070, r=(10, 72, 15)):
        for ring, (n, L, up, s) in enumerate(((6, .030, 18, 1.), (5, .021, 48, .92))):
            for i in range(n):
                with g.at(r=(0, 0, 360 * i / n + 30 * ring)): g.grid(lambda u, v: ((u - .5) * L * 1.15 * math.sin(.18 + .74 * v * pi / 1.0) ** .8, -.003 - L * (v * (1 - .16 * (2 * u - 1) ** 2)) * math.cos(math.radians(up + 14 * v)), L * v * math.sin(math.radians(up + 14 * v)) - .007 * v ** 3 + .005 * (2 * u - 1) ** 2 * v), 8, 8, m='satin', c=dye(s, .5), a=80, back=.0006)
        g.ball(.0055, (0, 0, .006), 10, m='terry', c='#e0b040')
    for i in range(2):
        with g.at(.080, -.028, -.070, r=(10, 72, 100 + i * 150)): g.grid(lambda u, v: ((u - .5) * .020 * math.sin(v * pi) ** .8, -.012 - .038 * v, .004 * math.cos(u * pi) - .006 * v), 4, 6, m='satin', c='#3c6b34', a=60, back=.0006)
@thing('helm')
def helm(g):
    m = 'brushed'; c = '#b9bec4'
    def f(u, v):
        a = u * tau; k = v; q = .101 if v < .5 else .101 * math.cos((v - .5) * pi) ** .55 if v < 1 else 0; z = -.225 + .20 * (v / .5) if v < .5 else -.025 + .060 * math.sin((v - .5) * pi); x, y, _ = ell(a, q + (.006 * (1 - v / .5) ** 2 if v < .5 else 0)); y -= .016 * max(0, math.cos(a)) ** 6 * (v < .75); return x, y, z
    g.grid(f, 64, 26, wu=True, m=m, c=c, a=60, cells=lambda i, j: not (abs((i + .5) % 1 - .5) > .333 and False) and not (.405 < j < .432 and (i < .19 or i > .81) and not (i < .012 or i > .988)))
    g.grid(lambda u, v: (lambda p: (p[0] * .96, BACK + (p[1] - BACK) * .96, p[2]))(f(1 - u, v * .8)), 32, 8, wu=True, m=m, c='#0a0a0c', a=60)
    g.grid(lambda u, v: (lambda a: (ell(a, .1022)[0], ell(a, .1022)[1] - .016 * max(0, math.cos(a)) ** 6 - .0008, -.122 + .011 * v - .004 * abs(math.sin(a))))((u - .5) * 1.9 + .0), 24, 1, m='hard', c='#050506', a=60, cells=lambda i, j: abs(i - .5) > .025)
    for q in (-.129, -.104): g.tube([(ell(a, .1035)[0], ell(a, .1035)[1] - .016 * max(0, math.cos(a)) ** 6, q - .004 * abs(math.sin(a))) for a in np.linspace(-.97, .97, 25)], .0022, 'brushed', c, n=30, seg=6)
    for z, r in ((-.222, .109), (-.070, .1035)): shell(g, [(r + .003 * math.cos(t), z + .004 * math.sin(t)) for t in np.linspace(-pi, pi, 7)], m='bright', c=GOLD)
    g.tube([(0, f(0, v)[1] - .002, f(0, v)[2]) for v in np.linspace(.02, .98, 18)], .0032, 'bright', GOLD, n=26, seg=6)
    for s in (-1, 1):
        for i in range(12 if g.hi else 4): a = s * (.20 + .13 * (i % 4)); p = ell(a, .1035, -.135 - .018 * (i // 4)); g.ball(.0032, (p[0], p[1] - .010 * math.cos(a) ** 6, p[2]), 6, m='hard', c='#08080a')
    for i in range(5): plume(g, (0, BACK + .01 + i * .012, .030), .15 - .012 * i, .10 + .03 * i, HAT, n=30, w=.040, seed=i + 9, turn=(i - 2) * .12)
@thing('nemes')
def nemes(g):
    a_, b_ = '#d9a94c', dye(1, .5); stripe = lambda k: kit.hard(lambda x, y, z: a_ if (k(x, y, z) % .020) < .0105 else b_)
    def f(u, v): a = u * tau; t = v * pi / 2; q = math.cos(t) ** .6 if v < 1 else 0; return ell(a, .0925 * q, -.050 + .074 * math.sin(t) ** .85)
    g.grid(f, 64, 16, wu=True, m='cloth', c=stripe(lambda x, y, z: z), a=70); shell(g, [(.0900, -.062), (.0945, -.060), (.0940, -.042), (.0900, -.040)], m='bright', c=GOLD)
    for s in (-1, 1):
        def lap(u, v, s=s): w = .074 + .022 * smooth(v * 2.2) - .010 * v; x = .070 + .030 * smooth(v * 1.8) - .030 * smooth(v * 1.6 - .6) + (u - .5) * w; return s * x, BACK + .030 - .075 * smooth(v * 1.5) - .012 * math.sin(u * pi) * (1 if v > .3 else .4) + .03 * (1 - v), -.050 - .285 * v
        g.grid(lap if s > 0 else (lambda u, v, l=lap: l(1 - u, v)), 10, 40, m='cloth', c=stripe(lambda x, y, z: z), a=70, back=.003)
        def wing(u, v, s=s): return s * (.090 + .034 * math.sin(u * pi) ** .7 * v ** .7 + .012 * v), BACK + .035 + .02 * v - .03 * u, -.045 - .13 * v
        g.grid(lambda u, v: wing(u if s > 0 else 1 - u, v), 6, 16, m='cloth', c=stripe(lambda x, y, z: z), a=70, back=.003)
    g.grid(lambda u, v: ((u - .5) * (.18 - .10 * v), BACK + .095 + .012 * math.sin(v * pi) - .02 * v, -.03 - .20 * v), 12, 16, m='cloth', c=stripe(lambda x, y, z: z), a=70, back=.003)
    y = ell(0, .0950)[1]; g.tube([(0, y, -.050), (0, y - .012, -.030), (0, y - .006, -.012), (0, y - .018, .008), (0, y - .030, .012)], [.004, .006, .008, .009, .004], 'bright', GOLD, n=20, seg=10)
@thing('jester')
def jester(g):
    shell(g, [(.0880, -.066), (.0920, -.064), (.0915, -.048), (.0880, -.046)], m='satin', c=TRIM)
    for k, (tr, c) in enumerate(((-90, HAT), (90, TRIM), (180, HAT))):
        r = math.radians(tr); d = np.array([math.sin(r), -math.cos(r) * 1.1, 0]); base = np.array([0, BACK, 0]) + d * .036; P = [base + [0, 0, -.052], base + d * .016 + [0, 0, -.010], base + d * .055 + [0, 0, .040], base + d * .115 + [0, 0, .045], base + d * .158 + [0, 0, .002]]
        g.tube(P, [.058, .054, .040, .022, .004], 'satin', c, n=26, seg=20); g.ball(.0105, tuple(P[-1] + [0, 0, -.010]), 14, m='bright', c=GOLD)
    dome(g, z0=-.056, top=.012, r=.0875, c=TRIM, m='satin')

# glasses: 0,0,0 is the middle between the eyes, on the bridge of the nose; ears .085 to the side and .075 to .085 behind
def frame(g, w, h, gap, c, m, t, lens, e=2.6, wrap=.16, drop=.0):
    F = lambda x: .010 * (x / .07) ** 2 + 0
    def rim(s, k): 
        O = []
        for i in range(32): a = i * tau / 32; r = (abs(math.cos(a)) ** e + abs(math.sin(a)) ** e) ** (-1 / e); x = s * (gap / 2 + w / 2) + math.cos(a) * r * w / 2 * k; z = math.sin(a) * r * h / 2 * k * (1 - drop * math.cos(a) * s * (math.sin(a) < 0)); O.append((x, F(x), z))
        return O
    for s in (-1, 1):
        O = rim(s, 1); g.tube(O, t, m, c, n=32, seg=8, closed=True)
        L = [(s * (gap / 2 + w / 2), F(s * (gap / 2 + w / 2)) - .0012, 0)] + [(x, y - .0002, z) for x, y, z in rim(s, .985)]; g.add(kit.Part(L, [[0, 1 + i, 1 + (i + 1) % 32] for i in range(32)]), 'shine' if lens[3] > .9 else 'clear', lens if lens[3] < .9 else '#0a0a0d', a=80)
        x = s * (gap / 2 + w); g.box(.006, .006, .0065, (x + s * .002, F(x) + .001, h * .22), m=m, c=c, b=.0015); g.tube([(x + s * .004, F(x) + .003, h * .22), (s * .0765, .045, h * .20), (s * .0800, .088, h * .12), (s * .0790, .108, -.012), (s * .0770, .118, -.026)], t * .95, m, c, n=24, seg=7)
        g.tube([(s * (gap / 2 + .0015), .002, .003), (s * .0085, .007, -.003), (s * .0095, .008, -.009)], .0008, 'bright', '#c9ccd0', n=8, seg=5) if g.hi else None; g.ball(.0034, (s * .0088, .008, -.007), 8, z=1.6, m='hard', c='#d8cfc2')
    b = gap / 2; g.tube([(-b, F(b), h * .16), (0, -.0028, h * .20), (b, F(b), h * .16)], t * 1.05, m, c, n=10, seg=8)
@thing('clear', at='nose')
def clear(g): frame(g, .049, .036, .019, dye(1, .25), 'shine', .00175, (.93, .96, .96, .045))
@thing('shades', at='nose')
def shades(g): frame(g, .054, .042, .016, '#101014', 'shine', .0021, (.02, .021, .026, .93), e=2.9)

# ── in hand
@thing('drink', at='hand')
def drink(g):
    # a highball: thick base, ice, two fingers left to drink, a slice of lime on the rim
    h = .128; z = -h / 2; r = .0335
    g.lathe([(0, z), (r * .86, z), (r * .90, z + .003), (r, z + h), (r - .0008, z + h + .0008), (r - .0018, z + h), (r * .86, z + .012), (0, z + .011)], seg=36, m='clear', c=(.90, .95, .95, .13), a=50)
    g.lathe([(0, z + .0125), (r * .85, z + .0135), (r * .92, z + h * .70), (0, z + h * .70)], seg=32, m='clear', c=(.80, .30, .08, .62), a=50)
    for i in range(3): g.box(.021, .021, .021, (.009 * math.cos(i * 2.2), .009 * math.sin(i * 2.2), z + h * .67 - i * .014), r=(20 * i, 14, 40 * i), m='clear', c=(.95, .97, 1, .32), b=.003)
    with g.at(r * .95, 0, z + h - .002, r=(90, 0, 90)): g.lathe([(0, -.0018), (.018, -.0018), (.0185, 0), (.018, .0018), (0, .0018)], seg=24, m='shine', c='#8fb53a'); g.lathe([(0, .0020), (.0155, .0020), (.0155, .0019)], seg=24, m='shine', c='#dfe9a8')
    g.cyl(.0022, .17, (-.010, .004, z + .10), r=(8, -10, 0), m='hard', c='#15151a', seg=8)
@thing('phone', at='hand')
def phone(g):
    # held upright, the screen looks at whoever holds it (that is to the back)
    def slab(w, h, t, y, m, c, q=.0115, b=.0014): g.extrude([(sx * (w / 2 - q) + q * math.cos(a), sy * (h / 2 - q) + q * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, 7 if g.hi else 3))], t, b=b, at=(0, y, 0), r=(90, 0, 0), m=m, c=c)
    slab(.0715, .147, .0076, .0078, 'brushed', '#5a5d63'); slab(.0690, .1445, .0006, .0082, 'shine', '#07080a', .0105, 0); slab(.0690, .1445, .0006, .0004, 'shine', dye(1, .5), .0105, 0)
    g.box(.030, .0030, .032, (.0175, -.0018, .050), m='shine', c='#101114', b=.0014)
    for x, z in ((.011, .058), (.011, .043), (.025, .050)): g.lathe([(0, .0012), (.0048, .0012), (.0058, 0), (.0058, -.002)], (x, -.0034, z), r=(90, 0, 0), seg=20, m='bright', c='#2a2d33')
@thing('tray', at='hand')
def tray(g):
    g.lathe([(0, 0), (.170, 0), (.178, .004), (.180, .019), (.182, .020), (.1765, .0205), (.173, .007), (0, .005)], seg=64, m='brushed', c='#c9cdd2', a=40); g.lathe([(0, .0054), (.166, .0054)], seg=48, m='hide', c='#17181b')
    def flute(x, y): g.lathe([(0, 0), (.027, 0), (.028, .0015), (.006, .005), (.0032, .012), (.0032, .070), (.010, .085), (.021, .115), (.0235, .150), (.0205, .195), (.0195, .195), (.0222, .150), (.0195, .116), (.006, .088)], (x, y, .0056), seg=20, m='clear', c=(.90, .95, .95, .14), a=60); g.lathe([(0, .087), (.006, .088), (.0192, .116), (.0218, .150), (.0212, .168), (0, .168)], (x, y, .0056), seg=18, m='clear', c=(.95, .72, .28, .55), a=60)
    for x, y in ((.055, .050), (-.060, .045), (.070, -.045), (-.050, -.060)): flute(x, y)
    g.lathe([(0, 0), (.036, 0), (.038, .078), (.0365, .078), (.034, .010), (0, .010)], (0, -.005, .0056), seg=22, m='clear', c=(.90, .95, .95, .14)); g.lathe([(0, .0105), (.034, .0105), (.0358, .045), (0, .045)], (0, -.005, .0056), seg=20, m='clear', c=(.62, .28, .06, .75))
@thing('suitcase', at='hand')
def suitcase(g):
    # hard shell cabin case with ribs, corners, zip and four castors; the pulled handle is 0,0,0, the floor 1.02 below
    w, d, h, f = .40, .23, .52, -1.02; b0 = f + .055; g.box(w, d, h, (0, .03, b0), base=True, m='shine', c=HAT, b=.045, seg=5); yb = .03
    for i in range(8): g.box(.020, d + .007, h - .10, (-w / 2 + .058 + i * (w - .116) / 7, yb, b0 + .05), base=True, m='shine', c=HAT, b=.0085, seg=3)
    g.box(w + .003, .009, h + .003, (0, yb, b0 - .0015), base=True, m='cloth', c='#17181b', b=.040, seg=5); g.box(w + .005, .003, h + .005, (0, yb, b0 - .0025), base=True, m='bright', c='#b9bcc0', b=.0014, seg=1)
    g.tube([(-.062, yb, b0 + h - .002), (-.054, yb, b0 + h + .024), (.054, yb, b0 + h + .024), (.062, yb, b0 + h - .002)], .0085, 'hide', '#1a1b1d', n=16, seg=8)
    for s in (-1, 1): g.cyl(.0062, -(b0 + h) - .008, (s * .085, 0 + .001, b0 + h - .004), base=True, m='bright', c='#c6c9cc', seg=12); g.box(.030, .024, .012, (s * .085, .001, b0 + h + .001), m='hard', c='#1a1b1d', b=.003)
    g.box(.205, .026, .030, (0, .001, .0), m='hide', c='#17181a', b=.012, seg=4); g.box(.022, .028, .008, (0, .001, .0135), m='hard', c='#4a4d52', b=.003)
    g.box(.055, .004, .020, (.10, yb - d / 2 - .004, b0 + h - .10), m='bright', c=GOLD, b=.0015)
    for x in (-1, 1):
        for y in (-1, 1):
            c = (x * (w / 2 - .055), yb + y * (d / 2 - .05), f); g.box(.040, .040, .022, (c[0], c[1], b0 - .006), m='hard', c='#202226', b=.006); [g.cyl(.0235, .010, (c[0] + q * .0085, c[1] + .006, f + .0235), ax='x', m='hard', c='#141416', seg=20) for q in (-1, 1)]; g.box(.007, .020, .030, (c[0], c[1] + .003, f + .040), m='hard', c='#34373c', b=.002)
    # a tag from the airline
    g.box(.030, .0012, .085, (-.050, yb - .022, b0 + h - .045), r=(10, 6, 0), m='hard', c='#f0ece2', b=0); g.box(.026, .0016, .018, (-.049, yb - .0235, b0 + h - .030), r=(10, 6, 0), m='hard', c='#1b1c20', b=0)
@thing('bag', at='hand')
def bag(g):
    # a structured handbag of leather, short handles
    w, d, h = .29, .115, .20; top = -.125
    def f(u, v):
        a = u * tau; k = 1 - .22 * v ** 1.6; e = 4.; q = (abs(math.cos(a)) ** e + abs(math.sin(a)) ** e) ** (-1 / e); return math.cos(a) * q * w / 2 * (1 - .06 * v), math.sin(a) * q * d / 2 * k * (1 - .55 * v ** 3), top - h * (1 - v) + (0.0 if v < 1 else 0) - .006 * math.sin(v * pi) * math.cos(2 * a)
    g.grid(f, 48, 14, wu=True, m='hide', c=HAT, a=60); g.box(w * .985, d * .97, .012, (0, 0, top - h + .003), m='hide', c=hatdark(.7), b=.005); g.tube([(-w * .47, 0, top + .001), (w * .47, 0, top + .001)], .0032, 'bright', GOLD, n=2, seg=8)
    for s in (-1, 1):
        g.tube([(-.070, s * .034, top - .040), (-.066, s * .030, top + .010), (-.046, s * .014, -.018), (0, s * .008, .0), (.046, s * .014, -.018), (.066, s * .030, top + .010), (.070, s * .034, top - .040)], .0050, 'hide', hatdark(.78), n=36, seg=8)
        for x in (-.070, .070): g.ring(.0085, .0016, (x, s * .039, top - .030), seg=16, tube=6, ax='y', m='bright', c=GOLD); g.box(.017, .004, .050, (x, s * .0405, top - .062), m='hide', c=hatdark(.78), b=.0015)
    g.box(.034, .005, .022, (0, -d / 2 * .86 - .001, top - .062), m='bright', c=GOLD, b=.002); g.tube([(.070, -.036, top - .02), (.085, -.045, top - .06), (.084, -.047, top - .10)], .0012, 'hide', hatdark(.6), n=8, seg=5); g.box(.022, .003, .034, (.084, -.048, top - .115), m='hide', c=hatdark(.6), b=.001)
@thing('shopping', at='hand')
def shopping(g):
    # two paper bags with cord handles and tissue paper
    for k, (x, y, w, d, h, c, t) in enumerate(((-.020, -.028, .24, .10, .31, HAT, .0), (.030, .045, .18, .085, .25, dye(1, .25), .0))):
        top = -.150 - k * .012; P = lambda u, s: 0
        for (sx, sy, r, ww) in ((0, -1, 0, w), (1, 0, 90, d), (0, 1, 180, w), (-1, 0, 270, d)):
            with g.at(x + sx * w / 2, y + sy * d / 2, 0, r=(0, 0, r)): g.grid(lambda u, v, ww=ww: ((u - .5) * ww, (.010 if ww == d else -.002) * math.sin(u * pi) * v ** 1.5, top - h + h * v), 6, 6, m='hard', c=c, a=40, back=.0008)
        g.box(w, d, .002, (x, y, top - h + .001), m='hard', c=c, b=0)
        for s in (-1, 1): g.tube([(x - w * .20, y + s * d * .45, top - .012), (x - w * .17, y + s * d * .34, top + .06), (x * .4, y * .4 + s * .004, .0), (x + w * .17, y + s * d * .34, top + .06), (x + w * .20, y + s * d * .45, top - .012)], .0024, 'cloth', '#e9e2d2' if k == 0 else '#1b1c20', n=26, seg=6)
        g.box(w * .42, .0012, w * .42, (x, y - d / 2 - .0016, top - h * .5), m='bright', c=GOLD, b=0) if k == 0 else None
        for i in range(5): a = i * 1.3 + k; g.grid(lambda u, v, a=a, i=i: (x + (i - 2) * w * .17 + (u - .5) * .07 * math.cos(a), y + (u - .5) * .05 * math.sin(a) + .008 * math.sin(v * 5 + i), top - .05 + (.075 + .012 * math.sin(i * 2)) * v + .010 * math.sin(u * 9 + i)), 5, 4, m='hard', c='#f6f0ea', a=20, back=.0005)
@thing('towel', at='hand')
def towel(g):
    # folded in half and in half again over the forearm: 0,0,0 is the middle of the fold, the cloth hangs on both sides
    L = .30; W = .34
    for k in range(2):
        def f(u, v, k=k):
            s = (v - .5) * 2; r = .034 + .009 * k; a = max(-1, min(1, s / .22)) * pi / 2; drop = max(0, abs(s) - .22) / .78; q = 1 if s > 0 else -1
            return (u - .5) * W * (1 - .02 * k), math.sin(a) * r + q * drop * .012 * math.sin(u * 7 + k), -.034 + math.cos(a) * r - drop * (L - .05 * (s < 0) - .02 * k) + .004 * math.sin(u * 11 + v * 4)
        g.grid(f, 18, 40, m='terry', c=kit.hard(lambda x, y, z, k=k: dye(1, .5) if not -.285 < z < -.245 else dye(1, .25)), a=80, back=.0075)
@thing('camera', at='hand')
def camera(g):
    g.box(.128, .038, .072, (0, 0, 0), m='hide', c='#17181b', b=.008, seg=3); g.box(.129, .036, .018, (0, 0, .034), m='brushed', c='#5d6066', b=.006, seg=3); g.box(.044, .036, .022, (0, 0, .048), m='brushed', c='#5d6066', b=.007, seg=3, taper=.12); g.box(.030, .050, .076, (-.054, -.006, -.001), m='hide', c='#101114', b=.010, seg=4)
    g.lathe([(.0325, 0), (.0325, .018), (.0300, .024), (.0300, .052), (.0292, .058), (.0275, .060), (.0245, .050), (0, .049)], (0, -.018, 0), r=(90, 0, 0), seg=40, m='hard', c='#1b1c20', a=30); g.lathe([(.0245, .051), (.013, .0555), (0, .0565)], (0, -.018, 0), r=(90, 0, 0), seg=28, m='shine', c='#0c1430', a=80)
    for z in np.linspace(-.046, -.066, 7) if g.hi else (): g.ring(.0304, .0008, (0, z, 0), seg=36, tube=4, ax='y', m='hide', c='#2a2c31')
    g.cyl(.0095, .008, (.044, 0, .046), m='bright', c='#a4a8ae', seg=20); g.cyl(.0060, .006, (-.046, -.008, .046), m='bright', c='#c03a30', seg=16); g.box(.060, .002, .042, (.004, .0195, -.006), m='shine', c='#090a0c', b=.0006)
    for s in (-1, 1): g.tube([(s * .064, 0, .030), (s * .085, .03, -.03), (s * .060, .05, -.13), (0, .055, -.165)], .0032, 'cloth', TRIM, n=20, prof=[(-2.4, -.3), (2.4, -.3), (2.4, .3), (-2.4, .3)])
@thing('balloon', at='hand')
def balloon(g):
    for i, (x, y, z, c) in enumerate(((0, 0, 1.02, HAT), (.17, .06, .90, TRIM), (-.15, .09, .84, HAT))):
        g.lathe([(0, -.182), (.009, -.180), (.006, -.166), (.012, -.158), (.055, -.130), (.110, -.055), (.128, .022), (.116, .090), (.074, .134), (.028, .150), (0, .152)], (x, y, z + .18), seg=36, smooth=26, m='shine', c=c, a=80); g.tube([(0, 0, 0), (x * .2, y * .2, z * .35), (x * .8, y * .8, z * .8), (x, y, z)], .0011, 'cloth', '#ece6da', n=14, seg=4)
@thing('cane', at='hand')
def cane(g):
    g.cyl(.0095, .885, (0, 0, -.905), r2=.0115, base=True, m='shine', c='#24150e', seg=16); g.lathe([(0, -.920), (.0100, -.920), (.0108, -.914), (.0102, -.890), (0, -.890)], seg=16, m='hard', c='#101012'); g.lathe([(.0118, -.062), (.0135, -.058), (.0125, -.040), (.0150, -.030), (.0225, -.014), (.0245, .002), (.0200, .018), (.010, .026), (0, .027)], seg=28, smooth=22, m='bright', c='#d8dade', a=80)
@thing('broom', at='hand')
def broom(g):
    g.cyl(.0118, 1.36, (0, 0, -1.00), base=True, m='shine', c='#9a7444', seg=14); g.ball(.0135, (0, 0, .36), 12, m='hard', c='#1b1c20'); g.box(.34, .052, .042, (0, 0, -1.015), m='shine', c='#8a6236', b=.010, seg=3); g.lathe([(.013, -1.0), (.022, -.994), (.018, -.950), (.0125, -.945)], seg=16, m='hard', c='#1b1c20')
    rng = np.random.default_rng(3)
    for i in range(46 if g.hi else 14):
        for j in range(3): x = -.160 + .320 * i / (45 if g.hi else 13); y = (j - 1) * .016; w = .0042 if g.hi else .012; dx, dy = rng.normal(0, .005), rng.normal(0, .004); g.loft([[(x - w, y - .006, -1.034), (x + w, y - .006, -1.034), (x + w, y + .006, -1.034), (x - w, y + .006, -1.034)], [(x - w * 1.3 + dx, y * 1.4 - .008 + dy, -1.098), (x + w * 1.3 + dx, y * 1.4 - .008 + dy, -1.098), (x + w * 1.3 + dx, y * 1.4 + .008 + dy, -1.098), (x - w * 1.3 + dx, y * 1.4 + .008 + dy, -1.098)]], m='straw', c='#c9a566' if (i + j) % 3 else '#b8904e', a=60)
@thing('chair', at='floor')
def chair(g):
    # the wheelchair without its big wheels: 0,0,0 is on the floor under the hips, the seat .48 high
    T = '#c3c7cb'; seat = .475
    for s in (-1, 1):
        x = s * .215; g.tube([(x, .195, .93), (x, .190, .60), (x, .185, .30)], .0115, 'bright', T, n=8, seg=10); g.tube([(x, .19, .90), (x, .24, .945), (x, .32, .945)], .0115, 'bright', T, n=12, seg=10); g.cyl(.0165, .10, (x, .285, .945), ax='y', m='hide', c='#141416', seg=14)
        g.tube([(x, .185, .445), (x, -.21, .445), (x, -.27, .42), (x, -.33, .20), (x, -.36, .11)], .0110, 'bright', T, n=26, seg=10); g.tube([(x, .185, .30), (x, -.20, .25), (x, -.25, .43)], .0100, 'bright', T, n=16, seg=8)
        g.tube([(x, .19, .67), (x, -.12, .67), (x, -.16, .64), (x, -.17, .45)], .0100, 'bright', T, n=18, seg=8); g.box(.045, .255, .028, (x, .025, .690), m='hide', c='#17181b', b=.010, seg=3)
        g.box(.0025, .30, .20, (x - s * .012, .02, .555), m='shine', c=HAT, b=0); g.box(.125, .150, .012, (s * .085, -.41, .105), r=(12, 0, 0), m='hard', c='#1c1d21', b=.004); g.cyl(.075, .022, (x, -.215, .075), ax='x', m='hard', c='#141416', b=.008, seg=26); g.cyl(.050, .024, (x, -.215, .075), ax='x', m='brushed', c='#9ea2a8', seg=20); g.box(.034, .010, .13, (x, -.215, .150), m='bright', c=T, b=.003)
    g.box(.40, .40, .045, (0, -.015, seat - .024), m='hide', c='#1b1c20', b=.018, seg=3); g.grid(lambda u, v: ((u - .5) * .42, .195 + .030 * math.sin(u * pi), .52 + .38 * v), 10, 6, m='cloth', c='#1b1c20', a=60, back=.006); g.tube([(-.215, .19, .30), (.215, .05, .28)], .0085, 'bright', T, n=2, seg=8); g.tube([(.215, .19, .30), (-.215, .05, .28)], .0085, 'bright', T, n=2, seg=8)
@thing('wheel', at='hub')
def wheel(g):
    g.ring(.292, .0125, (0, 0, 0), seg=64, tube=10, ax='x', m='hard', c='#141416'); g.ring(.277, .0085, (0, 0, 0), seg=64, tube=8, ax='x', m='bright', c='#c3c7cb'); g.ring(.262, .0068, (.030, 0, 0), seg=56, tube=8, ax='x', m='bright', c='#d5d8dc'); g.cyl(.020, .060, ax='x', m='bright', c='#a8acb2', seg=20)
    for i in range(24 if g.hi else 10): a = i * tau / (24 if g.hi else 10); s = 1 if i % 2 else -1; g.tube([(s * .020, .016 * math.sin(a + .5), .016 * math.cos(a + .5)), (0, .272 * math.sin(a), .272 * math.cos(a))], .0011, 'bright', '#d5d8dc', n=2, seg=4, cap=False)
    for i in range(6): a = i * tau / 6; g.tube([(.004, .272 * math.sin(a), .272 * math.cos(a)), (.030, .262 * math.sin(a), .262 * math.cos(a))], .0026, 'bright', '#c3c7cb', n=2, seg=5)
# souvenirs: 0,0,0 is on the breastbone / round the wrist (x along the arm)
@thing('badge', at='chest')
def badge(g): g.lathe([(0, .0030), (.017, .0030), (.0195, .0010), (.020, -.001), (0, -.001)], r=(90, 0, 0), seg=32, m='bright', c=dye(1, .5), a=40); g.ring(.0165, .0011, (0, -.0032, 0), seg=30, tube=6, ax='y', m='bright', c=dye(.8, .5)); g.extrude([(.0100 * math.sin(i * pi / 5) * (1 if i % 2 == 0 else .42), .0100 * math.cos(i * pi / 5) * (1 if i % 2 == 0 else .42)) for i in range(10)], .0012, at=(0, -.0030, 0), r=(90, 0, 0), m='bright', c='#f4ead2')
@thing('lanyard', at='chest')
def lanyard(g): g.box(.070, .0022, .098, (0, -.004, -.29), m='shine', c='#f1efe8', b=.0008); g.box(.066, .0026, .024, (0, -.0042, -.256), m='shine', c=dye(1, .5), b=.0004); g.box(.024, .0028, .030, (-.017, -.0043, -.292), m='shine', c='#8a7a6c', b=.0004); [g.box(.024, .0028, .0035, (.016, -.0043, -.284 - i * .009), m='shine', c='#33353a', b=.0004) for i in range(3)]; g.box(.010, .005, .022, (0, -.003, -.232), m='bright', c='#c6c9cc', b=.0015)
@thing('wristband', at='wrist')
def wristband(g): g.lathe([(1.02, -.0085), (1.06, -.0080), (1.06, .0080), (1.02, .0085)], seg=36, m='shine', c=dye(1, .5), a=40)

def pack(f, lo):
    g = G(lo=lo); f(g); V, F, M, A_, C, U = kit.gather(g); N = kit.corner_normals(g, V, F, M, A_); L = np.array([len(x) for x in F]); lv = np.concatenate([np.array(x) for x in F]); st = np.r_[0, np.cumsum(L)[:-1]]; T = []; tm = []
    for s, n, m in zip(st, L, M):
        for j in range(1, n - 1): T.append((s, s + j, s + j + 1)); tm.append(m)
    T = np.array(T); tm = np.array(tm); P = V[lv]; ar = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); ok = ar > 1e-11; T, tm = T[ok], tm[ok]
    o = kit.build(g, 'x'); ao = kit.bake_ao(o, ground=False, dist=.12)[lv]; bpy.data.objects.remove(o); sw = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1); k = np.array([KIND[n] if n in KIND else 0 for n in kit.NAMES])[tm]; rough = np.array([kit.MATS[n]['rough'] for n in kit.NAMES])[tm]; out = []
    for glass in (False, True):
        q = (k < 0) == glass; t = T[q].ravel()
        if not len(t): out.append(None); continue
        kk = np.repeat(np.where(k[q] < 0, 14, k[q]), 3); rr = np.repeat(rough[q], 3); rgb = np.clip(C[t, :3], 0, 1) ** (1 / 2.2)
        p = np.concatenate([np.round(sw(P[t]) * 1e5), np.round(sw(N[t]) * 127), np.round(U[t] * 2048), np.round(rgb * 255), np.round(C[t, 3:] * 255), kk[:, None], np.round(rr[:, None] * 255), np.round((.35 + .65 * np.clip(ao[t, None] * 1.1, 0, 1)) * 255)], 1).astype(np.int64); u, first, inv = np.unique(p, axis=0, return_index=True, return_inverse=True); o = np.argsort(first); back = np.empty_like(o); back[o] = np.arange(len(o)); out.append((u[o], back[inv.ravel()]))   # points in the order they are used: small steps, small file
    return out
def write(path):
    cols = [[] for _ in range(5)]; idx = []; meta = {}; nv = ni = 0; tot = 0
    for name, (f, m) in THINGS.items():
        e = dict(m)
        for lv, lo in (('hi', False), ('lo', True)):
            for part, d in zip(('solid', 'glass'), pack(f, lo)):
                if d is None: continue
                u, i = d; e.setdefault(part, {})[lv] = [nv, len(u), ni, len(i)]; p = u[:, :3] / 1e5; cols[0].append(np.round(p * 20000).astype(np.int16)); cols[1].append(np.c_[u[:, 3:6], np.zeros(len(u))].astype(np.int8)); cols[2].append(np.round(u[:, 6:8]).clip(-32768, 32767).astype(np.int16)); cols[3].append(u[:, 8:12].astype(np.uint8)); cols[4].append(np.c_[np.full(len(u), 255), u[:, 12:15]].astype(np.uint8)); idx.append(i.astype(np.uint16)); nv += len(u); ni += len(i)
                if not lo: e[part + 'Tris'] = len(i) // 3
        meta[name] = e; print(name, {k: v for k, v in e.items() if k.endswith('Tris')}, 'lo', sum(e[p]['lo'][3] // 3 for p in ('solid', 'glass') if p in e), flush=True)
    # every number is the step from the last one of its kind (indices: from the newest point so far), low bytes before high ones, all of it gzipped
    A_ = dict(position=np.vstack(cols[0]), normal=np.vstack(cols[1])[:, :3], uv=np.vstack(cols[2]), tint=np.vstack(cols[3]), stuff=np.vstack(cols[4])[:, 1:]); arrays = []; body = b''
    for n, a in A_.items():
        d = np.diff(a.astype(np.int64), axis=0, prepend=0).T.ravel(); wide = a.dtype.itemsize == 2; arrays.append([n, a.shape[1], len(a), 2 if wide else 1]); body += (d & 255).astype(np.uint8).tobytes() + ((d >> 8 & 255).astype(np.uint8).tobytes() if wide else b'')
    d = np.concatenate([np.maximum.accumulate(np.r_[-1, i.astype(np.int64)[:-1]]) + 1 - i.astype(np.int64) for i in idx]); arrays.append(['index', 1, len(d), 2]); body += (d & 255).astype(np.uint8).tobytes() + (d >> 8).astype(np.uint8).tobytes()
    h = json.dumps(dict(scale=1 / 20000, uvScale=1 / 2048, things=meta, arrays=arrays), separators=(',', ':')).encode(); open(path, 'wb').write(gzip.compress(b'THG1' + struct.pack('<I', len(h)) + h + body, 9, mtime=0)); print(path, os.path.getsize(path) // 1024, 'KB')
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); write(sys.argv[1])
