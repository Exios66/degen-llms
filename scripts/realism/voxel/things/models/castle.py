"""What belongs to the white castle: its towers under coloured cones, torches, banners on poles, and everything a courtyard needs: a well, tents, a throne, suits of armour, stocks, targets, a catapult, hay, casks, a feast, a stable, a dragon and an arm with a sword in the moat."""
import sys
from vkit import *

CHALK = ('stone #f5f0e4', 'stone #ebe4d5', 'stone #fbf8f0', 'stone #d6ccb8'); TRIM = 'stone #fdfaf2'; GREY = speck('stone #9b958c', 'stone #8d877e', 'stone #a9a399', w=(3, 2, 2)); OAK = grain('wood #5c3a20', 'wood #6a4527', 'wood #4e301a', ax='x', n=12, thick=2, w=(4, 3, 2)); OAKY = grain('wood #5c3a20', 'wood #6a4527', 'wood #4e301a', ax='y', n=12, thick=2, w=(4, 3, 2)); IRON = 'steel #4a4c52'; GILT = 'gold #e6b856'; BULB = 'glow #ffe2a4'; LIT = 'soft #ffc877'; HAY = speck('cloth #d9b45a', 'cloth #c9a148', 'cloth #e6c674', w=(3, 2, 2)); STEEL = 'chrome #b9c0c8'; ROOFS = dict(red=('lacquer #c4202b', 'lacquer #ab1a24', 'lacquer #d73a42'), blue=('lacquer #2553bd', 'lacquer #1d459f', 'lacquer #3a6ad0'), gold=('gold #e2ac3c', 'gold #cf982c', 'gold #f0c058'))
RED, BLUE, VIOLET, CREAM = 'velvet #b3202c', 'velvet #2350b0', 'velvet #6a35a0', 'cloth #f4ead2'


def ashlar(c=.40, w=.60):
    """courses of white blocks round a tower or along a wall"""
    def f(i, j, k, x, y, z):
        n = np.floor(y / c).astype(int); a = np.arctan2(x, z) * np.maximum(np.hypot(x, z), .3) + (n % 2) * w / 2; u = np.floor(a / w).astype(int); return CHALK, np.where(np.mod(y, c) < .03, 3, np.searchsorted([.5, .8], hash3(u, n, 0, 5)))
    return f


def tiles(name, c=.15, n=22):
    """a roof of rounded tiles laid in rings"""
    def f(i, j, k, x, y, z): r = np.floor(y / c).astype(int); a = np.arctan2(x, z) / tau * n + (r % 2) * .5; u = np.floor(a).astype(int); return ROOFS[name], np.where(np.mod(y, c) < .03, 1, np.where(hash3(u, r, 0, 9) > .72, 2, 0))
    return f


def merlons(v, r0, r1, y, n=9, h=.40, c=TRIM):
    """battlements round a tower: high teeth with pointed gaps between them"""
    v.sdf(lambda x, y_, z: (np.hypot(x, z) < r1) & (np.hypot(x, z) > r0) & (y_ < y + .12), (-r1, y, -r1), (r1, y + .12, r1), c)
    def teeth(x, y_, z): t = np.abs(np.mod(np.arctan2(x, z) / tau * n, 1) - .5) * 2; q = (y_ - y - .12) / h; return (np.hypot(x, z) < r1) & (np.hypot(x, z) > r0) & (t < .66 - .16 * np.clip(q, 0, 1)) 
    v.sdf(teeth, (-r1, y + .12, -r1), (r1, y + .12 + h, r1), c)


def lancet(v, r, y, a, h=.62, w=.17, lit=True, frame=True):
    """a narrow pointed window with a light behind it"""
    s, c = math.sin(math.radians(a)), math.cos(math.radians(a)); at_ = lambda x, z: (x * c - z * s, x * s + z * c); inside = lambda g: (lambda x, y_, z: (lambda u, d: (d > 0) & (np.abs(u) < (w / 2 + g) * np.clip((y + h + g - y_) / (h * .42), 0, 1) ** .6) & (y_ > y - g))(*at_(x, z)))
    q = (-r - .1, y - .1, -r - .1), (r + .1, y + h + .2, r + .1)
    if frame: v.sdf(lambda x, y_, z: inside(.055)(x, y_, z) & (np.hypot(x, z) < r + .03) & (np.hypot(x, z) > r - .10), *q, TRIM)
    v.sdf(lambda x, y_, z: inside(0)(x, y_, z) & (np.hypot(x, z) > r - .06), *q, None, 'cut'); v.sdf(lambda x, y_, z: inside(0.02)(x, y_, z) & (np.hypot(x, z) < r - .05) & (np.hypot(x, z) > r - .11), *q, LIT if lit else 'paint #22283a', 'paint')


def cone(v, y, r, h, name, bulbs=8, flag=RED, eave=.10):
    """a witch's hat of tiles, a gilt edge, bulbs up its ribs, a ball and a pennant"""
    R = lambda q: r * (1 - q) + eave * np.clip(1 - q * 5, 0, 1) ** 2; v.sdf(lambda x, y_, z: np.hypot(x, z) < R((y_ - y) / h), (-r - eave, y, -r - eave), (r + eave, y + h, r + eave), tiles(name)); v.sdf(lambda x, y_, z: np.abs(np.hypot(x, z) - (r + eave - .03)) < .03, (-r - eave, y, -r - eave), (r + eave, y + .05, r + eave), GILT)
    for k in range(bulbs):
        a = tau * (k + .5) / bulbs
        for q in np.arange(.06, .90, .34 / h): d = R(q) + .012; x, z = d * math.sin(a), d * math.cos(a); x, z = round(x / .025) * .025, round(z / .025) * .025; j = round((y + q * h) / .025) * .025; v.box(x - .0125, x + .0125, j, j + .025, z - .0125, z + .0125, BULB)
    top = y + h; v.box(-.025, .025, top - .10, top + .75, -.025, .025, GILT); v.ball(0, top + .02, 0, .09, .09, .09, GILT); v.ball(0, top + .22, 0, .05, .05, .05, GILT)
    if flag:
        for i in range(18): x = .025 + .025 * i; w = .14 * (1 - i / 18); q = .03 * math.sin(i * .7); v.box(x, x + .025, top + .56 + q - w, top + .56 + q + w, -.0125, .0125, flag)


