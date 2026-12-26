"""The quiet rooms: high white chairs, men of chess, a hearth of candles, benches of teak, robes, lanterns, lotus lights, river stones"""
from vkit import *
from vox_seats import WAL, WAL2
from vox_small import candle, flame
from vox_bloom import grand_piano
GOLD = 'gold #d9b066'; GD = 'gold #a9813c'; IV = 'cloth #f3efe6 dye'; IVD = 'cloth #ddd7ca dye'; LQ = 'lacquer #f4f1ea'; LQD = 'lacquer #dcd7cb'; DYE = 'lacquer #ffffff dye'
TEAK = grain('wood #9a6238', 'wood #a96f42', 'wood #8a5530', ax='x', n=8, thick=3); TEAKZ = grain('wood #9a6238', 'wood #a96f42', 'wood #8a5530', ax='z', n=8, thick=3); TEAKY = grain('wood #9a6238', 'wood #a96f42', 'wood #8a5530', ax='y', n=8, thick=3)
STONE = speck('stone #8d8f86', 'stone #7f8179', 'stone #9b9d93', w=(4, 2, 2)); LINEN = 'cloth #f4f0e6'; LINEND = 'cloth #ddd6c6'


@thing('calm_throne', cell=.0125, far='half')
def throne(v):
    """a white chair with a back higher than whoever sits in it, wings, buttons, thin legs of gold; the seat at .50"""
    for s in (-1, 1):
        v.tube([(s * .36, .22, .32), (s * .39, .10, .36), (s * .37, 0, .38)], [.034, .024, .020], GOLD); v.tube([(s * .33, .22, -.30), (s * .36, 0, -.37)], [.032, .018], GOLD)
        v.sdf(lambda x, y, z, s=s: (np.abs(np.abs(x) - .41) < .055 - .02 * np.clip((y - 1.2) / .6, 0, 1)) & (x * s > 0) & (z > -.34) & (z < np.where(y < .74, .33, .10 - .30 * np.clip((y - .74) / 1.05, 0, 1) ** .7)) & (y > .22) & (y < 1.86), (-.5, .2, -.4), (.5, 1.9, .36), IV); v.cyl(0, 0, .22, .74, .065, c=IV) if 0 else None
        v.box(s * .41 - .065, s * .41 + .065, .66, .74, -.30, .35, IV, r=.03)
    v.box(-.42, .42, .22, .34, -.34, .34, IVD); v.box(-.42, .42, .3375, .35, -.345, .345, GOLD, mode='under'); v.box(-.355, .355, .35, .50, -.24, .36, IV, r=.05)
    top = lambda x: 1.98 + .10 * np.cos(np.clip(np.abs(x) / .46, 0, 1) * math.pi / 2) ** .6
    v.sdf(lambda x, y, z: (np.abs(x) < .45) & (y < top(x)) & (z > -.38 - .06 * np.clip((y - .5) / 1.5, 0, 1)) & (z < -.23 - .06 * np.clip((y - .5) / 1.5, 0, 1) - .018 * ((np.abs(np.mod(x + .12 * (np.floor(y / .15) % 2) / 1, .24) - .12) < .012) & (np.abs(np.mod(y, .15) - .075) < .012))), (-.5, .34, -.48), (.5, 2.14, -.20), IV)
    v.sdf(lambda x, y, z: (np.abs(y - top(x)) < .02) & (np.abs(x) < .455) & (z < -.27) & (z > -.33), (-.5, 1.9, -.36), (.5, 2.12, -.25), GOLD); [v.ball(s * .45, 1.99, -.30, .035, c=GOLD) for s in (-1, 1)]; v.ball(0, 2.11, -.30, .05, .06, .04, c=GOLD)


def man(name, rows, more=None):
    @thing(name, cell=.0125, far='half')
    def f(v):
        v.lathe([(.40, 0), (.41, .06), (.40, .10), (.34, .12), (.35, .19), (.27, .26), (.17, .40)] + rows, c=DYE); v.lathe([(.415, .04), (.415, .065)], c=GOLD, hole=.38); more and more(v)
    return f


