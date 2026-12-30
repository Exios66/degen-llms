"""Clothes. A garment for the trunk is a painter of a Wear (body.py): what covers what, in a few flat colours. Every one returns how sleeves, hem and collar go with it; recipe.py puts them together."""
import numpy as np
from base import H, B, mix, put
from body import cloth, Wear
from shapes import capsule, egg, line, path
TOPS = {}
GOLD, WHITE = 0xe0ac4a, 0xf4f0e6
def top(kind='', **about):
    """about: hem (height on the grown man where it ends), waist, tuck (goes into the trousers), sleeve, short (metres, 0 for none), cuff, skirt (a dress: the skirt that goes with it), collar"""
    def keep(fn): TOPS[fn.__name__] = fn; fn.about = dict(dict(hem=.84, waist=1.05, tuck=False, sleeve='shirt', short=None, cuff=None, skirt=None, cutaway=0, high=1.4625), **about); fn.kind = kind; return fn
    return keep

# ─── collars: pieces of their own round the neck, in the finer cubes of the skin ───
def ring(f, P, c): r = f.more.get('neck', .046) / .046; return P[..., 0] / r, f.Y(P[..., 1]), P[..., 2] / r
def collar(f, fn, high=1.50, low=1.36, wide=.09, deep=.11):
    k = f.more.get('neck', .046) / .046; f.add('collar', 'top', H, (-wide * k, f.y(low), -.09 * k), (wide * k, f.y(high), deep * k), lambda P, q, c: fn(*ring(f, P, c), c))
def shirt_collar(f, ink, bow=None, tie=None, open=.022, tall=1.468):
    shade = bow and bow.deep(.35); knot = tie and tie.deep(.15)
    def draw(x, y, z, c):
        ax = np.abs(x); r = np.hypot(x / .062, (z + .004) / .060); out = np.where((r < 1) & (y > 1.40) & (y < tall + .012 * (z < 0)), ink, 0); put(out, (z > .0) & (ax < line(y, (1.415 if tie else 1.435, .002), (tall, open))) & (r > .72), 0)
        if bow: put(out, (ax < .062) & (ax > .008) & (np.abs(y - 1.432) < .007 + ax * .36) & (np.abs(z - .066) < .0125), bow.ink); put(out, (ax < .0115) & (np.abs(y - 1.432) < .0125) & (z > .05) & (z < .083), shade)
        if tie: put(out, (ax < .0125) & (np.abs(y - 1.424) < .0155) & (z > .045) & (z < .076), knot)
        return out
    collar(f, draw)
def stand_collar(f, ink, edge=None, tall=1.470, gap=0):
    def draw(x, y, z, c): r = np.hypot(x / .064, (z + .004) / .063); out = np.where((r < 1) & (y > 1.39) & (y < tall), ink, 0); edge and put(out, (out > 0) & (y > tall - .0145), edge); put(out, (z > 0) & (np.abs(x) < gap) & (r > .72), 0); return out
    collar(f, draw)
def scarf(f, c, side=1):
    d = c.deep(.18)
    def draw(x, y, z, cc):
        r = np.hypot(x / .064, (z + .002) / .066); out = np.where((r < 1) & (y > 1.405) & (y < 1.462 + .008 * (z < 0)), c.ink, 0); P = np.stack([x * side, y, z], -1); put(out, egg(P, (.034, 1.420, .054), (.020, .018, .016), 2.4) <= 0, d)
        for a, b in (((.034, 1.412, .058), (.066, 1.352, .098)), ((.030, 1.412, .060), (.022, 1.340, .108))): put(out, (capsule(P, a, b, .008, .017) <= 0) & (out == 0), c.ink)
        return out
    collar(f, draw, low=1.31, deep=.14)
def hood(f, c):
    d = c.deep(.2)
    def draw(x, y, z, cc): r = np.hypot(x / .098, (z + .022) / .088); out = np.where((r < 1) & (np.abs(y - 1.432) < .030) & ((z < .02) | (np.abs(x) > .035)), c.ink, 0); put(out, (out > 0) & (r < .72), d); return out
    collar(f, draw, low=1.38, high=1.50, wide=.13); 

# ─── pieces of coats and shirts ───
def lapels(t, c, lap, shirt, button=1.085, notch=1.30, wide=.046, open=.052, under=None, studs=None, tie=None):
    """a V with what is under it, one cube deeper than the coat; lapels with a point"""
    y, ax, x = t.Y, t.X, t.sx; vw = line(y, (button, 0), (button + .02, .012), (1.30, open), (1.40, open), (1.445, open - .007)); lw = line(y, (button - .012, 0), (button + .03, .022), (notch - .035, wide), (notch - .001, wide + .022), (notch, wide + .024), (notch + .001, wide * .62), (1.41, .030), (1.45, .02)); V = t.front & (y > button) & (ax < vw)
    t.paint(t.front & (y > button - .006) & (ax >= vw) & (ax < vw + lw), lap); t.carve(V).paint(V, shirt)
    if studs: t.paint(V & (ax < t.cx * .8) & np.isin(np.floor((1.375 - y) / t.cy).astype(int), (3, 8, 13)), studs)
    if tie: t.paint(V & (ax < line(y, (button, .030), (1.36, .016), (1.40, .016))), tie)
    if under: t.paint(V & (y < button + .15), under)
    return V
