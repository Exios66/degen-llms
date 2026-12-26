"""Chairs, stools, booths, beds: straight legs, flat seat tops, cushions with a dark seam"""
from vkit import *
CH = 'chrome #aeb5be'; CD = 'chrome #6f767f'; GOLD = 'gold #cda45a'; DEEP = 'gold #94703a'; RUB = 'rubber #1b1c1f'; WAL = 'wood #4e2f1c'; WAL2 = 'wood #5e3a20'; STEEL = 'steel #a9adb2'


def pad(v, x, y0, y1, z0, z1, c, seam=None, r=.02, bulge=0):
    """a cushion lying flat, x to both sides, a seam round its middle"""
    v.box(-x, x, y0, y1, z0, z1, c, r=r)
    if bulge: v.box(-x + .05, x - .05, y1, y1 + bulge, z0 + .05, z1 - .05, c)
    if seam: m = math.floor((y0 + y1) / 2 / v.h + 1e-6) * v.h; v.sdf(lambda X, Y, Z: (np.abs(X) > x - v.h) | (Z < z0 + v.h) | (Z > z1 - v.h), (-x, m, z0), (x, m + v.h * .99, z1), seam, 'paint')


def leg(v, x, z, y1, c, w=.025, foot=None, y0=0):
    for s in ((-1, 1) if x else (1,)):
        v.box(s * x - w / 2, s * x + w / 2, y0, y1, z - w / 2, z + w / 2, c)
        if foot: v.box(s * x - w / 2, s * x + w / 2, y0, y0 + .05, z - w / 2, z + w / 2, foot, mode='paint')


def bucket(v, c, seam, y0, y1, r=.225, z=0, t=.05):
    """a round low back: a piece of a drum, open to the front"""
    a = 1.15
    def f(x, y, Z): d = np.hypot(x, Z - z); q = np.arctan2(x, -(Z - z)); return (d <= r) & (d > r - t) & (np.abs(q) < a - .55 * np.clip((y - y0) / (y1 - y0), 0, 1) ** 3)
    v.sdf(f, (-r, y0, z - r), (r, y1, z + r), bands(lambda x, y, Z: np.where((y > y1 - v.h) | (y < y0 + v.h), 1, 0), c, seam))


def stool(v, h, c, seam):
    v.lathe([(.2125, 0), (.2125, .0125), (.15, .025), (.05, .0375)], c=CH); v.cyl(0, 0, .03, h - .05, .031, c=CH); v.lathe([(.05, h - .0875), (.125, h - .0375)], c=CD)
    v.ring(.15, .0135, 0, .2375, 0, CH); [v.box(-.15, .15, .2375, .25, -.0125, .0125, CH), v.box(-.0125, .0125, .2375, .25, -.15, .15, CH)]
    v.lathe([(.18, h - .0375), (.2125, h - .0125), (.2125, h + .0625), (.1875, h + .0875)], c=c); v.lathe([(.2125, h + .0), (.2125, h + .0125)], c=seam, mode='paint')
    for s in (-1, 1): v.box(s * .0875, s * .1125, h - .05, h - .025, -.20, -.10, CD); v.box(s * .0875, s * .1125, h - .05, h + .15, -.225, -.20, CD)
    bucket(v, c, seam, h + .125, h + .425, .2375)


@thing('casino_stool', cell=.0125, far='half')
def casino_stool(v): stool(v, .625, 'leather #6c1f27 dye', 'leather #431016 dye')


@thing('bar_stool', cell=.0125, far='half')
def bar_stool(v): stool(v, .75, 'leather #4c2f22 dye', 'leather #2f1b13 dye')