def tower(roof='red', r=.80, h=5.2, high=2.7, head=1.0, flag=RED, open_=False, slits=(-40, 40), levels=(1.5, 3.4), foot=.10):
    """a slim round tower: splayed foot, courses of white stone, a head that swells on pointed corbels, windows, a cone or battlements"""
    def draw(v):
        if getattr(v, 'lean', False): return plain(v)
        v.lathe([(r + foot, 0), (r + foot, .30), (r + foot * .3, .55), (r, .60)], c=GREY); v.lathe([(r, .60), (r, h)], c=ashlar()); [v.lathe([(r + .04, y), (r + .04, y + .075)], c=TRIM) for y in (.60, h - .10)]; n = 10; R = r + .22; k = .42
        def corbel(x, y, z): t = np.abs(np.mod(np.arctan2(x, z) / tau * n, 1) - .5) * 2; q = np.clip((y - h) / k, 0, 1); return np.hypot(x, z) < r + (R - r) * np.where(t > 1 - q ** .55 * 1.02, 1, .15 * q)
        v.sdf(corbel, (-R, h, -R), (R, h + k, R), TRIM); v.lathe([(R, h + k), (R, h + k + head)], c=ashlar(.30, .45)); v.lathe([(R + .04, h + k), (R + .04, h + k + .075)], c=TRIM); [lancet(v, r, y, a) for y in levels for a in slits]; [lancet(v, R, h + k + .26, a, .46, .15) for a in (0, 72, -72, 144, -144)]; t = h + k + head
        if open_: v.lathe([(R + .06, t), (R + .06, t + .10)], c=TRIM); merlons(v, R - .14, R + .06, t + .10); v.lathe([(R - .13, t), (R - .13, t + .08)], c=GREY); v.box(-.025, .025, t, t + 1.5, -.025, .025, GILT); [v.box(.025 + .025 * i, .05 + .025 * i, t + 1.02 + .03 * math.sin(i * .5), t + 1.44 + .03 * math.sin(i * .5), -.0125, .0125, flag) for i in range(26)]
        else: v.lathe([(R + .05, t), (R + .05, t + .075)], c=TRIM); cone(v, t + .075, R, high, roof, flag=flag)
    def plain(v):      # from afar and on phones: one tone for the walls, no tiles, no bulbs
        R = r + .22; k = h + .42; t = k + head; W, C = CHALK[0], ROOFS[roof][0]; v.lathe([(r + foot, 0), (r + foot, .40)], c='stone #9b958c'); v.lathe([(r, .40), (r, h), (R, k), (R, t)], c=W); v.lathe([(R + .05, t), (R + .05, t + .10)], c=TRIM)
        for y in levels: [v.box(-.10 + d, .10 + d, y, y + .5, r - .3, r + .05, LIT) for d in ((-r * .6, r * .6) if len(slits) > 1 else (0,))]
        v.box(-.10, .10, k + .3, k + .7, R - .3, R + .05, LIT)
        if open_: merlons(v, R - .20, R + .06, t + .10, 6)
        else: v.lathe([(R + .10, t + .10), (R * .52, t + high * .45), (.05, t + high)], c=C); v.box(-.05, .05, t + high - .1, t + high + .7, -.05, .05, GILT); v.box(.05, .40, t + high + .4, t + high + .7, -.05, .05, flag)
    return draw


for name_, k_ in dict(castle_red=dict(roof='red', r=.80, h=4.6, high=2.8), castle_blue=dict(roof='blue', r=.65, h=5.4, high=2.6, flag=BLUE), castle_gold=dict(roof='gold', r=.48, h=6.3, high=2.7, head=.8, levels=(1.6, 3.4, 5.0)), castle_slim=dict(roof='red', r=.42, h=4.2, high=2.2, head=.7), castle_open=dict(open_=True, r=1.10, h=4.4, head=.9, flag=BLUE, slits=(-50, 0, 50))).items(): thing(name_, cell=.025, far='half', lean=4, third=1)(tower(**k_))


@thing('castle_torch', cell=.0125, far='half', third=1)
def torch(v):
    """an iron basket on a post, a flame in it"""
    v.lathe([(.16, 0), (.16, .05), (.07, .10), (.04, .14)], c=IRON); v.box(-.025, .025, .10, 1.35, -.025, .025, OAKY); [v.box(-.0375, .0375, y, y + .05, -.0375, .0375, IRON) for y in (.55, 1.05)]; v.lathe([(.05, 1.30), (.09, 1.38), (.15, 1.56), (.15, 1.60)], c=IRON, hole=0); v.lathe([(.11, 1.52), (.125, 1.61)], c=None, mode='cut'); v.lathe([(.11, 1.50), (.11, 1.54)], c=speck('glow #ff7a22', 'matt #2a1a12', 'soft #c8401a', w=(2, 2, 1)))
    for k in range(6): a = tau * k / 6; v.box(*sorted((.14 * math.sin(a) - .0125, .14 * math.sin(a) + .0125)), 1.55, 1.68, *sorted((.14 * math.cos(a) - .0125, .14 * math.cos(a) + .0125)), IRON)
    import kit; kit.flames(v.g, (0, 0, 1.56), .42, .26, 3, 0)