man('calm_pawn', [(.12, .62), (.115, .70), (.20, .73), (.20, .76), (.12, .79)], lambda v: v.ball(0, .90, 0, .165, c=DYE))
def rook(v):
    v.lathe([(.23, 1.0), (.26, 1.08), (.26, 1.25)], c=DYE, hole=[(.0, 1.0), (.0, 1.12), (.17, 1.121), (.17, 1.25)])
    for k in range(6): a = k * math.pi / 3; v.at(ry=math.degrees(a)) if 0 else None
    v.sdf(lambda x, y, z: (np.abs(np.mod(np.arctan2(x, z) / (math.pi / 3), 1) - .5) < .17) & (np.hypot(x, z) > .15), (-.3, 1.16, -.3), (.3, 1.26, .3), DYE, mode='cut')
man('calm_rook', [(.155, .80), (.17, .94), (.22, .97), (.23, 1.0)], rook)
def bishop(v):
    v.lathe([(.07, 1.06), (.17, 1.15), (.185, 1.26), (.15, 1.40), (.07, 1.52), (.03, 1.56)], c=DYE); v.ball(0, 1.60, 0, .05, c=GOLD); v.sdf(lambda x, y, z: (np.abs((x * .8 + (y - 1.38)) * .78) < .022) & (x > -.02), (-.25, 1.15, -.25), (.25, 1.6, .25), DYE, mode='cut')
man('calm_bishop', [(.12, .80), (.115, .95), (.21, .98), (.21, 1.01), (.12, 1.05), (.07, 1.08)], bishop)
def king(v):
    v.lathe([(.12, 1.30), (.20, 1.62), (.225, 1.70), (.20, 1.73), (.10, 1.80), (.03, 1.83)], c=DYE); v.lathe([(.23, 1.665), (.23, 1.695)], c=GOLD, hole=.20); v.box(-.028, .028, 1.82, 2.10, -.025, .025, GOLD); v.box(-.10, .10, 1.93, 1.985, -.025, .025, GOLD)
man('calm_king', [(.13, .80), (.12, 1.10), (.23, 1.14), (.23, 1.17), (.15, 1.21), (.15, 1.25), (.11, 1.30)], king)
def horse(v):
    P = [(-.16, .40), (-.20, .72), (-.21, 1.0), (-.16, 1.26), (-.05, 1.42), (.02, 1.50), (.05, 1.42), (.15, 1.33), (.27, 1.14), (.31, 1.03), (.25, .95), (.16, .98), (.08, 1.00), (.05, .92), (.10, .74), (.15, .56), (.17, .40)]
    v.poly([(z, y) for z, y in P], -.085, .085, DYE, ax='x'); v.poly([(z * .93 - .005, .02 + y * .985) for z, y in P], -.115, .115, DYE, ax='x')
    for s in (-1, 1): v.ball(s * .10, 1.21, .11, .022, c=GOLD); v.poly([(-.04, 1.38), (-.01, 1.52), (.04, 1.40)], min(s * .05, s * .10), max(s * .05, s * .10), DYE, ax='x'); v.ball(s * .10, 1.04, .255, .016, c=GOLD)
    for k in range(9): y = .78 + k * .075; v.box(-.05, .05, y, y + .045, -.255 + .012 * max(0, k - 4) ** 1.6, -.19 + .012 * max(0, k - 4) ** 1.6, DYE)
man('calm_knight', [(.20, .42)], horse)


@thing('calm_apple', cell=.0125, far='half')
def apple(v):
    """an apple as tall as a child on a white block, a bite out of its far side"""
    v.box(-.85, .85, 0, .25, -.85, .85, LQ); v.box(-.86, .86, .10, .1125, -.86, .86, GOLD); v.box(-.75, .75, .25, .40, -.75, .75, LQ); v.lathe([(.46, .40), (.42, .62)], c=LQ); v.lathe([(.43, .605), (.43, .62)], c=GOLD, hole=.40)
    f = lambda x, y, z: np.hypot(np.hypot(x, z) - .30, (y - 1.03) / (1.02 + .06 * np.sign(y - 1.03))) - .43 - .02 * np.cos(5 * np.arctan2(x, z)) * np.clip((1.0 - y) / .5, 0, 1); bite = lambda x, y, z: np.minimum(np.minimum(np.hypot(np.hypot(x - .50, y - 1.28), z + .62) - .30, np.hypot(np.hypot(x - .56, y - 1.00), z + .58) - .28), np.hypot(np.hypot(x - .30, y - 1.10), z + .74) - .27)
    skin = bands(lambda x, y, z: np.where(noise_(x, y, z) > .55, 1, np.where(y > 1.38, 2, 0)), 'lacquer #6fae2c', 'lacquer #76b531', 'lacquer #9ccf4e')
    v.sdf(lambda x, y, z: (f(x, y, z) < 0) & (bite(x, y, z) > 0), (-.8, .4, -.8), (.8, 1.6, .8), skin); v.sdf(lambda x, y, z: (f(x, y, z) < -.03) & (np.abs(bite(x, y, z)) < .03), (-.8, .4, -.9), (.9, 1.6, .8), 'soft #f6efc8', mode='paint')
    v.tube([(0, 1.36, 0), (.02, 1.56, .02), (.08, 1.74, .03)], [.025, .024, .034], 'wood #5b3c22'); v.sdf(lambda x, y, z: (np.abs(z - .02) < .16 * np.sin(np.clip((x - .05) / .42, 0, 1) * math.pi) ** .7) & (np.abs(y - 1.60 - .14 * np.sin((x - .05) * 4.5) - .25 * np.abs(z - .02)) < .012) & (x > .05) & (x < .47), (0, 1.4, -.2), (.5, 1.9, .25), 'leaf #4d8a2c')
