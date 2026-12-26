"""Bodies as few plain volumes: legs, feet, arms, hands, neck, trunk and skirts. Everything takes a Figure `f` and measures of the grown man; `f` knows its own."""
import numpy as np
from base import B, H, M, mix, put, unit
from shapes import Tube, capsule, egg, line

class Cloth:
    """one stuff in one colour and its shades. dye: see Paints"""
    def __init__(self, f, colour, stuff='cloth', dye=None): self.f, self.colour, self.stuff, self.dye = f, colour, stuff, dye; self.ink = f.paint(colour, stuff, dye=dye)
    def shade(self, k): return self.f.paint(self.colour, self.stuff, dye=self.dye, light=round(k, 3))
    def deep(self, k=.28): return self.shade((1 - k) ** 2.2)
    def lit(self, k=.25): return self.shade(1 + k)
def cloth(f, c, stuff='cloth', dye=None): return c if isinstance(c, Cloth) else Cloth(f, *c) if isinstance(c, tuple) else Cloth(f, c, stuff, dye)

# ─── legs and feet ───
CUTS = dict(straight=((1, .967, .917, .883, .867), (1, .955, .91, .88, .864)), even=((1, 1, 1, 1, 1), (1.05, 1, 1, 1, 1)), slim=((1, .93, .80, .74, .70), (1, .92, .82, .78, .74)), wide=((1, 1.02, 1.05, 1.12, 1.2), (1.03, 1.04, 1.1, 1.18, 1.27)), flare=((1, .93, .82, .95, 1.22), (1, .92, .86, 1.0, 1.28)))
BARE = ((.047, .045, .038, .035, .030), (.051, .049, .041, .039, .033))
def legs(f, c, cut='straight', hem=.05, skin=None, under=None, sock=None, turnup=None, side=None):
    """trousers down to `hem` metres over the sole (shorts: .50 is the knee), under them the leg itself. c: Cloth or None (bare under a skirt); under: (paint, height): what a skirt hides has its colour; sock: (paint, height); side: paint of a stripe down the seam"""
    d = f.d; g = f.girth; G = 1 + (g - 1) * .5 if f.d['sex'] == 'f' else g; l = np.linalg.norm(f.j('thighL') - f.j('shinL')); k = np.linalg.norm(f.j('shinL') - f.j('footL')); foot = -l - k - d['ankle']; low = foot + hem; bare = skin or f.skin
    def tube(w, z, end): return Tube([[end, w[4], z[4], None, 3.0], [-l - k * .5, w[3], z[3]], [-l, w[2], z[2]], [-l * .5, w[1], z[1]], [-l * .08, w[0], z[0]], [.06 * f.k, w[0] * .92, z[0] * .9]], cap=.05, low=end, even=(-9, 9), slab=(.12, .12, .2, .3)[f.spare])
    s = max(.62, f.girth ** .8); thin = None; end = foot + d['ankle'] - .01
    if c is None or hem > .12: thin = tube([v * s for v in BARE[0]], [v * s for v in BARE[1]], end)
    if c: q = CUTS[cut]; W = [.060 * G * v for v in q[0]]; Z = [.066 * G * v for v in q[1]]; brief = low > -l - k * .45; wide = None if brief else tube(W, Z, low)
    if c and brief: wide = Tube([[low, W[1] * 1.03, Z[1] * 1.02, None, 3.0], [-l * .3, W[1], Z[1]], [-l * .08, W[0], Z[0]], [.06 * f.k, W[0] * .92, Z[0] * .9]], cap=.05, low=low, even=(-9, 9), slab=(.12, .12, .2, .3)[f.spare])
    turn = f.paint(*turnup) if isinstance(turnup, tuple) else turnup; r = (W[1], Z[1]) if c else (BARE[0][1] * s, BARE[1][1] * s)
    def fn(P, q, cell):
        y = q[..., 1]; out = np.zeros(y.shape, int)
        if thin: put(out, (thin(q) <= 0) & (y > end), bare); sock and put(out, (thin(q) <= .004) & (y > end) & (y < foot + sock[1]), sock[0])
        if c: on = (wide(q) <= 0) & (y > low); put(out, on, c.ink); turn and put(out, on & (y < low + .035), turn); side and put(out, on & (q[..., 0] > 0) & (np.abs(q[..., 2]) < .012), side)
        if under: put(out, (out > 0) & (P[..., 1] > under[1]), under[0]); put(out, P[..., 1] > under[1] + .09, 0)   # above that nobody ever sees it
        return out
    f.limb('thigh', 'knee', 'shin', 'foot', B, (-.13, min(end, low) if c else end, -.13), (.13, .09, .13), fn, .066 * f.k, tube=[round(r[0], 4), round(r[1], 4), -.0])

