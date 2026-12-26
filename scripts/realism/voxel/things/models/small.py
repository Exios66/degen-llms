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


@thing('gingham_table', cell=.0125, far='half')
def gingham_table(v):
    A = 'cloth #c4202c'; B = 'cloth #f6f3ec'; C = 'cloth #dd8a8c'; n = 18; q = .05
    def check(i, j, k, x, y, z): a = np.floor(x / q + .5) % 2; b = np.floor(z / q + .5) % 2; return (A, B, C), np.where(a + b == 2, 0, np.where(a + b == 0, 1, 2)).astype(int)
    def skirt(i, j, k, x, y, z): a = np.floor(np.arctan2(x, z) * .70 / q) % 2; b = np.floor((y + .0125) / q) % 2; return (A, B, C), np.where(a + b == 2, 0, np.where(a + b == 0, 1, 2)).astype(int)
    f = lambda x, z: np.cos(np.arctan2(x, z) * n); v.sdf(lambda x, y, z: (np.hypot(x, z) <= .665 + (.025 * f(x, z) + .01) * np.clip((.74 - y) / .2, 0, 1)) & (np.hypot(x, z) > .62), (-.72, .5375, -.72), (.72, .7375, .72), skirt); v.lathe([(.665, .7375), (.665, .75)], c=check)
    v.lathe([(.35, 0), (.35, .025), (.08, .05)], c='steel #2b2d31'); v.cyl(0, 0, .05, .7375, .05, c='steel #2b2d31')
    P = 'porcelain #f3f1ec'
    for a in (0, 120, 240):
        with v.at(ry=a): v.lathe([(.08, .75), (.125, .7625)], 0, .42, P); v.lathe([(.095, .7625), (.095, .77)], 0, .42, 'porcelain #ded9cf', mode='paint'); v.box(-.0625, -.0125, .7625, .7875, .37, .47, 'cloth #7a3b1c', r=.01); v.box(.0125, .0625, .7625, .7875, .39, .45, 'cloth #e7b13a', r=.01); v.box(.0, .05, .7625, .775, .45, .475, 'leaf #4c8a3a'); [v.box(x, x + .0125, .75, .7625, .34, .5, STEEL) for x in (-.175, .1625)]; v.g.lathe([(0, 0), (.033, 0), (.038, .12), (.036, .12), (.031, .008), (0, .008)], at=(.2, -.30, .75), m='glass', c=(.9, .95, .95, .14), seg=16, a=60); v.lathe([(.026, .7625), (.028, .85)], .2, .30, 'lacquer #6e2413')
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


@thing('beer_tap', cell=.0125, far='half')
def tap(v):
    for s in (-1, 1): v.cyl(s * .175, 0, 0, .30, .025, c=CH); v.cyl(s * .175, 0, 0, .0125, .0375, c=CD)
    v.box(-.2125, .2125, .275, .325, -.025, .025, CH)
    for x, c in ((-.125, 'lacquer #a01f28'), (0, 'lacquer #1d6a63'), (.125, 'lacquer #202126')): v.box(x - .0125, x + .0125, .2875, .3125, .025, .10, CH); v.box(x - .0125, x + .0125, .225, .2875, .075, .10, CH); v.box(x - .0063, x + .0063, .325, .35, 0, .0125, CH); v.box(x - .0125, x + .0125, .35, .425, -.0063, .0188, c); v.box(x - .025, x + .025, .425, .4875, -.0063, .0188, c); v.box(x - .025, x + .025, .4375, .45, -.0063, .0188, GOLD, mode='paint')


@thing('cocktail_table', cell=.0125, far='half')
def cocktail_table(v):
    W = grain('wood #4e2f1c', 'wood #432716', 'wood #5a3823', ax='x', n=12, w=(5, 3, 2)); v.lathe([(.2, 0), (.2, .0125)], c=GOLD); v.lathe([(.1625, .0125), (.1625, .025)], c=GOLD); v.lathe([(.06, .025), (.035, .05)], c=GOLD); v.cyl(0, 0, .05, .675, .025, c=GOLD); v.lathe([(.035, .675), (.08, .70)], c=GOLD); v.lathe([(.30, .7), (.30, .75)], c=W); v.lathe([(.3062, .7125), (.3062, .725)], c=GOLD, hole=.28)
    v.g.lathe([(0, 0), (.034, 0), (.040, .01), (.042, .05), (.036, .10), (.034, .10), (.040, .05), (.036, .014), (0, .012)], (0, 0, .751), m='glass', c=(1, .80, .55, .25), seg=20, a=70); v.cyl(0, 0, .7625, .8, .0251, c=WAX2); flame(v, 0, .80, 0, .04, .018)