def closing(t, ink, button, x0=0, buttons=None, at=(0,)):
    """the edge where a coat laps over, and its buttons"""
    t.paint(t.front & (t.Y < button) & (np.abs(t.sx - x0 - .001) < t.cx * .55), ink)
    if buttons:
        for d in at: t.paint(t.front & (np.abs(t.sx - x0) < t.cx * 1.0) & (np.abs(t.Y - button + .008 + d) < t.cy * .9), buttons)
def placket(t, ink, low=1.05, high=1.42, x0=0, half=.55): t.paint(t.front & (np.abs(t.sx - x0 - .001) < t.cx * half) & (t.Y > low) & (t.Y < high), ink)
def points(t, ink, low=1.345, wide=.075):
    """an open collar: a small V of skin and two points beside it""" ; V = t.front & (t.Y > low) & (t.X < (t.Y - low) * .52); t.paint(t.front & (t.Y > low - .008) & (t.X < .018 + (t.Y - low + .008) * .78) & ~V, ink); t.paint(V, t.f.skin)
def round_neck(t, ink, low=1.405, skin=None): r = np.hypot(t.X / .085, (t.Y - 1.468) / (1.468 - low)); t.paint(t.front & (r < 1.0), skin or t.f.skin); t.paint(t.front & (np.abs(r - 1.12) < .14), ink)
def pocket(t, ink, x=.078, y=1.262, wide=3, slope=.25): t.paint(t.front & (t.sx > x) & (t.sx < x + wide * t.cx) & (np.abs(t.Y - y - (t.sx - x - .017) * slope) < t.cy * .55), ink)
def belt(t, ink, buckle=None, y=1.036, half=.013): t.paint(np.abs(t.Y - y) < half, ink); buckle and t.paint(t.front & (np.abs(t.Y - y) < half) & (t.X < .020), buckle)
def yoke(t, ink, low): t.paint(t.Y > low, ink)
def straps(t, low_front, low_back, inner=.066, outer=.112, ink=None):
    """a dress with shoulder straps: skin above it""" ; low = np.where(t.z > 0, low_front, low_back); t.paint((t.Y > low) & ~((t.X > inner) & (t.X < outer)), t.f.skin)

# ─── coats ───
def coat_(f, c, lapel=None, shirt=WHITE, bow=None, tie=None, vest=None, square=None, buttons=0x2a2624, button=1.085, notch=1.30, wide=.046, studs=False, double=False, collar=True, scarf_=None, open=.052):
    c = cloth(f, c, dye=0); lap = c.shade(.72) if lapel is None else cloth(f, lapel, 'satin').ink; s = cloth(f, shirt); b = f.paint(buttons, 'metal'); T = cloth(f, tie, 'satin') if tie is not None else None; W = cloth(f, bow, 'satin') if bow is not None else None; v = cloth(f, vest).ink if vest is not None else None; q = f.paint(square) if square is not None else None; edge = c.deep(.16); st = f.paint(0x22201e, 'satin') if studs else None
    def paint(t):
        t.fill(c.ink); lapels(t, c.ink, lap, s.ink, button, notch, wide, open, v, st, T and T.ink); closing(t, edge, button, .034 if double else 0, b, (0, .075) if double else (0,)); double and [t.paint(t.front & (np.abs(t.sx + .034) < t.cx) & (np.abs(t.Y - button + .008 + d) < t.cy * .9), b) for d in (0, .075)]; t.paint((t.z < -.02) & (t.ax < t.c) & (t.Y < 1.02), edge); q and pocket(t, q)
    if collar: shirt_collar(f, s.ink, W, T) if scarf_ is None else None
    if scarf_ is not None: scarf(f, cloth(f, scarf_, 'satin'))
    return paint, dict(c=c, cuff=s.ink)
