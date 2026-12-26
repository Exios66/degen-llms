"""python pictures.py [NAME…] : pictures that belong to single rooms, drawn here: woven carpets, painted panels.  -> docs/assets/world/pictures/NAME.webp and NAME.small.webp (for low graphics)

A room uses one by naming it in its own materials: R.extra['materials'] = {'casino_carpet': dict(map='pictures/casino_carpet_c.webp', size=4.2, rough=1, metal=0, detail='cloth')}.
Carpets close at all four edges: everything is drawn nine times, once for each neighbour."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(HERE + '/../../../docs/assets/world/pictures'); MADE = {}
def made(f): MADE[f.__name__] = f; return f
def rgb(h): return (h >> 16 & 255, h >> 8 & 255, h & 255)


class Loom:
    """a tile that closes at its edges, in units of its own width (0..1), y down"""
    def __init__(self, ground, n=1024, over=2): self.n = n; self.k = n * over; self.im = Image.new('RGB', (self.k,) * 2, rgb(ground)); self.d = ImageDraw.Draw(self.im)
    def poly(self, P, c):
        P = np.asarray(P, float); lo, hi = P.min(0), P.max(0); c = rgb(c)
        for i in range(math.ceil(-hi[0]), math.floor(1 - lo[0]) + 1):
            for j in range(math.ceil(-hi[1]), math.floor(1 - lo[1]) + 1): self.d.polygon([((x + i) * self.k, (y + j) * self.k) for x, y in P], fill=c)
    def disc(self, x, y, r, c, n=48): self.poly([(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)], c)
    def ring(self, x, y, r, w, c, under): self.disc(x, y, r + w / 2, c); self.disc(x, y, r - w / 2, under)
    def stroke(self, P, w, c):
        """a line of changing breadth: w a number or one a point"""
        P = np.asarray(P, float); W = np.broadcast_to(np.asarray(w, float), (len(P),)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; N = np.stack([-T[:, 1], T[:, 0]], 1) * W[:, None] / 2; self.poly(np.concatenate([P + N, (P - N)[::-1]]), c)
    def leaf(self, x, y, a, l, w, c, rib=None, bend=0.0, edge=None):
        """a pointed leaf from its foot x, y in direction a (degrees, 0 = up), bent sideways"""
        t = np.linspace(0, 1, 15); W = np.sin(np.pi * t ** .8) ** .9 * w; s = np.sin(math.radians(a)); q = -np.cos(math.radians(a)); B = bend * l * t ** 2; P = np.stack([x + s * l * t - q * B, y + q * l * t + s * B], 1)
        if edge is not None: self.stroke(P, W + .007, edge)
        self.stroke(P, W, c); rib is not None and self.stroke(P[:-2], np.linspace(.0045, .0015, 13) * (1 if l > .1 else .7), rib)
    def frond(self, x, y, a, l, c, c2, bend=.25, n=11, w=.028, reach=.42):
        """a palm frond: a bent stalk with leaflets on both sides"""
        t = np.linspace(0, 1, 24); s = math.sin(math.radians(a)); q = -math.cos(math.radians(a)); P = np.stack([x + s * l * t - q * bend * l * t ** 2, y + q * l * t + s * bend * l * t ** 2], 1); T = np.gradient(P, axis=0)
        for i in range(n):
            k = .10 + .88 * i / n; m = int(k * 23); ang = math.degrees(math.atan2(T[m][0], -T[m][1])); ln = l * reach * math.sin(math.pi * (.22 + .74 * k)) ** .8
            for side in (-1, 1): self.leaf(*P[m], ang + side * (62 - 34 * k), ln, w * (1.15 - .5 * k), c if side < 0 else c2, bend=-side * .16)
        self.stroke(P, np.linspace(.009, .003, 24), c2)
    def scroll(self, x, y, a, r, c, turns=1.35, w=.012, hand=1):
        """a tendril that rolls up, with a bud at its heart; it begins at x, y in direction a"""
        n = 40; th = np.linspace(0, turns * 2 * math.pi, n); rad = r * (1 - .80 * np.linspace(0, 1, n) ** .85); s, q = math.sin(math.radians(a)), -math.cos(math.radians(a)); cx, cy = x + hand * -q * r, y + hand * s * r; t0 = math.atan2(y - cy, x - cx); P = np.stack([cx + rad * np.cos(t0 + hand * th), cy + rad * np.sin(t0 + hand * th)], 1); self.stroke(P, np.linspace(w, w * .55, n), c); self.disc(*P[-1], w * 1.05, c, 16)
    def done(self, name, worn=.06, seed=3, q=80):
        im = self.im.resize((self.n,) * 2, Image.LANCZOS); a = np.asarray(im).astype(np.float32); g = np.random.default_rng(seed); n = self.n
        # pile: each tuft a little lighter or darker, soft clouds from feet and brushes over it
        a *= 1 + g.normal(0, .035, (n, n, 1)); f = np.fft.rfft2(g.normal(size=(n, n))); fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.rfftfreq(n)[None]; w = np.exp(-(np.hypot(fx, fy) * 90) ** 2); w[0, 0] = 0; c = np.fft.irfft2(f * w, s=(n, n)); a *= 1 + worn * (c / c.std())[..., None]; save(name, a, q)


def save(name, a, q=82, most=512):
    os.makedirs(OUT, exist_ok=True); im = a if isinstance(a, Image.Image) else Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im.save(f'{OUT}/{name}.webp', quality=q, method=6); k = min(1, most / max(im.size)); im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(f'{OUT}/{name}.small.webp', quality=72, method=6); print(name, im.size, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB,', os.path.getsize(f'{OUT}/{name}.small.webp') // 1024, 'KB small')


def lotus(L, x, y, r, C, turn=0.0, n=12):
    """an open lotus seen from above, in rings of petals; C from outside inwards"""
    for ring, (k, c, rib) in enumerate(C):
        for i in range(n): L.leaf(x, y, turn + (i + .5 * (ring % 2)) * 360 / n, r * k, r * k * .40, c, rib, edge=C[max(0, ring - 1)][2] if ring else None)
    L.disc(x, y, r * .17, C[-1][2]); L.disc(x, y, r * .12, C[0][0] if False else C[0][1]); [L.disc(x + r * .07 * math.cos(t), y + r * .07 * math.sin(t), r * .018, C[-1][2], 12) for t in np.linspace(0, 6.283, 7)[:-1]]


@made
def casino_carpet_c():
    """burgundy with lotus flowers in gold rings, crossed palm fronds between them, navy ogees and tendrils"""
    L = Loom(0x4b0d1c); WINE, NAVY, GOLD, SAND, TEAL, CORAL, DARK = 0x4b0d1c, 0x0d2230, 0xb8863a, 0xe0c48c, 0x1c6a68, 0xb4402f, 0x2c0711
    for i in range(16):
        for j in range(16): (i + j) % 2 == 0 and L.poly([(i / 16 + dx, j / 16 + dy) for dx, dy in ((0, -.013), (.009, 0), (0, .013), (-.009, 0))], 0x5e1526)
    for cx, cy in ((.0, .0), (.5, .5)):      # ogee fields of navy with a gold edge
        P = [(cx + .335 * math.sin(t) * (1 - .16 * math.cos(4 * t)), cy + .335 * math.cos(t) * (1 - .16 * math.cos(4 * t))) for t in np.linspace(0, 2 * math.pi, 120, endpoint=False)]; O = np.array(P) - (cx, cy)
        L.poly(O * 1.045 + (cx, cy), GOLD); L.poly(O * 1.015 + (cx, cy), DARK); L.poly(O * .985 + (cx, cy), NAVY)
        for a in range(0, 360, 45): L.scroll(cx + .205 * math.sin(math.radians(a)), cy - .205 * math.cos(math.radians(a)), a + 20, .032, TEAL, w=.008); L.scroll(cx + .205 * math.sin(math.radians(a)), cy - .205 * math.cos(math.radians(a)), a - 20, .032, TEAL, w=.008, hand=-1)
        L.disc(cx, cy, .200, GOLD); L.disc(cx, cy, .191, DARK); lotus(L, cx, cy, .19, [(1.0, 0x8c1f2a, SAND), (.82, CORAL, SAND), (.62, 0xd98a4a, WINE), (.42, SAND, CORAL)] if cx == 0 else [(1.0, 0x14504e, SAND), (.82, TEAL, SAND), (.62, 0x6fae94, NAVY), (.42, SAND, TEAL)])
    for cx, cy, r in ((.5, 0, 0), (0, .5, 90)):      # where the ogees meet: four fronds crossed under a rosette
        for a in (28, 152, 208, 332): L.frond(cx, cy, a + r, .185, GOLD, 0xd2a65a, bend=.22 * (1 if a in (28, 208) else -1), n=10, w=.020)
        for a in range(0, 360, 90): L.leaf(cx, cy, a, .085, .034, CORAL, SAND, edge=DARK)
        L.disc(cx, cy, .034, DARK); L.disc(cx, cy, .028, SAND); L.disc(cx, cy, .014, WINE)
    L.done('casino_carpet_c')


@made
def reef_carpet_c():
    """deep teal sea with coral fans, shells and rolling waves in sand and rose"""
    SEA, DEEP, FOAM, CORAL, ROSE, SAND = 0x0c3a44, 0x072329, 0x3a9a94, 0xc8573e, 0x8c2c3c, 0xd9bd88; L = Loom(SEA)
    for j in range(18):      # waves in scales, each row over the one above it
        for i in range(8):
            x, y = (i + .5 * (j % 2)) / 8, (j + 1) / 16
            for r, c in ((.0665, 0x16616a), (.060, DEEP), (.050, 0x0f4a56), (.040, DEEP), (.031, 0x0f4a56), (.021, DEEP), (.012, 0x16616a)): L.poly([(x + r * math.cos(t), y - r * math.sin(t)) for t in np.linspace(0, math.pi, 24)], c)
    for k, (x, y, a) in enumerate(((.25, .22, 0), (.75, .72, 180), (.75, .22, 90), (.25, .72, 270))):      # shells
        c, e = ((CORAL, SAND), (ROSE, SAND))[k // 2]
        for q in range(-4, 5): L.leaf(x - .10 * math.sin(math.radians(a)), y + .10 * math.cos(math.radians(a)), a + q * 15, .215 - .008 * q * q, .058, e); L.leaf(x - .10 * math.sin(math.radians(a)), y + .10 * math.cos(math.radians(a)), a + q * 15, .203 - .008 * q * q, .046, c, 0xe8a080 if k < 2 else 0xc06a70)
        L.disc(x - .10 * math.sin(math.radians(a)), y + .10 * math.cos(math.radians(a)), .030, SAND); L.disc(x - .10 * math.sin(math.radians(a)), y + .10 * math.cos(math.radians(a)), .019, c)
        for h in (-1, 1): L.scroll(x + .13 * h * math.cos(math.radians(a)), y + .13 * h * math.sin(math.radians(a)), a + 14 * h, .046, FOAM, w=.013, hand=h); L.scroll(x + .13 * h * math.cos(math.radians(a)), y + .13 * h * math.sin(math.radians(a)), a + 180 - 14 * h, .034, SAND, w=.009, hand=-h)
    for x, y in ((0, .47), (.5, .97), (0, .97), (.5, .47)): [L.frond(x, y, a, .10, FOAM, 0x6cc0b0, bend=.2, n=7, w=.013) for a in (0, 90, 180, 270)]; L.disc(x, y, .022, SAND); L.disc(x, y, .012, CORAL)
    L.done('reef_carpet_c')


@made
def salon_carpet_c():
    """bottle green on green, a damask of palms with thin gold: for the salon"""
    A, B, GOLD, D = 0x12302a, 0x1b4338, 0xa98544, 0x0b211d; L = Loom(A)
    for cx, cy in ((.25, .25), (.75, .75)):
        for s, c in ((1.0, GOLD), (.965, D), (.93, B)): L.poly([(cx + s * .24 * math.sin(t) * (1 + .22 * math.cos(2 * t)), cy - s * .30 * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 90, endpoint=False)], c)
        for a, l in ((0, .20), (38, .17), (-38, .17), (80, .14), (-80, .14), (130, .13), (-130, .13), (180, .15)): L.frond(cx, cy + .03, a, l, A, 0x28594a, bend=.18 * (0 if a in (0, 180) else 1 if a > 0 else -1), n=9, w=.016)
        L.disc(cx, cy + .03, .026, GOLD); L.disc(cx, cy + .03, .018, D); L.disc(cx, cy + .03, .008, GOLD)
    for cx, cy in ((.75, .25), (.25, .75)):
        for h in (-1, 1):
            [L.frond(cx, cy, h * a, l, B, 0x24523f, bend=.35 * h, n=9, w=.018) for a, l in ((14, .19), (166, .19), (48, .15), (132, .15), (90, .13))]
            [L.scroll(cx + h * .05, cy + s * .14, h * (90 - s * 60), .036, GOLD, w=.006, hand=h * s) for s in (-1, 1)]
        for a in range(0, 360, 60): L.leaf(cx, cy, a, .046, .018, GOLD, D)
        L.disc(cx, cy, .013, D)
    L.done('salon_carpet_c', worn=.05)


@made
def book_carpet_c():
    """charcoal blue with fine cords and small gold lozenges: for the race and sports book"""
    A, B, C, GOLD = 0x131a26, 0x1d2838, 0x2c3b50, 0x9a7a40; L = Loom(A); n = 6
    for i in range(n):
        for j in range(n * 2):
            x, y = (i + .5 * (j % 2)) / n, j / n / 2; R = lambda s, c: L.poly([(x, y - s / n / 2), (x + s / n / 2, y), (x, y + s / n / 2), (x - s / n / 2, y)], c); R(.96, C); R(.88, B if (i * 2 + j) % 3 else 0x3c1822); R(.66, A); R(.60, B); R(.26, GOLD); R(.17, A)
    L.done('book_carpet_c', worn=.05)


if __name__ == '__main__':
    for n in sys.argv[1:] or MADE: MADE[n]()