@thing('table_chair', cell=.0125, far='half')
def table_chair(v):
    c = 'leather #2c4a4d dye'; d = 'leather #182c2e dye'; h = .6625
    leg(v, .20, .1875, h, WAL, .0375, GOLD); leg(v, .20, -.2, h, WAL, .0375, GOLD)
    for i in range(int(.4625 / .0125) + 1): y = h + i * .0125; z = -.2; [v.box(s * .1813, s * .2187, y, y + .0125, z - .0188, z + .0188, WAL) for s in (-1, 1)]
    v.box(-.22, .22, h - .05, h, -.2, .2, WAL2); v.box(-.2, .2, .2375, .2625, .175, .2, GOLD); [v.box(s * .1875, s * .2125, .2375, .2625, -.2, .2, WAL) for s in (-1, 1)]
    pad(v, .225, h, h + .1, -.1875, .225, c, d, .025)
    with v.at(0, h + .30, -.1875): v.box(-.1813, .1813, -.17, .17, -.03, .035, c, r=.025); v.box(-.19, .19, .15, .1625, -.03, .035, d); [v.box(-.006, .006, -.16, .14, .03, .045, d, mode='paint')]


@thing('dining_chair', cell=.0125, far='half')
def dining_chair(v):
    c = 'cloth #c2b59c dye'; d = 'cloth #8f7a59 dye'; leg(v, .2, .1875, .4125, WAL, .0375); leg(v, .2, -.2, .4125, WAL, .0375); v.box(-.225, .225, .375, .4375, -.2125, .2125, WAL2); pad(v, .2375, .4375, .5375, -.2125, .2375, c, d, .025)
    for i in range(40): y = .4125 + i * .0125; z = -.2; [v.box(s * .1875, s * .225, y, y + .0125, z - .0188, z + .0188, WAL) for s in (-1, 1)]
    with v.at(0, .725, -.2): v.box(-.1875, .1875, -.175, .19, -.03, .04, c, r=.03); [v.box(x - .007, x + .007, y - .007, y + .007, .025, .0475, d) for x in (-.09, 0, .09) for y in (-.08, .06)]
    v.box(-.2125, .2125, .9, .925, -.2188, -.1812, WAL)


@thing('desk_chair', cell=.0125, far='half')
def desk_chair(v):
    c = 'leather #33261f dye'; d = 'leather #1c1410 dye'
    for i in range(5): a = i * tau / 5 + pi / 2; x, z = math.cos(a), math.sin(a); v.line([(.02 * x, .1, .02 * z), (.28 * x, .0875, .28 * z)], CH, w=2); v.ball(.28 * x, .031, .28 * z, .034, c=RUB)
    v.cyl(0, 0, .0875, .425, .028, c=CH); v.box(-.1, .1, .4, .425, -.1, .1, CD); pad(v, .25, .425, .525, -.225, .25, c, d, .035)
    v.box(-.03, .03, .45, .7, -.2625, -.2375, CD)
    with v.at(0, .74, -.225, rx=-7): v.box(-.225, .225, -.2125, .2125, -.035, .035, c, r=.035); [v.box(-.225, .225, y, y + .0125, .02, .04, d, mode='paint') for y in (-.08, .06)]
    for s in (-1, 1): v.box(s * .25, s * .275, .45, .4625, -.025, .025, CD); v.box(s * .275, s * .3, .45, .6625, -.0125, .0125, CH); v.box(s * .2625, s * .3125, .6625, .6875, -.125, .15, d)


@thing('folding_chair', cell=.0125, far='half')
def folding_chair(v):
    c = 'paint #6b7076'; d = 'paint #50545a'
    for s in (-1, 1): v.line([(s * .2, .006, .225), (s * .2, .86, -.2)], d, w=2); v.line([(s * .175, .006, -.2375), (s * .175, .43, .17)], d, w=2)
    v.box(-.1875, .1875, .4375, .4625, -.1875, .2, c, r=.0); v.box(-.1625, .1625, .4625, .475, -.1625, .175, c); v.box(-.1875, .1875, .85, .8750, -.2125, -.1875, d); v.box(-.175, .175, .1375, .1625, -.125, -.1, d)
    for i in range(16): y = .6375 + i * .0125; v.sdf(lambda x, Y, z, b=-.0975 - .425 / .86 * (y - .6375): np.abs(z - (b - .02 * np.cos(x / .1875 * 1.3))) < .0063, (-.1875, y + .001, -.3), (.1875, y + .012, .1), c)


