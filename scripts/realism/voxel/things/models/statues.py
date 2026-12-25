"""Statues: broad planes, eyes and horns drawn on purpose, both halves the same"""
from vkit import *
SAND = grain('stone #d9bd88', 'stone #cfb27c', 'stone #e0c693', ax='x', n=14, thick=2, w=(6, 3, 2)); SHADE = 'stone #b89a66'; DARK = 'stone #7d6544'; HORN = 'stone #c7a873'
GREY = speck('stone #a08767', 'stone #977e5f', 'stone #a98f6e', w=(6, 2, 2)); GD = 'stone #7f6a4f'; GL = 'stone #b59c7b'; IVORY = 'porcelain #efe6d2'


@thing('stone_elephant', cell=.05, far='half')
def elephant(v):
    v.box(-.80, .80, 0, .10, -1.35, 1.35, GD); v.box(-.75, .75, .10, .15, -1.30, 1.30, GL)
    for s in (-1, 1):      # sitting: thighs, hind feet, straight forelegs with nails
        v.ball(s * .50, .55, -.55, .30, .42, .52, GREY, p=2.8); v.box(s * .30, s * .70, .15, .35, -.35, .30, GREY, r=.05); [v.box(s * a, s * (a + .05), .15, .25, .25, .35, IVORY) for a in (.35, .45, .60)]
        v.lathe([(.225, .15), (.20, .30), (.20, 1.0), (.25, 1.25)], s * .40, .55, GREY, sq=3); [v.box(s * a, s * (a + .05), .15, .25, .70, .80, IVORY) for a in (.30, .40, .50)]
    v.ball(0, .85, -.35, .62, .70, .75, GREY, p=2.6); v.ball(0, 1.15, .20, .55, .55, .50, GREY, p=2.6); v.box(-.05, .05, .15, .60, -1.20, -1.15, GD); v.ball(0, .18, -1.2, .10, c=GD)
    v.ball(0, 1.70, .65, .42, .46, .42, GREY, p=2.6); v.ball(0, 2.05, .60, .30, .22, .28, GREY, p=2.6)      # head and crown
    for s in (-1, 1):
        v.box(s * .40, s * .80, 1.35, 2.05, .35, .45, GREY); v.box(s * .45, s * .85, 1.50, 1.95, .35, .45, GREY); v.box(s * .45, s * .70, 1.45, 1.90, .45, .50, GL); v.box(s * .40, s * .55, 1.25, 1.35, .35, .45, GREY)      # ears: flat slabs, lighter inside
        v.box(s * .20, s * .30, 1.75, 1.85, 1.0, 1.10, 'stone #e9ddc3'); v.box(s * .20, s * .25, 1.75, 1.85, 1.05, 1.10, 'plastic #17130f'); v.box(s * .15, s * .35, 1.85, 1.90, 1.0, 1.10, GREY)
        v.tube([(s * .25, 1.45, .95), (s * .30, 1.25, 1.20), (s * .30, 1.25, 1.40), (s * .25, 1.40, 1.55)], .055, IVORY, n=12)
    v.tube([(0, 1.65, 1.0), (0, 1.35, 1.20), (0, .95, 1.20), (0, .60, 1.10), (0, .45, 1.20), (0, .60, 1.35)], (.21, .19, .16, .13, .11, .10), GREY, n=24); [v.sdf(lambda x, y, z: z > .9, (-.3, y, .9), (.3, y + .05, 1.45), GD, 'paint') for y in (.80, 1.0, 1.2, 1.4)]
    v.box(-.25, .25, 2.0, 2.05, .30, 1.05, 'gold #dfc28c', mode='paint'); v.box(-.20, .20, 1.85, 2.10, .85, 1.10, 'gold #dfc28c', mode='paint'); v.box(-.05, .05, 1.90, 2.0, .85, 1.15, 'lacquer #a01620', mode='paint'); v.mirror()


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
    for i, c in enumerate(('lacquer #b41a1a', 'paint #f2efe6', 'lacquer #1f5ab0', 'gold #dfc28c', 'lacquer #1d6a63', 'lacquer #e08a1c')): x = -.19 + (i % 3) * .13; z = .25 + (i // 3) * .1125; v.box(x, x + .10, 1.0625, 1.1875 + .0125 * (i % 2), z, z + .10, c)
    v.box(.26, .285, .62, 1.05, -.03, -.0125, A); v.box(-.10, -.075, .60, .82, .165, .1775, A)      # loose ends


@thing('chess_knight', far='half')
def knight(v):
    K = 'lacquer #1b1c20'; L = 'lacquer #2d2f35'; G = 'gold #dfc28c'; v.lathe([(.40, 0), (.40, .10), (.36, .14), (.36, .20), (.29, .26), (.24, .36), (.24, .42), (.29, .44), (.29, .48)], c=K); v.lathe([(.405, .0375), (.405, .0625)], c=G); v.lathe([(.295, .45), (.295, .475)], c=G)
    side = [(-.27, .48), (.21, .48), (.17, .66), (.12, .80), (.20, .92), (.36, .86), (.46, .90), (.48, .98), (.44, 1.08), (.30, 1.24), (.20, 1.38), (.12, 1.46), (.05, 1.45), (-.10, 1.40), (-.22, 1.26), (-.30, 1.02), (-.31, .75)]
    v.poly(side, -.13, .13, K, 'x'); v.poly([(z * .97, y) for z, y in side], -.165, .165, K, 'x', holes=()); v.sdf(lambda x, y, z: (np.abs(x) > .10) & (z > .28 + 0 * y), (-.2, .8, .2), (.2, 1.3, .5), None, 'cut')
    for i in range(7): y = .62 + i * .115; z = -.31 + .04 * abs(i - 2) + max(0, i - 4) * .05; v.box(-.05, .05, y, y + .10, z - .05, z + .06, L)      # mane
    for s in (-1, 1): v.box(s * .05, s * .13, 1.38, 1.56, .0, .08, K); v.box(s * .06, s * .10, 1.56, 1.61, .02, .06, K); v.box(s * .13, s * .175, 1.18, 1.23, .14, .20, G); v.box(s * .08, s * .105, .97, 1.0, .42, .47, L); v.box(s * .10, s * .13, .90, .925, .30, .48, L, mode='paint')