def noise_(x, y, z): return .5 + .5 * np.sin(9 * np.arctan2(x, z) + 3 * np.sin(5 * y)) * np.sin(7 * y + 2 * np.sin(4 * x))


@thing('calm_hearth', cell=.0125, far='half')
def hearth(v):
    """a fireplace of white marble, in it nineteen candles instead of a fire"""
    M = speck('marble #f2eee6', 'marble #e9e3d8', w=(5, 1)); K = 'matt #17161a'
    v.box(-1.40, 1.40, 0, .10, -.45, .45, M); v.box(-1.35, 1.35, .10, 1.30, -.45, .15, M); v.box(-.88, .88, .10, 1.02, -.36, .16, None, mode='cut'); v.box(-.90, .90, .10, 1.04, -.40, -.36, K)
    for s in (-1, 1): v.box(s * 1.14 - .17, s * 1.14 + .17, .10, 1.20, .15, .23, M); v.box(s * 1.14 - .12, s * 1.14 + .12, .22, 1.06, .23, .2375, GOLD); v.box(s * 1.14 - .1075, s * 1.14 + .1075, .2325, 1.0475, .23, .2375, M); v.box(s * 1.14 - .20, s * 1.14 + .20, .10, .18, .15, .26, M)
    v.box(-1.40, 1.40, 1.20, 1.26, -.45, .28, M); v.box(-1.45, 1.45, 1.30, 1.36, -.45, .34, M); v.box(-1.42, 1.42, 1.2875, 1.30, -.45, .32, GOLD); v.box(-.95, .95, 1.02, 1.0325, .15, .165, GOLD)
    for x, t in ((-.55, 0), (0, 1), (.55, 0)): v.ring(.05, .012, x, 1.12, .16, GOLD, ax='z') if t == 0 else v.ball(0, 1.12, .16, .07, .05, .02, c=GOLD)
    g = np.random.default_rng(5)
    for k in range(19): r = k // 7; x = -.72 + (k % 7) * .24 + g.uniform(-.03, .03) + (.12 if r == 1 else 0) - (.0 if r < 2 else -.24); candle(v, float(min(x, .78)), [-.25, -.10, .04][r], .10, float([.52, .34, .20][r] * g.uniform(.8, 1.2)), .036)
    v.box(-.42, .42, 1.36, 1.3725, -.18, .10, GOLD); [candle(v, x, -.04, 1.3725, h, .032) for x, h in ((-.28, .20), (0, .30), (.28, .20))]


@thing('calm_candles', cell=.0125, far='half')
def candles(v):
    """a round tray of gold on the floor, nine tall candles in it"""
    v.lathe([(.43, 0), (.45, .025), (.45, .05)], c=GOLD, hole=[(.0, 0), (.0, .025), (.43, .0251), (.43, .05)]); v.lathe([(.42, .02), (.42, .03)], c='stone #efeade')
    for k, (x, z, h, r) in enumerate(((0, -.05, .78, .062), (-.21, -.14, .55, .055), (.20, -.19, .62, .055), (.27, .05, .40, .05), (-.28, .08, .34, .05), (.09, .20, .30, .05), (-.11, .23, .20, .045), (.0, -.31, .44, .05), (.26, .25, .14, .04))): candle(v, x, z, .03, h, r); flame(v, x, .03 + h + .012, z, .05, .022)