@top('coat', sleeve='coat', cutaway=.04)
def dinner(f, c, lapel=None, shirt=WHITE, bow=0x17171c, square=0xf4f0e6, buttons=GOLD, **k): return coat_(f, c, lapel, shirt, bow, square=square, buttons=buttons, studs=True, **k)
@top('coat', sleeve='coat', cutaway=.035)
def suit(f, c, tie=0x7a2433, **k): return coat_(f, c, tie=tie, **k)
@top('coat', sleeve='coat', cutaway=.035)
def threepiece(f, c, vest=None, tie=0x7a2433, **k): return coat_(f, c, tie=tie, vest=vest if vest is not None else mix(cloth(f, c).colour, 0, .12), **k)
@top('coat', sleeve='coat')
def double(f, c, tie=0x243a6a, buttons=GOLD, **k): return coat_(f, c, tie=tie, buttons=buttons, double=True, button=1.12, wide=.056, **k)
@top('coat', sleeve='coat', cutaway=.03)
def blazer(f, c, shirt=WHITE, buttons=GOLD, **k): """open collar, no tie""" ; return coat_(f, c, shirt=shirt, buttons=buttons, **k)
@top('coat', hem=.87, sleeve='coat', cutaway=.03)
def jacket(f, c, shirt=WHITE, scarf=None, collar=False, **k): """a woman's short jacket""" ; return coat_(f, c, shirt=shirt, collar=collar, scarf_=scarf, button=1.075, notch=1.265, wide=.034 / .785, **k)
@top('coat', hem=1.0, waist=1.09, sleeve='coat')
def mess(f, c, shirt=WHITE, bow=0x17171c, buttons=GOLD, **k): """a waiter's short white coat""" ; return coat_(f, c, shirt=shirt, bow=bow, buttons=buttons, button=1.10, **k)
@top('uniform', hem=.88, sleeve='coat')
def uniform(f, c, trim=GOLD, buttons=GOLD, rows=2, shoulders=True):
    """a bellman's or porter's: stand collar, two rows of buttons, trimmed edges"""
    c = cloth(f, c, dye=0); g = f.paint(trim, 'satin'); b = f.paint(buttons, 'metal')
    def paint(t):
        t.fill(c.ink); w = line(t.Y, (1.05, .030), (1.40, .062)); hi = [1.09 + i * .066 for i in range(5)]
        for y in hi: t.paint(t.front & (np.abs(t.X - (w if rows == 2 else 0)) < t.cx * .9) & (np.abs(t.Y - y) < t.cy * .9), b)
        t.paint((t.Y < .88 + .026), g); rows == 1 and placket(t, c.deep(.2), .9)
    stand_collar(f, c.ink, g); return paint, dict(c=c, trim=g, shoulder=g if shoulders else None)
@top('uniform', hem=.87, sleeve='coat')
def tunic(f, c, second=WHITE, buttons=None, trim=None):
    """housekeeping, spa, clinic: buttoned at the side, a collar of another colour"""
    c = cloth(f, c, dye=0); s = f.paint(second); b = f.paint(buttons if buttons is not None else second, 'satin'); e = c.deep(.18)
    def paint(t):
        t.fill(c.ink); placket(t, e, .87, 1.40, .042)
        for y in (1.10, 1.19, 1.28, 1.37): t.paint(t.front & (np.abs(t.sx - .062) < t.cx * .8) & (np.abs(t.Y - y) < t.cy * .8), b)
        points(t, s, 1.375)
    return paint, dict(c=c, trim=s)
tunic.about.update(short=.17)
@top('uniform', hem=.85, sleeve='coat')
def chef(f, c=WHITE, second=0x2a2a30, scarf_=None):
    c = cloth(f, c); b = f.paint(second, 'leather'); e = c.deep(.10)
    def paint(t):
        t.fill(c.ink); placket(t, e, .85, 1.42, .05)
        for s in (1, -1):
            for y in (1.10, 1.17, 1.24, 1.31, 1.38): t.paint(t.front & (np.abs(t.sx - .044 * s) < t.cx * .8) & (np.abs(t.Y - y) < t.cy * .8), b)
    stand_collar(f, c.ink, None, 1.468, .014); 
    if scarf_ is not None: scarf(f, cloth(f, scarf_, 'satin'))
    return paint, dict(c=c, trim=e)
@top('coat', hem=.86, sleeve='coat')
def bomber(f, c, second=None, shirt=WHITE, stripe=None):
    c = cloth(f, c, dye=0); s = cloth(f, second if second is not None else mix(c.colour, 0, .3)); w = f.paint(shirt); st = f.paint(stripe) if stripe is not None else None
    def paint(t): t.fill(c.ink); V = t.front & (t.X < line(t.Y, (1.15, 0), (1.40, .040))) & (t.Y > 1.15); t.carve(V).paint(V, w); placket(t, s.ink, .86, 1.15); t.paint(t.Y < .90, s.ink); st and t.paint(t.near(1.24, t.Y, 1.2), st)
    stand_collar(f, s.ink, None, 1.450, .022); return paint, dict(c=c, trim=s.ink)