@thing('cafe_chair', cell=.0125, far='half')
def cafe_chair(v):
    c = 'paint #1f4a3c'; d = 'paint #17372d'; leg(v, .1938, .2, .4375, c, .025); leg(v, .1938, -.2, .4375, c, .025)
    v.box(-.2, .2, .4125, .4375, -.2125, .2125, d); [v.box(-.2, .2, .4375, .45, z, z + .0375, c) for z in np.arange(-.2, .2, .05)]
    for i in range(36): y = .4375 + i * .0125; z = -.2; [v.box(s * .1813, s * .2063, y, y + .0125, z - .0125, z + .0125, c) for s in (-1, 1)]
    for y in (.6, .6875, .775): z = -.2; v.box(-.1813, .1813, y, y + .05, z - .006, z + .006, c)
    v.box(-.2063, .2063, .875, .9, -.2125, -.1875, c)


@thing('cafe_stool', cell=.0125, far='half')
def cafe_stool(v):
    c = 'leather #5b3626'; d = 'leather #3a2015'; v.lathe([(.175, .6875), (.1875, .70), (.1875, .75), (.17, .7625)], c=c); v.lathe([(.1875, .7125), (.1875, .725)], c=d, mode='paint'); v.lathe([(.175, .6625), (.175, .6875)], c=CH)
    for x in (-1, 1):
        for z in (-1, 1): v.box(x * .1125, x * .1375, 0, .6625, z * .1125, z * .1375, 'paint #23262b')
    [v.box(a, b, .2375, .2625, c, d, CH) for a, b, c, d in ((-.1125, .1125, .1125, .1375), (-.1125, .1125, -.1375, -.1125), (.1125, .1375, -.1125, .1125), (-.1375, -.1125, -.1125, .1125))]


@thing('recliner', cell=.0125, far='half')
def recliner(v):
    c = 'leather #382a23 dye'; d = 'leather #1f1612 dye'; v.box(-.4125, .4125, .05, .2875, -.375, .3875, c, r=.02); v.box(-.35, .35, 0, .05, -.33, .33, RUB); pad(v, .2625, .275, .4375, -.225, .4, c, d, .03); v.box(-.2625, .2625, .1, .2625, .3875, .425, c, r=.015); v.box(-.2625, .2625, .175, .1875, .41, .43, d, mode='paint')
    with v.at(0, .45, -.24, rx=-15):
        for y0, y1, z in ((-.08, .16, .085), (.1725, .33, .075), (.3425, .4875, .10)): v.box(-.2625, .2625, y0, y1, -.08, z, c, r=.03)
        v.box(-.25, .25, -.06, .47, -.085, .04, d, mode='add')
    for s in (-1, 1): v.box(s * .2625, s * .4125, .275, .5875, -.375, .375, c, r=.03); v.box(s * .2625, s * .4125, .4375, .45, -.375, .375, d, mode='paint'); v.cyl(s * .3375, .25, .575, .6, .046, c=CH); v.cyl(s * .3375, .25, .55, .6125, .034, mode='cut'); v.cyl(s * .3375, .25, .55, .5625, .034, c=RUB)


