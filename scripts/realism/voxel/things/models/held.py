"""What people carry: 0, 0, 0 is where the hand holds it (the wheelchair stands on the floor, its wheel turns round 0, 0, 0). The same grips and measures as
../../../people/things.py. One file for all: docs/assets/people/held.vox. The dye is multiplied in: its tones are greys."""
from vkit import *
CH = 'chrome #aeb5be'; CD = 'chrome #6f767f'; GOLD = 'gold #dfc28c'; BK = 'plastic #17181b'; RUB = 'rubber #17181a'
def held(name, cell=.00625, **k): return thing('held_' + name, cell=cell, held=name, far='half', hang=name != 'chair', **k)


@held('drink', cell=.005)
def drink(v):
    h = .128; z = -h / 2; r = .0335; G = v.g; glass = (.90, .95, .95, .13)
    G.lathe([(0, z), (r * .86, z), (r * .90, z + .003), (r, z + h), (r - .0008, z + h + .0008), (r - .0018, z + h), (r * .86, z + .012), (0, z + .011)], seg=28, m='glass', c=glass, a=50)
    G.lathe([(0, z + .0125), (r * .85, z + .0135), (r * .92, z + h * .70), (0, z + h * .70)], seg=24, m='glass', c=(.80, .30, .08, .62), a=50)
    for i, (x, q) in enumerate(((-.012, -.007), (.005, .008), (-.004, -.012))): y = z + h * .62 - i * .02; v.box(x, x + .015, y, y + .015, q, q + .015, 'porcelain #e9f4f8')
    v.lathe([(.0175, -.0025), (.0175, .0025)], r * .95 + .002, z + h, 'leaf #7fae35', 'z'); v.lathe([(.0125, -.0025), (.0125, .0025)], r * .95 + .002, z + h, 'petal #dcea9a', 'z', mode='paint')
    v.box(-.0125, -.0075, z + .02, z + .185, -.0025, .0025, BK)


@held('phone')
def phone(v):
    v.box(-.034375, .034375, -.075, .075, -.0125, -.00625, 'steel #5a5d63'); v.box(-.0344, .0344, -.075, .075, -.00625, 0, 'lacquer #f2f2f2 dye'); v.box(-.028125, .028125, -.06875, .06875, -.0125, -.00625, 'soft #2c6f9c', mode='paint')      # the screen looks at whoever holds it
    for i, c in enumerate(('soft #e9eef2', 'soft #dfc28c', 'soft #e9eef2', 'soft #8fd0ff')): y = .0375 - i * .025; v.box(-.02, .02 - .0125 * (i % 2), y, y + .0125, -.0125, -.00625, c, mode='paint')
    v.box(.00625, .03125, .0375, .0625, 0, .00625, BK); [v.box(x, x + .00625, y, y + .00625, 0, .00625, CH, mode='paint') for x, y in ((.0125, .05), (.01875, .04375))]


@held('tray')
def tray(v):
    v.lathe([(.175, 0), (.18125, .00625)], c='steel #c9cdd2'); v.lathe([(.18125, .00625), (.18125, .01875)], c='steel #c9cdd2', hole=.17); v.lathe([(.1625, 0), (.1625, .00625)], c='rubber #1a1b1e', mode='paint'); G = v.g
    for x, y in ((.055, .050), (-.060, .045), (.070, -.045), (-.050, -.060)):
        G.lathe([(0, 0), (.027, 0), (.028, .0015), (.006, .005), (.0032, .012), (.0032, .070), (.010, .085), (.021, .115), (.0235, .150), (.0205, .195), (.0195, .195), (.0222, .150), (.0195, .116), (.006, .088)], (x, y, .0066), seg=14, m='glass', c=(.90, .95, .95, .14), a=60); G.lathe([(0, .087), (.006, .088), (.0192, .116), (.0218, .150), (.0212, .168), (0, .168)], (x, y, .0066), seg=12, m='glass', c=(.95, .72, .28, .55), a=60)
    G.lathe([(0, 0), (.036, 0), (.038, .078), (.0365, .078), (.034, .010), (0, .010)], (0, -.005, .0066), seg=18, m='glass', c=(.90, .95, .95, .14)); G.lathe([(0, .0105), (.034, .0105), (.0358, .045), (0, .045)], (0, -.005, .0066), seg=16, m='glass', c=(.62, .28, .06, .75)); v.box(-.0125, .00625, .04375, .0625, -.00625, .0125, 'porcelain #e9f4f8')