@top('coat', hem=.84, sleeve='wide')
def hoodie(f, c, zip=False, sign=None, shirt=WHITE):
    c = cloth(f, c, dye=0); d = c.deep(.18); w = f.paint(WHITE); s = f.paint(sign) if sign is not None else None
    def paint(t):
        t.fill(c.ink); t.paint(t.Y < .88, d); t.paint(t.front & (np.abs(t.Y - .985) < .055) & (t.X < .085 - (t.Y - .985) * .35) & (t.X > .078 - (t.Y - .985) * .35), d); t.paint(t.front & (t.near(1.04, t.Y, .55)) & (t.X < .064), d); zip and placket(t, w, .88, 1.42)
        t.paint(t.front & (np.abs(t.X - .030) < t.cx * .55) & (t.Y > 1.27) & (t.Y < 1.40), w); s and t.paint(t.front & (np.hypot(t.X / .05, (t.Y - 1.20) / .04) < 1), s)
    hood(f, c); return paint, dict(c=c, trim=d)
hoodie.about.update(sleeve='coat')
@top('coat', hem=.86, sleeve='coat')
def cardigan(f, c, shirt=WHITE, buttons=None):
    c = cloth(f, c, dye=0); w = f.paint(shirt); d = c.deep(.2); b = f.paint(buttons if buttons is not None else mix(c.colour, 0, .5))
    def paint(t):
        t.fill(c.ink); V = t.front & (t.Y > 1.17) & (t.X < line(t.Y, (1.17, 0), (1.42, .056))); t.carve(V).paint(V, w); t.paint(t.front & ~V & (t.X < line(t.Y, (.85, .016), (1.17, .016), (1.42, .074))), d); t.paint(t.Y < .885, d)
        for y in (.94, 1.03, 1.12): t.paint(t.front & (t.X < t.cx * .7) & (np.abs(t.Y - y) < t.cy * .7), b)
    shirt_collar(f, w); return paint, dict(c=c, trim=d)
@top('coat', hem=.84, sleeve='wide', skirt='robe')
def robe(f, c=WHITE, second=None, under=None):
    """a thick bath robe over swim things or pyjamas, tied"""
    c = cloth(f, c, dye=0); s = cloth(f, second if second is not None else mix(c.colour, 0x8090a0, .14)); u = f.paint(under if under is not None else 0x4a6a8a)
    def paint(t): t.fill(c.ink); V = t.front & (t.Y > 1.27) & (t.X < line(t.Y, (1.27, 0), (1.44, .050))); t.carve(V).paint(V, u); t.paint(t.front & ~V & (t.Y > 1.09) & (np.abs(t.X - line(t.Y, (1.09, .0), (1.27, .020), (1.44, .070))) < .026), s.ink); belt(t, s.ink, None, 1.055, .020); t.paint(t.front & (np.abs(t.sx - .03) < t.cx) & (t.Y < 1.05) & (t.Y > .90), s.ink)
    return paint, dict(c=c, trim=s.ink, opening=s.ink)
@top('coat', hem=.84, sleeve='coat', skirt='robe')
def overcoat(f, c, shirt=WHITE, tie=None, belt_=None, **k):
    paint, more = coat_(f, c, shirt=shirt, tie=tie, button=1.13, wide=.052, **k); b = f.paint(belt_) if belt_ is not None else None
    return (lambda t: (paint(t), b and belt(t, b, None, 1.05, .020))), dict(more, opening=more['c'].deep(.16))
# ─── waistcoats and shirts ───
def shirted(f, c, s, tie=None, bow=None):
    T = cloth(f, tie, 'satin') if tie is not None else None; W = cloth(f, bow, 'satin') if bow is not None else None; shirt_collar(f, s.ink, W, T); return T
@top('vest', hem=.93, sleeve='shirt', cutaway=.0)
def waistcoat(f, c, shirt=WHITE, bow=None, tie=None, back=None, buttons=GOLD, rolled=False):
    """a dealer's, a barman's: shirt sleeves, a waistcoat over it"""
    c = cloth(f, c, dye=0); s = cloth(f, shirt, dye=1); T = shirted(f, c, s, tie, bow); b = f.paint(buttons, 'metal'); k = cloth(f, back, 'satin').ink if back is not None else c.shade(.8); e = c.deep(.16)
    def paint(t):
        t.fill(c.ink); t.paint(t.z < -.01, k); V = t.front & (t.Y > 1.20) & (t.X < line(t.Y, (1.20, 0), (1.30, .044), (1.44, .058))); t.carve(V).paint(V, s.ink); T and t.paint(V & (t.X < .018), T.ink); placket(t, e, .9, 1.20)
        for y in (.99, 1.07, 1.15): t.paint(t.front & (t.X < t.cx * .8) & (np.abs(t.Y - y) < t.cy * .8), b)
        t.paint((t.X > line(t.Y, (1.17, .30), (1.24, .150), (1.40, .118))) & (t.Y > 1.17), s.ink)
    return paint, dict(c=s, short=.30 if rolled else None, trim=s.deep(.06))