SHOES = dict(oxford=dict(), loafer=dict(low=1), pump=dict(open=True, high=.045, long=.225), heel=dict(open=True, high=.05, long=.225), flat=dict(open=True, long=.215), sneaker=dict(sole=0xf0ece2, thick=.026, round=1), boot=dict(shaft=.20), ankleboot=dict(shaft=.13), sandal=dict(straps=1, long=.225), slipper=dict(low=1, round=1), wellington=dict(shaft=.30, round=1))
def shoes(f, kind, upper, sole=None, socks=None, second=None, hidden=False, inside=False):
    """inside: the shaft is under trousers. A slim shoe drawn in one stroke all along the foot"""
    o_ = SHOES[kind]; d = f.d; K = d['foot'] / .115; L = o_.get('long', .235 if d['sex'] != 'f' else .22) * K; high = o_.get('high', 0); shaft = (min(o_.get('shaft', 0), .075) if inside else o_.get('shaft', 0)) * f.k; thick = o_.get('thick', 0); open = o_.get('open'); wide = (.9 if d['sex'] == 'f' and kind != 'sneaker' else 1.0) * (.9 if K < .9 else 1); big = 1.1 if o_.get('round') else 1
    t = np.radians(d['turn']); F = np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]]); a = f.j('footL'); o = np.array([a[0], 0, a[2]]); z0 = -.050 * K; L = .165 * K if hidden else L; z1 = z0 + L; ink = f.paint(upper, 'leather'); dark = f.paint(sole if sole is not None else o_.get('sole', 0x17120f), 'leather'); bare = f.skin; sk = f.paint(socks) if socks is not None else bare; tip = f.paint(second, 'leather') if second is not None else 0; ball = d['foot'] - .005; an = d['ankle']; r_ = dict(m=.030, f=.0245, c=.0225)[d['sex']]
    w = lambda z: np.interp(z, [z0, z0 + .02, z0 + .10 * K, z1 - .075 * K, z1 - .03 * K, z1], [.026, .034, .036, .040, .034 * big, .020 * big * big]) * wide
    h = lambda z: np.interp(z, [z0, z0 + .085 * K, z0 + .125 * K, z1 - .03 * K, z1], [.075, .075, .056, .042 * big, .032 * big]) * (.85 if o_.get('low') else 1) + thick * .6
    up = lambda z: high * np.interp(z, [z0, z0 + .05, ball - .02, 9], [1, .92, .0, 0])
    def solid(P, q, c, part):
        x, y, z = q[..., 0], q[..., 1], q[..., 2]; g = y; y = y - up(z); top = h(z); on = (z > z0) & (z < z1); r = np.clip((y - top * .45) / (top * .55), 0, 1); body = on & (np.abs(x) < w(z) * np.sqrt(np.clip(1 - r ** 3, 0, 1))) & (y > 0) & (y < top); out = np.where(body, ink, 0)
        if open: put(out, body & (z > z0 + .05) & (z < z1 - .085 * K) & (y > .026), sk)
        if o_.get('straps'): put(out, body & (y > .02), sk); put(out, body & (y > .02) & ((np.abs(z - z1 + .075 * K) < .017) | ((z < z0 + .06) & (np.abs(y - .055) < .012))), ink)
        if tip: put(out, body & (z > z1 - .055 * K), tip)
        put(out, on & (np.abs(x) < w(z) + (.002 if thick else 0)) & (y > 0) & (y < max(c * 1.01, thick)), dark)
        if high: put(out, (g < up(z) + .01) & (g > 0) & (np.abs(x) < .0126) & (z > z0 + .004) & (z < z0 + .030), ink)
        shin = (x / r_) ** 2 + ((z + .002) / (r_ * 1.1)) ** 2
        if shaft: put(out, (g >= .03) & (g < shaft) & ((x / (r_ + .012)) ** 2 + ((z + .002) / (r_ * 1.1 + .013)) ** 2 < 1), ink)
        put(out, (g >= an - .04) & (g < an + .03) & (shin < 1) & (out == 0), sk); return np.where(z < ball + .012 if part == 'foot' else z > ball, out, 0)
    S = .015 if open or hidden or f.spare else .0125; f.add('foot', 'foot', S, (-.055, 0, z0 - .01), (.055, max(.14, shaft + .01), ball + .02), lambda P, q, c: solid(P, q, c, 'foot'), o, F, True, calm=1); f.add('toe', 'toe', S, (-.055, 0, ball - .01), (.055, .075, z1 + .01), lambda P, q, c: solid(P, q, c, 'toe'), o, F, True, calm=1)
    f.more['back'] = z0