@held('suitcase', cell=.0125)
def suitcase(v):
    f = -1.0125; b = f + .05; w = .2; z0, z1 = -.15, .0875; C = 'lacquer #f2f2f2 dye'; D = 'lacquer #bdbdbd dye'; v.box(-w, w, b, b + .525, z0, z1, C, r=.025)
    for i in range(7): x = -w + .0375 + i * .05; v.box(x, x + .0125, b + .05, b + .475, z0 - .001, z1 + .001, D, mode='paint')
    m = (z0 + z1) / 2; v.sdf(lambda X, Y, Z: (np.abs(X) > w - .0125) | (Y < b + .0125) | (Y > b + .5125), (-w - .01, b, m - .00625), (w + .01, b + .53, m + .00625), 'steel #b9bcc0', 'paint')
    v.box(-.0625, .0625, b + .5375, b + .55, m - .0125, m + .0125, BK); [v.box(s * .05, s * .0625, b + .525, b + .5375, m - .0125, m + .0125, BK) for s in (-1, 1)]; [v.box(s * .075, s * .0875, b + .525, .0, -.0125, 0, 'chrome #c6c9cc') for s in (-1, 1)]
    v.box(-.1, .1, -.0125, .0125, -.0125, .0125, BK); v.box(.075, .125, b + .4125, b + .4375, z1, z1 + .0125, GOLD); v.box(-.0625, -.0375, b + .44, b + .525, z1 - .0, z1 + .0125, 'paper #f0ece2'); v.box(-.0625, -.0375, b + .4875, b + .5, z1, z1 + .0125, BK, mode='paint')
    for x in (-1, 1):
        for z in (z0 + .05, z1 - .05): v.box(x * .1375, x * .1625, f, b, z - .025, z + .025, RUB); v.box(x * .125, x * .175, b - .0125, b, z - .025, z + .025, 'plastic #2c2f34')


@held('bag')
def bag(v):
    C = 'leather #f2f2f2 dye'; D = 'leather #b4b4b4 dye'; t = -.125
    for i in range(32): y = t - .2 + i * .00625; k = i / 32; w = .14375 - .0125 * k; d = .0575 * (1 - .55 * k ** 2.2); v.sdf(lambda X, Y, Z: (np.abs(X / w) ** 6 + np.abs(Z / d) ** 6) <= 1, (-w, y + .001, -d), (w, y + .006, d), D if i < 2 or i in (24,) else C)
    v.box(-.1375, .1375, t, t + .00625, -.00625, .00625, GOLD)
    for s in (-1, 1): z = s * .034375; v.line([(-.06875, t - .04, z), (-.06875, t + .01, z), (-.05, -.03, s * .0156), (-.0344, -.0032, s * .0094), (.0344, -.0032, s * .0094), (.05, -.03, s * .0156), (.06875, t + .01, z), (.06875, t - .04, z)], D, w=2); [v.box(x - .009, x + .009, t - .07, t - .025, z, z + s * .0125, D) or v.box(x - .009, x + .009, t - .0375, t - .03125, z, z + s * .0125, GOLD, mode='paint') for x in (-.06875, .06875)]
    v.box(-.01875, .01875, t - .075, t - .05, .045, .0563, GOLD)


@held('shopping')
def shopping(v):
    for k, (x, z, w, d, h, c, e) in enumerate(((-.01875, .028, .24, .10, .3125, 'paper #f2f2f2 dye', 'paper #c4c4c4 dye'), (.03125, -.05, .18, .0813, .25, 'paper #f1ece0', 'paper #cfc8b8'))):
        t = -.15 - k * .0125; v.box(x - w / 2, x + w / 2, t - h, t, z - d / 2, z + d / 2, c); v.box(x - w / 2 + .00625, x + w / 2 - .00625, t - .0375, t, z - d / 2 + .00625, z + d / 2 - .00625, mode='cut'); [v.box(s_ * w / 2 + x - .004, s_ * w / 2 + x + .004, t - h, t, z - .0035, z + .0035, e, mode='paint') for s_ in (-1, 1)]; v.box(x - w / 2, x + w / 2, t - .00625, t, z - d / 2, z + d / 2, e, mode='paint')
        for s in (-1, 1): v.line([(x - w * .2, t - .01, z + s * d * .42), (x - w * .2, t + .04, z + s * d * .36), (x * .4 - .02, -.0032, z * .4 + s * .0045), (x * .4 + .02, -.0032, z * .4 + s * .0045), (x + w * .2, t + .04, z + s * d * .36), (x + w * .2, t - .01, z + s * d * .42)], 'cloth #e9e2d2' if k == 0 else 'cloth #1b1c20')
        for i in range(6): a = x - w * .42 + i * w * .14; q = .0125 + .0125 * (i * 7 % 3); v.box(a, a + w * .13, t - .0375, t + q, z - .02 + .01 * (i % 2), z + .02, 'paper #fbf6f0' if i % 2 else 'paper #ece4dc')
        if k == 0: m = t - h * .5; v.box(x - .05, x + .05, m - .05, m + .05, z + d / 2 - .006, z + d / 2 - .001, GOLD, mode='paint'); v.box(x - .0375, x + .0375, m - .0375, m + .0375, z + d / 2 - .006, z + d / 2 - .001, c, mode='paint'); [v.box(x + a, x + a + .0125, m - .025, m + b, z + d / 2 - .006, z + d / 2 - .001, GOLD, mode='paint') for a, b in ((-.0313, .0125), (-.0063, .0275), (.0187, .0125))]; v.box(x - .0313, x + .0312, m - .025, m - .0125, z + d / 2 - .006, z + d / 2 - .001, GOLD, mode='paint')