@thing('giant_lamp', cell=.025, far='half')
def giant_lamp(v): v.lathe([(.425, 0), (.425, .05)], c=GOLD); v.lathe([(.30, .05), (.30, .075)], c=GOLD); v.lathe([(.10, .075), (.05, .125)], c=GOLD); v.cyl(0, 0, .1, 2.45, .045, c=GOLD); shade(v, 1.625, 2.55, .61, .44); v.ball(0, 2.0, 0, .12, c='glow #ffe2a8')


@thing('column_ruin', far='half')
def column_ruin(v):
    A = speck('stone #d6c29c', 'stone #ccb78f', 'stone #dfcca8', w=(6, 2, 2)); D = 'stone #a8936c'; n = 16
    flute = lambda a, b, t: np.abs((np.arctan2(a, b) * n / tau) % 1 - .5) > .32
    def shaft(i, j, k, x, y, z): q = flute(x, z, y); c, t = A(i, j, k, x, y, z); return (*c, D), np.where(q, 3, t)
    v.box(-.425, .425, 0, .15, -.425, .425, A); v.lathe([(.425, .15), (.425, .225)], c=A); v.lathe([(.375, .225), (.375, .275)], c=D); v.lathe([(.40, .275), (.36, .35)], c=A)
    top = lambda x, z: 2.05 + .22 * (x * .8 - z * .5) / .3 + .06 * np.sin(x * 23) + .05 * np.sin(z * 31 + 1); v.sdf(lambda x, y, z: (np.hypot(x, z) <= .30 - .02 * (y - .35) - .0251 * flute(x, z, y)) & (y < top(x, z)), (-.31, .35, -.31), (.31, 2.45, .31), shaft)
    with v.at(.78, .30, .28, ry=-38): v.sdf(lambda x, y, z: (np.hypot(x, y) <= .30 - .0251 * flute(x, y, z)) & (np.abs(z) < .25), (-.31, -.31, -.26), (.31, .31, .26), lambda i, j, k, x, y, z: ((*A(i, j, k, x, y, z)[0], D), np.where(flute(x, y, z) & (np.abs(z) < .22), 3, A(i, j, k, x, y, z)[1])))
    r = np.random.default_rng(8); [v.box(a, a + s, 0, s * .6, b, b + s, A) for a, b, s in ((-.70, .45, .15), (-.45, .60, .10), (.30, .65, .125), (.55, .70, .075), (-.65, .20, .10))]


@thing('dining_table', cell=.0125, far='half')
def dining_table(v):
    """white cloth, laid for four, a candle in the middle"""
    W = 'cloth #f4f2ec'; D = 'cloth #dcd8ce'; P = 'porcelain #f3f1ec'; n = 14; f = lambda x, z: np.cos(np.arctan2(x, z) * n)
    v.sdf(lambda x, y, z: (np.hypot(x, z) <= .61 + (.04 * f(x, z) + .04) * np.clip((.75 - y) / .45, 0, 1)) & (np.hypot(x, z) > .55), (-.7, .2625, -.7), (.7, .7375, .7), lambda i, j, k, x, y, z: ((W, D), np.where((f(x, z) < -.45) & (y < .7), 1, 0))); v.lathe([(.61, .7375), (.61, .75)], c=W)
    v.lathe([(.28, 0), (.28, .025), (.06, .05)], c=WAL); v.cyl(0, 0, .05, .7375, .045, c=WAL); G = v.g
    G.lathe([(0, 0), (.034, 0), (.040, .01), (.042, .05), (.036, .10), (.034, .10), (.040, .05), (.036, .014), (0, .012)], (0, 0, .751), m='glass', c=(1, .80, .55, .25), seg=20, a=70); v.cyl(0, 0, .7625, .8, .0251, c=WAX2); flame(v, 0, .80, 0, .04, .018)
    for a in range(4):
        with v.at(ry=a * 90):
            v.lathe([(.09, .75), (.1375, .7625)], 0, .42, P); v.lathe([(.1375, .7625), (.1375, .7750)], 0, .42, P, hole=.115); v.lathe([(.075, .7625), (.075, .775)], 0, .42, 'porcelain #e6e2d8'); v.box(-.0375, .0375, .775, .8125, .40, .45, 'cloth #1f6470'); v.box(-.05, .05, .7875, .8, .41, .44, GOLD, mode='paint')
            for x in (-.1875, -.1625, .1625, .1875): v.box(x - .006, x + .006, .75, .7625, .35, .4875, STEEL)
        q = math.radians(a * 90); x, z = .15 * math.cos(q) + .27 * math.sin(q), -.15 * math.sin(q) + .27 * math.cos(q)
        G.lathe([(0, 0), (.032, 0), (.030, .003), (.004, .007), (.004, .085), (.018, .095), (.038, .125), (.040, .155), (.033, .20), (.032, .20), (.0385, .155), (.036, .126), (0, .097)], (x, -z, .751), m='glass', c=(.94, .97, .97, .12), seg=16, a=60)