# ─── arms and hands ───
SLEEVE = dict(coat=((.052, .046, .041, .037), (.058, .050, .044, .040)), shirt=((.050, .046, .043, .038), (.055, .050, .046, .040)), wide=((.052, .054, .062, .078), (.058, .062, .074, .094)), puff=((.060, .060, .046, .036), (.066, .066, .050, .038)), slim=((.046, .041, .037, .032), (.050, .045, .040, .034)))
ARM = (.0355, .0325, .026)
def arms(f, c, kind='coat', short=None, cuff=None, button=None, band=None, trim=None, stripes=0, gold=None, skin=None, shoulder=None, pattern=None):
    """sleeves from the shoulder to the wrist, or `short` metres of them and the arm below, in one even taper; short=0: none. cuff: paint of the shirt that shows; trim: paint of the sleeve's end; stripes: rings of gold on it; band: paint of a bracelet or watch; shoulder: paint of the cap"""
    d = f.d; g = f.girth; k = f.k * (d['upper'] / f.k / .262); l = float(np.linalg.norm(f.j('armL') - f.j('foreL'))); W = -l - d['fore']; r, z = [[v * g for v in q] for q in SLEEVE[kind]]; end = W + (.030 if cuff else .012) if short is None else -short * k; skin = skin or f.skin; n = 2.8; slim = g if g < 1 else 1 + (g - 1) * .5; bare = [v * slim for v in ARM]; full = short is None
    if d['sex'] == 'f': bare = [.0325 * slim / .81, .0278 * slim / .81, .0217 * slim / .81]
    up = Tube([[W + .012, r[3], z[3], None, n], [-l, r[2], z[2]], [-l * .5, r[1], z[1]], [-l * .10, r[0], z[0]], [0, r[0] * .94, z[0] * .94]], cap=r[0] * .85, low=W + .012, even=(-9, -.03), slab=.12 if kind == 'wide' or f.spare else .08)
    thin = Tube([[W - .01, bare[2], bare[2] * 1.08, None, 2.1], [-l, bare[1], bare[1] * 1.08], [0, bare[0], bare[0] * 1.08]], cap=bare[0] * .95, low=W - .01, even=(-9, -.02), slab=.05)
    def arm(P, q, cell):
        y = q[..., 1]; x, zz = q[..., 0], q[..., 2]; out = np.where((thin(q) <= 0) & (y > W - .012), skin, 0) if not full else np.zeros(y.shape, int); on = (up(q) <= 0) & (y > end)
        if c and short != 0:
            put(out, on, c.ink); pattern and printed(out, on, pattern, np.arctan2(x, zz) * .055 + .02, y + .02); trim and put(out, on & (y < end + max(.02, cell * 1.5)), trim)
            for i in range(stripes): put(out, on & (np.abs(y - end - .035 - i * .024) < cell * .55), gold)
            shoulder and put(out, on & (y > -.045), shoulder)
        if full and cuff: put(out, (y <= end) & (y > end - 1.02 * cell) & ((np.abs(x) / (r[3] - .003)) ** n + (np.abs(zz) / (z[3] - .003)) ** n < 1), cuff)
        if band and not (full and cuff): put(out, (y < W + .036) & (y > W + .015) & ((thin(q) if not full else up(q)) <= (.0085 if not full else .004)), band)
        return out
    f.limb('arm', 'elbow', 'fore', 'hand', B if full else .0125, (-.11, W - .02, -.12), (.11, .08, .12), arm, .05 * max(.7, k), tube=[round(r[1], 4), round(z[1], 4), -.012] if full else [round(bare[0], 4), round(bare[0] * 1.08, 4), -.0])