@thing('well_stone', cell=.025, far='half')
def well(v):
    """a wishing well: a ring of stones, two posts, a tiled roof, a bucket on its rope"""
    v.lathe([(.82, 0), (.82, .10)], c=GREY); v.lathe([(.72, .10), (.72, .72)], c=lambda i, j, k, x, y, z: (('stone #b5ada0', 'stone #a59c8e', 'stone #c4bcaf', 'stone #7e766a'), np.where((np.mod(y - .10, .155) < .026) | (np.mod(np.arctan2(x, z) / tau * 14 + np.floor((y - .1) / .155) % 2 * .5, 1) < .06), 3, np.searchsorted([.45, .8], hash3(np.floor(np.arctan2(x, z) / tau * 14 + np.floor((y - .1) / .155) % 2 * .5).astype(int), np.floor((y - .1) / .155).astype(int), 0, 3))))); v.lathe([(.78, .72), (.78, .80)], c=TRIM); v.cyl(0, 0, .25, .9, .52, mode='cut'); v.cyl(0, 0, .25, .55, .52, c='lacquer #0f5f86')
    for s in (-1, 1): v.box(s * .60, s * .70, .80, 2.0, -.05, .05, OAKY); v.box(s * .58, s * .72, .80, .90, -.075, .075, IRON)
    v.box(-.70, .70, 1.62, 1.72, -.05, .05, OAK); v.box(-.0125, .0125, 1.15, 1.62, -.0125, .0125, 'cloth #c8ab78'); v.lathe([(.10, .95), (.13, 1.17)], c=OAKY); v.lathe([(.12, .98), (.12, 1.0)], c=IRON); v.lathe([(.135, 1.13), (.135, 1.15)], c=IRON); v.box(.72, .80, 1.64, 1.70, -.03, .03, IRON); v.box(.78, .80, 1.45, 1.70, -.03, .03, IRON)
    for i in range(20): y = 1.95 + i * .025; a = .80 * (1 - i / 21); v.box(-.88, .88, y, y + .05, -a, a, speck('lacquer #b3242c', 'lacquer #9c1c24', 'lacquer #c43840', w=(3, 2, 2)) if (i // 4) % 2 else 'lacquer #a51f27')
    v.box(-.90, .90, 2.42, 2.50, -.06, .06, GILT); [v.box(s * .86, s * .90, 1.95, 2.0, -.80, .80, TRIM) for s in (-1, 1)]


@thing('hay_bales', cell=.025, far='half')
def hay(v):
    for x, y, z, w in ((-.48, 0, 0, .45), (.48, 0, .03, .45), (0, .45, 0, .45)):
        v.box(x - w, x + w, y, y + .44, z - .27, z + .27, HAY, r=.03)
        for s in (-.22, .22): v.box(x + s - .0125, x + s + .0125, y, y + .4625, z - .2875, z + .2875, 'cloth #8a5a2a')


@thing('stocks', cell=.025, far='half')
def stocks(v):
    """boards with holes for a neck and two wrists"""
    v.box(-.80, .80, 0, .10, -.40, .40, OAK)
    for s in (-1, 1): v.box(s * .62, s * .74, .10, 1.75, -.06, .06, OAKY); v.box(s * .60, s * .76, 1.75, 1.80, -.08, .08, IRON)
    v.box(-.62, .62, 1.05, 1.60, -.04, .04, OAK); v.box(-.62, .62, 1.3125, 1.325, -.05, .05, 'wood #2c190c'); [v.box(s * .56, s * .60, 1.05, 1.60, -.05, .05, IRON) for s in (-1, 1)]
    for x, r in ((0, .125), (-.36, .065), (.36, .065)): v.sdf(lambda X, Y, Z, x=x, r=r: np.hypot(X - x, Y - 1.3125) < r, (x - r, 1.3125 - r, -.1), (x + r, 1.3125 + r, .1), None, 'cut')
    v.box(-.30, .30, .10, .45, -.35, -.10, OAK)


@thing('archery_butt', cell=.025, far='half')
def butt(v):
    """a round target of straw on three legs, two arrows in it"""
    for s in (-1, 1): v.tube([(s * .55, 0, .15), (s * .12, 1.75, -.12)], .035, OAKY)
    v.tube([(0, 0, -.65), (0, 1.6, -.14)], .035, OAKY); v.box(-.45, .45, .42, .47, 0, .06, OAK); cy = 1.08
    v.sdf(lambda x, y, z: np.hypot(x, y - cy) < .60, (-.62, .45, -.08), (.62, 1.70, .10), HAY); R = ((.55, 'paint #f4efe2'), (.44, 'paint #22242c'), (.33, 'paint #2350b0'), (.22, 'paint #c4202b'), (.11, 'paint #f0c23a'))
    for r, c in R: v.sdf(lambda x, y, z, r=r: np.hypot(x, y - cy) < r, (-r, cy - r, .075), (r, cy + r, .10), c, 'paint')
    for x, y in ((.05, 1.12), (-.20, .95)): v.box(x - .0125, x + .0125, y - .0125, y + .0125, .10, .55, 'wood #c49a5c'); v.box(x - .04, x + .04, y - .0125, y + .0125, .45, .55, 'paint #c4202b')


def tent(c):
    """a round pavilion with stripes, a scalloped hem, open to the south; shelves inside"""
    def draw(v):
        S = bands(lambda x, y, z: np.floor(np.arctan2(x, z) / tau * 24) % 2, c, CREAM); r = 1.45
        v.sdf(lambda x, y, z: (np.hypot(x, z) < r) & (np.hypot(x, z) > r - .05) & ~((np.abs(x) < .72) & (z > 0)), (-r, 0, -r), (r, 1.95, r), S)
        v.sdf(lambda x, y, z: (np.hypot(x, z) < (r + .12) * np.clip(1 - (y - 1.95) / 1.55, 0, 1) ** 1.25) & (np.hypot(x, z) > (r + .12) * np.clip(1 - (y - 1.88) / 1.55, 0, 1) ** 1.25 - .10), (-1.6, 1.95, -1.6), (1.6, 3.5, 1.6), S)
        v.sdf(lambda x, y, z: (np.abs(np.hypot(x, z) - r - .09) < .03) & (y > 1.72 + .10 * (np.abs(np.mod(np.arctan2(x, z) / tau * 24, 1) - .5) * 2) ** 2), (-1.6, 1.70, -1.6), (1.6, 1.98, 1.6), S); v.sdf(lambda x, y, z: np.abs(np.hypot(x, z) - r - .10) < .035, (-1.6, 1.95, -1.6), (1.6, 2.0, 1.6), GILT)
        v.cyl(0, 0, 0, 3.75, .04, c=OAKY); v.ball(0, 3.55, 0, .08, .08, .08, GILT); [v.box(.025 + .025 * i, .05 + .025 * i, 3.58 + .02 * math.sin(i * .6) - .09 * (1 - i / 16), 3.62 + .02 * math.sin(i * .6) + .09 * (1 - i / 16), -.0125, .0125, c) for i in range(16)]
        for s in (-1, 1): v.tube([(s * .72, 1.9, 1.22), (s * .86, 1.1, 1.17), (s * .74, 0, 1.22)], .06, c); v.box(s * .78, s * .92, 1.05, 1.12, 1.10, 1.28, GILT)
        v.box(-.72, .72, .70, .78, .55, .95, OAK); v.box(-.68, .68, 0, .70, .60, .90, c); v.box(-.68, .68, .55, .60, .895, .925, GILT)
        for i, k in enumerate((RED, GILT, BLUE, STEEL)): x = -.50 + i * .33; v.poly([(x - .12, 1.08), (x + .12, 1.08), (x + .12, .93), (x, .79), (x - .12, .93)], .72, .76, k); v.box(x - .015, x + .015, .82, 1.06, .755, .78, CREAM)
        v.box(-1.0, 1.0, 1.35, 1.40, -1.15, -.90, OAK); [v.ball(-.8 + .32 * i, 1.50, -1.0, .10, .10, .10, (GILT, STEEL, 'porcelain #a8d8f0', RED, BLUE, STEEL)[i]) for i in range(6)]
    return draw


thing('tent_red', cell=.025, far='half')(tent(RED)); thing('tent_blue', cell=.025, far='half')(tent(BLUE))


@thing('armour_suit', cell=.0125, far='half', third=1)
def armour(v):
    """an empty suit of plate on a plinth, a halberd in its hand"""
    v.box(-.35, .35, 0, .12, -.30, .30, GREY); v.box(-.33, .33, .12, .15, -.28, .28, GILT); S, D = STEEL, 'steel #7c828c'; y0 = .15
    for s in (-1, 1): v.box(s * .05, s * .17, y0, y0 + .09, -.09, .19, S, r=.03); v.lathe([(.065, y0 + .05), (.085, .45), (.07, .62), (.095, .72), (.115, 1.0)], s * .11, 0, S); v.ball(s * .11, .66, .02, .085, .07, .085, D)
    v.lathe([(.22, .92), (.19, 1.08), (.165, 1.14), (.23, 1.42), (.18, 1.56), (.09, 1.62)], c=S, sq=2.6); v.sdf(lambda x, y, z: np.abs(z) > .15, (-.3, .9, -.3), (.3, 1.6, .3), None, 'cut') ; [v.lathe([(.235, y), (.225, y + .0125)], c=D, sq=2.6) for y in (.94, 1.0, 1.06)]; v.box(-.0125, .0125, 1.14, 1.55, .14, .165, D)
    v.lathe([(.10, 1.60), (.10, 1.64)], c=GILT); v.ball(0, 1.75, 0, .115, .145, .125, S); v.box(-.09, .09, 1.755, 1.7725, .08, .14, 'matt #0c0d10'); v.poly([(-.10, 1.70), (.10, 1.70), (.03, 1.60), (-.03, 1.60)], .06, .135, S); v.box(-.0125, .0125, 1.70, 1.90, .10, .1375, GILT)
    for i in range(14): t = i / 13; v.ball(0, 1.92 + .14 * math.sin(t * 2.6), .06 - .26 * t, .035, .06, .035, 'velvet #c4202b')
    for s in (-1, 1): v.ball(s * .27, 1.47, 0, .10, .09, .11, S); v.tube([(s * .29, 1.42, 0), (s * .33, 1.18, .02), (s * .32, 1.0, .12)], (.06, .05, .045), S, n=16); v.ball(s * .33, 1.18, .02, .065, .06, .065, D); v.ball(s * .32, .98, .14, .055, .055, .06, D)
    v.box(.305, .335, y0, 2.25, .125, .155, OAKY); v.poly([(.335, 1.86), (.50, 1.80), (.52, 2.10), (.335, 2.02)], .13, .15, S); v.poly([(.29, 2.25), (.35, 2.25), (.32, 2.48)], .13, .15, S); v.poly([(.305, 1.90), (.305, 2.0), (.18, 1.95)], .13, .15, S)


@thing('throne_royal', cell=.025, far='half')
def throne(v):
    """a high seat of gilt wood and red velvet with a crown over its back"""
    v.box(-.48, .48, 0, .10, -.42, .48, GILT); [v.box(s * .36, s * .48, .10, .42, z - .06, z + .06, GILT) for s in (-1, 1) for z in (-.34, .36)]; v.box(-.48, .48, .40, .50, -.42, .44, GILT); v.box(-.36, .36, .50, .60, -.30, .42, RED, r=.03); v.box(-.48, .48, .50, 1.95, -.42, -.30, GILT); v.box(-.36, .36, .62, 1.80, -.30, -.25, RED, r=.03)
    [v.box(x - .02, x + .02, y - .02, y + .02, -.25, -.225, GILT) for x in (-.2, 0, .2) for y in (.85, 1.1, 1.35, 1.6)]
    for s in (-1, 1): v.box(s * .38, s * .50, .50, .88, -.30, -.18, GILT); v.box(s * .38, s * .50, .50, .88, .28, .40, GILT); v.box(s * .36, s * .52, .88, .95, -.32, .44, GILT); v.ball(s * .44, .97, .42, .08, .08, .08, GILT); v.box(s * .42, s * .54, 1.95, 2.05, -.44, -.28, GILT); v.ball(s * .48, 2.12, -.36, .08, .09, .08, GILT)
    v.poly([(-.30, 1.95), (.30, 1.95), (.38, 2.35), (.18, 2.12), (0, 2.42), (-.18, 2.12), (-.38, 2.35)], -.40, -.32, GILT); [v.ball(x, y, -.36, .045, .045, .05, c) for x, y, c in ((-.38, 2.38, 'glow #ff5040'), (0, 2.45, 'glow #60c8ff'), (.38, 2.38, 'glow #ff5040'))]


@thing('feast_table', cell=.0125, far='half', third=1)
def feast(v):
    """a long board on trestles between two benches: joints, bread, cups, a candle"""
    v.box(-1.6, 1.6, .68, .75, -.42, .42, OAK); v.box(-.45, .45, .7375, .7625, -.43, .43, RED)
    for x in (-1.2, 1.2): v.box(x - .05, x + .05, 0, .68, -.30, -.20, OAKY); v.box(x - .05, x + .05, 0, .68, .20, .30, OAKY); v.box(x - .05, x + .05, .30, .38, -.30, .30, OAK)
    for s in (-1, 1): v.box(-1.5, 1.5, .40, .45, s * .62, s * .90, OAK); [v.box(x - .04, x + .04, 0, .40, s * .66, s * .86, OAKY) for x in (-1.2, 0, 1.2)]
    for i, x in enumerate((-1.25, -.75, .75, 1.25)):
        for z in (-.24, .24): v.lathe([(.13, .75), (.14, .7625)], x, z, 'steel #b8b2a4'); v.ball(x - .02, .81, z, .075, .05, .055, 'lacquer #a45a26'); v.box(x + .04, x + .13, .80, .8175, z - .01, z + .01, 'porcelain #f2ead6')
        v.lathe([(.035, .75), (.035, .76), (.012, .77), (.012, .82), (.04, .84), (.045, .90)], x + .22, .10, GILT)
    v.ball(0, .83, 0, .22, .10, .12, 'lacquer #8f4a1e'); [v.ball(-.22 + .11 * i, .79, .22, .05, .04, .05, c) for i, c in enumerate(('lacquer #c4202b', 'lacquer #e8b23a', 'lacquer #c4202b', 'lacquer #6a2a7a', 'lacquer #5a9a3a'))]
    for x in (-1.0, 1.0): v.lathe([(.06, .75), (.06, .77), (.02, .79), (.02, .84)], x, 0, IRON); v.box(x - .0125, x + .0125, .84, 1.0, -.0125, .0125, CREAM); v.box(x - .0125, x + .0125, 1.0, 1.05, -.0125, .0125, 'glow #ffc060')


@thing('catapult', cell=.025, far='half')
def catapult(v):
    """on four wheels, a melon in the spoon"""
    for s in (-1, 1): v.box(s * .55, s * .69, .30, .46, -1.45, 1.45, OAK); v.box(s * .56, s * .68, .46, 1.65, -.10, .10, OAKY); v.tube([(s * .62, .44, -.95), (s * .62, 1.40, -.10)], .045, OAKY); v.tube([(s * .62, .44, .95), (s * .62, 1.40, .10)], .045, OAKY)
    for z in (-1.35, -.45, .55, 1.35): v.box(-.55, .55, .32, .44, z - .06, z + .06, OAK)
    v.box(-.62, .62, 1.55, 1.69, -.08, .08, OAK); v.box(-.45, .45, 1.50, 1.74, .08, .16, 'leather #7a3a22')
    for s in (-1, 1):
        for z in (-1.05, 1.05): v.sdf(lambda x, y, z_, z=z: (np.hypot(y - .34, z_ - z) < .34) & ((np.hypot(y - .34, z_ - z) > .25) | (np.hypot(y - .34, z_ - z) < .08) | (np.abs(np.mod(np.arctan2(y - .34, z_ - z) / tau * 6 + .5, 1) - .5) * np.hypot(y - .34, z_ - z) < .035)), (min(s * .72, s * .82), 0, z - .36), (max(s * .72, s * .82), .70, z + .36), OAKY); v.box(s * .70, s * .85, .31, .37, z - .03, z + .03, IRON)
    v.tube([(0, .50, .55), (0, 1.15, -.55), (0, 1.62, -1.35)], .06, OAKY); v.ball(0, 1.62, -1.45, .24, .10, .24, OAK); v.ball(0, 1.80, -1.45, .20, .19, .24, bands(lambda x, y, z: (np.mod(np.arctan2(x, z + 1.45) / tau * 10, 1) < .4), 'lacquer #2f8a3a', 'lacquer #17552a')); v.cyl(.55, .62, -.55, .55, .07, c='cloth #c8ab78', ax='x')


@thing('moat_dragon', cell=.025, far='half')
def dragon(v):
    """a green dragon that rises from the water: neck in a bow, crest, small wings, a friendly jaw"""
    G = bands(lambda x, y, z: (np.floor(y / .10) + np.floor(np.arctan2(x, z) * 5)) % 2, 'lacquer #2f9a4c', 'lacquer #25833f'); B, C, R = 'lacquer #f0d27a', 'lacquer #d8432f', 'lacquer #1c6a34'; way = [(-.9, -.30, 0), (-.72, .55, 0), (-.30, 1.20, 0), (-.25, 1.95, 0), (.20, 2.45, 0), (.62, 2.42, 0)]
    v.tube(way, (.62, .50, .38, .30, .25, .22), G, n=46); v.tube([(x + .20 - .05 * i, y - .02, z) for i, (x, y, z) in enumerate(way[:5])], (.42, .36, .28, .22, .16), bands(lambda x, y, z: np.floor(y / .10) % 2, B, 'lacquer #dcb85e'), n=40)
    v.ball(.72, 2.46, 0, .34, .24, .25, G, p=2.6); v.ball(1.06, 2.40, 0, .30, .15, .20, G, p=2.8); v.ball(1.02, 2.20, 0, .27, .07, .17, B, p=2.6); v.box(.80, 1.30, 2.255, 2.29, -.16, .16, C)
    for s in (-1, 1):
        v.ball(.74, 2.66, s * .16, .09, .10, .08, 'porcelain #fff8e4'); v.box(.78, .84, 2.63, 2.70, s * .17, s * .23, 'lacquer #15161c'); v.ball(1.28, 2.50, s * .09, .05, .05, .05, R); v.tube([(.55, 2.66, s * .16), (.36, 2.90, s * .22), (.22, 2.94, s * .24)], (.06, .045, .02), B); [v.box(x, x + .04, 2.19, 2.27, s * .125, s * .165, 'porcelain #fff8e4') for x in (.95, 1.08, 1.2)]
        v.poly([(-1.55, 1.55), (-1.15, 1.75), (-.80, 1.10), (-.70, .80), (-1.05, .95), (-1.20, .80), (-1.38, 1.05), (-1.62, 1.0)], s * .50, s * .56, C) if s > 0 else v.poly([(-1.55, 1.55), (-1.15, 1.75), (-.80, 1.10), (-.70, .80), (-1.05, .95), (-1.20, .80), (-1.38, 1.05), (-1.62, 1.0)], -.56, -.50, C)
    P = spline(np.array(way, float), 40)
    for k in range(4, 38, 3): x, y, z = P[k]; d = P[k + 1] - P[k]; n = np.array([-d[1], d[0]]) / np.hypot(d[0], d[1]); w = np.interp(k, (0, 40), (.52, .24)); a = (x + n[0] * w, y + n[1] * w); v.poly([(a[0] - d[0] * 1.4, a[1] - d[1] * 1.4), (a[0] + d[0] * 1.4, a[1] + d[1] * 1.4), (a[0] + n[0] * .17, a[1] + n[1] * .17)], -.0375, .0375, C)
    v.tube([(-2.3, -.3, .3), (-2.1, .25, .25), (-1.75, .30, .15), (-1.45, -.2, .05)], (.10, .17, .20, .22), G, n=20); v.poly([(-2.45, .10), (-2.05, .30), (-2.25, .62), (-2.62, .45)], .24, .30, C)


@thing('lake_sword', cell=.0125, far='half')
def sword(v):
    """a sleeved arm of the lake holds up a sword"""
    v.tube([(0, -.3, 0), (.02, .35, 0), (0, .62, 0)], (.13, .095, .07), bands(lambda x, y, z: np.floor((y + x * .5) / .05) % 2, 'velvet #a8c4e8', 'velvet #8aaad8'), n=24); v.lathe([(.085, .58), (.085, .625)], c=GILT); v.ball(0, .72, 0, .06, .075, .05, 'porcelain #efcfae'); [v.box(-.055, .055, y, y + .02, .035, .06, 'porcelain #efcfae') for y in (.66, .69, .72, .75)]
    v.ball(0, .60, .0, .0, .0, .0, GILT);v.box(-.0175, .0175, .62, .86, -.0175, .0175, 'leather #5a2a1a'); v.ball(0, .61, .0, .035, .035, .035, GILT); v.box(-.20, .20, .86, .90, -.025, .025, GILT); [v.ball(s * .20, .88, 0, .035, .035, .035, GILT) for s in (-1, 1)]; v.poly([(-.04, .90), (.04, .90), (.03, 1.78), (0, 1.90), (-.03, 1.78)], -.0125, .0125, STEEL); v.box(-.0125, .0125, .90, 1.70, .0125, .025, 'steel #8a919c')


def standard(c, sign):
    """a banner on a gilt pole: a device on velvet, forked at the foot"""
    def draw(v):
        v.lathe([(.20, 0), (.20, .06), (.12, .10), (.05, .14)], c=GREY); v.box(-.025, .025, .1, 3.30, -.025, .025, GILT); v.ball(0, 3.36, 0, .06, .08, .06, GILT); v.box(-.36, .36, 3.10, 3.14, .02, .06, GILT); [v.ball(s * .38, 3.12, .04, .04, .04, .04, GILT) for s in (-1, 1)]
        v.sdf(lambda x, y, z: (np.abs(x) < .325) & (y > 1.25 + .22 * (1 - np.abs(x) / .325)), (-.33, 1.24, .035), (.33, 3.11, .06), c); v.sdf(lambda x, y, z: (np.abs(x) < .325) & (y > 1.25 + .22 * (1 - np.abs(x) / .325)) & ((np.abs(x) > .28) | (y < 1.31 + .22 * (1 - np.abs(x) / .325)) | (y > 3.05)), (-.33, 1.24, .035), (.33, 3.11, .06), GILT, 'paint'); sign(v)
    return draw


def crown_(v): v.poly([(-.18, 2.15), (.18, 2.15), (.22, 2.45), (.09, 2.30), (0, 2.50), (-.09, 2.30), (-.22, 2.45)], .06, .0725, GILT); v.box(-.18, .18, 2.08, 2.12, .06, .0725, GILT)
def lion_(v): [v.poly(q, .06, .0725, GILT) for q in ([(-.045, 1.98), (.045, 1.98), (.10, 2.26), (0, 2.62), (-.10, 2.26)], [(.06, 2.0), (.12, 2.0), (.22, 2.16), (.25, 2.36), (.19, 2.44), (.12, 2.38), (.17, 2.30), (.10, 2.14)], [(-.06, 2.0), (-.12, 2.0), (-.22, 2.16), (-.25, 2.36), (-.19, 2.44), (-.12, 2.38), (-.17, 2.30), (-.10, 2.14)], [(-.17, 1.93), (.17, 1.93), (.17, 1.98), (-.17, 1.98)], [(-.04, 1.92), (.04, 1.92), (.09, 1.76), (0, 1.62), (-.09, 1.76)], [(.06, 1.92), (.12, 1.92), (.18, 1.76), (.12, 1.72)], [(-.06, 1.92), (-.12, 1.92), (-.18, 1.76), (-.12, 1.72)])]      # a lily
def cross_(v): v.poly([(-.05, 1.70), (.05, 1.70), (.05, 2.15), (.20, 2.15), (.20, 2.25), (.05, 2.25), (.05, 2.40), (0, 2.52), (-.05, 2.40), (-.05, 2.25), (-.20, 2.25), (-.20, 2.15), (-.05, 2.15)], .06, .0725, GILT)


thing('banner_red', cell=.0125, far='half', third=1)(standard(RED, crown_)); thing('banner_blue', cell=.0125, far='half', third=1)(standard(BLUE, lion_)); thing('banner_violet', cell=.0125, far='half', third=1)(standard(VIOLET, cross_))


# ── riders, mascots, stalls ──
def device(kind):
    """a cloth with a charge on it: checks, or stripes with lilies"""
    a, b = dict(red=(RED, CREAM), blue=(BLUE, 'velvet #e2b13c'), violet=(VIOLET, 'velvet #e2b13c'))[kind]
    def f(i, j, k, x, y, z): return (a, b), np.where(((np.floor((z + 9) / .15) + np.floor((y + 9) / .15)) % 2 == 0) if kind == 'red' else (np.abs(np.mod(z + 9, .30) - .15) + np.abs(np.mod(y + 9, .30) - .15) < .075), 1, 0)
    return f


def rider(kind, statue=False):
    """a knight in full plate on a horse under a long cloth, his lance levelled; looks +z. As a statue: all bronze, on a plinth"""
    def draw(v):
        Bz = speck('gold #a8742e', 'gold #966526', 'gold #b9853a', w=(3, 2, 2)); m = (lambda c: Bz) if statue else (lambda c: c); y0 = .55 if statue else 0; coat = dict(red='lacquer #6a3a1e', blue='lacquer #a9a6a2', violet='lacquer #2a211d')[kind]; mane = dict(red='lacquer #2a1710', blue='lacquer #dcd8d0', violet='lacquer #120e0c')[kind]; C = m(device(kind)); S, D = m(STEEL), m('steel #7c828c'); T_ = m('velvet #b3202c' if kind == 'red' else BLUE)
        if statue: v.box(-.62, .62, 0, .10, -1.25, 1.25, GREY); v.box(-.55, .55, .10, .48, -1.18, 1.18, ashlar(.19, .5)); v.box(-.60, .60, .48, .55, -1.23, 1.23, TRIM); v.box(-.30, .30, .18, .40, 1.18, 1.20, 'gold #c89a4a'); [v.box(-.22, .22, y, y + .0125, 1.20, 1.21, 'paint #3a2a18') for y in (.24, .29, .34)]
        with v.at(0, y0, 0):
            for x, z, lift in ((-.17, .62, .22), (.17, .55, 0), (-.17, -.62, 0), (.17, -.70, 0)): v.tube([(x, .95, z), (x, .52, z + (.16 if lift else 0)), (x, .10 + lift, z + (.02 if lift else 0))], (.13, .075, .06), m(coat), n=20); v.box(x - .075, x + .075, lift, lift + .11, z - .08, z + .10, m('lacquer #17130f'))
            v.ball(0, 1.12, -.02, .29, .33, .85, m(coat), p=2.4); v.tube([(0, 1.22, .62), (0, 1.55, .92), (0, 1.85, 1.10)], (.24, .17, .13), m(coat)); v.tube([(0, 1.88, 1.05), (0, 1.72, 1.36), (0, 1.60, 1.50)], (.135, .10, .085), m(coat)); v.tube([(0, 1.42, .72), (0, 1.80, .92), (0, 2.02, 1.04)], (.05, .06, .05), m(mane)); v.tube([(0, 1.25, -.82), (0, 1.12, -1.02), (0, .62, -1.08)], (.07, .09, .05), m(mane))
            for s in (-1, 1): v.poly([(s * .05, 1.97), (s * .11, 1.97), (s * .09, 2.13)], 1.0, 1.06, m(coat)); v.box(s * .115, s * .14, 1.80, 1.85, 1.16, 1.21, 'lacquer #0c0a09')
            # the long cloth: over the back to the knees, over neck and breast
            v.sdf(lambda x, y, z: (np.abs(x) < .33 + .05 * (1.2 - y)) & (np.abs(x) > .28 + .05 * (1.2 - y)) & (y > .48 + .05 * np.sin(z * 14)) & (y < 1.36) & (np.abs(z + .02) < .84) & ((z < .30) | (y > .62 + (z - .30) * .5)), (-.45, .4, -.9), (.45, 1.38, .85), C); v.sdf(lambda x, y, z: (np.hypot(x / .34, (y - 1.12) / .37) < 1) & (np.abs(z + .02) < .84) & (y > 1.12), (-.45, 1.1, -.9), (.45, 1.52, .85), C); v.sdf(lambda x, y, z: (np.abs(x) < .33) & (y > .50) & (y < 1.4) & (np.abs(z + .87) < .03), (-.35, .5, -.92), (.35, 1.4, -.82), C)
            v.box(-.24, .24, 1.44, 1.52, -.30, .22, m('leather #5a2a1a')); v.box(-.22, .22, 1.50, 1.72, -.32, -.24, m('leather #5a2a1a'))
            for s in (-1, 1): v.tube([(s * .16, 1.55, 0), (s * .38, 1.42, .22), (s * .41, .98, .16)], (.12, .095, .07), S, n=22); v.ball(s * .40, 1.40, .24, .09, .08, .09, D); v.box(s * .35, s * .47, .86, .95, .08, .34, S)
            v.lathe([(.20, 1.50), (.16, 1.68), (.23, 1.95), (.17, 2.08), (.08, 2.13)], 0, -.02, S, sq=2.6); v.box(-.17, .17, 1.62, 1.90, .13, .165, T_); v.lathe([(.09, 2.11), (.09, 2.14)], 0, -.02, m(GILT)); v.ball(0, 2.26, -.02, .125, .155, .14, S); v.box(-.10, .10, 2.265, 2.285, .08, .14, 'matt #0c0d10'); v.poly([(-.11, 2.22), (.11, 2.22), (0, 2.08)], .06, .15, S)
            for i in range(16): t = i / 15; v.ball(0, 2.43 + .16 * math.sin(t * 2.7), .05 - .34 * t, .045, .07, .045, T_)
            for s in (-1, 1): v.ball(s * .27, 1.98, -.02, .11, .10, .12, S)
            v.tube([(-.28, 1.92, 0), (-.40, 1.66, -.06), (-.33, 1.60, .20)], (.07, .055, .05), S, n=16); v.tube([(.28, 1.92, 0), (.36, 1.68, .02), (.22, 1.62, .24)], (.07, .055, .05), S, n=16)
            sh = lambda x, y, z: (np.abs(z - .20) < .24 * np.clip((y - 1.30) / .22, 0, 1) ** .6) & (y < 1.92); v.sdf(sh, (.40, 1.28, -.06), (.44, 1.93, .46), T_); v.sdf(lambda x, y, z: sh(x, y, z) & ((np.abs(z - .20) < .035) | (np.abs(y - 1.72) < .035)), (.44, 1.28, -.06), (.455, 1.93, .46), m(CREAM))
            v.tube([(-.36, 1.62, -.75), (-.30, 1.66, 2.0)], (.032, .018), m('paint #f2e8d2'), n=60); v.ball(-.325, 1.64, .42, .11, .11, .035, m(GILT)); v.box(-.33, -.27, 1.64, 1.70, 1.98, 2.05, D)
    return draw


thing('knight_red', cell=.025, far='half')(rider('red')); thing('knight_blue', cell=.025, far='half')(rider('blue')); thing('jouster_statue', cell=.025, far='half')(rider('violet', True))


@thing('wizard_figure', cell=.0125, far='half', third=1)
def wizard(v):
    """a mascot: a pointed hat, a white beard, a robe full of stars, a staff that glows"""
    N_, G_ = 'velvet #2a2478', 'velvet #e8bb4a'; robe = lambda i, j, k, x, y, z: ((N_, G_), np.where((np.abs(np.mod(np.arctan2(x, z) * .35 + np.floor(y / .30) * .15 + 9, .30) - .15) + np.abs(np.mod(y, .30) - .15)) < .035, 1, 0))
    v.lathe([(.34, 0), (.31, .20), (.21, .95), (.24, 1.30), (.15, 1.42)], c=robe); v.lathe([(.35, 0), (.345, .06)], c=G_); v.lathe([(.225, .92), (.225, .98)], c=G_)
    for s in (-1, 1): v.tube([(s * .20, 1.34, 0), (s * .33, 1.08, .08), (s * .38, .98, .26)], (.085, .10, .13), robe); v.ball(s * .385, 1.0, .33, .05, .05, .055, 'porcelain #efcfae')
    v.ball(0, 1.53, .01, .115, .135, .115, 'porcelain #efcfae'); v.sdf(lambda x, y, z: np.abs(x) < .11 * np.clip((y - .92) / .50, 0, 1) ** .7, (-.12, .92, .06), (.12, 1.50, .17), 'cloth #f6f3ec'); v.ball(0, 1.50, .12, .10, .035, .04, 'cloth #f6f3ec'); v.box(-.02, .02, 1.52, 1.57, .11, .15, 'porcelain #e4b894'); [v.box(s * .03, s * .06, 1.575, 1.595, .105, .125, 'paint #1c1a24') for s in (-1, 1)]; [v.box(s * .025, s * .08, 1.61, 1.625, .10, .125, 'cloth #f6f3ec') for s in (-1, 1)]
    v.lathe([(.24, 1.64), (.24, 1.665)], c=N_); v.tube([(0, 1.66, 0), (0, 1.90, -.01), (.03, 2.08, -.04), (.10, 2.22, -.08)], (.135, .09, .055, .015), robe); v.lathe([(.14, 1.665), (.137, 1.71)], c=G_)
    v.box(.36, .40, 0, 1.72, .32, .36, 'wood #6a4527'); v.ball(.38, 1.80, .34, .065, .065, .065, 'glow #8fd0ff'); [v.tube([(.38, 1.68, .34), (.38 + .08 * math.sin(a), 1.76, .34 + .08 * math.cos(a)), (.38 + .05 * math.sin(a), 1.88, .34 + .05 * math.cos(a))], .012, 'wood #6a4527') for a in (.5, 2.6, 4.7)]


@thing('dino_figure', cell=.0125, far='half', third=1)
def dino(v):
    """a mascot in a suit: a round green dinosaur, small arms, a zip"""
    G_ = bands(lambda x, y, z: (np.floor((x + 5) / .10) + np.floor(y / .10)) % 2, 'velvet #3f9a4a', 'velvet #378c42'); B, O = 'velvet #f0dc98', 'velvet #e07a2a'
    for s in (-1, 1): v.lathe([(.16, .02), (.14, .30), (.17, .55)], s * .16, 0, G_); v.ball(s * .16, .06, .10, .14, .07, .20, G_); [v.box(s * .16 + d - .015, s * .16 + d + .015, .02, .05, .27, .32, 'porcelain #fff8e6') for d in (-.07, 0, .07)]
    v.ball(0, .92, 0, .35, .46, .30, G_, p=2.3); v.ball(0, .88, .12, .26, .38, .20, B, p=2.3); v.tube([(0, .60, -.20), (0, .32, -.55), (0, .20, -.95)], (.24, .14, .04), G_); v.tube([(0, 1.25, .02), (0, 1.55, .06)], (.20, .17), G_); v.ball(0, 1.74, .08, .23, .19, .23, G_, p=2.4); v.ball(0, 1.70, .32, .19, .12, .18, G_, p=2.6); v.ball(0, 1.60, .29, .16, .045, .16, B); [v.box(x - .015, x + .015, 1.605, 1.65, .46, .485, 'porcelain #fff8e6') for x in (-.10, -.04, .04, .10)]
    for s in (-1, 1): v.ball(s * .13, 1.88, .17, .055, .06, .045, 'porcelain #fff8e6'); v.box(s * .11, s * .15, 1.865, 1.905, .20, .225, 'lacquer #111318'); v.tube([(s * .30, 1.15, .10), (s * .40, 1.02, .24), (s * .34, 1.06, .36)], (.07, .06, .05), G_); v.box(s * .05, s * .08, 1.76, 1.78, .485, .51, 'lacquer #1c5a2a')
    for i in range(9): t = i / 8; y, z = np.interp(t, (0, .3, .6, 1), (1.95, 1.35, .75, .30)), np.interp(t, (0, .3, .6, 1), (-.10, -.24, -.32, -.75)); v.ball(0, y, z - .02, .03, .08, .08, O)
    v.box(-.0125, .0125, .62, 1.22, .315, .335, STEEL)


@thing('ticket_turret', cell=.025, far='half')
def booth(v):
    """a small round tower that sells tickets: a counter in an arch, a red cone with bulbs"""
    r = .92; v.lathe([(r + .06, 0), (r + .06, .20), (r, .26)], c=GREY); v.lathe([(r, .26), (r, 2.35)], c=ashlar(.30, .45)); v.lathe([(.80, .30), (.80, 2.25)], c='wood #4e301a'); v.lathe([(r + .04, 2.28), (r + .10, 2.40), (r + .10, 2.45)], c=TRIM)
    ar = lambda g: (lambda x, y, z: (z > .3) & (np.abs(x) < (.50 + g) * np.clip((2.10 + g - y) / .55, 0, 1) ** .55) & (y > 1.02 - g)); q = ((-.7, .9, .3), (.7, 2.3, 1.1)); v.sdf(lambda x, y, z: ar(.07)(x, y, z) & (np.hypot(x, z) < r + .035), *q, TRIM); v.sdf(ar(0), *q, None, 'cut'); v.sdf(lambda x, y, z: (np.hypot(x, z) < .80) & (z < .30), (-.8, .9, -.8), (.8, 2.2, .32), None, 'cut'); v.lathe([(.80, .26), (.80, .95)], c='wood #4e301a'); v.box(-.60, .60, .98, 1.04, .62, 1.08, OAK); v.box(-.5, .5, 2.0, 2.05, -.30, .20, 'glow #ffd898')
    v.box(-.45, .45, 1.15, 1.75, -.72, -.66, RED); [v.box(x - .10, x + .10, 1.25, 1.62, -.66, -.64, c) for x, c in ((-.28, CREAM), (0, GILT), (.28, CREAM))]; v.box(-.16, .16, 1.04, 1.12, .70, .82, BLUE); [v.box(-.40 + .04 * i, -.38 + .04 * i, 1.04, 1.055, .75, .95, (CREAM, RED)[i % 2]) for i in range(5)]
    cone(v, 2.45, r + .10, 1.25, 'red', 10, BLUE); [v.poly([(s * .74, .92), (s * .50, .92), (s * .50, .62), (s * .62, .46), (s * .74, .62)], .70, .80, c) for s, c in ((-1, RED), (1, BLUE))]
    with v.at(0, 0, 0): v.box(-.52, .52, .52, .82, .90, .94, 'wood #4e301a'); v.g.text('TICKETS', .19, .012, 'marc', at=(0, -.944, .60), r=(90, 0, 0), m='soft', c='#ffe2a0', track=1.04)


@thing('turkey_cart', cell=.0125, far='half', third=1)
def cart(v):
    """a barrow with a striped roof: legs of turkey under a warm lamp, its name on the front"""
    W = grain('wood #6a4527', 'wood #76502e', 'wood #5c3a20', ax='x', n=12, thick=2); v.box(-.90, .90, .45, .95, -.42, .42, W); v.box(-.95, .95, .95, 1.0, -.48, .48, OAK); v.box(-.93, .93, .45, .48, -.44, .44, GILT); v.box(-.80, .80, .56, .88, .42, .435, BLUE)
    for s in (-1, 1): v.sdf(lambda x, y, z: (np.hypot(x + .45, y - .28) < .28) & ((np.hypot(x + .45, y - .28) > .22) | (np.hypot(x + .45, y - .28) < .05) | (np.abs(np.mod(np.arctan2(y - .28, x + .45) / tau * 8 + .5, 1) - .5) * np.hypot(x + .45, y - .28) < .025)), (-.80, 0, min(s * .45, s * .51)), (-.10, .70, max(s * .45, s * .51)), 'lacquer #b3242c'); v.box(.62, .68, 0, .45, s * .36 - .03, s * .36 + .03, OAKY); v.tube([(-.92, .80, s * .30), (-1.25, .84, s * .30)], .022, OAKY)
    for x in (-.85, .85):
        for z in (-.40, .40): v.box(x - .02, x + .02, 1.0, 2.05, z - .02, z + .02, GILT)
    S_ = bands(lambda x, y, z: np.floor((x + 6) / .20) % 2, BLUE, CREAM); v.sdf(lambda x, y, z: (y < 2.42 - .42 * np.abs(z) / .58) & (y > 2.36 - .42 * np.abs(z) / .58), (-1.0, 1.9, -.58), (1.0, 2.44, .58), S_); v.sdf(lambda x, y, z: (np.abs(z) > .55) & (y > 1.82 + .08 * (np.abs(np.mod(x / .20, 1) - .5) * 2) ** 2), (-1.0, 1.80, -.58), (1.0, 2.0, .58), S_); [v.box(x - .02, x + .02, 1.95, 2.36, -.45, .45, OAK) for x in (-.96, .96)]
    v.box(-.55, .55, 1.0, 1.04, -.30, .20, STEEL); v.box(-.40, .40, 1.70, 1.74, -.18, .10, IRON); v.box(-.36, .36, 1.68, 1.70, -.15, .07, 'glow #ff9a40')
    for i in range(6): x = -.45 + .18 * i; z = -.05 + .06 * (i % 2); v.ball(x, 1.10, z, .075, .06, .09, 'lacquer #9a4f1e'); v.box(x - .015, x + .015, 1.10, 1.125, z + .08, z + .20, 'porcelain #f2ead6')
    v.g.text('Turkey Legs', .20, .010, 'marc', at=(0, -.4352, .68), r=(90, 0, 0), m='soft', c='#ffe6ac', track=1.03)


@thing('horse_stall', cell=.025, far='half')
def stall(v):
    """a horse that looks over the half door of its box; looks +z"""
    v.box(-.62, .62, 0, 1.10, 0, .08, OAKY); v.box(-.62, .62, 1.05, 1.12, -.03, .11, OAK); v.poly([(-.55, .10), (-.45, .10), (.55, .98), (.45, .98)], .08, .11, 'wood #7a5230'); v.box(-.62, .62, .08, .14, .08, .11, 'wood #7a5230'); v.box(-.62, .62, .94, 1.0, .08, .11, 'wood #7a5230'); C = 'lacquer #6a3a1e'
    v.tube([(0, 1.15, -.40), (0, 1.48, -.12), (0, 1.66, .10)], (.22, .17, .14), C); v.tube([(0, 1.70, .06), (0, 1.52, .34), (0, 1.42, .48)], (.135, .10, .085), C); v.tube([(0, 1.40, -.28), (0, 1.72, -.04), (0, 1.84, .10)], (.05, .06, .05), 'lacquer #2a1710')
    for s in (-1, 1): v.poly([(s * .05, 1.80), (s * .11, 1.80), (s * .09, 1.95)], .0, .06, C); v.box(s * .11, s * .14, 1.62, 1.67, .15, .20, 'lacquer #0c0a09'); v.box(s * .10, s * .12, 1.44, 1.70, .18, .20, 'leather #b3242c')



for name_, lines_ in (('signpost_dragon', ['Dragon', 'retired', '2003']), ('signpost_strip', ['Strip view'])): thing(name_, cell=.0125, far='half')(lambda v, l=lines_: sys.modules['vox_street'].signpost(*l)(v))