@thing('velvet_booth', far='half')
def booth(v):
    c = 'velvet #7c2533 dye'; d = 'velvet #561722 dye'; A = math.radians(100)
    ang = lambda x, z: np.arctan2(x, -z); R = lambda x, z: np.hypot(x, z); arc = lambda x, z: np.abs(ang(x, z)) <= A
    ribs = lambda x, y, z: np.where((.5 - np.abs((ang(x, z) * 16 / (2 * A)) % 1 - .5)) * 2 * A / 16 * R(x, z) < .0135, 1, 0)
    v.sdf(lambda x, y, z: arc(x, z) & (R(x, z) > .50) & (R(x, z) < 1.225), (-1.25, 0, -1.25), (1.25, .10, .4), WAL)
    v.sdf(lambda x, y, z: arc(x, z) & (R(x, z) > .46 + .02 * (y > .40)) & (R(x, z) < 1.05), (-1.25, .10, -1.25), (1.25, .45, .4), bands(lambda x, y, z: np.where((y > .325) & (y < .35), 1, 0), c, d))
    v.sdf(lambda x, y, z: arc(x, z) & (R(x, z) > .97 + .08 * (y - .45) / .8) & (R(x, z) < 1.24), (-1.25, .45, -1.25), (1.25, 1.225, .4), lambda i, j, k, x, y, z: ((c, d), np.where(R(x, z) < 1.12, ribs(x, y, z), 0)))
    v.sdf(lambda x, y, z: arc(x, z) & (R(x, z) > 1.03) & (R(x, z) < 1.24), (-1.25, 1.225, -1.25), (1.25, 1.25, .4), WAL2)


def shade(v, y0, y1, r0, r1, x=0, z=0, c='soft #ffe9bf', rim=GOLD):
    """a lamp shade: an even light, thin rims"""
    v.lathe([(r0, y0), (r1, y1)], x, z, c, hole=[(r0 - v.h * 1.6, y0), (r1 - v.h * 1.6, y1)]); [v.lathe([(r + v.h * .3, y), (r + v.h * .3, y + v.h)], x, z, rim, hole=r - v.h * 1.4) for r, y in ((r0, y0), (r1, y1 - v.h))]


def table_lamp(v, x, z, y, c='porcelain #1d6a63', d='porcelain #164f4a'):
    v.lathe([(.075, y), (.075, y + .0125)], x, z, GOLD); v.lathe([(.045, y + .0125), (.085, y + .09), (.09, y + .15), (.06, y + .225), (.03, y + .25)], x, z, c); v.lathe([(.095, y + .1375), (.095, y + .1625)], x, z, d, mode='paint'); v.cyl(x, z, y + .25, y + .325, .014, c=GOLD); shade(v, y + .325, y + .5625, .165, .115, x, z); v.ball(x, y + .42, z, .04, c='glow #ffe2a8')


@thing('sofa_long', far='half')
def sofa_long(v):
    c = 'cloth #263f78 dye'; d = 'cloth #182a54 dye'; v.box(-1.75, 1.75, 0, .10, -.40, .40, WAL); v.box(-1.80, 1.80, .10, .275, -.425, .425, c); v.box(-1.80, 1.80, .175, .20, -.425, .425, d, mode='paint'); v.box(-1.80, 1.80, .275, .85, -.425, -.275, c, r=.03)
    for i in range(4): x = -1.80 + i * .9; v.box(x + .0125, x + .8875, .275, .45, -.275, .45, c, r=.04); v.box(x, x + .9, .275, .425, -.275, .40, d, mode='under'); v.box(x + .0125, x + .8875, .45, .80, -.30, -.15, c, r=.05); v.box(x, x + .9, .45, .775, -.30, -.20, d, mode='under')
    for x, q in ((-.9, 'velvet #c2943f'), (1.35, 'cloth #ece6d8')):
        with v.at(x, .61, -.08, rx=-14): v.ball(0, 0, 0, .19, .17, .075, q, p=3.2)