@top('shirt', hem=.93, tuck=True)
def shirt(f, c=WHITE, tie=None, bow=None, open=False, short=None, badge=None, braces=None, epaulettes=None):
    c = cloth(f, c, dye=0); T = None if open else shirted(f, c, c, tie, bow); e = c.deep(.08); br = f.paint(braces) if braces is not None else None; g = f.paint(epaulettes) if epaulettes is not None else None
    def paint(t): t.fill(c.ink); points(t, c.deep(.05), 1.35) if open else None; T and t.paint(t.front & (t.X < line(t.Y, (1.06, .026), (1.12, .030), (1.40, .016))) & (t.Y > 1.07), T.ink); T or placket(t, e, 1.05, 1.34 if open else 1.42); br and t.paint((np.abs(t.X - line(t.Y, (1.05, .070), (1.40, .078))) < t.cx * .9) & (t.Y > 1.04), br)
    return paint, dict(c=c, short=short, trim=c.deep(.05), shoulder=g)
@top('shirt', hem=.86, sleeve='shirt', short=.20)
def aloha(f, c, flower=0xf6e6b0, second=None, leaf=None):
    """large plain blossoms, few and evenly spread, on one colour"""
    c = cloth(f, c, dye=0); a = f.paint(flower); b = f.paint(second if second is not None else mix(flower, c.colour, .45)); e = c.deep(.10); print_ = dots(a, b)
    def paint(t): t.fill(c.ink); print_(t.out, t.angle * .17, t.Y); placket(t, e, .86, 1.34); points(t, c.lit(.18), 1.33)
    return paint, dict(c=c, short=.20, pattern=print_)
def dots(a, b, step=.105, r=.026):
    """blossoms in a net: five round leaves and a heart"""
    def draw(out, u, v):
        row = np.floor(v / step); uu = u / step + .5 * (row % 2); du = (uu - np.floor(uu) - .5) * step; dv = (v / step - row - .5) * step; d = np.hypot(du, dv); t = np.arctan2(dv, du); put(out, (out > 0) & (d < r * (.86 + .28 * np.cos(t * 5))), a); put(out, (out > 0) & (d < r * .36), b)
    return draw
def spots(a, many=9, step=.105, half=.018):
    """dots of one size in even rows, as many round the hem as round the waist"""
    def draw(out, u, v, arc=.17, cell=.015):
        row = np.floor(v / step); t = u / .17 / (2 * np.pi) * many + .5 * (row % 2); far = (t - np.floor(t) - .5) * 2 * np.pi / many * arc; mid = (np.round((row + .5) * step / cell)) * cell; h = max(half, cell * 1.02); put(out, (out > 0) & (np.abs(far) < h) & (np.abs(v - mid) < h) & (np.abs(far) + np.abs(v - mid) < h * 1.7), a)
    draw.even = True; return draw
@top('shirt', hem=.86, short=.20)
def camp(f, c, panel=None, edge=None):
    """a loose shirt with an open collar, a panel down each side"""
    c = cloth(f, c, dye=0); p = f.paint(panel) if panel is not None else None; e = f.paint(edge) if edge is not None else c.deep(.10)
    def paint(t): t.fill(c.ink); p and t.paint(np.abs(t.X - .080) < .024, p); placket(t, e, .86, 1.34); points(t, c.lit(.18), 1.33)
    return paint, dict(c=c, short=.20)
@top('shirt', hem=.88, short=.19)
def polo(f, c, collar_=None, stripe=None):
    c = cloth(f, c, dye=0); k = f.paint(collar_) if collar_ is not None else c.shade(.72); s = f.paint(stripe) if stripe is not None else None
    def paint(t): t.fill(c.ink); s and t.paint(np.abs(t.Y - 1.215) < .028, s); placket(t, k, 1.27, 1.37); points(t, k, 1.375)
    return paint, dict(c=c, short=.19, trim=k)
@top('shirt', hem=.87, short=.19)
def tee(f, c, sign=None, ringer=None, mark='sun'):
    c = cloth(f, c, dye=0); k = f.paint(ringer) if ringer is not None else c.deep(.10); s = f.paint(sign) if sign is not None else None
    def paint(t):
        t.fill(c.ink); round_neck(t, k); y = t.Y - 1.215; x = t.X
        if s: t.paint(t.front & dict(sun=np.hypot(x, y) < .042, bar=(np.abs(y) < .020) & (x < .070), wave=(np.abs(y - .014 * np.sin(t.sx * 60)) < .016) & (x < .075), star=np.hypot(x, y) < .032 + .018 * np.cos(np.arctan2(t.sx, y) * 5), heart=(x < .046) & (y < .030 - .5 * np.abs(x - .022)) & (y > -.045 + x), palm=((x < .010) & (np.abs(y + .015) < .040)) | ((np.abs(y - .028 + x * .5) < .013) & (x < .052)))[mark], s)
    return paint, dict(c=c, short=.19, trim=k if ringer is not None else None)