def printed(out, on, pattern, u, v): o = np.where(on, out, 0); pattern(o, u, v); put(out, on, o[on])
def hands(f, glove=None):
    """one closed mitten with a thumb, whatever it does: a rounded box of 7 x 9 x 4 cm"""
    h = f.j('handL'); m = f.j('middle2L') - h; y = -unit(m); side = f.j('little1L') - f.j('index1L'); x = unit(side - y * (side @ y)); F = np.stack([x, y, np.cross(x, y)], 1); ink = glove or f.skin; s = dict(m=1.0, f=.86, c=.84)[f.d['sex']]
    def mitt(q, long=.098, thick=.021, z=-.004): return Tube([[-long * s, .026 * s, (thick - .005) * s, None, 2.8, 0, z * 1.6 * s], [-(long - .014) * s, .034 * s, thick * s, None, None, 0, z * 1.4 * s], [-.040 * s, .035 * s, thick * s, None, None, 0, z * s], [-.012 * s, .029 * s, .020 * s, None, None, 0, 0], [.016, .024 * s, .021 * s]], cap=.006)(q)
    def hand(long, thick, z, a, b): return lambda P, q, c: np.where(np.minimum(mitt(q, long, thick, z), capsule(q, np.array(a) * s, np.array(b) * s, .0125 * s)) <= .0005, ink, 0)
    for name, fn in (('rest', hand(.098, .021, -.004, (-.031, -.030, -.006), (-.042, -.055, -.012))), ('grip', hand(.078, .028, -.010, (-.030, -.026, -.016), (-.024, -.052, -.040)))): f.add(name, 'hand', H, (-.08, -.12, -.06), (.05, .03, .04), fn, h, F, True, calm=1)
NECK = dict(m=.046, f=.037, c=.036)
def neck(f, ink=None):
    r = NECK[f.d['sex']] * (1 + (f.build - 1) * .5); ink = ink or f.skin; low, high = f.d['neck'] - .04, f.d['eye'] - .068; f.add('neck', 'neck', H, (-.07, low, -.07), (.07, high, .07), lambda P, q, c: np.where(np.hypot(P[..., 0] / r, (P[..., 2] + .006) / (r * 1.02)) < 1, ink, 0)); f.more['neck'] = r

# ─── trunk ───
HIM = [[.80, .152, .118, .108, 2.6], [.86, .150, .114, .106], [.945, .144, .102, .100], [1.02, .132, .094, .088], [1.09, .126, .092, .080], [1.17, .137, .102, .086], [1.27, .156, .110, .094], [1.34, .168, .105, .092], [1.385, .176, .092, .084], [1.415, .158, .078, .072], [1.44, .108, .066, .066], [1.46, .068, .062, .063]]
HER = [[.80, .148, .100, .108, 2.4], [.86, .149, .101, .110], [.93, .146, .098, .107], [.99, .124, .088, .090], [1.05, .102, .078, .072], [1.10, .104, .082, .070], [1.17, .118, .094, .076], [1.235, .128, .100, .080], [1.30, .136, .086, .078], [1.335, .134, .070, .068], [1.355, .118, .060, .060], [1.375, .088, .052, .053], [1.392, .060, .046, .048], [1.41, .046, .042, .044]]
KID = [[.53, .108, .086, .084, 2.6], [.58, .108, .086, .084], [.635, .107, .085, .083], [.71, .102, .083, .076], [.80, .105, .083, .074], [.87, .112, .080, .074], [.912, .115, .070, .068], [.935, .100, .058, .058], [.955, .066, .048, .050], [.978, .046, .044, .046]]
class Wear:
    """the places of a trunk and what lies there: garments are painters that take one of these. X, Y as on the man; v: metres to the body, below 0 inside"""
    def __init__(self, f, P, c, body):
        self.f, self.P, self.c = f, P, c; self.x, self.y, self.z = P[..., 0], P[..., 1], P[..., 2]; self.ax = np.abs(self.x); self.sx = self.x / f.wide; self.X = self.ax / f.wide; self.Y = f.Y(self.y); self.v = body(P); self.front = self.z > .02 * f.deep; self.cx = c / f.wide; self.cy = c * (f.Y(f.y(1.3) + .01) - 1.3) / .01; self.out = np.zeros(self.x.shape, int); self.angle = np.arctan2(self.x, self.z)
    def fill(self, ink, where=True, thick=0): put(self.out, (self.v <= thick) & where, ink); return self
    def paint(self, where, ink): put(self.out, where & (self.out > 0), ink); return self
    def lay(self, where, ink, thick=1.02):
        """something lying on it, `thick` cubes high""" ; put(self.out, where & (self.v <= thick * self.c) & (self.v > -self.c * 1.5), ink); return self
    def carve(self, where, deep=1.02): put(self.out, where & (self.v > -self.c * deep), 0); return self
    def near(self, y0, y, half=.5): return np.abs(y - y0) < half * self.cy