@thing('nightstand', cell=.0125, far='half')
def nightstand(v):
    v.box(-.275, .275, .125, .525, -.2125, .2, WAL); v.box(-.2875, .2875, .525, .5375, -.225, .225, 'marble #dcd4c6')
    for i in (0, 1): y = .15 + .1875 * i; v.box(-.2625, .2625, y, y + .175, .2, .2125, 'wood #6b4327'); v.box(-.0875, .0875, y + .1, y + .1125, .2125, .2375, GOLD)
    leg(v, .2375, .175, .125, GOLD); leg(v, .2375, -.175, .125, GOLD); table_lamp(v, .10, -.05, .5375); v.box(-.2375, -.1, .5375, .6, .0125, .0875, 'plastic #1a1b1e'); sign(v, .11, .042, 'phone', (-.169, .569, .0885), 0, 'screen')


@thing('bed_king', far='half')
def bed(v):
    H = 'cloth #a5936f'; HD = 'cloth #83734f'; W0 = 'cloth #f4f2ec'; W1 = 'cloth #dedad0'; T = 'velvet #1f6470'; T2 = 'velvet #174c55'; G = 'velvet #c2943f'
    v.box(-1.125, 1.125, 0, 1.375, -1.075, -1.025, WAL)      # head: six padded panels in a frame
    for i in range(6): x = -1.05 + i * .35; v.box(x + .0125, x + .3375, .30, 1.30, -1.025, -.95, H, r=.03); v.box(x, x + .35, .30, 1.30, -1.025, -1.0, HD, mode='under')
    v.box(-1.0, 1.0, .10, .325, -.975, 1.05, H, r=.02); v.box(-1.0, 1.0, .20, .225, -.975, 1.06, HD, mode='paint'); [v.box(s * .85, s * .95, 0, .10, z, z + .1, WAL) for s in (-1, 1) for z in (-.9, .9)]
    v.box(-.975, .975, .325, .55, -.95, 1.025, W0, r=.05); v.box(-1.025, 1.025, .325, .60, -.35, 1.05, W0, r=.06); v.box(-1.025, 1.025, .575, .625, -.45, -.25, W0, r=.02); v.box(-1.04, 1.04, .57, .5999, -.26, -.235, W1, mode='paint')
    for x in np.arange(-.9, 1.0, .15): v.box(x, x + .025, .35, .425, 1.0, 1.06, W1, mode='paint')
    v.box(-1.05, 1.05, .35, .625, .45, .90, T, r=.04); [v.box(-1.06, 1.06, .33, .64, z, z + .025, T2, mode='paint') for z in (.50, .825)]
    for s in (-1, 1):
        for z, y, k, c in ((-.74, .72, -20, W0), (-.60, .68, -32, W0)):
            with v.at(s * .48, y, z, rx=k): v.ball(0, 0, 0, .40, .235, .085, c, p=3.2)
    with v.at(0, .70, -.42, rx=-30): v.ball(0, 0, 0, .27, .15, .075, G, p=3.4)