@thing('calm_curio', cell=.0125, far='half')
def curio(v):
    """a white cabinet with things behind glass that nobody may buy"""
    v.box(-1.6, 1.6, 0, .08, -.36, .40, LQD); v.box(-1.6, 1.6, .08, .62, -.40, .42, LQ); v.box(-1.6, 1.6, .62, 2.30, -.40, -.34, LQ); v.box(-1.64, 1.64, 2.30, 2.42, -.42, .44, LQ); v.box(-1.62, 1.62, 2.2875, 2.30, -.41, .42, GOLD); v.box(-1.62, 1.62, .6125, .6375, -.40, .43, GOLD); v.box(-1.53, 1.53, .64, 2.2, -.345, -.3375, 'cloth #b9c3cf')
    for x in (-1.6, -.5375, .4625, 1.525): v.box(x, x + .075, .62, 2.30, -.36, .40, LQ); v.box(x + .025, x + .05, .70, 2.22, .40, .4125, GOLD)
    for y in (1.18, 1.74): v.box(-1.53, 1.53, y, y + .025, -.34, .34, 'lacquer #e9eef2'); v.box(-1.53, 1.53, y, y + .0125, .34, .3525, 'soft #ffe6b8')
    for k in range(3): x = -1.03 + k * 1.03; v.box(x - .44, x + .44, .16, .55, .42, .4325, LQD); v.box(x - .42, x + .42, .18, .53, .42, .435, LQ); v.ball(x, .36, .45, .025, c=GOLD)
    # a snow globe of an hotel, a lion, a shell, books, a key, a clock, a small ship
    S = 'porcelain #ece7da'; v.cyl(0, .02, .64, .72, .14, c='wood #4a2a1a'); v.box(-.05, .05, .72, .86, -.03, .07, 'gold #d9a441'); v.box(-.10, -.05, .72, .80, -.02, .06, 'gold #c8923a'); v.box(.05, .10, .72, .80, -.02, .06, 'gold #c8923a'); v.g.lathe([(0, 0), (.10, .0), (.155, .07), (.165, .14), (.13, .24), (.06, .295), (0, .30)], (0, -.02, .72), m='glass', c=(.9, .96, 1, .12), seg=30, a=50)
    v.ball(-1.0, .83, 0, .13, .13, .15, c=S); v.box(-1.07, -.93, .64, .76, .0, .13, S); [v.ball(-1.0 + s * .055, .84, .135, .035, c='matt #2a2622') for s in (-1, 1)]; v.box(-1.015, -.985, .755, .80, .13, .16, 'matt #2a2622')
    G = 'gold #d2a04a'; v.box(.90, 1.14, .74, .84, -.04, .06, G, r=.03); [v.box(x, x + .035, .64, .76, z, z + .035, G) for x in (.91, 1.09) for z in (-.03, .025)]; v.ball(1.14, .90, .01, .085, c=GD); v.ball(1.18, .90, .02, .055, c=G); v.tube([(.90, .82, .01), (.83, .88, .01), (.84, .97, .01)], [.012, .012], G)
    for x, y, h, w, c in ((-1.30, 1.205, .30, .05, '#7b2d32'), (-1.245, 1.205, .27, .06, '#2d4a6b'), (-1.18, 1.205, .32, .045, '#d9c9a0'), (-1.13, 1.205, .25, .055, '#3c5a44')): v.box(x, x + w, y, y + h, -.16, .10, 'leather ' + c)
    v.ring(.10, .022, -.75, 1.33, 0, G, ax='z'); v.lathe([(.12, 1.205), (.05, 1.24), (.04, 1.32), (.14, 1.48), (.12, 1.56), (.13, 1.58)], 0, 0, 'porcelain #3b6fa0'); v.box(.85, 1.2, 1.205, 1.45, -.08, .06, 'wood #6a4022'); v.cyl(1.025, .065, 1.33 - .10, 1.33 + .10, .10, c='porcelain #f7f3e6', ax='z') if 0 else v.box(.93, 1.12, 1.24, 1.42, .06, .0725, 'porcelain #f7f3e6'); v.box(1.02, 1.03, 1.33, 1.40, .0725, .085, 'matt #222'); v.box(1.02, 1.08, 1.32, 1.33, .0725, .085, 'matt #222')
    for x, c in ((-1.2, '#c86a4a'), (-.85, '#e2c06a'), (-.1, '#7fa9a0'), (.25, '#b08ab0'), (.85, '#d8dfe6'), (1.2, '#c86a4a')): v.lathe([(.05, 1.765), (.09, 1.84), (.05, 1.93), (.03, 2.0), (.045, 2.03)], x, 0, 'porcelain ' + c)


