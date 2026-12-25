"""Lamps, candles, dice and other small things that need their own drawing"""
from vkit import *
from vox_seats import shade, table_lamp, CH, CD, GOLD, DEEP, RUB, WAL, WAL2, STEEL
BRZ = 'gold #8d6a3e'; BLACK = 'plastic #15161a'; WAX = 'porcelain #e3d3ad'; WAX2 = 'soft #f0c987'


def flame(v, x, y, z, h=.046, w=.020):
    import kit; kit.flames(v.g, (x, -z, y), h, w, 3, 0)


@thing('dice_pair', cell=.0025, far='half')
def dice(v):
    R = 'lacquer #b4141e dye'; W = 'paint #f6f4ef'; s = .02
    pip = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (-1, 1), (1, -1), (1, 1)], 5: [(-1, -1), (-1, 1), (1, -1), (1, 1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
    for x0, z0, (up, fr, sd) in ((-.0275, -.005, (5, 3, 6)), (.0075, .0, (2, 4, 1))):
        v.box(x0, x0 + s, 0, s, z0, z0 + s, R); m = .01; q = .005; e = .0025
        for a, b in pip[up]: v.box(x0 + m + a * q - .00125, x0 + m + a * q + .00125, s - e, s, z0 + m + b * q - .00125, z0 + m + b * q + .00125, W, mode='paint')
        for a, b in pip[fr]: v.box(x0 + m + a * q - .00125, x0 + m + a * q + .00125, m + b * q - .00125, m + b * q + .00125, z0 + s - e, z0 + s, W, mode='paint')
        for a, b in pip[sd]: v.box(x0 + s - e, x0 + s, m + b * q - .00125, m + b * q + .00125, z0 + m + a * q - .00125, z0 + m + a * q + .00125, W, mode='paint')
        for a, b in pip[7 - sd]: v.box(x0, x0 + e, m + b * q - .00125, m + b * q + .00125, z0 + m + a * q - .00125, z0 + m + a * q + .00125, W, mode='paint')


def candle(v, x, z, y, h, r=.035):
    v.lathe([(r, y), (r, y + h)], x, z, bands(lambda X, Y, Z: np.where(Y > y + h - .025, 1, 0), WAX, WAX2)); v.lathe([(r - .010, y + h - .00625), (r - .010, y + h)], x, z, mode='cut'); v.box(x - .003, x + .003, y + h - .00625, y + h + .0125, z - .003, z + .003, 'plastic #1a1512'); flame(v, x, y + h + .006, z, .056, .026)


@thing('candle_trio', cell=.00625, far='half')
def trio(v): v.lathe([(.14, 0), (.14, .0125)], c=BRZ); v.lathe([(.125, .00625), (.125, .0125)], c=DEEP, mode='paint'); candle(v, -.0656, -.0281, .0125, .175, .0325); candle(v, .0656, -.0281, .0125, .1125, .0325); candle(v, 0, .0781, .0125, .0625, .0325)


def drum(v, x, y0, y1, r, z=0, n=16):
    """a drum of light behind brass staves"""
    v.lathe([(r - v.h, y0), (r - v.h, y1)], x, z, 'soft #ffe0a4'); k = lambda X, Z: np.abs((np.arctan2(X - x, Z - z) * n / tau) % 1 - .5) > .36
    v.sdf(lambda X, Y, Z: (np.hypot(X - x, Z - z) <= r) & (np.hypot(X - x, Z - z) > r - v.h * 1.5) & (Y > y0 + v.h) & (Y < y1 - v.h) & k(X, Z), (x - r, y0, z - r), (x + r, y1, z + r), DEEP); [v.lathe([(r + v.h * .5, y), (r + v.h * .5, y + v.h * 1.99)], x, z, GOLD, hole=r - v.h * 1.4) for y in (y0, y1 - v.h * 2)]


@thing('drum_lamp', cell=.0125, far='half')
def drum_lamp(v): v.lathe([(.10, 0), (.10, .0125), (.03, .025)], c=GOLD); v.cyl(0, 0, .025, .275, .02, c=GOLD); drum(v, 0, .275, .55, .15)


@thing('drum_sconce', cell=.0125, far='half', hang=True)
def drum_sconce(v): v.box(-.05, .05, -.1, .1, 0, .0125, GOLD); v.box(-.0125, .0125, -.0125, .0125, .0125, .05, GOLD); drum(v, 0, -.1625, .1625, .11, .15, 14)


@thing('drum_pendant', cell=.0125, far='half', hang=True)
def drum_pendant(v): v.lathe([(.06, -.025), (.06, 0)], c=GOLD); v.box(-.0125, .0125, -1.1, 0, -.0125, .0125, GOLD); v.lathe([(.05, -1.1), (.02, -1.06)], c=GOLD); drum(v, 0, -1.425, -1.1, .3, n=28)


def tins(v, tilt, body, lens=True):
    with v.at(0, -.22, 0, rx=tilt):
        v.lathe([(.1125, -.175), (.1125, .05), (.0875, .1125), (.0375, .15)], c=body); v.lathe([(.125, -.1875), (.125, -.1625)], c='steel #44474c', hole=.10); v.lathe([(.1, -.1875), (.1, -.15)], c='glow #fff4d8'); [v.lathe([(.1125, y), (.1125, y + .0125)], c='steel #44474c', mode='paint') for y in (-.05, 0, .05)]


@thing('par_can', cell=.0125, far='half', hang=True)
def par_can(v):
    v.box(-.025, .025, -.05, 0, -.025, .025, STEEL); v.box(-.15, .15, -.0875, -.0625, -.0125, .0125, 'steel #33363b'); v.box(-.0125, .0125, -.07, -.04, -.0125, .0125, STEEL)
    for s in (-1, 1): v.box(s * .1375, s * .15, -.2375, -.0625, -.0125, .0125, 'steel #33363b'); v.cyl(0, -.225, min(s * .1125, s * .1625), max(s * .1125, s * .1625), .02, c=STEEL, ax='x')
    tins(v, -42, 'steel #24262b')


@thing('mirror_round', cell=.0125, far='half', hang=True)
def mirror(v): v.lathe([(.45, 0), (.45, .025)], 0, 0, GOLD, 'z', hole=.4125); v.lathe([(.4625, .0), (.4625, .0125)], 0, 0, DEEP, 'z', hole=.44); v.lathe([(.42, 0), (.42, .0125)], 0, 0, BLACK, 'z'); v.g.lathe([(.4125, 0), (0, 0)], at=(0, -.0135, 0), r=(90, 0, 0), m='chrome', c='#eef2f5', seg=56)


@thing('mic_stand', cell=.0125, far='half')
def mic(v):
    B = 'steel #2c2f34'; v.lathe([(.15, 0), (.15, .0125), (.12, .025)], c=B); v.box(-.0125, .0125, .025, .8, -.0125, .0125, B); v.cyl(0, 0, .7875, .8375, .022, c='plastic #17181a'); v.box(-.006, .006, .8375, 1.4, -.006, .006, CH)
    v.cyl(0, 0, 1.4, 1.4375, .02, c='plastic #17181a'); v.line([(0, 1.43, 0), (0, 1.49, .05)], 'plastic #17181a', w=2); v.ball(0, 1.5125, .07, .032, c='steel #b4b8bd'); v.sdf(lambda x, y, z: np.abs((y - 1.5) * .8 + (z - .06) * .6) < .007, (-.04, 1.46, .02), (.04, 1.56, .12), CD, 'paint')


@thing('towel_flat', cell=.0125, far='half')
def towel(v):
    v.box(-.4, .4, 0, .0125, -.8, .8, bands(lambda x, y, z: np.floor((z + .8) / .16) % 2, 'cloth #f0eadd dye', 'cloth #1f6470')); v.box(-.4, .4, .0125, .025, -.8, -.56, bands(lambda x, y, z: np.floor((z + .8) / .08) % 2, 'cloth #f0eadd dye', 'cloth #1f6470'))
    [v.box(x, x + .0125, 0, .0125, z, z + .025, 'cloth #f0eadd dye') for x in np.arange(-.4, .4, .025) for z in (-.825, .8)]


@thing('telescope', cell=.0125, far='half')
def telescope(v):
    for i in range(3): a = i * tau / 3 + pi / 6; x, z = math.cos(a), math.sin(a); v.line([(.04 * x, 1.2, .04 * z), (.38 * x, .0, .38 * z)], WAL, w=2); v.line([(.37 * x, .05, .37 * z), (.385 * x, .0, .385 * z)], GOLD, w=2); v.line([(.21 * x, .62, .21 * z), (0, .62, 0)], GOLD)
    v.ball(0, .625, 0, .025, c=GOLD); v.lathe([(.0625, 1.1875), (.0625, 1.225), (.025, 1.25), (.025, 1.35)], c=GOLD)
    with v.at(0, 1.4, 0, rx=-12): v.lathe([(.034, -.4375), (.034, -.40)], c=GOLD, ax='z'); v.lathe([(.0225, -.41), (.0225, -.25)], c=DEEP, ax='z'); v.lathe([(.035, -.25), (.035, -.0125)], c=GOLD, ax='z'); v.lathe([(.047, -.0125), (.047, .4125)], c='leather #5c2419', ax='z'); v.lathe([(.05, -.0125), (.05, .0125)], c=GOLD, ax='z'); v.lathe([(.053, .4125), (.053, .5125)], c=GOLD, ax='z'); v.lathe([(.036, .5), (.036, .5125)], c='lacquer #101820', ax='z')


@thing('speaker_tower', far='half')
def speaker(v):
    B = 'plastic #1d1e21'; M = 'steel #34373c'; v.box(-.30, .30, 0, .60, -.30, .30, B, r=.0); v.box(-.275, .275, .025, .575, .275, .30, M, mode='paint'); v.lathe([(.225, .29), (.225, .31)], 0, .30, 'rubber #111214', 'z', mode='paint'); v.box(-.025, .025, .60, 1.35, -.025, .025, 'steel #55595f'); v.box(-.1, .1, 1.325, 1.35, -.1, .1, B)
    for i in range(4):
        with v.at(0, 1.45 + i * .205, 0, rx=9 - i * 6): v.box(-.30, .30, -.0875, .0875, -.2, .2, B); v.box(-.275, .275, -.0625, .0625, .175, .2, M, mode='paint'); v.box(-.025, .025, -.0625, .0625, .175, .2, B, mode='paint')
    v.box(-.05, .05, .50, .55, .29, .31, GOLD, mode='paint')


@thing('champagne_tower', cell=.0125, far='half')
def champagne(v):
    W = 'cloth #f4f2ec'; D = 'cloth #dcd8ce'; n = 22; f = lambda x, z: np.cos(np.arctan2(x, z) * n)
    v.sdf(lambda x, y, z: np.hypot(x, z) <= .56 + (.035 * f(x, z) + .02) * np.clip((.74 - y) / .3, 0, 1), (-.62, 0, -.62), (.62, .7375, .62), lambda i, j, k, x, y, z: ((W, D), np.where((f(x, z) < -.45) & (y < .7), 1, 0))); v.lathe([(.56, .7375), (.56, .75)], c=W)
    import kit
    def glass(x, y, z):
        g = v.g; g.lathe([(0, 0), (.03, 0), (.028, .003), (.0035, .006), (.0035, .06), (.012, .066), (.047, .085), (.05, .11), (.049, .11), (.046, .087), (0, .068)], at=(x, -z, y), m='glass', c=(.95, .97, .97, .10), seg=12, a=60); v.lathe([(.040, y + .082), (.044, y + .094)], x, z, 'soft #e9c25f')
    for L, k in enumerate((5, 4, 3, 2, 1)):
        for i in range(k):
            for j in range(k - i): a = .102; x = (i - (k - 1) / 3) * a + (j - (k - 1) / 3) * a / 2; z = (j - (k - 1) / 3) * a * .866; glass(x, .75 + L * .1125, z)


@thing('dining_table', cell=.0125, far='half')
def dining_table(v):
    A = 'cloth #c4202c'; B = 'cloth #f6f3ec'; C = 'cloth #dd8a8c'; n = 18; q = .05
    def check(i, j, k, x, y, z): a = np.floor(x / q + .5) % 2; b = np.floor(z / q + .5) % 2; return (A, B, C), np.where(a + b == 2, 0, np.where(a + b == 0, 1, 2)).astype(int)
    def skirt(i, j, k, x, y, z): a = np.floor(np.arctan2(x, z) * .70 / q) % 2; b = np.floor((y + .0125) / q) % 2; return (A, B, C), np.where(a + b == 2, 0, np.where(a + b == 0, 1, 2)).astype(int)
    f = lambda x, z: np.cos(np.arctan2(x, z) * n); v.sdf(lambda x, y, z: (np.hypot(x, z) <= .665 + (.025 * f(x, z) + .01) * np.clip((.74 - y) / .2, 0, 1)) & (np.hypot(x, z) > .62), (-.72, .5375, -.72), (.72, .7375, .72), skirt); v.lathe([(.665, .7375), (.665, .75)], c=check)
    v.lathe([(.35, 0), (.35, .025), (.08, .05)], c='steel #2b2d31'); v.cyl(0, 0, .05, .7375, .05, c='steel #2b2d31')
    P = 'porcelain #f3f1ec'
    for a in (0, 120, 240):
        with v.at(ry=a): v.lathe([(.08, .75), (.125, .7625)], 0, .42, P); v.lathe([(.095, .7625), (.095, .77)], 0, .42, 'porcelain #ded9cf', mode='paint'); v.box(-.0625, -.0125, .7625, .7875, .37, .47, 'cloth #7a3b1c', r=.01); v.box(.0125, .0625, .7625, .7875, .39, .45, 'soft #e9b43a' if 0 else 'cloth #e7b13a', r=.01); v.box(.0, .05, .7625, .775, .45, .475, 'leaf #4c8a3a'); [v.box(x, x + .0125, .75, .7625, .34, .5, STEEL) for x in (-.175, .1625)]; v.g.lathe([(0, 0), (.033, 0), (.038, .12), (.036, .12), (.031, .008), (0, .008)], at=(.2, -.30, .75), m='glass', c=(.9, .95, .95, .14), seg=16, a=60); v.lathe([(.026, .7625), (.028, .85)], .2, .30, 'lacquer #6e2413')
    v.lathe([(.03, .75), (.03, .875), (.0135, .925), (.0135, .9625)], .0, 0, 'lacquer #b41a1a'); v.lathe([(.0165, .9625), (.0165, .9875)], c='paint #e8e2d4'); v.lathe([(.031, .7875), (.031, .85)], c='paper #f1e6c8', mode='paint')


@thing('writing_desk', cell=.0125, far='half')
def desk(v):
    v.box(-.7, .7, .7375, .7625, -.3125, .3125, WAL); v.box(-.675, .675, .625, .7375, -.2875, .2875, WAL2)
    for i in range(3): x = -.65 + i * .4375; v.box(x, x + .425, .6375, .725, .2875, .3, 'wood #6b4327'); v.box(x + .15, x + .275, .675, .6875, .3, .3125, GOLD)
    [v.box(s * .6375, s * .6625, 0, .625, z - .0125, z + .0125, GOLD) for s in (-1, 1) for z in (-.2625, .2625)]; table_lamp(v, .45, -.10, .7625, 'porcelain #1d6a63')
    v.box(-.575, -.40, .7625, .8, -.1, .075, 'plastic #1a1b1e'); v.box(-.5875, -.55, .8, .825, -.125, .1, 'plastic #26282c'); v.box(-.525, -.4125, .8, .8125, -.075, -.0375, 'soft #8fd0ff'); [v.box(x, x + .0125, .8, .8125, z, z + .0125, 'plastic #c9ccd0') for x in (-.5125, -.4875, -.4625) for z in (-.0125, .0125, .0375)]
    v.box(-.10, .15, .7625, .775, -.05, .125, 'leather #1f6470'); v.box(-.0875, .1375, .775, .7875, -.0375, .1125, 'paper #f3efe4'); v.box(.18, .1925, .7625, .775, -.05, .1, GOLD)


@thing('oak_barrel', cell=.0125, far='half')
def barrel(v):
    n = 20; f = lambda y: .285 + .085 * (1 - ((y - .475) / .475) ** 2); st = lambda x, z: np.floor((np.arctan2(x, z) / tau + .5) * n).astype(int); W = ('wood #8f5c33', 'wood #9c683c', 'wood #84532d', 'wood #6a4022'); q = np.random.default_rng(3).integers(0, 3, n)
    def staves(i, j, k, x, y, z): a = (np.arctan2(x, z) / tau + .5) * n; e = np.minimum(a % 1, 1 - a % 1) * tau / n * np.hypot(x, z); return W, np.where(e < .0068, 3, q[st(x, z) % n])
    Y = np.linspace(0, .95, 39); v.lathe([(f(y), y) for y in Y], c=staves); v.cyl(0, 0, .925, .96, .262, mode='cut'); v.lathe([(.262, .90), (.262, .925)], c=lambda i, j, k, x, y, z: (W, np.where(np.floor(x / .0125) % 7 == 0, 3, 1)))
    for y in (.0375, .2125, .6875, .8625): v.lathe([(f(y + .025) + .0125, y), (f(y + .025) + .0125, y + .05)], c='steel #4b4e54', hole=f(y + .025) - .02)
    v.cyl(0, .475, .34, .3875, .026, c='wood #d8bd8b', ax='z')