@held('towel')
def towel(v):
    W = .16875; C = 'cloth #f4f4f4 dye'; D = 'cloth #c2c2c2 dye'
    for r, l, c in ((.034, .3, C), (.045, .275, C)):
        v.sdf(lambda x, y, z: (np.hypot(y + .034, z) <= r + .006) & (np.hypot(y + .034, z) > r - .006) & (y > -.034), (-W, -.034, -.06), (W, .03, .06), c)
        for s in (-1, 1): L = l - (.05 if s < 0 else 0); v.box(-W, W, -L, -.034, s * (r - .006), s * (r + .006), bands(lambda x, y, z: np.where(((y > -L + .025) & (y < -L + .0375)) | ((y > -L + .05) & (y < -L + .0625)), 1, 0), c, D)); v.sdf(lambda x, y, z: np.floor(x / .00625) % 2 == 0, (-W, -L - .0125, min(s * (r - .006), s * (r + .006))), (W, -L, max(s * (r - .006), s * (r + .006))), C)


@held('camera', cell=.005)
def camera(v):
    v.box(-.065, .065, -.035, .035, -.02, .02, 'leather #1b1c1f'); v.box(-.065, .065, .025, .04, -.02, .02, 'steel #6d7076'); v.box(-.02, .025, .04, .06, -.02, .02, 'steel #6d7076'); v.box(-.07, -.04, -.04, .035, -.02, .03, 'leather #131417'); v.lathe([(.0325, .02), (.0325, .035), (.03, .04), (.03, .075)], 0, 0, BK, 'z'); v.lathe([(.0325, .025), (.0325, .03)], 0, 0, 'steel #a4a8ae', 'z', mode='paint'); v.lathe([(.025, .07), (.025, .076)], 0, 0, 'lacquer #16275c', 'z', mode='paint'); v.lathe([(.0125, .07), (.0125, .076)], -.005, .005, 'lacquer #3f63c9', 'z', mode='paint'); v.lathe([(.03, .05), (.03, .055)], 0, 0, 'plastic #33363c', 'z', mode='paint')
    v.box(.035, .055, .04, .05, -.01, .01, CD); v.box(-.055, -.045, .035, .04, .005, .015, 'lacquer #c03a30'); v.box(-.03, .035, -.025, .02, -.02, -.018, 'soft #2c4a66', mode='paint'); [v.line([(s * .067, .03, 0), (s * .085, -.03, -.03), (s * .06, -.13, -.05), (0, -.165, -.055)], 'cloth #f2f2f2 dye', w=2) for s in (-1, 1)]


@held('balloon', cell=.0125)
def balloon(v):
    for x, z, y, c, d in ((0, 0, 1.2, 'lacquer #f2f2f2 dye', 'lacquer #c0c0c0 dye'), (.17, -.06, 1.08, GOLD, 'gold #ae8d5a'), (-.15, -.09, 1.02, 'lacquer #f2f2f2 dye', 'lacquer #c0c0c0 dye')):
        string(v, [(0, 0, 0), (x * .2, (y - .18) * .35, z * .2), (x * .8, (y - .18) * .8, z * .8), (x, y - .17, z)]); v.lathe([(.012, y - .18), (.012, y - .165)] + [(r, y + q) for r, q in ((.055, -.13), (.11, -.055), (.128, .022), (.116, .09), (.074, .134), (.03, .15))], x, z, c); v.box(x - .0125, x + .0125, y - .1875, y - .175, z - .0125, z + .0125, d); v.box(x + .0375, x + .0625, y + .05, y + .0875, z + .05, z + .13, 'lacquer #fbf4f2', mode='paint')


