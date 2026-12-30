"""Statues: broad planes, eyes and horns drawn on purpose, both halves the same"""
from vkit import *
SAND = grain('stone #d9bd88', 'stone #cfb27c', 'stone #e0c693', ax='x', n=14, thick=2, w=(6, 3, 2)); SHADE = 'stone #b89a66'; DARK = 'stone #7d6544'; HORN = 'stone #c7a873'
GREY = speck('stone #a08767', 'stone #977e5f', 'stone #a98f6e', w=(6, 2, 2)); GD = 'stone #7f6a4f'; GL = 'stone #b59c7b'; IVORY = 'porcelain #efe6d2'


PALE = speck('stone #cbb88f', 'stone #c3ae83', 'stone #d2c29c', 'stone #baa477', w=(7, 3, 3, 1)); FOLD = 'stone #bfa673'; GILT = 'gold #cda45a'; ROBE = speck('lacquer #a01c28', 'lacquer #8e1622', w=(3, 1))


@thing('stone_elephant', far='half')
def elephant(v):
    """sitting, the trunk raised for luck, dressed for a feast"""
    v.box(-.80, .80, 0, .10, -1.35, 1.35, SHADE); v.box(-.75, .75, .10, .15, -1.30, 1.30, PALE); v.box(-.75, .75, .075, .10, -1.30, 1.30, GILT)
    v.ball(0, .66, -.52, .54, .54, .60, PALE, p=2.4); v.ball(0, 1.04, -.08, .50, .60, .52, PALE, p=2.4)
    for s in (-1, 1):
        v.ball(s * .47, .46, -.28, .24, .34, .46, PALE, p=2.5); v.box(s * .30, s * .68, .15, .32, -.10, .34, PALE, r=.06)      # thighs and hind feet
        v.lathe([(.205, .15), (.185, .24), (.165, .50), (.18, .90), (.21, 1.15)], s * .30, .50, PALE, sq=2.4)      # forelegs
        for x, z in [(s * (.36 + .10 * k), .35) for k in range(3)] + [(s * (.20 + .10 * k), .675 + .0125 * (k == 1)) for k in range(3)]: v.box(x - .035, x + .035, .15, .225, z - .02, z + .02, IVORY)
        v.lathe([(.20, .30), (.20, .375)], s * .30, .50, GILT, sq=2.4); v.lathe([(.205, .3375), (.205, .35)], s * .30, .50, ROBE, sq=2.4)
    v.tube([(0, .62, -1.10), (0, .40, -1.20), (0, .24, -1.15)], (.05, .035, .05), PALE)
    # the cloth over the back, with a hem of gold and tassels
    over = lambda x, y, z: (y > .58 + .02 * np.cos(z * 30)) & (z < .12) & (z > -.86) & (np.abs(x) > -1); hem = lambda x, y, z: (y < .68) | (z > .05) | (z < -.79)
    v.sdf(over, (-.8, .5, -.9), (.8, 1.75, .13), bands(lambda x, y, z: np.where(hem(x, y, z), 2, np.where((np.floor(z / .10) + np.floor(y / .10)) % 2 == 0, 0, 1)), 'lacquer #a01c28', 'lacquer #8a1420', GILT), 'paint')
    # head: a wide brow of two domes, thin ears spread to the sides
    v.ball(0, 1.62, .46, .37, .42, .38, PALE, p=2.4); v.ball(0, 1.42, .62, .27, .24, .28, PALE, p=2.2); v.ball(0, 1.27, .78, .13, .07, .15, FOLD)
    ear = [(.28, 1.92), (.42, 2.06), (.64, 2.08), (.82, 1.94), (.88, 1.70), (.80, 1.44), (.64, 1.22), (.52, 1.18), (.42, 1.34), (.30, 1.46)]; m = np.mean(ear, 0); small = [tuple(m + (np.array(q) - m) * .74) for q in ear]
    for s in (-1, 1):
        v.ball(s * .16, 1.96, .44, .20, .17, .22, PALE); v.poly([(s * x, y) for x, y in ear], .30, .375, PALE); v.poly([(s * x, y) for x, y in small], .375, .40, 'stone #c79f78')
        v.box(s * .23, s * .30, 1.65, 1.725, .74, .815, 'porcelain #f4ecd8'); v.box(s * .235, s * .275, 1.65, 1.70, .79, .825, 'plastic #17130f'); v.box(s * .20, s * .325, 1.725, 1.75, .72, .8375, FOLD)
        v.tube([(s * .20, 1.44, .80), (s * .27, 1.26, 1.00), (s * .29, 1.24, 1.18), (s * .27, 1.33, 1.32)], (.060, .055, .045, .03), IVORY, n=16); v.tube([(s * .215, 1.41, .84), (s * .24, 1.34, .92)], .075, GILT)
    way = [(0, 1.58, .78), (0, 1.44, 1.00), (0, 1.47, 1.17), (0, 1.68, 1.26), (0, 1.95, 1.23), (0, 2.16, 1.10), (0, 2.27, 1.13)]; v.tube(way, (.18, .155, .135, .115, .10, .085, .095), PALE, n=30)
    P = spline(np.array(way, float), 60)
    for k in range(16, 56, 5): t = P[k + 1] - P[k]; t /= np.linalg.norm(t); v.sdf(lambda x, y, z, c=P[k], t=t: (np.abs((y - c[1]) * t[1] + (z - c[2]) * t[2]) < .0135) & (np.hypot(y - c[1], z - c[2]) < .2), (-.2, P[k][1] - .2, P[k][2] - .2), (.2, P[k][1] + .2, P[k][2] + .2), FOLD, 'paint')
    v.sdf(lambda x, y, z: (y > 2.255) & (np.hypot(x, z - 1.13) < .05), (-.1, 2.2, 1.0), (.1, 2.4, 1.25), 'stone #8d7349', 'paint')
    # gold on the brow, a red stone in it, a chain round the neck
    front = lambda w: (lambda x, y, z: (np.abs(x) < w(y)) & (z > .40)); v.sdf(front(lambda y: np.where(y > 1.78, .15, .15 - (1.78 - y) * .9)), (-.2, 1.62, .4), (.2, 2.2, .9), GILT, 'paint'); v.sdf(front(lambda y: .05 - np.abs(y - 1.83) * .8), (-.1, 1.75, .4), (.1, 1.9, .9), 'lacquer #b01624', 'paint')
    v.sdf(lambda x, y, z: (y > 1.94) & (y < 1.99) & (z > .20), (-.4, 1.9, .2), (.4, 2.05, .9), GILT, 'paint'); v.sdf(lambda x, y, z: np.abs(y - 1.17 - .9 * np.abs(x) ** 2) < .035, (-.42, .9, .14), (.42, 1.5, .85), GILT, 'paint'); v.ball(0, 1.08, .47, .06, .07, .05, GILT); v.mirror()