@top('shirt', hem=.87, short=.19)
def striped(f, c, second, wide=.050, long=False):
    """broad calm stripes, never thinner than three cubes"""
    c = cloth(f, c, dye=0); s = f.paint(second)
    def paint(t): t.fill(c.ink); t.paint((np.floor(t.Y / wide) % 2 == 0) & (t.Y < 1.36), s); round_neck(t, c.deep(.08))
    return paint, dict(c=c, short=None if long else .19)
@top('shirt', hem=.88, sleeve='coat')
def sweater(f, c, collar_=None, band=None, turtle=False, vneck=None):
    c = cloth(f, c, dye=0); d = c.deep(.14); b = f.paint(band) if band is not None else None; v = f.paint(vneck) if vneck is not None else None
    def paint(t):
        t.fill(c.ink); t.paint(t.Y < .915, d); b and t.paint(np.abs(t.Y - 1.225) < .030, b)
        if v: V = t.front & (t.Y > 1.33) & (t.X < (t.Y - 1.33) * .55); t.paint(V, v); t.paint(t.front & ~V & (t.Y > 1.312) & (t.X < (t.Y - 1.312) * .72 + .004), d)
        elif not turtle: round_neck(t, d, 1.425)
    if turtle: stand_collar(f, c.shade(.9), None, 1.476)
    elif v: shirt_collar(f, v)
    return paint, dict(c=c, trim=d)
@top('shirt', hem=.88, sleeve='slim')
def swimshirt(f, c, second=None, short=False):
    """a close shirt for the water, up to the neck"""
    c = cloth(f, c, 'satin', dye=0); s = cloth(f, second if second is not None else mix(c.colour, 0xffffff, .5), 'satin').ink
    def paint(t): t.fill(c.ink); t.paint(t.X > line(t.Y, (.88, .115), (1.15, .100), (1.45, .085)), s)
    stand_collar(f, c.ink, None, 1.448); return paint, dict(c=cloth(f, second if second is not None else mix(c.colour, 0xffffff, .5), 'satin'), short=.20 if short else None)
@top('shirt', hem=.93, tuck=True)
def blouse(f, c=WHITE, bow=None, short=None, puff=False, ruffle=False):
    c = cloth(f, c, 'satin', dye=0); d = c.deep(.10); W = cloth(f, bow, 'satin') if bow is not None else None
    def paint(t): t.fill(c.ink); ruffle and t.paint(t.front & (np.abs(t.X - .014) < .010) & (t.Y > 1.10), c.lit(.2)); W and t.lay(t.front & (np.abs(t.X - .020 - (1.40 - t.Y) * .16) < .013) & (t.Y > 1.22) & (t.Y < 1.40), W.ink, .9) or None; W is None and points(t, c.shade(.93), 1.35)
    if W: shirt_collar(f, W.ink, W, None, 0, 1.455)
    return paint, dict(c=c, short=short, trim=d, sleeve='puff' if puff else None)
@top('shirt', hem=.86, short=.0)
def singlet(f, c, second=None):
    """a sports vest over a T-shirt"""
    c = cloth(f, c, dye=0); s = cloth(f, second if second is not None else WHITE)
    def paint(t): t.fill(c.ink); t.paint((t.X > line(t.Y, (1.22, .30), (1.28, .135), (1.42, .098))), s.ink); r = np.hypot(t.X / .070, (t.Y - 1.46) / .10); t.paint(t.front & (r < 1), s.ink); t.paint(t.front & (np.hypot(t.X / .05, (t.Y - 1.468) / .05) < 1), t.f.skin)
    return paint, dict(c=s, short=.20)
@top('uniform', hem=.86, short=.20)
def hivis(f, c=0xf2c53c, shirt=0x3a4656, band=0xe8ecec):
    c = cloth(f, c); s = cloth(f, shirt, dye=1); b = f.paint(band, 'satin')
    def paint(t): t.fill(c.ink); t.paint(np.abs(t.Y - 1.06) < .020, b); t.paint((np.abs(t.X - .082) < .015) & (t.Y > 1.08), b); t.paint((t.X > line(t.Y, (1.17, .30), (1.24, .150), (1.40, .122))) & (t.Y > 1.17), s.ink); round_neck(t, s.ink, 1.38)
    return paint, dict(c=s, short=.20)