@thing('calm_daybed', cell=.0125, far='half')
def daybed(v):
    """a low bed on a frame of gilt wood, bolsters at both ends; one lies at .62"""
    v.box(-1.05, 1.05, .10, .30, -.75, .75, LQ); v.box(-1.06, 1.06, .2875, .3125, -.76, .76, GOLD); [v.lathe([(.05, 0), (.07, .05), (.05, .10)], s * .92, z, GOLD) for s in (-1, 1) for z in (-.62, .62)]
    v.box(-1.02, 1.02, .3125, .56, -.72, .72, IV, r=.05); [v.box(x - .006, x + .006, .5475, .575, -.70, .70, IVD, mode='paint') for x in (-.51, 0, .51)]; [v.cyl(-.66, s * .89, 0, 1.32, .13, c=IVD, ax='z') if 0 else v.sdf(lambda x, y, z, s=s: (np.hypot(x - s * .88, y - .69) < .13) & (np.abs(z) < .64), (s * .88 - .15, .54, -.66), (s * .88 + .15, .84, .66), bands(lambda x, y, z: np.where(np.abs(np.abs(z) - .56) < .02, 1, 0), IV, GOLD)) for s in (-1, 1)]
    v.box(-1.05, 1.05, .56, 1.12, -.75, -.62, IV, r=.05); v.box(-1.05, 1.05, 1.12, 1.145, -.74, -.63, GOLD); v.box(-.50, -.12, .56, .92, -.60, -.44, 'cloth #e9e2d2', r=.05); v.box(.06, .46, .56, .92, -.60, -.44, 'cloth #cfc4ae', r=.05)