WHITE = 'paint #f1f0ec'
def lounger(v, up, c, d, red=False):
    """a sunbed: head to the back; up: how steep its back stands"""
    H = .3375; q = v.h; a = math.radians(up); L = .76; z0 = -.225
    for s in (-1, 1):
        v.box(s * .2875, s * .325, H - .025, H + .0125, z0, .95, WHITE); [v.box(s * .2875, s * .325, 0, H - .025, z - .0188, z + .0188, WHITE) for z in (.775, -.425)]; v.box(s * .2875, s * .325, H - .025, H + .0125, -.45, z0, WHITE)
        [v.box(s * .325, s * .35, H, H + .175, z - .0125, z + .0125, WHITE) for z in (.10, -.15)]; v.box(s * .3125, s * .3625, H + .175, H + .2, -.175, .15, WHITE)
    [v.box(-.30, .30, H - .025, H + .0125, z - .0188, z + .0188, WHITE) for z in (.93, z0, .35)]
    stripe = lambda x, y, z: np.where(np.abs(np.abs(x) - .1875) < .0126, 1, 0); v.box(-.2875, .2875, H, H + .0125, z0, .9375, bands(stripe, c, d))
    n = int(L * math.cos(a) / q)      # the back: even steps
    for i in range(n): z = z0 - i * q; y = H + round((i + .5) * q * math.tan(a) / q) * q; y1 = H + round((i + 1.5) * q * math.tan(a) / q) * q; v.box(-.2875, .2875, y, max(y1, y + q) , z - q, z, bands(stripe, c, d)); [v.box(s * .2875, s * .325, y - q, max(y1, y + q), z - q, z, WHITE) for s in (-1, 1)]
    z = z0 - n * q; y = H + n * q * math.tan(a); v.box(-.325, .325, y - q, y + q * 2, z - q * 2, z, WHITE); up > 20 and [v.box(s * .275, s * .3, 0, H + n * q * .6 * math.tan(a), z0 - n * q * .62 - q, z0 - n * q * .62 + q, WHITE) for s in (-1, 1)]
    if red:
        v.box(-.30, .30, H + .0125, H + .0875, z0 + .0125, .9375, c, r=.02); v.box(-.31, .31, H + .0375, H + .05, z0, .95, d, mode='paint'); v.box(-.31, .31, H + .075, H + .0875, .35, .3625, d, mode='paint')
        for i in range(n): z = z0 - i * q; y = H + round((i + .5) * q * math.tan(a) / q) * q; v.box(-.30, .30, y, y + .1, z - q, z, d if i in (0, n // 2, n - 1) else c); [v.box(s * .2875, s * .30, y + .0375, y + .05, z - q, z, d, mode='paint') for s in (-1, 1)]
        for i in range(int(n * .66), int(n * .92)): z = z0 - i * q; y = H + round((i + .5) * q * math.tan(a) / q) * q; v.box(-.2125, .2125, y + .1, y + .1625, z - q, z, 'cloth #f0eadd')


@thing('lounger', cell=.0125, far='half')
def lounger_(v): lounger(v, 34, 'cloth #cbbb9b dye', 'cloth #a8976f dye')


@thing('lounger_flat', cell=.0125, far='half')
def lounger_flat(v): lounger(v, 9, 'cloth #cbbb9b dye', 'cloth #a8976f dye')


@thing('lounger_red', cell=.0125, far='half')
def lounger_red(v): lounger(v, 38, 'cloth #a82329 dye', 'cloth #741419 dye', True)


@thing('daybed_round', far='half')
def daybed(v):
    B = 'cloth #c9b893'; BD = 'cloth #ab9870'; W = 'cloth #f2eee3'; K = grain('bark #5b4530', 'bark #4c3926', 'bark #694f37', ax='x', n=5, w=(4, 2, 2)); R = 'cloth #a5211f'
    v.lathe([(.875, 0), (.925, .10), (.925, .275)], c=K); v.lathe([(.90, .275), (.925, .30), (.925, .40), (.875, .425)], c=W); v.lathe([(.93, .3375), (.93, .3625)], c=R, mode='paint'); v.lathe([(.85, .425), (.85, .45)], c=W)
    def hood(x, y, z): r = np.sqrt(x ** 2 + (y - .325) ** 2 + z ** 2); t = np.degrees(np.arctan2(y - .325, -z)); return (r <= .96) & (r > .905) & (y > .30) & (t < 98) & (t > -5)
    v.sdf(hood, (-.97, .30, -.97), (.97, 1.35, .2), bands(lambda x, y, z: np.where(np.abs((np.degrees(np.arctan2(y - .325, -z)) + 3) % 24 - 12) > 10.4, 1, 0), B, BD)); v.sdf(lambda x, y, z: (np.hypot(x, y - .325) <= .985) & (np.hypot(x, y - .325) > .915), (-1, .30, .125), (1, 1.35, .15), 'steel #c9ccd0')
    for x, k, c in ((-.42, 22, R), (0, 0, 'cloth #1f6470'), (.42, -22, W)):
        with v.at(x, .64, -.52 + abs(x) * .28, ry=k, rx=-24): v.ball(0, 0, 0, .215, .195, .085, c, p=3.4)