def body_of(f, belly=0, loose=0, seat=False):
    """seat: in trousers the hips are no wider than the legs"""
    keys = dict(m=HIM, f=HER, c=KID)[f.d['sex']]; w = f.build; rows = []
    for y, a, fr, bk, *n in keys: Y = float(np.interp(y, f.marks[:, 1] / f.k, f.marks[:, 0])); low = np.clip((1.30 - Y) / .2, 0, 1); a, fr, bk = (min(a, line(Y, (.80, .119), (.96, .121), (1.04, .131)) * f.wide), min(fr, .092 * f.deep), min(bk, .092 * f.deep)) if seat and Y < 1.03 else (a, fr, bk); q = 1 + (w - 1) * (.55 + .45 * low); b = belly * np.exp(-((Y - 1.03) / .13) ** 2); s = loose * np.clip((1.36 - Y) / .15, 0, 1); rows.append([y * f.k, a * q + b * .35 + s, fr * (1 + (w - 1) * .5) + b + s, bk * (1 + (w - 1) * .5) + b * .15 + s, *n])
    return rows
def trunk(f, painter, seat, waist=1.05, hem=.84, top=1.4625, cutaway=0, tuck=False, belly=0, loose=0, keys=None):
    """painter(Wear) dresses it; seat: paint of the trousers or the skirt inside; chest from the waist to the shoulders, hips below with their top a dome inside it; tuck: the seat of trousers, no edge over the legs"""
    keys = keys or body_of(f, belly, loose, tuck); body = Tube(keys, even=(0, f.y(1.35)), slab=(.075, .11, .15, .20)[f.spare]); f.trunk_ = body.f; low = f.y(hem); mid = f.y(waist); a, b, c_ = [float(g(mid)) for g in body.f[:3]]; cut = cutaway * f.k
    dome = Tube([[mid - .03, a - .004, b - .006, c_ - .006, 2.4], [mid, a - .012, b - .012, c_ - .012], [mid + .03, a - .034, b - .032, c_ - .032], [mid + .055, a * .5, b * .5, c_ * .5]], even=(9, 9)); kept = {}
    def solid(P, c): t = Wear(f, P, c, body); painter(t); return t.out
    room = getattr(f, 'reach', 0); reach = max(r[1] for r in keys) + .03 + min(room, .06); deep = max(max(r[2:4]) for r in keys) + .035 + room
    f.add('mid', 'chest', B, (-reach, mid, -deep), (reach, f.y(top), deep), lambda P, q, c: solid(P, c), flat=[mid + .035, 9])
    def lower(P, q, c): x, y, z = P[..., 0], P[..., 1], P[..., 2]; o = solid(P, c); o = np.where(y < mid, o, np.where(dome(P) <= 0, seat, 0)); h = np.where(z > 0, low + cut * np.clip(1 - np.abs(x - .004) / (.115 * f.wide), 0, 1) ** 1.7, low); return np.where(y < h, 0, o)
    f.add('hips', 'hips', B, (-reach, low, -deep), (reach, mid + .06, deep), lower, flat=[low + .07 if tuck else -9, mid - .035])
    r = lambda y: [round(float(v), 4) for v in (body.f[0](y), -body.f[2](y), body.f[1](y))]; f.more.setdefault('measures', {}).update(hips=r(f.d['hip'] - .02), waist=r(mid), chest=r(f.d['chest'] + .08 * f.k), sit=round(.088 * f.k, 4), thigh=round(.072 * max(.75, f.girth), 4)); return body