@thing('calm_table', cell=.0125, far='half')
def table(v):
    """a long table of white lacquer laid for eight, orchids and candles down its middle"""
    v.box(-2.5, 2.5, .70, .76, -.55, .55, LQ, r=.01); v.box(-2.505, 2.505, .6875, .70, -.555, .555, GOLD); v.box(-2.3, 2.3, .60, .6875, -.42, .42, LQD)
    for x in (-1.9, 1.9): v.lathe([(.36, 0), (.36, .04), (.10, .12), (.07, .32), (.12, .48), (.20, .60)], x, 0, LQ); v.lathe([(.365, .02), (.365, .04)], x, 0, GOLD, hole=.33); v.lathe([(.09, .30), (.09, .33)], x, 0, GOLD)
    v.box(-2.2, 2.2, .76, .765, -.14, .14, 'cloth #d9c79a')
    for i in range(4):
        x = -1.8 + 1.2 * i
        for s in (-1, 1): v.lathe([(.14, .76), (.15, .7725)], x, s * .36, 'porcelain #f7f4ec'); v.lathe([(.15, .765), (.15, .7725)], x, s * .36, GOLD, hole=.137); v.lathe([(.085, .7725), (.09, .785)], x, s * .36, 'porcelain #e3e6e4'); [v.box(x + d - .006, x + d + .006, .76, .77, s * .36 - .10, s * .36 + .10, GOLD) for d in (-.19, .19, .215)]; v.g.lathe([(0, 0), (.035, .002), (.006, .01), (.005, .09), (.035, .12), (.045, .17), (.038, .22)], (x + .16, -(s * .20), .76), m='glass', c=(.95, .97, 1, .10), seg=20, a=40)
    for x in (-1.2, 0, 1.2): v.lathe([(.075, .765), (.03, .79), (.02, .95), (.05, .98)], x, 0, GOLD); candle(v, x, 0, .98, .20, .022); flame(v, x, 1.195, 0, .046, .02)
    g = np.random.default_rng(8)
    for x in (-1.8, -.6, .6, 1.8): v.lathe([(.07, .765), (.10, .82), (.08, .86)], x, 0, 'porcelain #f0ece0'); [v.ball(x + float(a), .90 + float(b), float(c), .034, .028, .034, c=('petal #ffffff', 'petal #f6e6ee', 'petal #f3d27a')[k % 7 // 3]) for k, (a, b, c) in enumerate(zip(g.normal(0, .07, 26), g.uniform(0, .13, 26), g.normal(0, .06, 26)))]


@thing('calm_piano', cell=.0125, seed=1, far='half')
def piano(v): grand_piano(v, 'lacquer #f6f3ec', 'lacquer #e2ddd0')


# ── the spa ──
@thing('calm_bed', cell=.0125, far='half')
def bed(v):
    """a bench for hands and oil: teak, a mattress under linen, a roll for the neck, a folded towel, warm stones, an orchid"""
    for s in (-1, 1): [v.box(s * .36 - .04, s * .36 + .04, 0, .54, z - .04, z + .04, TEAKY) for z in (-.86, .86)]; v.box(s * .36 - .025, s * .36 + .025, .16, .21, -.86, .86, TEAKZ); v.box(s * .40 - .025, s * .40 + .025, .46, .56, -.95, .95, TEAKZ)
    v.box(-.36, .36, .20, .225, -.84, .84, TEAKZ); v.box(-.42, .42, .50, .55, -.96, .96, TEAKZ); v.box(-.40, .40, .55, .67, -.94, .94, LINEN, r=.03); v.box(-.43, .43, .52, .68, -.30, .92, 'cloth #a9c0a4', r=.02); v.box(-.435, .435, .54, .56, -.30, .92, 'cloth #8aa586', mode='paint')
    v.sdf(lambda x, y, z: (np.hypot(y - .745, z + .74) < .085) & (np.abs(x) < .32), (-.34, .64, -.84), (.34, .84, -.64), bands(lambda x, y, z: np.where(np.abs(np.abs(x) - .24) < .02, 1, 0), LINEN, 'cloth #a9c0a4')); [v.box(-.26, .26, .68 + .05 * k, .72 + .05 * k, .42, .76, (LINEN, 'cloth #e9e2d2', LINEN)[k], r=.02) for k in range(3)]
    for z, r in ((-.12, .065), (.06, .058), (.22, .05)): v.ball(0, .69, z, r, .028, r * .8, c='lacquer #2a2c2c')
    for k, x in enumerate((-.20, 0, .20)): v.box(x - .08, x + .08, .23, .31 + .02 * k, -.3, .3, (LINEN, 'cloth #e5dcc8', LINEN)[k], r=.03)
    v.ball(.0, .84, .60, .03, .02, .03, c='petal #f7d36a'); [v.ball(.055 * math.cos(a), .84, .60 + .055 * math.sin(a), .040, .012, .040, c='petal #ffffff') for a in np.arange(5) * 1.2566]


@thing('calm_robes', cell=.0125, far='half')
def robes(v):
    """a rack of teak: white robes on it, slippers and rolled towels under them"""
    for s in (-1, 1): v.box(s * .97 - .03, s * .97 + .03, 0, 1.92, -.03, .03, TEAKY); v.box(s * .97 - .04, s * .97 + .04, 0, .05, -.27, .27, TEAKZ)
    v.box(-1.05, 1.05, 1.86, 1.92, -.04, .04, TEAK); v.box(-.97, .97, .34, .38, -.22, .22, TEAK); v.box(-.97, .97, .12, .15, -.22, .22, TEAK); v.cyl(0, 1.74, -.96, .96, .014, c=GOLD, ax='x')
    for i in range(5):
        x = -.74 + .37 * i; c, d = ((LINEN, LINEND), ('cloth #cfdccb', 'cloth #b4c4b0'))[i % 3 == 1]; v.sdf(lambda X, Y, Z, x=x: (np.abs(X - x) < .055 + .028 * np.cos((Z + .1 * i) * 38) * np.clip((1.5 - Y) / .7, 0, 1) + .012 * np.clip((1.6 - Y), 0, 1)) & (np.abs(Z) < np.clip(.06 + (1.70 - Y) * 1.6, 0, .225) + .02 * np.clip(1.6 - Y, 0, 1)) & (Y < 1.70) & (Y > .56 + .02 * (i % 3)), (x - .14, .5, -.3), (x + .14, 1.72, .3), c)
        v.box(x - .10, x + .10, 1.10, 1.15, -.26, .26, d, mode='paint'); v.tube([(x, 1.69, 0), (x, 1.76, 0), (x, 1.775, .015)], .008, GOLD)
    for i in range(6): v.sdf(lambda X, Y, Z, q=-.78 + .31 * i: (np.hypot(X - q, Y - .455) < .075) & (np.abs(Z) < .19), (-.9 + .31 * i, .37, -.2), (-.66 + .31 * i + .05, .54, .2), bands(lambda X, Y, Z, q=-.78 + .31 * i: np.where(np.mod(np.hypot(X - q, Y - .455), .03) < .011, 1, 0), LINEN, LINEND))
    for i in range(5): [v.box(-.80 + .38 * i + s * .055 - .04, -.80 + .38 * i + s * .055 + .04, .15, .185, -.13, .13, LINEN, r=.02) for s in (-1, 1)]; [v.box(-.80 + .38 * i + s * .055 - .04, -.80 + .38 * i + s * .055 + .04, .185, .215, .0, .12, 'cloth #a9c0a4', r=.012) for s in (-1, 1)]


@thing('calm_lanterns', cell=.0125, far='half')
def lanterns(v):
    """three lanterns of teak and paper standing together"""
    for x, z, h in ((-.12, -.16, .95), (.24, .02, .62), (-.18, .24, .38)):
        e = .13; v.box(x - e + .02, x + e - .02, .06, h - .05, z - e + .02, z + e - .02, 'soft #ffd79a'); [v.box(x + a * e - .015, x + a * e + .015, 0, h, z + b * e - .015, z + b * e + .015, TEAKY) for a in (-1, 1) for b in (-1, 1)]; v.box(x - e - .02, x + e + .02, h - .05, h, z - e - .02, z + e + .02, TEAK); v.box(x - e - .01, x + e + .01, .03, .07, z - e - .01, z + e + .01, TEAK)
        for y in np.arange(.07 + (h - .12) / 3, h - .10, (h - .12) / 3): v.box(x - e + .01, x + e - .01, y - .006, y + .006, z - e + .008, z + e - .008, TEAK)
        for a in (-1, 1): v.box(x + a * .045 - .006, x + a * .045 + .006, .06, h - .05, z - e + .008, z + e - .008, TEAKY); v.box(x - e + .008, x + e - .008, .06, h - .05, z + a * .045 - .006, z + a * .045 + .006, TEAKY)


@thing('calm_lotus', cell=.0125, far='half')
def lotus(v):
    """a lotus of paper that floats, a light in it"""
    for n, r, h, l, c in ((9, .155, .03, .10, 'petal #f7c9d6 dye'), (8, .11, .065, .085, 'petal #fbdfe6 dye'), (6, .065, .10, .065, 'petal #fff2ee dye')):
        for k in range(n): a = 2 * math.pi * (k + .5 * (r < .15)) / n; v.at(ry=0); v.ball(r * math.cos(a), h, r * math.sin(a), .042, .05, .042, c=c); v.ball(r * 1.25 * math.cos(a), h + .035, r * 1.25 * math.sin(a), .022, .032, .022, c=c)
    v.lathe([(.22, 0), (.23, .0125)], c='leaf #4f8a4a'); v.cyl(0, 0, .02, .13, .04, c='soft #ffe2a4'); flame(v, 0, .14, 0, .05, .022)


@thing('calm_stones', cell=.0125, far='half')
def stones(v):
    """river stones laid one on another"""
    y = 0
    for k, (r, h, dx, dz, c) in enumerate(((.36, .11, 0, 0, '#74776f'), (.28, .095, .03, -.02, '#8f9288'), (.21, .08, -.03, .02, '#62655f'), (.145, .06, .02, 0, '#a3a69b'), (.085, .045, 0, .01, '#7d8078'))): v.ball(dx, y + h, dz, r, h, r * .84, c=speck('stone ' + c, 'stone ' + c, 'stone #868980', w=(4, 3, 1)), p=2.3); y += h * 1.86
    g = np.random.default_rng(3); [v.ball(float(.40 * math.cos(a)), .05, float(.38 * math.sin(a)), .09, .055, .075, c='stone ' + ('#9da094', '#6c6f68', '#83867d')[k % 3]) for k, a in enumerate(np.linspace(.3, 5.6, 8) + g.uniform(-.1, .1, 8))]


@thing('calm_tea', cell=.0125, far='half')
def tea(v):
    """what stands on the counter: a cast pot, cups, jars of leaves, ginger, mint, a bowl of lemons"""
    v.box(-1.35, -.55, 0, .02, -.2, .2, TEAK); v.lathe([(.06, .02), (.12, .06), (.135, .11), (.10, .17), (.05, .185)], -1.10, 0, 'iron #2b2f2e'); v.ball(-1.10, .20, 0, .022, c='iron #2b2f2e'); v.tube([(-.98, .10, 0), (-.90, .15, 0), (-.88, .18, 0)], [.022, .013], 'iron #2b2f2e'); v.ring(.11, .010, -1.10, .20, 0, GD, ax='z')
    for x, z in ((-.78, -.08), (-.66, .06), (-.80, .10)): v.lathe([(.028, .02), (.045, .05), (.045, .085)], x, z, 'porcelain #dfe6da', hole=[(0, .02), (.03, .05), (.036, .085)]); v.cyl(x, z, .065, .07, .034, c='lacquer #b8752c')
    for k, (x, c) in enumerate(((-.28, '#6f8a3c'), (-.06, '#c98a3a'), (.16, '#8c3f34'), (.38, '#3f5a34'))): v.cyl(x, -.10, 0, .20, .075, c='matt ' + c); v.g.lathe([(.082, 0), (.082, .25), (.06, .27)], (x, .10, 0), m='glass', c=(.95, .98, .96, .10), seg=24, a=40); v.lathe([(.07, .26), (.085, .27), (.085, .30), (.03, .32)], x, -.10, TEAKY)
    v.lathe([(.09, 0), (.18, .06), (.20, .10)], .80, 0, 'porcelain #e9ece4', hole=[(0, .02), (.15, .05), (.185, .10)]); [v.ball(.80 + a, .10 + b, d, .045, .04, .04, c='soft #f2cf3a') for a, b, d in ((-.08, 0, 0), (.06, 0, .06), (.05, .0, -.07), (0, .055, 0))]
    v.lathe([(.05, 0), (.075, .10), (.06, .16)], 1.20, .02, 'stone #9b9d93'); g = np.random.default_rng(4); [v.ball(1.20 + float(a), .20 + float(b), .02 + float(c), .028, .018, .028, c=('leaf #5a9a48', 'leaf #4a8440')[k % 2]) for k, (a, b, c) in enumerate(zip(g.normal(0, .055, 30), g.uniform(0, .16, 30), g.normal(0, .055, 30)))]


@thing('calm_bamboo', cell=.025, seed=7, far='half')
def bamboo(v):
    """stems of bamboo out of the ground, 3.6 high, on 1.6 m"""
    rng = v.rng; G = ['leaf #6f9a44', 'leaf #83ad52', 'leaf #577f38', 'leaf #97bd63']
    for i in range(12):
        x = -.74 + .135 * i + rng.uniform(-.03, .03); z = rng.uniform(-.17, .17); h = rng.uniform(2.6, 3.6); lx, lz = rng.uniform(-.22, .22), rng.uniform(-.12, .20); at_ = lambda y: np.array([x + lx * (y / 3) ** 2, y, z + lz * (y / 3) ** 2]); c = ('leaf #8fae4e', 'leaf #7b9c44', 'leaf #a7bc5e')[i % 3]; v.tube([at_(y) for y in np.linspace(0, h, 14)], [.024, .013], c)
        for j, y in enumerate(np.arange(.30 + .05 * (i % 4), h, .27)):
            p = at_(y); v.box(p[0] - .027, p[0] + .027, y, y + .0125, p[2] - .027, p[2] + .027, 'leaf #dcd89c')
            if y < 1.1: continue
            for k in range(3 if y < h - .5 else 5): a = rng.uniform(0, 6.28); L = rng.uniform(.16, .28); q = p + np.array([math.cos(a) * L, rng.uniform(-.10, .06), math.sin(a) * L]); v.tube([p, (p + q) / 2 + np.array([0, .05, 0]), q], [.010, .016, .006], G[int(rng.integers(4))])


@thing('calm_sofa', cell=.0125, far='half')
def sofa(v):
    """a long white sofa, one smooth curve from arm to arm, on a foot of gold"""
    v.box(-1.22, 1.22, 0, .05, -.36, .36, GOLD); v.box(-1.36, 1.36, .05, .32, -.45, .46, IV, r=.04)
    v.sdf(lambda x, y, z: ((z < -.24) | (np.abs(x) > 1.16)) & (np.abs(x) < 1.40) & (z > -.50) & (z < .47) & (y < .62 + .30 * np.clip((-z + .10) / .5, 0, 1) - .10 * (np.abs(x) / 1.4) ** 4) & (y > .2), (-1.42, .2, -.52), (1.42, 1.0, .5), IV); [v.box(x - .56, x + .56, .32, .50, -.26, .44, IV, r=.05) for x in (-.575, .575)]
    v.box(-1.405, 1.405, .30, .3125, -.505, .475, GOLD, mode='paint'); [v.box(x - .20, x + .20, .50, .86, -.24, -.10, c, r=.05) for x, c in ((-.88, 'cloth #d9c79a'), (-.42, 'cloth #ffffff'), (.90, 'cloth #cfc9bb'))]