@thing('ram_sphinx', far='half')
def ram(v):
    v.box(-.55, .55, 0, .30, -1.275, 1.275, SAND); v.box(-.525, .525, .30, .35, -1.25, 1.25, SAND); v.box(-.56, .56, .15, .175, -1.3, 1.3, SHADE, mode='paint')
    v.ball(0, .72, -.30, .36, .40, .78, SAND, p=3); v.ball(0, .85, .28, .33, .48, .36, SAND, p=3)
    for s in (-1, 1):
        v.ball(s * .31, .62, -.70, .17, .29, .37, SAND, p=3); v.box(s * .22, s * .45, .35, .475, -.80, -.15, SAND, r=.04); v.box(s * .14, s * .38, .35, .55, .20, 1.10, SAND, r=.05); v.box(s * .12, s * .40, .35, .50, .95, 1.20, SAND, r=.04)
        for k in (.20, .26, .32): v.box(s * k, s * (k + .02), .35, .45, 1.10, 1.21, SHADE, mode='paint')
        v.sdf(lambda x, y, z: np.abs(np.hypot((y - .62) / .29, (z + .70) / .37) - .93) < .035, (min(s * .3, s * .5), .35, -1.1), (max(s * .3, s * .5), .95, -.3), SHADE, 'paint')
    v.box(-.20, .20, .55, 1.15, .45, .66, SAND, r=.05); [v.box(-.20, .20, y, y + .025, .55, .68, SHADE, mode='paint') for y in np.arange(.60, 1.1, .075)]      # fleece on the breast
    v.ball(0, 1.28, .50, .20, .24, .24, SAND, p=2.8); v.box(-.125, .125, 1.10, 1.32, .60, .90, SAND, r=.05); v.box(-.10, .10, 1.10, 1.15, .84, .925, SHADE); v.box(-.10, .10, 1.175, 1.20, .80, .93, DARK, mode='paint')
    for s in (-1, 1):
        v.box(s * .05, s * .075, 1.225, 1.25, .87, .93, DARK, mode='paint'); v.box(s * .15, s * .225, 1.325, 1.375, .60, .725, DARK, mode='paint'); v.box(s * .125, s * .225, 1.375, 1.40, .58, .74, SAND)
        P = [(s * (.16 + .13 * min(1, t * 2)), 1.33 + (.22 - .13 * t) * math.cos(a), .40 + (.22 - .13 * t) * math.sin(a)) for t in np.linspace(0, 1, 60) for a in (.35 - t * 6.6,)]
        for i, (q, w) in enumerate(zip(P[:-1], P[1:])): v.tube([q, w], .088 - .045 * i / 60, SHADE if i % 8 == 7 else HORN)
    v.line([(.14, .60, -1.05), (.42, .45, -1.05), (.45, .40, -.75)], SAND, w=3)