@top('uniform', hem=.86, sleeve='shirt', short=.26)
def overalls(f, c, shirt=WHITE, buttons=GOLD):
    """dungarees: a bib and straps over a shirt"""
    c = cloth(f, c); s = cloth(f, shirt, dye=0); b = f.paint(buttons, 'metal'); d = c.deep(.2)
    def paint(t):
        t.fill(s.ink); st = np.abs(t.X - .070) < .015; t.paint(t.Y < 1.09, c.ink); t.paint(t.front & (t.Y < 1.29) & (t.X < .088), c.ink); t.paint(st & (t.Y > 1.05), c.ink); t.paint((t.z < 0) & (t.Y < 1.20) & (t.X < .080), c.ink); t.paint(t.front & (np.abs(t.X - .070) < t.cx * .9) & (np.abs(t.Y - 1.272) < t.cy * .9), b); t.paint(t.front & (np.abs(t.Y - 1.215) < t.cy * .55) & (t.X < .046), d); points(t, s.shade(.93), 1.37)
    return paint, dict(c=s, short=.26, seat=c)
@top('uniform', hem=.93, tuck=True, short=.26)
def apron(f, c, shirt=WHITE, tie=None, bow=None, tall=1.30, short=.26):
    """a bib apron over a shirt; its lower half is a flap (extras.py)"""
    c = cloth(f, c); s = cloth(f, shirt, dye=0); T = shirted(f, c, s, tie, bow); e = c.deep(.16)
    def paint(t): t.fill(s.ink); T and t.paint(t.front & (t.X < .017), T.ink); t.lay(t.front & (t.Y < tall) & (t.X < line(t.Y, (1.05, .118), (tall, .078))), c.ink, 1.0); t.lay((np.abs(t.X - .072) < t.cx * .9) & (t.Y > tall - .02) & (t.z > -.06), e, .9); t.lay(np.abs(t.Y - 1.062) < .014, e, .9)
    return paint, dict(c=s, short=short, flap=c, trim=s.deep(.06))
@top('coat', hem=.80, sleeve='slim')
def tabard(f, c, second=0xb9bcc4, sign=GOLD):
    """a knight of the show: a coloured cloth over grey sleeves"""
    c = cloth(f, c, dye=0); s = cloth(f, second, 'satin'); g = f.paint(sign, 'satin'); b = f.paint(0x5a3c26, 'leather')
    def paint(t): t.fill(c.ink); t.paint(t.X > line(t.Y, (.80, .118), (1.10, .100), (1.45, .110)), s.ink); belt(t, b, g, 1.05, .016); t.paint(t.front & (t.X / .050 + np.abs(t.Y - 1.24) / .062 < 1), g)
    stand_collar(f, s.ink, None, 1.468); return paint, dict(c=s)
@top('coat', hem=.86, sleeve='coat')
def motley(f, c, second=0x3a57b0, trim=GOLD):
    """two halves in two colours, a pointed collar"""
    c = cloth(f, c, dye=0); s = cloth(f, second); g = f.paint(trim, 'satin')
    def paint(t): t.fill(c.ink); t.paint(t.sx < 0, s.ink); t.paint(t.Y > 1.36 - .05 * np.abs(np.cos(t.angle * 4)), g); [t.paint(t.front & (t.X < t.cx) & (np.abs(t.Y - y) < t.cy), g) for y in (1.0, 1.12, 1.24)]
    stand_collar(f, g, None, 1.462); return paint, dict(c=c, trim=g)
# ─── dresses ───
@top('dress', hem=1.02, sleeve='shirt', short=0, skirt='gown', high=1.41)
def gown(f, c, belt_=GOLD, neck='straps', sleeves=None):
    c = cloth(f, c, 'satin', dye=0); g = f.paint(belt_, 'metal') if belt_ is not None else None
    def paint(t):
        t.fill(c.ink); V = np.where(t.z > 0, 1.300 + .62 * np.clip(t.X - .004, 0, .117), 1.235 + .9 * np.clip(t.X, 0, .127))
        if neck == 'straps': t.paint((t.Y > V) & ~((t.X > .089) & (t.X < .143)), f.skin)
        elif neck == 'boat': t.paint((t.Y > 1.40) & (t.X < .125), f.skin)
        elif neck == 'halter': t.paint((t.Y > 1.30) & (t.X > line(t.Y, (1.30, .105), (1.42, .055))), f.skin); t.paint((t.z < 0) & (t.Y > 1.25), f.skin); t.paint((t.z < 0) & (t.Y > 1.41), c.ink)
        elif neck == 'one': t.paint(t.Y > 1.345 - t.sx * .55, f.skin)
        elif neck == 'heart': t.paint(t.Y > np.where(t.z > 0, 1.338 + .020 * np.sin(np.clip(t.X / .10, 0, 1) * np.pi), 1.325), f.skin)
        g and t.lay((t.Y > 1.05) & (t.Y < 1.08), g, .9)
    return paint, dict(c=c, short={None: 0, 'long': None}.get(sleeves, sleeves))