@held('cane')
def cane(v): v.box(-.0094, .0094, -.9, -.0563, -.0094, .0094, 'lacquer #2c1b12'); v.box(-.0094, .0094, -.91875, -.8875, -.0094, .0094, RUB); v.box(-.0125, .0125, -.0563, -.0375, -.0125, .0125, CH); v.ball(0, 0, 0, .0265, c=CH)


@held('broom')
def broom(v):
    v.cyl(0, 0, -1.0, .35, .0125, c='wood #9a7444'); v.cyl(0, 0, .3375, .3625, .0125, c=BK); v.box(-.16875, .16875, -1.0125, -.975, -.025, .025, 'wood #8a6236', r=0); v.cyl(0, 0, -.975, -.94, .0188, c=BK)
    S = speck('cloth #c9a566', 'cloth #b8904e', 'cloth #d8b67a', seed=4); v.sdf(lambda x, y, z: np.floor(x / .00625) % 3 != 2, (-.16875, -1.0938, -.025), (.16875, -1.0125, .025), lambda i, j, k, x, y, z: S(i, 0 * j, k, x, y, z)); v.sdf(lambda x, y, z: hash3(np.floor(x / .00625), 0, np.floor(z / .00625)) < .5, (-.17, -1.1, -.03), (.17, -1.0813, .03), None, 'cut')


@held('chair', cell=.0125)
def chair(v):
    T = 'chrome #c3c7cb'; K = 'leather #1b1c20'; C = 'lacquer #f2f2f2 dye'
    for s in (-1, 1):
        x = s * .2125; v.box(x - .0125, x + .0125, .2875, .95, -.2, -.175, T); v.box(x - .0125, x + .0125, .925, .95, -.325, -.2, T); v.box(x - .0188, x + .0188, .9188, .9563, -.35, -.2375, BK)
        v.box(x - .0125, x + .0125, .4375, .4625, -.1875, .25, T); v.line([(x, .45, .25), (x, .40, .275), (x, .11, .3625)], T, w=2); v.box(x - .0125, x + .0125, .2625, .2875, -.1875, .2375, T); v.box(x - .0125, x + .0125, .2875, .4375, .225, .25, T)
        v.box(x - .0125, x + .0125, .4625, .675, .15, .175, T); v.box(x - .0125, x + .0125, .6625, .6875, -.1875, .175, T); v.box(x - .025, x + .025, .6875, .7125, -.15, .1125, K); v.box(x - .00625, x + .00625, .4625, .6625, -.175, .15, C)
        v.box(s * .025, s * .15, .1, .1125, .325, .475, BK); v.box(s * .15, s * .2125, .1, .125, .35, .375, T); v.cyl(.2125, .075, x - .0125, x + .0125, .075, c=RUB, ax='x'); v.cyl(.2125, .075, x - .0125, x + .0125, .04, c='steel #9ea2a8', ax='x', mode='paint'); v.box(x - .0188, x + .0188, .075, .2625, .2, .225, T)
    v.box(-.2, .2, .4375, .475, -.1875, .2125, K); v.box(-.2, .2, .4375, .45, -.2, .225, 'leather #2c2e34', mode='paint'); v.box(-.2, .2, .525, .9, -.2125, -.1875, K); v.box(-.2, .2, .6875, .7, -.2125, -.1875, C, mode='paint')
    v.line([(-.2, .30, -.17), (.2, .28, .2)], T); v.line([(.2, .30, -.17), (-.2, .28, .2)], T)


@held('wheel', cell=.0125)
def wheel(v):
    T = 'chrome #c3c7cb'; h = v.h
    v.sdf(lambda x, y, z: (np.hypot(y, z) <= .3045) & (np.hypot(y, z) > .28), (-.0125, -.31, -.31), (.0125, .31, .31), RUB); v.sdf(lambda x, y, z: (np.hypot(y, z) <= .28) & (np.hypot(y, z) > .262), (-.0125, -.31, -.31), (.0125, .31, .31), T); v.sdf(lambda x, y, z: (np.hypot(y, z) <= .27) & (np.hypot(y, z) > .25), (.0251, -.31, -.31), (.0374, .31, .31), 'chrome #d5d8dc')
    for i in range(6): a = i * tau / 6 + tau / 12; y, z = math.sin(a), math.cos(a); v.line([(.006, .265 * y, .265 * z), (.03, .26 * y, .26 * z)], T)
    for i in range(12): a = i * tau / 12; y, z = math.sin(a), math.cos(a); v.line([(.006, .02 * y, .02 * z), (.006, .27 * y, .27 * z)], 'steel #d5d8dc')
    v.cyl(0, 0, -.025, .0375, .0265, c='chrome #a8acb2', ax='x')