@thing('mummy_figure', far='half', cell=.0125)
def mummy(v):
    """wrapped from head to foot, a tray of souvenirs in the hands"""
    A, B, C = 'cloth #dccfae', 'cloth #c6b78f', 'cloth #a39366'
    def wrap(i, j, k, x, y, z): t = y + .30 * x * np.where(np.floor(y / .22) % 2 == 0, 1, -1) + .10 * z; f = (t / .05) % 1; return (A, B, C), np.where(f < .24, 2, np.where(np.floor(t / .05) % 3 == 0, 1, 0))
    v.lathe([(.33, 0), (.33, .0625), (.30, .075)], c='stone #cbb384'); W = wrap; y0 = .075
    for s in (-1, 1): v.lathe([(.085, y0), (.075, .25), (.095, .55), (.115, .88)], s * .115, 0, W, sq=3); v.box(s * .04, s * .19, y0, .15, -.08, .16, W, r=.025)
    v.lathe([(.225, .82), (.205, .95), (.215, 1.15), (.255, 1.36), (.22, 1.44), (.09, 1.49)], c=W, sq=3.2); v.sdf(lambda x, y, z: np.abs(z) > .165, (-.3, .82, -.3), (.3, 1.5, .3), None, 'cut')
    v.cyl(0, 0, 1.45, 1.54, .07, c=W); v.ball(0, 1.65, .01, .115, .145, .125, W, p=2.7)
    v.box(-.085, .085, 1.6625, 1.7, .08, .16, 'cloth #3a3222', mode='paint'); [v.box(s * .03, s * .06, 1.675, 1.6875, .10, .16, 'soft #ffe28a', mode='paint') for s in (-1, 1)]
    for s in (-1, 1): v.tube([(s * .27, 1.36, 0), (s * .31, 1.12, .02), (s * .26, 1.06, .20), (s * .20, 1.06, .33)], (.07, .06, .055, .05), W, n=20); v.ball(s * .20, 1.06, .36, .055, .05, .06, W)
    v.box(-.225, .225, 1.05, 1.0625, .225, .4875, 'wood #6b4327'); [v.box(q[0], q[1], 1.05, 1.15, z[0], z[1], 'wood #5e3a20') for q, z in (((-.225, .225), (.225, .2375)), ((-.225, .225), (.475, .4875)), ((-.225, -.2125), (.225, .4875)), ((.2125, .225), (.225, .4875)))]
    for i, c in enumerate(('lacquer #b41a1a', 'paint #f2efe6', 'lacquer #1f5ab0', 'gold #cda45a', 'lacquer #1d6a63', 'lacquer #e08a1c')): x = -.19 + (i % 3) * .13; z = .25 + (i // 3) * .1125; v.box(x, x + .10, 1.0625, 1.1875 + .0125 * (i % 2), z, z + .10, c)
    v.box(.26, .285, .62, 1.05, -.03, -.0125, A); v.box(-.10, -.075, .60, .82, .165, .1775, A)      # loose ends


@thing('chess_knight', far='half')
def knight(v):
    """a horse's head after the usual chess set: broad cheeks, a long straight nose, an even row of mane"""
    K = 'lacquer #1b1c20'; L = 'lacquer #34363d'; G = 'gold #cda45a'
    v.lathe([(.40, 0), (.40, .10), (.36, .125), (.36, .20), (.30, .25), (.25, .35), (.25, .425), (.30, .45), (.30, .50)], c=K); v.lathe([(.4125, .0375), (.4125, .0625)], c=G); v.lathe([(.3125, .4625), (.3125, .4875)], c=G)
    neck = [(-.27, .49), (.23, .49), (.22, .62), (.16, .76), (.14, .88), (.20, 1.0), (.16, 1.30), (.06, 1.46), (-.08, 1.44), (-.20, 1.30), (-.28, 1.06), (-.30, .78)]; nose = [(.02, .98), (.20, .93), (.40, .86), (.50, .87), (.535, .93), (.50, 1.03), (.36, 1.20), (.18, 1.40), (.04, 1.42)]
    v.poly(neck, -.125, .125, K, 'x'); v.poly([(z * .93 - .005, y) for z, y in neck], -.175, .175, K, 'x'); v.poly(nose, -.10, .10, K, 'x'); v.poly([(.04, 1.02), (.20, .95), (.27, 1.02), (.25, 1.18), (.12, 1.30), (.04, 1.26)], -.15, .15, K, 'x')
    for i in range(9): y = .60 + i * .10; z = (-.30, -.31, -.31, -.30, -.28, -.25, -.20, -.12, -.03)[i]; v.box(-.05, .05, y, y + .075, z - .05, z + .05, L)      # mane
    for s in (-1, 1):
        v.box(s * .05, s * .125, 1.40, 1.525, -.025, .05, K); v.box(s * .075, s * .10, 1.525, 1.575, -.025, .025, K); v.box(s * .075, s * .10, 1.425, 1.525, .05, .075, L)      # ears
        v.box(s * .125, s * .175, 1.175, 1.225, .20, .275, G); v.box(s * .15, s * .175, 1.2, 1.225, .225, .25, 'lacquer #0b0b0d'); v.box(s * .125, s * .175, 1.225, 1.25, .175, .275, L)      # eye under its brow
        v.box(s * .075, s * .1125, .95, .975, .45, .50, L); v.box(s * .075, s * .1125, .90, .925, .35, .525, G, mode='paint'); v.box(s * .125, s * .20, 1.0, 1.025, .10, .25, L, mode='paint')      # nostril, mouth, cheek