@top('dress', hem=1.02, skirt='full', short=0, high=1.41)
def sundress(f, c, belt_=None, flower=None, second=None, straps_=True):
    c = cloth(f, c, dye=0); b = f.paint(belt_, 'satin') if belt_ is not None else None; print_ = spots(f.paint(flower)) if flower is not None else None
    def paint(t): t.fill(c.ink); print_ and print_(t.out, t.angle * .17, t.Y, np.hypot(t.x, t.z), t.c); straps(t, 1.325, 1.29, .066, .118); b and t.lay((t.Y > 1.05) & (t.Y < 1.08), b, .9)
    return paint, dict(c=c, short=0, pattern=print_)
@top('dress', hem=1.02, skirt='knee', short=0, high=1.41)
def cocktail(f, c, belt_=None, neck='boat', sleeves=None): c = cloth(f, c, 'satin', dye=0); return gown(f, c, belt_, neck, sleeves)
@top('dress', hem=1.02, skirt='midi', short=.17, high=1.41)
def shirtdress(f, c, belt_=0x6a4226, collar_=None, short=.17):
    c = cloth(f, c, dye=0); k = f.paint(collar_) if collar_ is not None else c.lit(.2); b = f.paint(belt_, 'leather') if belt_ is not None else None
    def paint(t): t.fill(c.ink); placket(t, c.deep(.14), 1.05, 1.36); points(t, k, 1.35); b and t.lay((t.Y > 1.05) & (t.Y < 1.08), b, .9)
    return paint, dict(c=c, short=short, trim=k)
@top('dress', hem=1.02, skirt='knee', short=None, high=1.41)
def wrapdress(f, c, edge=None):
    c = cloth(f, c, dye=0); e = f.paint(edge) if edge is not None else c.deep(.16)
    def paint(t): t.fill(c.ink); V = t.front & (t.Y > 1.29) & (t.X < (t.Y - 1.29) * .50); t.paint(V, f.skin); t.paint(t.front & (np.abs(t.sx + .10 - (t.Y - 1.06) * .42) < t.cx * .7) & (t.Y < 1.30), e); t.paint((t.Y > 1.05) & (t.Y < 1.077), e)
    return paint, dict(c=c, trim=e)
@top('dress', hem=1.02, skirt='pencil', short=.17, high=1.41)
def shift(f, c, second=None):
    """a plain narrow dress, two colours"""
    c = cloth(f, c, dye=0); s = f.paint(second) if second is not None else None
    def paint(t): t.fill(c.ink); s and t.paint(t.X > np.where(t.Y < 1.04, 9, np.where(t.Y > 1.30, .094, .078)), s); round_neck(t, c.deep(.12), 1.40)
    return paint, dict(c=c, short=.17)
@top('dress', hem=1.02, skirt='long', short=None, sleeve='wide')
def caftan(f, c, trim=GOLD, short=None):
    """a long loose robe, trimmed at the neck and the sleeves"""
    c = cloth(f, c, dye=0); g = f.paint(trim, 'satin')
    def paint(t): t.fill(c.ink); V = t.front & (t.Y > 1.35) & (t.X < (t.Y - 1.35) * .30); t.paint(t.front & (t.Y > 1.24) & (t.X < .020 + np.clip(t.Y - 1.35, 0, 1) * .34), g); t.paint(V, f.skin)
    return paint, dict(c=c, trim=g, short=short)
@top('dress', hem=1.02, skirt='knee', short=.15)
def frock(f, c, collar_=WHITE, belt_=None, puff=True):
    """a child's dress with a round collar"""
    c = cloth(f, c, dye=0); k = f.paint(collar_); b = f.paint(belt_, 'satin') if belt_ is not None else None
    def paint(t): t.fill(c.ink); t.paint((t.Y > 1.375) & (t.X < .115), k); t.paint(t.front & (np.hypot(t.X / .05, (t.Y - 1.468) / .055) < 1), f.skin); b and t.lay((t.Y > 1.05) & (t.Y < 1.085), b, .9)
    return paint, dict(c=c, short=.15, trim=k, sleeve='puff' if puff else None)
BOTTOMS = dict(trousers=dict(cut='straight'), slim=dict(cut='slim'), jeans=dict(cut='straight', turn=1), chinos=dict(cut='straight'), wide=dict(cut='wide'), flared=dict(cut='flare'), even=dict(cut='even'), sweatpants=dict(cut='slim', cuffed=1), shorts=dict(cut='even', hem=.52), swimshorts=dict(cut='wide', hem=.55), bermudas=dict(cut='even', hem=.44), pencil=dict(skirt='pencil'), skirt=dict(skirt='knee'), full=dict(skirt='full'), midi=dict(skirt='midi'), sarong=dict(skirt='midi'), maxi=dict(skirt='column'))