# ─── skirts ───
SKIRTS = dict(
    pencil=dict(keys=[[.47, .112, .098, .100, 2.4], [.62, .118, .099, .101], [.75, .124, .096, .102], [.86, .127, .092, .100], [.98, .118, .084, .087], [1.0, .116, .082, .085]], levels=[.985, .81, .675, .525], shut=True),
    knee=dict(keys=[[.44, .185, .165, .180, 2.3], [.60, .168, .150, .163], [.78, .152, .126, .140], [.90, .144, .106, .116], [.99, .127, .089, .092], [1.02, .1145, .084, .082], [1.05, .1035, .079, .074]], levels=[1.045, .84, .68, .50], flutes=6, depth=.035),
    full=dict(keys=[[.42, .242, .225, .240, 2.2], [.60, .212, .204, .216], [.78, .174, .164, .176], [.90, .158, .124, .134], [.99, .129, .091, .094], [1.02, .1145, .084, .082], [1.05, .1035, .079, .074]], levels=[1.045, .84, .66, .47], flutes=8, depth=.05),
    midi=dict(keys=[[.26, .205, .190, .205, 2.3], [.50, .178, .162, .176], [.75, .152, .128, .140], [.90, .144, .106, .116], [.99, .127, .089, .092], [1.02, .1145, .084, .082], [1.05, .1035, .079, .074]], levels=[1.045, .80, .62, .45, .29], flutes=6, depth=.035),
    column=dict(keys=[[.0, .176, .170, .205, 2.3], [.12, .165, .155, .180], [.30, .152, .140, .155], [.50, .146, .128, .138], [.70, .146, .118, .128], [.86, .146, .104, .114], [.94, .142, .097, .106], [.99, .127, .089, .092], [1.02, .1145, .084, .082], [1.05, .1035, .079, .074]], levels=[1.045, .79, .60, .42, .24, .03]),
    gown=dict(keys=[[.0, .270, .26, .33, 2.3], [.12, .236, .226, .28], [.30, .198, .185, .212], [.50, .170, .150, .164], [.70, .150, .126, .138], [.86, .142, .106, .117], [.94, .137, .098, .107], [.99, .127, .089, .092], [1.02, .1145, .084, .082], [1.05, .1035, .079, .074]], levels=[1.045, .79, .60, .42, .24, .03], flutes=7, depth=.04, slab=.12, tones=1),
    ball=dict(keys=[[.0, .345, .33, .36, 2.2], [.15, .325, .31, .34], [.35, .290, .272, .30], [.60, .238, .218, .24], [.80, .190, .164, .18], [.92, .153, .120, .13], [.99, .128, .090, .093], [1.02, .1145, .084, .082], [1.05, .1035, .079, .074]], levels=[1.045, .79, .60, .42, .24, .03], flutes=9, depth=.045, slab=.12, tones=1),
    robe=dict(keys=[[.40, .152, .150, .150, 2.5], [.60, .148, .140, .142], [.78, .148, .126, .130], [.92, .144, .108, .110], [1.02, .132, .094, .092], [1.05, .126, .092, .084]], levels=[1.045, .84, .66, .45]),
    long=dict(keys=[[.0, .172, .168, .176, 2.5], [.30, .158, .148, .155], [.60, .150, .132, .138], [.85, .148, .114, .118], [.95, .144, .104, .104], [1.05, .128, .093, .086]], levels=[1.045, .79, .60, .42, .24, .04]),
)
def skirt(f, kind, c, hem=None, trim=None, opening=None, pattern=None):
    """one piece of cloth from the hips down. figure-rig.js lays rings of it over both legs (from level to level); between their middles the cloth goes from one to the next. flutes: folds that grow towards the hem, tones: ridges a little lighter, hollows darker; opening: paint of the edge where a robe laps over. The whole is lit as one fall"""
    s = SKIRTS[kind]; sex = f.d['sex']; w = f.build; own = 'fmc'.index(sex); wide = (1, 1.12, .80)[own] if kind not in ('robe', 'long') else (.86, 1, .74)[own]; deep = (1, 1.08, .86)[own] if kind not in ('robe', 'long') else (.92, 1, .80)[own]; q = 1 + (w - 1) * .9
    keys = [[f.y(y), a * wide * q, b * deep * q, k * deep * q, *n] for y, a, b, k, *n in s['keys']]; levels = [f.y(v) for v in s['levels']]; flutes, depth = s.get('flutes', 0), s.get('depth', 0)
    if hem: levels[-1] = f.y(hem); levels = [*np.linspace(levels[0], levels[-1], len(levels)).round(4)]
    cell = (.03 if f.spare > 2 else .024 if kind in ('gown', 'ball') or f.spare else .02) if levels[-1] < .1 else B if kind == 'pencil' else .03 if f.spare > 2 else .024 if f.spare > 1 else .02; slab = s.get('slab', .06) * f.k; body = Tube(keys, slab=slab, even=(9, 9)); g = body.f; t0, t1 = levels[-1], levels[0]; ink = c.ink; lit, dark = (c.lit(.10), c.deep(.10)) if s.get('tones') else (ink, ink); joins = levels[0] > f.y(1.0)
    def fall_(P, q, cell):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(x, z); h = np.where(y > t1 - .14, y, (np.floor(y / slab + 1e-6) + .5) * slab); fold = np.cos(a * flutes); k = np.clip((t1 - h) / (t1 - t0) * 1.4 - .4, 0, 1); r = 1 + (depth * k ** 1.3 * fold if flutes else 0); v = body(np.stack([x / r, h, z / r], -1)); out = np.where((y > t0) & (v <= 0) & (y < t1), ink, 0)
        if s.get('tones'): put(out, (out > 0) & (fold > 1.5 - k * .95), lit); put(out, (out > 0) & (fold < -1.55 + k * 1.0), dark)
        if pattern: pattern(out, a * .17, f.Y(y), *((np.hypot(x, z), cell) if getattr(pattern, 'even', False) else ()))
        if opening: put(out, (out > 0) & (z > 0) & (np.abs(x - .035 * f.wide) < cell * .7), opening)
        if trim: put(out, (out > 0) & (y < t0 + max(trim[1], 1.6 * cell)), trim[0])
        return out
    d_ = f.d['drop']; W = lambda y: (float(g[1](y)), -float(g[2](y)), float(g[0](y))); m = f.more['measures']; b_, r_, s_ = W(f.y(.76)); s_ += .022 if kind in ('robe', 'long') else .024; m['hips'] = [round(min(f.wide * .285, max(m['hips'][0], s_)), 4), round(min(m['hips'][1], r_), 4), round(max(m['hips'][2], b_), 4)]; m['thigh'] = max(m['thigh'], .098); m['lap'] = round(W(f.y(.6))[2] + .03, 4)  # hands in the lap lie on the cloth; the arms hang beside the cloth; wide sleeves need more room
    fall = lambda y: float((g[0](max(y, .03) - .02) - g[0](max(y, .03) + .02)) / .04); far = max(max(r[1:4]) for r in keys) * (1 + depth) + .03; mids = [(a + b) / 2 for a, b in zip(levels[:-1], levels[1:])]
    f.add('skirt', 'hips', cell, (-far, t0, -far), (far, t1, far), fall_, mix=[[round(m, 4), f'skirt{i}'] for i, m in enumerate(mids)], cuts=sorted([*levels[1:-1], *mids]), fall=fall, shut=[False, True])
    for i, (hi, lo) in enumerate(zip(levels[:-1], levels[1:])): f.extra.append(dict(name=f'skirt{i}', bone='hips', frame=[1, 0, 0, 0, 1, 0, 0, 0, 1], origin=[0, -d_, 0], high=round(hi - d_, 4), under=round(lo - d_, 4), walls=[round(v, 4) for v in (*W(hi), *W(lo))], legs=None))
    f.more['skirt'] = kind; return t0