@thing('candle_table', cell=.0125, far='half')
def candle_table(v):
    v.lathe([(.25, 0), (.25, .0125)], c=BRZ); v.lathe([(.20, .0125), (.10, .0375), (.05, .0625)], c=BRZ); v.cyl(0, 0, .05, .35, .045, c=BRZ); v.lathe([(.05, .325), (.10, .3875)], c=BRZ); v.lathe([(.45, .3875), (.45, .4375)], c='lacquer #17181b'); v.lathe([(.4625, .4), (.4625, .4125)], c=GOLD, hole=.44)
    v.g.lathe([(0, 0), (.07, 0), (.09, .006), (.17, .05), (.205, .10), (.201, .102), (.165, .055), (.085, .013), (0, .010)], (.0625, -.0375, .4385), m='glass', c=(.75, .86, .92, .14), seg=40, a=60)
    for x, z, h, a in ((0, -.0125, .0875, 'soft #cf9b5e'), (.1125, .0, .1375, 'soft #bd7434')): v.cyl(x, z + .0375, .45, .45 + h, .045, c=a); v.box(x - .003, x + .003, .45 + h, .4625 + h, z + .0345, z + .0405, 'plastic #17110c'); flame(v, x, .4562 + h, z + .0375, .055, .024)


@thing('hurricane_trio', cell=.0125, far='half')
def hurricane(v):
    v.lathe([(.30, 0), (.30, .0125)], c=BRZ); v.lathe([(.30, .0125), (.30, .025)], c=GOLD, hole=.28)
    for x, z, r, h, c in ((-.1, -.07, .095, .58, .30), (.13, -.06, .082, .42, .20), (.02, .14, .076, .30, .125)):
        v.g.lathe([(0, .013), (r, .013), (r, h), (r - .003, h), (r - .003, .018), (0, .018)], (x, -z, 0), m='glass', c=(.95, .97, .96, .07), seg=30, a=40); y = .0125
        v.lathe([(.0375, y), (.0375, y + c)], x, z, bands(lambda X, Y, Z: np.digitize(Y - y, (c * .45, c * .75)), 'porcelain #c99a63', 'soft #c8955a', 'soft #eab877')); v.box(x - .003, x + .003, y + c, y + c + .0125, z - .003, z + .003, 'plastic #17110c'); flame(v, x, y + c + .006, z, .055, .024)


@thing('spot_light', cell=.0125, far='half', hang=True)
def spot_light(v):
    B = 'plastic #202226'; S = 'steel #4a4d53'; v.box(-.05, .05, -.0625, 0, -.025, .025, S); v.box(-.1625, .1625, -.1875, -.0625, -.125, .125, B); v.box(-.075, .075, -.15, -.10, .1, .125, 'soft #5aa7dc', mode='paint'); v.box(-.1625, .1625, -.1875, -.175, -.125, .125, S, mode='paint')
    for s in (-1, 1): v.box(s * .15, s * .2, -.475, -.1625, -.0625, .0625, B); v.cyl(0, -.4, min(s * .15, s * .2125), max(s * .15, s * .2125), .0375, c=S, ax='x')
    with v.at(0, -.40, 0, rx=-28): v.lathe([(.125, -.10), (.125, .0875), (.09, .1625)], c=B); [v.lathe([(.125, y), (.125, y + .0125)], c=S, mode='paint') for y in (-.0375, 0, .0375, .075)]; v.lathe([(.13, -.175), (.13, -.10)], c=S); v.lathe([(.105, -.1876), (.105, -.15)], c='glow #fff0d2')


def painting(i):
    @thing(f'painting_{i}', cell=.0125, far='half', hang=True)
    def f(v):
        v.box(-.45, .45, -.6, .6, 0, .0125, BLACK); [v.box(a, b, c, d, 0, .0375, 'gold #b8965e') for a, b, c, d in ((-.45, .45, .5375, .6), (-.45, .45, -.6, -.5375), (-.45, -.3875, -.6, .6), (.3875, .45, -.6, .6))]; v.box(-.4, .4, -.55, .55, .0125, .025, DEEP); [v.box(a, b, c, d, .0375, .05, GOLD) for a, b, c, d in ((-.45, .45, .5875, .6), (-.45, .45, -.6, -.5875), (-.45, -.4375, -.6, .6), (.4375, .45, -.6, .6))]; sign(v, .775, 1.075, f'painting{i}', (0, 0, .0265), m='print')
for i in (1, 2, 3): painting(i)


@thing('cafe_table', cell=.0125, far='half')
def cafe_table(v): v.lathe([(.35, .7125), (.35, .75)], c='steel #bfc3c7'); v.lathe([(.35, .725), (.35, .7375)], c='steel #8f9398', mode='paint'); v.box(-.025, .025, .0375, .7125, -.025, .025, 'steel #2b2d31'); [v.box(a, b, 0, .0375, c, d, 'steel #2b2d31') for a, b, c, d in ((-.275, .275, -.025, .025), (-.025, .025, -.275, .275))]; v.box(-.1, .1, .6875, .7125, -.1, .1, 'steel #2b2d31')


@thing('host_podium', cell=.0125, far='half')
def host_podium(v):
    W = grain('wood #5a3420', 'wood #4e2c1a', 'wood #683f28', ax='y', n=12, w=(5, 3, 2)); D = 'wood #3a2115'; q = .0125
    v.box(-.275, .275, 0, .0375, -.2125, .2125, W); v.box(-.2625, .2625, .0375, .05, -.20, .20, GOLD); v.box(-.2375, .2375, .05, .9875, -.175, .175, W)
    v.box(-.175, .175, .15, .85, .175, .1875, D); v.box(-.1625, .1625, .1625, .8375, .175, .1875, W); v.box(-.25, .25, .9875, 1.0, -.1875, .1875, GOLD)
    for i in range(30): z = .1875 - i * q; v.box(-.25, .25, 1.0, 1.0125 + q * (i // 3), z - q, z, D)      # the sloping desk
    v.box(-.25, .25, 1.0125, 1.0375, .1875, .2, D)
    [v.box(s * .0125, s * .1875, 1.0125 + q * (i // 3), 1.025 + q * (i // 3), .1875 - (i + 1) * q, .1875 - i * q, 'paper #f6f3ea') for i in range(4, 25) for s in (-1, 1)]
    [v.box(s * .0375, s * .1625, 1.0125 + q * (i // 3), 1.025 + q * (i // 3), .1875 - (i + 1) * q, .1875 - i * q, 'paper #9a958a', mode='paint') for i in range(7, 23, 3) for s in (-1, 1)]
    v.box(-.0375, .0375, 1.1125, 1.15, -.1875, -.1625, GOLD); v.box(-q / 2, q / 2, 1.15, 1.3625, -.1875, -.175, GOLD); v.box(-q / 2, q / 2, 1.35, 1.3625, -.1875, -.0375, GOLD); v.box(-.075, .075, 1.3375, 1.375, -.0625, -.025, 'lacquer #1d6a63'); v.box(-.0625, .0625, 1.325, 1.3375, -.0625, -.025, 'glow #ffe2a8')
